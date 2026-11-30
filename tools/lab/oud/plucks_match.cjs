// Does the browser pluck player (js/plucks.js renderPlucks) join notes like tools/lab/oud/render_import2.py (no --dyn)?
// Renders one phrase in Chromium and writes the same notes for the Python renderer; plucks_match.py compares the two.
// usage: PWMOD=<playwright> node plucks_match.cjs <port> <outdir> [song] [version] [seconds] [ring|dry]   (site served on <port>)
// ring (default): ring 2, as the app plays; dry: the sound before ring 2 (render_import2.py --dry). Both without the soft limit.
// song may also be a notes file ({notes: [{t, midi, string}]}, e.g. fast repeats for the pairs); version and seconds are then unused.
// Default phrase: حب إيه Player 4, the first 12 s of its main notes without the two low فا (those use the computer oud in
// the app and a recorded low فا in Python, so they cannot match): same-note re-picks (53 x4), note changes on a string and
// picks under 0.12 s apart are all in it.
const { chromium } = require(process.env.PWMOD); const fs = require('fs');
const [port, out, song = 'hob-eih', version = 'player-4', secs = '12', mode = 'ring'] = process.argv.slice(2);
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto(`http://localhost:${port}/`);
  const file = song.endsWith('.json') ? JSON.parse(fs.readFileSync(song, 'utf8')).notes : null;
  const r = await p.evaluate(async ([song, version, secs, mode, file]) => {
    const L = await import('./js/library.js'), P = await import('./js/plucks.js');
    let notes = file;
    if (!notes) {
      const v = L.SONGS.find((s) => s.id === song).versions.find((x) => x.id === version);
      const all = L.buildPass(v.passes[0], true).notes, t0 = all[0].t;
      notes = all.filter((n) => n.t - t0 < secs && n.midi >= 43).map((n) => ({ t: n.t, midi: n.midi, string: n.string, dur: n.dur }));
    }
    const buf = await P.renderPlucks(notes, 1, { dry: mode === 'dry', limit: false });   // without the soft limit
    return { sr: buf.sampleRate, data: Array.from(buf.getChannelData(0)), notes: notes.map((n) => ({ t: +(0.1 + n.t - notes[0].t).toFixed(6), midi: n.midi, string: n.string })) };
  }, [song, version, +secs, mode, file]);
  const n = r.data.length, buf = Buffer.alloc(44 + n * 4);     // 32-bit float WAV, as rendered (no levelling)
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(3, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(r.sr, 24); buf.writeUInt32LE(r.sr * 4, 28);
  buf.writeUInt16LE(4, 32); buf.writeUInt16LE(32, 34); buf.write('data', 36); buf.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) buf.writeFloatLE(r.data[i], 44 + i * 4);
  fs.writeFileSync(`${out}/browser.wav`, buf); fs.writeFileSync(`${out}/notes.json`, JSON.stringify({ notes: r.notes, mode }));
  console.log('browser render', (n / r.sr).toFixed(2), 's at', r.sr, 'Hz,', r.notes.length, 'notes');
  await b.close();
})();
