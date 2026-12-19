// The tuning page's pitch reader (2026-12-19). Pure functions, no DOM: tested in node (tools/tune-test.mjs).
// YIN on a copy decimated to ~12 kHz (fast enough for every animation frame on a phone), then the period refined at the
// full rate (well under a cent). The owner's complaint about the app's tuner: it waits (a settled median of 12 readings,
// 0.25 s skipped after each pluck) and freezes after a pause. Here every frame gives a reading; the page decides.

/** Pitch of one frame of samples. Returns { hz, clarity (0-1), db } with hz = 0 when there is no clear pitch. */
export function detect(x, sr, fMin = 55, fMax = 700) {
  let e = 0;
  for (let i = 0; i < x.length; i++) e += x[i] * x[i];
  const db = 10 * Math.log10(e / x.length + 1e-20);
  if (db < -75) return { hz: 0, clarity: 0, db };
  const D = Math.max(1, Math.round(sr / 12000)), sd = sr / D, n = Math.floor(x.length / D);
  const y = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < D; k++) s += x[i * D + k]; y[i] = s / D; }
  const tMin = Math.max(2, Math.floor(sd / fMax)), tMax = Math.min(Math.floor(sd / fMin), n >> 1), W = n - tMax;
  if (W < 32) return { hz: 0, clarity: 0, db };
  const d = new Float32Array(tMax + 2);
  let run = 0;
  for (let t = 1; t <= tMax + 1; t++) {
    let s = 0;
    for (let j = 0; j < W; j++) { const v = y[j] - y[j + t]; s += v * v; }
    run += s; d[t] = run > 0 ? (s * t) / run : 1;     // cumulative mean normalised difference
  }
  let best = -1;
  for (let t = tMin; t <= tMax; t++) {                // the first dip under the threshold: the fundamental, not a harmonic
    if (d[t] < 0.15) { while (t + 1 <= tMax && d[t + 1] < d[t]) t++; best = t; break; }
  }
  if (best < 0) {                                     // none under it: the deepest dip, if it is clear enough
    let m = 1;
    for (let t = tMin; t <= tMax; t++) if (d[t] < m) { m = d[t]; best = t; }
    if (m > 0.35) return { hz: 0, clarity: 1 - m, db };
  }
  const clarity = 1 - d[best];
  // refine at the full rate around D*best: the plain difference, a parabola through the lowest three
  const c = best * D, Wf = Math.min(x.length - c - D - 2, W * D);
  const dd = (t) => { let s = 0; for (let j = 0; j < Wf; j++) { const v = x[j] - x[j + t]; s += v * v; } return s; };
  let bt = c, bv = dd(c);
  for (let t = Math.max(2, c - D - 1); t <= c + D + 1; t++) { const v = dd(t); if (v < bv) { bv = v; bt = t; } }
  const a = dd(bt - 1), b = bv, g = dd(bt + 1), den = a - 2 * b + g;
  const p = den > 0 ? bt + (0.5 * (a - g)) / den : bt;
  return { hz: sr / p, clarity, db };
}

export const midiOf = (hz, a4 = 440) => 69 + 12 * Math.log2(hz / a4);

/** The string nearest to a pitch (in midi), from a list [{ n, midi }]; returns { s, cents } or null when far from all. */
export function nearestString(midi, strings, maxCents = 260) {
  let best = null;
  for (const s of strings) {
    // a reading an octave off (a harmonic, or the octave string of a course) still names its string
    for (const k of [0, 12, -12]) {
      const c = (midi - s.midi - k) * 100;
      const cost = Math.abs(c) + (k ? 40 : 0);
      if (Math.abs(c) <= maxCents && (!best || cost < best.cost)) best = { s, cents: c, cost };
    }
  }
  return best;
}

