// SAFE (js/safe.js): an upload is never lost, never doubled, never silent. The real upload screen (js/my-songs.js
// createUpload) runs here on a small made page: only the browser's own parts (the page, the sound decoder, the worker, the
// database) are stand-ins, so each test is red when its switch is off.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

// ---- the stand-ins
class El {
  constructor(tag = 'div') { this.tag = tag; this.kids = []; this.attrs = {}; this.on = {}; this.style = {}; this.dataset = {}; this.hidden = false; this.text = ''; this.className = ''; this.isConnected = true;
    const set = new Set(); this.classList = { add: (...x) => x.forEach((y) => set.add(y)), remove: (...x) => x.forEach((y) => set.delete(y)), toggle: (x, on) => (on ? set.add(x) : set.delete(x)), contains: (x) => set.has(x), replace() {} }; }
  append(...x) { this.kids.push(...x); } replaceWith() {} setAttribute(k, v) { this.attrs[k] = v; } removeAttribute(k) { delete this.attrs[k]; } getAttribute(k) { return this.attrs[k] ?? null; }
  addEventListener(k, f) { (this.on[k] ||= []).push(f); } contains() { return false; } focus() {} querySelector() { return null; } querySelectorAll() { return []; }
  set innerHTML(v) { this.kids = []; this.text = String(v).replace(/<[^>]*>/g, ' '); } get innerHTML() { return this.text; }
  set textContent(v) { this.text = String(v); this.kids = []; } get textContent() { return this.text + this.kids.map((k) => ' ' + (k.textContent ?? k)).join(''); }
  get children() { return this.kids.filter((k) => k instanceof El); }
  all() { return [this, ...this.kids.flatMap((k) => (k.all ? k.all() : []))]; }
  async click() { for (const f of this.on.click || []) await f({}); }
}
const memStore = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m }; };
// a very small IndexedDB: enough for js/my-songs.js, js/media.js, js/takes.js and js/upload-resume.js
export const db = { stores: new Map(), refuse: null, late: 0 };
const later = (f) => setTimeout(f, 0);
const idb = { open(name) {
  const q = {}; later(() => {
    if (db.refuse === 'open') { q.error = new DOMException('A mutation operation was attempted', 'InvalidStateError'); q.onerror?.(); return; }
    const mk = (s) => { const k = name + '/' + s; if (!db.stores.has(k)) db.stores.set(k, new Map()); return db.stores.get(k); };
    q.result = { createObjectStore: (s) => mk(s), close() {}, transaction(s) {
      const t = { error: null }, data = mk(s), undo = new Map(data); let open = 0, dead = false;
      const abort = (e) => { if (dead) return; dead = true; data.clear(); undo.forEach((v, k) => data.set(k, v)); t.error = e || null; later(() => t.onabort?.()); };
      const req = (f, wait = 0) => { open++; const r = {}; setTimeout(() => { if (dead) return; r.result = f(); r.onsuccess?.({ target: r }); open--; later(() => { if (!open && !dead) { dead = true; t.oncomplete?.(); } }); }, wait); return r; };
      const key = (v, k) => k ?? v.id ?? v.key, str = (k) => (Array.isArray(k) ? JSON.stringify(k) : k);
      const put = (v, k) => { if (db.refuse === 'songs' && s === 'songs') { const e = new DOMException('Encountered full disk while opening backing store', 'QuotaExceededError'); throw e; } if (db.refuse === 'abort') { req(() => 0); later(() => abort(null)); return {}; } return req(() => { data.set(str(key(v, k)), structuredClone(v)); }); };
      const store = { transaction: { abort }, put, add: put, get: (k) => req(() => data.get(str(k))), getKey: (k) => req(() => (data.has(str(k)) ? k : undefined)), getAll: () => req(() => [...data.values()], s === 'songs' ? db.late : 0), delete: (k) => req(() => data.delete(str(k))), clear: () => req(() => data.clear()), count: () => req(() => data.size), openCursor: () => { if (db.refuse === 'read') throw new DOMException('Connection to Indexed Database server lost', 'UnknownError'); const L = [...data.values()]; let i = 0; const r = {}; const step = () => { open++; setTimeout(() => { r.result = i < L.length ? { value: L[i++], continue: step } : null; r.onsuccess?.({ target: r }); open--; later(() => { if (!open && !dead) { dead = true; t.oncomplete?.(); } }); }, 0); }; step(); return r; } };
      t.objectStore = () => store; t.abort = () => abort(null); return t;
    } };
    q.onupgradeneeded?.(); q.onsuccess?.();
  }); return q;
} };
// locks as the browser's: exclusive, in order of asking, given back when the holder's promise ends
const held = new Map(), queue = new Map();
const locks = { request(name, opt, fn) { if (typeof opt === 'function') { fn = opt; opt = {}; }
  return new Promise((res, rej) => { const go = () => { let r; try { r = fn({ name }); } catch (e) { rej(e); return; } held.set(name, r); Promise.resolve(r).then(res).finally(() => { held.delete(name); const n = queue.get(name)?.shift(); if (n) n(); }); };
    if (!held.has(name)) return later(go); const q = queue.get(name) || queue.set(name, []).get(name); q.push(go);
    opt.signal?.addEventListener('abort', () => { const i = q.indexOf(go); if (i >= 0) { q.splice(i, 1); rej(new DOMException('Aborted', 'AbortError')); } }); }); } };
export const letLockGo = (name) => { const g = [...held.keys()].filter((k) => k.startsWith(name)); g.forEach((k) => { held.delete(k); const n = queue.get(k)?.shift(); if (n) n(); }); return g.length; };
const reading = () => ({ notes: [[0, 're', 1], [0.5, 'mi', 1], [1, 'fa', 1], [1.5, 'sol', 1]], levels: [1, 1, 1, 1], start: 0.2, end: 2.5, offset: 0, shift: 0, maqam: 'Bayati on Re', maqamFamily: 'Bayati', tonic: 're', tremolo: [], suggestions: world.suggest ? [{ kind: 'ADD', t: 0.8, key: 'fa' }] : [] });
export const world = { worker: 'done', said: [], saved: [], workers: [] };
class FakeWorker { constructor(u) { this.u = String(u); world.workers.push(this); } terminate() { this.ended = true; }
  postMessage(m) { const w = world.worker; if (/ear-worker/.test(this.u)) { if (m.life) hold(m.life).then(() => this.onmessage?.({ data: { alive: true } })); return; } if (m.x) world.sent = m; setTimeout(async () => { if (this.ended) return;
    if (w === 'load') return this.onerror?.({}); if (w === 'throw') return this.onerror?.({ message: 'Uncaught RangeError: Array buffer allocation failed' });
    if (m.life) { await new Promise((r) => { locks.request(m.life, () => { r(); return new Promise(() => {}); }); }); this.onmessage?.({ data: { type: 'alive' } }); }
    if (w === 'silent') return; if (w === 'raw') return this.onmessage?.({ data: { type: 'error', message: "Cannot read properties of undefined", raw: true } });
    if (w === 'hold') { this.finish = () => this.onmessage?.({ data: { type: 'done', result: reading(), y22: new Float32Array(Math.floor(m.x.length * 22050 / m.rate)) } }); return; }
    this.onmessage?.({ data: { type: 'done', result: reading(), y22: new Float32Array(Math.floor(m.x.length * 22050 / m.rate)) } }); }, 5); } }
class FakeOAC { decodeAudioData(b) { const n = 44100 * 3, d = new Float32Array(n).map((_, i) => Math.sin(i / (5 + b.byteLength % 7))); return Promise.resolve({ numberOfChannels: 1, length: n, sampleRate: 44100, getChannelData: () => d.slice() }); } }
const put = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
put('indexedDB', idb); put('Worker', FakeWorker); put('window', globalThis); globalThis.OfflineAudioContext = FakeOAC;
put('document', { activeElement: null, body: new El(), createElement: (t) => new El(t), querySelector: () => null, addEventListener() {} });
put('requestAnimationFrame', () => 0); put('MutationObserver', class { observe() {} disconnect() {} });
globalThis.scrollTo ??= () => {};
{ const real = setInterval; put('setInterval', (...a) => { const t = real(...a); t.unref?.(); return t; }); }   // a failed test never keeps the run open

const { createUpload, mySongs } = await import('../../../js/my-songs.js');
const { mediaStore } = await import('../../../js/media.js');
const { NOTES } = await import('../../../js/notes.js');
const { SAFE, updateWaits, hold } = await import('../../../js/safe.js');

let box, view;
const wait = (ms = 5) => new Promise((r) => setTimeout(r, ms));
export const until = async (f, ms = 3000) => { const t = Date.now(); for (;;) { const v = await f(); if (v) return v; if (Date.now() - t > ms) throw new Error('waited in vain for ' + f); await wait(5); } };
const off = (key, fn) => async () => { const was = SAFE[key]; SAFE[key] = false; try { await fn(); } finally { SAFE[key] = was; } };
function screen({ build = 'b1' } = {}) {
  box = new El(); view = new El(); const file = new El(), els = { '#upBody': box, '#uploadView': view, '#upFile': file };
  const el = (t, c = '', html = '') => { const e = new El(t); e.className = c; if (html) e.innerHTML = html; return e; };
  return createUpload({ $: (q) => els[q] || null, el, go() {}, toast: (m) => world.said.push(m), awake: { on() {}, off() {} }, onSaved: (s) => world.saved.push(s.id), onPreview() {}, NOTES, build: () => build });
}
const text = () => box.textContent.replace(/\s+/g, ' '), button = (re) => box.all().find((e) => e.tag === 'button' && re.test(e.textContent));
const ended = () => until(() => /Your song is ready/.test(text()) || box.all().some((e) => e.className === 'up-error'));
const clip = (n = 1000, name = 'my taqsim.m4a') => new File([new Uint8Array(n)], name, { type: 'audio/mp4' });
beforeEach(() => { db.stores.clear(); db.refuse = null; db.late = 0; held.clear(); queue.clear(); Object.assign(world, { worker: 'done', said: [], saved: [], workers: [] }); put('sessionStorage', memStore()); put('localStorage', memStore()); put('navigator', { locks }); });

test('the made page runs an upload to its end', async () => {
  const up = screen(); up.start(clip()); await ended();
  assert.match(text(), /Your song is ready/); assert.equal((await mySongs.all()).length, 1);
});

// ---- SAVE_AGAIN
for (const how of ['songs', 'abort']) {
  const tryIt = async () => { const up = screen(); up.start(clip()); await until(() => world.workers.length); db.refuse = how; await until(() => box.all().some((e) => e.className === 'up-error')); };
  test(`a refused save (${how}) keeps the finished song and saves it by a tap`, async () => {
    await tryIt(); assert.match(text(), /did not save it/); assert.equal((await mySongs.all()).length, 0);
    db.refuse = null; await button(/Save again/).click(); assert.match(text(), /Your song is ready/);
    const [r] = await mySongs.all(); assert.equal(r.song.versions[0].passes[0].notes.length, 4); assert.ok(r.song.versions[0].media, 'its recording is linked'); assert.ok((await mediaStore.get(r.id + ':upload'))?.blob);
  });
}
test('off: the browser\'s own words, and no way to save', off('SAVE_AGAIN', async () => {
  const up = screen(); up.start(clip()); await until(() => world.workers.length); db.refuse = 'songs'; await ended();
  assert.match(text(), /backing store/); assert.ok(!button(/Save again/));
}));

// ---- UNSAVED_KEPT: a finished song the phone refused, and then another file is chosen
const unsavedThen = async (full, yes) => { const asked = []; put('confirm', (m) => { asked.push(m); return yes; }); const up = screen(); up.start(clip(1000, 'first one.m4a')); await until(() => world.workers.length); db.refuse = 'songs'; await ended();
  if (!full) db.refuse = null; world.said = []; world.worker = 'done'; const p = up.start(clip(2000, 'second one.m4a')); await p; await ended(); await wait(20); const t = text(); db.refuse = null; return { asked, t, up, songs: async () => (await mySongs.all()).map((r) => r.song.title).sort() }; };
test('an unsaved finished song is saved before another file is read, and he is told', async () => {
  const r = await unsavedThen(false, false); assert.deepEqual(await r.songs(), ['first one', 'second one']); assert.equal(r.asked.length, 0); assert.match(world.said.join(), /“first one” is ready in Songs/); assert.match(r.t, /Your song is ready second one/);
});
test('still no room: he is asked, and No keeps the finished song', async () => {
  const r = await unsavedThen(true, false); assert.equal(r.asked.length, 1); assert.match(r.asked[0], /“first one” is not saved/); assert.equal(world.workers.length, 1, 'the other file is not read'); assert.match(r.t, /did not save it/);
  await button(/Save again/).click(); assert.deepEqual(await r.songs(), ['first one']);
});
test('still no room: Yes gives it up and reads the other file', async () => {
  const r = await unsavedThen(true, true); assert.equal(r.asked.length, 1); assert.equal(world.workers.length, 2); assert.match(r.t, /did not save it/); await button(/Save again/).click(); assert.deepEqual(await r.songs(), ['second one']);
});
test('off: the finished song is replaced without a word', off('UNSAVED_KEPT', async () => { const r = await unsavedThen(false, false); assert.deepEqual(await r.songs(), ['second one']); assert.equal(r.asked.length + world.said.length, 0); }));

// ---- ONE_READING
const second = async (n) => { world.worker = 'hold'; const up = screen(); up.start(clip(1000, 'first one.m4a')); await until(() => world.workers[0]?.finish);
  up.start(clip(2000, 'second one.m4a')); await wait(60); await until(() => world.workers[n - 1]?.finish); world.workers.forEach((w) => w.finish()); await until(async () => (await mySongs.all()).length); await ended(); return (await mySongs.all()).map((r) => r.song.title); };
test('a second recording never drops the one being read, and says so', async () => { assert.deepEqual(await second(1), ['first one']); assert.match(world.said.join(), /Another recording is being read/); });
test('off: the first is dropped without a word', off('ONE_READING', async () => { assert.deepEqual(await second(2), ['second one']); assert.equal(world.said.length, 0); }));

// ---- UPDATE_WAITS (the bar itself is in js/app.js; the page test is tools/lab/ui-tests/upload-safe.cjs)
test('an update waits for a running reading, and only for that', async () => {
  world.worker = 'hold'; const up = screen(); up.start(clip()); await until(() => world.workers[0]?.finish);
  assert.match(updateWaits(up.busy()), /still being read/); world.workers[0].finish(); await ended(); assert.equal(updateWaits(up.busy()), '');
});
// UNSAVED_WAITS and UNSAVED_SAID: a finished song the phone refused lives only in this page
const unsaved = async () => { const up = screen(); up.start(clip()); await until(() => world.workers.length); db.refuse = 'songs'; await ended(); await wait(20); return up; };
const reopened = async (dies = true) => { put('sessionStorage', memStore()); if (dies) letLockGo('oud.upload.'); const next = screen(), said = await next.recoverClosed(); next.render(); return said; };
test('an update waits for a finished song that is not saved, and goes on once it is', async () => {
  const up = await unsaved(); assert.equal(up.busy(), false); assert.match(updateWaits(up.busy(), up.unsaved()), /not saved yet.*Save again/);
  db.refuse = null; await button(/Save again/).click(); assert.equal(updateWaits(up.busy(), up.unsaved()), '');
});
test('off: the update goes and the song with it', off('UNSAVED_WAITS', async () => { const up = await unsaved(); assert.equal(updateWaits(up.busy(), up.unsaved()), ''); }));
test('closed with a finished song that was not saved: the next start says so, once', async () => {
  await unsaved(); db.refuse = null; assert.equal(await reopened(), true); assert.match(text(), /The app was closed while saving your song\..*Choose the same file/); assert.equal(await reopened(), false);
});
test('loaded again with such a song: said too', async () => { await unsaved(); db.refuse = null; const next = screen(); assert.equal(next.recover(), true); next.render(); assert.match(text(), /The app restarted while saving your song/); });
test('another tab that still holds such a song is left alone', async () => { await unsaved(); db.refuse = null; assert.equal(await reopened(false), false); assert.ok(localStorage.getItem('oud.upload.closed.v1')); });
test('saved after all, or given up: nothing is left behind', async () => {
  const nothing = () => { assert.equal(localStorage.getItem('oud.upload.closed.v1'), null); assert.equal(sessionStorage.m.size, 0); assert.ok(![...held.keys()].some((k) => k.startsWith('oud.upload.'))); };
  await unsaved(); db.refuse = null; await button(/Save again/).click(); await wait(20); nothing();
  db.stores.clear(); world.workers = []; const up = await unsaved(); put('confirm', () => { db.refuse = null; return true; }); await up.start(clip(2000, 'second one.m4a')); await wait(20); assert.deepEqual((await mySongs.all()).map((r) => r.song.title), ['second one']); nothing();
});
test('off: nothing is said at the next start', off('UNSAVED_SAID', async () => { await unsaved(); db.refuse = null; assert.equal(await reopened(), false); }));
test('off: the update goes at once', off('UPDATE_WAITS', () => assert.equal(updateWaits(true), '')));

// ---- KEPT_TRUE
const { UPLOAD_RECEIPT } = await import('../../../js/upload-recovery.js');
const { saveStep } = await import('../../../js/upload-resume.js');
const stopped = async (kept, build = 'b1') => { sessionStorage.setItem(UPLOAD_RECEIPT, JSON.stringify({ made: new Date().toISOString(), at: Date.now(), step: 'ear', again: false }));
  if (kept) await saveStep(`abc|44100|9|${kept}|300|false|false`, 'read', reading()); const up = screen({ build }); assert.equal(up.recover(), true); up.render(); await wait(150); return text(); };
test('a stop says the notes were kept only when this build kept them', async () => {
  assert.match(await stopped('b1'), /The app restarted.*were kept/); db.stores.clear();
  assert.doesNotMatch(await stopped(null), /were kept/); assert.doesNotMatch(await stopped('b0'), /were kept/);
});
test('off: it is said although nothing was kept', off('KEPT_TRUE', async () => assert.match(await stopped(null), /were kept/)));

// ---- WORKER_LIFE and PLAIN_WORDS
const reads = async (w) => { world.worker = w; const up = screen(); up.start(clip()); await until(() => world.workers.length); await wait(80); return up; };
const tryAgain = async () => { world.worker = 'done'; await button(/Try again/).click(); await until(() => /Your song is ready/.test(text())); assert.equal((await mySongs.all()).length, 1); };
test('a reader that ends without a word is noticed, said, and the same file is tried again', async () => {
  const up = await reads('silent'); assert.equal(up.busy(), true); assert.equal(letLockGo('oud.reader.'), 1); await ended();
  assert.match(text(), /The reading stopped before it was finished/); await tryAgain();
});
test('a reader that finishes is never called dead', async () => { const up = screen(); up.start(clip()); await ended(); letLockGo('oud.reader.'); await wait(40); assert.match(text(), /Your song is ready/); });
test('off: it waits for ever', off('WORKER_LIFE', async () => { const up = await reads('silent'); assert.equal(letLockGo('oud.reader.'), 0); await wait(60); assert.equal(up.busy(), true); }));
for (const [w, re, was] of [['throw', /The reading stopped/, /RangeError/], ['raw', /The reading stopped/, /Cannot read properties/], ['load', /could not load/, /The analysis stopped\./]]) {
  test(`a reader that breaks (${w}) says it in plain words and can be tried again`, async () => { await reads(w); await ended(); assert.match(text(), re); assert.doesNotMatch(text(), was); await tryAgain(); });
  test(`off (${w}): the browser's words, no way on`, off('PLAIN_WORDS', async () => { await reads(w); await ended(); assert.match(text(), was); assert.ok(!button(/Try again/)); }));
}

// ---- EAR_LIFE: the second listening's process holds a lock too; this one never answers
let n = 0;
const rated = async () => { const { rateAsync } = await import('../../../js/ear.js?n=' + (++n)); const { rate } = await import('../../../js/ear-rate.js');
  const x = new Float32Array(22050).map((_, i) => Math.sin(i / 9) * Math.exp(-i / 6000)), y = x.map((v) => v * 0.9); let got; rateAsync(x, y).then((r) => { got = r; }); await until(() => held.size || !SAFE.EAR_LIFE); await wait(30);
  assert.equal(got, undefined); letLockGo('oud.ear.'); await wait(400); return [got, rate(x, y)]; };
test('a second listening that ends without a word: the same rating is made on the page', async () => { const [got, same] = await rated(); assert.deepEqual(got, same); });
test('off: the rating never comes', off('EAR_LIFE', async () => { const [got] = await rated(); assert.equal(got, undefined); }));

// ---- RESTART_SAID: the page is closed (its locks and its session storage go), and the app is opened again
const closeWhile = async (dies = true) => { world.worker = 'hold'; const up = screen(); up.start(clip()); await until(() => world.workers[0]?.finish); await wait(20);
  put('sessionStorage', memStore()); if (dies) letLockGo('oud.upload.'); const next = screen(); const boot = next.recover(), later = await next.recoverClosed(); next.render(); return { boot, later, next }; };
test('closed while reading: the next start says so, once', async () => {
  const r = await closeWhile(); assert.equal(r.boot, false); assert.equal(r.later, true); assert.match(text(), /The app was closed while finding the notes\. Choose the same file/);
  assert.equal(await screen().recoverClosed(), false);
});
test('another tab that still reads is left alone', async () => { const r = await closeWhile(false); assert.equal(r.later, false); assert.ok(localStorage.getItem('oud.upload.closed.v1')); });
test('a finished upload leaves nothing behind', async () => { const up = screen(); up.start(clip()); await ended(); await wait(20); assert.equal(localStorage.getItem('oud.upload.closed.v1'), null); assert.equal(held.has('oud.upload.'), false); });
test('off: nothing is said', off('RESTART_SAID', async () => { const r = await closeWhile(); assert.equal(r.later, false); assert.doesNotMatch(text(), /closed/); }));

// ---- NO_ORPHAN
const orphan = async (id, refuse = null) => { await mediaStore.put('my-abc:upload', new Blob([new Uint8Array(50)]), 'x'); await mediaStore.put('my-other:upload', new Blob([new Uint8Array(50)]), 'y');
  sessionStorage.setItem(UPLOAD_RECEIPT, JSON.stringify({ made: new Date().toISOString(), at: Date.now(), step: 'save', again: false, id })); db.refuse = refuse; const up = screen(); up.recover(); up.render(); await wait(120); db.refuse = null; return [!!await mediaStore.get('my-abc:upload'), !!await mediaStore.get('my-other:upload')]; };
test('a recording whose song was never saved is taken away, and only that one', async () => { assert.deepEqual(await orphan('my-abc'), [false, true]); });
test('a recording is never taken away when its song is there, or when the store cannot be read', async () => {
  await mySongs.save({ id: 'my-abc', at: 1, song: { title: 'x', versions: [{ passes: [{ notes: [] }] }] } }); assert.deepEqual(await orphan('my-abc'), [true, true]);
  db.stores.clear(); assert.deepEqual(await orphan('my-abc', 'open'), [true, true]);
});
test('an upload that is stopped while saving names its recording in the receipt', async () => { const up = screen(); let seen = null; const real = sessionStorage.setItem; sessionStorage.setItem = (k, v) => { if (/"save"/.test(v)) seen = JSON.parse(v); real(k, v); }; up.start(clip()); await ended(); assert.match(seen.id, /^my-[a-z0-9]+$/); });
test('off: it stays', off('NO_ORPHAN', async () => { assert.deepEqual(await orphan('my-abc'), [true, true]); }));

// ---- SAME_FILE
const twice = async () => { for (let i = 0; i < 2; i++) { const up = screen(); up.start(clip()); await ended(); } return (await mySongs.all()).length; };
test('the same recording twice is one song, and he is told', async () => { assert.equal(await twice(), 1); assert.match(world.said.join(), /You already made this song: “my taqsim”/); assert.equal(world.workers.length, 1, 'it is not read again'); });
test('another recording, or another build, is read', async () => { screen().start(clip(1000)); await ended(); screen().start(clip(1001)); await ended(); screen({ build: 'b2' }).start(clip(1000)); await ended(); assert.equal((await mySongs.all()).length, 3); });
test('off: two equal songs', off('SAME_FILE', async () => assert.equal(await twice(), 2)));
// ---- STORAGE_FIRST
test('no storage at all is said before the reading', async () => { db.refuse = 'open'; screen().start(clip()); await ended(); assert.match(text(), /does not let the app keep songs/); assert.equal(world.workers.length, 0); });
test('off: it is read first and then lost', off('STORAGE_FIRST', async () => { db.refuse = 'open'; screen().start(clip()); await ended(); assert.ok(world.workers.length > 0); }));
// ---- UNHEARD_SAID: here the oud sound cannot be loaded, as offline
const deaf = async () => { world.suggest = true; try { screen().start(clip()); await ended(); } finally { world.suggest = false; } return text(); };
test('a song whose second listening did not run says so', async () => { assert.match(await deaf(), /could not be checked a second time/); assert.equal((await mySongs.all())[0].log.unheard, true); });
test('off: nothing is said', off('UNHEARD_SAID', async () => assert.doesNotMatch(await deaf(), /could not be checked/)));

// ---- LATE_SONGS (the list itself is in js/app.js; the page test is tools/lab/ui-tests/upload-safe.cjs)
const slow = async () => { await mySongs.save({ id: 'my-a', at: 1, song: { versions: [] } }); db.late = 2300; let came = null; const first = await mySongs.all((v) => { came = v; }); assert.deepEqual(first, []); await wait(900); return came; };
test('songs that storage gives late still come', async () => assert.equal((await slow())?.length, 1));
test('songs given in time are not given twice', async () => { await mySongs.save({ id: 'my-a', at: 1, song: { versions: [] } }); let came = null; assert.equal((await mySongs.all((v) => { came = v; })).length, 1); await wait(30); assert.equal(came, null); });
test('off: they are lost from sight', off('LATE_SONGS', async () => assert.equal(await slow(), null)));

// ---- TAKES_UNREAD (the words are in js/app.js)
test('takes that cannot be read are not "no takes"', async () => { const { takes } = await import('../../../js/takes.js');
  assert.deepEqual(await takes.list(), []); assert.equal(takes.unread, false); db.refuse = 'read'; assert.deepEqual(await takes.list(), []); assert.equal(takes.unread, true); db.refuse = null; await takes.list(); assert.equal(takes.unread, false); });

// ---- Write what I play: the real js/coach.js on the same made page
const { createCoach } = await import('../../../js/coach.js');
const els = new Map();
async function writer({ full = false } = {}) {
  globalThis.ResizeObserver ||= class { observe() {} unobserve() {} disconnect() {} };
  // the ear exercises (js/ear-exercises.js) build onto the Call and response screen when the coach is made: its parts are there too
  // (only while the coach is made: afterwards a missing part is missing again, as in the other tests)
  const was = El.prototype.querySelector; El.prototype.before = El.prototype.after = () => {};
  El.prototype.querySelector = function (x) { const kids = this.parts ||= new Map(); if (!kids.has(x)) kids.set(x, new El()); return kids.get(x); };
  const $ = (q) => { if (!els.has(q)) els.set(q, new El()); return els.get(q); }; els.clear();
  const said = [], listener = { start: async () => true, stop() {} };
  const store = { get: (k, d) => { const v = localStorage.getItem('oudcoach.' + k); return v == null ? d : JSON.parse(v); }, set: (k, v) => { if (writer.full) return false; localStorage.setItem('oudcoach.' + k, JSON.stringify(v)); return true; } };
  writer.full = full;
  const c = createCoach({ $, $$: () => [], el: (t) => new El(t), store, listener, audioCtx: () => ({}), playNote() {}, stopAll() {}, nameOf: () => ({ ar: '' }), NOTES, SONGS: [], buildPass: () => ({ notes: [] }), useSong: (x) => x, neckSVG: () => '', neckX: () => 0, neckY: () => 0, NECK: {}, go() {}, toast: (m) => said.push(m), setSong() {}, ctx: () => ({}), refHz: () => 440, dayNote() {} });
  El.prototype.querySelector = was;
  c.write.render();
  return { w: c.write, said, phrases: () => store.get('myPhrases', []), play: async () => { await c.write.start(); [62, 64, 65, 67].forEach((midi, i) => listener.onNote({ t: i * 0.5, midi, spread: 0 })); c.write.stop(true); } };
}
test('Save tapped twice is one phrase; played again it is two', async () => { const x = await writer(); await x.play(); x.w.save(); x.w.save(); assert.equal(x.phrases().length, 1); assert.match(x.said.at(-1), /Already saved/); await x.play(); x.w.save(); assert.equal(x.phrases().length, 2); });
test('off: two equal phrases', off('WRITE_ONCE', async () => { const x = await writer(); await x.play(); x.w.save(); x.w.save(); assert.equal(x.phrases().length, 2); }));
test('a phrase the phone did not keep is never called saved, and can be saved later', async () => { const x = await writer({ full: true }); await x.play(); x.w.save(); assert.match(x.said.at(-1), /did not save the phrase/); writer.full = false; x.w.save(); assert.equal(x.phrases().length, 1); assert.match(x.said.at(-1), /Saved as phrase 1/); });
test('off: it is called saved', off('WRITE_TRUE', async () => { const x = await writer({ full: true }); await x.play(); x.w.save(); assert.match(x.said.at(-1), /^Saved as phrase/); assert.equal(x.phrases().length, 0); }));
test('notes not saved yet are there after the page is opened again, saved ones are not', async () => { const x = await writer(); await x.play(); const y = await writer(); assert.deepEqual(y.w.notes.map((n) => n.midi), [62, 64, 65, 67]); y.w.save(); assert.equal(y.phrases().length, 1); const z = await writer(); assert.equal(z.w.notes.length, 0); });
test('off: they are gone', off('WRITE_DRAFT', async () => { const x = await writer(); await x.play(); assert.equal((await writer()).w.notes.length, 0); }));
