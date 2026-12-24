// SAFE (2026-12-24, order 245): an upload is never lost, never doubled and never silent. Each repair has its own switch;
// off = exactly as before. On one device: localStorage 'oudcoach.safe.<NAME>' = 'true' / 'false'. None of them touches the
// reading: no note, level, maqam or tuning changes. Each fault was made to happen on purpose in the real page first.
export const SAFE = {
  SAVE_AGAIN: true,     // the last step (saving) was refused, as on a full phone: the finished song is kept in memory, said plainly, and saved by a tap; before: the browser's own words, and minutes of reading gone
  ONE_READING: true,    // a second recording chosen while one is read (a song page's "Load the recording"): refused in words, the first goes on; before: the first was dropped, or during the save the second, without a word
  UPDATE_WAITS: true,   // "Tap to update" while a recording is read: said, and the update waits; before: the page was loaded again and the reading was gone (its kept steps belong to the old build)
  KEPT_TRUE: true,      // after a stop: "the notes found so far were kept" only when they are, and of this build; before: always said
};
export function safeOn(key) {
  let v = null;
  try { v = globalThis.localStorage?.getItem('oudcoach.safe.' + key) ?? null; } catch { v = null; }
  return v === 'true' ? true : v === 'false' ? false : !!SAFE[key];
}
// what to say instead of updating now ('' = update)
export const updateWaits = (reading) => (reading && safeOn('UPDATE_WAITS') ? 'Your recording is still being read. Tap to update when it is ready.' : '');
export const SAVE_REFUSED = 'Your song is finished but this phone did not save it. It may be out of space. Free some space without closing the app, then tap Save again.';
