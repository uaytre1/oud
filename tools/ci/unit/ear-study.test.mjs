// EAR_STUDY (js/ear-exercises.js, js/ear-contour.js): what the four ear exercises ask, and how what he plays is judged.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { studyScale, studyNotes, cadence, changedNote, placeShort, studyPhrases, follow, playingGate } from '../../../js/ear-exercises.js';
import { movement } from '../../../js/ear-contour.js';
import { NOTES } from '../../../js/notes.js';

const KURD_LA = { maqam: 'Kurd on La' };
const seqOf = (...m) => m.map((midi) => ({ midi, string: 1, finger: 1 }));

test('a home note with no scale written for it (Kurd on La) still gets its own scale, an unsure one gets none', () => {
  assert.equal(studyScale(KURD_LA), null);
  const v = studyNotes(KURD_LA);
  assert.ok(v && v.notes.length >= 5); assert.equal(v.notes[0].midi % 12, 9);   // rests on La
  assert.equal(studyNotes({ maqam: 'Kurd on La', maqamSure: false }), null);
  assert.equal(studyNotes({}), null);
  for (let i = 0; i < 6; i++) for (const a of [0, 1]) {
    const c = cadence(v, i, a);
    assert.equal(c.options[a].at(-1).midi, c.home.midi); assert.notEqual(c.options[1 - a].at(-1).midi, c.home.midi);
    assert.deepEqual(c.options[0].slice(0, -1).map((n) => n.midi), c.options[1].slice(0, -1).map((n) => n.midi));
  }
});

test('the note that moved has a place he can play, one or two steps away', () => {
  const v = studyNotes(KURD_LA), phrase = v.notes.slice(0, 5).map((n, i) => ({ ...n, t: i, dur: 1 }));
  for (let i = 1; i < 5; i++) for (const lower of [true, false]) {
    const c = changedNote(phrase, v, i, lower); assert.ok(c);
    const d = Math.abs(c.to.midi - phrase[i].midi); assert.ok(d >= 0.8 && d <= 4, String(d));
    assert.match(placeShort(c.to), /^S[1-6] · (open|F[1-4]|high)$/);
  }
});

test('the place is said short: string, then finger, open, high or low', () => {
  assert.equal(placeShort({ string: 2, finger: 1 }), 'S2 · F1'); assert.equal(placeShort({ string: 3, finger: 0 }), 'S3 · open');
  assert.equal(placeShort({ string: 1, finger: 4, high: true }), 'S1 · high'); assert.equal(placeShort({ string: 6, finger: 0, tooLow: true }), 'S6 · low');
  assert.equal(placeShort(null), ''); assert.equal(placeShort({}), '');
});

test('phrases of one note or of one pitch are not asked', () => {
  assert.equal(studyPhrases([seqOf(50, 52), seqOf(50, 50, 50), seqOf(50, 52, 50)]).length, 1);
});

test('right notes go on, a wrong one stays and says which way', () => {
  const f = follow(seqOf(50, 52, 53));
  const w = f.ask(54); assert.equal(w.verdict, 'wrong'); assert.match(w.words, /lower/i); assert.equal(f.at, 0);
  assert.equal(f.ask(50).verdict, 'right'); assert.equal(f.ask(50).verdict, 'again');   // the same pluck ringing on is no slip
  assert.equal(f.ask(57, true).verdict, 'none');   // nor is a soft sound
  assert.equal(f.ask(52).verdict, 'right'); assert.equal(f.done, false); assert.equal(f.ask(53).verdict, 'right'); assert.equal(f.done, true);
});

test('Finish the melody: he may start from the beginning, a wrong ending is still wrong', () => {
  const f = follow(seqOf(50, 52, 53, 57), 3);
  assert.deepEqual([50, 52, 53].map((m) => f.ask(m).verdict), ['known', 'known', 'known']);
  assert.equal(f.ask(55).verdict, 'wrong'); assert.equal(f.done, false); assert.equal(f.ask(57).verdict, 'right'); assert.equal(f.done, true);
});

test('steps are counted in the maqam also on a moved home note', () => {
  const v = studyNotes(KURD_LA), [a, b, c] = v.notes.map((n) => n.midi);
  assert.deepEqual(movement(a, b, KURD_LA), { name: 'Up', distance: '1 step' });
  assert.deepEqual(movement(c, a, KURD_LA), { name: 'Down', distance: '2 steps' });
  assert.deepEqual(movement(a, a, KURD_LA), { name: 'Same', distance: 'Repeat' });
  assert.ok(Object.values(NOTES).length > 10);
});

test('try after try at a second and a half: the picks the listener calls knocks still count, so the right note is taken', () => {
  const g = playingGate(), f = follow(seqOf(50, 52), 1), knock = (t) => ({ t, why: 'knock', plucked: false });
  assert.equal(g.weak(knock(1)), false);   // a knock with no pick before it is nothing
  g.pick(10); assert.equal(f.ask(54).verdict, 'wrong');
  for (const t of [11.5, 13, 14.5, 16]) assert.equal(g.weak(knock(t)), true, String(t));
  assert.equal(f.ask(53, true).verdict, 'none'); assert.equal(f.ask(52, true).verdict, 'right');
  assert.equal(g.weak(knock(19.5)), false);   // he stopped: later knocks are nothing again
  assert.equal(g.weak({ t: 30, why: 'voice', plucked: false }), false); assert.equal(g.weak({ t: 31, why: 'soft', plucked: true }), true);
});
