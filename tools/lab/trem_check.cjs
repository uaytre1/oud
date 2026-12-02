// EAR_TREM on one recording in a real browser: The Ear Pass, then The Ear's choice of way per tremolo span (js/ear.js
// earTrem); the whole clip rated before (every span as written) and after (the chosen ways), the same notes.
// usage: PWMOD=<playwright> node tools/lab/trem_check.cjs <reading.json in the app dir> <recording.f32 (22050 mono) in the app dir>
const http = require('node:http'), fs = require('node:fs/promises'), path = require('node:path');
const pw = require(process.env.PWMOD || 'playwright'), root = path.resolve(__dirname, '../..');
const [readingFile, f32File] = process.argv.slice(2);
(async () => {
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css' };
  const server = http.createServer(async (req, res) => {
    const file = path.resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/$/, '/index.html'));
    try { const b = await fs.readFile(file); res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' }); res.end(b); } catch (_) { res.writeHead(404).end(); }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const b = await pw.chromium.launch(), p = await b.newPage();
  await p.goto(`http://localhost:${server.address().port}/index.html`);
  const out = await p.evaluate(async ([rf, yf]) => {
    const r = await (await fetch(rf)).json(), y = new Float32Array(await (await fetch(yf)).arrayBuffer());
    const E = await import('./js/ear.js'), { renderPlucks } = await import('./js/plucks.js'), { NOTES } = await import('./js/notes.js');
    const rend = (notes, spans) => renderPlucks(notes, 1, { sr: 22050, spans });
    await E.earPass(r, y, NOTES, (n) => rend(n));
    const t0 = performance.now(), changed = await E.earTrem(r, y, NOTES, rend), secs = (performance.now() - t0) / 1000;
    // the whole clip, every note, at the recording's pitch; before = spans as written, after = the chosen ways
    const notes = r.notes.map((n, i) => ({ t: r.start + n[0], dur: Math.max(0.05, (i + 1 < r.notes.length ? r.notes[i + 1][0] : n[0] + 0.5) - n[0]), midi: NOTES[n[1]].midi + (r.offset || 0), string: NOTES[n[1]].string, gain: 0.9 }));
    const spans = (r.tremolo || []).filter((sp) => sp.way).map((sp) => ({ ...sp, t0: sp.t0 + r.start, t1: sp.t1 + r.start, midi: sp.midi + (r.offset || 0), start: sp.start != null ? sp.start + r.start : undefined, times: sp.times ? sp.times.map((t) => t + r.start) : undefined }));
    const whole = async (sp) => { const x = (await rend(notes, sp)).getChannelData(0), off = Math.round((0 - notes[0].t + 0.1) * 22050), c = new Float32Array(y.length); for (let i = 0; i < c.length; i++) { const j = off + i; if (j >= 0 && j < x.length) c[i] = x[j]; } return E.rate(y, c, 2.5); };
    const before = await whole(null), after = await whole(spans);
    return { changed, secs, spans: (r.tremolo || []).map((sp) => ({ t: +(r.start + sp.t0).toFixed(2), midi: sp.midi, count: sp.count, asWritten: sp.asWritten, way: sp.way ? `${sp.way.mode}${sp.way.gains ? '+loudness' : ''}${sp.way.keepFirst ? '+first as written' : ''}` : 'as written', wayRating: sp.wayRating })), before, after };
  }, [readingFile, f32File]);
  for (const s of out.spans) console.log(`span ${s.t} s midi ${s.midi} (${s.count} strokes): ${s.way}${s.wayRating != null ? ` (${s.asWritten} -> ${s.wayRating})` : ''}`);
  const f = (x) => `${x.rating.toFixed(1)} (rhythm ${x.rhythm.toFixed(1)}, melody ${x.melody.toFixed(1)}, loudness ${x.loudness.toFixed(1)})`;
  console.log(`spans changed ${out.changed} of ${out.spans.length} (${out.secs.toFixed(1)} s); WHOLE CLIP before ${f(out.before)} after ${f(out.after)}`);
  await b.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
