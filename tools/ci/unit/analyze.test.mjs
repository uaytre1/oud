// js/analyze.js: the one rule for "is this the expected note?" and the take judge (Slowly and In time scores).
// Each test states a rule written in the code's own comments; a changed window or a changed score fails here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pitchMatch, setScale, nearestInScale, isQuarter, pitchTol, octaveRelated, analyzeTake } from '../../../js/analyze.js';
import { buildPass } from '../../../js/library.js';

const la = { midi: 57 }, miHalf = { midi: 51.3 };

test('a plain note: right within 0.75 of a half step, the neighbour half step wrong', () => {
  setScale([]);
  assert.equal(pitchMatch(57, la), 'ok');
  assert.equal(pitchMatch(57.74, la), 'ok');
  assert.equal(pitchMatch(56.26, la), 'ok');
  assert.equal(pitchMatch(57.76, la), null);
  assert.equal(pitchMatch(58, la), null);
  assert.equal(pitchMatch(56, la), null);
});
test('a plain note: a wobble under one half step is right when the song has no nearer note', () => {
  setScale([{ midi: 57 }, { midi: 60 }]);
  assert.equal(pitchMatch(57.9, la), 'ok');
  setScale([{ midi: 57 }, { midi: 58 }]);
  assert.equal(pitchMatch(57.9, la), null);
  assert.equal(nearestInScale(57.9), 58);
  setScale([]);
});
test('a half-flat note: -27 to +50 cents around the players (51.3); Mi flat and natural Mi stay wrong', () => {
  setScale([]);
  assert.ok(isQuarter(miHalf));
  assert.equal(pitchTol(miHalf), 0.3);
  assert.equal(pitchTol(la), 0.6);
  assert.equal(pitchMatch(51.3, miHalf), 'ok');
  assert.equal(pitchMatch(51.04, miHalf), 'ok');
  assert.equal(pitchMatch(51.79, miHalf), 'ok');
  assert.equal(pitchMatch(51.0, miHalf), null);   // Mi flat
  assert.equal(pitchMatch(51.02, miHalf), null);  // a Mi flat 2 cents sharp (the 2026-12-11 fix)
  assert.equal(pitchMatch(52.0, miHalf), null);   // natural Mi
});
test('octave and octave-and-a-fifth readings count as the note, with tuning unknown', () => {
  setScale([]);
  assert.equal(pitchMatch(69, la), 'octave');
  assert.equal(pitchMatch(45, la), 'octave');
  assert.equal(pitchMatch(57 - 19.02, la), 'octave');
  assert.ok(octaveRelated(24.1, 0.6));
  assert.ok(!octaveRelated(7, 0.6));
});

const pass = () => buildPass({ id: 'u', title: 'u', end: 3, notes: [[0, 're', 1], [0.5, 'fa', 1], [1.0, 'sol', 1], [1.5, 'la', 1], [2.0, 'sol', 1]] });
const play = (ref, f = (n) => ({ t: n.t, midi: n.midi })) => ref.map(f);

test('Slowly (free): every note right gives 100% notes and 100% rhythm', () => {
  const ref = pass().notes, r = analyzeTake(play(ref), ref);
  assert.equal(r.score.notes, 100);
  assert.equal(r.score.timing, 100);
  assert.equal(r.items.filter((it) => it.status === 'ok').length, 5);
  assert.equal(r.tips.length, 0);
});
test('Slowly (free): the tempo is read from the take (half speed -> tempo 0.5), notes still 100%', () => {
  const ref = pass().notes, r = analyzeTake(play(ref, (n) => ({ t: 3 + n.t * 2, midi: n.midi })), ref);
  assert.equal(r.score.notes, 100);
  assert.ok(Math.abs(r.score.tempo - 0.5) < 1e-9);
});
test('a missed note: 80% and a "Missed" tip naming it', () => {
  const ref = pass().notes, played = play(ref).filter((_, i) => i !== 2), r = analyzeTake(played, ref);
  assert.equal(r.score.notes, 80);
  assert.equal(r.items[2].status, 'missed');
  assert.match(r.tips[0].text, /^Missed صول/);
});
test('a half step low on a fretted note: wrong, and the tip says which way to move the finger', () => {
  const ref = pass().notes, played = play(ref); played[1] = { t: 0.5, midi: 52 };   // fa (53) played as 52
  const r = analyzeTake(played, ref);
  assert.equal(r.items[1].status, 'wrong');
  assert.equal(r.score.notes, 80);
  assert.ok(r.tips.some((t) => /too low by about a half step/.test(t.text)));
});
test('extras: a re-pick of the same pitch and readings under low Fa are not counted', () => {
  const ref = pass().notes, played = play(ref);
  played.splice(1, 0, { t: 0.2, midi: 50 }, { t: 0.3, midi: 30 });
  const r = analyzeTake(played, ref);
  assert.equal(r.score.notes, 100);
  assert.equal(r.extras.length, 0);
});
test('In time (along): a steady mic delay up to 0.15 s is taken off; on time 100%', () => {
  const ref = pass().notes, r = analyzeTake(play(ref, (n) => ({ t: 10 + n.t + 0.1, midi: n.midi })), ref, { mode: 'along', start: 10, speed: 1 });
  assert.equal(r.score.latency, 100);
  assert.equal(r.score.timing, 100);
});
test('In time (along): 0.4 s late on every note is late, not mic delay', () => {
  const ref = pass().notes, r = analyzeTake(play(ref, (n) => ({ t: 10 + n.t + 0.4, midi: n.midi })), ref, { mode: 'along', start: 10, speed: 1 });
  assert.equal(r.score.latency, 150);
  assert.equal(r.score.timing, 0);
  assert.ok(r.tips.some((t) => /behind the beat/.test(t.text)));
});
test('In time below full speed: his own steady faster tempo is judged at that tempo (TEMPO_FOLLOW)', () => {
  const ref = pass().notes;   // asked 40%, played evenly at 75%
  const r = analyzeTake(play(ref, (n) => ({ t: 10 + n.t / 0.75, midi: n.midi })), ref, { mode: 'along', start: 10, speed: 0.4 });
  assert.ok(r.score.hisSpeed > 0.7 && r.score.hisSpeed < 0.8, String(r.score.hisSpeed));
  assert.equal(r.score.timing, 100);
});
test('judgeTiming off (paced versions): timing is null', () => {
  const ref = pass().notes, r = analyzeTake(play(ref), ref, { judgeTiming: false });
  assert.equal(r.score.timing, null);
});
test('an empty section gives no score', () => {
  const r = analyzeTake([{ t: 0, midi: 50 }], []);
  assert.equal(r.score.notes, null);
});
