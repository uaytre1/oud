// NOTE_EDIT (2026-12-06, second builder; the owner, 2026-12-05: "user needs to be able to remove notes he doesnt think
// theyre right or wrongfully putten"). He removes a note of a song he thinks is wrong, and gets it back when he changes
// his mind. The edits live on his phone only (localStorage, one list per song, version and pass); the song itself is
// never changed. A removed note is left out of the pass the app builds (js/app.js setPass), so Listen does not play it,
// Slowly and In time do not ask for it, and the song's lines do not show it. The sheet below draws itself, so the design
// can move its entry button anywhere: call openNoteEdit() (js/app.js section "removed notes").
import { NOTES } from './notes.js';

export const NOTE_EDIT = true;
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
// remove the note, or bring it back when it is removed; returns true when it is now removed
export function toggleRemoved(songId, verId, passId, n) {
  const R = removedOf(songId, verId, passId), i = R.findIndex((a) => same(a, n));
  if (i >= 0) R.splice(i, 1); else R.push([n[0], n[1]]);
  save(songId, verId, passId, R);
  return i < 0;
}
export function restoreAll(songId, verId, passId) { save(songId, verId, passId, []); }

// The sheet: the notes of one line (or all of them) as big buttons in playing order. A tap removes a note (crossed
// out) or brings it back; "Undo" takes back the last tap; "Bring all back" clears this pass's edits. onDone() is called
// when the sheet closes and something changed.
let sheet = null;
export function openEditor({ songId, verId, raw, line, title, onDone }) {
  if (!sheet) {
    sheet = document.createElement('section');
    sheet.id = 'noteEditSheet'; sheet.className = 'sheet'; sheet.hidden = true;
    sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', 'Edit notes');
    document.body.append(sheet);
  }
  const notes = raw.notes.filter((n) => n[1] && NOTES[n[1]] && (typeof line !== 'number' || n[2] === line));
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
