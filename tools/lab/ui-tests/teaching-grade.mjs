// HONEST_GRADE measured on his own takes (teaching builder, 2026-12-12). Private takes stay outside git: pass paths.
// In time: his saved takes (oud-take-*.json, mode 'along') hold each note's status and cents as the live judge made them;
// the alignment is unchanged by HONEST_GRADE, so re-grading the saved items is the exact new score.
// Slowly: the lesson's own Listener replayed over his Slowly recordings (lesson-replay.cjs output) + the answer key of
// every note Slowly confirmed: the onset nearest each confirmed note gives its cents, then its grade.
// usage: node teaching-grade.mjs <takes dir> [<replay dir> <answer_key.json>]
import fs from 'fs';
import path from 'path';
import { gradeOf } from '../../../js/analyze.js';
import { NOTES } from '../../../js/notes.js';

const [dir, repDir, keyFile] = process.argv.slice(2);
const takes = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
const along = takes.filter((t) => t.mode === 'along');
let rightOld = 0, far = 0, close = 0, drop80 = 0, clean80 = 0, contra0 = 0, contra1 = 0, changed = 0;
for (const t of along) {
  const its = t.items.filter((it) => !it.grace);
  const ok = its.filter((it) => it.status === 'ok');
  const g = ok.map((it) => gradeOf(it.cents));
  const nR = g.filter((x) => x === 'right').length, nC = g.filter((x) => x === 'close').length;
  rightOld += ok.length; far += g.filter((x) => x === 'far').length; close += nC;
  const before = Math.round(100 * ok.length / its.length), after = Math.round(100 * (nR + 0.5 * nC) / its.length);
  if (after !== before) changed++;
  if (before >= 80) { clean80++; if (after < 80) drop80++; }
  const tuning = t.score && t.score.tuning;
  if (before === 100 && tuning != null && tuning <= 25) contra0++;
  if (after === 100 && tuning != null && tuning <= 25) contra1++;
}
console.log(`In time takes: ${along.length}`);
console.log(`  notes counted right before: ${rightOld}; of them >= 60 cents off: ${far} (now not right), 25-60: ${close} (now close, half)`);
console.log(`  takes whose notes % changes: ${changed} of ${along.length}`);
console.log(`  takes at >= 80% notes before: ${clean80}; now under 80%: ${drop80}`);
console.log(`  takes showing notes 100% with in tune <= 25%: before ${contra0}, after ${contra1}`);

if (repDir && keyFile) {
  const key = JSON.parse(fs.readFileSync(keyFile, 'utf8'));
  let n = 0, nFar = 0, nClose = 0, noOnset = 0, tChanged = 0, tFar = 0;
  for (const [id, notes] of Object.entries(key)) {
    const f = path.join(repDir, id + '.json'); if (!fs.existsSync(f)) continue;
    const ev = JSON.parse(fs.readFileSync(f, 'utf8')).ev.filter((e) => e.midi != null && !e.legato);
    let ch = 0, fr = 0;
    for (const k of notes) {
      const m = NOTES[k.key] && NOTES[k.key].midi; if (m == null) continue;
      const near = ev.filter((e) => Math.abs(e.t - k.t) <= 0.15).sort((a, b) => Math.abs(a.t - k.t) - Math.abs(b.t - k.t))[0];
      n++;
      if (!near) { noOnset++; continue; }
      let d = near.midi - m; d -= 12 * Math.round(d / 12);   // an octave reading: judged in its own octave
      const g = gradeOf(Math.round(d * 100));
      if (g === 'far') { nFar++; ch++; fr++; } else if (g === 'close') { nClose++; ch++; }
    }
    if (ch) tChanged++; if (fr) tFar++;
  }
  console.log(`Slowly takes: ${Object.keys(key).length}, confirmed notes ${n} (${noOnset} with no onset within 0.15 s: kept right)`);
  console.log(`  >= 60 cents off (now not right): ${nFar}; 25-60 (now close): ${nClose}`);
  console.log(`  takes whose ring changes: ${tChanged} (with a not-right note: ${tFar})`);
}
