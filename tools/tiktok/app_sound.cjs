// TikTok lesson layer: app_sound.wav, the app's own oud sound of one pass (what Listen plays: his plucks, js/plucks.js
// renderPlucks; SYNTH=on: the computer oud, js/audio.js renderOffline), 48 kHz 24-bit mono, the first note's attack at
// exactly lead_in seconds, cut or padded to exactly <seconds> long. A fallback and a timing reference, never the sound of
// another player.
// usage: NODE_PATH=<playwright node_modules> node tools/tiktok/app_sound.cjs <song> <version> <pass> <out.wav> <seconds> [lead_in=0] [speed=1]
// speed < 1: the app's own slow playback (renderPlucks(notes, speed): later onsets, the same pitch)
// Both renderers place a note at 0.1 s + its time (js/plucks.js and js/audio.js), so 0.1 s is cut from the front.
// check_sync.py measures the attacks afterwards.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const { spawn, execFileSync } = require('child_process');
const [song, ver, pass, outWav, secs, leadArg, speedArg, maxArg] = process.argv.slice(2);
const SPEED = +(speedArg || 1), MAX_S = +(maxArg || 0); // MAX_S > 0: only the notes that start within MAX_S s
const ROOT = path.resolve(__dirname, '../..'), PORT = 8771, SR = 48000, LEAD = +(leadArg || 0), LEN = +secs;
const FFMPEG = fs.existsSync('/opt/homebrew/bin/ffmpeg') ? '/opt/homebrew/bin/ffmpeg' : 'ffmpeg';
(async () => {
  const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 1200));
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ serviceWorkers: 'block' });   // or the app's offline cache answers before PLUCKS_DIR
    // PLUCKS_DIR: a folder with changed pluck files (the same names; a WAV inside is fine) used for this video only, never the app's
    if (process.env.PLUCKS_DIR) await p.route('**/media/plucks/*', (route) => { const f = path.join(process.env.PLUCKS_DIR, path.basename(new URL(route.request().url()).pathname)); return fs.existsSync(f) ? route.fulfill({ status: 200, body: fs.readFileSync(f) }) : route.continue(); });
    // HAND_DAMP=clash | all: the string just played is muted when the next note comes on another string, as the player's hand does
    // (measured on انتحل شخصيتك, 2026-12-16: the old صول is 17-27 dB under the new فا in the real playing, 4-7 dB in the app, whose
    // open strings ring on). clash: only notes at most 2.5 half steps apart; all: every note. This video only, never the app's js/plucks.js.
    if (process.env.HAND_DAMP) await p.route('**/js/plucks.js', (route) => {
      const src = fs.readFileSync(path.join(ROOT, 'js/plucks.js'), 'utf8');
      const old = 'if (!out[i].settled && !out[i].n.trem && out[i].n.finger) {\n        out[i].stops.push([t + 0.035, 0.20, 10 ** (-3.0 / 20)]); out[i].settled = true;';
      if (src.split(old).length !== 2) throw new Error('HAND_DAMP: js/plucks.js changed, the line to replace is not there once');
      const near = process.env.HAND_DAMP === 'all' ? 'true' : 'Math.abs(out[i].n.midi - m) <= 2.5';
      route.fulfill({ status: 200, contentType: 'text/javascript', body: src.replace(old, `if (!out[i].settled && !out[i].n.trem && (out[i].n.finger || ${near})) {
        out[i].stops.push(${near} ? [t + 0.012, 0.11, 10 ** (-26 / 20)] : [t + 0.035, 0.20, 10 ** (-3.0 / 20)]); out[i].settled = true;`) });
    });
    await p.goto(`http://127.0.0.1:${PORT}/`);
    const my = process.env.MYSONG ? JSON.parse(fs.readFileSync(process.env.MYSONG, 'utf8')) : null; // a song made from a video
    const r = await p.evaluate(async ([sid, vid, pid, synth, sr, speed, maxS, my]) => {
      const L = await import('./js/library.js'); if (my) L.addSong(my);
      const ps = L.SONGS.find((s) => s.id === sid).versions.find((v) => v.id === vid).passes.find((x) => x.id === pid);
      const all = L.buildPass(ps).notes, notes = maxS > 0 ? all.filter((n) => (n.t - all[0].t) / speed < maxS) : all;
      const buf = synth ? await (await import('./js/audio.js')).renderOffline(notes, speed) : await (await import('./js/plucks.js')).renderPlucks(notes, speed, { sr, spans: (ps.tremolo || []).filter((sp) => sp.way && sp.t1 <= notes[notes.length - 1].t + 0.01) }); // the tremolo spans, as the app's own previews pass them
      return { sr: buf.sampleRate, data: Array.from(buf.getChannelData(0)) };
    }, [song, ver, pass, process.env.SYNTH === 'on', SR, SPEED, MAX_S, my]);
    const cut = Math.round(0.1 * r.sr), lead = Math.round(LEAD * r.sr), n = Math.round(LEN * r.sr);
    let pk = 0; for (const x of r.data) pk = Math.max(pk, Math.abs(x));
    const g = pk > 0.89 ? 0.89 / pk : 1;   // never clip the 24-bit file: a peak over -1 dBFS is scaled down (loudness is set later)
    const f = new Float32Array(n);
    for (let i = 0; i < n; i++) { const j = i - lead + cut; f[i] = j >= 0 && j < r.data.length ? g * r.data[j] : 0; }
    const raw = outWav + '.f32'; fs.writeFileSync(raw, Buffer.from(f.buffer));
    execFileSync(FFMPEG, ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(r.sr), '-ac', '1', '-i', raw,
      ...(r.sr !== SR ? ['-af', `aresample=${SR}:resampler=soxr`] : []), '-ar', String(SR), '-c:a', 'pcm_s24le', '-t', String(LEN), outWav]);
    fs.unlinkSync(raw);
    let peak = 0; for (const x of r.data) peak = Math.max(peak, Math.abs(x));
    console.log(`${outWav}: rendered at ${r.sr} Hz, ${LEN} s, lead-in ${LEAD} s, peak ${peak.toFixed(3)}${process.env.SYNTH === 'on' ? ' (computer oud)' : ' (his plucks)'}`);
  } finally { await b.close(); srv.kill(); }
})();
