// KEEP_DATA (js/keep-data.js): storage kept for a returning player, a failed take save is said, old takes are capped.
// usage: PWMOD=<playwright> node tools/lab/ui-tests/code-keep-data.cjs <base url, e.g. http://127.0.0.1:8862/>
const pw = require(process.env.PWMOD || 'playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8862/';
(async () => {
  const browser = await pw.chromium.launch(), fails = [];
  const check = (name, ok, info) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${info ? ': ' + info : ''}`); if (!ok) fails.push(name); };
  async function open(returning) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    await ctx.addInitScript((ret) => {
      if (ret) for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true');
      window.__persistCalls = 0;
      const real = navigator.storage.persist.bind(navigator.storage);
      navigator.storage.persist = () => { window.__persistCalls++; return real(); };
    }, returning);
    const page = await ctx.newPage(), errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(BASE, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__oudStarted === true, null, { timeout: 15000 });
    await page.waitForTimeout(500);
    return { ctx, page, errs };
  }
  { const { ctx, page } = await open(false);
    check('first visit: no storage request', (await page.evaluate(() => window.__persistCalls)) === 0); await ctx.close(); }
  { const { ctx, page, errs } = await open(true);
    const r = await page.evaluate(async () => ({ calls: window.__persistCalls, persisted: await navigator.storage.persisted() }));
    check('returning player: storage asked to be kept', r.calls >= 1, `persist() called ${r.calls}x; Chromium answered persisted=${r.persisted} (Chromium grants by its own engagement rules)`);
    // a failed take save is said
    const failed = await page.evaluate(async () => {
      const K = await import('./js/keep-data.js'), T = await import('./js/takes.js'), said = [];
      const save = T.takes.save; T.takes.save = async () => false;
      const ok = await K.saveTake({ id: 'x', at: Date.now() }, (m) => said.push(m));
      T.takes.save = save;
      return { ok, said };
    });
    check('a failed take save is said', failed.ok === false && failed.said.length === 1, JSON.stringify(failed.said));
    // 250 takes: capped to 200 newest plus the best of each older line
    const cap = await page.evaluate(async () => {
      const K = await import('./js/keep-data.js'), { takes } = await import('./js/takes.js');
      await takes.clear();
      const t0 = Date.now() - 1e9;
      for (let i = 0; i < 250; i++) await takes.save({ id: 'cap' + i, at: t0 + i * 1000, song: 'S' + (i % 5), partLabel: 'Line ' + (i % 3), mode: 'wait', score: { notes: i === 7 ? 0.99 : 0.5 } });
      const calls0 = window.__persistCalls;
      const ok = await K.saveTake({ id: 'cap250', at: t0 + 250 * 1000, song: 'S0', partLabel: 'Line 0', mode: 'wait', score: { notes: 0.5 } }, () => {});
      await new Promise((r) => setTimeout(r, 1500));
      const left = await takes.list();
      const res = { ok, n: left.length, best7: left.some((t) => t.id === 'cap7'), newest: left.some((t) => t.id === 'cap250'), oldest: left.some((t) => t.id === 'cap0'), persistAgain: window.__persistCalls > calls0 };
      await takes.clear();
      return res;
    });
    check('takes capped after a save', cap.ok && cap.n <= 215 && cap.n >= 200 && cap.newest && cap.best7 && !cap.oldest, JSON.stringify(cap));
    check('saving a take asks to keep storage', cap.persistAgain);
    check('no page errors', errs.length === 0, errs.join(' | '));
    await ctx.close();
  }
  await browser.close();
  console.log(fails.length ? `keep data: ${fails.length} FAILED` : 'keep data: all OK');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
