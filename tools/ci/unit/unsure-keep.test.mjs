// UNSURE_KEEP (js/unsure-keep.js, off): a note the reader heard under the right name but wrote heard-only is made sure when
// pYIN names it, its own pitch agrees, it has a pick of its own and room around it. It never adds, moves or renames a note.
import test from 'node:test';
import assert from 'node:assert/strict';
import { UNSURE_KEEP, pitchOff, unsureKeep } from '../../../js/unsure-keep.js';
import { applyRestrikeAfter } from '../../../js/ear.js';
import { hfRise } from '../../../js/upload-analyze.js';
import { NOTES } from '../../../js/notes.js';

const SR = 22050, K = UNSURE_KEEP;
function plucks(list) { const end = list.at(-1)[0] + 1, y = new Float32Array(Math.ceil(end * SR)); let z = 7; const rnd = () => ((z = (z * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (const [t, m, g = .3, click = 1] of list) { const f = 440 * 2 ** ((m - 69) / 12), a = Math.round(t * SR); for (let i = 0; i < .5 * SR && a + i < y.length; i++) { let v = 0; for (let h = 1; h <= 8; h++) v += Math.sin(2 * Math.PI * f * h * i / SR) / h; y[a + i] += g * v * Math.exp(-i / SR / .15) * Math.min(1, i / 40) + (click && i < 60 ? g * click * (rnd() - .5) : 0); } }
  return y; }
const M = (k) => NOTES[k].midi, song = [[.5, M('re')], [.8, M('fa')], [1.1, M('fa'), .2], [1.4, M('sol')]], y = plucks(song);
const read = (o = {}) => ({ start: .5, offset: 0, tremolo: [], notes: [[0, 're', 1], [.3, 'fa', 1], [.6, 'fa', 1, 'g'], [.9, 'sol', 1]], witnesses: [{ pyin: 're' }, { pyin: 'fa' }, { pyin: 'fa', sieve: 'la' }, { pyin: 'sol' }], ...o });
const run = (r, s = y) => (unsureKeep(s, r, NOTES, { hfRise }), r.promoteAfter);

test('UNSURE_KEEP is one of the app\'s switches', () => { assert.equal(typeof K.ON, 'boolean'); assert.equal(K.LOW, 48); });
test('pitchOff reads how far the sound sits from a pitch', () => { const s = plucks([[.2, 57.5]]); assert.ok(Math.abs(pitchOff(s, .25, .45, 57.5)) <= .1); assert.ok(Math.abs(pitchOff(s, .25, .45, 57) - .5) <= .1); });
test('a real quick note written unsure is kept, struck again after its own note', () => {
  const r = read(); assert.deepEqual(run(r), [{ t: .6, key: 'fa', gap: K.AFTER }]); assert.equal(r.notes[2][3], 'g', 'the reading itself waits for The Ear');
  applyRestrikeAfter(r, NOTES, true); assert.deepEqual(r.notes.map((n) => [n[0], n[1], n[3]]), [[0, 're', undefined], [.3, 'fa', undefined], [.6, 'fa', 'r'], [.9, 'sol', undefined]]);
});
test('left unsure: pYIN says another note, no pick, no room, a tremolo, a low string, an ornament', () => {
  assert.deepEqual(run(read({ witnesses: [{}, {}, { pyin: 'la', sieve: 'fa' }, {}] })), [], 'the sieve alone is no reason');
  assert.deepEqual(run(read(), plucks(song.map((q, i) => i === 2 ? [...q.slice(0, 2), .0001, 0] : q))), [], 'no pick');
  assert.deepEqual(run(read({ notes: [[0, 're', 1], [.53, 'fa', 1], [.6, 'fa', 1, 'g'], [.9, 'sol', 1]] })), [], 'too near the note before');
  assert.deepEqual(run(read({ tremolo: [{ t0: .5, t1: .8 }] })), [], 'inside a tremolo');
  const low = read(); low.notes[2] = [.6, 'laL', 1, 'g']; low.witnesses[2] = { pyin: 'laL' }; assert.deepEqual(run(low, plucks(song.map((q, i) => i === 2 ? [1.1, M('laL')] : q))), [], 'a low string under the tune');
  const orn = read(); orn.notes[2] = [.6, 'fa', 1, 'g', { kind: 'grace' }]; assert.deepEqual(run(orn), [], 'an ornament mark');
});
test('a wrong name is not kept: the sound sits elsewhere', () => { const r = read(); r.notes[2][1] = 'sol'; r.witnesses[2] = { pyin: 'sol' }; assert.deepEqual(run(r), []); });
test('after The Ear: a sure note already there wins, and the next note loses or gains its struck-again mark', () => {
  const a = read(); run(a); a.notes.splice(3, 0, [.64, 'la', 1]); applyRestrikeAfter(a, NOTES, true); assert.equal(a.notes[2][3], 'g');
  const b = read(); b.notes[1] = [.3, 'sol', 1]; b.notes[3] = [.9, 'sol', 1, 'r']; run(b); applyRestrikeAfter(b, NOTES, true); assert.deepEqual(b.notes.map((n) => n[3]), [undefined, undefined, undefined, undefined], 'fa between two sol: the second sol is no longer struck again');
  const c = read(); c.notes[3] = [.9, 'fa', 1]; run(c); applyRestrikeAfter(c, NOTES, true); assert.equal(c.notes[3][3], 'r');
});

test('a kept note is made sure only at the very end, not inside The Ear Pass', () => {
  const r = { notes: [[0, 're', 1], [0.3, 'fa', 1, 'g'], [0.6, 'sol', 1]], promoteAfter: [{ t: 0.3, key: 'fa', gap: 0.07 }] };
  applyRestrikeAfter(r, NOTES); assert.equal(r.notes[1][3], 'g'); assert.ok(!r.promoteAfter[0].made);
  applyRestrikeAfter(r, NOTES, true); assert.equal(r.notes[1].length, 3); assert.ok(r.promoteAfter[0].made);
});
