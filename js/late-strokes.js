// LATE_STROKES (2026-12-19, Builder 12; the owner: "Too many unsure notes that are actual notes played that are getting
// deleted, and it's a big problem on very fast plays, on tremolos"). Strokes of fast runs and tremolos the reader misses,
// added LAST, on the FINISHED notes, so no pick, name, merge or tremolo span of the reading changes.
// Measured first (fast benchmark, made-dev, live 913; tools/lab/exam/lost.mjs): of 348 missed true strokes 156 have no onset
// detector peak and 130 only one (the 2-of-3 rule); 267 of those come under 90 ms after the stroke before, whose sound lifts
// each detector's bar. FAST_PICKS (js/fast-picks.js) added such picks at the START and failed on the held half: the new picks
// re-cut the picks around them. This form adds nothing until the reading is done.
// FIND: three finders, each on its own measure: the reader's three onset detectors with their bars x K, Astra's attack
// measure (js/repick.js attacksAll, SuperFlux) and the reader's strokeAttacks. BOTH: the three lowered detectors agree within
// DET_TOL AND the three finders within FIND_TOL; CLICK: a pick's treble click (scoreOudEvent hiJump, 2.2-7 kHz) of CLICK dB.
// Never within CLEAR of a written note. (Study, made-dev: the finders' agreement, not the gap's shape, tells strokes from
// noise; with BOTH + CLICK 54 of 57 candidates are true strokes.)
// NAME: from the stroke's OWN new sound, Builder 5's namer (js/repick.js namePick, NAMER_DACF with PAIR): Diff-ACF on the
// sound the stroke ADDS and pYIN on the raw sound agree (octave-free) within AGREE; THREE: the summed rise of the new sound
// names the same class; the OCTAVE only from the witnesses (two agree in absolute pitch), never from the note before (the
// namer's fold to the ringing note named a mi as the miHQ above it). Then the reading's own key (written OWN times or more)
// within KEY_TOL. PREV2: else, two of the three witnesses name the class of the note written just before (a re-strike, the
// next stroke of a tremolo): that key. LEAD: not a name of the note before when a note of another key follows within LEAD s.
// No agreeing name: nothing is written.
// WRITE: into r.restrikeAfter (written after The Ear Pass, js/ear.js applyRestrikeAfter) with its own window WIN, so a stroke
// 35-60 ms from a note is not dropped by the 60 ms default. The bench applies the same list (fastbench --after).
// JUDGED (fast benchmark, live 913 + the after-list both sides; post-step on cached readings, the same as the hook):
//   made-dev  sure-right 447 -> 476, missed 326 -> 297, wrong 21+38 and extra 5+7 unchanged; tremolo spans unchanged
//   made-held sure-right 247 -> 275, missed 439 -> 410, wrong sure 87 -> 88, extra sure 19 -> 20 (both at drum hits)
//   certain real songs 213 sure, wrong 3 (unchanged); اعبر strokes with a note 140 -> 141; tremolo exam 34 of 34
//   DRUM (lead's order): with PREV2 the held half kept one more wrong and one more extra, both at drum hits. DRUM on and
//   PREV2 off (the kept defaults): made-dev sure 447 -> 458, missed 326 -> 315; made-held 247 -> 256, missed 439 -> 430;
//   wrong and extra equal to the baseline on both halves; certain songs 213 / wrong 3 unchanged; اعبر 140 -> 141.
//   (DRUM with PREV2: dev 466, held 262 but held extra sure 19 -> 20.)
//   FIRST FORM (any one detector or the three finders, no click, no THREE/PREV2): dev +57 but held wrong +10, extra +17
//   (voice and drum onsets named by the voice's own pitch). Ledger: Support/State/exam/strokes/ledger.md.
// ON false: analyze() does not call it; every reading is exactly as before.
// ON since 2026-12-19 (build 914), with DRUM on and PREV2 off (the kept defaults judged above: made-dev sure 447 -> 458,
// made-held 247 -> 256, wrong and extra unchanged on both halves, certain songs unchanged, tremolo exam 34 of 34; about 6 s
// more on a 3-minute upload). Checked again by the 914 release on the fast benchmark with the merged reader.
import { NAMER_DACF, namePick, attacksAll } from './repick.js';
export const LATE_STROKES = { ON: true, K: 0.5, DET_TOL: 0.03, FIND_TOL: 0.02, CLEAR: 0.03, OWN: 2, KEY_TOL: 0.4, AGREE: 0.5, WIN: 0.03, FAST: 0, BOTH: true, THREE: true, CLICK: 1.5, PREV2: false, LEAD: 0.08, DRUM: true };
// FAST (s, 0 = off): only where the written notes around the candidate are this close (median of the local gaps), as the
// lead's first idea ("only in the gaps a finished fast run or tremolo leaves"); measured on made-dev: it halves the strokes
// found and removes no wrong name, so it is off.

const merge = (ts, gap) => { const o = []; for (const t of [...ts].sort((a, b) => a - b)) if (!o.length || t - o[o.length - 1] > gap) o.push(t); return o; };
const fold = (d) => ((d + 6) % 12 + 12) % 12 - 6;
// the namer's three witnesses -> a sounding midi, or null (R2: no octave from the note before)
export function nameOf(v, K = LATE_STROKES) {
  const d = v.dacf, p = v.praw, ri = v.rise;
  if (d == null || p == null || !(Math.abs(fold(d - p)) <= K.AGREE)) return null;
  if (K.THREE && !(ri != null && Math.abs(fold(ri - p)) <= K.AGREE)) return null;   // THREE: the summed rise names the same note too
  if (Math.abs(d - p) <= K.AGREE) return p;
  if (ri != null && Math.abs(ri - d) <= K.AGREE) return d;
  if (ri != null && Math.abs(ri - p) <= K.AGREE) return p;
  return null;
}
// y: the reader's 22050 Hz sound; res: the finished reading (notes relative to res.start, keys in appKeys, res.offset);
// A: { env, peaks, DETECTORS, FPS, rfft, strokeAttacks } from js/upload-analyze.js. Adds to res.restrikeAfter, lists in
// res.lateStrokes ([t, key] relative to res.start). Returns how many.
export function lateStrokes(y, res, appKeys, A, K = LATE_STROKES) {
  const st = res.start || 0, off = res.offset || 0;
  const G = (res.notes || []).filter((n) => n[1] && appKeys[n[1]]).map((n) => ({ t: st + n[0], key: n[1], m: appKeys[n[1]].midi + off })).sort((a, b) => a.t - b.t);
  res.lateStrokes = [];
  if (G.length < 2) return 0;
  const cnt = {}; for (const g of G) cnt[g.key] = (cnt[g.key] || 0) + 1;
  const own = Object.keys(cnt).filter((k) => cnt[k] >= K.OWN);
  const lowD = A.DETECTORS.map(([k, d, lat]) => A.peaks(A.env[k], d * K.K).map((i) => i / A.FPS - lat));
  const low = merge(lowD.flat(), 0.025), fl = attacksAll(y, A.rfft).map((q) => q.t), sa = A.strokeAttacks(y);
  const C = merge([...low, ...fl, ...sa], 0.020), Gt = G.map((g) => g.t);
  const near = (L, t, w) => L.some((q) => Math.abs(q - t) <= w);
  const keep = [];
  for (const t of C) {
    if (t < Gt[0] - 0.1 || t > Gt[Gt.length - 1] + 0.1 || near(Gt, t, K.CLEAR)) continue;
    const nDet = lowD.filter((L) => near(L, t, K.DET_TOL)).length;
    const d3 = nDet === 3, f3 = near(low, t, K.FIND_TOL) && near(fl, t, K.FIND_TOL) && near(sa, t, K.FIND_TOL);
    if (!(K.BOTH ? d3 && f3 : d3 || f3)) continue;
    if (K.CLICK != null && A.scoreOudEvent && !(A.scoreOudEvent(y, t, 220, 22050).hiJump >= K.CLICK)) continue;   // CLICK: a pick's treble click (2.2-7 kHz) over the 50 ms before
    if (K.FAST) {
      const pi = Gt.filter((q) => q < t).length - 1, gaps = [];
      for (let j = Math.max(1, pi - 3); j <= Math.min(Gt.length - 1, pi + 4); j++) if (j !== pi + 1) gaps.push(Gt[j] - Gt[j - 1]);
      gaps.sort((u, v) => u - v); if (!gaps.length || gaps[gaps.length >> 1] > K.FAST) continue;
    }
    keep.push(t);
  }
  const saved = { ...NAMER_DACF }; Object.assign(NAMER_DACF, { ON: true, PAIR: true, LAB: true, AT_NAME: false });
  try {
    for (const t of keep) {
      const host = [...G].reverse().find((g) => g.t < t - 0.02) || G[0];
      const nx = [...Gt, ...C].filter((u) => u > t + 0.02).reduce((a, b) => Math.min(a, b), Infinity);
      const v = namePick(y, t, host.m, Number.isFinite(nx) ? nx : null, A.rfft), m = nameOf(v, K); if (!own.length) continue;
      let k = null;
      if (m != null) { k = own.reduce((bk, q) => (Math.abs(appKeys[q].midi + off - m) < Math.abs(appKeys[bk].midi + off - m) ? q : bk), own[0]); if (Math.abs(appKeys[k].midi + off - m) > K.KEY_TOL) k = null; }
      // PREV2: no three-witness name, but TWO of the stroke's own witnesses name the pitch class of the note written just
      // before it (a re-strike of the ringing string, or the next stroke of a tremolo): that key (its octave from that note)
      // DRUM: at a drum hit (the reader's own event test: a tek snap or a dum thump at the stroke), only a name all three
      // witnesses give in the SAME octave, never PREV2 (held: faH written as fa, and an extra si, both at drum hits)
      const drum = K.DRUM && A.scoreOudEvent && (() => { const e = A.scoreOudEvent(y, t, 440 * 2 ** ((host.m - 69) / 12), 22050); return e.isTek || e.isDum; })();
      if (drum && k != null && !(v.dacf != null && v.praw != null && v.rise != null && Math.abs(v.dacf - v.praw) <= K.AGREE && Math.abs(v.rise - v.praw) <= K.AGREE)) k = null;
      if (k == null && !drum && K.PREV2 && own.includes(host.key) && [v.dacf, v.praw, v.rise].filter((x) => x != null && Math.abs(fold(x - host.m)) <= K.AGREE).length >= 2) k = host.key;
      if (k == null) continue;
      // LEAD: named as the note before it, and a note of ANOTHER key is written within LEAD s after it: the next note's own
      // attack, under the ringing string, with that note written late (حب من تحب 6.40 and 7.49 s: la named 70 ms before a si)
      if (K.LEAD && k === host.key) { const nn = G.find((g) => g.t > t + 0.005); if (nn && nn.t - t <= K.LEAD && Math.abs(appKeys[nn.key].midi - appKeys[k].midi) >= 0.3) continue; }
      res.lateStrokes.push([Math.round((t - st) * 1000) / 1000, k]);
    }
  } finally { Object.assign(NAMER_DACF, saved); }
  res.restrikeAfter = res.restrikeAfter || [];
  for (const [t, key] of res.lateStrokes) res.restrikeAfter.push({ t, key, win: K.WIN, late: true });
  return res.lateStrokes.length;
}
