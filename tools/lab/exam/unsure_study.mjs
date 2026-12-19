// UNSURE STUDY (2026-12-19, Builder 16; the owner: "Too many unsure notes that are actual notes played that are getting
// deleted"): every HEARD-ONLY ('g') note of a cached reading (after The Ear's after-list, as fastbench --after), labelled
// right / wrong / extra against the fast benchmark's exact truth, with the reading's own witnesses (whyHeard) and the
// candidate second witnesses measured on the sound, so each witness can be judged ALONE before any code in the reader.
// usage: node tools/lab/exam/unsure_study.mjs <bench dir> <made-dev|made-held|real> --cache <cache dir> [--audio-root <repo
//        copy whose media/ the cache was keyed on>] --out <rows.json>
// Witnesses measured per note (t = the note's time, m = its written SOUNDING pitch = midi + offset, nx = the next written note):
//   nm   js/repick.js namePick (NAMER_DACF PAIR + LAB): Diff-ACF of the sound the note ADDS (dacf), pYIN on the raw sound (praw),
//        the summed rise's best pitch (rise), clarity, gain
//   ev   js/oud-gate.js scoreOudEvent at t: hiJump (the pick's click), isTek / isDum / isVoice, hsnr
//   yin  frame pitch (YIN, 1024 / hop 256) from t+20 ms to the next note (at most 0.5 s): first-half and second-half medians, the
//        glide (semitones a second) and spread (a sung pitch glides; a plucked string settles)
//   hr   harmonic rise at m (Goertzel, harmonics 1-6, 10-50 ms after against 45-5 ms before) and at m-12, m+12, m-1, m+1
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process'; import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), REPO = path.resolve(HERE, '../../..');
const args = process.argv.slice(2), flag = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const SR = 22050;
const decode = (file) => { const b = execFileSync('ffmpeg', ['-v', 'error', '-nostdin', '-i', file, '-vn', '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 30 }); return new Float32Array(b.buffer, b.byteOffset, b.length / 4).slice(); };
const hz = (m) => 440 * 2 ** ((m - 69) / 12), mid = (f) => 69 + 12 * Math.log2(f / 440);
const med = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };

function goertzel(y, a, b, f) {
  const i0 = Math.max(0, Math.floor(a * SR)), i1 = Math.min(y.length, Math.floor(b * SR)), n = i1 - i0; if (n < 32) return 0;
  const w = 2 * Math.PI * f / SR, c = 2 * Math.cos(w); let s1 = 0, s2 = 0;
  for (let i = 0; i < n; i++) { const win = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (n - 1)); const s = y[i0 + i] * win + c * s1 - s2; s2 = s1; s1 = s; }
  return (s1 * s1 + s2 * s2 - c * s1 * s2) / (n * n);
}
export function harmRise(y, t, m, H = 6) {
  let a = 0, b = 0; const f0 = hz(m);
  for (let k = 1; k <= H; k++) { if (k * f0 > 5000) break; a += goertzel(y, t + 0.010, t + 0.050, k * f0); b += goertzel(y, t - 0.045, t - 0.005, k * f0); }
  return 10 * Math.log10((a + 1e-14) / (b + 1e-14));
}
export function yinTrack(y, a, b) {   // [time, midi|null] frames
  const N = 1024, hop = 256, minP = Math.floor(SR / 1000), maxP = Math.ceil(SR / 70), out = [];
  for (let s = Math.floor(a * SR); s + N + maxP < y.length && s < b * SR; s += hop) {
    if (s < 0) continue;
    const d = new Float64Array(maxP + 2);
    for (let k = 1; k <= maxP + 1; k++) { let v = 0; for (let j = 0; j < N; j++) { const q = y[s + j] - y[s + j + k]; v += q * q; } d[k] = v; }
    let run = 0, best = -1; const c = new Float64Array(maxP + 2);
    for (let k = 1; k <= maxP + 1; k++) { run += d[k]; c[k] = d[k] * k / (run + 1e-30); }
    for (let k = minP; k <= maxP; k++) if (c[k] < 0.2 && c[k] <= c[k + 1]) { best = k; break; }
    if (best < 0) { out.push([s / SR, null]); continue; }
    const x0 = c[best - 1], x1 = c[best], x2 = c[best + 1], den = x0 - 2 * x1 + x2, p = best + (den ? 0.5 * (x0 - x2) / den : 0);
    out.push([s / SR, mid(SR / p)]);
  }
  return out;
}
const fold = (d) => ((d + 6) % 12 + 12) % 12 - 6;

async function main() {
  const dir = args[0], part = args[1], cdir = flag('cache'), outF = flag('out'), audioRoot = flag('audio-root', REPO);
  const S = await import(pathToFileURL(path.join(HERE, 'score.mjs')).href);
  const { NOTES } = await import(pathToFileURL(path.join(REPO, 'js/notes.js')).href);
  const E = await import(pathToFileURL(path.join(REPO, 'js/ear.js')).href);
  const U = await import(pathToFileURL(path.join(REPO, 'js/upload-analyze.js')).href);
  const RP = await import(pathToFileURL(path.join(REPO, 'js/repick.js')).href);
  const { whyHeard } = await import(pathToFileURL(path.join(HERE, 'fastbench.mjs')).href);
  const key = (a) => { const st = fs.statSync(a); return path.join(cdir, crypto.createHash('sha1').update(`${a}|${st.size}|${Math.round(st.mtimeMs)}`).digest('hex').slice(0, 12) + '.json'); };
  let items = [];
  if (part.startsWith('made-')) {
    const M = JSON.parse(fs.readFileSync(path.join(dir, 'made', 'made.json'))).filter((x) => x.half === part.slice(5));
    items = M.map((x) => ({ id: x.id, audio: path.join(dir, 'made', x.audio), notes: x.notes, complete: true, scene: x.cond.length ? x.cond.join('+') : 'clean', low: !!x.off }));
  } else {
    const { sureItems } = await import(pathToFileURL(path.join(HERE, 'sure.mjs')).href);
    const cf = path.join(dir, 'certain.json'), C = JSON.parse(fs.readFileSync(cf));
    items = sureItems('tune').filter((x) => x.song === 'hob-min-tihib' || x.song === 'motashabiha').map((x) => {
      const audio = x.audio.replace(REPO, audioRoot);
      if (x.song !== 'motashabiha') return { id: x.id, audio, notes: x.notes, complete: false, scene: 'real', low: false };
      return { id: x.id, audio, notes: C[x.id].map((i) => x.notes[i]), complete: false, scene: 'real', low: false };
    });
  }
  const rows = [], ycache = new Map();
  Object.assign(RP.NAMER_DACF, { ON: true, PAIR: true, LAB: true, AT_NAME: false });
  for (const x of items) {
    const f = key(x.audio); if (!fs.existsSync(f)) { console.log('no cached reading', x.id, f); continue; }
    const r = JSON.parse(fs.readFileSync(f, 'utf8')); E.applyRestrikeAfter(r, NOTES);
    if (!ycache.has(x.audio)) ycache.set(x.audio, decode(x.audio));
    const y = ycache.get(x.audio), st = r.start || 0, off = r.offset || 0;
    const got = r.notes.map((n, i) => [n, i]).filter(([n]) => r.midi[n[1]] != null).map(([n, i]) => ({ t: st + n[0], midi: r.midi[n[1]], key: n[1], heard: n[3] === 'g', i }));
    const W = [...x.notes].sort((a, b) => a.t - b.t), G = got.sort((a, b) => a.t - b.t);
    const cnt = {}; for (const g of G) cnt[g.key] = (cnt[g.key] || 0) + 1;
    const own = [...new Set(Object.keys(cnt).filter((k) => cnt[k] >= 2).map((k) => +(r.midi[k] + off).toFixed(2)))].sort((a, b) => a - b);
    const sureShare = +(G.filter((g) => !g.heard).length / Math.max(1, G.length)).toFixed(3);
    const P = S.pairs(W.map((w) => w.t), G.map((g) => g.t)), byG = new Map(P.map(([i, j]) => [j, i]));
    const a0 = W[0].t - 0.1, b0 = W[W.length - 1].t + 0.1;
    G.forEach((g, j) => {
      let lab;
      if (byG.has(j)) lab = Math.abs(W[byG.get(j)].midi - g.midi) <= 0.3 ? 'right' : 'wrong';
      else if (x.complete && g.t >= a0 && g.t <= b0) lab = 'extra'; else return;
      if (!g.heard && !args.includes('--all')) return;
      const m = g.midi + off, nx = G.slice(j + 1).find((q) => q.t > g.t + 0.02), nxt = nx ? nx.t : null;
      const v = RP.namePick(y, g.t, m, nxt, U._debug.rfft), ev = U.scoreOudEvent(y, g.t, hz(m), SR);
      const end = Math.min(nxt ?? g.t + 0.5, g.t + 0.5), tr = yinTrack(y, g.t + 0.02, end - 0.023).filter((q) => q[1] != null);
      const half = (g.t + 0.02 + end) / 2, h1 = tr.filter((q) => q[0] < half - 0.023).map((q) => q[1]), h2 = tr.filter((q) => q[0] >= half - 0.023).map((q) => q[1]);
      let glide = null; if (tr.length >= 3) { const n = tr.length, mt = tr.reduce((s, q) => s + q[0], 0) / n, mm = tr.reduce((s, q) => s + q[1], 0) / n; let a = 0, b = 0; for (const q of tr) { a += (q[0] - mt) * (q[1] - mm); b += (q[0] - mt) ** 2; } glide = b ? a / b : null; }
      const w = (r.witnesses || [])[g.i] || {};
      rows.push({ piece: x.id, scene: x.scene, low: x.low, t: +g.t.toFixed(3), key: g.key, m: +m.toFixed(2), lab, heard: g.heard, truth: byG.has(j) ? W[byG.get(j)].key : null,
        kind: byG.has(j) ? W[byG.get(j)].kind || null : null, why: g.heard ? whyHeard(r, g.i) : 'sure', w: { s: w.sieve ? r.midi[w.sieve] : null, p: w.pyin ? r.midi[w.pyin] : null, rise: w.rise == null ? null : +w.rise.toFixed(1) },
        gap: nxt ? +(nxt - g.t).toFixed(3) : null, nm: { W: v.W, dacf: v.dacf ?? null, praw: v.praw ?? null, rise: v.rise ?? null, cl: v.clarity ?? null, gain: v.gain ?? null, named: v.named ?? null },
        ev: { hi: ev.hiJump, oj: ev.oudJump, hsnr: ev.hsnr, tek: ev.isTek, dum: ev.isDum, voice: ev.isVoice },
        yin: { n: tr.length, a: h1.length ? +med(h1).toFixed(2) : null, b: h2.length ? +med(h2).toFixed(2) : null, glide: glide == null ? null : +glide.toFixed(1), spread: tr.length ? +(Math.max(...tr.map((q) => q[1])) - Math.min(...tr.map((q) => q[1]))).toFixed(2) : null },
        hr: { m: +harmRise(y, g.t, m).toFixed(1), lo: +harmRise(y, g.t, m - 12).toFixed(1), hi: +harmRise(y, g.t, m + 12).toFixed(1), dn: +harmRise(y, g.t, m - 1).toFixed(1), up: +harmRise(y, g.t, m + 1).toFixed(1) },
        offset: off, own, sureShare, rsc: !(r.scene && (r.scene.speech || r.scene.noisy)) });
    });
    console.log(x.id, 'rows', rows.filter((q) => q.piece === x.id).length);
  }
  fs.writeFileSync(outF, JSON.stringify(rows));
  console.log('written', outF, rows.length);
}
main();
