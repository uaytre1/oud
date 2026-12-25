// CALM_DIP (2026-12-25): a short small dip of a ringing string that was in tune is no "Tighten" (js/tuner.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { CALM_DIP, Calm } from '../../../js/tuner.js';
const run = (pts, at = 0, n = 4) => { const c = new Calm(); return pts.map(([t, v]) => c.see(v, t, at, n)); };
test('on in the app', () => assert.equal(CALM_DIP, true));
test('in tune, 0.4 s of 8 cents low, in tune: stays in tune', () => assert.deepEqual(run([[.3, 0], [2.7, -8], [3.1, -7], [3.2, -1]]), [0, 0, 0, -1]));
test('a dip that lasts is told', () => assert.deepEqual(run([[.3, 1], [1, -6], [1.5, -6], [1.7, -6], [1.8, -6]]), [1, 1, 1, -6, -6]));
test('a peg that is turned is followed at once', () => assert.deepEqual(run([[.3, 0], [.5, -12], [.6, -8]]), [0, -12, -8]));
test('a string that was not in tune in this pluck gets its word; a new pluck begins afresh', () => { assert.deepEqual(run([[.3, -6], [.6, -8]]), [-6, -8]); const c = new Calm(); c.see(0, 1, 1, 4); assert.equal(c.see(-6, 3, 2, 4), -6); assert.equal(c.see(0, 4, 2, 4), 0); assert.equal(c.see(-6, 4.1, 2, 5), -6); });
test('nothing read stays nothing', () => assert.deepEqual(run([[.1, null], [.3, 0], [.4, null]]), [null, 0, null]));
