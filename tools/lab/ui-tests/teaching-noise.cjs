// WEAK_PLUCKED in the lesson (teaching builder, 2026-12-12, listening critique fix 1): a recording with no oud (knocks,
// talking) as the fake mic in Slowly, حب إيه line 1: how many notes tick, how many mistakes. Pass: at most 1 tick a run.
// usage: PWMOD=... BASE=http://127.0.0.1:8885/ node teaching-noise.cjs <wav> [<wav> ...]   (clips stay outside git)
const path = require('path');
const { chromium } = require(process.env.PWMOD || 'playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8885/';
let fails = 0;
(async () => {
  for (const wav of process.argv.slice(2)) {
    const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${path.resolve(wav)}%noloop`, '--autoplay-policy=no-user-gesture-required'] });
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
    await ctx.grantPermissions(['microphone'], { origin: BASE.replace(/\/$/, '') });
    await ctx.addInitScript(() => {
      if (sessionStorage.getItem('__s')) return; sessionStorage.setItem('__s', '1');
      const set = (k, x) => localStorage.setItem('oudcoach.' + k, JSON.stringify(x));
      for (const k of ['introSeen', 'seenIntro', 'modeAsked']) set(k, true);
      set('song', 'hob-eih'); set('ver.hob-eih', 'player-4'); set('mig.main', 1); set('loop.hob-eih', false); set('sayNotes', false);
    });
    const p = await ctx.newPage();
    await p.goto(BASE + '#/lesson/1/slow'); await p.waitForTimeout(1200);
    await p.click('#mainBtn'); await p.waitForTimeout(31000);
    const r = await p.evaluate(() => { const pr = window.__coach.practice; return { ticks: pr.okTimes ? pr.okTimes.length : 0, wi: pr.wi, of: pr.list ? pr.list.length : 0, mistakes: pr.missesAll || 0, trusted: pr.trusted || 0 }; });
    const ok = r.ticks <= 1; if (!ok) fails++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${path.basename(wav)}: ${r.ticks} of ${r.of} notes ticked, ${r.mistakes} mistakes`);
    await b.close();
  }
  console.log(fails ? `${fails} FAIL` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
