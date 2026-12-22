// KEEP_DATA (2026-12-11, code review F5): his takes, songs and progress live only in this browser's storage.
// 1. keepData(): asks the browser to keep that storage (navigator.storage.persist). In a Safari tab, as opposed to a
//    home-screen install, WebKit may otherwise clear it after 7 days without a visit. No prompt in Safari or Chrome.
// 2. saveTake(take, toast): saves a take; when the save fails it says so (before, a full phone lost a take silently);
//    when it works, asks to keep storage and trims old takes (capTakes).
// 3. capTakes(): keeps the newest TAKES_KEEP takes, and beyond them only the best take of each line, so the recordings
//    cannot fill the phone over months.
import { takes } from './takes.js';

export const TAKES_KEEP = 200;

// OLD_UPLOADS_SAFE (2026-12-22; on since build 925, the owner's yes): the one-time "old uploads gone" step (js/app.js, OLD_UPLOADS_GONE) deleted every
// upload whenever its flag was missing, also when the flag could not be saved (a full phone, blocked storage), so new
// songs went too, on every start. ON: the flag is saved first and nothing is deleted when that fails; and only a song
// that is surely older than CUT (build 2026-12-11.70, the first with the step) is removed. A song with no date is kept.
export const OLD_UPLOADS_SAFE = { ON: true, CUT: Date.parse('2026-12-11T17:56:00Z') };
export function madeBeforeCut(r, cut = OLD_UPLOADS_SAFE.CUT) {
  const at = typeof r?.at === 'number' && r.at > 0 ? r.at : null, made = typeof r?.song?.made === 'string' ? r.song.made : '';
  const day = /^\d{4}-\d{2}-\d{2}$/.test(made) ? made : null, cutDay = new Date(cut).toISOString().slice(0, 10);
  // song.made (a day) is renewed by Read again while `at` keeps the first save: both must be old. A day alone says
  // "old" only before the cut's own day.
  if (at != null) return at < cut && (day == null || day <= cutDay);
  return day != null && day < cutDay;
}
export async function removeOldUploads(store, songs, media) {
  if (store.get('oldUploadsGone') || !store.set('oldUploadsGone', { n: 0, at: Date.now() })) return 0;
  let n = 0;
  for (const r of await songs.all()) {
    if (!r || !r.id || !madeBeforeCut(r)) continue;
    await songs.remove(r.id);
    try { await media.remove(`${r.id}:upload`); } catch (_) {}
    n++;
  }
  store.set('oldUploadsGone', { n, at: Date.now() });
  return n;
}

export async function keepData() {
  const s = typeof navigator !== 'undefined' && navigator.storage;
  if (!s || typeof s.persist !== 'function') return false;
  try { return (typeof s.persisted === 'function' && await s.persisted()) || await s.persist(); } catch (_) { return false; }
}

// which takes go: all but the newest `keep`, except the best of each line (song + part + way of practising)
export function takesToDrop(list, keep = TAKES_KEEP) {
  if (!Array.isArray(list) || list.length <= keep) return [];
  const sorted = list.slice().sort((a, b) => (b.at || 0) - (a.at || 0));
  const score = (t) => (t && t.score && typeof t.score.notes === 'number' ? t.score.notes : -1);
  const best = new Map();
  for (const t of sorted) {
    const k = `${t.song}|${t.partLabel}|${t.mode}`, b = best.get(k);
    if (!b || score(t) > score(b)) best.set(k, t);
  }
  const keepBest = new Set([...best.values()].map((t) => t.id));
  return sorted.slice(keep).filter((t) => !keepBest.has(t.id)).map((t) => t.id);
}

export async function capTakes(keep = TAKES_KEEP) {
  const drop = takesToDrop(await takes.list({ reportsOnly: true }), keep);
  for (const id of drop) await takes.remove(id);
  return drop.length;
}

export async function saveTake(take, toast = () => {}) {
  const ok = await takes.save(take);
  if (!ok) { toast('This take could not be saved. The phone may be out of space.', 6000); return false; }
  keepData();
  capTakes().catch(() => {});
  return true;
}
