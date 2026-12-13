// Review T1 (2026-12-13): media/say-notes is AAC (m4a) instead of 16-bit PCM WAV. The spoken-note cues (js/note-cues.js)
// are cut by time, so the m4a must decode in the browser with the words at the same times: this decodes the old WAV and
// the new m4a with the page's own AudioContext, finds the lag between them (AAC priming must be trimmed: |lag| <= 2 ms),
// and compares every cue window (correlation >= 0.9, level within 1.5 dB). Then the app's own loadNoteCues() decodes it.
// usage: PWMOD=<playwright> node tools/lab/ui-tests/tech-say-cues.cjs <the old say-notes.wav file> [base url, default http://127.0.0.1:8990/]
// (the old WAV: git show 00ef7c2:media/say-notes.wav > <file>)
const pw = require(process.env.PWMOD || 'playwright'), fs = require('fs');
const WAV = process.argv[2], BASE = process.argv[3] || 'http://127.0.0.1:8990/';
(async () => {
  const b = await pw.chromium.launch(), ctx = await b.newContext({ serviceWorkers: 'block' }), p = await ctx.newPage();
  await p.route('**/__ref-say-notes.wav', (q) => q.fulfill({ status: 200, contentType: 'audio/wav', body: fs.readFileSync(WAV) }));
  await p.goto(BASE); await p.waitForTimeout(800);
  const r = await p.evaluate(async (wavUrl) => {
    const ac = new OfflineAudioContext(1, 16000, 16000);
    const get = async (u) => ac.decodeAudioData(await (await fetch(u)).arrayBuffer());
    const A = await get(wavUrl), B = await get(new URL('media/say-notes.m4a', location.href).href);
    const a = A.getChannelData(0), bb = B.getChannelData(0), sr = A.sampleRate;
    // lag of B against A over the first 3 s, +-80 ms
    let best = -1e9, lag = 0;
    for (let L = -Math.round(0.08 * sr); L <= Math.round(0.08 * sr); L++) {
      let s = 0; for (let i = 0; i < 3 * sr; i++) { const j = i + L; if (j >= 0 && j < bb.length) s += a[i] * bb[j]; }
      if (s > best) { best = s; lag = L; }
    }
    const N = await import('/js/note-cues.js');
    const names = ['Do', 'Do (low)', 'Fa', 'Fa (low)', 'Fa♯', 'La', 'La (low)', 'La half-flat', 'La♭', 'Mi', 'Mi half-flat', 'Mi half-flat (high)', 'Mi♭',
      'Mi♭ (high)', 'Re', 'Re (high)', 'Si', 'Si (low)', 'Si half-flat', 'Si♭', 'Si♭ (low)', 'Sol', 'Sol (low)', 'Sol♭'];
    const cues = names.map((n) => {
      const [s, d] = N.noteCue(n), i0 = Math.round(s * sr), i1 = Math.round((s + d) * sr);
      let xy = 0, xx = 0, yy = 0;
      for (let i = i0; i < i1; i++) { const x = a[i] || 0, y = bb[i] || 0; xy += x * y; xx += x * x; yy += y * y; }
      return { n, corr: +(xy / Math.sqrt(xx * yy || 1)).toFixed(3), dB: +(10 * Math.log10((yy || 1e-12) / (xx || 1e-12))).toFixed(2) };
    });
    let app = 'not tried';
    try { const live = new AudioContext(); const buf = await N.loadNoteCues(live); app = `decoded ${buf.duration.toFixed(2)} s at ${buf.sampleRate} Hz`; live.close(); } catch (e) { app = 'FAILED ' + e.message; }
    return { sr, wavS: +(a.length / sr).toFixed(3), m4aS: +(bb.length / B.sampleRate).toFixed(3), m4aSr: B.sampleRate, lagMs: +(lag / sr * 1000).toFixed(2), cues, app };
  }, new URL('__ref-say-notes.wav', BASE).href);
  await b.close();
  console.log(`wav ${r.wavS} s, m4a ${r.m4aS} s at ${r.m4aSr} Hz; lag ${r.lagMs} ms; app: ${r.app}`);
  const worst = r.cues.reduce((w, c) => (c.corr < w.corr ? c : w));
  const loud = r.cues.reduce((w, c) => (Math.abs(c.dB) > Math.abs(w.dB) ? c : w));
  console.log(`cues: lowest correlation ${worst.corr} (${worst.n}); largest level change ${loud.dB} dB (${loud.n})`);
  const ok = Math.abs(r.lagMs) <= 2 && r.cues.every((c) => c.corr >= 0.9 && Math.abs(c.dB) <= 1.5) && /^decoded/.test(r.app) && r.m4aS >= 17.35;
  console.log(ok ? 'PASS tech-say-cues' : 'FAIL tech-say-cues'); process.exit(ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
