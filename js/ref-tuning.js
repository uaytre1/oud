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

// ---- ASK: which tuning do the open strings speak for?
// A vote is one asked OPEN string and the pitch heard for it, or a pick nobody asked for that sits on an open string. A finger's
// place says little (no frets), so a fingered note never votes FOR a tuning; a note taken as right against it is a veto.
// The bars are the tuner's own (js/tuner.js REF_ASK): two asked strings 40 cents off or more, or three strings 15 cents or more, all within 20 cents.
export const ASK = { FAR: 0.4, MIN: 0.15, SPREAD: 0.2, REACH: 2.4, VETO: 0.4, KEEP: 40 };
const mid = (a) => { const s = [...a].sort((x, y) => x - y), k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };
/**
 * picks: [{ midi (in the set tuning), want: the asked note { midi, string, finger } or null, took: it was taken as that note }], oldest first
 * strings: this oud's open strings [{ n, midi }]; hz: the tuning that is set
 * -> { hz, cents, ns } or null when it is not sure
 */
export function tuningHeard(picks, strings, hz) {
  const P = picks.slice(-ASK.KEEP), asked = new Map(), free = [];
  P.forEach((p, i) => {
    const w = p.want, open = w && !w.finger && !w.under && !w.tooLow && strings.some((s) => s.n === w.string && Math.abs(s.midi - w.midi) < 0.01);
    if (open && Math.abs(p.midi - w.midi) <= ASK.REACH) {
      // a refused pick can be another note: it speaks only when the same pitch was heard twice for this string
      if (p.took || P.some((q, j) => j !== i && q.want && q.want.string === w.string && !q.want.finger && Math.abs(q.midi - p.midi) <= 0.12)) { const a = asked.get(w.string) || []; a.push(p.midi - w.midi); asked.set(w.string, a); }
    } else if (!p.took || (w && Math.abs(p.midi - w.midi) > ASK.REACH)) free.push(p);   // an octave of the asked note is taken as it; its pitch can still be another open string
  });
  const votes = [...asked].map(([n, a]) => ({ n, d: mid(a), asked: true }));
  if (!votes.length) return null;   // picks nobody asked for never start the question: a tune in another key looks the same
  const lead = mid(votes.map((v) => v.d));
  for (const s of strings) {
    if (asked.has(s.n)) continue;
    const near = free.map((p) => p.midi - s.midi).filter((d) => Math.abs(d - lead) <= ASK.SPREAD / 2);
    if (near.length) votes.push({ n: s.n, d: mid(near), asked: false });
  }
  const all = votes.map((v) => v.d), mean = all.reduce((a, b) => a + b, 0) / all.length;
  if (Math.max(...all) - Math.min(...all) > ASK.SPREAD) return null;
  const enough = votes.filter((v) => v.asked).length >= 2 ? Math.abs(mean) >= (votes.length >= 3 ? ASK.MIN : ASK.FAR) : votes.length >= 3 && Math.abs(mean) >= ASK.FAR;
  if (!enough || P.some((p) => p.took && p.want && Math.abs(p.midi - p.want.midi) <= ASK.REACH && Math.abs(p.midi - p.want.midi - mean) > ASK.VETO)) return null;
  const to = Math.round(hz * 2 ** (mean / 12));
  if (to < REF_MIN || to > REF_MAX || to === hz) return null;
  return { hz: to, cents: Math.round(mean * 100), ns: votes.map((v) => v.n).sort((a, b) => a - b) };
}
/**
 * One string alone, asked open, heard at the same wrong pitch twice and under itself: an open string cannot be played lower, so
 * the string (or the whole oud) is low. Not enough for a tuning; enough to say "check your tuning". -> { n, cents } or null
 */
export function stringLow(picks, strings) {
  const last = picks[picks.length - 1], w = last && last.want;
  if (!w || last.took || w.finger || w.under || w.tooLow || !strings.some((s) => s.n === w.string && Math.abs(s.midi - w.midi) < 0.01)) return null;
  const d = last.midi - w.midi; if (d > -ASK.FAR || d < -ASK.REACH) return null;
  // the next string down could be fingered up to that pitch, or be it: when it is itself near there, it is not sure
  if (strings.some((s) => s.n !== w.string && Math.abs(s.midi - last.midi) < 0.35)) return null;
  const same = picks.filter((p) => p.want && p.want.string === w.string && !p.want.finger && Math.abs(p.midi - last.midi) <= 0.12).length;
  return same >= 2 ? { n: w.string, cents: Math.round(d * 100) } : null;
}
