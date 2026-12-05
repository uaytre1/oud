// REMEMBER_IT (.153): on the by-notes path, each clean Slowly take of a line hides a quarter more of its notes, the first
// note last, until the line is played from memory; a note played right shows itself; "Show the notes" peeks for one take;
// nothing hides on the by-ear path or outside Slowly. A clean take is simulated with showResult (exposed by a route on
// js/app.js for this test only), so no microphone is needed.
// usage: PWMOD=<playwright> node tools/lab/remember_test.cjs <port> <shots dir>
const pw = require(process.env.PWMOD); const [port, out] = process.argv.slice(2); const base = `http://localhost:${port}/`;
(async () => {
  const b = await pw.chromium.launch(); const res = [], errs = [];
  const ok = (n, c, i = '') => res.push(`${c ? 'PASS' : 'FAIL'} ${n}${i ? ' · ' + i : ''}`);
  for (const [w, h] of [[390, 844], [375, 667]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await c.route('**/js/app.js', async (r) => { const x = await r.fetch(); r.fulfill({ response: x, body: (await x.text()) + '\nwindow.__showResult = showResult;\n' }); });
    await c.addInitScript(() => { if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s', 1);
      for (const [k, v] of Object.entries({ introSeen: true, modeAsked: true, learnMode: 'notes', song: 'hob-eih', lessonGoal: 'hob-eih' })) localStorage.setItem('oudcoach.' + k, JSON.stringify(v)); });
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(String(e)));
    const clean = () => p.evaluate(() => window.__showResult({ stars: 3, head: 'No mistakes!', sub: 'All right', tip: '', take: { id: 'x', audio: null }, review: { ev: [], ok: 4, off: 0, wrong: 0 } }));
    const look = () => p.evaluate(() => ({ n: document.querySelectorAll('#strip .chip').length, mem: [...document.querySelectorAll('#strip .chip')].map((x, i) => (x.classList.contains('mem') ? i : -1)).filter((i) => i >= 0),
      line: document.querySelector('#memLine').hidden ? '' : document.querySelector('#memLine span').textContent, memory: document.querySelector('#lesson').classList.contains('memory'),
      memnow: document.querySelector('#lesson').classList.contains('memnow'), rmem: document.querySelector('#result .r-mem')?.textContent || '' }));
    await p.goto(base + '#/lesson/1/slow'); await p.waitForTimeout(900);
    const a0 = await look();
    ok(`${w}: before any clean take nothing is hidden`, a0.n > 3 && !a0.mem.length && !a0.line, JSON.stringify(a0));
    await clean(); await p.waitForTimeout(300);
    const a1r = await look();
    ok(`${w}: a clean take says how many next time`, /Next time: \d+ of \d+ notes from memory\./.test(a1r.rmem), a1r.rmem);
    await p.screenshot({ path: `${out}/${w}x${h}-remember-result.png` });
    await p.goto(base + '#/lesson/1/listen'); await p.waitForTimeout(400); await p.goto(base + '#/lesson/1/slow'); await p.waitForTimeout(800);
    const a1 = await look(), q = Math.ceil(a1.n / 4);
    ok(`${w}: next time a quarter is hidden, the first note kept`, a1.mem.length === q && !a1.mem.includes(0) && /From memory: \d+ of \d+/.test(a1.line), JSON.stringify(a1));
    await p.screenshot({ path: `${out}/${w}x${h}-remember-1.png` });
    for (let k = 0; k < 4; k++) { await clean(); await p.waitForTimeout(150); }
    await p.goto(base + '#/lesson/1/listen'); await p.waitForTimeout(400); await p.goto(base + '#/lesson/1/slow'); await p.waitForTimeout(800);
    const a2 = await look();
    ok(`${w}: after more clean takes the whole line is from memory, the big note hidden too`, a2.mem.length === a2.n && /All from memory/.test(a2.line) && a2.memnow, JSON.stringify(a2));
    await p.screenshot({ path: `${out}/${w}x${h}-remember-all.png` });
    await p.click('#memPeek'); await p.waitForTimeout(200);
    const a3 = await look();
    ok(`${w}: "Show the notes" shows them for this take`, !a3.mem.length && /shown for this take/.test(a3.line) && !a3.memnow, JSON.stringify(a3));
    await p.click('#memPeek'); await p.waitForTimeout(200);
    ok(`${w}: "Hide them" hides them again`, (await look()).mem.length === a2.n);
    // a note played right shows itself (the strip's ok class, as Slowly marks it)
    const shows = await p.evaluate(() => { const c = document.querySelector('#strip .chip.mem'); c.classList.add('ok'); return getComputedStyle(c.querySelector('.ar')).visibility; });
    ok(`${w}: a note played right shows itself`, shows === 'visible', shows);
    // Listen shows every note; the by-ear path never uses it
    await p.goto(base + '#/lesson/1/listen'); await p.waitForTimeout(700);
    ok(`${w}: Listen shows every note`, !(await look()).mem.length);
    await p.evaluate(() => localStorage.setItem('oudcoach.learnMode', '"ear"')); await p.goto(base + '#/lesson/1/slow'); await p.reload(); await p.waitForTimeout(900);
    const e = await look();
    ok(`${w}: by ear: no memory hiding (By ear hides in its own way)`, !e.mem.length && !e.line, JSON.stringify(e));
    await c.close();
  }
  ok('no page errors', !errs.length, errs.join(' | ').slice(0, 300));
  await b.close(); console.log(res.join('\n')); console.log(res.every((r) => r.startsWith('PASS')) ? 'ALL PASS' : 'SOME FAIL');
})();
