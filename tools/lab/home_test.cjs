// Home (HOME_CLEAN, 2026-12-06): the lesson card in its three states (first, mid, finished), the Keep going song row
// (an exercise open last falls back to the goal song) and the learning path row. usage: PWMOD=<playwright> node tools/lab/home_test.cjs <port> <shots dir>
const pw = require(process.env.PWMOD); const [port, out] = process.argv.slice(2); const base = `http://localhost:${port}/`;
(async () => { const b = await pw.chromium.launch(), errs = [], res = [];
  const ok = (n, c, i = '') => res.push(`${c ? 'PASS' : 'FAIL'} ${n}${i ? ' · ' + i : ''}`);
  const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const mk = async (seed) => { const ctx = await b.newContext({ viewport: { width: 375, height: 667 }, deviceScaleFactor: 2 });
    await ctx.addInitScript((s) => { for (const [k, v] of Object.entries(s)) localStorage.setItem('oudcoach.' + k, JSON.stringify(v)); }, seed);
    const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(String(e))); await p.goto(base + '#/'); await p.waitForTimeout(900); return { ctx, p }; };
  // 1. an exercise open last: the row names the goal song and opens it
  let { ctx, p } = await mk({ introSeen: true, song: 'warmups' });
  const t1 = await p.evaluate(() => [document.querySelector('#homeSongName').textContent, document.querySelector('#homeSongSub').textContent, document.querySelector('#homeSong .home-prog').hidden]);
  ok('exercise open: row names a song, no bar', t1[0] && t1[1] === 'Open the song and its lines' && t1[2], JSON.stringify(t1));
  await p.click('#homeSong'); await p.waitForTimeout(500);
  const t1b = await p.evaluate(() => [location.hash, document.querySelector('#songView h1, #songView .song-title, #songView bdi')?.textContent || '']);
  ok('tap opens the song page', t1b[0] === '#/song', JSON.stringify(t1b)); await ctx.close();
  // 2. lesson finished today
  ({ ctx, p } = await mk({ introSeen: true, song: 'hob-eih', guidedLesson: { date: day(), index: 4, items: [{ title: 'a' }, { title: 'b' }, { title: 'c' }, { title: 'd' }] } }));
  const t2 = await p.evaluate(() => [document.querySelector('#homeLessonProgress').textContent, document.querySelector('#goPath').textContent, document.querySelectorAll('#homeDots i.done').length, document.querySelector('#homeLessonThen').textContent]);
  ok('finished: says so, four green dots, quiet button', t2[0] === 'Lesson complete' && t2[2] === 4 && /Look at/.test(t2[1]), JSON.stringify(t2));
  await p.screenshot({ path: `${out}/375x667-home-finished.png` }); await ctx.close();
  // 3. mid lesson
  ({ ctx, p } = await mk({ introSeen: true, song: 'hob-eih', guidedLesson: { date: day(), index: 1, items: [{ title: 'Tune' }, { title: 'Warm up' }, { title: 'Line 1' }] } }));
  const t3 = await p.evaluate(() => [document.querySelector('#homeLessonProgress').textContent, document.querySelector('#homeLessonThen').textContent, document.querySelector('#goPath').textContent, [...document.querySelectorAll('#homeDots i')].map((i) => i.className).join(',')]);
  ok('mid lesson: step 2 of 3, then line 1, continue', t3[0] === 'Step 2 of 3' && t3[1] === 'Then: Line 1' && /Continue/.test(t3[2]) && t3[3] === 'done,on,', JSON.stringify(t3));
  await p.screenshot({ path: `${out}/375x667-home-mid.png` }); await ctx.close();
  // 4. the path row opens the path
  ({ ctx, p } = await mk({ introSeen: true, 'path.stage': 2 }));
  const t4 = await p.evaluate(() => document.querySelector('#homePathSub').textContent); ok('path row shows stage 3 of 8', /^Stage 3 of 8/.test(t4), t4);
  // PATH_IN_TODAY (.158): the row is the path's next step itself and opens it (a guide, a lesson, the tuner ...), not the map
  await p.click('#goCoursePath'); await p.waitForTimeout(500); ok('path row opens its next step', await p.evaluate(() => location.hash !== '#/' || !document.querySelector('#howtoSheet').hidden), await p.evaluate(() => location.hash)); await ctx.close();
  ok('no page errors', !errs.length, errs.join(' | ').slice(0, 300));
  await b.close(); console.log(res.join('\n')); })();
