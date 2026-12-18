import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyReviewedOctaves, lateReview } from '../../../js/late-pitch.js';
import { NOTES } from '../../../js/notes.js';

const sr = 22050;
function example(key, withBass = false, abrupt = false) {
  const notes = [
    [0.1, 're', 1],
    [0.4, 'siL', 1],
    [0.64, 'la', 1],
  ];
  const r = { start: 0, notes, offset: 0 };
  const sound = new Float32Array(sr);
  for (const [t, p, len] of [
    [0.1, 're', 0.38],
    [0.4, key, 0.223],
    [0.64, 'la', 0.3],
    ...(withBass ? [[0.4, 'siL', 0.215]] : []),
  ]) {
    const hz = 440 * 2 ** ((NOTES[p].midi - 69) / 12);
    for (let i = 0; i < len * sr; i++)
      sound[i + Math.round(t * sr)] +=
        0.18 *
        Math.sin((2 * Math.PI * i * hz) / sr) *
        Math.exp((-4 * i) / sr) *
        (abrupt ? 1 : Math.min(1, Math.max(0, (len - i / sr) * 25)));
  }
  const track = { t: [], m: [], c: [] };
  for (let i = 0; i < 50; i++) {
    track.t.push(i / 50);
    track.m.push(i >= 25 && i <= 31 ? 58 : 50);
    track.c.push(0.8);
  }
  return { r, sound, track };
}

test('late evidence is a proposal until selected and cannot overwrite later edits', () => {
  const { r, sound, track } = example('si');
  const original = structuredClone(r.notes);
  const findings = lateReview(sound, r, NOTES, track);
  assert.equal(findings.length, 1);
  assert.equal(findings[0].to, 'si');
  const revised = applyReviewedOctaves(r.notes, findings);
  assert.equal(revised[1][1], 'si');
  assert.equal(revised[1][0], 0.4);
  assert.deepEqual(r.notes, original);
  const changed = [
    [0.1, 're', 1],
    [0.4, 'do', 1],
    [0.64, 'la', 1],
  ];
  assert.deepEqual(applyReviewedOctaves(changed, findings), changed);
});
test('a hard cut from the preceding tone is ambiguous, so the source stays untouched', () => {
  const { r, sound, track } = example('si', false, true);
  assert.deepEqual(lateReview(sound, r, NOTES, track), []);
});
test('even a stable high estimate cannot remove a real bass or edit a roll', () => {
  for (const { r, sound, track } of [example('siL'), example('si', true)]) {
    assert.deepEqual(lateReview(sound, r, NOTES, track), []);
  }
  const { r, sound, track } = example('si');
  assert.deepEqual(lateReview(sound, r, NOTES, null), []);
  assert.deepEqual(lateReview(sound, r, NOTES, { ...track, c: track.c.map(() => 0.4) }), []);
  assert.deepEqual(
    lateReview(
      sound,
      { ...r, tremolo: [{ t0: 0.39, t1: 0.67, midi: 58, way: { mode: 'flow' } }] },
      NOTES,
      track,
    ),
    [],
  );
  assert.deepEqual(
    lateReview(
      sound,
      {
        ...r,
        notes: [
          [0.1, 're', 1],
          [0.4, 'siL', 1],
          [0.402, 'si', 1],
          [0.64, 'la', 1],
        ],
      },
      NOTES,
      track,
    ),
    [],
  );
});
