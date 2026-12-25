// MIXED_TONE (2026-12-25): a pluck first heard as a mix and then as the asked note gets no red mark (js/lesson-plan.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { MIXED_TONE, settledRight } from '../../../js/lesson-plan.js';
const fits = (m) => [60, 48].some((x) => Math.abs(m - x) < 0.6), bad = { t: 2.408, midi: 53.97 };
test('on in the app', () => assert.equal(MIXED_TONE, true));
test('the reviewer\'s case', () => assert.equal(settledRight(bad, { t: 2.585, midi: 47.98 }, fits), true));
test('another note, or too late: the red mark stays', () => { assert.equal(settledRight(bad, { t: 2.585, midi: 52 }, fits), false); assert.equal(settledRight(bad, { t: 2.7, midi: 60 }, fits), false); assert.equal(settledRight(bad, { t: 2.3, midi: 60 }, fits), false); });
