// js/trem-true.js TREM_TRUE: a tremolo chip needs its picks in the sound. The sound here is made: plucks (a burst, then a dying tone).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { picksHeard, tremTrue } from '../../../js/trem-true.js';

const SR = 22050;
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
function sound(len, picks, noise = 0.0002) {
  const y = new Float32Array(Math.round(len * SR)); for (let i = 0; i < y.length; i++) y[i] = noise * rnd();
  for (const [t, a] of picks) { const s = Math.round(t * SR); for (let i = 0; i < 0.5 * SR && s + i < y.length; i++) { const x = i / SR; y[s + i] += a * (Math.exp(-x / 0.006) * rnd() + 0.5 * Math.exp(-x / 0.25) * Math.sin(2 * Math.PI * 220 * x)); } }
  return y;
}
const AROUND = [0.7, 1.2, 1.7, 2.2, 4.8, 5.3, 5.8, 6.3], notes = [...AROUND, 3, 3.4].map((t) => [t, 'la', 1]);
const song = (count) => ({ start: 0, notes, tremolo: [{ t0: 3, t1: 4.1, key: 'la', count, rate: (count - 1) / 1.1, way: { mode: 'grid' }, wayRating: 60 }] });
const roll = (n) => Array.from({ length: n }, (_, i) => [3 + 1.1 * i / (n - 1), 0.3]);

test('every pick of a real tremolo is heard', () => {
  const y = sound(7.5, [...AROUND.map((t) => [t, 0.5]), ...roll(14)]);
  assert.ok(Math.abs(picksHeard(y, 3, 4.1).length - 14) <= 1);
});
test('a real tremolo keeps its way', () => {
  const r = song(14), y = sound(7.5, [...AROUND.map((t) => [t, 0.5]), ...roll(14)]);
  assert.deepEqual(tremTrue(r, y), []); assert.ok(r.tremolo[0].way);
});
test('three picks are not a tremolo of 17: the way goes, the notes stay', () => {
  const r = song(17), before = JSON.stringify(r.notes), y = sound(7.5, [...AROUND.map((t) => [t, 0.5]), [3, 0.4], [3.4, 0.4], [3.9, 0.4]]), d = tremTrue(r, y);
  assert.equal(d.length, 1); assert.equal(d[0].out, true); assert.equal(r.tremolo[0].way, undefined); assert.equal(r.tremolo.length, 1); assert.equal(JSON.stringify(r.notes), before);
});
test('where the ordinary notes are not heard either, nothing is taken back', () => {
  const r = song(17), y = sound(7.5, [[3, 0.4], [3.4, 0.4], [3.9, 0.4]]), d = tremTrue(r, y);
  assert.equal(d[0].out, false); assert.ok(r.tremolo[0].way);
});
test('a span without a way is left alone', () => { const r = song(17); delete r.tremolo[0].way; assert.deepEqual(tremTrue(r, sound(7.5, [])), []); });
