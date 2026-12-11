// SOUND_EXAM (2026-12-12): render the real players' approved charts (Support/State/exam/charts.json, "real") with the
// app's own pluck sound (js/plucks.js renderPlucks, the very code Listen and The Ear use), from this copy, in headless
// Chromium; the browser serves this copy's files itself (no server, as tools/lab/exam/saved.mjs). Writes, per chart,
// <out>/<id>.wav (mono, 16 bit, 44.1 kHz, the first note at 0.1 s) and <id>.notes.json ([t, midi, course, finger, key],
// t in seconds of the render). tools/lab/oud/sound_exam.py measures them against the recordings.
// usage: PWMOD=<playwright> node tools/lab/oud/render_charts.cjs <charts.json> <out dir> [--ear] [--only id,id]
//   --ear renders as The Ear does (setEarRender(true): his real takes only, no FAST_DAMP), else as Listen plays.
const fs = require('fs'), path = require('path');
const pw = require(process.env.PWMOD || 'playwright');
const REPO = path.join(__dirname, '..', '..', '..');
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.m4a': 'audio/mp4', '.wav': 'audio/wav' };
(async () => {
  const a = process.argv.slice(2), charts = JSON.parse(fs.readFileSync(a[0])), out = a[1], ear = a.includes('--ear');
  const oi = a.indexOf('--only'), only = oi >= 0 ? a[oi + 1].split(',') : null;
  fs.mkdirSync(out, { recursive: true });
  const list = charts.real.filter((c) => (only ? only.some((o) => c.id.includes(o)) : !c.id.includes('__main__')));   // main = player-4's own notes, fewer
  const b = await pw.chromium.launch(), p = await b.newPage(), errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  if (process.env.INIT) await p.addInitScript(process.env.INIT);   // an A/B: a script run before the app (lab globals the code under test reads)
  await p.route('http://lab.local/**', (route) => {
    const u = new URL(route.request().url()), f = path.join(REPO, decodeURIComponent(u.pathname));
    if (u.pathname === '/') return route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>lab</title>' });
    if (!f.startsWith(REPO) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: '' });
    return route.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  await p.goto('http://lab.local/');
  for (const c of list) {
    const res = await p.evaluate(async ([c, ear]) => {
      const P = await import('/js/plucks.js'), { NOTES } = await import('/js/notes.js');
      if (P.setEarRender) P.setEarRender(ear);
      const t0 = c.notes[0].t;
      const notes = c.notes.map((n, i) => ({ ...NOTES[n.key], key: n.key, t: n.t - t0, dur: (i + 1 < c.notes.length ? c.notes[i + 1].t : n.t + 1) - n.t, gain: 0.9, grace: n.flag === 'g' }));
      const ms = performance.now(), buf = await P.renderPlucks(notes, 1, { sr: 44100 });
      if (P.setEarRender) P.setEarRender(false);
      const d = buf.getChannelData(0), q = new Int16Array(d.length); for (let i = 0; i < d.length; i++) q[i] = Math.round(Math.max(-1, Math.min(1, d[i])) * 32767);
      let s = ''; const u8 = new Uint8Array(q.buffer); for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768));
      return { pcm: btoa(s), ms: performance.now() - ms,
        notes: notes.map((n) => [+(n.t + 0.1).toFixed(4), n.midi, n.string, n.finger ?? 0, n.key]) };
    }, [c, ear]);
    const pcm = Buffer.from(res.pcm, 'base64'), n = pcm.length / 2, buf = Buffer.alloc(44 + n * 2);
    buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8); buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
    buf.writeUInt32LE(44100, 24); buf.writeUInt32LE(88200, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
    pcm.copy(buf, 44);
    fs.writeFileSync(path.join(out, c.id + '.wav'), buf);
    fs.writeFileSync(path.join(out, c.id + '.notes.json'), JSON.stringify({ audio: c.audio, start: c.start, tune: c.tune || 0, notes: res.notes }));
    console.log(c.id, (n / 44100).toFixed(1), 's in', (res.ms / 1000).toFixed(2), 's');
  }
  if (errs.length) console.log('page errors:', errs);
  await b.close();
})();
