// Review T3 (2026-12-13): a localStorage that will not save (full, private mode) is said ONCE per session ("This phone did
// not save your progress"), every failure is kept in the error log (js/errlog.js), an uncaught error after boot is kept
// too, and Settings shows "N problems since <day> · Copy". Before: nothing was said and nothing was kept.
// usage: PWMOD=<playwright> node tools/lab/ui-tests/tech-errlog.cjs [base url, default http://127.0.0.1:8990/] [--shots <dir>]
const pw = require(process.env.PWMOD || 'playwright'), path = require('path');
const args = process.argv.slice(2), si = args.indexOf('--shots'), SHOTS = si >= 0 ? args.splice(si, 2)[1] : null;
const BASE = args[0] || 'http://127.0.0.1:8990/';
const WORDS = 'This phone did not save your progress';
(async () => {
  const browser = await pw.chromium.launch();
  const fails = [], errs = [];
  const check = (ok, what) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${what}`); if (!ok) fails.push(what); };

  // 1. storage that throws on every write: the failures are kept in memory and Settings shows them
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    await ctx.addInitScript(() => {
      for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true');
      Storage.prototype.setItem = function () { throw new DOMException('The quota has been exceeded.', 'QuotaExceededError'); };
    });
    const page = await ctx.newPage(); page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(BASE); await page.waitForTimeout(1500);
    const toast = await page.evaluate(() => { const t = document.getElementById('toast'); return t.hidden ? '' : t.textContent; });
    await page.evaluate(() => { location.hash = '#/settings'; }); await page.waitForTimeout(600);
    const row = await page.evaluate(() => { const r = document.getElementById('setErrs'); return { hidden: !r || r.hidden, text: r ? document.getElementById('setErrsText').textContent : '' }; });
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'tech-errlog-settings.png'), fullPage: true });
    console.log(`  toast at start: "${toast}"; settings row: ${row.hidden ? 'hidden' : row.text}`);
    check(toast === WORDS, 'the toast says the progress was not saved');
    check(!row.hidden && /problems? today/.test(row.text), 'Settings shows the problems (kept in memory while storage fails)');
    await ctx.close();
  }
  // 1b. once per session: count how many times the toast is made visible with the words (hidden -> shown)
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    await ctx.addInitScript((WORDS) => {
      for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true');
      Storage.prototype.setItem = function () { throw new DOMException('The quota has been exceeded.', 'QuotaExceededError'); };
      window.__shows = 0; let was = false;
      setInterval(() => { const t = document.getElementById('toast'); const now = !!t && !t.hidden && t.textContent === WORDS; if (now && !was) window.__shows++; was = now; }, 20);
    }, WORDS);
    const page = await ctx.newPage(); page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(BASE + '#/settings'); await page.waitForTimeout(1200);
    for (let i = 0; i < 6; i++) { await page.evaluate(() => { const b = document.getElementById('setBeat'); b.checked = !b.checked; b.dispatchEvent(new Event('change')); }); await page.waitForTimeout(1300); }
    await page.waitForTimeout(6500);   // the toast (6 s) is gone, and must not come back
    for (let i = 0; i < 2; i++) { await page.evaluate(() => { const b = document.getElementById('setBeat'); b.checked = !b.checked; b.dispatchEvent(new Event('change')); }); await page.waitForTimeout(400); }
    const n = await page.evaluate(() => window.__shows);
    console.log(`  the toast was shown ${n} time(s) over 8 failed saves`);
    check(n === 1, 'the toast shows once per session');
    await ctx.close();
  }
  // 2. normal storage: an uncaught error after boot lands in oudcoach.errlog; no row when there are no problems
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    await ctx.addInitScript(() => { for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true'); });
    const page = await ctx.newPage();
    await page.goto(BASE + '#/settings'); await page.waitForTimeout(1500);
    const before = await page.evaluate(() => { const r = document.getElementById('setErrs'); return !r || r.hidden; });
    await page.evaluate(() => { setTimeout(() => { throw new Error('planted after boot'); }); Promise.reject(new Error('planted rejection')); });
    await page.waitForTimeout(300);
    const log = await page.evaluate(() => JSON.parse(localStorage.getItem('oudcoach.errlog') || '[]'));
    console.log('  log:', JSON.stringify(log.map((x) => [x.msg, x.where, x.at, x.hash, x.build])));
    const shared = await page.evaluate(async () => {
      const T = await import('/js/takes.js'); const out = {};
      navigator.canShare = () => true;
      navigator.share = async (d) => { out[d.files[0].name.endsWith('.zip') ? 'zip' : 'json'] = await d.files[0].text(); };
      const take = { song: 'Test', partLabel: 'Line 1', mode: 'wait', at: Date.now(), score: { notes: 1 }, items: [] };
      await T.shareTake(take); await T.shareAllTakes([take]);
      return { json: JSON.parse(out.json).problems?.length || 0, zip: /problems\.txt/.test(out.zip || '') && /planted after boot/.test(out.zip || '') };
    }).catch((e) => ({ err: e.message }));
    console.log('  shared:', JSON.stringify(shared));
    check(shared.json >= 2 && shared.zip, 'a shared take carries the problems (json field; problems.txt in the zip)');
    check(before === true, 'no problems: no row in Settings');
    check(log.some((x) => x.msg === 'planted after boot' && x.build) && log.some((x) => x.msg === 'planted rejection'), 'an uncaught error and a rejected promise are kept, with the build');
    await ctx.close();
  }
  await browser.close();
  if (errs.length) console.log('page errors:', errs.join(' | '));
  console.log(fails.length ? `tech-errlog: ${fails.length} FAILED` : 'tech-errlog: all OK');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
