// KEY_WITNESS (2026-12-18, Builder 4): where the player's notes are WRITTEN, whatever his oud's tuning.
// The reader hears the sounds, not the fingering: one maqam on tonic T at tuning offset d and on T - x at d + x are the same
// sounds (docs/memory/core/decisions.md, 2026-11-30), so readTuning CHOOSES the usual key. That choice is wrong when the oud
// is tuned far down (a posted recording 3.3 half steps low) or when its open strings sit one string over (string 1 tuned to
// فا: the whole song is read 5 half steps off). Two witnesses from the sound decide when the choice must move:
//   1. the open strings: an open string lands on the same pitch every time, a pressed note does not (pitch scatter, cents).
//      For a move x of the names, how much steadier the notes that would be open strings (do sol re, and the six-string chain
//      do sol re la fa do) are than the pressed ones. Port of tools/lab/exam/open_strings.py.
//   2. the neck: in first position the notes lie from the fifth course up to a fifth above string 1 (midi 41..67 on a
//      normal oud, 36.. when the low courses are played as open strings): a move must not push the tune out of reach.
//      Port of tools/lab/exam/key_witness.py.
// A wrong move is worse than no move: every guard below that fails keeps the reading as it is and says why.
// Guards added after the second held-out run (2 false moves, both on few different notes; on one "no move" had no score):
//   MIN_NAMES different note names, MIN_OPEN steady candidates, "no move" must be scorable, the move must land on a
//   usual home of the same notes.
// ON false: analyze() does not call it, every reading is exactly as before.
// ON since 2026-12-18 (build 912; the owner: "we need to find a maqam fix high priority , no manual key"): the judge's run
// (judge/key-on-910, each recording read in its own process, OFF against ON, beside the maqam namer): شكواي notes right
// 1 -> 247 of 276 and "Bayati on sol" (sure, wrong key) -> "Bayati on re" (sure, right); اعبر "Saba on re" -> "Saba on la"
// (right), strokes 140 of 161 both; حب من تحب, محتار 3 and 4 identical, no move; the open exam's dev half (72 readings)
// identical in every field; tremolo exam 34 of 34 both; 0 false moves. Only the final-notes hook runs (FIRST stays false).
export const KEY_WITNESS = { ON: true, MARGIN: 0.1, FULL: true, HIGH: 3.0, LOW: -3.6, REG_MIN: 50, VETO: 0.02, MIN_NAMES: 7, MIN_OPEN: 2, MIN_GAP: 0.15, FAST: true, FIRST: false, UP_PROOF: true, SPAN_MIDI: true, ORN_MIDI: true, TUNE_RANGE: true, UP_MAX: 1.0, STEADY_REL: 0.6, FLAT: 1.0, FLAT_N: 2 };   // FIRST: the old hook on the first names (Builder 4), kept for the lab; the app uses the final-notes hook   // FAST: the final-notes hook measures the scatter with f0Fast (same decisions on every set, 20x faster)
// UP_PROOF (2026-12-19, Builder 11, OFF): the reader's KEY check (js/upload-analyze.js KEY_ON) may tune the oud UP (k < 0) on
// one sign only: the app's key list has gaps (high sol, high la half-flat), so the usual reading "drops" picks. A melody on
// strings 1-2 of an oud tuned DOWN 2.29 has the same gaps (its true high notes are those keys), so the KEY check moved every
// such made piece up 3 or 1 half steps and wrote it 5 or 3 half steps off (fast benchmark, 3 of its 4 low pieces; readTuning
// itself had them right). Measured on every cached reading of build 912: the real recordings it moved up (حب من تحب whole
// +3, محتار +1) have their open strings exactly where the up reading puts them (witness 1 = 0); the made low pieces do not
// (witness 1 = 2, 4, 2, 5, 7). So with UP_PROOF an up move of the KEY check stands unless witness 1 names another place for the
// open strings (a number other than 0; when it can name nothing the move stands, as before); then it is undone: the reading
// returns to readTuning's own, the oud tuned down, as the gate of 2026-11-30 asks. Needs the pick's shift before the KEY
// check, which readTuning adds as keyQuick[2] when this switch is on. false = as before.
// UP_PROOF ON since 2026-12-19 (build 913): Builder 11's run (fix/lowkey, OFF against ON on the cached 912 readings): fast
// benchmark made-dev right and sure 215 -> 419, wrong sure 220 -> 16; made-held 106 -> 249, wrong sure 214 -> 71; missed and
// extra unchanged; 0 false moves on real recordings (حب من تحب whole, شكواي, اعبر, محتار 3 and 4, the owner's clip 1 identical);
// certain real songs 209 of 244 identical; tremolo exam 34 of 34.
// TUNE_RANGE (2026-12-19, Builder 17, OFF; the owner: any tuning reference is normal, 390, 400 or 440 Hz, and "It should
// always find the maqam right"): witness 1 looks for the open strings only where an oud can be tuned. The chain of
// open strings is a chain of fourths, so a move x and x + 5 always share two of the three strings (strings 1-2 at x are
// strings 2-3 at x + 5). Measured on a teacher's video (دمعة حزن, oud 3.17 half steps low, all on strings 1-2): his open
// strings 1 and 2 are the two steadiest notes of the whole recording (2.2 and 5.2 cents, 132 and 92 notes) and sit at -3,
// but witness 1 took +2 (oud 1.83 half steps HIGH, strings 2-3): at -3 the would-be open string 3 is the speech in his
// spoken intro (10 notes, 46.6 cents), which pulled -3 down (score 0.59 against 1.21). Then "only 1 steady open-string note
// at +2" refused every move, and the song was written in mi (Kurd on mi) instead of sol. No oud is tuned 2 half steps UP
// (A = 494 Hz); people tune DOWN (390, 400, 415 Hz). ON: (1) the best move is taken only among tunings from LOW to UP_MAX
// half steps (the فا-string reading of +5 kept as before; no move is always allowed); (2) a note counts as a steady open
// string at STEADY_REL times the recording's own pressed-note scatter (median) when that is above 3 cents (an echoing
// room or a course whose two strings beat makes every note less steady; the open strings stay the steadiest); (3) a steady
// low note under the neck's reach is an open low course (strings 5 and 6 are tuned many ways) and is not counted out of reach;
// (4) FLAT: 2 pressed names at 1 cent or less (a made, separated or pitch-corrected copy) refuse a move. OFF: as before.

const TOP3 = [60, 55, 50], FULL6 = [60, 55, 50, 45, 41, 36];
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const SOLFA = ['do', 'doS', 're', 'miB', 'mi', 'fa', 'faS', 'sol', 'laB', 'la', 'si', 'siN'];

// the exact pitch of a note: the f0 within half a step of m whose partials 1-6 (under 5 kHz) hold the most energy, in a
// Hann window of L s starting at t (direct DFT at each partial; open_strings.py f0() did the same on a 2^17 FFT)
export function f0At(y, sr, t, m, L = 0.12, span = 0.5) {
  const a = Math.round(t * sr), n = Math.round(L * sr);
  if (a < 0 || a + n > y.length || n < 64) return null;
  const w = new Float64Array(n); for (let i = 0; i < n; i++) w[i] = y[a + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1)));
  const mag = (f) => { let re = 0, im = 0; const d = (2 * Math.PI * f) / sr; for (let i = 0; i < n; i++) { re += w[i] * Math.cos(d * i); im -= w[i] * Math.sin(d * i); } return Math.hypot(re, im); };
  let best = null;
  for (let c = -span; c <= span + 1e-9; c += 0.01) {
    const f = hz(m + c); let e = 0;
    for (let h = 1; h <= 6; h++) if (f * h < Math.min(5000, sr / 2)) e += Math.log(mag(f * h) + 1e-9) / h;
    if (!best || e > best[0]) best = [e, m + c];
  }
  return best[1];
}

// KEY_FAST (2026-12-18, Builder 4b): the same pitch as f0At from ONE zero-padded FFT of the same Hann window (2^15 points),
// the magnitude at each partial read between bins by a parabola; the same search, the same score, and NO quality gate (the
// outside reviewer's fastF0At dropped 6 of 60 notes by its SNR gate and the scatter lost شكواي's steady low string).
const FFT_N = 1 << 15, TW = (() => { const c = new Float64Array(FFT_N / 2), s = new Float64Array(FFT_N / 2); for (let i = 0; i < FFT_N / 2; i++) { c[i] = Math.cos((2 * Math.PI * i) / FFT_N); s[i] = -Math.sin((2 * Math.PI * i) / FFT_N); } return [c, s]; })();
const FFT_RE = new Float64Array(FFT_N), FFT_IM = new Float64Array(FFT_N);
function fftMag(w) {
  const N = FFT_N, re = FFT_RE, im = FFT_IM; re.fill(0); im.fill(0); re.set(w.length > N ? w.subarray(0, N) : w);
  for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { const t = re[i]; re[i] = re[j]; re[j] = t; } }
  for (let len = 2; len <= N; len <<= 1) {
    const h = len >> 1, st = N / len;
    for (let i = 0; i < N; i += len) for (let k = 0; k < h; k++) {
      const wr = TW[0][k * st], wi = TW[1][k * st], a = i + k, b = a + h;
      const xr = re[b] * wr - im[b] * wi, xi = re[b] * wi + im[b] * wr;
      re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
    }
  }
  const mag = new Float64Array(N / 2 + 1); for (let k = 0; k <= N / 2; k++) mag[k] = Math.hypot(re[k], im[k]);
  return mag;
}
export function f0Fast(y, sr, t, m, L = 0.12, span = 0.5) {
  const a = Math.round(t * sr), n = Math.round(L * sr);
  if (a < 0 || a + n > y.length || n < 64 || n > FFT_N) return null;
  const w = new Float64Array(n); for (let i = 0; i < n; i++) w[i] = y[a + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1)));
  const mag = fftMag(w);
  const at = (f) => { const x = (f * FFT_N) / sr, k = Math.round(x); if (k < 1 || k >= mag.length - 1) return mag[Math.min(mag.length - 1, Math.max(0, k))];
    const d = x - k, y0 = mag[k - 1], y1 = mag[k], y2 = mag[k + 1]; return y1 + 0.5 * d * (y2 - y0) + 0.5 * d * d * (y2 - 2 * y1 + y0); };
  let best = null;
  for (let c = -span; c <= span + 1e-9; c += 0.01) {
    const f = hz(m + c); let e = 0;
    for (let h = 1; h <= 6; h++) if (f * h < Math.min(5000, sr / 2)) e += Math.log(Math.max(at(f * h), 0) + 1e-9) / h;
    if (!best || e > best[0]) best = [e, m + c];
  }
  return best[1];
}
export const scatterFast = (y, sr, notes, off) => scatterOf(y, sr, notes, off, f0Fast);

// per note name (midi of the written name): [count, robust scatter in cents] of the exact pitches of its notes
// notes: [[t (s, in y), name midi]] in time order; off: the sounding pitch is name + off
export function scatterOf(y, sr, notes, off, pf = f0At) {
  const by = new Map();
  notes.forEach(([t, m], i) => {
    const nx = i + 1 < notes.length ? notes[i + 1][0] : t + 1;
    if (nx - t < KEY_WITNESS.MIN_GAP) return;
    const v = pf(y, sr, t + 0.04, m + off, Math.min(0.14, nx - t - 0.04));
    if (v != null) { const k = Math.round(m * 10) / 10; if (!by.has(k)) by.set(k, []); by.get(k).push(v); }
  });
  const out = new Map();
  for (const [m, v] of by) {
    if (v.length < 3) continue;
    const s = [...v].sort((a, b) => a - b), med = s[s.length >> 1] * (s.length % 2) + (s.length % 2 ? 0 : (s[s.length / 2 - 1] + s[s.length / 2]) / 2);
    const d = v.map((x) => Math.abs(x - med)).sort((a, b) => a - b);
    const md = d.length % 2 ? d[d.length >> 1] : (d[d.length / 2 - 1] + d[d.length / 2]) / 2;
    out.set(m, [v.length, v.length > 3 ? 100 * 1.48 * md : 100 * 1.48 * d[1]]);
  }
  return out;
}

// how much steadier the would-be open strings (chain + x) are than the rest; null when either side has under 2 names
export function chainScore(c, x, chain) {
  const op = chain.map((q) => q + x), L = (s) => Math.log(Math.max(s, 1) + 1.5);
  const o = [], p = [];
  for (const [m, [n, s]] of c) (op.some((q) => Math.abs(m - q) < 0.15) ? o : p).push([L(s), Math.min(n, 12)]);
  if (o.length < 2 || p.length < 2) return null;
  const avg = (z) => z.reduce((a, [u, w]) => a + u * w, 0) / z.reduce((a, [, w]) => a + w, 0);
  return avg(p) - avg(o);
}
export function bestMove(c, chain, ok = null) {   // ok (TUNE_RANGE): which moves may be named
  const S = []; for (let k = -5; k <= 7; k++) { if (ok && k !== 0 && !ok(k)) continue; const s = chainScore(c, k, chain); if (s != null) S.push([k, s]); }
  if (!S.length) return { x: null, s: null, s0: null };
  S.sort((a, b) => b[1] - a[1] || a[0] - b[0]);   // a tie goes to the lowest move, as open_strings.py's stable sort
  const z = S.find(([k]) => k === 0);
  return { x: S[0][0], s: S[0][1], s0: z ? z[1] : null };
}
const lowOpen = (c, x) => [...c].some(([m, [n, s]]) => n >= 3 && s <= 3 && [41, 36].some((q) => Math.abs(m - (q + x)) < 0.15));
export function neck(midis, x, low = false) {
  if (!midis.length) return 0;
  const lo = (low ? 36 : 41) + x, hi = 67 + x;
  return midis.filter((m) => m >= lo - 0.3 && m <= hi + 0.3).length / midis.length;
}
// how far the oud sounds from a normal one after a move x, and whether string 1 is read as فا
export function soundsAt(off, x) { return ((((off + x + 6) % 12) + 12) % 12) - 6; }

// TUNE_RANGE: the steady limit in cents: rel x the median scatter of the names that are not open strings at x (3 or more
// notes each), never under 3 (the old fixed limit)
export function steadyLimit(c, x, rel) {
  const p = [...c].filter(([m, [n]]) => n >= 3 && !FULL6.some((q) => Math.abs(m - (q + x)) < 0.15)).map(([, [, s]]) => s).sort((a, b) => a - b);
  return p.length ? Math.max(3, rel * p[p.length >> 1]) : 3;
}
// the decision: { move, x1 (witness 1's own best), why }
export function decide(c, midis, off, opt = KEY_WITNESS) {
  const names = new Set(midis.map((m) => Math.round(m * 10) / 10)).size;
  const okX = opt.TUNE_RANGE ? (k) => { const t = soundsAt(off, k); return t >= (opt.LOW ?? -6) && (t <= opt.UP_MAX || ((k % 12) + 12) % 12 === 5); } : null;   // TUNE_RANGE
  const w1 = bestMove(c, TOP3, okX), x1 = w1.x;
  const no = (why) => ({ move: 0, x1, why });
  if (x1 == null || x1 === 0) return no('the open strings are where a normal oud has them (no move)');
  if (names < opt.MIN_NAMES) return no(`only ${names} different notes: too few to tell the strings apart`);
  if (w1.s0 == null) return no('"no move" cannot be scored on these notes, so a move cannot be shown to be better');
  if (w1.s - w1.s0 < opt.MARGIN) return no(`the open strings name ${x1 > 0 ? '+' : ''}${x1} by only ${(w1.s - w1.s0).toFixed(2)} over no move`);
  const lim = opt.TUNE_RANGE ? steadyLimit(c, x1, opt.STEADY_REL) : 3;   // TUNE_RANGE: steady against the recording's own pressed notes
  const steady = [...c].filter(([m, [n, s]]) => n >= 3 && s <= lim && TOP3.some((q) => Math.abs(m - (q + x1)) < 0.15)).length;
  if (steady < opt.MIN_OPEN) return no(`only ${steady} steady open-string notes at ${x1 > 0 ? '+' : ''}${x1}`);
  // TUNE_RANGE: a sound whose PRESSED notes are as steady as open strings (FLAT_N names at FLAT cents or less: a made piece,
  // a separated or pitch-corrected copy) cannot show where the open strings are
  if (opt.TUNE_RANGE && opt.FLAT_N) { const fl = [...c].filter(([m, [n, s]]) => n >= 3 && s <= opt.FLAT && !FULL6.some((q) => Math.abs(m - (q + x1)) < 0.15)).length;
    if (fl >= opt.FLAT_N) return no(`${fl} pressed notes are as steady as open strings: this sound cannot show where the open strings are`); }
  if (opt.FULL) { const xf = bestMove(c, FULL6, okX).x; if (xf !== x1) return no(`the six strings name ${xf == null ? 'nothing' : (xf > 0 ? '+' : '') + xf}, not ${x1 > 0 ? '+' : ''}${x1}`); }
  const t = soundsAt(off, x1), fa = ((x1 % 12) + 12) % 12 === 5;
  // LOW (2026-12-18, Builder 4b): nor below the lowest tuning the reader itself allows (readTuning: an oud is read tuned down
  // by 3.6 half steps at most, gate 2026-11-30). Found by a false -5 on a short take of a normal oud (Builder 4b's first run)
  if (opt.LOW != null && t < opt.LOW) return no(`${x1 > 0 ? '+' : ''}${x1} would make the oud sound ${(-t).toFixed(1)} half steps low`);
  if (opt.HIGH != null && t >= opt.HIGH && !fa) return no(`${x1 > 0 ? '+' : ''}${x1} would make the oud sound ${t.toFixed(1)} half steps high`);
  // REGISTER (2026-12-18, Builder 4b): where the tune lives on the neck. At the right key the middle note of every recording
  // with a known key (hard card, held-out 3, exam dev: 110 readings) is ري (50) or higher: tunes live on strings 1 to 3. A
  // move that puts the middle note below ري is refused (found on a video-maker reading, Bayati on ري at offset 0, that the
  // open strings alone moved +5 into Bayati on لا with the middle note on دو 48; its truth is not known).
  if (opt.REG_MIN != null && midis.length) { const s = [...midis].sort((p, q) => p - q), md = s[Math.floor(s.length / 2)] - x1;
    if (md < opt.REG_MIN) return no(`${x1 > 0 ? '+' : ''}${x1} would put the middle of the tune on ${md.toFixed(1)}, below the ري string`); }
  // TUNE_RANGE: a steady low note under the neck's reach is an open low course, whatever it is tuned to (strings 5 and 6
  // are tuned to فا, صول, ري, دو ...): its notes count as in reach, for the move and for no move alike
  const lowC = opt.TUNE_RANGE ? (x) => { const lo = (lowOpen(c, x) ? 36 : 41) + x - 0.3; return new Set([...c].filter(([m, [n, s]]) => m < lo && n >= 3 && s <= lim).map(([m]) => m)); } : null;
  const nk = (x) => { const L = lowC && lowC(x); return neck(L && L.size ? midis.filter((m) => !L.has(Math.round(m * 10) / 10)) : midis, x, lowOpen(c, x)); };
  const n1 = nk(x1), n0 = nk(0);
  if (n1 < n0 - opt.VETO) return no(`the neck speaks against ${x1 > 0 ? '+' : ''}${x1} (${n1.toFixed(2)} of the notes in reach, ${n0.toFixed(2)} without a move)`);
  return { move: x1, x1, why: 'both witnesses' };
}

// the tuning in plain words (x: the move applied, 0 when none)
export function words(off, x) {
  let t = soundsAt(off, x), fa = false;
  const five = ((x % 12) + 12) % 12 === 5;
  if (five && t > 1 && t < 3) return `either his oud sounds about ${Math.round(t)} half steps high, or string 1 is فا and it sounds about ${Math.round(5 - t)} half steps low (the sound cannot tell which)`;
  if (five && t >= 3) { t -= 5; fa = true; }   // no oud is tuned up 3 or more half steps: string 1 is فا (شكواي)
  const r = Math.round(Math.abs(t));
  const s = r === 0 ? 'his oud sounds like a normal oud' : `his oud sounds about ${r} half step${r === 1 ? '' : 's'} ${t < 0 ? 'low' : 'high'}`;
  return s + (fa ? '; his open strings sit one string over (string 1 may be فا)' : '');
}

// KEY_LAST (2026-12-18, Builder 4b): the witnesses run where they were proven, on the reader's FINAL notes (after every
// cleaning pass), and a move renames the finished reading. Why: run on the first names (the hook below), the neck guard
// blocked both +5 moves of the hard card (اعبر: 15 % of the first names lie out of reach against 0-3 % of the final names;
// شكواي: the scatter of the first picks under a hand drum has no steady low open string). A move by x changes no sound:
// every note is written x half steps lower and the offset rises by x, so the rename is exact (whole half steps) and needs no
// second naming. The rename covers every key name in the result (notes, tremolo spans, The Ear's lists), never the
// switches. A move that would leave a main note without an app key is refused (a note is never dropped or moved an octave).
// H: { win, shift, PREF, FAMILIES, USUAL_TONICS, FAM_LABEL } from the reader. dry: decide and report, change nothing (lab).
export function lastEvidence(res, appKeys) {
  const named = (res.notes || []).filter((n) => appKeys[n[1]] && appKeys[n[1]].midi != null);
  return { notes: named.map((n) => [(res.start || 0) + n[0], appKeys[n[1]].midi]), midis: named.filter((n) => n[3] !== 'g').map((n) => appKeys[n[1]].midi) };
}
export function keyNameMap(appKeys, x, PREF) {
  const order = [...PREF.filter((k) => appKeys[k]), ...Object.keys(appKeys).filter((k) => !PREF.includes(k))], map = new Map();
  // the nearest key within 0.3 half step, in PREF order on a tie (the reader's keyOf): the app's quarter tones are not all
  // at .5 (mi half-flat 51.3, la half-flat 56.5), so a whole-step move of a quarter tone lands up to 0.2 from its key
  for (const [k, v] of Object.entries(appKeys)) if (v && v.midi != null) {
    let best = null; for (const q of order) { const d = Math.abs(appKeys[q].midi - (v.midi - x)); if (appKeys[q].midi != null && d <= 0.3 && (!best || d < Math.abs(appKeys[best].midi - (v.midi - x)) - 1e-9)) best = q; }
    map.set(k, best);
  }
  return map;
}
// homes the moved reading on a usual tonic of the same notes (the family first, then the others in name order)
export function rehome(win, x, H) {
  const pc = (v) => ((v % 12) + 12) % 12, setOf = (fam, t) => H.FAMILIES[fam].map((i) => pc(t + i)).sort((a, b) => a - b).join(',');
  const want = setOf(win.fam, win.tonic - x);
  const fams = Object.keys(H.FAMILIES).filter((f) => f !== 'Sikah').sort((a, b) => (a === win.fam ? -1 : b === win.fam ? 1 : a < b ? -1 : 1));
  for (const f of fams) for (const t of H.USUAL_TONICS[f] || []) if (setOf(f, t) === want) return { fam: f, tonic: t };
  return null;
}
const KEEP = new Set(['switches', 'maqam', 'maqamFamily', 'tonic', 'maqamOr', 'fits', 'keyWitness', 'homeSound', 'oud']);
// SPAN_MIDI (2026-12-19, Builder 12, OFF): the rename moves every key NAME but left the tremolo spans' numeric pitches (midi,
// midi2, midis) where they were, so after a move of x the span named do still said 55 (sol): the app's span tests
// (js/ear.js inTrem, js/library.js tremSpan, js/app.js playback) and the benchmark compare that number. Measured on the fast
// benchmark (made-held, live 913): 10 of 38 true tremolo spans were found by the finders, named right, and lost only by this
// (song-high-drum-low, moved -5). ON: the span pitches move with their names (each - x). OFF: as before.
// JUDGED (fast benchmark, cached readings + this correction, the same as the switch; notes unchanged): made-dev spans found
// 12 -> 18 of 27, false 13 -> 7; made-held 0 -> 2 of 38, false 7 -> 5; tremolo exam 34 of 34; the owner's tremolo clip
// not moved by the witness (unchanged).
// ON since 2026-12-19 (build 914): a live bug (the app's span tests read sp.midi); judged above by Builder 12 (fix/strokes
// 8419e90), checked again by the 914 release on the fast benchmark with the merged reader.
export function moveSpanPitches(res, x) {
  let n = 0;
  for (const L of [res.tremolo, res.tremDoubled]) for (const sp of L || []) {
    if (typeof sp.midi === 'number') { sp.midi = Math.round((sp.midi - x) * 100) / 100; n++; }
    if (typeof sp.midi2 === 'number') sp.midi2 = Math.round((sp.midi2 - x) * 100) / 100;
    if (Array.isArray(sp.midis)) sp.midis = sp.midis.map((m) => (typeof m === 'number' ? Math.round((m - x) * 100) / 100 : m));
  }
  return n;
}
// ORN_MIDI (2026-12-24, Claude, reading the code; on since build 958): the same fault for ornaments. A note's ornament holds its neighbour note as
// a number (note[4].midi, on the written keys' scale, js/upload-analyze.js ornPass), which stayed in the old key: after a move of
// -2 a grace one half step under its note stood three under it. js/plucks.js plays that number. Saved readings of build 937: 2 of 50
// recordings moved, 3 ornaments in them, all 3 wrong by the 2 half steps. ON: it moves with the names.
export function moveOrnPitches(res, x) {
  const by = (m) => Math.round((m - x) * 100) / 100; let n = 0;
  for (const q of res.notes || []) if (q[4] && typeof q[4].midi === 'number') { q[4].midi = by(q[4].midi); n++; }
  for (const o of res.ornAt || []) if (typeof o[4] === 'number') o[4] = by(o[4]);
  return n;
}
function renameDeep(v, map, seen) {
  if (Array.isArray(v)) { if (seen.has(v)) return v; seen.add(v); for (let i = 0; i < v.length; i++) v[i] = typeof v[i] === 'string' && map.has(v[i]) ? map.get(v[i]) : renameDeep(v[i], map, seen); return v; }
  if (v && typeof v === 'object') { if (seen.has(v)) return v; seen.add(v); for (const k of Object.keys(v)) { if (KEEP.has(k)) continue; const w = v[k]; v[k] = typeof w === 'string' && map.has(w) ? map.get(w) : renameDeep(w, map, seen); } return v; }
  return v;
}
// how many half steps the reader's KEY check tuned the oud UP (0 when it did not): keyQuick[2] is the shift readTuning chose
// before the KEY check (written only with UP_PROOF on); res.shift is the shift the reading ended with
export function upByKey(res) {
  const q = res.keyQuick;
  if (!Array.isArray(q) || q.length < 3 || q[2] == null || res.shift == null) return 0;
  return Math.max(0, Math.round(q[2] - res.shift));
}
export function keyWitnessLast(res, y, sr, appKeys, H, { dry = false, c = null } = {}) {
  const { notes, midis } = lastEvidence(res, appKeys);
  const sc = c || (KEY_WITNESS.FAST ? scatterFast : scatterOf)(y, sr, notes, res.offset), d = decide(sc, midis, res.offset);
  const hist = new Map(); notes.forEach(([, m]) => hist.set(m, (hist.get(m) || 0) + 1));
  const kw = { form: 'last', move: 0, witness1: d.x1, why: d.why, words: words(res.offset, 0), from: null, off: res.offset, scatter: [...sc].map(([m, [n, s]]) => [m, n, Math.round(s * 10) / 10]), names: [...hist] };
  let mv = d.move;
  const u = upByKey(res);
  if (KEY_WITNESS.UP_PROOF && u > 0 && !mv && d.x1 != null && d.x1 !== 0) {   // UP_PROOF: the KEY check's up move is not confirmed by the open strings
    mv = -u; kw.why = `the key check tuned the oud up ${u} half step${u === 1 ? '' : 's'}; the open strings do not confirm it (they name ${d.x1 > 0 ? '+' : ''}${d.x1}), so it is undone`;
  }
  if (mv) {
    const x = mv, to = rehome(H.win, x, H), map = keyNameMap(appKeys, x, H.PREF);
    const lost = (res.notes || []).filter((n) => n[3] !== 'g' && appKeys[n[1]] && !map.get(n[1])).length;
    if (!to) kw.why = `${mv !== d.move ? 'undoing the key check: ' : ''}the open strings name ${x > 0 ? '+' : ''}${x}, but no maqam of these notes has its usual home there`;
    else if (lost) kw.why = `a move of ${x > 0 ? '+' : ''}${x} would leave ${lost} notes without a key on the neck`;
    else {
      if (mv !== d.move) kw.upUndone = u;
      Object.assign(kw, { move: x, words: words(res.offset, x), from: `${H.FAM_LABEL(H.win.fam)} on ${SOLFA[H.win.tonic]}`, to: `${H.FAM_LABEL(to.fam)} on ${SOLFA[to.tonic]}` });
      if (!dry) {
        for (const [k, v] of map) if (!v) map.delete(k);   // a listen-only note with no key keeps its name (none was seen)
        renameDeep(res, map, new Set());
        if (KEY_WITNESS.SPAN_MIDI) moveSpanPitches(res, x);   // SPAN_MIDI (Builder 12, off)
        if (KEY_WITNESS.ORN_MIDI) moveOrnPitches(res, x);
        Object.assign(res, { offset: Math.round((res.offset + x) * 100) / 100, shift: (res.shift || 0) - x, maqam: kw.to, maqamFamily: H.FAM_LABEL(to.fam), tonic: SOLFA[to.tonic], maqamOr: null });
      }
    }
  }
  if (!dry) res.keyWitness = kw;
  return kw;
}

// The hook (js/upload-analyze.js, after the first naming and the KEY check, before anything else uses the names). It reads the
// witnesses on the picks with their FIRST names (measured 2026-12-18 on the hard card: with the reader's names the witness is
// right on 9 of 10 with no false move; with names taken from the pyin window pitch at readTuning it found 7 of 10 and missed
// شكواي and اعبر: those names are too rough for the scatter). When the witnesses agree it returns the moved reading
// { win, keys, km, off, shift } (tonic - x, offset + x, at a usual home of the same notes), and the reader names the notes
// again in it (and drops the 'or' maqam name, read for the other key, as the KEY check does); else null. Either way T.keyWitness = { move, witness1, why, words, from }.
// cur: the reader's reading { win, keys, km, off, shift }; midis: the first name of each pick (midi), aligned with ts.
// helpers H: { scaleKeys, FAMILIES, USUAL_TONICS, FAM_LABEL } from the reader (passed in so this module needs nothing else).
export function keyWitness(T, y, sr, ts, midis, cur, H) {
  const notes = []; ts.forEach((t, i) => { if (midis[i] != null && !isNaN(midis[i])) notes.push([t, midis[i]]); });
  const c = scatterOf(y, sr, notes, cur.off), d = decide(c, notes.map((n) => n[1]), cur.off);
  const hist = new Map(); notes.forEach(([, m]) => hist.set(m, (hist.get(m) || 0) + 1));
  // scatter and names (per name: [count, cents] and [midi, count]) are kept so the rule can be judged again without reading
  const kw = { move: 0, witness1: d.x1, why: d.why, words: words(cur.off, 0), from: null, off: cur.off, scatter: [...c].map(([m, [n, s]]) => [m, n, Math.round(s * 10) / 10]), names: [...hist] };
  T.keyWitness = kw;
  if (!d.move) return null;
  const x = d.move, pc = (v) => ((v % 12) + 12) % 12;
  const setOf = (fam, t) => H.FAMILIES[fam].map((i) => pc(t + i)).sort((a, b) => a - b).join(',');
  const want = setOf(cur.win.fam, cur.win.tonic - x);
  const fams = Object.keys(H.FAMILIES).filter((f) => f !== 'Sikah').sort((a, b) => (a === cur.win.fam ? -1 : b === cur.win.fam ? 1 : a < b ? -1 : 1));
  let to = null;
  for (const f of fams) { for (const t of H.USUAL_TONICS[f] || []) if (setOf(f, t) === want) { to = { fam: f, tonic: t }; break; } if (to) break; }
  if (!to) { kw.why = `the open strings name ${x > 0 ? '+' : ''}${x}, but no maqam of these notes has its usual home there`; return null; }
  const keys = H.scaleKeys(H.FAMILIES[to.fam].map((i) => (to.tonic + i) % 12));
  Object.assign(kw, { move: x, words: words(cur.off, x), from: `${H.FAM_LABEL(cur.win.fam)} on ${SOLFA[cur.win.tonic]}` });
  return { win: to, keys, km: keys.map((k) => k[1]), off: Math.round((cur.off + x) * 100) / 100, shift: (cur.shift || 0) - x };
}
