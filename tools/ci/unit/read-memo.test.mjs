// READ_MEMO (js/upload-analyze.js): the reader gives a result it already computed instead of computing it again.
// Proof that it changes no number: tools/lab/exam/same_reading.mjs READ_MEMO <recordings> (11 of 11 the same, 2026-12-18).
import test from 'node:test';
import assert from 'node:assert/strict';
import { READ_MEMO } from '../../../js/upload-analyze.js';

test('the switch is on and can be turned off', () => {
  assert.equal(READ_MEMO.ON, true);
  READ_MEMO.ON = false; assert.equal(READ_MEMO.ON, false); READ_MEMO.ON = true;
});
