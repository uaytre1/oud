// Lesson fix builder (review 2026-12-13 U1): in Today's guided lesson the step he is on and what it asks stay on screen while
// the take runs. Fresh start: welcome (yes, 6 strings, just starting, By notes), "I'm sitting right", "Skip tuning ›"; the
// lesson step starts listening by itself.
//   PWMOD=<.../pw/node_modules/playwright> BASE=http://127.0.0.1:8991/ node tools/lab/ui-tests/lessonfix-u1.cjs [sizes] [outdir]
// Pass: the lesson's bar reads "Step N of M · <step>", the step's reason is visible while practising, the corner is ✕, and the
// page does not scroll.
const { launch, BASE } = require('./lesson-lib.cjs');
const SIZES = (process.argv[2] || '390x844,320x568').split(',').map((x) => x.split('x').map(Number));
const OUT = process.argv[3] || '';
setTimeout(() => { console.log('GUARD TIMEOUT'); process.exit(2); }, 240000);
let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`); if (!ok) fails++; };
(async () => {
  for (const [w, h] of SIZES) {
    const { b, p, log } = await launch({ w, h, fresh: true });
    await p.goto(BASE); await p.waitForTimeout(1500);
    const tapText = async (t) => { await p.locator(':is(button,summary,a,[role=button]):visible', { hasText: t }).first().click({ timeout: 5000 }); };
    for (const t of ['Yes, I', '6 strings', 'just starting', 'By notes']) await tapText(t);
    await p.click('#welcomeNext'); await p.waitForTimeout(2000);
    await tapText('sitting right'); await p.waitForTimeout(2500);
    await p.evaluate(() => Object.assign(window.__vp.cfg, { slow: 'off', time: 'off' }));
    await tapText('Skip tuning'); await p.waitForTimeout(2500);
    const m = await p.evaluate(() => {
      const L = document.querySelector('#lesson'), hint = document.querySelector('#stepHint');
      const hv = !!hint && !hint.hidden && getComputedStyle(hint).visibility !== 'hidden' && getComputedStyle(hint).display !== 'none' && hint.getBoundingClientRect().height > 0;
      return { hash: location.hash, title: document.querySelector('#lsTitle').textContent.trim(), docTitle: document.title, practising: L.classList.contains('practising'),
        hint: hv ? hint.textContent.trim() : '', back: (L.querySelector('[data-back]') || {}).textContent, scrollH: document.scrollingElement.scrollHeight, inner: innerHeight };
    });
    console.log(`      ${w}x${h} ${JSON.stringify(m)}`);
    if (OUT) await p.screenshot({ path: `${OUT}/u1-${w}x${h}.png` });
    check(/^Step \d+ of \d+ · /.test(m.title), `${w}x${h} the lesson bar says the step ("${m.title}")`);
    check(m.practising && !!m.hint, `${w}x${h} the step's reason visible while it listens ("${m.hint}")`);
    check(m.back === '✕', `${w}x${h} the corner ends today's lesson (${m.back})`);
    check(m.scrollH <= m.inner + 1, `${w}x${h} no page scroll (${m.scrollH} of ${m.inner})`);
    if (log.length) console.log('LOG', log.slice(0, 4));
    await b.close();
  }
  console.log(fails ? `${fails} FAIL` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
