// js/by-ear-core.js: the By ear step's pure parts (judging, spaced review, contour, bridge, the maqam echo game).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  judgePitch, verdictWords, addDays, daysBetween, learnedItem, reviewed, isDue, dueList, reviewPassed, whenWords,
  contourPoints, contourSVG, shapeWords, bridgeOf, nextPhase, rng, makePhrase, nextLevel, scaleKeys, REVIEW_DAYS,
  plural, partsOf, partAt, tonicOf, transposeScale, scaleSteps, stepWords, HINTS,
} from '../../../js/by-ear-core.js';
import { NOTES } from '../../../js/notes.js';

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

test('critique B11: a line of 1 or 2 notes starts blind; plurals', () => {
  assert.deepEqual(nextPhase({}, false, 1), { phase: 'blind', round: 1 });
  assert.deepEqual(nextPhase({}, false, 2), { phase: 'blind', round: 1 });
  assert.deepEqual(nextPhase({}, false, 3), { phase: 'find' });
  assert.equal(plural(1, 'note'), '1 note'); assert.equal(plural(3, 'note'), '3 notes');
});
test('critique B1: a line over 12 notes is worked in parts of at most 8', () => {
  assert.deepEqual(partsOf(8), [[0, 8]]); assert.deepEqual(partsOf(12), [[0, 12]]);
  assert.deepEqual(partsOf(13), [[0, 7], [7, 13]]);
  assert.deepEqual(partsOf(20), [[0, 7], [7, 14], [14, 20]]);
  assert.ok(partsOf(63).every(([a, b]) => b - a <= 8));
  assert.deepEqual(partAt(20, 8), [7, 14]);
});
test('critique B6: the contour can take the chips\' x', () => {
  const P = contourPoints([50, 52, 53], 300, 56, 8, true, [250, 150, 50]);
  assert.deepEqual(P.map((p) => p.x), [250, 150, 50]);
});
test('critique B2: the echo game in the song\'s key', () => {
  assert.equal(tonicOf('Nahawand on Sol'), 'Sol'); assert.equal(tonicOf('Bayati on Re'), 'Re'); assert.equal(tonicOf('8 maqamat'), null);
  const nah = ['doL', 're', 'miB', 'fa', 'sol', 'laB', 'siN', 'do'];
  const sol = transposeScale(nah, NOTES, 'Sol');
  assert.deepEqual(sol.map((n) => n.midi), [55, 57, 58, 60, 62, 63, 66, 67]);
  assert.equal(sol[0].ar, 'صول');
  assert.equal(sol[6].key, 'faSH');                     // فا♯, not صول♭
  assert.deepEqual(transposeScale(nah, NOTES, 'Do').map((n) => n.key), nah);   // already on Do
  const bay = transposeScale(['re', 'miQ', 'fa', 'sol', 'la', 'siB', 'do', 'reH'], NOTES, 'La');
  assert.equal(bay[0].midi, 57); assert.equal(bay[1].midi, 58.3);   // the half-flat moves as a half-flat
});

test('critique B4: the hints step sound -> scale -> string -> finger; how far in the scale', () => {
  assert.deepEqual(HINTS, ['sound', 'scale', 'string', 'finger']);
  const bay = [50, 51.3, 53, 55, 57, 58, 60, 62];            // Bayati on Re, with its octave
  assert.equal(scaleSteps(bay, 50, 53), 2);                  // ري -> فا: 2 notes up
  assert.equal(scaleSteps(bay, 58, 55), -2);                 // سي♭ -> صول
  assert.equal(scaleSteps(bay, 60, 62), 1);                  // over the octave
  assert.equal(scaleSteps(bay, 45, 50), 3);                  // low لا -> ري
  assert.equal(scaleSteps(bay, 50, 52), null);               // مي natural is not in Bayati
  assert.equal(stepWords(2, 'Bayati'), '2 notes up in Bayati');
  assert.equal(stepWords(-1, 'Bayati'), 'The next note down in Bayati');
  assert.equal(stepWords(0), 'The same note again');
});

test('TONIC_SIGN: "on Si♭" keeps its flat (build-arabic.md)', () => {
  assert.equal(tonicOf('Bayati on Si♭'), 'Si♭'); assert.equal(tonicOf('Rast on Do'), 'Do'); assert.equal(tonicOf('Hijaz on Fa#'), 'Fa♯');
  const kurd = transposeScale(['re', 'miB', 'fa', 'sol', 'la', 'siB', 'do', 'reH'], NOTES, 'Si♭');
  assert.ok(kurd.length === 8, 'every step has a key');
  assert.equal(((Math.round(kurd[0].midi) % 12) + 12) % 12, 10, 'home note is Si♭ (pc 10)');
  assert.deepEqual(transposeScale(['re', 'miQ', 'fa', 'sol', 'la', 'siB', 'do', 'reH'], NOTES, 'Si♭'), []);
  // no key at 59.5, so Bayati on Si♭ has no scale here (HOME_SCALE, js/notes.js; until build 937 a plain سي♮ stood in its place)
});
