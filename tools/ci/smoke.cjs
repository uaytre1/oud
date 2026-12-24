// Release gate, part 3: a 30-60 s smoke test in a phone-size Chromium of the folder that will be published.
// Loads the app, opens every main screen (each must show text, no page error, no console error, no failed request),
// waits for the offline worker, then reloads with the network off and checks the app still opens.
// Every file the page asked for must be in the worker's offline list (names built at run time too).
// usage: PWMOD=<playwright> [SIZE=820x1180] node tools/ci/smoke.cjs [site dir, default: the repo]   (exit 1 on any failure)
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const pw = require(process.env.PWMOD || 'playwright');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '../..'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.m4a': 'audio/mp4', '.wav': 'audio/wav',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.bin': 'application/octet-stream', '.woff2': 'font/woff2', '.mp4': 'video/mp4' };
const [W, H] = (process.env.SIZE || '390x844').split('x').map(Number);
const SCREENS = ['#/', '#/songs', '#/song', '#/lesson/1/listen', '#/lesson/1/slow', '#/practice', '#/tuner', '#/path', '#/daily',
  '#/settings', '#/upload', '#/pace', '#/record-oud', '#/echo', '#/quiz', '#/eight', '#/'];

function serve(root) {
  const server = http.createServer((req, res) => {
    let f = path.join(root, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(root)) { res.writeHead(403); return res.end(); }
    if (f.endsWith('/')) f += 'index.html';
    fs.stat(f, (e, st) => {
      if (e || !st.isFile()) { res.writeHead(404); return res.end(); }
      const type = TYPES[path.extname(f)] || 'application/octet-stream', m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
      if (m) {
        const a = m[1] ? +m[1] : 0, b = m[2] ? +m[2] : st.size - 1;
        res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${a}-${b}/${st.size}`, 'Accept-Ranges': 'bytes', 'Content-Length': b - a + 1 });
        fs.createReadStream(f, { start: a, end: b }).pipe(res);
      } else { res.writeHead(200, { 'Content-Type': type, 'Content-Length': st.size }); fs.createReadStream(f).pipe(res); }
    });
  });
  return new Promise((r) => server.listen(0, '127.0.0.1', () => r(server)));
}

(async () => {
  const t0 = Date.now(), server = await serve(ROOT), base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await pw.chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, permissions: ['microphone'] });
  await ctx.addInitScript(() => { for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true'); });
  const page = await ctx.newPage(), fails = [];
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8'), asked = new Set();
  const listed = new Set([...JSON.parse(/const ASSETS = (\[[\s\S]*?\]);/.exec(sw)[1]), ...Object.keys(JSON.parse(/const MEDIA = (\{[\s\S]*?\});/.exec(sw)[1])), '', 'sw.js']);
  let where = 'load';
  page.on('pageerror', (e) => fails.push(`${where}: page error: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') fails.push(`${where}: console error: ${m.text()}`); });
  page.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(base)) fails.push(`${where}: ${r.status()} ${r.url().slice(base.length)}`); });
  page.on('requestfailed', (r) => { if (r.url().startsWith(base) && !/ERR_ABORTED/.test(r.failure()?.errorText || '')) fails.push(`${where}: request failed ${r.url().slice(base.length)} ${r.failure()?.errorText}`); });
  page.on('request', (r) => { if (r.url().startsWith(base)) asked.add(decodeURIComponent(r.url().slice(base.length).split(/[?#]/)[0])); });
  const visible = () => page.evaluate(() => {
    const s = [...document.querySelectorAll('section.screen')].find((x) => !x.hidden);
    const err = document.getElementById('bootError');
    return { id: s ? s.id : null, text: s ? s.innerText.trim().length : 0, bootError: !!(err && !err.hidden) };
  });
  await page.goto(base, { waitUntil: 'load' });
  // the start module (index.html BOOT_ERROR) sets __oudStarted when js/app.js has run to its end
  if (!(await page.waitForFunction(() => window.__oudStarted === true, null, { timeout: 15000 }).then(() => true, () => false))) fails.push('load: the app did not start in 15 s');
  for (const h of SCREENS) {
    where = h;
    await page.evaluate((x) => { location.hash = x; }, h);
    await page.waitForTimeout(450);
    const v = await visible();
    if (!v.id || v.text < 10) fails.push(`${h}: blank screen (${JSON.stringify(v)})`);
    if (v.bootError) fails.push(`${h}: the error screen is showing`);
    console.log(`${h.padEnd(20)} ${v.id || '(none)'} ${v.text} chars`);
  }
  // offline: the worker must have everything the page loads
  where = 'offline worker';
  const ready = await page.evaluate(() => Promise.race([navigator.serviceWorker.ready.then(() => true), new Promise((r) => setTimeout(() => r(false), 30000))]));
  if (!ready) fails.push('the offline worker did not become ready in 30 s');
  else {
    await page.waitForTimeout(500);
    await ctx.setOffline(true);
    where = 'offline reload';
    // a real reload: until 22 December 2026 this was goto(base + '#/'), the address already open, which loads nothing
    await page.reload({ waitUntil: 'load' }).catch((e) => fails.push('offline reload failed: ' + e.message));
    if (!(await page.waitForFunction(() => window.__oudStarted === true, null, { timeout: 15000 }).then(() => true, () => false))) fails.push('offline: the app did not start');
    for (const h of ['#/songs', '#/song', '#/tuner', '#/']) {
      await page.evaluate((x) => { location.hash = x; }, h); await page.waitForTimeout(350);
      const v = await visible();
      if (!v.id || v.text < 10 || v.bootError) fails.push(`offline ${h}: did not open (${JSON.stringify(v)})`);
    }
    await ctx.setOffline(false);
  }
  for (const f of asked) if (!listed.has(f)) fails.push(`${f} is loaded by the page and is not in the offline list (sw.js)`);
  await browser.close(); server.close();
  for (const f of fails) console.error('FAIL ' + f);
  console.log(`smoke ${W}x${H}: ${asked.size} files asked for, ${SCREENS.length} screens online, 4 offline, ${((Date.now() - t0) / 1000).toFixed(1)} s: ${fails.length ? fails.length + ' problem(s)' : 'OK'}`);
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
