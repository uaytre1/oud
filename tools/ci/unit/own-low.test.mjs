// OWN_LOW (2026-12-25): low فا really plucked is not a misread دو; the microphone's faint misreadings still count (js/analyze.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { ownLow, OWN_LOW, pitchMatch } from '../../../js/analyze.js';
const S = [60, 55, 50, 45, 43, 41].map((midi, k) => ({ n: k + 1, midi })), doo = { midi: 60 }, p = (x) => ({ midi: 41.1, lvl: 18, rise: 25, weak: false, ...x });
test('a loud low فا is not دو', () => { assert.equal(ownLow(p(), doo, S), true); assert.equal(pitchMatch(41.1, doo), 'octave'); });
test('the faint readings of the real takes still count', () => { for (const [midi, rise, lvl, asked] of [[34, 2.6, 1.3, 53], [36, 3.1, 1.5, 55], [36.2, 11.8, 4.9, 55], [34, 9.8, -0.7, 53]]) assert.equal(ownLow({ midi, rise, lvl }, { midi: asked }, [...S, { n: 7, midi: 36 }]), false); });
test('not at one of his strings, or the higher note was heard first: the microphone', () => { assert.equal(ownLow(p({ midi: 41.5 }), doo, S), false); assert.equal(ownLow(p({ up: 60 }), doo, S), false); assert.equal(ownLow(p(), doo, S.slice(0, 5)), false); });
test('an octave stays as it was; off', () => { assert.equal(ownLow(p({ midi: 43 }), { midi: 55 }, S), false); OWN_LOW.ON = false; try { assert.equal(ownLow(p(), doo, S), false); } finally { OWN_LOW.ON = true; } });
