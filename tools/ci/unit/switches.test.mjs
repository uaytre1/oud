import test from 'node:test';
import assert from 'node:assert/strict';
import { readSwitches, difference, allSwitches } from '../switches.mjs';

test('switches are read from one line, several lines, a group and a plain constant', () => {
  const s = readSwitches(`export const A_ONE = { ON: false, K: 0.5, SURE: true };   // ON: true was tried
const B_TWO = {
  ON: true,   // don't { count this
  TEXT: 'ON: false }', DEEP: { IN: false, N: 2 }, LAST: true,
};
const C_ON = true, C_LVL = 3, C_OFF = false;
  const D_LOCAL = true;   // inside a function`);
  assert.deepEqual(s, { 'A_ONE.ON': false, 'A_ONE.SURE': true, 'B_TWO.ON': true, 'B_TWO.DEEP.IN': false, 'B_TWO.LAST': true, C_ON: true, C_OFF: false, D_LOCAL: true });
});
test('a turned, a new and a lost switch are each named', () => {
  const d = difference({ a: true, b: false, c: true }, { a: false, b: false, d: true });
  assert.deepEqual(d, ['a: the code says on, the list says off', 'c: the code says on, the list says absent', 'd: the code says absent, the list says on']);
});
test('the app has switches to read', () => assert.ok(Object.keys(allSwitches()).length > 100));
