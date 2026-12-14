// TOP_INSET (2026-12-14): with an iPhone's status bar (top inset 59 px, bottom 34), every screen's header text and buttons
// start below the inset, so nothing sits under the clock or the battery. Owner's iPhone showed Today's and Practice's
// headers blurred under the status bar.
//   PWMOD=<.../pw/node_modules/playwright> node tools/lab/ui-tests/top-inset.cjs <base url>
// Pass: on every screen listed, the first header's visible content starts at y >= 59.
const { chromium } = require(process.env.PWMOD);
const BASE = process.argv[2] || 'http://127.0.0.1:8981/';
const SCREENS = ['#/', '#/songs', '#/practice', '#/settings', '#/song', '#/tuner', '#/pace', '#/upload', '#/echo', '#/quiz', '#/lesson/1/listen'];
const INS = { top: 59, bottom: 34, left: 0, right: 0 };
let fails = 0;
const check = (ok, name, info) => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${info !== undefined ? ' · ' + JSON.stringify(info) : ''}`); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  const c = await ctx.newCDPSession(p); await c.send('Emulation.setSafeAreaInsetsOverride', { insets: INS });
  await p.goto(BASE); await p.waitForFunction(() => window.__oudStarted === true, null, { timeout: 20000 }).catch(() => {});
  await p.evaluate(() => { localStorage.setItem('oud-intro-seen', '1'); });
  for (const h of SCREENS) {
    await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(900);
    const r = await p.evaluate(() => {
      const scr = [...document.querySelectorAll('.screen')].find((s) => { const q = s.getBoundingClientRect(); return q.width > 0 && q.height > 0 && getComputedStyle(s).visibility !== 'hidden'; });
      const hd = scr && scr.querySelector('header');
      if (!hd) return { none: true };
      let top = Infinity;
      for (const e of hd.querySelectorAll('*')) {
        const q = e.getBoundingClientRect(); if (!q.width || !q.height) continue;
        if (e.children.length && !/BUTTON|H1|SPAN|A/.test(e.tagName)) continue;
        top = Math.min(top, q.top);
      }
      return { top: Math.round(top), cls: hd.className, id: scr.id, hash: location.hash };
    });
    if (r.none) { console.log(`skip ${h} (no header)`); continue; }
    check(r.top >= INS.top, `${h} header content below the status bar (>= ${INS.top})`, r);
  }
  await b.close();
  console.log(fails ? `${fails} FAIL` : 'ALL PASS');
  process.exit(fails ? 1 : 0);
})();
