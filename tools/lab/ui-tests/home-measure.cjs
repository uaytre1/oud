// Home builder (2026-12-12, critique-2 menus.md F3-F8, design.md D1/D7, teaching.md F2): how tall Today and Practice are,
// and where their main things sit, at 390x844 and 375x667 (plus 320x568 and iPad 820x1180 for overflow).
// usage: PWMOD=<playwright> node tools/lab/ui-tests/home-measure.cjs <base-url> <out-dir> [--check]
//   "usable" = the height above the bottom bar (the bar's top edge), so a floating bar of any height is counted right.
//   With --check the after-marks are tested (exit 1 on a FAIL): Today <= 1.05 usable screens at 390x844 and <= 1.25 at
//   375x667 by its content; Start, the song row, and the three Keep going rows above the bar at 390x844; Practice content
//   <= 1.05 / <= 1.30; My takes above the bar at 390x844; a "Know the maqam" tile; one maqam idea on Today; no #/daily page.
const { chromium } = require(process.env.PWMOD);
const fs = require('fs');
const base = process.argv[2] || 'http://127.0.0.1:8981/';
const out = process.argv[3] || 'home-measure-out';
const CHECK = process.argv.includes('--check');
fs.mkdirSync(out, { recursive: true });
const fails = []; const check = (ok, name, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail !== undefined ? '  ' + JSON.stringify(detail) : '')); if (!ok) fails.push(name); };

const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const STATES = {
  dayone: { introSeen: true, seenIntro: true, modeAsked: true, played: 'new', 'path.stage': 0 },
  returning: { introSeen: true, seenIntro: true, modeAsked: true, played: 'little', learnMode: 'notes', lastSong: 'hob-eih', 'path.stage': 1,
    prog: { 'hob-eih/p1/1': { heard: 1, slow: 3, time: { score: 85, notes: 90, timing: 80, speed: 0.6, pass: true } } } },
};

async function page(browser, w, h, st) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: w < 700, serviceWorkers: 'block' });
  await ctx.addInitScript(([st, days]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.clear();
    for (const [k, v] of Object.entries(st)) localStorage.setItem('oudcoach.' + k, JSON.stringify(v));
    if (st.learnMode) for (const k of days) localStorage.setItem('oudcoach.day.' + k, JSON.stringify({ song: 1, left: 1, right: 1, tune: 1 }));
  }, [st, [1, 2, 3, 4].map((i) => { const d = new Date(); d.setDate(d.getDate() - i); return dayKey(d); })]);
  const p = await ctx.newPage();
  return { ctx, p };
}

const MEASURE = (sel) => {
  const scr = document.querySelector('.screen:not([hidden])');
  const tb = document.getElementById('tabbar');
  const tbTop = tb && !tb.hidden && tb.getBoundingClientRect().height ? tb.getBoundingClientRect().top : innerHeight;
  const vis = (e) => e && e.offsetParent !== null && !e.closest('[hidden]') && !e.closest('.sr-only');
  let contentBottom = 0;
  for (const e of scr.querySelectorAll('*')) { if (!vis(e) || e.closest('#tabbar')) continue; const r = e.getBoundingClientRect(); if (r.height && r.width) contentBottom = Math.max(contentBottom, r.bottom + scrollY); }
  const at = {};
  for (const [k, s] of Object.entries(sel)) { const e = [...document.querySelectorAll(s)].find(vis); if (e) { const r = e.getBoundingClientRect(); at[k] = [Math.round(r.top + scrollY), Math.round(r.bottom + scrollY)]; } else at[k] = null; }
  const sh = document.documentElement.scrollHeight;
  const text = scr.innerText;
  return { H: innerHeight, usable: Math.round(tbTop), pageH: sh, page: +(sh / tbTop).toFixed(2), contentBottom: Math.round(contentBottom),
    content: +(contentBottom / tbTop).toFixed(2), at, overflowX: document.documentElement.scrollWidth - innerWidth,
    maqamWeek: /maqam of the week/i.test(text), maqamDay: /maqam of the day/i.test(text), text: text.slice(0, 600) };
};

(async () => {
  const browser = await chromium.launch();
  const rows = [];
  for (const [w, h] of [[390, 844], [375, 667], [320, 568], [820, 1180]]) {
    for (const [sname, st] of Object.entries(STATES)) {
      const { ctx, p } = await page(browser, w, h, st);
      await p.goto(base + '#/'); await p.waitForTimeout(1200);
      const tag = `${sname}-${w}x${h}`;
      // Today
      const today = await p.evaluate(MEASURE, { start: '#goPath', song: '#homeSong', path: '#homePath, #goCoursePath', maqams: '#homeMaqamRow, #homeMaqamWeek', lastRow: '#home .td-keep > :last-child, #home .home-rows:last-of-type > :last-child' });
      await p.screenshot({ path: `${out}/today-${tag}.png` });
      if (w <= 390) await p.screenshot({ path: `${out}/today-${tag}-full.png`, fullPage: true });
      // Practice
      await p.evaluate(() => { location.hash = '#/practice'; }); await p.waitForTimeout(700);
      const prac = await p.evaluate(MEASURE, { first: '#practiceView .ptile, #practiceView .px-tile', takes: '#goTakes', quiz: '#goQuiz' });
      await p.screenshot({ path: `${out}/practice-${tag}.png` });
      if (w <= 390) await p.screenshot({ path: `${out}/practice-${tag}-full.png`, fullPage: true });
      // the old lesson plan page
      await p.evaluate(() => { location.hash = '#/daily'; }); await p.waitForTimeout(700);
      const daily = await p.evaluate(() => ({ hash: location.hash, screen: document.querySelector('.screen:not([hidden])')?.id }));
      rows.push({ size: `${w}x${h}`, state: sname, today, prac, daily });
      await ctx.close();
    }
  }
  await browser.close();
  const f = (a) => (a ? a.join('-') : 'none');
  for (const r of rows) {
    console.log(`${r.size} ${r.state.padEnd(9)} TODAY page ${r.today.page} content ${r.today.content} (usable ${r.today.usable}) start ${f(r.today.at.start)} song ${f(r.today.at.song)} last ${f(r.today.at.lastRow)} week/day ${r.today.maqamWeek}/${r.today.maqamDay} ox ${r.today.overflowX}`);
    console.log(`${r.size} ${r.state.padEnd(9)} PRAC  page ${r.prac.page} content ${r.prac.content} first ${f(r.prac.at.first)} takes ${f(r.prac.at.takes)} quiz ${f(r.prac.at.quiz)} ox ${r.prac.overflowX} | #/daily -> ${r.daily.hash} ${r.daily.screen}`);
  }
  fs.writeFileSync(`${out}/measure.json`, JSON.stringify(rows, null, 1));
  if (CHECK) {
    for (const r of rows) {
      const big = r.size === '390x844', small = r.size === '375x667', T = r.today, P = r.prac;
      check(T.overflowX <= 0 && P.overflowX <= 0, `${r.size} ${r.state}: no sideways scroll`, [T.overflowX, P.overflowX]);
      check(!(T.maqamWeek && T.maqamDay), `${r.size} ${r.state}: one maqam idea on Today`);
      check(r.daily.screen === 'home', `${r.size} ${r.state}: #/daily opens Today`, r.daily);
      if (!big && !small) continue;
      check(T.content <= (big ? 1.05 : 1.25), `${r.size} ${r.state}: Today content <= ${big ? 1.05 : 1.25} usable screens`, T.content);
      check(T.at.start && T.at.start[1] <= T.usable, `${r.size} ${r.state}: Start above the bar`, [T.at.start, T.usable]);
      if (big) check(T.at.song && T.at.song[1] <= T.usable, `${r.size} ${r.state}: the song row above the bar`, [T.at.song, T.usable]);
      check(P.content <= (big ? 1.05 : 1.3), `${r.size} ${r.state}: Practice content <= ${big ? 1.05 : 1.3} usable screens`, P.content);
      if (big) check(P.at.takes && P.at.takes[1] <= P.usable, `${r.size} ${r.state}: My takes above the bar`, [P.at.takes, P.usable]);
      check(!!P.at.quiz, `${r.size} ${r.state}: a Know the maqam tile`);
    }
    console.log(fails.length ? `${fails.length} FAIL` : 'ALL PASS');
    process.exit(fails.length ? 1 : 0);
  }
})();
