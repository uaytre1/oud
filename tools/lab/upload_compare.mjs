// The in-browser upload analysis (js/upload-analyze.js) against the Mac pipeline (tools/lab/import_pilot.py), on one
// recording. Pass marks (2026-11-29): 90%+ of the Mac's note starts matched within 60 ms, the same maqam.
// usage: node tools/lab/upload_compare.mjs <pilot dir with source.wav + pilot.json> [import_to_song out dir] [--json out.json]
// Needs ffmpeg on PATH (decodes like the Mac: mono 22050 Hz and 32000 Hz float).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { analyze } from '../../js/upload-analyze.js';
import { pestoModel } from '../../js/pesto.js';
import { NOTES } from '../../js/notes.js';

const [dir, itsDir] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const jo = process.argv.indexOf('--json'), jsonOut = jo > 0 ? process.argv[jo + 1] : null;
const dec = (sr) => { const b = execFileSync('ffmpeg', ['-v', 'error', '-nostdin', '-i', path.join(dir, 'source.wav'), '-vn', '-ac', '1', '-ar', String(sr), '-f', 'f32le', '-'], { maxBuffer: 1 << 30 }); return new Float32Array(b.buffer, b.byteOffset, b.length / 4); };
const y = dec(22050), y32 = dec(32000), y44 = dec(44100), y16 = dec(16000);
const weights = (name) => {
  const b = fs.readFileSync(new URL('../../media/' + name, import.meta.url));
  return new Float32Array(b.buffer, b.byteOffset, b.length / 4);
};
const crepe = weights('crepe-tiny.bin');
const pesto = pestoModel(weights('pesto/cqt.bin'), weights('pesto/model.bin'));
const t0 = Date.now(); let last = '';
const r = analyze(y, y32, y44, NOTES, (f, w) => { if (w !== last) { last = w; process.stderr.write(`  ${Math.round(f * 100)}% ${w}\n`); } }, { y16, crepe, pesto });
const secs = (Date.now() - t0) / 1000;
const P = JSON.parse(fs.readFileSync(path.join(dir, 'pilot.json'), 'utf8'));
const mac = P.notes.map((n) => P.start + n[0]), web = r.notes.map((n) => r.start + n[0]);
const near = (t, L) => L.reduce((m, u) => Math.min(m, Math.abs(u - t)), Infinity);
const hit = mac.filter((t) => near(t, web) <= 0.06).length, back = web.filter((t) => near(t, mac) <= 0.06).length;
// same pitch: the Mac's key (p-name -> midi) against ours, where both have a note within 30 ms
const pm = (k) => { const g = k.match(/p(\d+)(h\d)?_(\d+)/); return 12 * (+g[3] + 1) + +g[1] + (g[2] ? 0.5 : 0); };
let both = 0, samePitch = 0;
P.notes.forEach((n) => { const t = P.start + n[0]; let j = -1, d = 0.03; web.forEach((u, i) => { if (Math.abs(u - t) <= d) { d = Math.abs(u - t); j = i; } }); if (j >= 0) { both++; if (Math.abs(NOTES[r.notes[j][1]].midi - pm(n[1])) <= 0.3) samePitch++; } });
const out = { recording: dir.split('/').slice(-2).join('/'), seconds: +secs.toFixed(1), maqam: r.maqam, macMaqam: P.maqam, sameMaqam: r.maqam === P.maqam,
  fits: r.fits, offset: r.offset, macOffset: P.offset_semitones, macNotes: mac.length, webNotes: web.length,
  startsMatched: `${hit}/${mac.length} = ${(100 * hit / mac.length).toFixed(1)}%`, webMatched: `${back}/${web.length}`,
  samePitch: `${samePitch}/${both} = ${(100 * samePitch / both).toFixed(1)}%`, corrected: r.corrected, recovered: r.recovered,
  confirmed: r.confirmed, lowHeardOnly: r.lowHeardOnly, crepeFrames: r.crepeFrames, pestoFrames: r.pestoFrames };
if (itsDir && fs.existsSync(path.join(itsDir, 'version.js.txt'))) {
  // flags against tools/lab/import_to_song.py (main = confirmed by Three Witnesses on the Mac)
  const js = fs.readFileSync(path.join(itsDir, 'version.js.txt'), 'utf8'), st = +js.match(/p1: ([\d.]+)/)[1];
  const M = [...js.matchAll(/\[([\d.]+), '(\w+)', \d+(?:, '(\w)')?\]/g)].map((m) => ({ t: st + +m[1], key: m[2], main: m[3] !== 'g' }));
  let n = 0, agree = 0, macMain = 0, webMain = 0, bothMain = 0;
  M.forEach((m) => { const j = r.notes.findIndex((x) => Math.abs(r.start + x[0] - m.t) <= 0.03 && x[1] === m.key); if (j < 0) return; n++; const w = r.notes[j][3] !== 'g'; if (w === m.main) agree++; if (m.main) macMain++; if (w) webMain++; if (w && m.main) bothMain++; });
  out.witness = { sameNotes: n, sameFlag: `${agree}/${n}`, macMain, webMain, bothMain };
}
console.log(JSON.stringify(out));
if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify({ ...out, notes: r.notes, start: r.start }, null, 1));
