// SW_SAFE (sw.js): VERSION_CHECK and MEDIA_BY_REV, on a local server that plays three releases.
//  A  the build before (sw.js as at <base commit>, the old media layout) installs and serves media/plucks/plucks.json "A".
//  B  a new build whose version.json the "CDN" still serves as A: its install must fail, A stays in charge.
//  B  version.json fixed: it installs; only the changed media file is downloaded (the rest moved over, no download);
//     while it waits, the open page still gets plucks.json "A"; after Update it gets "B"; old media entries are gone.
//  C  a build whose js/app.js the "CDN" still serves as B: its install must fail, B stays in charge.
// usage: PWMOD=<playwright> node tools/lab/ui-tests/code-sw-safe.cjs [base commit, default HEAD]
// (2026-12-12, test-debt builder: the default was 1e47512, the build before MEDIA_BY_REV; its sw.js precaches tuner.css,
// which is gone, so its install fails on today's tree and A never takes over. HEAD = release to release with today's sw.js.)
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
const pw = require(process.env.PWMOD || 'playwright');
const ROOT = path.resolve(__dirname, '../../..'), base = process.argv[2] || 'HEAD';
const current = JSON.parse(fs.readFileSync(path.join(ROOT, 'version.json'), 'utf8')).build;
const oldSw = execFileSync('git', ['show', `${base}:sw.js`], { cwd: ROOT, encoding: 'utf8' }), newSw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.m4a': 'audio/mp4', '.mp4': 'video/mp4',
  '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.bin': 'application/octet-stream', '.wav': 'audio/wav' };
const S = { build: current, version: current, app: current, sw: 'old', plucks: 'A' };
let hits = {};
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(req.url.split('?')[0]), asset = p === '/' ? '/index.html' : p;
  hits[asset] = (hits[asset] || 0) + 1;
  let body;
  if (asset === '/version.json') body = JSON.stringify({ build: S.version });
  else if (asset === '/sw.js') {
    body = (S.sw === 'old' ? oldSw : newSw).replaceAll(current, S.build);
    if (S.plucks === 'B') body = body.replace(/("media\/plucks\/plucks\.json": ")[0-9a-f]+"/, '$1bbbbbbbbbb"');
  } else {
    try { body = fs.readFileSync(path.join(ROOT, asset)); } catch (_) { res.writeHead(404); return res.end(); }
    if (asset === '/js/app.js') body = body.toString().replaceAll(current, S.app);
    if (asset === '/media/plucks/plucks.json') body = JSON.stringify({ ...JSON.parse(body), variant: S.plucks });
  }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(asset)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  res.end(body);
});
(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = `http://localhost:${server.address().port}/`, fails = [];
  const check = (name, ok, info = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${info ? ': ' + info : ''}`); if (!ok) fails.push(name); };
  const browser = await pw.chromium.launch(), page = await browser.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => { for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true'); });
  const plucksVariant = () => page.evaluate(async () => (await (await fetch('media/plucks/plucks.json')).json()).variant);
  const state = () => page.evaluate(async () => {
    const reg = await navigator.serviceWorker.getRegistration();
    const name = (w) => (w ? w.scriptURL : null);
    return { active: name(reg.active), waiting: !!reg.waiting, installing: !!reg.installing, build: await (await caches.keys()).filter((k) => k.startsWith('oud-coach-')).join(',') };
  });
  const update = () => page.evaluate(async () => {
    const reg = await navigator.serviceWorker.getRegistration();
    try { await reg.update(); } catch (_) {}
    const w = reg.installing;
    if (w) await new Promise((r) => { w.addEventListener('statechange', () => { if (['installed', 'redundant'].includes(w.state)) r(); }); setTimeout(r, 30000); });
    return { waiting: !!reg.waiting, state: w ? w.state : 'none' };
  });
  try {
    // A
    await page.goto(url + '#/');
    await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 30000 });
    await page.waitForTimeout(500);
    check('A: the build before installs and serves its plucks.json', (await plucksVariant()) === 'A');
    // B, version.json still A
    Object.assign(S, { build: current + '-b', app: current + '-b', sw: 'new', plucks: 'B', version: current }); hits = {};
    const u1 = await update();
    check('B with a stale version.json: the install fails, A stays', !u1.waiting && u1.state === 'redundant' && (await plucksVariant()) === 'A', JSON.stringify(u1) + ' media requests ' + Object.keys(hits).filter((h) => h.startsWith('/media/')).length);
    // B, version.json right
    S.version = current + '-b'; hits = {};
    const u2 = await update();
    const media = Object.keys(hits).filter((h) => h.startsWith('/media/') || h.startsWith('/fonts/') && h.endsWith('.woff2'));
    check('B: installs and waits', u2.waiting, JSON.stringify(u2));
    check('B: only the changed media file is downloaded', media.length === 1 && media[0] === '/media/plucks/plucks.json', media.join(', '));
    check('B waiting: the open page still gets its own plucks.json', (await plucksVariant()) === 'A');
    await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.getRegistration();
      const changed = new Promise((r) => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true }));
      reg.waiting.postMessage('activate-update'); await Promise.race([changed, new Promise((r) => setTimeout(r, 10000))]);
      const w = reg.active;   // controllerchange comes when it starts activating; its clean-up ends at 'activated'
      if (w && w.state !== 'activated') await new Promise((r) => { w.addEventListener('statechange', () => { if (w.state === 'activated') r(); }); setTimeout(r, 10000); });
    });
    await page.waitForTimeout(800);
    check('B after Update: the new plucks.json', (await plucksVariant()) === 'B');
    const keys = await page.evaluate(async () => (await (await caches.open('oud-media')).keys()).map((r) => r.url));
    check('B: media kept only under this build\'s revs', keys.length > 0 && keys.every((k) => /\?rev=[0-9a-f]{10}$/.test(k)) && keys.some((k) => k.endsWith('plucks.json?rev=bbbbbbbbbb')), `${keys.length} entries` + (keys.every((k) => /\?rev=/.test(k)) ? '' : '; not by rev: ' + keys.filter((k) => !/\?rev=/.test(k)).slice(0, 3).join(' ')));
    await page.reload(); await page.waitForFunction(() => window.__oudStarted === true, null, { timeout: 15000 });
    const offline = await page.evaluate(async () => (await fetch('media/plucks/plucks-s1.m4a', { headers: { Range: 'bytes=0-99' } })).status);
    check('B: a media file is served from the cache with a range', offline === 206, 'status ' + offline);
    // C, js/app.js still B
    Object.assign(S, { build: current + '-c', version: current + '-c', app: current + '-b' }); hits = {};
    const u3 = await update();
    check('C with a stale js/app.js: the install fails, B stays', !u3.waiting && u3.state === 'redundant' && (await state()).build === 'oud-coach-' + current + '-b', JSON.stringify(u3) + ' ' + (await state()).build);
    check('no page errors', errors.length === 0, errors.join(' | '));
  } finally { await browser.close(); server.close(); }
  console.log(fails.length ? `sw safe: ${fails.length} FAILED` : 'sw safe: all OK');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
