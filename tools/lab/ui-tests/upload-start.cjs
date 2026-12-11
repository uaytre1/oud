// The upload start screen fills the phone (2026-12-11, upload worker; design worker: an empty gap of 369 pt at 390x844).
// At 390x844, 375x667, 320x568 and iPad 820x1180: the largest empty vertical gap between the screen's blocks, or between
// the last block and the bottom bar (or the screen's end), must be 140 pt or less; nothing wider than the screen; every
// button and summary at least 44 pt high. Screenshots go to <out dir> when given.
// usage: PWMOD=<playwright> node tools/lab/ui-tests/upload-start.cjs [origin=http://127.0.0.1:8861] [out dir]
const { chromium } = require(process.env.PWMOD);
const [origin = 'http://127.0.0.1:8861', out] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch(); let fails = 0;
  for (const [w, h] of [[390, 844], [375, 667], [320, 568], [820, 1180]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, colorScheme: 'dark' }), p = await ctx.newPage(), errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.addInitScript(() => { for (const k of ['oudcoach.introSeen', 'oudcoach.seenIntro', 'oudcoach.modeAsked']) localStorage.setItem(k, 'true'); });
    await p.goto(origin + '/#/upload'); await p.locator('#upBody .up-go').waitFor(); await p.waitForTimeout(600);
    const m = await p.evaluate(() => {
      const view = document.querySelector('#uploadView'), kids = [...document.querySelectorAll('#uploadView .top, #upBody > *')].filter((e) => e.offsetParent && e.getBoundingClientRect().height > 0);
      const bar = [...document.querySelectorAll('nav, .tabbar, .bottom-bar, #tabs')].find((e) => e.offsetParent && e.getBoundingClientRect().top < innerHeight && e.getBoundingClientRect().bottom >= innerHeight - 2);
      const floor = Math.min(innerHeight, bar ? bar.getBoundingClientRect().top : innerHeight);
      const boxes = kids.map((e) => e.getBoundingClientRect()).sort((a, c) => a.top - c.top); let gap = 0, y = boxes.length ? boxes[0].bottom : 0;
      for (const r of boxes.slice(1)) { gap = Math.max(gap, r.top - y); y = Math.max(y, r.bottom); }
      const tail = document.documentElement.scrollHeight <= innerHeight + 2 ? floor - y : 0;
      const small = [...document.querySelectorAll('#upBody button, #upBody summary, #upBody a')].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 44).map((e) => e.textContent.trim().slice(0, 20));
      return { gap: Math.round(Math.max(gap, tail)), between: Math.round(gap), tail: Math.round(tail), wide: document.documentElement.scrollWidth > innerWidth, small, scroll: document.documentElement.scrollHeight > innerHeight + 2 };
    });
    if (out) await p.screenshot({ path: `${out}/upload-start-${w}x${h}.png` });
    const ok = m.gap <= 140 && !m.wide && !m.small.length && !errors.length; if (!ok) fails++;
    console.log(ok ? 'PASS' : 'FAIL', `${w}x${h}`, JSON.stringify({ ...m, errors }));
    await ctx.close();
  }
  await b.close(); process.exit(fails ? 1 : 0);
})();
