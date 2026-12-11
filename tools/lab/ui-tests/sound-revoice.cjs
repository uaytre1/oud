// sound builder (2026-12-12): the re-voiced pluck bank and the joins, checked in Chromium on what Listen plays.
// Renders حب من تحب Player 1 (the site's own notes, js/library.js buildPass) with js/plucks.js renderPlucks and measures:
//  1. the bank: every take's attack (22% of its peak) within 2.5 ms of its slice start, as decoded by the browser (AAC)
//  2. fund: notes whose strongest of partials 1-3 (30-130 ms after the note) is the fundamental        mark >= 60%
//  3. dips: notes (0.1 s or more after the last) whose 150-5000 Hz level falls 6+ dB within the 30 ms before them: printed
//     only (a note's own fast decay counts too; the holes against the player are tools/lab/oud/sound_exam.py's row)
//  4. one room: a low note by the computer oud (js/audio.js oudInto) and his pluck at 45, levels within 3 dB
// usage: PWMOD=<playwright> node tools/lab/ui-tests/sound-revoice.cjs [repo copy]   (default: this copy; give the old copy
// for the before numbers). Before (build .79): bank 53/66, fund 35%, dips 63, -1.1 dB. After: see build-sound.md.
const fs = require('fs'), path = require('path'), pw = require(process.env.PWMOD || 'playwright');
const REPO = path.resolve(process.argv[2] || path.join(__dirname, '..', '..', '..'));
const TYPES = { '.js': 'text/javascript', '.json': 'application/json', '.m4a': 'audio/mp4' };
(async () => {
  const b = await pw.chromium.launch(), p = await b.newPage(), errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.route('http://lab.local/**', (r) => { const u = new URL(r.request().url()), f = path.join(REPO, decodeURIComponent(u.pathname));
    if (u.pathname === '/') return r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html>' });
    return fs.existsSync(f) && !fs.statSync(f).isDirectory() ? r.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' }); });
  await p.goto('http://lab.local/');
  const r = await p.evaluate(async () => {
    const P = await import('/js/plucks.js'), A = await import('/js/audio.js'), L = await import('/js/library.js'), sr = 44100;
    // 1. the bank as the browser decodes it
    const meta = await (await fetch('/media/plucks/plucks.json')).json(), ac = new OfflineAudioContext(1, 1, 24000), dec = {};
    for (const f of new Set(meta.samples.map((s) => s.file))) dec[f] = (await ac.decodeAudioData(await (await fetch('/media/plucks/' + f)).arrayBuffer())).getChannelData(0);
    let bankOk = 0;
    for (const s of meta.samples) { const d = dec[s.file], o = s.offset, n = Math.round(0.045 * 24000); let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(d[o + i])); let a = 0; while (a < n && Math.abs(d[o + a]) < 0.22 * pk) a++; if (a / 24 <= 2.5) bankOk++; }
    // 2-3. Player 1 as Listen plays it
    const song = L.SONGS.find((x) => x.id === 'hob-min-tihib'), v = song.versions.find((x) => x.id === 'player-1'), notes = L.buildPass(v.passes[0]).notes.map((n) => ({ ...n }));
    const buf = await P.renderPlucks(notes, 1, { sr }), x = buf.getChannelData(0), t0 = notes[0].t;
    const fo = new OfflineAudioContext(1, x.length, sr), src = fo.createBufferSource(), hp = fo.createBiquadFilter(), lp = fo.createBiquadFilter();
    src.buffer = buf; hp.type = 'highpass'; hp.frequency.value = 150; lp.type = 'lowpass'; lp.frequency.value = 5000; src.connect(hp).connect(lp).connect(fo.destination); src.start();
    const y = (await fo.startRendering()).getChannelData(0), H = 22, E = new Float32Array(Math.floor(y.length / H));
    for (let i = 0; i < E.length; i++) { let s = 0; for (let j = Math.max(0, i * H - 33); j < Math.min(y.length, i * H + 33); j++) s += y[j] * y[j]; E[i] = 10 * Math.log10(s / 66 + 1e-14); }
    const fr = (t) => Math.round(t * sr / H), goertzel = (a, n, f) => { const w = 2 * Math.PI * f / sr, c = 2 * Math.cos(w); let s1 = 0, s2 = 0; for (let i = 0; i < n; i++) { const win = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / n), s = x[a + i] * win + c * s1 - s2; s2 = s1; s1 = s; } return s1 * s1 + s2 * s2 - c * s1 * s2; };
    let fund = 0, all = 0, holes = 0; const ref = A.refHz ? A.refHz() : 440;
    notes.forEach((n, k) => {
      const t = 0.1 + (n.t - t0) + 0.006, a = Math.round((t + 0.03) * sr), N = Math.round(0.1 * sr), f0 = ref * 2 ** ((n.midi - 69) / 12);
      const best = (h) => Math.max(...[-0.02, -0.01, 0, 0.01, 0.02].map((c) => goertzel(a, N, h * f0 * 2 ** c)));   // within about 35 cents
      const p = [1, 2, 3].map(best); all++; if (p[0] >= p[1] && p[0] >= p[2]) fund++;
      if (k && n.t - notes[k - 1].t >= 0.1) { const i = fr(t), base = E[i - fr(0.035)]; let mn = Infinity; for (let j = i - fr(0.03); j <= i; j++) mn = Math.min(mn, E[j]); if (mn - base <= -6) holes++; }
    });
    // 4. one room: the computer oud's low note against his pluck, alone, levels (first 1.5 s)
    const lvl = (d) => 10 * Math.log10(d.slice(0, 1.5 * sr).reduce((s, v) => s + v * v, 0) / (1.5 * sr));
    const oc = new OfflineAudioContext(1, 2 * sr, sr); A.oudInto(oc, oc.destination)(45, 0, 4, 0.9);
    const syn = lvl((await oc.startRendering()).getChannelData(0));
    const pl = lvl((await P.renderPlucks([{ midi: 45, string: 4, finger: 0, t: 0, dur: 2, gain: 0.9 }], 1, { sr, dry: true, limit: false })).getChannelData(0).slice(Math.round(0.1 * sr)));
    return { bankOk, bankN: meta.samples.length, fund: Math.round(100 * fund / all), holes, room: +(syn - pl).toFixed(1) };
  });
  const ok = r.bankOk === r.bankN && r.fund >= 60 && Math.abs(r.room) <= 3 && !errs.length;
  console.log(`bank attacks within 2.5 ms ${r.bankOk}/${r.bankN} | fundamental strongest ${r.fund}% (mark 60) | dips ${r.holes} (printed only) | computer oud vs pluck ${r.room} dB (mark 3)`, errs.length ? errs : '');
  console.log(ok ? 'PASS' : 'FAIL'); await b.close(); process.exit(ok ? 0 : 1);
})();
