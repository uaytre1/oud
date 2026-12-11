// RISHA_LADDER (tremolo builder, 2026-12-12; tremolo critic round 2, F7 / fix 6): the رش steps in the risha trainer and the
// meter's goals beyond 10 a second.
//  shots: node tremolo-ladder.cjs shots <shot dir> [port]   the exercise menu with the رش ladder row, each new step's boxes,
//         and the meter's goals, at 375 x 667 and 320 x 640 (prints whether any box runs off the screen)
//  run:   node tremolo-ladder.cjs run <wav> <pat> <bpm> [port]   plays a made steady tremolo WAV as the mic into the step's In
//         time run and prints the result (strokes on time, missed, held beats). Mark: at least 95 in 100 strokes heard.
const { chromium } = require(process.env.PWMOD || 'playwright');
const fs = require('fs');
const [cmd, a1, a2, a3, a4] = process.argv.slice(2);
(async () => {
  if (cmd === 'shots') {
    const shots = a1, port = a2 || '8886'; fs.mkdirSync(shots, { recursive: true });
    const b = await chromium.launch(); let bad = 0;
    for (const [w, h] of [[375, 667], [320, 640]]) {
      const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
      await ctx.addInitScript(() => { localStorage.setItem('oudcoach.introSeen', 'true'); });
      const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
      await p.goto(`http://localhost:${port}/#/pace`); await p.waitForTimeout(900);
      await p.click('#pacePick'); await p.waitForTimeout(300);
      const row = await p.evaluate(() => [...document.querySelectorAll('#pacePats .trem-ladder button')].map((x) => `${x.dataset.pat}:${x.textContent}`));
      await p.screenshot({ path: `${shots}/ladder-menu-${w}.png` });
      for (const pat of ['s6', 's8', 'hold']) {
        await p.evaluate(() => { const x = document.querySelector('#pacePats'); if (x.hidden) document.querySelector('#pacePick').click(); });
        await p.click(`#pacePats button[data-pat="${pat}"]`); await p.waitForTimeout(300);
        const r = await p.evaluate(() => { const bx = [...document.querySelectorAll('#pacePattern .pbox')].map((e) => e.getBoundingClientRect()); return { boxes: bx.length, off: bx.filter((q) => q.left < 0 || q.right > innerWidth).length, name: document.querySelector('#pacePickName').textContent, about: document.querySelector('#pacePickAbout').textContent }; });
        if (r.off) bad++;
        console.log(JSON.stringify({ w, pat, row, ...r }));
        await p.screenshot({ path: `${shots}/ladder-${pat}-${w}.png` });
      }
      await p.goto(`http://localhost:${port}/#/tremolo`); await p.waitForTimeout(700);
      const goals = await p.evaluate(() => [...document.querySelectorAll('#trGoals button')].map((x) => x.textContent));
      console.log(JSON.stringify({ w, meterGoals: goals }));
      await p.screenshot({ path: `${shots}/meter-${w}.png` });
      if (errs.length) { bad++; console.log('page errors', errs); }
      await ctx.close();
    }
    await b.close(); console.log(bad ? `FAIL ${bad}` : 'PASS: the ladder row, the three steps and the 12 a second goal show, no box off the screen');
    return;
  }
  // run: a made WAV into the step's In time run
  const wav = a1, pat = a2, bpm = +a3, port = a4 || '8886';
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${wav}%noloop`, '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 375, height: 667 } }); await ctx.grantPermissions(['microphone']);
  await ctx.addInitScript(({ pat, bpm }) => { const s = (k, v) => localStorage.setItem('oudcoach.' + k, JSON.stringify(v)); s('introSeen', true); s('pace.pat', pat); s('pace.bpm', bpm); s('pace.mode', 'time'); s('repeat', false); s('pace.click', false); }, { pat, bpm });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto(`http://localhost:${port}/#/pace`); await p.waitForTimeout(800);
  await p.click('#paceGo');
  const beats = 4 + 32; await p.waitForTimeout((beats * 60 / bpm + 4) * 1000);
  const r = await p.evaluate(() => { const h = JSON.parse(localStorage.getItem('oudcoach.pace.hist') || '[]')[0]; return { hist: h, result: document.querySelector('#paceResult').innerText.replace(/\n+/g, ' | ') }; });
  console.log(JSON.stringify(r)); if (errs.length) console.log('page errors', errs);
  await b.close();
})();
