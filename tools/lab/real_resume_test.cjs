// Watch real player: Stop then Play continues where it stopped (owner, 2026-12-03). Player 1's built-in recording, the
// whole recording in Listen: play to about 10 s, Stop, Play: it must resume within 0.2 s of the stop point; then a new
// stretch (line 2) starts at its own beginning. usage: PWMOD=<playwright> node tools/lab/real_resume_test.cjs <port>
const { chromium } = require(process.env.PWMOD);
const [port] = process.argv.slice(2); const base = `http://localhost:${port}/`;
const out = []; const ok = (n, c, i = '') => out.push(`${c ? 'PASS' : 'FAIL'} ${n}${i ? ' · ' + i : ''}`);
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(() => { const set = (k, x) => localStorage.setItem('oudcoach.' + k, JSON.stringify(x));
    set('song', 'hob-min-tihib'); set('ver.hob-min-tihib', 'player-1'); set('introSeen', true); set('mig.main', 1); set('realMode', true); set('useReal', true); set('loopListen', false); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(base + '#/lesson/all/listen'); await p.waitForTimeout(1500);
  if (!(await p.evaluate(() => document.createElement('audio').canPlayType('audio/mp4; codecs="mp4a.40.2"')))) { console.log('UNTESTED: this Chromium has no AAC'); await b.close(); return; }
  const vt = () => p.evaluate(() => [document.querySelector('#realVideo').currentTime, document.querySelector('#realVideo').paused]);
  await p.click('#mainBtn'); const t0 = (await vt())[0];
  for (let k = 0; k < 80; k++) { await p.waitForTimeout(200); if ((await vt())[0] >= 10) break; }
  await p.click('#mainBtn'); await p.waitForTimeout(400); const [stopAt, paused] = await vt();
  ok('Stop pauses the recording', paused, `stopped at ${stopAt.toFixed(2)} s (started at ${t0.toFixed(2)} s)`);
  await p.click('#mainBtn'); let resumed = null;
  for (let k = 0; k < 40; k++) { await p.waitForTimeout(25); const [t, pz] = await vt(); if (!pz) { resumed = t; break; } }
  ok('Play continues where it stopped', resumed != null && Math.abs(resumed - stopAt) <= 0.2, `resumed at ${resumed == null ? 'never' : resumed.toFixed(2)} s, stop point ${stopAt.toFixed(2)} s`);
  await p.click('#mainBtn'); await p.waitForTimeout(300);
  await p.goto(base + '#/lesson/2/listen'); await p.waitForTimeout(1200);
  const want = await p.evaluate(async () => { const L = await import('./js/library.js'); const v = L.SONGS.find((x) => x.id === 'hob-min-tihib').versions.find((x) => x.id === 'player-1'); const ns = L.buildPass(v.passes[0], false).notes; return v.media.starts.p1 + ns.find((n) => n.line === 2).t - 0.3; });
  await p.click('#mainBtn'); let s2 = null;
  for (let k = 0; k < 40; k++) { await p.waitForTimeout(25); const [t, pz] = await vt(); if (!pz) { s2 = t; break; } }
  ok('another stretch (line 2) starts at its own beginning', s2 != null && Math.abs(s2 - want) <= 0.3, `started at ${s2 == null ? 'never' : s2.toFixed(2)} s, line 2 begins at ${want.toFixed(2)} s`);
  ok('no page errors', !errs.length, errs.join(' | ').slice(0, 200));
  await b.close(); console.log(out.join('\n'));
})();
