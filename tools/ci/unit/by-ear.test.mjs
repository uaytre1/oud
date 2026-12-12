// js/by-ear-core.js: the By ear step's pure parts (judging, spaced review, contour, bridge, the maqam echo game).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  judgePitch, verdictWords, addDays, daysBetween, learnedItem, reviewed, isDue, dueList, reviewPassed, whenWords,
  contourPoints, contourSVG, shapeWords, bridgeOf, nextPhase, rng, makePhrase, nextLevel, scaleKeys, REVIEW_DAYS,
} from '../../../js/by-ear-core.js';

test('right within 0.45 half step, else higher / lower; an octave off is right (the phone mic)', () => {
  assert.equal(judgePitch(50.44, 50).verdict, 'right');
  assert.equal(judgePitch(49.56, 50).verdict, 'right');
  assert.equal(judgePitch(50.5, 50).verdict, 'lower');
  assert.equal(judgePitch(49.5, 50).verdict, 'higher');
  assert.equal(judgePitch(48, 50).verdict, 'higher');
  const o = judgePitch(62.2, 50); assert.equal(o.verdict, 'right'); assert.equal(o.octave, true);
  assert.equal(judgePitch(51.3, 51.3).verdict, 'right');          // a half-flat asked and played
  assert.equal(judgePitch(52, 51.3).verdict, 'lower');            // natural Mi for Mi half-flat: 0.7 off
});
test('the verdict in a few words', () => {
  assert.equal(verdictWords(judgePitch(49, 50)), 'A little higher ↑');
  assert.equal(verdictWords(judgePitch(45, 50)), 'Higher ↑');
  assert.equal(verdictWords(judgePitch(55, 50)), 'Lower ↓');
  assert.equal(verdictWords(judgePitch(50.1, 50)), '✓ Right');
});
test('days', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2026-03-28', 3), '2026-03-31');   // over a clock change in many places
  assert.equal(daysBetween('2026-12-12', '2026-12-26'), 14);
});
test('spaced review: 1 -> 3 -> 7 -> 14 days, then done; a miss goes back one step', () => {
  assert.deepEqual(REVIEW_DAYS, [1, 3, 7, 14]);
  let it = learnedItem({ song: 's', line: 2 }, '2026-12-12');
  assert.equal(it.due, '2026-12-13');
  assert.equal(isDue(it, '2026-12-12'), false); assert.equal(isDue(it, '2026-12-13'), true);
  it = reviewed(it, true, '2026-12-13'); assert.equal(it.due, '2026-12-16');
  it = reviewed(it, true, '2026-12-16'); assert.equal(it.due, '2026-12-23');
  it = reviewed(it, false, '2026-12-23'); assert.equal(it.stage, 1); assert.equal(it.due, '2026-12-26');
  it = reviewed(it, true, '2026-12-26'); assert.equal(it.due, '2027-01-02');
  it = reviewed(it, true, '2027-01-02'); assert.equal(it.due, '2027-01-16'); assert.equal(it.stage, 3);
  it = reviewed(it, true, '2027-01-16'); assert.equal(it.done, true); assert.equal(it.due, null);
  assert.equal(isDue(it, '2030-01-01'), false);
  const first = learnedItem({}, '2026-12-12');
  assert.equal(reviewed(first, false, '2026-12-13').stage, 0);
});
test('due list: only due ones, oldest first', () => {
  const all = { a: { due: '2026-12-14', stage: 1 }, b: { due: '2026-12-10', stage: 0 }, c: { due: '2026-12-20', stage: 0 }, d: { due: null, done: true } };
  assert.deepEqual(dueList(all, '2026-12-14').map((x) => x.key), ['b', 'a']);
  assert.deepEqual(dueList({}, '2026-12-14'), []);
});
test('a review passes with one slip and no peek', () => {
  assert.equal(reviewPassed({ misses: 1, peeks: 0 }), true);
  assert.equal(reviewPassed({ misses: 2, peeks: 0 }), false);
  assert.equal(reviewPassed({ misses: 0, peeks: 1 }), false);
  assert.equal(whenWords(1), 'tomorrow'); assert.equal(whenWords(3), 'in 3 days'); assert.equal(whenWords(7), 'in a week');
});
test('contour: up is up, right to left by default, no names in the picture', () => {
  const P = contourPoints([50, 53, 51], 280, 56, 8, true);
  assert.ok(P[0].x > P[1].x && P[1].x > P[2].x);           // first note on the right
  assert.ok(P[1].y < P[0].y && P[1].y < P[2].y);           // the highest note is drawn highest
  const flat = contourPoints([50, 50], 100, 40); assert.equal(flat[0].y, flat[1].y);
  const svg = contourSVG([50, 53], ['ok', 'now']);
  assert.match(svg, /bc-dot ok/); assert.match(svg, /bc-dot now/); assert.match(svg, /up/);
  assert.doesNotMatch(svg, /[؀-ۿ]/);
  assert.equal(shapeWords([50, 52, 52, 48]), 'up, same, down');
});
test('bridge: the last 2 of this line and the first 2 of the next', () => {
  assert.deepEqual(bridgeOf([1, 2, 3, 4], [5, 6, 7]), [3, 4, 5, 6]);
  assert.deepEqual(bridgeOf([1], [5]), [1, 5]);
  assert.deepEqual(bridgeOf([1, 2], null), []);
});
test('what a line asks next: find, blind 1-3, bridge, learned', () => {
  assert.deepEqual(nextPhase({}, true), { phase: 'find' });
  assert.deepEqual(nextPhase({ found: true }, true), { phase: 'blind', round: 1 });
  assert.deepEqual(nextPhase({ found: true, blind: 2 }, true), { phase: 'blind', round: 3 });
  assert.deepEqual(nextPhase({ found: true, blind: 3 }, true), { phase: 'bridge' });
  assert.deepEqual(nextPhase({ found: true, blind: 3 }, false), { phase: 'learned' });
  assert.deepEqual(nextPhase({ found: true, blind: 3, bridged: true }, true), { phase: 'learned' });
});
test('maqam echo phrases: 3-5 notes, inside the scale, no note twice in a row, mostly steps', () => {
  const r = rng(7);
  for (let k = 0; k < 400; k++) {
    const len = 3 + (k % 3), p = makePhrase(8, len, r);
    assert.equal(p.length, len);
    for (let i = 0; i < p.length; i++) {
      assert.ok(p[i] >= 0 && p[i] <= 7);
      if (i) { assert.notEqual(p[i], p[i - 1]); assert.ok(Math.abs(p[i] - p[i - 1]) <= 2); }
    }
  }
  assert.deepEqual(makePhrase(8, 4, rng(3)), makePhrase(8, 4, rng(3)));   // seeded: the same phrase again
});
test('the level: 2 clean in a row adds a note (to 5), 4 slips take one away (to 3)', () => {
  let s = { len: 3, streak: 0 };
  s = nextLevel(s, true, 0); assert.deepEqual(s, { len: 3, streak: 1 });
  s = nextLevel(s, true, 0); assert.deepEqual(s, { len: 4, streak: 0 });
  s = nextLevel(nextLevel(s, true, 0), true, 0); assert.equal(s.len, 5);
  s = nextLevel(nextLevel(s, true, 0), true, 0); assert.equal(s.len, 5);
  s = nextLevel(s, false, 4); assert.deepEqual(s, { len: 4, streak: 0 });
  assert.equal(nextLevel({ len: 3, streak: 1 }, false, 9).len, 3);
});
test('the maqam scale: its first two lines, no repeats', () => {
  assert.deepEqual(scaleKeys({ lines: [['re', 'mi', 'fa', 'sol'], ['la', 'si', 'do', 'reH'], ['x']] }), ['re', 'mi', 'fa', 'sol', 'la', 'si', 'do', 'reH']);
  assert.deepEqual(scaleKeys(null), []);
});
