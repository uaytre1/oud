// An uploaded song's page: the gold "Practice line 1" is on the first screen (lesson worker / usability F8: at 375 x 667 it
// must end at 620 px or less; 390 x 844 at 800 or less) and nothing overflows at 320 px or on iPad.
// usage: PWMOD=<playwright> node tools/lab/ui-tests/design-song-upload.cjs <short oud wav> [base-url] [shots-prefix]
const { chromium } = require(process.env.PWMOD);
const [file, base = 'http://127.0.0.1:8863/', shots = ''] = process.argv.slice(2);
if (!file) { console.log('usage: design-song-upload.cjs <wav> [base] [shots]'); process.exit(2); }
let fails = 0; const check = (ok, what) => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}`); };
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  // one upload, then the same song page at each size (the IndexedDB of one context keeps the song)
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(() => { for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true'); });
  const p = await ctx.newPage(); p.on('dialog', (d) => d.accept());
  await p.goto(base + '#/upload'); await p.waitForTimeout(1000);
  const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('text=Choose a video or sound file')]);
  await fc.setFiles(file);
  await p.waitForSelector('text=Practice line 1 ›', { timeout: 300000 });
  await p.click('text=Practice line 1 ›'); await p.waitForTimeout(1800);   // U12 (fix round): opens line 1; the checks below open #/song
  for (const [w, h, max] of [[390, 844, 800], [375, 667, 620], [320, 568, 560], [820, 1180, 1100]]) {
    await p.setViewportSize({ width: w, height: h }); await p.goto(base + '#/song'); await p.waitForTimeout(1500);
    const r = await p.evaluate(() => {
      const e = document.querySelector('#svContinue'), x = e.getBoundingClientRect();
      const parts = [...document.querySelectorAll('#songView .wrap > *')].filter((n) => n.getBoundingClientRect().height && !n.closest('[hidden]'))
        .map((n) => `${n.id || n.className.toString().split(' ')[0]}:${Math.round(n.getBoundingClientRect().top)}+${Math.round(n.getBoundingClientRect().height)}`);
      return { text: e.innerText.trim(), bottom: Math.round(x.bottom), over: document.documentElement.scrollWidth - innerWidth, parts };
    });
    console.log(`${w}x${h}`, JSON.stringify(r));
    if (shots) await p.screenshot({ path: `${shots}-${w}.png` });
    check(/Practice line/.test(r.text) && r.bottom <= max, `${w}x${h}: "${r.text}" ends at ${r.bottom} (<= ${max})`);
    check(r.over <= 0, `${w}x${h}: no sideways overflow (${r.over})`);
  }
  await b.close(); console.log(fails ? `${fails} FAIL` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
