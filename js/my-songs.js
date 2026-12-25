import { REPEAT_FLAG, markRepeats } from './repeat-flag.js';
import { RHYTHM, readRhythm, RHYTHM_2 } from './rhythm.js';
import { regionPlayer } from './region-player.js';
import { quietRepeats, forPractice } from './quiet-repeats.js';
// My songs: a song made on the phone from an uploaded recording (owner, 2026-11-29: "user uploads a file of oud
// playing, then it analyzes it and gets the plucks exactly good timing, and creates a computer generated out of the
// plucks library and it saves it in users songs"). The file is decoded with Web Audio, analysed in a Worker
// (js/upload-worker.js -> js/upload-analyze.js), and saved on the device only (IndexedDB): the song in
// 'oudcoach-mysongs', the recording in the media store (js/media.js), so Listen can play the original with the notes
// on top. Nothing leaves the phone. Listen plays the notes with his own plucks (js/plucks.js; computer oud as fallback).
import { uploadReceipt, interruptedMessage, readCleanedTrack } from './upload-recovery.js';
import { resumeOn, pastStep, fingerprint, loadStep, saveStep, clearSteps, peekStep, markResumed } from './upload-resume.js';
import { safeOn, hold, ended, whenGone, SAVE_REFUSED, STOPPED, NOT_LOADED, NO_STORAGE, UNHEARD, leaveUnsaved } from './safe.js';
import { mediaStore } from './media.js';
import { movieAudio } from './upload-movie-audio.js';
import { zipBlob, shareFile } from './takes.js';
import { maqamLabel, NOTES as NAMES, SHOW, maybeMaqam, fewForMaqam } from './notes.js';
import { noteChangeOn, decideNote, moveEdits, answersIn, forgetEdits, editsKept, readKeepsOn, moveKeepsOn, carryRead } from './note-edit.js';
import { resampleJS, resampleDirect } from './resample.js';

const DB = 'oudcoach-mysongs', STORE = 'songs', MAX_SECONDS = 300;
// UP_MEMORY_PEAK (2026-12-18, Builder 9): a step mark for tools/lab/ui-tests/upload-memory-peak.cjs, which defines
// window.__upMark; in the app nothing defines it, so this does nothing
const memMark = (k) => { try { globalThis.__upMark?.(k); } catch (_) { /* a test hook only */ } };
// MEMORY OF LONG UPLOADS (2026-12-18, Builder 9; long uploads stop on the iPhone). Measured with upload-memory-peak.cjs
// (Chromium, a new browser process per run): the page's process peaks INSIDE the reader (3 min: 591 MiB, 5 min: 836 MiB
// physical footprint), while the page itself holds only The Ear's copy of the sound (yEar: 16 / 26 MiB) and the pluck bank
// (32 MiB); the rest is the reader's worker. Each switch below is OFF (as before); on one device localStorage
// 'oudcoach.<name>' = 'true' / 'false' overrides it. None changes a note, a level, the maqam, the key or the tuning: each
// was compared byte for byte with the switch off (docs/memory/logs/latest.md, 2026-12-18 Builder 9).
// UP_EAR_BACK: the reader's worker hands its 22.05 kHz copy back with its result (moved, not copied) and The Ear uses it,
// instead of the page keeping a copy of its own (y22.slice()) all through the reading. Safe only because the reader never
// writes into it: the bytes that come back are checked equal to the ones sent (tools/ci/unit/upload-memory.test.mjs).
export const UP_EAR_BACK = false;
// UP_BANK_LATE: the pluck bank (the oud sound The Ear renders with: 32 MiB of samples) is loaded when the reader has
// finished, not when the file is chosen (UP_PRELOAD), so it is not held through the reader's peak. When a song was
// played earlier in the session the bank is already in memory and nothing changes. The Ear waits for the bank either way
// (js/plucks.js renderPlucks), so its renders are the same.
// ON since 2026-12-19 (build 914): Builder 9 (fix/memory 115b838), the same song and reading byte for byte on 3- and 5-minute
// uploads; the page's arrays at the reader's peak 53 -> 20 MiB (3 min).
export const UP_BANK_LATE = true;
// UP_RESAMPLE_WORKER: the reader's worker makes the four copies of the sound (44.1, 22.05, 32 and 16 kHz) itself, with
// the same code (js/resample.js), from the one mono sound the page moves to it: the page no longer freezes while they
// are made (3 min: 0.7 s, 5 min: 1.4 s on the Mac; an iPhone is slower). The page then has no copy of its own, so the
// worker hands y22 back as with UP_EAR_BACK (this switch includes it). Only for a step down (the worker has no
// OfflineAudioContext): a recording decoded under 44.1 kHz is resampled on the page as before.
// ON since 2026-12-19 (build 914): Builder 9 (fix/memory 115b838), the same song and reading byte for byte on 3- and 5-minute
// uploads (sound sent = OFF's y44, y22 back = OFF's y22); the page no longer freezes while opening (3 min 681 -> 0 ms).
// UP_EAR_BACK stays off on its own: this switch includes the hand-back.
export const UP_RESAMPLE_WORKER = true;
export function memSwitch(name, on) {
  let v = null;
  try { v = globalThis.localStorage?.getItem('oudcoach.' + name) ?? null; } catch { v = null; }
  return v === 'true' ? true : v === 'false' ? false : on;
}
function open() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'id' });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function run(mode, fn) {
  const db = await open();
  try {
    return await new Promise((res, rej) => {
      const t = db.transaction(STORE, mode), req = fn(t.objectStore(STORE));
      t.oncomplete = () => res(req && req.result); t.onerror = t.onabort = () => rej(t.error);
    });
  } finally { db.close(); }
}
// Short plain names (owner 2026-12-02: "the recordings uploaded names aren't good, they come out very long from the
// iPhone ... just short naming"): a file's own name is kept only when it reads like words (24 characters or fewer, no
// long code-like run, not IMG_/VID_/RPReplay...); otherwise "Upload N · 2 Dec". Old uploads are renamed on load.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const fileLike = (t) => !t || t.length > 24 || /[A-Za-z0-9]{12,}/.test(t) || /^(img|vid|mov|rpreplay|screen ?recording|trim|copy of|v\d{4})/i.test(t.trim());
export const uploadName = (n, ms) => { const d = new Date(ms); return `Song ${n} · ${d.getDate()} ${MONTHS[d.getMonth()]}`; };   // U9: 'Song N' (was 'Upload N')
const uploadNo = (t) => { const m = /^(?:Upload|Song) (\d+) ·/.exec(t || ''); return m ? +m[1] : 0; };
// every saved upload with a file-like name gets a short one (saved back); returns the records, oldest first
export async function shortNames(recs) {
  const ok = recs.filter((r) => r && r.song && r.song.versions).sort((a, b) => (a.at || 0) - (b.at || 0) || (a.id < b.id ? -1 : 1));
  let n = Math.max(0, ...ok.map((r) => uploadNo(r.song.title)));
  for (const r of ok) {
    if (r.song.named || uploadNo(r.song.title) || !fileLike(r.song.title)) continue;   // named: he chose it (UP_NAME)
    r.song.title = uploadName(++n, r.at || Date.parse(r.song.made) || Date.now());
    try { await mySongs.save(r); } catch (_) {}
  }
  return ok;
}
import { note as noteErr } from './errlog.js';   // ERRLOG (review T3; kept beside mySongs.all, its only user here)
export const mySongs = {
  // never block the app on storage: give up after 2 s
  // ERRLOG (review T3): a slow or failing read is noted, so "no songs" is not silently taken for "deleted"
  // late(records): called when the answer comes after all (LATE_SONGS, js/safe.js)
  async all(late = null) {
    let done = false;
    try {
      return await Promise.race([run('readonly', (s) => s.getAll()).then((v) => { if (done === 'late') { if (late && safeOn('LATE_SONGS')) late(v || []); } else done = true; return v; }),
        new Promise((r) => setTimeout(() => { if (!done) { noteErr('My songs: storage gave no answer in 2 s', 'mySongs.all'); done = 'late'; } r([]); }, 2000))]) || [];
    } catch (e) { done = true; noteErr(e, 'mySongs.all'); return []; }
  },
  async save(rec) { await run('readwrite', (s) => s.put(rec)); },
  async remove(id) { try { await run('readwrite', (s) => s.delete(id)); if (noteChangeOn()) forgetEdits(id); } catch (_) {} },
  async usable() { await run('readonly', (s) => s.count()); },   // throws when nothing can be kept (STORAGE_FIRST)
  async has(id) { return (await run('readonly', (s) => s.getKey(id))) !== undefined; },   // throws when the store cannot be read: never taken for "no"
  async one(id) { try { return (await run('readonly', (s) => s.get(id))) || null; } catch (_) { return null; } },
};
// NOTE_CHANGE (js/note-edit.js): the names the reader's two listeners gave each note, kept in the reading log, offered first
// when he looks for the right name. Returns (t, key) => [names]; a song moved since is read in its moved key.
export async function heardNames(songId) {
  const rec = await mySongs.one(songId), r = rec?.log?.reading; if (!r?.witnesses?.length || !r.notes) return () => [];
  const k = rec.song.versions[0].tuning?.moved || 0, kit = k ? await kitFor() : null;
  const at = new Map(r.notes.map((n, i) => [Math.round(n[0] * 1000) + '|' + n[1], i]));
  const move = (key, d) => (!d ? key : NAMES[key] ? kit.PREF.find((x) => NAMES[x] && Math.abs(NAMES[x].midi - NAMES[key].midi - d) <= 0.21) || null : null);
  return (t, key) => {
    const w = r.witnesses[at.get(Math.round(t * 1000) + '|' + move(key, -k))]; if (!w) return [];
    return [...new Set([w.pyin, w.sieve])].filter((x) => x && NAMES[x]).map((x) => move(x, k)).filter((x) => x && x !== key);
  };
}
// UP_NAME (2026-12-11, a design review: an upload gets "Upload 3 · 11 Dec" and could not be named): he names it himself.
// Asks with the phone's own box; an empty answer or Cancel keeps the name. True when the name changed.
// UP_NAME_FRESH (owner 2026-12-11: "if he pressed the text he doesn't need to delete the generated name ... he types a
// name from the start"): the box starts empty; the present name is only said in the question.
export async function renameMine(song) {
  const t = (prompt(`New name for “${song.title}”`, '') || '').trim().slice(0, 40);
  if (!t || t === song.title) return false;
  await saveName(song, t, true);
  return true;
}
// MOMENT_DECIDE (2026-12-11, the lead's plan: Keep / Remove for "Moments to check"): an uncertain pick ('g') of an
// upload is made a real note (Keep: the flag goes) or taken out (Remove), in the song now shown and in the saved record.
// True when something changed.
export async function decideMoment(song, verId, passId, t, keep) {
  if (noteChangeOn()) return decideNote(song, verId, passId, t, keep);   // NOTE_CHANGE: kept beside the reading, never in it, so "As read" and Move the song still have it
  // a NEW pass object (js/library.js caches each built pass by its object) whose levels stay one per note
  const hit = (s) => { const v = s.versions.find((x) => x.id === verId), j = v ? v.passes.findIndex((q) => q.id === passId) : -1;
    const p = j >= 0 ? v.passes[j] : null, i = p ? p.notes.findIndex((n) => n[3] === 'g' && Math.abs(n[0] - t) < 0.0005) : -1;
    if (i < 0) return false;
    const notes = p.notes.slice(), levels = p.levels ? p.levels.slice() : p.levels;
    if (keep) notes[i] = notes[i].slice(0, 3); else { notes.splice(i, 1); if (levels) levels.splice(i, 1); }
    const next = { ...p, notes, levels };
    if (!keep) {
      for (const key of ['optionalRepeats','practiceTuning','phrasePicks']) if (p[key]) {
        next[key] = p[key].filter(x=>x.index !== i).map(x=>x.index>i ? {...x,index:x.index-1} : x);
      }
    }
    v.passes[j] = next; return true; };
  const rec = (await mySongs.all()).find((r) => r && r.id === song.id);
  if (!rec || !hit(rec.song)) return false;
  if (rec.song !== song) hit(song);
  rec.song.decided = (rec.song.decided || 0) + 1;
  try { await mySongs.save(rec); } catch (_) { return false; }
  return true;
}
// SONG_MOVE (2026-12-14, the owner: "you can't change it after you put the song in the app ... people accidentally put it and
// then they can revert it back in the settings of the song"): "Move the song" for a SAVED song, from its ⋯ Song options.
// Every move is made from the song as read (rec.base, kept the first time), so moves never add up and 0 is the song as read.
// A song moved on the upload screen before this existed has no base: it is moved back by its own moved count once.
let moveKit = null;
async function kitFor() {
  if (!moveKit) { const { PREF, SOLFA, HIGH_F5_KEYS = [] } = await import('./upload-analyze.js'); moveKit = { PREF: [...PREF, ...HIGH_F5_KEYS], SOLFA }; }
  return moveKit;
}
const firstVersion = (sg) => ({ ...sg, versions: sg.versions.slice(0, 1) });
async function baseOf(rec, NOTES) {
  if (rec.base) return rec.base;
  const kit = await kitFor(), cur = firstVersion(rec.song), k = (cur.versions[0].tuning && cur.versions[0].tuning.moved) || 0;
  if (!k) return cur;
  const back = moveSong(cur, -k, NOTES, kit.PREF, kit.SOLFA); if (!back) return null;
  const v = back.versions[0]; v.tuning = { offset: v.tuning.offset, shift: v.tuning.shift };   // as read: no "moved"
  return back;
}
// the moves this song can make (-3..3; a quarter-tone maqam has no key one half step away) and where it is now
export async function moveChoices(song, NOTES) {
  const rec = (await mySongs.all()).find((r) => r && r.id === song.id); if (!rec) return null;
  const kit = await kitFor(), base = await baseOf(rec, NOTES); if (!base) return null;
  const ok = [-3, -2, -1, 1, 2, 3].filter((j) => !!moveSong(base, j, NOTES, kit.PREF, kit.SOLFA)).concat(0).sort((a, b) => a - b);
  const now = (rec.song.versions[0].tuning && rec.song.versions[0].tuning.moved) || 0;
  return { ok, now };
}
// move a saved song to k half steps from as read; returns the new song (saved), or null
const movedOf = (sg) => (sg.versions[0].tuning && sg.versions[0].tuning.moved) || 0;
export async function moveMine(song, k, NOTES) {
  const rec = (await mySongs.all()).find((r) => r && r.id === song.id); if (!rec) return null;
  const kit = await kitFor(), base = await baseOf(rec, NOTES); if (!base) return null;
  const out = moveSong(base, k, NOTES, kit.PREF, kit.SOLFA); if (!out) return null;
  const moved = { ...out, title: rec.song.title, named: rec.song.named, ...(rec.song.decided ? { decided: rec.song.decided } : {}) };
  // NOTE_CHANGE: his edits move with the notes, and so do the Keep / Remove answers an earlier build wrote into the song (a move
  // starts from the song as read, which does not have them). No room for them, or for the song: nothing is moved.
  let back = null; if (noteChangeOn()) { const was = rec.base ? moveSong(base, movedOf(rec.song), NOTES, kit.PREF, kit.SOLFA) || rec.song : rec.song; back = moveEdits(song.id, was, moved, rec.song.decided && rec.base ? answersIn(was, rec.song) : null); if (!back) return null; }
  rec.base = rec.base || base; rec.song = moved;
  try { await mySongs.save(rec); } catch (e) { back?.(); throw e; }
  return moved;
}
// the upload screen's own "Move the song": song = moved from base (as read), cur = the song as that screen has it. MOVE_KEEPS: he
// may have moved it, or decided more, on the song page meanwhile, so his edits are taken from the song as saved
export async function saveMoved(song, cur, base) {
  const rec = (await mySongs.all()).find((x) => x && x.id === song.id); if (!rec) return;
  const back = noteChangeOn() ? moveEdits(song.id, moveKeepsOn() ? rec.song : cur, song) : () => {}; if (!back) throw new Error('no room');   // NOTE_CHANGE: his edits move with the notes
  if (moveKeepsOn()) rec.base ||= base;   // so that "As read" later is really the song as read, not a move taken back
  rec.song = song; try { await mySongs.save(rec); } catch (e) { back(); throw e; }
}
// READ_KEEPS: the Keep / Remove answers builds before 931 wrote into the song itself, in the key it is in now (answersIn)
export async function answersOf(rec, NOTES) {
  const cur = rec.song, r = rec.log?.reading; if (!cur.decided || !(rec.base || r?.notes)) return null;
  const kit = await kitFor(), q = cur.versions[0].passes[0].notes, last = q.length ? q.at(-1)[0] : -1;
  const as = rec.base || makeSong(r, { id: cur.id, name: '', duration: 0 }), read = moveSong(firstVersion(as), movedOf(cur), NOTES, kit.PREF, kit.SOLFA); if (!read) return null;
  const p = read.versions[0].passes[0];   // a note cut off with a video's ending, or named otherwise by the reader itself, was no answer of his
  const own = p.notes.filter((n) => !(cur.videoEnding && n[0] > last) && !q.some((m) => Math.abs(m[0] - n[0]) < 0.0005 && !p.notes.some((x) => x[0] === m[0] && x[1] === m[1])));
  return answersIn({ versions: [{ passes: [{ ...p, notes: own }] }] }, cur);
}
export async function saveName(song, t, named) {
  t = String(t).replace(/[<>]/g, '').trim() || song.title;   // SAFE_NAMES: no markup in a name
  song.title = t; song.named = named;
  const rec = (await mySongs.all()).find((r) => r && r.id === song.id);
  if (rec) { rec.song.title = t; rec.song.named = named; try { await mySongs.save(rec); } catch (_) {} }
}

// ------------------------------------------------------------------ export all uploads (one zip, through the share sheet)
// Per upload a folder: log.json (js/my-songs.js UPLOAD LOG; uploads made before build 2026-12-02.51 have none), song.json
// (the notes as saved) and the recording if the phone kept it; plus summary.txt in plain words. Nothing is sent by itself.
// folder names in plain ASCII (2026-12-04: the Mac's command-line unzip refused "·"): "01 Upload 1 - 2 Dec"; a name with
// no Latin letters or digits (an Arabic title) becomes "upload"
const safe = (t) => String(t || 'upload').replace(/·/g, '-').normalize('NFKD').replace(/[^A-Za-z0-9 .-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40) || 'upload';
const extOf = (rec) => { const m = /\.([a-z0-9]{2,4})$/i.exec(rec.name || ''); return m ? m[1].toLowerCase() : ({ 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'audio/mpeg': 'mp3', 'audio/wav': 'wav', 'audio/x-wav': 'wav' }[rec.blob && rec.blob.type] || 'bin'); };
export function summaryLine(r, k) {
  const s = r.song, p = s.versions[0].passes[0], main = p.notes.filter((n) => n[3] !== 'g').length, L = r.log;
  const made = (kind) => (L && L.reading && L.reading.suggestions || []).filter((c) => c.kind === kind && c.made).length;
  const sp = p.tremolo || [];
  return [`${k}. ${s.title} (${new Date(r.at || Date.parse(s.made) || 0).toLocaleString()})`,
    `   ${p.notes.length} notes, ${main} to practice · ${maybeMaqam(s) && !/ or /.test(s.maqam) ? 'possible ' : ''}${s.maqam}`,
    L ? `   The Ear: ${made('ADD')} added, ${made('RENAME')} renamed, ${made('REMOVE')} removed (of ${(L.reading && L.reading.suggestions || []).length} suggested) · ${sp.length} tremolos, ${sp.filter((x) => x.way).length} played another way`
      : '   (made before the app kept a reading log)',
    L ? `   build ${L.build} · ${L.file.seconds ?? '?'} s of recording · read in ${L.steps['saved recording'] ?? '?'} s${L.errors.length ? ' · problems: ' + L.errors.join('; ') : ''}` : '',
    `   recording ${s.versions[0].media ? 'included' : 'not kept on this phone'}`].filter(Boolean).join('\n');
}
export async function exportUploads(getRecording, onStep = () => {}) {
  const recs = (await mySongs.all()).filter((r) => r && r.song && r.song.versions).sort((a, b) => (a.at || 0) - (b.at || 0));
  if (!recs.length) return 'none';
  const enc = new TextEncoder(), entries = [], lines = [], used = new Set();
  for (let k = 0; k < recs.length; k++) {
    const r = recs[k]; onStep(k, recs.length);
    let dir = `${String(k + 1).padStart(2, '0')} ${safe(r.song.title)}`; while (used.has(dir)) dir += 'b'; used.add(dir);
    entries.push({ name: `${dir}/log.json`, data: enc.encode(JSON.stringify(r.log || { note: 'made before the app kept a reading log' }, null, 1)) });
    entries.push({ name: `${dir}/song.json`, data: enc.encode(JSON.stringify(r.song, null, 1)) });
    const own = noteChangeOn() ? editsKept(r.id) : null;   // NOTE_CHANGE: song.json stays as read
    if (own) entries.push({ name: `${dir}/his-edits.json`, data: enc.encode(JSON.stringify(own, null, 1)) });
    const media = r.song.versions[0].media ? await getRecording(`${r.id}:upload`) : null;
    if (media && media.blob) entries.push({ name: `${dir}/recording.${extOf(media)}`, data: new Uint8Array(await media.blob.arrayBuffer()) });
    lines.push(summaryLine(r, k + 1));
  }
  entries.unshift({ name: 'summary.txt', data: enc.encode(`Oud Coach uploads (${recs.length}), exported ${new Date().toLocaleString()}\n\n` + lines.join('\n\n') + '\n') });
  const d = new Date(), p = (n) => String(n).padStart(2, '0');
  const f = new File([zipBlob(entries)], `oud-uploads-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.zip`, { type: 'application/zip' });
  return shareFile(f, `Oud uploads (${recs.length})`);
}

// ------------------------------------------------------------------ decoding
const OAC = () => window.OfflineAudioContext || window.webkitOfflineAudioContext;
async function decodeAudio(blob) {
  const buf = await blob.arrayBuffer(), C = OAC();
  const ctx = new C(1, 1, 44100);
  return new Promise((res, rej) => { const p = ctx.decodeAudioData(buf, res, rej); if (p && p.then) p.then(res, rej); });
}
// UP_BIG (2026-12-11, a design review: a long 4K video is read whole into memory when its audio track can't be taken
// out alone, which can close the page on a phone): over BIG_FILE that is not tried; he is told what to do instead.
export const BIG_FILE = 300e6;
const plainError = (m) => Object.assign(new Error(m), { plain: true });
const NOT_SOUND = 'This file could not be read as sound. Choose an oud recording saved as M4A, MP3 or WAV.';
const tag4 = (b, at) => String.fromCharCode(b[at], b[at + 1], b[at + 2], b[at + 3]);
// the top-level boxes of an MP4 / MOV / M4A file (type, start, end), read 16 bytes at a time; null when it is not one
async function topBoxes(file) {
  const out = [];
  for (let at = 0; at + 8 <= file.size;) {
    const b = new Uint8Array(await file.slice(at, at + 16).arrayBuffer()), v = new DataView(b.buffer);
    let len = v.getUint32(0); const type = tag4(b, 4);
    if (len === 1 && b.length >= 16) len = Number(v.getBigUint64(8)); else if (len === 0) len = file.size - at;
    if (!/^[\x20-\x7e]{4}$/.test(type) || len < 8 || at + len > file.size + 8) return out.length ? out : null;
    out.push({ type, start: at, end: Math.min(file.size, at + len) }); at += len;
  }
  return out.length ? out : null;
}
// UP_NO_SOUND (2026-12-11, the upload critic: a video with no sound track was told "The audio track could not be read"):
// true / false when the movie's own list of tracks says whether one is sound ('soun'), null when it cannot be told
async function hasSoundTrack(file) {
  try {
    const boxes = await topBoxes(file), moov = boxes && boxes.find((x) => x.type === 'moov');
    if (!moov || moov.end - moov.start > 64e6) return null;
    const b = new Uint8Array(await file.slice(moov.start, moov.end).arrayBuffer());
    // hdlr box: size, 'hdlr', version + flags, pre_defined, then the handler type
    for (let i = 4; i + 16 <= b.length; i++) if (b[i] === 0x68 && tag4(b, i) === 'hdlr' && tag4(b, i + 12) === 'soun') return true;
    return false;
  } catch (_) { return null; }
}
// UP_CUT (2026-12-11, the upload critic: the whole file was decoded before the 5-minute cut, so a long recording could
// close the page): only the first `seconds` are given to the decoder. MP4 / M4A / MOV: the sound track, repacked alone
// (js/upload-movie-audio.js), keeps only the chunks that cover the time: its sample tables say so (their counts lowered,
// the bytes freed turned into 'free' boxes so nothing else in the file moves) and its data ends there. WAV: the data
// size. Returns { blob, full } (full = the whole recording's length in seconds), or null when it cannot be read so.
async function cutMp4(blob, seconds) {
  const boxes = await topBoxes(blob), moovB = boxes && boxes.find((x) => x.type === 'moov'), mdatB = boxes && boxes.find((x) => x.type === 'mdat');
  if (!moovB || !mdatB || moovB.end > mdatB.start || moovB.end - moovB.start > 64e6) return null;
  const b = new Uint8Array(await blob.slice(moovB.start, moovB.end).arrayBuffer()), v = new DataView(b.buffer);
  const kids = (s, e) => { const o = []; for (let at = s; at + 8 <= e;) { const len = v.getUint32(at); if (len < 8 || at + len > e) return o; o.push({ type: tag4(b, at + 4), start: at, end: at + len }); at += len; } return o; };
  const find = (s, e, type) => kids(s, e).find((x) => x.type === type);
  const traks = kids(8, b.length).filter((x) => x.type === 'trak'), mvhd = find(8, b.length, 'mvhd');
  if (traks.length !== 1 || !mvhd) return null;
  const trak = traks[0], tkhd = find(trak.start + 8, trak.end, 'tkhd'), mdia = find(trak.start + 8, trak.end, 'mdia');
  const mdhd = mdia && find(mdia.start + 8, mdia.end, 'mdhd'), minf = mdia && find(mdia.start + 8, mdia.end, 'minf');
  const stbl = minf && find(minf.start + 8, minf.end, 'stbl');
  if (!tkhd || !mdhd || !stbl) return null;
  const T = (t) => find(stbl.start + 8, stbl.end, t), stts = T('stts'), stsz = T('stsz'), stsc = T('stsc'), stco = T('stco') || T('co64');
  if (!stts || !stsz || !stsc || !stco) return null;
  const v1 = (x) => b[x.start + 8] === 1, wide = stco.type === 'co64', ow = wide ? 8 : 4;
  const scale = v.getUint32(mdhd.start + (v1(mdhd) ? 28 : 20)), dur = v1(mdhd) ? Number(v.getBigUint64(mdhd.start + 32)) : v.getUint32(mdhd.start + 24);
  const full = scale ? dur / scale : 0;
  if (!scale) return null;
  if (!(full > seconds + 2)) return { blob, full };
  // the samples needed: stts (count, delta) runs up to `seconds`
  const nStts = v.getUint32(stts.start + 12), want = seconds * scale; let need = 0, tt = 0;
  for (let e = 0; e < nStts && tt < want; e++) { const c = v.getUint32(stts.start + 16 + 8 * e), d = v.getUint32(stts.start + 20 + 8 * e) || 1, k = Math.min(c, Math.ceil((want - tt) / d)); need += k; tt += k * d; }
  // whole chunks: stsc (first chunk, samples per chunk, description) runs; sample sizes from stsz
  const nChunks = v.getUint32(stco.start + 12), nRuns = v.getUint32(stsc.start + 12), fixed = v.getUint32(stsz.start + 12), nSamples = v.getUint32(stsz.start + 16);
  const size = (i) => fixed || v.getUint32(stsz.start + 20 + 4 * i), off = (i) => (wide ? Number(v.getBigUint64(stco.start + 16 + 8 * i)) : v.getUint32(stco.start + 16 + 4 * i));
  let K = 0, S = 0, run = 0, endByte = 0;
  while (K < nChunks && S < need) {
    while (run + 1 < nRuns && v.getUint32(stsc.start + 16 + 12 * (run + 1)) <= K + 1) run++;
    const per = v.getUint32(stsc.start + 20 + 12 * run); let bytes = 0;
    for (let j = 0; j < per && S + j < nSamples; j++) bytes += size(S + j);
    endByte = Math.max(endByte, off(K) + bytes); S += per; K++;
  }
  S = Math.min(S, nSamples);
  if (K >= nChunks - 1 || !S || endByte <= mdatB.start + 8 || endByte > mdatB.end) return { blob, full };
  let e = 0, cnt = 0; const ends = []; for (; e < nStts && cnt < S; e++) { const k = Math.min(v.getUint32(stts.start + 16 + 8 * e), S - cnt); ends.push(k); cnt += k; }
  let runs = 0; while (runs < nRuns && v.getUint32(stsc.start + 16 + 12 * runs) <= K) runs++;
  const plan = [[stts, 16 + 8 * e], [stsc, 16 + 12 * runs], [stsz, fixed ? 20 : 20 + 4 * S], [stco, 16 + ow * K]];
  if (plan.some(([x, len]) => { const left = x.end - x.start - len; return left > 0 && left < 8; })) return { blob, full };
  // the new tables: counts lowered; each box shrinks to its new length and the rest becomes a 'free' box (parents unchanged)
  let mediaDur = 0; ends.forEach((k, i) => { v.setUint32(stts.start + 16 + 8 * i, k); mediaDur += k * v.getUint32(stts.start + 20 + 8 * i); });
  v.setUint32(stts.start + 12, e); v.setUint32(stsc.start + 12, runs); v.setUint32(stsz.start + 16, S); v.setUint32(stco.start + 12, K);
  for (const [x, len] of plan) { const left = x.end - x.start - len; if (!left) continue; v.setUint32(x.start, len); v.setUint32(x.start + len, left); b.set([0x66, 0x72, 0x65, 0x65], x.start + len + 4); }
  // the lengths in the headers (media time in mdhd, movie time in mvhd and tkhd)
  const mScale = v.getUint32(mvhd.start + (v1(mvhd) ? 28 : 20)), mDur = Math.round(mediaDur / scale * mScale);
  if (v1(mdhd)) v.setBigUint64(mdhd.start + 32, BigInt(mediaDur)); else v.setUint32(mdhd.start + 24, mediaDur);
  if (v1(mvhd)) v.setBigUint64(mvhd.start + 32, BigInt(mDur)); else v.setUint32(mvhd.start + 24, mDur);
  if (v1(tkhd)) v.setBigUint64(tkhd.start + 36, BigInt(mDur)); else v.setUint32(tkhd.start + 28, mDur);
  const head = new Uint8Array(8); new DataView(head.buffer).setUint32(0, endByte - mdatB.start); head.set([0x6d, 0x64, 0x61, 0x74], 4);
  return { blob: new Blob([blob.slice(0, moovB.start), b, blob.slice(moovB.end, mdatB.start), head, blob.slice(mdatB.start + 8, endByte)], { type: blob.type }), full };
}
async function cutWav(file, seconds) {
  const h = new Uint8Array(await file.slice(0, Math.min(file.size, 4096)).arrayBuffer()), v = new DataView(h.buffer);
  if (h.length < 44 || tag4(h, 0) !== 'RIFF' || tag4(h, 8) !== 'WAVE') return null;
  let rate = 0, align = 0;
  for (let at = 12; at + 8 <= h.length;) {
    const id = tag4(h, at), len = v.getUint32(at + 4, true);
    if (id === 'fmt ') { rate = v.getUint32(at + 8 + 8, true); align = v.getUint16(at + 8 + 12, true); }
    if (id === 'data') {
      if (!rate || !align) return null;
      const all = Math.min(len, file.size - at - 8), full = all / rate, keep = Math.floor(seconds * rate / align) * align;
      if (keep >= all) return { blob: file, full };
      const head = h.slice(0, at + 8), hv = new DataView(head.buffer); hv.setUint32(4, at + keep, true); hv.setUint32(at + 4, keep, true);
      return { blob: new Blob([head, file.slice(at + 8, at + 8 + keep)], { type: 'audio/wav' }), full };
    }
    at += 8 + len + (len & 1);
  }
  return null;
}
// the recording as sound, only its first `seconds` decoded (UP_CUT); full = the whole recording's length when known
export async function decodeRecording(file, seconds = MAX_SECONDS + 2) {
  const name = file.name || '', movie = file.type.startsWith('video/') || /\.(mov|mp4|m4v)$/i.test(name);
  const mp4 = movie || /\.(m4a|m4b|aac|3gp)$/i.test(name) || /^audio\/(mp4|x-m4a|aac|3gpp)/.test(file.type);
  if (mp4) {
    let track = null;
    try { track = await movieAudio(file); } catch (_) {}
    if (track) {
      let cut = null; try { cut = await cutMp4(track, seconds); } catch (_) {}
      try { return { ab: await decodeAudio(cut ? cut.blob : track), full: cut ? cut.full : null }; } catch (_) {}
    }
    if (movie && await hasSoundTrack(file) === false) throw plainError('This video has no sound. Choose a video where the oud can be heard, or its sound file.');
  }
  if (/\.wav$/i.test(name) || /wav/.test(file.type)) {
    let cut = null; try { cut = await cutWav(file, seconds); } catch (_) {}
    if (cut) { try { return { ab: await decodeAudio(cut.blob), full: cut.full }; } catch (_) { throw plainError(NOT_SOUND); } }
  }
  if ((file.size || 0) > BIG_FILE) throw plainError(`This file is too big to read on a phone (${Math.round(file.size / 1e6)} MB). ${movie ? 'Trim the video to the part you want, or save its sound only' : 'Cut it to the part you want'}, then try again.`);
  try { return { ab: await decodeAudio(file), full: null }; } catch (_) {
    throw plainError(movie ? 'The sound in this video could not be read. Try saving the video again as MP4, or its sound as M4A.' : NOT_SOUND);
  }
}
// band-limited resampling: js/resample.js (moved there unchanged on 2026-12-18 so the reader's worker can use it too)
async function resample(x, sIn, sOut) {
  if (sIn === sOut) return x;
  if (sOut < sIn) return resampleJS(x, sIn, sOut);   // UP_RESAMPLE: never the browser's for a step down
  try {
    const C = OAC(), n = Math.ceil(x.length * sOut / sIn), c = new C(1, n, sOut), b = c.createBuffer(1, x.length, sIn);
    b.copyToChannel(x, 0); const s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start();
    return (await c.startRendering()).getChannelData(0).slice();
  } catch (_) { return resampleJS(x, sIn, sOut); }
}
export { resampleJS, resampleDirect };

// ------------------------------------------------------------------ after the reading: The Ear (as the song is saved)
// The steps after the reading, exactly as a song is saved: THE EAR PASS over THE SUGGESTER's list (js/upload-analyze.js
// `suggestions`: each proposed change ADD, RENAME, REMOVE is made only where THE EAR, js/ear.js and
// docs/memory/songs-and-audio/the-ear.md, rates the 2 s around it higher), the melody renames and re-strikes it did not
// make, and THE EAR, TREMOLO (EAR_TREM): for each tremolo span, the way of playing it The Ear rates highest. Changes r in
// place. The exam's "as saved" column runs this same function (tools/lab/exam/saved.mjs, UP_SAVED_EXAM), so the exam
// judges what he gets. onStep(step, f): step 'ear' or 'trem'; mark(name): a step's end, for the log; errors: a list the
// problems go to (The Ear never blocks a song: the notes then stay as written); alive(): false once he cancelled.
// UPLOAD_RESUME (js/upload-resume.js): from = the last step already done on this r ('ear' or 'trem'; those steps are
// skipped, everything after them runs as always); save(step) keeps r after each step. Neither given: as before.
export async function finishReading(r, y22, NOTES, { onStep = () => {}, mark = () => {}, errors = [], alive = () => true, from = null, save = null } = {}) {
  // A cancelled read can otherwise start hundreds more offline renders
  // while the player is already opening a second file.
  const check = () => { if (!alive()) throw new Error('Import cancelled.'); };
  if (!alive()) return false;
  const keep = async (step) => { if (!save) return; try { await save(step); } catch (e) { errors.push('resume: ' + (e && e.message || e)); } };
  if (r.suggestions && r.suggestions.length && !pastStep(from, 'ear')) {
    const t0 = Date.now();
    onStep('ear', 0);
    try {
      const [{ earPass }, { renderPlucks }] = await Promise.all([import('./ear.js'), import('./plucks.js')]);
      const made = await earPass(r, y22, NOTES, (notes, opt) => { check(); return renderPlucks(notes, 1, { sr: 22050, ...opt }); }, (f) => { if (alive()) onStep('ear', f); });   // opt: EAR_CLIP's part   // a cancelled reading never moves the new one's bar
      r.earMade = made.length; r.earSeconds = (Date.now() - t0) / 1000;
    } catch (e) { if (!alive()) return false; r.earMade = 0; errors.push('ear pass: ' + (e && e.message || e)); }
    mark('ear pass');
    if (!alive()) return false;
  }
  if (pastStep(from, 'trem')) return true;
  if (!pastStep(from, 'ear')) await keep('ear');
  if ((r.melAfter && r.melAfter.length) || (r.restrikeAfter && r.restrikeAfter.length) || (r.promoteAfter && r.promoteAfter.length)) { try { const { applyMelAfter, applyRestrikeAfter, mergeDoubles } = await import('./ear.js'); applyRestrikeAfter(r, NOTES, true); applyMelAfter(r, NOTES, true); mergeDoubles(r, NOTES); } catch (e) { errors.push('melody renames / re-strikes: ' + (e && e.message || e)); } }   // MEL_AFTER, when The Ear Pass did not make them
  if (r.tremolo && r.tremolo.length) { try { const { TREM_TRIM, tremTrim } = await import('./trem-true.js'); if (TREM_TRIM.ON) r.tremCut = tremTrim(r, (k) => (((NOTES[k].midi % 12) + 12) % 12)); } catch (e) { errors.push('tremolo trim: ' + (e && e.message || e)); } }   // TREM_TRIM: a tremolo is one unbroken run
  if (r.earTrem && r.tremolo && r.tremolo.length) {
    onStep('trem', 0);
    try {
      const [{ earTrem }, { renderPlucks }] = await Promise.all([import('./ear.js'), import('./plucks.js')]);
      r.earTremChanged = await earTrem(r, y22, NOTES, (notes, spans, opt) => { check(); return renderPlucks(notes, 1, { sr: 22050, spans, ...opt }); }, (f) => { if (alive()) onStep('trem', f); });
    } catch (e) { if (!alive()) return false; r.tremolo.forEach((sp) => { delete sp.way; }); errors.push('ear tremolo: ' + (e && e.message || e)); }   // never block a song on the ear: as written
    mark('ear tremolo');
    if (!alive()) return false;
  }
  if (r.tremCut) r.tremolo.forEach((sp) => { if (sp.cut) { delete sp.way; delete sp.wayRating; } });
  if (r.tremolo && r.tremolo.some((sp) => sp.way)) { try { const { TREM_TRUE, tremTrue } = await import('./trem-true.js'); if (TREM_TRUE.ON) r.tremFalse = tremTrue(r, y22); } catch (e) { errors.push('tremolo check: ' + (e && e.message || e)); } }   // TREM_TRUE: a tremolo needs its picks
  if (REPEAT_FLAG.ON) r.repeatFlag = markRepeats(r.notes);   // REPEAT_FLAG: 'r' says what the finished notes say
  await keep('trem');
  return true;
}
// UP_NOT_OUD (2026-12-11, the upload critic: noise and pure tones became songs with practice notes): refused, plainly
export const NOT_OUD = 'This doesn\'t sound like solo oud, so no song was made. Try a clip with only the oud, close to the phone, without singing or other instruments.';
// true-ish (the reading's oud check, js/upload-analyze.js oudCheck) when the recording does not sound like solo oud
export function notOud(r) { return r && r.oud && r.oud.notOud ? r.oud : null; }

// ------------------------------------------------------------------ the song
const TONIC = { do: 'Do', doS: 'Do♯', re: 'Re', miB: 'Mi♭', mi: 'Mi', fa: 'Fa', faS: 'Fa♯', sol: 'Sol', laB: 'La♭', la: 'La', si: 'Si♭', siN: 'Si' };
// MAQAM_SIKAH (off), MAQAM_SURE: a quarter-tone home is named '<note>½b' (mi½b = مي half-flat, the Sikah note); shown as 'Mi½♭'.
// Under a sharp or flat key it is the other note's half-sharp (the key si is سي♭: si½b = 'La½♯'): never two signs one after the other.
const HALF_HOME = { doS: 'Do½♯', miB: 'Re½♯', faS: 'Fa½♯', laB: 'Sol½♯', si: 'La½♯' };
const tonicText = (t) => { if (TONIC[t]) return TONIC[t]; const k = /^(\w+)½b$/.exec(t || '')?.[1]; return k ? HALF_HOME[k] || `${TONIC[k] || k}½♭` : t; };
export const homeName = (family, t, NOTES) => (SHOW.HOME_MI ? maqamLabel(`${family} on ${tonicText(t)}`).split(' on ')[1] : NOTES[t]?.ar || TONIC[t] || t);   // the home note alone, as the maqam's label writes it
export const maqamText = (family, tonic, or) => `${family} on ${tonicText(tonic)}` + (or ? ` or ${or.family} on ${tonicText(or.tonic)}` : '');
// UP_MOVE (2026-12-12, the owner's upload orders item 5: "Move the song", 3 half steps down to 3 up). The whole half steps
// of a tuning cannot be heard (one maqam on T played on an oud tuned d is the same sound as on T-1 tuned d+1;
// docs/memory/songs-and-audio/upload-in-app.md, fix 2), so the reading CHOSE where to write the notes; moving the song
// by k half steps changes that choice. Every note and tremolo span goes k half steps up, each to the key of its new pitch
// (the analyzer's PREF order; a quarter tone keeps its place, x.3 or x.5 as the keys have it), the maqam's home note
// with them, and the tuning read k lower, so the Video's pitch still plays the recording's own pitch. Made from the song
// AS READ every time (base), so moves never add up. Null when a note would have no key (that move is not offered).
export function moveSong(base, k, NOTES, PREF, SOLFA) {
  if (!k) return base;
  const keyAt = (m) => { let best = null; for (const key of PREF) { const n = NOTES[key]; if (n && Math.abs(n.midi - m) <= 0.21 && (!best || Math.abs(n.midi - m) < Math.abs(NOTES[best].midi - m) - 1e-9)) best = key; } return best; };
  const v = base.versions[0], p = v.passes[0];
  const notes = []; for (const n of p.notes) { if (!n[1]) { notes.push(n.slice()); continue; } const key = NOTES[n[1]] && keyAt(NOTES[n[1]].midi + k); if (!key) return null; const q = [n[0], key, ...n.slice(2)]; if (q[4] && q[4].midi != null) q[4] = { ...q[4], midi: q[4].midi + k }; notes.push(q); }   // ORN: a main note's ornament (its fifth field) moves with it
  const tremolo = []; for (const sp of p.tremolo || []) {
    const key = sp.key ? NOTES[sp.key] && keyAt(NOTES[sp.key].midi + k) : null; if (sp.key && !key) return null;
    const key2 = sp.key2 ? NOTES[sp.key2] && keyAt(NOTES[sp.key2].midi + k) : null;
    if (sp.key2 && !key2) return null;
    // Keep the card and course of every stroke in the same key as the sound.
    const midis = sp.midis?.map(m => m + k);
    const keys = sp.keys?.map((x, i) => keyAt(midis?.[i] ?? NOTES[x]?.midi + k));
    if (keys && keys.some(x => !x)) return null;
    tremolo.push({
      ...sp, ...(sp.key ? { key } : {}), ...(key2 ? { key2 } : {}),
      ...(sp.midi != null ? { midi: sp.midi + k } : {}),
      ...(sp.midi2 != null ? { midi2: sp.midi2 + k } : {}),
      ...(midis ? { midis } : {}),
      ...(keys ? { keys, strings: keys.map(x => NOTES[x].string) } : {}),
    });
  }
  const up = (t) => { const q = /½b$/.test(t || ''), i = SOLFA.indexOf(q ? t.slice(0, -2) : t); return i < 0 ? t : SOLFA[(((i + k) % 12) + 12) % 12] + (q ? '½b' : ''); }, mr = base.maqamRead;
  const tun = v.tuning || { offset: 0, shift: 0 };
  const moveChecked = (changes, tuning=false) => changes.flatMap(c => {
    const prior = p.notes[c.index], next = notes[c.index];
    if (!prior || prior[1] !== c.key || prior[0] !== c.t || !next) return [];
    if (!tuning) return [{ ...c, key:next[1] }];
    const to = keyAt(NOTES[c.to]?.midi + k);
    if (!to || NOTES[to].string !== NOTES[next[1]].string ||
        Math.abs(NOTES[to].midi - NOTES[next[1]].midi - .3) > .21) return [];
    return [{ ...c, key:next[1], to }];
  });
  return { ...base, maqam: mr ? maqamText(mr.family, up(mr.tonic), mr.or && { family: mr.or.family, tonic: up(mr.or.tonic) }) : base.maqam,
    maqamRead: mr && { family: mr.family, tonic: up(mr.tonic), or: mr.or && { family: mr.or.family, tonic: up(mr.or.tonic) } },
    versions: [{ ...v, tuning: { offset: +(tun.offset - k).toFixed(3), shift: (tun.shift || 0) + k, moved: k }, passes: [{ ...p, notes,
      ...(p.optionalRepeats?.length ? {optionalRepeats:moveChecked(p.optionalRepeats)} : {}),
      ...(p.phrasePicks?.length ? {phrasePicks:moveChecked(p.phrasePicks)} : {}),
      ...(p.practiceTuning?.length ? {practiceTuning:moveChecked(p.practiceTuning,true)} : {}),
      tremolo: p.tremolo ? tremolo : p.tremolo }, ...v.passes.slice(1)] }] };
}
// ORN (2026-12-12, the ornaments builder, js/upload-analyze.js ornPass): a main note can carry its ornament as its fifth field,
// [t, key, line, flag, { kind, midi, len, way }] (kind 'grace' | 'mordent' | 'trill'; midi: the ornament's other pitch in the
// app's keys; len s; way 'same' | 'own' | 'each' | 'pair' | 'rash'); its notes are not written as notes. Kept in the saved
// song as read (r.notes is stored as it is), so a later step can show and play it; nothing here shows or plays it yet.
export function makeSong(r, { id, name, duration }) {
  const main = r.notes.filter((n) => n[3] !== 'g').length;
  return {
    id, title: name, titleEn: 'My song', artist: '', part: 'Whole recording', mine: true,
    // MAQAM_UNSURE (js/upload-analyze.js): when the same notes fit two maqams about as well, both are named
    // MAQAM_NAME (build 910): the namer's own sureness when it ran (an unsure name can come without a second one)
    maqam: maqamText(r.maqamFamily, r.tonic, r.maqamOr), maqamSure: r.maqamName ? !!r.maqamName.sure : !r.maqamOr, made: new Date().toISOString().slice(0, 10),
    maqamRead: { family: r.maqamFamily, tonic: r.tonic, or: r.maqamOr || null },   // UP_MOVE: the maqam's parts, so "Move the song" can move its home note
    ...(RHYTHM_2.ON && r.rhythm2 ? { rhythm2: r.rhythm2 } : {}),   // RHYTHM_2: worked out in the worker
    ...(RHYTHM.ON && r.strokes ? { rhythm: readRhythm(r.strokes) } : {}),   // RHYTHM (step 3): the إيقاع from every stroke; null when too few
    versions: [{
      id: 'upload', name: 'My oud notes',
      about: `Made from your recording. ${main} notes are sure.`,
      media: { file: id, duration: +duration.toFixed(3), starts: { p1: r.start } },
      tuning: { offset: r.offset, shift: r.shift ?? 0, ...(r.keyWitness && r.keyWitness.move ? { keyWords: r.keyWitness.words } : {}) },   /* KEY_WITNESS (912): after a key move, the witness's own words about the oud */   // UP_PITCH: the tuning the app read (half steps from standard; shift = the whole half steps moved to the usual key)
      source: `js/upload-analyze.js on the phone; maqam ${r.maqam}, tuning ${r.offset >= 0 ? '+' : ''}${r.offset.toFixed(2)}; ${main} of ${r.notes.length} notes confirmed.`,
      passes: [{ id: 'p1', title: 'Whole recording', end: +r.end.toFixed(3), notes: r.notes, levels: r.levels, unlabelledPicks: r.unlabelledPicks, tremolo: r.tremolo, ...(r.notes.some((n) => n[4]) ? { ornaments: r.notes.filter((n) => n[4]).length } : {}) }],   // tremolo: spans for Listen (js/plucks.js TREM_PLAY); ornaments: how many main notes carry one (ORN)
    }],
  };
}

// ------------------------------------------------------------------ the screen (#/upload)
// One job at a time; it keeps going if he leaves the screen, and says when the song is ready.
export function createUpload({ $, el, go, toast, awake, onSaved, onPreview, NOTES,
  build = () => '', privateTrial = () => false, keepSolo = () => false, optionalPicks = () => false, reviewPlaying = () => false, skipEnding = () => false, testOctaves = () => false }) {
  let job = null;          // { state: 'work' | 'done' | 'error', f, words, name, song, error, cancelWorker, saving }
  const view = () => $('#uploadView');
  let closeRegionPlayer = null;
  const receipt = uploadReceipt(globalThis, Date.now, safeOn('RESTART_SAID'));
  let request = 0;
  const recover = () => recoverFrom(receipt.take());
  // RESTART_SAID: the page that read it was closed; asked after the first screen is drawn (the answer takes a moment)
  const recoverClosed = async () => (safeOn('RESTART_SAID') ? recoverFrom(await receipt.takeClosed((made) => ended('oud.upload.' + made)), true) : false);
  function recoverFrom(pending, closed = false) {
    if (!pending || job) return false;
    const stopped = job = { state: 'error', error: interruptedMessage(pending, closed) + (resumeOn() && !safeOn('KEPT_TRUE') && (pending.step === 'ear' || pending.step === 'trem') ? ' The notes found so far were kept, so it goes on from there.' : '') };   // UPLOAD_RESUME
    if (resumeOn() && safeOn('KEPT_TRUE') && (pending.step === 'ear' || pending.step === 'trem')) peekStep().then((k) => {
      if (job !== stopped || !k || k.build !== build() || k.resumes >= 1) return;
      stopped.error += ' The notes found so far were kept, so it goes on from there.';
      if (!view().hidden) render();
    }).catch(() => {});
    // If the transaction committed just before the process died, restore
    // that exact result. A re-read has the same song ID but a new log time.
    // UPLOAD_RESUME: it stopped again after going on from a kept step: the same advice a third time would not help
    if (resumeOn() && (pending.step === 'ear' || pending.step === 'trem')) peekStep().then((k) => {
      if (job !== stopped || !k || k.resumes < 1) return;
      stopped.error = 'The app restarted again at the same point with this recording. A phone has trouble with long recordings: trim it to the part you want (1 or 2 minutes) and choose it again.';
      if (!view().hidden) render();
    }).catch(() => {});
    if (pending.step === 'save') mySongs.all().then((records) => {
      if (job !== stopped) return;
      const saved = records.find((r) => r?.log?.made === pending.made && r.song?.versions?.[0]?.passes?.[0]);
      if (!saved) {
        if (pending.id && !pending.again && safeOn('NO_ORPHAN')) mySongs.has(pending.id).then((yes) => { if (!yes) return mediaStore.remove(`${pending.id}:upload`); }).catch((e) => noteErr(e, 'upload recovery'));   // NO_ORPHAN
        return;
      }
      const song = saved.song;
      job = { state: 'done', song, name: song.title, base: { ...song, versions: song.versions.slice(0, 1) }, move: 0 };
      onSaved(song, false);
      if (!view().hidden) render();
    });
    return true;
  }
  function cancelImport() {
    if (job?.state !== 'work' || job.saving) return;
    const cancelled = job;
    job = null;
    receipt.clear(cancelled.made);
    if (resumeOn()) clearSteps().catch(() => {});   // UPLOAD_RESUME: he chose to stop
    clearInterval(cancelled.tick);
    cancelled.cancelWorker?.();
    awake.off();
    render();
  }

  function render() {
    const box = $('#upBody'); if (!box) return;
    closeRegionPlayer?.(); closeRegionPlayer = null;
    onPreview(null);
    const lost = !document.activeElement || document.activeElement === document.body || box.contains(document.activeElement);   // A7
    box.innerHTML = ''; pairObs?.disconnect(); box.classList.remove('up-a', 'up-b', 'up-reveal');
    box.classList.toggle('up-start', !job || job.state === 'error');   // UP_START_FILL: the start screen spreads over the phone
    if (!job || job.state === 'error') {
      // Keep the file picker and sample comparison within reach on the same screen.
      box.append(el('div', 'up-hero', '<span class="up-disc" aria-hidden="true"><svg class="dic up-ic" viewBox="0 0 32 32" aria-hidden="true"><path class="f" d="M8 3h11l6 6v17a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M8 3h11l6 6v17a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM19 3v6h6"/><path d="M10.5 18v3M13.5 15v9M16.5 17v5"/><circle class="g" cx="24" cy="24" r="6.5"/><path class="d" d="M24 27.2v-6.2M21.4 23.4 24 20.8l2.6 2.6"/></svg></span>'));
      box.append(el('h1', 'up-title', 'Make a song'));   // ONE_NAME (lead, 2026-12-13): the same words as the Songs row; the lead line says from what
      box.append(el('p', 'up-lead', 'Choose an oud video or sound file. The app finds its notes on this phone; nothing leaves it.'));
      if (job && job.state === 'error') {
        const alert = el('p', 'up-error');
        alert.setAttribute('role', 'alert');
        alert.textContent = job.error;
        box.append(alert);
      }
      if (job?.unsaved) {   /* SAVE_AGAIN */
        const keep = el('button', 'btn second wide', 'Save again'); keep.type = 'button';
        keep.addEventListener('click', saveAgain); box.append(keep);
      }
      const b = el('button', 'btn primary wide up-go', 'Choose a video or sound file'); b.type = 'button';
      b.addEventListener('click', () => $('#upFile').click()); box.append(b);
      if (job?.retry) {
        const button = el('button','btn second wide',job.retry.label || 'Try this file anyway');
        button.type = 'button';
        button.addEventListener('click', () => {
          const retry = job?.retry;
          if (!retry) return;
          job.retry = null;
          start(retry.file,retry.again,retry.label ? retry.speech : true);
        });
        box.append(button);
      }
      // UP_START_FILL (2026-12-11, the design worker: 369 pt of empty screen under the button at 390x844, 760 on an iPad):
      // what works and what happens, in three short steps (the upload critic F1 / F7: say what works before he chooses),
      // and the last song he made, one tap away
      box.append(el('ol', 'up-steps up-how', '<li><b>A clip of solo oud</b><span>Phone close, no singing, up to 5 min</span></li>'
        + '<li><b>The app listens</b><span>Every note, then checked by ear</span></li>'
        + '<li><b>Practice it</b><span>Saved in My songs, line by line</span></li>'));
      const last = el('div', 'up-last'); last.hidden = true; box.append(last);
      mySongs.all().then((recs) => {
        const r = recs.filter((x) => x && x.song && x.song.versions).sort((a, c) => (c.at || 0) - (a.at || 0))[0];
        if (!r || !last.isConnected) return;
        const go = el('button', 'up-last-go', `<small>Your last song</small><b><bdi>${esc(r.song.title)}</bdi></b>`); go.type = 'button';
        go.addEventListener('click', () => onSaved(r.song, 'song'));
        last.append(go); last.hidden = false;
      });
      const demo = el('details', 'upload-demo');
      const slot = el('div');
      demo.append(el('summary', '', 'Try a sound comparison'), el('p', 'muted small', 'Hear the opening of <bdi lang="ar">حب إيه</bdi> in both versions.'), slot);
      demo.addEventListener('toggle', () => {
        if (demo.isConnected) onPreview(demo.open ? slot : null);
      });
      box.append(demo);
      return;
    }
    if (job.state === 'work') {
      askKit(job);   // UP_MOVE: ready by the time the song is
      box.append(el('div', 'up-spin', '<span class="up-disc" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 18V5.5l10-2v12.5"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/></svg></span>'));   // UPLOAD_LOOK: the rosette turns while it listens
      box.append(el('div', 'up-name', `<bdi>${esc(job.name)}</bdi>`));
      box.append(el('div', 'up-pct', `${Math.min(99, Math.round(job.f * 100))}%`));
      const bar = el('span', 'progress up-bar'); const i = el('i'); i.style.width = `${Math.round(job.f * 100)}%`; bar.append(i); box.append(bar);
      // A7 (fix round 2026-12-13, accessibility review: minutes of work and nothing said): the bar is a progressbar, and the
      // step line is a status that speaks when the step changes (not every percent)
      Object.entries({ role: 'progressbar', 'aria-label': 'Reading the notes', 'aria-valuemin': '0', 'aria-valuemax': '100' }).forEach(([k, v]) => bar.setAttribute(k, v));
      setProgress(bar, job);
      const st = el('p', 'up-step', esc(job.words)); st.setAttribute('role', 'status'); box.append(st);
      // UP_ETA (2026-12-11, a design review: only a percent and "keep this screen open"; a long file takes minutes): the
      // time left, from the time so far and the share done (shown once a tenth is done), and that he may switch screens
      box.append(el('p', 'muted small up-eta', etaText(job)));
      if (!job.saving) {
        const c = el('button', 'btn second wide', 'Cancel'); c.type = 'button';
        c.addEventListener('click', cancelImport); box.append(c);
      }
      return;
    }
    // GUIDED (2026-12-14, the owner: after an upload, not every setting at once). Screen A "Your song is ready": two big play
    // buttons side by side (the app's oud / his own recording; one playing stops the other: they drive the one comparison
    // player, js/song-compare.js, kept out of sight), "Move the song" under them so he hears, moves, hears again, then
    // "Practice line 1 ›" and a quiet "Something's off". That opens Screen B: the other settings one step at a time
    // (maqam, tuning and pitch, the counts, the name), Back / Next; its last step's main button is "Practice line 1 ›".
    // Every setting stays on the song page later (⋯ Song options: Move the song, Rename; Compare the sound).
    const s = job.song, v = s.versions[0], main = forPractice(v.passes[0]).notes.filter((n) => n[3] !== 'g').length;
    // UP_COUNTS (2026-12-11): the sure and the unsure add up to every written note, the number the lesson's "All N notes"
    // button shows; picks with no pitch are said apart
    const total = v.passes[0].notes.length, unsure = total - main;
    const unlabelled = v.passes[0].unlabelledPicks?.length || 0;
    job.suggest ??= s.title;
    const mine = job;
    // UP_RESULT: the name he types is kept in job.typed and saved after a pause, on leaving the step, and before he opens it
    job.applyName ??= async () => { clearTimeout(mine.nameTimer); const sg = mine.song, typed = String(mine.typed || '').trim().slice(0, 40), t = typed || mine.suggest;
      if (t === sg.title && !!typed === !!sg.named) return; await saveName(sg, t, !!typed); if (job === mine) onSaved(sg, false); };
    const tun = v.tuning, off = tun && Number.isFinite(tun.offset) ? tun.offset : 0, moved = Math.abs(off) >= 0.15;
    const hs = (x) => { const a = Math.round(Math.abs(x) * 10) / 10; return `${a} half step${a === 1 ? '' : 's'}`; };
    const open = async (mode) => { const sg = job.song; await job.applyName?.(); job = null; onSaved(sg, mode); };
    const practise = () => { const o = el('button', 'btn primary wide up-practise', 'Practice line 1 ›'); o.type = 'button';
      o.addEventListener('click', () => open('line')); return o; };   // U12: straight to line 1, Slowly (one tap less)
    const steps = ['maqam', ...(tun ? ['tuning'] : []), 'notes', 'name'];
    job.step = Math.max(0, Math.min(steps.length, job.step || 0));
    const way = job.way || ''; job.way = '';
    const focusOn = (h) => { if (!way && !(lost && !view().hidden)) return; h.tabIndex = -1;
      requestAnimationFrame(() => { if (document.body.contains(h) && (way || !document.activeElement || document.activeElement === document.body)) h.focus({ preventScroll: true }); }); };
    const goStep = (i, dir) => { if (job !== mine) return; if (mine.step === steps.indexOf('name') + 1) mine.applyName(); mine.step = i; mine.way = dir; render(); window.scrollTo(0, 0); };
    box.classList.add(job.step ? 'up-b' : 'up-a');

    if (!job.step) {   // ---- Screen A
      // a soft reveal, once per song (motion tokens; nothing under Reduce Motion): the tick draws, the blocks rise in turn
      box.classList.toggle('up-reveal', !job.shown); job.shown = true;
      const ready = el('h1', 'up-ready up-done', '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M7.5 12.5l3 3 6-6.5"/></svg>Your song is ready');
      box.append(ready, el('p', 'up-a-name', `<bdi>${esc(s.title)}</bdi>`));
      focusOn(ready);   // A7: focus goes to "Your song is ready" when the reading ends here (Cancel, where it was, is gone)
      const host = el('div', 'upload-playback up-play-host');
      if (!v.media) {
        const note = el('p', 'up-say muted', 'Your notes are saved. This device could not keep the recording. Keep the original file.');
        note.setAttribute('role','status');
        box.append(note);
      }
      if (job.unheard) { const note = el('p', 'up-say muted', UNHEARD); note.setAttribute('role', 'status'); box.append(note); }   // UNHEARD_SAID
      box.append(playPair(host, v.media ? ['oud', 'original'] : ['oud']), host);
      onPreview(host, s, { offset: moved && job.pitch === 'video' ? off : 0 });
      if (job.base) { askKit(job); box.append(moveRow()); }   // UP_MOVE
      const foot = el('div', 'up-foot'), off2 = el('button', 'link up-off', 'Something’s off'); off2.type = 'button';
      off2.addEventListener('click', () => goStep(1, 'fwd'));
      foot.append(practise(), off2); box.append(foot);
      return;
    }

    // ---- Screen B: one setting per step
    const id = steps[job.step - 1], n = steps.length;
    const card = el('div', 'up-stepbox' + (way ? ' up-' + way : ''));
    const dots = el('div', 'up-dots', steps.map((_, i) => `<i${i === job.step - 1 ? ' class="on"' : ''}></i>`).join('')); dots.setAttribute('aria-hidden', 'true');
    const head = el('h1', 'up-step-h', { maqam: 'The maqam it heard', tuning: 'The tuning', notes: 'The notes it found', name: 'Name your song' }[id]);
    card.append(el('p', 'up-step-of', `Step ${job.step} of ${n}`), dots, head);
    // Attach the step before mounting its comparison player. Its controls
    // are located in the document, including on repeat visits to Tuning.
    box.append(card);
    if (id === 'maqam') {
      const mr = s.maqamRead, one = (f, t) => esc(maqamLabel(maqamText(f, t)));
      const tiles = el('div', 'up-facts up-maq');
      const regions = s.earReview?.regions;
      if (regions && mr && mr.or) {
        const toCue = (m, t, part) => ({ title: m.family, home: homeName(m.family, m.tonic, NOTES),
          time: Math.round((regions.start + t) * 1000) / 1000, part });
        head.textContent = 'Two resting notes';
        const canListen = v.media && !job.move;
        const guide = canListen ? 'Hear the higher phrase, then the lower answer. A second resting note can belong to the same maqam.'
          : 'Listen for the two resting notes at these points. One melody can use both.';
        card.append(tiles, el('p', 'up-say up-regions', guide));
        closeRegionPlayer = regionPlayer(tiles, [
          toCue(mr.or, regions.first, 'Earlier'), toCue(mr, regions.answer, 'Later')
        ], canListen ? () => mediaStore.get(s.id + ':' + v.id) : null);
      } else if (!job.move && v.media && mr && s.earReview?.returns?.length === 2) {
        const answer = s.earReview.reason === 'answer';
        const samples = s.earReview.returns.map((x,i) => ({
          title: x.kind === 'descent' ? 'Step down' : 'Turn back',
          home: NOTES[x.key]?.ar || homeName(mr.family, mr.tonic, NOTES),
          time: Math.round(((v.media.starts?.p1 || 0) + x.t) * 1000) / 1000,
          part: answer ? (i === 0 ? 'First' : 'Answer') : (i === 0 ? 'First return' : 'Later return'), lead:x.lead, tail:x.tail,
        }));
        head.textContent = answer ? 'Two resting notes' : 'Hear where it lands';
        const name = el('p','up-say', (s.maqamSure && !fewForMaqam(s) ? 'Likely ' : 'Possible ') + one(mr.family,mr.tonic) +
          (mr.or ? '. ' + one(mr.or.family,mr.or.tonic) + ' also fits.' : '.'));
        const listen = answer ? 'Play the first phrase and its answer. Hear how the second phrase settles lower.'
          : 'Play both endings. Listen for the note they come back to.';
        card.append(name, tiles, el('p','up-say muted',listen));
        closeRegionPlayer = regionPlayer(tiles, samples, () => mediaStore.get(s.id + ':' + v.id));
      } else if (mr && mr.or) {
        tiles.append(el('div', 'up-fact', `<b>${one(mr.family, mr.tonic)}</b><small>first guess</small>`), el('div', 'up-fact', `<b>${one(mr.or.family, mr.or.tonic)}</b><small>or this one</small>`));
        const message = s.earReview?.reason === 'relative'
          ? 'Both use similar notes. This phrase keeps coming back to the first choice’s home note.'
          : 'Both fit these notes. Listen for the pitch the whole song settles on.';
        card.append(tiles, el('p', 'up-say', message));
      } else {
        const why = fewForMaqam(s) ? 'few' : s.earReview?.reason;
        const explanation = {
          short: 'The clip may end before the tune comes home. A longer phrase can change this guess.',
          few: 'There are too few clear notes to name the maqam with confidence.',
          open: 'The tune does not settle clearly here. Try a recording with the ending.',
          answer: 'There are two different resting notes. A longer passage can clarify the maqam.',
          fragment: 'Some notes that distinguish this maqam are missing. Try another phrase.',
          fourth: 'Bayati and Saba can start alike. The fourth note is unclear here.',
          home: 'The melody returns to this resting note. Listen to how the phrase ends.',
        };
        const tag = s.maqamSure === false || fewForMaqam(s) ? 'possible maqam' : 'likely maqam';
        tiles.append(el('div', 'up-fact', `<b>${esc(maqamLabel(s.maqam))}</b><small>${tag}</small>`));
        card.append(tiles, el('p', 'up-say', explanation[why] || 'This maqam fits the notes best.'));
      }
      if (!job.move && s.earReview?.reviews?.length) {
        for (const h of s.earReview.reviews.slice(0,2)) {
          if(!NOTES[h.from] || !NOTES[h.to] || !h.observations?.length)continue;
          if (v.passes[0].practiceTuning?.some(x=>x.key===h.from && x.to===h.to)) continue;
          const at = ((s.versions[0].media?.starts?.p1 || 0) + h.observations[0].t).toFixed(2);
          const note = el('p', 'up-say muted');
          note.textContent = 'At '+at+' s, compare '+NOTES[h.from].ar+' with '+NOTES[h.to].ar+'. The second pitch may fit. The notes are unchanged.';
          card.append(note);
        }
      }
      if (!job.move && v.passes[0].practiceTuning?.length) {
        const h = v.passes[0].practiceTuning[0], msg = el('p','up-say muted up-inflection');
        if (NOTES[h.to] && NOTES[h.key]) {
          msg.textContent = 'The recording leans toward '+NOTES[h.to].ar+' at '+
            ((v.media?.starts?.p1||0)+h.t).toFixed(2)+' s. Practice uses that pitch. All notes keeps '+NOTES[h.key].ar+'.';
          card.append(msg);
        }
      }
      if (job.move) card.append(el('p', 'up-say muted', `Moved ${hs(job.move)} ${job.move > 0 ? 'up' : 'down'} with the song.`));
    } else if (id === 'tuning') {
      // UP_PITCH + UP_ASSUMED (2026-12-12): what the app assumed about the tuning; the notes are written in the usual key of
      // the maqam, and the oud can play them at standard pitch or at the video's own pitch
      const tuneWords = tun && tun.keyWords && !tun.moved   /* KEY_WITNESS (912): the offset alone would say an impossible tuning (string 1 is فا) */
        ? `that ${tun.keyWords}, so the notes are written ${tun.shift ? `${hs(tun.shift)} ${tun.shift > 0 ? 'up' : 'down'}, ` : ''}in the usual key.`
        : !moved ? 'an oud in standard tuning.'
        : `an oud tuned ${hs(off)} ${off < 0 ? 'lower' : 'higher'} than standard, so the notes are written ${tun.shift ? `${hs(tun.shift)} ${tun.shift > 0 ? 'up' : 'down'}, ` : ''}in the usual key.`;
      card.append(el('p', 'up-say up-tuning up-assumed', `It assumed ${tuneWords}`));
      if (moved) {
        job.pitch ??= 'standard';
        card.append(el('p', 'up-flabel', 'Play the notes at'));
        const seg = el('div', 'seg up-pitch'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Play the notes at');
        const host = el('div', 'upload-playback up-play-host');
        for (const [k, label] of [['standard', 'Standard pitch'], ['video', 'Video’s pitch']]) {
          const b = el('button', job.pitch === k ? 'on' : '', label); b.type = 'button'; b.dataset.pitch = k; b.setAttribute('aria-pressed', String(job.pitch === k));
          b.addEventListener('click', () => { if (job.pitch === k) return; job.pitch = k; seg.querySelectorAll('button').forEach((x) => { const on = x.dataset.pitch === k; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); }); onPreview(host, job.song, { offset: k === 'video' ? off : 0 }); });
          seg.append(b);
        }
        card.append(seg, playPair(host, ['oud']), host);
        onPreview(host, s, { offset: job.pitch === 'video' ? off : 0 });
      } else card.append(el('p', 'up-say muted', 'So the notes play at the recording’s own pitch.'));
    } else if (id === 'notes') {
      /* UP_SURE (2026-12-11): how sure the app is, in one plain word */
      const all = total + unlabelled, share = all ? main / all : 1, word = share >= 0.85 ? 'Clear' : share >= 0.65 ? 'Mostly clear' : 'Hard to hear';
      const facts = el('div', 'up-facts'), tile = (b, sm, cls = '') => facts.append(el('div', 'up-fact ' + cls, `<b>${b}</b><small>${sm}</small>`));
      tile(main, s.earReview ? 'practice notes' : 'sure notes'); tile(unsure, 'unsure, left out'); tile(unlabelled, 'too unclear to name');
      card.append(facts, el('p', 'up-say up-sure', `The recording sounds: ${word}.`));
      if (unsure) card.append(el('p', 'up-say muted', `Turn on “All ${total} notes” in the lesson to practice the ${unsure} unsure ones too.`));
      if (v.passes[0].octaveReviews?.length) {
        const q=v.passes[0].octaveReviews[0];
        const at=((v.media?.starts?.p1 || 0)+q.t).toFixed(2);
        card.append(el('p','up-say muted','The octave trial moved a note up at '+at+' s. Compare it with the recording.'));
      }
      if (s.videoEnding) {
        const { time, skipped } = s.videoEnding;
        const why = 'Skipped ' + skipped + (skipped === 1 ? ' note' : ' notes') +
          ' from a video ending at ' + time.toFixed(2) + ' s.';
        const undo = v.media ? ' To include it, turn off Skip video endings in Settings, then choose Read the notes again in Song options.' :
          ' To include it, turn off Skip video endings and choose the original file again.';
        card.append(el('p', 'up-say muted up-end-cue', why + undo));
      }
      if (v.passes[0].optionalRepeats?.length) {
        const q=v.passes[0].optionalRepeats;
        const echo = q.some(x=>x.reason==='reflection');
        const number=echo ? (q.length===1?'One possible echo is':q.length+' repeats, including likely echoes, are')
          : (q.length===1?'One quiet repeat is':q.length+' quiet repeats are');
        card.append(el('p','up-say muted',number+' optional. Listen to the full performance or choose All notes to play every pick.'));
      }
      if (v.passes[0].phrasePicks?.length) {
        const n=v.passes[0].phrasePicks.length;
        card.append(el('p','up-say muted up-pulse', 'Simple keeps '+(n===1?'one extra stroke':n+' extra strokes')+' from the recording so the rhythm carries through.'));
      }
      if (job.cut) card.append(el('p', 'up-say muted', `Only the first ${MAX_SECONDS / 60} minutes of the recording were read.`));
    } else {
      // UP_RESULT (2026-12-11): visible label, the suggestion as a readable grey hint, 16 px so iPhone does not zoom, Done key
      const field = el('label', 'up-field'), inp = el('input', 'up-name-in');
      Object.assign(inp, { type: 'text', placeholder: job.suggest, maxLength: 40, autocomplete: 'off', value: job.typed || '' });
      inp.setAttribute('enterkeyhint', 'done'); inp.setAttribute('autocapitalize', 'words'); inp.setAttribute('dir', 'auto'); inp.setAttribute('aria-describedby', 'upNameHelp');
      inp.setAttribute('aria-label', 'Name your song');
      const help = el('small', 'up-help', `Leave it empty to keep “<bdi>${esc(job.suggest)}</bdi>”.`); help.id = 'upNameHelp';
      field.append(inp, help); card.append(field);
      inp.addEventListener('input', () => { mine.typed = inp.value; clearTimeout(mine.nameTimer); mine.nameTimer = setTimeout(mine.applyName, 600); });
      inp.addEventListener('change', mine.applyName);
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } });
      card.append(el('p', 'up-say muted', v.media ? 'Saved in My songs with your recording. You can rename it there too.' : 'Saved in My songs.'));
    }
    focusOn(head);
    const foot = el('div', 'up-foot up-nav'), back = el('button', 'btn second', '‹ Back'); back.type = 'button';
    back.addEventListener('click', () => goStep(job.step - 1, 'back'));
    if (job.step < n) { const nx = el('button', 'btn primary', 'Next ›'); nx.type = 'button'; nx.addEventListener('click', () => goStep(job.step + 1, 'fwd')); foot.append(back, nx); box.append(foot); return; }
    foot.append(back, practise()); box.append(foot);
    const a = el('button', 'link up-another', 'Make another'); a.type = 'button';
    a.addEventListener('click', async () => { await job.applyName?.(); job = null; render(); }); box.append(a);
  }
  // UP_MOVE: "Move the song", a stepper; a step goes to the next move that every note can make (a quarter-tone maqam has
  // no key one half step away, so its songs move by 2: a Bayati مي½♭ + 1 has no key)
  function moveRow() {
    const kit = job.moveKit, k = job.move || 0, ok = kit ? (job.moveOk ??= [-3, -2, -1, 1, 2, 3].filter((j) => !!moveSong(job.base, j, NOTES, kit.PREF, kit.SOLFA)).concat(0)) : [0];
    const next = (d) => { for (let j = k + d; Math.abs(j) <= 3; j += d) if (ok.includes(j)) return j; return null; };
    const hs = (x) => `${Math.abs(x)} half step${Math.abs(x) === 1 ? '' : 's'}`;
    const row = el('div', 'up-move'); row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'Move the song');
    const mv = (d, sign, words) => { const b = el('button', 'up-mv', sign), j = next(d); b.type = 'button'; b.setAttribute('aria-label', words); b.disabled = j == null || !!job.moving; b.addEventListener('click', () => { if (j != null) moveTo(j); }); return b; };
    const val = el('div', 'up-mv-val', `<b>Move the song</b><small>${k ? `${hs(k)} ${k > 0 ? 'up' : 'down'}` : 'As read'}</small>`); val.setAttribute('aria-live', 'polite');
    row.append(mv(-1, '−', 'Move the song down'), val, mv(1, '+', 'Move the song up'));
    return row;
  }
  // UP_MOVE: the analyzer's keys, loaded once per job while it reads (so Move the song is ready with the result); if they
  // arrive later, only the Move row is drawn again (the reveal is not played twice)
  function askKit(me) {
    if (!me || me.moveKit || me.kitAsked) return; me.kitAsked = true;
    import('./upload-analyze.js').then(({ PREF, SOLFA, HIGH_F5_KEYS = [] }) => { me.moveKit = { PREF: [...PREF, ...HIGH_F5_KEYS], SOLFA };
      if (job === me && me.state === 'done' && !me.step && !view().hidden) { const old = $('#upBody .up-move'); if (old) old.replaceWith(moveRow()); } }).catch(() => {});
  }
  // GUIDED: big play buttons that drive the comparison player (#comparePanel, js/song-compare.js) placed out of sight in
  // host: a tap presses its source button (one source plays at a time, so one playing stops the other), and each button
  // shows that source's state (playing, getting ready, not on this phone)
  let pairObs = null;
  const PLAY_IC = '<svg viewBox="0 0 24 24"><path class="f" d="M8 5.5v13l10.5-6.5z"/></svg>', PAUSE_IC = '<svg viewBox="0 0 24 24"><path class="f" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>';
  function playPair(host, which) {
    const pair = el('div', 'up-play' + (which.length === 1 ? ' one' : ''));
    const WORDS = { oud: ['Hear it on the oud', 'The notes it found'], original: ['Hear your recording', 'Your own file'] };
    const btns = which.map((src) => { const [t, sub] = WORDS[src], b = el('button', 'up-pb', `<span class="up-pb-ic" aria-hidden="true">${PLAY_IC}</span><b>${t}</b><small>${sub}</small>`);
      b.type = 'button'; b.dataset.src = src; b.disabled = true; b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => { const t = host.querySelector(`#comparePanel [data-source="${src}"]`); if (t && !t.disabled) t.click(); });
      pair.append(b); return b; });
    const sync = () => {
      if (!pair.isConnected) { obs.disconnect(); return; }
      const panel = host.querySelector('#comparePanel'), here = !!panel, status = here ? (panel.querySelector('#cmpStatus')?.textContent || '') : '';
      for (const b of btns) {
        const t = here && panel.querySelector(`[data-source="${b.dataset.src}"]`), playing = !!t && /^Pause/.test(t.getAttribute('aria-label') || '');
        const dead = !t || t.disabled, oud = b.dataset.src === 'oud';
        b.disabled = dead; b.classList.toggle('on', playing); b.setAttribute('aria-pressed', String(playing));
        const ic = b.querySelector('.up-pb-ic'), want = playing ? PAUSE_IC : PLAY_IC; if (ic.innerHTML !== want) ic.innerHTML = want;
        const sub = b.querySelector('small'), base = WORDS[b.dataset.src][1];
        const say = playing ? 'Playing · tap to pause' : oud && /Preparing/.test(status) ? 'Getting it ready…' : oud && /couldn’t load/.test(status) ? 'Could not play. Tap again.'
          : !oud && t && t.disabled && /isn’t saved/.test(status) ? 'Not on this phone' : base;
        if (sub.textContent !== say) sub.textContent = say;
      }
    };
    // the player is placed in host (js/app.js onPreview), so everything it changes happens inside host
    const obs = new MutationObserver(sync); pairObs?.disconnect(); pairObs = obs;
    obs.observe(host, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['aria-label', 'disabled', 'hidden'] });
    requestAnimationFrame(sync);
    return pair;
  }
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // UP_MOVE: the song moved k half steps from the song as read, saved, and the screen drawn again (the name he typed kept)
  async function moveTo(k) {
    const me = job; if (!me || me.state !== 'done' || !me.base || !me.moveKit || me.moving) return;
    const out = moveSong(me.base, k, NOTES, me.moveKit.PREF, me.moveKit.SOLFA); if (!out) return;
    me.moving = true;
    try {
      await me.applyName?.();   // his name first, so a late name save never puts the unmoved song back
      const cur = me.song, song = { ...out, title: cur.title, named: cur.named };
      await saveMoved(song, cur, me.base);
      if (job !== me) return;
      me.song = song; me.move = k; onSaved(song, false);
    } catch (_) { toast('The song could not be moved. Try again.', 3500); } finally { me.moving = false; }
    if (job === me && !view().hidden) render();
  }
  // UP_ETA2 (2026-12-11, the upload critic: "Less than a minute left" stood for up to 5 minutes and a 92 s video sat at
  // 92-98% for 4 min 46 s, because a clock pushed the bar and the time left came from that bar; the owner before:
  // "so that people can know how fast it's loading"). Now the bar and the time left come from the WORK done, never a
  // clock. Each step's time is estimated, and re-estimated from its own progress as it runs:
  //  - reading: before it has measured itself, READ_K x the recording's seconds; then its time so far / its share done
  //    (js/upload-analyze.js reports its share of the reading's TIME);
  //  - The Ear Pass and the tremolos: unknown until the reading ends (POST_K x the reading's time); then from what the
  //    reading found (suggestions and tremolo spans per second of recording, measured on the critic's five uploads);
  //    while running, from their own progress.
  // The bar is the time done / (time done + time left), never back; the time left is said in whole minutes, and "Less than
  // a minute" only when every step left has measured itself. A clock only re-reads the estimate once a second.
  const READ_K = 1.4, POST_K = 1.6, EAR_K = [0.3, 0.65], TREM_K = 5;
  const STEP_WORDS = { open: 'Opening the recording', read: 'Listening to the notes', ear: 'Checking each note again', trem: 'Shaping the tremolos', save: 'Saving' };
  const startStep = (j, k) => {
    if (j.cur === k) return;
    receipt.mark(j.made, k, j.again);
    const now = Date.now();
    if (j.cur) j.took[j.cur] = j.tookBefore?.[j.cur] ?? (now - j.stepAt) / 1000;   // UPLOAD_RESUME: a kept step counts the time it took the first time
    j.cur = k; j.stepAt = now; j.stepF = 0;
  };
  const stepEst = (j, k, el = 0, f = 0) => {   // seconds the step k takes in all (el, f: its time so far and share done)
    const sec = Math.max(4, j.seconds || 20);
    const prior = k === 'read' ? READ_K * sec : k === 'post' ? POST_K * (j.took.read || READ_K * sec) : k === 'ear' ? (j.took.read || READ_K * sec) * (EAR_K[0] + EAR_K[1] * (j.nSugg || 0) / sec)
      : k === 'trem' ? (j.took.read || READ_K * sec) * Math.min(1.5, TREM_K * (j.nTrem || 0) / sec) : 1;
    if (!(f > 0.02) || el < 2) return Math.max(prior, el * 1.1);
    const w = Math.min(1, f / 0.3);   // its own rate takes over as its share grows
    return Math.max(el / f * w + prior * (1 - w), el + 0.5);
  };
  const timing = (j) => {   // { f: the bar's share, left: seconds left, sure: every step left has measured itself }
    const now = Date.now(), el = (now - j.startAt) / 1000, k = j.cur || 'open', elS = (now - j.stepAt) / 1000;
    const est = stepEst(j, k, elS, j.stepF), cur = Math.max(0, est - elS);
    const rest = (k === 'open' ? (1 + POST_K) * stepEst(j, 'read') : k === 'read' ? POST_K * est : k === 'ear' && j.nTrem ? stepEst(j, 'trem') : 0) + (k === 'save' ? 0 : 1);
    // sure: the step running has measured itself and no step after it is still a guess
    const left = cur + rest, sure = k === 'save' || (j.stepF > 0.1 && (k === 'trem' || (k === 'ear' && !j.nTrem)));
    return { f: el / (el + left), left, sure };
  };
  const etaText = (j) => {   // UP_ETA2
    const keep = 'Keep the app open; you can use other screens meanwhile.';
    if (!j.startAt || !j.cur || j.cur === 'open' || (Date.now() - j.startAt) < 3000) return 'Working out the time left. ' + keep;
    const { left, sure } = timing(j);
    const say = left < 40 ? (sure ? 'Less than a minute left' : 'About half a minute left') : left < 75 ? 'About 1 minute left' : left < 105 ? 'About 1½ minutes left' : `About ${Math.round(left / 60)} minutes left`;
    return `${say}. ${keep}`;
  };
  const stepLine = (j) => {   // "Step 2 of 3 · Checking the notes by ear"
    const all = ['read', ...(j.nSugg == null || j.nSugg ? ['ear'] : []), ...(j.nTrem == null || j.nTrem ? ['trem'] : [])], i = all.indexOf(j.cur);
    return i >= 0 && all.length > 1 ? `Step ${i + 1} of ${all.length} · ${STEP_WORDS[j.cur]}` : STEP_WORDS[j.cur || 'open'];
  };
  const show = (j) => {   // the bar, its number, the step and the time left, from the work done
    if (job !== j || j.state !== 'work') return;
    // the bar never goes back; when a new estimate puts it behind, it keeps moving at the pace that ends it when the time
    // said ends (it then never stands still while work goes on)
    const now = Date.now(), tm = timing(j), dt = j.shownAt ? (now - j.shownAt) / 1000 : 0; j.shownAt = now;
    j.f = Math.min(0.99, tm.f > (j.f || 0) ? tm.f : (j.f || 0) + (0.99 - (j.f || 0)) * Math.min(1, dt / Math.max(1, tm.left))); j.words = stepLine(j);
    if (j.trace && (!j.trace.length || Date.now() - j.traceAt >= 2000) && j.trace.length < 600) { j.traceAt = Date.now(); j.trace.push([+((Date.now() - j.startAt) / 1000).toFixed(1), Math.round(j.f * 100), Math.round(timing(j).left)]); }
    if (view().hidden) return;
    const p = $('#upBody .up-pct'), b = $('#upBody .up-bar i'), w = $('#upBody .up-step'), e = $('#upBody .up-eta');
    if (!p) { render(); return; }
    p.textContent = `${Math.round(j.f * 100)}%`; b.style.width = `${Math.round(j.f * 100)}%`; if (w.textContent !== j.words) w.textContent = j.words; if (e) e.textContent = etaText(j);
    setProgress(b.parentElement, j);
  };
  // A7: the progressbar's value, with the step in words
  function setProgress(bar, j) { const v = Math.min(99, Math.round(j.f * 100)); bar.setAttribute('aria-valuenow', String(v)); bar.setAttribute('aria-valuetext', `${j.words}, ${v}%`); }
  const goP = (j, k, f = 0) => { if (job !== j) return; startStep(j, k); j.stepF = Math.max(j.stepF || 0, Math.min(1, f || 0)); show(j); };
  // again: an upload already saved (READ_AGAIN, 2026-12-04, the lead: an old upload "gets the live fixes and a log"):
  // its saved recording is read by today's app; the song keeps its id, name and recording, its notes are replaced
  async function start(file, again = null, allowSpeech = false) {
    if (job?.state === 'work' && safeOn('ONE_READING')) { toast('Another recording is being read. Try again when it is ready.', 4000); return; }   // the words of Read again
    if (job?.saving) return;
    if (job?.unsaved && safeOn('UNSAVED_KEPT')) {   /* there may be room by now; if not, only he gives it up */
      const kept = job; kept.moveOn = true; await saveAgain(); kept.moveOn = false;
      if (job !== kept || (kept.unsaved && !globalThis.confirm?.(leaveUnsaved(kept.name)))) return;
    }
    if (job?.unsaved) { const left = job; left.unsaved = false; settle(left); }   // UNSAVED_SAID: given up, so nothing is left to say
    cancelImport();
    const ticket = ++request;
    // UP_NAME_SPACES (2026-12-11, the upload critic: "Hob min tihib - player 1" became "Hob min tihib   player 1")
    const own = (file.name || '').replace(/[<>]/g, '').replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
    let name = again ? again.song.title : own;
    if (!again && fileLike(own)) { const recs = await mySongs.all(); name = uploadName(Math.max(recs.length, ...recs.map((r) => uploadNo(r?.song?.title))) + 1, Date.now()); }
    if (request !== ticket) return;
    const me = job = { state: 'work', made: new Date().toISOString(), again: !!again, f: 0, words: STEP_WORDS.open, name, startAt: Date.now(), took: {}, trace: [] };
    startStep(me, 'open');
    me.alive = safeOn('RESTART_SAID') ? hold('oud.upload.' + me.made) : null;   // RESTART_SAID: while it is held this reading lives, whatever another tab finds in storage
    // UPLOAD LOG (2026-12-03, the owner: "all upload logs can get saved and then an export all button with everything you
    // need to make this better"): saved with the song; leaves the phone only through Export all uploads (exportUploads)
    const T0 = performance.now(), log = { build: build(), made: me.made, readAgain: again ? { from: (again.log && again.log.build) || 'before upload logs', first: again.at || null } : undefined, file: { name: file.name || '', type: file.type || '', size: file.size || 0 }, steps: {}, errors: [] };
    const step = (k) => { log.steps[k] = Math.round(performance.now() - T0) / 1000; };
    awake.on(); render();
    // UP_PRELOAD (2026-12-11, the code worker: a 1.3 s freeze just before The Ear, when the pluck bank and the first audio
    // context are made, about 0.3 s for the context alone in Chromium): made now, while the recording is decoded and read
    // in the worker, so it never adds to The Ear's own work; also inside his tap, which iOS wants for audio
    const bankLate = memSwitch('upBankLate', UP_BANK_LATE);   // UP_BANK_LATE: after the reader instead
    if (!bankLate) import('./plucks.js').then((P) => P.loadPlucks()).catch(() => {});
    me.tick = setInterval(() => { if (job !== me || me.state !== 'work') { clearInterval(me.tick); return; } show(me); }, 1000);
    try {
      if (safeOn('STORAGE_FIRST')) {   /* no answer in 2 s is not a no */
        try { await Promise.race([mySongs.usable(), new Promise((r) => setTimeout(r, 2000))]); } catch (e) { noteErr(e, 'upload storage'); throw new Error(NO_STORAGE); }
        if (job !== me) return;
      }
      let ab, full;
      try { ({ ab, full } = await decodeRecording(file)); } catch (e) { throw new Error(e && e.plain ? e.message : NOT_SOUND); }
      memMark('decoded');
      if (job !== me) return;
      const ch = ab.numberOfChannels, n = Math.min(ab.length, Math.round(MAX_SECONDS * ab.sampleRate));
      const duration = Math.max(full || 0, ab.length / ab.sampleRate);   // UP_CUT: the whole recording's length, though only its start was decoded
      me.seconds = Math.min(duration, MAX_SECONDS); me.cut = duration > MAX_SECONDS + 1; /* only the first MAX_SECONDS are read: said on the result */ log.file.seconds = +duration.toFixed(3); log.file.decoded = +(ab.length / ab.sampleRate).toFixed(3); log.file.rate = ab.sampleRate; log.file.channels = ch; step('decoded');
      let rate = ab.sampleRate;
      if (duration < 2) { ab = null; throw new Error('This recording is too short. Choose one of at least a few seconds.'); }
      // Inspect the unprocessed end only when the whole file is available.
      // The native separator can remove the distinctive bass cue.
      let cue = null, endReview = null;
      if (skipEnding() && !me.cut && n === ab.length && Math.abs(duration - n / rate) < 0.1) {   // END_CUE (build 921): skipEnding itself says when (for everyone, or the preview trial)
        try {
          endReview = await import('./video-ending.js');
          if (job !== me) return;
          cue = endReview.videoEnding(ab.getChannelData(0), rate);
        } catch (error) { log.errors.push('End review unavailable: ' + String(error)); }
      }
      // Native iOS CoreML acceleration (Apple Neural Engine): HTDemucs stem separation + BasicPitch onsets + CREPE-full pitch.
      // 100% inert on web/GitHub (window.Capacitor?.Plugins?.OudNativeML is undefined -> zero overhead, zero web regression).
      let neural = null, nativeCleaned44 = null;
      const nativeML = typeof window !== 'undefined' && window.Capacitor?.Plugins?.OudNativeML;
      if (nativeML) {
        let sid = null, listener = null;
        try {
          const avail = await nativeML.isAvailable();
          if (job !== me) return;
          if (avail && avail.available) {
            const useCh = ch >= 2 ? 2 : 1;
            const c0 = ab.getChannelData(0), c1 = useCh === 2 ? ab.getChannelData(1) : null;
            const started = await nativeML.startSession({ sampleRate: Math.round(rate), channels: useCh, totalSamples: n });
            sid = started && started.sessionId;
            if (sid) {
              const b64Of = (bytes) => {
                let s = '';
                for (let k = 0; k < bytes.length; k += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(k, k + 0x8000));
                return btoa(s);
              };
              const chunkFrames = 65536;
              for (let off = 0; off < n; off += chunkFrames) {
                if (job !== me) break;
                const cnt = Math.min(chunkFrames, n - off);
                const pcm = new Int16Array(cnt * useCh);
                if (useCh === 2) {
                  for (let i = 0; i < cnt; i++) {
                    pcm[i * 2] = Math.max(-32768, Math.min(32767, Math.round(c0[off + i] * 32767)));
                    pcm[i * 2 + 1] = Math.max(-32768, Math.min(32767, Math.round(c1[off + i] * 32767)));
                  }
                } else {
                  for (let i = 0; i < cnt; i++) pcm[i] = Math.max(-32768, Math.min(32767, Math.round(c0[off + i] * 32767)));
                }
                await nativeML.appendChunk({ sessionId: sid, data: b64Of(new Uint8Array(pcm.buffer)) });
              }
              if (job === me) {
                if (typeof nativeML.addListener === 'function') {
                  listener = await nativeML.addListener('progress', (ev) => {
                    if (job === me && ev && ev.sessionId === sid) goP(me, 'open', 0.25 + 0.65 * (ev.fraction || 0));
                  });
                }
                if (job !== me) return;
                const keepOriginal = keepSolo();
                const out = await nativeML.processSession({ sessionId: sid, keepSolo:keepOriginal });
                if (job === me && out) {
                  log.nativeML = { scene: out.scene || null, timingsMs: out.timingsMs || null };
                  const solo = keepOriginal && out.scene?.separated === false;
                  if (out.neural && !solo) neural = out.neural;
                  if (solo) log.nativeML.keptOriginalReader = true;
                  if (out.scene?.separated) {
                    const expected = Math.floor(n * 44100 / rate);
                    nativeCleaned44 = await readCleanedTrack(nativeML, sid, out.cleanedLength, expected, () => job === me);
                  }
                  step('nativeML');
                }
              }
            }
          }
        } catch (err) {
          log.errors.push('nativeML: ' + (err && err.message || err));
          neural = null; nativeCleaned44 = null;
        } finally {
          if (listener && typeof listener.remove === 'function') { try { await listener.remove(); } catch (_) {} }
          if (sid) { try { await nativeML.endSession({ sessionId: sid }); } catch (_) {} }
        }
      }
      if (job !== me) { ab = null; return; }
      let x, mix = null;
      const refine = privateTrial() && reviewPlaying();
      if (nativeCleaned44) {
        if (refine) {
          try {
            const { mixLevels } = await import('./pick-review.js');
            if (job !== me) return;
            mix = mixLevels(ab.getChannelData(0), ch > 1 ? ab.getChannelData(1) : null, rate, n);
          } catch (e) { log.errors.push('Mix levels unavailable: '+String(e)); }
        }
        x = nativeCleaned44; nativeCleaned44 = null; rate = 44100;
      } else {
        x = new Float32Array(n);
        for (let c = 0; c < ch; c++) { const d = ab.getChannelData(c); for (let i = 0; i < n; i++) x[i] += d[i] / ch; }
      }
      ab = null;
      memMark('mixed to mono');
      goP(me, 'open', 0.9);
      // UPLOAD_RESUME (js/upload-resume.js): the same sound read before by this build, stopped after a finished step
      let fp = null, kept0 = null;
      if (resumeOn() && !neural) {
        try { fp = await fingerprint(x, rate, [build(), MAX_SECONDS, !!allowSpeech, !!privateTrial()].join('|')); kept0 = await loadStep(fp); }
        catch (e) { log.errors.push('resume: ' + (e && e.message || e)); fp = null; kept0 = null; }
        if (job !== me) return;
        memMark('fingerprint');
        if (kept0) { markResumed(fp).catch(() => {}); log.resumed = { step: kept0.step, at: new Date(kept0.at).toISOString(), tries: (kept0.resumes || 0) + 1 }; if (kept0.read?.sec > 0) me.tookBefore = { read: kept0.read.sec }; }
      }
      if (fp && !again && safeOn('SAME_FILE')) {   /* fp says: the same sound, build and options, so the same notes */
        const twin = (await mySongs.all()).find((r) => r?.log?.fp === fp && !r.log.unheard && r.song?.versions?.[0]?.passes?.[0]);
        if (job !== me) return;
        if (twin) {
          me.state = 'done'; me.song = twin.song; me.name = twin.song.title; me.base = null; awake.off();   // no Move row here: he may have moved it since (Song options has it)
          onSaved(twin.song, false); toast(`You already made this song: “${twin.song.title}”.`, 5000);
          if (!view().hidden) render();
          return;
        }
      }
      let y44 = null, y22, y32 = null, y16 = null;
      // UP_RESAMPLE_WORKER: x moves to the worker whole (its own buffer), the copies are made there
      const inWorker = !kept0 && rate >= 44100 && x.byteOffset === 0 && x.byteLength === x.buffer.byteLength && memSwitch('upResampleWorker', UP_RESAMPLE_WORKER);
      const xw = inWorker ? x : null;
      if (kept0) y22 = await resample(x, rate, 22050);   // only The Ear's copy: the reader's result is kept
      else if (inWorker) memMark('x to the worker');
      else { y44 = await resample(x, rate, 44100); memMark('y44'); y22 = await resample(x, rate, 22050); memMark('y22'); y32 = await resample(x, rate, 32000); memMark('y32'); y16 = await resample(x, rate, 16000); memMark('y16'); }
      x = null;
      if (job !== me) return;
      const earBack = !kept0 && (inWorker || memSwitch('upEarBack', UP_EAR_BACK));   // UP_EAR_BACK: the worker gives y22 back with its result
      let yEar = kept0 ? y22 : earBack ? null : y22.slice();   // the recording for the page's ear (y22 goes to the worker)
      memMark('yEar');
      step('resampled');
      goP(me, 'read', 0);
      const r = kept0 ? kept0.r : await new Promise((res, rej) => {
        const w = new Worker(new URL('./upload-worker.js', import.meta.url), { type: 'module' });
        let unwatch = null; const life = safeOn('WORKER_LIFE') ? 'oud.reader.' + me.made : null;
        const stop = () => { unwatch?.(); w.terminate(); me.cancelWorker = null; };
        const broke = (words, why) => { if (job === me) { noteErr(why, 'upload reader'); me.retry = { file, again, label: 'Try again', speech: allowSpeech }; } rej(new Error(words)); };
        me.cancelWorker = () => { stop(); rej(new Error('Import cancelled.')); };
        w.onmessage = ({ data: m }) => {
          if (job !== me) return;
          if (m.type === 'progress') { goP(me, 'read', m.f); return; }
          if (m.type === 'alive') { unwatch = whenGone(life, () => { stop(); broke(STOPPED, 'the reader ended without a word'); }); return; }   // WORKER_LIFE
          stop();
          if (m.type === 'done' && earBack) {   // UP_EAR_BACK
            if (m.y22 instanceof Float32Array && m.y22.length === n22) { yEar = m.y22; res(m.result); }
            else rej(new Error('The notes could not be read. Choose the file again.'));
          } else if (m.type === 'done') res(m.result);
          else if (m.raw && safeOn('PLAIN_WORDS')) broke(STOPPED, m.message);
          else rej(new Error(m.message));
        };
        w.onerror = (e) => { stop(); if (safeOn('PLAIN_WORDS')) broke(e.message ? STOPPED : NOT_LOADED, e.message || 'the reader could not be loaded'); else rej(new Error(e.message || 'The analysis stopped.')); };
        w.onmessageerror = () => { stop(); rej(new Error('The notes could not be read. Choose the file again.')); };
        const n22 = inWorker ? Math.floor(xw.length * (22050 / rate)) : y22.length;   // js/resample.js's length
        try {
          if (inWorker) w.postMessage({ x: xw, rate, neural, checkSpeech: privateTrial() && !allowSpeech, earBack: true, ...(life ? { life } : {}) }, [xw.buffer]);   // UP_RESAMPLE_WORKER
          else w.postMessage({ y22, y32, y44, y16, neural, checkSpeech: privateTrial() && !allowSpeech, ...(earBack ? { earBack: true } : {}), ...(life ? { life } : {}) }, [y22.buffer, y32.buffer, y44.buffer, y16.buffer]);
        }
        catch (err) { stop(); rej(err); }
      });
      memMark('reading received');
      if (bankLate) import('./plucks.js').then((P) => P.loadPlucks()).catch(() => {});   // UP_BANK_LATE
      if (job !== me) return;
      me.nSugg = (r.suggestions || []).length; me.nTrem = r.earTrem && r.tremolo ? r.tremolo.length : 0;
      step('read'); log.notesRead = kept0?.read ? kept0.read.notes : r.notes.map((n) => n.slice()); log.levelsRead = kept0?.read ? kept0.read.levels : r.levels ? r.levels.slice() : null;
      const readLog = { notes: log.notesRead, levels: log.levelsRead, sec: kept0?.read ? kept0.read.sec : +(log.steps.read - (log.steps.resampled || 0)).toFixed(1) };
      if (fp && !kept0) { try { await saveStep(fp, 'read', r, readLog); } catch (e) { log.errors.push('resume: ' + (e && e.message || e)); } if (job !== me) return; }
      // UP_NOT_OUD (see notOud): a recording that is not solo oud is refused before The Ear spends minutes on it
      if (r.clarityCheck?.speech && !allowSpeech) {
        // Keep only the chosen File for an explicit retry. Drop the sample
        // arrays, skip the expensive playback pass and do not save bad notes.
        me.retry = {file,again};
        throw new Error('This sounds mostly like speech. Choose a part with clearer oud, or try this file anyway.');
      }
      const odd = notOud(r, NOTES);
      if (odd) { log.notOud = odd; throw new Error(NOT_OUD); }
      await finishReading(r, yEar, NOTES, { onStep: (k, f) => goP(me, k, f), mark: step, errors: log.errors, alive: () => job === me, from: kept0 ? kept0.step : null, save: fp ? (k) => saveStep(fp, k, r, readLog) : null });
      memMark('ear done');
      if (job !== me) return;
      if (safeOn('UNHEARD_SAID') && (me.nSugg || me.nTrem)) {
        const { earSoundLost } = await import('./plucks.js');
        me.unheard = log.errors.some((x) => /^ear (pass|tremolo):/.test(x)) || earSoundLost();
        if (me.unheard) log.unheard = true;
        if (job !== me) return;
      }
      if (!r.notes.some(n => n[3] !== 'g')) {
        throw new Error('No clear notes could be confirmed for practice. Try a short passage with clearly picked oud notes.');
      }
      let chart = r;
      if (cue && endReview) {
        try { chart = endReview.beforeVideoEnding(r, cue); }
        catch (error) { log.errors.push('End review unavailable: ' + String(error)); }
        log.videoEnding = { time: cue.time, skipped: r.notes.length - chart.notes.length, strength: cue.strength };
      }
      const id = again ? again.id : 'my-' + Date.now().toString(36), song = makeSong(chart, { id, name, duration });
      if (chart !== r) song.videoEnding = { time: cue.time, skipped: r.notes.length - chart.notes.length };
      if (privateTrial()) {
        // Derive exercises only after the full reading is final. Evidence
        // for changing a practice pitch must come from the recording.
        try {
          const [{ restReading }, { pitchEvidence, regionEvidence }, { readEndings }, { keepNamer }] = await Promise.all([
            import('./rest-reading.js'), import('./intonation.js'), import('./phrase-endings.js'), import('./maqam-name.js'),
          ]);
          if (job !== me) return;
          const firstPass = song.versions[0].passes[0];
          let reading=chart;
          if (neural?.crepe && testOctaves()) {
            const { lateReview, applyReviewedOctaves } = await import('./late-pitch.js');
            if (job !== me) return;
            const corrections=lateReview(yEar, chart, NOTES, neural.crepe);
            if (corrections.length) {
              firstPass.notes=applyReviewedOctaves(chart.notes, corrections);
              firstPass.octaveReviews=corrections;
              reading={...chart,notes:firstPass.notes};
            }
            log.octaveReviews=corrections;
          }
          let { mode: mr, cues } = readEndings(reading, NOTES, restReading(reading, NOTES));
          let regions = regionEvidence(reading, yEar, NOTES);
          // A second interpretation is a listening cue. Never rewrite
          // pitches or replace the raw first choice on this evidence.
          if (regions) {
            mr.or = regions.upper;
            mr.uncertain = true;
            mr.reason = 'regions';
            log.regionEvidence = regions;
          }
          if (r.maqamName) ({ mr, cues, regions } = keepNamer(r.maqamName, mr, cues, regions));   // MAQAM_NAME (on only): its name is kept, the card does not contradict it
          const reviews = pitchEvidence(reading, yEar, NOTES);
          const checkRepeats = optionalPicks();
          const optional = checkRepeats ? quietRepeats(reading, yEar) : [];
          // With a separated source, an unavailable mix comparison must
          // not be mistaken for evidence of a clean solo performance.
          if (refine && (!log.nativeML?.scene?.separated || mix)) {
            const [{ reviewPicks }, { simplified }] = await Promise.all([
              import('./pick-review.js'), import('./library.js'),
            ]);
            if (job !== me) return;
            const reduced = simplified(song.versions[0], mr).passes[0];
            const q = reviewPicks(reading, yEar, reduced, mix, optional, checkRepeats);
            optional.push(...q.extra);
            if (q.tuning.length) firstPass.practiceTuning=q.tuning;
            if (q.pulses.length) firstPass.phrasePicks=q.pulses;
            log.practiceReview = { tuning:q.tuning, pulses:q.pulses, mixed:!!mix, heldBack:q.heldBack };
          }
          mix = null;
          if (optional.length) {
            firstPass.optionalRepeats=optional;
            const main=forPractice(firstPass).notes.filter(n=>n[3]!=='g').length;
            song.versions[0].about='Made from your recording. '+main+' notes for practice.';
            log.optionalRepeats=optional;
          }
          song.maqam = maqamText(mr.family, mr.tonic, mr.or);
          song.maqamSure = !mr.uncertain;
          song.maqamRead = { family:mr.family, tonic:mr.tonic, or:mr.or || null };
          song.earReview = { reason:mr.reason, last:mr.last, rests:mr.rests, reviews, ...(!regions && cues.length ? { returns:cues } : {}), ...(regions ? { regions:{ first:regions.first, answer:regions.answer, start:reading.start } } : {}) };
          log.modeReview = mr;
          log.pitchReview = reviews;
          step('music review');
        } catch (error) { log.errors.push('Review unavailable: '+String(error)); }
      }
      if (again?.song?.named) song.named = true;   // (review) Read again keeps a name he chose
      const itsMedia = song.versions[0].media;
      const keepSong = async () => {   /* SAVE_AGAIN: the same last step can be tried again with the finished song */
      song.versions[0].media = itsMedia;
      me.unsaved = true;
      me.saving = true;
      goP(me, 'save', 0);
      if (safeOn('NO_ORPHAN')) receipt.mark(me.made, 'save', me.again, again ? null : id);
      if (!view().hidden) render();
      const recording = `${id}:upload`;
      const kept = again ? !!(await mediaStore.get(recording)) : await mediaStore.put(recording, file, file.name || name);   // read again: the saved recording stays as it is
      if (!kept) song.versions[0].media = null;
      step('saved recording'); log.recordingKept = !!kept;
      try {
        const [E, P] = await Promise.all([import('./ear.js'), import('./plucks.js')]);
        log.switches = { analyzer: r.switches || null, ear: E.SWITCHES || null, player: P.SWITCHES || null };
      } catch (e) { log.errors.push('switches: ' + (e && e.message || e)); }
      log.progress = me.trace;   // UP_ETA2: [seconds, bar %, seconds left said] every 2 s, to check the time left on his phone
      if (fp) log.fp = fp;   // SAME_FILE
      log.reading = r;   // everything the analyzer read and decided: notes, levels, votes, witnesses, tremolo spans and ways, suggestions with The Ear's scores
      try {
        const old = again && noteChangeOn() ? await mySongs.one(id) : null, asked = old && readKeepsOn() ? await answersOf(old, NOTES) : null, back = !old ? null : readKeepsOn() ? carryRead(old, song, log, asked) : moveEdits(id, old.song, song);
        if (!back && old && readKeepsOn()) throw new Error('no room for his edits');   // READ_KEEPS: the song stays as it was, Save again is offered
           // NOTE_CHANGE: read again = as read: the edits of a moved song come back to that key (no room: they stay as they are)
        try { await mySongs.save({ id, song, at: again ? again.at || Date.now() : Date.now(), log }); } catch (error) { back?.(); throw error; }
        import('./keep-data.js').then((m) => m.keepData()).catch(() => {});   // KEEP_DATA (code worker): ask the browser to keep his songs
      } catch (error) {
        if (kept && !again) await mediaStore.remove(recording);
        throw error;
      }
      me.saving = me.unsaved = false;
      me.state = 'done'; me.song = song; me.base = { ...song, versions: song.versions.slice(0, 1) }; me.move = 0; awake.off();   // UP_MOVE: as read (addSong adds a version)
      if (fp) clearSteps().catch(() => {});   // UPLOAD_RESUME: saved, nothing to go on from
      onSaved(song, false);
      if (view().hidden || me.moveOn) toast(me.unheard ? `Your song “${name}” is ready in Songs. ${UNHEARD}` : kept ? `Your song “${name}” is ready in Songs.` : 'Notes saved. This device could not keep the recording.', me.unheard ? 9000 : 5000); else render();
      };
      me.keepSong = keepSong;
      await keepSong();
    } catch (e) {
      if (job !== me) return;
      failed(me, e);
    } finally {
      clearInterval(me.tick);
      settle(me);
    }
  }
  // the reading has ended: its receipt goes. UNSAVED_SAID: not while its finished song lives only in this page
  function settle(me) {
    if (job === me && me.unsaved && safeOn('UNSAVED_SAID')) return;
    me.alive?.then((free) => free && free());
    if (job === me) receipt.clear(me.made);
  }
  function failed(me, e) {
    me.saving = false;
    me.state = 'error';
    if (me.unsaved && safeOn('SAVE_AGAIN')) { noteErr(e || 'the write was taken back', 'upload save'); me.error = SAVE_REFUSED; }
    else { me.unsaved = false; me.error = e.message || String(e); }
    awake.off(); if (!view().hidden) render(); else toast(me.error, 5000);
  }
  async function saveAgain() {   // SAVE_AGAIN
    const me = job; if (!me?.unsaved || me.saving) return;
    me.state = 'work'; me.error = ''; receipt.mark(me.made, 'save', me.again);
    try { await me.keepSong(); } catch (e) { if (job === me) failed(me, e); } finally { settle(me); }
  }
  $('#upFile').addEventListener('change', (e) => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) start(f); });
  async function readAgain(id) {   // false when the phone has no recording for it
    const rec = (await mySongs.all()).find((x) => x && x.id === id), media = rec && await mediaStore.get(`${id}:upload`);
    if (!rec || !media || !media.blob) return false;
    start(new File([media.blob], media.name || 'recording', { type: media.blob.type || '' }), rec);
    return true;
  }
  return { render, start, readAgain, recover, recoverClosed, busy: () => !!job && job.state === 'work', unsaved: () => !!job?.unsaved };
}
