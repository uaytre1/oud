// The exam's question sheets: every chart of the app as plain notes (step 1 of tools/lab/exam/README.md).
// usage: node tools/lab/exam/charts.mjs <out.json>
// "made": notes to render with the pluck bank (make_exam.py); "real": approved charts of the recordings in media/.
import fs from 'node:fs';
import { SONGS } from '../../../js/library.js';
import { NOTES } from '../../../js/notes.js';
const made = [], real = [];
for (const s of SONGS) for (const v of s.versions) {
  if (v.id === 'simple') continue;                                  // the same notes as its source version
  for (const p of v.passes) {
    const notes = p.notes.map((n) => ({ t: n[0], key: n[1], midi: NOTES[n[1]].midi, string: NOTES[n[1]].string, flag: n[3] || '' }));
    if (notes.length < 8) continue;
    made.push({ id: `${s.id}__${v.id}__${p.id}`, maqam: s.exercise ? (v.maqam || v.name || '') : (s.maqam || ''), notes: notes.slice(0, 160) });
    const st = v.media && v.media.starts && v.media.starts[p.id];
    if (st != null && fs.existsSync(new URL(`../../../media/${v.media.file}.m4a`, import.meta.url)))
      real.push({ id: `real__${s.id}__${v.id}__${p.id}`, audio: `media/${v.media.file}.m4a`, start: st, maqam: s.maqam || '', notes: notes.map((n) => ({ t: +(st + n.t).toFixed(3), key: n.key, midi: n.midi })) });
  }
}
fs.writeFileSync(process.argv[2], JSON.stringify({ made, real }));
console.log('made', made.length, 'charts,', made.reduce((a, c) => a + c.notes.length, 0), 'notes | real', real.length, 'passes,', real.reduce((a, c) => a + c.notes.length, 0), 'notes');
