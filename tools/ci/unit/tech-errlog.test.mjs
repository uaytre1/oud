// js/errlog.js (review T3): a ring of the last 30 problems, kept in localStorage, in memory when storage fails.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const box = new Map();
let full = false;
globalThis.localStorage = {
  getItem: (k) => (box.has(k) ? box.get(k) : null),
  setItem: (k, v) => { if (full) throw new DOMException('The quota has been exceeded.', 'QuotaExceededError'); box.set(k, String(v)); },
};
const E = await import('../../../js/errlog.js');

test('a note keeps message, where, file:line, build and time', () => {
  E.setBuild('2026-12-13.9');
  function finish() { throw new Error('planted in practice.finish'); }
  let err; try { finish(); } catch (e) { err = e; }
  const n = E.note(err, 'practice.finish');
  assert.equal(n.msg, 'planted in practice.finish');
  assert.equal(n.where, 'practice.finish');
  assert.match(n.at, /tech-errlog\.test\.mjs:\d+$/);
  assert.equal(n.build, '2026-12-13.9');
  assert.ok(Math.abs(n.t - Date.now()) < 5000);
  assert.equal(JSON.parse(box.get('oudcoach.errlog')).length, 1, 'saved in localStorage');
});
test('the ring keeps only the last 30', () => {
  for (let i = 0; i < 40; i++) E.note(new Error('e' + i), 'loop');
  const L = E.errors();
  assert.equal(L.length, 30);
  assert.equal(L[L.length - 1].msg, 'e39');
  assert.equal(L[0].msg, 'e10');
});
test('a DOMException keeps its name; a string and null are kept too', () => {
  E.clearErrors();
  E.note(new DOMException('no room', 'QuotaExceededError'), 'store.set prog');
  E.note('plain words'); E.note(null);
  assert.deepEqual(E.errors().map((x) => x.msg), ['QuotaExceededError: no room', 'plain words', 'unknown']);
});
test('storage full: the problem is still kept in memory, and nothing throws', () => {
  E.clearErrors(); full = true;
  assert.doesNotThrow(() => E.note(new Error('while full'), 'x'));
  assert.equal(E.errors().length, 1);
  full = false;
});
test('summary and text', () => {
  E.clearErrors();
  assert.equal(E.errSummary(), null);
  E.note(new Error('one')); E.note(new Error('two'));
  const s = E.errSummary();
  assert.equal(s.n, 2); assert.equal(s.since, 'today'); assert.equal(s.text, '2 problems today');
  const t0 = Date.parse('2026-12-09T10:00:00'), later = Date.parse('2026-12-13T10:00:00');
  E.clearErrors(); const n = E.note('old'); n.t = t0;
  assert.equal(E.errSummary(later).text, '1 problem since Wed 9 Dec');
  assert.match(E.errText(), /old/);
});
test('fileLine strips the origin', () => {
  assert.equal(E.fileLine('https://uaytre1.github.io/oud/js/app.js?v=3', 120), 'js/app.js:120');
  assert.equal(E.fileLine('http://127.0.0.1:8990/sw.js', 4), 'sw.js:4');
  assert.equal(E.fileLine('', 3), '');
});
