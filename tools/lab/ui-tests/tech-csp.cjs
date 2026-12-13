// Review T10 (2026-12-13): with the Content-Security-Policy meta (index.html) nothing the app does is refused. Opens every
// screen, plays Listen, opens the tuner and a Slowly start (fake mic), then reads one upload to the end (the upload worker,
// CREPE and The Ear's worker), and counts securitypolicyviolation events, console errors and page errors. Must be 0.
// usage: PWMOD=<playwright> node tools/lab/ui-tests/tech-csp.cjs <short wav> [base url, default http://127.0.0.1:8990/]
const pw = require(process.env.PWMOD || 'playwright');
const WAV = process.argv[2], BASE = process.argv[3] || 'http://127.0.0.1:8990/';
const SCREENS = ['#/', '#/songs', '#/song', '#/lesson/1/listen', '#/lesson/1/slow', '#/lesson/1/time', '#/lesson/1/ear', '#/practice', '#/tuner', '#/path',
  '#/daily', '#/settings', '#/pace', '#/record-oud', '#/echo', '#/quiz', '#/upload'];
(async () => {
  const b = await pw.chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.grantPermissions(['microphone'], { origin: BASE.replace(/\/$/, '') });
  await ctx.addInitScript(() => {
    for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true');
    window.__csp = []; document.addEventListener('securitypolicyviolation', (e) => window.__csp.push(`${e.violatedDirective} ${e.blockedURI} ${e.sourceFile || ''}:${e.lineNumber || ''}`));
  });
  const p = await ctx.newPage(), bad = [], workers = new Set();
  ctx.on('request', (r) => { const m = /(upload-worker|ear-worker|crepe-tiny)[^/]*$/.exec(r.url()); if (m) workers.add(m[1]); });
  p.on('console', (m) => { if (m.type() === 'error') bad.push('console: ' + m.text().slice(0, 200)); });
  p.on('pageerror', (e) => bad.push('page: ' + e.message));
  ctx.on('weberror', (e) => bad.push('web: ' + e.error().message));
  await p.goto(BASE); await p.waitForFunction(() => window.__oudStarted === true, null, { timeout: 15000 });
  const csp = await p.evaluate(() => document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.content || '');
  console.log('policy:', csp || '(none)');
  for (const h of SCREENS) { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(700); }
  // sound and mic
  await p.evaluate(() => { location.hash = '#/lesson/1/listen'; }); await p.waitForTimeout(800); await p.click('#mainBtn').catch(() => {}); await p.waitForTimeout(2500);
  await p.evaluate(() => { location.hash = '#/lesson/1/slow'; }); await p.waitForTimeout(800); await p.click('#mainBtn').catch(() => {}); await p.waitForTimeout(2000);
  const listening = await p.evaluate(() => window.__coach.practice.active);
  await p.evaluate(() => { location.hash = '#/tuner'; }); await p.waitForTimeout(2000);
  // one upload read to the end
  await p.evaluate(() => { location.hash = '#/upload'; });
  await p.locator('#upBody .btn.primary').waitFor({ timeout: 30000 });
  const t0 = Date.now(); await p.setInputFiles('#upFile', WAV);
  let state = 'work';
  while (Date.now() - t0 < 300e3) {
    const s = await p.evaluate(() => ({ done: !!document.querySelector('#upBody .up-done'), err: document.querySelector('#upBody .up-error')?.textContent || '' }));
    if (s.done) { state = 'done'; break; } if (s.err) { state = 'error: ' + s.err; break; }
    await p.waitForTimeout(500);
  }
  const v = await p.evaluate(() => window.__csp.slice()), errs = bad.slice();
  // the policy is really on: an injected inline script (what an escaping slip would allow) does not run
  const blocked = await p.evaluate(async () => { const n = window.__csp.length; const sc = document.createElement('script'); sc.textContent = 'window.__pwned = 1'; document.body.append(sc);
    await new Promise((r) => setTimeout(r, 100)); return window.__pwned !== 1 && window.__csp.length > n; });
  await b.close();
  console.log(`slowly listening: ${listening}; upload: ${state} in ${((Date.now() - t0) / 1000).toFixed(1)} s; loaded: ${[...workers].join(', ')}`);
  console.log(`an injected inline script blocked: ${blocked}`);
  console.log(`CSP violations: ${v.length}${v.length ? '\n  ' + [...new Set(v)].join('\n  ') : ''}`);
  console.log(`console/page errors: ${errs.length}${errs.length ? '\n  ' + [...new Set(errs)].join('\n  ') : ''}`);
  const ok = blocked && !v.length && !errs.length && state === 'done' && listening === true && workers.has('upload-worker') && workers.has('ear-worker');
  console.log(ok ? 'PASS tech-csp' : 'FAIL tech-csp'); process.exit(ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
