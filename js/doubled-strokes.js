// DOUBLED (2026-12-18): a "tremolo" that only counts the real strokes twice. The stroke counters need 40 ms between
// attacks and take the shortest period most attacks sit on, so ordinary repeated notes can come out at double speed, with
// a stroke placed halfway where the player did nothing (حب من تحب made from its chart: 19 claimed where 9 were played;
// راح الحبيب راح: 59 strokes over its opening melody). The sign is measured on the recording: at each claimed stroke that
// no written note explains, how much NEW sound starts (6-26 ms after against 2-22 ms before, 150-1500 and 1500-5000 Hz, the
// best within 14 ms)? Dropped only when there are MIN_FREE such strokes or more, their median rise is QUIET dB or less,
// LOUD of them or fewer rise over 3 dB, the written notes' own median stands GAP dB over theirs, and the span claims TIMES
// the notes written inside it or more (as many strokes as notes is no doubling). Not judged where the 150-1500 Hz level
// swings less than DEPTH dB inside the span (10th to 90th percentile): noise or a long ring fills the gaps and hides soft strokes. Notes never change.
// Limits: chosen on 11 doubled spans and the 24 true ones of the tremolo exam's dev half. A false tremolo whose extra
// strokes do carry sound (another string, a drum) stays. DOUBLED.ON = false: as before.
// OFF since 2026-12-18 (build 908), by the rule frozen before the held-out run: on the tremolo exam's sealed5, 6 and 7
// it dropped one span (do, 61 strokes at 20.88/s) that lies on a TRUE tremolo of 32 strokes at 11/s: the count was
// doubled but the tremolo is real, so dropping it is wrong. Not tuned on that result. Next idea: halve, not drop
// (take out only the strokes with no new sound), judged on held-out sets not yet used (sealed2 to 4).
export const DOUBLED = { ON: false, MIN_FREE: 5, MIN_WRITTEN: 3, QUIET: 1.7, LOUD: 0.3, GAP: 4, TIMES: 1.5, DEPTH: 6 };
const SR = 22050, HOP = 44, SEC = HOP / SR;
const LOW = [[0.000867015614, 0.001734031227, 0.000867015614, 1, -1.433892572505, 0.530744416493], [1, 2, 1, 1, -1.616962618764, 0.770015166702], [1, -2, 1, 1, -1.911498376174, 0.914018272951], [1, -2, 1, 1, -1.970635915297, 0.972513692511]];
const HIGH = [[0.022290295761, 0.044580591522, 0.022290295761, 1, -0.55544028681, 0.265372408812], [1, 2, 1, 1, -1.231213717026, 0.475081996889], [1, -2, 1, 1, -0.284508829259, 0.626691578103], [1, -2, 1, 1, -1.645971364626, 0.819339129415]];
const median = (v) => { const s = [...v].sort((a, b) => a - b), n = s.length; return n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2; };
function pass(sos, x) {
  for (const [b0, b1, b2, , a1, a2] of sos) { let u = 0, v = 0; for (let i = 0; i < x.length; i++) { const q = x[i], o = b0 * q + u; u = b1 * q - a1 * o + v; v = b2 * q - a2 * o; x[i] = o; } }
  return x;
}
function levels(seg, sos) {   // both ways, in 2 ms steps, smoothed over 10 ms, in dB
  const x = pass(sos, pass(sos, Float64Array.from(seg)).reverse()).reverse(), n = Math.floor(x.length / HOP), p = new Float64Array(n), out = new Float64Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let j = i * HOP; j < (i + 1) * HOP; j++) s += x[j] * x[j]; p[i] = s / HOP; }
  for (let i = 0; i < n; i++) { let s = 0; for (let k = -2; k <= 2; k++) s += p[i + k] || 0; out[i] = 10 * Math.log10(s / 5 + 1e-10); }
  return out;
}
const mean = (L, a, b) => { let s = 0; for (let i = a; i < b; i++) s += L[i]; return s / (b - a); };
function rise(bands, t) {
  let top = -Infinity; const i = Math.floor(t / SEC);
  for (const L of bands) for (let k = i - 7; k <= i + 7; k++) if (k >= 11 && k + 13 < L.length) top = Math.max(top, mean(L, k + 3, k + 13) - mean(L, k - 11, k - 1));
  return top;
}
// the measure for one span, or null when it cannot be judged
export function strokeEvidence(y, span, notes, start) {
  const T = (span.times || []).map((t) => t + start); if (T.length < 4 || span.two) return null;
  const a = T[0], b = T[T.length - 1], near = notes.filter((n) => n[0] + start > a - 0.2 && n[0] + start < b + 0.2);
  const A = near.map((n) => n[0] + start), N = near.filter((n) => n[3] !== 'g').map((n) => n[0] + start);   // A: every note, the optional ones too
  const inside = A.filter((t) => t > a - 0.04 && t < b + 0.04).length;
  const free = T.filter((t) => !A.some((n) => Math.abs(n - t) <= 0.035));
  if (free.length < DOUBLED.MIN_FREE || N.length < DOUBLED.MIN_WRITTEN) return null;
  const s0 = Math.max(0, Math.round((a - 0.5) * SR)), seg = y.subarray(s0, Math.min(y.length, Math.round((b + 0.5) * SR))), bands = [levels(seg, LOW), levels(seg, HIGH)];
  const R = free.map((t) => rise(bands, t - s0 / SR)).filter(Number.isFinite), W = N.map((t) => rise(bands, t - s0 / SR)).filter(Number.isFinite);
  if (R.length < DOUBLED.MIN_FREE || W.length < DOUBLED.MIN_WRITTEN) return null;
  const i0 = Math.round((a - s0 / SR) / SEC), i1 = Math.min(bands[0].length, Math.round((b - s0 / SR) / SEC)), V = bands[0].slice(i0, i1).sort(), depth = V.length ? V[Math.floor(V.length * 0.9)] - V[Math.floor(V.length * 0.1)] : 0;
  return { times: (span.count || T.length) / Math.max(1, inside), depth, free: R.length, quiet: median(R), loud: R.filter((r) => r > 3).length / R.length, written: median(W) };
}
export function doubledStrokes(y, res) {   // the spans to drop, each with what was measured
  if (!DOUBLED.ON) return [];
  return (res.tremolo || []).map((span) => ({ span, e: strokeEvidence(y, span, res.notes || [], res.start || 0) }))
    .filter(({ e }) => e && e.quiet <= DOUBLED.QUIET && e.loud <= DOUBLED.LOUD && e.written - e.quiet >= DOUBLED.GAP
      && e.times >= DOUBLED.TIMES && e.depth >= DOUBLED.DEPTH);
}
