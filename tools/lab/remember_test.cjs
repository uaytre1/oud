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
  // TOMORROW_MEMORY (.154): a clean take of line 1 on an earlier day: Today starts the song with "Yesterday's line from
  // memory" (by notes only the first note shows); by notes a "Remember line N" step follows Slowly (every other note hidden)
  for (const mode of ['notes', 'ear']) {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    await c.route('**/js/app.js', async (r) => { const x = await r.fetch(); r.fulfill({ response: x, body: (await x.text()) + '\nwindow.__showResult = showResult;\n' }); });
    await c.addInitScript((mode) => { if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s', 1);
      for (const [k, v] of Object.entries({ introSeen: true, modeAsked: true, learnMode: mode, song: 'hob-eih', lessonGoal: 'hob-eih' })) localStorage.setItem('oudcoach.' + k, JSON.stringify(v)); }, mode);
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(String(e)));
    await p.goto(base + '#/lesson/1/slow'); await p.waitForTimeout(800);
    await p.evaluate(() => window.__showResult({ stars: 3, head: 'No mistakes!', sub: '', tip: '', take: { id: 'x', audio: null }, review: { ev: [], ok: 4, off: 0, wrong: 0 } }));
    const rec = await p.evaluate(() => JSON.parse(localStorage.getItem('oudcoach.memLine')));
    // a day later, with line 1 learned (today's new line is 2)
    await p.evaluate(() => { const r = JSON.parse(localStorage.getItem('oudcoach.memLine')); r.day = '2026-01-01'; localStorage.setItem('oudcoach.memLine', JSON.stringify(r));
      const t = { score: 95, notes: 100, timing: 90, speed: 1, pass: true }; const pr = JSON.parse(localStorage.getItem('oudcoach.prog') || '{}'); pr['hob-eih/' + r.pass + '/1'] = { time: t, slow: t, heard: 1 };
      localStorage.setItem('oudcoach.prog', JSON.stringify(pr)); localStorage.removeItem('oudcoach.guidedLesson'); });
    await p.goto(base + '#/'); await p.reload(); await p.waitForTimeout(900);
    const st = await p.evaluate(() => [...document.querySelectorAll('#homeSteps li b')].map((x) => x.textContent));
    const yi = st.findIndex((x) => /Yesterday’s line from memory/.test(x));
    ok(`${mode}: a clean take records the line (${JSON.stringify(rec)}); the next day starts the song with it`, rec && rec.line === 1 && yi > 0, st.join(' | '));
    if (mode === 'notes') ok('notes: "Remember line N" follows its Slowly step', st.some((x, i) => /Remember line \d/.test(x) && /Play it slowly/.test(st[i - 1] || '')), st.join(' | '));
    await p.screenshot({ path: `${out}/390x844-today-${mode}-from-memory.png`, fullPage: true });
    const open = async (k) => { await p.goto(base + '#/'); await p.waitForTimeout(400); await p.click('#goPath'); await p.waitForTimeout(500); await p.click('#dailyStart').catch(() => {}); await p.waitForTimeout(600);
      await p.evaluate((k) => { const s = JSON.parse(localStorage.getItem('oudcoach.guidedLesson')); s.index = k; localStorage.setItem('oudcoach.guidedLesson', JSON.stringify(s)); }, k);
      await p.goto(base + '#/daily'); await p.waitForTimeout(400); await p.click('#dailyStart'); await p.waitForTimeout(900); };
    await open(yi);
    const m1 = await p.evaluate(() => ({ hash: location.hash, n: document.querySelectorAll('#strip .chip').length, mem: [...document.querySelectorAll('#strip .chip')].map((x, i) => (x.classList.contains('mem') ? i : -1)).filter((i) => i >= 0), byear: document.querySelector('#lesson').classList.contains('byear') }));
    if (mode === 'notes') ok('notes: yesterday\'s line opens in Slowly with only its first note shown', /^#\/lesson\/1\/slow/.test(m1.hash) && m1.mem.length === m1.n - 1 && !m1.mem.includes(0), JSON.stringify(m1));
    else ok('ear: yesterday\'s line opens by ear (every note hidden until found)', /^#\/lesson\/1\/slow/.test(m1.hash) && m1.byear, JSON.stringify(m1));
    await p.screenshot({ path: `${out}/390x844-${mode}-yesterday-line.png` });
    if (mode === 'notes') {
      const ri = st.findIndex((x) => /Remember line/.test(x)); await open(ri);
      const m2 = await p.evaluate(() => ({ hash: location.hash, n: document.querySelectorAll('#strip .chip').length, mem: document.querySelectorAll('#strip .chip.mem').length }));
      ok('notes: "Remember line N" hides every other note', m2.mem === Math.ceil(m2.n / 2) && /slow/.test(m2.hash), JSON.stringify(m2));
      await p.screenshot({ path: `${out}/390x844-notes-remember-step.png` });
    }
    await c.close();
  }
  ok('no page errors', !errs.length, errs.join(' | ').slice(0, 300));
  await b.close(); console.log(res.join('\n')); console.log(res.every((r) => r.startsWith('PASS')) ? 'ALL PASS' : 'SOME FAIL');
})();
