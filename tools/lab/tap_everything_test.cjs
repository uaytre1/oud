// The tap-everything test (a bug finder; the My takes button was dead for four days and no test saw it). At phone size,
// from a fresh state for every tap, it opens each screen and taps every visible button, link, switch and summary once,
// then lists each control that throws an error (page error or console error) or changes nothing at all: no route,
// text, hidden/open/pressed/checked state, scroll, sound, speech, file chooser, dialog, download, share or microphone.
// A control that "changes nothing" is not always a bug (a Hear button with no sound bank yet): the list is read by hand.
// usage: PWMOD=<playwright module> node tools/lab/tap_everything_test.cjs <out.json> [route ...]   (default: every screen)
// A route may carry states before its hash, joined by '+', then ':' (e.g. 'mysong+running:#/lesson/1/slow'):
//   intro    the first visit (the welcome sheet up)
//   mysong   a song made from a recording is open (a small made song with sure and "listen only" notes, no audio)
//   running  the lesson step is started first (its main button), with the fake microphone
//   upload   an upload is done first (UPLOAD=<audio file> in the environment; skipped without it)
//   offline  the app installed (service worker), then the network cut and the page reloaded
// STATES=1 runs the default list of state routes instead of the plain screens.
// env: BROWSER=chromium (default) | webkit (needs the WebKit build of Playwright installed)
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const pw = require(process.env.PWMOD || 'playwright');
const root = path.resolve(__dirname, '../..');
const [outFile, ...only] = process.argv.slice(2);
const PLAIN = ['#/', '#/songs', '#/practice', '#/tuner', '#/song', '#/lesson/1/listen', '#/lesson/1/slow', '#/lesson/1/time',
  '#/daily', '#/pace', '#/path', '#/settings', '#/record-oud', '#/echo', '#/taqsim', '#/tremolo', '#/write', '#/tone', '#/upload', 'intro:#/'];
const STATE_ROUTES = ['mysong:#/song', 'mysong:#/lesson/1/listen', 'mysong:#/lesson/1/slow', 'mysong:#/lesson/1/time',
  'running:#/lesson/1/slow', 'running:#/lesson/1/time', 'mysong+running:#/lesson/1/slow', 'running:#/tuner', 'upload:#/upload',
  ...['#/', '#/songs', '#/practice', '#/tuner', '#/song', '#/lesson/1/listen', '#/lesson/1/slow', '#/settings', '#/record-oud', '#/upload'].map((r) => 'offline:' + r)];
// a small made song: notes only (no recording), sure notes, repeats and "listen only" ('g') notes, as js/my-songs.js saves it
const MYSONG = { id: 'my-taptest', title: 'Tap test song', titleEn: 'My song', artist: '', part: 'Whole recording', mine: true, maqam: 'Bayati on Re', made: '2026-12-02',
  versions: [{ id: 'upload', name: 'My oud notes', about: 'test', media: null, source: 'test',
    passes: [{ id: 'p1', title: 'Whole recording', end: 9, levels: null, notes: [[0, 're', 1], [0.6, 'mi', 1, 'g'], [1.2, 'fa', 1], [1.8, 'fa', 1, 'r'], [2.4, 'sol', 1, 'g'],
      [3.0, 'la', 1], [3.8, 'sol', 2], [4.4, 'fa', 2, 'g'], [5.0, 'mi', 2], [5.6, 're', 2], [6.4, 'laL', 2, 'g'], [7.2, 're', 2]] }] }] };
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.mp4': 'video/mp4', '.onnx': 'application/octet-stream' };
const CONTROLS = 'button, a[href], summary, input[type=checkbox], input[type=radio], select, [role=button]';
// counters of effects that leave no mark in the page
const HOOKS = () => {
  const w = window; w.__fx = { sound: 0, speech: 0, media: 0, mic: 0, download: 0, share: 0, open: 0 };
  // a control the user can see and tap: rendered, not disabled, not inside [hidden] or a closed <details> (its own summary excepted)
  w.__ctl = (sel) => [...document.querySelectorAll(sel)].filter((e) => {
    if (e.disabled || e.closest('[hidden]')) return false;
    const d = e.closest('details:not([open])'); if (d && !(e.tagName === 'SUMMARY' && e.parentElement === d)) return false;
    if (!(e.offsetParent || e.getClientRects().length)) return false;
    const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; });
  const wrap = (o, k, f) => { if (!o || !o[k]) return; const g = o[k]; o[k] = function (...a) { try { f(); } catch (_) {} return g.apply(this, a); }; };
  for (const C of ['AudioScheduledSourceNode', 'AudioBufferSourceNode', 'OscillatorNode', 'ConstantSourceNode'])   // each may carry its own start
    if (w[C] && Object.prototype.hasOwnProperty.call(w[C].prototype, 'start')) wrap(w[C].prototype, 'start', () => w.__fx.sound++);
  wrap(w.HTMLMediaElement && w.HTMLMediaElement.prototype, 'play', () => w.__fx.media++);
  wrap(w.speechSynthesis, 'speak', () => w.__fx.speech++);
  if (navigator.mediaDevices) wrap(navigator.mediaDevices, 'getUserMedia', () => w.__fx.mic++);
  wrap(w.HTMLAnchorElement && w.HTMLAnchorElement.prototype, 'click', function () { w.__fx.download++; });
  if (navigator.share) wrap(navigator, 'share', () => w.__fx.share++);
  wrap(w, 'open', () => w.__fx.open++);
};
const SNAP = () => {
  const vis = (e) => !!(e.offsetParent || e.getClientRects().length);
  let h = 0; const s = document.body.innerText; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return JSON.stringify({ hash: location.hash, text: h, hidden: document.querySelectorAll('[hidden]').length,
    pressed: [...document.querySelectorAll('[aria-pressed]')].map((e) => e.getAttribute('aria-pressed')).join(''),
    checked: [...document.querySelectorAll('input')].map((e) => (e.checked ? 1 : 0) + ':' + e.value).join(','),
    open: [...document.querySelectorAll('details')].map((e) => (e.open ? 1 : 0)).join(''),
    on: [...document.querySelectorAll('.on, .active, .sel, .selected')].filter(vis).map((e) => e.tagName + ':' + (e.id || e.textContent.trim().slice(0, 20))).join('|'), sy: Math.round(scrollY),   // WHICH are marked, not how many
    fx: window.__fx });   // not the focus: every tap moves it
};
(async () => {
  const server = http.createServer(async (req, res) => {
    const asset = decodeURIComponent(new URL(req.url, 'http://localhost').pathname).replace(/^\/$/, '/index.html');
    const file = path.resolve(root, '.' + asset);
    if (!file.startsWith(root + path.sep)) { res.writeHead(404).end(); return; }
    try { const b = await fs.readFile(file); res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(b); }
    catch (_) { res.writeHead(404).end(); }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = 'http://localhost:' + server.address().port + '/';
  const kind = process.env.BROWSER || 'chromium';
  const browser = await pw[kind].launch(kind === 'chromium' ? { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] } : {});
  const ROUTES = only.length ? only : process.env.STATES ? STATE_ROUTES.filter((r) => !r.startsWith('upload') || process.env.UPLOAD) : PLAIN;
  const rows = [];
  const fresh = async (route) => {
    const cut = route.indexOf('#'), states = route.slice(0, cut).replace(/:$/, '').split('+').filter(Boolean), hash = route.slice(cut);
    const has = (x) => states.includes(x);
    const ctx = await browser.newContext({ viewport: { width: 375, height: 667 }, isMobile: kind === 'chromium', hasTouch: true, serviceWorkers: has('offline') ? 'allow' : 'block' });
    if (kind === 'chromium') await ctx.grantPermissions(['microphone']);
    await ctx.addInitScript(HOOKS);
    if (!has('intro')) await ctx.addInitScript(() => localStorage.setItem('oudcoach.introSeen', 'true'));
    if (has('mysong')) await ctx.addInitScript((song) => { localStorage.setItem('oudcoach.testSong', JSON.stringify(song)); localStorage.setItem('oudcoach.song', JSON.stringify(song.id)); }, MYSONG);
    const p = await ctx.newPage(), errors = [], fx = { chooser: 0, dialog: 0 };
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|favicon|ERR_INTERNET_DISCONNECTED/.test(m.text())) errors.push(m.text()); });
    p.on('filechooser', () => fx.chooser++); p.on('dialog', (d) => { fx.dialog++; d.dismiss().catch(() => {}); });
    p.on('download', () => fx.chooser++);
    if (has('offline')) {   // install first (the service worker takes the page), then cut the network and reload
      await p.goto(url + '#/', { waitUntil: 'load' }); await p.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 20000 });
      await p.waitForTimeout(1500); await ctx.setOffline(true);
      await p.goto(url + hash, { waitUntil: 'load' }).catch(() => {});
    } else await p.goto(url + hash, { waitUntil: 'load' });
    await p.waitForTimeout(700);
    if (has('upload')) {   // an upload done: the done screen with its buttons
      await p.setInputFiles('#upFile', process.env.UPLOAD);
      await p.waitForFunction(() => /Open the song|Make another/.test(document.querySelector('#uploadView').innerText), null, { timeout: 120000 });
      await p.waitForTimeout(500);
    }
    if (has('running')) { await p.click('#mainBtn').catch(() => {}); await p.waitForTimeout(1500); }
    const setupErrors = errors.splice(0);   // what opening the screen printed is not a control's error
    return { ctx, p, errors, fx, setupErrors };
  };
  const list = (p) => p.evaluate((sel) => window.__ctl(sel).map((e, k) => ({
    k, tag: e.tagName.toLowerCase(), id: e.id || '', label: (e.getAttribute('aria-label') || e.innerText || e.value || e.getAttribute('href') || '').trim().replace(/\s+/g, ' ').slice(0, 48) })), CONTROLS);
  for (const route of ROUTES) {
    let { ctx, p, errors, setupErrors } = await fresh(route);
    const controls = await list(p), loadErrors = [...setupErrors, ...errors];
    if (loadErrors.length) rows.push({ route, control: '(opening the screen)', result: 'ERROR', detail: loadErrors.slice(0, 3) });
    await ctx.close();
    for (const c of controls) {
      let fx; ({ ctx, p, errors, fx } = await fresh(route));
      const now = await list(p);
      const at = now.findIndex((x) => x.tag === c.tag && x.id === c.id && x.label === c.label);
      let result = 'changed', detail = '';
      if (at < 0) { result = 'NOT FOUND AGAIN'; }
      else {
        const arr = await p.evaluateHandle((sel) => window.__ctl(sel), CONTROLS), handles = [];
        for (let i = 0, n = await arr.evaluate((x) => x.length); i < n; i++) handles.push(await arr.evaluateHandle((x, i) => x[i], i));
        // the tap scrolls the control into view first: that scroll is the test's, not the control's
        await handles[at].scrollIntoViewIfNeeded().catch(() => {}); await p.waitForTimeout(200);
        const before = await p.evaluate(SNAP), fx0 = JSON.stringify(fx); const n0 = errors.length;
        try { await handles[at].click({ timeout: 2500 }); } catch (e) { result = 'CANNOT TAP'; detail = e.message.split('\n')[0].slice(0, 160); }
        await p.waitForTimeout(800);
        const after = await p.evaluate(SNAP).catch(() => 'navigated');
        if (errors.length > n0) { result = 'ERROR'; detail = errors.slice(n0, n0 + 3); }
        else if (result === 'changed' && before === after && JSON.stringify(fx) === fx0) result = 'NO CHANGE';
      }
      rows.push({ route, k: c.k, control: `${c.tag}${c.id ? '#' + c.id : ''} "${c.label}"`, result, detail });
      await ctx.close();
    }
    process.stderr.write(`${route}: ${controls.length} controls\n`);
  }
  await browser.close(); server.close();
  const bad = rows.filter((r) => r.result !== 'changed');
  await fs.writeFile(outFile, JSON.stringify({ browser: kind, routes: ROUTES, taps: rows.length, bad, rows }, null, 1));
  console.log(`${kind}: ${rows.length} taps on ${ROUTES.length} screens; ${bad.length} to read: ` +
    ['ERROR', 'NO CHANGE', 'CANNOT TAP', 'NOT FOUND AGAIN'].map((k) => `${k} ${bad.filter((r) => r.result === k).length}`).join(', '));
})().catch((e) => { console.error('FAIL:', e.message); process.exit(1); });
