// Shell fix builder (2026-12-13 fix round; build-tech.md "needs from others", review T3): a saved upload that fails to load
// (here a record whose song has no versions) leaves a trace in the phone's error log instead of vanishing silently.
// usage: PWMOD=<playwright> node tools/lab/ui-tests/shellfix-addsong.cjs <base-url>
const { chromium } = require(process.env.PWMOD || 'playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8992/';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ serviceWorkers: 'block' });
  await ctx.addInitScript(() => { for (const k of ['introSeen', 'seenIntro', 'modeAsked', 'oldUploadsGone']) localStorage.setItem('oudcoach.' + k, 'true'); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(BASE); await p.waitForTimeout(1500);
  await p.evaluate(async () => { const { mySongs } = await import('./js/my-songs.js'); await mySongs.save({ id: 'mine-broken', song: { id: 'mine-broken', title: 'Broken', mine: true, versions: [] }, at: Date.now(), log: {} }); });
  await p.reload(); await p.waitForTimeout(2000);
  const log = await p.evaluate(() => localStorage.getItem('oudcoach.errlog') || '');
  const ok = /addSong upload/.test(log);
  console.log((ok ? 'PASS' : 'FAIL') + ' a broken saved upload is noted in the error log', JSON.stringify(log.slice(0, 200)));
  console.log((errs.length ? 'FAIL' : 'PASS') + ' the app still starts (no page error)', JSON.stringify(errs));
  await b.close(); process.exit(ok && !errs.length ? 0 : 1);
})();
