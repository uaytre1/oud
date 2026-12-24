// DOZAN (js/ref-tuning.js): the set tuning reaches every place, and a lesson asks about another one only when open strings agree
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { tuningHeard, stringLow, saysOtherwise, appOudSays, inSet, recordingFits, recordingShift, shiftOf, REF_MIN, REF_MAX, REF_NEAR } from '../../../js/ref-tuning.js';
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
  assert.equal(tuningHeard(p, S, 440).hz, 390); assert.equal(tuningHeard([{ midi: 58.02, want, took: true }, ...p], S, 440), null);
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
test('tuned since: the first pick in tune says nothing about the old tuning', () => {
  const old = [at(4, -30, true), at(3, -29, true), at(2, -31, true), at(1, -30, true)];
  assert.equal(tuningHeard(old, S, 440).hz, 432);
  for (const n of [1, 2, 3, 4]) for (const take of [undefined, 2]) assert.equal(tuningHeard([...old, { ...at(n, 0, true), take }], S, 440), null, `string ${n}`);
  assert.equal(tuningHeard([1, 2, 3].map((n) => at(n, -50, true)).concat([1, 2, 3].map((n) => at(n, 0, true))), S, 440), null);
});
test('the question comes only on a pick that speaks for it: a fingered note in tune does not bring it back', () => {
  const old = [at(3, -30, true), at(2, -30, true), at(1, -30, true)], want = { midi: 58, string: 2, finger: 2 };
  assert.equal(tuningHeard([...old, { midi: 58, want, took: true }], S, 440), null);
});
test('a string right in a take outweighs refused picks beside it; a newer take speaks for itself', () => {
  assert.equal(tuningHeard([at(1, 0, true), at(1, -200), at(1, -200), at(2, 0, true), at(2, -200), at(2, -200)], S, 440), null);
  const t = (n, c, took, take) => ({ ...at(n, c, took), take });
  assert.equal(tuningHeard([t(1, 0, true, 1), t(2, 0, true, 1), t(1, -209, false, 2), t(1, -209, false, 2), t(2, -209, false, 2), t(2, -209, false, 2)], S, 440).hz, 390);
});
test('stringLow: the same low pitch three times for one open string, never for a finger, a high reading or fewer picks', () => {
  const low = (k, c = -120, n = 3) => Array.from({ length: k }, (_, i) => at(n, c + i % 2));
  assert.equal(stringLow(low(3), S).n, 3);
  assert.equal(stringLow(low(2), S), null);
  assert.equal(stringLow(low(3, 120), S), null);
  const w = { midi: 58, string: 2, finger: 2 }; assert.equal(stringLow(Array(3).fill({ midi: 56.8, want: w }), S), null);
  // the wrong place on an oud in tune: never after that string was right in this take; five times when another one was
  assert.equal(stringLow([at(3, 0, true), ...low(9, -200)], S), null);
  assert.equal(stringLow([at(1, 5, true), ...low(4, -200)], S), null); assert.equal(stringLow([at(1, 5, true), ...low(5, -200)], S).n, 3);
  assert.equal(stringLow([{ ...at(3, 0, true), take: 1 }, ...low(3).map((p) => ({ ...p, take: 2 }))], S).n, 3);   /* a new take: it can have slipped */
});
test('a line on the screen goes when an open string says otherwise', () => {
  assert.equal(saysOtherwise({ hz: 432, cents: -30 }, at(4, 0, true), S), true); assert.equal(saysOtherwise({ hz: 432, cents: -30 }, at(4, -25, true), S), false);
  assert.equal(saysOtherwise({ low: 1 }, at(1, 0, true), S), true); assert.equal(saysOtherwise({ low: 1 }, at(2, 0, true), S), false); assert.equal(saysOtherwise({ low: 1 }, at(1, -200), S), false);
});
test('the words when the app plays in place of a recording', () => assert.equal(appOudSays({ tuning: { offset: shiftOf(415) } }, 440).replace(/\u00a0/g, ' '), 'The recording sounds at A = 415. You hear the app\u2019s oud at A = 440.'));
test('the result card: under the question about the whole oud, no advice to tune one string', () => {
  const app = fs.readFileSync(new URL('../../../js/app.js', import.meta.url), 'utf8'), body = /function threeChecks\([^)]*\) \{([\s\S]*?)\n\}/.exec(app)[1], checks = new Function('review', 'tune', 'HONEST_CARD', body);
  const ev = [{ status: 'off', cents: -60, k: 0, n: open(2) }, { status: 'off', cents: -60, k: 1, n: open(1) }];
  assert.match(checks({ ev, whole: 'low' }, null, true)[0].text, /^The whole oud sounds low/); assert.match(checks({ ev, whole: '' }, null, true)[0].text, /^Open string \d sounds low: tune it$/);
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
