// Shared helpers of the upload experience tests (builder F, 2026-12-22): a small file server with HTTP Range (a phone seeks in
// a recording by ranges; python's http.server has none), a phone-size browser, and a saved upload made from what is in this
// repo: the approved notes and the player's recording of حب من تحب (Player 1), with known faults planted in it.
//   PWMOD=<.../pw/node_modules/playwright> node tools/lab/ui-tests/note-change.cjs [shots dir]
// SITE=<folder> serves another copy of the app (for "before" pictures). serve().use(folder) changes the copy while it runs: the
// same address, so the phone's data stays (an update, or the way back). edit(path, text) may change a served text (a test's own tap).
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PWMOD || 'playwright');
const ROOT = path.resolve(process.env.SITE || path.join(__dirname, '..', '..', '..'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.woff2': 'font/woff2', '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.mp4': 'video/mp4', '.bin': 'application/octet-stream', '.webmanifest': 'application/manifest+json' };

function serve(root = ROOT, edit = null) {
  const s = http.createServer((q, w) => {
    const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (!f.startsWith(root + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { w.writeHead(404); return w.end(); }
    const size = fs.statSync(f).size, type = TYPES[path.extname(f)] || 'application/octet-stream', m = /^bytes=(\d*)-(\d*)$/.exec(q.headers.range || '');
    if (m) {
      const from = m[1] ? +m[1] : Math.max(0, size - +m[2]), to = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
      w.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${from}-${to}/${size}`, 'Accept-Ranges': 'bytes', 'Content-Length': to - from + 1 });
      return fs.createReadStream(f, { start: from, end: to }).pipe(w);
    }
    if (edit && /\.js$/.test(f)) { const x = Buffer.from(edit(path.relative(root, f), fs.readFileSync(f, 'utf8'))); w.writeHead(200, { 'Content-Type': type, 'Content-Length': x.length, 'Cache-Control': 'no-store' }); return w.end(x); }
    w.writeHead(200, { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Length': size, 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(w);
  });
  return new Promise((res) => s.listen(0, '127.0.0.1', () => res({ base: `http://127.0.0.1:${s.address().port}/`, use: (r) => { root = path.resolve(r); }, close: () => s.close() })));
}

// the safe areas of a Face-ID phone (390 x 844) and of an SE (375 x 667: none)
const insets = (w, h) => (h >= 800 ? { top: 59, bottom: 34, left: 0, right: 0 } : { top: 0, bottom: 0, left: 0, right: 0 });
async function launch({ w = 390, h = 844, seed = {}, reduce = false, args = [] } = {}) {
  const b = await chromium.launch({ args: ['--autoplay-policy=user-gesture-required', ...args] });
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block', reducedMotion: reduce ? 'reduce' : 'no-preference' });
  await ctx.addInitScript((seed) => {
    if (sessionStorage.getItem('__seeded')) return; sessionStorage.setItem('__seeded', '1');
    for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true');
    for (const [k, v] of Object.entries(seed)) localStorage.setItem('oudcoach.' + k, JSON.stringify(v));
  }, seed);
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  const c = await ctx.newCDPSession(p); await c.send('Emulation.setSafeAreaInsetsOverride', { insets: insets(w, h) }).catch(() => {});
  return { b, ctx, p, errs, cdp: c };
}
const started = (p) => p.waitForFunction(() => window.__oudStarted === true || !!window.__coach, null, { timeout: 20000 });

// A saved upload with planted faults. The notes of Player 1's first time through (approved chart) stand for "what was
// played"; the reading differs from them at the places in PLANT. Its recording sounds 3 half steps lower than the notes.
//   octave: a note an octave too high, near: a neighbour's name, extra: a note nobody played, unsure: 'g' notes
// only: the faults to plant (default all five)
const PLANT = { octave: 9.248, near: 8.348, extra: 9.55, unsureRight: 10.182, unsureWrong: 8.133 };
async function seedSong(p, { id = 'my-test', title = 'Song 1 · 22 Dec', recording = true, witnesses = true, extraFields = {}, only = Object.keys(PLANT) } = {}) {
  return p.evaluate(async ({ id, title, recording, witnesses, PLANT, extraFields, only }) => {
    const { mySongs, makeSong } = await import('/js/my-songs.js'), { mediaStore } = await import('/js/media.js');
    const src = (await import('/js/songs/hob-min-tihib.js')).default.versions[0], p1 = src.passes[0];
    const notes = p1.notes.filter((n) => n[3] !== 'g').map((n) => n.slice()), at = (t) => notes.findIndex((n) => Math.abs(n[0] - t) < 0.002);
    const W = notes.map((n) => ({ sieve: n[1], pyin: n[1], rise: 9 }));
    const set = (t, key, flag) => { const i = at(t); if (i < 0) throw new Error('no note at ' + t); notes[i] = flag ? [notes[i][0], key, notes[i][2], flag] : [notes[i][0], key, notes[i][2]]; return i; };
    const has = (k) => only.includes(k), truth = notes.map((n) => n.slice(0, 2));
    if (has('octave')) set(PLANT.octave, 'siBH'); if (has('near')) set(PLANT.near, 'sol'); if (has('unsureRight')) set(PLANT.unsureRight, 'la', 'g'); if (has('unsureWrong')) set(PLANT.unsureWrong, 'do', 'g');
    if (has('extra')) { const j = notes.findIndex((n) => n[0] > PLANT.extra); notes.splice(j, 0, [PLANT.extra, 'fa', notes[j][2]]); W.splice(j, 0, { sieve: null, pyin: null, rise: null }); }
    const levels = notes.map((n, i) => +(((i * 7) % 5) - 2).toFixed(1));
    const tremolo = [{ t0: 7.599, t1: 7.9, key: 'reH', midi: 62, rate: 12, count: 5, way: { mode: 'rate' } }];
    const r = { notes, levels, tremolo, unlabelledPicks: [], start: src.media.starts.p1, end: p1.end, offset: -3, shift: 0, maqamFamily: 'Bayati', tonic: 're', maqamOr: null, maqam: 'Bayati on re', witnesses: witnesses ? W : undefined };
    const song = Object.assign(makeSong(r, { id, name: title, duration: src.media.duration }), extraFields);
    let kept = false;
    if (recording) { const blob = await (await fetch('/media/hob-min-tihib-player-1.m4a')).blob(); kept = await mediaStore.put(`${id}:upload`, blob, 'song.m4a'); }
    if (!kept) song.versions[0].media = null;
    await mySongs.save({ id, song, at: Date.now(), log: { made: new Date().toISOString(), build: 'test', errors: [], steps: {}, file: { seconds: src.media.duration }, reading: r } });
    localStorage.setItem('oudcoach.song', JSON.stringify(id)); localStorage.setItem('oudcoach.homeSong', JSON.stringify(id));
    return { id, notes, kept, truth };
  }, { id, title, recording, witnesses, PLANT, extraFields, only });
}
const record = (p, id = 'my-test') => p.evaluate((id) => new Promise((res) => { const q = indexedDB.open('oudcoach-mysongs', 1); q.onsuccess = () => { const g = q.result.transaction('songs').objectStore('songs').get(id); g.onsuccess = () => res(g.result); }; q.onerror = () => res(null); }), id);

// nothing cut, nothing sideways, targets of 44 px or more: what every upload screen must hold
const layout = (p, root) => p.evaluate((root) => {
  const W = innerWidth, H = innerHeight, bad = [], small = [], box = document.querySelector(root); if (!box) return { missing: root };
  for (const e of box.querySelectorAll('*')) {
    const r = e.getBoundingClientRect(); if (!r.width || !r.height || getComputedStyle(e).visibility === 'hidden' || e.closest('[hidden]') || e.closest('.vh') || e.closest('.nk-board')) continue;   /* the neck slides sideways on purpose */
    if (r.left < -0.5 || r.right > W + 0.5) bad.push(`out ${e.className || e.tagName} ${Math.round(r.left)}-${Math.round(r.right)}`);
    if (/^(BUTTON|B|SMALL|H1|H2|H3|P|SPAN|BDI)$/.test(e.tagName) && e.scrollWidth > e.clientWidth + 1 && e.clientWidth && getComputedStyle(e).overflow !== 'visible') bad.push(`cut ${e.className || e.tagName} "${e.textContent.trim().slice(0, 24)}"`);
    if (/^(BUTTON|A|SUMMARY)$/.test(e.tagName) && (r.height < 43.5 || r.width < 43.5)) small.push(`${(e.textContent.trim() || e.getAttribute('aria-label') || '').slice(0, 24)} ${Math.round(r.width)}x${Math.round(r.height)}`);
  }
  const s = document.scrollingElement, bx = box.getBoundingClientRect();
  return { bad: bad.slice(0, 8), small: small.slice(0, 8), sideways: s.scrollWidth - W, down: s.scrollHeight - H, top: Math.round(bx.top), bottom: Math.round(bx.bottom), H };
}, root);

let fails = 0;
const check = (ok, name, info) => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${info !== undefined ? ' · ' + JSON.stringify(info) : ''}`); return ok; };
const finish = () => { console.log(fails ? `${fails} FAIL` : 'ALL PASS'); process.exitCode = fails ? 1 : 0; };
module.exports = { insets, serve, launch, started, seedSong, record, layout, check, finish, PLANT, ROOT };
