// Shell fix builder (2026-12-13 fix round; review-2026-12-13.md U3, U5, U6, U7, U11, F3): the flows the UX and
// functionality critics walked, with their "Check" lines as PASS / FAIL. Chromium at 390x844 (touch), fake mic.
// Based on the UX critic's walk.cjs (Support review folder, work-ux).
// usage: PWMOD=<playwright> node tools/lab/ui-tests/shellfix-flows.cjs <base-url> <shots-dir> [only: u3,u5,...]
const { chromium } = require(process.env.PWMOD || 'playwright');
const fs = require('fs');
const [BASE = 'http://127.0.0.1:8992/', OUT = 'shellfix-flows-out', ONLY = ''] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
let fails = 0;
const check = (ok, what, d) => { console.log((ok ? 'PASS ' : 'FAIL ') + what + (d !== undefined ? '  ' + JSON.stringify(d) : '')); if (!ok) fails++; };
const RET = { introSeen: true, seenIntro: true, modeAsked: true, learnMode: 'notes', lastSong: 'hob-eih', song: 'hob-eih' };
async function page(b, st, w = 390, h = 844) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, serviceWorkers: 'block' });
  await ctx.grantPermissions(['microphone'], { origin: BASE.replace(/\/$/, '') });
  await ctx.addInitScript((st) => { if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s', 1); localStorage.clear(); if (st) for (const [k, v] of Object.entries(st)) localStorage.setItem('oudcoach.' + k, JSON.stringify(v)); }, st);
  const p = await ctx.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message));
  return p;
}
const tapText = (p, t) => p.locator(':is(button,summary,a,[role=button]):visible', { hasText: t }).first().click({ timeout: 4000 });
const run = (k) => !ONLY || ONLY.split(',').includes(k);
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  if (run('u3')) {   // first open: the sit-and-hold guide with its forward button in view
    for (const [w, h] of [[390, 844], [320, 568]]) {
      const p = await page(b, null, w, h);
      await p.goto(BASE); await p.waitForTimeout(1500);
      for (const t of ['Yes, I', '6 strings', 'just starting', 'By notes']) await tapText(p, t).catch(() => {});
      await p.waitForTimeout(500);
      await p.click('#welcomeNext').catch(() => {}); await p.waitForTimeout(2000);
      const m = await p.evaluate(() => {
        const sh = document.querySelector('#howtoSheet'); if (!sh || sh.hidden) return null;
        const btn = [...sh.querySelectorAll('button')].filter((x) => /Next/.test(x.innerText)).pop(); const r = btn && btn.getBoundingClientRect();
        const vis = (e) => { const q = e.getBoundingClientRect(); return q.bottom > 0 && q.top < innerHeight; };
        const words = sh.querySelector('.sheet-box').innerText.split(/\s+/).filter(Boolean).length;
        return { title: document.querySelector('#howtoTitle').textContent, btn: btn && btn.innerText, btnBottom: r && Math.round(r.bottom), inView: !!(r && r.bottom <= innerHeight && vis(btn)), words };
      });
      await p.screenshot({ path: `${OUT}/u3-guide-${w}.png` });
      check(m && m.inView, `U3 ${w}x${h}: the next-step button in view without scrolling`, m);
      check(m && m.words <= 140, `U3 ${w}x${h}: visible words <= 140`, m && m.words);
      check(m && m.title === 'How to sit and hold', `U3 ${w}x${h}: one title, as Today calls it`, m && m.title);
      if (w === 390) { await tapText(p, 'sitting right'); await p.waitForTimeout(1500); check(await p.evaluate(() => location.hash) === '#/tuner', 'U3 the button goes on to tune', await p.evaluate(() => location.hash)); }
      await p.context().close();
    }
  }
  if (run('u5')) {   // Back from a lesson opened on Today goes to Today; from the song page, to the song page
    const p = await page(b, RET);
    await p.goto(BASE); await p.waitForTimeout(1300);
    await p.click('#homeSongGo'); await p.waitForTimeout(1200);
    const at = await p.evaluate(() => location.hash);
    await p.click('#lesson [data-back]'); await p.waitForTimeout(1200);
    const back = await p.evaluate(() => ({ hash: location.hash, screen: [...document.querySelectorAll('.screen')].find((s) => !s.hidden).id }));
    check(/^#\/lesson\//.test(at) && back.screen === 'home', 'U5 Today -> Line 1 › -> Back is on Today in one tap', { at, back });
    await p.evaluate(() => { location.hash = '#/songs'; }); await p.waitForTimeout(900);
    await p.evaluate(() => { location.hash = '#/song'; }); await p.waitForTimeout(900);
    await p.click('#svContinue'); await p.waitForTimeout(1200);
    await p.click('#lesson [data-back]'); await p.waitForTimeout(1200);
    const back2 = await p.evaluate(() => location.hash);
    check(back2 === '#/song', 'U5 Songs -> song -> Practice line 1 -> Back is the song page', back2);
    check(!p.errs.length, 'U5 no page errors', p.errs);
    await p.context().close();
  }
  if (run('u6')) {   // the maqam row (an exercise) does not take his song's "Line N ›" from Today
    const p = await page(b, RET);
    await p.goto(BASE); await p.waitForTimeout(1300);
    const before = await p.evaluate(() => { const g = document.querySelector('#homeSongGo'); return { hidden: g.hidden, t: g.textContent, sub: document.querySelector('#homeSongSub').textContent }; });
    await p.click('#homeMaqamRow'); await p.waitForTimeout(1200);
    const opened = await p.evaluate(() => location.hash);
    await p.goBack(); await p.waitForTimeout(1200);
    const after = await p.evaluate(() => { const g = document.querySelector('#homeSongGo'); return { hash: location.hash, hidden: g.hidden, t: g.textContent, sub: document.querySelector('#homeSongSub').textContent, name: document.querySelector('#homeSongName').textContent }; });
    await p.screenshot({ path: `${OUT}/u6-today-after-maqam.png` });
    check(!before.hidden && !after.hidden && after.t === before.t, 'U6 after opening the maqam row, Today still offers the line', { before, opened, after });
    await p.click('#homeSongGo'); await p.waitForTimeout(1200);
    const sng = await p.evaluate(() => ({ hash: location.hash, title: document.querySelector('#lsTitle') ? document.querySelector('#lsTitle').textContent : '' }));
    check(/^#\/lesson\/1\//.test(sng.hash), 'U6 the pill opens his song\'s line', sng);
    check(!p.errs.length, 'U6 no page errors', p.errs);
    await p.context().close();
  }
  if (run('u7') && process.env.SIX_WAV) {   // Tune as a tool: six strings in tune -> one tap to the next line (SIX_WAV: six open strings in tune, private test audio)
    const b2 = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${process.env.SIX_WAV}%noloop`, '--autoplay-policy=no-user-gesture-required'] });
    const p = await page(b2, RET);
    await p.goto(BASE + '#/tuner');
    let lab = '', t0 = Date.now();
    while (Date.now() - t0 < 70000) { lab = await p.evaluate(() => document.querySelector('#tuStart').textContent); if (/Play line|Check the octaves/.test(lab)) break; await p.waitForTimeout(500); }
    await p.screenshot({ path: `${OUT}/u7-tuner-done.png` });
    const oct = await p.evaluate(() => !document.querySelector('#tuOct').hidden);
    check(/^Play line 1 ›$/.test(lab), 'U7 all strings in tune: the brass button plays on', { lab, octaveLinkShown: oct, s: Math.round((Date.now() - t0) / 1000) });
    if (/Play line/.test(lab)) { await p.click('#tuStart'); await p.waitForTimeout(1500); const h = await p.evaluate(() => location.hash); check(h === '#/lesson/1/slow', 'U7 one tap -> the next line, Slowly', h); }
    check(!p.errs.length, 'U7 no page errors', p.errs);
    await b2.close();
  }
  if (run('f3') && process.env.UPFILE) {   // a reading that ends while he is on Songs shows the song there (UPFILE: a short private WAV)
    const p = await page(b, RET);
    await p.goto(BASE + '#/songs'); await p.waitForTimeout(1000);
    await p.evaluate(() => { location.hash = '#/upload'; }); await p.waitForTimeout(1200);
    await p.setInputFiles('#upFile', process.env.UPFILE); await p.waitForTimeout(2500);
    await p.evaluate(() => [...document.querySelectorAll('[data-back]')].find((x) => x.offsetParent).click()); await p.waitForTimeout(800);
    const at = await p.evaluate(() => location.hash);
    let toast = '', t0 = Date.now();
    while (Date.now() - t0 < 150000) { toast = await p.evaluate(() => { const e = document.querySelector('#toast'); return e && !e.hidden ? e.textContent : ''; }); if (/ready in Songs/.test(toast)) break; await p.waitForTimeout(500); }
    await p.waitForTimeout(300);
    const mine = await p.evaluate(() => [...document.querySelectorAll('#songsView .sl-mrow')].filter((x) => x.getClientRects().length).map((x) => x.textContent.replace(/\s+/g, ' ').trim().slice(0, 40)));
    await p.screenshot({ path: `${OUT}/f3-songs-after-reading.png` });
    check(at === '#/songs' && /ready in Songs/.test(toast) && mine.length >= 1, 'F3 the finished song is listed on Songs without leaving it', { at, toast, mine, s: Math.round((Date.now() - t0) / 1000) });
    check(!p.errs.length, 'F3 no page errors', p.errs);
    await p.context().close();
  }
  if (run('u4')) {   // one version list: the song's ⋯ sheet and the lesson's sheet list the same versions in the same order
    const p = await page(b, RET);
    await p.goto(BASE + '#/song'); await p.waitForTimeout(1200);
    await p.click('#svMoreBtn'); await p.waitForTimeout(500);
    const list = (sel) => p.evaluate((s) => [...document.querySelectorAll(s)].map((x) => x.querySelector('b').textContent.trim() + (x.classList.contains('on') ? '*' : '')).join(' | ') + ' / ' + (document.querySelector(s.split(' ')[0] + ' .more-vers summary') || { textContent: '' }).textContent, sel);
    const a = await list('#svMore .ver-row');
    const rows = await p.evaluate(() => [...document.querySelectorAll('#svMore .sg-row b')].map((x) => x.textContent).join(' | '));
    await p.goto(BASE + '#/lesson/1/slow'); await p.waitForTimeout(1200);
    await p.click('#lesson [data-gear]'); await p.waitForTimeout(500);
    const c = await list('#settings .ver-row'), title = await p.evaluate(() => document.querySelector('#settingsTitle').textContent);
    check(a === c && a.length > 10, 'U4 both sheets list the same versions in the same order', { song: a, lesson: c });
    check(title === 'Version and recording' && !/main notes only|repeat until right/i.test(rows), 'U4 one name per sheet; no row names a switch the sheet lacks', { title, rows });
    await p.context().close();
  }
  if (run('v15')) {   // My takes with nothing yet: one line, one way on
    const p = await page(b, RET);
    await p.goto(BASE + '#/practice'); await p.waitForTimeout(1000);
    await p.click('#goTakes'); await p.waitForTimeout(600);
    const m = await p.evaluate(() => ({ lines: [...document.querySelectorAll('#takesSheet .sheet-scroll > *')].filter((x) => x.getClientRects().length && !x.matches('button, details')).map((x) => x.innerText.trim()).filter(Boolean) }));
    await p.click('#takesStart'); await p.waitForTimeout(1200);
    const h = await p.evaluate(() => location.hash);
    check(m.lines.length === 1 && /^#\/lesson\/1\/slow$/.test(h), 'V15 empty My takes: one line and "Practice a line ›" opens line 1 Slowly', { ...m, h });
    await p.context().close();
  }
  if (run('a7') && process.env.UPFILE) {   // the reading is a progressbar + a status line; at the end focus goes to the result
    const p = await page(b, RET);
    await p.goto(BASE + '#/upload'); await p.waitForTimeout(1200);
    await p.setInputFiles('#upFile', process.env.UPFILE); await p.waitForTimeout(2000);
    const work = await p.evaluate(() => { const bar = document.querySelector('#upBody [role=progressbar]'), st = document.querySelector('#upBody [role=status]'); const c = [...document.querySelectorAll('#upBody button')].find((x) => /Cancel/.test(x.textContent)); if (c) c.focus(); return { bar: !!bar && bar.getAttribute('aria-valuetext'), status: st && st.textContent }; });
    let t0 = Date.now(), done = false; while (Date.now() - t0 < 150000) { done = await p.evaluate(() => !!document.querySelector('#upBody .up-ready')); if (done) break; await p.waitForTimeout(500); }
    await p.waitForTimeout(400);
    const end = await p.evaluate(() => { const e = document.activeElement; return e === document.body ? 'BODY' : e.tagName + ':' + e.textContent.trim().slice(0, 30); });
    check(!!work.bar && !!work.status && /Your song is ready/.test(end), 'A7 a progressbar and a status while reading; focus on the result at the end', { ...work, end });
    await p.context().close();
  }
  console.log(fails ? `FAILS ${fails}` : 'ALL PASS');
  await b.close();
})();
