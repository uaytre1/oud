// PASS_SEEN (2026-12-25): a quick note that was not heard gets no tick and is named in the result (js/lesson-plan.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { PASS_SEEN, passWords } from '../../../js/lesson-plan.js';
test('on in the app', () => assert.equal(PASS_SEEN, true));
test('one and two notes', () => { assert.deepEqual(passWords(['دو'], 4, 5, 'notes'), { head: '4 of 5 notes heard', sub: 'دو not heard · it is quick' }); assert.equal(passWords(['دو', 'ري'], 3, 5, 'notes').sub, 'دو · ري not heard · they are quick'); });
