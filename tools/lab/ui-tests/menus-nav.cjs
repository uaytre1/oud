// Menus and navigation (menus builder, 2026-12-12; Support review critique-2 menus.md F1, F2, F9, F10, F11, F12):
// real taps in Chromium at 390x844 (and Settings height at 375x667). Run against the build before and after:
//   PWMOD=<playwright> node tools/lab/ui-tests/menus-nav.cjs <base url> <out dir> [before|after]
// Prints one line per check (PASS / FAIL / info) and the taps of the 8 common tasks; writes screenshots to <out dir>.
// "after" also checks the tool wiring with a button the other builders will draw (data-tool="tuner" / "quiz"), added
// here by the test because the lesson bar and the Practice tiles are not the menus builder's markup.
const { chromium } = require(process.env.PWMOD || 'playwright');
const [BASE, OUT = '.', MODE = 'after'] = process.argv.slice(2);
const fs = require('fs'); fs.mkdirSync(OUT, { recursive: true });
const ST = { introSeen: true, seenIntro: true, modeAsked: true, learnMode: 'notes', lastSong: 'hob-eih', song: 'hob-eih' };
const results = [];
const say = (ok, what, detail = '') => { results.push({ ok, what, detail }); console.log((ok === null ? 'info' : ok ? 'PASS' : 'FAIL').padEnd(5), what, detail); };

(async () => {
  const browser = await chromium.launch();
  const mk = async (vp = { width: 390, height: 844 }) => {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await ctx.addInitScript((st) => { try { if (sessionStorage.getItem('seeded')) return; } catch (_) { return; } sessionStorage.setItem('seeded', 1); for (const [k, v] of Object.entries(st)) localStorage.setItem('oudcoach.' + k, JSON.stringify(v)); }, ST);
    const page = await ctx.newPage(); page.setDefaultTimeout(4000);
    page.on('pageerror', (e) => say(false, 'page error', e.message));
    return { ctx, page };
  };
  const { page } = await mk();
  const hash = () => page.evaluate(() => location.hash || '#/');
  const screen = () => page.evaluate(() => document.querySelector('.screen:not([hidden])')?.id);
  const hlen = () => page.evaluate(() => history.length);
  let taps = 0;
  const tap = async (sel) => { taps++; await page.locator(sel).first().click(); await page.waitForTimeout(450); };
  const open = async (h) => { await page.goto(BASE + h, { waitUntil: 'load' }); await page.waitForTimeout(900); };
  const fresh = async (h = '#/') => { await page.goto('about:blank'); await open(h); };

  // seed one learned line of حب إيه so the Songs list has a Continue pill (a returning player, mid-song)
  await open('#/songs'); await page.locator('#homeSongs .song-card').first().click(); await page.waitForTimeout(500);
  await page.evaluate(() => {
    const id = JSON.parse(localStorage.getItem('oudcoach.song')), p = JSON.parse(localStorage.getItem('oudcoach.pass.' + id));
    const prog = { [`${id}/${p}/1`]: { heard: 1, slow: 1, time: { pass: true, score: 90, notes: 90, timing: 80, speed: 1 } } };
    localStorage.setItem('oudcoach.prog', JSON.stringify(prog)); localStorage.setItem('oudcoach.lastSong', JSON.stringify(id));
  });

  // F1: Songs -> song -> Practice line -> Back -> Back should be on Songs
  await fresh('#/'); await tap('#tabbar [data-tab="songs"]'); await tap('#homeSongs .song-card'); await tap('#svContinue');
  const inLesson = await screen();
  await tap('#lesson [data-back]'); const a1 = await screen();
  await tap('#songView [data-back]'); const a2 = await hash();
  say(inLesson === 'lesson' && a1 === 'songView' && a2 === '#/songs', 'F1 lesson Back, song Back -> Songs', `lesson=${inLesson} back1=${a1} back2=${a2}`);

  // F10: five tab taps add no history; tapping a tab returns to its scroll
  await fresh('#/'); const h0 = await hlen();
  for (const t of ['songs', 'practice', 'home', 'songs', 'practice']) await tap(`#tabbar [data-tab="${t}"]`);
  const h1 = await hlen();
  say(h1 - h0 === 0, 'F10 five tab taps add 0 history entries', `added ${h1 - h0}`);
  const maxY = await page.evaluate(() => { window.scrollTo(0, 1e5); return window.scrollY; });
  await page.waitForTimeout(150);
  await tap('#tabbar [data-tab="songs"]'); await tap('#tabbar [data-tab="practice"]');
  const backY = await page.evaluate(() => window.scrollY);
  say(maxY < 20 ? null : Math.abs(backY - maxY) <= 10, 'F10 Practice scroll kept across tabs' + (maxY < 20 ? ' (not measured: Practice does not scroll at this size)' : ''), `left at ${maxY}, back at ${backY}`);
  await page.evaluate((y) => window.scrollTo(0, y), maxY); await page.waitForTimeout(150);
  await tap('#goTone'); await tap('#toneView [data-back]');
  const backY2 = await page.evaluate(() => window.scrollY);
  say(maxY < 20 ? ((await screen()) === 'practiceView' ? null : false) : Math.abs(backY2 - maxY) <= 10 && (await screen()) === 'practiceView', 'F10 Practice scroll kept after Clean tone and Back' + (maxY < 20 ? ' (scroll not measured; back on Practice checked)' : ''), `left at ${maxY}, back at ${backY2}`);

  // F12: cold links, Back goes to the parent screen
  for (const [h, sel, want] of [['#/song', '#songView [data-back]', '#/songs'], ['#/echo', '#echoView [data-back]', '#/practice'], ['#/quiz', '#quizView [data-back]', '#/practice'], ['#/settings', '#settingsView [data-back]', 'TAB'], ['#/lesson/2/slow', '#lesson [data-back]', '#/song']]) {
    await fresh(h); await page.locator(sel).first().click(); await page.waitForTimeout(500);
    const tab = await page.evaluate(() => JSON.parse(localStorage.getItem('oudcoach.tab') || '"home"'));
    const w = want === 'TAB' ? (tab === 'home' ? '#/' : '#/' + tab) : want;   // Settings: back to the tab ⚙ was on
    const got = await hash(); say(got === w, `F12 cold ${h} -> Back`, `-> ${got} (want ${w})`);
  }

  // F2: one Settings. Count the switches that exist twice in the DOM, the "Settings" titles, and what the song sheet holds
  // (2026-12-12 SONG_R2: the song page's menu is its ⋯ button #svMoreBtn -> the #svMore sheet; the lesson bar's
  // [data-gear] still opens the #settings sheet. Both must hold only song things.)
  const songSheet = (id) => page.evaluate((id) => ({ title: document.querySelector(`#${id} .sheet-head b`).textContent,
    rows: [...document.querySelectorAll(`#${id} .label, #${id} .sg-label, #${id} .sg-row b`)].filter((x) => !x.closest('[hidden]')).map((x) => x.textContent),
    dupes: ['Main notes only', 'Repeat until right', 'How to read the notes'].filter((t) => [...document.querySelectorAll(`#${id} b, #${id} button`)].some((x) => !x.closest('[hidden]') && x.textContent.trim() === t)) }), id);
  await fresh('#/song'); await page.locator('#svMoreBtn').click(); await page.waitForTimeout(400);
  const sheet = await songSheet('svMore');
  await page.screenshot({ path: `${OUT}/${MODE}-song-options-390x844.png` });
  say(sheet.title !== 'Settings' && sheet.dupes.length === 0, 'F2 the song ⋯ sheet holds only song things', JSON.stringify(sheet));
  await fresh('#/lesson/1/slow'); await page.locator('#lesson [data-gear]').click(); await page.waitForTimeout(400);
  const sheet2 = await songSheet('settings');
  say(sheet2.title !== 'Settings' && sheet2.dupes.length === 0, 'F2 the lesson gear sheet holds only song things', JSON.stringify(sheet2));

  // Settings page height (usable screens = page height / window height) at both phones
  for (const vp of [{ width: 390, height: 844 }, { width: 375, height: 667 }]) {
    const { ctx, page: p2 } = await mk(vp); await p2.goto(BASE + '#/settings', { waitUntil: 'load' }); await p2.waitForTimeout(900);
    const r = await p2.evaluate(() => ({ h: document.documentElement.scrollHeight, vh: innerHeight, adv: !!document.querySelector('#setAdvanced'), path: !!document.querySelector('#setPath'), prof: !!document.querySelector('.set-prof') }));
    await p2.screenshot({ path: `${OUT}/${MODE}-settings-${vp.width}x${vp.height}.png`, fullPage: true });
    say(null, `Settings ${vp.width}x${vp.height}`, `${(r.h / r.vh).toFixed(2)} screens; Advanced group ${r.adv}; learning path row ${r.path}; profile card ${r.prof}`);
    await ctx.close();
  }

  // F9: Start today's lesson -> the tune step: tab bar hidden, ✕ and a step title; ✕ goes back to Today with no extra entry.
  // (2026-12-12 home builder: on day one step 1 is "How to sit and hold", a sheet over Today; the tuner is step 2. The
  // helper closes that sheet and taps Continue, so the check still lands on the tune step.)
  const toTune = async () => { await tap('#goPath');
    if (await page.locator('#howtoSheet').isVisible()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); await tap('#goPath'); } };
  await fresh('#/'); const g0 = await hlen(); await toTune();
  const g = await page.evaluate(() => { const b = document.querySelector('#tunerView [data-back]'); return { hash: location.hash, tabbar: document.getElementById('tabbar').hidden, back: b && getComputedStyle(b).visibility, mark: b && b.textContent, title: document.querySelector('#tunerView .bar-title').textContent }; });
  await page.screenshot({ path: `${OUT}/${MODE}-guided-tune-step.png` });
  say(g.tabbar && g.back === 'visible' && g.mark === '✕', 'F9 guided tune step: no tab bar, ✕ to end', JSON.stringify(g));
  try { await page.locator('#tunerView [data-back]').click(); } catch (_) { say(false, 'F9 no way to leave the guided tune step', 'Back hidden'); await page.evaluate(() => setTimeout(() => history.back(), 10)).catch(() => {}); }
  await page.waitForTimeout(900);
  try { const g1 = await hlen(), at = await page.evaluate(() => location.href);
    say(at.endsWith('#/'), 'F9 ✕ ends the lesson on Today', `${at.replace(BASE, '')}, history +${g1 - g0}`);
  } catch (e) { say(false, 'F9 leaving the guided step', 'left the app: ' + e.message.split('\n')[0]); }

  // F9: step 2 (after "Continue lesson" on the tuner) is a lesson or quiz step with ✕; ✕ goes back to Today in one tap
  if (MODE === 'after') {
    await fresh('#/'); await toTune(); await tap('#tuSkip');   /* TUNER_CALM: Skip tuning (was #tuneGuideNext) */ await page.waitForTimeout(600);
    const s2 = await page.evaluate(() => { const sc = document.querySelector('.screen:not([hidden])'), b = sc.querySelector('[data-back]'); return { screen: sc.id, hash: location.hash, mark: b && b.textContent, tabbar: document.getElementById('tabbar').hidden }; });
    await page.screenshot({ path: `${OUT}/${MODE}-guided-step2.png` });
    await page.locator('.screen:not([hidden]) [data-back]').click(); await page.waitForTimeout(700);
    const s3 = await page.evaluate(() => ({ hash: location.hash || '#/', go: document.querySelector('#goPath').textContent }));
    say(s2.mark === '✕' && s2.tabbar && s3.hash === '#/', 'F9 step 2 has ✕ and ends on Today', JSON.stringify({ s2, s3 }));
  }

  // Tune as a tool: cold #/tuner has Back and no tab bar
  await fresh('#/tuner');
  const t = await page.evaluate(() => ({ tabbar: document.getElementById('tabbar').hidden, back: getComputedStyle(document.querySelector('#tunerView [data-back]')).visibility }));
  say(MODE === 'before' ? null : t.tabbar && t.back === 'visible', 'Tune is a tool: Back shown, no tab bar', JSON.stringify(t));

  // ---- the 8 common tasks: taps from opening the app (returning, mid-song)
  const tasks = [];
  const task = async (name, fn) => { taps = 0; let note = ''; try { note = (await fn()) || ''; } catch (e) { note = 'failed: ' + e.message.split('\n')[0]; taps = NaN; } tasks.push({ name, taps, note }); console.log('task', name.padEnd(42), taps, note); };
  await task('1 Start today’s lesson', async () => { await fresh('#/'); await tap('#goPath'); return await hash(); });
  await task('2 Continue my song at the next line', async () => { await fresh('#/'); await tap('#tabbar [data-tab="songs"]'); await tap('.sc-continue'); await tap('#mainBtn'); return await hash(); });
  await task('3 Tune before playing', async () => { await fresh('#/'); await tap('#tabbar [data-tab="tuner"]'); await tap('#tuStart'); return await hash(); });
  await task('4 Tune mid-lesson (no Tune button in the lesson bar)', async () => {
    await fresh('#/'); await tap('#tabbar [data-tab="songs"]'); await tap('.sc-continue'); const at = await hash(); taps = 0;
    for (let k = 0; k < 4 && (await screen()) !== 'songsView'; k++) await tap('.screen:not([hidden]) [data-back]');
    await tap('#tabbar [data-tab="tuner"]'); await tap('#tuStart'); const n = taps; taps = 0;
    if (await page.locator('#tunerView [data-back]').isVisible()) await tap('#tunerView [data-back]'); else await tap('#tabbar [data-tab="songs"]');
    if ((await screen()) === 'songsView') await tap('.sc-continue');
    const ret = taps; taps = n; return `there ${n}, back to ${at}: ${ret} more (-> ${await hash()})`;
  });
  if (MODE === 'after') await task('4b Tune mid-lesson with a data-tool Tune button in the bar', async () => {
    await fresh('#/'); await tap('#tabbar [data-tab="songs"]'); await tap('.sc-continue'); const at = await hash(); taps = 0;
    await page.evaluate(() => { const b = document.createElement('button'); b.dataset.tool = 'tuner'; b.id = 'testTune'; b.textContent = 'Tune'; document.querySelector('#lesson .bar').append(b); });
    await tap('#testTune'); await tap('#tuStart'); const n = taps; taps = 0;
    await tap('#tunerView [data-back]'); const back = await hash(); const ret = taps; taps = n;
    return `there ${n}, Back ${ret} tap -> ${back} (was ${at})`;
  });
  await task('5 Hear the song I am learning', async () => { await fresh('#/'); await tap('#tabbar [data-tab="songs"]'); await tap('#homeSongs .song-card'); await tap('#svPlay, #songCompareSlot button'); return await hash(); });
  await task('6 Right-hand warm-up', async () => { await fresh('#/'); await tap('#tabbar [data-tab="practice"]'); await tap('#goRisha'); await tap('#paceView .btn.primary'); return await hash(); });
  await task('7 Hear my last take (to the sheet)', async () => { await fresh('#/'); await tap('#tabbar [data-tab="practice"]'); const y = await page.evaluate(() => { const r = document.querySelector('#goTakes').getBoundingClientRect(); return Math.max(0, Math.round(r.bottom - (innerHeight - 90))); }); await tap('#goTakes'); return `My takes ${y} px below the fold`; });
  await task('8 Take the maqam quiz on purpose', async () => {
    if (MODE === 'before') return 'no door (only as a lesson step)';
    await fresh('#/'); await tap('#tabbar [data-tab="practice"]');
    await page.evaluate(() => { const b = document.createElement('button'); b.dataset.tool = 'quiz'; b.id = 'testQuiz'; b.textContent = 'Know the maqam'; document.querySelector('#practiceTiles').prepend(b); });
    await tap('#testQuiz'); const s = await screen(); await page.locator('#quizView [data-back]').click(); await page.waitForTimeout(400);
    return `${s}; Back -> ${await hash()}`;
  });
  if (MODE === 'before') tasks.find((x) => x.name.startsWith('8')).taps = '—';
  fs.writeFileSync(`${OUT}/${MODE}-results.json`, JSON.stringify({ results, tasks }, null, 1));
  await browser.close();
  const fails = results.filter((r) => r.ok === false).length;
  console.log(`${MODE}: ${results.filter((r) => r.ok).length} pass, ${fails} fail`);
})();
