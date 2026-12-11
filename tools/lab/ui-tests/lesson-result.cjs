// The result card tells one story (critique usability F3, ui F10): the ring's number is the headline's number, "Clean take"
// / "No mistakes!" only when nothing was missed, wrong or out of tune, and the card fits a 375 x 667 phone above the bar.
// usage: node lesson-result.cjs [case ...]   cases: slow, detune, wrong, time, warm   (default: all)
const { launch, waitResult, readResult } = require('./lesson-lib.cjs');
const SEED = { song: 'hob-eih', 'ver.hob-eih': 'main', 'mig.main': 1, 'loop.hob-eih': false };
const CASES = {
  slow: { hash: '#/lesson/1/slow', cfg: {} },
  detune: { hash: '#/lesson/1/slow', cfg: { detune: -0.45 } },
  // a whole tone too high at pick 7 (after the low فا it reaches Slowly as a normal onset; at picks 3 and 5 the virtual
  // player's synthesized attack trips the Listener's knock gate, see WEAK_WRONG in js/analyze.js)
  wrong: { hash: '#/lesson/1/slow', cfg: { wrongAt: 6 } },
  time: { hash: '#/lesson/1/time', cfg: {} },
  warm: { hash: '#/lesson/1/slow', cfg: {}, seed: { song: 'warmups', 'ver.warmups': 'open-strings', 'loop.warmups': false } },
};
const want = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(CASES);
let fails = 0;
const check = (ok, what) => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}`); };
(async () => {
  for (const name of want) {
    const c = CASES[name];
    for (const [w, h] of [[375, 667]]) {
      const { b, p, log } = await launch({ seed: { ...SEED, ...(c.seed || {}) }, w, h });
      await p.goto(require('./lesson-lib.cjs').BASE + c.hash); await p.waitForTimeout(1200);
      await p.evaluate((x) => Object.assign(window.__vp.cfg, x), c.cfg);
      await p.click('#mainBtn');
      const got = await waitResult(p, 45);
      await p.waitForTimeout(400);
      const r = got ? await readResult(p) : null;
      await p.screenshot({ path: `${process.env.OUT || require("os").tmpdir()}/lesson-out-result-${name}-${w}.png` }).catch(() => {});
      console.log(`--- ${name} ${w}x${h}`, JSON.stringify(r));
      if (!r) { check(false, `${name}: a result appeared`); await b.close(); continue; }
      const m = /(\d+)\s*\/\s*(\d+)/.exec(r.ring) || /(\d+) of (\d+)/.exec(r.ring);
      const right = m ? +m[1] : null, of = m ? +m[2] : null;
      const cleanWords = /No mistakes|Clean take|All \d+ (notes|picks) right/.test(r.head + ' ' + r.mood + ' ' + r.sub);
      check(!(cleanWords && right != null && right < of), `${name}: no "clean" words beside a ring short of full (${r.ring} / ${r.mood} / ${r.head})`);
      check(!(r.ringFull && !cleanWords && /missed|wrong|fix|skipped/i.test(r.head + r.sub)), `${name}: no full ring beside a miss`);
      if (name === 'detune') check(/tun/i.test(r.head), `detune: the headline names tuning (${r.head})`);
      if (name === 'wrong') check(!/No mistakes/.test(r.head), `wrong: a whole tone too high is not "No mistakes" (${r.head})`);
      if (name === 'warm') { const nums = (r.head + ' ' + r.sub + ' ' + r.ring).match(/\d+/g) || []; check(right === of, `warm: ring full on a clean warm-up (${r.ring}, ${r.sub})`); }
      check(r.resultBottom <= r.footTop + 1, `${name}: card ends above the bar at ${w}x${h} (card ${r.resultBottom}, bar ${r.footTop})`);
      check(!!r.live || r.focusIn, `${name}: the result is announced (live region or focus)`);
      if (log.length) console.log('LOG', log);
      await b.close();
    }
  }
  console.log(fails ? `${fails} FAIL` : 'ALL PASS');
  process.exit(fails ? 1 : 0);
})();
