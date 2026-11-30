// Cards of the example recordings (gate's brief, 2026-11-30): what kind of recording each one is, measured, no
// judgement of the notes. Owner: "use other videos as examples to judge better".
// usage: node tools/lab/video/cards.mjs <examples dir> <analyzer file> <nn> [<nn> ...]  > cards.md
//        node tools/lab/video/cards.mjs --one <audio> <result.json> <analyzer file>  -> one JSON line (the library run)
//   <examples dir>/audio/<nn>.wav    the sound of video nn (44.1 kHz mono)
//   <examples dir>/results/<nn>.json the analyzer's result on it
//   <analyzer file>                  the upload-analyze.js that made the results (its WAudio.peaks() is reused, so
//                                    "new partials" here is exactly what the analyzer means by it)
// All data is private (Support/State/examples); this file holds no data.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const ONE = process.argv[2] === '--one';
const [dir, analyzer, ...nums] = ONE ? [null, process.argv[5], null] : process.argv.slice(2);
if (!analyzer || (!ONE && !nums.length)) throw new Error('usage: cards.mjs <examples dir> <analyzer file> <nn> ... | --one <audio> <result.json> <analyzer>');
// WAudio is not exported by the analyzer: load its source unchanged with one export line added.
const src = fs.readFileSync(analyzer, 'utf8') + '\nexport { WAudio, rfft };\n';
const { WAudio, rfft } = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));

const pcm = (file, rate) => {
  const b = execFileSync('ffmpeg', ['-v', 'error', '-nostdin', '-i', file, '-ac', '1', '-ar', String(rate), '-f', 'f32le', '-'], { maxBuffer: 1 << 30 });
  return new Float32Array(b.buffer, b.byteOffset, b.length / 4);
};
const pct = (a, q) => { const s = Float64Array.from(a).sort(), x = q / 100 * (s.length - 1), i = Math.floor(x); return i + 1 < s.length ? s[i] + (s[i + 1] - s[i]) * (x - i) : s[i]; };
const med = (a) => pct(a, 50);
const SR = 44100, HOP = 441, NL = 2048, NF = 4096;   // 10 ms frames
const hann = (n) => Float64Array.from({ length: n }, (_, k) => 0.5 - 0.5 * Math.cos(2 * Math.PI * k / n));

function card(n, wavPath, resPath) {
  const r = JSON.parse(fs.readFileSync(resPath || path.join(dir, 'results', `${n}.json`), 'utf8'));
  const wav = wavPath || path.join(dir, 'audio', `${n}.wav`), y = pcm(wav, SR), seconds = y.length / SR;
  const T = r.notes.map((x) => +(r.start + x[0]).toFixed(3));       // note times in the file
  const sure = r.notes.filter((x) => x[3] !== 'g').length;
  const span = [T[0], T[T.length - 1] + 1];                          // the playing: first note to last note + 1 s
  const fr = (t) => Math.round(t * SR / HOP);
  // (a) level: RMS of 46 ms (2048 samples) every 10 ms, dB
  const nfr = Math.floor((y.length - NL) / HOP) + 1, lev = new Float64Array(nfr);
  for (let i = 0; i < nfr; i++) { let s = 0; for (let k = 0; k < NL; k++) { const v = y[i * HOP + k]; s += v * v; } lev[i] = 10 * Math.log10(s / NL + 1e-12); }
  const levAt = (t) => lev[Math.min(nfr - 1, Math.max(0, fr(t - NL / 2 / SR)))];  // frame centred at t
  const inSpan = []; for (let i = fr(span[0]); i < Math.min(nfr, fr(span[1])); i++) inSpan.push(lev[Math.max(0, i - Math.round(NL / 2 / HOP))]);
  const pickLev = T.map((t) => { let m = -Infinity; for (let d = 0; d <= 0.06; d += 0.01) m = Math.max(m, levAt(t + d)); return m; });
  const quiet = pct(inSpan, 10), pickMed = med(pickLev);
  // (b) the strongest peak 70-1200 Hz (4096-point spectrum every 10 ms, interpolated); a stretch of 250 ms with no
  // written note in it (or 50 ms before it) where that peak stays within 50 cents of where it began, the level of the
  // recording stays within 30 dB of the median pick level, and the peak's level at the end (mean of 3 frames) is at
  // least its level at the start: "holds or grows". Share = frames covered by such stretches / frames of the playing.
  const w = hann(NF), k0 = Math.ceil(70 * NF / SR), k1 = Math.floor(1200 * NF / SR);
  const f0 = fr(span[0]), f1 = Math.min(fr(span[1]), Math.floor((y.length - NF) / HOP));
  const pf = [], pl = [];
  for (let i = f0; i < f1; i++) {
    const p = rfft(y, NF, i * HOP, NF, w); let bk = k0, bm = -Infinity; const M = [];
    for (let k = k0 - 1; k <= k1 + 1; k++) M[k] = Math.log(Math.hypot(p.re[k], p.im[k]) + 1e-12);
    for (let k = k0; k <= k1; k++) if (M[k] > bm) { bm = M[k]; bk = k; }
    const a = M[bk - 1], b = M[bk], c = M[bk + 1], den = a - 2 * b + c, d = den < 0 ? 0.5 * (a - c) / den : 0;
    pf.push((bk + d) * SR / NF); pl.push(20 * b / Math.LN10);
  }
  const L = 25, cover = new Uint8Array(pf.length), noteFr = T.map((t) => fr(t + NF / 2 / SR) - f0);  // frame i covers i*HOP..+NF: centre
  for (let i = 0; i + L < pf.length; i++) {
    if (noteFr.some((q) => q >= i - 5 && q <= i + L)) continue;
    const ok = (() => { for (let j = i; j <= i + L; j++) { if (Math.abs(1200 * Math.log2(pf[j] / pf[i])) > 50) return false; if (levAt((f0 + j) * HOP / SR + NF / 2 / SR) < pickMed - 30) return false; } return true; })();
    if (!ok) continue;
    const s = (pl[i] + pl[i + 1] + pl[i + 2]) / 3, e = (pl[i + L - 2] + pl[i + L - 1] + pl[i + L]) / 3;
    if (e >= s) for (let j = i; j <= i + L; j++) cover[j] = 1;
  }
  const holds = cover.reduce((a, b) => a + b, 0) / Math.max(1, cover.length);
  // (c) new partials at each written note: the analyzer's own WAudio.peaks(t, gap to the next note)
  const A = new WAudio(pcm(wav, 32000), r.offset);
  const few = T.filter((t, i) => A.peaks(t, i + 1 < T.length ? T[i + 1] - t : 0.3)[0].length < 2).length;
  const play = T[T.length - 1] - T[0];
  return {
    n, seconds, maqam: r.maqam, offset: r.offset, picks: r.picks, notes: r.notes.length, sure, dropped: r.dropped,
    nps: r.notes.length / Math.max(play, 1e-9), quiet: quiet - pickMed, holds, few: few / T.length,
  };
}

const f1 = (x) => x.toFixed(1), pc = (x) => (100 * x).toFixed(0) + '%';
if (ONE) {
  const c = card(null, process.argv[3], process.argv[4]);
  console.log(JSON.stringify({ quiet_db: c.quiet, holds: c.holds, few_partials: c.few, notes_per_second: c.nps }));
  process.exit(0);
}
console.log('| nr | seconds | maqam | offset | picks found | notes written | sure / unsure | picks dropped | notes per second | (a) quietest tenth vs picks, dB | (b) pitch holds or grows, no pick | (c) picks with < 2 new partials |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const n of nums) {
  const c = card(n);
  console.log(`| ${c.n} | ${f1(c.seconds)} | ${c.maqam} | ${c.offset} | ${c.picks} | ${c.notes} | ${pc(c.sure / c.notes)} / ${pc(1 - c.sure / c.notes)} | ${c.dropped} | ${c.nps.toFixed(2)} | ${f1(c.quiet)} | ${pc(c.holds)} | ${pc(c.few)} |`);
}
