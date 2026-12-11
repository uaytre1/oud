// js/keep-data.js: which old takes go, and that a failed save is said.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { takesToDrop, saveTake, keepData, TAKES_KEEP } from '../../../js/keep-data.js';
import { takes } from '../../../js/takes.js';

const make = (n) => Array.from({ length: n }, (_, i) => ({ id: 't' + i, at: i, song: 'S' + (i % 4), partLabel: 'L' + (i % 3), mode: 'wait', score: { notes: i === 3 ? 0.99 : 0.5 } }));
test('200 or fewer takes: nothing goes', () => {
  assert.equal(TAKES_KEEP, 200);
  assert.deepEqual(takesToDrop(make(200)), []);
  assert.deepEqual(takesToDrop(null), []);
});
test('over the cap: the oldest go, except the best take of each line', () => {
  const drop = new Set(takesToDrop(make(260)));
  assert.ok(!drop.has('t3'), 'an old best take is kept');
  assert.ok(!drop.has('t259'), 'the newest stays');
  assert.ok(drop.has('t0'));
  assert.ok(drop.size >= 60 - 12 && drop.size <= 60, String(drop.size));
});
test('a failed save is said once and returns false', async () => {
  const save = takes.save; takes.save = async () => false;
  const said = []; const ok = await saveTake({ id: 'x' }, (m) => said.push(m));
  takes.save = save;
  assert.equal(ok, false);
  assert.equal(said.length, 1);
  assert.match(said[0], /could not be saved/);
});
test('no storage API (old browser, Node): keepData says false, never throws', async () => {
  assert.equal(await keepData(), false);
});
