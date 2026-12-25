// CALM_NAME (2026-12-25): a sound that has not settled gets no string's name (js/tuner.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { CALM_NAME, nameless } from '../../../js/tuner.js';
const v = (x) => ({ mode: 'live', string: { n: 5 }, settled: null, prev: null, stale: false, locked: null, age: 0.1, ...x });
test('on in the app', () => assert.equal(CALM_NAME, true));
test('a flash of talk or a knock has no name, neither while it sounds nor after', () => { assert.equal(nameless(v()), true); assert.equal(nameless(v({ mode: 'hold', age: 2 })), true); });
test('a string keeps its name: settled, read before, tapped, or long enough on one string', () => { for (const x of [{ settled: 3 }, { prev: -20, cents: -25 }, { locked: 5 }, { age: 0.5 }, { stale: true }]) assert.equal(nameless(v(x)), false, JSON.stringify(x)); });
test('nothing heard: nothing to hide', () => assert.equal(nameless(v({ mode: 'wait', string: null })), false));
test('CALM_OLD: an old reading stands in only for a sound that lies near it', () => { assert.equal(nameless(v({ prev: -158, cents: 60 })), true); assert.equal(nameless(v({ prev: -158, cents: -150 })), false); assert.equal(nameless(v({ prev: -20, cents: null })), true); });
