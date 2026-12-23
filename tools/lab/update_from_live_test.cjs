// A phone on the live build gets a new one: what the live build itself saved must still be there. Two REAL folders are
// served one after the other from one address (offline_update_test.cjs only renames the number of a single folder).
//  1. the old build opens, its offline worker takes over; a line is played to its end (progress and a take with sound),
//     an uploaded song with its recording is saved, a note is taken out of it, a setting is changed;
//  2. the new folder is served: "Tap to update" must show, at the top; the tap must bring the new build;
//  3. every record of every database and every localStorage key of before must be there, the same, and be seen in the app;
//  4. the network goes off: the new build opens again, and the recording still comes back byte for byte.
// usage: PWMOD=<playwright> node tools/lab/update_from_live_test.cjs <old folder> <new folder> [screenshot folder]
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PWMOD || 'playwright');
const [OLD, NEW] = process.argv.slice(2, 4).map((d) => path.resolve(d)), SHOTS = process.argv[4];
const buildOf = (d) => JSON.parse(fs.readFileSync(path.join(d, 'version.json'), 'utf8')).build;
const from = buildOf(OLD), to = buildOf(NEW);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.m4a': 'audio/mp4', '.mp4': 'video/mp4', '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.bin': 'application/octet-stream', '.woff2': 'font/woff2' };
let root = OLD;
const server = http.createServer((req, res) => {
  const name = decodeURIComponent(req.url.split('?')[0]), file = path.join(root, name.endsWith('/') ? name + 'index.html' : name);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
  const size = fs.statSync(file).size, r = /bytes=(\d*)-(\d*)/.exec(req.headers.range || ''), head = { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'max-age=600' };   /* as GitHub Pages */
  if (r) {
    const a = r[1] ? +r[1] : size - +r[2], b = r[1] && r[2] ? Math.min(+r[2], size - 1) : size - 1;
    res.writeHead(206, { ...head, 'Content-Range': `bytes ${a}-${b}/${size}`, 'Accept-Ranges': 'bytes', 'Content-Length': b - a + 1 }); fs.createReadStream(file, { start: a, end: b }).pipe(res);
  } else { res.writeHead(200, { ...head, 'Content-Length': size }); fs.createReadStream(file).pipe(res); }
});
const fails = [];
const ok = (name, good, info) => { console.log(`${good ? 'PASS' : 'FAIL'} ${name}${info && !good ? ': ' + info : ''}`); if (!good) fails.push(name); };
// every localStorage key and every record of every database, sound included, as short hashes
const snapshot = (p) => p.evaluate(async () => {
  const hex = async (buf) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].slice(0, 8).map((x) => x.toString(16).padStart(2, '0')).join('');
  const plain = async (v) => {
    if (v instanceof Blob) return `blob ${v.type} ${v.size} ${await hex(await v.arrayBuffer())}`;
    if (v instanceof ArrayBuffer) return `buffer ${v.byteLength} ${await hex(v)}`;
    if (ArrayBuffer.isView(v)) return `view ${v.byteLength} ${await hex(v.buffer.slice(v.byteOffset, v.byteOffset + v.byteLength))}`;
    if (Array.isArray(v)) return Promise.all(v.map(plain));
    if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v).sort()) o[k] = await plain(v[k]); return o; }
    return v;
  };
  const out = {};
  for (let i = 0; i < localStorage.length; i++) out['localStorage ' + localStorage.key(i)] = localStorage.getItem(localStorage.key(i));
  const get = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  for (const { name } of await indexedDB.databases()) {
    const db = await get(indexedDB.open(name));
    for (const s of db.objectStoreNames) {
      const st = () => db.transaction(s).objectStore(s), keys = await get(st().getAllKeys()), rows = await get(st().getAll());
      for (let i = 0; i < keys.length; i++) out[`${name}/${s} ${JSON.stringify(keys[i])}`] = JSON.stringify(await plain(rows[i]));
    }
    db.close();
  }
  return out;
});
const started = (p) => p.waitForFunction(() => window.__oudStarted === true, null, { timeout: 20000 });
// the build of the js/app.js this page gets now (through the offline worker), read as the page itself reads it
const version = (p) => p.evaluate(async () => (/const BUILD = '([^']+)'/.exec(await (await fetch('js/app.js')).text()) || [])[1] || '');
(async () => {
  if (from === to) { console.log(`FAIL the new build has the same number as the old one (${to}): phones would never be told`); process.exit(1); }
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, permissions: ['microphone'] }), p = await ctx.newPage(), errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.addInitScript(() => { if (!localStorage.getItem('oudcoach.introSeen')) for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true'); });
    await p.goto(base + '#/lesson/1/slow'); await started(p);
    await p.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 60000 });
    ok(`the old build ${from} is open and works offline`, (await version(p)).includes(from), await version(p));
    // played with the old build's own judge
    await p.locator('#mainBtn').click();
    await p.waitForFunction(() => window.__coach.practice.active, null, { timeout: 20000 });
    await p.waitForTimeout(1200);
    await p.evaluate(() => { const { practice, listener } = window.__coach; let t = listener.now();
      while (practice.active && practice.wi < practice.list.length) practice.waitNote({ midi: practice.list[practice.wi].midi, t: t += 0.45, rise: 25, lvl: 15 }); });
    const played = await p.waitForFunction(async () => localStorage.getItem('oudcoach.prog') && (await (await import('./js/takes.js')).takes.list()).length > 0, null, { timeout: 20000 }).then(() => true, () => false);
    ok('a line played in the old build left progress and a take', played);
    const saved = await p.evaluate(async () => {
      const { mySongs, makeSong } = await import('./js/my-songs.js'), { mediaStore } = await import('./js/media.js');
      const id = 'mine-update-proof', notes = [[0.1, 'sol', 1], [0.6, 'do', 1], [1.7, 'sol', 1, 'g'], [2.1, 're', 2], [3.4, 'do', 3]];
      const song = makeSong({ notes, start: 0.7, end: 4, maqamFamily: 'Bayati', tonic: 're', offset: 0, maqam: 'Bayati' }, { id, name: 'Kept song', duration: 6 });
      const rate = 8000, n = rate * 6, wav = new Uint8Array(44 + n * 2), dv = new DataView(wav.buffer), say = (o, s) => wav.set([...s].map((c) => c.charCodeAt()), o);
      say(0, 'RIFF'); say(8, 'WAVEfmt '); say(36, 'data');
      for (const [o, v] of [[4, wav.length - 8], [16, 16], [24, rate], [28, rate * 2], [40, n * 2]]) dv.setUint32(o, v, true);
      for (const [o, v] of [[20, 1], [22, 1], [32, 2], [34, 16]]) dv.setUint16(o, v, true);
      for (let i = rate; i < n; i++) dv.setInt16(44 + i * 2, Math.sin(i / rate * 440 * Math.PI * 2) * 4000, true);
      await mySongs.save({ id, song, at: Date.now() });
      localStorage.setItem('oudcoach.refHz', '442');
      return mediaStore.put(id + ':upload', new Blob([wav], { type: 'audio/wav' }), 'Kept song.wav');
    });
    ok('an uploaded song and its recording are saved in the old build', saved === true);
    await p.goto(base + '#/songs'); await p.reload(); await started(p); await p.waitForTimeout(1500);
    ok('the old build shows the saved song', (await p.locator('body').innerText()).includes('Kept song'));
    const before = await snapshot(p);
    // the new build is published
    root = NEW;
    await p.evaluate(() => window.dispatchEvent(new Event('online')));
    const bar = p.locator('#updateBar'), shown = await bar.waitFor({ timeout: 15000 }).then(() => true, () => false);
    const box = shown ? await bar.boundingBox() : null, text = shown ? await bar.innerText() : '';
    ok('"Tap to update" shows at the top', shown && /Tap to update/.test(text) && box.y >= 0 && box.y < 120, JSON.stringify({ text, box }));
    if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, 'prompt.png') }); }
    await p.evaluate(() => { window.__beforeTap = true; });
    let taps = 0, there = false;
    while (shown && !there && taps < 4) {   // a slow download says "Tap to retry": a person taps again
      await bar.click({ timeout: 5000 }).catch(() => {}); taps++;
      there = await p.waitForFunction(() => window.__oudStarted && !window.__beforeTap, null, { timeout: 15000 }).then(async () => (await version(p)) === to, () => false);
    }
    ok(`the tap brings build ${to}`, there, `${taps} taps, still ${await version(p).catch(() => '?')}`);
    if (there) console.log(`     (${taps} tap${taps > 1 ? 's' : ''})`);
    await p.waitForTimeout(1500);
    const after = await snapshot(p), gone = Object.keys(before).filter((k) => !(k in after)), changed = Object.keys(before).filter((k) => k in after && after[k] !== before[k]);
    ok(`all ${Object.keys(before).length} saved things are still there`, !gone.length, gone.join(', '));
    ok('and none of them changed', !changed.length, changed.map((k) => `${k}: ${before[k].slice(0, 90)} -> ${after[k].slice(0, 90)}`).join(' | '));
    ok('the new build shows the saved song', (await p.locator('body').innerText()).includes('Kept song'));
    if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'after.png') });
    await ctx.setOffline(true);
    await p.goto(base + '?again#/songs').catch(() => {}); await p.goto(base + '#/songs').catch(() => {});
    const off = await started(p).then(() => true, () => false);
    await p.waitForTimeout(800);
    ok('without a network the new build opens again', off && (await version(p)).includes(to));
    ok('and still has the song', off && (await p.locator('body').innerText()).includes('Kept song'));
    ok('no page errors', !errors.length, errors.join(' | '));
  } finally { await browser.close(); server.close(); }
  console.log(fails.length ? `update ${from} -> ${to}: ${fails.length} FAILED` : `update ${from} -> ${to}: all OK`);
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error('FAIL ' + (e.stack || e)); process.exit(1); });
