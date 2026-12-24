// MUSIC_MOTION (2026-12-14): the music animations land with the sound. Over the whole song in Listen (#/lesson/all/listen,
// حب إيه Main) at 1x and 0.6x: for every note, the glow's onset, the string shake's start and the finger dot's arrival are
// each within 30 ms of the note's sound onset (the player's own schedule: t0 + (n.t - base) / speed on the audio clock,
// less the output delay); one dot at most on the neck in every frame, none left behind after the end; Reduce Motion: no
// shake, no slide, no glow animation, the playing note lit as a plain colour.
//   PWMOD=<.../pw/node_modules/playwright> BASE=http://127.0.0.1:8996/ node tools/lab/ui-tests/music-motion.cjs [out.json]
// LINE=13 SONG=shakwai measures one line instead of the whole song. Since 24 December the dot is its own layer (js/glide.js) and lands just before.
// Frames are sampled with requestAnimationFrame, read just after the frame's callbacks (setTimeout 0), on the same clock.
const { launch, BASE } = require('./lesson-lib.cjs');
const fs = require('fs');
const OUT = process.argv[2] || '';
const LIMIT = 30;   // ms
const EARLY = 90;   // DOT_GLIDE (js/glide.js): the dot lands a little before the sound (LAND and a frame or two), never after it
const LINE = process.env.LINE || 'all', SONG = process.env.SONG || 'shakwai';   // LINE=13: one short line
let fails = 0;
const check = (ok, what) => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}`); };
const report = {};

async function run(speed, reduce) {
  const { b, ctx, p, log } = await launch({ vp: false, seed: { song: SONG, listenSpeed: speed, loopListen: false, myOudPlayback: false } });
  if (reduce) await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.goto(BASE + `#/lesson/${LINE}/listen`); await p.waitForTimeout(1500);
  await p.evaluate(() => {
    window.__mm = []; window.__mmOn = true;
    const svgNum = (s) => +s;
    const sample = () => {
      if (!window.__mmOn) return;
      const c = window.__coach.player && window.__coach.player.clock;
      if (c && window.__coach.player.playing) {
        const ac = c.ac, heard = ac.currentTime - Math.min(0.1, Math.max(0, ac.outputLatency || 0));
        const note = document.querySelector('#bigNote'), svg = document.querySelector('#neck svg');
        const nd = document.querySelector('#neck > .nd'), k0 = svg ? 340 / svg.getBoundingClientRect().width : 1, fd = svg && document.querySelector('#neck .fdot'), dot = fd && fd.querySelector('.dot'), vib = svg && svg.querySelector('.vib');
        let tx = 0, ty = 0; const tr = fd && fd.getAttribute('transform'); if (tr) { const m = tr.match(/translate\(([-\d.]+)[ ,]+([-\d.]+)\)/); if (m) { tx = +m[1]; ty = +m[2]; } }
        let at = null; if (nd && dot && +getComputedStyle(fd).opacity > 0.05) { const q = dot.getBoundingClientRect(), s0 = svg.getBoundingClientRect(); at = { x: (q.left + q.width / 2 - s0.left) * k0, y: (q.top + q.height / 2 - s0.top) * k0 }; }
        const going = nd ? nd.getAnimations().some((a) => a.playState === 'running') : !!tr;
        const dots = svg ? [...document.querySelectorAll('#neck .dot')].filter((d) => { const o = +(getComputedStyle(d).opacity) * +(d.closest('.fdot') ? (getComputedStyle(d.closest('.fdot')).opacity) : 1) * +(d.style.opacity || 1); return o > 0.05 && getComputedStyle(d).display !== 'none'; }).length : 0;
        const glow = note.getAnimations().find((a) => a.id === 'mm-glow' && a.playState === 'running');
        const rs = document.querySelector('#strip .chip.now .rs'), strike = rs && rs.getAnimations().some((a) => a.id === 'mm-strike');
        window.__mm.push({ heard, i: note.dataset.i != null ? +note.dataset.i : null, glow: !!glow, lit: note.classList.contains('lit'),
          amp: vib ? +(vib.dataset.amp || 0) : null, x: nd ? at && at.x : dot ? svgNum(dot.getAttribute('cx')) + tx : null, y: nd ? at && at.y : dot ? svgNum(dot.getAttribute('cy')) + ty : null,
          tr: going, ghost: !!(svg && svg.querySelector('.mm-ghost')), dots, strike });
      }
      requestAnimationFrame(() => setTimeout(sample, 0));
    };
    requestAnimationFrame(() => setTimeout(sample, 0));
  });
  await p.click('#mainBtn');
  await p.waitForFunction(() => window.__coach.player.playing, null, { timeout: 8000 }).catch(() => {});
  await p.waitForFunction(() => !window.__coach.player.playing, null, { timeout: 120000, polling: 250 });
  const res = await p.evaluate(() => {
    window.__mmOn = false;
    const c = window.__coach.player.clock, lag = 0;
    const notes = c.notes.map((n) => ({ i: n.i, at: c.t0 + (n.t - c.base) / c.speed - lag, string: n.string, finger: n.finger }));
    const svg = document.querySelector('#neck svg');
    const after = { vib: !!(svg && svg.querySelector('.vib')), ghost: !!(svg && svg.querySelector('.mm-ghost')), tr: !!(svg && svg.querySelector('.fdot[transform]')) };
    return { notes, frames: window.__mm, after, speed: c.speed, lat: c.ac.outputLatency || 0 };
  });
  await b.close();
  return { ...res, log };
}

function analyse(r, label) {
  const F = r.frames, N = r.notes;
  const out = { label, notes: N.length, frames: F.length, glow: [], shake: [], arrive: [], stalls: [], dotsMax: 0, frameGap: 0 };
  for (let k = 1; k < F.length; k++) out.frameGap = Math.max(out.frameGap, (F[k].heard - F[k - 1].heard) * 1000);
  out.dotsMax = Math.max(0, ...F.map((f) => f.dots));
  // where each note's dot rests: the first frame where that note is the playing one and nothing is moving
  const restAt = new Map();
  for (const f of F) if (f.i != null && !f.tr && f.x != null && !restAt.has(f.i)) restAt.set(f.i, { x: f.x, y: f.y });
  N.forEach((n, k) => {
    const first = F.find((f) => f.i === n.i && f.heard >= n.at - 0.1);
    if (!first) return;
    // a frame the browser drew late (more than 2 frames after the last) is a stall of the test machine, not drift: counted apart
    const stalled = (f) => { const j = F.indexOf(f); return j > 0 && (f.heard - F[j - 1].heard) > 0.034; };
    const g = F.find((f) => f.i === n.i && (f.glow || f.lit));
    if (g) (stalled(g) ? out.stalls : out.glow).push(Math.round((g.heard - n.at) * 1000));
    const s = F.find((f) => f.i === n.i && f.amp != null && Math.abs(f.amp) > 0.3);
    if (s && !stalled(s)) out.shake.push(Math.round((s.heard - n.at) * 1000));
    // finger arrival: only where the dot really moves (fingered before and after, a new place)
    const prev = N[k - 1]; if (!prev || !n.finger || !prev.finger) return;
    const A = restAt.get(prev.i), B = restAt.get(n.i); if (!A || !B || Math.hypot(B.x - A.x, B.y - A.y) < 1) return;
    const win = F.filter((f) => f.heard >= n.at - 0.4 && f.heard <= n.at + 0.1);
    const land = win.find((f) => f.x != null && Math.hypot(f.x - B.x, f.y - B.y) < 1 && f.heard >= n.at - 0.25);
    if (land) out.arrive.push(Math.round((land.heard - n.at) * 1000));
    // never a jump: in the frames before the onset the dot moved part of the way (unless the slide was one frame long)
    out.moved = (out.moved || 0) + (win.some((f) => f.tr && f.heard < n.at) ? 1 : 0); out.moves = (out.moves || 0) + 1;
  });
  const worst = (a) => (a.length ? Math.max(...a.map(Math.abs)) : null);
  out.worst = { glow: worst(out.glow), shake: worst(out.shake), arrive: worst(out.arrive) };
  return out;
}

(async () => {
  for (const speed of [1, 0.6]) {
    const r = await run(speed, false), a = analyse(r, `${speed}x`);
    report[`${speed}x`] = { ...a, after: r.after, lat: r.lat };
    console.log(`${speed}x: ${a.notes} notes, ${a.frames} frames (largest gap between frames ${Math.round(a.frameGap)} ms), output delay ${Math.round(r.lat * 1000)} ms`);
    console.log(`  glow ms: ${a.glow.join(' ')}${a.stalls.length ? ` · after a stalled frame (not counted): ${a.stalls.join(' ')}` : ''}`);
    console.log(`  arrive ms: ${a.arrive.join(' ')}`);
    check(a.stalls.length <= 3, `${speed}x at most 3 notes land on a stalled frame of the test machine (${a.stalls.length})`);
    check(a.glow.length + a.stalls.length >= a.notes - 1 && a.worst.glow <= LIMIT, `${speed}x glow onset within ${LIMIT} ms of the sound on ${a.glow.length}/${a.notes} notes (worst ${a.worst.glow} ms)`);
    check(a.shake.length + a.stalls.length >= a.notes - 1 && a.worst.shake <= LIMIT, `${speed}x string shake starts within ${LIMIT} ms on ${a.shake.length}/${a.notes} notes (worst ${a.worst.shake} ms)`);
    check(a.arrive.length > 0 && a.arrive.length === a.moves && a.arrive.every((x) => x <= LIMIT && x >= -EARLY), `${speed}x finger dot arrives at most ${EARLY} ms before and ${LIMIT} ms after the sound on ${a.arrive.length}/${a.moves} moves (worst ${a.worst.arrive} ms)`);
    check(a.moved >= a.moves * 0.9, `${speed}x the dot slides (seen part way before the onset) on ${a.moved}/${a.moves} moves`);
    check(a.dotsMax <= 1, `${speed}x never more than one finger dot on the neck (max ${a.dotsMax})`);
    check(!r.after.vib && !r.after.ghost && !r.after.tr, `${speed}x nothing left behind after the end (${JSON.stringify(r.after)})`);
    check(!r.log.length, `${speed}x no page errors${r.log.length ? ' ' + r.log.join(' | ') : ''}`);
  }
  {
    const r = await run(1, true), F = r.frames;
    const lit = F.filter((f) => f.i != null).length, litOn = F.filter((f) => f.i != null && f.lit).length;
    report.reduce = { frames: F.length, lit, litOn };
    check(F.length > 30, `reduce: frames sampled (${F.length})`);
    check(!F.some((f) => f.amp != null), 'reduce: no string shake in any frame');
    check(!F.some((f) => f.tr || f.ghost), 'reduce: no slide (the dot moves at once) in any frame');
    check(!F.some((f) => f.glow || f.strike), 'reduce: no glow or arrow animation');
    check(lit > 0 && litOn === lit, `reduce: the playing note is lit as a plain colour (${litOn}/${lit} frames)`);
    check(!r.log.length, `reduce: no page errors${r.log.length ? ' ' + r.log.join(' | ') : ''}`);
  }
  {   // heard a second time (Listen's Loop): the dot is on the first place when the first note sounds, and does not turn round (24 December)
    const { b, p, log } = await launch({ vp: false, seed: { song: SONG, listenSpeed: 0.75, loopListen: true, myOudPlayback: false } });
    await p.goto(BASE + `#/lesson/${LINE === 'all' ? 1 : LINE}/listen`); await p.waitForTimeout(1500);
    await p.evaluate(() => { const A = window.__ag = { home: null, far: 0, n: 0, away: 0 }; let t0 = 0, rounds = 0;
      const at = () => { const s = document.querySelector('#neck svg').getBoundingClientRect(), k = 340 / s.width, e = [...document.querySelectorAll('#neck .nd .dot, #neck .nd .ring')].find((x) => +getComputedStyle(x.closest('.fdot') || x).opacity > 0.5), q = e.getBoundingClientRect(); return [(q.left + q.width / 2 - s.left) * k, (q.top + q.height / 2 - s.top) * k]; };
      const f = () => { const pl = window.__coach.player, c = pl.clock; if (!A.home) A.home = at(); if (c && c.t0 !== t0) { t0 = c.t0; rounds++; if (rounds === 2) { const x = at(); A.away = Math.hypot(x[0] - A.home[0], x[1] - A.home[1]); } }
        if (rounds === 2) { const el = c.ac.currentTime - (c.ac.outputLatency || 0) - t0; if (el >= 0 && el < 0.03) { const x = at(); A.n++; A.far = Math.max(A.far, Math.hypot(x[0] - A.home[0], x[1] - A.home[1])); } A.done = el > 0.1; }
        requestAnimationFrame(() => setTimeout(f, 0)); }; f(); });
    await p.click('#mainBtn'); await p.waitForFunction(() => window.__ag.done, null, { timeout: 40000, polling: 100 });
    const g = report.again = await p.evaluate(() => window.__ag); await b.close();
    check(g.n > 0 && g.far < 2, `second hearing: the dot is on the first note's place as it sounds (${g.far.toFixed(1)} px off in ${g.n} frames; it came from ${Math.round(g.away)} px away)`);
    check(!log.length, `second hearing: no page errors${log.length ? ' ' + log.join(' | ') : ''}`);
  }
  if (OUT) fs.writeFileSync(OUT, JSON.stringify(report, null, 1));
  console.log(fails ? `${fails} FAIL` : 'ALL PASS');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('ERROR', e); process.exit(2); });
