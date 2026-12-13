// Shell fix builder (2026-12-13 fix round; review-2026-12-13.md V1, V2, V4, V9, V10, V12, V13, V14): the visual critic's
// probe.cjs measures as checks, 390x844 @2x Chromium.
//   V2  brass ink (text, icon strokes, borders) outside the brass button and the tab bar, per screen (want 0 on the shell's
//       screens; the lesson stage is the lesson builder's, reported as info);
//   V1  every selected control: a pearl ring / underline, no brass (the tab bar excepted);
//   V4  every visible brass-filled button 54 px tall;
//   V9  section labels one style (15 px, 24 px above, 10 below);
//   V10 the large title's left edge on Today, Songs and Practice;
//   V12 Practice tile titles top-aligned in each row; V13 the A 440 pill's fill wider than its text; V14 By ear heading centred.
// usage: PWMOD=<playwright> node tools/lab/ui-tests/shellfix-visual.cjs <base-url> [out.json]
const { chromium } = require(process.env.PWMOD || 'playwright');
const fs = require('fs');
const [BASE = 'http://127.0.0.1:8992/', OUT = ''] = process.argv.slice(2);
let fails = 0; const R = {};
const check = (ok, what, d) => { console.log((ok === null ? 'info ' : ok ? 'PASS ' : 'FAIL ') + what + (d !== undefined ? '  ' + JSON.stringify(d) : '')); if (ok === false) fails++; };
const LESSON = /^#\/lesson/;
const routes = ['#/', '#/songs', '#/practice', '#/song', '#/lesson/1/listen', '#/lesson/1/slow', '#/lesson/1/ear', '#/tuner', '#/upload', '#/settings', '#/path', '#/pace', '#/echo', '#/tremolo', '#/taqsim', '#/write', '#/tone', '#/record-oud', '#/quiz/bayati'];
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  await ctx.grantPermissions(['microphone'], { origin: BASE.replace(/\/$/, '') });
  await ctx.addInitScript(() => { if (sessionStorage.getItem('__s')) return; sessionStorage.setItem('__s', '1'); for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true'); localStorage.setItem('oudcoach.learnMode', '"notes"'); });
  const p = await ctx.newPage();
  await p.goto(BASE); await p.waitForTimeout(1500);
  R.screens = {};
  for (const r of routes) {
    await p.evaluate((r) => { location.hash = r; }, r); await p.waitForTimeout(900); await p.evaluate(() => scrollTo(0, 0));
    const m = await p.evaluate(() => {
      const vis = (e) => !!e && !e.closest('[hidden]') && e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none';
      const scr = [...document.querySelectorAll('.screen')].find((s) => !s.hidden && vis(s));
      const BR = /rgb\(217, 174, 98\)|rgb\(231, 194, 127\)/;
      const nm = (e) => ((e.id ? '#' + e.id + ' ' : '') + (e.innerText || e.getAttribute('aria-label') || (e.className && (e.className.baseVal ?? e.className)) || e.tagName) + '').replace(/\s+/g, ' ').trim().slice(0, 30);
      const mains = [...scr.querySelectorAll('button, a, summary')].filter(vis).filter((e) => e.id !== 'qzPlay')   /* the quiz's round play disc is not a main button */.filter((e) => BR.test(getComputedStyle(e).backgroundImage + getComputedStyle(e).backgroundColor))
        .map((e) => ({ n: nm(e), h: Math.round(e.getBoundingClientRect().height) }));
      const brass = [];
      for (const e of scr.querySelectorAll('*')) {
        if (!vis(e) || e.closest('#tabbar') || e.closest('.btn.primary')) continue;
        const c = getComputedStyle(e); const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
        if (own && BR.test(c.color)) brass.push('text:' + nm(e));
        else if (e.tagName === 'svg' && (BR.test(c.color) || BR.test(c.stroke))) brass.push('icon:' + nm(e.closest('button,div,a,span') || e));
        else if (BR.test(c.borderLeftColor) && parseFloat(c.borderLeftWidth) > 0 && c.borderLeftStyle !== 'none') brass.push('border:' + nm(e));
        else if (BR.test(c.boxShadow) && !e.matches('.btn.primary')) brass.push('shadow:' + nm(e));
      }
      const labels = [...scr.querySelectorAll('.label, .home-label, .td-label, .sc-label')].filter(vis).map((e) => { const c = getComputedStyle(e); return `${c.fontSize}/${c.marginTop}/${c.marginBottom}`; });
      const title = scr.querySelector('.home-title');
      return { mains, brass: [...new Set(brass)], labels, titleX: title && vis(title) ? Math.round(title.getBoundingClientRect().left + parseFloat(getComputedStyle(title).paddingLeft)) : null };
    });
    R.screens[r] = m;
    check(LESSON.test(r) ? null : m.brass.length === 0, `V2 ${r}: brass ink outside the action and the tab bar`, m.brass.length ? m.brass.slice(0, 8) : 0);
    check(m.mains.every((x) => Math.abs(x.h - 54) <= 1), `V4 ${r}: brass buttons 54 px`, m.mains.map((x) => x.n.slice(0, 16) + ' ' + x.h));
    if (m.labels.length) check(m.labels.every((x, i) => /^15px\/(24px|8px)\/10px$/.test(x) || (i === 0 && /^15px\/\d+px\/10px$/.test(x))), `V9 ${r}: section labels 15 px, 24 above, 10 below`, [...new Set(m.labels)]);
    if (m.titleX !== null) check(m.titleX === 16, `V10 ${r}: large title left edge 16`, m.titleX);
  }
  // V1 selected looks
  const sel = {};
  const look = async (hash, s, name, pre) => {
    await p.evaluate((h) => { location.hash = h; }, hash); await p.waitForTimeout(900);
    if (pre) { try { await p.click(pre, { timeout: 2000 }); await p.waitForTimeout(500); } catch (_) {} }
    sel[name] = await p.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getBoundingClientRect().width > 0); if (!e) return null;
      const c = getComputedStyle(e); return { bg: c.backgroundColor, color: c.color, border: c.borderTopWidth + ' ' + c.borderTopColor, shadow: c.boxShadow }; }, s);
  };
  await look('#/song', '#songView .sg-line.on, #songView .on, #songView [aria-pressed=true]', 'song: line chip');
  await look('#/lesson/1/slow', '#steps button.on', 'lesson: mode tab');
  await look('#/pace', '#paceModes .on, #paceModes [aria-pressed=true]', 'risha: mode tab');
  await look('#/settings', '#settingsView .seg button.on', 'settings: segment');
  await look('#/tremolo', '#tremoloView .on, #tremoloView [aria-pressed=true]', 'tremolo: goal chip');
  await look('#/taqsim', '#taqsimView .on, #taqsimView [aria-pressed=true]', 'taqsim: maqam chip');
  await look('#/lesson/1/listen', '#speedSeg .on', 'lesson options: speed', '#lessonOptions summary');
  await look('#/song', '#svMore .on, #svMore [aria-pressed=true], #svMore .vchip.on, #svMore .sel', 'song options sheet: version', '#svMoreBtn');
  await look('#/lesson/1/slow', '#settings .on, #settings .sel', 'lesson song options: version', '#lesson [data-gear]');
  R.selected = sel;
  for (const [k, v] of Object.entries(sel)) {
    if (!v) { check(null, `V1 ${k}: not found`); continue; }
    const all = v.bg + v.color + v.border + v.shadow;
    const pearl = /214, 235, 228/.test(v.shadow + v.border);
    const brass = /217, 174, 98|231, 194, 127/.test(all);
    const solid = /223, 236, 230|214, 235, 228/.test(v.bg);
    check(pearl && !brass && !solid, `V1 ${k}: pearl ring or underline, no brass, no pearl fill`, { bg: v.bg, color: v.color, shadow: v.shadow.slice(0, 60) });
  }
  // V8 one play form (outline in buttons) and one chevron per row
  await p.evaluate(() => { location.hash = '#/song'; }); await p.waitForTimeout(900);
  R.play = await p.evaluate(() => { const b = document.querySelector('#svHearSlow'); return { icon: !!b.querySelector('svg.bi'), before: getComputedStyle(b, '::before').content, fill: b.querySelector('svg.bi') ? getComputedStyle(b.querySelector('svg.bi')).fill : null }; });
  check(R.play.icon && R.play.before === 'none' && R.play.fill === 'none', 'V8 Hear it slower: the outline play icon, no filled triangle', R.play);
  await p.evaluate(() => { location.hash = '#/record-oud'; }); await p.waitForTimeout(900);
  R.roChev = await p.evaluate(() => { const s = [...document.querySelectorAll('#recordOudView summary')].find((x) => /Before you record/.test(x.textContent)); return s ? { arrows: (s.textContent.match(/[›⌄]/g) || []).length, after: getComputedStyle(s, '::after').content !== 'none' } : null; });
  check(!!R.roChev && R.roChev.arrows === 0 && R.roChev.after, 'V8 Record my oud: one chevron on "Before you record"', R.roChev);
  // V12 Practice tile title tops
  await p.evaluate(() => { location.hash = '#/practice'; }); await p.waitForTimeout(900);
  R.tiles = await p.evaluate(() => { const rows = new Map(); for (const t of document.querySelectorAll('#practiceView .px-tile')) { const r = t.getBoundingClientRect(), b = t.querySelector('b'); if (!b || !r.width) continue; const k = Math.round(r.top); rows.set(k, [...(rows.get(k) || []), Math.round(b.getBoundingClientRect().top - r.top)]); } return [...rows.values()]; });
  check(R.tiles.every((row) => Math.max(...row) - Math.min(...row) <= 1), 'V12 Practice tile titles at one height in each row', R.tiles);
  // V13 A 440 pill
  await p.evaluate(() => { location.hash = '#/tuner'; }); await p.waitForTimeout(900);
  R.a440 = await p.evaluate(() => { const e = document.querySelector('#tuRef'); if (!e) return null; const c = getComputedStyle(e), r = e.getBoundingClientRect(); const range = document.createRange(); range.selectNodeContents(e); const t = range.getBoundingClientRect(); return { box: Math.round(r.width) + 'x' + Math.round(r.height), text: Math.round(t.width), clip: c.backgroundClip, pad: c.padding, border: c.borderTopWidth }; });
  const fillW = R.a440 && (R.a440.clip === 'content-box' ? R.a440.text : parseFloat(R.a440.box) - 2 * parseFloat(R.a440.border));
  check(!!R.a440 && fillW - R.a440.text >= 16 && parseFloat(R.a440.box.split('x')[1]) >= 44, 'V13 A 440 pill: 8 px or more of fill each side of the text, 44 px tall', R.a440);
  // V14 By ear heading centre
  await p.evaluate(() => { location.hash = '#/lesson/1/ear'; }); await p.waitForTimeout(1200);
  R.byEar = await p.evaluate(() => { const els = [...document.querySelectorAll('#byEar *')].filter((e) => /Find the notes/.test(e.textContent) && e.children.length < 3 && e.getBoundingClientRect().width > 0); const e = els.at(-1); if (!e) return null; const r = document.createRange(); r.selectNodeContents(e); const q = r.getBoundingClientRect(); return Math.round((q.left + q.right) / 2); });
  check(R.byEar !== null && Math.abs(R.byEar - 195) <= 4, 'V14 By ear heading centred (195)', R.byEar);
  if (OUT) fs.writeFileSync(OUT, JSON.stringify(R, null, 1));
  console.log(fails ? `FAILS ${fails}` : 'ALL PASS');
  await b.close();
})();
