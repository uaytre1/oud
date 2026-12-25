// TIGHTEN_SURE (2026-12-25): no "Tighten" to a string that may be right or too high (js/tuner.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { TIGHTEN_SURE, octBlame, lookAlikes, LIKE_MAX } from '../../../js/tuner.js';
const S = [60, 55, 50, 45, 43, 41].map((midi, k) => ({ n: k + 1, midi })), by = (n) => S.find((s) => s.n === n);
test('on in the app', () => assert.equal(TIGHTEN_SURE, true));
test('octave check: the string further from its own note is named', () => {
  assert.deepEqual(octBlame(50, 0), { low: true, cents: 50 }); assert.deepEqual(octBlame(-50, 0), { low: true, cents: -50 }); assert.deepEqual(octBlame(0, -30), { low: false, cents: -30 }); });
test('octave check: whatever the two strings do, "tighten" (cents under 0) is only said to one that is low', () => {
  for (let l = -70; l <= 70; l += 5) for (let h = -70; h <= 70; h += 5) { const b = octBlame(l, h); if (b.cents < 0) assert.ok((b.low ? l : h) < 0, `${l} ${h}`); if (b.cents > 0) assert.ok((b.low ? l : h) > 0, `${l} ${h}`); } });
test('a string exactly 300 too high is among the ones it may be', () => {
  assert.equal(LIKE_MAX, 315); assert.deepEqual(lookAlikes(S, by(3), -200).map((x) => x.n), [4]); assert.deepEqual(lookAlikes(S, by(2), -200).map((x) => x.n), [3]); });
