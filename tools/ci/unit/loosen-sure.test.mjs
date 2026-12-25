// LOOSEN_SURE (2026-12-25): a string too low is not called the next one, too high, without a question (js/tuner.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { LOOSEN_SURE, lowLikes } from '../../../js/tuner.js';
const S = [60, 55, 50, 45, 43, 41].map((midi, k) => ({ n: k + 1, midi })), by = (n) => S.find((s) => s.n === n), ns = (n, c, t) => lowLikes(S, by(n), c, t).map((x) => x.n);
test('on in the app', () => assert.equal(LOOSEN_SURE, true));
test('صول 100 high is لا 100 low: asked', () => { assert.deepEqual(ns(5, 100), [4]); assert.deepEqual(ns(6, 100), [5]); assert.deepEqual(ns(6, 60), [5]); });
test('no question: a little high, far from the next string, a ticked string, too low', () => { assert.deepEqual(ns(5, 40), []); assert.deepEqual(ns(3, 100), []); assert.deepEqual(ns(5, 100, (n) => n === 4), []); assert.deepEqual(ns(5, -100), []); });
