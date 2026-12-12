// Lesson screens builder (lessonui, 2026-12-12): screenshots of every lesson state at one size, for before / after boards.
//   PWMOD=... BASE=http://127.0.0.1:8895/ node tools/lab/ui-tests/lessonui-shots.cjs <out dir> <tag> [WxH ...]
// States: listen, slow-idle, slow-right, slow-close, slow-wrong, slow-result, time-idle, time-countin, time-running, time-result.
const { launch, waitResult, BASE } = require('./lesson-lib.cjs');
const fs = require('fs');
const [OUT, TAG, ...SZ] = process.argv.slice(2);
const SIZES = (SZ.length ? SZ : ['390x844']).map((x) => x.split('x').map(Number));
const seed = { song: 'hob-eih', 'ver.hob-eih': 'main', 'mig.main': 1, 'loop.hob-eih': false, repeat: false };
setTimeout(() => { console.log('GUARD TIMEOUT'); process.exit(2); }, 400000);
const waitFor = async (p, fn, secs = 15) => { for (let k = 0; k < secs * 20; k++) { if (await p.evaluate(fn)) return true; await p.waitForTimeout(50); } return false; };
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  for (const [W, H] of SIZES) {
    const shot = (p, n) => p.screenshot({ path: `${OUT}/${TAG}-${W}x${H}-${n}.png` });
    let { b, p } = await launch({ seed, w: W, h: H });
    await p.goto(BASE + '#/lesson/1/listen'); await p.waitForTimeout(1500); await shot(p, 'listen');
    await p.goto(BASE + '#/lesson/1/slow'); await p.waitForTimeout(1500); await shot(p, 'slow-idle');
    await p.evaluate(() => Object.assign(window.__vp.cfg, { slow: 'right', gap: 2.6, wrongAt: 2, detune: 0 }));
    await p.click('#mainBtn');
    await waitFor(p, () => /good|✓/.test(document.querySelector('#mark').className + document.querySelector('#mark').textContent)); await p.waitForTimeout(60); await shot(p, 'slow-right');
    await waitFor(p, () => window.__vp.played.length >= 3); await p.waitForTimeout(700); await shot(p, 'slow-wrong');
    await p.evaluate(() => Object.assign(window.__vp.cfg, { gap: 0.9 }));
    await waitResult(p, 40); await p.waitForTimeout(800); await shot(p, 'slow-result');
    await b.close();
    ({ b, p } = await launch({ seed, w: W, h: H }));
    await p.goto(BASE + '#/lesson/1/slow'); await p.waitForTimeout(1500);
    await p.evaluate(() => Object.assign(window.__vp.cfg, { slow: 'right', gap: 3, wrongAt: null, detune: 0.42 }));
    await p.click('#mainBtn'); await waitFor(p, () => window.__vp.played.length >= 1); await p.waitForTimeout(400); await shot(p, 'slow-close');
    await b.close();
    ({ b, p } = await launch({ seed, w: W, h: H }));
    await p.goto(BASE + '#/lesson/1/time'); await p.waitForTimeout(1500);
    await shot(p, 'time-idle');
    await p.click('#mainBtn');
    await waitFor(p, () => (document.querySelector('#countIn').textContent || '').trim() === '2', 12); await p.waitForTimeout(100); await shot(p, 'time-countin');
    await waitFor(p, () => { const pr = window.__coach.practice; return pr.alongStart && window.__vp.ac.currentTime > pr.alongStart + 1.3; }, 15); await shot(p, 'time-running');
    await waitResult(p, 40); await p.waitForTimeout(700); await shot(p, 'time-result');
    await p.evaluate(() => window.__coach.practice.rescue({ unheard: ['دو'], ev: [] }, { items: [] }, 2, () => {})); await p.waitForTimeout(500); await shot(p, 'rescue');
    await b.close();
    console.log('done', W, H);
  }
})();
