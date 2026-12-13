// Lesson fix builder (review 2026-12-13 A9, A10, A13), at 390 x 844 with the virtual player:
//   A9   the neck is one image named "Neck: <where>" whose drawn words are hidden from assistive tech
//   A10  the note strip is a labelled group; each chip says "Note k of N: <name>, <where>, <stroke>"; one chip is current
//   A13  the countdown on the main button after a take (Loop on) stops with Escape (no new take starts)
//   PWMOD=<.../pw/node_modules/playwright> BASE=http://127.0.0.1:8991/ node tools/lab/ui-tests/lessonfix-a10.cjs
const { launch, waitResult, BASE } = require('./lesson-lib.cjs');
setTimeout(() => { console.log('GUARD TIMEOUT'); process.exit(2); }, 150000);
let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`); if (!ok) fails++; };
(async () => {
  const { b, p, log } = await launch({ seed: { song: 'hob-eih', 'ver.hob-eih': 'main', 'mig.main': 1, 'loop.hob-eih': true, repeat: true } });
  await p.goto(BASE + '#/lesson/1/slow'); await p.waitForTimeout(1200);
  const a = await p.evaluate(() => {
    const svg = document.querySelector('#neck svg'), strip = document.querySelector('#strip'), chips = [...strip.querySelectorAll('.chip')];
    const leak = svg ? [...svg.querySelectorAll('text')].filter((t) => !t.closest('[aria-hidden="true"]')).length : -1;
    return { svgRole: svg && svg.getAttribute('role'), svgLabel: svg && svg.getAttribute('aria-label'), leak, stripRole: strip.getAttribute('role'), stripLabel: strip.getAttribute('aria-label'),
      first: chips[0] && chips[0].getAttribute('aria-label'), labelled: chips.filter((c) => /^Note \d+ of \d+: /.test(c.getAttribute('aria-label') || '')).length, n: chips.length };
  });
  check(a.svgRole === 'img' && /^Neck: /.test(a.svgLabel || '') && a.leak === 0, `A9 neck: role ${a.svgRole}, "${a.svgLabel}", ${a.leak} text labels exposed`);
  check(a.stripRole === 'group' && !!a.stripLabel && a.labelled === a.n, `A10 strip: ${a.stripRole} "${a.stripLabel}", ${a.labelled} of ${a.n} chips labelled ("${a.first}")`);
  await p.evaluate(() => Object.assign(window.__vp.cfg, { slow: 'right', wrongAt: null }));
  await p.click('#mainBtn'); await p.waitForTimeout(2600);
  const cur = await p.evaluate(() => [...document.querySelectorAll('#strip .chip[aria-current="step"]')].length);
  check(cur === 1, `A10 while playing: ${cur} chip with aria-current="step"`);
  const done = await waitResult(p, 40);
  let counting = false; for (let k = 0; k < 20 && !counting; k++) { await p.waitForTimeout(100); counting = await p.evaluate(() => !!document.querySelector('#actions .btn.counting')); }
  const acts = await p.evaluate(() => [...document.querySelectorAll('#actions .btn')].map((x) => x.className + ':' + x.textContent.trim()).join(' | '));
  check(done && counting, `A13 a countdown runs on the main button after a take (${counting}; ${acts})`);
  await p.keyboard.press('Escape'); await p.waitForTimeout(2600);
  const after = await p.evaluate(() => ({ counting: !!document.querySelector('#actions .btn.counting'), practising: document.querySelector('#lesson').classList.contains('practising'), result: !document.querySelector('#result').hidden }));
  check(!after.counting && !after.practising && after.result, `A13 Escape stops it: counting ${after.counting}, a new take ${after.practising}, result kept ${after.result}`);
  if (log.length) console.log('LOG', log.slice(0, 4));
  await b.close();
  console.log(fails ? `${fails} FAIL` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
