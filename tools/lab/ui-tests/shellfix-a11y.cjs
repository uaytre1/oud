// Shell fix builder (2026-12-13 fix round; review-2026-12-13.md A2, A3, A4, A5). Short accessibility checks at 390x844 in
// Chromium, from the accessibility critic's interact.cjs / audit.cjs:
//   A2  sheets trap Tab: of 25 Tab presses after opening a sheet, how many leave it (want 0 on the three sheets);
//   A3  each route has exactly one h1, document.title changes per route, focus lands on the h1 after a push (not BODY),
//       and a <main> landmark exists;
//   A4  Arabic text elements without lang="ar" per route (want 0), and the spoken name of a half-flat note;
//   A5  visible buttons drawn selected (.on / .sel / ...) with no aria-pressed / -current / -selected / -checked (want none).
// usage: PWMOD=<playwright> node tools/lab/ui-tests/shellfix-a11y.cjs <base-url> <out.json>
const { chromium } = require(process.env.PWMOD || 'playwright');
const fs = require('fs');
const [BASE = 'http://127.0.0.1:8992/', OUT = ''] = process.argv.slice(2);
const seed = () => { for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true'); localStorage.setItem('oudcoach.learnMode', '"notes"'); };
const focusSheet = () => { const e = document.activeElement; return { el: !e || e === document.body ? 'BODY' : (e.id ? '#' + e.id : e.tagName.toLowerCase()), sheet: e && e.closest('.sheet') ? e.closest('.sheet').id : null }; };
const R = {}; let fails = 0;
const check = (ok, what, d) => { console.log((ok ? 'PASS ' : 'FAIL ') + what + (d !== undefined ? '  ' + JSON.stringify(d) : '')); if (!ok) fails++; };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  await ctx.grantPermissions(['microphone'], { origin: BASE.replace(/\/$/, '') });
  await ctx.addInitScript(seed);
  const p = await ctx.newPage();
  // A2
  R.sheets = [];
  for (const [route, opener, sheet] of [['#/song', '#svMoreBtn', '#svMore'], ['#/lesson/1/slow', '#lesson [data-gear]', '#settings'], ['#/practice', '#goTakes', '#takesSheet']]) {
    await p.goto(BASE + route); await p.waitForTimeout(1100);
    const ok = await p.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; e.focus(); return document.activeElement === e; }, opener);
    if (!ok) { R.sheets.push({ sheet, err: 'opener' }); check(false, 'A2 opener ' + opener); continue; }
    await p.keyboard.press('Enter'); await p.waitForTimeout(500);
    let out = 0; for (let i = 0; i < 25; i++) { await p.keyboard.press('Tab'); const f = await p.evaluate(focusSheet); if (f.sheet !== sheet.slice(1)) out++; }
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    const back = await p.evaluate(focusSheet), inertLeft = await p.evaluate(() => document.querySelectorAll('[inert]').length);
    R.sheets.push({ sheet, tabLeftSheet: out, focusBack: back.el, inertLeftAfterClose: inertLeft });
    check(out === 0, `A2 ${sheet}: Tab stops that left the sheet`, out);
    check(inertLeft === 0, `A2 ${sheet}: nothing left inert after Escape`, inertLeft);
  }
  // A3 + A4 + A5 per route
  const ROUTES = ['#/', '#/songs', '#/practice', '#/song', '#/lesson/1/listen', '#/lesson/1/slow', '#/lesson/1/time', '#/lesson/1/ear', '#/tuner', '#/pace', '#/settings', '#/path', '#/upload', '#/echo', '#/taqsim', '#/tremolo', '#/tone', '#/write', '#/record-oud', '#/quiz'];
  R.routes = {}; const titles = new Set();
  for (const r of ROUTES) {
    await p.goto(BASE + 'index.html' + r); await p.waitForTimeout(1000);
    const m = await p.evaluate(() => {
      const vis = (x) => x.getClientRects().length && !x.closest('[hidden]');
      const h1 = [...document.querySelectorAll('h1, [role=heading][aria-level="1"]')].filter(vis).map((x) => x.textContent.trim().slice(0, 40));
      const ar = /[؀-ۿ]/;
      let arabic = 0, noLang = 0; const noLangWhat = [];
      for (const e of document.querySelectorAll('body *')) {
        if (!vis(e) || e.closest('svg') && e.tagName !== 'svg') continue;
        const own = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('');
        if (!ar.test(own)) continue;
        arabic++;
        if (!e.closest('[lang|="ar"]')) { noLang++; if (noLangWhat.length < 6) noLangWhat.push((e.id || e.className || e.tagName) + ':' + own.trim().slice(0, 12)); }
      }
      const sel = [...document.querySelectorAll('button, [role=button], [role=tab]')].filter((x) => vis(x) && /(^| )(on|sel|selected|active|cur|current)( |$)/.test(x.className) && !x.hasAttribute('aria-pressed') && !x.hasAttribute('aria-current') && !x.hasAttribute('aria-selected') && !x.hasAttribute('aria-checked')).map((x) => (x.id || x.parentElement.id || x.parentElement.className) + ':' + (x.getAttribute('aria-label') || x.innerText).trim().replace(/\s+/g, ' ').slice(0, 20));
      const badTabs = [...document.querySelectorAll('[role=tablist]')].filter(vis).filter((t) => [...t.querySelectorAll('button')].some((x) => x.getAttribute('role') !== 'tab')).map((t) => t.id);
      return { h1, title: document.title, main: !!document.querySelector('main, [role=main]'), arabic, noLang, noLangWhat, sel, badTabs };
    });
    R.routes[r] = m; titles.add(m.title);
    check(m.h1.length === 1, `A3 ${r}: one h1`, m.h1);
    check(m.noLang === 0, `A4 ${r}: Arabic without lang=ar`, m.noLang ? [m.noLang, m.arabic, m.noLangWhat] : 0);
    check(!m.sel.length && !m.badTabs.length, `A5 ${r}: selected without state`, m.sel.length || m.badTabs.length ? { sel: m.sel, badTabs: m.badTabs } : 0);
  }
  // A5: the state follows a tap (the risha trainer's modes; Settings strings)
  await p.goto(BASE + 'index.html#/pace'); await p.waitForTimeout(900);
  await p.click('#paceModes button:nth-child(2)'); await p.waitForTimeout(300);
  const pm = await p.evaluate(() => [...document.querySelectorAll('#paceModes button')].map((b) => b.getAttribute('aria-pressed')).join(','));
  await p.goto(BASE + 'index.html#/settings'); await p.waitForTimeout(900);
  const sc = await p.evaluate(() => [...document.querySelectorAll('#setCourses button')].map((b) => b.dataset.c + ':' + b.getAttribute('aria-pressed')).join(','));
  check(pm === 'false,true,false' && /6:true,5:false|5:true,6:false/.test(sc), 'A5 aria-pressed follows the choice', { paceModes: pm, setCourses: sc });
  check(titles.size >= ROUTES.length - 3, 'A3 document.title differs per route', titles.size);
  check(Object.values(R.routes).every((x) => x.main), 'A3 a main landmark');
  // A3 focus after a push (Today's song row -> lesson / song) and after Songs -> a song
  await p.goto(BASE + 'index.html#/songs'); await p.waitForTimeout(1000);
  await p.evaluate(() => { const c = document.querySelector('#songsView [data-song], #songsView .sl-row, #songsView li button, #songsView button.song'); if (c) c.click(); });
  await p.waitForTimeout(900);
  R.focusAfterPush = await p.evaluate(() => { const e = document.activeElement; return { hash: location.hash, el: e === document.body ? 'BODY' : (e.tagName === 'H1' || e.getAttribute('aria-level') === '1' ? 'H1' : e.tagName) + ':' + e.textContent.trim().slice(0, 30) }; });
  check(R.focusAfterPush.el.startsWith('H1'), 'A3 focus on the new screen\'s h1 after a push', R.focusAfterPush);
  // A4 the spoken form of a half-flat
  await p.goto(BASE + 'index.html#/settings'); await p.waitForTimeout(800);
  R.spoken = await p.evaluate(async () => { const m = await import('./js/note-name.js'); const d = document.createElement('div'); d.innerHTML = m.noteHTML('مي½♭'); document.body.appendChild(d); const b = d.querySelector('bdi'); const o = b ? { html: d.innerHTML.slice(0, 200), label: b.getAttribute('aria-label'), lang: b.getAttribute('lang') } : { html: d.innerHTML.slice(0, 200) }; d.remove(); return o; }).catch((e) => ({ err: String(e) }));
  check(!!R.spoken && R.spoken.lang === 'ar' && /aria-label="half-flat"/.test(R.spoken.html), 'A4 a half-flat has lang=ar and the spoken name "half-flat"', R.spoken);
  if (OUT) fs.writeFileSync(OUT, JSON.stringify(R, null, 1));
  console.log(fails ? `FAILS ${fails}` : 'ALL PASS');
  await b.close();
})();
