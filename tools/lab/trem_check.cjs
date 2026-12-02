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
    const ev = (T) => { if (!T || T.length < 3) return null; const d = T.slice(1).map((t, k) => t - T[k]), m = d.reduce((a, b) => a + b, 0) / d.length; return Math.sqrt(d.reduce((a, b) => a + (b - m) ** 2, 0) / d.length) / m; };
    return { changed, secs, whole: r.tremWhole, spans: (r.tremolo || []).map((sp) => ({ t: +(r.start + sp.t0).toFixed(2), len: +(sp.t1 - sp.t0).toFixed(2), key: sp.key, count: sp.count, rate: sp.rate, uneven: ev(sp.times),
      way: sp.way ? `${sp.way.mode}${sp.way.gains ? '+loudness' : ''}${sp.way.keepFirst ? '+first' : ''}` : 'as written', wayRating: sp.wayRating ?? sp.asWritten, ratings: sp.ratings || {} })) };
  }, [readingFile, f32File]);
  const R = out.spans.filter((s) => s.ratings && s.ratings['as written'] != null), avg = (f) => { const v = R.map(f).filter((x) => x != null); return v.length ? (v.reduce((a, b) => a + b, 0) / v.length).toFixed(1) : '-'; };
  const top = (s, re) => { const v = Object.entries(s.ratings).filter(([k]) => re.test(k)).map(([, x]) => x); return v.length ? Math.max(...v) : null; };
  for (const s of out.spans) console.log(`span ${s.t} s ${s.key} ${s.len} s, ${s.count ?? '-'} strokes at ${s.rate}/s, ${s.uneven == null ? 'evenness -' : (s.uneven < 0.15 ? 'even' : 'uneven') + ' (' + s.uneven.toFixed(2) + ')'}: chose ${s.way} ${s.wayRating} | as written ${s.ratings['as written'] ?? '-'}, own ${s.ratings['own+loudness'] ?? '-'}, ceiling (times+loudness) ${s.ratings['times+loudness'] ?? '-'}, best grid ${top(s, /^grid/) ?? '-'}`);
  console.log(`SPAN AVERAGE (${R.length} spans, each its own 3 s): chosen ${avg((s) => s.wayRating)}, as written ${avg((s) => s.ratings['as written'])}, own ${avg((s) => s.ratings['own+loudness'])}, ceiling ${avg((s) => s.ratings['times+loudness'])}, best of all ${avg((s) => Math.max(...Object.values(s.ratings)))}`);
  console.log(`WHOLE CLIP ${JSON.stringify(out.whole)}; ${out.secs.toFixed(1)} s`);
  await b.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
