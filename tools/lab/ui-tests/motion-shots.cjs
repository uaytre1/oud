// Film strips of the motion system (motion builder, 2026-12-12; MOTION_2 2026-12-13): each moment is frozen at set times by
// pausing every running animation (CSS animations, transitions and View Transition pseudo-elements) and seeking it, so the
// frames are exact. press = rows and buttons held with CDP's forced :active (the tint, the brass press).
//   PWMOD=... BASE=http://127.0.0.1:8989/ OUT=<dir> [W=320 H=568] node tools/lab/ui-tests/motion-shots.cjs [sheet,push,back,toast,press,result]
// Writes <OUT>/motion-<moment>-<ms>.png at W x H (default 390 x 844).
const { launch, waitResult, BASE } = require('./lesson-lib.cjs');
const OUT = process.env.OUT || require('os').tmpdir();
const want = (process.argv[2] || 'sheet,push,back,toast,press,result').split(',');
const W = +(process.env.W || 390), H = +(process.env.H || 844);
const freeze = (p, ms) => p.evaluate((ms) => { for (const a of document.getAnimations()) { a.pause(); a.currentTime = ms; } }, ms);
const waitAnims = (p, re) => p.waitForFunction((re) => document.getAnimations().some((a) => new RegExp(re).test((a.effect && a.effect.pseudoElement) || a.animationName || a.transitionProperty || '')), re, { timeout: 3000 });
(async () => {
  const { b, ctx, p } = await launch({ seed: { song: 'hob-eih', 'ver.hob-eih': 'main', 'mig.main': 1, 'loop.hob-eih': true }, w: W, h: H });
  if (want.includes('sheet')) {
    await p.goto(BASE + '#/song'); await p.waitForTimeout(1200);
    for (const ms of [0, 60, 130, 200, 260]) {
      await p.click('#svMoreBtn'); await waitAnims(p, 'transform|opacity'); await freeze(p, ms);
      await p.screenshot({ path: `${OUT}/motion-sheet-${ms}.png` });
      await p.evaluate(() => { document.getAnimations().forEach((a) => a.finish()); document.querySelector('#svMore').hidden = true; }); await p.waitForTimeout(400);
    }
  }
  if (want.includes('push')) {
    for (const ms of [0, 30, 60, 90, 180]) {
      await p.goto(BASE + '#/songs'); await p.waitForTimeout(1000);
      await p.click('#songsView .song-card'); await waitAnims(p, 'view-transition'); await freeze(p, ms);
      await p.screenshot({ path: `${OUT}/motion-push-${ms}.png` });
      await p.evaluate(() => document.getAnimations().forEach((a) => a.finish())); await p.waitForTimeout(300);
    }
  }
  if (want.includes('back')) {
    for (const ms of [0, 30, 60, 90, 180]) {
      await p.goto(BASE + '?back=' + ms + '#/songs'); await p.waitForTimeout(900);   // a fresh load each time, so Back is a real Back
      await p.click('#songsView .song-card'); await p.waitForTimeout(900);
      await p.click('#songView:not([hidden]) [data-back]'); await waitAnims(p, 'view-transition'); await freeze(p, ms);
      await p.screenshot({ path: `${OUT}/motion-back-${ms}.png` });
      await p.evaluate(() => document.getAnimations().forEach((a) => a.finish())); await p.waitForTimeout(300);
    }
  }
  if (want.includes('press')) {
    const cdp = await ctx.newCDPSession(p); await cdp.send('DOM.enable'); await cdp.send('CSS.enable');
    const hold = async (sel) => { const { root } = await cdp.send('DOM.getDocument'); const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: sel });
      if (nodeId) await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: ['active'] }); };
    for (const [hash, sels, name] of [['#/', ['#homeSong', '#tabbar [data-tab=songs]'], 'today'], ['#/', ['#home .td-go'], 'today-brass'], ['#/songs', ['#songsView .song-card'], 'songs'],
      ['#/practice', ['#practiceView .px-tile'], 'practice'], ['#/settings', ['#settingsView .srow'], 'settings']]) {
      await p.goto(BASE + hash); await p.waitForTimeout(900);
      for (const s of sels) await hold(s);
      await p.waitForTimeout(150); await p.screenshot({ path: `${OUT}/motion-press-${name}.png` });
    }
  }
  if (want.includes('toast')) {
    await p.goto(BASE + '#/'); await p.waitForTimeout(1200);
    for (const ms of [0, 60, 180]) {
      await p.evaluate(() => { const t = document.querySelector('#toast'); t.textContent = 'Saved to My takes'; t.hidden = false; }); await waitAnims(p, 'transform|opacity'); await freeze(p, ms);
      await p.screenshot({ path: `${OUT}/motion-toast-${ms}.png`, clip: { x: 0, y: H - 284, width: W, height: 284 } });
      await p.evaluate(() => { document.getAnimations().forEach((a) => a.finish()); document.querySelector('#toast').hidden = true; }); await p.waitForTimeout(300);
    }
  }
  if (want.includes('result')) {
    await p.goto(BASE + '#/lesson/1/slow'); await p.waitForTimeout(1300);
    await p.click('#mainBtn');
    await waitResult(p, 45);
    await p.evaluate(() => { const r = document.querySelector('#result .r-ring2'); if (r) { const h = r.outerHTML; r.outerHTML = h; } });   // restart the ring
    await p.waitForTimeout(30);
    for (const ms of [0, 160, 300, 600]) {
      await freeze(p, ms);
      await p.screenshot({ path: `${OUT}/motion-result-${ms}.png` });
    }
  }
  await b.close();
})();
