// Backup detector for closely alternating courses. The general note recognizer
// needs a long pitch window. At 15–22 strokes/s it can miss the quieter course
// entirely on some strokes. Only examine an unclaimed passage that already has
// evidence for two pitches. Never write a note, move a pick, or fill a missing
// beat by interpolation. The playback comparison still decides if a span plays.
const SR = 22050;
const med = (xs) => xs.slice().sort((a, b) => a - b)[xs.length >> 1] || 0;
const roundTime = (x) => Math.round(x * 1000) / 1000;
const windowFor = (n) =>
  Float64Array.from({ length: n }, (_, k) => 0.5 - 0.5 * Math.cos((2 * Math.PI * k) / (n - 1)));
const pc = (m) => Math.round(m * 10) % 120;
const frequency = (m) => 440 * 2 ** ((m - 69) / 12);

// Positive log-magnitude changes, compared to the largest adjacent bin in
// the previous frame (the SuperFlux principle). A sliding partial alone
// should not count as a fresh attack. Keep memory bounded to a 12 ms history.
function attacks(y, left, right, fft) {
  const frame = 640,
    size = 2048,
    hop = 44,
    lag = 6,
    hi = 760;
  const lo = Math.max(0, Math.round((left - 0.09) * SR)),
    stop = Math.min(y.length, Math.ceil((right + 0.1) * SR));
  const w = windowFor(frame),
    hist = Array.from({ length: lag }, () => new Float32Array(hi + 1));
  let power = 0;
  for (let s = lo; s < stop; s++) power += y[s] * y[s];
  const rms = Math.sqrt(power / (stop - lo));
  if (!(rms > 1e-5)) return [];
  const scale = 320 / (rms * Math.sqrt(frame * size)),
    values = [];
  for (let i = 0, start = lo; start + frame <= stop; start += hop, i++) {
    const { re, im } = fft(y, size, start, frame, w),
      past = hist[i % lag];
    let sum = 0,
      prev = past[9];
    for (let j = 9; j <= hi; j++) {
      const now = Math.sqrt(re[j] * re[j] + im[j] * im[j]) * scale;
      const old = past[j];
      if (j > 9 && j < hi) {
        const top = Math.max(old, prev, past[j + 1]);
        if (now > top) sum += Math.log1p((now - top) / (1 + top));
      }
      past[j] = now;
      prev = old;
    }
    values.push(i >= lag ? sum : 0);
  }
  const byLevel = values.slice().sort((a, b) => a - b);
  const loud = byLevel[Math.floor(0.95 * values.length)];
  const peaks = [];
  for (let i = 1; i + 1 < values.length; i++) {
    const v = values[i];
    if (v < 0.18 * loud || v < 1 || values[i - 1] >= v || values[i + 1] > v) continue;
    const t = (lo + i * hop + frame / 2) / SR - 0.007;
    if (t < left - 0.032 || t > right + 0.032) continue;
    const low = Math.max(
      Math.min(...values.slice(Math.max(0, i - 12), i)),
      Math.min(...values.slice(i + 1, i + 13)),
    );
    if (v - low < 0.075 * loud) continue;
    peaks.push({ t, v });
  }
  // Keep the strongest local maximum in the attack of one stroke.
  peaks.sort((a, b) => b.v - a.v);
  const kept = [];
  for (const x of peaks) if (!kept.some((p) => Math.abs(p.t - x.t) < 0.033)) kept.push(x);
  return kept.sort((a, b) => a.t - b.t);
}

// Compare independent partials of the two courses before and after each
// candidate hit. Ignore a pitch's partials that are shared with the other.
function checkAlternation(y, T, hzA, hzB, fft) {
  const times = T.map((p) => p.t);
  const dt = med(times.slice(1).map((x, i) => x - times[i]));
  const size = 2048,
    n = Math.round(SR * Math.min(0.045, 0.75 * dt)),
    w = windowFor(n);
  const bands = (f, g) => {
    const result = [];
    for (let h = 1; h <= 12 && h * f < 4700; h++) {
      if (Math.abs(h * f - g * Math.round((h * f) / g)) < (1.25 * SR) / n) continue;
      const radius = Math.max(22, h * f * 0.017);
      result.push([Math.ceil(((h * f - radius) * size) / SR), Math.floor(((h * f + radius) * size) / SR)]);
    }
    return result;
  };
  const A = bands(hzA, hzB),
    B = bands(hzB, hzA);
  if (!A.length || !B.length) return null;
  const measure = (t) => {
    const { re, im } = fft(y, size, Math.max(0, Math.min(y.length - n, Math.round(t * SR))), n, w);
    const peaks = (bands) =>
      bands.map(([l, r]) => {
        let best = 0;
        for (let i = l; i <= r; i++) best = Math.max(best, re[i] * re[i] + im[i] * im[i]);
        return Math.sqrt(best);
      });
    return [peaks(A), peaks(B)];
  };
  const rises = [[], []],
    firstIndependent = [[], []];
  for (const t of times) {
    const before = measure(t - 0.003 - n / SR),
      after = measure(t + 0.002);
    for (const side of [0, 1]) {
      const row = after[side];
      rises[side].push(row.reduce((a, x, j) => a + Math.max(0, x - before[side][j]), 0));
      firstIndependent[side].push(row[0] / Math.max(1e-8, ...row));
    }
  }
  // Reject aliases with a near-silent lowest independent partial, even when upper
  // partials of the wrong octave happen to alternate.
  if (firstIndependent.some((v) => med(v) < 0.18)) return null;
  const [a, b] = rises;
  const contrast = a.map((x, i) => (x - b[i]) / (1e-6 + x + b[i]));
  const alternating = contrast.map((x, i) => (i % 2 ? -x : x));
  const sign = med(alternating) >= 0 ? 1 : -1;
  const agree = alternating.filter((x) => x * sign > 0.05).length / times.length;
  const margin = Math.abs(med(alternating));
  const balance = Math.min(
    ...rises.map((row, i) => {
      const attack = row.filter((x, k) => k % 2 === (sign === 1 ? i : 1 - i));
      const other = row.filter((x, k) => k % 2 !== (sign === 1 ? i : 1 - i));
      return med(attack) / Math.max(0.0001, med(other));
    }),
  );
  return { sign, agree, margin, balance };
}

export function alternatingRolls(y, reading, keys, fft, trace = null) {
  if (!reading?.notes?.length || !y || y.length < SR * 0.4) return [];
  const { start = 0, offset = 0 } = reading;
  const spans = reading.tremolo || [],
    added = [];
  const rows = reading.notes
    .filter((q) => keys[q[1]])
    .map((q) => ({ key: q[1], m: keys[q[1]].midi, t: q[0] + start }))
    .sort((a, b) => a.t - b.t);
  const overlap = (a, b) =>
    [...spans, ...added].some((s) => s.t0 + start < b + 0.025 && s.t1 + start > a - 0.025);
  for (let first = 0; first + 5 < rows.length; first++) {
    const a = rows[first].t;
    const classes = new Map();
    let end = first;
    while (end < rows.length) {
      const row = rows[end];
      if (row.t - a > 5 || (end > first && row.t - rows[end - 1].t > 0.29)) break;
      const k = pc(row.m);
      if (!classes.has(k)) {
        if (classes.size === 2) break;
        classes.set(k, []);
      }
      classes.get(k).push(row);
      end++;
    }
    if (classes.size !== 2 || end - first < 6) continue;
    const b = rows[end - 1].t;
    if (b - a < 0.45 || overlap(a, b)) continue;
    const [one, two] = [...classes.values()];
    if (one.length < 2 || two.length < 2) continue;
    const candidates = attacks(y, a, b, fft);
    // A flurry late in a slower phrase is allowed. Split at real gaps.
    for (let i = 0; i < candidates.length; ) {
      let j = i + 1;
      while (j < candidates.length && candidates[j].t - candidates[j - 1].t < 0.096) j++;
      const train = candidates.slice(i, j);
      i = j;
      const t0 = train[0].t,
        t1 = train.at(-1).t;
      const rate = train.length > 1 ? (train.length - 1) / (t1 - t0) : 0;
      if (trace) trace.push({ a, b, n: train.length, rate, times: train.map((q) => roundTime(q.t)) });
      if (train.length < 10 || t1 - t0 < 0.45 || rate < 13 || rate > 24 || overlap(t0, t1)) continue;
      const gaps = train.slice(1).map((v, k) => v.t - train[k].t);
      const period = med(gaps);
      if (
        gaps.some((d) => d < 0.6 * period || d > 1.5 * period) ||
        med(gaps.map((d) => Math.abs(d - period))) > 0.17 * period
      )
        continue;
      const options = (part) => [
        ...new Set(part.filter((o) => o.t >= t0 - 0.05 && o.t <= t1 + 0.05).map((o) => o.key)),
      ];
      let best = null;
      for (const x of options(one))
        for (const z of options(two)) {
          const K = keys[x],
            L = keys[z],
            interval = Math.abs(K.midi - L.midi);
          if (K.string === L.string || interval < 3 || interval > 12) continue;
          const check = checkAlternation(y, train, frequency(K.midi + offset), frequency(L.midi + offset), fft);
          if (trace) trace.push({ x, z, check });
          if (!check || check.agree < 0.76 || check.margin < 0.23 || check.balance < 1.6) continue;
          const score = check.agree + check.margin;
          if (!best || score > best.score) best = { score, order: check.sign > 0 ? [x, z] : [z, x] };
        }
      if (!best || roundTime(t0 - start) < 0) continue;
      // A separate melody pitch cannot be consumed by this candidate.
      if (
        rows.some(
          (r) => r.t >= t0 - 0.03 && r.t <= t1 + 0.03 && !best.order.some((k) => pc(keys[k].midi) === pc(r.m)),
        )
      )
        continue;
      const sequence = train.map((q, k) => best.order[k % 2]);
      const strength = med(train.map((q) => q.v));
      const times = train.map((q) => roundTime(q.t - start));
      added.push({
        t0: times[0],
        t1: times.at(-1),
        start: times[0],
        key: sequence[0],
        midi: keys[sequence[0]].midi,
        key2: sequence[1],
        midi2: keys[sequence[1]].midi,
        two: true,
        from: 'flow',
        alternating: true,
        onset: true,
        count: sequence.length,
        rate: Math.round(rate * 100) / 100,
        times,
        keys: sequence,
        midis: sequence.map((k) => keys[k].midi),
        strings: sequence.map((k) => keys[k].string),
        gains: train.map((q) => roundTime(Math.max(0.55, Math.min(1.45, Math.sqrt(q.v / strength))))),
      });
    }
    first = end - 2;
  }
  return added;
}
