// SAFE_TIGHTEN (2026-12-25): without a tapped peg no "Tighten" to a string that is very far off, or was in tune and suddenly reads low (js/tuner.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { SAFE_TIGHTEN, notSurely, HeardOk } from '../../../js/tuner.js';
test('on in the app', () => assert.equal(SAFE_TIGHTEN, true));
test('the reviewer\'s three cases get no order', () => { assert.equal(notSurely(-427, true), true); assert.equal(notSurely(-490, true), true); assert.equal(notSurely(-70, true), true); });
test('the usual tuning keeps its order', () => { for (const c of [-150, -90, -40, -8]) assert.equal(notSurely(c, false), false, String(c)); for (const c of [-40, -20, -6]) assert.equal(notSurely(c, true), false, String(c)); });
test('a string that is high is not its business', () => assert.equal(notSurely(300, true), false));
test('called in tune once, another string since, then suddenly low: no order; the other string of the same pair gets its order', () => {
  const h = new HeardOk(); h.see(3, 1, true); h.see(3, 2, false); assert.equal(h.sudden(3, 2), false); h.see(2, 3, true); h.see(1, 4, false); h.see(3, 5, false); assert.equal(h.sudden(3, 5), true); assert.equal(h.sudden(4, 5), false); h.clear(); assert.equal(h.sudden(3, 6), false); });
