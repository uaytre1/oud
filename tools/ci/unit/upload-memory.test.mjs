// Memory of long uploads (2026-12-18, Builder 9): the switches in js/my-songs.js and the reader's worker messages
// (js/upload-worker.js). Each switch is OFF; with one on, the reader must get the very same samples and give the very
// same result. The worker is run here in Node on a short made recording (a few plucked tones), as the page runs it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { UP_EAR_BACK, UP_BANK_LATE, UP_RESAMPLE_WORKER, memSwitch, resampleJS } from '../../../js/my-songs.js';

// the worker's world: self.postMessage (the pitch model is skipped, as the native path does: the reading takes 2 s, not 8)
const posted = [];
globalThis.self = globalThis;
globalThis.postMessage = (m, transfer = []) => posted.push({ m, transfer });
await import('../../../js/upload-worker.js');
const worker = globalThis.onmessage;

// 2.5 s at 44.1 kHz: three plucked tones (re, fa, sol) with three partials, 0.7 s apart
function made() {
  const sr = 44100, x = new Float32Array(Math.round(2.5 * sr)), hz = [146.8, 174.6, 196, 220];
  for (let k = 0; k < 3; k++) {
    const t0 = Math.round((0.5 + 0.7 * k) * sr), f = hz[k % 4];
    for (let i = 0; i < 1.2 * sr && t0 + i < x.length; i++) {
      const t = i / sr, env = Math.exp(-t * 3) * Math.min(1, i / 40);
      x[t0 + i] += env * (0.5 * Math.sin(2 * Math.PI * f * t) + 0.25 * Math.sin(4 * Math.PI * f * t) + 0.12 * Math.sin(6 * Math.PI * f * t));
    }
  }
  return x;
}
const X = made();
const copies = () => ({ y44: X.slice(), y22: resampleJS(X, 44100, 22050), y32: resampleJS(X, 44100, 32000), y16: resampleJS(X, 44100, 16000) });
const same = (a, b) => a.length === b.length && Buffer.compare(Buffer.from(a.buffer, a.byteOffset, a.byteLength), Buffer.from(b.buffer, b.byteOffset, b.byteLength)) === 0;
const strip = (r) => JSON.stringify({ ...r, seconds: 0 }, (k, v) => (typeof v === 'number' && Number.isNaN(v) ? 'NaN' : v));
async function read(extra = {}) {
  const c = copies(), sent = c.y22.slice();
  posted.length = 0;
  await worker({ data: { ...c, neural: { skipCrepe: true }, checkSpeech: false, ...extra } });
  const done = posted.find((p) => p.m.type === 'done');
  assert.ok(done, 'the reader finished: ' + JSON.stringify(posted.find((p) => p.m.type === 'error')?.m));
  return { done, sent };
}

test('upBankLate and upResampleWorker are on in the app (build 914), upEarBack off on its own; a device can turn one on', () => {
  assert.equal(UP_EAR_BACK, false);
  assert.equal(UP_BANK_LATE, true);
  assert.equal(UP_RESAMPLE_WORKER, true);
  assert.equal(memSwitch('upEarBack', UP_EAR_BACK), false);   // no localStorage in Node: the constant
  const ls = globalThis.localStorage, store = new Map();
  globalThis.localStorage = { getItem: (k) => store.get(k) ?? null };
  try {
    store.set('oudcoach.upEarBack', 'true'); assert.equal(memSwitch('upEarBack', UP_EAR_BACK), true);
    store.set('oudcoach.upEarBack', 'false'); assert.equal(memSwitch('upEarBack', true), false);
  } finally { if (ls === undefined) delete globalThis.localStorage; else globalThis.localStorage = ls; }
});

let off = null;
test('UP_EAR_BACK off: the reader\'s message is as before (no sound in it, nothing moved)', async () => {
  const { done } = await read();
  assert.deepEqual(Object.keys(done.m).sort(), ['result', 'type']);
  assert.equal(done.transfer.length, 0);
  assert.ok(done.m.result.notes.length > 0);
  off = strip(done.m.result);
});

test('UP_EAR_BACK on: y22 comes back moved and byte for byte as it was sent; the result is the same', async () => {
  const { done, sent } = await read({ earBack: true });
  assert.ok(done.m.y22 instanceof Float32Array);
  assert.equal(done.transfer.length, 1);
  assert.equal(done.transfer[0], done.m.y22.buffer);
  assert.ok(same(done.m.y22, sent), 'the reader wrote into y22');
  assert.equal(strip(done.m.result), off);
});

test('UP_RESAMPLE_WORKER: the worker makes the copies from the one sound; the same samples and the same result', async () => {
  posted.length = 0;
  const x = X.slice();
  await worker({ data: { x, rate: 44100, neural: { skipCrepe: true }, checkSpeech: false, earBack: true } });
  const done = posted.find((p) => p.m.type === 'done');
  assert.ok(done, JSON.stringify(posted.find((p) => p.m.type === 'error')?.m));
  assert.ok(same(done.m.y22, resampleJS(X, 44100, 22050)), 'y22 made in the worker differs from the page\'s');
  assert.equal(done.m.y22.length, Math.floor(X.length * (22050 / 44100)));   // the page's check of the length
  assert.equal(strip(done.m.result), off);
});
