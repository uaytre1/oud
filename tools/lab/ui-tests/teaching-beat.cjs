// BEAT_ON test (teaching builder, 2026-12-12, critique teaching.md fix 7): does a soft beat through In time make the
// Listener hear notes that are not there, or hear real picks late (the 2026-12-11 decision rejected a click for that)?
// The virtual player (lesson-vp.js) plays every note of the line exactly on its time, so every pick that falls on a beat
// coincides with a tick: the worst case. The phone's speaker is simulated: everything the app sends to the speakers is
// also mixed into the mic stream (LEAK gain). Two runs, hands-free In time from 40% (Loop on): beat off, beat on.
// Per run: extra heard notes (no virtual pick within 0.3 s), picks heard late (> 0.08 s after the pick) or not heard as a
// pick (only a slide note or nothing), the median delay, and the results' notes and on-time %.
// usage: PWMOD=... BASE=http://127.0.0.1:8885/ node teaching-beat.cjs [seconds per run] [song] [version] [line]
const { chromium } = require(process.env.PWMOD || 'playwright');
const path = require('path');
const BASE = process.env.BASE || 'http://127.0.0.1:8885/';
const [SECS = 75, SONG = 'warmups', VER = 'fingers', LINE = 1] = process.argv.slice(2);
const LEAK = +(process.env.LEAK || 1);
let fails = 0;
const check = (ok, what) => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}`); };
async function run(beat) {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.grantPermissions(['microphone'], { origin: BASE.replace(/\/$/, '') });
  await ctx.addInitScript(({ SONG, VER, beat, LEAK }) => {
    const set = (k, x) => localStorage.setItem('oudcoach.' + k, JSON.stringify(x));
    if (!sessionStorage.getItem('__seeded')) {
      sessionStorage.setItem('__seeded', '1');
      for (const k of ['introSeen', 'seenIntro', 'modeAsked']) set(k, true);
      set('song', SONG); set('ver.' + SONG, VER); set('mig.main', 1); set('loop.' + SONG, true); set('beat', beat); set('sayNotes', false);
    }
    // the phone hears its own speaker: whatever reaches the speakers also goes into the mic stream
    const orig = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (dst, ...rest) {
      const r = orig.call(this, dst, ...rest);
      try {
        const vp = window.__vp;
        if (vp && vp.dest && dst === this.context.destination) {
          if (!vp.leak) { vp.leak = this.context.createGain(); vp.leak.gain.value = LEAK; orig.call(vp.leak, vp.dest); }
          orig.call(this, vp.leak);
        }
      } catch (_) {}
      return r;
    };
  }, { SONG, VER, beat, LEAK });
  await ctx.addInitScript({ path: path.join(__dirname, 'lesson-vp.js') });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(`${BASE}#/lesson/${LINE}/time`); await p.waitForTimeout(1500);
  await p.evaluate(() => { window.__vp.cfg.slow = 'off'; });
  // getUserMedia runs on Start: the virtual player's stream (and the leak) exist from then on
  await p.click('#mainBtn');
  const takes = [];
  const t0 = Date.now();
  while (Date.now() - t0 < SECS * 1000) {
    await p.waitForTimeout(300);
    const s = await p.evaluate(() => {
      const pr = window.__coach.practice;
      return pr.active && pr.mode === 'along' ? { start: pr.alongStart, end: pr.alongEnd, speed: pr.alongSpeed, beats: (pr.beatTimes || []).length } : null;
    });
    if (s && (!takes.length || takes[takes.length - 1].start !== s.start)) takes.push(s);
  }
  const out = await p.evaluate((takes) => {
    const pr = window.__coach.practice, vp = window.__vp, heard = window.__coach.notes;
    const picks = vp.played.filter((x) => x.mode === 'along').map((x) => x.t);
    const inTake = (t) => takes.some((k) => t >= k.start - 0.3 && t <= k.end + 0.3);
    const H = heard.filter((n) => inTake(n.t)), P = picks.filter((t) => inTake(t) && t < pr.alongEnd - 0.5);
    const extras = H.filter((n) => !P.some((t) => Math.abs(n.t - t) < 0.3)).map((n) => ({ t: +n.t.toFixed(2), midi: +n.midi.toFixed(1), legato: !!n.legato, rise: n.rise != null ? +n.rise.toFixed(1) : null, lvl: n.lvl != null ? +n.lvl.toFixed(1) : null, beat: n.beat || null }));
    const real = H.filter((n) => P.some((t) => Math.abs(n.t - t) < 0.3)).map((n) => [n.rise != null ? +n.rise.toFixed(0) : null, n.lvl != null ? +n.lvl.toFixed(0) : null]);
    const delays = [], lateOrSlide = [];
    for (const t of P) {
      const near = H.filter((n) => !n.legato && n.t >= t - 0.05 && n.t <= t + 0.3).sort((a, b) => a.t - b.t)[0];
      if (!near) lateOrSlide.push(+t.toFixed(2)); else { delays.push(near.t - t); if (near.t - t > 0.08) lateOrSlide.push(+t.toFixed(2)); }
    }
    delays.sort((a, b) => a - b);
    const res = window.__coach.results.map((r) => ({ notes: r.score.notes, timing: r.score.timing }));
    return { picks: P.length, heard: H.length, extras, real, lateOrSlide, medDelay: delays.length ? +delays[delays.length >> 1].toFixed(3) : null,
      maxDelay: delays.length ? +delays[delays.length - 1].toFixed(3) : null, res };
  }, takes);
  out.takes = takes.length; out.speeds = takes.map((k) => k.speed); out.beats = takes.map((k) => k.beats);
  if (errs.length) out.errors = errs;
  await b.close();
  return out;
}
(async () => {
  const off = await run(false), on = await run(true);
  const mean = (a) => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null);
  for (const [k, r] of [['beat off', off], ['beat on', on]]) {
    console.log(`${k}: ${r.takes} takes at ${r.speeds.map((x) => Math.round(x * 100)).join('/')}% (beat ticks per take ${r.beats.join('/')}); ` +
      `${r.picks} picks, ${r.heard} heard, ${r.extras.length} extra, ${r.lateOrSlide.length} late or not a pick, median delay ${r.medDelay} s (max ${r.maxDelay}); ` +
      `notes ${mean(r.res.map((x) => x.notes))}%, on time ${mean(r.res.map((x) => x.timing))}%${r.errors ? ' ERRORS ' + r.errors.join('; ') : ''}`);
    if (r.extras.length) console.log('  extras', JSON.stringify(r.extras.slice(0, 12)));
    console.log('  real picks [rise, lvl]', JSON.stringify(r.real.slice(0, 30)));
    if (r.lateOrSlide.length) console.log('  late or not a pick at', JSON.stringify(r.lateOrSlide.slice(0, 12)));
  }
  check(on.beats.some((x) => x > 0), 'the beat ticked through the takes below 80%');
  check(on.extras.length <= off.extras.length, `no extra notes from the beat (${off.extras.length} -> ${on.extras.length})`);
  check(on.lateOrSlide.length <= off.lateOrSlide.length, `no pick heard late or as a slide because of the beat (${off.lateOrSlide.length} -> ${on.lateOrSlide.length})`);
  check(mean(on.res.map((x) => x.timing)) >= mean(off.res.map((x) => x.timing)) - 5, 'on time % not lower with the beat');
  console.log(fails ? `${fails} FAIL` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
