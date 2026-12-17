import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NOTES } from '../../../js/notes.js';
import { studyPhrases, phrasePosition, matchTake } from '../../../js/phrase-model.js';
import { SONGS, buildPass } from '../../../js/library.js';

function rows(keys) {
  return keys.map((key, i) => ({ key, t: i * 0.25 + 3, dur: 0.25, line: 1, ...NOTES[key] }));
}
const source = rows(['re', 'mi', 'fa', 'sol', 'fa', 'mi', 're']);
const selection = { songId: 'one', versionId: 'v1', passId: 'p1', line: 1 };
test('practice outline is always a measured subset and preserves the two ends', () => {
  const notes = structuredClone(source);
  const [p] = studyPhrases(notes, { family: 'Bayati', tonic: 're' });
  assert.deepEqual(notes, source);
  assert.equal(p.outline[0].t, notes[0].t);
  assert.equal(p.outline.at(-1).t, notes.at(-1).t);
  assert.ok(p.outline.every((n) => notes.some((q) => q.t === n.t && q.key === n.key && q.midi === n.midi)));
  assert.ok(p.question.length < p.full.length && p.question.every((x) => x.t < p.gap));
  assert.equal(p.first, 3);
  assert.equal(p.visible.filter((x) => x.answer).length, 3);
});
test('the music clock wraps once per cycle with no shifted pitch or accumulated redraw time', () => {
  const [p] = studyPhrases(source);
  for (const speed of [0.5, 0.75, 1]) {
    const { cycle } = phrasePosition(p, 0, speed);
    const point = phrasePosition(p, (cycle * 32 + 0.66) / speed, speed);
    assert.equal(point.lap, 32);
    assert.equal(point.cur, 2);
    assert.ok(Math.abs(point.at - (3 + 0.66)) < 0.00001);
    assert.equal(phrasePosition(p, (cycle * 61) / speed, speed).lap, 61);
    assert.equal(phrasePosition(p, 0, speed).tail, false);
    assert.equal(phrasePosition(p, (cycle - 0.05) / speed, speed).tail, true);
  }
});
test('loop slicing respects a roll and handles coincident notes', () => {
  const t = rows(Array.from({ length: 22 }, (_, i) => ['sol', 'do'][i % 2]));
  const seg = {};
  for (let i = 6; i < 16; i++) t[i].tremSeg = seg;
  t[3].t = t[2].t;
  const parts = studyPhrases(t.reverse());
  assert.equal(parts.flatMap((p) => p.full).length, 22);
  assert.equal(parts.filter((p) => p.full.some((x) => x.tremSeg)).length, 1);
  for (const p of parts) assert.ok(p.visible.every((n, i, a) => !i || n.t > a[i - 1].t));
  assert.deepEqual(studyPhrases([]), []);
  assert.equal(studyPhrases([source[0]])[0].gap, null);
});
test('take comparison needs the matching lesson, tempo, material and one unambiguous offset', () => {
  const [p] = studyPhrases(source);
  const played = p.visible.map((n, i) => ({
    t: (n.t - p.first) / 0.75 + 0.25 + (i % 2) * 0.008,
    midi: n.midi,
  }));
  const take = { ...selection, mode: 'along', speed: 0.75, part: '1', audio: {}, heard: played };
  const fit = matchTake(take, selection, p, 0.75);
  assert.ok(fit && Math.abs(fit.start - 0.25) < 0.01);
  for (const invalid of [
    { songId: 'two' },
    { part: '2' },
    { versionId: 'other' },
    { mode: 'wait' },
    { speed: 0.6 },
    { audio: null },
    { heard: played.slice(0, 2) },
    { heard: played.concat(played.map((x) => ({ ...x, t: x.t + 5 }))) },
  ]) {
    assert.equal(matchTake({ ...take, ...invalid }, selection, p, 0.75), null);
  }
});
test('every catalog pass splits without dropping, duplicating or rewriting source events', () => {
  let n = 0;
  for (const song of SONGS)
    for (const v of song.versions)
      for (const pass of v.passes || []) {
        const before = JSON.stringify(pass),
          x = buildPass(pass).notes,
          loops = studyPhrases(x);
        const timeKey = (n) => [n.t, n.key, n.line];
        assert.deepEqual(
          loops.flatMap((l) => l.full.map(timeKey)),
          x
            .slice()
            .sort((a, b) => a.t - b.t)
            .map(timeKey),
        );
        assert.equal(JSON.stringify(pass), before);
        for (const p of loops) assert.ok(p.visible.length > 0 && p.duration > 0);
        n++;
      }
  assert.ok(n >= 10);
});
