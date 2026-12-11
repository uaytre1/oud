// UP_CUT check (2026-12-11, upload worker): js/my-songs.js decodeRecording on a long file decodes only its first
// 302 s (whole chunks of an MP4: up to 400 s), reports the whole length, and the samples it decodes are the recording's own (the same as ffmpeg's decode of the
// same seconds, after aligning by the best lag within 0.1 s; a correlation of 0.98 or more).
// usage: PWMOD=<playwright> node tools/lab/ui-tests/upload-cut.cjs <file> [<file> ...]   (ffmpeg on PATH)
const fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
const { chromium } = require(process.env.PWMOD);
const REPO = path.join(__dirname, '..', '..', '..');
const TYPES = { '.js': 'text/javascript', '.json': 'application/json', '.html': 'text/html' };
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  await p.route('http://app.local/**', (route) => {
    const u = new URL(route.request().url()), f = path.join(REPO, decodeURIComponent(u.pathname));
    if (u.pathname === '/t.html') return route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><input type=file id=f>' });
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: '' });
    return route.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  await p.goto('http://app.local/t.html');
  let fails = 0;
  for (const file of process.argv.slice(2)) {
    await p.setInputFiles('#f', file);
    const r = await p.evaluate(async () => {
      const { decodeRecording } = await import('/js/my-songs.js'), f = document.querySelector('#f').files[0], t0 = performance.now();
      const { ab, full } = await decodeRecording(f), x = ab.getChannelData(0), pick = [];
      for (const s of [10, 150, 290]) pick.push(Array.from(x.subarray(Math.round(s * ab.sampleRate), Math.round((s + 0.5) * ab.sampleRate))));
      return { seconds: ab.length / ab.sampleRate, rate: ab.sampleRate, channels: ab.numberOfChannels, full, ms: Math.round(performance.now() - t0), pick };
    });
    // the same stretches from ffmpeg (first channel, the page's rate), matched by the best lag within 0.1 s
    const ref = new Float32Array(new Uint8Array(execFileSync('ffmpeg', ['-v', 'error', '-nostdin', '-i', file, '-t', '300', '-vn', '-af', 'pan=mono|c0=c0', '-ar', String(r.rate), '-f', 'f32le', '-'], { maxBuffer: 1 << 30 })).buffer);
    const corr = [10, 150, 290].filter((s) => s + 0.6 < r.seconds).map((s, k) => { const a = r.pick[k], L = Math.round(0.1 * r.rate); let best = 0;
      for (let lag = -L; lag <= L; lag += 1) { let xy = 0, xx = 0, yy = 0; const o = Math.round(s * r.rate) + lag; for (let i = 0; i < a.length; i += 4) { const y = ref[o + i] || 0; xy += a[i] * y; xx += a[i] * a[i]; yy += y * y; } best = Math.max(best, xy / Math.sqrt(xx * yy + 1e-12)); }
      return +best.toFixed(3); });
    const ok = r.seconds <= 400 && (r.full == null || r.full >= r.seconds) && corr.every((c) => c >= 0.98);
    if (!ok) fails++;
    console.log(ok ? 'PASS' : 'FAIL', path.basename(file), JSON.stringify({ decoded: +r.seconds.toFixed(2), full: r.full && +r.full.toFixed(1), rate: r.rate, ms: r.ms, corr }));
  }
  await b.close(); process.exit(fails ? 1 : 0);
})();
