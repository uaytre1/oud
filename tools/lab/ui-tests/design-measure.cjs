// Design worker's measurements (2026-12-11 critique, design.md + ui.md "Path to 9/10").
// usage: PWMOD=<playwright> node tools/lab/ui-tests/design-measure.cjs [base-url] [shots-dir]
//   base-url defaults to http://127.0.0.1:8863/ ; with shots-dir, a screenshot of each screen at each size is saved.
// Prints one JSON object per size, then PASS/FAIL lines for each check (exit code 1 if any FAIL).
const { chromium } = require(process.env.PWMOD);
const fs = require('fs');
const base = process.argv[2] || 'http://127.0.0.1:8863/';
const shots = process.argv[3] || '';
if (shots) fs.mkdirSync(shots, { recursive: true });
// a silent fake mic: a 3 s 16-bit mono WAV of zeros written to the temp folder (or SILENCE=<wav>)
const SIL = process.env.SILENCE || (() => { const f = require('path').join(require('os').tmpdir(), 'design-silence.wav'); const n = 44100 * 3, b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(44100, 24); b.writeUInt32LE(88200, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); fs.writeFileSync(f, b); return f; })();
const SIZES = [[390, 844], [375, 667], [320, 568], [820, 1180]];
const ROUTES = ['#/', '#/songs', '#/practice', '#/tuner', '#/path', '#/upload', '#/settings', '#/record-oud', '#/write', '#/daily',
  '#/song', '#/lesson/1/listen', '#/lesson/1/slow', '#/lesson/1/time', '#/echo', '#/taqsim', '#/tremolo', '#/tone', '#/pace', '#/quiz'];
const fails = []; const check = (ok, name, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail !== undefined ? '  ' + JSON.stringify(detail) : '')); if (!ok) fails.push(name); };

const lumJs = `(c)=>{const m=c.match(/rgba?\\(([^)]+)\\)/);if(!m)return null;const a=m[1].split(/[ ,/]+/).filter(Boolean).map(Number);const f=(v)=>{v/=255;return v<=0.03928?v/12.92:((v+0.055)/1.055)**2.4};return {rgb:a.slice(0,3),a:a[3]??1,L:0.2126*f(a[0])+0.7152*f(a[1])+0.0722*f(a[2])}}`;

async function ctxFor(b, w, h, mic) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: w < 700 });
  await ctx.addInitScript(() => {
    for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true');
    window.__cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
  });
  return ctx;
}

(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-audio-capture=' + SIL, '--autoplay-policy=no-user-gesture-required'] });
  const all = {};
  for (const [w, h] of SIZES) {
    const tag = `${w}x${h}`; const R = all[tag] = {};
    const ctx = await ctxFor(b, w, h);
    const p = await ctx.newPage();
    const go = async (hash, wait = 900) => { await p.goto(base + hash); await p.waitForTimeout(wait); };
    // 1. horizontal overflow on every route
    R.overflow = [];
    for (const r of ROUTES) {
      await go(r, 700);
      const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (o > 0) R.overflow.push([r, o]);
      if (shots) await p.screenshot({ path: `${shots}/${tag}-${r.replace(/[#/]+/g, '_') || 'home'}.png` });
    }
    // 2. Songs list
    await go('#/songs');
    R.songs = await p.evaluate(() => {
      const rows = [...document.querySelectorAll('#songsView .sl-list > .song-card')].map((e) => e.getBoundingClientRect());
      let minFont = 99; const small = [];
      for (const e of document.querySelectorAll('#songsView .sl-list *')) {
        const r = e.getBoundingClientRect(); if (!r.width || e.closest('[hidden]')) continue;
        let fs = parseFloat(getComputedStyle(e).fontSize);
        if (e.tagName.toLowerCase() === 'text') { const svg = e.ownerSVGElement; const vb = svg.viewBox.baseVal; fs = fs * (svg.getBoundingClientRect().width / (vb.width || 1)); }
        const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
        if (own && fs < minFont) minFont = +fs.toFixed(1);
        if (own && fs < 12) small.push([e.textContent.trim().slice(0, 12), +fs.toFixed(1)]);
      }
      const chev = [...document.querySelectorAll('#songsView .sl-list > .song-card')].filter((c) => c.querySelector('.sc-chev') || /›\s*$/.test(c.textContent)).length;
      const widths = [...new Set(rows.map((r) => Math.round(r.width)))];
      return { n: rows.length, hmin: Math.min(...rows.map((r) => r.height)) | 0, hmax: Math.max(...rows.map((r) => r.height)) | 0,
        firstTop: rows.length ? Math.round(rows[0].top) : null, minFont, small: small.slice(0, 5), chevrons: chev, widths };
    });
    // 3. Home and tuner layout shift (fresh page each)
    for (const r of ['#/', '#/tuner']) { const q = await ctx.newPage(); await q.goto(base + r); await q.waitForTimeout(2500); R['cls' + (r === '#/' ? 'Home' : 'Tuner')] = +(await q.evaluate(() => window.__cls)).toFixed(3); await q.close(); }
    // 4. Tuner: idle vs listening height, overlaps
    await go('#/tuner', 1200);
    const tun = async () => p.evaluate(() => {
      const box = (s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return r.width ? r : null; };
      const ov = (a, c) => a && c ? Math.max(0, Math.min(a.right, c.right) - Math.max(a.left, c.left)) * Math.max(0, Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top)) : 0;
      const labels = [...document.querySelectorAll('#tuGauge text')].map((t) => t.getBoundingClientRect());
      const needle = [...document.querySelectorAll('#tuGauge .needle, #tuGauge [class*=needle]')].map((t) => t.getBoundingClientRect());
      const note = box('#tuNote'), cents = box('#tuCents');
      let needleOv = 0; for (const n of needle) for (const l of labels) needleOv += ov(n, l);
      return { card: Math.round(document.querySelector('#tuCard').getBoundingClientRect().height), noteCents: Math.round(ov(note, cents)), needleLabels: Math.round(needleOv),
        tilesTop: Math.round(document.querySelector('#tuStrings').getBoundingClientRect().top) };
    });
    R.tunerIdle = await tun();
    await p.click('#tuStart').catch(() => {}); await p.waitForTimeout(1500);
    R.tunerOn = await tun();
    // simulate a reading at the scale ends if the tuner exposes a render hook
    R.tunerExtremes = await p.evaluate(async () => {
      const t = window.__coach && window.__coach.tuner; if (!t || !t.show) return 'no hook';
      const out = []; for (const c of [-50, 0, 50]) { t.show({ cents: c }); await new Promise((r) => setTimeout(r, 80)); out.push(c); } return out;
    }).catch(() => 'err');
    // the needle pinned at each scale end and at the ±10 marks must not cross a label (points along the needle, its
    // stroke half-width as a margin)
    R.needle = await p.evaluate(() => {
      const g = document.querySelector('#tuGauge .g-needle'), tip = g && g.querySelector('line'); if (!tip) return 'no needle';
      const svg = tip.ownerSVGElement, labs = [...svg.querySelectorAll('.g-lab')].map((t) => t.getBoundingClientRect());
      const sw = parseFloat(getComputedStyle(tip).strokeWidth) * (svg.getBoundingClientRect().width / svg.viewBox.baseVal.width) / 2;
      const hits = [];
      for (const deg of [-70, -40, 0, 40, 70]) {
        g.setAttribute('transform', `rotate(${deg} 150 152)`);
        const m = tip.getScreenCTM(); const P = (x, y) => { const q = svg.createSVGPoint(); q.x = x; q.y = y; return q.matrixTransform(m); };
        const a = P(+tip.getAttribute('x1'), +tip.getAttribute('y1')), z = P(+tip.getAttribute('x2'), +tip.getAttribute('y2'));
        for (let k = 0; k <= 40; k++) { const x = a.x + (z.x - a.x) * k / 40, y = a.y + (z.y - a.y) * k / 40;
          labs.forEach((r, i) => { if (x > r.left - sw && x < r.right + sw && y > r.top - sw && y < r.bottom + sw) hits.push([deg, i]); }); }
      }
      g.setAttribute('transform', 'rotate(0 150 152)');
      return [...new Set(hits.map((h) => h.join(':')))];
    });
    await p.click('#tuStart').catch(() => {});
    // 5. disabled buttons look disabled (Write what I play, Record my oud)
    R.disabled = [];
    for (const r of ['#/write', '#/record-oud', '#/taqsim', '#/echo', '#/upload']) {
      await go(r, 700);
      const d = await p.evaluate(() => [...document.querySelectorAll('button:disabled')].filter((e) => e.getBoundingClientRect().width && getComputedStyle(e).visibility !== 'hidden')
        .map((e) => { let o = 1; for (let x = e; x; x = x.parentElement) o *= +getComputedStyle(x).opacity; return [e.id || e.textContent.trim().slice(0, 16), +o.toFixed(2)]; }));
      R.disabled.push(...d.map((x) => [r, ...x]));
    }
    // 6. lesson foot: equal heights/bottoms; on iPad the foot at the bottom
    R.foot = {};
    for (const step of ['listen', 'slow', 'time']) {
      await go('#/lesson/1/' + step, 1200);
      R.foot[step] = await p.evaluate(() => {
        const f = document.querySelector('#lesson .lesson-foot'); const fr = f.getBoundingClientRect();
        const ctl = [...f.querySelectorAll('.actions > .btn, .lesson-options > summary')].filter((e) => e.getBoundingClientRect().width).map((e) => e.getBoundingClientRect());
        const hs = ctl.map((r) => Math.round(r.height)), bs = ctl.map((r) => Math.round(r.bottom));
        const sum = document.querySelector('.lesson-options > summary');
        const lab = document.querySelector('#lessonOptionsLabel'); const pre = lab && lab.textContent ? getComputedStyle(lab, '::before').content.replace(/^"|"$|none/g, '') : '';
        return { footBottom: Math.round(fr.bottom), vh: innerHeight, heights: hs, bottoms: bs, label: sum ? (pre + ' ' + sum.innerText).replace(/\s+/g, ' ').trim() : '' };
      });
    }
    // 7. non-text contrast: card border vs page, selected lesson tab marker, ✓ on green (Path), Stop icon on gold
    R.contrast = await p.evaluate((lj) => {
      const lum = eval(lj); const cr = (a, c) => { const A = lum(a), C = lum(c); return +((Math.max(A.L, C.L) + 0.05) / (Math.min(A.L, C.L) + 0.05)).toFixed(2); };
      const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
      const toRgb = (hex) => { const d = document.createElement('i'); d.style.color = hex; document.body.append(d); const c = getComputedStyle(d).color; d.remove(); return c; };
      const line = toRgb('var(--line)'), card = toRgb('var(--card)'), page = toRgb(bg);
      const on = document.querySelector('#lesson .steps button.on'); let tab = null;
      if (on) { const cs = getComputedStyle(on); const sh = cs.boxShadow; const m = sh && sh.match(/rgba?\([^)]+\)/); const bb = cs.borderBottomColor; const mark = m ? m[0] : (parseFloat(cs.borderBottomWidth) > 0 ? bb : cs.backgroundColor); tab = { mark, ratio: cr(mark, toRgb('var(--bg)')) }; }
      return { borderOnPage: cr(line, page), borderOnCard: cr(line, card), cardOnPage: cr(card, page), frame: toRgb('var(--frame)'), tab, warnIsGold: getComputedStyle(document.documentElement).getPropertyValue('--warn').trim() === getComputedStyle(document.documentElement).getPropertyValue('--gold').trim() };
    }, lumJs);
    // Stop icon on gold while practising Slowly
    await go('#/lesson/1/slow', 1200);
    await p.click('#mainBtn').catch(() => {}); await p.waitForTimeout(1500);
    R.stop = await p.evaluate((lj) => {
      const lum = eval(lj); const cr = (a, c) => { const A = lum(a), C = lum(c); return +((Math.max(A.L, C.L) + 0.05) / (Math.min(A.L, C.L) + 0.05)).toFixed(2); };
      const btn = document.querySelector('#mainBtn'); if (!btn) return null; const ic = btn.querySelector('svg, .ico'); if (!ic) return { txt: btn.textContent.trim() };
      const cs = getComputedStyle(ic); const col = cs.fill && cs.fill !== 'none' ? cs.fill : cs.stroke && cs.stroke !== 'none' ? cs.stroke : cs.color;
      const shapes = [...ic.querySelectorAll('rect, path')].map((s) => { const c = getComputedStyle(s); return c.fill !== 'none' ? c.fill : c.stroke; });
      const bgc = getComputedStyle(btn).backgroundImage.match(/rgba?\([^)]+\)/g) || [getComputedStyle(btn).backgroundColor];
      const ink = shapes[0] || col; return { txt: btn.textContent.trim(), ink, bg: bgc[bgc.length - 1], ratio: cr(ink, bgc[bgc.length - 1]) };
    }, lumJs);
    // ✓ on green on the Path (mark one step done through the store if no done step exists)
    await go('#/path', 1000);
    R.path = await p.evaluate((lj) => {
      const lum = eval(lj); const cr = (a, c) => { const A = lum(a), C = lum(c); return +((Math.max(A.L, C.L) + 0.05) / (Math.min(A.L, C.L) + 0.05)).toFixed(2); };
      const probe = document.createElement('div'); probe.className = 'ps-step ok'; probe.innerHTML = '<button class="ps-mark">✓</button>'; document.querySelector('#pathBody').append(probe);
      const m = probe.querySelector('.ps-mark'); const cs = getComputedStyle(m); const r = cr(cs.color, cs.backgroundColor); probe.remove();
      const st = document.querySelector('#steps') ? null : null;
      return { checkOnGreen: r };
    }, lumJs);
    // ✓ in the lesson step tabs (done step)
    R.stepOk = await p.evaluate((lj) => {
      const lum = eval(lj); const cr = (a, c) => { const A = lum(a), C = lum(c); return +((Math.max(A.L, C.L) + 0.05) / (Math.min(A.L, C.L) + 0.05)).toFixed(2); };
      const d = document.createElement('div'); d.className = 'steps'; d.innerHTML = '<button class="ok"><i>1</i>x</button>'; document.querySelector('#pathBody').append(d);
      const i = d.querySelector('i'); const ic = getComputedStyle(i, '::after'); const cs = getComputedStyle(i); const bgc = cs.backgroundColor;
      const r = bgc === 'rgba(0, 0, 0, 0)' ? null : cr(ic.color, bgc); d.remove(); return r;
    }, lumJs);
    // 8. largest empty vertical gap on Path and Upload (between the top bar and the bottom/tab bar)
    R.gaps = {};
    for (const r of ['#/path', '#/upload', '#/songs']) {
      await go(r, 900);
      R.gaps[r] = await p.evaluate(() => {
        const scr = [...document.querySelectorAll('.screen')].find((s) => !s.hidden);
        const bar = scr.querySelector('.bar'); const top = bar ? bar.getBoundingClientRect().bottom : 0;
        const tb = document.querySelector('#tabbar'); const bottom = tb && tb.getBoundingClientRect().height && getComputedStyle(tb).display !== 'none' ? tb.getBoundingClientRect().top : innerHeight;
        const boxes = [];
        for (const e of scr.querySelectorAll('*')) {
          if (e.closest('.bar') || e.closest('[hidden]')) continue; const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || +cs.opacity === 0) continue;
          const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue;
          const vis = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) || /^(svg|img|input|button|video|canvas)$/i.test(e.tagName) || (cs.backgroundColor !== 'rgba(0, 0, 0, 0)') || parseFloat(cs.borderTopWidth) > 0 || cs.backgroundImage !== 'none';
          if (vis) boxes.push([Math.max(top, r.top), Math.min(bottom, r.bottom)]);
        }
        boxes.sort((a, c) => a[0] - c[0]); let y = top, gap = 0, at = 0;
        for (const [t, bb] of boxes) { if (bb <= top || t >= bottom) continue; if (t - y > gap) { gap = t - y; at = y; } y = Math.max(y, bb); }
        if (bottom - y > gap) { gap = bottom - y; at = y; }
        return { gap: Math.round(gap), at: Math.round(at), top: Math.round(top), bottom: Math.round(bottom) };
      });
    }
    // 9. native-looking controls: visible details markers and unstyled range inputs on the screens that use them
    R.native = [];
    for (const r of ['#/path', '#/upload', '#/settings', '#/song']) {
      await go(r, 900);
      const n = await p.evaluate(() => {
        const out = [];
        for (const s of document.querySelectorAll('summary')) { if (!s.getBoundingClientRect().width || s.closest('[hidden]')) continue; const cs = getComputedStyle(s); if (cs.display === 'list-item' && cs.listStyleType !== 'none') out.push('summary:' + s.textContent.trim().slice(0, 20)); }
        for (const i of document.querySelectorAll('input[type=range]')) { if (!i.getBoundingClientRect().width || i.closest('[hidden]')) continue; if (getComputedStyle(i).appearance !== 'none' && getComputedStyle(i).webkitAppearance !== 'none') out.push('range:' + (i.id || i.getAttribute('aria-label'))); }
        return out;
      });
      R.native.push(...n.map((x) => r + ' ' + x));
    }
    // 10. rendered font sizes across the main screens
    const sizes = new Set();
    for (const r of ['#/', '#/songs', '#/practice', '#/tuner', '#/path', '#/upload', '#/settings', '#/song', '#/lesson/1/slow', '#/lesson/1/time', '#/daily']) {
      await go(r, 800);
      (await p.evaluate(() => { const s = new Set(); const wk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (wk.nextNode()) { const t = wk.currentNode; if (!t.textContent.trim()) continue; const e = t.parentElement; if (!e || e.closest('[hidden]') || !e.getBoundingClientRect().width) continue; s.add(+parseFloat(getComputedStyle(e).fontSize).toFixed(1)); } return [...s]; })).forEach((x) => sizes.add(x));
    }
    R.renderedSizes = [...sizes].sort((a, c) => a - c);
    await ctx.close();
    console.log(tag, JSON.stringify(R));
  }
  await b.close();
  // checks
  for (const [tag, R] of Object.entries(all)) {
    const phone = !tag.startsWith('820');
    check(R.overflow.length === 0, `${tag} no horizontal overflow`, R.overflow);
    /* A11 (2026-12-13): at 320 px a row's second line wraps rather than being cut, so rows may grow there. */
    if (tag.startsWith('320')) check(R.songs.hmin >= 64 && R.songs.hmax <= 96, `${tag} song rows 64-96 (second line may wrap)`, [R.songs.hmin, R.songs.hmax]);
    else check(R.songs.hmin >= 64 && R.songs.hmax <= 72 && R.songs.hmax - R.songs.hmin <= 4, `${tag} song rows 64-72 within 4`, [R.songs.hmin, R.songs.hmax]);
    check(R.songs.firstTop !== null && R.songs.firstTop <= 170, `${tag} first song row <= 170`, R.songs.firstTop);
    check(R.songs.chevrons === R.songs.n, `${tag} chevron on every song row`, [R.songs.chevrons, R.songs.n]);
    check(R.songs.minFont >= 11, `${tag} songs list text >= 11 px`, R.songs.small);
    check(R.songs.widths.length === 1, `${tag} song rows one width`, R.songs.widths);
    check(R.clsHome < 0.05, `${tag} home layout shift < 0.05`, R.clsHome);
    check(R.clsTuner < 0.05, `${tag} tuner layout shift < 0.05`, R.clsTuner);
    check(Math.abs(R.tunerIdle.card - R.tunerOn.card) <= 2, `${tag} tuner card same height idle/listening`, [R.tunerIdle.card, R.tunerOn.card]);
    check(R.tunerIdle.tilesTop === R.tunerOn.tilesTop, `${tag} tuner tiles do not move`, [R.tunerIdle.tilesTop, R.tunerOn.tilesTop]);
    check(R.tunerOn.noteCents === 0 && R.tunerOn.needleLabels === 0, `${tag} tuner no overlaps`, R.tunerOn);
    check(Array.isArray(R.needle) && R.needle.length === 0, `${tag} tuner needle never covers a label (±70°, ±40°, 0°)`, R.needle);
    check(R.disabled.every((d) => d[2] <= 0.5), `${tag} disabled buttons look disabled`, R.disabled.filter((d) => d[2] > 0.5));
    for (const s of ['listen', 'slow', 'time']) {
      const f = R.foot[s];
      check(Math.max(...f.heights) - Math.min(...f.heights) <= 1 && Math.max(...f.bottoms) - Math.min(...f.bottoms) <= 1, `${tag} lesson foot ${s} equal height/bottom`, f);
      if (!phone) check(Math.abs(f.footBottom - f.vh) <= 2, `${tag} iPad lesson foot ${s} at the bottom`, [f.footBottom, f.vh]);
      if (f.label && /%/.test(f.label)) check(/speed/i.test(f.label), `${tag} speed labelled in ${s}`, f.label);
    }
    check(!R.contrast.warnIsGold, `${tag} --warn differs from --gold`);
    // look A (2026-12-12, design critique round 2, D3): cards have no outline; they stand off the page by value (walnut on
    // ebony), so the round-1 check "card border >= 1.8:1" becomes "no card frame, and the card's own fill steps off the page"
    check(/rgba\(0, 0, 0, 0\)|transparent/.test(R.contrast.frame) && R.contrast.cardOnPage >= 1.07, `${tag} cards stand off the page by value, not a frame`, { frame: R.contrast.frame, cardOnPage: R.contrast.cardOnPage, hairline: R.contrast.borderOnPage });
    check(R.contrast.tab && R.contrast.tab.ratio >= 3, `${tag} selected lesson tab marker >= 3:1`, R.contrast.tab);
    check(R.stop && R.stop.ratio >= 3, `${tag} Stop icon >= 3:1 on its button`, R.stop);
    check(R.path.checkOnGreen >= 3, `${tag} path ✓ on green >= 3:1`, R.path);
    check(R.stepOk === null || R.stepOk >= 3, `${tag} step ✓ >= 3:1`, R.stepOk);
    for (const r of ['#/path', '#/upload']) check(R.gaps[r].gap <= 140, `${tag} ${r} largest empty gap <= 140`, R.gaps[r]);
    check(R.renderedSizes.length <= 14, `${tag} on-screen font sizes <= 14 (11 main screens)`, R.renderedSizes);
    check(R.native.length === 0, `${tag} no native details markers or range tracks`, R.native);
  }
  console.log(fails.length ? `${fails.length} FAIL` : 'ALL PASS');
  process.exit(fails.length ? 1 : 0);
})();
