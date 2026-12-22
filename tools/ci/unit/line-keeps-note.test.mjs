// 2026-12-22: a line whose notes were all taken out broke the lesson and the app's start; and a line of unsure notes only
// made Listen play another line than the one on the screen (both seen on build 927).
import { test } from 'node:test';
import assert from 'node:assert/strict';
const box = new Map();
globalThis.localStorage = { getItem: (k) => (box.has(k) ? box.get(k) : null), setItem: (k, v) => box.set(k, String(v)), removeItem: (k) => box.delete(k) };
const { buildPass, linesOf, linesLike } = await import('../../../js/library.js');
const { dropRemoved, keepLast } = await import('../../../js/note-edit.js');

const raw = () => ({ id: 'p1', title: 'u', end: 9, notes: [[0, 're', 1], [0.5, 'mi', 1], [1, 'fa', 1],
  [2, 'sol', 2, 'g'], [2.5, 'la', 2, 'g'],                       // unsure notes only
  [3, 're', 3], [3.4, 'mi', 3], [3.7, 'sol', 3, 'g'], [4, 'fa', 3],
  [5, 'sol', 4], [5.5, 'la', 4], [6, 'sol', 4]] });
const out = (list) => box.set('oudcoach.removed.s.v.p1', JSON.stringify(list));
const lines = (p) => p.notes.filter((n) => !n.grace).map((n) => [n.t, n.line]);

test('taking out every note of a line keeps the one taken out last, in the lesson and in Listen', () => {
  const r = raw(), shown = buildPass(r, true), full = linesLike(buildPass(r), shown, r);
  out([[3, 're'], [4, 'fa'], [3.4, 'mi']]);
  const a = dropRemoved('s', 'v', 'p1', shown), b = dropRemoved('s', 'v', 'p1', full, shown);
  assert.equal(linesOf(a.notes).length, linesOf(shown.notes).length);          // no line is lost
  assert.deepEqual(a.notes.filter((n) => n.line === 2).map((n) => n.key), ['mi']);
  assert.deepEqual(b.notes.filter((n) => n.line === 2 && !n.grace).map((n) => n.key), ['mi']);
  box.clear();
});
test('one note out of a line, or none, is as before', () => {
  const r = raw(), shown = buildPass(r, true);
  assert.equal(dropRemoved('s', 'v', 'p1', shown), shown);
  out([[3, 're']]);
  assert.deepEqual(dropRemoved('s', 'v', 'p1', shown).notes.filter((n) => n.line === 2).map((n) => n.key), ['mi', 'fa']);
  assert.equal(keepLast([[3, 're']], shown).length, 1);
  box.clear();
});
test('Listen plays the line the lesson shows, also after a line of unsure notes only', () => {
  const r = raw(), shown = buildPass(r, true), full = linesLike(buildPass(r), shown, r);
  assert.deepEqual(lines(full), lines(shown));
  assert.equal(full.notes.length, 12);                                          // nothing is lost from the sound
  assert.deepEqual(full.notes.map((n) => n.line), [1, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3]);
  assert.notDeepEqual(lines(buildPass(r)), lines(shown));                       // the fault as it was
});
test('same lines already: the very same pass comes back', () => {
  const r = { id: 'p1', title: 'u', end: 3, notes: [[0, 're', 1], [0.5, 'mi', 1, 'g'], [1, 'fa', 1], [2, 'sol', 2]] };
  const full = buildPass(r); assert.equal(linesLike(full, buildPass(r, true), r), full);
});
