// NOTE_EDIT (2026-12-06, second builder; the owner, 2026-12-05: "user needs to be able to remove notes he doesnt think
// theyre right or wrongfully putten"). He removes a note of a song he thinks is wrong, and gets it back when he changes
// his mind. The edits live on his phone only (localStorage, one list per song, version and pass); the song itself is
// never changed. A removed note is left out of the pass the app builds (js/app.js setPass), so Listen does not play it,
// Slowly and In time do not ask for it, and the song's lines do not show it. The sheet below draws itself, so the design
// can move its entry button anywhere: call openNoteEdit() (js/app.js section "removed notes").
import { NOTES, noteHTML } from './notes.js';
import { SONGS, buildPass, simplified, groupsOf, xLabel } from './library.js';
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
// Off by default. On one phone: localStorage 'oudcoach.noteChange' = 'true' / 'false'. OFF: build 927 exactly.
export const NOTE_CHANGE = false;
const flag = (name, on) => { let v = null; try { v = globalThis.localStorage?.getItem('oudcoach.' + name) ?? null; } catch (_) { v = null; } return v === 'true' ? true : v === 'false' ? false : on; };
export const noteChangeOn = () => NOTE_EDIT && flag('noteChange', NOTE_CHANGE);
// LISTEN_LINES (2026-12-22): Listen plays every written note, the lesson shows the main ones, and each cut its own lines. A
// line that holds only unsure notes shifted the numbers from there on: of 67 saved readings 9 have such a line, and in 4 of
// them the notes played were not the notes shown (30 of 37, 11 of 11, 67 of 98, 35 of 35). The lines he sees win. Off by
// default ('oudcoach.listenLines'); it is also on with NOTE_CHANGE, which can add or empty a line.
export const LISTEN_LINES = false;
export const listenLinesOn = () => flag('listenLines', LISTEN_LINES) || noteChangeOn();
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
export function dropRemoved(songId, verId, passId, built) {
  if (!NOTE_EDIT || !built) return built;
  if (noteChangeOn()) return editedBuilt(songId, verId, passId, built);
  const R = removedOf(songId, verId, passId); if (!R.length) return built;
  const keep = built.notes.filter((n) => !R.some((a) => Math.abs(a[0] - n.t) < 0.002 && a[1] === n.key));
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
export function openEditor({ songId, verId, raw, line, inLine, title, onDone }) {
  if (!sheet) {
    sheet = document.createElement('section');
    sheet.id = 'noteEditSheet'; sheet.className = 'sheet'; sheet.hidden = true;
    sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', 'Edit notes');
    document.body.append(sheet);
  }
  // inLine (NOTE_FIX): the line the lesson shows (LINE_SPLIT cut it); else the song's own line number
  const notes = raw.notes.filter((n) => n[1] && NOTES[n[1]] && (typeof line !== 'number' || (inLine ? inLine(n) : n[2] === line)));
  const undo = []; let changed = false;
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
    b.dataset.where = `${nt.string ? (nt.finger ? 'S' + nt.string + '·F' + nt.finger : 'S' + nt.string + ' open') : ''}${n[3] === 'g' ? ' · quiet' : ''}`;
    b.innerHTML = `<bdi class="ar" style="font-size:1.25em">${nt.ar}</bdi><small></small>`;
    paint(b, isOff(n));
    b.addEventListener('click', () => { const off = toggleRemoved(songId, verId, raw.id, n); undo.push(n); changed = true; paint(b, off); undoBtn.disabled = false; });
    grid.append(b);
  });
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
  card.append(grid, row);
  if (!notes.length) grid.append(Object.assign(document.createElement('p'), { textContent: 'No notes in this line.' }));
  sheet.replaceChildren(card); sheet.hidden = false;
}

// ------------------------------------------------------------------ NOTE_CHANGE: the edits
const changedKey = (s, v, p) => `oudcoach.changed.${s}.${v}.${p}`;
export function changedOf(songId, verId, passId) {
  try {
    const L = JSON.parse(localStorage.getItem(changedKey(songId, verId, passId)) || '[]');
    return Array.isArray(L) ? L.filter((c) => Array.isArray(c) && Number.isFinite(c[0]) && NOTES[c[2]]) : [];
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
// What he changed in a pass: place in the pass -> { off: true } (not played) or { key } (its name now). A note that is gone
// from the reading, or that a newer reading names otherwise, is left as the reading has it.
function editsOf(songId, verId, raw) {
  const E = new Map();
  for (const [t, k] of removedOf(songId, verId, raw.id)) { const i = indexAt(raw, t, k); if (i >= 0) E.set(i, { off: true }); }
  for (const [t, k, to] of changedOf(songId, verId, raw.id)) { const i = indexAt(raw, t, k); if (i >= 0 && !E.has(i)) E.set(i, { key: to }); }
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
// the edits that hold for a version: its own, and in Simple those of the version it is cut from
function editsHere(song, version, raw) {
  const E = editsOf(song.id, version.id, raw), home = homeOf(song, version, raw);
  if (home) {
    const H = editsOf(song.id, home.version.id, home.raw);
    if (H.size) home.of.forEach((j, i) => { if (j >= 0 && !E.has(i) && H.has(j)) E.set(i, H.get(j)); });
    E.extra = plusSimple(song, home, H);
  }
  return E;
}
// an unsure note he called right (or named) belongs in Simple when Simple's own rule keeps it among the edited notes
function plusSimple(song, home, H) {
  const mine = [...H].filter(([j, e]) => e.key && !home.of.includes(j)); if (!mine.length) return [];
  const edited = editRaw(home.raw, H, song), s = simplified({ ...home.version, passes: [edited] }, song.maqamRead).passes[0];
  if (!s.notes.length) return [];
  const all = buildPass(home.raw).notes, out = [];
  // where the new Simple starts: the edited note it starts with
  const starts = edited.notes.filter((n) => n[1] === s.notes[0][1]).map((n) => n[0] - s.notes[0][0]);
  const has = (b, t) => s.notes.some((n) => Math.abs(n[0] + b - t) < NEAR);
  const b = starts.map((x) => [x, s.notes.filter((n) => indexAt(edited, n[0] + x, n[1]) >= 0).length]).sort((x, y) => y[1] - x[1])[0];
  if (b) for (const [j, e] of mine) if (has(b[0], home.raw.notes[j][0])) out.push({ note: { ...all[j], t: +(all[j].t - home.base).toFixed(3) }, key: e.key });
  return out;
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
  const o = k === n.key ? orn : movedOrn(orn, n.midi, N.midi);
  return { ...rest, ...N, key: k, grace: false, ...(o ? { orn: o } : {}) };
}
// where a line can be cut in two: the longest pause, a repeated note or a tremolo only when nothing else is left (0: nowhere)
function cutAt(row) {
  let at = 0, best = -1;
  for (const strict of [true, false]) {
    for (let c = 1; c < row.length; c++) {
      const a = row[c - 1], b = row[c];
      if (a.tremSeg && a.tremSeg === b.tremSeg) continue;
      if (strict && (b.grace || (b.rep && b.key === a.key))) continue;
      if (b.t - a.t > best) { best = b.t - a.t; at = c; }
    }
    if (at) return at;
  }
  return 0;
}
// Every line keeps at least one note: the lesson has nothing to ask in an empty one (927 then stopped with an error). A line he
// emptied gets the nearer half of a neighbour; every other line keeps its number.
function noEmptyLine(list, lines) {
  let rows = lines.map((l) => list.filter((n) => n.line === l));
  if (rows.every((r) => r.length)) return list;
  for (let k = 0; k < rows.length; k++) {
    if (rows[k].length) continue;
    let j = -1;
    for (let d = 1; d < rows.length && j < 0; d++) for (const x of [k - d, k + d]) if (j < 0 && rows[x] && cutAt(rows[x])) j = x;
    if (j < 0) break;
    const c = cutAt(rows[j]), a = rows[j].slice(0, c), b = rows[j].slice(c);
    if (j < k) rows.splice(j, k - j + 1, a, b, ...rows.slice(j + 1, k)); else rows.splice(k, j - k + 1, ...rows.slice(k + 1, j), a, b);
  }
  const kept = rows.every((r) => r.length) ? lines : lines.slice(0, (rows = rows.filter((r) => r.length)).length);   // fewer notes than lines: the last lines go
  return rows.flatMap((r, k) => r.map((n) => (n.line === kept[k] ? n : { ...n, line: kept[k] })));
}
// A built pass (js/library.js buildPass) with his edits on it. raw: the pass it was built from; E: editsHere.
export function layEdits(built, raw, E) {
  if (!E.size && !(E.extra && E.extra.length)) return built;
  const at = built.notes.map((n) => { const i = indexAt(raw, n.t, n.key, true); return i >= 0 ? { i, e: E.get(i) } : { i }; });
  // a tremolo is one note: its written notes share a run, and the run takes the new name only when all of them did
  const runs = new Map();
  built.notes.forEach((n, k) => { const e = at[k].e; if (n.tremSeg && !(e && e.off)) { if (!runs.has(n.tremSeg)) runs.set(n.tremSeg, new Set()); runs.get(n.tremSeg).add(e ? e.key : null); } });
  const segs = new Map();
  for (const [seg, to] of runs) { const k = to.size === 1 ? [...to][0] : null; if (k) segs.set(seg, k === seg.key ? seg : { ...seg, key: k, touches: seg.touches.filter((x) => x !== k) }); }
  const out = [], mine = new Set(), seen = new Set();
  built.notes.forEach((n, k) => {
    const { i, e } = at[k]; if (i >= 0) seen.add(i);
    if (!e) { out.push(n); return; }
    if (e.off) return;
    const m = renamed(n, e.key); if (n.tremSeg && segs.has(n.tremSeg)) { m.tremSpan = n.tremSpan; m.tremSeg = segs.get(n.tremSeg); }
    mine.add(m); out.push(m);
  });
  // an unsure note he called right or named: the main notes get it, in the line it stands nearest to (no line is added)
  const plus = built.mainOnly && E.extra ? [...E.extra] : [];
  if (built.mainOnly) { let all = null; for (const [i, e] of E) if (e.key && !seen.has(i)) { all ||= buildPass(raw).notes; if (all[i]) plus.push({ note: all[i], key: e.key }); } }
  for (const { note, key: k } of plus) {
    const found = out.findIndex((x) => x.t > note.t), j = found < 0 ? out.length : found, a = out[j - 1], b = out[j]; if (!a && !b) continue;
    const m = renamed(note, k), near = !b || (a && note.t - a.t <= b.t - note.t) ? a : b; m.line = near.line;
    mine.add(m); out.splice(j, 0, m);
  }
  if (!out.length) return built;   // a song keeps its last note
  // "the same note again" (the ×N chips) round a note with a new name
  const main = out.filter((n) => !n.grace);
  main.forEach((n, k) => {
    const p = main[k - 1]; if (!mine.has(n) && !(p && mine.has(p))) return;
    const rep = !!p && p.key === n.key; if (rep === n.rep) return;
    if (mine.has(n)) n.rep = rep; else { const j = out.indexOf(n), m = { ...n, rep }; out[j] = m; main[k] = m; }
  });
  const list = noEmptyLine(out, [...new Set(built.notes.map((n) => n.line))].sort((a, b) => a - b));
  const notes = list.map((n, i) => {
    const dur = +((i + 1 < list.length ? list[i + 1].t : built.end) - n.t).toFixed(3);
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
  const keep = raw.notes.map((_, i) => !(E.get(i) || {}).off), one = (_, i) => keep[i];
  const shift = []; let n = 0; keep.forEach((k, i) => { shift[i] = k ? n++ : -1; });
  const notes = raw.notes.map((x, i) => {
    const e = E.get(i); if (!e || e.off) return x;
    const o = x[4] && NOTES[x[1]] ? movedOrn(e.key === x[1] ? null : x[4], NOTES[x[1]].midi, NOTES[e.key].midi) || (e.key === x[1] ? x[4] : null) : null;
    const f = x[3] === 'g' ? '' : x[3] || ''; return o ? [x[0], e.key, x[2], f, o] : f ? [x[0], e.key, x[2], f] : [x[0], e.key, x[2]];
  }).filter(one);
  const out = { ...raw, notes, ...(raw.levels && raw.levels.length === raw.notes.length ? { levels: raw.levels.filter(one) } : {}), ...(raw.tremolo ? { tremolo: editSpans(raw.tremolo, raw, E) } : {}) };
  for (const k of ['optionalRepeats', 'practiceTuning', 'phrasePicks']) if (raw[k]) out[k] = raw[k].filter((x) => keep[x.index] !== false && !E.has(x.index)).map((x) => ({ ...x, index: shift[x.index] }));
  return out;
}

// ---- the doors (js/app.js, js/my-songs.js)
const songOf = (id) => SONGS.find((s) => s.id === id) || null;
const slip = (songId, song, version, raw) => { try { return [key(songId, version.id, raw.id), changedKey(songId, version.id, raw.id), key(songId, song.versions[0].id, song.versions[0].passes[0].id), changedKey(songId, song.versions[0].id, song.versions[0].passes[0].id)].map((k) => localStorage.getItem(k) || '').join('|'); } catch (_) { return '|||'; } };
const laid = new WeakMap();   // built pass -> { sig, out }: the same object while nothing changes
export function editedPass(song, version, raw, built) {
  if (!noteChangeOn() || !built || !raw) return built;
  const sig = slip(song.id, song, version, raw); if (sig === '|||') return built;
  const had = laid.get(built); if (had && had.sig === sig) return had.out;
  const out = layEdits(built, raw, editsHere(song, version, raw)); laid.set(built, { sig, out }); return out;
}
function editedBuilt(songId, verId, passId, built) {
  const song = songOf(songId), version = song && song.versions.find((v) => v.id === verId), raw = version && version.passes.find((p) => p.id === passId);
  return raw ? editedPass(song, version, raw, built) : built;
}
export function editedRaw(song, version, raw) {
  if (!noteChangeOn() || !raw || slip(song.id, song, version, raw) === '|||') return raw;
  return editRaw(raw, editsHere(song, version, raw));
}
// Keep / Remove of an unsure note in the comparison (js/my-songs.js decideMoment): Keep = the name is right, Remove = not played
export function decideNote(song, verId, passId, t, keep) {
  const raw = song.versions.find((v) => v.id === verId)?.passes.find((p) => p.id === passId), n = raw && raw.notes.find((x) => x[3] === 'g' && Math.abs(x[0] - t) < 0.0005); if (!n) return false;
  const R = removedOf(song.id, verId, passId).filter((a) => !same(a, n)), C = changedOf(song.id, verId, passId).filter((a) => !same(a, n));
  if (keep) C.push([n[0], n[1], n[1]]); else R.push([n[0], n[1]]);
  return keepEdits(song.id, verId, passId, R, C);
}
// "Move the song" writes every note under another name: his edits go with their notes (was, now: the first version before and
// after). An edit whose note or new name does not exist there is dropped.
export function moveEdits(songId, was, now) {
  const p = was.passes[0], q = now.passes[0], d = (now.tuning?.moved || 0) - (was.tuning?.moved || 0); if (!d) return true;
  const by = namesByPitch(q), name = (k) => { const m = NOTES[k] && [...by.keys()].find((x) => Math.abs(x - NOTES[k].midi - d) <= 0.21); return m == null ? null : by.get(m); };
  const note = ([t, k]) => q.notes.find((n) => Math.abs(n[0] - t) < NEAR && NOTES[n[1]] && NOTES[k] && Math.abs(NOTES[n[1]].midi - NOTES[k].midi - d) <= 0.21);
  const R = removedOf(songId, was.id, p.id).map(note).filter(Boolean).map((n) => [n[0], n[1]]);
  const C = changedOf(songId, was.id, p.id).map((c) => [note(c), name(c[2])]).filter(([n, k]) => n && k).map(([n, k]) => [n[0], n[1], k]);
  const S = removedOf(songId, 'simple', 'p1').map(([t, k]) => [t, name(k)]).filter((a) => a[1]);   // what 927 kept for Simple itself
  return keepEdits(songId, now.id, q.id, R, C) && keepEdits(songId, 'simple', 'p1', S, []);
}
const ofSong = (songId) => { const out = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(`oudcoach.removed.${songId}.`) || k.startsWith(`oudcoach.changed.${songId}.`)) out.push(k); } } catch (_) { /* no storage */ } return out; };
export function forgetEdits(songId) { for (const k of ofSong(songId)) try { localStorage.removeItem(k); } catch (_) { /* nothing to free */ } }
export function editsKept(songId) { const L = ofSong(songId); if (!L.length) return null; const o = {}; for (const k of L) try { o[k.replace('oudcoach.', '')] = JSON.parse(localStorage.getItem(k)); } catch (_) { /* unreadable: left out */ } return o; }
export const editCount = (song, version, raw) => (noteChangeOn() && raw ? editsHere(song, version, raw).size : 0);
// LISTEN_LINES: the lines of the notes Listen plays are the lines he sees (pass: the lesson's)
export function sameLines(notes, pass) {
  if (!listenLinesOn() || !pass || pass.notes === notes || !pass.notes.length) return notes;
  const seen = new Map(pass.notes.map((n) => [Math.round(n.t * 1000), n.line])), hit = notes.map((n) => seen.get(Math.round(n.t * 1000)));
  const same = new Map(); notes.forEach((n, i) => { if (hit[i] != null) { if (!same.has(n.line)) same.set(n.line, []); same.get(n.line).push(i); } });
  const all = [...same.values()].flat().sort((a, b) => a - b); if (!all.length) return notes;
  let moved = false;
  const out = notes.map((n, i) => {
    let line = hit[i];
    if (line == null) { const near = (same.get(n.line) || all).reduce((b, j) => (Math.abs(notes[j].t - n.t) < Math.abs(notes[b].t - n.t) ? j : b)); line = hit[near]; }
    if (line === n.line) return n;
    moved = true; return { ...n, line };
  });
  return moved ? out : notes;
}

// ------------------------------------------------------------------ NOTE_CHANGE: the names offered
// Two notes never share a pitch here: the song's own spelling first, then the first one in js/notes.js.
function namesByPitch(raw) {
  const by = new Map(), put = (k) => { const m = NOTES[k].midi; if (!by.has(m)) by.set(m, k); };
  for (const n of raw.notes) if (NOTES[n[1]]) put(n[1]);
  for (const k of Object.keys(NOTES)) if (k !== 'solF4' && k !== 'doF4') put(k);
  return by;
}
// The names for a wrong note, nearest first: { up, down } (the first LIKELY of each are the likely ones, the rest follow for a
// sideways swipe) and { upOct, downOct }. Likely, in this order: what the reader's two listeners heard there (heard), the next
// note of the song's scale, the note before and after (their string still rings), a half step, the second scale note.
// Measured on the saved readings of the open recordings (81 wrong names and 6 of a real one): the right name is in sight for
// 71 of 87 (82 %); only octaves 13, octaves with the three nearest scale notes 55 (measure/ladder.mjs of the builder's folder).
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

// ------------------------------------------------------------------ NOTE_CHANGE: the sound of the sheet
// The recording through an <audio> element (a long upload never has to be decoded whole), slowed with its pitch kept, and the
// app's oud at the RECORDING's pitch, so the two can be compared. One thing sounds at a time; stop() ends both.
function makeEar(onSound) {
  let el = null, url = null, gen = 0, raf = 0;
  const say = (what) => onSound(what);
  const halt = () => { gen++; cancelAnimationFrame(raf); raf = 0; if (el && !el.paused) el.pause(); stopPlucks(); stopAll(); };
  const wake = () => { try { audioCtx().resume().catch(() => {}); } catch (_) { /* no sound on this device */ } };
  const quiet = () => { if (document.hidden) { halt(); say(null); } };
  document.addEventListener('visibilitychange', quiet);
  return {
    wake, stop() { halt(); say(null); },
    async open(get) {   // true when there is a recording to hear
      const got = await get(); if (!got) return false;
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

// ------------------------------------------------------------------ NOTE_CHANGE: the sheet
const el = (tag, cls = '', html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; if (tag === 'button') e.type = 'button'; return e; };
const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>', STOP = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2"/></svg>';
const placeOf = (k) => { const n = NOTES[k]; return !n.string ? '' : n.finger ? `S${n.string}·F${n.finger}` : `S${n.string} open`; };
const placeSaid = (k) => { const n = NOTES[k]; return !n.string ? '' : `string ${n.string}, ${n.finger ? 'finger ' + n.finger : 'open'}`; };
const arOf = (k) => noteHTML(NOTES[k]);
let box = null, close = null;
// made with the page when the switch is on, so the page's own rules for sheets (js/app.js SHEET_DIALOG, SHEET_INERT: focus,
// Escape, a tap beside it) hold for it too
if (typeof document !== 'undefined' && document.body && noteChangeOn()) {
  box = el('section', 'sheet ne2'); box.id = 'noteEditSheet'; box.hidden = true;
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-labelledby', 'ne2T'); box.append(el('div', 'sheet-box ne2-box'));
  document.body.append(box);
  new MutationObserver(() => { if (box.hidden && close) close(); }).observe(box, { attributes: true, attributeFilter: ['hidden'] });
}
/* song, version: the open ones · raw: the pass as saved · built: the pass the lesson builds from it, before his edits ·
   pass: with them · line: the lesson's line (a number, 'join-3' or 'all') · builtIn(version): the path of a recording that comes
   with the app, or null · heard(): Promise of (t, key) => the names the reader's listeners gave · onDone(changed) */
export function openNoteChange({ song, version, raw, built, pass = null, line = 1, builtIn = () => null, heard = null, onDone = null }) {
  if (!box) return false;
  if (close) close();
  const own = { ver: version.id, raw }, home = homeOf(song, version, raw), from = home ? { ver: home.version.id, raw: home.raw } : own;
  const media = (home ? home.version : version).media, start = media ? media.starts?.[from.raw.id] ?? 0 : 0, base = home ? home.base : 0;
  const offset = (home ? home.version : version).tuning?.offset, pitch = Number.isFinite(offset) ? offset : 0;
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
  let at = Math.min(starts.length - 1, seen ? lineAt(seen.t) : Math.max(0, wanted - 1)), picked = null, E = editsHere(song, version, raw), changed = false, sound = null, names = null, ready = null, armed = 0;
  const undo = [], hashAt = location.hash;

  // ---- what is kept
  const stores = home ? [own, from] : [own];
  const snap = () => stores.map((s) => [removedOf(song.id, s.ver, s.raw.id), changedOf(song.id, s.ver, s.raw.id)]);
  const put = (S) => { const was = snap(); for (let k = 0; k < stores.length; k++) if (!keepEdits(song.id, stores[k].ver, stores[k].raw.id, ...S[k])) { for (let j = 0; j < k; j++) keepEdits(song.id, stores[j].ver, stores[j].raw.id, ...was[j]); return false; } return true; };
  // op: null (as read), { off: true }, { key }
  function write(cell, op) {
    const before = snap(), next = snap(), sameNote = (a, n) => Math.abs(a[0] - n[0]) < NEAR && a[1] === n[1];
    const drop = (k, n) => { next[k][0] = next[k][0].filter((a) => !sameNote(a, n)); next[k][1] = next[k][1].filter((a) => !sameNote(a, n)); };
    for (const i of cell.idx) {
      const j = home ? home.of[i] : -1, k = home && j >= 0 ? 1 : 0, n = k ? home.raw.notes[j] : raw.notes[i];
      drop(0, raw.notes[i]); if (k) drop(1, n);
      if (op && op.off) next[k][0].push([n[0], n[1]]);
      else if (op && (op.key !== n[1] || cell.unsure)) next[k][1].push([n[0], n[1], op.key]);
    }
    if (op && op.off) { const M = editsFrom(next); if (built.notes.every((n) => (M.get(indexAt(raw, n.t, n.key, true)) || {}).off)) return 'last'; }
    if (!put(next)) return 'full';
    undo.push({ before, at, cell }); changed = true; E = editsHere(song, version, raw); return '';
  }
  // the edits a set of lists would give, without keeping them
  function editsFrom(lists) {
    const M = new Map(), eat = (s, L, back) => {
      for (const [t, k] of L[0]) { const i = indexAt(s.raw, t, k); if (i >= 0) back(i, { off: true }); }
      for (const [t, k, to] of L[1]) { const i = indexAt(s.raw, t, k); if (i >= 0) back(i, { key: to }); }
    };
    eat(own, lists[0], (i, e) => { if (!M.has(i)) M.set(i, e); });
    if (home) eat(from, lists[1], (j, e) => home.of.forEach((x, i) => { if (x === j && !M.has(i)) M.set(i, e); }));
    return M;
  }

  // ---- the sheet
  const card = box.querySelector('.ne2-box'); card.replaceChildren();
  const head = el('div', 'ne2-head'), prev = el('button', 'ne2-go', '‹'), next = el('button', 'ne2-go', '›'), title = el('b'); title.id = 'ne2T'; head.append(prev, title, next);
  const row = el('div', 'ne2-line'); row.setAttribute('role', 'group');
  const say = el('p', 'ne2-say'); say.setAttribute('role', 'status');
  const stage = el('div', 'ne2-stage'), whole = el('div', 'ne2-whole'), one = el('div', 'ne2-one'); stage.append(whole, one);
  const mine = song.mine ? 'your' : 'the';
  const big = (src, words) => { const b = el('button', 'up-pb', `<span class="up-pb-ic" aria-hidden="true">${PLAY}</span><b>${words}</b><small></small>`); b.dataset.src = src; return b; };
  const small = (src, words) => { const b = el('button', 'btn second ne2-play', `${PLAY}<span>${words}</span>`); b.dataset.src = src; return b; };
  const wholeRec = big('recording', `Hear ${mine} recording`), wholeOud = big('oud', 'Hear the app’s notes'), oneRec = small('recording', 'Recording'), oneOud = small('oud', 'App’s note');
  const pair = el('div', 'up-play'); pair.append(wholeRec, wholeOud); whole.append(pair);
  const plays = el('div', 'ne2-plays'); plays.append(oneRec, oneOud);
  const ladder = el('div', 'ne2-ladder'); one.append(plays, ladder);
  const foot = el('div', 'ne2-foot'), back = el('button', 'btn ghost', 'Undo'), asRead = el('button', 'btn ghost', 'All as read'), done = el('button', 'btn primary', 'Done');
  back.id = 'neUndo'; asRead.id = 'neAll'; done.id = 'neDone'; done.dataset.close = ''; foot.append(back, asRead, done);
  card.append(head, row, say, stage, foot);

  const nowKey = (c) => { const e = E.get(c.idx[0]); return e && e.key ? e.key : c.read; };
  const isOff = (c) => { const e = E.get(c.idx[0]); return !!(e && e.off); };
  const isSet = (c) => E.has(c.idx[0]);
  const tell = (html, bad = false) => { say.innerHTML = html; say.classList.toggle('bad', bad); };
  const hint = () => { const c = picked;
    if (!c) { tell(cells[at].length ? 'Tap the note that sounds wrong.' : 'No notes in this line.'); return; }
    if (isOff(c)) tell('Left out of the song.');
    else if (isSet(c) && nowKey(c) !== c.read) tell(`Now ${arOf(nowKey(c))} · read as ${arOf(c.read)}`);
    else if (isSet(c)) tell(`${arOf(c.read)} is right. It is a main note now.`);
    else tell(c.unsure ? 'The app is unsure here. Pick the right name.' : 'Hear both, then pick the right name.'); };
  function paintChip(b, c) {
    const off = isOff(c), set = isSet(c), k = nowKey(c), was = set && !off && k !== c.read;
    b.className = 'ne2-chip' + (off ? ' off' : '') + (c.unsure && !set ? ' unsure' : '') + (was ? ' set' : '');
    b.innerHTML = `<b>${arOf(off ? c.read : k)}</b><small>${off ? 'not played' : was ? 'was ' + arOf(c.read) : (c.unsure && !set ? 'unsure' : (c.unsure && set ? '✓ ' : '') + (c.label || placeOf(k)))}</small>`;
    b.setAttribute('aria-pressed', String(c === picked));
    b.setAttribute('aria-label', `Note ${cells[at].indexOf(c) + 1} of ${cells[at].length}: ${NOTES[off ? c.read : k].ar}, ${placeSaid(k)}${off ? ', not played' : was ? `, was ${NOTES[c.read].ar}` : c.unsure && !set ? ', unsure' : ''}`);
  }
  const chips = () => [...row.children];
  const repaint = () => { chips().forEach((b, k) => paintChip(b, cells[at][k])); back.disabled = !undo.length; asRead.disabled = !E.size && !stores.some((s) => removedOf(song.id, s.ver, s.raw.id).length || changedOf(song.id, s.ver, s.raw.id).length); };
  const lit = (t) => { let k = -1; if (t != null) cells[at].forEach((c, j) => { if (t >= c.t - 0.02) k = j; }); chips().forEach((b, j) => b.classList.toggle('now', j === k)); };
  function buttons() {
    const rec = ready === true;
    for (const b of [wholeRec, wholeOud, oneRec, oneOud]) {
      const on = sound === b.dataset.src; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
      const ic = b.querySelector('svg'); if (on !== (b.dataset.on === '1')) { ic.outerHTML = on ? STOP : PLAY; b.dataset.on = on ? '1' : ''; }
      b.disabled = b.dataset.src === 'recording' ? !rec : !cells[at].length;
    }
    wholeRec.querySelector('small').textContent = sound === 'recording' ? 'Playing · tap to stop' : ready === false ? 'Not on this phone' : ready === null ? 'Opening…' : 'Slower';
    wholeOud.querySelector('small').textContent = sound === 'oud' ? 'Playing · tap to stop' : 'Slower';
  }
  const ear = makeEar((what) => { sound = what; if (!what) lit(null); buttons(); });

  // ---- hearing
  const SLOW = 0.75, soundOf = (n, k, dur) => ({ ...n, ...NOTES[k], key: k, grace: false, t: n.t, dur, midi: NOTES[k].midi + pitch - refShift(), gain: n.gain ?? 0.9 });
  const fullAt = (c) => { const j = home ? home.of[c.idx[0]] : c.idx[0]; return j >= 0 ? from.raw.notes[j][0] : c.t + base; };
  // the stretch of the recording a note has: to the next pick, at least 0.22 s and at most 1 s; short ones are played slower
  function stretch(c) {
    const a = fullAt(c), z = c.idx.length > 1 ? c.notes.at(-1).t + base : a, after = from.raw.notes.reduce((m, n) => (n[0] > z + 0.03 && n[0] < m ? n[0] : m), Infinity);
    const len = Math.max(0.22, Math.min(c.idx.length > 1 ? 1.8 : 1, after - 0.01 - a)); return { a: start + a - 0.03, b: start + a + len, rate: Math.max(0.5, Math.min(1, len / 0.7)) };
  }
  const oudOf = (c) => ear.oud([soundOf(c.notes[0], nowKey(c), 0.9)], 1);
  async function both(c) {   // the recording there, then the app's note under the name it has now
    ear.wake(); const s = stretch(c);
    if (ready === true && !(await ear.recording(s.a, s.b, s.rate))) return;
    if (picked === c && !isOff(c) && !box.hidden) await oudOf(c);
  }
  function lineSpan() { const L = cells[at], a = L[0].t + base, nextT = cells[at + 1] && cells[at + 1][0] ? cells[at + 1][0].t + base : Infinity; return { a: start + a - 0.1, b: start + Math.min(nextT, L.at(-1).notes.at(-1).t + base + 1.4) - 0.02 }; }
  async function playLine(src) {
    ear.wake(); if (sound === src) { ear.stop(); return; }
    if (src === 'recording') { const s = lineSpan(); await ear.recording(s.a, s.b, SLOW, (t) => lit(t - start - base)); return; }
    const L = cells[at].filter((c) => !isOff(c)).flatMap((c) => c.notes.map((n) => soundOf(n, nowKey(c), n.dur))).sort((a, b) => a.t - b.t);
    await ear.oud(L, SLOW, lit);
  }
  wholeRec.onclick = () => playLine('recording'); wholeOud.onclick = () => playLine('oud');
  oneRec.onclick = () => { ear.wake(); if (sound === 'recording') { ear.stop(); return; } const s = stretch(picked); ear.recording(s.a, s.b, s.rate); };
  oneOud.onclick = () => { ear.wake(); if (sound === 'oud') { ear.stop(); return; } oudOf(picked); };

  // ---- the names
  function drawLadder() {
    ladder.replaceChildren(); const c = picked; if (!c) return;
    const i = c.idx[0], j = home ? home.of[i] : i, where = home && j >= 0 ? home.raw : raw, w = home && j >= 0 ? j : i;
    const C = choicesFor(where, w, names ? names(where.notes[w][0], where.notes[w][1]) : []);
    const step = (k, sub, cls = '') => { const b = el('button', 'ne2-name' + cls, `<b>${arOf(k)}</b><small>${sub}</small>`); b.dataset.key = k; b.setAttribute('aria-label', `${NOTES[k].ar}, ${sub === placeOf(k) ? placeSaid(k) : sub}`); b.onclick = () => choose({ key: k }); return b; };
    const line = (words, list, oct, up) => {
      const r = el('div', 'ne2-rung'), s = el('div', 'ne2-side'); r.append(el('span', 'ne2-way', words), s); list.forEach((k) => s.append(step(k, placeOf(k))));
      if (oct) r.append(step(oct, `octave ${up ? '↑' : '↓'}`, ' oct')); r.setAttribute('role', 'group'); r.setAttribute('aria-label', words); return r; };
    const mid = el('div', 'ne2-rung mid'), read = step(c.read, c.unsure ? 'it is right' : 'as read', ' read'), gone = el('button', 'ne2-name gone', '<b>Not played</b>');
    read.onclick = () => choose(c.unsure ? { key: c.read } : null); gone.dataset.key = ''; gone.onclick = () => choose({ off: true }); mid.append(el('span', 'ne2-way'), read, gone);
    ladder.append(line('Higher', C.up, C.upOct, true), mid, line('Lower', C.down, C.downOct, false)); markLadder();
  }
  function markLadder() { const c = picked; if (!c) return; const k = isOff(c) ? '' : c.unsure && !isSet(c) ? null : nowKey(c); ladder.querySelectorAll('.ne2-name').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.key === k))); }
  function choose(op) {
    const c = picked, bad = write(c, op); disarm();
    if (bad) { ear.stop(); tell(bad === 'last' ? 'A song needs at least one note.' : 'This phone has no room left. Nothing was changed.', true); return; }
    repaint(); markLadder(); hint(); if (isOff(c)) ear.stop(); else both(c);
  }
  function pick(c) { picked = c; stage.classList.toggle('one', !!c); whole.inert = !!c; one.inert = !c; drawLadder(); repaint(); hint(); buttons(); }
  function draw() {
    title.innerHTML = `Line ${at + 1} <span class="muted">of ${starts.length}</span>`; row.setAttribute('aria-label', `The notes of line ${at + 1}`);
    prev.disabled = at === 0; next.disabled = at === starts.length - 1; prev.setAttribute('aria-label', 'The line before'); next.setAttribute('aria-label', 'The next line');
    row.replaceChildren(...cells[at].map((c) => { const b = el('button'); b.onclick = () => { if (picked === c) { ear.stop(); pick(null); return; } pick(c); both(c); }; return b; })); row.scrollTop = 0; pick(null);
  }
  const go = (d) => { ear.stop(); disarm(); at = Math.max(0, Math.min(starts.length - 1, at + d)); draw(); };
  prev.onclick = () => go(-1); next.onclick = () => go(1);
  back.onclick = () => {
    const u = undo.pop(); if (!u) return; disarm(); ear.stop();
    if (!put(u.before)) { undo.push(u); tell('This phone has no room left. Nothing was changed.', true); return; }
    changed = true; E = editsHere(song, version, raw); if (u.at !== at) { at = u.at; draw(); } if (u.cell) pick(u.cell); else { repaint(); markLadder(); hint(); }
  };
  // every note back as the app read it: asked twice, since it reaches the whole song (Undo brings the changes back)
  function disarm() { clearTimeout(armed); armed = 0; asRead.textContent = 'All as read'; asRead.classList.remove('sure'); }
  asRead.onclick = () => {
    const S = snap(), n = new Set(S.flatMap((L) => [...L[0], ...L[1]].map((a) => a[0] + a[1]))).size;
    if (!armed) { asRead.textContent = `Put ${n === 1 ? '1 note' : n + ' notes'} back?`; asRead.classList.add('sure'); armed = setTimeout(disarm, 4000); return; }
    disarm(); ear.stop(); if (!put(stores.map(() => [[], []]))) { tell('This phone has no room left. Nothing was changed.', true); return; }
    undo.push({ before: S, at, cell: null }); changed = true; E = editsHere(song, version, raw); repaint(); markLadder(); hint();
  };
  close = () => { close = null; disarm(); ear.close(); if (!box.hidden) box.hidden = true; onDone?.(changed, location.hash !== hashAt); };

  draw(); buttons(); box.hidden = false; loadPlucks();
  ear.open(async () => { const p = builtIn(home ? home.version : version); if (p) return p; if (!media) return null; const r = (await mediaStore.get(`${song.id}:${(home ? home.version : version).id}`)) || (await mediaStore.get(`file:${media.file}`)); return r && r.blob; })
    .catch(() => false).then((ok) => { ready = !!ok; buttons(); });
  if (heard) heard().then((f) => { names = f; }).catch(() => {});
  return true;
}
