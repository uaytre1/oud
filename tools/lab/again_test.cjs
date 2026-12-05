// AGAIN_RESTART (2026-12-06): in Listen with the real recording, "Again" plays the line from its start; after a Stop part
// way "Continue" resumes there and "Again from the start" starts over; screenshots of the buttons at 390x844 and 375x667.
// usage: PWMOD=<playwright> node tools/lab/again_test.cjs <port> <shots dir>
const { chromium } = require(process.env.PWMOD), fs = require('fs');
const [port, out] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
let fails = 0; const check = (ok, msg) => { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) fails++; };
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), errs = [];
  for (const [w, h] of [[390, 844], [375, 667]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await ctx.addInitScript(() => { const set = (k, x) => localStorage.setItem('oudcoach.' + k, JSON.stringify(x));
      set('song', 'hob-min-tihib'); set('ver.hob-min-tihib', 'player-1'); set('introSeen', true); set('realMode', true); set('useReal', true); });
    const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(String(e)));
    await p.goto(`http://localhost:${port}/#/lesson/all/listen`); await p.waitForTimeout(1200);
    const labels = () => p.$$eval('#actions button', (a) => a.map((x) => x.textContent.trim()));
    const t = () => p.evaluate(() => document.querySelector('#realVideo').currentTime);
    await p.click('#mainBtn'); await p.waitForTimeout(400);
    let t0 = null; for (let k = 0; k < 30 && !(t0 = await p.evaluate(() => { const v = document.querySelector('#realVideo'); return v.paused ? null : v.currentTime; })); k++) await p.waitForTimeout(200);
    check(t0 != null, `${w}x${h}: the real recording plays (${t0})`);
    await p.waitForTimeout(3000); await p.click('#mainBtn'); await p.waitForTimeout(400);
    const stopAt = await t(), L = await labels();
    check(L.some((x) => /Continue/.test(x)) && L.some((x) => /Again from the start/.test(x)), `${w}x${h}: after Stop part way: Continue and Again from the start (${JSON.stringify(L.filter((x) => /Continue|Again|Listen|Next/.test(x)))})`);
    await p.screenshot({ path: `${out}/${w}x${h}-listen-stopped.png` });
    await p.click('text=Again from the start'); await p.waitForTimeout(700);
    const t1 = await t();
    check(t1 < stopAt - 0.8, `${w}x${h}: Again starts over (was ${stopAt.toFixed(2)} s, now ${t1.toFixed(2)} s)`);
    for (let k = 0; k < 40 && (await t()) < t1 + 0.5; k++) await p.waitForTimeout(100);   // playing for real (a loaded Mac starts late)
    await p.click('#mainBtn'); await p.waitForTimeout(400);
    const stop2 = await t(); await p.click('#mainBtn'); await p.waitForTimeout(700);
    const t2 = await t();
    check(Math.abs(t2 - stop2) < 0.6, `${w}x${h}: Continue resumes where it stopped (${stop2.toFixed(2)} -> ${t2.toFixed(2)})`);
    await p.click('#mainBtn'); await ctx.close();
  }
  check(!errs.length, 'no page errors ' + JSON.stringify(errs));
  await b.close(); console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
