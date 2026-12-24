// DOZAN (js/ref-tuning.js): the set tuning reaches every place, and a lesson asks about another one only when open strings agree
import test from 'node:test';
import assert from 'node:assert/strict';
import { tuningHeard, stringLow, inSet, recordingFits, recordingShift, shiftOf, REF_MIN, REF_MAX, REF_NEAR } from '../../../js/ref-tuning.js';
import { STRINGS } from '../../../js/notes.js';

const S = STRINGS.slice(0, 6), open = (n) => ({ ...S.find((s) => s.n === n), string: n, finger: 0 });
const at = (n, cents, took = false) => ({ midi: open(n).midi + cents / 100, want: open(n), took });

test('two open strings heard twice each on an oud two half steps low: the tuning is named to the hertz', () => {
  const r = tuningHeard([at(2, -209), at(2, -208), at(3, -207), at(3, -210)], S, 440);
  assert.equal(r.hz, 390); assert.deepEqual(r.ns, [2, 3]);
});
test('named from any set tuning, up and down', () => {
  for (const [set, real] of [[390, 415], [415, 390], [440, 446], [432, 392], [446, 440]]) {
    const c = 1200 * Math.log2(real / set), r = tuningHeard([1, 2, 3].flatMap((n) => [at(n, c, Math.abs(c) < 50), at(n, c, Math.abs(c) < 50)]), S, set);
    assert.equal(r && r.hz, real, `${set} to ${real}`);
  }
});
test('one string alone never names a tuning', () => assert.equal(tuningHeard([at(2, -209), at(2, -209), at(2, -209)], S, 440), null));
test('two strings a little low ask nothing; three do', () => {
  assert.equal(tuningHeard([at(2, -20, true), at(3, -20, true)], S, 440), null);
  assert.equal(tuningHeard([at(1, -20, true), at(2, -20, true), at(3, -20, true)], S, 440).hz, 435);
});
test('strings that do not agree ask nothing (a made oud: 93, 24 and 75 cents low)', () =>
  assert.equal(tuningHeard([at(1, -93), at(1, -93), at(2, -24, true), at(3, -75), at(3, -75)], S, 390), null));
test('an oud in the set tuning is never asked', () =>
  assert.equal(tuningHeard([at(1, 4, true), at(2, -8, true), at(3, 11, true), at(4, -5, true)], S, 415), null));
test('a refused pick heard once does not vote: it can be another note', () =>
  assert.equal(tuningHeard([at(2, -200), at(3, -200)], S, 440), null));
test('a right note against it is a veto', () => {
  const p = [at(2, -209), at(2, -209), at(3, -209), at(3, -209)], want = { midi: 58, string: 2, finger: 2 };
  assert.equal(tuningHeard([...p, { midi: 58.02, want, took: true }], S, 440), null);
});
test('fingered notes and picks nobody asked for never start the question', () => {
  const want = { midi: 58, string: 2, finger: 2 };
  assert.equal(tuningHeard([1, 2, 3].flatMap((n) => [0, 1].map(() => ({ midi: open(n).midi - 2, want, took: false }))), S, 440), null);
});
test('one asked string and two others plucked beside it name it; one other does not', () => {
  const want = open(1), free = (n, took = false) => ({ midi: open(n).midi - 2.09, want, took });
  assert.equal(tuningHeard([at(1, -209), at(1, -209), free(3, true), free(4)], S, 440).hz, 390);   /* string 3 was taken as the asked note's octave */
  assert.equal(tuningHeard([at(1, -209), at(1, -209), free(3, true)], S, 440), null);
});
test('nothing outside the settings', () => assert.equal(tuningHeard([at(2, -239), at(2, -239), at(3, -239), at(3, -239)], S, 400), null));
test('stringLow: the same low pitch twice for one open string, never for a finger, a high reading or a single pick', () => {
  assert.equal(stringLow([at(3, -120), at(3, -119)], S).n, 3);
  assert.equal(stringLow([at(3, -120)], S), null);
  assert.equal(stringLow([at(3, 120), at(3, 120)], S), null);
  const w = { midi: 58, string: 2, finger: 2 }; assert.equal(stringLow([{ midi: 56.8, want: w }, { midi: 56.8, want: w }], S), null);
});
test('Record my oud: a note played right on an oud at 390 is that note at 390 and two half steps low at 440', () => {
  const midi440 = 62 + shiftOf(390);
  assert.ok(Math.abs(inSet(midi440, 390) - 62) < 1e-9); assert.ok(Math.abs(inSet(midi440, 440) - 59.91) < 0.01); assert.equal(inSet(62, 440), 62);
});
test('a recording fits the set tuning only within the quarter-tone bar', () => {
  const up = { tuning: { offset: shiftOf(390) } }, built = { media: {} };
  assert.equal(recordingFits(up, 390), true); assert.equal(recordingFits(up, 440), false); assert.equal(recordingFits(up, 392), true);
  assert.equal(recordingFits(built, 440), true); assert.equal(recordingFits(built, 415), false); assert.equal(recordingShift(built), 0);
});
test('the common tunings are inside the range', () => assert.ok(REF_NEAR.every((h) => h >= REF_MIN && h <= REF_MAX)));
