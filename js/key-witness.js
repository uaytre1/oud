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
export const KEY_WITNESS = { ON: false, MARGIN: 0.1, FULL: true, HIGH: 3.0, VETO: 0.02, MIN_NAMES: 7, MIN_OPEN: 2, MIN_GAP: 0.15 };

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

// per note name (midi of the written name): [count, robust scatter in cents] of the exact pitches of its notes
// notes: [[t (s, in y), name midi]] in time order; off: the sounding pitch is name + off
export function scatterOf(y, sr, notes, off) {
  const by = new Map();
  notes.forEach(([t, m], i) => {
    const nx = i + 1 < notes.length ? notes[i + 1][0] : t + 1;
    if (nx - t < KEY_WITNESS.MIN_GAP) return;
    const v = f0At(y, sr, t + 0.04, m + off, Math.min(0.14, nx - t - 0.04));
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
export function bestMove(c, chain) {
  const S = []; for (let k = -5; k <= 7; k++) { const s = chainScore(c, k, chain); if (s != null) S.push([k, s]); }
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

// the decision: { move, x1 (witness 1's own best), why }
export function decide(c, midis, off, opt = KEY_WITNESS) {
  const names = new Set(midis.map((m) => Math.round(m * 10) / 10)).size;
  const w1 = bestMove(c, TOP3), x1 = w1.x;
  const no = (why) => ({ move: 0, x1, why });
  if (x1 == null || x1 === 0) return no('the open strings are where a normal oud has them (no move)');
  if (names < opt.MIN_NAMES) return no(`only ${names} different notes: too few to tell the strings apart`);
  if (w1.s0 == null) return no('"no move" cannot be scored on these notes, so a move cannot be shown to be better');
  if (w1.s - w1.s0 < opt.MARGIN) return no(`the open strings name ${x1 > 0 ? '+' : ''}${x1} by only ${(w1.s - w1.s0).toFixed(2)} over no move`);
  const steady = [...c].filter(([m, [n, s]]) => n >= 3 && s <= 3 && TOP3.some((q) => Math.abs(m - (q + x1)) < 0.15)).length;
  if (steady < opt.MIN_OPEN) return no(`only ${steady} steady open-string notes at ${x1 > 0 ? '+' : ''}${x1}`);
  if (opt.FULL) { const xf = bestMove(c, FULL6).x; if (xf !== x1) return no(`the six strings name ${xf == null ? 'nothing' : (xf > 0 ? '+' : '') + xf}, not ${x1 > 0 ? '+' : ''}${x1}`); }
  const t = soundsAt(off, x1), fa = ((x1 % 12) + 12) % 12 === 5;
  if (opt.HIGH != null && t >= opt.HIGH && !fa) return no(`${x1 > 0 ? '+' : ''}${x1} would make the oud sound ${t.toFixed(1)} half steps high`);
  const n1 = neck(midis, x1, lowOpen(c, x1)), n0 = neck(midis, 0, lowOpen(c, 0));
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
