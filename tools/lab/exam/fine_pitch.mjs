// FINE PITCH (2026-12-18, Builder 1; maqam done properly): where the played notes really sit, finer than half steps.
// For each written note of a reading: the median pyin pitch 30-150 ms after its pick (js/upload-analyze.js pyin), less the
// reading's tuning offset, as cents from the nearest whole half step; then per pitch class (do = 0) the count of notes and
// their median position. A half-flat (Bayati's mi, Rast's mi and si) shows near -50 on the class above it or +50 on the
// class below; a natural or flat note near 0. The maqam families differ by exactly these notes (Bayati on re and Ajam on fa
// share every note but mi; Kurd on la and Ajam on fa share them all, only the home note differs).
// usage: node tools/lab/exam/fine_pitch.mjs <audio> <reading.json (analyze_recording output)>   Lab only, changes nothing.
import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
import { pyin } from '../../../js/upload-analyze.js';

const [audio, readingFile] = process.argv.slice(2);
const r = JSON.parse(fs.readFileSync(readingFile, 'utf8'));
const SR = 22050;
const b = execFileSync('ffmpeg', ['-v', 'error', '-nostdin', '-i', audio, '-vn', '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 30 });
const y = new Float32Array(b.buffer, b.byteOffset, b.length / 4);
const NAMES = ['do', 'do#', 're', 'mi♭', 'mi', 'fa', 'fa#', 'sol', 'la♭', 'la', 'si♭', 'si'];
const per = Array.from({ length: 12 }, () => []);
const ts = r.notes.map((n) => r.start + n[0]);
ts.forEach((t, k) => {
  const nxt = k + 1 < ts.length ? ts[k + 1] : t + 0.3, i0 = Math.round((t + 0.03) * SR), i1 = Math.round(Math.min(t + 0.15, Math.max(t + 0.08, nxt - 0.01)) * SR);
  if (i1 - i0 < 1024 || i0 < 0 || i1 > y.length) return;
  const p = pyin(y.subarray(Math.max(0, i0 - 1024), Math.min(y.length, i1 + 1024)), { fmin: 70, fmax: 1000, sr: SR, frame: 2048, hop: 128 });
  const v = []; for (let q = 8; q < p.f0.length - 8; q++) if (p.voiced[q] && p.f0[q] > 0) v.push(69 + 12 * Math.log2(p.f0[q] / 440) - r.offset);
  if (v.length < 3) return; v.sort((a, c) => a - c); const m = v[v.length >> 1];
  const pc = ((Math.round(m) % 12) + 12) % 12; per[pc].push(Math.round(100 * (m - Math.round(m))));
});
const med = (a) => { const s = [...a].sort((x, z) => x - z); return s.length ? s[s.length >> 1] : NaN; };
console.log(`reading: ${r.maqam} | offset ${r.offset} | ${r.notes.length} notes`);
for (let pc = 0; pc < 12; pc++) if (per[pc].length) {
  const a = per[pc], h = [-50, -25, 0, 25].map((lo) => a.filter((c) => c >= lo && c < lo + 25).length);
  console.log(`${NAMES[pc].padEnd(4)} ${String(a.length).padStart(4)} notes | median ${String(med(a)).padStart(4)} cents | -50..-25 ${h[0]}  -25..0 ${h[1]}  0..25 ${h[2]}  25..50 ${h[3]}`);
}
