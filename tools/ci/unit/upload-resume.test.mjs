// UPLOAD_RESUME (js/upload-resume.js): the switch, the order of the steps, and the fingerprint of the sound.
import test from 'node:test';
import assert from 'node:assert/strict';
import { UPLOAD_RESUME, resumeOn, pastStep, fingerprint, RESUME_STEPS } from '../../../js/upload-resume.js';

test('the switch is on, and a device can turn it off', () => {
  assert.equal(UPLOAD_RESUME, true);
  assert.equal(resumeOn(), true);   // no localStorage in Node: the constant
  const ls = globalThis.localStorage, store = new Map();
  globalThis.localStorage = { getItem: (k) => store.get(k) ?? null };
  try {
    store.set('oudcoach.uploadResume', 'false'); assert.equal(resumeOn(), false);
    store.set('oudcoach.uploadResume', 'true'); assert.equal(resumeOn(), true);
  } finally { if (ls === undefined) delete globalThis.localStorage; else globalThis.localStorage = ls; }
});

test('a saved step means every step up to it is done', () => {
  assert.deepEqual(RESUME_STEPS, ['read', 'ear', 'trem']);
  assert.equal(pastStep(null, 'ear'), false);
  assert.equal(pastStep('read', 'ear'), false);
  assert.equal(pastStep('ear', 'ear'), true);
  assert.equal(pastStep('ear', 'trem'), false);
  assert.equal(pastStep('trem', 'ear'), true);
  assert.equal(pastStep('trem', 'trem'), true);
});

test('the fingerprint follows the sound, its rate and the build, not anything else', async () => {
  const x = new Float32Array(48000).map((_, i) => Math.sin(i / 7) * 0.3);
  const a = await fingerprint(x, 48000, 'b1'), b = await fingerprint(x.slice(), 48000, 'b1');
  assert.equal(a, b);
  const y = x.slice(); y[1234] += 1e-6;
  assert.notEqual(await fingerprint(y, 48000, 'b1'), a);
  assert.notEqual(await fingerprint(x, 44100, 'b1'), a);
  assert.notEqual(await fingerprint(x, 48000, 'b2'), a);
  assert.equal(await fingerprint(new Float32Array(0), 48000, 'b1'), null);
});
