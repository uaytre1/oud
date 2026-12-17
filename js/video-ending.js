// A recording can end with a loud bass sweep and four short rising
// electronic tones. Only recognize the complete pattern at the end.
// No recording samples, filenames, durations or platform identifiers.
const RATE = 2400;
const PRESETS = [
  { root: 329.63, bass: 42, before: 0.38 },
  { root: 277.18, bass: 36, before: 0.41 },
];
const LANE = [
  [0.012, 0.049, 1],
  [0.083, 0.042, 2 ** (4 / 12)],
  [0.153, 0.047, 2 ** (7 / 12)],
  [0.233, 0.068, 2 ** (11 / 12)],
];
const at = (seconds) => Math.round(seconds * RATE);

// Coherent energy at one frequency over the given interval. A broad
// attack or a ringing harmonic on its own does not establish a match.
function share(a, start, span, freq) {
  const w = (2 * Math.PI * freq) / RATE,
    c = 2 * Math.cos(w);
  let z1 = 0,
    z2 = 0,
    total = 0;
  for (let j = start; j < start + span; j++) {
    const z = a[j] + c * z1 - z2;
    z2 = z1;
    z1 = z;
    total += a[j] * a[j];
  }
  return total < span * 1e-9 ? 0 : Math.min(1, (2 * (z1 * z1 + z2 * z2 - c * z1 * z2)) / (span * total));
}
export function videoEnding(samples, rate) {
  if (!samples || !Number.isFinite(rate) || rate < 8000 || rate > 192000 || samples.length / rate < 3)
    return null;
  const total = samples.length / rate;
  const n = Math.min(Math.floor(total * RATE), at(6)),
    a = new Float32Array(n);
  const offset = samples.length - Math.floor((n * rate) / RATE);
  let prev = offset;
  for (let i = 0; i < n; i++) {
    const stop = offset + Math.floor(((i + 1) * rate) / RATE);
    let sum = 0;
    for (let j = prev; j < stop; j++) sum += samples[j];
    if (!Number.isFinite(sum)) return null;
    a[i] = sum / (stop - prev);
    prev = stop;
  }
  const sq = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) sq[i + 1] = sq[i] + a[i] * a[i];
  const power = (p, q) => (sq[q] - sq[p]) / (q - p);
  let best = null;
  for (let b = at(0.55); b + at(1.02) <= n; b += at(0.005)) {
    const low = power(b - at(0.3), b - at(0.08));
    const high = power(b + at(0.025), b + at(0.31));
    if (low < 1e-7 || high < 1e-7 || low < high * 0.6 || low > high * 40) continue;
    if (power(b + at(0.89), n) > high * 0.001) continue;
    for (const { root, bass, before } of PRESETS) {
      const tone = share(a, b + at(0.012), at(0.049), root);
      if (tone < 0.62) continue;
      const sweep1 = share(a, b - at(0.3), at(0.1), bass + 2),
        sweep2 = share(a, b - at(0.16), at(0.11), bass - 1);
      if (Math.min(sweep1, sweep2) < 0.58) continue;
      const pitches = LANE.map(([dt, len, k]) => share(a, b + at(dt), at(len), root * k));
      const floor = Math.min(...pitches);
      if (floor < 0.56) continue;
      const strength = (pitches.reduce((s, v) => s + v, 0) + sweep1 + sweep2) / 6;
      if (strength < 0.77 || (best && strength <= best.strength)) continue;
      let quiet = true;
      for (let j = b + at(0.89); j + at(0.04) <= n; j += at(0.02))
        if (power(j, j + at(0.04)) > high * 0.003) {
          quiet = false;
          break;
        }
      if (!quiet) continue;
      const time = total - (n - b) / RATE - before;
      if (time < 1.8) continue;
      best = { time: Math.round(time * 1000) / 1000, strength, pitches, sweep1, sweep2, root };
    }
  }
  return best;
}

// The raw reader and the original media stay intact. Only drop a contiguous
// suffix after the detected cue. Preserve the start, levels and alignment of
// every earlier note. Leave ambiguous boundaries and played rolls alone.
export function beforeVideoEnding(r, cue) {
  if (
    !cue ||
    !(cue.strength >= 0.77) ||
    !Number.isFinite(cue.time) ||
    !Number.isFinite(r?.start) ||
    !Number.isFinite(r.end) ||
    !Array.isArray(r.notes) ||
    (r.levels && r.levels.length !== r.notes.length)
  )
    return r;
  const edge = Math.round((cue.time - r.start) * 1000) / 1000;
  if (edge < 1.5 || r.notes.some((n, i) => !Number.isFinite(n?.[0]) || (i && r.notes[i - 1][0] > n[0])))
    return r;
  const first = r.notes.findIndex((n) => n[0] >= edge);
  if (first < 3 || r.notes.length - first > 12 || r.notes.at(-1)[0] > edge + 1.6) return r;
  const prior = r.notes[first - 1][0];
  if (
    prior > edge - 0.06 ||
    prior >= r.end ||
    r.tremolo?.some((s) => !Number.isFinite(s.t1) || s.t1 >= edge - 0.02)
  )
    return r;
  const notes = r.notes.slice(0, first);
  if (notes.filter((n) => n[3] !== 'g').length < 3) return r;
  const out = { ...r, notes, end: Math.min(r.end, edge) };
  if (r.levels) out.levels = r.levels.slice(0, first);
  if (r.unlabelledPicks)
    out.unlabelledPicks = r.unlabelledPicks.filter((n) => (typeof n === 'number' ? n : n?.t) < edge);
  return out;
}
