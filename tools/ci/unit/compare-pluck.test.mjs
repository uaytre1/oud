import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pluckProfile, comparePlucks } from '../../../js/compare-pluck.js';

function pluck({ hz = 196, sr = 44100, decay = 3.1, level = 0.48, second = null, edge = 0.11 } = {}) {
  const y = new Float32Array(Math.round(sr * 2.3));
  for (const onset of [0.15, second].filter((t) => t !== null))
    for (let i = Math.round(onset * sr); i < y.length; i++) {
      const t = (i - Math.round(onset * sr)) / sr,
        r = 2 * Math.PI * hz * t;
      y[i] +=
        level *
        Math.exp(-decay * t) *
        (Math.sin(r) +
          0.22 * Math.sin(2 * r) +
          0.21 * Math.sin(3 * r) +
          edge * Math.exp(-17 * t) * Math.sin(15 * r));
    }
  return y;
}
test('pitch and time to decay are independent of gain and stable at supported rates', () => {
  for (const sr of [22050, 44100, 48000]) {
    const a = pluckProfile(pluck({ sr }), sr),
      b = pluckProfile(pluck({ sr, level: 0.12 }), sr);
    assert.ok(a.ok && b.ok);
    assert.ok(Math.abs(a.hz - 196) < 1.6);
    assert.ok(Math.abs(a.seconds - Math.log(10) / 3.1) < 0.08);
    assert.equal(a.seconds, b.seconds);
    assert.equal(Math.round(a.hz), Math.round(b.hz));
    assert.ok(comparePlucks(a, b).matched);
  }
});
test('there is no value verdict for a mismatch, silence or damaged input', () => {
  const p = pluckProfile(pluck(), 44100);
  const q = pluckProfile(pluck({ hz: 220 }), 44100);
  assert.equal(comparePlucks(p, q).matched, false);
  for (const x of [
    new Float32Array(44100),
    new Float32Array(44100).fill(1),
    new Float32Array(44100).fill(NaN),
    pluck().slice(0, 3000),
  ]) {
    const r = pluckProfile(x, 44100);
    assert.equal(r.ok, false);
    assert.equal(comparePlucks(p, r), null);
  }
});
test('a second pick spoils single-pluck metrics; a different decay gets its own result', () => {
  const a = pluckProfile(pluck(), 44100),
    b = pluckProfile(pluck({ decay: 5.0 }), 44100);
  const twice = pluckProfile(pluck({ second: 0.84 }), 44100);
  assert.ok(!twice.ok);
  assert.ok(comparePlucks(a, b).message.includes('A took'));
  assert.ok(a.seconds > b.seconds);
});
