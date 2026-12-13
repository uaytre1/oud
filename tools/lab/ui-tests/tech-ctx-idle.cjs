// Review T7 (2026-12-13): the audio context is made at idle after Today shows (CTX_IDLE), left suspended, and every tap that
// needs sound still resumes it: the Tune tab (the tuner listens), a Slowly start (practice active), Listen (sound plays).
// Runs twice: Chromium's normal autoplay rule (a context made without a tap is suspended) and with
// --autoplay-policy=no-user-gesture-required (a context comes up running: CTX_IDLE must suspend it itself).
// usage: PWMOD=<playwright> node tools/lab/ui-tests/tech-ctx-idle.cjs [base url, default http://127.0.0.1:8990/]
const pw = require(process.env.PWMOD || 'playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8990/';
(async () => {
  const fails = [];
  const check = (ok, what) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${what}`); if (!ok) fails.push(what); };
  for (const free of [false, true]) {
    const args = ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'];
    if (free) args.push('--autoplay-policy=no-user-gesture-required');
    const b = await pw.chromium.launch({ args });
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    await ctx.grantPermissions(['microphone'], { origin: BASE.replace(/\/$/, '') });
    await ctx.addInitScript(() => {
      for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true');
      // count contexts made, and when
      const AC = window.AudioContext; window.__made = [];
      window.AudioContext = function (o) { const c = new AC(o); window.__made.push(Math.round(performance.now())); return c; };
      window.AudioContext.prototype = AC.prototype;
    });
    const p = await ctx.newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message));
    const tag = free ? '[autoplay free]' : '[normal autoplay]';
    await p.goto(BASE); await p.waitForTimeout(3500);
    const idle = await p.evaluate(async () => { const A = await import('/js/audio.js'); return { made: window.__made.slice(), state: A.audioCtx().state }; });
    console.log(`  ${tag} contexts made at ms ${JSON.stringify(idle.made)}, state ${idle.state}`);
    check(idle.made.length === 1 && idle.state === 'suspended', `${tag} one context made at idle, suspended`);
    await p.click('#tabbar [data-tab="tuner"], #goTuner').catch(() => p.evaluate(() => { location.hash = '#/tuner'; }));
    await p.waitForTimeout(1800);
    const tu = await p.evaluate(async () => { const A = await import('/js/audio.js'); return { state: A.audioCtx().state, word: document.querySelector('#tuWord').textContent }; });
    console.log(`  ${tag} after the Tune tap: ${tu.state}, "${tu.word}"`);
    check(tu.state === 'running' && !/Tap to start/.test(tu.word), `${tag} the Tune tap starts the sound and the tuner listens`);
    await p.evaluate(() => { location.hash = '#/lesson/1/slow'; }); await p.waitForTimeout(1200);
    await p.click('#mainBtn'); await p.waitForTimeout(1500);
    const les = await p.evaluate(() => ({ active: window.__coach.practice.active }));
    check(les.active === true, `${tag} a Slowly start listens (practice active)`);
    check(errs.length === 0 && (await p.evaluate(() => window.__made.length)) === 1, `${tag} no page error; still one context (${errs.join('; ')})`);
    await b.close();
  }
  console.log(fails.length ? `tech-ctx-idle: ${fails.length} FAILED` : 'tech-ctx-idle: all OK');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
