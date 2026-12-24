// LESSON_VIEW (js/lesson-view.js): the short place and the size of the Moves list.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VIEWS, placeParts, readPlace, rowsFor } from '../../../js/lesson-view.js';

test('Standard comes first and is the default', () => assert.deepEqual(Object.keys(VIEWS), ['standard', 'focus', 'moves']));
test('a place in two parts, and the same read from a chip', () => {
  assert.deepEqual(placeParts({ string: 2, finger: 1 }), ['S2', 'F1']); assert.deepEqual(placeParts({ string: 3, finger: 0 }), ['S3', 'open']);
  assert.deepEqual(placeParts({ string: 1, finger: 4, high: true }), ['S1', 'high']); assert.deepEqual(placeParts({ string: 5, finger: 0, under: true }), ['S5', 'low']);
  assert.equal(placeParts(null), null); assert.equal(placeParts({}), null);
  assert.deepEqual(readPlace('S3·F2'), ['S3', 'F2']); assert.deepEqual(readPlace('S1 · open ?'), ['S1', 'open']); assert.equal(readPlace(''), null); assert.equal(readPlace(undefined), null);
});
test('the list has three to seven rows and never more than the line', () => {
  assert.equal(rowsFor(844, 20), 6); assert.equal(rowsFor(1180, 20), 7); assert.equal(rowsFor(568, 20), 3); assert.equal(rowsFor(844, 2), 2); assert.equal(rowsFor(844, 0), 1);
});
