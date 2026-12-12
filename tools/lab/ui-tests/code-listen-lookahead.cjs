// LOOKAHEAD (js/plucks.js playPlucks): Listen builds voices 3 s ahead instead of all at once, with the same sound.
// Plays the same notes (a built-in song's pass, repeated) with js/plucks.js as at <base commit> and as now, logging every
// scheduled event (source start with its offset and rate, every gain/filter automation with its time and values, every
// node made) relative to the start time. The two logs must be identical; each event must be made at least 1 s before it
// sounds; and the time the call blocks the page is measured (at 1x and 4x CPU slowdown).
// usage: PWMOD=<playwright> node tools/lab/ui-tests/code-listen-lookahead.cjs [base commit, default 1e47512]
// One-off (test-debt builder, 2026-12-12): the pluck bank was re-voiced after this (05a0ad6), so against 1e47512 the 'same
// events' and 'offline render' checks now fail by design (different sound, not a LOOKAHEAD fault); the speed checks still pass.
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
const pw = require(process.env.PWMOD || 'playwright');
const ROOT = path.resolve(__dirname, '../../..'), base = process.argv[2] || '1e47512';
const oldPlucks = execFileSync('git', ['show', `${base}:js/plucks.js`], { cwd: ROOT, encoding: 'utf8' });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.m4a': 'audio/mp4' };
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(f, (e, b) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(b); });
});
(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/`, fails = [];
  const check = (name, ok, info = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${info ? ': ' + info : ''}`); if (!ok) fails.push(name); };
  const browser = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext();
  await ctx.route('**/js/plucks-base.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: oldPlucks }));
  const run = async (mod, cpu, reps, speed, wait) => {
    const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
    await page.goto(url + 'version.json');
    await page.evaluate(() => {   // log every scheduled event
      const L = (window.__ev = []), A = window.AudioContext.prototype, ac0 = () => window.__ac;
      const rec = (kind, args) => { const ac = ac0(); if (ac) L.push({ kind, args: args.map((x) => (x instanceof Float32Array ? [x.length, x[0], x[x.length - 1], x.reduce((s, v) => s + v, 0)] : x)), at: ac.currentTime }); };
      for (const m of ['setValueAtTime', 'linearRampToValueAtTime', 'exponentialRampToValueAtTime', 'setValueCurveAtTime']) {
        const f = AudioParam.prototype[m]; AudioParam.prototype[m] = function (...a) { rec(m, a); return f.apply(this, a); };
      }
      for (const C of [AudioBufferSourceNode, OscillatorNode, ConstantSourceNode, AudioScheduledSourceNode]) {
        const P = C.prototype;
        if (Object.prototype.hasOwnProperty.call(P, 'start')) { const st = P.start; P.start = function (...a) { rec('start', [...a, this.playbackRate ? this.playbackRate.value : null, this.buffer ? this.buffer.length : null]); return st.apply(this, a); }; }
        if (Object.prototype.hasOwnProperty.call(P, 'stop')) { const sp = P.stop; P.stop = function (...a) { rec('stop', a); return sp.apply(this, a); }; }
      }
    });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
    const r = await page.evaluate(async ([mod, reps, speed, wait]) => {
      const P = await import(mod), A = await import('/js/audio.js'), { buildPass, SONGS } = await import('/js/library.js');
      await P.loadPlucks(); const ac = A.audioCtx(); await ac.resume(); window.__ac = ac;
      const one = buildPass(SONGS.find((s) => s.id === 'hob-eih').versions[0].passes[0]).notes, span = one[one.length - 1].t - one[0].t + 1;
      const notes = []; for (let k = 0; k < reps; k++) for (const n of one) notes.push({ ...n, t: n.t + k * span });
      window.__ev.length = 0;
      const t0 = ac.currentTime + 0.3, c0 = performance.now();
      P.playPlucks(notes, t0, notes[0].t, speed);
      const blockMs = performance.now() - c0, madeAtOnce = window.__ev.filter((e) => e.kind === 'start').length;
      await new Promise((w) => setTimeout(w, wait));
      P.stopPlucks();
      const ev = window.__ev.filter((e) => e.kind !== 'stop' || e.args[0] !== undefined);
      // times relative to t0 (rounded to 1 us); 'lead' = how long before it sounds an event was made
      const TI = { setValueAtTime: 1, linearRampToValueAtTime: 1, exponentialRampToValueAtTime: 1, setValueCurveAtTime: 1, start: 0, stop: 0 };
      const rel = (e) => e.args.map((x, i) => (i === TI[e.kind] && typeof x === 'number' ? Math.round((x - t0) * 1e6) / 1e6 : x));
      const timeOf = (e) => (e.kind === 'setValueCurveAtTime' ? e.args[1] : e.kind === 'start' || e.kind === 'stop' ? e.args[0] : e.args[1]);
      const lead = ev.filter((e) => e.kind === 'start' && e.args[0] - t0 > 1).map((e) => e.args[0] - e.at);   // the first second starts at once
      return { notes: notes.length, end: (notes[notes.length - 1].t - notes[0].t) / speed, blockMs, madeAtOnce,
        log: ev.filter((e) => !(e.kind === 'stop' && e.args.length === 0)).map((e) => e.kind + ' ' + JSON.stringify(rel(e))).sort(),
        minLead: Math.min(...lead), starts: lead.length, timeOfLast: Math.max(...ev.map(timeOf).filter(Number.isFinite)) - t0 };
    }, [mod, reps, speed, wait]);
    await page.close();
    return r;
  };
  // the sound: 3 passes at 4x speed (about 25 s of Listen in 6 s), logged in full; stopPlucks after it has all been made
  const a = await run('/js/plucks-base.js', 1, 3, 4, 9000), b = await run('/js/plucks.js', 1, 3, 4, 9000);
  const near = (x, y) => (typeof x === 'number' && typeof y === 'number' ? Math.abs(x - y) <= 2e-6 * Math.max(1, Math.abs(x)) : Array.isArray(x) && Array.isArray(y) ? x.length === y.length && x.every((v, i) => near(v, y[i])) : x === y);
  const parse = (l) => { const i = l.indexOf(' '); return [l.slice(0, i), JSON.parse(l.slice(i + 1))]; };
  const key = (l) => { const [k, v] = parse(l); return k + ' ' + JSON.stringify(v.map((x) => (typeof x === 'number' ? Math.round(x * 1e4) : x))); };
  const A = a.log.slice().sort((x, y) => (key(x) < key(y) ? -1 : 1)), B = b.log.slice().sort((x, y) => (key(x) < key(y) ? -1 : 1));
  const firstDiff = A.findIndex((l, i) => { const [k1, v1] = parse(l), [k2, v2] = B[i] ? parse(B[i]) : [null, null]; return k1 !== k2 || !near(v1, v2); });
  check('the same events (every start, offset, rate, gain and filter automation)', A.length > 100 && A.length === B.length && firstDiff < 0,
    `${A.length} vs ${B.length} events, ${a.notes} notes` + (firstDiff >= 0 ? `; first difference: ${A[firstDiff]} | ${B[firstDiff]}` : ''));
  check('every voice after the first second made at least 1 s before it sounds', b.minLead >= 1, `now: ${b.minLead.toFixed(2)} s (before: ${a.minLead.toFixed(2)} s)`);
  check('the call builds only the first seconds', b.madeAtOnce < a.madeAtOnce / 2, `voices made at the call: ${a.madeAtOnce} -> ${b.madeAtOnce}`);
  // the offline render (tests, renders, The Ear's renders use it): as close to before as the old code is to itself
  // (two renders of the same notes differ a little between pages: measured, the old code against itself)
  { const page = await ctx.newPage(); await page.goto(url + 'version.json');
    const r = await page.evaluate(async () => {
      const O = await import('/js/plucks-base.js'), N = await import('/js/plucks.js'), O2 = await import('/js/plucks-base.js?again'), { buildPass, SONGS } = await import('/js/library.js');
      const out = [];
      for (const id of ['hob-eih', 'hob-min-tihib', 'ahib-al-lail']) {
        const notes = buildPass(SONGS.find((s) => s.id === id).versions[0].passes[0]).notes.slice(0, 60);
        const ra = (await O.renderPlucks(notes, 1, { sr: 22050 })).getChannelData(0), rn = (await N.renderPlucks(notes, 1, { sr: 22050 })).getChannelData(0), r2 = (await O2.renderPlucks(notes, 1, { sr: 22050 })).getChannelData(0);
        const d = (x, y) => { let m = 0, e = 0, p = 0; for (let i = 0; i < x.length; i++) { const q = x[i] - y[i]; m = Math.max(m, Math.abs(q)); e += q * q; p += x[i] * x[i]; } return { maxAbs: +m.toExponential(2), snrDb: e ? +(10 * Math.log10(p / e)).toFixed(1) : Infinity }; };
        out.push({ id, len: [ra.length, rn.length], oldVsOld: d(ra, r2), oldVsNow: d(ra, rn) });
      }
      return out;
    }); await page.close();
    for (const x of r) check(`offline render ${x.id}: as close to before as before is to itself`, x.len[0] === x.len[1] && (x.oldVsNow.snrDb >= Math.min(x.oldVsOld.snrDb, 60)), JSON.stringify(x));
  }
  // the cost of the call: 5 passes at speed 1, at 1x and 4x CPU slowdown (no waiting: stopped right after)
  for (const cpu of [1, 4]) {
    const x = await run('/js/plucks-base.js', cpu, 25, 1, 50), y = await run('/js/plucks.js', cpu, 25, 1, 50);
    check(`${x.notes} notes at ${cpu}x CPU: the call blocks the page less`, y.blockMs < x.blockMs, `${Math.round(x.blockMs)} ms -> ${Math.round(y.blockMs)} ms`);
  }
  await browser.close(); server.close();
  console.log(fails.length ? `listen lookahead: ${fails.length} FAILED` : 'listen lookahead: all OK');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
