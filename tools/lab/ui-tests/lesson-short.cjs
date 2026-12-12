// Short phones (critique ui F4, F14): while practising Slowly and In time, the note, string/finger, neck, Next (and In time's
// lane) end above the button bar at 375 x 667 and 320 x 568, on every line of حب إيه; and at 390 x 844 the In time lane is
// at least 22% of the screen. STAGE_FITS (2026-12-12): and the page does not scroll (the stage is never taller than the screen). The virtual player is silent here (the take waits on its first note).
const { launch, BASE } = require('./lesson-lib.cjs');
let fails = 0;
const check = (ok, what) => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}`); };
const SIZES = (process.env.SIZES || '375x667,320x568,390x844').split(',').map((x) => x.split('x').map(Number));
const LINES = (process.env.LINES || '1,2,3,4,5').split(',');
(async () => {
  for (const [w, h] of SIZES) {
    const { b, p, log } = await launch({ w, h, seed: { song: 'hob-eih', 'ver.hob-eih': 'main', 'mig.main': 1, 'loop.hob-eih': false } });
    for (const mode of ['slow', 'time']) for (const line of LINES) {
      await p.goto(BASE + `#/lesson/${line}/${mode}`); await p.waitForTimeout(900);
      await p.evaluate(() => Object.assign(window.__vp.cfg, { slow: 'off', time: 'off' }));
      await p.click('#mainBtn'); await p.waitForTimeout(mode === 'time' ? 2500 : 1200);
      const m = await p.evaluate(() => {
        const box = (s) => { const e = document.querySelector(s); if (!e || e.hidden || e.closest('[hidden]')) return null; const r = e.getBoundingClientRect(); return r.height ? { top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height) } : null; };
        return { foot: box('.lesson-foot'), note: box('#bigNote'), where: box('#bigWhere'), neck: box('#neck'), next: box('#bigNext'), lane: box('#lane'), inner: innerHeight, scrollH: document.scrollingElement.scrollHeight, practising: document.querySelector('#lesson').classList.contains('practising') };
      });
      const need = mode === 'slow' ? ['note', 'where', 'neck', 'next'] : ['lane', 'next', 'neck'];   // IN_TIME_STAGE (lessonui): In time has no note card; Next and the neck sit under the lane
      const bad = need.filter((k) => !m[k] || m[k].bottom > m.foot.top + 1);
      check(!bad.length, `${w}x${h} ${mode} line ${line}: ${need.join(', ')} above the bar (foot ${m.foot.top}; ${need.map((k) => `${k} ${m[k] ? m[k].bottom : 'none'}`).join(', ')})`);
      check(m.scrollH <= m.inner + 1, `${w}x${h} ${mode} line ${line}: the stage fits the screen, no page scroll (${m.scrollH} of ${m.inner})`);   // STAGE_FITS (fit builder 2026-12-12)
      if (w >= 760) check(Math.abs(m.foot.bottom - h) <= 2, `${w}x${h} ${mode} line ${line}: the bar sits at the bottom (${m.foot.bottom} of ${h})`);
      if (mode === 'time' && w === 390) check(m.lane && m.lane.h >= 0.22 * h, `390x844 lane at least 22% of the screen (${m.lane && m.lane.h} px)`);
      if (process.env.SHOT) await p.screenshot({ path: `${process.env.OUT || require('os').tmpdir()}/lesson-out-short-${w}-${mode}-${line}.png` });
      await p.click('#mainBtn').catch(() => {}); await p.waitForTimeout(300);
    }
    if (log.length) console.log('LOG', log);
    await b.close();
  }
  console.log(fails ? `${fails} FAIL` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
