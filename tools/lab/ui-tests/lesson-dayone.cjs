// Day one (critique usability F2, F7): a fresh "just starting" user's first Today's lesson starts with tuning, has no maqam
// ear quiz, and the tuning step ticks itself when every string read green (virtual player holds each open string in turn);
// "Continue lesson" also moves on. Slowly in the first days shows no rhythm score.
const { launch, BASE, waitResult, readResult } = require('./lesson-lib.cjs');
let fails = 0;
const check = (ok, what) => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}`); };
(async () => {
  const { b, p, log } = await launch({ fresh: true });
  await p.goto(BASE); await p.waitForTimeout(900);
  // one tap per answer (a choice moves on by itself), then "Start my lesson": 5 taps (was 8)
  let taps = 0;
  for (const s of ['text=Yes, I’m ready to play', 'text=6 strings', 'text=I’m just starting', 'text=By notes', '#welcomeNext']) {
    await p.locator(s).first().click(); taps++; await p.waitForTimeout(500);
  }
  check(taps === 5, `welcome to the first lesson in ${taps} taps`);
  await p.waitForTimeout(800);
  const plan = await p.evaluate(() => JSON.parse(localStorage.getItem('oudcoach.guidedLesson')));
  console.log('PLAN', plan.items.map((i) => `${i.mode}:${i.title}`).join(' | '));
  check(plan.items[0].mode === 'tune', 'step 1 is tuning');
  check(!plan.items.some((i) => i.mode === 'quiz'), 'no maqam quiz on day one');
  console.log('HASH', await p.evaluate(() => location.hash));
  check(await p.evaluate(() => location.hash === '#/tuner'), 'Start my lesson opens the tuner');
  const bar = await p.evaluate(() => { const g = document.querySelector('#tuneGuide'); if (!g || g.hidden) return null; const r = g.getBoundingClientRect(), t = document.querySelector('.tabbar')?.getBoundingClientRect();
    return { txt: g.innerText.replace(/\s+/g, ' '), top: r.top, bottom: r.bottom, tabTop: t ? t.top : null, btnH: document.querySelector('#tuneGuideNext').getBoundingClientRect().height }; });
  console.log('BAR', JSON.stringify(bar));
  check(!!bar && /0 of 6 strings/.test(bar.txt), 'the tuning bar shows strings in tune so far');
  check(!!bar && (bar.tabTop == null || bar.bottom <= bar.tabTop) && bar.btnH >= 44, 'the bar sits above the tab bar, 44 px button');
  await p.screenshot({ path: `${process.env.OUT || require("os").tmpdir()}/lesson-out-dayone-tuner.png` });
  // hold each open string with the virtual player; the tuner should tick them
  await p.click('#tuStart'); await p.waitForTimeout(800);
  const opens = await p.evaluate(() => window.__coach.tuner.tracker.strings.map((s) => s.midi));
  for (const m of opens) {
    const before = await p.evaluate(() => document.querySelector('#tuneGuide .tg-msg').innerText);
    await p.evaluate((x) => { window.__vp.cfg.tone = x; }, m);
    for (let k = 0; k < 32; k++) { await p.waitForTimeout(250); const now = await p.evaluate(() => document.querySelector('#tuneGuide .tg-msg')?.innerText || ''); if (now !== before) break; }
    await p.evaluate(() => { window.__vp.cfg.tone = null; }); await p.waitForTimeout(1700);   // the tone stops before the next string (and before the lesson goes on)
    console.log('  string', m, await p.evaluate(() => document.querySelector('#tuneGuide .tg-msg')?.innerText || location.hash)); }
  await p.evaluate(() => { window.__vp.cfg.tone = null; });
  // watch what follows for 12 s: the step should tick by itself, then the warm-up plays (virtual player) and shows its result
  const seen = [];
  for (let k = 0; k < 48; k++) { await p.waitForTimeout(250);
    const r = await p.evaluate(() => { const b = document.querySelector('#result'); return { hash: location.hash, idx: JSON.parse(localStorage.getItem('oudcoach.guidedLesson')).index, res: b && !b.hidden ? b.innerText.replace(/\s+/g, ' ').slice(0, 160) : '' }; });
    if (!seen.length || JSON.stringify(seen[seen.length - 1]) !== JSON.stringify(r)) seen.push(r); }
  for (const x of seen) console.log('  ', JSON.stringify(x));
  check(seen.some((x) => x.idx >= 1 && x.hash.startsWith('#/lesson')), 'every string green: the tuning step ticked itself and the lesson went on');
  const warm = seen.find((x) => x.res);
  check(!!warm && !/rhythm/i.test(warm.res), `no rhythm score in Slowly on day one (${warm ? warm.res : 'no result seen'})`);
  if (log.length) console.log('LOG', log);
  await b.close();
  console.log(fails ? `${fails} FAIL` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
