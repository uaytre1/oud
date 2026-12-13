// Review T4 (2026-12-13): every mic failure is named in its own words (MIC_WHY, micWhy / micHelp in js/audio.js).
// getUserMedia is stubbed to reject with NotAllowedError, NotReadableError and NotFoundError; the tuner must show three
// different texts (before: "Microphone blocked" for all three). Also checks the lesson's Slowly start with the same stub.
// usage: PWMOD=<playwright> node tools/lab/ui-tests/tech-mic-why.cjs [base url, default http://127.0.0.1:8990/]
const pw = require(process.env.PWMOD || 'playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8990/';
const NAMES = ['NotAllowedError', 'NotReadableError', 'NotFoundError'];
(async () => {
  const browser = await pw.chromium.launch();
  const tuner = [], lesson = [], ear = [], errs = [];
  for (const name of NAMES) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    await ctx.addInitScript((name) => {
      for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true');
      const fail = () => Promise.reject(new DOMException('stubbed ' + name, name));
      if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = fail;
    }, name);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errs.push(`${name}: ${e.message}`));
    await page.goto(BASE + '#/tuner'); await page.waitForTimeout(1500);
    tuner.push(await page.evaluate(() => [document.querySelector('#tuWord').textContent, document.querySelector('#tuCents').textContent, document.querySelector('#tuHint').textContent].join(' | ')));
    await page.goto(BASE + '#/lesson/1/slow'); await page.waitForTimeout(1200);
    await page.click('#mainBtn').catch(() => {}); await page.waitForTimeout(1200);
    lesson.push(await page.evaluate(() => (document.querySelector('#msg') || {}).textContent || ''));
    await page.goto(BASE + '#/lesson/1/ear'); await page.waitForTimeout(1200);
    await page.click('#mainBtn').catch(() => {}); await page.waitForTimeout(1200);
    ear.push(await page.evaluate(() => (document.querySelector('#beSay') || {}).textContent || ''));
    await ctx.close();
  }
  await browser.close();
  NAMES.forEach((n, i) => console.log(`${n}\n  tuner:  ${tuner[i]}\n  lesson: ${lesson[i]}\n  by ear: ${ear[i]}`));
  const distinct = new Set(tuner).size;
  console.log(`tuner texts: ${distinct} different of ${NAMES.length}; page errors: ${errs.length}${errs.length ? ' ' + errs.join('; ') : ''}`);
  const ok = distinct === NAMES.length && !errs.length;
  console.log(ok ? 'PASS tech-mic-why' : 'FAIL tech-mic-why');
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
