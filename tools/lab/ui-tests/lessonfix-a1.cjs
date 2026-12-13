// Lesson fix builder (review 2026-12-13 A1): how much of each step tab (Listen, Slowly, In time, By ear) a tap reaches, on
// every lesson step, at phone and iPad sizes. The big note's line box sat over the tabs (32% of "In time" tappable at 390).
//   PWMOD=<.../pw/node_modules/playwright> BASE=http://127.0.0.1:8991/ node tools/lab/ui-tests/lessonfix-a1.cjs [sizes]
// Pass: every tab 100% tappable on every step and size.
const { chromium } = require(process.env.PWMOD || 'playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8991/';
const SIZES = (process.argv[2] || '390x844,375x667,320x568,820x1180,844x390').split(',').map((x) => x.split('x').map(Number));
setTimeout(() => { console.log('GUARD TIMEOUT'); process.exit(2); }, 240000);
(async () => {
  const b = await chromium.launch(); let fails = 0;
  for (const [w, h] of SIZES) {
    const ctx = await b.newContext({ viewport: { width: w, height: h } });
    await ctx.addInitScript(() => { if (sessionStorage.getItem('__s')) return; sessionStorage.setItem('__s', '1'); for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true'); localStorage.setItem('oudcoach.song', '"hob-eih"'); });
    const p = await ctx.newPage();
    for (const st of ['listen', 'slow', 'time', 'ear']) {
      await p.goto(BASE + '#/lesson/1/' + st); await p.waitForTimeout(900);
      const r = await p.evaluate(() => [...document.querySelectorAll('#steps button')].filter((e) => e.offsetParent).map((e) => {
        const b = e.getBoundingClientRect(); let hit = 0, n = 0;
        for (let x = b.left + 1; x < b.right; x += 4) for (let y = b.top + 1; y < b.bottom; y += 2) { n++; const t = document.elementFromPoint(x, y); if (t && (t === e || e.contains(t))) hit++; }
        return [e.innerText.trim().split('\n').pop(), n ? Math.round(100 * hit / n) : 0];
      }));
      const bad = r.filter(([, v]) => v < 100);
      if (bad.length) fails++;
      console.log(`${bad.length ? 'FAIL' : 'PASS'}  ${w}x${h} ${st}: ${r.map(([t, v]) => `${t} ${v}%`).join(', ')}`);
    }
    await ctx.close();
  }
  await b.close();
  console.log(fails ? `${fails} FAIL` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
