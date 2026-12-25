// RHYTHM (step 3): the rhythm from every stroke's time. Built strokes: an عربي cycle (long, long, short, short) and a
// نقازي one (6 even strokes in 2 beats), with a little timing wobble; an empty or short list gives nothing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readRhythm, RHYTHM } from '../../../js/rhythm.js';
const make = (cycle, offs, n, wob = 0.008) => { const out = []; let k = 0; for (let c = 0; c < n; c++) for (const o of offs) out.push(+(c * cycle + o + ((k++ * 37) % 7 - 3) * wob / 3).toFixed(4)); return out; };
test('RHYTHM is on', () => assert.equal(RHYTHM.ON, true));
test('عربي: 4 strokes a cycle, long long short short', () => {
  const r = readRhythm(make(0.74, [0, 0.21, 0.42, 0.58], 40));
  assert.equal(r.name, 'arabi'); assert.ok(Math.abs(r.cycle - 0.74) < 0.03, String(r.cycle));
});
test('near-even strokes whose cycle does not hold: not sure, never a sure wrong name', () => {
  const r = readRhythm(make(1.06, [0, 0.165, 0.36, 0.53, 0.695, 0.89], 30));
  assert.equal(r.sure, false); assert.equal(r.name, null);
});
test('too few strokes: no rhythm', () => assert.equal(readRhythm([0, 0.2, 0.4]), null));
/* RHYTHM_2: built strokes whose rhythm is known. db: the strokes' levels, low: which of them are on the low string */
const { readRhythm2, RHYTHM_2, rhythmSaid } = await import('../../../js/rhythm.js');
const built = (P, gaps, { db = [], low = [], rounds = 50 } = {}) => {
  const sum = gaps.reduce((a, b) => a + b, 0), strokes = [], notes = [], levels = []; let t = 0.1, k = 0;
  for (let r = 0; r < rounds; r++) gaps.forEach((g, i) => { const at = +(t + (((k * 37) % 7) - 3) * 0.003).toFixed(4); strokes.push(at); notes.push([at, low[i] ? 'laL' : 'la']); levels.push(-20 + (db[i] || 0) + (((k++ * 11) % 5) - 2) * 0.5); t += (P * g) / sum; });
  return readRhythm2(strokes, { notes, levels, MAQSUM2: true });
};
test('RHYTHM_2 عربي: 29, 29, 21, 21 % of the round and a soft up stroke, whatever stroke it starts on', () => {
  for (const [gaps, db] of [[[29, 29, 21, 21], [0, 1, -1, -5]], [[22, 20, 29, 29], [0, -4, 2, 3]], [[30, 20, 20, 30], [0, 0, -3, 2]], [[22, 20, 29, 29], [0, -4, 0, -3.7]]]) for (const P of [0.74, 0.95, 1.1]) assert.equal(built(P, gaps, { db }).name, 'arabi', gaps.join() + ' ' + P);
});
test('RHYTHM_2 the same round without the soft stroke (it may be جورجينا): four strokes, no name', () => {
  for (const db of [[], [3, -1, 2, -1], [5, 0, 0, 0]]) { const r = built(0.95, [3, 2, 2, 3], { db }); assert.equal(r.name, null); assert.equal(r.risha, 'four'); }
});
test('RHYTHM_2 three strokes a beat, even strokes and a tremolo in the round are described, never named', () => {
  for (const [P, gaps, risha] of [[0.5, [4, 3, 3], 'three'], [0.8, [1, 1, 1, 1], 'even'], [0.95, [1, 1, 1, 1, 3, 3], 'five']]) { const r = built(P, gaps, { db: [0, -2, 0, -3] }); assert.equal(r.name, null); assert.equal(r.risha, risha); }
});
test('RHYTHM_2 مقسوم needs its two low strokes; the same gaps with others low get no name', () => {
  assert.equal(RHYTHM_2.MAQSUM2, false);
  assert.equal(built(1.6, [1, 2, 1, 2, 2], { low: [1, 0, 0, 1, 0], rounds: 30 }).name, 'maqsum');
  for (const low of [[], [1, 1, 0, 1, 0], [1, 0, 1, 1, 0]]) assert.equal(built(1.6, [1, 2, 1, 2, 2], { low, rounds: 30 }).name, null);
});
test('rhythmSaid: a name only when sure; with the switch off, the words of before', () => {
  const was = RHYTHM_2.ON, old = { sure: true, name: 'naqqazi', words: 'نقازي' };
  try {
    RHYTHM_2.ON = false;
    assert.equal(rhythmSaid({ rhythm: old, rhythm2: { v: 2, sure: true, name: 'arabi', words: 'عربي' } }), 'إيقاع نقازي');
    assert.equal(rhythmSaid({ rhythm: { ...old, sure: false } }), ''); assert.equal(rhythmSaid({}), '');
    RHYTHM_2.ON = true;
    assert.equal(rhythmSaid({ rhythm: old }), '');
    assert.equal(rhythmSaid({ rhythm: old, rhythm2: { v: 2, sure: true, name: null, risha: 'three' } }), '3 strokes a beat');
    assert.match(rhythmSaid({ rhythm2: { v: 2, sure: true, name: 'arabi', words: 'عربي' } }), /^Rhythm: عربي \(/);   /* an English word first keeps it after the maqam's Arabic note */
    assert.equal(rhythmSaid({ rhythm2: { v: 2, sure: true, name: null, risha: 'even', cycle: 0.194 } }), 'Even strokes, about 5 a second');
    assert.equal(rhythmSaid({ rhythm2: { v: 2, sure: false, name: null } }), '');
  } finally { RHYTHM_2.ON = was; }
});
