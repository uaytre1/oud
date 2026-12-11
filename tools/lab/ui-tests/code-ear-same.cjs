// EAR_WORKER: The Ear in a Worker must give EXACTLY the same song as The Ear on the page, and must not freeze the page.
// Runs the upload's Ear steps (as js/my-songs.js: earPass, the after-renames, earTrem) twice on the same reading: with
// js/ear.js as it was at <base commit> and with js/ear.js now. Compares the whole reading afterwards (notes, levels,
// every suggestion's two ratings, every tremolo way and rating) byte for byte, and counts main-thread long tasks.
// Passes when the song is the same (notes, levels, every Ear decision, every tremolo way kept) and no task is over 1 s.
// The reading: node tools/lab/analyze_recording.mjs <wav> > reading.json; the recording at 22050 Hz mono float32:
// ffmpeg -i <wav> -ac 1 -ar 22050 -f f32le y.f32   (both private: keep them outside the repo)
// usage: PWMOD=<playwright> node tools/lab/ui-tests/code-ear-same.cjs <reading.json> <y.f32> [base commit, default 1e47512]
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
const pw = require(process.env.PWMOD || 'playwright');
const ROOT = path.resolve(__dirname, '../../..');
const [readingFile, yFile, base = '1e47512'] = process.argv.slice(2);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.m4a': 'audio/mp4', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  let f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html';
  fs.readFile(f, (e, b) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(b); });
});
(async () => {
  const oldEar = execFileSync('git', ['show', `${base}:js/ear.js`], { cwd: ROOT, encoding: 'utf8' });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/`;
  const browser = await pw.chromium.launch();
  const ctx = await browser.newContext({ serviceWorkers: 'block' });
  await ctx.route('**/js/ear-base.js', (r) => r.fulfill({ contentType: 'text/javascript', body: oldEar }));
  await ctx.route('**/__reading.json', (r) => r.fulfill({ contentType: 'application/json', body: fs.readFileSync(readingFile) }));
  await ctx.route('**/__y.f32', (r) => r.fulfill({ contentType: 'application/octet-stream', body: fs.readFileSync(yFile) }));
  // each run in a fresh page, so nothing one run leaves in a module (caches, counters) reaches the other
  const run = async (mod) => { const page = await ctx.newPage();
  page.on('pageerror', (e) => console.error('page error: ' + e.message));
  await page.goto(url + 'version.json');   // same origin as the app, without starting the app
  const out = await page.evaluate(async (mod) => {
    const long = []; const po = new PerformanceObserver((l) => { for (const e of l.getEntries()) long.push(Math.round(e.duration)); }); po.observe({ type: 'longtask' });
    const r = await (await fetch('/__reading.json')).json(), y = new Float32Array(await (await fetch('/__y.f32')).arrayBuffer());
    const E = await import(mod), { renderPlucks } = await import('/js/plucks.js'), { NOTES } = await import('/js/notes.js');
    const t0 = performance.now();
    if (r.suggestions && r.suggestions.length) await E.earPass(r, y, NOTES, (notes) => renderPlucks(notes, 1, { sr: 22050 }));
    if ((r.melAfter && r.melAfter.length) || (r.restrikeAfter && r.restrikeAfter.length)) { E.applyMelAfter(r, NOTES); E.applyRestrikeAfter(r, NOTES); E.mergeDoubles(r, NOTES); }
    if (r.earTrem && r.tremolo && r.tremolo.length) await E.earTrem(r, y, NOTES, (notes, spans) => renderPlucks(notes, 1, { sr: 22050, spans }));
    const seconds = (performance.now() - t0) / 1000;
    await new Promise((w) => setTimeout(w, 200)); po.disconnect();
    const parts = { notes: JSON.stringify([r.notes, r.levels]), suggestions: JSON.stringify((r.suggestions || []).map((c) => [c.kind, c.t, c.before, c.after, !!c.made])),
      ways: JSON.stringify((r.tremolo || []).map((sp) => [sp.t0, sp.way || null])), wayRatings: JSON.stringify((r.tremolo || []).map((sp) => sp.ratings || null)) };
    return { parts, json: JSON.stringify(r), seconds, notes: r.notes.length, made: (r.suggestions || []).filter((c) => c.made).length, spans: (r.tremolo || []).length,
      long: long.length, longSec: long.reduce((a, b) => a + b, 0) / 1000, worst: Math.max(0, ...long), over1s: long.filter((x) => x > 1000).length, over200: long.filter((x) => x > 200).length };
  }, mod);
  await page.close(); return out; };
  // CONTROL=1: the old Ear against itself (shows whether two runs of the same code can differ at all)
  const a = await run('/js/ear-base.js'), b = await run(process.env.CONTROL ? '/js/ear-base.js' : '/js/ear.js');
  for (const [n, x] of [[`before (${base})`, a], ['now', b]]) console.log(`${n.padEnd(18)} ${x.seconds.toFixed(1)} s, ${x.notes} notes, ${x.made} changes made, ${x.spans} tremolo spans; long tasks ${x.long} (${x.longSec.toFixed(1)} s), worst ${x.worst} ms, over 1 s ${x.over1s}, over 200 ms ${x.over200}`);
  for (const k of Object.keys(a.parts)) console.log(`  ${k.padEnd(12)} ${a.parts[k] === b.parts[k] ? 'same' : 'DIFFERENT'}`);
  // the tremolo ratings of one way can differ between two runs of the SAME old code (CONTROL=1 shows it on a real
  // player's clip: a render that does not repeat exactly); the song itself (notes, levels, changes made, ways kept) must not
  const songSame = ['notes', 'suggestions', 'ways'].every((k) => a.parts[k] === b.parts[k]);
  console.log(songSame ? 'SONG SAME: notes, levels, every Ear decision and every tremolo way kept are identical' : 'SONG DIFFERENT');
  const same = a.json === b.json;
  if (!same) { let i = 0; while (i < a.json.length && a.json[i] === b.json[i]) i++; console.log('first difference at char ' + i + ':\n  before ' + a.json.slice(Math.max(0, i - 80), i + 80) + '\n  now    ' + b.json.slice(Math.max(0, i - 80), i + 80)); }
  console.log(same ? `SAME: the reading after The Ear is identical (${a.json.length} bytes)` : 'DIFFERENT');
  await browser.close(); server.close();
  process.exit(songSame && b.over1s === 0 ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
