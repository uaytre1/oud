// The new maqam reading (js/maqam-home.js) on whole songs whose maqam is known, from note lists outside git (the video
// jobs' reads and the checked video notes). usage: node tools/lab/maqam_songs.mjs <list.json>
//   list.json: [{ "song": "...", "known": "Bayati on re", "file": "<notes json>", "frame": "reader" | "shown" }]
//   a file is a reader result (read.json: notes [t, key, line, flag], start) or a video's notes ({ notes: [{ source, key }] }).
import fs from 'node:fs';
import { NOTES } from '../../js/notes.js';
import { readMaqam } from '../../js/maqam-home.js';
const list = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
for (const s of list) {
  if (!fs.existsSync(s.file)) { console.log(`${s.song}: file missing`); continue; }
  const d = JSON.parse(fs.readFileSync(s.file, 'utf8'));
  const notes = Array.isArray(d.notes[0]) ? d.notes.map((n) => ({ t: n[0], midi: NOTES[n[1]]?.midi, opt: n[3] === 'g' }))
    : d.notes.map((q) => ({ t: q.source ?? q.t, midi: NOTES[q.key]?.midi, opt: false }));
  const m = readMaqam(notes), old = d.maqam || d.sub || '';
  console.log(`${s.song} | ${s.frame} | old: ${old} | new: ${m ? m.label : '-'} (steps ${m?.steps.join(',')}, home share ${m?.share}, ends ${m?.ends}) | known: ${s.known}`);
}
