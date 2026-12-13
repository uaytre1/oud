// Lesson fix builder (review 2026-12-13 R1, R2, R3, R5, R7): does the lesson fit the screen, with the phone's safe areas
// (lesson-lib.cjs sets them: 34 px home indicator on a Face-ID phone, 20 on an iPad, 47/47/21 on a phone on its side)?
//   PWMOD=<.../pw/node_modules/playwright> BASE=http://127.0.0.1:8991/ node tools/lab/ui-tests/lessonfix-fit.cjs [sizes] [outdir]
// Per size and state (Listen at rest and once a line was heard, Slowly and In time at rest and while playing, the Options panel,
// Listen line 2 reached from line 1 and from In time, By ear at rest):
//   scroll   the page does not scroll (scrollHeight <= innerHeight + 1)
//   under    the note, where, the neck, Next and the lane end above the foot (the foot covers none of them)
//   foot     the foot's buttons are one row (<= 66 px tall) and the foot is as wide as the stage
//   panel    the Options panel is fully on screen (left >= 0, right <= width)
//   inset    no button or chip of the stage starts inside the left / right inset band (a phone on its side)
// outdir (optional): a screenshot per state.
const { launch, BASE, insetsFor } = require('./lesson-lib.cjs');
const SIZES = (process.argv[2] || '390x844,375x667,320x568,820x1180,1180x820,844x390').split(',').map((x) => x.split('x').map(Number));
const OUT = process.argv[3] || '';
setTimeout(() => { console.log('GUARD TIMEOUT'); process.exit(2); }, 480000);
let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`); if (!ok) fails++; };
const MEASURE = (ins) => {
  const box = (s) => { const e = document.querySelector(s); if (!e || e.closest('[hidden]')) return null; const c = getComputedStyle(e); if (c.display === 'none' || c.visibility === 'hidden') return null; const r = e.getBoundingClientRect(); return r.height ? { x: Math.round(r.left), r: Math.round(r.right), y: Math.round(r.top), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) } : null; };
  const lesson = document.querySelector('#lesson'), step = lesson.dataset.step;
  const keys = step === 'time' ? ['lane', 'next', 'neck'] : step === 'ear' ? ['chips', 'beneck'] : ['note', 'where', 'neck', 'next'];
  const sel = { note: '#bigNote', where: '#bigWhere', neck: '#neck', next: '#bigNext', lane: '#lane', chips: '#beChips', beneck: '#beNeck' };
  const m = { inner: innerHeight, width: innerWidth, scrollH: document.scrollingElement.scrollHeight, foot: box('.lesson-foot'), row: box('.lesson-foot .actions'), stage: box('#stage'), keys };
  for (const k of keys) m[k] = box(sel[k]);
  const panel = document.querySelector('.lesson-panel'); m.panel = panel && panel.offsetParent ? box('.lesson-panel') : null;
  // stage controls that start inside the side inset bands
  m.inBand = [...document.querySelectorAll('#stage button, #stage summary, #stage .chip')].filter((e) => e.offsetParent && !e.closest('#lane')).map((e) => { const r = e.getBoundingClientRect(); return { t: (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 14), x: Math.round(r.left), r: Math.round(r.right) }; })
    .filter((b) => (ins.left && b.x < ins.left) || (ins.right && b.r > innerWidth - ins.right));
  return m;
};
(async () => {
  for (const [w, h] of SIZES) {
    const ins = insetsFor(w, h) || { left: 0, right: 0 };
    const tag = `${w}x${h}${ins.bottom || ins.left ? ` inset b${ins.bottom} l${ins.left}` : ''}`;
    const { b, p, log } = await launch({ w, h, seed: { song: 'hob-eih', 'ver.hob-eih': 'main', 'mig.main': 1, 'loop.hob-eih': false, prog: { 'hob-eih/p1/3': { heard: 1 } } } });
    const judge = async (name, extra = {}) => {
      const m = await p.evaluate(MEASURE, ins);
      if (OUT) await p.screenshot({ path: `${OUT}/fit-${w}x${h}-${name}.png` });
      check(m.scrollH <= m.inner + 1, `${tag} ${name}: no page scroll (${m.scrollH} of ${m.inner})`);
      const under = m.keys.filter((k) => !m[k] || m[k].b > m.foot.y + 1);
      if (m.keys.length) check(!under.length, `${tag} ${name}: ${m.keys.join(', ')} above the foot (foot top ${m.foot.y}; ${m.keys.map((k) => `${k} ${m[k] ? m[k].b : 'none'}`).join(', ')})`);
      check(m.row.h <= 66 && Math.abs(m.foot.w - m.stage.w) <= 1, `${tag} ${name}: the foot one row, stage-wide (foot ${m.foot.w}x${m.foot.h}, buttons ${m.row.h} tall, stage ${m.stage.w})`);
      if (ins.left) check(!m.inBand.length, `${tag} ${name}: no stage control in the side inset bands ${JSON.stringify(m.inBand.slice(0, 4))}`);
      if (extra.panel) check(m.panel && m.panel.x >= 0 && m.panel.r <= m.width, `${tag} ${name}: the Options panel on screen (${m.panel ? `${m.panel.x}..${m.panel.r}` : 'not open'} of ${m.width})`);
      return m;
    };
    for (const st of ['listen', 'slow', 'time']) {
      await p.goto(BASE + `#/lesson/2/${st}`); await p.waitForTimeout(900);
      await p.evaluate(() => Object.assign(window.__vp.cfg, { slow: 'off', time: 'off' }));
      await judge(`${st}-rest`);
      if (st === 'listen') {   // line 3 was heard (seed): the foot offers the next step and Again
        await p.goto(BASE + '#/lesson/3/listen'); await p.waitForTimeout(900);
        await judge('listen-heard');
        continue;
      }
      await p.click('#mainBtn'); await p.waitForTimeout(st === 'time' ? 2500 : 1200);
      await judge(`${st}-playing`);
      await p.click('#mainBtn').catch(() => {}); await p.waitForTimeout(400);
    }
    await p.goto(BASE + '#/lesson/2/slow'); await p.waitForTimeout(900);
    await p.evaluate(() => { const d = document.querySelector('#stage .lesson-options'); if (d) d.open = true; }); await p.waitForTimeout(300);
    await judge('slow-options', { panel: true });
    // RC1 (recheck 2026-12-13): Listen line 2 reached by moving between lines and steps, not only straight after the load
    // (the strip and the note arrive after Listen's awaits; the fit ran before them)
    await p.goto(BASE + '#/lesson/1/listen'); await p.waitForTimeout(900);
    await p.goto(BASE + '#/lesson/2/listen'); await p.waitForTimeout(900);
    await judge('listen-L2-after-L1');
    await p.goto(BASE + '#/lesson/2/time'); await p.waitForTimeout(900);
    await p.goto(BASE + '#/lesson/2/listen'); await p.waitForTimeout(900);
    await judge('listen-L2-after-time');
    // RC2: By ear at rest (a phone on its side was 758 of 390)
    await p.goto(BASE + '#/lesson/2/ear'); await p.waitForTimeout(900);
    await judge('ear-rest');
    if (log.length) console.log('LOG', log.slice(0, 5));
    await b.close();
  }
  console.log(fails ? `${fails} FAIL` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
