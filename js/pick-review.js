import { reflections } from './room-reflections.js';
import { localPitch, spectrum } from './intonation.js';
import { NOTES } from './notes.js';

const SR = 22050,
  binRate = 200;
const bodySize = Math.round(0.078 * SR);
const bodyWindow = Float64Array.from(
  { length: bodySize },
  (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (bodySize - 1)),
);
const median = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1] ?? 0;
const db = (x) => 10 * Math.log10(Math.max(x, 1e-14));
const round = (x) => Math.round(x * 10) / 10;
const certain = (z, min = 4) => z && z.quality >= 0.68 && z.harmonics >= min;
const inRoll = (r, t) => r.tremolo?.some((s) => s.way && t >= s.t0 - 0.03 && t <= s.t1 + 0.03);

// A 5 ms envelope of the mix stays available after releasing the stereo
// buffer. At the five minute limit this takes 240 kB. It is never saved.
export function mixLevels(left, right, rate, count) {
  if (
    !left ||
    !(rate >= 8000 && rate <= 384000) ||
    !(count > 0) ||
    !Number.isInteger(count) ||
    count > left.length ||
    count > rate * 301 ||
    (right && right.length < count)
  )
    return null;
  const bins = new Float32Array(Math.ceil((count * binRate) / rate));
  let a = 0;
  for (let i = 0; i < bins.length; i++) {
    const b = Math.min(count, Math.round(((i + 1) * rate) / binRate));
    let power = 0;
    for (let j = a; j < b; j++) {
      const z = right ? (left[j] + right[j]) * 0.5 : left[j];
      power += z * z;
    }
    bins[i] = power / Math.max(1, b - a);
    a = b;
  }
  return bins;
}

// Level loss alone is unsafe evidence for removing a note. Only use it
// to veto a *new* practice requirement or flag an uncertain reading.
export function remainingLevel(mix, y, t) {
  if (
    !mix ||
    !y ||
    !Number.isFinite(t) ||
    t < 0 ||
    Math.abs(mix.length / binRate - y.length / SR) > 0.03
  )
    return null;
  const first = Math.round(t * binRate);
  if (first + 30 > mix.length) return null;
  const a = Math.round((first * SR) / binRate),
    b = Math.round(((first + 30) * SR) / binRate);
  if (b > y.length) return null;
  let before = 0,
    after = 0;
  for (let i = first; i < first + 30; i++) before += mix[i];
  for (let i = a; i < b; i++) after += y[i] * y[i];
  if (!Number.isFinite(before + after) || before / 30 < 1e-10) return null;
  return round(db(after / (b - a)) - db(before / 30));
}

// Require a new contact *and* a rise at the named pitch. A swell in
// volume from a pair of strings beating together does not prove a pick.
export function attackEvidence(y, t, m) {
  if (!y || !Number.isFinite(t) || !Number.isFinite(m) || m < 28 || m > 96) return null;
  const center = Math.round(t * SR),
    w = 56;
  if (center < SR * 0.105 || center + SR * 0.105 > y.length) return null;
  const edge = [];
  for (let k = -22; k <= 12; k++) {
    let p = 0;
    for (let i = center + k * w; i < center + (k + 1) * w; i++) {
      const v = y[i] - 2 * y[i - 1] + y[i - 2];
      p += v * v;
    }
    edge.push(db(p / w));
  }
  const peak = Math.max(...edge.slice(18, 33)),
    baseline = median(edge.slice(0, 15));
  const f = 440 * 2 ** ((m - 69) / 12);
  const partials = [];
  for (let h = 1; h <= 7 && f * h < 4400; h++) {
    const power = (dt) => {
      const size = bodySize,
        start = center + Math.round(dt * SR);
      let best = 0;
      for (const shift of [-0.21, 0, 0.21]) {
        const coeff = 2 * Math.cos((2 * Math.PI * f * h * 2 ** (shift / 12)) / SR);
        let x = 0,
          z = 0;
        for (let i = 0; i < size; i++) {
          const v = y[start + i] * bodyWindow[i] + coeff * x - z;
          z = x;
          x = v;
        }
        best = Math.max(best, (x * x + z * z - coeff * x * z) / (size * size));
      }
      return db(best);
    };
    const after = power(0.015);
    if (after > -70) partials.push(after - power(-0.09));
  }
  return {
    attack: round(peak - baseline),
    peak: round(peak),
    rise: round(median(partials)),
    partials: partials.filter((x) => x >= 4).length,
  };
}
function eligible(r, y) {
  return (
    y?.length >= SR * 2 &&
    r?.notes?.length > 2 &&
    r.notes.length === r.levels?.length &&
    Number.isFinite(r.start) &&
    r.start >= 0 &&
    Number.isFinite(r.offset) &&
    Math.abs(r.offset) < 12
  );
}

// A short same-pitch rebound between clearer picks can remain audible in
// All notes while the learner is spared a doubtful separate action.
export function reboundEvidence(r, y, mix = null) {
  if (!eligible(r, y)) return [];
  const out = [],
    cache = new Map();
  const read = (i) => {
    if (!cache.has(i)) {
      const n = r.notes[i];
      cache.set(i, attackEvidence(y, r.start + n[0], NOTES[n[1]]?.midi + r.offset));
    }
    return cache.get(i);
  };
  for (let i = 1; i + 1 < r.notes.length && cache.size < 160; i++) {
    const n = r.notes[i],
      p = r.notes[i - 1],
      q = r.notes[i + 1];
    if (
      n[3] !== 'r' ||
      n[4] ||
      p[3] === 'g' ||
      q[3] === 'g' ||
      p[1] !== n[1] ||
      p[2] !== n[2] ||
      inRoll(r, n[0])
    )
      continue;
    const a = n[0] - p[0],
      b = q[0] - n[0];
    if (a < 0.045 || a > 0.335 || b < 0.025 || b > 0.23 || Math.min(a, b) > 0.119) continue;
    const x = read(i),
      left = read(i - 1),
      right = read(i + 1);
    if (!x || !left || !right) continue;
    out.push({
      index: i,
      t: n[0],
      key: n[1],
      level: r.levels[i],
      near: Math.round(Math.min(a, b) * 1000),
      previous: Math.round(a * 1000),
      untilNext: Math.round(b * 1000),
      difference: round(Math.min(left.peak, right.peak) - x.peak),
      nextAttack: right.attack,
      previousAttack: left.attack,
      witness: round(r.witnesses?.[i]?.rise ?? 0),
      retained: remainingLevel(mix, y, r.start + n[0]),
      ...x,
    });
  }
  return out;
}

// An optional practice change needs both neighbours. A quiet attack or
// a note not present on the reference sheet is not enough by itself.
export function optionalRebounds(r, y, mix) {
  const trials = reboundEvidence(r, y, mix);
  const quiet = trials
    .filter(
      (q) =>
        q.difference >= 5.5 &&
        q.previousAttack >= 6 &&
        q.nextAttack >= 7 &&
        q.attack < 5 &&
        q.partials <= 1 &&
        q.rise <= 0.5 &&
        q.witness < 2.5 &&
        q.level <= -2.5 &&
        q.near <= 115 &&
        q.previous >= 0.6 * q.untilNext,
    )
    .map(({ index, t, key, untilNext, difference }) => ({
      index,
      t,
      key,
      untilNext,
      difference,
      reason: 'ring',
    }));
  // Separation artifacts can be periodic. Only inspect reflections in
  // an unseparated waveform. Keep every pick in the original reading.
  const copies = !mix && eligible(r, y) && mayUseAudio(r, mix) ? reflections(r, y) : [];
  const byIndex = new Map();
  for (const item of [...continuingString(r, y), ...quiet, ...copies]) byIndex.set(item.index, item);
  return Array.from(byIndex.values()).sort((a, b) => a.index - b.index);
}
function covered(mix, y, t) {
  if (!mix) return false;
  const d = remainingLevel(mix, y, t);
  return d == null || d < -18;
}
function mayUseAudio(r, mix) {
  const s = r.scene,
    m = s?.metrics;
  if (s?.speech) return false;
  if (!mix && (m?.speechShare > 0.065 || m?.vocalGlide > 0.05)) return false;
  return true;
}
const matchingHalf = Object.entries(NOTES).filter(([, n]) => Math.abs((n.midi % 1) - 0.3) < 0.01);
export function measuredInflections(r, y, mix) {
  if (!eligible(r, y) || !mayUseAudio(r, mix)) return [];
  const events = r.notes
    .map(([t, key, line, flag, orn], i) => ({ t, key, i, flag, orn, m: NOTES[key]?.midi }))
    .filter((q) => q.flag !== 'g' && Number.isFinite(q.m) && Number.isFinite(q.t))
    .sort((a, b) => a.t - b.t);
  const cache = new Map(),
    fft = spectrum();
  function measured(z) {
    if (cache.has(z.i)) return cache.get(z.i);
    if (cache.size >= 90) return null;
    const at = z.t + r.start,
      dt = z.next - z.t;
    let hit = null;
    if (!z.orn && dt >= 0.116 && !inRoll(r, z.t) && !covered(mix, y, at)) {
      const a = [0, 0.018]
        .map((d) => localPitch(y, at, dt, z.m, r.offset, fft, d))
        .filter((z) => certain(z, 5));
      if (a.length && Math.abs(a[0].error - a.at(-1).error) <= 12)
        hit = {
          cents: a.reduce((s, n) => s + n.error, 0) / a.length,
          windows: a.length,
          quality: Math.max(...a.map((o) => o.quality)),
          partials: Math.min(...a.map((o) => o.harmonics)),
        };
    }
    cache.set(z.i, hit);
    return hit;
  }
  events.forEach((z, i) => {
    z.next = events[i + 1]?.t ?? r.end;
  });
  const possible = new Map();
  for (const z of events) {
    if (!Number.isInteger(z.m)) continue;
    const half = matchingHalf.find(
      ([, n]) => n.string === NOTES[z.key].string && Math.abs(n.midi - z.m - 0.3) < 0.01,
    );
    if (half && !possible.has(z.m)) possible.set(z.m, half[0]);
  }
  const result = [];
  for (const [m, to] of possible) {
    const flats = events.filter((z) => z.m === m && NOTES[z.key].string === NOTES[to].string);
    if (flats.length < 2) continue;
    const roots = events.filter((z) => z.m === m - 1);
    if (roots.length < 2) continue;
    // Distinct visits to a neighboring pitch in the same register. Repeated
    // strings alone cannot vote for an interval or a new spelling.
    const candidates = [];
    for (const x of flats.slice(0, 40)) {
      const across = roots.filter((z) => Math.abs(z.t - x.t) <= 2.2);
      if (across.length < 2) continue;
      const anchor = across.map(measured).filter((a) => a?.windows === 2 && Math.abs(a.cents) <= 22);
      if (anchor.length < 2) continue;
      const peaks = anchor.map((z) => z.cents);
      if (Math.max(...peaks) - Math.min(...peaks) > 18) continue;
      const u = measured(x);
      if (!u || u.quality < 0.72) continue;
      const cents = u.cents - median(peaks);
      if (cents < 17 || cents > 46) continue;
      candidates.push({
        index: x.i,
        t: x.t,
        key: x.key,
        to,
        cents: round(cents),
        windows: u.windows,
        partials: u.partials,
        following: across.some((z) => z.t > x.t && z.t - x.t < 0.7),
        approach: events.some((z) => z.m === m + 2 && x.t - z.t > 0 && x.t - z.t < 1.2),
      });
    }
    for (const a of candidates) {
      if (!a.following || a.partials < 6) continue;
      const companion = candidates.find(
        (b) =>
          b !== a &&
          b.following &&
          (b.approach || a.approach) &&
          Math.abs(a.cents - b.cents) <= 11 &&
          Math.max(a.windows, b.windows) === 2 &&
          Math.abs(a.t - b.t) < 5 &&
          Math.abs(a.t - b.t) > 0.38 &&
          roots.some((z) => z.t > Math.min(a.t, b.t) && z.t < Math.max(a.t, b.t)),
      );
      if (companion && (a.windows === 2 || a.partials >= 8)) {
        result.push({ index: a.index, t: a.t, key: a.key, to, cents: a.cents, windows: a.windows });
      }
    }
  }
  return result.sort((a, b) => a.index - b.index);
}

// Only offer the actual stroke in the full reading. A silent gap, sustained
// vibrato, an uncertain pitch or a selected tremolo cannot create a note.
export function supportedPulses(r, y, simple, mix, optional = []) {
  if (!eligible(r, y) || !mayUseAudio(r, mix) || !simple?.notes?.length) return [];
  const present = new Set(r.notes.map((n) => Math.round(n[0] * 1000) + ':' + n[1]));
  const first = simple.notes[0][1],
    candidates = r.notes.filter((n) => n[1] === first && n[3] !== 'g').map((n) => n[0]);
  if (candidates.length > 512) return [];
  const starts = candidates.filter((base) =>
    simple.notes.every((n) => present.has(Math.round((n[0] + base) * 1000) + ':' + n[1])),
  );
  if (starts.length !== 1) return [];
  const base = starts[0],
    gapTimes = simple.notes
      .slice(1)
      .map((n, i) => n[0] - simple.notes[i][0])
      .filter((q) => q >= 0.085 && q < 0.8);
  const pace = median(gapTimes),
    out = [],
    skip = new Set(optional.map((x) => x.index));
  let cursor = 0,
    cost = 0;
  const fft = spectrum();
  for (let i = 1; i < simple.notes.length && cost < 56; i++) {
    const a = simple.notes[i - 1],
      b = simple.notes[i],
      left = base + a[0],
      right = base + b[0],
      gap = right - left;
    if (gap < Math.max(0.465, 1.6 * pace) || gap > 0.88) continue;
    while (cursor < r.notes.length && r.notes[cursor][0] < left + 0.14) cursor++;
    const pool = [];
    for (let j = cursor; j < r.notes.length; j++) {
      const n = r.notes[j],
        t = n[0];
      if (t > right - 0.14) break;
      const prev = r.notes[j - 1],
        next = r.notes[j + 1],
        key = n[1],
        pitch = NOTES[key]?.midi;
      if (
        !Number.isFinite(pitch) ||
        key !== a[1] ||
        n[3] === 'g' ||
        n[4] ||
        !(r.levels[j] >= -6) ||
        skip.has(j) ||
        t - left > 0.42 ||
        right - t > 0.46 ||
        !prev ||
        prev[1] !== key ||
        prev[2] !== n[2] ||
        prev[3] === 'g' ||
        prev[4] ||
        !next ||
        t - prev[0] < 0.117 ||
        next[0] - t < 0.105 ||
        inRoll(r, t) ||
        inRoll(r, prev[0]) ||
        skip.has(j - 1)
      )
        continue;
      const at = t + r.start;
      if (covered(mix, y, at) || covered(mix, y, r.start + prev[0])) continue;
      if (++cost > 56) break;
      const prob = attackEvidence(y, at, pitch + r.offset);
      if (!prob || prob.attack < 7 || prob.peak < -60 || prob.partials < 3 || prob.rise < 3.5) continue;
      const x = localPitch(y, at, next[0] - t, pitch, r.offset, fft, 0);
      const prevPitch = localPitch(y, r.start + prev[0], t - prev[0], pitch, r.offset, fft, 0);
      if (
        !certain(x) ||
        !certain(prevPitch) ||
        Math.abs(x.error) > 32 ||
        Math.abs(prevPitch.error) > 32 ||
        Math.abs(x.error - prevPitch.error) > 24
      )
        continue;
      pool.push({
        index: j,
        t,
        key,
        left: roundMillis(left),
        right: roundMillis(right),
        contact: prob.attack,
      });
    }
    if (pool.length === 1 && cost <= 56) out.push(pool[0]);
  }
  return out;
}
const roundMillis = (t) => Math.round(t * 1000) / 1000;

const tau = 2 * Math.PI;
const clip = Math.round(0.019 * SR);
const taper = Float64Array.from(
  { length: 2 * clip + 1 },
  (_, k) => 0.5 - 0.5 * Math.cos((Math.PI * k) / clip),
);
const wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x));
function ringing(y, t, midi) {
  const hz = 440 * 2 ** ((midi - 69) / 12);
  const at = Math.round(t * SR);
  if (!Number.isFinite(hz) || at < 0.082 * SR || at > y.length - 0.082 * SR) return null;
  const centers = [-0.062, -0.026, 0.026, 0.062].map((t) => Math.round(t * SR));
  const rows = [];
  for (let h = 1; h <= 8 && h * hz < 3800; h++) {
    const k = (tau * hz * h) / SR,
      w = Math.cos(k),
      v = Math.sin(k);
    const band = centers.map((j) => {
      const start = j - clip;
      let ss = Math.sin(k * start),
        cs = Math.cos(k * start);
      let real = 0,
        imag = 0;
      for (let i = 0; i < taper.length; i++) {
        const a = y[at + start + i] * taper[i];
        real += a * cs;
        imag -= a * ss;
        const tmp = cs * w - ss * v;
        ss = ss * w + cs * v;
        cs = tmp;
      }
      return {
        level: 20 * Math.log10(Math.max(1e-8, Math.hypot(real, imag) / clip)),
        phase: Math.atan2(imag, real),
      };
    });
    const [a, b, c, d] = band;
    const u = wrap(b.phase - a.phase),
      z = wrap(d.phase - c.phase);
    // measured local frequency error at the wings, transported through the gap
    const span = (centers[2] - centers[1]) / (centers[1] - centers[0]);
    const mean = u + wrap(z - u) / 2;
    const jump = Math.abs(wrap(c.phase - b.phase - mean * span));
    const bend = Math.abs(wrap(z - u));
    const low = Math.min(...band.map((o) => o.level)),
      high = Math.max(...band.map((o) => o.level));
    const delta = (c.level + d.level - a.level - b.level) / 2;
    rows.push({ h, low, high, jump, bend, delta });
  }
  const peak = Math.max(...rows.map((q) => q.high)),
    min = Math.max(peak - 32, -84);
  const alive = rows.filter((q) => q.low >= min);
  const same = alive.filter((q) => q.jump < 0.55 && q.bend < 0.55 && q.delta < 2.5);
  const change = rows.filter((q) => q.high > min && q.delta > 4);
  const w = (q) => 10 ** ((q.high - peak) / 20),
    total = rows.reduce((a, q) => a + w(q), 0);
  const percent = Math.round((100 * same.reduce((a, q) => a + w(q), 0)) / total);
  return {
    alive: alive.length,
    same: same.length,
    change: change.length,
    low: same.filter((q) => q.h <= 3).length,
    percent,
    peak: Math.round(peak),
  };
}

// Test phase continuity, not just volume. Strong drum transients can cross
// a sustained oud note without changing how several partials are ringing.
// A new pitch, a short flick, a roll or any unconfirmed source is left alone.
function continuingString(r, y) {
  if (!eligible(r, y)) return [];
  const out = [];
  const live = r.notes
    .map(([t, key, line, flag, orn], i) => ({ i, t, key, line, flag, orn }))
    .filter((q) => q.flag !== 'g');
  let checked = 0;
  for (let j = 1; j + 1 < live.length && checked < 150; j++) {
    const q = live[j],
      p = live[j - 1],
      after = live[j + 1],
      i = q.i;
    if (
      q.key !== p.key ||
      p.line !== q.line ||
      q.orn ||
      p.orn ||
      q.flag !== 'r' ||
      q.t - p.t < 0.075 ||
      after.t - q.t < 0.062 ||
      q.t - p.t > 0.46 ||
      inRoll(r, q.t) ||
      inRoll(r, p.t) ||
      (r.witnesses?.[i]?.rise ?? 0) >= 2.5
    )
      continue;
    const t = q.t + r.start,
      m = NOTES[q.key]?.midi + r.offset;
    if (!Number.isFinite(m)) continue;
    checked++;
    const x = attackEvidence(y, t, m);
    if (!x || x.partials > 1 || x.rise > 0.5) continue;
    const wave = ringing(y, t, m);
    if (wave && wave.same >= 3 && wave.low >= 2 && wave.percent >= 40) {
      out.push({ index: i, t: q.t, key: q.key, reason: 'continued', partials: wave.same });
    }
  }
  return out;
}

export function reviewPicks(reading, y, simple, mix, existing = [], checkRepeats = true) {
  const extra = checkRepeats
    ? optionalRebounds(reading, y, mix).filter((x) => !existing.some((e) => e.index === x.index))
    : [];
  const skipped = [...existing, ...extra];
  const tuning = measuredInflections(reading, y, mix).filter(
    (x) => !skipped.some((o) => o.index === x.index),
  );
  const pulses = supportedPulses(reading, y, simple, mix, skipped).filter(
    (x) => !tuning.some((o) => o.index === x.index),
  );
  return { extra, tuning, pulses, heldBack: !mayUseAudio(reading, mix) };
}
