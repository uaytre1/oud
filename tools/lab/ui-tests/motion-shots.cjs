// Film strips of the motion system (motion builder, 2026-12-12): each moment is frozen at set times by pausing every running
// animation (CSS animations, transitions and View Transition pseudo-elements) and seeking it, so the frames are exact.
//   PWMOD=... BASE=http://127.0.0.1:8896/ OUT=<dir> node tools/lab/ui-tests/motion-shots.cjs [sheet,push,toast,result]
// Writes <OUT>/motion-<moment>-<ms>.png at 390 x 844. The result strip adds .clean to the result box by hand (the class the
// lessonui builder is asked to set), so the bloom can be seen before that lands.
const { launch, waitResult, BASE } = require('./lesson-lib.cjs');
const OUT = process.env.OUT || require('os').tmpdir();
const want = (process.argv[2] || 'sheet,push,toast,result').split(',');
const freeze = (p, ms) => p.evaluate((ms) => { for (const a of document.getAnimations()) { a.pause(); a.currentTime = ms; } }, ms);
const waitAnims = (p, re) => p.waitForFunction((re) => document.getAnimations().some((a) => new RegExp(re).test((a.effect && a.effect.pseudoElement) || a.animationName || a.transitionProperty || '')), re, { timeout: 3000 });
(async () => {
  const { b, p } = await launch({ seed: { song: 'hob-eih', 'ver.hob-eih': 'main', 'mig.main': 1, 'loop.hob-eih': true } });
  if (want.includes('sheet')) {
    await p.goto(BASE + '#/song'); await p.waitForTimeout(1200);
    for (const ms of [0, 80, 160, 320]) {
      await p.click('#svMoreBtn'); await waitAnims(p, 'transform|opacity'); await freeze(p, ms);
      await p.screenshot({ path: `${OUT}/motion-sheet-${ms}.png` });
      await p.evaluate(() => { document.getAnimations().forEach((a) => a.finish()); document.querySelector('#svMore').hidden = true; }); await p.waitForTimeout(400);
    }
  }
  if (want.includes('push')) {
    for (const ms of [0, 60, 120, 220]) {
      await p.goto(BASE + '#/songs'); await p.waitForTimeout(1000);
      await p.click('#songsView .song-card'); await waitAnims(p, 'view-transition'); await freeze(p, ms);
      await p.screenshot({ path: `${OUT}/motion-push-${ms}.png` });
      await p.evaluate(() => document.getAnimations().forEach((a) => a.finish())); await p.waitForTimeout(300);
    }
  }
  if (want.includes('toast')) {
    await p.goto(BASE + '#/'); await p.waitForTimeout(1200);
    for (const ms of [0, 80, 220]) {
      await p.evaluate(() => { const t = document.querySelector('#toast'); t.textContent = 'Saved to My takes'; t.hidden = false; }); await waitAnims(p, 'transform|opacity'); await freeze(p, ms);
      await p.screenshot({ path: `${OUT}/motion-toast-${ms}.png`, clip: { x: 0, y: 560, width: 390, height: 284 } });
      await p.evaluate(() => { document.getAnimations().forEach((a) => a.finish()); document.querySelector('#toast').hidden = true; }); await p.waitForTimeout(300);
    }
  }
  if (want.includes('result')) {
    await p.goto(BASE + '#/lesson/1/slow'); await p.waitForTimeout(1300);
    await p.click('#mainBtn');
    await waitResult(p, 45);
    // freeze at once, then add .clean (what lessonui is asked to set) and restart the ring so all start together
    await p.evaluate(() => { const box = document.querySelector('#result'); box.classList.add('clean'); const r = box.querySelector('.r-ring2'); if (r) { const h = r.outerHTML; r.outerHTML = h; } });
    await p.waitForTimeout(30);
    for (const ms of [0, 150, 300, 600, 750, 900, 1500]) {
      await freeze(p, ms);
      await p.screenshot({ path: `${OUT}/motion-result-${ms}.png` });
    }
  }
  await b.close();
})();
