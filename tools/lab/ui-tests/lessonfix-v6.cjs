// Lesson fix builder (review 2026-12-13 V6): the neck is one width in Listen, Slowly and In time at each size (it was 320,
// 320 and 358 px at 390 x 844, so it jumped when the tab changed). By ear's neck is listed for the shell builder (--neck-w).
//   PWMOD=<.../pw/node_modules/playwright> BASE=http://127.0.0.1:8991/ node tools/lab/ui-tests/lessonfix-v6.cjs [sizes]
const { launch, BASE } = require('./lesson-lib.cjs');
const SIZES = (process.argv[2] || '390x844,375x667,320x568').split(',').map((x) => x.split('x').map(Number));
setTimeout(() => { console.log('GUARD TIMEOUT'); process.exit(2); }, 120000);
(async () => {
  let fails = 0;
  for (const [w, h] of SIZES) {
    const { b, p } = await launch({ w, h, vp: false, seed: { song: 'hob-eih', 'ver.hob-eih': 'main', 'mig.main': 1 } });
    const got = {};
    for (const st of ['listen', 'slow', 'time', 'ear']) {
      await p.goto(BASE + `#/lesson/2/${st}`); await p.waitForTimeout(800);
      got[st] = await p.evaluate(() => { const e = [...document.querySelectorAll('#neck, .be-neck')].find((x) => x.getBoundingClientRect().width > 0); return e ? Math.round(e.getBoundingClientRect().width) : null; });
    }
    const lesson = [got.listen, got.slow, got.time], ok = lesson.every((x) => x === lesson[0]);
    if (!ok) fails++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${w}x${h} neck width Listen ${got.listen}, Slowly ${got.slow}, In time ${got.time} (By ear ${got.ear}, shell)`);
    await b.close();
  }
  console.log(fails ? `${fails} FAIL` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
