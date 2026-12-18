import test from 'node:test';
import assert from 'node:assert/strict';
import { namePick, judgeRepicks, REPICK, REPICK2, repickPass } from '../../../js/repick.js';
import { _debug } from '../../../js/upload-analyze.js';
import { NOTES } from '../../../js/notes.js';

const SR = 22050, m2hz = (m) => 440 * 2 ** ((m - 69) / 12);
// a made string: partials 1-6 falling, each pluck from its own time, plus a little noise
function made(plucks, len = 1.2) {
  const y = new Float32Array(Math.round(len * SR)); let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647 - 0.5) * 2e-4;
  for (const [t, m, a = 0.3] of plucks) {
    const i0 = Math.round(t * SR), f = m2hz(m);
    for (let i = i0; i < y.length; i++) { const u = (i - i0) / SR; let v = 0; for (let k = 1; k <= 6; k++) v += Math.sin(2 * Math.PI * f * k * u) / k; y[i] += a * v * Math.exp(-u * 4); }
  }
  for (let i = 0; i < y.length; i++) y[i] += rnd();
  return y;
}
const rfft = _debug.rfft, re = NOTES.re.midi;

test('REPICK is off by default and changes nothing when off', () => {
  assert.equal(REPICK.ON, false);
  const res = { start: 0, offset: 0, notes: [[0.1, 're', 1]] };
  assert.equal(repickPass(made([[0.1, re]]), res, NOTES, REPICK, rfft).notes.length, 1);
});

test('the namer names a re-pick of the ringing note as that note, with a rise', () => {
  const y = made([[0.1, re], [0.4, re]]), v = namePick(y, 0.4, re, null, rfft);
  assert.ok(v.named != null && Math.abs(v.named - re) <= 0.5, JSON.stringify(v));
  assert.ok(v.gain >= REPICK2.GAIN, JSON.stringify(v));
});

test('no stroke: the ringing note alone does not rise, so it is not written', () => {
  const y = made([[0.1, re]]), v = namePick(y, 0.4, re, null, rfft);
  assert.ok(v.named == null || v.gain < REPICK2.GAIN, JSON.stringify(v));
});

test('another note struck over the ringing one is not named as the ringing note', () => {
  const la = NOTES.la.midi, y = made([[0.1, re], [0.4, la]]), v = namePick(y, 0.4, re, null, rfft);
  assert.ok(v.named == null || Math.abs(v.named - re) > 0.5, JSON.stringify(v));
});

test('judgeRepicks keeps only the named re-picks; the rest are listed, never written', () => {
  const c = { t: 1, key: 're', rise: 9, margin: 9, treble: 9, floor: 0, after: 0.2, up: 3, inTrem: false };
  const C = [{ ...c, named: re + 0.1, gain: 8 }, { ...c, t: 2, named: null, gain: 8 }, { ...c, t: 3, named: re + 7, gain: 9 }];
  const j = judgeRepicks(C, { ...REPICK, ON: true }, REPICK2, NOTES, 0);
  assert.deepEqual(j.kept.map((x) => x.t), [1]);
  assert.deepEqual(j.unnamed.map((x) => x.t), [2, 3]);
});
