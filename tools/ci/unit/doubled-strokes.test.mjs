import test from 'node:test';
import assert from 'node:assert/strict';
import { DOUBLED, doubledStrokes } from '../../../js/doubled-strokes.js';

// A made recording at 22050 Hz: sharp plucks of a 196 Hz tone that die away fast, with a little steady hiss.
const SR = 22050;
function plucks(times, len = 3.5) {
  const y = new Float32Array(Math.round(len * SR));
  let seed = 7;
  for (let i = 0; i < y.length; i++) { seed = (seed * 1103515245 + 12345) % 2147483648; y[i] = (seed / 2147483648 - 0.5) * 1e-4; }
  for (const t of times) {
    const s0 = Math.round(t * SR);
    for (let i = 0; s0 + i < y.length && i < 0.6 * SR; i++) {
      const u = i / SR, env = Math.exp(-u / 0.03);
      y[s0 + i] += 0.5 * env * (Math.sin(2 * Math.PI * 196 * u) + 0.5 * Math.sin(2 * Math.PI * 392 * u) + 0.3 * Math.sin(2 * Math.PI * 784 * u) + 0.2 * Math.sin(2 * Math.PI * 1568 * u));
    }
  }
  return y;
}
const ten = Array.from({ length: 10 }, (_, i) => 0.5 + i * 0.2);       // 10 plucks, 0.2 s apart
const nineteen = Array.from({ length: 19 }, (_, i) => 0.5 + i * 0.1);  // the same span counted at 0.1 s: 19 strokes
const span = () => ({ t0: 0.5, t1: 2.3, key: 'sol', rate: 10, count: 19, times: nineteen.slice() });
const written = ten.map((t) => [t, 55, 0.2, 'n']);                      // the notes written: one per real pluck

// The rule is OFF in the app since build 908 (a held-out true tremolo was dropped); the measure itself is tested switched on.
test('the rule is off in the app', () => {
  assert.equal(DOUBLED.ON, false);
});
const on = (f) => { DOUBLED.ON = true; try { return f(); } finally { DOUBLED.ON = false; } };
test('10 plucks read as a 19-stroke tremolo: the span is dropped, the notes stay', () => {
  const res = { start: 0, notes: written.map((n) => n.slice()), tremolo: [span()] };
  const out = on(() => doubledStrokes(plucks(ten), res));
  assert.equal(out.length, 1, 'the doubled span is found');
  assert.equal(out[0].span, res.tremolo[0]);
  assert.ok(out[0].e.times >= DOUBLED.TIMES && out[0].e.quiet <= DOUBLED.QUIET, JSON.stringify(out[0].e));
  assert.deepEqual(res.notes, written, 'notes never change');
});
test('a true 19-stroke tremolo with the same notes written stays', () => {
  const res = { start: 0, notes: written.map((n) => n.slice()), tremolo: [span()] };
  assert.deepEqual(on(() => doubledStrokes(plucks(nineteen), res)), []);
});
test('off means as before', () => {
  assert.deepEqual(doubledStrokes(plucks(ten), { start: 0, notes: written, tremolo: [span()] }), []);
});
