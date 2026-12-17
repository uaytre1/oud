import { test } from 'node:test';
import assert from 'node:assert/strict';
import { uploadReceipt, UPLOAD_RECEIPT, interruptedMessage, readCleanedTrack } from '../../../js/upload-recovery.js';

function storage() {
  const v = new Map();
  return { getItem: k => v.get(k) ?? null, setItem: (k, d) => v.set(k, d), removeItem: k => v.delete(k) };
}
const made = new Date(12345000).toISOString();

test('an interrupted tab restores exactly one stage, without a name or recording', () => {
  const host = { sessionStorage: storage(), localStorage: storage() };
  const store = uploadReceipt(host);
  store.mark(made, 'open');
  store.mark(made, 'ear');
  assert.equal(host.localStorage.getItem(UPLOAD_RECEIPT), null);
  assert.equal(uploadReceipt({ ...host, sessionStorage: storage() }).take(), null);
  const mark = uploadReceipt(host).take();
  assert.deepEqual(Object.keys(mark).sort(), ['again', 'at', 'made', 'step']);
  assert.match(interruptedMessage(mark), /checking the notes.+same file/);
  assert.equal(store.take(), null);
});

test('native relaunch can lose session storage, and a re-read keeps its recovery advice', () => {
  const host = { location: { protocol: 'capacitor:' }, sessionStorage: storage(), localStorage: storage() };
  const r = uploadReceipt(host);
  r.mark(made, 'save', true);
  const restarted = uploadReceipt({ ...host, sessionStorage: storage() });
  assert.match(interruptedMessage(restarted.take()), /My songs.+Read again/);
  assert.equal(restarted.take(), null);
});

test('an older job cannot consume a newer receipt, and completion clears it', () => {
  const host = { Capacitor: { isNativePlatform: () => true }, sessionStorage: storage(), localStorage: storage() };
  const r = uploadReceipt(host);
  r.mark(made, 'ear');
  r.clear('some other job');
  assert.equal(r.take().made, made);
  r.mark(made, 'read');
  r.clear(made);
  assert.equal(r.take(), null);
});

test('bad, stale or blocked storage never prevents an upload', () => {
  const host = { sessionStorage: storage() };
  let now = 1000;
  const r = uploadReceipt(host, () => now);
  r.mark(made, 'read');
  now += 86400001;
  assert.equal(r.take(), null);
  for (const str of ['<bad>', 'null', JSON.stringify({ made, at: now, step: 'constructor' })]) {
    host.sessionStorage.setItem(UPLOAD_RECEIPT, str);
    assert.equal(r.take(), null);
    assert.equal(host.sessionStorage.getItem(UPLOAD_RECEIPT), null);
  }
  for (const s of [{ get sessionStorage() { throw Error(); } }, { sessionStorage: { setItem() { throw Error(); } } }]) {
    const safe = uploadReceipt(s);
    safe.mark(made, 'read');
    assert.equal(safe.take(), null);
    safe.clear(made);
  }
});

const pcm = (samples, done) => {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((x, i) => data.writeInt16LE(x, i * 2));
  return { count: samples.length, data: data.toString('base64'), done };
};
const read = (parts, count = 3, expected = 3, alive = () => true) =>
  readCleanedTrack({ readCleanedChunk: async () => parts.shift() }, 'test', count, expected, alive);

test('complete native PCM preserves sign and sample order across chunks', async () => {
  const actual = await read([pcm([-32768], false), pcm([0, 32767], true)]);
  assert.deepEqual([...actual], [-1, 0, 32767 / 32768]);
});
test('short, overlong, corrupt or stalled native reads cannot silently pad a recording', async () => {
  for (const parts of [
    [pcm([1], true)], [pcm([1], false)], [pcm([], false)], [pcm([1, 2, 3, 4], true)],
    [{ ...pcm([2], true), count: 3 }], [{ data: 'AA==', count: 1, done: true }],
  ]) await assert.rejects(read(parts), /Incomplete audio/);
  for (const n of [0, -2, 9, NaN, Infinity, 44100 * 301]) await assert.rejects(read([], n), /Incomplete audio/);
  assert.equal(await read([], 3, 3, () => false), null);
  let alive = true;
  assert.equal(await readCleanedTrack({ readCleanedChunk() { alive = false; return pcm([1, 2, 3], true); } }, 'test', 3, 3, () => alive), null);
});
