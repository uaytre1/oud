// E2 (docs/memory/songs-and-audio/the-ear.md): the same notes render to the same sound, and one renamed note does not
// change the sound of the notes after it. Player 1's notes rendered twice, and once with one early note renamed; the
// largest sample difference from 3 s after that note on. usage: PWMOD=<playwright> node tools/lab/take_repeat_test.cjs <reading.json in the app dir>
const http = require('node:http'), fs = require('node:fs/promises'), path = require('node:path');
const pw = require(process.env.PWMOD || 'playwright'), root = path.resolve(__dirname, '../..');
(async () => {
  const server = http.createServer(async (req, res) => {
    const file = path.resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/$/, '/index.html'));
    try { const b = await fs.readFile(file); res.writeHead(200, { 'Content-Type': file.endsWith('.js') ? 'text/javascript' : file.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); res.end(b); } catch (_) { res.writeHead(404).end(); }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const b = await pw.chromium.launch(), p = await b.newPage();
  await p.goto(`http://localhost:${server.address().port}/index.html`);
  const out = await p.evaluate(async (rf) => {
    const r = await (await fetch(rf)).json(), { renderPlucks } = await import('./js/plucks.js'), { NOTES } = await import('./js/notes.js');
    const objs = (rows) => rows.map((q, i) => ({ t: q.t, dur: Math.max(0.05, (i + 1 < rows.length ? rows[i + 1].t : q.t + 0.5) - q.t), midi: NOTES[q.key].midi, string: NOTES[q.key].string, gain: 0.9 }));
    const rows = r.notes.map((n) => ({ t: n[0], key: n[1] })), k = rows.findIndex((q) => q.t > 3 && NOTES[q.key].midi > 50);
    const other = Object.keys(NOTES).find((x) => NOTES[x].string === NOTES[rows[k].key].string && Math.abs(NOTES[x].midi - NOTES[rows[k].key].midi - 2) < 0.1);
    const changed = rows.map((q, i) => (i === k ? { t: q.t, key: other } : q));
    const a = (await renderPlucks(objs(rows), 1, { sr: 22050 })).getChannelData(0), a2 = (await renderPlucks(objs(rows), 1, { sr: 22050 })).getChannelData(0), c = (await renderPlucks(objs(changed), 1, { sr: 22050 })).getChannelData(0);
    const from = Math.round((rows[k].t - rows[0].t + 0.1 + 3) * 22050);
    let same = 0, after = 0, peak = 0; for (let i = 0; i < a.length; i++) { same = Math.max(same, Math.abs(a[i] - a2[i])); peak = Math.max(peak, Math.abs(a[i])); if (i >= from) after = Math.max(after, Math.abs(a[i] - c[i])); }
    return { at: rows[k].t, from: rows[k].key, to: other, same, after, peak };
  }, process.argv[2]);
  console.log(`two renders of the same notes: largest difference ${out.same.toExponential(2)}; ${out.from} -> ${out.to} at ${out.at.toFixed(2)} s: largest difference from 3 s after it ${out.after.toFixed(4)} (peak ${out.peak.toFixed(3)})`);
  await b.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
