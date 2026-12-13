// The motion system, measured frame by frame (motion builder, 2026-12-12; MOTION_2, motion builder 2, 2026-12-13: tabs instant,
// push / Back over the old screen, presses a tint, sheets on a spring; style.css "MOTION_2"). Run with Playwright's Node:
//   PWMOD=<.../pw/node_modules/playwright> BASE=http://127.0.0.1:8896/ node tools/lab/ui-tests/motion-system.cjs [out.json]
// Samples the page on every animation frame (requestAnimationFrame), as motion.md's probes did, and reads
// document.getAnimations() (CSS animations, transitions and the View Transition pseudo-elements) with their timing.
// Parts: nav (tab switches, a push into a song and Back), sheet (open and close), toast (in and out), press (every kind of
// tappable thing held 140 ms: its tint, scale and filter), reduce (the same under prefers-reduced-motion), play (a Slowly take with the virtual player:
// no endless animation while practising, no View Transition on Back during a take, the result ring filling, the countdown
// bar draining into In time).
const fs = require('fs');
const { launch, BASE } = require('./lesson-lib.cjs');
const OUT = process.argv[2] || '';
const only = (process.env.PARTS || 'nav,sheet,toast,press,sweep,reduce,play').split(',');
let fails = 0; const res = {};
const check = (ok, what) => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}`); };

const SAMPLER = () => {
  const desc = (a) => { const t = a.effect && a.effect.getTiming ? a.effect.getTiming() : {}; const tg = a.effect && a.effect.target;
    return { name: a.animationName || a.transitionProperty || 'waapi', pseudo: (a.effect && a.effect.pseudoElement) || '', on: tg ? (tg.id || String(tg.className && tg.className.baseVal != null ? tg.className.baseVal : tg.className) || tg.tagName).slice(0, 28) : '',
      dur: typeof t.duration === 'number' ? Math.round(t.duration) : t.duration, ease: t.easing, it: t.iterations }; };
  window.__desc = desc;
  addEventListener('click', () => { window.__clickAt = performance.now(); }, true);
  window.__sample = (sels, ms, extra) => new Promise((done) => {
    const t0 = performance.now(), rows = [], anims = new Map(); let last = t0;
    const f = () => {
      const now = performance.now(), t = now - t0, r = { t: +t.toFixed(1), gap: +(now - last).toFixed(1), sinceTap: window.__clickAt ? Math.round(now - window.__clickAt) : null }; last = now;
      for (const s of sels) { const e = document.querySelector(s); if (!e) { r[s] = null; continue; }
        const cs = getComputedStyle(e), b = e.getBoundingClientRect();
        r[s] = { vis: !e.closest('[hidden]') || cs.display !== 'none' ? cs.display !== 'none' && b.height > 0 : false, op: +(+cs.opacity).toFixed(3), tf: cs.transform === 'none' ? '' : cs.transform, top: Math.round(b.top) }; }
      if (extra) Object.assign(r, extra());
      for (const a of document.getAnimations()) { const d = desc(a), k = d.name + d.pseudo + '@' + d.on; if (!anims.has(k)) anims.set(k, { at: Math.round(t), ...d }); }
      rows.push(r); if (t < ms) requestAnimationFrame(f); else done({ rows, anims: [...anims.values()] });
    };
    requestAnimationFrame(f);
  });
};
const translateY = (tf) => { if (!tf) return 0; const m = /matrix\(([^)]+)\)/.exec(tf); return m ? +(+m[1].split(',')[5]).toFixed(1) : 0; };
const slowFrames = (rows) => rows.slice(1).filter((r) => r.gap > 25).length;
const vtAnims = (s) => s.anims.filter((a) => /view-transition/.test(a.pseudo));
const longest = (rows) => Math.max(0, ...rows.slice(1).map((r) => r.gap));

async function open(rm, seed = {}) {
  const L = await launch({ seed: { song: 'hob-eih', 'ver.hob-eih': 'main', 'mig.main': 1, ...seed } });
  if (rm) await L.p.emulateMedia({ reducedMotion: rm });
  await L.p.addInitScript(SAMPLER); await L.p.evaluate(SAMPLER);
  return L;
}

async function navPart(rm) {
  const { b, p, log } = await open(rm); const R = {};
  await p.goto(BASE + '#/'); await p.waitForTimeout(1500);
  for (const [tab, view] of [['songs', '#songsView'], ['practice', '#practiceView'], ['home', '#home']]) {
    const pr = p.evaluate((v) => window.__sample([v, '.tab-places'], 600, () => { const e = document.querySelector('.tab-places'); const cs = e && getComputedStyle(e, '::before'); return { pill: cs ? cs.transform : '' }; }), view);
    await p.click(`#tabbar [data-tab=${tab}]`); const s = await pr;
    const fi = s.rows.findIndex((r) => r[view] && r[view].vis), first = s.rows[fi + 1];
    const pills = [...new Set(s.rows.map((r) => r.pill))];
    R['tab-' + tab] = { firstVisibleMs: first && first.sinceTap, vt: vtAnims(s).map((a) => `${a.pseudo} ${a.name} ${a.dur}ms ${a.ease}`), other: s.anims.filter((a) => !/view-transition/.test(a.pseudo)).map((a) => `${a.name}@${a.on} ${a.dur}`), slowFrames: slowFrames(s.rows), longestFrame: longest(s.rows), pillSteps: pills.length };
  }
  await p.goto(BASE + '#/songs'); await p.waitForTimeout(900);
  let pr = p.evaluate(() => window.__sample(['#songView', '#songsView'], 600));
  await p.click('#songsView .song-card'); let s = await pr;
  R.push = { firstVisibleMs: (s.rows[s.rows.findIndex((r) => r['#songView'] && r['#songView'].vis) + 1] || {}).sinceTap, vt: vtAnims(s).map((a) => `${a.pseudo} ${a.name} ${a.dur}ms ${a.ease}`), slowFrames: slowFrames(s.rows), longestFrame: longest(s.rows) };
  await p.waitForTimeout(400);
  pr = p.evaluate(() => window.__sample(['#songView', '#songsView'], 600));
  await p.click('#songView:not([hidden]) [data-back]'); s = await pr;
  R.back = { firstVisibleMs: (s.rows[s.rows.findIndex((r) => r['#songsView'] && r['#songsView'].vis) + 1] || {}).sinceTap, vt: vtAnims(s).map((a) => `${a.pseudo} ${a.name} ${a.dur}ms ${a.ease}`), slowFrames: slowFrames(s.rows), longestFrame: longest(s.rows) };
  R.errors = log.slice(0, 5);
  await b.close(); return R;
}

async function sheetPart(rm) {
  const { b, p, log } = await open(rm); const R = {};
  await p.goto(BASE + '#/song'); await p.waitForTimeout(1200);
  const sel = '#svMore';
  let pr = p.evaluate((x) => window.__sample([x, x + ' .sheet-box'], 600, () => ({ focusIn: document.querySelector('#svMore').contains(document.activeElement) })), sel);
  await p.click('#svMoreBtn'); let s = await pr;
  const i0 = s.rows.findIndex((r) => r[sel] && r[sel].vis);
  const focusAt = s.rows.findIndex((r) => r.focusIn);
  R.open = { firstVisibleMs: s.rows[i0] && s.rows[i0].t, firstOpacity: s.rows[i0] && s.rows[i0][sel].op, firstBoxY: s.rows[i0] && translateY(s.rows[i0][sel + ' .sheet-box'].tf),
    boxY: s.rows.slice(i0, i0 + 24).filter((_, k) => k % 3 === 0).map((r) => `${Math.round(r.t - s.rows[i0].t)}:${translateY(r[sel + ' .sheet-box'].tf)}`).join(' '),
    settledMs: (() => { const k = s.rows.findIndex((r, j) => j >= i0 && r[sel + ' .sheet-box'] && translateY(r[sel + ' .sheet-box'].tf) === 0 && r[sel].op === 1); return k >= 0 ? Math.round(s.rows[k].t - s.rows[i0].t) : null; })(),
    minBoxY: Math.min(...s.rows.slice(i0).map((r) => translateY(r[sel + ' .sheet-box'] && r[sel + ' .sheet-box'].tf))),
    boxH: await p.evaluate((x) => Math.round(document.querySelector(x + ' .sheet-box').getBoundingClientRect().height), sel),
    focusFrames: focusAt >= 0 ? focusAt - i0 : null, anims: s.anims.map((a) => `${a.name}${a.pseudo}@${a.on} ${a.dur}ms ${a.ease}`), slowFrames: slowFrames(s.rows) };
  await p.waitForTimeout(300);
  pr = p.evaluate((x) => window.__sample([x, x + ' .sheet-box'], 500), sel);
  await p.keyboard.press('Escape'); s = await pr;
  const gone = s.rows.findIndex((r) => !r[sel] || !r[sel].vis);
  R.close = { goneMs: gone >= 0 ? s.rows[gone].t : null, boxY: s.rows.slice(0, gone > 0 ? gone : 15).filter((_, k) => k % 2 === 0).map((r) => `${Math.round(r.t)}:${translateY(r[sel + ' .sheet-box'].tf)}/${r[sel].op}`).join(' '),
    anims: s.anims.map((a) => `${a.name}@${a.on} ${a.dur}ms ${a.ease}`), clickThrough: await p.evaluate(() => getComputedStyle(document.querySelector('#svMore')).pointerEvents) };
  R.errors = log.slice(0, 5);
  await b.close(); return R;
}

async function toastPart(rm, where = '#/') {
  const { b, p } = await open(rm); const R = {};
  await p.goto(BASE + where); await p.waitForTimeout(1200);
  let pr = p.evaluate(() => window.__sample(['#toast'], 400));
  await p.evaluate(() => { const t = document.querySelector('#toast'); t.textContent = 'Saved'; t.hidden = false; }); let s = await pr;
  const i0 = s.rows.findIndex((r) => r['#toast'] && r['#toast'].vis);
  R.in = { firstOpacity: s.rows[i0] && s.rows[i0]['#toast'].op, firstY: s.rows[i0] && translateY(s.rows[i0]['#toast'].tf), anims: s.anims.map((a) => `${a.name}@${a.on} ${a.dur}ms ${a.ease}`),
    ys: s.rows.slice(i0, i0 + 18).filter((_, k) => k % 3 === 0).map((r) => `${Math.round(r.t - s.rows[i0].t)}:${translateY(r['#toast'].tf)}/${r['#toast'].op}`).join(' ') };
  pr = p.evaluate(() => window.__sample(['#toast'], 400));
  await p.evaluate(() => { document.querySelector('#toast').hidden = true; }); s = await pr;
  const gone = s.rows.findIndex((r) => !r['#toast'].vis);
  R.out = { goneMs: gone >= 0 ? s.rows[gone].t : null, anims: s.anims.map((a) => `${a.name}@${a.on} ${a.dur}ms ${a.ease}`) };
  await b.close(); return R;
}

// [screen, [selector, kind]]: kind tint = a background tint and no movement; card = tint (or a lighter filter) and scale .985;
// brass = darker (filter) and scale .98
const PRESS = [['#/', [['#home .btn.primary', 'brass'], ['#home .td-row .td-main', 'tint'], ['#home button.td-row', 'tint'], ['#home .td-pill', 'tint'], ['#home .icon-btn', 'tint'], ['#tabbar [data-tab=songs]', 'tint'], ['#tabbar .tab-tool', 'tint']]],
  ['#/songs', [['#songsView .song-card', 'tint']]], ['#/practice', [['#practiceView .px-tile', 'card']]],
  ['#/song', [['#songView .sg-rib:not(.sel)', 'tint'], ['#songView .sg-play', 'tint'], ['#songView .icon-btn', 'tint'], ['#songView .btn.primary', 'brass'], ['#songView .sg-row', 'tint'], ['#songView .sg-link', 'tint']]],
  ['#/lesson/1/slow', [['#lesson .steps button:not(.on)', 'tint'], ['#mainBtn', 'brass'], ['#lesson .icon-btn', 'tint'], ['#lesson .loop-btn', 'tint'], ['#lesson .lesson-options summary', 'tint']]],
  ['#/tuner', [['#tunerView .tstr', 'tint'], ['#tunerView .icon-btn', 'tint'], ['#tunerView .tz-ref', 'tint']]],
  ['#/settings', [['#settingsView .srow', 'tint'], ['#settingsView .seg button:not(.on)', 'tint'], ['#settingsView .pchip', 'tint']]],
  ['#/pace', [['#paceView .pace-pick', 'card']]], ['#/quiz', [['#quizView .qz-choice', 'tint'], ['#quizView .qz-play', 'brass']]], ['#/tremolo', [['#tremoloView .vchip', 'tint']]]];
const scaleOf = (tf) => { if (!tf || tf === 'none') return 1; const m = /matrix\(([-\d.e]+)/.exec(tf); return m ? +(+m[1]).toFixed(3) : NaN; };
// the press tint is the registered colour --tap (style.css MOTION_2), painted as a layer; read its alpha (any colour syntax)
const tintOf = (v) => { v = (v || '').trim(); if (!v || v === 'transparent') return 0; let m = /\/\s*([\d.e-]+)\s*\)$/.exec(v); if (m) return +m[1];
  m = /^rgba\(([^)]*)\)/.exec(v); if (m) return +m[1].split(',')[3]; return 1; };
async function pressPart() {
  const { b, p } = await open(null); const R = {};
  for (const [hash, items] of PRESS) {
    await p.goto(BASE + hash); await p.waitForTimeout(900);
    for (const [sel, kind] of items) {
      const e = await p.$(sel + ' >> visible=true'); if (!e) { R[sel] = 'absent'; continue; }
      await e.scrollIntoViewIfNeeded(); const bb = await e.boundingBox(); await p.mouse.move(bb.x + bb.width / 2, bb.y + Math.min(bb.height / 2, 20));
      const read = () => e.evaluate((x) => { const c = getComputedStyle(x); return { tf: c.transform, tap: c.getPropertyValue('--tap'), f: c.filter, tp: c.transitionProperty }; });
      const rest = await read();
      await p.mouse.down(); await p.waitForTimeout(140);   // the 80 ms press-in, with room for a busy machine's late frames
      const held = await read();
      await p.mouse.move(2, 2); await p.mouse.up();
      await p.waitForTimeout(50); const mid = await read();   // on the way back: the tint fades, it does not snap
      R[sel] = { kind, scale: scaleOf(held.tf), restScale: scaleOf(rest.tf), tint: +tintOf(held.tap).toFixed(3), tintRest: +tintOf(rest.tap).toFixed(3), tintBack80: +tintOf(mid.tap).toFixed(3), filter: held.f, fades: /--tap/.test(rest.tp) };
      await p.waitForTimeout(200);
      if (!/^#\/$|songs|practice/.test(hash)) { await p.goto(BASE + hash); await p.waitForTimeout(700); }
    }
  }
  await b.close(); return R;
}

// every visible tappable thing on 12 screens, held with CDP's forced :active (no click, so nothing opens): what it does.
// Pass: no tappable thing moves on a press except the cards (.985) and the brass buttons (.98); everything shows something.
const SWEEP = ['#/', '#/songs', '#/practice', '#/song', '#/lesson/1/slow', '#/tuner', '#/settings', '#/path', '#/upload', '#/pace', '#/echo', '#/quiz', '#/tremolo'];
const TAPPABLE = 'button, summary, a[href], [role=button], label.srow, .song-card, .ptile, .px-tile, .home-row, .srow, .sg-row, .path-row, .path-card, .mw-card, .tool, .lm-opt';
async function sweepPart() {
  const { b, ctx, p } = await open(null); const cdp = await ctx.newCDPSession(p); const out = {};
  await cdp.send('DOM.enable'); await cdp.send('CSS.enable');
  for (const h of SWEEP) {
    await p.goto(BASE + h); await p.waitForTimeout(900);
    const n = await p.evaluate((T) => { let k = 0; document.querySelectorAll('[data-swp]').forEach((e) => e.removeAttribute('data-swp')); for (const e of document.querySelectorAll(T)) { if (e.closest('[hidden]') || e.disabled) continue; const r = e.getBoundingClientRect(); if (!r.width || !r.height || r.bottom < 0 || r.top > innerHeight * 3) continue; e.dataset.swp = ++k; } return k; }, TAPPABLE);
    const { root } = await cdp.send('DOM.getDocument', { depth: -1 });
    for (let k = 1; k <= n; k++) {
      const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: `[data-swp="${k}"]` }); if (!nodeId) continue;
      const read = () => p.evaluate((k) => { const e = document.querySelector(`[data-swp="${k}"]`), c = getComputedStyle(e);
        return { sig: (e.closest('.screen, .sheet, #tabbar') || {}).id + ' ' + e.tagName.toLowerCase() + [...e.classList].map((x) => '.' + x).join(''), tf: c.transform, tap: c.getPropertyValue('--tap'), f: c.filter, bg: c.backgroundColor, col: c.color, sh: c.boxShadow }; }, k);
      const rest = await read();
      await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: ['active'] }); await p.waitForTimeout(120);
      const held = await read();
      await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [] });
      const sc = scaleOf(held.tf) / (scaleOf(rest.tf) || 1), what = [];
      if (tintOf(held.tap) > 0.04) what.push('tint'); if (held.f !== rest.f) what.push('filter'); if (Math.abs(sc - 1) > 0.001) what.push('scale ' + +sc.toFixed(3));
      if (held.tf !== rest.tf && Math.abs(sc - 1) <= 0.001) what.push('moves'); if (held.bg !== rest.bg || held.col !== rest.col || held.sh !== rest.sh) what.push('colour');
      const key = h + ' ' + held.sig; if (!out[key]) out[key] = what.join(' + ') || 'NOTHING';
    }
  }
  await b.close(); return out;
}

async function playPart() {
  const { b, p, log } = await open(null, { 'loop.hob-eih': true });
  const R = {};
  await p.goto(BASE + '#/lesson/1/slow'); await p.waitForTimeout(1300);
  await p.click('#mainBtn'); await p.waitForTimeout(2500);
  R.practising = await p.evaluate(() => document.querySelector('#lesson').classList.contains('practising'));
  R.endless = await p.evaluate(() => document.getAnimations().filter((a) => a.effect.getTiming().iterations === Infinity && a.playState === 'running').map((a) => window.__desc(a)).map((d) => `${d.name}@${d.on} ${d.dur}`));
  R.neckPulse = await p.evaluate(() => { const n = document.querySelector('#neck'); n.classList.add('pulse'); const d = n.querySelector('.dot, .ring'); const c = d ? getComputedStyle(d) : null; const r = c ? `${c.animationName} x${c.animationIterationCount}` : 'no dot'; n.classList.remove('pulse'); return r; });
  R.micDot = await p.evaluate(() => { const c = getComputedStyle(document.querySelector('.mic-dot')); return `${c.animationName} x${c.animationIterationCount} ${c.backgroundColor}`; });
  // wait for the result, then sample the ring and the countdown bar every frame until In time starts
  const got = await p.evaluate(() => new Promise((done) => {
    const t0 = performance.now(); const rows = []; let seen = null;
    const f = () => {
      const now = performance.now(), box = document.querySelector('#result'), up = box && !box.hidden && box.innerText.trim().length > 0;
      if (up && seen == null) seen = now;
      if (seen != null) {
        const c = box.querySelector('.rg-f'), ag = document.querySelector('#againIn');
        const af = ag ? getComputedStyle(ag, '::after') : null;
        rows.push({ t: Math.round(now - seen), dash: c ? getComputedStyle(c).strokeDasharray : '', stroke: c ? getComputedStyle(c).stroke : '', ag: !!ag, bar: af && af.content !== 'none' ? af.transform : '', fill: ag && ag.classList.contains('cd-fill') ? +(ag.getBoundingClientRect().width / ag.parentElement.getBoundingClientRect().width).toFixed(3) : null, anims: document.getAnimations().map((a) => window.__desc(a)).filter((d) => /ring|bloom|drain|r-in|rg/.test(d.name)).map((d) => `${d.name} ${d.dur} ${d.ease}`).join('|'), active: !!(window.__coach && window.__coach.practice.active) });
      }
      if (now - t0 > 45000 || (seen != null && now - seen > 3200)) return done({ rows, seen: seen != null });
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  }));
  const rows = got.rows;
  R.result = got.seen;
  if (got.seen) {
    const dashLen = (d) => +(String(d).split(/[ ,]+/)[0] || '0').replace('px', '');
    const final = Math.max(...rows.map((r) => dashLen(r.dash))), firstFull = rows.find((r) => Math.abs(dashLen(r.dash) - final) < 0.5), at = (ms) => rows.find((r) => r.t >= ms) || {};
    R.ring = { firstDash: rows[0].dash, final, fullAtMs: firstFull && firstFull.t, at: rows.filter((_, k) => k % 6 === 0).slice(0, 8).map((r) => `${r.t}:${dashLen(r.dash).toFixed(0)}`).join(' '), stroke0: rows[0].stroke, stroke300: at(300).stroke, stroke700: at(700).stroke };
    R.anims = [...new Set(rows.map((r) => r.anims).join('|').split('|').filter(Boolean))];
    const ag = rows.filter((r) => r.ag), sx = (tf) => { const m = /matrix\(([\d.e-]+)/.exec(tf || ''); return m ? +(+m[1]).toFixed(3) : tf === 'none' || !tf ? null : tf; };
    // COUNT_IN_BUTTON (lessonui, 2026-12-12): the countdown is now the main button's .cd-fill (#againIn), filling 0 -> 100% linearly,
    // not the old ::after bar draining; read its width share
    const fillAt = (ms) => { const r = ag.find((x) => x.t - ag[0].t >= ms); return r ? r.fill : null; };
    R.countFill = ag.length && ag[0].fill != null ? { at: ag.filter((_, k) => k % 15 === 0).map((r) => `${r.t - ag[0].t}:${r.fill}`).join(' '), mid: fillAt(1000), last: ag[ag.length - 1].fill, rising: ag.every((r, k) => !k || r.fill >= ag[k - 1].fill - 0.002), lastMs: ag[ag.length - 1].t - ag[0].t } : null;
    R.countdown = { shownMs: ag.length ? ag[0].t : null, endMs: ag.length ? ag[ag.length - 1].t : null, bar: ag.filter((_, k) => k % 15 === 0).map((r) => `${r.t - ag[0].t}:${sx(r.bar)}`).join(' '), timeStartedMs: (rows.find((r) => r.active && r.t > (ag.length ? ag[0].t : 0)) || {}).t, barLeftAtLast: ag.length ? sx(ag[ag.length - 1].bar) : null };
  }
  // Back during a take (the In time take that followed): no View Transition, the take stops
  await p.waitForTimeout(1500);
  R.backDuringTake = await p.evaluate(async () => {
    const active = !!(window.__coach && window.__coach.practice.active);
    const pr = window.__sample(['#lesson', '#songView'], 500);
    document.querySelector('#lesson [data-back]').click();
    const s = await pr; return { activeBefore: active, vt: s.anims.filter((a) => /view-transition/.test(a.pseudo)).length, songShownMs: (s.rows.find((r) => r['#songView'] && r['#songView'].vis) || {}).t };
  });
  R.errors = log.slice(0, 5);
  await b.close(); return R;
}

(async () => {
  if (only.includes('nav')) { res.nav = await navPart(null); console.log('nav', JSON.stringify(res.nav, null, 1));
    for (const k of ['tab-songs', 'tab-practice', 'tab-home']) {
      const r = res.nav[k]; check(r.vt.length === 0, `nav ${k}: a tab changes at once, no View Transition (${r.vt.join('; ') || 'none'})`);
      check(r.firstVisibleMs != null && r.firstVisibleMs <= 120, `nav ${k}: new screen painted within 120 ms of the tap (${r.firstVisibleMs} ms; longest frame ${r.longestFrame})`);
    }
    for (const k of ['push', 'back']) {
      const r = res.nav[k], want = k === 'push' ? 'vt-from-right' : 'vt-from-left';
      check(r.vt.some((v) => v.includes('::view-transition-new(root) ' + want + ' 180ms')) && !r.vt.some((v) => v.includes('::view-transition-old(root)')), `nav ${k}: the new screen comes over the old (${want} 180 ms), the old one does not fade (${r.vt.join('; ')})`);
      const lim = k === 'push' ? 400 : 120;   // push: the song page's own first paint takes 240-300 ms with or without motion (measured before)
      check(r.firstVisibleMs != null && r.firstVisibleMs <= lim, `nav ${k}: new screen painted within ${lim} ms of the tap (${r.firstVisibleMs} ms; longest frame ${r.longestFrame})`);
    }
    check(res.nav['tab-practice'].pillSteps > 3, `nav: the tab pill slides (${res.nav['tab-practice'].pillSteps} distinct positions)`);
  }
  if (only.includes('sheet')) { res.sheet = await sheetPart(null); console.log('sheet', JSON.stringify(res.sheet, null, 1));
    check(res.sheet.open.anims.length > 0 && res.sheet.open.firstBoxY > 50, `sheet opens with motion (first frame box y ${res.sheet.open.firstBoxY}, settled ${res.sheet.open.settledMs} ms)`);
    check(res.sheet.open.settledMs != null && res.sheet.open.settledMs >= 200 && res.sheet.open.settledMs <= 330, `sheet settles in 200-330 ms (${res.sheet.open.settledMs}; the spring is 260 ms)`);
    check(res.sheet.open.minBoxY != null && res.sheet.open.minBoxY >= -0.012 * res.sheet.open.boxH, `sheet: the spring overshoots under 1.2% of its height (lowest y ${res.sheet.open.minBoxY} of ${res.sheet.open.boxH} px)`);
    check(res.sheet.open.firstOpacity === 1, `sheet: the sheet itself does not fade, only the backdrop (first opacity ${res.sheet.open.firstOpacity})`);
    check(res.sheet.open.focusFrames != null && res.sheet.open.focusFrames <= 2, `sheet: focus moves in within 2 frames (${res.sheet.open.focusFrames})`);
    check(res.sheet.close.goneMs != null && res.sheet.close.goneMs >= 140 && res.sheet.close.goneMs <= 240, `sheet leaves in 140-240 ms (${res.sheet.close.goneMs}; 180 ms)`);
  }
  if (only.includes('toast')) { res.toast = await toastPart(null); res.toastLesson = await toastPart(null, '#/lesson/1/slow'); console.log('toast', JSON.stringify([res.toast, res.toastLesson], null, 1));
    check(res.toast.in.anims.length > 0 && res.toast.in.firstY > 2 && res.toast.in.firstY <= 6, `toast fades in with a drift of 6 px at most (first y ${res.toast.in.firstY}, op ${res.toast.in.firstOpacity})`);
    check(res.toastLesson.in.firstY < -2 && res.toastLesson.in.firstY >= -6, `toast in a lesson drifts from the top, 6 px at most (first y ${res.toastLesson.in.firstY})`);
    check(res.toast.out.goneMs != null && res.toast.out.goneMs >= 100 && res.toast.out.goneMs <= 200, `toast leaves in 100-200 ms (${res.toast.out.goneMs})`);
  }
  if (only.includes('press')) { res.press = await pressPart(); console.log('press', JSON.stringify(res.press, null, 1));
    for (const [k, v] of Object.entries(res.press)) {
      if (v === 'absent') { console.log(`      (press ${k}: not on the page)`); continue; }
      const dark = /brightness\(0\.9/.test(v.filter), light = /brightness\(1\.0/.test(v.filter);
      if (v.kind === 'tint') check(v.tint > 0.04 && v.scale === v.restScale && v.fades && v.tintBack80 < v.tint && v.tintBack80 > 0, `press ${k}: a tint (${v.tint}), no movement (scale ${v.scale}), fading back (${v.tintBack80} 50 ms after release)`);
      if (v.kind === 'card') check((v.tint > 0.04 || light) && Math.abs(v.scale - 0.985) < 0.002, `press ${k}: a card tint (${v.tint || v.filter}) and scale ${v.scale} (want .985)`);
      if (v.kind === 'brass') check(dark && Math.abs(v.scale - 0.98) < 0.002 && v.tint === 0, `press ${k}: darker (${v.filter}) and scale ${v.scale} (want .98), no tint layer`);
    }
  }
  if (only.includes('sweep')) { res.sweep = await sweepPart(); const v = Object.entries(res.sweep);
    const moving = v.filter(([k, w]) => /scale|moves/.test(w) && !/scale 0\.98(5)?$/.test(w.replace(/.*(scale [\d.]+).*/, '$1')) || /moves/.test(w));
    // the lesson's note chips belong to the lesson builder (style-lesson.css): their press is a proposal in build-motion.md
    const LESSON_OWNED = /lesson button\.chip/;
    const none = v.filter(([k, w]) => w === 'NOTHING' && !LESSON_OWNED.test(k)), scaled = v.filter(([, w]) => /scale/.test(w));
    console.log('sweep', JSON.stringify(res.sweep, null, 1));
    check(moving.length === 0, `sweep: ${v.length} kinds of tappable things on ${SWEEP.length} screens; none moves on a press beyond .985 / .98 (${moving.map(([k, w]) => k + ': ' + w).join('; ') || 'none'})`);
    check(none.length === 0, `sweep: every one shows a press (${none.map(([k]) => k).join('; ') || 'all do'}; the lesson's note chips are left to the lesson builder: ${v.filter(([k]) => LESSON_OWNED.test(k)).map(([, w]) => w).join(', ') || 'none seen'})`);
    console.log(`      sweep: ${v.filter(([, w]) => /tint/.test(w)).length} tint, ${scaled.length} scale (${scaled.map(([k, w]) => k.split(' ').pop() + ' ' + w).join(', ')})`);
  }
  if (only.includes('reduce')) {
    const nav = await navPart('reduce'), sheet = await sheetPart('reduce'), toast = await toastPart('reduce');
    res.reduce = { nav, sheet, toast }; console.log('reduce', JSON.stringify(res.reduce, null, 1));
    check(['tab-songs', 'push', 'back'].every((k) => nav[k].vt.length === 0), 'reduce: no View Transitions');
    check(sheet.open.firstBoxY === 0, `reduce: the sheet is in place in its first frame (box y ${sheet.open.firstBoxY})`);
    check(toast.in.firstY === 0, `reduce: the toast does not slide (y ${toast.in.firstY})`);
  }
  if (only.includes('play')) { res.play = await playPart(); console.log('play', JSON.stringify(res.play, null, 1));
    const P = res.play;
    check(P.practising && P.endless.length === 0, `play: no endless animation while practising (${P.endless.join(', ') || 'none'})`);
    check(/x1$/.test(P.neckPulse), `play: the neck target pulses once at most (${P.neckPulse})`);
    if (P.ring) check(P.ring.fullAtMs >= 500 && P.ring.fullAtMs <= 700, `play: the result ring fills in 500-700 ms (full at ${P.ring.fullAtMs} ms; ${P.ring.at})`);
    if (P.ring) check(P.ring.stroke300 !== P.ring.stroke700, `play: a full ring turns green as it closes (300 ms ${P.ring.stroke300}, 700 ms ${P.ring.stroke700})`);
    if (P.countFill) check(P.countFill.rising && P.countFill.mid > 0.35 && P.countFill.mid < 0.65 && P.countFill.last > 0.9, `play: the countdown fill on the button grows linearly to full as In time starts (${P.countFill.at}; at 1 s ${P.countFill.mid}, last ${P.countFill.last} at ${P.countFill.lastMs} ms)`);
    else if (P.countdown) check(P.countdown.bar && /:0\.[0-9]/.test(P.countdown.bar) && P.countdown.barLeftAtLast < 0.06, `play: the countdown bar drains linearly to empty as In time starts (${P.countdown.bar}; left at the last frame ${P.countdown.barLeftAtLast}; In time at ${P.countdown.timeStartedMs} ms)`);
    check(P.backDuringTake.activeBefore && P.backDuringTake.vt === 0, `play: Back during a take has no View Transition (active ${P.backDuringTake.activeBefore}, vt ${P.backDuringTake.vt})`);
  }
  if (OUT) fs.writeFileSync(OUT, JSON.stringify(res, null, 1));
  console.log(fails ? `${fails} FAIL` : 'ALL PASS');
  process.exit(0);
})();
