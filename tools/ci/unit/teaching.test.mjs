// The teaching builder's rules (2026-12-12, critique round 2, teaching.md fixes 1 and 9, tremolo.md fix 3).
// HONEST_GRADE: right within 25 cents, close under 60 (half credit), 60 or more is not right in the score (the lesson
// still accepts the note). TIPS_MAX: at most 3 tips, spacing -> timing -> phrase, one per note. TREM_HEARD: In time
// credits a tremolo stroke only with a heard onset of its own near it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyzeTake, gradeOf, GRADE, TIPS_MAX } from '../../../js/analyze.js';
import { buildPass } from '../../../js/library.js';

const pass = () => buildPass({ id: 'u', title: 'u', end: 3, notes: [[0, 're', 1], [0.5, 'fa', 1], [1.0, 'sol', 1], [1.5, 'la', 1], [2.0, 'sol', 1]] });
const play = (ref, f = (n) => ({ t: n.t, midi: n.midi })) => ref.map(f);

test('grade: right <= 25 cents, close under 60, far from 60; no cents keeps the benefit of the doubt', () => {
  assert.equal(GRADE.right, 25); assert.equal(GRADE.close, 60);
  assert.equal(gradeOf(0), 'right'); assert.equal(gradeOf(-25), 'right');
  assert.equal(gradeOf(26), 'close'); assert.equal(gradeOf(-59), 'close');
  assert.equal(gradeOf(60), 'far'); assert.equal(gradeOf(-98), 'far');
  assert.equal(gradeOf(null), 'right');
});
test('a note 70 cents off is still found (the lesson moves on) but is not right in the score', () => {
  const ref = pass().notes, played = play(ref); played[1] = { t: 0.5, midi: 52.3 };   // fa (53) played 70 cents low
  const r = analyzeTake(played, ref);
  assert.equal(r.items[1].status, 'ok');
  assert.equal(r.items[1].grade, 'far');
  assert.equal(r.score.notes, 80);
  assert.equal(r.score.right, 4); assert.equal(r.score.far, 1);
});
test('a note 40 cents off is close: half credit', () => {
  const ref = pass().notes, played = play(ref); played[3] = { t: 1.5, midi: 56.6 };   // la 40 cents low
  const r = analyzeTake(played, ref);
  assert.equal(r.items[3].grade, 'close');
  assert.equal(r.score.notes, 90);
  assert.equal(r.score.close, 1);
});
test('the nearest-scale acceptance (98 cents low) no longer reads 100% notes', () => {
  const ref = pass().notes, played = play(ref); played[3] = { t: 1.5, midi: 56.02 };   // la read as almost sol#; sol# not in the song
  const r = analyzeTake(played, ref);
  assert.equal(r.items[3].status, 'ok');
  assert.ok(r.score.notes <= 80, String(r.score.notes));
});
test('at most 3 tips, spacing first, never two about the same note', () => {
  const ref = pass().notes;
  // everything wrong at once: two notes off, one missed, all late and uneven
  const played = [{ t: 10.4, midi: 50 }, { t: 11.3, midi: 52.5 }, { t: 12.4, midi: 56.5 }, { t: 12.9, midi: 55 }];
  const r = analyzeTake(played, ref, { mode: 'along', start: 10, speed: 1 });
  assert.ok(r.tips.length <= TIPS_MAX, String(r.tips.length));
  assert.equal(TIPS_MAX, 3);
  const order = { spacing: 0, timing: 1, phrase: 2 };
  for (let k = 1; k < r.tips.length; k++) assert.ok(order[r.tips[k - 1].kind] <= order[r.tips[k].kind]);
  const notes = r.tips.map((t) => t.refIdx).filter((x) => x != null);
  assert.equal(new Set(notes).size, notes.length);
  assert.ok(r.tips.every((t) => t.key));
});

// a ×9 tremolo on ري at 11 a second, then لا
const tremRef = () => {
  const ref = [];
  for (let k = 0; k < 9; k++) ref.push({ t: k / 11, midi: 50, key: 're', ar: 'ري', string: 3, finger: 0, dur: 1 / 11, tremSpan: 1, i: k });
  ref.push({ t: 1.2, midi: 57, key: 'la', ar: 'لا', string: 2, finger: 1, dur: 0.5, i: 9 });
  return ref;
};
const tremOk = (r) => r.items.filter((it) => it.ref.tremSpan && it.status === 'ok').length;
test('In time tremolo: one pick held through the span is not a whole tremolo (at most 2 of 9)', () => {
  const r = analyzeTake([{ t: 10, midi: 50 }, { t: 11.2, midi: 57 }], tremRef(), { mode: 'along', start: 10, speed: 1 });
  assert.ok(tremOk(r) <= 2, String(tremOk(r)));
});
test('In time tremolo: a real 11/s tremolo with a few strokes missed by the mic keeps at least 7 of 9', () => {
  const heard = [0, 1, 2, 4, 5, 6, 8].map((k) => ({ t: 10 + k / 11 + 0.01, midi: 50 }));   // 7 of 9 strokes heard
  const r = analyzeTake([...heard, { t: 11.2, midi: 57 }], tremRef(), { mode: 'along', start: 10, speed: 1 });
  assert.ok(tremOk(r) >= 7, String(tremOk(r)));
});

