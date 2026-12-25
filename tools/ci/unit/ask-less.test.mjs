// ASK_LESS and TUNE_NEW (2026-12-25): what is on in the app (js/tuner.js); the words themselves are proved on the page (records of build 973)
import test from 'node:test';
import assert from 'node:assert/strict';
import { ASK_LESS, ASK_FROM, TUNE_NEW, OudMemory } from '../../../js/tuner.js';
const S = [60, 55, 50, 45, 43, 41].map((midi, k) => ({ n: k + 1, midi }));
test('on: one pluck one string, the whole oud, no question under 50 cents; the guide does not go on by itself', () => { assert.deepEqual(TUNE_NEW, { PLUCK: true, WHOLE: true, LEAD: false }); assert.equal(ASK_LESS, true); assert.equal(ASK_FROM, 50); });
test('an oud three half steps low: after two strings the third is known', () => { const m = new OudMemory(S); for (const [n, p] of [[6, 38], [5, 40]]) { m.start(p, 0, n); m.settle(p); m.tell(n); } m.start(42, 0, 0); assert.equal(m.weigh(42).n, 4); });
