// DOZAN (24 December 2026, the owner: "whatever tuning you set it to, the app listens to that tuning"): the tuning that is set
// (js/audio.js REF, "A = 390") reaches every place that listens or plays, can be set to the hertz, and is seen in a lesson.
// Each switch OFF = the app before.
export const DOZAN = {
  STEP: true,      // Settings: any whole number from 380 to 460, − and + 1 Hz, the common ones near; the tuner's offer is no longer rounded to them
  SHOW: true,      // a lesson says in which tuning it listens ("A = 390")
  ASK: true,       // a lesson that hears several open strings agree on another tuning asks once; never changes it by itself
  LOW_SET: true,   // Slowly's "a pick of an open string before the first note is a tuning check" knows this oud's own strings 5 and 6
  PLAY_SET: true,  // no recording in another tuning where he has to answer it (call and response, and Hear it in Slowly, In time and By ear); the comparison's oud plays at the recording's pitch
  REC_SET: true,   // Record my oud judges its notes in the set tuning (its tuning check always did)
  FOLLOW: true,    // a tuning changed in another open window is followed at once
};
export const REF_MIN = 380, REF_MAX = 460, REF_NEAR = [440, 432, 420, 415, 400, 390];
export const shiftOf = (hz) => 12 * Math.log2(hz / 440);
/** a pitch counted from 440 (js/tuner.js hzToMidi), as the note of an oud whose A is hz */
export const inSet = (midi440, hz) => midi440 - shiftOf(hz);
/** the tuning of a version's recording in half steps from 440: his uploads carry it, the built-in recordings are tuned to standard */
export const recordingShift = (version) => (Number.isFinite(version?.tuning?.offset) ? version.tuning.offset : 0);
/** does the recording sound in the tuning he plays in? The bar is the quarter-tone bar, 0.3 half steps */
export const recordingFits = (version, hz) => Math.abs(recordingShift(version) - shiftOf(hz)) <= 0.3;
/** said when the app's oud takes the recording's place */
export const appOudSays = (version, hz) => `The recording sounds at A\u00a0=\u00a0${Math.round(440 * 2 ** (recordingShift(version) / 12))}. You hear the app\u2019s oud at A\u00a0=\u00a0${hz}.`;

// ---- ASK: which tuning do the open strings speak for?
// A vote is one asked OPEN string and the pitch heard for it, or a pick nobody asked for that sits on an open string. A finger's
// place says little (no frets), so a fingered note never votes FOR a tuning; a note taken as right against it is a veto.
// The bars are the tuner's own (js/tuner.js REF_ASK): two asked strings 40 cents off or more, or three strings 15 cents or more, all within 20 cents.
export const ASK = { FAR: 0.4, MIN: 0.15, SPREAD: 0.2, REACH: 2.4, VETO: 0.4, KEEP: 40, LOW: 3, LOW_TUNED: 5, TUNED: 0.25 };
const mid = (a) => { const s = [...a].sort((x, y) => x - y), k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };
/** the pick was asked on an open string, and could be that string: how far off it was, else null */
function openOff(p, strings) {
  const w = p.want; if (!w || w.finger || w.under || w.tooLow || !strings.some((s) => s.n === w.string && Math.abs(s.midi - w.midi) < 0.01)) return null;
  const d = p.midi - w.midi; return Math.abs(d) <= ASK.REACH ? d : null;
}
/**
 * picks: [{ midi (in the set tuning), want: the asked note { midi, string, finger } or null, took: it was taken as that note,
 *           take: the number of the take it was heard in }], oldest first
 * strings: this oud's open strings [{ n, midi }]; hz: the tuning that is set
 * -> { hz, cents, ns } or null when it is not sure
 * A string speaks with the newest take it was heard in, and there with its newest right pick: he can have tuned since the older ones,
 * and a refused pick beside a right one was another note. The question comes only on a pick that speaks for it itself.
 */
export function tuningHeard(picks, strings, hz) {
  const P = picks.slice(-ASK.KEEP), asked = new Map(), free = [];
  for (const p of P) {
    const d = openOff(p, strings), n = p.want && p.want.string;
    if (d != null) { let a = asked.get(n); if (!a || a.take !== p.take) asked.set(n, a = { take: p.take, right: null, not: [] }); if (p.took) a.right = d; else a.not.push(d); }
    else if (!p.took || (p.want && Math.abs(p.midi - p.want.midi) > ASK.REACH)) free.push(p);   // an octave of the asked note is taken as it; its pitch can still be another open string
  }
  const votes = [];
  for (const [n, a] of asked) {
    // a refused pick can be another note: it speaks only when the same pitch was heard twice for this string
    const same = a.not.filter((d, i) => a.not.some((e, j) => j !== i && Math.abs(d - e) <= 0.12));
    if (a.right != null) votes.push({ n, d: a.right, asked: true }); else if (same.length) votes.push({ n, d: mid(same), asked: true });
  }
  if (!votes.length) return null;   // picks nobody asked for never start the question: a tune in another key looks the same
  const lead = mid(votes.map((v) => v.d));
  for (const s of strings) {
    if (votes.some((v) => v.n === s.n)) continue;
    const near = free.map((p) => p.midi - s.midi).filter((d) => Math.abs(d - lead) <= ASK.SPREAD / 2);
    if (near.length) votes.push({ n: s.n, d: mid(near), asked: false });
  }
  const all = votes.map((v) => v.d), mean = all.reduce((a, b) => a + b, 0) / all.length;
  if (Math.max(...all) - Math.min(...all) > ASK.SPREAD) return null;
  const last = P[P.length - 1], now = openOff(last, strings), agrees = (d) => Math.abs(d - mean) <= ASK.SPREAD;
  if (now != null ? !agrees(now) : !(free.includes(last) && votes.some((v) => !v.asked && agrees(last.midi - strings.find((s) => s.n === v.n).midi)))) return null;
  const enough = votes.filter((v) => v.asked).length >= 2 ? Math.abs(mean) >= (votes.length >= 3 ? ASK.MIN : ASK.FAR) : votes.length >= 3 && Math.abs(mean) >= ASK.FAR;
  if (!enough || P.some((p) => p.took && p.want && openOff(p, strings) == null && Math.abs(p.midi - p.want.midi) <= ASK.REACH && Math.abs(p.midi - p.want.midi - mean) > ASK.VETO)) return null;
  const to = Math.round(hz * 2 ** (mean / 12));
  if (to < REF_MIN || to > REF_MAX || to === hz) return null;
  return { hz: to, cents: Math.round(mean * 100), ns: votes.map((v) => v.n).sort((a, b) => a - b) };
}
/**
 * One string alone, asked open, heard under itself at the same pitch again and again: an open string cannot be played lower, so the
 * string (or the whole oud) is low, or he plucks another place: a finger on the next string gives the same pitches. So never when
 * that string was right in this take, three times the same pitch, and five when another open string was in tune in this take.
 * Not enough for a tuning; enough to offer the tuner. -> { n, cents } or null
 */
export function stringLow(picks, strings) {
  const last = picks[picks.length - 1], d = last && !last.took ? openOff(last, strings) : null;
  if (d == null || d > -ASK.FAR) return null;
  // the next string down could be it: when it is itself near there, it is not sure
  const n = last.want.string; if (strings.some((s) => s.n !== n && Math.abs(s.midi - last.midi) < 0.35)) return null;
  const take = picks.filter((p) => p.take === last.take && openOff(p, strings) != null), mine = take.filter((p) => p.want.string === n);
  if (mine.some((p) => p.took)) return null;
  const tuned = take.some((p) => p.took && Math.abs(openOff(p, strings)) <= ASK.TUNED);
  return mine.filter((p) => Math.abs(p.midi - last.midi) <= 0.12).length >= (tuned ? ASK.LOW_TUNED : ASK.LOW) ? { n, cents: Math.round(d * 100) } : null;
}
/** the line that stands on the screen, { hz, cents } or { low }: does this newest pick say otherwise? (an open string taken as right) */
export function saysOtherwise(said, p, strings) {
  const d = p.took ? openOff(p, strings) : null; if (d == null) return false;
  return said.hz ? Math.abs(d - said.cents / 100) > ASK.SPREAD : said.low === p.want.string;
}
