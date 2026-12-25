// FIRST_BOTH (2026-12-25): the first pluck, far off, names both strings it can be (js/tuner.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { FIRST_BOTH, bothWays } from '../../../js/tuner.js';
const S = [60, 55, 50, 45, 43, 41].map((midi, k) => ({ n: k + 1, midi })), by = (n) => S.find((s) => s.n === n);
test('on in the app', () => assert.equal(FIRST_BOTH, true));
test('string 5 a half step too high sounds like string 4 a half step low, string 6 like string 5', () => { assert.ok(bothWays(S, by(4), -101).includes(5)); assert.ok(bothWays(S, by(5), -98).includes(6)); });
test('string 4 a half step low can be heard as string 5 a half step high', () => assert.ok(bothWays(S, by(5), 100).includes(4)));
test('only one string can be meant: none named', () => { assert.deepEqual(bothWays(S, by(6), -100), []); assert.deepEqual(bothWays(S, by(1), 100), []); });
