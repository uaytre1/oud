// PLAIN_WORDS (25 December 2026, a fresh reviewer counted 15 words that nobody explains to a beginner): each special word gets its meaning where a beginner
// first meets it, and one thing has one name. Old text and new text side by side; OFF (false) = the old texts, build 979.
export const PLAIN_WORDS = true;
const W = {
  rishaTile: ['Risha strokes', 'Risha = pick'],
  maqamTile: ['One at a time', 'Oud scales'],
  taqsimTile: ['Over a drone', 'Make up a tune'],
  bayatiRow: ['One scale note per cycle (ري up to ري and back). قرار stays on your low string.', 'After each round the next note of the scale, ري up to ري and back. قرار stays on your low string.'],
  maqams: ['Maqams', 'Maqamat'],
  maqamsEarly: ['From stage 2 of your path', 'Oud scales · from stage 2'],
  drone: ['Drone', 'Held note'],
  droneTip: ['Drone on: best with headphones, so the mic hears your oud.', 'Held note on: best with headphones, so the mic hears your oud.'],
  droneHint: ['Hint: it is the home note itself, the drone’s note.', 'Hint: it is the home note itself, the note that is held.'],
  open: ['One string at a time', 'Open = no finger on it'],
};
export const word = (k, on = PLAIN_WORDS) => W[k][on ? 1 : 0];
export const WORD_KEYS = Object.keys(W);
/** the texts that stand in index.html; where: selector → key */
export function plainPage(doc) {
  for (const [q, k] of [['#goRisha small', 'rishaTile'], ['#goMaqam small', 'maqamTile'], ['#goTaqsim small', 'taqsimTile']]) { const e = doc.querySelector(q); if (e) e.textContent = word(k); }
  for (const e of doc.querySelectorAll('small')) if (e.textContent === word('bayatiRow', false)) e.textContent = word('bayatiRow');
}
