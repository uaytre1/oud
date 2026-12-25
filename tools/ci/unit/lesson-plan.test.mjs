// js/lesson-plan.js: lines, joined lines and today's lesson plan.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openSpeed, SPEED_KEPT, joinedAfter, notesForSection, planLesson, practiceSpeeds, CLEAN_TRUE, noteToWatch } from '../../../js/lesson-plan.js';

test('joinedAfter reads "join-N"', () => {
  assert.equal(joinedAfter('join-3'), 3);
  assert.equal(joinedAfter(3), 0);
  assert.equal(joinedAfter('all'), 0);
});
test('notesForSection: one line, two joined lines, or all', () => {
  const notes = [1, 1, 2, 3, 3].map((line, i) => ({ i, line }));
  assert.deepEqual(notesForSection(notes, 1).map((n) => n.i), [0, 1]);
  assert.deepEqual(notesForSection(notes, 'join-2').map((n) => n.i), [2, 3, 4]);
  assert.equal(notesForSection(notes, 'all').length, 5);
});
test('practice speeds go up in 10% steps to full speed', () => {
  assert.deepEqual(practiceSpeeds, [0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]);
});
const plan = (rows, extra = {}) => planLesson({ song: 's', version: 'v', pass: 'p', lines: rows.length, get: (l) => rows[l - 1],
  warmup: { song: 'warmups', version: 'fingers' }, hard: null, hasPractised: true, ...extra });
test('day one: first picks, hear, slowly, then In time at 50% on line 1', () => {
  const items = plan([{}, {}], { hasPractised: false });
  assert.deepEqual(items.map((x) => x.mode), ['slow', 'listen', 'slow', 'time']);
  assert.equal(items[0].title, 'Your first four strokes');
  assert.equal(items.at(-1).section, 1);
  assert.equal(items.at(-1).speed, 0.5);
});
test('the next line not learned is the one practised; a learned neighbour is joined', () => {
  const items = plan([{ heard: 1, slow: 3, time: { pass: true, notes: 90, timing: 80, speed: 1 } }, { heard: 1, slow: 1, time: { score: 50, notes: 90, timing: 80, speed: 0.6 } }]);
  const time = items.find((x) => x.mode === 'time' && x.section === 2);
  assert.ok(time);
  assert.equal(time.speed, 0.7);   // notes and timing good at 60% -> 70%
  assert.ok(items.some((x) => x.section === 'join-1'));
});
test('weak timing slows down; shaky notes ask for Slowly again', () => {
  const t = plan([{ heard: 1, slow: 2, time: { score: 40, notes: 90, timing: 50, speed: 0.7 } }]);
  assert.equal(t.find((x) => x.mode === 'time').speed, 0.6);
  assert.match(t.find((x) => x.mode === 'time').reason, /Focus on the beat/);
  const s = plan([{ heard: 1, slow: 2, time: { score: 40, notes: 60, timing: 90, speed: 0.7 } }]);
  assert.ok(s.some((x) => x.mode === 'slow' && /^Slowly · line \d+$/.test(x.title)));
});
test('all lines learned: the weakest line comes back', () => {
  const good = { pass: true, notes: 95, timing: 95, speed: 1 };
  const items = plan([{ heard: 1, slow: 3, time: good }, { heard: 1, slow: 3, time: good, recent: { notes: 60, timing: 90 } }]);
  assert.equal(items.find((x) => x.mode === 'time').section, 2);
});
test('a hard-notes drill is added when there is one', () => {
  const items = plan([{}], { hard: { song: 'hard', version: 'v' } });
  assert.ok(items.some((x) => x.title === 'Your hard notes'));
});

// CLEAN_TRUE: a round over 80 % is not "Clean!" while a note in it was wrong; the word names that note
const it_ = (ar, midi, t, o = {}) => ({ ref: { ar, midi, rep: !!o.rep, grace: !!o.grace }, status: o.status || 'ok', grade: o.status ? undefined : o.grade || 'right', cents: o.cents ?? 0, played: o.status === 'missed' ? null : { t, midi } });
test('noteToWatch: nothing to say when every note was right', () => {
  assert.equal(CLEAN_TRUE, true);
  assert.equal(noteToWatch([it_('ري', 50, 1), it_('مي', 52, 2)]), null);
});
test('noteToWatch: wrong before not heard before off its place', () => {
  const low = it_('دو', 60, 1, { grade: 'close', cents: -40 }), miss = it_('لا', 57, 2, { status: 'missed' }), wrong = it_('فا', 53, 3, { status: 'wrong' });
  assert.equal(noteToWatch([low, miss, wrong]), 'Watch فا');
  assert.equal(noteToWatch([low, miss]), 'لا not heard');
  assert.equal(noteToWatch([low]), 'دو a little low');
  assert.equal(noteToWatch([{ ...low, cents: 40 }]), 'دو a little high');
});
test('noteToWatch: a missed quick repeat is not named, unless another note sounded in its place', () => {
  const line = [it_('ري', 50, 1), it_('ري', 50, 1.5, { rep: true, status: 'missed' }), it_('مي', 52, 2)];
  assert.equal(noteToWatch(line, []), null);
  assert.equal(noteToWatch(line, [{ t: 1.5, midi: 52.1 }]), 'Watch ري');
  assert.equal(noteToWatch(line, [{ t: 1.5, midi: 50.2 }]), null);   // the note itself, ringing
  assert.equal(noteToWatch(line, [{ t: 2.5, midi: 57 }]), null);     // a sound somewhere else
});

test('ROUND_SAYS: what was heard and what to play; without a name, or the same name, "Watch"', () => {
  const name = (m) => ({ 62: 'ري', 60: 'دو' })[m] || null, wrong = { ...it_('دو', 60, 3, { status: 'wrong' }), played: { t: 3, midi: 62 } };
  assert.equal(noteToWatch([wrong], [], name), 'Heard ري · play دو'); assert.equal(noteToWatch([wrong], []), 'Watch دو');
  assert.equal(noteToWatch([{ ...wrong, played: { t: 3, midi: 60 } }], [], name), 'Watch دو');
  const line = [it_('ري', 50, 1), it_('دو', 60, 2, { status: 'missed' }), it_('ري', 50, 3)];
  assert.equal(noteToWatch(line, [{ t: 2, midi: 62 }], name), 'Heard ري · play دو'); assert.equal(noteToWatch(line, [], name), 'دو not heard');
});

test('SPEED_KEPT: In time opens where the clean rounds had led', () => {
  const up = (s) => practiceSpeeds.find((x) => x > s + 1e-6) || 1; assert.equal(SPEED_KEPT, true);
  assert.equal(openSpeed(null, up), 0.5); assert.equal(openSpeed({ speed: 0.5, pass: false, notes: 100, timing: 90 }, up), up(0.5)); assert.equal(openSpeed({ speed: 0.5, pass: false, notes: 90, timing: null }, up), up(0.5));
  assert.equal(openSpeed({ speed: 0.6, pass: false, notes: 60, timing: 90 }, up), 0.6); assert.equal(openSpeed({ speed: 0.6, pass: false, notes: 90, timing: 40 }, up), 0.6); assert.equal(openSpeed({ speed: 0.8, pass: true, notes: 90, timing: 90 }, up), up(0.8));
});
