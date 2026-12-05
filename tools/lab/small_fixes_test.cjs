// The owner's four small fixes (2026-12-02 ~14:05), at 375x667 with three saved uploads (two with iPhone-style long
// names): (1) Home in one tap from a lesson; (2) short names for uploads, old ones renamed and kept; (3) the whole-song
// row at the top of the song screen; (4) delete an upload from the My songs list with one confirm, its recording too.
// Screenshots of every changed screen go to <shots dir>. usage: PWMOD=<playwright> node tools/lab/small_fixes_test.cjs <shots dir>
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const pw = require(process.env.PWMOD || 'playwright');
const root = path.resolve(__dirname, '../..');
const shots = path.resolve(process.argv[2] || 'small-fixes-shots');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.onnx': 'application/octet-stream' };
const song = (id, title, made) => ({ id, title, titleEn: 'My song', artist: '', part: 'Whole recording', mine: true, maqam: 'Bayati on Re', made,
  versions: [{ id: 'upload', name: 'My oud notes', about: 'test', media: null, source: 'test',
    passes: [{ id: 'p1', title: 'Whole recording', end: 9, levels: null, notes: [[0, 're', 1], [0.6, 'mi', 1], [1.2, 'fa', 1], [1.8, 'sol', 1], [2.4, 'la', 1],
      [3.0, 'sol', 2], [3.6, 'fa', 2], [4.2, 'mi', 2], [4.8, 're', 2], [5.6, 'mi', 3], [6.2, 'fa', 3], [6.8, 're', 3]] }] }] });
const RECS = [
  { id: 'my-a', at: Date.UTC(2026, 10, 29, 10), song: song('my-a', 'v14044g50000crsstq7og65r0ojvt0d0', '2026-11-29') },
  { id: 'my-b', at: Date.UTC(2026, 11, 1, 10), song: song('my-b', 'Hob min tihib', '2026-12-01') },
  { id: 'my-c', at: Date.UTC(2026, 11, 2, 9), song: song('my-c', 'RPReplay Final1764670000', '2026-12-02') },
];
let fails = 0; const check = (ok, what) => { console.log((ok ? 'PASS ' : 'FAIL ') + what); if (!ok) fails++; };
(async () => {
  await fs.mkdir(shots, { recursive: true });
  const server = http.createServer(async (req, res) => {
    const asset = decodeURIComponent(new URL(req.url, 'http://localhost').pathname).replace(/^\/$/, '/index.html');
    const file = path.resolve(root, '.' + asset);
    if (!file.startsWith(root + path.sep)) { res.writeHead(404).end(); return; }
    try { const b = await fs.readFile(file); res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(b); }
    catch (_) { res.writeHead(404).end(); }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = 'http://localhost:' + server.address().port + '/';
  const browser = await pw.chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 375, height: 667 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
  await ctx.addInitScript(() => { localStorage.setItem('oudcoach.introSeen', 'true'); localStorage.setItem('oudcoach.seenIntro', 'true'); });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  let dialogs = 0; page.on('dialog', (d) => { dialogs++; d.accept(); });
  await page.goto(url + '#/');
  await page.evaluate(async (recs) => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open('oudcoach-mysongs', 1); r.onupgradeneeded = () => r.result.createObjectStore('songs', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    await new Promise((res, rej) => { const t = db.transaction('songs', 'readwrite'); recs.forEach((x) => t.objectStore('songs').put(x)); t.oncomplete = res; t.onerror = rej; });
    db.close();
  }, RECS);
  const shot = async (name) => { await page.waitForTimeout(400); await page.screenshot({ path: path.join(shots, name + '.png') }); };
  const go = async (hash) => { await page.evaluate((h) => { location.hash = h; }, hash); await page.waitForTimeout(700); };
  const stored = () => page.evaluate(async () => {
    const db = await new Promise((res) => { const r = indexedDB.open('oudcoach-mysongs', 1); r.onsuccess = () => res(r.result); });
    const all = await new Promise((res) => { const q = db.transaction('songs').objectStore('songs').getAll(); q.onsuccess = () => res(q.result); });
    db.close(); return all.map((r) => [r.id, r.song.title]);
  });
  const sheet = async () => { const x = await page.$('.sheet:not([hidden]) [data-close], #intro:not([hidden]) button'); if (x) { await x.click().catch(() => {}); await page.waitForTimeout(200); } };

  // (2) short names: the two long names renamed, the readable one kept, saved back
  await page.goto(url + '#/songs'); await page.reload(); await page.waitForTimeout(900); await sheet();
  const titles = await page.$$eval('#homeSongs .mine-row .sc-ar', (a) => a.map((e) => e.textContent));
  console.log('My songs titles:', JSON.stringify(titles));
  check(titles.includes('Upload 1 · 29 Nov') && titles.includes('Upload 2 · 2 Dec') && titles.includes('Hob min tihib'), 'long upload names shown short; a readable name kept');
  const st = await stored();
  check(st.some(([id, t]) => id === 'my-a' && t === 'Upload 1 · 29 Nov') && st.some(([id, t]) => id === 'my-c' && t === 'Upload 2 · 2 Dec'), 'the short names are saved back');
  const naming = await page.evaluate(async () => { const m = await import('./js/my-songs.js'); return [m.fileLike('IMG_4821'), m.fileLike('v14044g50000crsstq7og65r0ojvt0d0'), m.fileLike('RPReplay Final1764670000'), m.fileLike('Hob min tihib'), m.fileLike('Sama3i bayati'), m.uploadName(3, Date.UTC(2026, 11, 2, 12))]; });
  check(JSON.stringify(naming) === JSON.stringify([true, true, true, false, false, 'Upload 3 · 2 Dec']), 'a new upload: file-like names become "Upload N · day Mon" ' + JSON.stringify(naming));
  // (4) the delete buttons, one per upload, 44 px
  const dels = await page.$$eval('#homeSongs .mine-del', (a) => a.map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }));
  check(dels.length === 3 && dels.every(([w, h]) => w >= 44 && h >= 44), 'a 44 px delete button beside each of the 3 uploads ' + JSON.stringify(dels));
  const mineTop = await page.$eval('#homeSongs .mine-row', (e) => e.getBoundingClientRect().top + scrollY);
  await page.evaluate((y) => scrollTo(0, y - 120), mineTop);
  await shot('1-my-songs-short-names-and-delete');
  const builtInBefore = await page.$$eval('#homeSongs > .song-card', (a) => a.length);
  await page.click('#homeSongs .mine-row:nth-of-type(1) .mine-del, #homeSongs .mine-row .mine-del');
  await page.waitForTimeout(600);
  const after = await page.$$eval('#homeSongs .mine-row .sc-ar', (a) => a.map((e) => e.textContent));
  const st2 = await stored();
  check(dialogs === 1 && after.length === 2 && st2.length === 2, `one confirm, then the upload is gone from the list and the phone (list ${after.length}, saved ${st2.length})`);
  check((await page.$$eval('#homeSongs > .song-card', (a) => a.length)) === builtInBefore, 'built-in songs untouched');
  await page.evaluate((y) => scrollTo(0, y - 120), mineTop);
  await shot('2-my-songs-after-delete');

  // (3) the whole-song row: since SONG_ROOMY (owner 2026-12-06: "The whole intro, it shouldn't be the first thing on the
  // top") right after the lines, once (an upload and a built-in song)
  await page.click('#homeSongs .mine-row .song-card'); await page.waitForTimeout(700);
  const whole = () => page.evaluate(() => { const w = document.querySelector('#songView .path-row.whole'), r = w && w.getBoundingClientRect();
    return w ? { under: w.previousElementSibling && w.previousElementSibling.id, top: Math.round(r.top), bottom: Math.round(r.bottom), n: document.querySelectorAll('#songView .path-row.whole').length } : null; });
  let first = await whole();
  check(!!first && first.under === 'svNext' && first.n === 1, 'upload song: the whole-recording row right after the chosen line\'s card (SONG_V3) ' + JSON.stringify(first));
  await shot('3-upload-song-whole-row-after-lines');
  await go('#/songs'); await page.click('#homeSongs > .song-card'); await page.waitForTimeout(700);
  first = await whole();
  check(!!first && first.under === 'svNext' && first.n === 1, 'built-in song: the whole-song row right after the chosen line\'s card (SONG_V3) ' + JSON.stringify(first));
  await shot('4-song-whole-row-after-lines');

  // (1) Home in one tap: on every non-tab screen beside Back, none on the tabs; from a lesson to Home
  const homes = await page.$$eval('.screen', (a) => a.map((s) => [s.id, s.classList.contains('tabbed'), !!s.querySelector('.bar .home-btn')]));
  // TWO_BUTTONS (the owner, 2026-12-06 evening: "only 2 buttons up"): no Home where the bar has its gear (the lesson, the song page)
  check(homes.every(([, , h]) => !h), 'no Home button in any top bar (the owner: only 2 buttons up; the tab bar is home): ' + homes.filter(([, , h]) => h).map(([id]) => id).join(' '));
  const bars = await page.$$eval('#lesson .bar button, #songView .bar button', (a) => a.length);
  check(bars === 4, 'the lesson and the song page: two buttons each in the bar (back, settings): ' + bars);
  await page.click('#path .path-row'); await page.waitForTimeout(300); await page.click('#svContinue'); await page.waitForTimeout(700);   // SONG_V3: a chip chooses, the card's button opens
  const lh = await page.evaluate(() => location.hash);
  await shot('5-lesson-home-button');
  check(!(await page.$('#lesson .bar .home-btn')) && !!(await page.$('#lessonOptions #editNotesBtn')), `the lesson (${lh}): no Home or ✎ in the bar; Edit notes in the ⋯ menu`);
  for (const [h, n] of [['#/upload', '6-upload-home-button'], ['#/settings', '7-settings-home-button']]) { await go(h); await shot(n); }
  check(errors.length === 0, 'no page errors ' + JSON.stringify(errors.slice(0, 3)));
  await browser.close(); server.close();
  console.log(fails ? `FAILED ${fails}` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
