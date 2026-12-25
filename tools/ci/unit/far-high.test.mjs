// FAR_HIGH (2026-12-25): a string 330 to 400 cents too high is not told to tighten under the name of its neighbour that was in tune (js/tuner.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { FAR_HIGH, farHigh } from '../../../js/tuner.js';
const S = [60, 55, 50, 45, 43, 41].map((midi, k) => ({ n: k + 1, midi })), by = (n) => S.find((s) => s.n === n), ns = (n, c, ticks) => farHigh(S, by(n), c, (k) => ticks.includes(k)).map((x) => x.n);
test('on in the app', () => assert.equal(FAR_HIGH, true));
test('string 4 at +330 to +400 sounds like string 3, which had its tick, low', () => { for (const c of [-170, -150, -120, -100]) assert.deepEqual(ns(3, c, [1, 2, 3, 5, 6]), [4], String(c)); });
test('the usual tuning keeps its order: the string named has no tick yet, or the one below has one, or it is only a little low', () => { assert.deepEqual(ns(3, -150, [4, 5, 6]), []); assert.deepEqual(ns(3, -150, [3, 4, 5, 6]), []); assert.deepEqual(ns(3, -60, [1, 2, 3, 5, 6]), []); });
