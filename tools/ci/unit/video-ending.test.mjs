import { test } from 'node:test';
import assert from 'node:assert/strict';
import { videoEnding, beforeVideoEnding } from '../../../js/video-ending.js';

// Signal controls. No audio files, device names or private examples.
function testSound(rate, { bass = true, tones = true, later = false, low = false, omit = -1 } = {}) {
  const y = new Float32Array(7 * rate);
  const root = low ? 277.18 : 329.63;
  const sound = (start, end, f, amp) => {
    for (let n = Math.round(start * rate); n < end * rate; n++)
      y[n] += amp * Math.sin((2 * Math.PI * f * n) / rate);
  };
  sound(0.1, 2.5, 196, 0.2);
  if (bass) sound(3 - (low ? 0.41 : 0.38), 3, low ? 36 : 42, 0.4);
  if (tones) {
    const bounds = [0, 0.07, 0.14, 0.21, 0.36];
    for (const [i, interval] of [0, 4, 7, 11].entries()) {
      if (i !== omit) sound(3 + bounds[i], 3 + bounds[i + 1], root * 2 ** (interval / 12), 0.19);
    }
  }
  if (later) sound(4.56, 4.74, 294, 0.15);
  return y;
}

test('a full end cue is stable at playback and analysis sample rates', () => {
  for (const rate of [16000, 22050, 32000, 44100, 48000, 96000]) {
    for (const low of [true, false]) {
      const result = videoEnding(testSound(rate, { low }), rate);
      assert.ok(result);
      assert.ok(Math.abs(result.time - (low ? 2.59 : 2.62)) < 0.03);
    }
  }
});

test('a bass hit, an arpeggio or a missing tone alone cannot end the music', () => {
  for (const trial of [
    { bass: false },
    { tones: false },
    { later: true },
    { omit: 0 },
    { omit: 1 },
    { omit: 2 },
    { omit: 3 },
  ])
    assert.equal(videoEnding(testSound(44100, trial), 44100), null);
  assert.equal(videoEnding(new Float32Array(44100 * 7), 44100), null);
  assert.equal(videoEnding(testSound(44100), NaN), null);
  const broken = testSound(44100);
  broken[3 * 44100] = NaN;
  assert.equal(videoEnding(broken, 44100), null);
});

const cue = { time: 3.22, strength: 0.84 };
const sample = () => ({
  start: 0.72,
  end: 4,
  notes: [
    [0, 'sol', 1],
    [0.5, 'fa', 1],
    [1.1, 're', 1],
    [2.24, 're', 1, 'r'],
    [2.53, 'doL', 1],
    [2.9, 'fa', 1, 'g'],
  ],
  levels: [1, 2, 3, 4, 5, 6],
  unlabelledPicks: [0.6, { t: 2.31 }, 2.59],
  tremolo: [{ t0: 0.5, t1: 1.3, times: [0.5, 0.55] }],
});

test('only the trailing cue events are left out of the lesson, relative to the original start', () => {
  const r = sample(),
    out = beforeVideoEnding(r, cue);
  assert.deepEqual(out.notes, r.notes.slice(0, 4));
  assert.deepEqual(out.levels, [1, 2, 3, 4]);
  assert.deepEqual(out.unlabelledPicks, [0.6, { t: 2.31 }]);
  assert.deepEqual(out.tremolo, r.tremolo);
  assert.equal(out.end, 2.5);
  assert.equal(out.start, 0.72);
  assert.deepEqual(r, sample());
  assert.equal(beforeVideoEnding(out, cue), out);
});

test('uncertain boundary, short musical fragment, broken alignment or roll preserve the reading', () => {
  for (const r of [
    { ...sample(), tremolo: [{ t0: 2.4, t1: 2.59 }] },
    { ...sample(), levels: [1, 2] },
    { ...sample(), notes: sample().notes.slice(2), levels: null },
    {
      ...sample(),
      notes: [...sample().notes.slice(0, 3), [2.49, 're', 1], ...sample().notes.slice(-2)],
    },
    { ...sample(), notes: sample().notes.reverse() },
  ])
    assert.equal(beforeVideoEnding(r, cue), r);
  const r = sample();
  assert.equal(beforeVideoEnding(r, null), r);
  assert.equal(beforeVideoEnding(r, { ...cue, strength: 0.2 }), r);
});
