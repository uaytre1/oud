// REPEAT_FLAG (js/repeat-flag.js): 'r' = the same sure note struck again, said by the finished notes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { REPEAT_FLAG, markRepeats } from '../../../js/repeat-flag.js';
import { finishReading } from '../../../js/my-songs.js';
import { NOTES } from '../../../js/notes.js';

// the reader wrote re re(again) fa sol; a later step names the first re do, and a missed sol is written after The Ear
const reading = () => ({ start: 1, offset: 0, levels: [0, 0, 0, 0], witnesses: [{}, {}, {}, {}], tremolo: [], suggestions: [],
  notes: [[0, 're', 1], [0.4, 're', 1, 'r'], [0.8, 'fa', 1], [1.2, 'sol', 1]], melAfter: [{ t: 0, from: 're', to: 'do' }], restrikeAfter: [{ t: 1.6, key: 'sol' }, { t: 2.0, key: 're' }] });
const marks = (r) => r.notes.map((n) => n[1] + (n[3] ? ':' + n[3] : '')).join(' ');
const run = async (on) => { const was = REPEAT_FLAG.ON; REPEAT_FLAG.ON = on; try { const r = reading(); assert.equal(await finishReading(r, new Float32Array(100), NOTES), true); return r; } finally { REPEAT_FLAG.ON = was; } };

test('off: exactly as before, a mark left from an older name', async () => { const r = await run(false); assert.equal(marks(r), 'do re:r fa sol sol:r re:r'); assert.equal('repeatFlag' in r, false); });
test('on: a note after another note is no repeat', async () => { const r = await run(true); assert.equal(marks(r), 'do re fa sol sol:r re'); assert.deepEqual(r.notes.map((n) => n[0]), [0, 0.4, 0.8, 1.2, 1.6, 2]); });
test('a real repeat gets its mark; heard-only notes and ornaments keep their field', () => {
  const orn = { kind: 'grace', midi: 55, len: 0.05, way: 'own' }, N = [[0, 're', 1], [0.2, 'fa', 1, 'g'], [0.4, 're', 1], [0.6, 're', 1, '', orn], [0.8, 'fa', 1, 'r', orn]];
  assert.deepEqual(markRepeats(N), { set: 1, cleared: 1 });
  assert.deepEqual(N, [[0, 're', 1], [0.2, 'fa', 1, 'g'], [0.4, 're', 1, 'r'], [0.6, 're', 1, '', orn], [0.8, 'fa', 1, '', orn]]);
  assert.deepEqual(markRepeats([]), { set: 0, cleared: 0 }); assert.deepEqual(markRepeats(null), { set: 0, cleared: 0 });
});
test('the first note of a line is a note of its own, as in the built-in songs', () => {
  const N = [[0, 're', 1], [0.4, 're', 1], [0.8, 're', 2, 'r'], [1.2, 're', 2]];
  assert.deepEqual(markRepeats(N), { set: 2, cleared: 1 });
  assert.deepEqual(N.map((n) => n[3] || ''), ['', 'r', '', 'r']);
});
test('it ships on', () => assert.equal(REPEAT_FLAG.ON, true));
