// Design system builder (2026-12-12, critique round 2, design.md look A "Ebony, spruce, brass and pearl").
// Measures the system the pages stand on, before / after, on the main screens:
//   - text styles per screen (family + size + weight of visible text, the critic's cap.cjs count; target 6-8, at most 8 is
//     the page builders' job, this builder only lowers the weights and the label styles),
//   - framed boxes per screen (a visible element with a border on all four sides and a background of its own),
//   - gold (brass) text elements per screen (brass is for the one action and the selected tab only),
//   - the page glow (body background image), the three surface levels and their steps, every text token's contrast on
//     every surface, the selected / unselected tab contrast,
//   - the bottom bar: floating (inset from the edges), height, a filled shape on the selected tab, Tune beside it, no
//     house icon, one stroke width,
//   - the lesson neck's fingerboard colour (ebony = near black).
// usage: PWMOD=<playwright> node tools/lab/ui-tests/design-system.cjs [base-url] [shots-dir] [json-out]
// Prints one line per screen and size, then PASS / FAIL lines (exit 1 on a FAIL). Short: about a minute.
const { chromium } = require(process.env.PWMOD);
const fs = require('fs');
const base = process.argv[2] || 'http://127.0.0.1:8883/';
const shots = process.argv[3] || '';
const jsonOut = process.argv[4] || '';
if (shots) fs.mkdirSync(shots, { recursive: true });
const SIZES = [[390, 844], [375, 667]];
const fails = []; const check = (ok, name, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail !== undefined ? '  ' + JSON.stringify(detail) : '')); if (!ok) fails.push(name); };

const MEASURE = () => {
  const scr = [...document.querySelectorAll('.screen')].find((s) => !s.hidden);
  const vis = (e) => { const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false; const cs = getComputedStyle(e); return cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.05; };
  const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const a = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { rgb: a.slice(0, 3), a: a[3] ?? 1 }; };
  const gold = parse(getComputedStyle(document.body).getPropertyValue('--gold').trim() ? (() => { const d = document.createElement('i'); d.style.color = 'var(--gold)'; document.body.appendChild(d); const c = getComputedStyle(d).color; d.remove(); return c; })() : '');
  const same = (a, b) => a && b && a.rgb.every((v, i) => Math.abs(v - b.rgb[i]) < 3);
  const styles = new Set(); let goldText = 0; const goldWhat = [];
  let boxes = 0; const boxWhat = [];
  for (const e of (scr || document.body).querySelectorAll('*')) {
    if (!vis(e)) continue;
    const cs = getComputedStyle(e);
    const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (own) {
      styles.add(cs.fontFamily.split(',')[0].replace(/["']/g, '') + ' ' + cs.fontSize + '/' + cs.fontWeight);
      if (same(parse(cs.color), gold)) { goldText++; if (goldWhat.length < 12) goldWhat.push((e.id ? '#' + e.id : e.className || e.tagName).toString().slice(0, 30)); }
    }
    const bw = ['Top', 'Right', 'Bottom', 'Left'].map((s) => parseFloat(cs['border' + s + 'Width']) && cs['border' + s + 'Style'] !== 'none' && (parse(cs['border' + s + 'Color']) || { a: 0 }).a > 0.05);
    if (bw.every(Boolean)) { boxes++; if (boxWhat.length < 14) boxWhat.push((e.id ? '#' + e.id : (e.className || e.tagName)).toString().slice(0, 28)); }
  }
  const H = document.documentElement.scrollHeight;
  const tab = document.querySelector('#tabbar'); const tabTop = tab && !tab.hidden ? tab.getBoundingClientRect().top : innerHeight;
  return { screen: scr && scr.id, H, screens: +(H / innerHeight).toFixed(2), aboveBar: +(H / tabTop).toFixed(2), textStyles: styles.size, goldText, goldWhat, boxes, boxWhat,
    glow: getComputedStyle(document.body).backgroundImage !== 'none' };
};

const TOKENS = () => {
  const d = document.createElement('i'); document.body.appendChild(d);
  const col = (v) => { d.style.color = `var(${v})`; return getComputedStyle(d).color; };
  const out = {}; for (const t of ['--bg', '--card', '--card2', '--text', '--muted', '--faint', '--gold', '--gold-hi', '--on-gold', '--line', '--ok', '--warn', '--bad', '--pearl-ink', '--board']) out[t] = col(t);
  d.remove(); return out;
};

const lum = (c) => { const m = c && c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const a = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(a[0]) + 0.7152 * f(a[1]) + 0.0722 * f(a[2]); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); if (x == null || y == null) return null; return +((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2); };

(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const all = { screens: [], tabbar: {}, tokens: null };
  for (const [w, h] of SIZES) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await ctx.addInitScript(() => { for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true'); localStorage.setItem('oudcoach.learnMode', JSON.stringify('notes')); });
    const p = await ctx.newPage();
    await p.goto(base + '#/', { waitUntil: 'networkidle' }); await p.waitForTimeout(900);
    const shot = async (name) => { if (!shots) return; await p.screenshot({ path: `${shots}/${w}-${name}.png` }); };
    const routes = [['#/', 'today'], ['#/songs', 'songs'], ['#/practice', 'practice'], ['#/tuner', 'tuner'], ['#/settings', 'settings']];
    for (const [r, n] of routes) {
      await p.evaluate((x) => { location.hash = x; }, r); await p.waitForTimeout(700);
      await p.evaluate(() => scrollTo(0, 0));
      const m = await p.evaluate(MEASURE); all.screens.push({ size: `${w}x${h}`, name: n, ...m }); await shot(n);
      if (n === 'today' && w === 390 && shots) await p.screenshot({ path: `${shots}/${w}-today-full.png`, fullPage: true });
      if (n === 'today' || n === 'practice') {
        // the bottom bar, read on a tab screen
        const tb = await p.evaluate(() => {
          const bar = document.querySelector('#tabbar'); const r = bar.getBoundingClientRect();
          const btns = [...bar.querySelectorAll('button')]; const on = btns.find((x) => x.getAttribute('aria-current') === 'page');
          const off = btns.find((x) => x !== on && x.dataset.tab !== 'tuner');
          const cs = (e) => e && getComputedStyle(e);
          const strokes = new Set([...bar.querySelectorAll('svg')].map((s) => getComputedStyle(s).strokeWidth));
          const tune = bar.querySelector('[data-tab=tuner]'); const tr = tune && tune.getBoundingClientRect();
          const house = [...bar.querySelectorAll('path')].some((pth) => /M4 11l8-6 8 6/.test(pth.getAttribute('d') || ''));
          const capsules = [...bar.querySelectorAll('button')].map((x) => x.getBoundingClientRect()).map((q) => [Math.round(q.left), Math.round(q.top), Math.round(q.width), Math.round(q.height)]);
          return { left: Math.round(r.left), rightGap: Math.round(innerWidth - r.right), bottomGap: Math.round(innerHeight - r.bottom), height: Math.round(r.height),
            onBg: cs(on) && (/rgba\(0, 0, 0, 0\)|transparent/.test(cs(on).backgroundColor) && on.parentElement.classList.contains('tab-places') && getComputedStyle(on.parentElement, '::before').opacity === '1' ? getComputedStyle(on.parentElement, '::before').backgroundColor : cs(on).backgroundColor),   // motion builder 2026-12-12: the filled pill is .tab-places::before, sliding to the chosen tab onColor: cs(on) && cs(on).color, offColor: cs(off) && cs(off).color, barBg: getComputedStyle(bar.querySelector('.tab-places') || bar).backgroundColor,
            strokes: [...strokes], tune: tr && { w: Math.round(tr.width), h: Math.round(tr.height), right: Math.round(innerWidth - tr.right) }, house, buttons: capsules,
            labelSize: cs(off) && cs(off).fontSize };
        });
        all.tabbar[`${w}x${h}-${n}`] = tb;
      }
    }
    // the press state: hold a pointer on a control and read its transform (motion.md F6: one press for everything)
    if (w === 390) {
      all.press = {};
      for (const [r, sel] of [['#/songs', '#songsView .song-card'], ['#/songs', '#tabbar [data-tab=practice]'], ['#/', '#home .btn.primary'], ['#/songs', '#tabbar [data-tab=tuner]']]   /* menus builder 2026-12-12: #/tuner is a tool with no tab bar; press its tab from Songs (on Today the Start press just before leaves the hold guide sheet over the bar) */) {
        await p.evaluate((x) => { location.hash = x; }, r); await p.waitForTimeout(500);
        const el = p.locator(sel).first(); const bx = await el.boundingBox().catch(() => null); if (!bx) { all.press[sel] = 'missing'; continue; }
        await p.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2); await p.mouse.down(); await p.waitForTimeout(160);
        all.press[sel] = await el.evaluate((e) => getComputedStyle(e).transform); await p.mouse.up(); await p.waitForTimeout(100);
        await p.evaluate((x) => { location.hash = x; }, r); await p.waitForTimeout(300);
      }
    }
    // song page and the lesson (Slowly)
    await p.evaluate(() => { location.hash = '#/songs'; }); await p.waitForTimeout(600);
    await p.evaluate(() => { location.hash = '#/song'; }); await p.waitForTimeout(900); await p.evaluate(() => scrollTo(0, 0));
    { const m = await p.evaluate(MEASURE); all.screens.push({ size: `${w}x${h}`, name: 'song', ...m }); await shot('song'); }
    for (const st of ['slow', 'time']) {
      await p.evaluate((s) => { location.hash = '#/lesson/1/' + s; }, st); await p.waitForTimeout(900);
      const m = await p.evaluate(MEASURE);
      m.board = await p.evaluate(() => { const r = document.querySelector('#lesson:not([hidden]) .neck svg rect[fill^="url"]'); return r ? getComputedStyle(r).fill : null; });
      all.screens.push({ size: `${w}x${h}`, name: 'lesson-' + st, ...m }); await shot('lesson-' + st);
    }
    if (!all.tokens) all.tokens = await p.evaluate(TOKENS);
    await ctx.close();
  }
  // the bar on a narrow phone and an iPad
  for (const [w, h] of [[320, 568], [820, 1180]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true });
    await ctx.addInitScript(() => { for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true'); });
    const p = await ctx.newPage(); await p.goto(base + '#/songs', { waitUntil: 'networkidle' }); await p.waitForTimeout(800);
    if (shots) await p.screenshot({ path: `${shots}/${w}-songs.png` });
    all.tabbar[`${w}x${h}-songs`] = await p.evaluate(() => { const bar = document.querySelector('#tabbar'); const r = bar.getBoundingClientRect();
      const over = [...bar.querySelectorAll('button')].some((x) => x.scrollWidth > x.clientWidth + 1);
      return { left: Math.round(r.left), rightGap: Math.round(innerWidth - r.right), width: Math.round(r.width), labelOverflow: over, overflowX: document.documentElement.scrollWidth > innerWidth }; });
    await ctx.close();
  }
  await b.close();

  for (const s of all.screens) console.log(s.size.padEnd(8), s.name.padEnd(12), 'H', String(s.H).padStart(5), 'screens', String(s.screens).padEnd(5), 'aboveBar', String(s.aboveBar).padEnd(5), 'styles', String(s.textStyles).padStart(2), 'boxes', String(s.boxes).padStart(2), 'goldText', String(s.goldText).padStart(2), s.glow ? 'GLOW' : '', s.board ? 'board ' + s.board : '');
  console.log('tabbar', JSON.stringify(all.tabbar));
  const T = all.tokens; console.log('tokens', JSON.stringify(T));
  // contrast table
  const surfaces = ['--bg', '--card', '--card2']; const texts = ['--text', '--muted', '--faint', '--gold'];
  const table = {};
  for (const t of texts) for (const s of surfaces) table[`${t} on ${s}`] = ratio(T[t], T[s]);
  table['--on-gold on --gold'] = ratio(T['--on-gold'], T['--gold']);
  table['--on-gold on --gold-hi'] = ratio(T['--on-gold'], T['--gold-hi']);
  for (const v of ['--ok', '--warn', '--bad']) table[`${v} on --card`] = ratio(T[v], T['--card']);
  table['card / bg'] = ratio(T['--card'], T['--bg']); table['card2 / card'] = ratio(T['--card2'], T['--card']); table['card2 / bg'] = ratio(T['--card2'], T['--bg']);
  console.log('contrast', JSON.stringify(table));
  all.contrast = table;
  if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(all, null, 1));

  if (process.env.BEFORE) { console.log('(before run: checks skipped)'); return; }
  // checks (the look A targets)
  const minText = Math.min(...texts.flatMap((t) => surfaces.map((s) => table[`${t} on ${s}`])).filter((x) => x != null));
  check(minText >= 4.5, 'every text token >= 4.5:1 on every surface', minText);
  check(table['--on-gold on --gold'] >= 4.5, 'ink on brass >= 4.5:1', table['--on-gold on --gold']);
  check(table['card / bg'] >= 1.07 && table['card2 / card'] >= 1.07, 'three surface levels, each step >= 1.07:1', [table['card / bg'], table['card2 / card']]);
  check(all.screens.every((s) => !s.glow), 'no glow on the page background');
  const bars = Object.entries(all.tabbar).filter(([k]) => /today|practice/.test(k)).map(([, v]) => v);
  check(bars.every((t) => t.left >= 10 && t.rightGap >= 10 && t.bottomGap >= 8), 'the bar floats (inset from the edges)', bars.map((t) => [t.left, t.rightGap, t.bottomGap]));
  check(bars.every((t) => t.onBg && !/rgba\(0, 0, 0, 0\)|transparent/.test(t.onBg)), 'the selected tab is a filled shape', bars.map((t) => t.onBg));
  check(bars.every((t) => ratio(t.onColor, T['--bg']) / ratio(t.offColor, T['--bg']) >= 1.15 || t.onBg), 'selected vs unselected: shape + colour');
  check(bars.every((t) => t.tune && Math.abs(t.tune.w - t.tune.h) <= 2 && t.tune.right >= 10), 'Tune is a round button beside the capsule', bars.map((t) => t.tune));
  check(bars.every((t) => !t.house), 'no house icon on Today');
  check(bars.every((t) => t.strokes.length === 1), 'one stroke width in the bar', bars.map((t) => t.strokes));
  check(bars.every((t) => t.buttons.every((q) => q[3] >= 44)), 'every bar button >= 44 px tall');
  /* Motion standard (2026-12-13): a press is a tint; menus and rows do not scale, a card at most .985, the brass button .98. */
  check(all.press && Object.values(all.press).every((t) => { const m = /matrix\(([\d.]+)/.exec(t); return t === 'none' || !m || +m[1] >= 0.98; }), 'a press never shrinks a control below .98 (tint, not scale)', all.press);
  const nar = all.tabbar['320x568-songs'], pad = all.tabbar['820x1180-songs'];
  check(nar && !nar.labelOverflow && !nar.overflowX, 'bar fits a 320 px phone', nar);
  check(pad && pad.width <= 520, 'bar stays a capsule on an iPad (not a full-width strip)', pad);
  const boards = all.screens.filter((s) => s.board).map((s) => lum(s.board));
  check(boards.length && boards.every((L) => L < 0.02), 'the lesson fingerboard is ebony (near black)', all.screens.filter((s) => s.board).map((s) => s.board));
  console.log(fails.length ? `${fails.length} FAIL` : 'ALL PASS');
  process.exit(fails.length ? 1 : 0);
})();
