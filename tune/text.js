// Every word the tuning page shows, in one place (the owner, 2026-12-19: "an Arabic interface ... Gemini can translate in
// plain Arabic and Saudi dialect with full context about each"). Each entry: [English, where it shows and what it means].
// The Arabic goes in AR below (key for key); a missing Arabic key falls back to English. {n}, {note}, {c} are filled in
// by the page and must stay as they are. TEXT-FOR-GEMINI.md is made from this file (node tune/make-text-doc.mjs).
export const EN = {
  title: ['Oud Tuner', 'The page title at the top.'],
  sub: ['Tune your oud in a minute. Pluck a string, follow the words.', 'One line under the title on the first screen.'],
  start: ['Start tuning', 'The big button on the first screen. Pressing it turns the microphone on.'],
  allow: ['Your phone will ask to use the microphone: press Allow.', 'Small line under the Start button.'],
  noMic: ['The microphone is off. Allow it in your browser settings, then press Start again.', 'Shown when the person refused the microphone or it could not open.'],
  howTitle: ['How to tune', 'Heading of the short help on the first screen.'],
  how1: ['Hold the oud as you play it, phone close by.', 'Help step 1.'],
  how2: ['Pluck ONE string, open (no finger on the neck), and let it ring.', 'Help step 2. "Open" means no finger pressing the string.'],
  how3: ['Turn its peg a little: the page says if you got closer or further.', 'Help step 3. The peg is the wooden key at the head of the oud that tightens or loosens a string.'],
  how4: ['When the string shows a tick, go to the next string.', 'Help step 4.'],
  lowTitle: ['Your two lowest strings', 'Heading over the choice of how strings 5 and 6 are tuned. Strings 1 to 4 are the same on every oud; 5 and 6 differ.'],
  lowHelp: ['Strings 1 to 4 are the same on every oud. Strings 5 and 6 change from oud to oud: pick yours, or keep the first one if you are not sure.', 'Help text under that heading.'],
  fiveOnly: ['5 strings only', 'A choice for an oud that has no 6th string.'],
  stringN: ['String {n}', 'Label on each string button, e.g. "String 3". Strings are counted from the thinnest (1) to the thickest (6).'],
  pluck: ['Pluck a string', 'Big instruction when nothing is heard.'],
  pluckAgain: ['Pluck it again', 'Big instruction when the string stopped ringing (the last reading stays on screen, faded).'],
  tighten: ['Tighten a little', 'Big instruction when the string is too low: turn the peg to make the string tighter (the note goes up).'],
  tightenMore: ['Tighten more', 'Same, when the string is far too low.'],
  loosen: ['Loosen a little', 'Big instruction when the string is too high: turn the peg to make the string looser (the note goes down).'],
  loosenMore: ['Loosen more', 'Same, when the string is far too high.'],
  inTune: ['In tune', 'Big word when the string is right.'],
  closer: ['Closer: keep turning the same way', 'Shown after a new pluck when the string got nearer to the right note.'],
  further: ['Further: turn the other way', 'Shown after a new pluck when the string moved away from the right note: the person turned the peg the wrong way.'],
  overshot: ['Too far: turn back a little', 'Shown after a new pluck when the person turned past the right note (it was too low, now too high, or the other way).'],
  same: ['About the same', 'Shown after a new pluck when it hardly changed.'],
  tooLow: ['low', 'Left end of the meter (the note is too low).'],
  tooHigh: ['high', 'Right end of the meter (the note is too high).'],
  cents: ['{c} cents', 'Small number under the note: how far from the right note (100 cents = one half step). E.g. "12 cents".'],
  notOpen: ['That is not an open string. Pluck a string with no finger on it.', 'Shown when the sound heard is far from every string.'],
  follow: ['Follow string {n} up to its peg', 'Caption under the oud picture. Peg positions differ from oud to oud, so the person follows the lit string to find its peg.'],
  pegTip: ['Pegs are not in the same place on every oud: follow the string with your finger to its peg.', 'Small tip near the picture.'],
  hear: ['Hear {note}', 'Button that plays the right note so the person can tune by ear too. {note} is the note name, e.g. "Hear دو".'],
  auto: ['Auto', 'Button: the page finds which string is being plucked by itself (on).'],
  autoOff: ['Tap a string to lock it, or Auto to let the page choose.', 'Small help line when a string is locked by tapping.'],
  allDone: ['All strings in tune. Enjoy playing!', 'Shown when every string has its tick.'],
  ref: ['Reference: A = {c} Hz', 'Small setting: the pitch everything is tuned against. 440 is the usual; some players use 432 or a lower one.'],
  lang: ['العربية', 'Button that switches the page language. In the Arabic version it should say "English".'],
};
// Arabic: to be filled from Gemini's translation (plain words, Saudi dialect). Empty until then: the page shows English.
export const AR = {};
// Arabic note names (never translated: they are the names oud players use)
export const NOTE_AR = { 36: 'دو', 38: 'ري', 40: 'مي', 41: 'فا', 43: 'صول', 45: 'لا', 50: 'ري', 55: 'صول', 60: 'دو' };
