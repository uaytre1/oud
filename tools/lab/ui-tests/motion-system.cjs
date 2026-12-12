// The motion system, measured frame by frame (motion builder, 2026-12-12; motion.md fixes 6-14). Run with Playwright's Node:
//   PWMOD=<.../pw/node_modules/playwright> BASE=http://127.0.0.1:8896/ node tools/lab/ui-tests/motion-system.cjs [out.json]
// Samples the page on every animation frame (requestAnimationFrame), as motion.md's probes did, and reads
// document.getAnimations() (CSS animations, transitions and the View Transition pseudo-elements) with their timing.
// Parts: nav (tab switches, a push into a song and Back), sheet (open and close), toast (in and out), press (every kind of
// tappable thing held 250 ms), reduce (the same under prefers-reduced-motion), play (a Slowly take with the virtual player:
// no endless animation while practising, no View Transition on Back during a take, the result ring filling, the countdown
// bar draining into In time).
const fs = require('fs');
const { launch, BASE } = require('./lesson-lib.cjs');
const OUT = process.argv[2] || '';
const only = (process.env.PARTS || 'nav,sheet,toast,press,reduce,play').split(',');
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

const PRESS = [['#/', ['#home .btn.primary', '#home .td-main', '#home .td-pill', '#home .home-row', '#tabbar [data-tab=songs]', '#tabbar .tab-tool']],
  ['#/songs', ['#songsView .song-card']], ['#/practice', ['#practiceView .ptile', '#practiceView .px-tile']],
  ['#/song', ['#songView .sg-rib', '#songView .sg-play', '#songView .icon-btn', '#songView .btn.primary', '#songView .sg-row']],
  ['#/lesson/1/slow', ['#lesson .steps button', '#mainBtn', '#lesson .icon-btn']], ['#/tuner', ['#tunerView .btn', '#tunerView .tstr', '#tunerView .icon-btn']], ['#/settings', ['#settingsView .srow', '#settingsView .seg button']]];
async function pressPart() {
  const { b, p } = await open(null); const R = {};
  for (const [hash, sels] of PRESS) {
    await p.goto(BASE + hash); await p.waitForTimeout(900);
    for (const sel of sels) {
      const e = await p.$(sel); if (!e || !(await e.isVisible().catch(() => false))) { R[sel] = 'absent'; continue; }
      const bb = await e.boundingBox(); await p.mouse.move(bb.x + bb.width / 2, bb.y + Math.min(bb.height / 2, 20));
      const before = await e.evaluate((x) => getComputedStyle(x).transform);
      await p.mouse.down(); await p.waitForTimeout(90);
      const at90 = await e.evaluate((x) => { const c = getComputedStyle(x); return { tf: c.transform, dur: c.transitionDuration.split(',')[0], bg: c.backgroundColor }; });
      await p.mouse.move(2, 2); await p.mouse.up();
      R[sel] = { rest: before === 'none' ? '' : before, held: at90.tf === 'none' ? '' : at90.tf.replace(/matrix\(([\d.]+), 0, 0, ([\d.]+), [-\d.]+, [-\d.]+\)/, 'scale($1)'), dur: at90.dur };
      await p.waitForTimeout(120);
      if (!/^#\/$|songs|practice/.test(hash)) { await p.goto(BASE + hash); await p.waitForTimeout(700); }
    }
  }
  await b.close(); return R;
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
    for (const k of ['tab-songs', 'tab-practice', 'tab-home', 'push', 'back']) {
      const r = res.nav[k]; check(r.vt.length > 0, `nav ${k}: a View Transition runs (${r.vt.join('; ') || 'none'})`);
      const lim = k === 'push' ? 400 : 120;   // push: the song page's own first paint takes 240-300 ms with or without motion (measured before)
      check(r.firstVisibleMs != null && r.firstVisibleMs <= lim, `nav ${k}: new screen painted within ${lim} ms of the tap (${r.firstVisibleMs} ms; longest frame ${r.longestFrame})`);
    }
    check(res.nav['tab-practice'].pillSteps > 3, `nav: the tab pill slides (${res.nav['tab-practice'].pillSteps} distinct positions)`);
  }
  if (only.includes('sheet')) { res.sheet = await sheetPart(null); console.log('sheet', JSON.stringify(res.sheet, null, 1));
    check(res.sheet.open.anims.length > 0 && res.sheet.open.firstBoxY > 50, `sheet opens with motion (first frame box y ${res.sheet.open.firstBoxY}, settled ${res.sheet.open.settledMs} ms)`);
    check(res.sheet.open.settledMs != null && res.sheet.open.settledMs >= 250 && res.sheet.open.settledMs <= 400, `sheet settles in 250-400 ms (${res.sheet.open.settledMs})`);
    check(res.sheet.open.focusFrames != null && res.sheet.open.focusFrames <= 2, `sheet: focus moves in within 2 frames (${res.sheet.open.focusFrames})`);
    check(res.sheet.close.goneMs != null && res.sheet.close.goneMs >= 150 && res.sheet.close.goneMs <= 280, `sheet leaves in 150-280 ms (${res.sheet.close.goneMs})`);
  }
  if (only.includes('toast')) { res.toast = await toastPart(null); res.toastLesson = await toastPart(null, '#/lesson/1/slow'); console.log('toast', JSON.stringify([res.toast, res.toastLesson], null, 1));
    check(res.toast.in.anims.length > 0 && res.toast.in.firstY > 5, `toast rises in (first y ${res.toast.in.firstY}, op ${res.toast.in.firstOpacity})`);
    check(res.toastLesson.in.firstY < -5, `toast in a lesson drops in from the top (first y ${res.toastLesson.in.firstY})`);
    check(res.toast.out.goneMs != null && res.toast.out.goneMs >= 100 && res.toast.out.goneMs <= 200, `toast leaves in 100-200 ms (${res.toast.out.goneMs})`);
  }
  if (only.includes('press')) { res.press = await pressPart(); console.log('press', JSON.stringify(res.press, null, 1));
    for (const [k, v] of Object.entries(res.press)) if (v !== 'absent') check(v.dur !== '0s' && (/scale\(0\.9[4-8]/.test(v.held) || /matrix/.test(v.held)), `press ${k}: held ${v.held || 'nothing'} (${v.dur})`);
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
    check(/x1|x2/.test(P.neckPulse), `play: the neck target pulses a set number of times (${P.neckPulse})`);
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
