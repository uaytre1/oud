// ONE_ROOM (2026-12-12, the sound critique F8: "a synth note and a pluck at the same pitch have long-term bands within 3 dB"):
// renders one note as the computer oud plays it under the plucks (js/audio.js oudInto) and as his pluck (js/plucks.js
// renderPlucks, dry, no limiter), both alone, and prints each band's level (dB) against the note's whole level, the
// difference, and both levels. usage: PWMOD=<playwright> node tools/lab/oud/synth_vs_pluck.cjs [midi ...]  (default 45 50 53)
const fs = require('fs'), path = require('path'), pw = require(process.env.PWMOD || 'playwright');
const REPO = path.join(__dirname, '..', '..', '..');
const TYPES = { '.js': 'text/javascript', '.json': 'application/json', '.m4a': 'audio/mp4' };
(async () => {
  const mids = process.argv.slice(2).map(Number); if (!mids.length) mids.push(45, 50, 53);
  const b = await pw.chromium.launch(), p = await b.newPage();
  await p.route('http://lab.local/**', (r) => { const u = new URL(r.request().url()), f = path.join(REPO, decodeURIComponent(u.pathname));
    if (u.pathname === '/') return r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html>' });
    return fs.existsSync(f) && !fs.statSync(f).isDirectory() ? r.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' }); });
  await p.goto('http://lab.local/');
  const res = await p.evaluate(async (mids) => {
    const P = await import('/js/plucks.js'), A = await import('/js/audio.js'), { NOTES } = await import('/js/notes.js'), sr = 44100, out = [];
    const bands = [[60, 150], [150, 400], [400, 1000], [1000, 3000], [3000, 8000]];
    const spec = (d) => {   // band powers by a plain DFT on 4096-sample frames (Hann), first 1.5 s
      const N = 4096, re = new Float64Array(N / 2), pw = new Float64Array(N / 2);
      for (let o = 0; o + N <= Math.min(d.length, 1.5 * sr); o += N / 2) for (let k = 1; k < N / 2; k += 1) {
        let a = 0, c = 0; for (let n = 0; n < N; n += 2) { const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * n / N), v = d[o + n] * w; a += v * Math.cos(2 * Math.PI * k * n / N); c += v * Math.sin(2 * Math.PI * k * n / N); } pw[k] += a * a + c * c; }
      const tot = pw.reduce((s, x) => s + x, 0), f = (k) => k * sr / N;
      return { bands: bands.map(([lo, hi]) => { let s = 0; for (let k = 1; k < N / 2; k++) if (f(k) >= lo && f(k) < hi) s += pw[k]; return 10 * Math.log10(s / tot + 1e-12); }), rms: 10 * Math.log10(d.slice(0, 1.5 * sr).reduce((s, x) => s + x * x, 0) / (1.5 * sr)) };
    };
    for (const m of mids) {
      const key = Object.keys(NOTES).find((k) => NOTES[k].midi === m && !NOTES[k].low) || Object.keys(NOTES).find((k) => NOTES[k].midi === m);
      const oc = new OfflineAudioContext(1, 2 * sr, sr); A.oudInto(oc, oc.destination)(m, 0.0, 4, 0.9);
      const syn = (await oc.startRendering()).getChannelData(0);
      const pl = (await P.renderPlucks([{ ...NOTES[key], t: 0, dur: 2, gain: 0.9 }], 1, { sr, dry: true, limit: false })).getChannelData(0).slice(Math.round(0.1 * sr));
      out.push({ m, key, syn: spec(syn), pl: spec(pl) });
    }
    return out;
  }, mids);
  console.log('midi  bands 60-150 150-400 400-1k 1k-3k 3k-8k (dB vs whole note), synth / pluck / diff; level synth vs pluck');
  for (const r of res) console.log(r.m, r.key.padEnd(5), r.syn.bands.map((v, i) => `${v.toFixed(1)}/${r.pl.bands[i].toFixed(1)}/${(v - r.pl.bands[i]).toFixed(1)}`).join('  '), ` level ${r.syn.rms.toFixed(1)} vs ${r.pl.rms.toFixed(1)}`);
  await b.close();
})();
