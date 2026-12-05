// LINE_SPLIT (2026-12-06): long lines are split (8 groups at most), a learned line's progress moves to its pieces once,
// and the song screen shows the shorter lines; screenshots at 390x844 and 375x667.
// usage: PWMOD=<playwright> node tools/lab/lines_test.cjs <port> <shots dir>
const { chromium } = require(process.env.PWMOD), fs = require('fs');
const [port, out] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
let fails = 0; const check = (ok, msg) => { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) fails++; };
(async () => {
  const b = await chromium.launch(), errs = [];
  for (const [w, h] of [[390, 844], [375, 667]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    // saved before the split: Hob Eih (Main) lines 1-4 learned (old line 3 held 10 groups)
    await ctx.addInitScript(() => { if (localStorage.getItem('oudcoach.mig.lineSplit')) return;
      const set = (k, x) => localStorage.setItem('oudcoach.' + k, JSON.stringify(x)); const t = { score: 90, notes: 95, timing: 90, speed: 1, pass: true };
      set('song', 'hob-eih'); set('introSeen', true); set('mig.main', 1);
      set('prog', { 'hob-eih/p1/1': { time: t }, 'hob-eih/p1/2': { time: t }, 'hob-eih/p1/3': { time: t }, 'hob-eih/p1/4': { heard: 1 } }); });
    const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(String(e)));
    await p.goto(`http://localhost:${port}/#/song`); await p.waitForTimeout(900);
    const rows = await p.$$eval('#path .path-row', (a) => a.map((x) => ({ num: x.querySelector('.pr-num').textContent, n: x.querySelectorAll('.pr-notes').length ? x.querySelector('.pr-notes').textContent.trim().split(/\s+/).length : 0 })));
    check(rows.length === 5, `${w}x${h}: Hob Eih Main shows 5 lines (was 4) ${JSON.stringify(rows.map((r) => r.num))}`);
    check(rows[0].num === '✓' && rows[1].num === '✓' && rows[2].num === '✓' && rows[3].num === '✓' && rows[4].num === '5', `${w}x${h}: learned lines 1-3 stay learned (old line 3 = new lines 3 and 4), old line 4 = new line 5 not learned`);
    const prog = await p.evaluate(() => JSON.parse(localStorage.getItem('oudcoach.prog')));
    check(prog['hob-eih/p1/5'] && prog['hob-eih/p1/5'].heard === 1 && !prog['hob-eih/p1/5'].time, `${w}x${h}: old line 4's "heard" moved to new line 5`);
    await p.screenshot({ path: `${out}/${w}x${h}-hob-eih-song-full.png`, fullPage: true });
    await p.goto(`http://localhost:${port}/#/lesson/4/slow`); await p.waitForTimeout(800);
    const chips = await p.$$eval('#strip .chip', (a) => a.length);
    check(chips >= 3 && chips <= 8, `${w}x${h}: line 4 (a piece of the old line 3) shows ${chips} note groups (8 at most)`);
    await p.screenshot({ path: `${out}/${w}x${h}-hob-eih-line4-slow.png` });
    await p.evaluate(() => { localStorage.setItem('oudcoach.song', JSON.stringify('ahib-al-lail')); });
    await p.goto(`http://localhost:${port}/#/song`); await p.reload(); await p.waitForTimeout(1200);
    const n2 = await p.$$eval('#path .path-row', (a) => a.length);
    check(n2 === 16, `${w}x${h}: Ahib al-Lail Solo shows 16 lines (was 12)`);
    await p.screenshot({ path: `${out}/${w}x${h}-ahib-song-full.png`, fullPage: true });
    await ctx.close();
  }
  check(!errs.length, 'no page errors ' + JSON.stringify(errs));
  await b.close(); console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
