// FAST_PICKS (js/fast-picks.js, off): a second look with lower bars finds strokes the first look passed over, only where
// the playing is already fast.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FAST_PICKS, fastPicks } from '../../../js/fast-picks.js';
import { envelopes, noteStarts, peaks } from '../../../js/upload-analyze.js';

const SR = 22050, FPS = SR / 128, DET = [['complex', 0.20, 0.000], ['flux', 0.12, 0.028], ['hf', 0.13, 0.012]];
function strokes(times, gains) {   // plucked tones with a click, each at its own time and level
  const y = new Float32Array(Math.ceil((times[times.length - 1] + 1) * SR)); let z = 7; const rnd = () => ((z = (z * 1103515245 + 12345) % 2147483648) / 2147483648);
  times.forEach((t, k) => { const f = 220 * 2 ** ((k % 3) / 12), i0 = Math.round(t * SR), g = gains[k];
    for (let i = 0; i < 0.6 * SR && i0 + i < y.length; i++) { let v = 0; for (let h = 1; h <= 8; h++) v += Math.sin(2 * Math.PI * f * h * i / SR) / h; y[i0 + i] += g * v * Math.exp(-i / SR / 0.25) + (i < 40 ? g * 0.5 * (rnd() - 0.5) : 0); } });
  return y;
}

test('FAST_PICKS is off in the app', () => { assert.equal(FAST_PICKS.ON, false); });

test('never a pick near one the first look has, never away from a fast passage', () => {
  const y = strokes([0.5, 1.5, 2.5, 3.5], [0.3, 0.3, 0.3, 0.3]), { env } = envelopes(y), ts = noteStarts(env, 0, y.length / SR);
  const add = fastPicks(env, ts, peaks, DET, FPS);
  assert.ok(add.every((t) => ts.every((q) => Math.abs(q - t) >= FAST_PICKS.GAP)), 'spacing');
  assert.ok(add.every((t) => ts.some((q) => t - q > 0 && t - q <= FAST_PICKS.DENSE)), 'only right after a pick');
  assert.equal(add.length, 0, 'slow, even strokes: nothing to add');
});

test('a soft stroke 60 ms after a loud one, missed by the first look, can be added; the result is sorted', () => {
  const T = [0.5, 0.56, 1.2, 1.26, 1.9, 1.96], G = [0.5, 0.06, 0.5, 0.06, 0.5, 0.06];
  const y = strokes(T, G), { env } = envelopes(y), ts = noteStarts(env, 0, y.length / SR);
  const add = fastPicks(env, ts, peaks, DET, FPS);
  assert.deepEqual(add, [...add].sort((a, b) => a - b));
  add.forEach((t) => assert.ok(T.some((q) => Math.abs(q - t) < 0.04), `an added pick at ${t} lies on a stroke`));
});
