// CAPTURE (2026-12-14): the clean 9:16 view for screen recording (?tiktok=1 on #/lesson/all/listen, or "Clean view for
// recording" in Listen's ⋯ menu). At 1080 x 1920 (deviceScaleFactor 1) and 390 x 844 (59 / 34 px insets): only the title,
// the note with its string and finger, the neck and the chips are visible; TikTok's safe zones are empty (12% top, 18%
// bottom, 14% right) and nothing is under the insets; &play=1 plays from the first frame; a tap shows Exit; Exit and the menu
// item work; no page errors.
//   PWMOD=<.../pw/node_modules/playwright> BASE=http://127.0.0.1:8996/ node tools/lab/ui-tests/capture-mode.cjs [shot dir]
const { chromium } = require(process.env.PWMOD);
const BASE = process.env.BASE || 'http://127.0.0.1:8996/';
const OUT = process.argv[2] || '';
let fails = 0;
const check = (ok, what) => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}`); };
const ALLOWED = ['#capTitle', '#lesson #stage .note-box', '#bigWhere', '#neck', '#strip'];

const measure = (allowed) => {
  const W = innerWidth, H = innerHeight;
  const shown = (e) => { const cs = getComputedStyle(e); return cs.visibility !== 'hidden' && +cs.opacity > 0.01 && cs.display !== 'none'; };
  const clipOf = (e) => { const s = e.closest('#strip'); return s ? s.getBoundingClientRect() : null; };
  const bad = [], box = { top: Infinity, bottom: -Infinity, left: Infinity, right: -Infinity }, parts = {};
  for (const e of document.querySelectorAll('body *')) {
    if (e.closest('svg') && e.tagName.toLowerCase() !== 'svg') continue;
    const leaf = e.tagName.toLowerCase() === 'svg' || (!e.children.length && e.textContent.trim()) || e.tagName === 'BUTTON';
    if (!leaf) continue;
    let r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue;
    let a = e; let vis = true; while (a && a !== document.body) { if (!shown(a)) { vis = false; break; } a = a.parentElement; }
    if (!vis) continue;
    const c = clipOf(e);
    if (c) { const t = Math.max(r.top, c.top), bt = Math.min(r.bottom, c.bottom); if (bt - t < 1) continue; r = { top: t, bottom: bt, left: r.left, right: r.right }; }
    if (r.bottom <= 0 || r.top >= H || r.right <= 0 || r.left >= W) continue;
    const ok = allowed.some((s) => e.closest(s));
    if (!ok) { bad.push(`${e.tagName.toLowerCase()}#${e.id}.${String(e.className && e.className.baseVal != null ? e.className.baseVal : e.className).slice(0, 30)} "${e.textContent.trim().slice(0, 20)}"`); continue; }
    if (r.top < box.top) box.topEl = `${e.tagName.toLowerCase()}#${e.id}.${String(e.className && e.className.baseVal != null ? e.className.baseVal : e.className).slice(0, 20)}`; box.top = Math.min(box.top, r.top); box.bottom = Math.max(box.bottom, r.bottom); box.left = Math.min(box.left, r.left); box.right = Math.max(box.right, r.right);
  }
  for (const s of ['#capTitle', '#bigNote', '#bigWhere', '#neck', '#strip']) { const e = document.querySelector(s); const r = e && e.getBoundingClientRect(); parts[s] = r && r.height ? { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right) } : null; }
  const chips = [...document.querySelectorAll('#strip .chip')].length;
  return { W, H, bad, box: Object.fromEntries(Object.entries(box).map(([k, v]) => [k, typeof v === 'number' ? Math.round(v) : v])), parts, chips, playing: !!window.__coach.player.playing,
    cap: document.documentElement.classList.contains('capture'), zoom: getComputedStyle(document.documentElement).getPropertyValue('--cap-zoom') };
};

(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  for (const [w, h, dsf, ins] of [[1080, 1920, 1, { top: 0, bottom: 0, left: 0, right: 0 }], [390, 844, 2, { top: 59, bottom: 34, left: 0, right: 0 }]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dsf, isMobile: w < 500, hasTouch: true });
    await ctx.addInitScript(() => { for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true'); localStorage.setItem('oudcoach.song', '"hob-eih"'); localStorage.setItem('oudcoach.myOudPlayback', 'false'); localStorage.setItem('oudcoach.loopListen', 'false'); });
    const p = await ctx.newPage(); const log = [];
    p.on('pageerror', (e) => log.push('PAGEERROR ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') log.push('CONSOLE ' + m.text()); });
    const c = await ctx.newCDPSession(p); await c.send('Emulation.setSafeAreaInsetsOverride', { insets: ins });
    await p.goto(BASE + '?tiktok=1&play=1#/lesson/all/listen');
    await p.waitForFunction(() => window.__coach && window.__coach.player && window.__coach.player.playing, null, { timeout: 8000 }).catch(() => {});
    const first = await p.evaluate(() => ({ playing: !!window.__coach.player.playing, cap: document.documentElement.classList.contains('capture') }));
    check(first.cap && first.playing, `${w}x${h} ?tiktok=1&play=1 opens the clean view and plays at once (${JSON.stringify(first)})`);
    await p.waitForTimeout(4000);
    const m = await p.evaluate(measure, ALLOWED);
    if (OUT) await p.screenshot({ path: `${OUT}/capture-${w}x${h}.png` });
    const L = { top: Math.max(0.12 * h, ins.top), bottom: Math.min(0.82 * h, h - ins.bottom), right: 0.86 * w };
    console.log(`${w}x${h}: zoom ${m.zoom}, content ${JSON.stringify(m.box)}, parts ${JSON.stringify(m.parts)}`);
    check(!m.bad.length, `${w}x${h} only the title, note, string and finger, neck and chips are visible${m.bad.length ? ': ' + m.bad.slice(0, 6).join(' | ') : ''}`);
    check(m.box.top >= L.top - 1, `${w}x${h} top ${Math.round(100 * m.box.top / h)}% empty (content from y ${m.box.top}, at least ${Math.round(L.top)})`);
    check(m.box.bottom <= L.bottom + 1, `${w}x${h} bottom ${Math.round(100 * (h - m.box.bottom) / h)}% empty (content to y ${m.box.bottom}, at most ${Math.round(L.bottom)})`);
    check(m.box.right <= L.right + 1, `${w}x${h} right ${Math.round(100 * (w - m.box.right) / w)}% empty (content to x ${m.box.right}, at most ${Math.round(L.right)})`);
    check(m.box.left >= 0, `${w}x${h} nothing cut on the left (x ${m.box.left})`);
    const inside = (r) => r && r.top >= L.top - 1 && r.bottom <= L.bottom + 1 && r.right <= L.right + 1 && r.left >= 0;   // 1 px: rounding
    check(inside(m.parts['#neck']) && inside(m.parts['#strip']), `${w}x${h} the neck and the chips are inside the safe zone (neck ${JSON.stringify(m.parts['#neck'])}, chips ${JSON.stringify(m.parts['#strip'])})`);
    check(m.parts['#neck'] && (m.parts['#neck'].right - m.parts['#neck'].left) >= 0.55 * w, `${w}x${h} the neck is big enough to read (${m.parts['#neck'] && m.parts['#neck'].right - m.parts['#neck'].left} px of ${w})`);
    check(m.chips > 10, `${w}x${h} the song's chips are there (${m.chips})`);
    // a tap shows a small Exit, the song plays on
    await p.mouse.click(Math.round(w * 0.4), Math.round(h * 0.5));
    const t = await p.evaluate(() => { const x = document.querySelector('#capExit'), r = x.getBoundingClientRect(); return { shown: !x.hidden && r.height > 0, top: Math.round(r.top), h: Math.round(r.height), playing: !!window.__coach.player.playing }; });
    check(t.shown && t.playing && t.top >= ins.top, `${w}x${h} a tap shows Exit below the clock and the song plays on (${JSON.stringify(t)})`);
    if (OUT) await p.screenshot({ path: `${OUT}/capture-${w}x${h}-exit.png` });
    await p.click('#capExit');
    const e = await p.evaluate(() => ({ cap: document.documentElement.classList.contains('capture'), bar: document.querySelector('#lesson .bar').getBoundingClientRect().height > 0, q: location.search }));
    check(!e.cap && e.bar && !e.q, `${w}x${h} Exit gives the lesson back (${JSON.stringify(e)})`);
    // the ⋯ menu item opens it again
    await p.evaluate(() => { window.__coach.player.stop(); });
    await p.evaluate(() => { document.querySelector('#lessonOptions').open = true; });
    const mi = await p.evaluate(() => { const x = document.querySelector('#captureBtn'); return !!x && !x.hidden && x.getBoundingClientRect().height > 0; });
    if (mi) await p.click('#captureBtn');
    await p.waitForTimeout(800);
    const e2 = await p.evaluate(() => ({ cap: document.documentElement.classList.contains('capture'), q: location.search, playing: !!window.__coach.player.playing }));
    check(mi && e2.cap && e2.q === '?tiktok=1' && !e2.playing, `${w}x${h} "Clean view for recording" in the ⋯ menu opens it, waiting for a tap (${JSON.stringify({ menu: mi, ...e2 })})`);
    await p.mouse.click(Math.round(w * 0.4), Math.round(h * 0.5)); await p.waitForTimeout(600);
    check(await p.evaluate(() => !!window.__coach.player.playing), `${w}x${h} one tap starts the song`);
    check(!log.length, `${w}x${h} no page errors${log.length ? ' ' + log.join(' | ') : ''}`);
    await ctx.close();
  }
  await b.close();
  console.log(fails ? `${fails} FAIL` : 'ALL PASS');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('ERROR', e); process.exit(2); });
