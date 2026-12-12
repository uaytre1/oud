// js/my-songs.js: the upload's own steps that need no browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resampleJS, resampleDirect } from '../../../js/my-songs.js';

// UP_RESAMPLE: every step down is the windowed-sinc filter; the polyphase form equals the direct one, and a tone above the
// new Nyquist is taken out (Chromium's OfflineAudioContext folded a 12 kHz tone into 16 kHz at full level)
test('resampleJS: polyphase equals the direct form; highs above the new Nyquist are filtered out', () => {
  const x = Float32Array.from({ length: 44100 }, (_, i) => Math.sin(i * 0.37) * 0.5 + Math.sin(i * 0.011) * 0.3);
  for (const s of [22050, 32000, 16000]) {
    const a = resampleJS(x, 44100, s), b = resampleDirect(x, 44100, s);
    assert.equal(a.length, b.length);
    let d = 0; for (let i = 0; i < a.length; i++) d = Math.max(d, Math.abs(a[i] - b[i]));
    assert.ok(d < 1e-6, `${s}: ${d}`);
  }
  const tone = Float32Array.from({ length: 44100 }, (_, i) => 0.5 * Math.sin(2 * Math.PI * 12000 * i / 44100));
  const y = resampleJS(tone, 44100, 16000).slice(2000, -2000), rms = Math.sqrt(y.reduce((s, v) => s + v * v, 0) / y.length);
  assert.ok(rms < 0.001, `12 kHz at 16 kHz: rms ${rms}`);
});
