// TWO PATHS (LEARN_MODE, js/learn-mode.js, 2026-12-06): the choice on Today until he picks; Settings changes it; each path's
// Today steps; the by-ear steps open the maqam and the song in the right step, the By ear mode on (names hidden).
// usage: PWMOD=<playwright> node tools/lab/learn_mode_test.cjs <port> <shots dir>
const pw = require(process.env.PWMOD); const [port, out] = process.argv.slice(2); const base = `http://localhost:${port}/`;
(async () => {
  const b = await pw.chromium.launch(), errs = [], res = [];
  const ok = (n, c, i = '') => res.push(`${c ? 'PASS' : 'FAIL'} ${n}${i ? ' · ' + i : ''}`);
  const page = async (seed, w = 390, h = 844) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await c.addInitScript((s) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); for (const [k, v] of Object.entries(s)) localStorage.setItem('oudcoach.' + k, JSON.stringify(v)); }, seed);
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(String(e))); return { c, p };
  };
  const steps = (p) => p.evaluate(() => [...document.querySelectorAll('#homeSteps li b')].map((x) => x.textContent));
  // 1. first visit: the choice shows; picking "By ear" hides it and makes the by-ear plan
  for (const [w, h] of [[390, 844], [375, 667]]) {
    let { c, p } = await page({ song: 'hob-eih', lessonGoal: 'hob-eih' }, w, h);
    await p.goto(base + '#/'); await p.waitForTimeout(800);
    for (const answer of ['yes', '6', 'new']) {   // WELCOME_STRINGS: 6 strings
      await p.locator('#welcomeChoices [data-answer="' + answer + '"]').click();
      await p.locator('#welcomeNext').click();
    }
    ok(`${w}: first visit: the welcome asks the choice`, await p.isVisible('#welcomeChoices [data-answer=ear]'));
    await p.screenshot({ path: `${out}/${w}x${h}-today-choose.png` });
    const before = await steps(p);
    await p.click('#welcomeChoices [data-answer=ear]'); await p.click('#welcomeNext'); await p.locator('#lesson').waitFor();
    await p.goto(base + '#/'); await p.locator('#home').waitFor();
    const ear = await steps(p);
    ok(`${w}: the welcome closes once picked; no card on Today`, !(await p.isVisible('#intro')) && !(await p.$('#home #lmChoose')));
    ok(`${w}: by ear: the maqam first, then hear and find the line`, ear.some((t) => /Hear the maqam: Bayati/.test(t)) && ear.some((t) => /Find Bayati by ear/.test(t)) && ear.some((t) => /Hear line \d/.test(t)) && ear.some((t) => /Find line \d+ by ear/.test(t)), ear.join(' | '));
    ok(`${w}: by ear has no note-by-note Slowly step`, !ear.some((t) => /Play it slowly/.test(t)), before.join(' | '));
    await p.screenshot({ path: `${out}/${w}x${h}-today-by-ear.png`, fullPage: true });
    await c.close();
  }
  // 2. by notes: the maqam of the day, then the song as before
  let { c, p } = await page({ introSeen: true, song: 'hob-eih', lessonGoal: 'hob-eih', learnMode: 'notes' });
  await p.goto(base + '#/'); await p.waitForTimeout(800);
  const notes = await steps(p);
  ok('by notes: the maqam of the day, then the song steps', /Maqam of the day: Bayati/.test(notes.join('|')) && notes.some((t) => /Play it slowly|Hear the line/.test(t)), notes.join(' | '));
  await p.screenshot({ path: `${out}/390x844-today-by-notes.png`, fullPage: true });
  // 3. Settings changes it
  await p.goto(base + '#/settings'); await p.waitForTimeout(500);
  ok('Settings shows By notes chosen', await p.evaluate(() => document.querySelector('#setLearn button[data-m="notes"]').classList.contains('on')));
  await p.click('#setLearn button[data-m="ear"]'); await p.waitForTimeout(300);
  ok('Settings switches to By ear', await p.evaluate(() => JSON.parse(localStorage.getItem('oudcoach.learnMode')) === 'ear'));
  await p.screenshot({ path: `${out}/390x844-settings-learn.png` });
  await c.close();
  // 4. by ear, the steps open the right screens: the maqam's Listen, then By ear in Slowly (names hidden)
  ({ c, p } = await page({ introSeen: true, song: 'hob-eih', lessonGoal: 'hob-eih', learnMode: 'ear' }));
  await p.goto(base + '#/'); await p.waitForTimeout(800);
  const items = await p.evaluate(() => [...document.querySelectorAll('#homeSteps li b')].map((x) => x.textContent));
  await p.click('#goPath'); await p.locator('#lesson').waitFor();   // the lesson starts (step 1)
  const openStep = async (k) => {   // jump the guided lesson to step k and open it the way "Continue" does
    await p.evaluate((k) => { const s = JSON.parse(localStorage.getItem('oudcoach.guidedLesson')); s.index = k; localStorage.setItem('oudcoach.guidedLesson', JSON.stringify(s)); }, k);
    await p.goto(base + '#/daily'); await p.waitForTimeout(500); await p.click('#dailyStart'); await p.waitForTimeout(1000);
    return p.evaluate(() => [location.hash, document.querySelector('#lsTitle')?.textContent || '', document.querySelector('#lesson').classList.contains('byear')]);
  };
  const k1 = items.findIndex((t) => /Hear the maqam/.test(t)), k2 = items.findIndex((t) => /Find Bayati by ear/.test(t)), k3 = items.findIndex((t) => /Find line/.test(t));
  const s1 = await openStep(k1); ok('the maqam step opens the maqam in Listen', /#\/lesson\/1\/listen/.test(s1[0]), JSON.stringify(s1));
  const s2 = await openStep(k2); ok('the maqam by ear opens Slowly with By ear on', /#\/lesson\/1\/slow/.test(s2[0]) && s2[2], JSON.stringify(s2));
  await p.screenshot({ path: `${out}/390x844-maqam-by-ear.png` });
  const k4 = items.findIndex((t) => /^Hear line/.test(t));
  const s4 = await openStep(k4); await p.waitForTimeout(1500);
  const real = await p.evaluate(() => ({ stage: !document.querySelector('#realStage').hidden, cls: document.querySelector('#lesson').classList.contains('has-real') }));
  ok('by ear: Hear line plays the real recording', /\/listen/.test(s4[0]) && (real.stage || real.cls), JSON.stringify([s4, real]));
  await p.screenshot({ path: `${out}/390x844-hear-line-real.png` });
  ok('by ear: while hearing, the notes stay hidden', await p.evaluate(() => document.querySelector('#lesson').classList.contains('earlisten') && getComputedStyle(document.querySelector('#strip')).visibility === 'hidden'));
  const s3 = await openStep(k3); ok('the song by ear opens Slowly with By ear on', /\/slow/.test(s3[0]) && s3[2], JSON.stringify(s3));
  await p.screenshot({ path: `${out}/390x844-song-by-ear.png` });
  // EAR_HINT: the helper shows the maqam's notes, plays slower, and shows the note only when asked
  const hint = await p.evaluate(() => ({ shown: !document.querySelector('#earHint').hidden && !!document.querySelector('#earHint').offsetParent,
    k: document.querySelector('#earHintK').textContent, n: document.querySelectorAll('#earHintNotes .eh-note').length,
    hiddenFirst: !document.querySelector('#lesson').classList.contains('reveal') }));
  ok('by ear: the helper shows the maqam and its notes, the answer hidden', hint.shown && /Bayati/.test(hint.k) && hint.n >= 7 && hint.hiddenFirst, JSON.stringify(hint));
  await p.click('#earHintNotes .eh-note'); await p.click('#earSlower'); await p.waitForTimeout(300);
  await p.click('#earShow'); await p.waitForTimeout(200);
  ok('by ear: "Show this note" shows it', await p.evaluate(() => document.querySelector('#lesson').classList.contains('reveal')));
  await p.screenshot({ path: `${out}/390x844-song-by-ear-shown.png` });
  await c.close();
  // MAQAMS_ROW: the eight maqams on Today; the song's maqam is today's until learned, then the basic ones in turn
  for (const [seed, want] of [[{}, 'Bayati'], [{ maqamClean: { bayati: ['2026-12-04', '2026-12-05'] }, maqamQuiz: { bayati: [4, 5] } }, null]]) {
    ({ c, p } = await page({ introSeen: true, song: 'hob-eih', lessonGoal: 'hob-eih', learnMode: 'ear', ...seed }));
    await p.goto(base + '#/'); await p.waitForTimeout(800);
    const row = await p.evaluate(() => ({ n: document.querySelectorAll('#homeMaqams .hm-maq').length, today: document.querySelector('#homeMaqams .today')?.getAttribute('aria-label') || '',
      done: [...document.querySelectorAll('#homeMaqams .done')].map((b) => b.getAttribute('aria-label')) }));
    if (want) ok('Your maqams: eight, today is the song\'s maqam', row.n === 8 && row.today.startsWith(want), JSON.stringify(row));
    else ok('Your maqams: Bayati learned, today moves to a basic one', row.n === 8 && /Bayati, learned/.test(row.done.join()) && !row.today.startsWith('Bayati') && /^(Ajam|Nahawand|Rast)/.test(row.today), JSON.stringify(row));
    if (want) {
      await p.locator('#homeMaqams').scrollIntoViewIfNeeded(); await p.screenshot({ path: `${out}/390x844-today-maqams.png`, fullPage: true });
      await p.click('#homeMaqams .hm-maq:nth-child(2)'); await p.waitForTimeout(600);
      ok('a maqam opens its scale', await p.evaluate(() => location.hash === '#/song' && /Nahawand/.test(document.querySelector('#svVerVal').textContent)));
    }
    await c.close();
  }
  // MAQAM_QUIZ: the plan's quiz step opens the quiz; five questions; the score is kept
  ({ c, p } = await page({ introSeen: true, song: 'hob-eih', lessonGoal: 'hob-eih', learnMode: 'ear' }));
  await p.goto(base + '#/'); await p.waitForTimeout(800);
  const its = await steps(p);
  ok('both plans have the maqam quiz step', its.some((x) => /Know Bayati by ear/.test(x)), its.join(' | '));
  await p.click('#goPath'); await p.locator('#lesson').waitFor();
  await p.evaluate((k) => { const s = JSON.parse(localStorage.getItem('oudcoach.guidedLesson')); s.index = k; localStorage.setItem('oudcoach.guidedLesson', JSON.stringify(s)); }, its.findIndex((x) => /Know Bayati/.test(x)));
  await p.goto(base + '#/daily'); await p.waitForTimeout(500); await p.click('#dailyStart'); await p.waitForTimeout(800);
  ok('the quiz step opens the quiz', await p.evaluate(() => location.hash === '#/quiz' && document.querySelectorAll('#qzChoices .qz-choice').length >= 2));
  await p.screenshot({ path: `${out}/390x844-quiz.png` });
  await p.click('#qzPlay'); await p.waitForTimeout(300);
  await p.click('#qzChoices .qz-choice'); await p.waitForTimeout(200);
  const fb = await p.evaluate(() => document.querySelector('#qzFb').textContent);
  ok('an answer gets "Right" or "That was ..."', /^Right|^That was/.test(fb), fb);
  await p.screenshot({ path: `${out}/390x844-quiz-answered.png` });
  for (let k = 0; k < 5; k++) { await p.click('#qzNext'); await p.waitForTimeout(150); if (k < 4) { await p.click('#qzChoices .qz-choice'); await p.waitForTimeout(100); } }
  const end = await p.evaluate(() => [document.querySelector('#qzQ').textContent, JSON.parse(localStorage.getItem('oudcoach.maqamQuiz') || '{}').bayati]);
  ok('after five: the score, kept for the learned rule', /of 5/.test(end[0]) && Array.isArray(end[1]) && end[1].length === 1, JSON.stringify(end));
  await p.screenshot({ path: `${out}/390x844-quiz-score.png` });
  await p.click('#qzNext'); await p.waitForTimeout(800);
  ok('"Continue lesson" goes on to the next step', await p.evaluate(() => /#\/lesson\//.test(location.hash)), await p.evaluate(() => location.hash));
  await c.close();
  // NOTES_BY_EAR + PATH_PRACTICE: his path's practice on Today and at the top of Practice; by ear it plays ONE note first
  for (const mode of ['ear', 'notes']) for (const [w, h] of [[390, 844], [375, 667]]) {
    ({ c, p } = await page({ introSeen: true, modeAsked: true, song: 'hob-eih', lessonGoal: 'hob-eih', learnMode: mode }, w, h));
    await p.goto(base + '#/'); await p.waitForTimeout(800);
    const hp = await p.evaluate(() => { const b = document.querySelector('#homePathPrac'); return b && !b.hidden ? b.textContent.replace(/\s+/g, ' ').trim() : ''; });
    ok(`${mode} ${w}: Today shows the path's practice`, mode === 'ear' ? /Notes by ear · Bayati/.test(hp) : /Maqam notes · Bayati/.test(hp), hp);
    await p.goto(base + '#/practice'); await p.waitForTimeout(600);
    const top = await p.evaluate(() => { const c = document.querySelector('#practicePathCard'), d = document.querySelector('#goDaily');
      return [c && !c.hidden && c.offsetParent !== null, c && d && (c.compareDocumentPosition(d) & 4) > 0, c && c.getBoundingClientRect().top]; });
    ok(`${mode} ${w}: the same card at the top of Practice`, top[0] && top[1] && top[2] < h * 0.45, JSON.stringify(top));
    await p.screenshot({ path: `${out}/${w}x${h}-practice-${mode}.png` });
    await p.click('#practicePathCard'); await p.waitForTimeout(900);
    if (mode === 'ear') {
      const ec = await p.evaluate(() => [location.hash, document.querySelector('#ecCount').textContent, document.querySelector('#echoView .bar-title').textContent, document.querySelectorAll('#ecBeads .ec-bead').length, document.querySelector('#ecMsg').textContent, document.querySelector('#ecDrone').textContent]);
      ok(`ear ${w}: "Notes by ear" opens on the maqam's notes, ONE note first, the maqam named, the drone on`, ec[0] === '#/echo' && /Phrase 1 of 21/.test(ec[1]) && ec[2] === 'Notes by ear' && ec[3] === 1 && /From maqam Bayati/.test(ec[4]) && /on/.test(ec[5]), JSON.stringify(ec));
      await p.screenshot({ path: `${out}/${w}x${h}-notes-by-ear.png` });
      await p.click('#ecSkip'); await p.waitForTimeout(200); for (let k = 0; k < 7; k++) { await p.click('#ecSkip'); await p.waitForTimeout(80); }
      ok(`ear ${w}: after the single notes, two notes`, await p.evaluate(() => document.querySelectorAll('#ecBeads .ec-bead').length === 2));
      await p.goto(base + '#/practice'); await p.waitForTimeout(400); await p.click('#goEcho').catch(() => {}); await p.waitForTimeout(600);
      ok(`ear ${w}: the plain Call and response keeps its own title`, await p.evaluate(() => location.hash === '#/echo' && document.querySelector('#echoView .bar-title').textContent === 'Call and response' && !document.querySelector('#echoView .ec-help').hidden));
      await p.goto(base + '#/songs'); await p.waitForTimeout(500);
      ok(`ear ${w}: the exercise is not listed as a song`, !(await p.evaluate(() => /notes by ear/i.test(document.querySelector('#songsView').textContent))));
    } else {
      const ls = await p.evaluate(() => [location.hash, document.querySelector('#lesson h1, #lesson .bar b, #lesson .bar h1')?.textContent || '']);
      ok(`notes ${w}: it opens the maqam's scale in Slowly`, /#\/lesson\/1\/slow/.test(ls[0]), JSON.stringify(ls));
    }
    await c.close();
  }
  ok('no page errors', !errs.length, errs.join(' | ').slice(0, 300));
  await b.close(); console.log(res.join('\n')); console.log(res.every((r) => r.startsWith('PASS')) ? 'ALL PASS' : 'SOME FAIL');
})();
