// STEP_HINTS (.152): in Notes by ear (and Call and response) each miss adds one hint about the first note not yet right:
// up or down, then how far, then the string; the notes themselves after the fourth try. The notes he "plays" are fed to
// the coach straight (window.__coach), so no microphone is needed. Also: no toast over Today after the welcome choice.
// usage: PWMOD=<playwright> node tools/lab/hints_test.cjs <port> <shots dir>
const pw = require(process.env.PWMOD); const [port, out] = process.argv.slice(2); const base = `http://localhost:${port}/`;
(async () => {
  const b = await pw.chromium.launch(); const res = [], errs = [];
  const ok = (n, c, i = '') => res.push(`${c ? 'PASS' : 'FAIL'} ${n}${i ? ' · ' + i : ''}`);
  for (const [w, h] of [[390, 844], [375, 667]]) {
    let c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await c.addInitScript(() => { if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s', 1); localStorage.setItem('oudcoach.song', '"hob-eih"'); localStorage.setItem('oudcoach.lessonGoal', '"hob-eih"'); });
    let p = await c.newPage(); p.on('pageerror', (e) => errs.push(String(e)));
    // the welcome choice: no toast left over Today
    await p.goto(base + '#/'); await p.waitForTimeout(800); for (const answer of ['yes', '6', 'new', 'ear']) {   // WELCOME_STRINGS
      await p.locator('#welcomeChoices [data-answer="' + answer + '"]').click();
      await p.locator('#welcomeNext').click();
    }
    await p.locator('#lesson').waitFor(); await p.goto(base + '#/'); await p.locator('#home').waitFor(); await p.waitForTimeout(400);
    const t = await p.evaluate(() => { const x = document.querySelector('#toast'); return x && !x.hidden ? x.textContent : ''; });   // #toast is fixed: offsetParent is always null, so read hidden
    ok(`${w}: no toast over Today after the welcome choice`, !/By ear: hear it/.test(t), t);
    await p.screenshot({ path: `${out}/${w}x${h}-today-after-choice.png` });
    // Notes by ear, Bayati
    await p.click('#homePathPrac'); await p.waitForTimeout(900);
    const miss = (k, notes) => p.evaluate(([k, notes]) => {
      const e = __coach.coach.echo; e.clear(); if (e.k !== k) { e.k = k; e.reset(); }
      e.state = 'respond'; e.quietUntil = -1; e.j = 0; e.played = []; e.marks = [];
      for (const m of notes) e.heard({ midi: m, t: 1e9 });
      e.clear(); e.judge(); e.clear(); e.draw();
      const hb = document.querySelector('#ecHint');
      return { hint: hb.hidden ? '' : hb.textContent, reveal: e.reveal, beads: [...document.querySelectorAll('#ecBeads .ec-bead')].map((x) => x.textContent), want: e.P().map((n) => [n.ar, n.midi, n.string]) };
    }, [k, notes]);
    // phrase 2: one note (pal[2], above the home note); he plays a note far above it four times
    const want = await p.evaluate(() => __coach.coach.echo.phrases[1][0].midi);
    const h1 = await miss(1, [want + 7]), h2 = await miss(1, [want + 7]), h3 = await miss(1, [want + 7]), h4 = await miss(1, [want + 7]);
    ok(`${w}: miss 1: up or down from the home note`, /^Hint: the note is (higher|lower) than the home note\.$/.test(h1.hint) && !h1.reveal, JSON.stringify(h1));
    ok(`${w}: miss 2: how far`, /^Hint: the note is (a small step|one step|two steps|a big jump) (above|below) the home note\.$/.test(h2.hint), h2.hint);
    ok(`${w}: miss 3: the string`, /on string \d/.test(h3.hint) && !h3.reveal, h3.hint);
    await p.screenshot({ path: `${out}/${w}x${h}-after-4-misses.png` });
    ok(`${w}: miss 4: the note shown`, h4.reveal && h4.beads[0] === h4.want[0][0], JSON.stringify([h4.reveal, h4.beads, h4.want]));
    // phrase 1 is the home note itself
    const h0 = await miss(0, [want + 7]);
    ok(`${w}: the home note: says it is the drone's note`, /home note itself/.test(h0.hint), h0.hint);
    // a two-note phrase (home note, then pal[1]): the first right, the second wrong: the hint is from the note before it
    const two = await p.evaluate(() => __coach.coach.echo.phrases.findIndex((P) => P.length === 2));
    const P2 = await p.evaluate((k) => __coach.coach.echo.phrases[k].map((n) => n.midi), two);
    const h5 = await miss(two, [P2[0], P2[1] + 7]);
    ok(`${w}: two notes, the second wrong: "the second note ... than the note before it"`, /^Hint: the second note is (higher|lower) than the note before it\.$/.test(h5.hint), h5.hint);
    // a new phrase starts without the old hint
    await p.evaluate(() => { const e = __coach.coach.echo; e.clear(); e.k = 3; e.reset(); e.draw(); });
    ok(`${w}: a new phrase starts with no hint`, await p.evaluate(() => document.querySelector('#ecHint').hidden));
    await c.close();
  }
  ok('no page errors', !errs.length, errs.join(' | ').slice(0, 300));
  await b.close(); console.log(res.join('\n')); console.log(res.every((r) => r.startsWith('PASS')) ? 'ALL PASS' : 'SOME FAIL');
})();
