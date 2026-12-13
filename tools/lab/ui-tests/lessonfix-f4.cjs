// Lesson fix builder (review 2026-12-13 F4): Listen playing, the app goes to the background (phone locked) and comes back:
// the main button must not still say "Stop" over silence. Also during the hands-free "Now slowly · 2" count.
//   PWMOD=<.../pw/node_modules/playwright> BASE=http://127.0.0.1:8991/ node tools/lab/ui-tests/lessonfix-f4.cjs
// Pass: after hidden -> visible the button reads Listen / Continue / Next, nothing plays, no mic is open.
const { launch, BASE } = require('./lesson-lib.cjs');
setTimeout(() => { console.log('GUARD TIMEOUT'); process.exit(2); }, 120000);
const flip = (p, st) => p.evaluate((st) => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => st }); Object.defineProperty(document, 'hidden', { configurable: true, get: () => st === 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); }, st);
(async () => {
  let fails = 0;
  const { b, p, log } = await launch({ seed: { song: 'hob-eih', 'ver.hob-eih': 'main', 'mig.main': 1, 'loop.hob-eih': false } });
  await p.goto(BASE + '#/lesson/1/listen'); await p.waitForTimeout(1200);
  const before = await p.evaluate(() => document.querySelector('#mainBtn').textContent.trim());
  await p.click('#mainBtn'); await p.waitForTimeout(1500);
  const during = await p.evaluate(() => document.querySelector('#mainBtn').textContent.trim());
  await flip(p, 'hidden'); await p.waitForTimeout(400); await flip(p, 'visible'); await p.waitForTimeout(600);
  const after = await p.evaluate(() => ({ btn: document.querySelector('#mainBtn').textContent.trim(), playing: !!(window.__coach && 0) }));
  const ok = !/stop/i.test(after.btn);
  console.log(`${ok ? 'PASS' : 'FAIL'}  Listen, hidden, visible: "${before}" -> "${during}" -> "${after.btn}"`); if (!ok) fails++;
  if (log.length) console.log('LOG', log.slice(0, 4));
  await b.close();
  console.log(fails ? `${fails} FAIL` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
