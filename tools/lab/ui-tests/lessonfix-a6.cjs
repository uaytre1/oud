// Lesson fix builder (review 2026-12-13 A6): while playing, the top bar stays readable (Back 3:1, the title 4.5:1) and no Tab
// stop is invisible; after a take the step tabs that still work are readable (4.5:1). Contrast is the text colour with the
// opacity of every ancestor, over the page colour.
//   PWMOD=<.../pw/node_modules/playwright> BASE=http://127.0.0.1:8991/ node tools/lab/ui-tests/lessonfix-a6.cjs
const { launch, waitResult, BASE } = require('./lesson-lib.cjs');
setTimeout(() => { console.log('GUARD TIMEOUT'); process.exit(2); }, 150000);
let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`); if (!ok) fails++; };
const CONTRAST = (sels) => {
  const rgb = (c) => (c.match(/[\d.]+/g) || []).map(Number);
  const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const L = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const bg = rgb(getComputedStyle(document.body).backgroundColor);
  return sels.map((s) => { const e = document.querySelector(s); if (!e) return [s, null];
    const c = getComputedStyle(e); let op = 1; for (let a = e; a; a = a.parentElement) op *= +getComputedStyle(a).opacity;
    const fg = rgb(c.color), mix = fg.slice(0, 3).map((v, i) => bg[i] + op * (fg[3] != null ? fg[3] : 1) * (v - bg[i]));
    const hi = Math.max(L(mix), L(bg)), lo = Math.min(L(mix), L(bg)); return [s, +((hi + 0.05) / (lo + 0.05)).toFixed(2)]; });
};
(async () => {
  const { b, p, log } = await launch({ seed: { song: 'hob-eih', 'ver.hob-eih': 'main', 'mig.main': 1, 'loop.hob-eih': false, repeat: false } });
  await p.goto(BASE + '#/lesson/1/slow'); await p.waitForTimeout(1200);
  await p.evaluate(() => Object.assign(window.__vp.cfg, { slow: 'off' }));
  await p.click('#mainBtn'); await p.waitForTimeout(1200);
  const c1 = await p.evaluate(CONTRAST, ['#lesson .bar [data-back]', '#lsTitle']);
  check(c1[0][1] >= 3, `playing: Back ${c1[0][1]}:1 (>= 3)`); check(c1[1][1] >= 4.5, `playing: title ${c1[1][1]}:1 (>= 4.5)`);
  // Tab through the page from the main button: no stop may be invisible
  await p.focus('#mainBtn');
  const stops = [];
  for (let k = 0; k < 14; k++) { await p.keyboard.press('Tab'); stops.push(await p.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; let op = 1; for (let a = e; a; a = a.parentElement) op *= +getComputedStyle(a).opacity; return { t: (e.innerText || e.getAttribute('aria-label') || e.tagName).trim().split('\n').pop().slice(0, 16), op: +op.toFixed(2), vis: getComputedStyle(e).visibility }; })); }
  const ghosts = stops.filter((x) => x && (x.op < 0.1 || x.vis === 'hidden'));
  check(!ghosts.length, `playing: no invisible Tab stop (${ghosts.length}: ${ghosts.map((g) => g.t).join(', ')})`);
  await p.evaluate(() => Object.assign(window.__vp.cfg, { slow: 'right' }));
  const done = await waitResult(p, 40); await p.waitForTimeout(500);
  if (done) { const c2 = await p.evaluate(CONTRAST, ['#steps button[data-step=listen]', '#steps button[data-step=slow]', '#steps button[data-step=time]']);
    for (const [s, v] of c2) check(v >= 4.5, `result: ${s.replace(/.*=/, '').replace(']', '')} tab ${v}:1 (>= 4.5)`); }
  else check(false, 'result: no result in 40 s');
  if (log.length) console.log('LOG', log.slice(0, 4));
  await b.close();
  console.log(fails ? `${fails} FAIL` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
