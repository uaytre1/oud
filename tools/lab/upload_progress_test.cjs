// PROG_SMOOTH: the upload's one bar, sampled every half second through a real upload: never backwards; never the same
// number for more than 3 s; under 2 s at 99 or above before "done"; the step named in plain words (a screenshot at
// 375x667 the first time each name shows); then a second upload is cancelled in the middle.
// usage: PWMOD=<playwright> node tools/lab/upload_progress_test.cjs <port of a server on the app dir> <source.wav> <shots dir>
const fs = require('node:fs/promises'), path = require('node:path'), pw = require(process.env.PWMOD || 'playwright');
const [port, wav, shots] = process.argv.slice(2), origin = 'http://localhost:' + port;
let fails = 0; const check = (ok, what) => { console.log((ok ? 'ok   ' : 'FAIL ') + what); if (!ok) fails++; };
(async () => {
  await fs.mkdir(shots, { recursive: true });
  const b = await pw.chromium.launch(), ctx = await b.newContext({ viewport: { width: 375, height: 667 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
  await ctx.addInitScript(() => { localStorage.setItem('oudcoach.introSeen', 'true'); localStorage.setItem('oudcoach.seenIntro', 'true'); });
  const p = await ctx.newPage(), errors = []; p.on('pageerror', (e) => errors.push(String(e)));
  await p.goto(origin + '/#/upload'); await p.locator('#upBody .btn.primary').waitFor();
  await p.setInputFiles('#upFile', wav);
  const S = [], names = [], t0 = Date.now();
  for (;;) {
    const s = await p.evaluate(() => ({ pct: document.querySelector('#upBody .up-pct')?.textContent || '', step: document.querySelector('#upBody .up-step')?.textContent || '', done: !!document.querySelector('#upBody .up-done') }));
    const t = (Date.now() - t0) / 1000;
    if (s.done) { S.push({ t, done: true }); break; }
    const v = parseInt(s.pct, 10); if (Number.isFinite(v)) S.push({ t, v, step: s.step });
    if (s.step && names[names.length - 1] !== s.step) { names.push(s.step); await p.screenshot({ path: path.join(shots, `step-${names.length}.png`) }); }
    if (t > 900) break;
    await p.waitForTimeout(500);
  }
  const V = S.filter((x) => x.v != null), end = S[S.length - 1];
  check(!!end.done, `the upload finished (${end.t.toFixed(0)} s, ${V.length} samples)`);
  check(V.every((x, i) => !i || x.v >= V[i - 1].v), 'never backwards');
  let still = 0, worst = 0; for (let i = 1; i < V.length; i++) { if (V[i].v === V[i - 1].v) { still += V[i].t - V[i - 1].t; worst = Math.max(worst, still); } else still = 0; }
  check(worst <= 3.01, `never the same number more than 3 s (longest ${worst.toFixed(1)} s)`);
  let jump = 0; for (let i = 1; i < V.length; i++) jump = Math.max(jump, V[i].v - V[i - 1].v);
  check(jump <= 5, `never more than 5 points between two looks (largest ${jump})`);
  const hi = V.filter((x) => x.v >= 99), at99 = hi.length ? end.t - hi[0].t : 0;
  check(at99 < 2, `under 2 s at 99 or above before done (${at99.toFixed(1)} s)`);
  console.log('     steps shown: ' + names.join(' -> ') + '; numbers: ' + V.filter((x, i) => !i || x.v !== V[i - 1].v).map((x) => x.v).join(' '));
  check(names.includes('Listening to the pitch') && names.includes('Shaping the tremolos'), 'the steps named in plain words');
  // cancel in the middle
  await p.goto(origin + '/#/upload'); await p.locator('#upBody .btn.primary').waitFor({ timeout: 10000 }).catch(() => {});
  const choose = await p.$('#upBody .btn.primary'); if (choose && (await choose.textContent()).includes('Make another')) await choose.click();
  await p.evaluate(() => { const a = [...document.querySelectorAll('#upBody .btn')].find((x) => /Make another/.test(x.textContent)); if (a) a.click(); });
  await p.setInputFiles('#upFile', wav); await p.locator('#upBody .up-pct').waitFor();
  await p.waitForFunction(() => parseInt(document.querySelector('#upBody .up-pct')?.textContent || '0', 10) >= 10, null, { timeout: 120000 }).catch(() => {});
  await p.locator('#upBody .btn.second', { hasText: 'Cancel' }).click();
  await p.waitForTimeout(800);
  const back = await p.evaluate(() => !!document.querySelector('#upBody .btn.primary') && !document.querySelector('#upBody .up-pct'));
  check(back, 'a cancel in the middle returns to "Choose a recording"');
  check(!errors.length, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
  await b.close(); console.log(fails ? `FAIL: ${fails}` : 'PASS: one bar, smooth, never back, 100 only when saved; cancel works.'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
