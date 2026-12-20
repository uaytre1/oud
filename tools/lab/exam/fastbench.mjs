// THE FAST BENCHMARK: fast runs, tremolos and unsure notes, with EXACT truth (2026-12-18, Builder 10; the owner: "there needs
// to be a benchmark that you can measure on ... You need to find out which notes are sure and which notes are not ... Too many
// unsure notes that are actual notes played that are getting deleted, and it's a big problem on very fast plays, on tremolos").
// Every number is counted against a known answer; nothing is judged by ear.
//
// PARTS (each one run is under 10 minutes on the team Mac; readings cached per reader version AND switch set):
//   made-dev, made-held  pieces MADE with the live app's own pluck sound (js/plucks.js renderPlucks: his strict bank, smooth
//                        joins, course pairs, down/up strokes), so every stroke's name and time is known. Two kinds:
//                        FAST pieces (runs on changing notes 8-20 a second, one-string and two-string tremolos 10-20 a second,
//                        repeated picks) and NATURAL song-like pieces (melodies of the app's own songs in their maqam, with
//                        runs, tremolos on held notes and phrase ends, repeats). Conditions: clean, a real hand drum (the
//                        separated darbuka of a real recording, its own rhythm), real soft singing (a separated voice: may
//                        hold a little oud bleed), room noise (MADE: pink noise 17.7 dB under the picks, the median floor of
//                        19 real recordings), and the oud tuned 2.29 half steps low (the owner's drum clip). 'held' is
//                        written with the same recipe and other seeds and melodies BEFORE any fix: it decides, dev is for work.
//   real                 CERTAIN real songs (tools/lab/exam/sure.mjs items, both its halves: 'tune' and 'look'; 'look' is only
//                        reported, never used to choose a rule) and اعبر's known stroke TIMES (hard card, times only).
//   trem                 the tremolo exam's dev half (34 cases; tools/lab/exam/trem.mjs scoring), with the switches given.
// SCORE per piece, per kind of note (slow / run / trem1 / trem2 / rep) and per condition: true notes RIGHT and SURE (main), right
// but HEARD-ONLY ('g': the owner's "actual notes getting deleted"), MISSED, WRONG name (sure / heard-only), EXTRA written notes
// (sure / heard-only; made pieces only); tremolo spans found / missed / false and the strokes COUNTED against the true count;
// REFUSED as not oud. Pairing is score.mjs's (exact name within 60 ms, one to one). Plus a list of WHERE it goes wrong (time,
// kind, a drum hit within 40 ms).
//
// usage (Support/Tools/pw/node/bin first on PATH, ffmpeg on PATH; heavy steps under the lock):
//   PWMOD=<playwright> node tools/lab/exam/fastbench.mjs make <bench dir> <origin of this repo served> --drum <drums.wav>
//        --oud <the same recording's oud stem> --voice <a vocal stem> [--voice-oud <the oud stem of the voice's recording>]   writes <bench dir>/made/*.wav + made.json + render check
//   node tools/lab/exam/fastbench.mjs run <bench dir> <made-dev|made-held|real|trem> [--reader <repo copy>] [--label name]
//        [--sw module:PATH=value ...] [--where] [--trem <trem-exam dir>] [--exam <exam dir>]
//        e.g. --sw upload-analyze:OUD_CHECK.TWO=true   (a switch is set in the reading process before it reads)
//   node tools/lab/exam/fastbench.mjs read <repo> <audio> <out.json> [module:PATH=value ...]   (one reading; used by run)
// Audio, readings and tables stay private in <bench dir> (Support/State/exam/clips/bench); only this tool is in git.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process'; import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), REPO = path.resolve(HERE, '../../..');
const SR = 44100;
const args = process.argv.slice(2), cmd = args[0];
const flag = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const flags = (n) => args.flatMap((a, i) => (a === '--' + n ? [args[i + 1]] : []));

// ---- small sound tools
const decode = (file, sr = SR) => { const b = execFileSync('ffmpeg', ['-v', 'error', '-nostdin', '-i', file, '-vn', '-ac', '1', '-ar', String(sr), '-f', 'f32le', '-'], { maxBuffer: 1 << 30 }); return new Float32Array(b.buffer, b.byteOffset, b.length / 4).slice(); };
function writeWav(file, x, sr = SR) {
  const n = x.length, buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(x[i] * 32767))), 44 + i * 2);
  fs.writeFileSync(file, buf);
}
const rms = (x, a = 0, b = x.length) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / Math.max(1, b - a)); };
function highpass(x, fc) {   // 2nd-order Butterworth (RBJ biquad), as a phone's low cut
  const w = 2 * Math.PI * fc / SR, q = Math.SQRT1_2, al = Math.sin(w) / (2 * q), c = Math.cos(w), a0 = 1 + al;
  const b0 = (1 + c) / 2 / a0, b1 = -(1 + c) / a0, b2 = b0, a1 = -2 * c / a0, a2 = (1 - al) / a0, y = new Float32Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y;
}
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function pink(n, R) {   // Paul Kellet's pink filter on white noise
  const y = new Float32Array(n); let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < n; i++) { const w = R() * 2 - 1; b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898; y[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362; b6 = w * 0.115926; }
  return y;
}
// attack times of a sound (2 ms hops: a level rise of 4 dB over the 20 ms before, 40 ms apart at least)
function attacks(x, minGap = 0.04) {
  const hop = Math.round(0.002 * SR), L = [], out = [];
  for (let i = 0; i + hop <= x.length; i += hop) L.push(10 * Math.log10(rms(x, i, i + hop) ** 2 + 1e-12));
  let last = -1;
  for (let k = 10; k < L.length - 1; k++) {
    let m = -Infinity; for (let j = k - 10; j < k; j++) m = Math.max(m, L[j]);
    const before = L.slice(k - 10, k).reduce((a, b) => a + b, 0) / 10;
    if (L[k] - before >= 4 && L[k] >= L[k + 1] - 6 && (last < 0 || (k - last) * 0.002 >= minGap)) { out.push(k * 0.002); last = k; }
  }
  return out;
}

// ---- the made pieces: the recipe (seeds, melodies, conditions), written before any fix
const PIECES = [
  // id, half, kind, source (song:version or 'scale:<maqam>'), register, condition, tuning offset, seed, seconds
  { id: 'fast-mid-drum', half: 'dev', kind: 'fast', src: 'motashabiha:main', reg: 'mid', cond: ['drum'], off: 0, seed: 11, secs: 26 },
  { id: 'fast-high-low', half: 'dev', kind: 'fast', src: 'maqamat:bayati-sol', reg: 'high', cond: ['noise'], off: -2.29, seed: 12, secs: 26 },
  { id: 'song-bayati-re', half: 'dev', kind: 'song', src: 'motashabiha:main', reg: 'mid', cond: ['noise'], off: 0, seed: 13, secs: 42 },
  { id: 'song-high-drum-voice-low', half: 'dev', kind: 'song', src: 'hob-min-tihib:player-1', reg: 'high', cond: ['drum', 'voice', 'noise'], off: -2.29, seed: 14, secs: 42 },
  { id: 'fast-mid-noise-low', half: 'held', kind: 'fast', src: 'maqamat:hijaz', reg: 'mid', cond: ['noise'], off: -2.29, seed: 21, secs: 26 },
  { id: 'fast-high-drum-voice', half: 'held', kind: 'fast', src: 'maqamat:kurd', reg: 'high', cond: ['drum', 'voice'], off: 0, seed: 22, secs: 26 },
  { id: 'song-ajam-voice', half: 'held', kind: 'song', src: 'drills:ajam-do', reg: 'mid', cond: ['voice', 'noise'], off: 0, seed: 23, secs: 42 },
  { id: 'song-high-drum-low', half: 'held', kind: 'song', src: 'maqamat:bayati-sol', reg: 'high', cond: ['drum', 'noise'], off: -2.29, seed: 24, secs: 42 },
];
const REG = { mid: [45, 62.5], high: [55, 69.5] };   // the strings: mid = 2 to 4 (la .. re), high = 1 and 2 (sol .. la high)
const STR = (m) => (m >= 60 ? 1 : m >= 55 ? 2 : m >= 50 ? 3 : m >= 45 ? 4 : m >= 41 ? 5 : 6);

async function makePlans() {
  const { SONGS } = await import(pathToFileURL(path.join(REPO, 'js/library.js')).href);
  const { NOTES } = await import(pathToFileURL(path.join(REPO, 'js/notes.js')).href);
  const keyOf = (m, s) => {   // the app key at this pitch, the string's own key first, the shortest name
    const c = Object.entries(NOTES).filter(([, n]) => Math.abs(n.midi - m) <= 0.26).sort((a, b) => (a[1].string !== s) - (b[1].string !== s) || Math.abs(a[1].midi - m) - Math.abs(b[1].midi - m) || a[0].length - b[0].length);
    return c.length ? c[0][0] : null;
  };
  const plans = [];
  for (const P of PIECES) {
    const R = rng(P.seed), pick = (a) => a[Math.floor(R() * a.length)], uni = (a, b) => a + (b - a) * R();
    const [sid, vid] = P.src.split(':'), V = SONGS.find((s) => s.id === sid).versions.find((v) => v.id === vid);
    let mel = V.passes.flatMap((p, k) => p.notes.map((n) => ({ t: n[0] + k * 1000, m: NOTES[n[1]].midi })));
    // into the register: the whole melody moved by the octaves / fourths that put most of it inside
    const [lo, hi] = REG[P.reg]; let best = 0, bs = -1;
    for (const s of [-12, -7, -5, 0, 5, 7, 12]) { const c = mel.filter((n) => n.m + s >= lo && n.m + s <= hi).length; if (c > bs) { bs = c; best = s; } }
    mel = mel.map((n) => ({ ...n, m: n.m + best })).filter((n) => n.m >= lo - 0.01 && n.m <= hi && keyOf(n.m, STR(n.m)));
    const scale = [...new Set(mel.map((n) => n.m))].sort((a, b) => a - b);
    const near = (m, d) => { const i = scale.indexOf(m); const j = Math.max(0, Math.min(scale.length - 1, i + d)); return scale[j]; };
    const notes = [], trem = [];
    const add = (t, m, kind, db, s = STR(m)) => { const key = keyOf(m, s); notes.push({ t: +t.toFixed(4), key, midi: NOTES[key].midi, string: NOTES[key].string, kind, db: +db.toFixed(1) }); };
    let t = 0.6;
    if (P.kind === 'fast') {
      // slow note, then one figure, then a short rest: until the piece is long enough
      let m = pick(scale), f = 0;
      const figs = ['run', 'trem1', 'run', 'trem2', 'rep', 'run', 'trem1'];
      while (t < P.secs - 2) {
        add(t, m, 'slow', uni(-2, 0)); t += 0.45;
        const fig = figs[f++ % figs.length];
        if (fig === 'run') {
          const rate = pick([8, 12, 16, 20]), n = 6 + Math.floor(R() * 7);
          for (let i = 0; i < n; i++) { let nm; do { nm = near(m, pick([-2, -1, 1, 2])); } while (nm === m && scale.length > 1); m = nm; add(t + uni(-0.004, 0.004), m, 'run', uni(-5, 0)); t += 1 / rate; }
        } else if (fig === 'trem1') {
          const rate = pick([10, 12, 14, 16, 18, 20]), n = Math.round(rate * uni(0.6, 1.2)), t0 = t;
          for (let i = 0; i < n; i++) { add(t, m, 'trem1', -3 + (i % 2 ? -1.5 : 0)); t += 1 / rate; }
          trem.push({ kind: 'tremolo', key: keyOf(m, STR(m)), midi: m, count: n, rate, t0, t1: +(t - 1 / rate).toFixed(4) });
        } else if (fig === 'trem2') {
          const rate = pick([12, 14, 16, 18, 20]), n = 2 * Math.round(rate * uni(0.3, 0.6)), t0 = t;
          const s = STR(m), other = scale.filter((x) => STR(x) === s + 1 || (s === 1 && STR(x) === 2)).pop() ?? near(m, -2);
          for (let i = 0; i < n; i++) { add(t, i % 2 ? other : m, 'trem2', -3); t += 1 / rate; }
          trem.push({ kind: 'two-string', key: keyOf(m, s), midi: m, midis: [m, other], count: n, rate, t0, t1: +(t - 1 / rate).toFixed(4), interval: `${keyOf(m, s)}+${keyOf(other, STR(other))}` });
        } else {
          const rate = pick([6, 8, 10]), n = 3 + Math.floor(R() * 3);
          for (let i = 0; i < n; i++) { add(t, m, 'rep', uni(-3, 0)); t += 1 / rate; }
        }
        t += 0.25;
      }
    } else {
      // the melody's own rhythm, slowed or quickened so its median step is 0.38 s; then decorations in the gaps
      const ioi = mel.slice(1).map((n, i) => n.t - mel[i].t).filter((d) => d > 0 && d < 5).sort((a, b) => a - b), k = 0.38 / (ioi[ioi.length >> 1] || 0.38);
            for (let jj = 0; t < P.secs - 1.5; jj++) {   // the melody again from its start when it ends before the piece does
        const i = jj % mel.length;
        const gap = i + 1 < mel.length ? Math.min(1.6, Math.max(0.2, (mel[i + 1].t - mel[i].t) * k)) : 1.2;
        const m = mel[i].m; add(t, m, 'slow', uni(-2, 1));
        const r = R(), end = t + gap;
        if (gap >= 0.5 && r < 0.4) {   // a one-string tremolo on a held note
          const rate = pick([10, 12, 14, 16, 18]), n = Math.max(4, Math.floor((gap - 0.12) * rate)), t0 = t;
          for (let j = 1; j < n; j++) add(t0 + j / rate, m, 'trem1', -3 + (j % 2 ? -1.5 : 0));
          trem.push({ kind: 'tremolo', key: keyOf(m, STR(m)), midi: m, count: n, rate, t0, t1: +(t0 + (n - 1) / rate).toFixed(4) });
        } else if (gap >= 0.5 && r < 0.6) {   // a two-string tremolo
          const rate = pick([12, 14, 16]), n = Math.max(4, 2 * Math.floor((gap - 0.12) * rate / 2)), t0 = t, s = STR(m);
          const other = scale.filter((x) => x < m && STR(x) === s + 1).pop() ?? near(m, -2);
          for (let j = 1; j < n; j++) add(t0 + j / rate, j % 2 ? other : m, 'trem2', -3);
          trem.push({ kind: 'two-string', key: keyOf(m, s), midi: m, midis: [m, other], count: n, rate, t0, t1: +(t0 + (n - 1) / rate).toFixed(4), interval: `${keyOf(m, s)}+${keyOf(other, STR(other))}` });
        } else if (gap >= 0.4 && r < 0.8) {   // a fast run toward the next note
          const rate = pick([12, 14, 16, 18, 20]), n = Math.floor((gap - 0.08) * rate) - 1, to = i + 1 < mel.length ? mel[i + 1].m : m;
          let x = m;
          for (let j = 1; j <= n; j++) { const d = Math.sign(to - x) || pick([-1, 1]); let nx = near(x, j === n ? d : pick([d, d, -d, 2 * d])); if (nx === x) nx = near(x, -d); x = nx; add(t + j / rate + uni(-0.004, 0.004), x, 'run', uni(-5, -1)); }
        } else if (gap >= 0.3 && r < 0.95) {   // repeated picks
          const rate = pick([6, 8]), n = Math.min(3, Math.floor((gap - 0.05) * rate));
          for (let j = 1; j <= n; j++) add(t + j / rate, m, 'rep', uni(-3, 0));
        }
        t = end;
      }
    }
    notes.sort((a, b) => a.t - b.t);
    plans.push({ ...P, shift: best, notes, trem, end: +(notes[notes.length - 1].t + 1.5).toFixed(2) });
  }
  return plans;
}

async function make() {
  const dir = args[1], origin = args[2]; if (!dir || !origin) throw new Error('usage: make <bench dir> <origin> --drum f --oud f --voice f');
  const out = path.join(dir, 'made'); fs.mkdirSync(out, { recursive: true });
  const only = flag('only'), plans = (await makePlans()).filter((P) => !only || only.split(',').includes(P.id));
  const pw = await import(pathToFileURL(path.join(process.env.PWMOD, 'index.js')).href), chromium = pw.chromium || pw.default.chromium;
  const b = await chromium.launch(), p = await b.newPage(); await p.goto(origin + '/');
  // the conditions' sources: the same real recording's separated drum, oud and voice, at that recording's own balance
  const drum = decode(flag('drum')), oud = decode(flag('oud')), voice = decode(flag('voice')), voiceOud = flag('voice-oud') ? decode(flag('voice-oud')) : oud;
  const drumRms = rms(drum), voiceRms = rms(voice), drumBal = drumRms / rms(oud), voiceBal = voiceRms / rms(voiceOud); const T0 = Date.now(), mark = (w) => console.error(`  ${((Date.now() - T0) / 1000).toFixed(1)} s ${w}`); mark('sources decoded');
  const manifest = [], check = [];
  // FINGER (2026-12-19, Builder 11): a real player's PRESSED notes do not land on one pitch: on real recordings their robust
  // pitch scatter is 8-19 cents per note, while open strings sit at 1.5-3 (the key witness's measure, js/key-witness.js
  // scatterOf, on شكواي, حب من تحب, محتار). The bank's takes have one pitch each, so before this every made note was as steady
  // as an open string (0.7-7 cents) and no open-string witness could work on a made piece. Now each finger placement of a
  // pressed note (finger > 0) sounds FINGER cents off at random (normal, clipped at 2.5 x), the same for strokes that stay on
  // it (the same key again within 0.3 s: tremolo, repeats); open strings stay exact. Only the SOUND moves: the truth keeps the
  // key. --finger 0 = the old sound. Seeded per piece, apart from the notes' own seed, so the notes are the same as before.
  const FINGER = +flag('finger', 12), { NOTES } = await import(pathToFileURL(path.join(REPO, 'js/notes.js')).href);
  for (const P of plans) {
    const R = rng(P.seed * 13 + 5), gauss = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R());
    let prev = null;
    for (const n of P.notes) {
      const open = !NOTES[n.key] || NOTES[n.key].finger === 0;
      if (open) n.cents = 0;
      else if (prev && prev.key === n.key && n.t - prev.t < 0.3) n.cents = prev.cents;
      else n.cents = +Math.max(-2.5 * FINGER, Math.min(2.5 * FINGER, FINGER * gauss())).toFixed(1);
      prev = n;
    }
  }
  for (const P of plans) {
    const r = await p.evaluate(async ([notes, off]) => {
      // a low-tuned oud: the WHOLE oud lower, its open strings' ring included (the player's reference pitch, js/audio.js
      // setRefHz), not the notes alone (2026-12-19: the first made set moved only the notes, so the open strings rang at
      // standard pitch under a low oud, which no real oud does)
      const { renderPlucks } = await import('./js/plucks.js'), A = await import('./js/audio.js');
      A.setRefHz(440 * 2 ** (off / 12));
      const N = notes.map((n, i) => ({ t: n.t, dur: i + 1 < notes.length ? notes[i + 1].t - n.t : 1.5, key: n.key, midi: n.midi + (n.cents || 0) / 100, rawMidi: n.midi, string: n.string, gain: 0.9 * 10 ** (n.db / 20), rep: false, grace: false }));
      const buf = await renderPlucks(N, 1, { sr: 44100, startAt: 0 });
      A.setRefHz(440);
      const u = new Uint8Array(buf.getChannelData(0).slice().buffer); let bin = '';   // base64: a plain array of a million numbers takes minutes to pass
      for (let i = 0; i < u.length; i += 0x8000) bin += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
      return btoa(bin);
    }, [P.notes, P.off]);
    const rb = Buffer.from(r, 'base64'); let x = new Float32Array(rb.buffer, rb.byteOffset, rb.length / 4).slice();
    console.error(`  ${P.id}: rendered ${(x.length / SR).toFixed(1)} s`);
    // where the render puts each attack: renderPlucks starts every note 0.1 s after its time (its fixed lead, 0.1 + o.t), the
    // bank's takes 1.5 ms before their attack. Checked per note on the clean render: the steepest level rise (3 ms frames, 1 ms
    // hops, against 6 ms before) within -20..+30 ms of the true time; reported by speed, never hidden
    // measured on all eight pieces (2026-12-18): the steepest rise sits 10-15 ms after 0.1 + t at every speed (median 13 ms,
    // 20 a second included: the joins do not smear the attacks), so the truth is put there
    const lag = 0.113;
    for (const n of P.notes) n.t = +(n.t + lag).toFixed(4);
    for (const c of P.trem) { c.t0 = +(c.t0 + lag).toFixed(4); c.t1 = +(c.t1 + lag).toFixed(4); }
    const lev = (i) => 10 * Math.log10(rms(x, Math.max(0, i), Math.max(1, i + Math.round(0.003 * SR))) ** 2 + 1e-12);
    const steep = (t) => { let bt = 0, bv = -Infinity; for (let ms = -20; ms <= 30; ms++) { const i = Math.round((t + ms / 1000) * SR), v = lev(i) - lev(i - Math.round(0.006 * SR)); if (v > bv) { bv = v; bt = ms; } } return bt; };
    const byRate = {};
    P.notes.forEach((n, i) => { const g = i ? n.t - P.notes[i - 1].t : 1; const cls = g < 0.0575 ? '20/s' : g < 0.0725 ? '16/s' : g < 0.095 ? '12/s' : g < 0.14 ? '8/s' : 'slower'; (byRate[cls] ||= []).push(steep(n.t)); });
    check.push(`${P.id}: steepest rise within 10 ms of the true time (median offset ms) ` + Object.entries(byRate).map(([k, v]) => { const sv = [...v].sort((p, q) => p - q); return `${k} ${v.filter((d) => Math.abs(d) <= 10).length}/${v.length} (${sv[sv.length >> 1]})`; }).join(', '));
    mark('mixing'); const pickLevel = (() => { const L = P.notes.map((n) => { const a = Math.round(n.t * SR); return rms(x, a, Math.min(x.length, a + Math.round(0.05 * SR))); }).sort((a, b) => a - b); return L[L.length >> 1]; })();
    const oudRms = rms(x), R = rng(P.seed * 7 + 1), y = Float32Array.from(x);
    let drumAt = [];
    const off0 = P.half === 'dev' ? 2 : 26;   // dev and held use other parts of the drum and the voice
    if (P.cond.includes('drum')) { const d0 = Math.round(off0 * SR), seg = drum.subarray(d0, d0 + y.length); const g = (oudRms / drumRms) * drumBal; for (let i = 0; i < seg.length; i++) y[i] += seg[i] * g; drumAt = attacks(highpass(seg, 60), 0.08); }
    if (P.cond.includes('voice')) { const d0 = Math.round(off0 * SR), seg = voice.subarray(d0, d0 + y.length); const g = (oudRms / voiceRms) * voiceBal * 0.5; for (let i = 0; i < seg.length; i++) y[i] += seg[i] * g; }
    if (P.cond.includes('noise')) { const nz = pink(y.length, R), g = pickLevel * 10 ** (-17.7 / 20) / rms(nz); for (let i = 0; i < y.length; i++) y[i] += nz[i] * g; }
    let z = highpass(y, 130); const pk = z.reduce((a, v) => Math.max(a, Math.abs(v)), 0); z = z.map((v) => v * 0.8 / pk);
    const lead = new Float32Array(Math.round(0.5 * SR)), wav = new Float32Array(lead.length + z.length); wav.set(z, lead.length);
    writeWav(path.join(out, P.id + '.wav'), wav);
    manifest.push({ id: P.id, half: P.half, kind: P.kind, src: P.src, reg: P.reg, cond: P.cond, off: P.off, audio: P.id + '.wav', lag: +lag.toFixed(4),
      notes: P.notes.map((n) => ({ ...n, t: +(n.t + 0.5).toFixed(4) })), trem: P.trem.map((c) => ({ ...c, t0: +(c.t0 + 0.5).toFixed(4), t1: +(c.t1 + 0.5).toFixed(4) })),
      drumAt: drumAt.map((a) => +(a + 0.5).toFixed(3)) });
    console.log(P.id, P.half, `${(wav.length / SR).toFixed(1)} s`, `${P.notes.length} notes`, `${P.trem.length} tremolos`, P.cond.join('+') || 'clean', `tuning ${P.off}`);
  }
  await b.close();
  if (only) { console.log('--only: made.json not written'); return; }
  fs.writeFileSync(path.join(out, 'made.json'), JSON.stringify(manifest, null, 0)); fs.writeFileSync(path.join(out, 'finger.txt'), `finger wobble of pressed notes: ${FINGER} cents (sd), open strings exact\n`);
  fs.writeFileSync(path.join(out, 'render-check.txt'), check.join('\n') + `\ndrum balance ${drumBal.toFixed(3)}, voice balance ${voiceBal.toFixed(3)} (x0.5: soft)\n`);
  console.log(check.join('\n'));
}

// ---- reading (one fresh process per recording: the reader keeps state between recordings)
async function readOne() {
  const [repo, audio, outFile, ...sw] = args.slice(1);
  for (const s of sw) {
    const [mod, rest] = s.split(':'), [p, v] = rest.split('='), M = await import(pathToFileURL(path.join(repo, 'js', mod + '.js')).href);
    const ks = p.split('.'); let o = M; for (const k of ks.slice(0, -1)) o = o[k];
    if (!(ks[ks.length - 1] in o)) throw new Error(`no switch ${s}`);
    o[ks[ks.length - 1]] = JSON.parse(v);
  }
  const { analyzeRecording } = await import(pathToFileURL(path.join(repo, 'tools/lab/analyze_recording.mjs')).href);
  const { NOTES } = await import(pathToFileURL(path.join(repo, 'js/notes.js')).href);
  const r = analyzeRecording(audio, () => {});
  fs.writeFileSync(outFile, JSON.stringify({ ...r, midi: Object.fromEntries(Object.entries(NOTES).map(([k, n]) => [k, n.midi])) }));
}
async function reader(repo) {
  const { analyzerHash } = await import(pathToFileURL(path.join(repo, 'tools/lab/exam/dependencies.mjs')).href);
  return analyzerHash();
}
function readAll(dir, repo, hash, files, sw) {
  const tag = hash + (sw.length ? '-' + crypto.createHash('sha1').update(sw.join(' ')).digest('hex').slice(0, 8) : '');
  const cdir = path.join(dir, 'cache', tag); fs.mkdirSync(cdir, { recursive: true });
  if (sw.length) fs.writeFileSync(path.join(cdir, 'switches.txt'), sw.join('\n'));
  const key = (a) => { const st = fs.statSync(a); return path.join(cdir, crypto.createHash('sha1').update(`${a}|${st.size}|${Math.round(st.mtimeMs)}`).digest('hex').slice(0, 12) + '.json'); };
  const out = new Map();
  for (const a of files) {
    const f = key(a);
    if (!fs.existsSync(f)) {
      const t0 = Date.now(), r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), 'read', repo, a, f, ...sw], { encoding: 'utf8', maxBuffer: 1 << 26 });
      if (!fs.existsSync(f)) { out.set(a, { error: (r.stderr || '').split('\n').filter((l) => /Error/.test(l))[0] || 'no output' }); continue; }
      process.stderr.write(`  read ${path.basename(a)} in ${((Date.now() - t0) / 1000).toFixed(0)} s\n`);
    }
    out.set(a, JSON.parse(fs.readFileSync(f, 'utf8')));
  }
  return { out, tag };
}

// ---- steps on the CACHED readings, in this process (2026-12-19, Builder 12): no new reading is made
//   --late   js/late-strokes.js lateStrokes on each finished reading (what analyze() does last with LATE_STROKES.ON; its
//            knobs with --lsw K=V), so a form can be judged on cached readings; the fresh reading with --sw gives the same
//   --spanfix KEY_WITNESS.SPAN_MIDI's correction of the span pitches after a key move (cached readings made with it off)
//   --unsure js/unsure-witness.js unsureWitness on each finished reading (what analyze() does last with UNSURE_WITNESS.ON; its
//            knobs with --usw K=V), then --after makes its promotions (Builder 16)
//   --after  The Ear's after-list (js/ear.js applyRestrikeAfter: RESTRIKE3/5/7, MISS2, SOFT_NAME, LATE_STROKES ...): the
//            notes the app writes after The Ear Pass. Without it the bench scores analyze()'s notes only, as before.
async function post(out, repo) {
  const late = args.includes('--late'), after = args.includes('--after'), spanfix = args.includes('--spanfix'), unsure = args.includes('--unsure');
  if (spanfix) {   // KEY_WITNESS.SPAN_MIDI on a cached reading made with it off: the span pitches follow a key witness move
    const KW = await import(pathToFileURL(path.join(repo, 'js/key-witness.js')).href);
    for (const [, r] of out) if (!r.error && r.keyWitness && r.keyWitness.move && !(r.switches && r.switches.SPAN_MIDI)) KW.moveSpanPitches(r, r.keyWitness.move);
    console.log('post steps: spanfix');
  }
  // --nowit (2026-12-20, Claude; the owner on وحشتيني: "at the end it gets messy and wrong"): a HEARD-ONLY note that neither
  //   witness names (the sieve's key and pyin's key are both another pitch) is left out, as the app would show it unsure (؟)
  if (args.includes('--nowit')) {
    let cut = 0;
    for (const [, r] of out) {
      if (r.error || !r.witnesses) continue;
      const same = (k, key) => k && r.midi[k] != null && Math.abs(r.midi[k] - r.midi[key]) <= 0.3;
      const keep = r.notes.map((n, i) => !(n[3] === 'g' && !same((r.witnesses[i] || {}).sieve, n[1]) && !same((r.witnesses[i] || {}).pyin, n[1])));
      cut += keep.filter((k) => !k).length;
      r.notes = r.notes.filter((_, i) => keep[i]); r.witnesses = r.witnesses.filter((_, i) => keep[i]);
    }
    console.log(`post steps: nowit (${cut} heard-only notes no witness names left out)`);
  }
  // --agree (2026-12-20, Claude): a HEARD-ONLY note whose two witnesses (sieve and pyin) name the SAME other key is renamed to it
  if (args.includes('--agree')) {
    let ren = 0;
    for (const [, r] of out) {
      if (r.error || !r.witnesses) continue;
      r.notes.forEach((n, i) => { const w = r.witnesses[i] || {}; if (n[3] === 'g' && w.sieve && w.sieve === w.pyin && r.midi[w.sieve] != null && Math.abs(r.midi[w.sieve] - r.midi[n[1]]) > 0.3) { n[1] = w.sieve; ren++; } });
    }
    console.log(`post steps: agree (${ren} heard-only notes renamed to the key both witnesses name)`);
  }
  if (!late && !after && !unsure) return;
  const { NOTES } = await import(pathToFileURL(path.join(repo, 'js/notes.js')).href);
  const L = late ? await import(pathToFileURL(path.join(repo, 'js/late-strokes.js')).href) : null;
  const U = late || unsure ? await import(pathToFileURL(path.join(repo, 'js/upload-analyze.js')).href) : null;
  const UW = unsure ? await import(pathToFileURL(path.join(repo, 'js/unsure-witness.js')).href) : null, UK = unsure ? { ...UW.UNSURE_WITNESS } : null;
  for (const s of flags('usw')) { const [k, v] = s.split('='); if (!(k in UK)) throw new Error('no knob ' + k); UK[k] = JSON.parse(v); }
  const E = after ? await import(pathToFileURL(path.join(repo, 'js/ear.js')).href) : null;
  const K = late ? { ...L.LATE_STROKES } : null;
  for (const s of flags('lsw')) { const [k, v] = s.split('='); if (!(k in K)) throw new Error('no knob ' + k); K[k] = JSON.parse(v); }
  for (const [a, r] of out) {
    if (r.error) continue;
    if (late) { const y = decode(a, 22050), { env } = U.envelopes(y), D = U._debug; L.lateStrokes(y, r, NOTES, { env, peaks: U.peaks, DETECTORS: D.DETECTORS, FPS: D.FPS, rfft: D.rfft, strokeAttacks: D.strokeAttacks, scoreOudEvent: U.scoreOudEvent }, K); }
    if (unsure) { const y = decode(a, 22050); UW.unsureWitness(y, r, NOTES, { rfft: U._debug.rfft }, UK); }
    if (after) E.applyRestrikeAfter(r, NOTES);
  }
  console.log(`post steps: ${late ? 'late ' + JSON.stringify(K) + ' ' : ''}${unsure ? 'unsure ' + JSON.stringify(UK) + ' ' : ''}${after ? 'after-list' : ''}`);
}

// ---- scoring
const KINDS = ['slow', 'run', 'trem1', 'trem2', 'rep'];
const zero = () => ({ notes: 0, sure: 0, heard: 0, missed: 0, wrongSure: 0, wrongHeard: 0, extraSure: 0, extraHeard: 0, written: 0 });
// WHY a written note is heard-only ('g'), from the reading's own witnesses (aligned with its notes; the first decision is
// js/upload-analyze.js rule A: main when the sieve AND pyin name the key and it rises 5 dB, or by F1 when the sieve names it and
// its click is 2 dB): 'added' = a note added later with no witness (MISS2, SOFT_GAP, LOW, ...); 'no sieve' = the sieve had too
// few peaks; 'sieve other' = the sieve named another key; 'sieve ok' = the sieve named it but pyin or the 5 dB rise failed and the
// click was under 2 dB; 'demoted' = both readers name it and it rose: made heard-only by a later rule (KEY_GATE, ...)
export function whyHeard(r, i) {
  const n = r.notes[i], w = (r.witnesses || [])[i] || {}, m = (k) => (k && r.midi[k] != null ? r.midi[k] : null), same = (k) => m(k) != null && Math.abs(m(k) - r.midi[n[1]]) <= 0.3;
  if (w.sieve == null && w.pyin == null && w.rise == null) return 'added';
  if (w.sieve == null) return 'no sieve';
  if (!same(w.sieve)) return 'sieve other';
  if (same(w.pyin) && w.rise != null && w.rise >= 5) return 'demoted';
  return 'sieve ok';
}
function scoreNotes(S, truth, r, { complete = true, drumAt = [] } = {}) {
  const st = r.start || 0, got = r.notes.map((n, i) => [n, i]).filter(([n]) => r.midi[n[1]] != null).map(([n, i]) => ({ t: st + n[0], midi: r.midi[n[1]], key: n[1], heard: n[3] === 'g', why: n[3] === 'g' ? whyHeard(r, i) : null }));
  const W = [...truth].sort((a, b) => a.t - b.t), G = got.sort((a, b) => a.t - b.t);
  const P = S.pairs(W.map((w) => w.t), G.map((g) => g.t)), of = new Map(P.map(([i, j]) => [i, j])), used = new Set(P.map(([, j]) => j));
  const per = {}, all = zero(), where = [], whyC = {};
  const drum = (t) => drumAt.some((a) => Math.abs(a - t) <= 0.04);
  W.forEach((w, i) => {
    const k = w.kind || 'note', c = (per[k] ||= zero()); c.notes++; all.notes++;
    if (!of.has(i)) { c.missed++; all.missed++; where.push([w.t, 'MISSED', k, w.key, drum(w.t)]); return; }
    const g = G[of.get(i)], right = Math.abs(g.midi - w.midi) <= 0.3;
    const f = right ? (g.heard ? 'heard' : 'sure') : (g.heard ? 'wrongHeard' : 'wrongSure');
    c[f]++; all[f]++;
    if (g.heard) { const wk = (right ? 'right heard-only: ' : 'wrong heard-only: ') + g.why; whyC[wk] = (whyC[wk] || 0) + 1; }
    if (f !== 'sure') where.push([w.t, { heard: 'HEARD-ONLY', wrongHeard: 'WRONG (heard-only)', wrongSure: 'WRONG (sure)' }[f], k, w.key + (right ? '' : ' as ' + g.key), drum(w.t)]);
  });
  all.written = G.length;
  // the key: the whole half-step move of every written note that makes the most pairs right (a whole reading in the wrong key)
  let bestS = 0, bestR = -1;
  for (let sh = -7; sh <= 7; sh++) { const rr = P.filter(([i, j]) => Math.abs(G[j].midi + sh - W[i].midi) <= 0.3).length; if (rr > bestR || (rr === bestR && sh === 0)) { bestR = rr; bestS = sh; } }
  all.keyShift = bestS; all.rightInKey = bestR;
  if (complete) {
    const a = W[0].t - 0.1, b = W[W.length - 1].t + 0.1;
    G.forEach((g, j) => { if (used.has(j) || g.t < a || g.t > b) return; all[g.heard ? 'extraHeard' : 'extraSure']++; if (g.heard) whyC['extra heard-only: ' + g.why] = (whyC['extra heard-only: ' + g.why] || 0) + 1; where.push([g.t, g.heard ? 'EXTRA (heard-only)' : 'EXTRA (sure)', '-', g.key, drum(g.t)]); });
  }
  return { per, all, whyC, where: where.sort((x, y) => x[0] - y[0]) };
}
function scoreSpans(trem, r) {
  const st = r.start || 0, S = (r.tremolo || []).map((sp) => ({ a: sp.t0 + st, b: sp.t1 + st, midi: sp.midi, count: sp.count, used: false }));
  const pc = (a, b) => Math.abs((((a - b + 6) % 12) + 12) % 12 - 6) < 0.3;
  const res = { spans: trem.length, found: 0, missed: 0, countTrue: 0, countFound: 0, countErr: 0, lines: [] };
  for (const c of trem) {
    const ms = c.midis || [c.midi], ov = (s) => Math.max(0, Math.min(c.t1, s.b) - Math.max(c.t0, s.a));
    const hit = S.filter((s) => ms.some((m) => pc(s.midi, m)) && ov(s) > 0), cov = hit.reduce((x, s) => x + ov(s), 0);
    hit.forEach((s) => { s.used = true; });
    const cnt = hit.reduce((x, s) => x + (s.count || 0), 0); res.countTrue += c.count;
    if (cov < 0.5 * Math.max(c.t1 - c.t0, 1e-3)) { res.missed++; res.lines.push(`${c.t0.toFixed(2)}-${c.t1.toFixed(2)} s ${c.kind} ${c.interval || c.key} ${c.count} strokes at ${c.rate}/s: MISSED${hit.length ? ` (spans cover ${Math.round(100 * cov / (c.t1 - c.t0))}%)` : ''}`); continue; }
    res.found++; res.countFound += cnt; res.countErr += Math.abs(cnt - c.count);
    res.lines.push(`${c.t0.toFixed(2)}-${c.t1.toFixed(2)} s ${c.kind} ${c.interval || c.key} ${c.count} strokes at ${c.rate}/s: found, counted ${cnt}`);
  }
  res.falseSpans = S.filter((s) => !s.used).length;
  S.filter((s) => !s.used).forEach((s) => res.lines.push(`${s.a.toFixed(2)}-${s.b.toFixed(2)} s FALSE span (${s.count} strokes, midi ${s.midi})`));
  return res;
}
const pct = (a, b) => (b ? (100 * a / b).toFixed(1) : '-');
const row = (name, c) => `${name.padEnd(34)} ${String(c.notes).padStart(4)} | sure-right ${String(c.sure).padStart(4)} (${pct(c.sure, c.notes).padStart(5)}%) | heard-only-right ${String(c.heard).padStart(4)} (${pct(c.heard, c.notes).padStart(5)}%) | missed ${String(c.missed).padStart(4)} | wrong sure ${String(c.wrongSure).padStart(3)} heard ${String(c.wrongHeard).padStart(3)}` + (c.extraSure != null && c.extraSure + c.extraHeard >= 0 && c.written ? ` | extra sure ${c.extraSure} heard ${c.extraHeard}` : '');
const addTo = (T, c) => { for (const k of Object.keys(zero())) T[k] = (T[k] || 0) + (c[k] || 0); return T; };

// THE CERTAIN REAL SONGS (the owner, 2026-12-18: "remove حب إيه ... حب من تحب okay. متشابهة بالدور maybe see the data what's
// actually good"): حب من تحب Player 1 whole (his approved chart); متشابهة بالدور only the notes an independent witness confirms
// (<bench dir>/certain.json, written once by certain.py: the recording's own pyin pitch at the note is the chart's note, octave
// included, and an attack lies within 40 ms). حب إيه is not a truth (the owner) and أحب الليل is the exam's sealed half: neither is
// read. Extra notes are not counted (the charts leave notes out).
function realItems(sureItems, dir) {
  const cf = path.join(dir, 'certain.json'), C = fs.existsSync(cf) ? JSON.parse(fs.readFileSync(cf)) : null;
  return sureItems('tune').filter((x) => x.song === 'hob-min-tihib' || x.song === 'motashabiha').map((x) => {
    if (x.song !== 'motashabiha') return { ...x, complete: false, part: '(whole approved chart)' };
    if (!C || !C[x.id]) throw new Error('motashabiha needs certain.json first (fastbench.mjs items, then certain.py)');
    return { ...x, complete: false, notes: C[x.id].map((i) => x.notes[i]), part: `(the ${C[x.id].length} of ${x.notes.length} notes the witness confirms)` };
  });
}
async function run() {
  const dir = args[1], part = args[2], repo = path.resolve(flag('reader', REPO)), sw = flags('sw'), label = flag('label', 'run');
  const S = await import(pathToFileURL(path.join(HERE, 'score.mjs')).href);
  const hash = await reader(repo), lines = [], log = (s) => { lines.push(s); console.log(s); };
  log(`FAST BENCHMARK  part ${part}  reader ${hash} (${repo === REPO ? 'this copy' : repo})  switches: ${sw.length ? sw.join(' ') : 'none (as the reader is)'}  ${new Date().toISOString().slice(0, 16)}`);
  const where = [];
  if (part === 'made-dev' || part === 'made-held') {
    const M = JSON.parse(fs.readFileSync(path.join(dir, 'made', 'made.json'))).filter((x) => x.half === part.slice(5));
    const { out } = readAll(dir, repo, hash, M.map((x) => path.join(dir, 'made', x.audio)), sw);
    await post(out, repo);
    const T = zero(), byKind = {}, byCond = {}, WHY = {}, sp = { spans: 0, found: 0, missed: 0, countTrue: 0, countFound: 0, countErr: 0, falseSpans: 0 };
    let refused = 0;
    log('\nper piece (true notes | right and SURE | right but HEARD-ONLY | missed | wrong names | extra written notes)');
    for (const x of M) {
      const r = out.get(path.join(dir, 'made', x.audio)); if (r.error) { log(`${x.id}: FAILED ${r.error}`); continue; }
      if (r.oud && r.oud.notOud) refused++;
      const s = scoreNotes(S, x.notes, r, { drumAt: x.drumAt }), t = scoreSpans(x.trem, r);
      log(row(`${x.id}${r.oud && r.oud.notOud ? ' REFUSED' : ''}`, s.all) + ` | KEY ${s.all.keyShift ? `written ${-s.all.keyShift} half steps off (right if moved: ${s.all.rightInKey})` : 'right'} (read ${r.maqam}, offset ${r.offset}) | tremolos ${t.found}/${t.spans} found, strokes ${t.countFound} counted of ${t.countTrue} in the found ones' truth, false spans ${t.falseSpans}`);
      addTo(T, s.all); for (const [k, c] of Object.entries(s.per)) addTo(byKind[k] ||= zero(), c); for (const [k, v] of Object.entries(s.whyC)) WHY[k] = (WHY[k] || 0) + v;
      const ck = x.cond.join('+') + (x.off ? ' low' : ''); addTo(byCond[ck] ||= zero(), s.all);
      for (const k of Object.keys(sp)) sp[k] += t[k] || 0;
      where.push(`\n${x.id} (${x.kind}, ${x.src}, ${x.reg}, ${x.cond.join('+') || 'clean'}, tuning ${x.off}):`, ...s.where.map(([tt, what, k, key, dr]) => `  ${tt.toFixed(2)} s  ${what.padEnd(19)} ${k.padEnd(6)} ${key}${dr ? '  (drum hit)' : ''}`), '  tremolos:', ...t.lines.map((l) => '   ' + l));
    }
    log('\nby kind of note'); for (const k of KINDS) if (byKind[k]) log(row(k, byKind[k]));
    log('\nby condition'); for (const [k, c] of Object.entries(byCond)) log(row(k, c));
    log('\nALL'); log(row(`${part} (${M.length} pieces)`, T));
    log('why heard-only (the reading\'s own witnesses; see whyHeard): ' + Object.entries(WHY).sort().map(([k, v]) => `${k} ${v}`).join(' | '));
    log(`tremolo spans: found ${sp.found} of ${sp.spans}, missed ${sp.missed}, false ${sp.falseSpans}; strokes counted in found spans ${sp.countFound} against ${sp.countTrue} true strokes of all spans (abs error in found spans ${sp.countErr}); refused as not oud ${refused} of ${M.length}`);
  } else if (part === 'real') {
    const exam = flag('exam', path.join(dir, '..', '..'));
    const { sureItems } = await import(pathToFileURL(path.join(HERE, 'sure.mjs')).href);
    const items = realItems(sureItems, dir);   // the audio of this copy (the same files in every copy of the repo)
    const hard = JSON.parse(fs.readFileSync(path.join(exam, 'hard', 'hard.json'))).find((x) => x.id === 'abor');
    const aborFile = path.join(exam, 'hard', 'audio', hard.audio);
    const { out } = readAll(dir, repo, hash, [...new Set(items.map((x) => x.audio)), aborFile], sw);
    await post(out, repo);
    log('\nCERTAIN REAL SONGS (sure.mjs items; extra counted only where the chart is complete)');
    const T = { certain: zero() };
    for (const x of items) {
      const r = out.get(x.audio); if (r.error) { log(`${x.id}: FAILED ${r.error}`); continue; }
      const s = scoreNotes(S, x.notes, r, { complete: x.complete });
      log(row(`${x.id}${x.part ? ' ' + x.part : ''}${r.oud && r.oud.notOud ? ' REFUSED' : ''}`, s.all)); addTo(T.certain, s.all);
      where.push(`\n${x.id}:`, ...s.where.map(([tt, what, k, key]) => `  ${tt.toFixed(2)} s  ${what.padEnd(19)} ${key}`));
    }
    for (const [h, c] of Object.entries(T)) log(row(`ALL ${h}`, c));
    const r = out.get(aborFile), st = r.start || 0, G = r.notes.map((n) => ({ t: st + n[0], heard: n[3] === 'g' })).sort((a, b) => a.t - b.t);
    const W = [...hard.strokes].map((s) => (typeof s === 'number' ? s : s.t)).sort((a, b) => a - b), P = S.pairs(W, G.map((g) => g.t));
    log(`\nاعبر (abor), known stroke TIMES only (a lower bound): ${W.length} strokes | a note written within 60 ms ${P.length} (sure ${P.filter(([, j]) => !G[j].heard).length}, heard-only ${P.filter(([, j]) => G[j].heard).length}) | no note ${W.length - P.length}${r.oud && r.oud.notOud ? ' | REFUSED' : ''}`);
  } else if (part === 'trem') {
    const td = flag('trem'), clip = path.join(td, 'dev', 'clip.wav');
    const { scoreTrem } = await import(pathToFileURL(path.join(HERE, 'trem.mjs')).href);
    const { out } = readAll(dir, repo, hash, [clip], sw); await post(out, repo); const r = out.get(clip), cases = JSON.parse(fs.readFileSync(path.join(td, 'dev', 'truth.json'))).cases;
    for (const [lab, of] of [['STRICT', false], ['OCTAVE-FREE', true]]) { const s = scoreTrem(cases, r, of); log(`trem ${lab.padEnd(11)} ONE NUMBER ${s.one} of ${s.cases} | tremolos found ${s.found}/${s.trems}, right ${s.right} (count ${s.countOk}) | not-tremolos clean ${s.cleanNot}/${s.nots} | stray spans ${s.stray}`); if (!of) where.push(...s.lines); }
  } else throw new Error('part: made-dev | made-held | real | trem');
  const od = path.join(dir, 'out'); fs.mkdirSync(od, { recursive: true });
  fs.writeFileSync(path.join(od, `${label}-${part}.txt`), lines.join('\n') + '\n\nWHERE IT GOES WRONG\n' + where.join('\n') + '\n');
  if (args.includes('--where')) console.log(where.join('\n'));
  console.log(`\nwritten: ${path.join(od, `${label}-${part}.txt`)}`);
}

if (cmd === 'make') await make();
else if (cmd === 'read') await readOne();
else if (cmd === 'run') await run();
else if (cmd === 'items') { const { sureItems } = await import(pathToFileURL(path.join(HERE, 'sure.mjs')).href); fs.writeFileSync(args[1], JSON.stringify(sureItems('tune').filter((x) => x.song === 'hob-min-tihib' || x.song === 'motashabiha'))); }
else if (cmd === 'plan') { for (const P of await makePlans()) console.log(P.id, P.half, P.shift, P.notes.length, 'notes', P.trem.length, 'tremolos', Object.entries(P.notes.reduce((a, n) => ({ ...a, [n.kind]: (a[n.kind] || 0) + 1 }), {})).map(([k, v]) => k + ' ' + v).join(', '), 'end', P.end); }
else console.log('usage: see the header of tools/lab/exam/fastbench.mjs');
