// UNSURE_WITNESS (2026-12-19, Builder 16; the owner: "Too many unsure notes that are actual notes played that are getting
// deleted"; "Unsure, I want to get rid of all unsure"; extra and wrong notes "matter the same" as missed). A SECOND, independent
// witness for notes the reader writes heard-only ('g'): a heard-only note is made sure only when the reader's own sieve AND
// this witness agree on it. It confirms or keeps unsure; it never adds, moves or renames a note.
// WHICH NOTES: heard-only notes whose sieve named the written key but whose pYIN or 5 dB rise failed and whose click was under
// 2 dB (fastbench whyHeard 'sieve ok'; js/upload-analyze.js rule A). Notes added later with no witnesses, notes the sieve
// named otherwise and notes demoted by a later rule are never touched.
// THE WITNESS (measured on the note's own sound, js/repick.js namePick with NAMER_DACF PAIR + LAB): pYIN on the raw sound
// after the attack names the written SOUNDING pitch in its octave within AGREE, and nearer it than any other note the
// reading writes OWN times or more (MARGIN: a quarter-tone neighbour is not confirmed); THREE: also the Diff-ACF of the sound
// the stroke ADDS names its pitch class. SCENE: not where the reader's own scene test (js/oud-gate.js classifyScene) hears a
// voice or heavy noise (there pYIN hears the voice or the noise: the made held voice pieces wrote quarter-tone neighbours
// and a sung re; the noisy piece is read in the wrong key, where the sound matches the wrong name).
// MEASURED ALONE first (tools/lab/exam/unsure_study.mjs + unsure_rules.mjs on the cached live-915 readings with the
// after-list; ledger Support/State/exam/unsure/ledger.md). Made sure, right / wrong / extra:
//   made-dev  (204 right, 38 wrong, 7 extra heard-only): sieve alone 139/5/0; this witness (MARGIN, SCENE) 101/0/0; THREE 58/0/0
//   made-held (132 right, 164 wrong, 27 extra): sieve alone 84/55/7; this 35/0/0; THREE 28/0/0 (without SCENE 54/33/1)
//   certain real songs (17 right, 4 wrong heard-only): 4/0/0 both forms
// JUDGED on the fast benchmark (live-915 readings + the after-list, fastbench --unsure --after; wrong, extra, missed and
// tremolo spans unchanged in every row; tremolo exam 34 of 34; a fresh reading with the switch = the post-step):
//   default (sieve ok):  made-dev sure-right 458 -> 559, made-held 256 -> 291, certain real songs 213 -> 217, abor sure 113 -> 117
//   THREE:               made-dev 458 -> 516, made-held 256 -> 284, real 213 -> 217
//   OTHER (+ default):   made-dev 458 -> 583, made-held 256 -> 303, real 213 -> 219 (chosen after the held rows were seen)
// WRITE: into r.promoteAfter ([{t, key}], t relative to r.start), made after The Ear Pass by js/ear.js applyRestrikeAfter,
// as KEY_GATE's demoteAfter: the bench (fastbench --after) applies the same list. ON false: analyze() does not call it.
import { NAMER_DACF, namePick } from './repick.js';
import { scoreOudEvent } from './oud-gate.js';
// JUDGED for build 917 (2026-12-19, the release judge): stays OFF. The fast benchmark passes (a fresh reading of the merged 916
// reader, --after, OFF against ON: made-dev sure-right 458 -> 559, made-held 265 -> 300, certain real songs 213 -> 217 of 244;
// missed, wrong, extra and tremolo spans unchanged; tremolo exam 34 of 34), but the bench never runs The Ear Pass, and through
// the REAL PAGE (Chromium, same file, deterministic on a second run) حب من تحب Player 1, a certain real song, gets one more
// WRONG sure note: chart 11.45 s sol written solL (sure-right 184 -> 185, wrong sure 1 -> 2): after the promoted solL twin at
// 11.09 s a later step renamed the sure sol before it an octave down. On the owner's clip 2: 17 promotions, 15 of them a low
// la sounding with a sure la (octave twins made sure), and 2 notes added in tremolo spans (23.96 s miNH, 42.66 s siQ).
// Next: the witness judged with The Ear Pass (a page or worker run in the bench), and octave twins of a sure note left unsure.
export const UNSURE_WITNESS = { ON: false, AGREE: 0.5, MARGIN: true, OWN: 2, THREE: false, SCENE: true, OTHER: false, CLICK: 1.5 };
// OTHER: also heard-only notes the sieve named OTHERWISE but the reader's own pYIN named as written (whyHeard 'sieve other'):
// there the sieve is the dissent, so the note needs pYIN on its own sound (MARGIN), the Diff-ACF of the sound it ADDS naming
// its class (two readers of the new sound, independent of the reader's pYIN window) AND the pick's treble click of CLICK dB
// (js/oud-gate.js scoreOudEvent hiJump, LATE_STROKES's bar): a ringing note under a stroke has no click of its own.

const fold = (d) => ((d + 6) % 12 + 12) % 12 - 6;
// v: namePick's witnesses; m: the written sounding pitch; own: sounding pitches of the reading's own keys
export function confirms(v, m, own, K = UNSURE_WITNESS) {
  const p = v.praw;
  if (p == null || !(Math.abs(p - m) <= K.AGREE)) return false;
  if (K.MARGIN && own.some((o) => Math.abs(o - m) >= 0.05 && Math.abs(p - o) <= Math.abs(p - m))) return false;
  if (K.THREE && !(v.dacf != null && Math.abs(fold(v.dacf - m)) <= K.AGREE)) return false;
  return true;
}
// y: the reader's 22050 Hz sound; res: the finished reading; appKeys: NOTES; A: { rfft } from js/upload-analyze.js.
// Returns how many notes it confirms (listed in res.promoteAfter).
export function unsureWitness(y, res, appKeys, A, K = UNSURE_WITNESS) {
  res.promoteAfter = [];
  const N = res.notes || [], W = res.witnesses || [];
  if (N.length < 2 || W.length !== N.length) return 0;
  if (K.SCENE && res.scene && (res.scene.speech || res.scene.noisy)) return 0;
  const st = res.start || 0, off = res.offset || 0, mid = (k) => (k && appKeys[k] ? appKeys[k].midi : null);
  const same = (k, key) => mid(k) != null && Math.abs(mid(k) - mid(key)) <= 0.3;
  const cnt = {}; for (const n of N) if (mid(n[1]) != null) cnt[n[1]] = (cnt[n[1]] || 0) + 1;
  const own = Object.keys(cnt).filter((k) => cnt[k] >= K.OWN).map((k) => mid(k) + off);
  // the next stroke: the next written note or a note the after-list will add (LATE_STROKES, MISS2 ...)
  const next = [...N.map((n) => n[0]), ...(res.restrikeAfter || []).map((m) => m.t)].sort((a, b) => a - b);
  const saved = { ...NAMER_DACF }; Object.assign(NAMER_DACF, { ON: true, PAIR: true, LAB: true, AT_NAME: false });
  try {
    N.forEach((n, i) => {
      if (n[3] !== 'g' || mid(n[1]) == null) return;
      const w = W[i] || {};
      const other = !same(w.sieve, n[1]);
      if (other && !(K.OTHER && w.sieve != null && same(w.pyin, n[1]))) return;   // the first witness: the reader's own sieve (OTHER: its pYIN)
      if (!other && same(w.pyin, n[1]) && w.rise != null && w.rise >= 5) return;  // demoted by a later rule: left as it is
      const m = mid(n[1]) + off, nx = next.find((u) => u > n[0] + 0.02);
      const v = namePick(y, st + n[0], m, nx == null ? null : st + nx, A.rfft);
      if (!confirms(v, m, own, other ? { ...K, THREE: true } : K)) return;
      if (other && !(scoreOudEvent(y, st + n[0], 440 * 2 ** ((m - 69) / 12), 22050).hiJump >= K.CLICK)) return;
      res.promoteAfter.push({ t: n[0], key: n[1] });
    });
  } finally { Object.assign(NAMER_DACF, saved); }
  return res.promoteAfter.length;
}
