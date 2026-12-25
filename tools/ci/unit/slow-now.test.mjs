// SLOW_NOW (2026-12-25): a string that is being turned up and is nearly there hears "Slowly", not "Tighten" (js/tuner.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { SLOW_NOW, nearlyThere } from '../../../js/tuner.js';
test('on in the app', () => assert.equal(SLOW_NOW, true));
test('rising and nearly there, or already over', () => { assert.equal(nearlyThere(-14, [-11, -10, -9]), true); assert.equal(nearlyThere(-5, [2, 4, 6]), true); });
test('a string that stands still keeps its order', () => { for (const c of [-40, -12, -6]) assert.equal(nearlyThere(c, [c + 1, c, c - 1]), false, String(c)); });
test('rising but far away: go on', () => assert.equal(nearlyThere(-60, [-50, -48, -46]), false));
test('falling, high, or too few readings', () => { assert.equal(nearlyThere(-8, [-10, -12, -14]), false); assert.equal(nearlyThere(5, [9, 10, 11]), false); assert.equal(nearlyThere(-8, [1]), false); });
