// NOTE_EDIT (2026-12-06, second builder; the owner, 2026-12-05: "user needs to be able to remove notes he doesnt think
// theyre right or wrongfully putten"). He removes a note of a song he thinks is wrong, and gets it back when he changes
// his mind. The edits live on his phone only (localStorage, one list per song, version and pass); the song itself is
// never changed. A removed note is left out of the pass the app builds (js/app.js setPass), so Listen does not play it,
// Slowly and In time do not ask for it, and the song's lines do not show it. The sheet below draws itself, so the design
// can move its entry button anywhere: call openNoteEdit() (js/app.js section "removed notes").
import { NOTES, neckStrings, openMidi, noteHTML, arNotes, SHOW } from './notes.js';
import { SONGS, buildPass, simplified, groupsOf, xLabel, linesLike } from './library.js';
import { forPractice } from './quiet-repeats.js';
import { joinedAfter } from './lesson-plan.js';
import { mediaStore } from './media.js';
import { audioCtx, playNote, stopAll, refShift } from './audio.js';
import { loadPlucks, plucksReady, playPlucks, stopPlucks } from './plucks.js';

export const NOTE_EDIT = true;
// NOTE_CHANGE (2026-12-22, the upload builder; research A1: a wrong name is the most common complaint about every app that
// writes notes from a recording, and those that let you fix a note only by deleting it are given up): a wrong note can get
// its right name, not only go. He taps the note, hears the recording there and then the app's note, and picks the name:
// an octave away, a neighbour (quarter tones too), or "not played". The note keeps its place and its length.
//  - What build 927 stored stays as it is: `oudcoach.removed.<song>.<version>.<pass>`, a list of [time, name]; "not played"
//    writes the same thing. New names live beside it in `oudcoach.changed.<song>.<version>.<pass>` = [[time, name as read, new
//    name]] (a new name equal to the old one: an unsure note he heard and calls right). A build without this switch never looks
//    at that list and opens the song as before. The saved song and its reading are never touched: "As read" empties the lists.
//  - The edits are laid over the BUILT pass (NOTE_FIX below), so every line keeps its number and its saved progress, and what
//    the lesson, Listen, the note sheet and the line counts draw all follow. Simple is cut from the first version, so it follows
//    that version's edits by the time of each note.
// On for everyone since build 2026-12-23.931. On one phone: localStorage 'oudcoach.noteChange' = 'true' / 'false'. OFF: build 927 exactly.
export const NOTE_CHANGE = true;
const flag = (name, on) => { let v = null; try { v = globalThis.localStorage?.getItem('oudcoach.' + name) ?? null; } catch (_) { v = null; } return v === 'true' ? true : v === 'false' ? false : on; };
export const noteChangeOn = () => NOTE_EDIT && flag('noteChange', NOTE_CHANGE);
// READ_KEEPS (2026-12-24): "Read the notes again" writes the notes at slightly other times, sometimes under other names, and every
// Keep, Remove and new name was looked up by the old time and name: most of them were on the phone and counted no more. ON: each
// goes to the same stroke of the new reading, found by its time in the recording and the pitch that is heard (carryRead).
// MOVE_KEEPS (2026-12-24): a move on the upload's own screen started from the song as that screen had last drawn it, so what he
// decided on the song page after moving it there was lost. ON: it starts from the song as it is saved.
// On one phone: localStorage 'oudcoach.readKeeps' / 'oudcoach.moveKeeps' = 'true' / 'false'. Both need NOTE_CHANGE.
export const READ_KEEPS = false, MOVE_KEEPS = false;
export const readKeepsOn = () => noteChangeOn() && flag('readKeeps', READ_KEEPS), moveKeepsOn = () => noteChangeOn() && flag('moveKeeps', MOVE_KEEPS);
const key = (s, v, p) => `oudcoach.removed.${s}.${v}.${p}`;
const same = (a, n) => Math.abs(a[0] - n[0]) < 0.002 && a[1] === n[1];

export function removedOf(songId, verId, passId) {
  try { return JSON.parse(localStorage.getItem(key(songId, verId, passId)) || '[]'); } catch (_) { return []; }
}
function save(songId, verId, passId, list) {
  try { if (list.length) localStorage.setItem(key(songId, verId, passId), JSON.stringify(list)); else localStorage.removeItem(key(songId, verId, passId)); } catch (_) {}
}
// the raw pass without the notes he removed (the same object when he removed none)
export function withoutRemoved(songId, verId, raw) {
  if (!NOTE_EDIT || !raw) return raw;
  const R = removedOf(songId, verId, raw.id);
  return R.length ? { ...raw, notes: raw.notes.filter((n) => !R.some((a) => same(a, n))) } : raw;
}
// NOTE_FIX (2026-12-07, the owner on his phone: "It doesn't remove from the sound" and "the lines get messed up. Like one
// gets short, one gets long"): the pass is built and its lines cut (LINE_SPLIT) from the ORIGINAL notes, then the removed
// notes are dropped here inside their lines: every line keeps its boundaries and its saved progress. The note before a
// removed one rings on to the next kept note; indexes are renumbered (the players look up chart[i + 1]).
// LAST_NOTE (2026-12-22): a line keeps at least one note. With all of them out the lesson had nothing to ask for and broke,
// and the app did not start again while that line was open. shown = the pass the lesson practises, before his edits: Listen
// plays the full pass, and both must keep the same note. The note he took out last stays.
const taken = (a, n) => Math.abs(a[0] - n.t) < 0.002 && a[1] === n.key;
const LAST_NOTE = true;   // off: every note of a line can be taken out again (build 927: the lesson breaks)
export function keepLast(R, shown) {
  if (!LAST_NOTE || !R.length || !shown) return R;
  const lines = new Map(); for (const n of shown.notes) { if (!lines.has(n.line)) lines.set(n.line, []); lines.get(n.line).push(n); }
  let out = R;
  for (const all of lines.values()) {
    const main = all.filter((n) => !n.grace), L = main.length ? main : all;
    if (!L.every((n) => out.some((a) => taken(a, n)))) continue;
    let last = -1; out.forEach((a, i) => { if (L.some((n) => taken(a, n))) last = i; });
    out = out.filter((_, i) => i !== last);
  }
  return out;
}
export function dropRemoved(songId, verId, passId, built, shown = built) {
  if (!NOTE_EDIT || !built) return built;
  if (noteChangeOn()) { const raw = rawOf(songId, verId, passId); if (raw) return editedPass(...raw, built, shown); }   // no such reading at hand: the notes taken out stay out, as below
  const R = keepLast(removedOf(songId, verId, passId), shown); if (!R.length) return built;
  const keep = built.notes.filter((n) => !R.some((a) => taken(a, n)));
  if (keep.length === built.notes.length) return built;
  const notes = keep.map((n, i) => {
    const dur = +((i + 1 < keep.length ? keep[i + 1].t : built.end) - n.t).toFixed(3);
    return { ...n, i, dur, quick: !n.grace && dur < 0.16 };
  });
  return { ...built, notes };
}
// remove the note, or bring it back when it is removed; returns true when it is now removed
export function toggleRemoved(songId, verId, passId, n) {
  const R = removedOf(songId, verId, passId), i = R.findIndex((a) => same(a, n));
  if (i >= 0) R.splice(i, 1); else R.push([n[0], n[1]]);
  save(songId, verId, passId, R);
  return i < 0;
}
export function restoreAll(songId, verId, passId) { save(songId, verId, passId, []); }

// (build 927's sheet, used while NOTE_CHANGE is off)
// The sheet: the notes of one line (or all of them) as big buttons in playing order. A tap removes a note (crossed
// out) or brings it back; "Undo" takes back the last tap; "Bring all back" clears this pass's edits. onDone() is called
// when the sheet closes and something changed.
let sheet = null;
export function openEditor({ songId, verId, raw, line, inLine, title, onDone, shown = null }) {
  if (!sheet) {
    sheet = document.createElement('section');
    sheet.id = 'noteEditSheet'; sheet.className = 'sheet'; sheet.hidden = true;
    sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', 'Edit notes');
    document.body.append(sheet);
  }
  // inLine (NOTE_FIX): the line the lesson shows (LINE_SPLIT cut it); else the song's own line number
  const notes = raw.notes.filter((n) => n[1] && NOTES[n[1]] && (typeof line !== 'number' || (inLine ? inLine(n) : n[2] === line)));
  const undo = []; let changed = false;
  { const all = removedOf(songId, verId, raw.id), R = keepLast(all, shown); if (R.length !== all.length) save(songId, verId, raw.id, R); }   // LAST_NOTE: a line emptied before this build
  const card = document.createElement('div'); card.className = 'sheet-box';
  card.innerHTML = `<div class="sheet-head"><b>Edit notes</b></div><p class="muted">${title ? title + ' · ' : ''}Tap a note you think is wrong to take it out. Tap it again to bring it back. Only on this phone.</p>`;
  const grid = document.createElement('div'); grid.className = 'ne-grid sheet-scroll';
  grid.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin:12px 0;max-height:52vh;overflow:auto';
  const paint = (b, off) => {
    b.setAttribute('aria-pressed', off ? 'true' : 'false');
    b.style.opacity = off ? '0.45' : '1'; b.style.textDecoration = off ? 'line-through' : 'none';
    b.querySelector('small').textContent = off ? 'removed' : b.dataset.where;
  };
  const isOff = (n) => removedOf(songId, verId, raw.id).some((a) => same(a, n));
  notes.forEach((n) => {
    const nt = NOTES[n[1]], b = document.createElement('button');
    b.type = 'button'; b.className = 'btn second ne-note';
    b.style.cssText = 'min-width:64px;min-height:56px;display:flex;flex-direction:column;align-items:center;padding:6px 10px';
    b.dataset.t = n[0]; b.dataset.key = n[1];
    b.dataset.where = `${nt.string ? (nt.tooLow ? 'S' + nt.string + '·low' : nt.finger ? 'S' + nt.string + '·F' + nt.finger : 'S' + nt.string + ' open') : ''}${n[3] === 'g' ? ' · quiet' : ''}`;
    b.innerHTML = `<bdi class="ar" style="font-size:1.25em">${nt.ar}</bdi><small></small>`;
    paint(b, isOff(n));
    b.addEventListener('click', () => {
      const off = toggleRemoved(songId, verId, raw.id, n), R = off ? removedOf(songId, verId, raw.id) : [];
      if (off && keepLast(R, shown).length !== R.length) { toggleRemoved(songId, verId, raw.id, n); why.textContent = 'A line keeps at least one note. Bring another one back first.'; return; }
      why.textContent = ''; undo.push(n); changed = true; paint(b, off); undoBtn.disabled = false; });
    grid.append(b);
  });
  const why = document.createElement('p'); why.className = 'muted'; why.setAttribute('role', 'status'); why.style.minHeight = '1.3em';
  const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap';
  const undoBtn = document.createElement('button'); undoBtn.type = 'button'; undoBtn.className = 'btn ghost'; undoBtn.textContent = 'Undo'; undoBtn.disabled = true; undoBtn.id = 'neUndo';
  undoBtn.addEventListener('click', () => {
    const n = undo.pop(); if (!n) return;
    toggleRemoved(songId, verId, raw.id, n); changed = true;
    const b = [...grid.children].find((x) => +x.dataset.t === n[0] && x.dataset.key === n[1]); if (b) paint(b, isOff(n));
    undoBtn.disabled = !undo.length;
  });
  const allBtn = document.createElement('button'); allBtn.type = 'button'; allBtn.className = 'btn ghost'; allBtn.textContent = 'Bring all back'; allBtn.id = 'neAll';
  allBtn.addEventListener('click', () => { restoreAll(songId, verId, raw.id); changed = true; undo.length = 0; undoBtn.disabled = true; [...grid.children].forEach((b) => paint(b, false)); });
  const done = document.createElement('button'); done.type = 'button'; done.className = 'btn'; done.textContent = 'Done'; done.id = 'neDone';
  const close = () => { sheet.hidden = true; if (changed && onDone) onDone(); };
  done.addEventListener('click', close);
  sheet.onclick = (e) => { if (e.target === sheet) close(); };
  row.append(undoBtn, allBtn, done);
  card.append(grid, why, row);
  if (!notes.length) grid.append(Object.assign(document.createElement('p'), { textContent: 'No notes in this line.' }));
  sheet.replaceChildren(card); sheet.hidden = false;
}

// ------------------------------------------------------------------ NOTE_CHANGE: the edits
// One entry of the changed list: [time, name as read, new name], and a fourth place [[time, name], ...] when one written note
// was really several (the notes after the first).
const changedKey = (s, v, p) => `oudcoach.changed.${s}.${v}.${p}`;
const addedOf = (L) => (Array.isArray(L) ? L.filter((x) => Array.isArray(x) && Number.isFinite(x[0]) && NOTES[x[1]]).sort((a, b) => a[0] - b[0]) : []);
export function changedOf(songId, verId, passId) {
  try {
    const L = JSON.parse(localStorage.getItem(changedKey(songId, verId, passId)) || '[]');
    return Array.isArray(L) ? L.filter((c) => Array.isArray(c) && Number.isFinite(c[0]) && NOTES[c[2]]).map((c) => { const and = addedOf(c[3]); return and.length ? [c[0], c[1], c[2], and] : c.slice(0, 3); }) : [];
  } catch (_) { return []; }
}
// Both lists together or neither: false when this phone has no room (nothing is half kept).
function keepEdits(songId, verId, passId, removed, changed) {
  const K = [key(songId, verId, passId), changedKey(songId, verId, passId)], V = [removed, changed]; let was = null;
  try {
    was = K.map((k) => localStorage.getItem(k));
    K.forEach((k, i) => { if (V[i].length) localStorage.setItem(k, JSON.stringify(V[i])); else localStorage.removeItem(k); });
    return true;
  } catch (_) {
    try { if (was) K.forEach((k, i) => { if (was[i] == null) localStorage.removeItem(k); else localStorage.setItem(k, was[i]); }); } catch (_) { /* the old lists are still there */ }
    return false;
  }
}
// The place of a note in a pass by its time and its name. loose: by its time alone when only one note is there (Practice may
// ask a note under a neighbouring name, js/quiet-repeats.js forPractice).
const NEAR = 0.002, times = new WeakMap();
function indexAt(raw, t, k, loose = false) {
  let m = times.get(raw), only = -1, n = 0;
  if (!m) { m = new Map(); raw.notes.forEach((x, i) => { const ms = Math.round(x[0] * 1000); if (!m.has(ms)) m.set(ms, []); m.get(ms).push(i); }); times.set(raw, m); }
  const at = Math.round(t * 1000);
  for (let d = -2; d <= 2; d++) for (const i of m.get(at + d) || []) {
    if (Math.abs(raw.notes[i][0] - t) >= NEAR) continue;
    if (raw.notes[i][1] === k) return i;
    only = i; n++;
  }
  return loose && n === 1 ? only : -1;
}
// The edits of a pass: place in the pass -> { off: true } (not a note) or { key } (its name now), either with `and` [[time,
// name], ...]. An entry whose note is gone from the reading, or named otherwise by a newer one, is left out.
function editsFrom(raw, removed, changed) {
  const E = new Map();
  for (const [t, k] of removed) { const i = indexAt(raw, t, k); if (i >= 0) E.set(i, { off: true }); }
  for (const [t, k, to, and] of changed) { const i = indexAt(raw, t, k); if (i < 0 || (E.has(i) && !and)) continue; E.set(i, { ...(E.get(i) || { key: to }), ...(and ? { and } : {}) }); }
  return E;
}
// Simple (js/library.js simplified) is cut from the first version and starts at 0. The shift under which its notes are that
// version's notes again says where each comes from: { version, raw, base, of: [place in the first version] }.
const homes = new WeakMap();
function homeOf(song, version, raw) {
  const v0 = song.versions[0];
  if (version.id !== 'simple' || version === v0 || version.paced || v0.paced || !raw.notes.length) return null;
  if (homes.has(raw)) return homes.get(raw);
  const full = v0.passes[0], asked = forPractice(full).notes, [t0, k0] = raw.notes[0]; let best = null;
  const place = (t, k) => { const i = indexAt(full, t, k); if (i >= 0) return i; const j = indexAt(full, t, k, true); return j >= 0 && asked[j][1] === k ? j : -1; };
  for (let i = 0; i < full.notes.length && !(best && best.hits === raw.notes.length); i++) {
    if (full.notes[i][1] !== k0 && asked[i][1] !== k0) continue;
    const base = +(full.notes[i][0] - t0).toFixed(3), of = raw.notes.map(([t, k]) => place(t + base, k)), hits = of.filter((x) => x >= 0).length;
    if (!best || hits > best.hits) best = { base, of, hits };
  }
  let home = null;
  if (best && best.hits >= 0.6 * raw.notes.length) {
    // a beat Simple writes for a held tremolo has no stroke of its own there: it goes with the note it holds
    best.of.forEach((x, j) => { if (x < 0 && j > 0 && raw.notes[j][1] === raw.notes[j - 1][1]) best.of[j] = best.of[j - 1]; });
    home = { version: v0, raw: full, base: best.base, of: best.of };
  }
  homes.set(raw, home); return home;
}
// The edits that hold for a version: its own, and in Simple those of the version it is cut from (own, from: [removed, changed])
const listsOf = (songId, verId, raw) => [removedOf(songId, verId, raw.id), changedOf(songId, verId, raw.id)];
function editsWith(song, raw, home, own, from) {
  const E = editsFrom(raw, ...own); if (!home) return E;
  const H = editsFrom(home.raw, ...from), once = new Set();
  if (H.size) home.of.forEach((j, i) => {
    if (j < 0 || E.has(i) || !H.has(j)) return;
    const { and, ...e } = H.get(j); if (and && !once.has(j)) e.and = and.map(([t, k]) => [+(t - home.base).toFixed(3), k]);
    once.add(j); E.set(i, e);
  });
  E.extra = plusSimple(song, home, H); return E;
}
function editsHere(song, version, raw) { const home = homeOf(song, version, raw); return editsWith(song, raw, home, listsOf(song.id, version.id, raw), home && listsOf(song.id, home.version.id, home.raw)); }
// an unsure note he called right (or named) belongs in Simple when Simple's own rule keeps it among the edited notes
function plusSimple(song, home, H) {
  const mine = [...H].filter(([j, e]) => e.key && !home.of.includes(j)); if (!mine.length) return [];
  const edited = editRaw(home.raw, H), s = simplified({ ...home.version, passes: [edited] }, song.maqamRead).passes[0];
  if (!s.notes.length) return [];
  const all = buildPass(home.raw).notes, out = [];
  // where the new Simple starts: the edited note it starts with
  const starts = edited.notes.filter((n) => n[1] === s.notes[0][1]).map((n) => n[0] - s.notes[0][0]);
  const has = (b, t) => s.notes.some((n) => Math.abs(n[0] + b - t) < NEAR);
  const b = starts.map((x) => [x, s.notes.filter((n) => indexAt(edited, n[0] + x, n[1]) >= 0).length]).sort((x, y) => y[1] - x[1])[0];
  if (b) for (const [j, e] of mine) if (has(b[0], home.raw.notes[j][0])) out.push({ note: { ...all[j], t: +(all[j].t - home.base).toFixed(3) }, key: e.key });
  return out;
}
// LAST_NOTE holds here too: a line whose notes are all out keeps the one taken out last. Counted on `shown`, the pass the
// lesson practises, so the lesson and Listen keep the same one. Returns the places put back.
function keptBack(E, raw, shown) {
  if (![...E.values()].some((e) => e.off)) return [];
  const lines = new Map(), order = [...E.keys()], back = [];
  for (const n of shown.notes) { if (!lines.has(n.line)) lines.set(n.line, []); lines.get(n.line).push(n); }
  for (const all of lines.values()) {
    const main = all.filter((n) => !n.grace), at = (main.length ? main : all).map((n) => indexAt(raw, n.t, n.key, true));
    if (at.every((i) => i >= 0 && E.has(i) && E.get(i).off && !E.get(i).and)) back.push(at.reduce((a, b) => (order.indexOf(b) > order.indexOf(a) ? b : a)));
  }
  return back;
}

// the ornament of a note that got another name: an octave takes it along; else it stays only while it is still a near note
// on the same side of the new one
function movedOrn(orn, from, to) {
  if (!orn) return null;
  const d = to - from, midi = Math.abs(Math.abs(d) - 12) < 0.1 ? orn.midi + d : orn.midi, gap = midi - to;
  return Math.abs(gap) >= 0.4 && Math.abs(gap) <= 4.5 && Math.sign(gap) === Math.sign(orn.midi - from) ? { ...orn, midi } : null;
}
function renamed(n, k) {
  const { low, orn, tremSeg, tremSpan, ...rest } = n, N = NOTES[k];   // low: belongs to the old note's string
  if (SHOW.EDIT_CLEAN) { delete rest.high; delete rest.under; delete rest.tooLow; delete rest.unsure; }   // high too: it is said by the new note itself (N)
  const o = k === n.key ? orn : movedOrn(orn, n.midi, N.midi);
  return { ...rest, ...N, key: k, grace: false, ...(o ? { orn: o } : {}) };
}
// A built pass (js/library.js buildPass) with his edits on it. raw: the pass it was built from; E: editsHere; shown: the pass
// the lesson practises, before his edits. Every line keeps its number, its place and its saved progress.
export function layEdits(built, raw, E, shown = built) {
  if (!E.size && !(E.extra && E.extra.length)) return built;
  const back = new Set(keptBack(E, raw, shown)), edit = (i) => (back.has(i) ? undefined : E.get(i));
  const at = built.notes.map((n) => { const i = indexAt(raw, n.t, n.key, true); return i >= 0 ? { i, e: edit(i) } : { i }; });
  // a tremolo is one note: its written notes share a run, and the run takes the new name only when all of them did
  const runs = new Map();
  built.notes.forEach((n, k) => { const e = at[k].e; if (n.tremSeg && !(e && e.off)) { if (!runs.has(n.tremSeg)) runs.set(n.tremSeg, new Set()); runs.get(n.tremSeg).add(e ? e.key : null); } });
  const segs = new Map();
  for (const [seg, to] of runs) { const k = to.size === 1 ? [...to][0] : null; if (k) segs.set(seg, k === seg.key ? seg : { ...seg, key: k, touches: seg.touches.filter((x) => x !== k) }); }
  const out = [], mine = new Set(), seen = new Set(), end = raw.end ?? built.end;
  const more = (n, i, e) => {   // one written note that was several: the others stand between it and the next written note
    const next = i + 1 < raw.notes.length ? raw.notes[i + 1][0] : end;
    for (const [t, k] of (e && e.and) || []) if (t > raw.notes[i][0] + 0.02 && t < next - 0.02) { const m = { ...renamed({ ...n, orn: null }, k), t: +(t + n.t - raw.notes[i][0]).toFixed(3), rep: false }; mine.add(m); out.push(m); }
  };
  built.notes.forEach((n, k) => {
    const { i, e } = at[k]; if (i >= 0) seen.add(i);
    if (!e) { out.push(n); return; }
    if (!e.off) { const m = renamed(n, e.key); if (n.tremSeg && segs.has(n.tremSeg)) { m.tremSpan = n.tremSpan; m.tremSeg = segs.get(n.tremSeg); } mine.add(m); out.push(m); }
    more(n, i, e);
  });
  // an unsure note he called right or named: the main notes get it, in the line Listen plays it in (SAME_LINES; no line is added)
  const plus = built.mainOnly && E.extra ? [...E.extra] : [];
  if (built.mainOnly) { let all = null; for (const [i, e] of E) if (e.key && !seen.has(i)) { all ||= linesLike(buildPass(raw), shown, raw).notes; if (all[i]) plus.push({ note: all[i], key: e.key, i, e }); } }
  for (const { note, key: k, i, e } of plus) {
    const found = out.findIndex((x) => x.t > note.t), j = found < 0 ? out.length : found, a = out[j - 1], b = out[j]; if (!a && !b) continue;
    const m = renamed(note, k), rest = out.splice(j); if (!e) m.line = (!b || (a && note.t - a.t <= b.t - note.t) ? a : b).line;
    mine.add(m); out.push(m); if (e) more(note, i, e); out.push(...rest);
  }
  if (!out.length) return built;   // a song keeps its last note
  // "the same note again" (the ×N chips) round a note with a new name
  const main = out.filter((n) => !n.grace);
  main.forEach((n, k) => {
    const p = main[k - 1]; if (!mine.has(n) && !(p && mine.has(p))) return;
    const rep = !!p && p.key === n.key; if (rep === n.rep) return;
    if (mine.has(n)) n.rep = rep; else { const j = out.indexOf(n), m = { ...n, rep }; out[j] = m; main[k] = m; }
  });
  const notes = out.map((n, i) => {
    const dur = +((i + 1 < out.length ? out[i + 1].t : built.end) - n.t).toFixed(3);
    return { ...n, i, dur, quick: !n.grace && dur < 0.16 };
  });
  return { ...built, notes, ...(built.tremolo ? { tremolo: editSpans(built.tremolo, raw, E) } : {}) };
}
// the tremolo spans (what js/plucks.js plays) under the new names
export function editSpans(spans, raw, E) {
  if (!spans || !E.size) return spans;
  const full = buildPass(raw).notes, to = new Map(), gone = new Map();
  full.forEach((n, i) => { if (!n.tremSeg) return; const e = E.get(i), L = to.get(n.tremSeg) || []; L.push(e && e.off ? 'off' : e ? e.key : null); to.set(n.tremSeg, L); });
  const plan = new Map();
  for (const [seg, L] of to) {
    if (L.every((x) => x === 'off')) { gone.set(seg.span, (gone.get(seg.span) || []).concat(seg)); continue; }
    const L2 = [...new Set(L.filter((x) => x !== 'off'))]; if (L2.length === 1 && L2[0] && L2[0] !== seg.key) plan.set(seg.span, (plan.get(seg.span) || []).concat({ seg, key: L2[0] }));
  }
  if (!plan.size && !gone.size) return spans;
  return spans.map((sp, k) => {
    const G = gone.get(k + 1), P = plan.get(k + 1); if (!G && !P) return sp;
    if (!sp.keys) { if (G) return { ...sp, way: null }; const N = NOTES[P[0].key], d = N.midi - NOTES[P[0].seg.key].midi; return { ...sp, key: P[0].key, midi: sp.midi + d, ...(sp.string != null ? { string: N.string } : {}), ...(sp.rawMidi != null ? { rawMidi: sp.rawMidi + d } : {}) }; }
    const keys = sp.keys.slice(), midis = (sp.midis || sp.keys.map((x) => NOTES[x]?.midi)).slice(), strings = sp.strings && sp.strings.slice(), rawMidis = sp.rawMidis && sp.rawMidis.slice(), off = new Set();
    sp.times.forEach((t, i) => {
      if ((G || []).some((g) => g.times.includes(t))) { off.add(i); return; }
      const p = (P || []).find((x) => x.seg.key === keys[i] && x.seg.times.includes(t)); if (!p) return;
      const N = NOTES[p.key], d = N.midi - midis[i]; keys[i] = p.key; midis[i] = N.midi; if (strings) strings[i] = N.string; if (rawMidis && rawMidis[i] != null) rawMidis[i] += d;
    });
    const cut = (a) => a && a.filter((_, i) => !off.has(i)), first = P && P.find((x) => x.seg.key === sp.key);
    return { ...sp, keys: cut(keys), midis: cut(midis), times: cut(sp.times), ...(strings ? { strings: cut(strings) } : {}), ...(rawMidis ? { rawMidis: cut(rawMidis) } : {}),
      ...(sp.gains && sp.gains.length === sp.times.length ? { gains: cut(sp.gains) } : {}), ...(first ? { key: first.key, midi: NOTES[first.key].midi } : {}), ...(off.size === sp.times.length ? { way: null } : {}) };
  });
}
// the pass as written, with his edits in it (the comparison, the unsure list and an export read this one)
function editRaw(raw, E) {
  if (!E.size) return raw;
  const notes = [], levels = [], place = [], one = raw.levels && raw.levels.length === raw.notes.length;
  const put = (x, i) => { notes.push(x); if (one) levels.push(raw.levels[i]); };
  raw.notes.forEach((x, i) => {
    const e = E.get(i); place[i] = e && e.off ? -1 : notes.length;
    if (!e) { put(x, i); return; }
    if (!e.off) {
      const o = x[4] && NOTES[x[1]] ? (e.key === x[1] ? x[4] : movedOrn(x[4], NOTES[x[1]].midi, NOTES[e.key].midi)) : null, f = x[3] === 'g' ? '' : x[3] || '';
      put(o ? [x[0], e.key, x[2], f, o] : f ? [x[0], e.key, x[2], f] : [x[0], e.key, x[2]], i);
    }
    const next = i + 1 < raw.notes.length ? raw.notes[i + 1][0] : raw.end ?? Infinity;
    for (const [t, k] of e.and || []) if (t > x[0] + 0.02 && t < next - 0.02) put([t, k, x[2]], i);
  });
  const out = { ...raw, notes, ...(one ? { levels } : {}), ...(raw.tremolo ? { tremolo: editSpans(raw.tremolo, raw, E) } : {}) };
  for (const k of ['optionalRepeats', 'practiceTuning', 'phrasePicks']) if (raw[k]) out[k] = raw[k].filter((x) => place[x.index] >= 0 && !E.has(x.index)).map((x) => ({ ...x, index: place[x.index] }));
  return out;
}

// ---- the doors (js/app.js, js/my-songs.js)
const songOf = (id) => SONGS.find((s) => s.id === id) || null;
const slip = (songId, song, version, raw) => { try { return [key(songId, version.id, raw.id), changedKey(songId, version.id, raw.id), key(songId, song.versions[0].id, song.versions[0].passes[0].id), changedKey(songId, song.versions[0].id, song.versions[0].passes[0].id)].map((k) => localStorage.getItem(k) || '').join('|'); } catch (_) { return '|||'; } };
const laid = new WeakMap();   // built pass -> { sig, shown, out }: the same object while nothing changes
export function editedPass(song, version, raw, built, shown = built) {
  if (!noteChangeOn() || !built || !raw) return built;
  const sig = slip(song.id, song, version, raw); if (sig === '|||') return built;
  const had = laid.get(built); if (had && had.sig === sig && had.shown === shown) return had.out;
  const out = layEdits(built, raw, editsHere(song, version, raw), shown); laid.set(built, { sig, shown, out }); return out;
}
function rawOf(songId, verId, passId) {
  const song = songOf(songId), version = song && song.versions.find((v) => v.id === verId), raw = version && version.passes.find((p) => p.id === passId);
  return raw ? [song, version, raw] : null;
}
export function editedRaw(song, version, raw) {
  if (!noteChangeOn() || !raw || slip(song.id, song, version, raw) === '|||') return raw;
  return editRaw(raw, editsHere(song, version, raw));
}
// Keep / Remove of an unsure note in the comparison (js/my-songs.js decideMoment): Keep = the name is right, Remove = not a note
export function decideNote(song, verId, passId, t, keep) {
  const raw = song.versions.find((v) => v.id === verId)?.passes.find((p) => p.id === passId), n = raw && raw.notes.find((x) => x[3] === 'g' && Math.abs(x[0] - t) < 0.0005); if (!n) return false;
  const R = removedOf(song.id, verId, passId).filter((a) => !same(a, n)), C = changedOf(song.id, verId, passId).filter((a) => !same(a, n));
  if (keep) C.push([n[0], n[1], n[1]]); else R.push([n[0], n[1]]);
  return keepEdits(song.id, verId, passId, R, C);
}
// "Move the song" writes every note under another name, and reading a song again puts it back as read: his edits go with their
// notes (was, now: the song before and after, `was` as read in its key). Nothing he did is lost on the way. `<list>.from` keeps
// each moved edit as he made it, [{ kind, k: the key he made it in, as, now: what stands in the list }], so every move is made
// from there (names of quarter tones do not come back exactly from a second move), and an edit whose note or name does not exist
// in the new key waits there (now: null) until the song is in a key that has it. An edit that belongs to no note of `was` stays in
// its list as it is. asked: Keep / Remove answers build 927 to 929 wrote into the song itself (answersIn), in the key of `was`.
// Returns a function that puts everything back, or null when this phone has no room (then nothing is changed).
const movedBy = (song) => song.versions[0].tuning?.moved || 0, fromKey = (s, v, p) => changedKey(s, v, p) + '.from';
const simpleOf = (song) => { const v = song.versions.find((x) => x.id === 'simple'); if (v) return v; try { return simplified(song.versions[0], song.maqamRead); } catch (_) { return null; } };
export function moveEdits(songId, was, now, asked = null) {
  const kWas = movedBy(was), kNow = movedBy(now); if (kWas === kNow && !asked) return () => {};
  const by = namesByPitch(now.versions[0].passes[0]), W = new Map(), at = (n) => Math.round(n[0] * 1000);
  const name = (k, d) => { const m = NOTES[k] && [...by.keys()].reduce((a, x) => (Math.abs(x - NOTES[k].midi - d) <= 0.21 && (a == null || Math.abs(x - NOTES[k].midi - d) < Math.abs(a - NOTES[k].midi - d)) ? x : a), null); return m == null ? null : by.get(m); };
  for (const [v, w] of [[was.versions[0], now.versions[0]], [simpleOf(was), simpleOf(now)]]) {
    if (!v || !w) continue; const p = v.passes[0], q = w.passes[0], K = [key(songId, v.id, p.id), changedKey(songId, v.id, p.id), fromKey(songId, v.id, p.id)];
    let from = []; try { from = JSON.parse(localStorage.getItem(K[2]) || '[]'); if (!Array.isArray(from)) from = []; } catch (_) { from = []; }
    const mine = [removedOf(songId, v.id, p.id), changedOf(songId, v.id, p.id)], next = [[], []], keep = [], done = new Set();
    if (asked && v === was.versions[0]) for (const kind of [0, 1]) for (const a of asked[kind]) if (!mine.some((L) => L.some((x) => same(x, a)))) mine[kind].push(a);
    const moved = (kind, [t, k, to, and], d) => {   // this edit d half steps on, or null
      const n = q.notes.find((x) => Math.abs(x[0] - t) < NEAR && NOTES[x[1]] && NOTES[k] && Math.abs(NOTES[x[1]].midi - NOTES[k].midi - d) <= 0.21); if (!n) return null;
      if (!kind) return [n[0], n[1]]; const N = name(to, d), A = (and || []).map(([x, y]) => [x, name(y, d)]); return N && A.every((x) => x[1]) ? [n[0], n[1], N, ...(A.length ? [A] : [])] : null;
    };
    const carry = (kind, k, as) => { const e = k === kNow ? (indexAt(q, as[0], as[1]) >= 0 ? as : moveKeepsOn() ? moved(kind, as, 0) : null) : moved(kind, as, kNow - k); if (e) { next[kind].push(e); done.add(at(e)); } if (!e || k !== kNow) keep.push({ kind, k, as, now: e && JSON.stringify(e) }); };
    for (const kind of [0, 1]) for (const e of mine[kind]) {
      const o = from.find((x) => x.kind === kind && x.now && x.now === JSON.stringify(e)); if (o) { carry(kind, o.k, o.as); continue; }
      if (indexAt(p, e[0], e[1]) < 0) { next[kind].push(e); continue; } carry(kind, kWas, e);
    }
    for (const o of from) if (!o.now && Array.isArray(o.as) && !done.has(at(o.as))) carry(o.kind ? 1 : 0, o.k, o.as);   // those that waited, unless he changed that note again
    [...next, keep].forEach((L, i) => W.set(K[i], L));
  }
  return keepLists(W);
}
// READ_KEEPS: his edits of the saved song (prev = its record) on a new reading of the same recording (song, not saved yet; start:
// where it begins in the recording). An edit belongs to a stroke of the sound: its time in the recording and the pitch heard
// there (written note + tuning, the same in every key the song was moved to). In the new reading it goes to
//   the note within READ.TIME s and READ.PITCH half steps of it, unless another old note of that pitch is nearer to that one;
//   a new name also to the only note of that moment, whatever the new reading calls it: he said what that stroke is.
// An edit with no such note waits in `<list>.read` as it is heard, [{ v, kind, t, midi, to, and }], for the next reading: nothing
// is dropped and nothing is put on another note. asked: as in moveEdits. Returns as moveEdits does.
const READ = { TIME: 0.06, PITCH: 0.3 }, readKey = (s) => `oudcoach.changed.${s}.upload.p1.read`, r3 = (x) => +x.toFixed(3);
const startIn = (song, log) => song.versions[0].media?.starts?.p1 ?? log?.reading?.start ?? 0, offsetOf = (song) => song.versions[0].tuning?.offset ?? 0;
export function carryRead(prev, song, log = null, asked = null) {
  const id = song.id, was = prev.song, kWas = movedBy(was), offAt = (k) => offsetOf(was) + kWas - k, off = offsetOf(song), W = new Map(), wait = [];
  let waited = []; try { waited = JSON.parse(localStorage.getItem(readKey(id)) || '[]'); if (!Array.isArray(waited)) waited = []; } catch (_) { waited = []; }
  const by = namesByPitch(song.versions[0].passes[0]), heard = (raw, base, o) => raw.notes.map((n) => ({ n, t: n[0] + base, midi: (NOTES[n[1]]?.midi ?? NaN) + o }));
  const nameOf = (midi) => { let b = null, d = READ.PITCH + 1e-9; for (const [m, k] of by) if (Math.abs(m + off - midi) < d) { b = k; d = Math.abs(m + off - midi); } return b; };
  for (const [v, w] of [[was.versions[0], song.versions[0]], [simpleOf(was), simpleOf(song)]]) {
    const first = v === was.versions[0]; if (!v) continue;
    const p = v.passes[0], own = `${v.id}.${p.id}`, K = [key(id, v.id, p.id), changedKey(id, v.id, p.id), fromKey(id, v.id, p.id)], mine = [removedOf(id, v.id, p.id), changedOf(id, v.id, p.id)];
    let from = []; try { from = JSON.parse(localStorage.getItem(K[2]) || '[]'); if (!Array.isArray(from)) from = []; } catch (_) { from = []; }
    const old = waited.filter((x) => x && x.v === own); if (!mine[0].length && !mine[1].length && !from.length && !old.length && !(first && asked)) continue;
    const at = (sg, ver, pass, begins) => { const h = ver === sg.versions[0] ? { base: 0 } : homeOf(sg, ver, pass); return h && begins + h.base; };
    const a = at(was, v, p, startIn(was, prev.log)), q = w && w.passes[0], b = w ? at(song, w, q, startIn(song, log)) : null;
    if (a == null || b == null) { wait.push(...old); continue; }   // no way from this version to the recording: its lists stay as they are
    const next = [[], []], keep = [], L = [], P = heard(q, b, off), O = heard(p, a, offsetOf(was)), used = new Set();
    const add = (kind, k, as) => { const d = offAt(k), x = (m) => NOTES[m].midi + d; if (NOTES[as[1]]) L.push({ kind, k, as, t: as[0] + a, midi: x(as[1]), ...(kind ? { to: x(as[2]), and: (as[3] || []).map(([t, m]) => [t - as[0], x(m)]) } : {}) }); };
    for (const kind of [0, 1]) for (const e of mine[kind]) {
      const o = from.find((x) => x.kind === kind && x.now && x.now === JSON.stringify(e));
      if (o) add(kind, o.k, o.as); else if (indexAt(p, e[0], e[1]) >= 0) add(kind, kWas, e); else next[kind].push(e);
    }
    if (first && asked) for (const kind of [0, 1]) for (const e of asked[kind]) if (!L.some((x) => x.kind === kind && same(x.as, e))) add(kind, kWas, e);
    for (const o of from) if (!o.now && Array.isArray(o.as)) add(o.kind ? 1 : 0, o.k, o.as);
    for (const x of old) if (!L.some((y) => Math.abs(y.t - x.t) <= READ.TIME && Math.abs(y.midi - x.midi) <= READ.PITCH)) L.push(x);   // what he said later counts
    const nearest = (e, ok) => { let i = -1, d = READ.TIME + 1e-9; P.forEach((x, j) => { const g = Math.abs(x.t - e.t); if (!used.has(j) && g < d && ok(x)) { i = j; d = g; } }); return i; };
    const pitch = (m) => (x) => Math.abs(x.midi - m) <= READ.PITCH, theirs = (c, e, ok) => O.some((x) => ok(x) && Math.abs(x.t - c.t) < Math.abs(e.t - c.t) - 1e-6);   // an old note nearer to c than this edit's own
    const found = new Map(), take = (e, i) => { found.set(e, i); used.add(i); };
    for (const e of L) { const i = nearest(e, pitch(e.midi)); if (i >= 0 && !theirs(P[i], e, pitch(e.midi))) take(e, i); }
    for (const e of L) if (e.kind && !found.has(e)) { const i = nearest(e, pitch(e.to)); if (i >= 0 && !theirs(P[i], e, pitch(e.to))) take(e, i); }
    for (const e of L) if (e.kind && !found.has(e)) { const N = P.map((x, j) => j).filter((j) => Math.abs(P[j].t - e.t) <= READ.TIME); if (N.length === 1 && !used.has(N[0]) && !theirs(P[N[0]], e, () => true)) take(e, N[0]); }
    for (const e of L) {
      const n = found.has(e) ? P[found.get(e)].n : null;
      if (n && !e.kind) { next[0].push([n[0], n[1]]); continue; }
      const to = n && (pitch(e.to)({ midi: NOTES[n[1]].midi + off }) ? n[1] : nameOf(e.to)), and = n && e.and.map(([d, m]) => [r3(n[0] + d), nameOf(m)]);
      if (to && and.every((x) => x[1])) { next[1].push([n[0], n[1], to, ...(and.length ? [and] : [])]); continue; }
      if (n && e.as && Math.abs(offAt(e.k) - off - movedBy(song) + e.k) < 0.21) { keep.push({ kind: 1, k: e.k, as: [n[0], ...e.as.slice(1, 3), ...(e.and.length ? [e.as[3].map(([t, m]) => [r3(t - e.as[0] + n[0]), m])] : [])], now: null }); continue; }   // the note is there, its name only in the key he said it in
      wait.push({ v: own, kind: e.kind, t: r3(e.t), midi: r3(e.midi), ...(e.kind ? { to: r3(e.to), and: e.and.map(([d, m]) => [r3(d), r3(m)]) } : {}) });
    }
    [...next, keep].forEach((x, i) => W.set(K[i], x));
  }
  if (waited.length || wait.length) W.set(readKey(id), wait);
  return keepLists(W);
}
// Several lists (or stored texts, null = none) together or not at all: a function that puts the old ones back, or null when this
// phone has no room. What is written comes first and what goes last: a write that fails has changed nothing of its own list.
function keepLists(W) {
  const old = new Map(), none = (v) => v == null || (Array.isArray(v) && !v.length), put = (M) => { const L = [...M]; for (const [k, v] of L) if (!none(v)) { if (!old.has(k)) old.set(k, localStorage.getItem(k)); localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } for (const [k, v] of L) if (none(v)) { if (!old.has(k)) old.set(k, localStorage.getItem(k)); localStorage.removeItem(k); } };
  const back = () => { for (const [k, v] of old) try { if (v == null) localStorage.removeItem(k); else if (localStorage.getItem(k) !== v) localStorage.setItem(k, v); } catch (_) { /* it was there before, so it fits */ } };
  try { put(W); return back; } catch (_) { back(); return null; }
}
// the Keep / Remove answers that are in the song itself (js/my-songs.js decideMoment without this switch): read = the song as read
// in the same key. [removed, changed], written as this editor writes them
export function answersIn(read, song) {
  const p = read.versions[0].passes[0], q = song.versions[0].passes[0], R = [], C = [];
  for (const n of p.notes) if (n[3] === 'g') { const m = q.notes.find((x) => Math.abs(x[0] - n[0]) < 0.0005 && x[1] === n[1]); if (!m) R.push([n[0], n[1]]); else if (m[3] !== 'g') C.push([n[0], n[1], n[1]]); }
  return [R, C];
}
const ofSong = (songId) => { const out = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(`oudcoach.removed.${songId}.`) || k.startsWith(`oudcoach.changed.${songId}.`)) out.push(k); } } catch (_) { /* no storage */ } return out; };
export function forgetEdits(songId) { for (const k of ofSong(songId)) try { localStorage.removeItem(k); } catch (_) { /* nothing to free */ } }
export function editsKept(songId) { const L = ofSong(songId); if (!L.length) return null; const o = {}; for (const k of L) try { o[k.replace('oudcoach.', '')] = JSON.parse(localStorage.getItem(k)); } catch (_) { /* unreadable: left out */ } return o; }
export const editCount = (song, version, raw) => (noteChangeOn() && raw ? editsHere(song, version, raw).size : 0);

// ------------------------------------------------------------------ NOTE_CHANGE: the names offered
// Two notes never share a pitch here: the song's own spelling first, then the first one in js/notes.js.
function namesByPitch(raw) {
  const by = new Map(), put = (k) => { const m = NOTES[k].midi; if (!by.has(m)) by.set(m, k); };
  for (const n of raw.notes) if (NOTES[n[1]]) put(n[1]);
  for (const k of Object.keys(NOTES)) if (k !== 'solF4' && k !== 'doF4') put(k);
  return by;
}
// The names for a wrong note, nearest first: { up, down } (the first LIKELY of each are the likely ones) and { upOct, downOct }.
// Likely, in this order: what the reader's two listeners heard there (heard), the next note of the song's scale, the note before
// and after (their string still rings), a half step, the second scale note. Measured on the saved readings of the open
// recordings (81 wrong names and 6 of a real one): the right name is in sight for 71 of 87 (82 %); only octaves 13, octaves with
// the three nearest scale notes 55 (measure/ladder.mjs of the builder's folder; the order was chosen on these same notes).
export const LIKELY = 3;
export function choicesFor(raw, i, heard = []) {
  const by = namesByPitch(raw), all = [...by.keys()].sort((a, b) => a - b), here = NOTES[raw.notes[i][1]].midi;
  const midi = (k) => (k && NOTES[k] ? NOTES[k].midi : null), fit = (m) => (m == null ? null : all.find((x) => Math.abs(x - m) <= 0.21) ?? null);
  const scale = [...new Set(raw.notes.filter((n) => n[3] !== 'g' && NOTES[n[1]]).map((n) => midi(n[1])))].sort((a, b) => a - b);
  const side = (up) => {
    const oct = fit(here + (up ? 12 : -12)), ok = (m) => m != null && m !== oct && (up ? m > here + 0.15 : m < here - 0.15), near = (L) => (up ? L : [...L].reverse()).filter(ok);
    const S = near(scale), C = near(all), likely = [];
    for (const m of [...heard.map(midi), S[0], midi(raw.notes[i - 1]?.[1]), midi(raw.notes[i + 1]?.[1]), fit(here + (up ? 1 : -1)), S[1], ...C]) { const e = fit(m); if (ok(e) && !likely.includes(e)) likely.push(e); if (likely.length === LIKELY) break; }
    likely.sort((a, b) => Math.abs(a - here) - Math.abs(b - here));
    return { list: [...likely, ...C.filter((m) => !likely.includes(m))].map((m) => by.get(m)), oct: oct == null ? null : by.get(oct) };
  };
  const u = side(true), d = side(false);
  return { up: u.list, down: d.list, upOct: u.oct, downOct: d.oct };
}
// the same name an octave up (+1) or down (-1), in the song's spelling; null where the oud has none
export function octaveFrom(raw, k, way) { const by = namesByPitch(raw), m = [...by.keys()].find((x) => Math.abs(x - NOTES[k].midi - 12 * way) <= 0.21); return m == null ? null : by.get(m); }

// ------------------------------------------------------------------ NOTE_CHANGE: the recording's own shape
// peak: how loud each 5 ms is (0 to 1). Made from the recording on this phone when it is needed; nothing of it is kept.
export function shapeOf(chans, sr) {
  const n = Math.max(1, Math.round(sr * 0.005)), len = Math.floor(chans[0].length / n), peak = new Float32Array(len), two = chans.length > 1, A = chans[0], B = chans[1]; let top = 1e-6;
  for (let h = 0, i = 0; h < len; h++) {
    let m = 0; for (const z = i + n; i < z; i++) { const x = two ? (A[i] + B[i]) / 2 : A[i], a = x < 0 ? -x : x; if (a > m) m = a; }
    peak[h] = m; if (m > top) top = m;
  }
  for (let h = 0; h < len; h++) peak[h] /= top;
  return { peak, hop: n / sr };
}
// A recording (a Blob or a path) as its shape. A low rate keeps a five-minute one small in memory; a phone that cannot decode
// at that rate does it at 44.1 kHz.
export async function shapeFrom(got) {
  const buf = await (typeof got === 'string' ? (await fetch(got)).arrayBuffer() : got.arrayBuffer()), C = window.OfflineAudioContext || window.webkitOfflineAudioContext; let ctx = null;
  try { ctx = new C(1, 1, 16000); } catch (_) { ctx = new C(1, 1, 44100); }
  const a = await new Promise((res, rej) => { const p = ctx.decodeAudioData(buf, res, rej); if (p && p.then) p.then(res, rej); });
  return shapeOf(a.numberOfChannels > 1 ? [a.getChannelData(0), a.getChannelData(1)] : [a.getChannelData(0)], a.sampleRate);
}
// the bars of the stretch a to z of the recording in a box of w x h px, right to left as the notes are read (an SVG path)
export function shapePath(shape, w, h, a, z, top = 1, step = 3.5) {
  const { peak, hop } = shape, n = Math.max(2, Math.floor((w - 2) / step)), mid = h / 2; let d = '';
  for (let j = 0; j < n; j++) {
    const p = Math.max(0, Math.floor((a + ((z - a) * j) / n) / hop)), q = Math.max(p + 1, Math.ceil((a + ((z - a) * (j + 1)) / n) / hop)); let m = 0;
    for (let i = p; i < q; i++) if (peak[i] > m) m = peak[i];
    const y = Math.max(0.75, (mid - 1) * Math.min(1, m / top)), x = (w - 1 - (j + 0.5) * step).toFixed(1);
    d += `M${x} ${(mid - y).toFixed(1)}V${(mid + y).toFixed(1)}`;
  }
  return d;
}

// ------------------------------------------------------------------ NOTE_CHANGE: the sound of the editor
// The recording through an <audio> element (a long upload never has to be decoded whole to be heard), slowed with its pitch
// kept, and the app's oud at the RECORDING's pitch, so the two can be compared. One thing sounds at a time; stop() ends both.
function makeEar(onSound) {
  let el = null, url = null, gen = 0, raf = 0;
  const say = (what) => onSound(what);
  const halt = () => { gen++; cancelAnimationFrame(raf); raf = 0; if (el && !el.paused) el.pause(); stopPlucks(); stopAll(); };
  const wake = () => { try { audioCtx().resume().catch(() => {}); } catch (_) { /* no sound on this device */ } };
  const quiet = () => { if (document.hidden) { halt(); say(null); } };
  document.addEventListener('visibilitychange', quiet);
  return {
    wake, stop() { halt(); say(null); },
    async open(got) {   // a path or a Blob; true when it can be heard
      if (!got) return false;
      if (typeof got === 'string') el = new Audio(got); else { url = URL.createObjectURL(got); el = new Audio(url); }
      el.preload = 'auto'; el.preservesPitch = true; el.webkitPreservesPitch = true;
      return new Promise((res) => { const ok = () => res(true), no = () => { el = null; res(false); }; el.addEventListener('loadedmetadata', ok, { once: true }); el.addEventListener('error', no, { once: true }); el.load(); });
    },
    get ready() { return !!el; },
    // the recording from a to b (its own seconds); true when it reached b, false when something else began
    async recording(a, b, rate, tick) {
      halt(); const me = gen; if (!el) return false;
      say('recording'); el.currentTime = Math.max(0, a); el.playbackRate = rate;
      try { await el.play(); } catch (_) { if (me === gen) say(null); return false; }
      return new Promise((res) => {
        let last = -1, still = 0;
        const step = () => {
          if (me !== gen) return res(false);
          const t = el.currentTime; if (!el.seeking) tick?.(t);
          still = t === last ? still + 1 : 0; last = t;
          if ((!el.seeking && t >= b) || el.ended || still > 240) { el.pause(); say(null); return res(true); }
          raf = requestAnimationFrame(step);
        };
        step();
      });
    },
    async oud(list, speed, tick) {
      halt(); const me = gen; if (!list.length) return true;
      const ac = audioCtx(), t0 = ac.currentTime + 0.08, base = list[0].t, end = t0 + (list.at(-1).t - base) / speed + Math.min(1.1, list.at(-1).dur || 0.9);
      say('oud');
      if (plucksReady() && flag('myOudPlayback', true)) playPlucks(list, t0, base, speed);
      else { list.forEach((n) => playNote(n.midi, t0 + (n.t - base) / speed, Math.min(1.4, (n.dur || 0.8) / speed), n.gain ?? 0.9)); loadPlucks(); }
      return new Promise((res) => {
        const step = () => { if (me !== gen) return res(false); const now = ac.currentTime; tick?.(base + (now - t0) * speed); if (now >= end) { say(null); return res(true); } raf = requestAnimationFrame(step); };
        step();
      });
    },
    close() { halt(); document.removeEventListener('visibilitychange', quiet); if (el) { el.removeAttribute('src'); el.load(); el = null; } if (url) { URL.revokeObjectURL(url); url = null; } },
  };
}

// ------------------------------------------------------------------ NOTE_CHANGE: the neck he answers on
// The lesson's neck (js/app.js neckSVG, NECK), larger and to the same scale: a note n half steps above its open string sits at
// L(1 - 2^(-n/12)) from the nut, string 1 at the bottom. The strings' names stay at the left edge while the neck slides on to
// the high notes; an open string is played there. A name stands at its real place; two names closer than a finger are moved
// apart as little as needed. A tap anywhere else takes the sound at that place, so every note can be reached.
const el = (tag, cls = '', html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; if (tag === 'button') e.type = 'button'; return e; };
const arOf = (k) => noteHTML(NOTES[k]);
const placeOf = (k) => { const n = NOTES[k]; return !n.string ? '' : n.under ? `S${n.string}·low` : n.high && SHOW.PLACE_TRUE ? `S${n.string}·high` : n.finger ? `S${n.string}·F${n.finger}` : `S${n.string}·0`; };
const placeSaid = (k) => { const n = NOTES[k]; return !n.string ? '' : n.under ? `lower than string ${n.string}` : `string ${n.string}, ${n.high && SHOW.PLACE_TRUE ? 'high up the neck' : n.finger ? 'finger ' + n.finger : 'open'}`; };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches, clamp01 = (x) => Math.max(0, Math.min(1, x));
const HEAD = 64, OPEN = 41, COURSES = 6, FAR = 17, PAD = 5, APART = 46, along = (half) => 1 - 2 ** (-half / 12);
const halfOf = (k) => NOTES[k].midi - openMidi(NOTES[k].string), isOpen = (k) => halfOf(k) < 0.1;
const onNeck = (k) => { const n = NOTES[k]; return !!n && n.string >= 1 && n.string <= COURSES && halfOf(k) > -0.1; };
// each place moved as little as possible so that neighbours stand `apart` px or more from each other
export function spread(P, apart = APART) {
  const G = [];
  P.forEach((p, i) => { let g = { sum: p.x - i * apart, n: 1 }; while (G.length && G.at(-1).sum / G.at(-1).n > g.sum / g.n) { const q = G.pop(); g = { sum: g.sum + q.sum, n: g.n + q.n }; } G.push(g); });
  let i = 0; for (const g of G) for (let k = 0; k < g.n; k++, i++) P[i].at = g.sum / g.n + i * apart;
  return P;
}
function makeNeck(onPlace) {
  const root = el('div', 'nk'), scroll = el('div', 'nk-scroll'), board = el('div', 'nk-board'), art = el('div', 'nk-art'), head = el('div', 'nk-head'), names = el('div', 'nk-names'), opens = el('div'), spots = el('div'), finger = el('span', 'nk-finger');
  root.setAttribute('role', 'group'); root.setAttribute('aria-label', 'The neck of the oud'); for (const x of [art, names, finger]) x.setAttribute('aria-hidden', 'true'); finger.hidden = true;
  head.append(names, opens); board.append(head, art, spots, finger); scroll.append(board); root.append(scroll);
  let L = 1100, row = 34, list = [], named = false, was = null, cur = null, drawn = [], spot = null, spell = (k) => k;
  const X = (k) => (isOpen(k) ? OPEN : HEAD + L * along(halfOf(k))), Y = (k) => PAD + (COURSES - NOTES[k].string + 0.5) * row;
  const put = (e, x, y) => { e.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; };
  function size() {
    const W = root.clientWidth || 343, H = root.clientHeight || 214; row = (H - 2 * PAD) / COURSES; L = (W - HEAD - 8) / along(W < 500 ? 5 : 7);   // five half steps fill a phone's width, seven a tablet's
    const wide = Math.ceil(HEAD + L * along(FAR) + 30), line = (cls, x1, x2, y1, y2, w = '') => `<line class="${cls}"${w ? ` style="stroke-width:${w}"` : ''} x1="${x1.toFixed(1)}" x2="${x2.toFixed(1)}" y1="${y1.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
    let s = ''; if (flag('neckLines', true)) for (let k = 1; k <= FAR; k++) { const x = HEAD + L * along(k); s += line('nk-half', x, x, 0, H); }
    for (let c = 1; c <= COURSES; c++) { const y = PAD + (COURSES - c + 0.5) * row; if (c < 6) s += line('nk-pair', HEAD, wide, y - 3, y - 3); s += line('nk-str', HEAD, wide, y, y, (1.1 + (c - 1) * 0.3).toFixed(1)); }
    board.style.width = wide + 'px'; art.innerHTML = `<span class="nk-wood"></span><svg width="${wide}" height="${H}">${s}${line('nk-nut', HEAD, HEAD, 0, H)}</svg>`;
    names.innerHTML = neckStrings().slice(0, COURSES).map((S, j) => `<span class="nk-open" style="top:${(PAD + (COURSES - j - 1) * row).toFixed(1)}px;height:${row.toFixed(1)}px"><i>${S.n}</i>${noteHTML(S.ar)}</span>`).join('');
    spot = null; lay();
  }
  function lay() {
    drawn = list.filter(isOpen).map((k) => ({ key: k, at: OPEN, y: Y(k), open: true })); const far = [];
    for (let c = 1; c <= COURSES; c++) far.push(...spread(list.filter((k) => NOTES[k].string === c && !isOpen(k)).map((k) => ({ key: k, x: X(k), y: Y(k) })).sort((a, b) => a.x - b.x), named ? APART : 0));
    const make = (p) => {
      const b = named ? el('button', 'nk-pill' + (p.key === was ? ' was' : ''), `<span>${arOf(p.key)}</span>`) : el('i', p.open ? 'nk-ring' : 'nk-dot'); put(b, p.at, p.y);
      if (named) { b.dataset.key = p.key; b.setAttribute('aria-label', `${NOTES[p.key].ar}, ${placeSaid(p.key)}${p.key === was ? ', as the app read it' : ''}`); } return b;
    };
    opens.replaceChildren(...drawn.map(make)); spots.replaceChildren(...far.map(make)); drawn.push(...far);
    point(cur);
  }
  // where the neck has to lie: this note in sight, no other place cut by an edge, moved as little as possible
  function seek(p) {
    const w = scroll.clientWidth, max = scroll.scrollWidth - w, now = scroll.scrollLeft, all = drawn.filter((d) => !d.open).map((d) => d.at); let best = now, low = Infinity; if (max < 2) return 0;
    for (let left = 0; left <= max; left += 4) {
      const miss = (x) => { const a = x - left; return a >= HEAD + 24 && a <= w - 25 ? 0 : a <= HEAD - 24 || a >= w + 24 ? 3 : 4; };   // in sight 0, out of sight 3, cut 4
      const cost = (p && !p.open && miss(p.at) ? 1e4 : 0) + all.reduce((s, x) => s + 10 * miss(x), 0) + Math.abs(left - now) / 50; if (cost < low) { low = cost; best = left; }
    }
    return best;
  }
  function point(k) {
    cur = k && onNeck(k) ? k : null; if (named) for (const b of root.querySelectorAll('.nk-pill')) b.setAttribute('aria-pressed', String(b.dataset.key === cur));
    const p = cur && (drawn.find((d) => d.key === cur) || { at: X(cur), y: Y(cur), open: isOpen(cur) }), left = seek(p), from = scroll.scrollLeft;
    if (!p) { finger.hidden = true; spot = null; } else {
      const into = p.open ? head : board;   // on an open string the finger stays at the strings' names, wherever the neck lies
      if (!spot || finger.parentNode !== into) {
        finger.style.transition = 'none'; put(finger, spot ? spot.x + (into === head ? -from : from) : p.at, spot ? spot.y : p.y); into.append(finger); finger.hidden = false; void finger.offsetWidth; finger.style.transition = '';
      }
      finger.innerHTML = arOf(cur); put(finger, p.at, p.y); spot = { x: p.at, y: p.y };
    }
    if (Math.abs(left - from) > 1) scroll.scrollTo({ left, behavior: calm() ? 'auto' : 'smooth' }); root.classList.toggle('up', left > 6);
  }
  scroll.addEventListener('scroll', () => root.classList.toggle('up', scroll.scrollLeft > 6), { passive: true });
  board.onclick = (e) => {
    const hit = e.target.closest('.nk-pill'); if (hit && e.detail === 0) { onPlace(hit.dataset.key); return; }   // a key or a screen reader
    if (!named) { onPlace(null); return; }
    const r = scroll.getBoundingClientRect(), vx = e.clientX - r.left, x = vx + scroll.scrollLeft, y = e.clientY - r.top, c = COURSES - Math.max(0, Math.min(COURSES - 1, Math.floor((y - PAD) / row))), on = Object.keys(NOTES).filter((k) => NOTES[k].string === c && onNeck(k)); let best = null, d = Infinity;
    if (vx < HEAD - 2) best = on.find(isOpen);
    else {
      for (const p of drawn) { const dx = Math.abs(p.at - x), dy = Math.abs(p.y - y), q = Math.hypot(dx, dy); if (!p.open && dx <= 27 && dy <= 23 && q < d) { d = q; best = p.key; } }
      if (!best) {   // the sound at that place: on this string, or where the app writes it when this string has no name there
        const want = openMidi(c) - 12 * Math.log2(1 - Math.min(0.9, (x - HEAD) / L)), near = (K) => K.reduce((a, k) => (a && Math.abs(NOTES[a].midi - want) <= Math.abs(NOTES[k].midi - want) ? a : k), null);
        best = near(on.filter((k) => !isOpen(k))); if (!best || Math.abs(NOTES[best].midi - want) > 0.6) best = near(Object.keys(NOTES).filter(onNeck));
      }
    }
    if (best) onPlace(spell(best));
  };
  return {
    root, size, point,
    // keys: the places shown; names: as buttons to answer with, else as quiet dots; now: where the finger is; read: the place
    // the app had read
    show(keys, names, now, read = null, how = null) { const K = keys.filter(onNeck); if (how) spell = how; if (names === named && read === was && K.join() === list.join()) { point(now); return; } list = K; named = names; was = read; cur = now; root.classList.toggle('named', named); lay(); },
  };
}

// ------------------------------------------------------------------ NOTE_CHANGE: the screen
const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>', STOP = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2"/></svg>';
let box = null, close = null;
// made with the page when the switch is on, so the page's own rules for sheets (js/app.js SHEET_DIALOG, SHEET_INERT: focus,
// Escape) hold for it too
if (typeof document !== 'undefined' && document.body && noteChangeOn()) {
  box = el('section', 'sheet nf'); box.id = 'noteEditSheet'; box.hidden = true;
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-labelledby', 'nfT'); box.append(el('div', 'sheet-box nf-box'));
  document.body.append(box);
  new MutationObserver(() => { if (box.hidden && close) close(); }).observe(box, { attributes: true, attributeFilter: ['hidden'] });
}
const FULL = 'This phone has no room left. Nothing was changed', LAST = 'A line keeps at least one note';
/* The notes of a line stand on the recording's own shape. He taps the note that sounds wrong and hears it: the recording, then
   the app's note. He taps its right place on the neck (or an octave, two notes, not a note), and hears the line again with the
   change. Undo is always there, the song as read stays kept.
   song, version: the open ones · raw: the pass as saved · built: the pass the lesson practises, before his edits · line: the
   lesson's line (a number, 'join-3' or 'all') · note: the time of a note of `raw` to begin with · builtIn(version): the path of
   a recording that comes with the app, or null · heard(): Promise of (t, key) => the names the reader's listeners gave ·
   review: go from one unsure note to the next · onDone(changed, left) */
export function openNoteChange({ song, version, raw, built, pass = null, line = 1, note = null, builtIn = () => null, heard = null, review = false, onDone = null }) {
  if (!box) return false;
  if (close) close();
  const home = homeOf(song, version, raw), from = home ? home.version : version, first = home ? home.raw : raw, media = from.media, base = home ? home.base : 0;
  const lag = (media ? media.starts?.[first.id] ?? 0 : 0) + base, pitch = Number.isFinite(from.tuning?.offset) ? from.tuning.offset : 0;   // lag: this version's time -> the recording's
  const all = buildPass(raw).notes, asked = forPractice(raw).notes, shown = new Map(built.notes.map((n) => [Math.round(n.t * 1000), n.key]));
  // the lines of the lesson: a line runs to the first note of the next one, so its unsure notes are in it
  const starts = [...new Set(built.notes.map((n) => n.line))].sort((a, b) => a - b).map((l) => built.notes.find((n) => n.line === l).t);
  const lineAt = (t) => { let k = 0; while (k + 1 < starts.length && t >= starts[k + 1] - 1e-6) k++; return k; };
  const cells = starts.map(() => []);
  [...all].sort((a, b) => a.t - b.t || a.i - b.i).forEach((n) => {
    const L = cells[lineAt(n.t)], last = L.at(-1), i = n.i;
    if (n.tremSeg && last && last.seg === n.tremSeg) { last.idx.push(i); last.notes.push(n); return; }
    const k = shown.get(Math.round(n.t * 1000)); L.push({ seg: n.tremSeg || null, idx: [i], notes: [n], t: n.t, read: k === asked[i][1] ? k : n.key, unsure: asked[i][3] === 'g' });
  });
  for (const L of cells) for (const c of L) if (c.seg) { const g = groupsOf(c.notes)[0]; c.label = g.count > 1 ? xLabel(g) : ''; c.unsure = c.notes.every((n) => asked[n.i][3] === 'g'); }
  const wanted = typeof line === 'number' ? line : joinedAfter(line) || 1, seen = pass && pass.notes.find((n) => n.line === wanted);
  let at = Math.min(starts.length - 1, note != null ? lineAt(note) : seen ? lineAt(seen.t) : Math.max(0, wanted - 1)), pick = null, E = null, changed = false, checking = false;
  let sound = null, names = null, ready = null, shape = null, armed = 0, said = null, over = false;
  const undo = [], hashAt = location.hash, waiting = () => new Map(stores.map((s) => { const k = fromKey(song.id, s.ver, s.raw.id); return [k, localStorage.getItem(k)]; }));

  // ---- what is kept
  const stores = [{ ver: version.id, raw }, ...(home ? [{ ver: home.version.id, raw: home.raw }] : [])], snap = () => stores.map((s) => listsOf(song.id, s.ver, s.raw));
  const put = (S) => { const was = snap(); for (let k = 0; k < stores.length; k++) if (!keepEdits(song.id, stores[k].ver, stores[k].raw.id, ...S[k])) { for (let j = 0; j < k; j++) keepEdits(song.id, stores[j].ver, stores[j].raw.id, ...was[j]); return false; } return true; };
  const read = () => { E = editsHere(song, version, raw); }, sameNote = (a, n) => Math.abs(a[0] - n[0]) < NEAR && a[1] === n[1];
  // the written note behind a cell's place i: [which store, the note]
  const owner = (i) => { const j = home ? home.of[i] : -1; return j >= 0 ? [1, home.raw.notes[j]] : [0, raw.notes[i]]; };
  function lists(c, e) {   // the lists with this written note as e: null (as read), { off } or { key }, each with `and`
    const next = snap();
    c.idx.forEach((i, m) => {
      const [k, n] = owner(i); for (const [s, x] of [[0, raw.notes[i]], [k, n]]) next[s] = next[s].map((L) => L.filter((a) => !sameNote(a, x)));
      if (!e) return;
      const and = m === 0 && e.and && e.and.length ? e.and.map(([t, key]) => [+(t + (k ? base : 0)).toFixed(3), key]) : null;
      if (e.off) next[k][0].push([n[0], n[1]]);
      if (!e.off || and) next[k][1].push([n[0], n[1], e.key || n[1], ...(and ? [and] : [])]);
    });
    return next;
  }
  function write(c, e) {   // '' when it is kept, else why not
    const before = snap(), next = lists(c, e);
    if (e && e.off && keptBack(editsWith(song, raw, home, next[0], next[1]), raw, built).some((i) => c.idx.includes(i))) return LAST;
    if (!put(next)) return FULL;
    undo.push({ before, at, pick }); changed = true; read(); return '';
  }
  read();
  for (const i of keptBack(E, raw, built)) { put(lists({ idx: [i] }, null)); changed = true; }   // a line emptied by an older build gets its last note back
  read();

  // ---- the notes of the line: a written note, and those he added to it
  const partsOf = (c) => { const e = E.get(c.idx[0]), L = [{ c, part: 0, t: c.t, key: (e && e.key) || c.read, off: !!(e && e.off) }]; ((e && e.and) || []).forEach(([t, k], j) => L.push({ c, part: j + 1, t, key: k, off: false })); return L; };
  const doubts = () => cells.flatMap((L, k) => L.filter((c) => c.unsure && !E.has(c.idx[0])).map((c) => ({ k, c })));
  let V = [], spans = [], chips = [], lineSig = '', litAt = -1, litFrom = 0;
  const nowAt = () => (pick ? V.findIndex((v) => v.c === pick.c && v.part === pick.part) : -1), now = () => V[nowAt()] || null;

  // ---- the parts of the screen
  const card = box.querySelector('.nf-box'); card.replaceChildren();
  const bar = el('div', 'nf-bar'), back = el('button', 'nf-side', 'Undo'), prev = el('button', 'nf-go', '‹'), title = el('b', 'nf-title'), next = el('button', 'nf-go', '›'), done = el('button', 'nf-side', 'Done');
  title.id = 'nfT'; back.id = 'neUndo'; done.id = 'neDone'; done.dataset.close = ''; prev.setAttribute('aria-label', 'The line before'); next.setAttribute('aria-label', 'The next line'); bar.append(back, prev, title, next, done);
  const tl = el('div', 'nf-line'); tl.setAttribute('role', 'group'); tl.classList.toggle('waved', !!(media || builtIn(from)));   // its height is kept free while the recording is opened
  const act = (id, html, fn) => { const b = el('button', 'nf-act', html); b.id = id; b.onclick = fn; return b; };
  const q = el('div', 'nf-q'), asRead = act('nfBack', '', () => { const v = now(); if (v && commit(v.c, null)) playLine('oud', nowAt()); }), name = el('b', 'nf-name'), where = el('small', 'nf-where'), ans = el('button', 'btn primary nf-ans'), say = el('p', 'nf-say');
  say.setAttribute('role', 'status'); ans.id = 'nfAns'; q.append(asRead, name, ans, where, say);
  const plays = el('div', 'nf-plays'), playBtn = (src, words) => { const b = el('button', 'btn second nf-play', `${PLAY}<span>${words}</span>`); b.dataset.src = src; b.onclick = () => playLine(src); return b; };
  const recBtn = playBtn('recording', 'Recording'), oudBtn = playBtn('oud', 'App’s notes'); plays.append(recBtn, oudBtn);
  const neck = makeNeck((k) => place(k)), any = el('select', 'nf-any'); any.setAttribute('aria-label', 'Another note');
  const acts = el('div', 'nf-acts'), low = act('nfLow', '', () => octave(-1)), high = act('nfHigh', '', () => octave(1)), two = act('nfTwo', '<b class="nf-two"><i></i><i></i></b><small>Two notes</small>', () => split()), none = act('nfNone', '<b>✕</b><small>Not a note</small>', () => set({ off: true }));
  const reset = el('button', 'btn ghost nf-reset'), safe = el('p', 'nf-safe', 'Undo any time. The song as read is kept.'), foot = el('div', 'nf-foot'); reset.id = 'neAll'; acts.append(low, high, two, none, any); foot.append(acts, reset, safe);
  any.append(el('option', '', 'Another note'), ...[...namesByPitch(first)].sort((a, b) => a[0] - b[0]).map(([, k]) => { const o = el('option'); o.value = k; o.textContent = arNotes(`${NOTES[k].ar}, ${placeSaid(k)}`); return o; })); any.onchange = () => { const k = any.value; any.selectedIndex = 0; if (NOTES[k]) place(k); };
  card.append(bar, tl, q, plays, neck.root, foot);

  // ---- drawing
  function layLine() {
    V = cells[at].flatMap(partsOf); const nextT = cells[at + 1]?.[0]?.t ?? Infinity;
    spans = V.map((v, j) => ({ a: v.t, z: V[j + 1] ? Math.max(V[j + 1].t, v.t + 0.01) : Math.min(nextT, v.t + 1.6) }));
    const sig = at + '|' + V.map((v) => v.c.idx[0] + '.' + v.part + '@' + v.t).join();
    if (sig !== lineSig) {
      // up to six notes stand in one row with their places; more go in two rows with their names only
      const W = tl.clientWidth, one = V.length <= Math.floor((W + 3) / 55), rows = one ? 1 : Math.ceil(V.length / Math.max(1, Math.floor((W + 3) / 47))), size = V.length / rows; lineSig = sig; litAt = -1; tl.dataset.rows = one ? 1 : Math.max(2, Math.min(3, rows));
      chips = V.map((v, j) => { const b = el('button', 'nf-chip', '<b></b><small></small><span class="nf-w"></span><span class="nf-w on"></span>'); b.onclick = () => tap(j); b.dataset.t = v.t; b.style.flexGrow = Math.max(1, Math.min(14, 10 * (spans[j].z - spans[j].a))).toFixed(1); return b; });
      tl.replaceChildren(...Array.from({ length: rows }, (_, r) => { const d = el('div', 'nf-row'); d.append(...chips.slice(Math.round(r * size), Math.round((r + 1) * size))); return d; })); waves();
    }
    tl.setAttribute('aria-label', `The notes of line ${at + 1}, right to left`);
    const on = nowAt(), single = tl.dataset.rows === '1'; chips.forEach((b, j) => {
      const v = V[j], c = v.c, e = E.get(c.idx[0]), was = !v.part && !v.off && e && e.key && e.key !== c.read, doubt = c.unsure && !e;
      b.className = 'nf-chip' + (v.off ? ' off' : '') + (doubt ? ' unsure' : '') + (was || v.part ? ' set' : '') + (j === litAt ? ' now' : '');
      b.children[0].innerHTML = arOf(v.key); b.children[1].textContent = single && v.off ? 'left out' : single && doubt ? 'unsure' : c.label && !v.part ? c.label : placeOf(v.key); b.setAttribute('aria-pressed', String(j === on));
      b.setAttribute('aria-label', `Note ${j + 1} of ${V.length}: ${NOTES[v.key].ar}, ${placeSaid(v.key)}${v.off ? ', left out' : v.part ? ', added' : was ? `, read as ${NOTES[c.read].ar}` : doubt ? ', unsure' : ''}`);
    });
  }
  function waves() {
    if (!shape || !V.length) return; const a0 = Math.max(0, Math.floor((spans[0].a + lag) / shape.hop)), z0 = Math.ceil((spans.at(-1).z + lag) / shape.hop); let top = 0.02;
    for (let i = a0; i < z0; i++) if (shape.peak[i] > top) top = shape.peak[i];
    const size = chips.map((b) => [b.children[2].clientWidth, b.children[2].clientHeight]);
    chips.forEach((b, j) => { const [w, h] = size[j]; if (!w || !h) return; const svg = `<svg width="${w}" height="${h}" aria-hidden="true"><path d="${shapePath(shape, w, h, spans[j].a + lag, spans[j].z + lag, top)}"/></svg>`; b.children[2].innerHTML = svg; b.children[3].innerHTML = svg; });
  }
  const doubted = (v) => !!v && !v.part && v.c.unsure && !E.has(v.c.idx[0]);
  function question() {
    const v = now(), D = doubts().length, e = v && E.get(v.c.idx[0]); let k = null, text = '', a = '';
    if (!v && litAt >= 0) { k = V[litAt].off ? null : V[litAt].key; text = sound === 'recording' ? 'The recording, a little slower' : 'The app’s notes, a little slower'; }
    else if (!v) { text = V.length ? 'Tap the note that sounds wrong' : 'No notes in this line'; a = D ? 'check' : ''; }
    else {
      k = v.key; a = checking && !doubted(v) && D ? 'next' : '';
      if (doubted(v)) { text = 'The app is not sure. Is it this note?'; a = 'yes'; }
      else if (v.off) text = 'Left out of the song';
      else if (v.part) text = 'The second note. Where is it on the neck?';
      else if (e && e.key !== v.c.read) { const d = NOTES[e.key].midi - NOTES[v.c.read].midi; text = Math.abs(Math.abs(d) - 12) < 0.1 ? `An octave ${d > 0 ? 'higher' : 'lower'} than the app read` : `The app read ${arOf(v.c.read)}`; }
      else if (e && e.and) text = 'Two notes now';
      else if (e) text = 'Right. It stays in the song'; else text = 'Wrong? Tap its place on the neck';
    }
    q.dataset.state = v ? 'pick' : k ? 'play' : 'idle'; name.innerHTML = k ? noteHTML(NOTES[k], { oct: true }) : ''; name.classList.toggle('off', !!(v && v.off)); where.textContent = k ? placeSaid(k).replace(', ', ' · ') : '';
    say.innerHTML = said ? said.text : text; say.classList.toggle('bad', !!(said && said.bad)); asRead.hidden = !e; if (e) { asRead.innerHTML = `<b>${arOf(v.c.read)}</b><small>Put back</small>`; asRead.setAttribute('aria-label', `Put back ${NOTES[v.c.read].ar}, as the app read it`); }
    ans.hidden = !a; ans.dataset.do = a; ans.textContent = a === 'yes' ? 'Yes' : a === 'next' ? 'Next' : D === 1 ? 'Check 1 unsure note' : `Check ${D} unsure notes`;
  }
  const uniq = (L) => [...new Set(L.filter(Boolean))];
  function likely(c) { const i = c.idx[0], j = home ? home.of[i] : i, W = home && j >= 0 ? home.raw : raw, w = home && j >= 0 ? j : i, C = choicesFor(W, w, names ? names(W.notes[w][0], W.notes[w][1]) : []); return uniq([c.read, ...C.up.slice(0, LIKELY), ...C.down.slice(0, LIKELY)]); }
  const spelling = (k) => { const b = namesByPitch(first).get(NOTES[k].midi); return b && NOTES[b].string === NOTES[k].string ? b : k; };
  const count = () => new Set(snap().flatMap((L, s) => [...L[0], ...L[1]].filter((a) => indexAt(stores[s].raw, a[0], a[1]) >= 0).map((a) => a[0] + a[1]))).size;   // an edit made in another key is not one of these
  function below() {
    const v = now(), n = count(); acts.classList.toggle('on', !!v); acts.inert = !v; reset.hidden = !!v || !n; safe.hidden = !!v || !!n; if (!armed) reset.textContent = n === 1 ? 'Put 1 changed note back' : `Put ${n} changed notes back`;
    if (v) neck.show(uniq([...likely(v.c), v.key]), true, v.off ? null : v.key, !v.part && (v.off || v.key !== v.c.read) ? v.c.read : null, spelling); else neck.show(uniq(V.filter((x) => !x.off).map((x) => x.key)), false, null);
    if (!v) return;
    for (const [b, way] of [[low, -1], [high, 1]]) { const k = octaveFrom(first, v.key, way); b.disabled = !k || v.off; b.innerHTML = `<b>${arOf(v.key)}<i>${way > 0 ? '↑' : '↓'}</i></b><small>Octave</small>`; b.setAttribute('aria-label', `The same note an octave ${way > 0 ? 'higher' : 'lower'}`); }
    const j = nowAt(); two.disabled = v.off || !!v.c.seg || spans[j].z - spans[j].a < 0.12; none.disabled = v.off;
  }
  function sounds() {
    for (const b of [recBtn, oudBtn]) { const on = sound === b.dataset.src; if (on !== (b.dataset.on === '1')) { b.querySelector('svg').outerHTML = on ? STOP : PLAY; b.dataset.on = on ? '1' : ''; } b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }
    recBtn.disabled = ready !== true; recBtn.querySelector('span').textContent = ready === false ? 'No recording' : 'Recording'; oudBtn.disabled = !V.length;
  }
  function render() {
    title.innerHTML = checking ? `${doubts().length} to check<small>line ${at + 1} of ${starts.length}</small>` : `Line ${at + 1}<small>of ${starts.length}</small>`; prev.disabled = at === 0; next.disabled = at === starts.length - 1; back.disabled = !undo.length;
    layLine(); question(); below(); sounds();
  }
  // the note that sounds: its cell lit, the shape filled up to it; with nothing tapped the neck and the big name follow
  function lit(k, p = 0) {
    if (k !== litAt) { litAt = k; chips.forEach((b, j) => { b.classList.toggle('now', j === k); b.style.setProperty('--p', k >= 0 && j >= litFrom && j < k ? 1 : 0); }); if (!pick) { question(); neck.point(k >= 0 && !V[k].off ? V[k].key : null); } }
    if (k >= 0) chips[k].style.setProperty('--p', p.toFixed(3));
  }
  const litT = (t) => { let k = -1; for (let j = 0; j < spans.length; j++) if (t >= spans[j].a - 0.02) k = j; if (k >= 0) lit(k, clamp01((t - spans[k].a) / (spans[k].z - spans[k].a))); };

  // ---- hearing
  const SLOW = 0.75, ear = makeEar((what) => { sound = what; if (!what) lit(-1); sounds(); });
  // a cell as the app's oud plays it, at the recording's pitch
  const played = (v, j) => (v.part ? [{ ...v.c.notes[0], t: v.t }] : v.c.notes).map((n, m, L) => ({ ...n, ...NOTES[v.key], key: v.key, grace: false, t: n.t, dur: Math.max(0.05, Math.min(1.6, (m + 1 < L.length ? L[m + 1].t : spans[j].z) - n.t)), midi: NOTES[v.key].midi + pitch - refShift(), gain: n.gain ?? 0.9 }));
  async function hear(j) {   // one tap, both sounds: the recording there (a short note is played slower), then the app's note
    const v = V[j]; if (!v) return; ear.wake(); litFrom = j;
    const { a, z } = spans[j], len = Math.max(0.22, Math.min(v.c.seg ? 1.8 : 1, z - 0.01 - a)), tick = (t) => lit(j, clamp01((t - a) / (z - a)));
    if (ready === true && !(await ear.recording(a + lag - 0.03, a + lag + len, Math.max(0.5, Math.min(1, len / 0.7)), (t) => tick(t - lag)))) return;
    if (pick && pick.c === v.c && pick.part === v.part && !v.off && !box.hidden) await ear.oud(v.c.seg ? played(v, j) : [{ ...played(v, j)[0], dur: 0.9 }], 1, tick);
  }
  async function playLine(src, j = -1) {   // the line; after a change (j) as far as four notes round it in a long line
    ear.wake(); if (j < 0 && sound === src) { ear.stop(); return; } if (!V.length) return;
    const part = j >= 0 && V.length > 9, a = part ? Math.max(0, j - 4) : 0, b = part ? Math.min(V.length - 1, j + 4) : V.length - 1; litFrom = a;
    if (src === 'recording') { await ear.recording(spans[a].a + lag - 0.08, spans[b].z + lag - 0.02, SLOW, (t) => litT(t - lag)); return; }
    await ear.oud(V.slice(a, b + 1).flatMap((v, m) => (v.off ? [] : played(v, a + m))).sort((x, y) => x.t - y.t), SLOW, litT);
  }

  // ---- answering
  const free = () => { clearTimeout(armed); armed = 0; said = null; }, refuse = (text) => { ear.stop(); said = { text, bad: true }; question(); return false; };
  function commit(c, e, part = 0) {
    free(); const plain = e && !e.off && e.key === c.read && !(e.and && e.and.length) && !c.unsure, bad = write(c, plain ? null : e);
    if (bad) return refuse(bad);
    pick = { c, part }; render(); return true;
  }
  function set(op) {   // op: { key } or { off } for the note he tapped
    const v = now(); if (!v) return; const c = v.c, e = E.get(c.idx[0]), and = ((e && e.and) || []).slice(); let to = op, part = v.part;
    if (v.part) { if (op.off) { and.splice(v.part - 1, 1); part = 0; } else and[v.part - 1] = [and[v.part - 1][0], op.key]; to = e.off ? { off: true } : { key: e.key || c.read }; }
    if (commit(c, { ...to, and }, part)) playLine('oud', nowAt());
  }
  function place(k) { const v = now(); if (!v) { refuse('First tap the note that sounds wrong'); return; } if (k === v.key && !v.off) { if (doubted(v)) yes(); else hear(nowAt()); return; } set({ key: k }); }
  function octave(way) { const v = now(), k = v && octaveFrom(first, v.key, way); if (k) set({ key: k }); }
  // One written note that was two: the second stands half way to the next one. Measured on 108 notes the reader had missed: half
  // way is within 50 ms of the true place for 85 of them, within 100 ms for 105; the clearest attack in between only for 68 and 88.
  function split() {
    const v = now(); if (!v) return; const c = v.c, e = E.get(c.idx[0]), s = spans[nowAt()], t = +((s.a + Math.min(s.z, s.a + 1.6)) / 2).toFixed(3);
    const and = [...((e && e.and) || []), [t, v.key]].sort((x, y) => x[0] - y[0]);
    if (commit(c, { key: (e && e.key) || c.read, and }, and.findIndex((x) => x[0] === t) + 1)) playLine('oud', nowAt());
  }
  const yes = () => { const v = now(); if (!commit(v.c, { key: v.c.read })) return; if (checking) toDoubt(); else ear.stop(); };
  function toDoubt() {   // the next unsure note of the song, after the last one back to the line
    const D = doubts(), t = pick ? pick.c.t : cells[at][0] ? cells[at][0].t - 1 : -1; free(); if (!D.length) { checking = false; pick = null; ear.stop(); said = { text: 'No unsure notes left' }; render(); return; }
    const d = D.find((x) => x.c.t > t) || D[0]; checking = true; at = d.k; pick = { c: d.c, part: 0 }; render(); hear(nowAt());
  }
  function tap(j) { free(); pick = { c: V[j].c, part: V[j].part }; render(); hear(j); }
  const go = (d) => { ear.stop(); free(); at = Math.max(0, Math.min(starts.length - 1, at + d)); pick = null; checking = false; render(); };
  prev.onclick = () => go(-1); next.onclick = () => go(1); ans.onclick = () => (ans.dataset.do === 'yes' ? yes() : toDoubt());
  back.onclick = () => {
    const u = undo.pop(); if (!u) return; free(); ear.stop(); if (!put(u.before) || (u.wait && !keepLists(u.wait))) { undo.push(u); refuse(FULL); return; }
    changed = true; read(); at = u.at; pick = u.pick; render();
  };
  // every note back as the app read it: asked twice, since it reaches the whole song (Undo brings the changes back)
  reset.onclick = () => {
    if (!armed) { armed = setTimeout(() => { armed = 0; below(); }, 4000); reset.textContent = 'Really put them back?'; return; }
    free(); ear.stop(); const S = snap(), wait = waiting(); if (!put(stores.map(() => [[], []]))) { refuse(FULL); return; }
    keepLists(new Map([...wait.keys()].map((k) => [k, null]))); undo.push({ before: S, at, pick: null, wait }); changed = true; read(); render();
  };
  const turned = () => { lineSig = ''; neck.size(); render(); }; addEventListener('resize', turned);
  close = () => { close = null; over = true; clearTimeout(armed); removeEventListener('resize', turned); ear.close(); if (!box.hidden) box.hidden = true; onDone?.(changed, location.hash !== hashAt); };

  box.hidden = false; neck.size();
  if (note != null) { const c = cells[at].find((x) => x.notes.some((n) => Math.abs(n.t - note) < NEAR)); if (c) pick = { c, part: 0 }; }
  const first0 = pick; render(); loadPlucks();
  const store = `${song.id}:${from.id}`;
  (async () => { const p = builtIn(from); if (p) return p; if (!media) return null; const r = (await mediaStore.get(store)) || (await mediaStore.get(`file:${media.file}`)); return r && r.blob; })().catch(() => null).then(async (got) => {
    const ok = await ear.open(got).catch(() => false); if (over) return; ready = !!ok; sounds(); if (review) { review = false; toDoubt(); } else if (first0 && pick === first0 && !sound) hear(nowAt());   // opened at a note: heard at once, as after a tap
    if (got) try { shape = await shapeFrom(got); } catch (_) { /* no picture of the sound: the names stand alone */ }
    if (!over) { if (!shape) tl.classList.remove('waved'); waves(); }
  });
  if (heard) heard().then((f) => { names = f; if (pick && !over) below(); }).catch(() => {});
  return true;
}
