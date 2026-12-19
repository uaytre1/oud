// UNSURE_WITNESS (js/unsure-witness.js, off): a heard-only note is made sure only when the reader's sieve AND a second witness
// on the note's own sound (pYIN octave, nearer the note than any other note the reading writes) agree; never in a voice or
// noisy scene; made after The Ear by js/ear.js applyRestrikeAfter. It never adds, moves or renames a note.
import test from 'node:test';
import assert from 'node:assert/strict';
import { UNSURE_WITNESS, confirms, unsureWitness } from '../../../js/unsure-witness.js';
import { applyRestrikeAfter } from '../../../js/ear.js';
import { _debug } from '../../../js/upload-analyze.js';
import { NOTES } from '../../../js/notes.js';

test('UNSURE_WITNESS is off', () => { assert.equal(UNSURE_WITNESS.ON, false); assert.equal(UNSURE_WITNESS.OTHER, false); });

test('the witness confirms only the written pitch, in its octave, nearer it than a neighbour', () => {
  const own = [51.3, 52, 53, 55];
  assert.equal(confirms({ praw: 53.1 }, 53, own), true, 'pYIN names fa');
  assert.equal(confirms({ praw: 41.0 }, 53, own), false, 'an octave off: no');
  assert.equal(confirms({ praw: 51.8 }, 51.3, own), false, 'nearer miN than the written mi: no (MARGIN)');
  assert.equal(confirms({ praw: 51.5 }, 51.3, own), true, 'nearer mi');
  assert.equal(confirms({ praw: null }, 53, own), false, 'no pitch: no');
  assert.equal(confirms({ praw: 53.0, dacf: 60.0 }, 53, own, { ...UNSURE_WITNESS, THREE: true }), false, 'THREE: Diff-ACF names another class');
  assert.equal(confirms({ praw: 53.0, dacf: 65.1 }, 53, own, { ...UNSURE_WITNESS, THREE: true }), true, 'THREE: Diff-ACF names the class (any octave)');
});

const SR = 22050;
function strokes(list) {   // plucked tones with a click: [t, midi, gain]
  const end = list[list.length - 1][0] + 1, y = new Float32Array(Math.ceil(end * SR)); let z = 7; const rnd = () => ((z = (z * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (const [t, m, g] of list) {
    const f = 440 * 2 ** ((m - 69) / 12), i0 = Math.round(t * SR);
    for (let i = 0; i < 0.6 * SR && i0 + i < y.length; i++) { let v = 0; for (let h = 1; h <= 8; h++) v += Math.sin(2 * Math.PI * f * h * i / SR) / h; y[i0 + i] += g * v * Math.exp(-i / SR / 0.25) + (i < 40 ? g * 0.5 * (rnd() - 0.5) : 0); }
  }
  return y;
}
const keyOf = (m) => Object.keys(NOTES).find((q) => NOTES[q].midi === m);

test('confirmed heard-only notes are made sure after The Ear; nothing else changes', () => {
  const play = [[0.3, 57, 0.4], [0.6, 59, 0.4], [0.9, 60, 0.4], [1.2, 57, 0.4], [1.5, 59, 0.4]];
  const y = strokes(play), k = play.map(([, m]) => keyOf(m));
  const res = { start: 0, offset: 0, scene: { clean: true }, restrikeAfter: [],
    notes: play.map(([t], i) => (i === 2 || i === 4 ? [t, k[i], 1, 'g'] : [t, k[i], 1])),
    witnesses: k.map((key, i) => (i === 4 ? { sieve: keyOf(62), pyin: null, rise: 1 } : { sieve: key, pyin: i === 2 ? null : key, rise: i === 2 ? 1 : 9 })) };
  const before = JSON.stringify(res.notes.map((n) => n.slice(0, 3)));
  unsureWitness(y, res, NOTES, { rfft: _debug.rfft });
  assert.deepEqual(res.promoteAfter, [{ t: 0.9, key: k[2] }], 'the note the sieve named and the sound confirms; not the one the sieve named otherwise');
  applyRestrikeAfter(res, NOTES);
  assert.equal(res.notes[2].length, 3, 'made sure');
  assert.equal(res.notes[4][3], 'g', 'still heard-only');
  assert.equal(JSON.stringify(res.notes.map((n) => n.slice(0, 3))), before, 'no note added, moved or renamed');
});

test('never in a voice or noisy scene', () => {
  const y = strokes([[0.3, 57, 0.4], [0.6, 60, 0.4]]);
  for (const scene of [{ speech: true }, { noisy: true }]) {
    const res = { start: 0, offset: 0, scene, notes: [[0.3, keyOf(57), 1], [0.6, keyOf(60), 1, 'g']], witnesses: [{ sieve: keyOf(57), pyin: keyOf(57), rise: 9 }, { sieve: keyOf(60), pyin: null, rise: 1 }] };
    assert.equal(unsureWitness(y, res, NOTES, { rfft: _debug.rfft }), 0);
  }
});
