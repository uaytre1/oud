// The Ear Pass on one recording in a real browser (js/ear.js with js/plucks.js): its ADD candidates, then its RENAME ones.
// usage: PWMOD=<playwright> node tools/lab/ear_check.cjs <reading.json in the app dir> <recording.f32 (22050 Hz mono) in the app dir>
const http = require('node:http'), fs = require('node:fs/promises'), path = require('node:path');
const pw = require(process.env.PWMOD || 'playwright'), root = path.resolve(__dirname, '../..');
const [readingFile, f32File, outFile] = process.argv.slice(2);   // outFile: the reading after The Ear Pass (optional)
(async () => {
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wav': 'audio/wav' };
  const server = http.createServer(async (req, res) => {
    const file = path.resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/$/, '/index.html'));
    try { const b = await fs.readFile(file); res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' }); res.end(b); } catch (_) { res.writeHead(404).end(); }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const b = await pw.chromium.launch(), p = await b.newPage();
  await p.goto(`http://localhost:${server.address().port}/index.html`);
  const out = await p.evaluate(async ([rf, yf]) => {
    const r = await (await fetch(rf)).json(), y = new Float32Array(await (await fetch(yf)).arrayBuffer());
    const { earPass } = await import('./js/ear.js'), { renderPlucks } = await import('./js/plucks.js'), { NOTES } = await import('./js/notes.js');
    const t0 = performance.now(), made = await earPass(r, y, NOTES, (notes) => renderPlucks(notes, 1, { sr: 22050 }));
    return { final: r, seconds: (performance.now() - t0) / 1000, playing: r.notes[r.notes.length - 1][0],
      rows: (r.suggestions || []).map((c) => ({ t: +(r.start + c.t).toFixed(3), key: `${c.kind} ${c.kind === 'ADD' ? c.note[1] : c.kind === 'RENAME' ? c.from + ' -> ' + c.to : c.key} (${c.source})`, without: c.before, with: c.after, kept: !!c.made })) };
  }, [readingFile, f32File]);
  if (outFile) await fs.writeFile(outFile, JSON.stringify(out.final));
  for (const x of out.rows) console.log(`${x.t.toFixed(3)} ${x.key}: 2 s rating without ${x.without}, with ${x.with} -> ${x.kept ? 'KEPT' : 'left out'}`);
  console.log(`kept ${out.rows.filter((x) => x.kept).length} of ${out.rows.length}; ${out.seconds.toFixed(1)} s for ${out.playing.toFixed(0)} s of playing = ${(60 * out.seconds / out.playing).toFixed(1)} s per minute`);
  await b.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
