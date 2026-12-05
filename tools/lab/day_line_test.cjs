// DAY_LINE (.155, the design: "At the end: one line on what he did"): today's small log (a clean line, by ear, from memory,
// in time; Notes by ear phrases and hints; the maqam quiz) shown under Today's title: "So far today: ..." while the lesson
// is open, "Today: ..." once it is finished; a new day starts it again. Takes are simulated (showResult through a
// test-only route; Notes by ear through window.__coach), so no microphone is needed.
// usage: PWMOD=<playwright> node tools/lab/day_line_test.cjs <port> <shots dir>
const pw = require(process.env.PWMOD); const [port, out] = process.argv.slice(2); const base = `http://localhost:${port}/`;
(async () => {
  const b = await pw.chromium.launch(); const res = [], errs = [];
  const ok = (n, c, i = '') => res.push(`${c ? 'PASS' : 'FAIL'} ${n}${i ? ' · ' + i : ''}`);
  const day = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  for (const [w, h] of [[390, 844], [375, 667]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await c.route('**/js/app.js', async (r) => { const x = await r.fetch(); r.fulfill({ response: x, body: (await x.text()) + '\nwindow.__showResult = showResult;\n' }); });
    await c.addInitScript(() => { if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s', 1);
      for (const [k, v] of Object.entries({ introSeen: true, modeAsked: true, learnMode: 'notes', song: 'hob-eih', lessonGoal: 'hob-eih' })) localStorage.setItem('oudcoach.' + k, JSON.stringify(v)); });
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(String(e)));
    const line = () => p.evaluate(() => { const x = document.querySelector('#homeDayLine'); return x.hidden ? '' : x.textContent; });
    await p.goto(base + '#/'); await p.waitForTimeout(800);
    ok(`${w}: nothing done today: no line`, (await line()) === '');
    // a clean Slowly take of line 1
    await p.goto(base + '#/lesson/1/slow'); await p.waitForTimeout(800);
    await p.evaluate(() => window.__showResult({ stars: 3, head: 'No mistakes!', sub: '', tip: '', take: { id: 'x', audio: null }, review: { ev: [], ok: 4, off: 0, wrong: 0 } }));
    await p.goto(base + '#/'); await p.waitForTimeout(600);
    const l1 = await line();
    ok(`${w}: a clean line: "So far today: played line 1 clean."`, l1 === 'So far today: played line 1 clean.', l1);
    // Notes by ear: one phrase found, then a miss with a hint
    await p.goto(base + '#/practice'); await p.waitForTimeout(500);
    await p.evaluate(() => localStorage.setItem('oudcoach.learnMode', '"ear"')); await p.goto(base + '#/practice'); await p.reload(); await p.waitForTimeout(700);
    await p.click('#practicePathCard'); await p.waitForTimeout(900);
    await p.evaluate(() => { const e = __coach.coach.echo; e.clear(); e.k = 0; e.reset(); e.state = 'respond'; e.quietUntil = -1;
      e.heard({ midi: e.P()[0].midi, t: 1e9 }); e.clear(); e.judge(); e.clear();
      e.k = 1; e.reset(); e.state = 'respond'; e.quietUntil = -1; e.heard({ midi: e.P()[0].midi + 7, t: 1e9 }); e.clear(); e.judge(); e.clear(); });
    await p.goto(base + '#/'); await p.waitForTimeout(600);
    const l2 = await line();
    ok(`${w}: Notes by ear adds the phrase and the hint`, /1 phrase of Bayati by ear/.test(l2) && /1 hint/.test(l2) && /played line 1 clean/.test(l2), l2);
    // the quiz score (seeded into today's log as the quiz writes it) and the finished lesson
    await p.evaluate((d) => { const x = JSON.parse(localStorage.getItem('oudcoach.dayLog')); x.quiz.bayati = 4; localStorage.setItem('oudcoach.dayLog', JSON.stringify(x));
      localStorage.setItem('oudcoach.guidedLesson', JSON.stringify({ date: d, index: 3, items: [{ title: 'a' }, { title: 'b' }, { title: 'c' }] })); }, day());
    await p.reload(); await p.waitForTimeout(800);
    const l3 = await line();
    ok(`${w}: the finished lesson: "Today: ..." with the quiz`, /^Today: played line 1 clean · 1 phrase of Bayati by ear · 1 hint · Bayati quiz 4 of 5\.$/.test(l3), l3);
    await p.screenshot({ path: `${out}/${w}x${h}-today-day-line.png` });
    // a new day starts again
    await p.evaluate(() => { const x = JSON.parse(localStorage.getItem('oudcoach.dayLog')); x.day = '2026-01-01'; localStorage.setItem('oudcoach.dayLog', JSON.stringify(x)); });
    await p.reload(); await p.waitForTimeout(700);
    ok(`${w}: a new day starts with no line`, (await line()) === '');
    await c.close();
  }
  ok('no page errors', !errs.length, errs.join(' | ').slice(0, 300));
  await b.close(); console.log(res.join('\n')); console.log(res.every((r) => r.startsWith('PASS')) ? 'ALL PASS' : 'SOME FAIL');
})();
