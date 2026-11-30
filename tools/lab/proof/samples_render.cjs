// Notes alone with the app's own sound (js/plucks.js renderPlucks, in a browser), for the before/after samples
// (tools/lab/proof/samples.py). The same method as tools/render_versions.js (PLUCKS=on MYSONG=...), but on a port of
// our own (8765 is the other builder's test server) and with the raw samples written out, unscaled.
// usage: NODE_PATH=<Support/Tools/pw/node_modules> node samples_render.cjs <port> <song.json> <out.f32>
//   the app copy is served at http://localhost:<port>/ by the caller; writes float32 samples and <out.f32>.json {sr}
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [port, songPath, out] = process.argv.slice(2);
  const song = JSON.parse(fs.readFileSync(songPath, 'utf8'));
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto(`http://localhost:${port}/`);
  const r = await p.evaluate(async (my) => {
    const L = await import('./js/library.js');
    if (!L.SONGS.some((s) => s.id === my.id)) L.addSong(my);
    const ps = L.SONGS.find((s) => s.id === my.id).versions[0].passes[0];
    const notes = L.buildPass(ps, false).notes;                 // every written note, as Listen plays a made song
    const buf = await (await import('./js/plucks.js')).renderPlucks(notes, 1);
    return { sr: buf.sampleRate, data: Array.from(buf.getChannelData(0)) };
  }, song);
  fs.writeFileSync(out, Buffer.from(new Float32Array(r.data).buffer));
  fs.writeFileSync(out + '.json', JSON.stringify({ sr: r.sr }));
  await b.close();
})();
