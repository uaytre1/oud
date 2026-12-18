import { twoRegions } from './rest-reading.js';
import { fft as transform } from './ear-rate.js';
// A second, advisory reading for close flat / half-flat choices. It is
// deliberately independent of the maqam label and never quantizes a string.
// A player can approach a pitch from either direction. Give the partials
// time to settle, then look for agreement at two instants and across picks.
const SR = 22050,
  FFT = 8192;
const middle = (xs) => xs.slice().sort((a, b) => a - b)[xs.length >> 1];
const cents = (x, y) => 1200 * Math.log2(x / y);
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const wrap = (m) => ((m % 12) + 12) % 12;
const same = (a, b) => Math.abs(wrap(a - b + 6) - 6) < 0.06;

export function localPitch(y, t, dt, m, off, fft, delay) {
  const left = Math.max(0, Math.round((t + 0.021 + delay) * SR));
  const right = Math.min(y.length, Math.round((t + Math.min(dt - 0.009, 0.168 + delay)) * SR));
  const len = right - left;
  if (len < SR * 0.068 || len > FFT) return null;
  const taper = Float64Array.from(
    { length: len },
    (_, k) => 0.5 - 0.5 * Math.cos((2 * Math.PI * k) / (len - 1)),
  );
  const { re, im } = fft(y, FFT, left, len, taper);
  const ref = hz(m + off),
    bins = FFT / SR;
  const amp = (k) => Math.hypot(re[k], im[k]);
  const features = [];
  for (let h = 1; h <= 11 && ref * h < 4300; h++) {
    const center = ref * h;
    const extent = Math.min(ref * 0.4, center * 0.05);
    const low = Math.max(1, Math.ceil((center - extent) * bins)),
      last = Math.floor((center + extent) * bins);
    let best = 0,
      bin = 0;
    for (let k = low; k <= last; k++) {
      const a = amp(k);
      if (a > best && a >= amp(k - 1) && a >= amp(k + 1)) {
        best = a;
        bin = k;
      }
    }
    if (!bin) continue;
    let top = 0;
    for (
      let j = Math.max(1, Math.floor((center - 0.49 * ref) * bins));
      j <= (center + 0.49 * ref) * bins;
      j++
    )
      top = Math.max(top, amp(j));
    if (best < 0.42 * top) continue;
    const p = Math.log(Math.max(1e-12, amp(bin - 1))),
      q = Math.log(best),
      r = Math.log(Math.max(1e-12, amp(bin + 1)));
    const delta = (0.5 * (p - r)) / (p + r - 2 * q);
    const error = cents((bin + delta) / bins, center);
    if (Number.isFinite(error) && Math.abs(error) <= 75)
      features.push({ error, weight: best ** 0.8 / Math.sqrt(h), best });
  }
  if (features.length < 3) return null;
  const strongest = Math.max(...features.map((p) => p.best));
  if (strongest / len < 0.00001) return null;
  const peaks = features.filter((p) => p.best >= strongest * 0.008).sort((a, b) => a.error - b.error);
  const total = peaks.reduce((s, p) => s + p.weight, 0);
  let acc = 0;
  const mid = peaks.find((p) => (acc += p.weight) >= 0.5 * total);
  const match = peaks.filter((p) => Math.abs(p.error - mid.error) < 16);
  if (match.length < 3) return null;
  const share = match.reduce((s, p) => s + p.weight, 0);
  if (share < 0.58 * total) return null;
  return {
    error: match.reduce((s, p) => s + p.error * p.weight, 0) / share,
    harmonics: match.length,
    quality: share / total,
  };
}

export function spectrum() {
  let re, im;
  return (signal, len, start, span, window) => {
    if (!re || re.length !== len) {
      re = new Float64Array(len);
      im = new Float64Array(len);
    }
    re.fill(0);
    im.fill(0);
    for (let k = 0; k < span; k++) re[k] = signal[start + k] * window[k];
    transform(re, im);
    return { re, im };
  };
}

// Compare each second to a nearby root in the same register. The original
// scale guess does not select the measured cents. Reject a short attack,
// an accepted roll or inconsistent partials. Only consider a second reading
// when the two pitch regions are both supported.
export function regionEvidence(reading, y, keys) {
  if (
    reading?.maqamFamily !== 'Bayati' ||
    !y ||
    !Array.isArray(reading.notes) ||
    !Number.isFinite(reading.start) ||
    !Number.isFinite(reading.offset)
  )
    return null;
  const rows = reading.notes
    .map(([t, k, , flag]) => ({ t, m: keys[k]?.midi, flag }))
    .filter((n) => n.flag !== 'g' && Number.isFinite(n.t) && n.t >= 0 && Number.isFinite(n.m))
    .sort((a, b) => a.t - b.t);
  const fft = spectrum();
  return twoRegions(reading, rows, (i) => {
    const a = rows[i],
      dt = (rows[i + 1]?.t ?? reading.end) - a.t;
    if (
      !Number.isFinite(dt) ||
      dt < 0.1 ||
      reading.tremolo?.some((s) => a.t >= s.t0 - 0.02 && a.t < s.t1 + 0.02)
    )
      return null;
    const m = Math.floor(a.m + 0.05);
    const win = [0, 0.025].map((delay) =>
      localPitch(y, reading.start + a.t, dt, m, reading.offset, fft, delay),
    );
    if (
      win.some((w) => !w || w.harmonics < 4 || w.quality <= 0.65) ||
      Math.abs(win[0].error - win[1].error) >= 17
    )
      return null;
    return (win[0].error + win[1].error) / 2;
  });
}

export function pitchEvidence(reading, y, keys, fft) {
  if (!fft) fft = spectrum();
  if (!reading?.notes?.length || !y || y.length < 2 * SR || !Number.isFinite(reading.offset)) return [];
  const rows = reading.notes
    .map(([t, key, , flag], i) => ({ t, key, m: keys[key]?.midi, flag, i }))
    .filter((x) => x.flag !== 'g' && Number.isFinite(x.m) && Number.isFinite(x.t) && x.t >= 0)
    .sort((a, b) => a.t - b.t);
  // The library encodes the common second of Bayati at tonic + 1.3.
  // This is the chart convention, not a fixed intonation for every maqam.
  const allowed = new Set();
  const halfKeys = Object.entries(keys).filter(([, n]) => {
    if (Math.abs(n.midi - Math.floor(n.midi) - 0.3) >= 0.01) return false;
    const target = [n.string, n.midi].join('/');
    if (allowed.has(target)) return false;
    allowed.add(target);
    return true;
  });
  const dt = (row) => {
    let left = 0,
      right = rows.length;
    while (left < right) {
      const mid = (left + right) >>> 1;
      if (rows[mid].t <= row.t + 0.024) left = mid + 1;
      else right = mid;
    }
    return (rows[left]?.t ?? reading.end ?? row.t + 0.22) - row.t;
  };
  const cache = new Map();
  function measure(row) {
    if (cache.has(row.i)) return cache.get(row.i);
    // Bound the diagnostic work even on the longest recordings.
    if (cache.size >= 120) return null;
    const duration = dt(row);
    const inRoll = (reading.tremolo || []).some((s) => row.t >= s.t0 - 0.02 && row.t < s.t1 + 0.02);
    let z = null;
    if (duration >= 0.116 && !inRoll) {
      const u = [0, 0.025].map((d) =>
        localPitch(y, (reading.start || 0) + row.t, duration, row.m, reading.offset, fft, d),
      );
      const good = u.filter((x) => x && x.harmonics >= 4 && x.quality > 0.65);
      if (good.length && Math.abs((good[0]?.error || 0) - (good.at(-1)?.error || 0)) <= 17) {
        z = {
          shift: good.reduce((s, p) => s + p.error, 0) / good.length,
          count: good.length,
          quality: Math.max(...good.map((x) => x.quality)),
        };
      }
    }
    cache.set(row.i, z);
    return z;
  }
  const result = [];
  for (const [to, n] of halfKeys) {
    const low = Math.floor(n.midi);
    const hits = rows.filter((r) => Math.abs(r.m - low) < 0.01 && keys[r.key].string === n.string);
    if (hits.length < 2) continue;
    const root = low - 1;
    const anchors = rows.filter((r) => same(r.m, root));
    const third = rows.filter((r) => same(r.m, root + 3));
    if (anchors.length < 2 || !third.length) continue;
    const rests = anchors.filter((r) => !rows.some((q) => q.t > r.t + 0.02 && q.t < r.t + 0.28));
    // A candidate needs an actual approach to the home pitch, with the
    // third on the other side. Repeated picks in the middle are allowed.
    let resolves = 0;
    for (const x of hits) {
      if (
        anchors.some((q) => q.t > x.t && q.t - x.t < 0.85) &&
        third.some((q) => q.t < x.t && x.t - q.t < 0.85)
      )
        resolves++;
    }
    if (!resolves) continue;
    const samples = anchors
      .slice(0, 18)
      .map(measure)
      .filter((x) => x && x.count === 2 && Math.abs(x.shift) < 28);
    if (samples.length < 2) continue;
    const tuning = middle(samples.map((p) => p.shift));
    if (middle(samples.map((p) => Math.abs(p.shift - tuning))) > 11) continue;
    const checked = hits
      .slice(0, 36)
      .map((r) => ({ r, z: measure(r) }))
      .filter((x) => x.z);
    const consistent = checked.filter((x) => {
      const c = x.z.shift - tuning;
      return c >= 15 && c < 52 && x.z.quality >= 0.73;
    });
    if (
      consistent.length < 2 ||
      consistent.length < checked.length * 0.67 ||
      consistent.every((x) => x.z.count < 2)
    )
      continue;
    const center = middle(consistent.map((x) => x.z.shift - tuning));
    if (center < 18 || center > 48) continue;
    const pick = consistent.filter((x) => Math.abs(x.z.shift - tuning - center) < 15);
    if (pick.length < 2) continue;
    result.push({
      from: hits[0].key,
      to,
      root: anchors[0].key,
      rootSamples: samples.length,
      returns: rests.length,
      aboveFlat: Math.round(center),
      observations: pick.map(({ r, z }) => ({
        t: r.t,
        cents: Math.round(z.shift - tuning),
        windows: z.count,
      })),
    });
  }
  return result;
}
