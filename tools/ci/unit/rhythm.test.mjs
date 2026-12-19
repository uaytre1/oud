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
