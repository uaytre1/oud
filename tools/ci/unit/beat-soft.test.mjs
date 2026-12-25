// BEAT_SOFT (2026-12-25): a soft pluck exactly on the beat counts, a tick that wakes a ringing string does not (js/lesson-plan.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { BEAT_SOFT, softOnBeat } from '../../../js/lesson-plan.js';
const n = (t, midi, plucked = true) => ({ t, midi, plucked });
test('on in the app', () => assert.equal(BEAT_SOFT, true));
test('the first note, or a new tone, counts', () => { assert.equal(softOnBeat(n(5, 55)), true); assert.equal(softOnBeat(n(5, 55), [n(4.4, 57), n(4.8, 58)]), true); });
test('the same tone, its octave or its twelfth still ringing does not', () => { for (const m of [55, 55.4, 43, 67, 36, 74]) assert.equal(softOnBeat(n(5, 55), [n(3.5, m)]), false, String(m)); });
test('long ago is no ringing any more', () => assert.equal(softOnBeat(n(9, 55), [n(5, 55)]), true));
test('a knock or a voice never', () => { assert.equal(softOnBeat(n(5, 55, false)), false); assert.equal(softOnBeat({ t: 5, midi: 55 }), false); });
