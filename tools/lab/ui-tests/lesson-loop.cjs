// Hands-free loop (critique usability F1, F10): one tap on "Practice line 1" of حب إيه, then the virtual player plays for
// SECS seconds with no tap. Every loop message is 6 words at most, none sits on a result card, and the loop never stays at
// the slowest speed for more than 3 takes in a row (TIME_EXIT back to Slowly, .75).
const { launch, BASE } = require('./lesson-lib.cjs');
const SECS = +(process.env.SECS || 150);
let fails = 0;
const check = (ok, what) => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}`); };
(async () => {
  const { b, p, log } = await launch({ seed: { song: 'hob-eih', 'ver.hob-eih': 'main', 'mig.main': 1 } });
  await p.goto(BASE + '#/song'); await p.waitForTimeout(1200);
  await p.click('#svContinue');
  const toasts = [], heads = [], over = []; let lastT = '', lastH = '', slowest = 0, maxSlowest = 0;
  const t0 = Date.now();
  while (Date.now() - t0 < SECS * 1000) {
    await p.waitForTimeout(250);
    const s = await p.evaluate(() => { const t = document.querySelector('#toast'), r = document.querySelector('#result'), pr = window.__coach.practice;
      // LOOP_CUE (lessonui, 2026-12-12): in the lesson the loop's word is the stage's message line (amber), not a toast
      const cue = pr.mode === 'along' && pr.active ? document.querySelector('#msg.warn') : null;
      return { toast: !t.hidden ? t.innerText.trim() : cue ? cue.innerText.trim() : '', res: !r.hidden ? (r.querySelector('.r-head')?.innerText || '') : '', speed: pr.alongSpeed, mode: pr.mode, active: pr.active, hash: location.hash }; });
    if (s.toast && s.toast !== lastT) toasts.push(s.toast);
    if (s.toast && s.res) over.push(s.toast);
    if (s.res && s.res !== lastH) { heads.push(`${s.hash} ${s.res}`); if (s.mode === 'along' && s.speed <= 0.4) { slowest++; maxSlowest = Math.max(maxSlowest, slowest); } else slowest = 0; }
    lastT = s.toast; lastH = s.res;
  }
  console.log('TOASTS', JSON.stringify(toasts)); console.log('RESULTS', heads.length, JSON.stringify(heads.slice(0, 30)));
  const words = (x) => x.replace(/[·:!]/g, ' ').split(/\s+/).filter(Boolean).length;
  check(toasts.every((x) => words(x) <= 6), `every loop message is 6 words at most (${toasts.map(words).join(',')})`);
  check(!over.length, `no loop message on a result card (${over.length})`);
  check(maxSlowest <= 3, `never more than 3 takes in a row at the slowest speed (${maxSlowest})`);
  check(heads.length >= 3, `the loop went on by itself (${heads.length} results)`);
  if (log.length) console.log('LOG', log);
  await b.close(); console.log(fails ? `${fails} FAIL` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
