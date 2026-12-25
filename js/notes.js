// Where each note is played on a 6-course oud tuned (thinnest first) دو صول ري لا · · فا.
// Songs refer to notes by key. Add a key here when a new song needs a new note.
// midi uses fractional values for quarter tones (مي half-flat = 51.3).
// NAMES_EXPLICIT (2026-12-11): every flat and half-flat carries its sign (مي½♭, لا½♭, مي♭), as the maqam exercises
// always did; before, the songs' مي half-flat and the high مي♭ both showed a plain مي.
// Fingers follow the usual oud rule (owner, 2026-11-23: "فا is third string, second finger"): a whole step above the
// open string = finger 1, three half steps = finger 2 (فا on ري, سي♭ on صول, دو on لا), five = finger 4.
export const NOTES = {
  doSL: { ar: 'دو♯', name: 'Do♯ (low)', midi: 49, string: 4, finger: 3 },
  doS: { ar: 'دو♯', name: 'Do♯', midi: 61, string: 1, finger: 1 },
  reHFL: { ar: 'ري½♭', name: 'Re half-flat', midi: 49.5, string: 4, finger: 4 },
  reHF: { ar: 'ري½♭', name: 'Re half-flat (high)', midi: 61.5, string: 1, finger: 1 },
  reHSL: { ar: 'ري½♯', name: 'Re half-sharp', midi: 50.5, string: 3, finger: 1 },
  reHS: { ar: 'ري½♯', name: 'Re half-sharp (high)', midi: 62.5, string: 1, finger: 2 },
  si:  { ar: 'سي♭', name: 'Si♭', midi: 58,   string: 2, finger: 2 },
  do:  { ar: 'دو',  name: 'Do',  midi: 60,   string: 1, finger: 0 },
  la:  { ar: 'لا',  name: 'La',  midi: 57,   string: 2, finger: 1 },
  sol: { ar: 'صول', name: 'Sol', midi: 55,   string: 2, finger: 0 },
  re:  { ar: 'ري',  name: 'Re',  midi: 50,   string: 3, finger: 0 },
  // real players put the half-flat مي a little under the exact quarter tone (measured: about -20 cents)
  mi:  { ar: 'مي½♭', name: 'Mi half-flat', midi: 51.3, string: 3, finger: 1 },
  fa:  { ar: 'فا',  name: 'Fa',  midi: 53,   string: 3, finger: 2 },
  faL: { ar: 'فا',  name: 'Fa (low)', midi: 41, string: 6, finger: 0, low: true },
  laL: { ar: 'لا',  name: 'La (low)', midi: 45, string: 4, finger: 0, low: true },
  reH: { ar: 'ري',  name: 'Re (high)', midi: 62, string: 1, finger: 1 },
  doL: { ar: 'دو',  name: 'Do (low)', midi: 48, string: 4, finger: 2, low: true },
  laHF: { ar: 'لا½♭', name: 'La half-flat', midi: 56.5, string: 2, finger: 1 },
  miH: { ar: 'مي♭',  name: 'Mi♭ (high)', midi: 63, string: 1, finger: 2 },
  siL: { ar: 'سي♭', name: 'Si♭ (low)', midi: 46, string: 4, finger: 1, low: true },
  // The 8 maqamat (js/songs/maqamat.js) name every flat and half-flat, since one scale has سي♭ and the next سي½♭.
  // Half-flats sit 20 cents under the exact quarter tone, as measured for مي (players put them a little low).
  // Fingers by the rule above; four half steps = finger 3 (فا♯ on ري, سي♮ on صول).
  miQ:  { ar: 'مي½♭', name: 'Mi half-flat', midi: 51.3, string: 3, finger: 1 },
  miB:  { ar: 'مي♭',  name: 'Mi♭', midi: 51,   string: 3, finger: 1 },
  faS:  { ar: 'فا♯',  name: 'Fa♯', midi: 54,   string: 3, finger: 3 },
  solB: { ar: 'صول♭', name: 'Sol♭', midi: 54,  string: 3, finger: 3 },
  laB:  { ar: 'لا♭',  name: 'La♭', midi: 56,   string: 2, finger: 1 },
  siB:  { ar: 'سي♭',  name: 'Si♭', midi: 58,   string: 2, finger: 2 },
  siQ:  { ar: 'سي½♭', name: 'Si half-flat', midi: 58.3, string: 2, finger: 2 },
  siN:  { ar: 'سي♮',  name: 'Si', midi: 59,    string: 2, finger: 3 },
  siLB: { ar: 'سي♭',  name: 'Si♭ (low)', midi: 46, string: 4, finger: 1, low: true },
  miN:  { ar: 'مي♮',  name: 'Mi', midi: 52,    string: 3, finger: 1 },
  // the four-finger warm-up: finger 4 reaches the next open string's note (five half steps)
  solF4: { ar: 'صول', name: 'Sol (string 3)', midi: 55, string: 3, finger: 4 },
  doF4: { ar: 'دو',  name: 'Do (string 2)', midi: 60, string: 2, finger: 4 },
  miHQ: { ar: 'مي½♭', name: 'Mi half-flat (high)', midi: 63.3, string: 1, finger: 2 },
  // Drills and first tunes (js/songs/drills.js, first-tunes.js, 2026-11-24): the oud methods use string 5 tuned to
  // صول (the app's default string 5) and the natural سي on string 4 (a whole step above لا = finger 1).
  solL: { ar: 'صول', name: 'Sol (low)', midi: 43, string: 5, finger: 0, low: true },
  siLN: { ar: 'سي♮', name: 'Si (low)', midi: 47, string: 4, finger: 1, low: true },
  // Songs made from an uploaded recording (2026-11-29, tools/lab/import_to_song.py): the lowest and highest notes of
  // other players and Bayati on مي (فا half-sharp). Low ones are on the deepest strings (their tuning varies).
  doLL: { ar: 'دو', name: 'Do (lowest)', midi: 36, string: 6, finger: 0, low: true },
  reLL: { ar: 'ري', name: 'Re (lowest)', midi: 38, string: 6, finger: 0, low: true },
  miBLL: { ar: 'مي♭', name: 'Mi♭ (lowest)', midi: 39, string: 6, finger: 0, low: true },
  miLL: { ar: 'مي♮', name: 'Mi (lowest)', midi: 40, string: 6, finger: 0, low: true },
  faHSL: { ar: 'فا½♯', name: 'Fa half-sharp (low)', midi: 41.5, string: 6, finger: 1, low: true },
  laBL: { ar: 'لا♭', name: 'La♭ (low)', midi: 44, string: 5, finger: 1, low: true },
  faHS: { ar: 'فا½♯', name: 'Fa half-sharp', midi: 53.5, string: 3, finger: 2 },
  miNH: { ar: 'مي♮', name: 'Mi (high)', midi: 64, string: 1, finger: 3 },
  faH: { ar: 'فا', name: 'Fa (high)', midi: 65, string: 1, finger: 4 },
  laBH: { ar: 'لا♭', name: 'La♭ (high)', midi: 68, string: 1, finger: 4, high: true },
  laH: { ar: 'لا', name: 'La (high)', midi: 69, string: 1, finger: 4, high: true },
  // 2026-12-10 (the owner's audit): scale notes of the usual maqams that had no key, so the upload dropped them silently
  // (Bayati on لا, Rast on دو / صول, Saba on لا need a low سي½♭; almost every maqam reaches a high صول). Half-flats sit 20
  // cents under the quarter tone, as for مي and سي. Low notes are placed on this oud's strings by placeLow; notes above
  // string 1's fourth finger keep finger 4 (a shift up the neck), as faH / laH do.
  doSLL: { ar: 'دو♯', name: 'Do♯ (lowest)', midi: 37, string: 6, finger: 1, low: true },
  miQLL: { ar: 'مي½♭', name: 'Mi half-flat (lowest)', midi: 39.3, string: 6, finger: 2, low: true },
  faSL: { ar: 'فا♯', name: 'Fa♯ (low)', midi: 42, string: 6, finger: 1, low: true },
  laQL: { ar: 'لا½♭', name: 'La half-flat (low)', midi: 44.3, string: 5, finger: 1, low: true },
  siLQ: { ar: 'سي½♭', name: 'Si half-flat (low)', midi: 46.3, string: 4, finger: 1, low: true },
  faHSH: { ar: 'فا½♯', name: 'Fa half-sharp (high)', midi: 65.5, string: 1, finger: 4, high: true },
  faSH: { ar: 'فا♯', name: 'Fa♯ (high)', midi: 66, string: 1, finger: 4, high: true },
  solH: { ar: 'صول', name: 'Sol (high)', midi: 67, string: 1, finger: 4, high: true },
  laQH: { ar: 'لا½♭', name: 'La half-flat (high)', midi: 68.3, string: 1, finger: 4, high: true },
  // HIGH_F5 (2026-12-12, the owner's upload orders item 6: notes above high لا could not be written): every quarter-tone
  // step from لا½♯ up to the high فا (F5, midi 77), so an upload names them. Half-flats 20 cents under the quarter tone (as
  // سي½♭ and مي½♭), the other quarter tones on it (as ري½♭ / فا½♯ above). All on string 1 with finger 4 (a shift up the
  // neck), as faH / laH. Naming only: Write what I play and Move the song name them now; the upload's reading never
  // writes them (js/upload-analyze.js HIGH_F5: with candidates up to فا it wrote octave-up names, made 96.7 -> 96.6).
  laHSH: { ar: 'لا½♯', name: 'La half-sharp (high)', midi: 69.5, string: 1, finger: 4, high: true },
  siBH: { ar: 'سي♭', name: 'Si♭ (high)', midi: 70, string: 1, finger: 4, high: true },
  siQH: { ar: 'سي½♭', name: 'Si half-flat (high)', midi: 70.3, string: 1, finger: 4, high: true },
  siNH: { ar: 'سي♮', name: 'Si (high)', midi: 71, string: 1, finger: 4, high: true },
  siHSH: { ar: 'سي½♯', name: 'Si half-sharp (high)', midi: 71.5, string: 1, finger: 4, high: true },
  doH: { ar: 'دو', name: 'Do (high)', midi: 72, string: 1, finger: 4, high: true },
  doHSH: { ar: 'دو½♯', name: 'Do half-sharp (high)', midi: 72.5, string: 1, finger: 4, high: true },
  doSH: { ar: 'دو♯', name: 'Do♯ (high)', midi: 73, string: 1, finger: 4, high: true },
  reHFH: { ar: 'ري½♭', name: 'Re half-flat (very high)', midi: 73.5, string: 1, finger: 4, high: true },
  reHH: { ar: 'ري', name: 'Re (very high)', midi: 74, string: 1, finger: 4, high: true },
  reHSH: { ar: 'ري½♯', name: 'Re half-sharp (very high)', midi: 74.5, string: 1, finger: 4, high: true },
  miBHH: { ar: 'مي♭', name: 'Mi♭ (very high)', midi: 75, string: 1, finger: 4, high: true },
  miQHH: { ar: 'مي½♭', name: 'Mi half-flat (very high)', midi: 75.3, string: 1, finger: 4, high: true },
  miNHH: { ar: 'مي♮', name: 'Mi (very high)', midi: 76, string: 1, finger: 4, high: true },
  faQHH: { ar: 'فا½♭', name: 'Fa half-flat (very high)', midi: 76.5, string: 1, finger: 4, high: true },
  faHH: { ar: 'فا', name: 'Fa (very high)', midi: 77, string: 1, finger: 4, high: true },
};
// NAME_ISO (2026-12-11, owner's roadmap: "سي♭ shows as ♭سي"): in a right-to-left line the ♭ / ♯ / ½ of a name moved
// to the other side of it. A name with a sign is held left-to-right inside an isolate (U+2066 ... U+2069, invisible), so
// it always reads سي♭ and stays one unit beside other names. Display only: speech and the analysis use n.name / midi.
export const isoName = (ar) => (/[♭♯½♮]/.test(ar) && !ar.startsWith('\u2066') ? '\u2066' + ar + '\u2069' : ar);
// a plain Arabic word inside English text (string 5 = صول · 6 = فا): isolated so the numbers beside it keep their place
export const isoWord = (ar) => '\u2066' + ar + '\u2069';
for (const n of Object.values(NOTES)) n.ar = isoName(n.ar);
// NOTE_NAME (2026-12-12): the one note-name component lives in js/note-name.js; code that builds markup draws a name with
// noteHTML(NOTES.si) / a list with notesHTML([...]) (low register tag قرار with { oct: true }), plain text with arNotes().
export { noteHTML, notesHTML, arNotes, octaveOf, isNoteName } from './note-name.js';
// MAQAM_TONIC_AR (2026-12-12, words critique W5: "Bayati on Re" beside "On ري"): a maqam label as shown, its home note in
// Arabic ("Bayati on Re" -> "Bayati on ري"). The data keeps the Latin name: app.js / coach.js read the tonic from it.
// Uploads (js/my-songs.js TONIC) write "Mi" for the key mi, which is the half-flat مي½♭, and "Si" for siN, the natural.
// SHOW (2026-12-24): what a note or a maqam is called on its way to the eye, each mend with its own switch (false: as build 937).
// HOME_MI: "Mi" as a home note is the plain مي♮ (an upload names it by its pitch class, 4; moved from ري up a whole step the
//   notes are written مي♮ too), only Sikah rests on the half-flat مي½♭. Before, "Kurd on Mi" was shown as "on مي½♭", a note
//   the song does not have. A half-flat home is written "Mi½♭", and the home note is compared to the quarter tone, so a
//   ري½♭ is no longer drawn as the home note of a song on ري.
// EDIT_CLEAN: a note that got its right name in the editor keeps nothing of the wrong one's place. Before, a high note corrected an
//   octave down still said "high up the neck" on the new note's string.
// OWN_NECK: the neck is drawn with this oud's own strings 5 and 6 (Settings), as the words beside it. Before it always took
//   صول and فا: on an oud with string 5 = فا, "صول, finger 1" was drawn on the nut.
// PLACE_TRUE: a note lower than this oud's lowest string has no place on it, and says so ("Lower than string 6"). Before it kept
//   the place of another oud: "String 6 · open" for a دو when that string is فا, also on a five-string oud. The editor says
//   "high up the neck" for a note past the fourth finger, as the lesson does (it said "finger 4").
// MAYBE: a maqam the reading was not sure of is never written as sure. The result card said "possible maqam", but the song's page,
//   its scale card, the list, the lesson, the note sheet and the export then named it plainly.
// HOME_SCALE: the maqam's notes offered in the by-ear lesson stand on the song's own home note (Bayati on صول showed the notes of
//   Bayati on ري), and a scale moved to another home never loses a quarter tone (no key there: no scale, the song's own notes).
// UNSURE_SEEN: with "All notes" on, an upload's unsure notes are practised like the others but keep a "?" beside their place, on the
//   lesson's chips and card and on the note sheet. Before, they stood there exactly as sure ones, on the printed sheet too.
// UNSURE_STROKE: a repeated note shown as one chip (×3) is marked when any of its strokes is unsure ("1 unsure · String 3 · open").
//   Before, one sure stroke took the mark off the whole chip, on the note sheet too.
// MAYBE_GAME: MAYBE in the call-and-response game too: "Possible Bayati on لا"; its hint counts notes "in the scale", not "in Bayati".
// LOW_SAID: a note lower than this oud's lowest string (PLACE_TRUE) carries `tooLow`, and no place in the app calls it an open string or
//   asks to tune one for it: In-time tips, wait mode, the take review, the tuner's "Any note", hints and small labels. Before, a low فا
//   on a five-string oud with string 5 = صول brought "String 5 is low: tune it", which would pull a right string out of tune.
// SF_ALL (24 December, the owner: "it should say string 1, finger 1 ... really simply. S1, F1. Many people don't know the note names"):
//   S2·F1 under every note, on every screen where a note is heard, played or taught, in one form (sfHTML below; its looks: style-sf.css).
//   On for everybody; Settings turns it off (store 'sfAll'), and then every screen is as before. false: no label and no row in Settings.
// SF_CLEAN (24 December, the owner saw 942 on the phone: "too crowded ... implement it very cleanly"): in the lesson the string and finger stand
// ONCE, in the one quiet line under the note, as in ChatGPT's Focus view; the row of notes is names only again. false: as in 942.
// HINT_ROOM (24 December): in Slowly a tall note name no longer covers the line above it (style-sf.css). false: as before.
// MARK_DARK (25 December): in Listen, before Play, the ×N mark on the lit first note is dark (style-study.css). false: cream on cream.
// REFINE (25 December, a fresh reviewer of twelve screens): what was too small, cut or uneven is mended in the same look (style-refine.css). false: build 988.
// SIDE_NECK (25 December): on a phone on its side all six strings stand above the Stop bar (style-lesson.css). false: string 1 lay under it.
// SIDE_GUIDED (25 December, a fresh reviewer): the same in Today's lesson, whose reason takes a row, and on the smallest phones. false: build 980, "Next" lay under the bar there.
// FIVE_NECK (25 December, a fresh reviewer): who says "5 strings" sees a neck with 5 strings, not 6 (js/app.js neckSVG). false: always 6.
// SF_WORDS (25 December, two fresh reviewers: "S2 · F2" is never explained): the first three times a lesson opens, the line under the note is written out,
// "String 2 · finger 2"; after that "S2 · F2" as before. No line is added. false: always the short form.
// PLAY_PLAYS (25 December): the round play button of a song without a recording opened Listen and stayed silent; now it plays. false: as before.
// MAQAM_FEW (25 December): an upload of fewer than 12 sure notes never says "likely" beside its maqam; also songs already saved. false: as in 953.
export const SHOW = { HOME_MI: true, EDIT_CLEAN: true, OWN_NECK: true, PLACE_TRUE: true, MAYBE: true, HOME_SCALE: true, UNSURE_SEEN: true, UNSURE_STROKE: true, MAYBE_GAME: true, LOW_SAID: true, SF_ALL: true, HINT_ROOM: true, MARK_DARK: true, SIDE_NECK: true, REFINE: true, SIDE_GUIDED: true, FIVE_NECK: true, SF_WORDS: true, PLAY_PLAYS: true, SF_CLEAN: true, MAQAM_FEW: true };
const TONIC_AR = { 'Do♯': 'دو♯', Do: 'دو', Re: 'ري', 'Mi♭': 'مي♭', Mi: 'مي½♭', 'Fa♯': 'فا♯', Fa: 'فا', Sol: 'صول', 'La♭': 'لا♭', La: 'لا', 'Si♭': 'سي♭', Si: 'سي♮' };
const TONIC_PC = { Do: 0, Re: 2, Mi: 4, Fa: 5, Sol: 7, La: 9, Si: 11 };
const homeAr = (fam, n, half) => (half ? TONIC_AR[n].replace(/[♭♯♮]|½♭/g, '') + half :   // a quarter-tone home (Sikah, Huzam): 'Mi½♭' -> 'مي½♭'
  n === 'Mi' && !/^sikah$/i.test(fam) ? 'مي♮' : TONIC_AR[n]);
export const maqamLabel = (s) => SHOW.HOME_MI
  ? String(s || '').replace(/(^|\S+ )(on )(Do♯|Do|Re|Mi♭|Mi|Fa♯|Fa|Sol|La♭|La|Si♭|Si)(½[♭♯])?(?![A-Za-z])/g, (m, fam, on, n, half) => fam + on + homeAr(fam.trim(), n, half))
  : maqamLabelWas(s);
/** true for an upload whose maqam the reading was not sure of */
export const maybeMaqam = (song) => SHOW.MAYBE && !!song && !!song.maqam && (song.maqamSure === false || fewForMaqam(song));
/** an upload with too few sure notes to name a maqam (MAQAM_FEW): the namer (js/maqam-name.js) says nothing under 12, so nobody checked the name */
export const fewForMaqam = (song) => SHOW.MAQAM_FEW && !!song && !!song.mine && (song.versions?.[0]?.passes?.[0]?.notes || []).filter((n) => n[3] !== 'g').length < 12;
/** a song's maqam as it is said: "Possible Bayati on ري" when unsure ("Bayati on ري or Kurd on ري" says so itself) */
export const maqamSaid = (song) => { const s = maqamLabel(song && song.maqam); return maybeMaqam(song) && !/ or /.test(s) ? 'Possible ' + s : s; };
/** only its family, for a list: "Bayati", "Possible Bayati", "Bayati or Kurd" */
export function familySaid(song) {
  const s = String((song && song.maqam) || ''); if (!maybeMaqam(song)) return s.replace(/ on .*/, '');
  const f = [...new Set(s.split(' or ').map((x) => x.replace(/ on .*/, '')))]; return f.length > 1 ? f.join(' or ') : 'Possible ' + f[0];
}
/** the home note of "Bayati on Re" as a pitch class in quarter tones (مي½♭ of Sikah: 3.5), or null */
export function homePcOf(s) {
  const m = /(?:^|(\S+) )on (Do|Re|Mi|Fa|Sol|La|Si)(½[♭♯]|[♭♯#])?(?![A-Za-z])/i.exec(s || ''); if (!m) return null;
  const k = m[2][0].toUpperCase() + m[2].slice(1).toLowerCase(), half = m[3] === '½♭' || (k === 'Mi' && !m[3] && /^sikah$/i.test(m[1] || ''));
  return (TONIC_PC[k] + (half ? -0.5 : m[3] === '½♯' ? 0.5 : m[3] === '♭' ? -1 : m[3] ? 1 : 0) + 12) % 12;
}
/** is this pitch the home note (any octave)? to the quarter tone: ري½♭ is not ري */
export const isHomePc = (midi, pc) => pc != null && ((((Math.round(midi * 2) / 2 - pc) % 12) + 12) % 12) === 0;
const maqamLabelWas = (s) => String(s || '').replace(/\bon (Do♯|Do|Re|Mi♭|Mi|Fa♯|Fa|Sol|La♭|La|Si♭|Si)(?![A-Za-z])/g, (m, n) => 'on ' + TONIC_AR[n]);


// Six strings, numbered from the thinnest (string 1, nearest the floor).
// String 5 varies between players, so it can be changed in the tuner.
export const STRINGS = [
  { n: 1, ar: 'دو', name: 'Do',  midi: 60 },
  { n: 2, ar: 'صول', name: 'Sol', midi: 55 },
  { n: 3, ar: 'ري', name: 'Re',  midi: 50 },
  { n: 4, ar: 'لا', name: 'La',  midi: 45 },
  { n: 5, ar: 'صول', name: 'Sol (low)', midi: 43 },
  { n: 6, ar: 'فا', name: 'Fa (low)', midi: 41 },
];
// String 6 also varies (owner's oud, calibration take 2026-11-24: string 5 = فا 41, string 6 ≈ 37).
export const STRING6_OPTIONS = [
  { ar: 'فا', name: 'Fa (low)', midi: 41 },
  { ar: 'مي♮', name: 'Mi (low)', midi: 40 },
  { ar: 'ري', name: 'Re (low)', midi: 38 },
  { ar: 'دو', name: 'Do (low)', midi: 36 },
];
// The low فا and low صول sit on whichever low string the oud has: low فا is string 6 open on most ouds but string 5
// open when string 5 is tuned to فا (the owner's oud); low صول is string 5 open, or string 5 finger 1 above a فا.
// Called by the app with this oud's strings (Settings) before songs are built.
// LOW_PLACE (2026-12-10, the owner's audit: four different low notes all said "string 6 open"): EVERY note under string 4's
// open لا is placed on this oud's own strings 4-6, on the string whose open note lies closest under it (within five half
// steps), the finger by the rule above (a quarter tone takes the finger of the half step above it).
let ownStrings = null;
export function placeLow(strings) {
  ownStrings = strings.map((s) => ({ ...s }));   // OWN_NECK
  const fingerOf = (d) => (d < 0.25 ? 0 : d <= 2.2 ? 1 : d <= 3.2 ? 2 : d <= 4.2 ? 3 : 4);   // half steps above the open string
  const low = strings.reduce((a, b) => (b.midi < a.midi ? b : a));
  for (const k of Object.keys(NOTES)) {
    const m = NOTES[k].midi; if (m >= 45 && k !== 'faL' && k !== 'solL') continue;
    const opts = strings.filter((s) => s.n >= 4 && m - s.midi > -0.3 && m - s.midi < 5.3)
      .map((s) => ({ s, d: m - s.midi })).sort((a, b) => a.d - b.d || b.s.n - a.s.n);
    delete NOTES[k].under; delete NOTES[k].tooLow; if (m < 45) delete NOTES[k].high;
    if (opts.length) { NOTES[k].string = opts[0].s.n; NOTES[k].finger = fingerOf(opts[0].d); }
    else if (SHOW.PLACE_TRUE && m > low.midi) {   // between two strings that lie far apart: past the fourth finger of the lower one
      const s = strings.filter((x) => x.midi < m).reduce((a, b) => (b.midi > a.midi ? b : a)); NOTES[k].string = s.n; NOTES[k].finger = 4; NOTES[k].high = true;
    }
    else if (SHOW.PLACE_TRUE && m < low.midi) { NOTES[k].string = low.n; NOTES[k].finger = 0; NOTES[k].under = true; if (SHOW.LOW_SAID) NOTES[k].tooLow = true; }
  }
}
/** the strings the neck is drawn with: this oud's own (OWN_NECK), a string it does not have as in STRINGS */
export const neckStrings = () => (SHOW.OWN_NECK && ownStrings ? STRINGS.map((s) => ownStrings.find((o) => o.n === s.n) || s) : STRINGS);
/** the pitch of an open string on that neck */
export const openMidi = (n) => neckStrings()[n - 1].midi;
export const STRING5_OPTIONS = [
  { ar: 'صول', name: 'Sol (low)', midi: 43 },
  { ar: 'فا', name: 'Fa', midi: 41 },
  { ar: 'مي♮', name: 'Mi', midi: 40 },
  { ar: 'ري', name: 'Re (low)', midi: 38 },
];

// Standard 6-course Arabic oud tunings (courses 6 & 5 below لا A2 · ري D3 · صول G3 · دو C4):
// S6 must always sit strictly below S5 so the two low courses never merge onto the same note.
export const TUNING_PRESETS_6 = [
  { id: 'do-fa',  ar: 'دو · فا',  en: 'Standard Arabic', s5: 1, s6: 3 },
  { id: 're-fa',  ar: 'ري · فا',  en: 'Bayati bass',     s5: 1, s6: 2 },
  { id: 'fa-sol', ar: 'فا · صول', en: 'Egyptian',        s5: 0, s6: 0 },
  { id: 're-sol', ar: 'ري · صول', en: 'Traditional',     s5: 0, s6: 2 },
  { id: 'do-mi',  ar: 'دو · مي♮', en: 'Syrian / fourths', s5: 2, s6: 3 },
];

// Default lower partner on String 6 for each String 5 choice (prevents S5 and S6 merging onto one pitch):
// S5=صول(43)->S6=فا(41); S5=فا(41)->S6=دو(36, Standard Arabic C2·F2); S5=مي(40)->S6=دو(36); S5=ري(38)->S6=دو(36).
const DEFAULT_S6_FOR_S5 = [0, 3, 3, 3];
export function validS6Index(s5Idx, s6Idx) {
  const s5 = STRING5_OPTIONS[s5Idx] || STRING5_OPTIONS[0];
  const s6 = STRING6_OPTIONS[s6Idx];
  if (s6 && s6.midi < s5.midi) return s6Idx;
  return DEFAULT_S6_FOR_S5[s5Idx] ?? 3;
}

// SF_ALL: the short place of a note. S = string (1 = the thinnest), F = finger. An open string is said in a word ("S2·open"): F0 would ask
// for a finger that does not exist, and S2 alone looks like a label with its end missing. Past the fourth finger: "high"; a note lower than
// this oud: "low" (as the lesson's chips always said).
let sfWanted = false;   // app.js asks the setting at the start; a test or a worker has no labels
export const sfOn = () => SHOW.SF_ALL && sfWanted;
export function setSf(on) { sfWanted = !!on; if (typeof document !== 'undefined') { document.documentElement.classList.toggle('sf-on', sfOn()); document.documentElement.classList.toggle('sf-clean', SHOW.SF_CLEAN); } }
export const sfParts = (n) => (!n || n.string == null ? null : [`S${n.string}`, n.under || n.tooLow ? 'low' : n.high ? 'high' : n.finger ? 'F' + n.finger : 'open']);
/** plain text: "S2·F1" on a chip, "S2 · F1" in a sentence */
export const sfText = (n, dot = ' · ') => { const p = sfParts(n); return p ? p.join(dot) : ''; };
/** the label under a note, '' when it is off. Always left to right, whatever is around it */
export const sfHTML = (n, cls = '', more = '') => { const p = sfOn() && sfParts(n); return p ? `<span class="sf${cls ? ' ' + cls : ''}" dir="ltr"><b>${p[0]}</b><i>·</i><b>${p[1]}</b>${more}</span>` : ''; };

// Name any pitch in quarter tones, Arabic solfège.
// ONE_SIGN_SET (2026-12-12, words critique W3): the signs are ♭ ♯ ♮ ½♭ ½♯ as everywhere else in the app. Before, a pitch
// off the scale was named "ري-", "دو+", "فا#" (a dash, a plus, a hash), and the lesson stripped the +/- so a half-flat ري
// showed as plain ري (a wrong name). A quarter tone above a note is its half-sharp (½♯, نصف دييز), below its half-flat
// (½♭, نصف بيمول); natural مي and سي carry ♮ (the maqamat meet them in three forms). The English names are unchanged.
const QT = [
  ['دو', 'Do'], ['دو½♯', 'Do quarter-sharp'], ['دو♯', 'Do♯'], ['ري½♭', 'Re half-flat'],
  ['ري', 'Re'], ['ري½♯', 'Re quarter-sharp'], ['مي♭', 'Mi♭'], ['مي½♭', 'Mi half-flat'],
  ['مي♮', 'Mi'], ['فا½♭', 'Fa quarter-flat'], ['فا', 'Fa'], ['فا½♯', 'Fa quarter-sharp'],
  ['فا♯', 'Fa♯'], ['صول½♭', 'Sol half-flat'], ['صول', 'Sol'], ['صول½♯', 'Sol quarter-sharp'],
  ['لا♭', 'La♭'], ['لا½♭', 'La half-flat'], ['لا', 'La'], ['لا½♯', 'La quarter-sharp'],
  ['سي♭', 'Si♭'], ['سي½♭', 'Si half-flat'], ['سي♮', 'Si'], ['سي½♯', 'Si quarter-sharp'],
];
export function nameOf(midi) {
  const q = Math.round(midi * 2);
  const idx = ((q % 24) + 24) % 24;
  const [ar, en] = QT[idx];
  return { ar: isoName(ar), en, octave: Math.floor(q / 24) - 1 };
}
