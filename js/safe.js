// SAFE (2026-12-24, order 245): an upload is never lost, never doubled and never silent. Each repair has its own switch;
// off = exactly as before. On one device: localStorage 'oudcoach.safe.<NAME>' = 'true' / 'false'. None of them touches the
// reading: no note, level, maqam or tuning changes. Each fault was made to happen on purpose in the real page first.
export const SAFE = {
  SAVE_AGAIN: true,     // the last step (saving) was refused, as on a full phone: the finished song is kept in memory, said plainly, and saved by a tap; before: the browser's own words, and minutes of reading gone
  UNSAVED_KEPT: true,   // another file chosen while a finished song still waits for Save again: that song is saved first; when the phone refuses it again he is asked before it is given up; before: replaced without a word
  ONE_READING: true,    // a second recording chosen while one is read (a song page's "Load the recording"): refused in words, the first goes on; before: the first was dropped, or during the save the second, without a word
  UPDATE_WAITS: true,   // "Tap to update" while a recording is read: said, and the update waits; before: the page was loaded again and the reading was gone (its kept steps belong to the old build)
  UNSAVED_WAITS: true,  // "Tap to update" while a finished song waits for Save again: said, and the update waits; before: the page was loaded again and the song was gone
  UNSAVED_SAID: true,   // the app was closed or loaded again with such a song: said at the next start, and never while another tab still holds it; before: nothing was said
  KEPT_TRUE: true,      // after a stop: "the notes found so far were kept" only when they are, and of this build; before: always said
  WORKER_LIFE: true,    // the reader's own process ends without a word (the phone took its memory): noticed at once through a Web Lock it holds, said, and Try again offered; before: the bar stood for ever
  PLAIN_WORDS: true,    // the reader broke or could not be loaded: said in plain words with Try again; before: "Uncaught RangeError ..." or "The analysis stopped."
  EAR_LIFE: true,       // the same for the second listening's process: what it still owed is rated on the page, by the same code; before: the bar stood for ever
  RESTART_SAID: true,   // the app was closed (not only loaded again) while a recording was read: said at the next start, once, and never while another tab still reads it; before: nothing was said, also from a home-screen icon
  NO_ORPHAN: true,      // stopped between saving the recording and saving its song: that one recording is taken away at the next start, when the store surely has no such song; before: it filled the phone for ever, unseen
  SAME_FILE: true,      // the very same sound chosen again (same build, same options): the song it already made is shown and said; before: minutes of reading and a second, equal song
  STORAGE_FIRST: true,  // storage that cannot be opened at all (switched off, or private browsing) is said before the reading; before: after it, in the browser's words
  UNHEARD_SAID: true,   // the second listening, or its oud sound, could not be loaded: the song is saved as before and says so; before: other notes than an unbroken upload's, without a word
  LATE_SONGS: true,     // storage that answers after the 2 s the start waits (a phone just woken): his songs are put in the list when they come; before: they were missing until the next start
  TAKES_UNREAD: true,   // My takes when storage does not answer: said; before: "No takes yet"
  WRITE_ONCE: true,     // Write what I play: Save tapped twice is one phrase; before: two equal ones
  WRITE_TRUE: true,     // Write what I play: "Saved" only when the phone kept it; before: always
  WRITE_DRAFT: true,    // Write what I play: notes not saved yet are there again after the page was closed or loaded again; before: gone
};
export function safeOn(key) {
  let v = null;
  try { v = globalThis.localStorage?.getItem('oudcoach.safe.' + key) ?? null; } catch { v = null; }
  return v === 'true' ? true : v === 'false' ? false : !!SAFE[key];
}
// what to say instead of updating now ('' = update)
export const updateWaits = (reading, unsaved = false) => (reading && safeOn('UPDATE_WAITS') ? 'Your recording is still being read. Tap to update when it is ready.'
  : unsaved && safeOn('UNSAVED_WAITS') ? 'Your finished song is not saved yet. Open Make a song and tap Save again, then update.' : '');
export const STOPPED = 'The reading stopped before it was finished. Close other apps and tap Try again. If it stops again, choose a shorter part of the recording.';
export const NOT_LOADED = 'A part of the app could not load, so the recording was not read. Check the connection, then tap Try again.';
// Life by a lock: who holds it lives; it is given back by the browser when its page or worker ends, whatever ended it.
// hold: resolves when the lock is held (false when the browser has no locks); let go by calling the answer.
export function hold(name, locks = globalThis.navigator?.locks) {
  return new Promise((res) => {
    if (!locks) { res(false); return; }
    try { locks.request(name, () => new Promise((free) => { res(free); })).catch(() => res(false)); } catch (_) { res(false); }
  });
}
// whenGone: fn runs when the holder has ended; returns a function that stops watching
export function whenGone(name, fn, locks = globalThis.navigator?.locks) {
  if (!locks || typeof AbortController === 'undefined') return () => {};
  const c = new AbortController();
  try { locks.request(name, { signal: c.signal }, () => { if (!c.signal.aborted) fn(); }).catch(() => {}); } catch (_) { /* never noticed, as before */ }
  return () => c.abort();
}
// has the holder ended? true when the lock can be had within ms; false when it is held, or this browser has no locks (then nothing is claimed)
export function ended(name, ms = 1500, locks = globalThis.navigator?.locks) {
  return new Promise((res) => {
    if (!locks) { res(false); return; }
    const c = new AbortController(), t = setTimeout(() => { c.abort(); res(false); }, ms);
    try { locks.request(name, { signal: c.signal }, () => { clearTimeout(t); res(true); }).catch(() => { clearTimeout(t); res(false); }); } catch (_) { clearTimeout(t); res(false); }
  });
}
export const NO_STORAGE = 'This browser does not let the app keep songs, so none was made. Leave private browsing, or allow website data for this page, then choose the file again.';
export const UNHEARD = 'Some notes could not be checked a second time, because a part of the app did not load. When you are online, choose Read the notes again in Song options.';
export const SAVE_REFUSED = 'Your song is finished but this phone did not save it. It may be out of space. Free some space without closing the app, then tap Save again.';
export const leaveUnsaved = (title) => `Your finished song “${title}” is not saved. This phone refused it again. Give it up and read the other recording?`;
