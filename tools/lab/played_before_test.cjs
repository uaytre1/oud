// PLAYED_BEFORE (.157): the setup’s second question about playing experience sets where the learning path starts (New: stage 1,
// A little: 2, Yes: 3); a learner with progress is not asked (his stage is never reset); the question fits the phone.
// usage: PWMOD=<playwright> node tools/lab/played_before_test.cjs <port> <shots dir>
const pw = require(process.env.PWMOD); const [port, out] = process.argv.slice(2); const base = `http://localhost:${port}/`;
(async () => {
  const b = await pw.chromium.launch(); const res = [], errs = [];
  const ok = (n, c, i = '') => res.push(`${c ? 'PASS' : 'FAIL'} ${n}${i ? ' · ' + i : ''}`);
  for (const [w, h] of [[390, 844], [375, 667]]) {
    for (const [pick, stage] of [['new', 1], ['little', 2], ['yes', 3]]) {
      const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
      const p = await c.newPage(); p.on('pageerror', (e) => errs.push(String(e)));
      await p.goto(base + '#/'); await p.waitForTimeout(800);
      await p.click('#welcomeChoices [data-answer=yes]');
      await p.click('#welcomeNext');
      await p.click('#welcomeChoices [data-answer="6"]'); await p.click('#welcomeNext');   // WELCOME_STRINGS
      const fit = await p.evaluate(() => ({ shown: !document.querySelector('#welcomeView').hidden,
        bottom: Math.round(document.querySelector('#welcomeNext').getBoundingClientRect().bottom), ih: innerHeight }));
      if (pick === 'new') { ok(`${w}x${h}: experience question fits`, fit.shown && fit.bottom <= fit.ih, JSON.stringify(fit)); await p.screenshot({ path: `${out}/${w}x${h}-welcome-played.png` }); }
      await p.locator('#welcomeChoices [data-answer="' + pick + '"]').click();
      await p.click('#welcomeNext');
      await p.click('#welcomeChoices [data-answer=notes]');
      await p.click('#welcomeNext');
      await p.locator('#lesson').waitFor();
      const warmup = await p.evaluate(() => JSON.parse(localStorage.getItem('oudcoach.guidedLesson')).items[0].version);
      const expected = {new: 'open-strings', little: 'fingers', yes: 'four-fingers'}[pick];
      ok(`${w}x${h}: "${pick}" starts its matching warm-up immediately`, warmup === expected, warmup);
      await p.goto(base + '#/');
      await p.locator('#home').waitFor();
      const sub = await p.evaluate(() => document.querySelector('#homePathSub').textContent);
      ok(`${w}x${h}: "${pick}" starts the path at stage ${stage}`, new RegExp(`^Stage ${stage} of`).test(sub), sub);
      await c.close();
    }
    // existing learners with progress keep their stage and use Settings to choose a learning mode
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await c.addInitScript(() => { localStorage.setItem('oudcoach.introSeen', 'true'); localStorage.setItem('oudcoach.path.stage', '3');
      localStorage.setItem('oudcoach.prog', JSON.stringify({ 'hob-eih/p1/1': { heard: 1 } })); });
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(String(e)));
    await p.goto(base + '#/'); await p.waitForTimeout(800);
    const q = await p.evaluate(() => [document.querySelector('#intro').hidden, document.querySelector('#welcomeView').hidden, JSON.parse(localStorage.getItem('oudcoach.path.stage'))]);
    ok(`${w}x${h}: a learner with progress is not asked; his stage stays`, q[0] && q[1] && q[2] === 3, JSON.stringify(q));
    await c.close();
  }
  ok('no page errors', !errs.length, errs.join(' | ').slice(0, 300));
  await b.close(); console.log(res.join('\n')); console.log(res.every((r) => r.startsWith('PASS')) ? 'ALL PASS' : 'SOME FAIL');
})();
