// The real lesson page with a sound file as the player, in VIRTUAL time: the detector's messages (detect.mjs) are handed to the
// page's own Listener at the moment the phone would get them, and every timer, frame and the audio clock move with them. So the
// lesson's real rules run (js/audio.js Listener, js/app.js practice), a minute takes a second or two, and two runs are identical.
// It does not measure the phone's own delays, the speaker or the screen: those need a real iPhone.
//   const { open } = require('./replay.cjs'); const r = await open({ site, clips }); const out = await r.run({ ... }); await r.close();
// usage alone: node tools/lab/live/replay.cjs <site> <clips folder> <clip> <song> <version> <line> <slow|time> [speed]
// PWMOD = Playwright's folder. Private sound stays outside git: the clips folder is a path you pass.
const fs = require('fs'), path = require('path'), http = require('http'), { execFileSync } = require('child_process');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.m4a': 'audio/mp4', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

// files = { 'js/songs/warmups.js': '<text>' } served instead of the site's own; flip = [[file, from, to], ...] text swaps (switches)
function serve(site, clips, { files = {}, flip = [] } = {}) {
  const s = http.createServer((q, w) => {
    const p = decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html').replace(/^\//, '');
    const f = p.startsWith('__clip/') ? path.join(clips, path.basename(p)) : path.join(site, p);
    const send = (b) => { w.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); w.end(b); };
    if (files[p] != null) return send(files[p]);
    if (p.startsWith('__clip/') && p.endsWith('.f32')) {   // the sound itself, decoded when it is asked for (48 kHz mono, 32-bit)
      try { const src = JSON.parse(fs.readFileSync(f.replace(/\.f32$/, '.json'))).src; return send(execFileSync(process.env.FFMPEG || 'ffmpeg', ['-nostdin', '-v', 'error', '-i', src, '-vn', '-ar', '48000', '-ac', '1', '-f', 'f32le', 'pipe:1'], { maxBuffer: 2 ** 29 })); }
      catch (e) { w.writeHead(404); return w.end(); }
    }
    fs.readFile(f, (e, b) => {
      if (e) { w.writeHead(404); return w.end(); }
      const swaps = flip.filter((x) => x[0] === p);
      if (!swaps.length) return send(b);
      let t = b.toString('utf8');
      for (const [, a, c] of swaps) { if (!t.includes(a)) throw new Error(`flip: "${a}" is not in ${p}`); t = t.replace(a, c); }
      send(t);
    });
  });
  return new Promise((r) => s.listen(0, '127.0.0.1', () => r(s)));
}

async function open({ site, clips, files, flip, w = 390, h = 844, scale = 1, color = null, browser = null } = {}) {
  const { chromium } = require(process.env.PWMOD || 'playwright');
  const srv = await serve(site, clips, { files, flip }), base = `http://localhost:${srv.address().port}/`;
  const b = browser || await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  // seed: localStorage values (js/library.js store: "oudcoach." + key, JSON)
  async function page({ seed = {}, w: ww = w, h: hh = h, reduce = false } = {}) {
    const c = await b.newContext({ viewport: { width: ww, height: hh }, deviceScaleFactor: scale, serviceWorkers: 'block', hasTouch: true, isMobile: true, reducedMotion: reduce ? 'reduce' : 'no-preference', ...(color ? { colorScheme: color } : {}) });
    await c.grantPermissions(['microphone'], { origin: base.replace(/\/$/, '') });
    await c.addInitScript((seed) => {
      if (sessionStorage.getItem('__seeded')) return; sessionStorage.setItem('__seeded', '1');
      for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true');
      for (const [k, v] of Object.entries(seed)) localStorage.setItem('oudcoach.' + k, JSON.stringify(v));
    }, { sayNotes: false, ...seed });
    await c.addInitScript({ path: path.join(__dirname, 'vclock.js') });
    const p = await c.newPage(), errs = [];
    p.on('pageerror', (e) => errs.push(String(e.message))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await p.exposeBinding('__shot', async (_, name) => { await p.screenshot({ path: name }); });
    return { c, p, errs };
  }
  // one take. mode: 'slow' | 'time'. shots: [[second, file], ...]. do: [[second, 'click', selector], ...]. lag: s from the audio thread to the page
  async function run({ clip, song, ver, line = 1, mode = 'slow', speed = 1, seed = {}, lag = 0.005, tail = 3, shots = [], acts = [], w: ww, h: hh, reduce, setup = null, until = null }) {
    const { c, p, errs } = await page({ seed: { song, ['ver.' + song]: ver, ['loop.' + song]: false, loop: false, ...seed }, ...(ww ? { w: ww } : {}), ...(hh ? { h: hh } : {}), reduce });
    try {
      await p.goto(`${base}#/lesson/${line}/${mode === 'time' ? 'time' : 'slow'}`);
      await p.waitForFunction(() => window.__coach && window.__coach.practice && document.querySelector('#mainBtn') && !document.querySelector('#lesson').hidden, null, { timeout: 60000 });
      if (setup) await p.evaluate(setup.fn, setup.arg);
      const out = await p.evaluate(PAGE_RUN, { url: `${base}__clip/${encodeURIComponent(clip)}`, mode, speed, lag, tail, shots, acts, until });
      out.errs = errs; out.clip = clip; return out;
    } finally { await c.close(); }
  }
  return { base, browser: b, page, run, close: async () => { if (!browser) await b.close(); srv.close(); } };
}

/* runs in the page */
async function PAGE_RUN({ url, mode, speed, lag, tail, shots, acts, until }) {
  const V = window.__vt, C = window.__coach, L = C.listener, P = C.practice, $ = (s) => document.querySelector(s);
  const data = await (await fetch(url + '.json')).json(), wave = new Float32Array(await (await fetch(url + '.f32')).arrayBuffer()), SR = 48000;
  const oc = new OfflineAudioContext(1, wave.length, SR), buf = oc.createBuffer(1, wave.length, SR); buf.copyToChannel(wave, 0);
  const src = oc.createBufferSource(); src.buffer = buf;   // the same three filters as js/audio.js LOW_READ
  const mk = (t, f) => { const b = oc.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = 0; return b; };
  src.connect(mk('highpass', 45)).connect(mk('lowpass', 1000)).connect(mk('lowpass', 1000)).connect(oc.destination); src.start();
  const low = (await oc.startRendering()).getChannelData(0);
  const ac = L.now && (() => { try { return C.audioCtx ? C.audioCtx() : null; } catch (_) { return null; } })() || new AudioContext();
  if (ac.state !== 'running') await ac.resume();
  const rate = Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, 'sampleRate');
  Object.defineProperty(BaseAudioContext.prototype, 'sampleRate', { configurable: true, get() { return this instanceof OfflineAudioContext ? rate.get.call(this) : SR; } });
  await V.hold(ac);
  if (mode === 'time') { const s = [...document.querySelectorAll('#speedSeg button')].find((b) => b.textContent.trim() === Math.round(speed * 100) + '%'); if (s) s.click(); }
  const ev = [], t0Real = performance.now();
  $('#mainBtn').click();
  for (let k = 0; k < 400 && !(P.active && L.node); k++) await V.wait(10);
  if (!P.active) return { fail: 'the lesson did not start', msg: $('#msg').textContent };
  L.node.port.onmessage = null; L.frames = []; L.pending = null; L.log = { onsets: [], frames: [] };
  const T0 = L.now(), t = () => +(L.now() - T0).toFixed(3), pos = () => Math.max(0, Math.min(wave.length, Math.round((L.now() - T0 - lag) * SR)));
  const tap = (x) => ({ disconnect() {}, getFloatTimeDomainData(b) { const e = pos(), s = e - b.length; b.fill(0); b.set(x.subarray(Math.max(0, s), e), Math.max(0, -s)); } });
  if (L.lowNodes) { L.lowNodes[3].disconnect(); L.lowNodes[3] = tap(low); }
  if (L.attackNode) { L.attackNode.disconnect(); L.attackNode = tap(wave); }
  if (L.earTap) { L.earTap.disconnect(); L.earTap = tap(wave); L.ear.reset(SR); L.earAt = 0; }   // OUD_EAR: the second ear hears the same sound
  // what the lesson decides: every tick (with the pick that made it), every mistake, every sound it plays itself
  const r3 = (v) => (v == null ? null : +(+v).toFixed(3)), pk = (n) => (n ? { t: r3(n.t - T0), midi: r3(n.midi), lvl: r3(n.lvl), rise: r3(n.rise), weak: !!n.weak, why: n.why || null, plucked: n.plucked ?? null, legato: !!n.legato } : null);
  let cur = null;
  const wrap = (o, k, f) => { const g = o[k]; o[k] = function (...a) { return f.call(this, g, a); }; };
  wrap(P, 'waitNote', function (g, a) { const was = cur; cur = a[0]; try { return g.apply(this, a); } finally { cur = was; } });
  wrap(P, 'advance', function (g, a) { ev.push([t(), 'tick', this.wi, this.left, pk(cur)]); return g.apply(this, a); });
  wrap(P, 'waitBad', function (g, a) { const e = this.errors, m = this.missesAll || 0; const r = g.apply(this, a); ev.push([t(), (this.missesAll || 0) > m ? 'bad' : 'bad-again', this.wi, this.errors - e, pk(a[0])]); return r; });
  if (P.tremStroke) wrap(P, 'tremStroke', function (g, a) { ev.push([t(), 'trem', this.wi, null, pk(a[0])]); return g.apply(this, a); });
  for (const k of ['onNote', 'onWeak']) { const g = L[k]; if (g) L[k] = (n) => { ev.push([t(), k === 'onNote' ? 'note' : 'weak', pk(n)]); g(n); }; }
  let ign = P.ignoreUntil, wi = P.wi, left = P.left; const seen = {};
  const look = () => ({ msg: ($('#msg').textContent || '') + '|' + $('#msg').className, mark: ($('#mark') ? ($('#mark').textContent || '') + '|' + $('#mark').className : ''), mic: $('#mic').className, hear: $('#hear').textContent, acts: [...document.querySelectorAll('#actions button')].map((b) => b.textContent.trim()).join(' / '), stage: $('#lesson').className });
  const states = () => { if (P.mode === 'along' && P.groups) for (const g of P.groups) if (g.state !== g.__s) { g.__s = g.state; ev.push([t(), 'lane', P.groups.indexOf(g), g.state]); } };
  const snap = () => { const s = look(); for (const k in s) if (s[k] !== seen[k]) { seen[k] = s[k]; ev.push([t(), 'show', k, s[k]]); } if (P.ignoreUntil !== ign) { ign = P.ignoreUntil; ev.push([t(), 'deaf', r3(ign - T0)]); } states(); };
  V.after = snap; snap();
  const jobs = [...shots.map(([at, f]) => ({ at, f })), ...acts.map(([at, kind, sel]) => ({ at, kind, sel }))].sort((a, b) => a.at - b.at);
  const v0 = V.t, to = async (sec) => {
    while (jobs.length && jobs[0].at <= sec) {
      const j = jobs.shift(); await V.to(v0 + j.at * 1000); snap();
      if (j.f) { await V.wait(450); await window.__shot(j.f); } else { const e = $(j.sel); ev.push([t(), 'act', j.sel, !!e]); if (e) e.click(); for (let k = 0; k < 4; k++) await 0; snap(); }
    }
    await V.to(v0 + sec * 1000);
  };
  for (const m of data.msgs) {
    if (until != null && m[0] > until) break;
    await to(m[0] + lag);
    if (!P.active) break;
    if (m[1] === 'o') { ev.push([t(), 'onset', r3(m[2]), m[4]]); L._msg({ type: 'onset', t: T0 + m[2], strength: m[3], db: m[4] }); }
    else if (m[1] === 'c') L._msg({ type: 'click', t: T0 + m[2], rise: m[3] });
    else L._msg({ type: 'frame', t: T0 + m[2], f0: m[3], conf: m[4], db: m[5] });
    for (let k = 0; k < 4; k++) await 0;
    snap();
  }
  const endT = t(), done = !!P.complete || (P.mode === 'along' && !P.active);
  if (P.active) await to(endT + tail);
  for (let k = 0; k < 100 && P.finishing; k++) { await V.wait(20); await V.to(V.t + 20); }
  snap();
  const res = $('#result') && !$('#result').hidden ? $('#result').innerText.replace(/\s+/g, ' ').trim() : null;
  const sum = { mode: P.mode, end: endT, done, wi: P.wi, of: P.list ? P.list.length : (P.groups || []).length, errors: P.errors, missesAll: P.missesAll, trusted: P.trusted, skipped: P.skipped, okTimes: (P.okTimes || []).map((o) => ({ t: r3(o.t - T0), k: o.k, midi: r3(o.midi) })), result: res, played: (P.played || []).length };
  if (P.mode === 'along') { sum.start = r3(P.alongStart - T0); sum.states = (P.groups || []).map((g) => g.state || null); const lr = C.lastResult; if (lr) sum.score = lr.score; }
  V.after = null; if (P.active) await P.stop(true, true);
  return { ev, sum, skipped: L.log.skipped || [], lowRead: L.log.lowRead || [], cost: Math.round(performance.now() - t0Real) };
}
module.exports = { open, serve, PAGE_RUN };

if (require.main === module) (async () => {
  const [site, clips, clip, song, ver, line, mode, speed] = process.argv.slice(2);
  const r = await open({ site: path.resolve(site), clips: path.resolve(clips) });
  const out = await r.run({ clip, song, ver, line: line || 1, mode: mode || 'slow', speed: +speed || 1 });
  for (const e of out.ev || []) if (e[1] !== 'onset') console.log(JSON.stringify(e));
  console.log(JSON.stringify(out.sum || out, null, 1)); console.log('errors', out.errs);
  await r.close();
})();
