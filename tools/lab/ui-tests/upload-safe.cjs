// SAFE (js/safe.js, 2026-12-24): breaks an upload on purpose in the real page, one way at a time (loaded again, closed, left,
// frozen, offline, storage full or refused, a worker killed, a second file, the same file twice, an update tapped), then the
// same for My takes and Write what I play, and says what the person sees. One line per try; exit 1 when a fault is found.
// usage: PWMOD=<playwright> node tools/lab/ui-tests/upload-safe.cjs <origin> <a solo oud clip, .wav, about 16 s> <a clip with a tremolo, about 9 s> [names, * at the end = all that begin so] [tries=1]
//   env ENGINE=webkit   SIZE=820x1180   OFF=SAVE_AGAIN,...  (those switches off: the fault is back)   JSON=1 (everything seen)
const crypto = require('node:crypto'), path = require('node:path'), fs = require('node:fs');
const pw = require(process.env.PWMOD), ENGINE = process.env.ENGINE || 'chromium';
const [ORIGIN, CLIP, TREM, names = 'all', tries = '1'] = process.argv.slice(2), OFF = (process.env.OFF || '').split(',').filter(Boolean);
if (!TREM) { console.error('usage: upload-safe.cjs <origin> <clip.wav> <clip with a tremolo> [names] [tries]'); process.exit(2); }
const TMP = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'upload-safe-')); process.on('exit', () => fs.rmSync(TMP, { recursive: true, force: true }));
{ const b = fs.readFileSync(CLIP), at = b.indexOf('data') + 8, n = Math.min(b.length - at, Math.floor(b.readUInt32LE(28) * 2.4 / 4) * 4), h = Buffer.from(b.subarray(0, at)); h.writeUInt32LE(n, at - 4); h.writeUInt32LE(at + n - 8, 4); fs.writeFileSync(path.join(TMP, 'other.wav'), Buffer.concat([h, b.subarray(at, at + n)])); }
const [VW, VH] = (process.env.SIZE || '390x844').split('x').map(Number);
const clip = (f) => ({ 'clip.wav': CLIP, 'trem.m4a': TREM }[f] || path.join(TMP, f));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// what runs in the page before the app: the welcome is seen, toasts are kept, and the holds of one stage
function init(o) {
  for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true');
  if (o.seedStore) for (const [k, v] of Object.entries(o.seedStore)) if (localStorage.getItem('oudcoach.' + k) == null) localStorage.setItem('oudcoach.' + k, JSON.stringify(v));
  for (const k of o.off) localStorage.setItem('oudcoach.safe.' + k, 'false');
  window.__toasts = []; window.__marks = [];
  window.__upMark = (k) => window.__marks.push(k);
  addEventListener('DOMContentLoaded', () => { const t = document.querySelector('#toast'); if (t) new MutationObserver(() => { const x = t.textContent.trim(); if (x && window.__toasts.at(-1) !== x) window.__toasts.push(x); }).observe(t, { childList: true, characterData: true, subtree: true }); });
  if (o.holdOpen && !sessionStorage.getItem('__held')) {
    const P = (window.OfflineAudioContext || window.webkitOfflineAudioContext).prototype, real = P.decodeAudioData;
    P.decodeAudioData = function (b, ok, no) { return new Promise((r) => setTimeout(r, o.holdOpen)).then(() => real.call(this, b, ok, no)); };
  }
  if (o.holdSave && !sessionStorage.getItem('__held')) {
    const real = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (row, ...a) {
      if (this.name !== 'songs' || !row?.log || row.id === 'my-old') return real.call(this, row, ...a);
      window.__marks.push('save held'); const end = Date.now() + o.holdSave, s = this;
      const spin = () => { const q = s.get('nothing'); q.onsuccess = () => (Date.now() < end ? spin() : real.call(s, row, ...a)); }; spin(); return {};
    };
  }
  if (o.saveFails) {   // the song itself is refused (n times), as a full phone does it
    const real = IDBObjectStore.prototype.put; let left = o.saveFails;
    IDBObjectStore.prototype.put = function (row, ...a) { if (this.name === 'songs' && row?.log && row.id !== 'my-old' && left-- > 0) throw new DOMException('Encountered full disk while opening backing store for indexedDB.open.', 'QuotaExceededError'); return real.call(this, row, ...a); };
  }
  {   /* the phone is full from the moment window.__full is set: 'throw' (refused at once) or 'abort' (the write is taken back) */
    const real = IDBObjectStore.prototype.put, add = IDBObjectStore.prototype.add;
    const full = (f) => function (...a) { if (window.__full === 'throw') throw new DOMException('The quota has been exceeded.', 'QuotaExceededError'); const q = f.apply(this, a); if (window.__full === 'abort') this.transaction.abort(); return q; };
    IDBObjectStore.prototype.put = full(real); IDBObjectStore.prototype.add = full(add);
  }
  if (o.slowBoot && !sessionStorage.getItem('__slow')) {   /* storage answers late once, as on a phone that just woke up */
    const real = IDBObjectStore.prototype.getAll; let first = true;
    IDBObjectStore.prototype.getAll = function (...a) { if (this.name !== 'songs' || !first || !window.__go) return real.apply(this, a); first = false; const end = Date.now() + o.slowBoot, s = this, out = {}; const spin = () => { const q = s.get('x'); q.onsuccess = () => { if (Date.now() < end) return spin(); const g = real.apply(s, a); g.onsuccess = () => { out.result = g.result; }; }; }; spin(); return out; };
    window.__go = localStorage.getItem('__go') === '1';
  }
  window.__workers = []; { const W = window.Worker; window.Worker = class extends W { constructor(u, x) { super(u, x); this.__url = String(u); window.__workers.push(this); } }; }
  if (o.noIDB) { IDBFactory.prototype.open = function () { throw new DOMException('A mutation operation was attempted on a database that did not allow mutations.', 'InvalidStateError'); }; }
  if (o.lsFull) { const real = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (window.__lsFull && this === localStorage) throw new DOMException('The quota has been exceeded.', 'QuotaExceededError'); return real.call(this, k, v); }; }
}
const look = (p) => p.evaluate(() => {
  const vis = (q) => { const e = document.querySelector(q); return e && !e.closest('[hidden]') ? e.innerText.trim().replace(/\s+/g, ' ') : ''; };
  return { hash: location.hash, err: vis('#upBody .up-error'), done: !!document.querySelector('#upBody .up-done') && !document.querySelector('#uploadView').hidden, name: vis('#upBody .up-a-name'), step: vis('#upBody .up-step'), pct: vis('#upBody .up-pct'),
    say: vis('#upBody .up-say'), go: vis('#upBody .up-go'), buttons: [...document.querySelectorAll('#upBody button')].filter((b) => b.offsetParent).map((b) => b.innerText.trim().replace(/\s+/g, ' ')).slice(0, 8), toasts: window.__toasts, marks: window.__marks };
});
const state = (p) => p.evaluate(async () => {
  const all = (db, st) => new Promise((res) => { let q; try { q = indexedDB.open(db); } catch (e) { return res([]); } q.onerror = () => res([]); q.onsuccess = () => { try { const t = q.result.transaction(st).objectStore(st), k = t.getAllKeys(), v = t.getAll(); v.onsuccess = () => { q.result.close(); res(k.result.map((x, i) => [x, v.result[i]])); }; } catch (e) { q.result.close(); res([]); } }; });
  const songs = await all('oudcoach-mysongs', 'songs'), media = await all('oudcoach-media', 'files');
  const old = songs.find(([k]) => k === 'my-old'), om = media.find(([k]) => k === 'my-old:upload');
  return { songs: songs.filter(([k]) => k !== 'my-old').map(([k, r]) => ({ id: k, title: r.song.title, n: r.song.versions[0].passes[0].notes.length, notes: JSON.stringify(r.song.versions[0].passes[0].notes) , media: !!r.song.versions[0].media })),
    media: media.map(([k]) => String(k)).filter((k) => k !== 'my-old:upload'), old: old ? JSON.stringify(old[1]) : null, oldMedia: om ? (om[1].blob ? om[1].blob.size : om[1].size) : null,
    errlog: JSON.parse(localStorage.getItem('oudcoach.errlog') || '[]').map((x) => x.msg + ' [' + x.where + ']') };
});
const stepOf = (p) => p.evaluate(() => { try { return JSON.parse(sessionStorage.getItem('oud.upload.inFlight.v1') || localStorage.getItem('oud.upload.inFlight.v1') || 'null')?.step || null; } catch { return null; } });

async function run(name, sc, k) {
  const opt = { holdOpen: 0, holdSave: 0, off: OFF, ...sc.init };
  const b = await pw[ENGINE].launch({ args: ENGINE === 'chromium' ? ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] : [] });
  const errors = [], out = { sc: name, try: k, off: OFF.join() || undefined, engine: ENGINE };
  try {
    const ctx = await b.newContext({ viewport: { width: VW, height: VH }, isMobile: ENGINE === 'chromium', hasTouch: true, serviceWorkers: sc.sw || 'block' });
    await ctx.addInitScript(init, opt);
    const watch = (p) => { p.on('pageerror', (e) => errors.push(String(e && e.message || e))); p.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errors.push('console: ' + m.text().slice(0, 160)); }); p.on('dialog', async (d) => { (out.dialogs ||= []).push(d.message()); await (out.no ? d.dismiss() : d.accept()).catch(() => {}); }); return p; };
    const boot = async (p, hash = '#/upload') => { await p.goto(ORIGIN + '/' + hash); await p.waitForFunction(() => window.__oudStarted === true, null, { timeout: 30000 }); };
    let p = watch(await ctx.newPage());
    await boot(p, '#/songs');
    if (!opt.noIDB) {
      await p.evaluate(async () => {
        const { mySongs, makeSong } = await import('/js/my-songs.js'), { mediaStore } = await import('/js/media.js');
        const notes = []; for (let i = 0; i < 24; i++) notes.push([+(i * 0.4).toFixed(3), ['re', 'mi', 'fa', 'sol'][i % 4], 1 + (i >> 3)]);
        const song = makeSong({ notes, levels: notes.map(() => 1), start: 0.5, end: 10, offset: 0, shift: 0, maqam: 'x', maqamFamily: 'Bayati', tonic: 're', tremolo: [] }, { id: 'my-old', name: 'Old song', duration: 11 }); song.named = true;
        await mySongs.save({ id: 'my-old', song, at: Date.now() - 864e5, log: { build: 'x', made: new Date(Date.now() - 864e5).toISOString(), file: {}, steps: {}, errors: [] } });
        await mediaStore.put('my-old:upload', new File([new Uint8Array(5000).fill(7)], 'old.wav', { type: 'audio/wav' }), 'old.wav');
      });
    }
    const before = await state(p);
    await p.reload(); await p.waitForFunction(() => window.__oudStarted === true, null, { timeout: 30000 });
    const T = {
      ctx, watch, boot, out, errors,
      get p() { return p; }, set p(v) { p = v; },
      cdp: async () => ctx.newCDPSession(p),
      choose: async (f, sel = '#upFile') => p.setInputFiles(sel, clip(f)),
      upload: async (f) => { await p.evaluate(() => { location.hash = '#/upload'; }); await p.locator('#upBody .up-go').waitFor({ timeout: 10000 }); await p.setInputFiles('#upFile', clip(f)); },
      till: async (step, ms = 60000) => { const t = Date.now(); while (Date.now() - t < ms) { const s = await stepOf(p); if (s === step) return; if ((await look(p)).done) throw new Error('too late: done before ' + step); await sleep(60); } throw new Error('never came to ' + step); },
      mark: async (m, ms = 60000) => p.waitForFunction((m) => window.__marks.includes(m), m, { timeout: ms, polling: 50 }),
      end: async (ms = 90000) => { const t = Date.now(); while (Date.now() - t < ms) { const l = await look(p); if (l.done) return 'done'; if (l.err) return 'error'; await sleep(250); } return 'NEVER ENDED'; },
      look: () => look(p), state: () => state(p),
    };
    const t0 = Date.now();
    try { await sc.go(T); } catch (e) { out.driver = String(e && e.message || e).split('\n')[0]; }
    const l = await look(p).catch((e) => ({ gone: String(e).slice(0, 80) })), s = await state(p).catch(() => null);
    Object.assign(out, { s: +((Date.now() - t0) / 1000).toFixed(1), hash: l.hash, done: l.done, err: l.err, say: l.say, name: l.name, step: l.step && l.step + ' ' + l.pct, toasts: l.toasts, buttons: l.buttons, songs: s && s.songs.map((x) => `${x.title} (${x.n}${x.media ? '' : ', no recording'}) ${crypto.createHash('sha1').update(x.notes).digest('hex').slice(0, 6)}`), media: s && s.media.length, orphans: s && s.media.filter((m) => /:upload$/.test(m) && !s.songs.some((x) => m === x.id + ':upload')).length,
      oldSame: opt.noIDB ? 'n/a' : !!s && s.old === before.old && s.oldMedia === before.oldMedia, errors, errlog: s && s.errlog });
  } finally { await b.close(); }
  return out;
}
// The breaks. go(T) does it; bad(r) says in a word what is wrong with what the person got ('' = fine).
let TRUE_NOTES = 'unknown'; const FIRST = path.basename(CLIP).replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ');
function breaks() {
  const S = {}, HOLD = { open: { holdOpen: 4000 }, read: {}, ear: {}, trem: {}, save: { holdSave: 4000 } };
  const FILE = { open: 'clip.wav', read: 'clip.wav', ear: 'trem.m4a', trem: 'trem.m4a', save: 'clip.wav' };
  const words = (r) => [r.err, r.say, ...(r.toasts || [])].filter(Boolean).join(' | ');
  const one = (r) => (r.songs?.length === 1 ? '' : r.songs?.length > 1 ? 'DOUBLED' : 'LOST');
  const raw = (r) => (/quota|backing store|mutation|undefined|null|Error:|transaction|not a function|\bIDB/i.test(words(r)) ? "WRONG TEXT (the browser's own words)" : '');
  const inStage = async (T, st, more = 500) => { await T.upload(FILE[st]); if (st === 'save') await T.mark('save held'); else await T.till(st); await sleep(more); };
  const said = (r) => (r.err || r.done || r.songs?.length ? '' : 'SILENT');
  const again = async (T, st) => { await T.p.locator('#upBody .up-go').waitFor({ timeout: 8000 }); await T.p.setInputFiles('#upFile', clip(FILE[st])); T.out.second = await T.end(); };

  for (const st of ['open', 'read', 'ear', 'trem', 'save']) {
    S['reload-' + st] = { init: HOLD[st], go: async (T) => { await inStage(T, st); await T.p.evaluate(() => sessionStorage.setItem('__held', '1')); await T.p.reload(); await T.p.waitForFunction(() => window.__oudStarted === true); await sleep(1500); }, bad: said };
    // the app closed (killed, swiped away) and opened again from its icon: another page of the same phone, the first screen
    S['close-' + st] = { init: HOLD[st], go: async (T) => { await inStage(T, st); const old = T.p; T.p = T.watch(await T.ctx.newPage()); await old.close(); await T.boot(T.p, ''); await sleep(1500); }, bad: said };
    S['leave-' + st] = { init: HOLD[st], go: async (T) => { await inStage(T, st); await T.p.evaluate(() => { location.hash = '#/practice'; }); const t = Date.now(); while (Date.now() - t < 80000) { if ((await T.state()).songs.length || (await T.look()).toasts.some((x) => /ready|saved/i.test(x))) break; await sleep(300); } await sleep(800); }, bad: (r) => one(r) || (r.toasts?.some((x) => /ready/.test(x)) ? '' : 'SILENT') };
    // the phone freezes the page behind another app for 6 s
    S['freeze-' + st] = { init: HOLD[st], go: async (T) => { await inStage(T, st); const c = await T.cdp(); await c.send('Page.setWebLifecycleState', { state: 'frozen' }); await sleep(6000); await c.send('Page.setWebLifecycleState', { state: 'active' }); T.out.end = await T.end(); }, bad: one };
    S['offline-' + st] = { init: HOLD[st], go: async (T) => { await inStage(T, st, 0); await T.ctx.setOffline(true); T.out.end = await T.end(); }, bad: (r) => (r.err ? '' : one(r)) || (r.errlogUpload ? '' : '') };
    // the phone is full from this moment on (every write is refused)
    S['full-' + st] = { init: HOLD[st], go: async (T) => { await inStage(T, st, 0); await T.p.evaluate(() => { window.__full = 'throw'; }); T.out.end = await T.end(); await sleep(500); T.out.firstWords = (await T.look()).err; }, bad: (r) => (r.done ? '' : (r.end === 'NEVER ENDED' ? 'SILENT (never ends)' : '') || raw(r) || (r.buttons?.some((b) => /save/i.test(b)) ? '' : 'LOST (a finished reading)')) };
  }
  // after a stop the same file is chosen again: one song, the notes of an unbroken reading
  for (const st of ['read', 'trem', 'save']) S['again-' + st] = { init: HOLD[st], go: async (T) => { await inStage(T, st); await T.p.evaluate(() => sessionStorage.setItem('__held', '1')); await T.p.reload(); await T.p.waitForFunction(() => window.__oudStarted === true); await sleep(1200); T.out.first = (await T.look()).err; if (!(await T.look()).done) await again(T, st); }, bad: one };
  // the second listening could not run: the notes are others than an unbroken upload's
  const unheard = (r) => (r.err ? '' : (r.songs || []).join().endsWith(TRUE_NOTES) ? '' : /could not|not be checked/i.test(words(r)) ? '' : 'SILENT (other notes: the second listening did not run)');
  S['offline-ear'].bad = unheard;
  for (const st of ['open', 'read']) S['offline-' + st].bad = (r) => (r.done ? unheard({ ...r, songs: [TRUE_NOTES] }) : /again|reconnect|connection|online/i.test(r.err || '') ? '' : 'WRONG TEXT (no way on)');
  S['orphan-save'] = { init: HOLD.save, go: async (T) => { await S['reload-save'].go(T); await sleep(1500); }, bad: (r) => (r.orphans ? 'DOUBLED (a recording kept with no song)' : '') };
  S['plain'] = { go: async (T) => { await T.upload('clip.wav'); T.out.end = await T.end(); }, bad: one };
  S['plain-trem'] = { go: async (T) => { await T.upload('trem.m4a'); T.out.end = await T.end(); }, bad: one };
  S['refused'] = { init: { noIDB: true }, go: async (T) => { await T.upload('clip.wav'); T.out.end = await T.end(); }, bad: (r) => raw(r) || (r.err ? '' : 'SILENT') };
  S['save-fails-once'] = { init: { saveFails: 1 }, go: async (T) => { await T.upload('trem.m4a'); T.out.end = await T.end(); T.out.firstWords = (await T.look()).err; const b = T.p.locator('#upBody button', { hasText: /save/i }); if (await b.count()) { await b.first().click(); await sleep(400); T.out.second = await T.end(); } }, bad: (r) => (r.songs?.length === 1 ? '' : raw({ err: r.firstWords }) || 'LOST (a finished reading)') };
  // the reader's worker: it says nothing any more, it breaks, it cannot be loaded
  const stub = (body) => async (T) => { await T.p.route('**/js/upload-worker.js', (r) => r.fulfill({ contentType: 'text/javascript', body })); };
  S['worker-dies'] = { go: async (T) => { await stub(`self.onmessage = () => { self.postMessage({ type: 'progress', f: 0.3 }); setTimeout(() => self.close(), 50); };`)(T); await T.upload('clip.wav'); T.out.end = await T.end(+process.env.WAIT || 60000); }, bad: (r) => (r.end === 'NEVER ENDED' ? 'SILENT (never ends)' : raw(r)) };
  S['worker-breaks'] = { go: async (T) => { await stub(`self.onmessage = () => { throw new RangeError('Array buffer allocation failed'); };`)(T); await T.upload('clip.wav'); T.out.end = await T.end(); }, bad: (r) => (r.err ? (/allocation|RangeError|undefined/.test(r.err) ? "WRONG TEXT (the browser's own words)" : '') : 'SILENT') };
  S['worker-absent'] = { go: async (T) => { await T.p.route('**/js/upload-worker.js', (r) => r.abort()); await T.upload('clip.wav'); T.out.end = await T.end(); }, bad: (r) => (r.err ? (/again|file/i.test(r.err) ? '' : 'WRONG TEXT (no way on)') : 'SILENT') };
  S['ear-absent'] = { go: async (T) => { await T.p.route('**/js/ear.js', (r) => r.abort()); await T.upload('trem.m4a'); T.out.end = await T.end(); }, bad: (r) => unheard(r) };
  S['ear-worker-dies'] = { go: async (T) => { await T.p.route('**/js/ear-worker.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'self.onmessage = () => self.close();' })); await T.upload('trem.m4a'); T.out.end = await T.end(+process.env.WAIT || 60000); }, bad: (r) => (r.end === 'NEVER ENDED' ? 'SILENT (never ends)' : '') };
  // a second recording while one runs, from a song's page ("Load the recording")
  for (const st of ['read', 'save']) S['second-' + st] = { init: HOLD[st], go: async (T) => { await inStage(T, st); await T.p.evaluate(() => { location.hash = '#/song'; }); await sleep(500); await T.p.setInputFiles('#realFile', clip('other.wav')); await sleep(1500); T.out.mid = await T.look().then((l) => ({ step: l.step, toasts: l.toasts, hash: l.hash })); const t = Date.now(); while (Date.now() - t < 60000) { const l = await T.look(); if (l.done || l.err || (await T.state()).songs.some((x) => x.title === FIRST)) break; await sleep(300); } await sleep(1000); }, bad: (r) => (r.songs?.some((x) => x.startsWith(FIRST)) ? (r.toasts?.some((x) => /another|being read/i.test(x)) ? '' : 'SILENT (the second is dropped)') : 'LOST (the first is dropped)') };
  // a finished song the phone refused, then another file: room again (both are kept), or still full and he says No (the first is kept)
  S['unsaved-other'] = { init: { saveFails: 1 }, go: async (T) => { await T.upload('other.wav'); T.out.end = await T.end(); T.out.firstWords = (await T.look()).err; await T.choose('clip.wav'); await sleep(1500); T.out.second = await T.end(); await sleep(300); }, bad: (r) => (r.songs?.length === 2 ? (r.toasts?.some((x) => /other.* is ready/.test(x)) ? '' : 'SILENT (the first is saved unsaid)') : 'LOST (the finished song is replaced)') };
  S['unsaved-other-full'] = { go: async (T) => { T.out.no = true; await T.upload('other.wav'); await T.p.evaluate(() => { window.__full = 'throw'; }); T.out.end = await T.end(); await T.choose('clip.wav'); await sleep(2500); T.out.second = await T.end(); T.out.firstWords = (await T.look()).err; await T.p.evaluate(() => { window.__full = ''; }); const b = T.p.locator('#upBody button', { hasText: /save again/i }); if (await b.count()) { await b.first().click(); await sleep(400); await T.end(); } }, bad: (r) => (r.songs?.length === 1 && r.songs[0].startsWith('other') && r.dialogs?.length === 1 ? '' : 'LOST (the finished song is replaced)') };
  // the same song, and Tap to update (it waits; saved, it goes on), or the app closed and opened again (said)
  S['unsaved-update'] = { init: { saveFails: 1 }, go: async (T) => { await T.ctx.route('**/version.json*', (r) => r.fulfill({ contentType: 'application/json', body: '{ "build": "2099-01-01.999" }' })); await T.p.reload(); await T.p.waitForFunction(() => window.__oudStarted === true); await T.upload('other.wav'); T.out.end = await T.end(); const u = T.p.locator('#updateBar'); await u.waitFor({ timeout: 8000 }); T.out.nav = 0; T.p.on('framenavigated', () => { T.out.nav++; }); await u.click(); await sleep(4000); T.out.firstWords = (await T.look()).toasts.join(' | '); T.out.waited = T.out.nav === 0; const b = T.p.locator('#upBody button', { hasText: /save again/i }); if (await b.count()) { await b.first().click(); await sleep(400); await T.end(); await sleep(500); T.out.kept = (await T.state()).songs.length; await u.click(); await sleep(4000); } }, bad: (r) => (r.waited && r.kept === 1 && /not saved yet/.test(r.firstWords) ? (r.nav ? '' : 'the update never goes on') : 'LOST (the update takes the finished song)') };
  S['unsaved-close'] = { init: { saveFails: 1 }, go: async (T) => { await T.upload('other.wav'); T.out.end = await T.end(); await T.p.close(); T.p = T.watch(await T.ctx.newPage()); await T.boot(T.p, ''); await sleep(2500); T.out.first = (await T.look()).err; }, bad: (r) => (/closed while saving your song/.test(r.first) ? '' : 'SILENT') };
  S['second-pick'] = { go: async (T) => { await inStage(T, 'read'); await T.p.setInputFiles('#upFile', clip('other.wav')); await sleep(12000); await T.end(20000); }, bad: (r) => (r.songs?.some((x) => x.startsWith(FIRST)) ? '' : 'LOST (the first is dropped)') };
  S['same-twice'] = { go: async (T) => { await T.upload('clip.wav'); T.out.end = await T.end(); await T.p.reload(); await T.p.waitForFunction(() => window.__oudStarted === true); await T.upload('clip.wav'); T.out.second = await T.end(); await sleep(500); }, bad: (r) => (r.songs?.length > 1 ? 'DOUBLED' : one(r)) };
  S['twice-quickly'] = { go: async (T) => { await T.p.evaluate(() => { location.hash = '#/upload'; }); await T.p.locator('#upBody .up-go').waitFor(); await Promise.all([T.p.setInputFiles('#upFile', clip('clip.wav')), T.p.setInputFiles('#upFile', clip('clip.wav'))]); T.out.end = await T.end(); await sleep(4000); }, bad: one };
  S['cancel-twice'] = { go: async (T) => { await inStage(T, 'read'); await T.p.evaluate(() => { const b = [...document.querySelectorAll('#upBody button')].find((x) => /Cancel/.test(x.textContent)); b.click(); b.click(); }); await sleep(9000); }, bad: (r) => (r.songs?.length ? 'DOUBLED (saved after Cancel)' : r.buttons?.some((b) => /Choose/.test(b)) ? '' : 'SILENT') };
  S['update-tapped'] = { init: {}, go: async (T) => { await T.ctx.route('**/version.json*', (r) => r.fulfill({ contentType: 'application/json', body: '{ "build": "2099-01-01.999" }' })); await T.p.reload(); await T.p.waitForFunction(() => window.__oudStarted === true); await inStage(T, 'read', 1500); const u = T.p.locator('#updateBar'); await u.waitFor({ timeout: 8000 }); T.out.nav = 0; T.p.on('framenavigated', () => { T.out.nav++; }); await u.click(); await sleep(5000); T.out.end = await T.end(20000).catch((e) => String(e)); await sleep(500); }, bad: (r) => (r.songs?.length === 1 ? '' : 'LOST (the reading is stopped by the update)') };
  S['old-build-words'] = { go: async (T) => { await inStage(T, 'trem', 200); await T.p.evaluate(() => new Promise((res) => { const q = indexedDB.open('oudcoach-resume'); q.onsuccess = () => { const t = q.result.transaction('steps', 'readwrite'); t.objectStore('steps').clear(); t.oncomplete = () => { q.result.close(); res(); }; }; })); await T.p.reload(); await T.p.waitForFunction(() => window.__oudStarted === true); await sleep(1200); }, bad: (r) => (/were kept/.test(r.err || '') ? 'WRONG TEXT (says kept, nothing is)' : said(r)) };
  S['save-aborts'] = { go: async (T) => { await inStage(T, 'read', 0); await T.p.evaluate(() => { window.__full = 'abort'; }); T.out.end = await T.end(); T.out.firstWords = (await T.look()).err; await T.p.evaluate(() => { window.__full = ''; }); const b = T.p.locator('#upBody button', { hasText: /save/i }); if (await b.count()) { await b.first().click(); await sleep(400); T.out.second = await T.end(); } }, bad: (r) => (r.songs?.length === 1 ? '' : (r.end === 'NEVER ENDED' ? 'SILENT (never ends)' : '') || raw({ err: r.firstWords }) || 'LOST (a finished reading)') };
  // the genuine workers, killed from outside while they work
  const kill = (T, re) => T.p.evaluate((re) => { let n = 0; for (const w of window.__workers) if (new RegExp(re).test(w.__url)) { w.terminate(); n++; } return n; }, re);
  S['reader-killed'] = { go: async (T) => { await inStage(T, 'read', 1500); T.out.killed = await kill(T, 'upload-worker'); T.out.end = await T.end(+process.env.WAIT || 45000); T.out.firstWords = (await T.look()).err; const b = T.p.locator('#upBody button', { hasText: /again/i }); if (await b.count()) { await b.first().click(); await sleep(400); T.out.second = await T.end(); } }, bad: (r) => (r.end === 'NEVER ENDED' ? 'SILENT (never ends)' : raw({ err: r.firstWords })) };
  S['ear-killed'] = { go: async (T) => { await inStage(T, 'ear', 0); await T.p.waitForFunction(() => window.__workers.some((w) => /ear-worker/.test(w.__url)), null, { polling: 20, timeout: 30000 }); await sleep(300); T.out.killed = await kill(T, 'ear-worker'); T.out.end = await T.end(+process.env.WAIT || 60000); }, bad: (r) => (r.end === 'NEVER ENDED' ? 'SILENT (never ends)' : one(r)) };
  S['slow-boot'] = { init: { slowBoot: 3500 }, go: async (T) => { await T.p.evaluate(() => localStorage.setItem('__go', '1')); await T.p.goto(ORIGIN + '/?x=1#/songs'); await T.p.waitForFunction(() => window.__oudStarted === true); await sleep(3500); T.out.list = await T.p.evaluate(() => /Old song/.test(document.querySelector('#songsView').textContent)); }, bad: (r) => (r.list ? '' : 'LOST FROM SIGHT (his songs are not in the list)') };
  // Write what I play: the coach's notes are given, no microphone
  const wrOpen = async (T) => { await T.p.evaluate(() => { location.hash = '#/write'; }); await sleep(500); };
  const wrPlay = async (T) => { await wrOpen(T); await T.p.evaluate(() => { window.__coach.listener.start = async () => true; }); await T.p.click('#wrGo'); await T.p.waitForFunction(() => /Stop/.test(document.querySelector('#wrGo').textContent)); await T.p.evaluate(() => { const L = window.__coach.listener; [62, 64, 65, 67, 69, 67].forEach((m, i) => L.onNote({ t: 1 + i * 0.5, midi: m, spread: 0 })); }); };
  const wrSee = (T) => T.p.evaluate(() => ({ chips: document.querySelectorAll('#wrRow .wr-chip').length, saved: [...document.querySelectorAll('#wrSaved .wr-saved b')].map((x) => x.textContent), kept: JSON.parse(localStorage.getItem('oudcoach.myPhrases') || '[]').length, msg: document.querySelector('#wrMsg').textContent }));
  S['write-save-twice'] = { go: async (T) => { await wrPlay(T); await T.p.click('#wrGo'); await T.p.click('#wrSave'); await T.p.click('#wrSave'); await sleep(300); T.out.wr = await wrSee(T); }, bad: (r) => (r.wr.kept === 1 ? '' : r.wr.kept > 1 ? 'DOUBLED' : 'LOST') };
  S['write-full'] = { init: { lsFull: true }, go: async (T) => { await wrPlay(T); await T.p.click('#wrGo'); await T.p.evaluate(() => { window.__lsFull = true; }); await T.p.click('#wrSave'); await sleep(300); T.out.wr = await wrSee(T); }, bad: (r) => (r.toasts?.some((x) => /^Saved as phrase/.test(x)) ? 'WRONG TEXT (says saved, is not)' : '') };
  S['write-leave'] = { go: async (T) => { await wrPlay(T); await T.p.evaluate(() => { location.hash = '#/practice'; }); await sleep(600); await wrOpen(T); T.out.wr = await wrSee(T); }, bad: (r) => (r.wr.chips === 6 ? '' : 'LOST') };
  S['write-reload'] = { go: async (T) => { await wrPlay(T); await T.p.reload(); await T.p.waitForFunction(() => window.__oudStarted === true); await wrOpen(T); T.out.wr = await wrSee(T); }, bad: (r) => (r.wr.chips === 6 ? '' : 'LOST') };
  S['write-again'] = { go: async (T) => { await wrPlay(T); await T.p.click('#wrGo'); await T.p.click('#wrSave'); await wrPlay(T); await T.p.click('#wrGo'); await T.p.click('#wrSave'); await sleep(200); T.out.wr = await wrSee(T); }, bad: (r) => (r.wr.kept === 2 ? '' : 'LOST (played again, not saved)') };
  // My takes: a take is given to the app's own save, then the sheet is opened
  const take = (T, n = 1) => T.p.evaluate(async (n) => { const K = await import('/js/keep-data.js'); const said = []; const r = []; for (let i = 0; i < n; i++) r.push(await K.saveTake({ id: 't' + i, at: Date.now() - i * 1000, song: 'x', partLabel: 'Line 1', mode: 'wait', score: { notes: 80 }, waitErrors: 1, audio: new Blob([new Uint8Array(9000)], { type: 'audio/mp4' }) }, (m) => said.push(m))); return { r, said }; }, n);
  const sheet = async (T) => { await T.p.evaluate(() => { location.hash = '#/practice'; }); await sleep(500); await T.p.click('#goTakes'); await sleep(700); return T.p.evaluate(() => ({ rows: document.querySelectorAll('#history li.take').length, text: document.querySelector('#takesSheet').innerText.replace(/\s+/g, ' ').slice(0, 160) })); };
  S['takes-back'] = { go: async (T) => { T.out.k = await take(T, 2); await T.p.reload(); await T.p.waitForFunction(() => window.__oudStarted === true); T.out.sheet = await sheet(T); }, bad: (r) => (r.sheet.rows === 2 ? '' : 'LOST') };
  S['takes-full'] = { go: async (T) => { await T.p.evaluate(() => { window.__full = 'throw'; }); T.out.k = await take(T, 1); }, bad: (r) => (r.k.said.length ? '' : 'SILENT') };
  S['takes-unread'] = { go: async (T) => { await take(T, 2); await T.p.evaluate(() => { const o = IDBObjectStore.prototype.openCursor; IDBObjectStore.prototype.openCursor = function (...a) { if (this.name === 'takes') throw new DOMException('Connection to Indexed Database server lost.', 'UnknownError'); return o.apply(this, a); }; }); T.out.sheet = await sheet(T); }, bad: (r) => (/could not|try again/i.test(r.sheet.text + (r.toasts || []).join()) ? '' : 'WRONG TEXT (looks as if there were none)') };
  S['takes-delete-leave'] = { go: async (T) => { await take(T, 2); await sheet(T); await T.p.locator('.take-del').first().click(); await sleep(300); await T.p.reload(); await T.p.waitForFunction(() => window.__oudStarted === true); T.out.sheet = await sheet(T); }, bad: (r) => (r.sheet.rows >= 1 ? '' : 'LOST') };
  for (const k of ['offline-ear', 'ear-absent']) S[k].needsTrue = true;
  return S;
}
const S = breaks();
(async () => {
  let faults = 0;
  const list = names === 'all' ? Object.keys(S) : names.split(',').flatMap((n) => (n.endsWith('*') ? Object.keys(S).filter((k) => k.startsWith(n.slice(0, -1))) : [n]));
  if (list.some((n) => S[n].needsTrue)) { const r = await run('plain-trem', S['plain-trem'], 0); TRUE_NOTES = (r.songs || [''])[0].slice(-6); console.log('an unbroken upload of the tremolo clip:', r.songs); }
  for (const n of list) for (let k = 1; k <= +tries; k++) {
    let r; try { r = await run(n, S[n], k); r.fault = (S[n].bad && S[n].bad(r)) || ''; } catch (e) { r = { sc: n, try: k, fault: 'the test itself: ' + String(e && e.message || e).split('\n')[0] }; }
    if (r.oldSame === false) r.fault = (r.fault ? r.fault + ' + ' : '') + 'OLD SONG CHANGED';
    if (r.fault) faults++;
    console.log(process.env.JSON ? JSON.stringify(r) : `${r.fault ? 'FAIL' : 'PASS'} ${n} ${k}${r.fault ? ': ' + r.fault : ''} | ${[r.err, r.say, ...(r.toasts || [])].filter(Boolean).join(' | ')}`);
  }
  console.log(faults ? `${faults} faults` : 'no fault'); process.exitCode = faults ? 1 : 0;
})();
