// LATE_STROKES (js/late-strokes.js, off): missed strokes of fast runs and tremolos, added last on the finished notes, each
// named from its own sound by witnesses that must agree, and written after The Ear with their own window.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LATE_STROKES, nameOf, lateStrokes } from '../../../js/late-strokes.js';
import { envelopes, peaks, scoreOudEvent, _debug } from '../../../js/upload-analyze.js';
import { NOTES } from '../../../js/notes.js';

test('LATE_STROKES is on in the app (build 914), PREV2 off', () => { assert.equal(LATE_STROKES.ON, true); assert.equal(LATE_STROKES.PREV2, false); });

test('a name only from agreeing witnesses, the octave only from the witnesses', () => {
  assert.equal(nameOf({ dacf: 57.1, praw: 57.0, rise: 57.1 }), 57.0, 'three agree');
  assert.equal(nameOf({ dacf: 51.3, praw: 51.4, rise: 63.3 }), 51.4, 'the two pitch readers agree in octave; the rise names the class');
  assert.equal(nameOf({ dacf: 64.9, praw: 53.0, rise: 64.8 }), 64.9, 'octave from the rise and Diff-ACF');
  assert.equal(nameOf({ dacf: 59.5, praw: 47.8, rise: 51.5 }), null, 'no octave two witnesses share: nothing');
  assert.equal(nameOf({ dacf: 57.0, praw: 58.2, rise: 57.0 }), null, 'Diff-ACF and pYIN disagree: nothing');
  assert.equal(nameOf({ dacf: 57.0, praw: 57.1, rise: 60.0 }), null, 'THREE: the rise names another note');
  assert.equal(nameOf({ dacf: 57.0, praw: null, rise: 57.0 }), null, 'a missing witness: nothing');
});

const SR = 22050;
function strokes(list) {   // plucked tones with a click: [t, midi, gain]
  const end = list[list.length - 1][0] + 1, y = new Float32Array(Math.ceil(end * SR)); let z = 7; const rnd = () => ((z = (z * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (const [t, m, g] of list) {
    const f = 440 * 2 ** ((m - 69) / 12), i0 = Math.round(t * SR);
    for (let i = 0; i < 0.6 * SR && i0 + i < y.length; i++) { let v = 0; for (let h = 1; h <= 8; h++) v += Math.sin(2 * Math.PI * f * h * i / SR) / h; y[i0 + i] += g * v * Math.exp(-i / SR / 0.25) + (i < 40 ? g * 0.5 * (rnd() - 0.5) : 0); }
  }
  return y;
}

test('adds go to the after-list with their own window, never on a written note, only with a written key', () => {
  const play = []; for (let k = 0; k < 16; k++) play.push([0.5 + 0.125 * k, [57, 59, 60, 62][k % 4], 0.3]);
  const y = strokes(play), { env } = envelopes(y), D = _debug;
  const res = { start: 0, offset: 0, notes: play.filter((_, k) => k % 4 !== 2).map(([t, m]) => [t, Object.keys(NOTES).find((q) => NOTES[q].midi === m), 1]), restrikeAfter: [] };
  const n = lateStrokes(y, res, NOTES, { env, peaks, DETECTORS: D.DETECTORS, FPS: D.FPS, rfft: D.rfft, strokeAttacks: D.strokeAttacks, scoreOudEvent });
  assert.equal(n, res.lateStrokes.length);
  const written = new Set(res.notes.map((x) => x[1]));
  for (const [t, key] of res.lateStrokes) {
    assert.ok(res.notes.every((x) => Math.abs(x[0] - t) > LATE_STROKES.CLEAR), 'not on a written note');
    assert.ok(written.has(key), 'only a key the reading writes');
  }
  assert.ok(res.restrikeAfter.filter((m) => m.late).every((m) => m.win === LATE_STROKES.WIN), 'own window');
});
