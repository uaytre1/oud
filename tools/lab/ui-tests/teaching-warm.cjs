// Teaching builder (2026-12-12), critique teaching.md fixes 3, 4, 5 on his own warm-up take (Slowly, 2026-12-10 02:53:
// two open-string tuning picks at 1.3 and 2.9 s, then ري مي فا مي ري with his finger 1 a whole step up).
//  A: warmups 'mi-half' line 3 (the old "Fingers" line, ري مي½♭ فا مي½♭ ري): the tuning picks are not mistakes, the card
//     tells one story (notes to fix = of - right, Phrase counts each note once) and the main button is "Fix it".
//  B: warmups 'fingers' line 1 (now ري مي♮ فا مي♮ ري): his whole-step finger 1 is right; no "half-flat" message.
// usage: PWMOD=... BASE=http://127.0.0.1:8885/ node teaching-warm.cjs <warm.wav> [shots dir]   (the take stays private)
const path = require('path');
const { chromium } = require(process.env.PWMOD || 'playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8885/';
const [wav, shots] = process.argv.slice(2);
let fails = 0;
const check = (ok, what) => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}`); };
async function run(ver, line, tag) {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${path.resolve(wav)}%noloop`, '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await ctx.grantPermissions(['microphone'], { origin: BASE.replace(/\/$/, '') });
  await ctx.addInitScript(({ ver }) => {
    if (sessionStorage.getItem('__seeded')) return; sessionStorage.setItem('__seeded', '1');
    const set = (k, x) => localStorage.setItem('oudcoach.' + k, JSON.stringify(x));
    set('song', 'warmups'); set('ver.warmups', ver); set('mig.main', 1); set('loop.warmups', false); set('sayNotes', false); set('repeat', false);
    for (const k of ['introSeen', 'seenIntro', 'modeAsked']) set(k, true);
  }, { ver });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(`${BASE}#/lesson/${line}/slow`); await p.waitForTimeout(1500);
  await p.click('#mainBtn');
  const log = []; const t0 = Date.now();
  while (Date.now() - t0 < 24000) {
    await p.waitForTimeout(400);
    const m = await p.evaluate(() => (document.querySelector('#msg') || {}).textContent || '');
    if (m && log[log.length - 1] !== m) log.push(((Date.now() - t0) / 1000).toFixed(1) + 's ' + m);
    if (await p.evaluate(() => !document.querySelector('#result').hidden && document.querySelector('#result').innerText.trim().length > 0)) break;
  }
  await p.waitForTimeout(600);
  if (shots) await p.screenshot({ path: path.join(shots, `teaching-warm-${tag}.png`) });
  const out = await p.evaluate(() => {
    const r = document.querySelector('#result'), txt = (s) => (r.querySelector(s) || {}).innerText || '';
    return { shown: !r.hidden, ring: r.querySelector('.r-ring2')?.getAttribute('aria-label') || '', head: txt('.r-head'), sub: txt('.r-sub'), tip: txt('.r-tip'),
      checks: [...r.querySelectorAll('.r3')].map((e) => e.innerText.replace(/\s+/g, ' ')), rule: txt('.r-rule'),
      primary: document.querySelector('#actions .primary')?.textContent || '', actions: [...document.querySelectorAll('#actions button')].filter((x) => x.offsetParent).map((x) => x.textContent),
      mistakes: (window.__coach.practice.waitMistakes || []).map((m) => `${m.expected}<-${m.heard} @${m.t.toFixed(1)}`), t0: window.__coach.practice.audioT0 };
  });
  console.log(tag, JSON.stringify({ log, ...out }, null, 1));
  if (errs.length) { console.log('ERRORS', errs); fails++; }
  await b.close();
  return { log, ...out };
}
(async () => {
  const A = await run('mi-half', 3, 'mihalf-l3');
  check(A.shown, 'A: a result card');
  check(A.mistakes.every((m) => +m.split('@')[1] - A.t0 >= 4), `A: no mistake from the open-string tuning picks in the first 4 s (${A.mistakes.join(', ')})`);
  check(/^Fix it/.test(A.primary), `A: the main button is "Fix it" (${A.primary})`);
  const of = +((A.ring.match(/of (\d+)/) || [])[1] || 0), right = +((A.ring.match(/^(\d+)/) || [])[1] || 0);
  const toFix = +((A.head.match(/^(\d+) note/) || [])[1] || 0);
  check(toFix === of - right, `A: "${A.head}" = ${of} - ${right} (ring "${A.ring}")`);
  const ph = A.checks.find((c) => /Phrase/.test(c)), wrongN = ph ? +((ph.match(/(\d+) wrong/) || [])[1] || 0) : 0;
  const distinct = new Set(A.mistakes.map((m) => m.split('<-')[0])).size;
  check(wrongN <= distinct, `A: Phrase counts each note once (${ph || 'no Phrase row'}; ${distinct} distinct)`);
  const B = await run('fingers', 1, 'fingers-l1');
  check(B.shown, 'B: a result card');
  check(!B.log.some((l) => /half-flat/.test(l)), `B: no "half-flat" message (${B.log.filter((l) => /half/.test(l)).length})`);
  console.log(fails ? `${fails} FAIL` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
