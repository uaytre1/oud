// The analyzer's own numbers for every written note of a result (for the planted exam's honesty check (b): can a
// simple sorter tell planted notes from real ones by these alone?). The same measures as the critic's prints
// (tools/lab/exam/prints.mjs, section 6), computed with the analyzer's own functions.
// usage: node tools/lab/proof/note_measures.mjs <analyzer file> <audio> <result.json>  -> JSON lines on stdout:
//   [time in the file, rise dB at the name, rise dB at its 3rd harmonic, new partials, sieve best,
//    complex / flux / hf: height minus bar (highest within 20 ms)]
// The analyzer file is loaded unchanged with one export line added (WAudio and the detectors are not exported).
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const [an, audio, res] = process.argv.slice(2);
if (!res) throw new Error('usage: note_measures.mjs <analyzer file> <audio> <result.json>');
const src = fs.readFileSync(an, 'utf8') + '\nexport { WAudio as __WAudio, sieve as __sieve, DETECTORS as __DET, FPS as __FPS, m2hz as __m2hz };\n';
const A_ = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
const { __WAudio: WAudio, __sieve: sieve, __DET: DETECTORS, __FPS: FPS, __m2hz: m2hz, envelopes } = A_;
const pcm = (rate) => { const b = execFileSync('ffmpeg', ['-v', 'error', '-nostdin', '-i', audio, '-ac', '1', '-ar', String(rate), '-f', 'f32le', '-'], { maxBuffer: 1 << 30 }); return new Float32Array(b.buffer, b.byteOffset, b.length / 4); };
const pct = (a, q) => { const s = Float64Array.from(a).sort(), x = q / 100 * (s.length - 1), i = Math.floor(x); return i + 1 < s.length ? s[i] + (s[i + 1] - s[i]) * (x - i) : s[i]; };
const r = JSON.parse(fs.readFileSync(res, 'utf8'));
const A = new WAudio(pcm(32000), r.offset);
const { env } = envelopes(pcm(22050));
const D = DETECTORS.map(([k, delta, lat]) => {
  const e = env[k], p = pct(Array.from(e), 99) + 1e-9, x = Float64Array.from(e, (v) => v / p), N = x.length;
  const bar = Float64Array.from(x, (_, n) => { let s = 0; const a = Math.max(0, n - 17), b = Math.min(n + 5, N); for (let i = a; i < b; i++) s += x[i]; return s / (b - a) + Math.fround(delta); });
  return { x, bar, lat };
});
const T = r.notes.map((n) => r.start + n[0]);
const cands = [...new Set(r.notes.map((n) => r.midi[n[1]]))];
r.notes.forEach((n, i) => {
  const t = T[i], g = i + 1 < T.length ? T[i + 1] - t : 0.3, midi = r.midi[n[1]], F = m2hz(midi + r.offset), [f, w] = A.peaks(t, g);
  const det = D.map((d) => { let best = -Infinity; const lo = Math.max(0, Math.round((t + d.lat - 0.02) * FPS)), hi = Math.min(d.x.length - 1, Math.round((t + d.lat + 0.02) * FPS)); for (let k = lo; k <= hi; k++) best = Math.max(best, d.x[k] - d.bar[k]); return best; });
  const sv = f.length >= 2 ? Math.max(...cands.map((c) => sieve(f, w, m2hz(c + r.offset)))) : null;
  console.log(JSON.stringify([+t.toFixed(3), A.rise(F, t, g), A.rise(3 * F, t, g), f.length, sv, ...det]));
});
