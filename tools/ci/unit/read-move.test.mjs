// TICKS_FOLLOW (js/library.js readMove): after "Update the notes" what was learned goes with its notes, not with the line number.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addSong, removeSong, buildPass, readMove, moveTicks, TICKS_FOLLOW } from '../../../js/library.js';

const SCALE = ['re', 'mi', 'fa', 'sol', 'la', 'si'];
// 24 notes in lines of `per`; late: every time so much later; start: where the song begins in the recording
const song = (per, { late = 0, start = 1, names = SCALE, id = 'my-t' } = {}) => { const s = { id, mine: true, title: 't', maqam: '', versions: [{ id: 'upload', name: 'u', media: { file: id, starts: { p1: start } }, tuning: { offset: 0 }, passes: [{ id: 'p1', title: 'w', end: 20, notes: Array.from({ length: 24 }, (_, i) => [+(i * 0.5 + late + 1 - start).toFixed(3), names[i % names.length], 1 + Math.floor(i / per)]) }] }] }; addSong(s); removeSong(id); return s; };
const tick = { slow: 1, time: { score: 100, notes: 100, timing: 100, speed: 1, pass: true } };
const lines = (s) => new Set(buildPass(s.versions[0].passes[0], true).notes.map((n) => n.line)).size;

test('it ships on; the same lines give nothing to move, also a little later and from another start', () => {
  assert.equal(TICKS_FOLLOW.ON, true); const a = song(6);
  assert.equal(readMove(a, a, 'upload'), null);
  assert.equal(readMove(a, song(6), 'upload'), null);
  assert.equal(readMove(a, song(6, { late: 0.03 }), 'upload'), null);
  assert.equal(readMove(a, song(6, { start: 0.6 }), 'upload'), null);
});
test('other cuts: finished only when every note stood in a finished line, begun where part of it did', () => {
  const a = song(4), b = song(6); assert.equal(lines(a), 6); assert.equal(lines(b), 4);
  const m = readMove(a, b, 'upload'); assert.deepEqual(m.lines, { 1: [1, 2], 2: [2, 3], 3: [4, 5], 4: [5, 6] });
  const P = { 'my-t/p1/1': tick, 'my-t/p1/2': tick, 'my-t/p1/5': tick, 'my-t/p1/all': tick, 'other/p1/1': tick }, out = moveTicks(P, b, m);
  assert.ok(out['my-t/p1/1'].time.pass); assert.equal(out['my-t/p1/2']?.time, undefined);
  assert.equal(out['my-t/p1/3']?.time, undefined); assert.equal(out['my-t/p1/3'].slowRun, 1); assert.equal(out['my-t/p1/5'], undefined);
  assert.equal(out['my-t/p1/all'], tick); assert.equal(out['other/p1/1'], tick);
});
test('found by time in the recording, also when the new reading calls the notes otherwise', () => {
  const m = readMove(song(4), song(6, { late: -0.04, start: 0.8, names: ['mi', 'fa', 'sol', 'la', 'si', 're'] }), 'upload');
  assert.deepEqual(m.lines, { 1: [1, 2], 2: [2, 3], 3: [4, 5], 4: [5, 6] });
});
test('off, built-in songs, and a song that was not there: nothing', () => {
  const a = song(4), b = song(6); assert.equal(readMove(undefined, b, 'upload'), null); assert.equal(readMove({ ...a, mine: false }, b, 'upload'), null); assert.equal(readMove(a, b, 'no such version'), null);
  TICKS_FOLLOW.ON = false; try { assert.equal(readMove(a, b, 'upload'), null); } finally { TICKS_FOLLOW.ON = true; }
});
test('the lines are the ones the screen shows: with the unsure notes in it, it asks for them', () => {
  const a = song(4), b = song(6), asked = []; const m = readMove(a, b, 'upload', (s, p) => { asked.push(s === a ? 'was' : 'now'); return buildPass(p, false); });
  assert.deepEqual(asked, ['was', 'now']); assert.deepEqual(m.lines[1], [1, 2]);
});
