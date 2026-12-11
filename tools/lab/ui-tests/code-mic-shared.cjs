// MIC_SHARED (js/mic.js): one mic stream for the lesson, the tuner and Record my oud, with the same detection.
// 1. Detection: a fresh Listener (js/audio.js) hears <wav> as the microphone, with js/audio.js as at <base commit> and as
//    now, plus the old one a second time (a control: two runs of the same code on a live fake mic are not sample-locked).
//    The notes (pitch, and time from the first note) must match the old ones as closely as old matches old.
// 2. Sharing, in the app: the lesson's Listener and the tuner listen at once on ONE getUserMedia; stopping the tuner leaves
//    the lesson hearing; stopping both ends the stream (the mic light goes off).
// 3. Record my oud's capture: the AudioWorklet blocks equal, sample for sample, what a ScriptProcessorNode(2048) on the
//    same source gives (the node it replaces).
// usage: PWMOD=<playwright> node tools/lab/ui-tests/code-mic-shared.cjs <wav: 1 s silence, ~16 s of oud, 1 s silence> [base commit, default 1e47512]
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
const pw = require(process.env.PWMOD || 'playwright');
const ROOT = path.resolve(__dirname, '../../..');
const [wav, base = '1e47512'] = process.argv.slice(2);
const oldAudio = execFileSync('git', ['show', `${base}:js/audio.js`], { cwd: ROOT, encoding: 'utf8' });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.m4a': 'audio/mp4', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.bin': 'application/octet-stream', '.wav': 'audio/wav', '.mp4': 'video/mp4' };
const server = http.createServer((req, res) => {
  let f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html';
  fs.readFile(f, (e, b) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(b); });
});
(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/`, fails = [];
  const check = (name, ok, info = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${info ? ': ' + info : ''}`); if (!ok) fails.push(name); };
  const launch = (loop) => pw.chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${wav}${loop ? '' : '%noloop'}`, '--autoplay-policy=no-user-gesture-required'] });

  // 1. detection, a fresh browser per run so the fake file starts from its beginning
  const hear = async (mod) => {
    const browser = await launch(false), ctx = await browser.newContext({ permissions: ['microphone'] });
    await ctx.route('**/js/audio-base.js', (r) => r.fulfill({ contentType: 'text/javascript', body: oldAudio }));
    const page = await ctx.newPage();
    await page.goto(url + 'version.json');
    const notes = await page.evaluate(async (mod) => {
      const A = await import(mod), L = new A.Listener(), out = [];
      L.onNote = (n) => out.push([n.t, n.midi]);
      await L.start();
      await new Promise((w) => setTimeout(w, 18500));
      L.stop();
      return out;
    }, mod);
    await browser.close();
    return notes.map(([t, m]) => [t - notes[0][0], m]);
  };
  // how two note lists differ: notes in one with no note within 30 ms and 0.5 half step in the other
  const unmatched = (A, B) => A.filter(([t, m]) => !B.some(([u, k]) => Math.abs(u - t) <= 0.03 && Math.abs(k - m) <= 0.5)).length;
  const a = await hear('/js/audio-base.js'), b = await hear('/js/audio.js'), c = await hear('/js/audio-base.js');
  const oldOld = unmatched(a, c) + unmatched(c, a), oldNew = Math.min(unmatched(a, b) + unmatched(b, a), unmatched(c, b) + unmatched(b, c));
  console.log(`notes heard: before ${a.length}, now ${b.length}, before again ${c.length}; differing: before vs before ${oldOld}, before vs now ${oldNew}`);
  check('the lesson hears the same notes as before (no more different than the old code from itself)', a.length > 10 && oldNew <= Math.max(oldOld, 1), `${oldNew} vs ${oldOld}`);

  // 2. sharing in the app
  {
    const browser = await launch(true), ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, permissions: ['microphone'], serviceWorkers: 'block' });
    await ctx.addInitScript(() => {
      for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true');
      window.__gum = 0; const g = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      navigator.mediaDevices.getUserMedia = (c) => { window.__gum++; return g(c); };
    });
    const page = await ctx.newPage(), errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(url + '#/tuner');
    await page.waitForFunction(() => window.__oudStarted === true && window.__coach && window.__coach.tuner, null, { timeout: 20000 });
    const r = await page.evaluate(async () => {
      const C = window.__coach, M = await import('/js/mic.js'), L = C.listener, T = C.tuner;
      await L.start(); await T.start();
      await new Promise((w) => setTimeout(w, 1500));
      const f0 = L.log.frames.length, t0 = T.log.length;
      await new Promise((w) => setTimeout(w, 1500));
      const both = { listenerFrames: L.log.frames.length - f0, tunerReadings: T.log.length - t0, users: M.micUsers(), gum: window.__gum, sameStream: L.stream === null ? null : true };
      T.stop();
      const f1 = L.log.frames.length; await new Promise((w) => setTimeout(w, 1000));
      const afterTuner = { listenerFrames: L.log.frames.length - f1, users: M.micUsers(), live: L.stream && L.stream.getAudioTracks()[0].readyState };
      const track = L.stream.getAudioTracks()[0];
      L.stop();
      return { both, afterTuner, end: { users: M.micUsers(), track: track.readyState } };
    });
    check('lesson and tuner listen at once on one getUserMedia', r.both.gum === 1 && r.both.users === 2 && r.both.listenerFrames > 20 && r.both.tunerReadings > 20, JSON.stringify(r.both));
    check('stopping the tuner leaves the lesson hearing', r.afterTuner.listenerFrames > 20 && r.afterTuner.users === 1 && r.afterTuner.live === 'live', JSON.stringify(r.afterTuner));
    check('stopping both ends the stream (mic light off)', r.end.users === 0 && r.end.track === 'ended', JSON.stringify(r.end));
    // Record my oud opens and closes its mic through the same module
    const ro = await page.evaluate(async () => {
      location.hash = '#/record-oud'; await new Promise((w) => setTimeout(w, 600));
      const M = await import('/js/mic.js'), btn = [...document.querySelectorAll('#recordOudView button')].find((b) => /listen|start|mic/i.test(b.textContent) && !b.hidden && b.offsetParent);
      if (!btn) return { btn: null };
      btn.click(); await new Promise((w) => setTimeout(w, 2000));
      const open = M.micUsers(); location.hash = '#/'; await new Promise((w) => setTimeout(w, 600));
      return { btn: btn.textContent.trim().slice(0, 30), open, closed: M.micUsers(), gum: window.__gum };
    });
    check('Record my oud: opens the shared mic and lets it go on leaving', ro.btn && ro.open === 1 && ro.closed === 0, JSON.stringify(ro));
    check('no page errors', errs.length === 0, errs.join(' | '));
    await browser.close();
  }

  // 3. capture blocks = ScriptProcessorNode blocks
  {
    const browser = await launch(true), ctx = await browser.newContext({ permissions: ['microphone'] });
    const page = await ctx.newPage();
    await page.goto(url + 'version.json');
    const r = await page.evaluate(async () => {
      const A = await import('/js/audio.js'), M = await import('/js/mic.js'), ac = A.audioCtx(); await ac.resume();
      const mic = await M.openMic(ac), W = [], S = [];
      const node = await M.captureNode(ac, 2048, (b) => W.push(b)); mic.connect(node);
      const sp = ac.createScriptProcessor(2048, 1, 1); sp.onaudioprocess = (e) => S.push(Float32Array.from(e.inputBuffer.getChannelData(0))); mic.connect(sp);
      const sink = ac.createGain(); sink.gain.value = 0; node.connect(sink); sp.connect(sink); sink.connect(ac.destination);
      await new Promise((w) => setTimeout(w, 4000));
      sp.onaudioprocess = null; mic.close(); node.port.onmessage = null;
      const cat = (L) => { const o = new Float32Array(L.reduce((s, x) => s + x.length, 0)); let k = 0; for (const x of L) { o.set(x, k); k += x.length; } return o; };
      const w = cat(W), s = cat(S);
      // find where a loud stretch of the ScriptProcessor's stream sits in the worklet's (they start at different blocks)
      let at = -1, from = 48000;
      while (from < s.length - 4096 && Math.max(...s.subarray(from, from + 256).map(Math.abs)) < 0.01) from += 256;
      const probe = s.subarray(from, from + 256);
      for (let i = 0; i + 256 <= w.length && at < 0; i++) { let ok = true; for (let k = 0; k < 256 && ok; k++) ok = w[i + k] === probe[k]; if (ok) at = i; }
      if (at < 0) return { blocks: W.length, sizes: [...new Set(W.map((x) => x.length))], aligned: false };
      const shift = at - from, lo = Math.max(0, -shift), hi = Math.min(s.length, w.length - shift);
      let diff = 0; for (let i = lo; i < hi; i++) if (w[i + shift] !== s[i]) diff++;
      return { blocks: W.length, sizes: [...new Set(W.map((x) => x.length))], aligned: true, compared: hi - lo, differing: diff, users: M.micUsers() };
    });
    check('Record my oud capture: 2048-sample blocks, identical to the ScriptProcessorNode\'s samples', r.aligned && r.sizes.length === 1 && r.sizes[0] === 2048 && r.compared > 100000 && r.differing === 0, JSON.stringify(r));
    await browser.close();
  }
  server.close();
  console.log(fails.length ? `mic shared: ${fails.length} FAILED` : 'mic shared: all OK');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
