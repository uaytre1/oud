// ROUND_COUNT (2026-12-25): the loop's line after a clean round says how many notes were right (js/lesson-plan.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROUND_COUNT, roundLine } from '../../../js/lesson-plan.js';
test('on in the app', () => assert.equal(ROUND_COUNT, true));
test('the count stands before the next speed', () => { assert.equal(roundLine(true, 7, 7, '60%'), 'Clean! 7 of 7 · Faster: 60%'); assert.equal(roundLine(false, 6, 7, '60%'), 'Good! 6 of 7 · Faster: 60%'); });
test('a line without counted notes says no count', () => assert.equal(roundLine(true, 0, 0, '60%'), 'Clean! Faster: 60%'));
