// The in-app upload analysis (js/upload-analyze.js) against the owner's own Slowly takes: the answer key is every
// note Slowly confirmed he played (heard within 0.35 half step of the note it waited for; times moved by the median
// offset to the recording's onsets). Scores: found = a detected note within 60 ms; right = also the same pitch
// (within 0.3 half step); extra = a detected note with no answer within 60 ms (only meaningful when the key is complete). usage: node tools/lab/upload_takes_test.mjs <takes dir> <answer_key.json> [--json out]
import fs from 'node:fs'; import path from 'node:path';
import { analyzeRecording } from './analyze_recording.mjs';
import { NOTES } from '../../js/notes.js';
const [dir, keyFile] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const jo = process.argv.indexOf('--json'), out = jo > 0 ? process.argv[jo + 1] : null;
const K = JSON.parse(fs.readFileSync(keyFile, 'utf8')); const rows = []; let F = 0, R = 0, N = 0, X = 0, G = 0;
for (const [take, want] of Object.entries(K)) {
  const r = analyzeRecording(path.join(dir, take + '.m4a'), () => {});
  const got = r.notes.map((n) => ({ t: r.start + n[0], midi: NOTES[n[1]].midi, key: n[1] }));
  let f = 0, ok = 0; const bad = [];
  for (const w of want) {
    const near = got.filter((g) => Math.abs(g.t - w.t) <= 0.06);
    if (!near.length) { bad.push(`${w.t.toFixed(2)} ${w.key} missed`); continue; }
    f++;
    if (near.some((g) => Math.abs(g.midi - NOTES[w.key].midi) <= 0.3)) ok++;
    else bad.push(`${w.t.toFixed(2)} ${w.key} as ${near[0].key}`);
  }
  const extra = got.filter((g) => !want.some((w) => Math.abs(g.t - w.t) <= 0.06)).length;
  F += f; R += ok; N += want.length; X += extra; G += got.length;
  rows.push({ take, notes: want.length, found: f, right: ok, extra, maqam: r.maqam, offset: r.offset, bad });
  console.log(`${take}: ${ok}/${want.length} right, ${f} found, ${extra} extra | ${r.maqam} offset ${(+r.offset).toFixed(2)} | ${bad.slice(0, 4).join('; ')}`);
}
console.log(`ALL: right ${R}/${N} = ${(100 * R / N).toFixed(1)}%, found ${F}/${N} = ${(100 * F / N).toFixed(1)}%, extra ${X} of ${G} detected`);
if (out) fs.writeFileSync(out, JSON.stringify(rows, null, 1));
