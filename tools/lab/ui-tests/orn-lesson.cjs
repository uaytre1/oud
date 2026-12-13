// Ornaments in lessons (ornaments phase 4, 2026-12-13): a small made song whose main notes carry each kind of ornament
// (grace in the same stroke, grace with its own pick, mordent, pair trill), listed as a My song (oudcoach.testSong, as
// tools/run_test.js MYSONG does), checked in the real page:
//   marks   every chip / lane chip / big card of a note with an ornament shows its mark with words for VoiceOver; the mark is
//           on screen (not clipped, not under anything), at least 15 px, never over a note's name or a count; no page scroll
//   slow    Slowly, the judge fed directly (practice.waitNote, exact): the ornament's own pitches before / around the main
//           note are no mistake and do not move on; the same picks on the song WITHOUT its ornaments are mistakes (so the
//           check can fail); a grace in one stroke heard as its neighbour then a slide to the main note counts
//   slowvp  Slowly with sound (a virtual player into the mic, the app's computer oud, sharp attacks): each line played with
//           and without its ornaments: complete, 0 mistakes; the song without its ornament fields, played with them: mistakes
//   time    In time, the judge fed directly at each note's time (exact): the main notes plus the ornaments' notes (the
//           app's own schedule, js/plucks.js ornamentNotes): every main note found, no extras, no red / amber / missed
//           chip; without ornament fields the same playing gives extras or reds (so the check can fail)
//   timevp  In time by sound (INFO only: the fake mic misses some of the computer oud's picks even with no ornament, see
//           docs/memory/teaching-and-ui/testing.md "Fake-mic limits")
//   listen  Listen: the pluck voices started (AudioBufferSourceNode.start) with and without the ornament fields: the
//           difference is exactly the ornaments' extra notes
// usage: PWMOD=<.../pw/node_modules/playwright> BASE=http://127.0.0.1:8982/ node tools/lab/ui-tests/orn-lesson.cjs <shot dir> [parts] [sizes]
const fs = require('fs');
const { chromium } = require(process.env.PWMOD || 'playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8982/';
const [shots = '', partsArg = 'marks,slow,slowvp,time,timevp,listen', sizesArg = '390x844,375x667,320x568,820x1180'] = process.argv.slice(2);
const PARTS = new Set(partsArg.split(','));
const SIZES = sizesArg.split(',').map((x) => x.split('x').map(Number));
if (shots) fs.mkdirSync(shots, { recursive: true });
setTimeout(() => { console.log('GUARD TIMEOUT'); process.exit(2); }, 480000);
let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`); if (!ok) fails++; };

const G = { kind: 'grace', midi: 59, len: 0.07, way: 'same' };
const GO = { kind: 'grace', midi: 59, len: 0.08, way: 'own' };
const M = { kind: 'mordent', midi: 62, len: 0.06, way: 'same' };
const T = { kind: 'trill', midi: 62, len: 0.5, way: 'pair', notes: 6, rate: 10 };
const notes = (orn) => [[0, 'la', 1], [1, 'do', 1, '', G], [2, 'sol', 1], [3, 'do', 1, '', M], [4, 'siN', 1],
  [5, 'do', 2, '', T], [6.5, 'sol', 2], [7.5, 'do', 2, '', GO], [8.5, 'la', 2]].map((n) => (orn ? n : n.slice(0, 4)));
const song = (orn = true) => ({ id: 'orn-test', title: 'Ornament test', titleEn: 'My song', artist: '', part: 'Whole recording', mine: true,
  maqam: 'Ajam on do', maqamSure: true, made: '2026-12-13', maqamRead: { family: 'ajam', tonic: 'do', or: null },
  versions: [{ id: 'upload', name: 'My oud notes', about: 'test', source: 'test', passes: [{ id: 'p1', title: 'Whole recording', end: 10, notes: notes(orn), ...(orn ? { ornaments: 4 } : {}) }] }] });

// the virtual player: the mic is a stream this page plays into with the app's computer oud (sharp attacks: heard as picks)
const VP = () => {
  const vp = window.__ovp = { mode: 'off', gap: 1.6, played: [], withOrn: true };
  let ready = null;
  async function setup() {
    const A = await import('/js/audio.js'); const P = await import('/js/plucks.js');
    const ac = A.audioCtx(), dest = ac.createMediaStreamDestination(), g = ac.createGain(); g.connect(dest);
    vp.ac = ac; vp.play = A.oudInto(ac, g); vp.orn = P.ornamentNotes; return dest;
  }
  navigator.mediaDevices.getUserMedia = async () => { if (!ready) ready = setup(); const d = await ready; return d.stream.clone(); };
  // the notes one main note is played as: itself, or with its ornament (the app's own schedule), times from its start
  const asPlayed = (n, dur) => (vp.withOrn && n.orn ? vp.orn([{ ...n, t: 0, dur }]) : [{ ...n, t: 0, dur }]).map((x) => ({ dt: x.t, midi: x.midi, soft: !!x.ornSoft }));
  let nextAt = 0, lastStart = null;
  setInterval(() => {
    const c = window.__coach; if (!c || !vp.ac || vp.mode === 'off') return;
    const pr = c.practice, now = vp.ac.currentTime;
    if (!pr || !pr.active) { lastStart = null; return; }
    if (pr.mode === 'wait' && vp.mode === 'slow') {
      if (!pr.list || pr.wi >= pr.list.length || now < nextAt) return;
      const g = pr.list[pr.wi], n = (g.notes || [g]).find((x) => x.orn) || g;
      for (const x of asPlayed(n, 1.2)) { const t = now + 0.05 + Math.max(0, x.dt + (n.orn && n.orn.way === 'own' ? 0.1 : 0)); vp.play(x.midi, t, 0.9, x.soft ? 0.6 : 0.9); vp.played.push({ t: +t.toFixed(2), m: x.midi, wi: pr.wi }); }
      nextAt = now + vp.gap;
    }
    if (pr.mode === 'along' && vp.mode === 'time' && pr.alongStart != null && pr.alongStart !== lastStart) {
      lastStart = pr.alongStart;
      for (const g of pr.groups || []) for (const n of g.notes || [g]) {
        if (n.grace) continue;
        for (const x of asPlayed(n, n.dur || 0.5)) {
          const when = pr.alongStart + (n.t + x.dt - pr.base) / pr.alongSpeed + 0.01;
          if (when > now) { vp.play(x.midi, when, 0.5 / pr.alongSpeed, x.soft ? 0.6 : 0.9); vp.played.push({ t: +when.toFixed(2), m: x.midi }); }
        }
      }
    }
  }, 40);
};

async function open(w, h, { orn = true, vp = true, countStarts = false } = {}) {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: w < 760 });
  await ctx.grantPermissions(['microphone'], { origin: BASE.replace(/\/$/, '') });
  const seed = { introSeen: true, seenIntro: true, modeAsked: true, song: 'orn-test', 'ver.orn-test': 'upload', 'loop.orn-test': false, 'mig.main': 1, testSong: song(orn), listenSpeed: 1, myOudPlayback: true };
  await ctx.addInitScript((seed) => { for (const [k, v] of Object.entries(seed)) localStorage.setItem('oudcoach.' + k, JSON.stringify(v)); }, seed);
  if (vp) await ctx.addInitScript(VP);
  if (countStarts) await ctx.addInitScript(() => { const s0 = AudioBufferSourceNode.prototype.start; window.__starts = []; AudioBufferSourceNode.prototype.start = function (...a) { window.__starts.push(a[0] || 0); return s0.apply(this, a); }; });
  const p = await ctx.newPage(); const log = [];
  p.on('pageerror', (e) => log.push('PAGEERROR ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') log.push('CONSOLE ' + m.text()); });
  return { b, p, log };
}
const go = async (p, hash, ms = 900) => { await p.goto(BASE + hash); await p.waitForTimeout(ms); };

// ------------------------------------------------------------------ marks
const MARKS = () => {
  const box = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height }; };
  const cut = (a, c) => Math.max(0, Math.min(a.r, c.r) - Math.max(a.l, c.l)) * Math.max(0, Math.min(a.b, c.b) - Math.max(a.t, c.t));
  const shown = (e) => e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[hidden]');
  const all = [...document.querySelectorAll('#lesson .orn')].filter((e) => e.getClientRects().length && !e.closest('[hidden]'));   // lane chips off the lane count too
  const marks = all.filter(shown);
  const nameBox = (e) => { const m = e.querySelector(':scope > .orn'); if (!m) return box(e); const r = document.createRange(); r.setStart(e, 0); r.setEndBefore(m); return box(r); };   // the name's own text, not the mark inside its line
  const names = [...document.querySelectorAll('#lesson .chip .ar, #lesson .lchip .ar, #bigNote')].filter((e) => shown(e) && !e.closest('.orn')).map(nameBox);
  const counts = [...document.querySelectorAll('#lesson .chip .x, #lesson .lchip .x')].filter(shown).map(box);
  const out = { n: all.length, shownN: marks.length, labels: all.map((m) => m.getAttribute('aria-label')), small: 0, over: [], hidden: 0, kinds: all.map((m) => m.className.replace('orn orn-', '')) };
  for (const m of marks) {
    const b = box(m);
    for (const e of m.querySelectorAll('*')) if (e.namespaceURI !== 'http://www.w3.org/2000/svg' && e.textContent.trim() && parseFloat(getComputedStyle(e).fontSize) < 15) out.small++;
    if (m.textContent.trim() && parseFloat(getComputedStyle(m).fontSize) < 15) out.small++;
    names.forEach((nb) => { if (cut(b, nb) > 2) out.over.push(`${m.getAttribute('aria-label')} over a name`); });
    counts.forEach((cb) => { if (cut(b, cb) > 2) out.over.push(`${m.getAttribute('aria-label')} over a count`); });
    marks.forEach((o) => { if (o !== m && cut(b, box(o)) > 2) out.over.push('mark over mark'); });
    const x = Math.min(innerWidth - 1, Math.max(0, b.l + b.w / 2)), y = Math.min(innerHeight - 1, Math.max(0, b.t + b.h / 2));
    if (b.l + b.w / 2 < 0 || b.l + b.w / 2 > innerWidth) continue;   // a chip scrolled sideways out of the row (not on screen by design)
    m.style.pointerEvents = 'auto'; const hit = document.elementFromPoint(x, y); m.style.pointerEvents = '';   // the mark lets taps through to its chip
    if (!hit || !(m === hit || m.contains(hit))) out.hidden++;
  }
  { const bo = document.querySelector('#bigOrn .orn'); out.big = bo && shown(bo) ? bo.getAttribute('aria-label') : null; }
  out.scroll = document.scrollingElement.scrollHeight > innerHeight + 1;
  return out;
};
async function marks() {
  for (const [w, h] of SIZES) {
    const { b, p, log } = await open(w, h, { vp: true });
    for (const [line, step, want] of [[1, 'listen', 2], [2, 'listen', 2], [1, 'slow', 2], [2, 'slow', 2], [1, 'time', 2], [2, 'time', 2]]) {
      await go(p, `#/lesson/${line}/${step}`);
      const r = await p.evaluate(MARKS);
      const chips = r.n - (r.big ? 1 : 0);
      check(chips === want && !r.small && !r.over.length && !r.hidden && !r.scroll,
        `${w}x${h} ${step} line ${line}: ${chips} marks (want ${want}: ${r.kinds.join(', ')}), under 15 px ${r.small}, overlaps ${r.over.length ? r.over.join('; ') : 0}, covered/clipped ${r.hidden}, page scroll ${r.scroll}`);
      if (shots) await p.screenshot({ path: `${shots}/orn-${w}x${h}-${step}-${line}.png` });
    }
    // the big card: tap the grace chip (not practising: it shows that note), then start Slowly and play to the mordent
    await go(p, '#/lesson/1/slow');
    await p.locator('#strip .chip').nth(1).click(); await p.waitForTimeout(500);
    let r = await p.evaluate(MARKS);
    check(r.big === 'with a grace note ' + (await p.evaluate(() => document.querySelector('#bigOrn .orn-ar').textContent)) && !r.over.length && !r.hidden, `${w}x${h} big card on the grace's main note: "${r.big}"`);
    if (shots) await p.screenshot({ path: `${shots}/orn-${w}x${h}-big-grace.png` });
    await p.locator('#strip .chip').nth(0).click(); await p.waitForTimeout(500);
    r = await p.evaluate(MARKS); check(!r.big, `${w}x${h} big card on a plain note: no mark`);
    await go(p, '#/lesson/2/slow'); await p.locator('#strip .chip').nth(0).click(); await p.waitForTimeout(500);
    r = await p.evaluate(MARKS); check(/^with a trill with /.test(r.big || '') && !r.hidden, `${w}x${h} big card on the trill's main note: "${r.big}"`);
    if (shots) await p.screenshot({ path: `${shots}/orn-${w}x${h}-big-trill.png` });
    if (log.length) { console.log('LOG', log.slice(0, 5)); fails++; }
    await b.close();
  }
}

// ------------------------------------------------------------------ Slowly, the judge fed directly
async function slowDirect(orn, seq) {
  const { b, p, log } = await open(390, 844, { orn });
  await go(p, '#/lesson/1/slow');
  await p.click('#mainBtn'); await p.waitForTimeout(800);
  const out = await p.evaluate(async (seq) => {
    const c = window.__coach, pr = c.practice, L = c.listener, trace = [];
    for (const [midi, after, extra] of seq) {
      await new Promise((r) => setTimeout(r, after * 1000));
      pr.waitNote({ t: L.now(), midi, rise: 30, lvl: 20, spread: 0.1, conf: 1, ...(extra || {}) });
      trace.push(`${midi}${extra && extra.legato ? 'L' : ''}->wi${pr.wi}`);
    }
    await new Promise((r) => setTimeout(r, 700));
    return { wi: pr.wi, of: pr.list.length, complete: !!pr.complete, errors: pr.errors, misses: pr.missesAll || 0, mistakes: (pr.waitMistakes || []).map((m) => `${m.expected}<-${m.heard}`), orn: pr.ornHeard || 0, trace };
  }, seq);
  if (log.length) { console.log('LOG', log.slice(0, 5)); fails++; }
  await b.close();
  return out;
}
async function slow() {
  // line 1: la · do (grace سي, one stroke) · sol · do (mordent ري) · سي
  const withOrn = [[57, 0.1], [59, 0.9], [60, 0.08], [55, 0.9], [60, 0.9], [62, 0.06], [60, 0.06], [59, 0.9]];
  const without = [[57, 0.1], [60, 0.9], [55, 0.9], [60, 0.9], [59, 0.9]];
  const slur = [[57, 0.1], [59, 0.9], [60, 0.09, { legato: true, rise: undefined, lvl: undefined, conf: 0.6 }], [55, 0.9], [60, 0.9], [59, 0.9]];
  // a beginner's slow ornaments (0.35-0.4 s apart: past PRE_PICK_WAIT's 0.2 s, so without the ornament fields they are mistakes)
  const slowOrn = [[57, 0.1], [59, 0.9], [60, 0.4], [55, 0.9], [60, 0.9], [62, 0.35], [60, 0.35], [59, 0.9]];
  const a = await slowDirect(true, withOrn), b2 = await slowDirect(true, without), c = await slowDirect(false, slowOrn), d = await slowDirect(true, slur), e = await slowDirect(false, slur), f = await slowDirect(true, slowOrn), g0 = await slowDirect(false, withOrn);
  console.log(JSON.stringify({ withOrn: a, without: b2, noFieldsSlowOrn: c, slur: d, noFieldsSlur: e, slowOrn: f, noFieldsFastOrn: g0 }));
  check(a.complete && a.errors === 0 && a.misses === 0 && a.orn === 3, `Slowly with the ornaments played: complete, ${a.errors} mistakes, ${a.orn} ornament picks let off (${a.trace.join(' ')})`);
  check(b2.complete && b2.errors === 0, `Slowly without the ornaments played: complete, ${b2.errors} mistakes`);
  check(f.complete && f.errors === 0 && f.misses === 0, `Slowly with slow ornaments (0.35-0.4 s apart): complete, ${f.misses} mistakes, ${f.orn} let off (${f.trace.join(' ')})`);
  check(c.misses >= 2, `the slow ornaments on the song without its ornament fields: ${c.misses} mistakes (${c.mistakes.join(', ')}): the check can fail`);
  console.log(`INFO  fast ornaments (0.06-0.08 s) on the song without its ornament fields: ${g0.misses} mistakes (PRE_PICK_WAIT and "still ringing" already let them off)`);
  check(d.complete && d.errors === 0, `a one-stroke grace heard as سي then a slide to دو: complete, ${d.errors} mistakes (${d.trace.join(' ')})`);
  check(!e.complete || e.errors > 0, `the slide without the ornament field is not taken as the note (${e.trace.join(' ')}, errors ${e.errors}, complete ${e.complete})`);
  // line 2: do (pair trill with ري) · sol · do (own grace سي) · la
  const { b, p } = await open(390, 844, { orn: true });
  await go(p, '#/lesson/2/slow'); await p.click('#mainBtn'); await p.waitForTimeout(800);
  const r = await p.evaluate(async () => {
    const c = window.__coach, pr = c.practice, L = c.listener;
    const send = async (midi, after) => { await new Promise((r) => setTimeout(r, after * 1000)); pr.waitNote({ t: L.now(), midi, rise: 30, lvl: 20, spread: 0.1, conf: 1 }); };
    await send(60, 0.1); for (let i = 0; i < 5; i++) await send(i % 2 ? 60 : 62, 0.1);
    await send(55, 0.9); await send(59, 0.9); await send(60, 0.08); await send(57, 0.9);
    await new Promise((r) => setTimeout(r, 700));
    return { complete: !!pr.complete, errors: pr.errors, misses: pr.missesAll || 0, orn: pr.ornHeard || 0 };
  });
  check(r.complete && r.errors === 0 && r.misses === 0, `Slowly line 2 (trill ري and an own-pick grace): complete, ${r.misses} mistakes, ${r.orn} ornament picks let off`);
  await b.close();
}

// ------------------------------------------------------------------ Slowly and In time with sound
async function play(step, line, { orn = true, withOrn = true, secs = 20 } = {}) {
  const { b, p, log } = await open(390, 844, { orn });
  await go(p, `#/lesson/${line}/${step}`);
  if (step === 'time') { await p.click('#lessonOptions summary').catch(() => {}); await p.click('#speedSeg button:text-is("100%")').catch(() => {}); await p.waitForTimeout(300); await p.keyboard.press('Escape').catch(() => {}); }
  await p.evaluate(({ step, withOrn }) => { window.__ovp.mode = step; window.__ovp.withOrn = withOrn; }, { step, withOrn });
  await p.click('#mainBtn');
  let out = null;
  for (let k = 0; k < secs * 4; k++) {
    await p.waitForTimeout(250);
    out = await p.evaluate(() => { const c = window.__coach, pr = c.practice; return { active: pr.active, complete: !!pr.complete, wi: pr.wi, errors: pr.errors, misses: pr.missesAll || 0, orn: pr.ornHeard || 0, res: c.lastResult ? { score: c.lastResult.score, extras: c.lastResult.extras.length, ornHeard: c.lastResult.ornHeard || 0, items: c.lastResult.items.map((it) => `${it.ref.ar}=${it.status}`) } : null, lane: (c.lane.groups || []).map((g) => g.state || '-').join(' '), heard: (pr.heardAll || []).length, heardAt: (pr.heardAll || []).map((n) => `${(n.t - (pr.alongStart || 0)).toFixed(2)}:${n.midi.toFixed(1)}${n.legato ? 'L' : ''}${n.weak ? 'w' : ''}`).join(' '), vp: (window.__ovp.played || []).map((x) => `${(x.t - (pr.alongStart || 0)).toFixed(2)}:${x.m}`).join(' '), speed: pr.alongSpeed }; });
    if (step === 'slow' && out.complete) break;
    if (step === 'time' && out.res && !out.active) break;
  }
  if (log.length) { console.log('LOG', log.slice(0, 5)); fails++; }
  await b.close();
  return out;
}
async function slowvp() {
  for (const line of [1, 2]) {
    const a = await play('slow', line, { withOrn: true }), c = await play('slow', line, { withOrn: false }), d = await play('slow', line, { orn: false, withOrn: true });
    console.log(JSON.stringify({ line, withOrn: a, plain: c }));
    check(a.complete && a.misses === 0, `Slowly line ${line} by sound, played with its ornaments: complete ${a.complete}, ${a.misses} mistakes, ${a.orn} ornament picks let off, ${a.heard} picks heard`);
    check(c.complete && c.misses === 0, `Slowly line ${line} by sound, played without them: complete ${c.complete}, ${c.misses} mistakes`);
    console.log(`INFO  Slowly line ${line} by sound, the song without its ornament fields, played with the ornaments: ${d.misses} mistakes, complete ${d.complete}`);
  }
}
// In time, the judge fed directly (exact): at each note's time the page's own onNote path (played, heardAll, alongNote)
async function timeDirect(line, { orn = true, withOrn = true } = {}) {
  const { b, p, log } = await open(390, 844, { orn });
  await go(p, `#/lesson/${line}/time`);
  await p.evaluate(() => { window.__ovp.mode = 'off'; });
  await p.click('#mainBtn'); await p.waitForTimeout(400);
  const out = await p.evaluate(async ({ withOrn, ORNS }) => {
    const c = window.__coach, pr = c.practice, L = c.listener, P = await import('/js/plucks.js');
    while (pr.alongStart == null) await new Promise((r) => setTimeout(r, 20));
    const ev = [];
    for (const g of pr.groups) for (const n of g.notes || [g]) {
      if (n.grace) continue;
      const o = n.orn || ORNS[n.t];   // the song without its fields is played with the same ornaments
      const xs = withOrn && o ? P.ornamentNotes([{ ...n, orn: o, t: 0 }]) : [{ ...n, t: 0 }];
      for (const x of xs) ev.push({ at: pr.alongStart + (n.t + x.t - pr.base) / pr.alongSpeed + 0.03, midi: x.midi });
    }
    ev.sort((x, y) => x.at - y.at);
    for (const e of ev) {
      while (L.now() < e.at) await new Promise((r) => setTimeout(r, 5));
      const q = { t: L.now(), midi: e.midi + 0.03, rise: 30, lvl: 20, spread: 0.1, conf: 1 };
      c.notes.push(q); pr.played.push(q); pr.heardAll.push(q); pr.alongNote(q);
    }
    for (let k = 0; k < 200 && pr.active; k++) await new Promise((r) => setTimeout(r, 50));
    await new Promise((r) => setTimeout(r, 600));
    const res = c.lastResult;
    return { fed: ev.length, lane: c.lane.groups.map((g) => g.state || '-').join(' '), found: res.score.found, of: res.items.length, extras: res.extras.length, ornHeard: res.ornHeard || 0, liveOrn: pr.ornHeard || 0, notes: res.score.notes };
  }, { withOrn, ORNS: { 1: G, 3: M, 5: T, 7.5: GO } });
  if (log.length) { console.log('LOG', log.slice(0, 5)); fails++; }
  await b.close();
  return out;
}
async function timeJudge() {
  for (const line of [1, 2]) {
    const a = await timeDirect(line), c = await timeDirect(line, { withOrn: false }), d = await timeDirect(line, { orn: false });
    check(a.found === a.of && a.extras === 0 && !/bad|close|miss/.test(a.lane), `In time line ${line} (judge fed), played with its ornaments (${a.fed} picks): found ${a.found}/${a.of}, extras ${a.extras}, lane ${a.lane}, let off ${a.ornHeard} after / ${a.liveOrn} live`);
    check(c.found === c.of && c.extras === 0 && !/bad|close|miss/.test(c.lane), `In time line ${line} (judge fed), without them: found ${c.found}/${c.of}, extras ${c.extras}, lane ${c.lane}`);
    check(d.extras > 0 || /bad|close/.test(d.lane), `In time line ${line} (judge fed), the song without its ornament fields, played with them: extras ${d.extras}, lane ${d.lane} (the check can fail)`);
  }
}
async function time() {
  for (const line of [1, 2]) {
    const a = await play('time', line, { withOrn: true }), c = await play('time', line, { withOrn: false }), d = await play('time', line, { orn: false, withOrn: true });
    console.log(JSON.stringify({ line, withOrn: a && a.res, plain: c && c.res, noFields: d && d.res, laneA: a && a.lane, laneD: d && d.lane }));
    if (process.env.DEBUG) console.log(JSON.stringify({ a: [a.speed, a.heardAt, a.vp], c: [c.speed, c.heardAt, c.vp] }));
    const okA = a && a.res && a.res.score.found === a.res.items.length && a.res.extras === 0 && !/bad/.test(a.lane);
    console.log(`INFO  (by sound) ${okA ? 'clean' : 'not clean'}: In time line ${line} played with its ornaments: notes ${a?.res?.score.notes}, found ${a?.res?.score.found}/${a?.res?.items.length}, extras ${a?.res?.extras}, ornament picks let off ${a?.res?.ornHeard} (live ${a?.orn}), lane ${a?.lane}`);
    console.log(`INFO  (by sound) In time line ${line} played without them: found ${c?.res?.score.found}/${c?.res?.items.length}, extras ${c?.res?.extras}`);
    console.log(`INFO  In time line ${line}, the song without its ornament fields, played with the ornaments: found ${d?.res?.score.found}/${d?.res?.items.length}, extras ${d?.res?.extras}, lane ${d?.lane}`);
  }
}

// ------------------------------------------------------------------ Listen: the voices scheduled
async function listenCount(orn, line) {
  const { b, p, log } = await open(390, 844, { orn, vp: false, countStarts: true });
  await go(p, `#/lesson/${line}/listen`, 1500);
  await p.evaluate(async () => { const m = await import('/js/plucks.js'); await m.loadPlucks(); });
  await p.evaluate(() => { window.__starts.length = 0; });
  await p.click('#mainBtn');
  await p.waitForTimeout(line === 1 ? 7500 : 7000);
  const r = await p.evaluate(async (line) => {
    const P = await import('/js/plucks.js'), L = await import('/js/lesson-plan.js'), c = window.__coach;
    const sound = L.notesForSection(c.soundNotes(), line);
    return { starts: window.__starts.length, written: sound.length, planned: P.ornamentNotes(sound).length };
  }, line);
  if (log.length) { console.log('LOG', log.slice(0, 5)); fails++; }
  await b.close();
  return r;
}
async function listen() {
  for (const [line, extra] of [[1, 3], [2, 7]]) {
    const a = await listenCount(true, line), c = await listenCount(false, line);
    check(a.starts - c.starts === extra && a.planned - a.written === extra && c.starts === c.written,
      `Listen line ${line}: voices started ${a.starts} with ornaments, ${c.starts} without (${a.starts - c.starts} more, want ${extra}); written notes ${a.written}, planned with ornaments ${a.planned}`);
  }
}

(async () => {
  if (PARTS.has('marks')) await marks();
  if (PARTS.has('slow')) await slow();
  if (PARTS.has('slowvp')) await slowvp();
  if (PARTS.has('time')) await timeJudge();
  if (PARTS.has('timevp')) await time();
  if (PARTS.has('listen')) await listen();
  console.log(fails ? `FAIL: ${fails}` : 'ALL PASS');
  process.exit(fails ? 1 : 0);
})();
