// PEGS_HELD (test-debt builder, 2026-12-12): a cold open of #/tuner must not jump. The pegs are drawn when js/tuner.js has
// loaded (about 0.5 s after the page); before the fix the empty peg row was 0 px and the card moved 73 px down (layout
// shift 0.07-0.09, design-measure.cjs "tuner layout shift < 0.05"). Per size: the summed layout shift over the first 2.5 s
// (no input) under 0.05, and the reserved empty row as tall as the drawn pegs.
// usage: PWMOD=<playwright> node tools/lab/ui-tests/tuner-cold-shift.cjs <base url>   (about 15 s; exit 1 on a FAIL)
const { chromium } = require(process.env.PWMOD || 'playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8941/';
let fails = 0;
const check = (ok, what) => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}`); };
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  for (const [w, h] of [[390, 844], [375, 667], [320, 568]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, serviceWorkers: 'block' });
    await ctx.addInitScript(() => {
      for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true');
      window.__cls = 0; window.__shifts = [];
      new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) { window.__cls += e.value;
        window.__shifts.push(e.sources.map((s) => `${s.node && s.node.id || (s.node && s.node.nodeName)} ${s.previousRect.y | 0}->${s.currentRect.y | 0}`).join(', ')); } })
        .observe({ type: 'layout-shift', buffered: true });
    });
    const p = await ctx.newPage(); await p.goto(BASE + '#/tuner'); await p.waitForTimeout(2500);
    const r = await p.evaluate(() => ({ cls: +window.__cls.toFixed(3), shifts: window.__shifts, pegs: Math.round(document.querySelector('#tuStrings').getBoundingClientRect().height),
      empty: (() => { const u = document.querySelector('#tuStrings'), c = u.cloneNode(false); u.after(c); const x = Math.round(c.getBoundingClientRect().height); c.remove(); return x; })() }));
    check(r.cls < 0.05, `${w}x${h} cold #/tuner layout shift ${r.cls} < 0.05 ${r.shifts.length ? JSON.stringify(r.shifts.slice(0, 2)) : ''}`);
    check(Math.abs(r.empty - r.pegs) <= 1, `${w}x${h} the empty peg row holds the pegs' height (${r.empty} / ${r.pegs} px)`);
    await ctx.close();
  }
  await b.close(); console.log(fails ? `${fails} FAIL` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
