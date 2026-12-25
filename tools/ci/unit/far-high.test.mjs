// FAR_HIGH (2026-12-25): a ticked string 330 to 400 cents too high is not told to tighten under its neighbour's name (js/tuner.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { FAR_HIGH, farHigh } from '../../../js/tuner.js';
const S = [60, 55, 50, 45, 43, 41].map((midi, k) => ({ n: k + 1, midi })), by = (n) => S.find((s) => s.n === n), ns = (n, c, t = () => true) => farHigh(S, by(n), c, t).map((x) => x.n);
test('on in the app', () => assert.equal(FAR_HIGH, true));
test('string 4 at +330 to +400 sounds like string 3 low: found, when it has its tick', () => { for (const c of [-170, -150, -120, -100]) assert.deepEqual(ns(3, c), [4], String(c)); assert.deepEqual(ns(3, -120, () => false), []); });
test('a string a little low keeps its order', () => { assert.deepEqual(ns(3, -60), []); assert.deepEqual(ns(2, -40), []); assert.deepEqual(ns(3, 100), []); });
