// Shell fix builder (2026-12-13 fix round; review A11, A12, R8, R9, R10, R12): at 320x568 (and 390x844) nothing the
// critics found cut is cut, a long song name keeps the main action on the first screen, and the small targets are 44 px.
// usage: PWMOD=<playwright> node tools/lab/ui-tests/shellfix-responsive.cjs <base-url>
const { chromium } = require(process.env.PWMOD || 'playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8992/';
let fails = 0;
const check = (ok, what, d) => { console.log((ok ? 'PASS ' : 'FAIL ') + what + (d !== undefined ? '  ' + JSON.stringify(d) : '')); if (!ok) fails++; };
const LONG = 'أغنية طويلة جدا من تسجيلي على العود اليوم';   // 40 characters, as the responsive critic seeded
const song = { id: 'long-name', title: LONG, titleEn: '', artist: '', part: 'Whole recording', mine: true, maqam: 'Bayati on Re', made: '2026-12-02',
  versions: [{ id: 'upload', name: 'My oud notes', about: 'test', source: 'test', media: null,
    passes: [{ id: 'p1', title: 'Whole recording', end: 7, levels: null, notes: [[0, 're', 1], [0.6, 'mi', 1], [1.2, 'fa', 1], [1.8, 'sol', 1], [3.0, 'sol', 2], [3.6, 'fa', 2], [4.2, 'mi', 2]] }] }] };
const CUT = () => [...document.querySelectorAll('.screen:not([hidden]) :is(.px-tile small, .sl-sub, #svHeroMaq, .sg-meta)')].filter((e) => e.getClientRects().length)
  .filter((e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1).map((e) => e.textContent.trim().slice(0, 24));
(async () => {
  const b = await chromium.launch();
  for (const [w, h] of [[320, 568], [390, 844]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, serviceWorkers: 'block' });
    await ctx.addInitScript((s) => { for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true'); localStorage.setItem('oudcoach.learnMode', '"notes"'); localStorage.setItem('oudcoach.testSong', JSON.stringify(s)); }, song);
    const p = await ctx.newPage();
    await p.goto(BASE + '#/practice'); await p.waitForTimeout(1200);
    const prac = await p.evaluate(CUT);
    check(!prac.length, `A11/R8 ${w}: Practice tile lines not cut`, prac);
    await p.evaluate(() => { location.hash = '#/songs'; }); await p.waitForTimeout(900);
    const songs = await p.evaluate(CUT);
    if (w < 360) check(!songs.length, `A11 ${w}: Songs list lines not cut (one line with … from 360 px up, rows one height)`, songs);
    await p.evaluate(() => { location.hash = '#/'; }); await p.waitForTimeout(500);
    await p.evaluate(async () => { const m = await import('./js/library.js'); const s = m.SONGS.find((x) => x.id === 'long-name'); window.__coach && 0; return !!s; });
    // open the seeded long-named song through the app (Songs row)
    await p.evaluate(() => { location.hash = '#/songs'; }); await p.waitForTimeout(700);
    const opened = await p.evaluate((t) => { const r = [...document.querySelectorAll('#songsView button')].find((x) => x.textContent.includes(t.slice(0, 10))); if (r) r.click(); return !!r; }, LONG);
    await p.waitForTimeout(1000);
    const sp = await p.evaluate(() => { const c = document.querySelector('#svContinue'), r = c.getBoundingClientRect(), t = document.querySelector('#svHeroT'); return { hash: location.hash, bottom: Math.round(r.bottom), titleH: Math.round(t.getBoundingClientRect().height) }; });
    check(opened && sp.bottom <= h - 8, `R9 ${w}: with a 40-character name Practice line 1 ends on the first screen`, sp);
    const seek = await p.evaluate(() => { const s = document.querySelector('#svSeek'); if (!s || !s.getClientRects().length) return null; const r = s.getBoundingClientRect(); return { h: Math.round(r.height), text: s.getAttribute('aria-valuetext') }; });
    const loop = await p.evaluate(() => { const s = document.querySelector('#svLoop'); if (!s || !s.getClientRects().length) return null; const r = s.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; });
    if (seek) check(seek.h >= 44 && /\d:\d\d of \d:\d\d/.test(seek.text || ''), `A12/R10 ${w}: seek bar 44 px, says the time`, seek);
    if (loop) check(loop[0] >= 44 && loop[1] >= 44, `R10 ${w}: loop button 44 px`, loop);
    // a built-in song has the player: check its seek bar too
    await p.evaluate(() => { location.hash = '#/songs'; }); await p.waitForTimeout(600);
    await p.evaluate(() => { const r = [...document.querySelectorAll('#songsView button')].find((x) => x.textContent.includes('حب إيه')); if (r) r.click(); }); await p.waitForTimeout(1000);
    const seek2 = await p.evaluate(() => { const s = document.querySelector('#svSeek'); const r = s.getBoundingClientRect(), l = document.querySelector('#svLoop').getBoundingClientRect(); return { h: Math.round(r.height), text: s.getAttribute('aria-valuetext'), loop: [Math.round(l.width), Math.round(l.height)] }; });
    check(seek2.h >= 44 && /\d:\d\d of \d:\d\d/.test(seek2.text || '') && seek2.loop[0] >= 44 && seek2.loop[1] >= 44, `A12/R10 ${w}: حب إيه seek bar 44 px with the time, loop 44 px`, seek2);
    const meta = await p.evaluate(() => { const e = document.querySelector('#svHeroMaq'); return { cut: e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1, text: e.textContent }; });
    check(!meta.cut, `A11 ${w}: the song's meta line not cut`, meta);
    // R10 the how-to sheet's source links
    await p.evaluate(() => { location.hash = '#/settings'; }); await p.waitForTimeout(800);
    await p.click('#setHowto'); await p.waitForTimeout(400);
    await p.click('#howtoBody .ht-row'); await p.waitForTimeout(400);
    const src = await p.evaluate(() => [...document.querySelectorAll('#howtoBody .ht-src a')].map((a) => { const r = a.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }));
    check(src.length && src.every(([x, y]) => x >= 24 && y >= 24), `R10 ${w}: how-to source links at least 24x24`, src.slice(0, 3));
    const tsa = await p.evaluate(() => getComputedStyle(document.documentElement).webkitTextSizeAdjust || getComputedStyle(document.documentElement).textSizeAdjust);
    check(/100%/.test(String(tsa)), `R12 ${w}: text-size-adjust 100%`, tsa);
    await ctx.close();
  }
  console.log(fails ? `FAILS ${fails}` : 'ALL PASS');
  await b.close(); process.exit(fails ? 1 : 0);
})();
