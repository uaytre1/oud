// Home builder (2026-12-12): the taps on the new Today and Practice work end to end, no page errors.
// usage: PWMOD=<playwright> node tools/lab/ui-tests/home-flows.cjs <base-url>
//  1. day one (stage 1): Today's plan comes from the path (tune, open strings, risha 1 per beat, a short "Hear your song"; no
//     In time step, no half-flat maqam step); Start opens the tuner; Continue lesson opens open strings Slowly; lesson Back
//     returns to Today (#/daily merged) with "Continue today's lesson"; the risha step opens the trainer with a lesson bar.
//  2. All steps opens in place; the song picker changes the song the lesson ends with.
//  3. returning: the song row's "Line 2 ›" pill opens line 2's lesson; the Maqams row opens the maqam's scale page.
//  4. Practice: "Know the maqam" opens the quiz on today's maqam; Back returns to Practice; My takes opens its sheet.
const { chromium } = require(process.env.PWMOD);
const base = process.argv[2] || 'http://127.0.0.1:8981/';
const fails = []; const check = (ok, name, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail !== undefined ? '  ' + JSON.stringify(detail) : '')); if (!ok) fails.push(name); };
const seed = (st) => async (ctx) => ctx.addInitScript((st) => {
  if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.clear();
  for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true');
  for (const [k, v] of Object.entries(st)) localStorage.setItem('oudcoach.' + k, JSON.stringify(v));
}, st);
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const errors = [];
  const open = async (st) => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', hasTouch: true }); await seed(st)(ctx);
    const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(e.message)); await p.goto(base + '#/'); await p.waitForTimeout(1000); return { ctx, p }; };
  const steps = (p) => p.evaluate(() => [...document.querySelectorAll('#homeSteps li b')].map((x) => x.textContent));

  // 1. day one
  { const { ctx, p } = await open({ played: 'new', 'path.stage': 0, learnMode: 'notes' });
    const s = await steps(p);
    check(s[0] === 'Tune your oud' && s.includes('Open strings') && s.includes('Risha: 1 per beat'), 'day one: the plan is the path stage 1', s);
    check(!s.some((t) => /in time/i.test(t)) && !s.some((t) => /scale|maqam/i.test(t)), 'day one: no In time step and no maqam step', s);
    check(s.at(-1) === 'Hear your song', 'day one: the song is a short Hear step', s.at(-1));
    await p.click('#goPath'); await p.waitForTimeout(600);
    check(p.url().endsWith('#/tuner'), 'Start opens the tuner (step 1)', p.url());
    await p.click('#tuneGuideNext'); await p.waitForTimeout(800);
    check(/#\/lesson\/1\/slow$/.test(p.url()), 'Continue lesson opens Open strings, Slowly', p.url());
    await p.click('#lesson [data-back]'); await p.waitForTimeout(800);
    check(p.url().endsWith('#/') && await p.isVisible('#home'), 'lesson Back returns to Today', p.url());
    check(/Continue/.test(await p.textContent('#goPath')), 'Today then says Continue today’s lesson', await p.textContent('#goPath'));
    // jump to the risha step (index of "Risha: 1 per beat")
    await p.evaluate(() => { const g = JSON.parse(localStorage.getItem('oudcoach.guidedLesson')); g.index = g.items.findIndex((x) => x.mode === 'pace'); localStorage.setItem('oudcoach.guidedLesson', JSON.stringify(g)); });
    await p.click('#goPath'); await p.waitForTimeout(800);
    check(p.url().endsWith('#/pace') && await p.isVisible('#paceGuide'), 'the risha step opens the trainer with the lesson bar', [p.url(), await p.isVisible('#paceGuide').catch(() => false)]);
    await p.click('#paceGuideNext'); await p.waitForTimeout(800);
    check(/#\/lesson\/1\/listen$/.test(p.url()), 'Continue lesson from the trainer opens Hear your song', p.url());
    await ctx.close(); }

  // 2 + 3. returning
  { const { ctx, p } = await open({ played: 'little', 'path.stage': 1, learnMode: 'notes', lastSong: 'hob-eih', song: 'hob-eih',
      prog: { 'hob-eih/p1/1': { heard: 1, slow: 3, time: { score: 85, notes: 90, timing: 80, speed: 0.6, pass: true } } } });
    check(await p.isHidden('#homeSteps'), 'the step list starts closed');
    await p.click('#homeAllSteps'); await p.waitForTimeout(200);
    check(await p.isVisible('#homeSteps') && (await steps(p)).length > 3, 'All steps opens the list in place', (await steps(p)).length);
    const opts = await p.$$eval('#homeGoal option', (o) => o.map((x) => x.value));
    const other = opts.find((v) => v !== 'hob-eih');
    await p.selectOption('#homeGoal', other); await p.waitForTimeout(300);
    check(await p.evaluate(() => JSON.parse(localStorage.getItem('oudcoach.lessonGoal'))) === other, 'the picker sets the song the lesson ends with', other);
    await p.selectOption('#homeGoal', 'hob-eih'); await p.waitForTimeout(300);
    check((await p.textContent('#homeSongGo')).trim() === 'Line 2 ›', 'the song row offers Line 2', await p.textContent('#homeSongGo'));
    await p.click('#homeSongGo'); await p.waitForTimeout(800);
    check(/#\/lesson\/2\/(slow|listen)$/.test(p.url()), 'Line 2 › opens line 2', p.url());
    await p.goto(base + '#/'); await p.waitForTimeout(800);
    const maq = await p.textContent('#homeMaqamT');
    await p.click('#homeMaqamRow'); await p.waitForTimeout(800);
    check(p.url().endsWith('#/song'), 'the Maqams row opens the scale page', [maq, p.url()]);
    // 4. Practice
    await p.goto(base + '#/practice'); await p.waitForTimeout(700);
    await p.click('#goQuiz'); await p.waitForTimeout(700);
    check(p.url().endsWith('#/quiz') && await p.isVisible('#qzPlay'), 'Know the maqam opens the quiz', p.url());
    await p.click('#quizView [data-back]'); await p.waitForTimeout(700);
    check(p.url().endsWith('#/practice'), 'Back from the quiz returns to Practice', p.url());
    await p.click('#goTakes'); await p.waitForTimeout(700);
    check(await p.evaluate(() => [...document.querySelectorAll('.sheet')].some((s) => !s.hidden)), 'My takes opens its sheet');
    await ctx.close(); }
  check(errors.length === 0, 'no page errors', errors);
  await b.close();
  console.log(fails.length ? `${fails.length} FAIL` : 'ALL PASS'); process.exit(fails.length ? 1 : 0);
})();
