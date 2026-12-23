// js/trem-true.js TREM_TRUE: a tremolo chip needs its picks in the sound. The sound here is made: plucks (a burst, then a tone
// that dies out by itself: one cut off while it still sounds clicks there, and the counter rightly hears a pick).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { picksHeard, tremTrue, tremTrim } from '../../../js/trem-true.js';

const SR = 22050;
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
function sound(len, picks, noise = 0.0002) {
  const y = new Float32Array(Math.round(len * SR)); for (let i = 0; i < y.length; i++) y[i] = noise * rnd();
  for (const [t, a] of picks) { const s = Math.round(t * SR); for (let i = 0; i < 2.5 * SR && s + i < y.length; i++) { const x = i / SR; y[s + i] += a * (Math.exp(-x / 0.006) * rnd() + 0.5 * Math.exp(-x / 0.25) * Math.sin(2 * Math.PI * 220 * x)); } }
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

// TREM_TRIM: a tremolo of one note is one unbroken run
const pc = (k) => ({ la: 9, si: 10, sol: 7, reH: 2 })[k], run = (from, n, step = 0.07) => Array.from({ length: n }, (_, i) => +(from + i * step).toFixed(3));
const span = (times, key = 'la') => ({ t0: times[0], t1: times.at(-1) + 0.02, key, rate: 14, count: times.length, start: times[0], times, gains: times.map((_, i) => 1 + i / 100) });
test('single notes and a hole in front of a tremolo are cut off, the run stays', () => {
  const r = { notes: [[1, 'la'], [1.23, 'la'], [1.8, 'la']], tremolo: [span([1, 1.23, 1.32, ...run(1.8, 6)])] }, before = JSON.stringify(r.notes), c = tremTrim(r, pc), sp = r.tremolo[0];
  assert.deepEqual([c[0].strokes, c[0].left, sp.count, sp.times[0], sp.gains.length], [9, 6, 6, 1.8, 6]); assert.equal(JSON.stringify(r.notes), before);
});
test('a tremolo does not run under other sure notes; an unsure one does not cut it', () => {
  const r = { notes: [[1, 'reH'], [1.15, 'reH'], [1.4, 'la'], [1.6, 'sol', 1, 'g'], [1.8, 'la']], tremolo: [span(run(0.98, 14))] }; tremTrim(r, pc);
  assert.ok(Math.abs(r.tremolo[0].times[0] - 1.4) < 0.04); assert.equal(r.tremolo[0].times.at(-1), run(0.98, 14).at(-1));
});
test('pieces under four strokes are no tremolo; an even run and a flow span stay as they are', () => {
  const a = { notes: [[1, 'la'], [1.5, 'la']], tremolo: [span([1, 1.07, 1.5, 1.57])] }; tremTrim(a, pc); assert.equal(a.tremolo[0].cut, true);
  const T = [span(run(1, 12)), { ...span([1, 1.9, 2.8]), from: 'flow' }], b = { notes: [[1, 'la'], [1.4, 'la']], tremolo: T }, was = JSON.stringify(T); assert.deepEqual(tremTrim(b, pc), []); assert.equal(JSON.stringify(T), was);
});
test('a trimmed tremolo with a hole in the sound loses its way; one played through keeps it', () => {
  const claim = () => ({ start: 0, notes, tremolo: [{ ...span(run(3, 12, 0.1)), rate: 10, way: { mode: 'times' }, trimmed: true }] }), around = AROUND.map((t) => [t, 0.5]);
  const a = claim(), d = tremTrue(a, sound(7.5, [...around, ...run(3, 12, 0.1).filter((t) => t < 3.35 || t > 3.75).map((t) => [t, 0.3])])); assert.equal(a.tremolo[0].way, undefined); assert.ok(d[0].hole > 2.5);
  const b = claim(); assert.deepEqual(tremTrue(b, sound(7.5, [...around, ...run(3, 12, 0.1).map((t) => [t, 0.3])])), []); assert.ok(b.tremolo[0].way);
});
