// PLAYED_BEFORE (.157): the welcome's second question "Played before?" sets where the learning path starts (New: stage 1,
// A little: 2, Yes: 3); a learner with progress is not asked (his stage is never reset); the welcome still fits the phone.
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
      const fit = await p.evaluate(() => { const s = document.querySelector('#intro .sheet-box') || document.querySelector('#intro > *'); const q = document.querySelector('#introPlayed');
        return { shown: !!q && !q.hidden && q.offsetParent !== null, over: s ? s.scrollHeight - s.clientHeight : -1, bottom: Math.round(document.querySelector('#introOk').getBoundingClientRect().bottom), ih: innerHeight }; });
      if (pick === 'new') { ok(`${w}x${h}: the welcome asks "Played before?" and still fits`, fit.shown && fit.over <= 1 && fit.bottom <= fit.ih, JSON.stringify(fit)); await p.screenshot({ path: `${out}/${w}x${h}-welcome-played.png` }); }
      await p.click(`#introPlayedSeg button[data-p="${pick}"]`); await p.waitForTimeout(150); await p.click('#lmNotes'); await p.waitForTimeout(150); await p.click('#introOk'); await p.waitForTimeout(500);
      const sub = await p.evaluate(() => document.querySelector('#homePathSub').textContent);
      ok(`${w}x${h}: "${pick}" starts the path at stage ${stage}`, new RegExp(`^Stage ${stage} of`).test(sub), sub);
      await c.close();
    }
    // a learner with progress who never chose: the welcome comes once for the path choice, without this question
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await c.addInitScript(() => { localStorage.setItem('oudcoach.introSeen', 'true'); localStorage.setItem('oudcoach.path.stage', '3');
      localStorage.setItem('oudcoach.prog', JSON.stringify({ 'hob-eih/p1/1': { heard: 1 } })); });
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(String(e)));
    await p.goto(base + '#/'); await p.waitForTimeout(800);
    const q = await p.evaluate(() => [!document.querySelector('#intro').hidden, document.querySelector('#introPlayed').hidden, JSON.parse(localStorage.getItem('oudcoach.path.stage'))]);
    ok(`${w}x${h}: a learner with progress is not asked; his stage stays`, q[0] && q[1] && q[2] === 3, JSON.stringify(q));
    await c.close();
  }
  ok('no page errors', !errs.length, errs.join(' | ').slice(0, 300));
  await b.close(); console.log(res.join('\n')); console.log(res.every((r) => r.startsWith('PASS')) ? 'ALL PASS' : 'SOME FAIL');
})();
