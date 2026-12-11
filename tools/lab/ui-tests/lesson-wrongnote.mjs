// WEAK_WRONG measured on the owner's takes (lesson worker, 2026-12-11). Reads the onsets lesson-replay.cjs saved (every
// strong and weak onset of each take through the lesson's own Listener) and counts how many WEAK onsets a rule would mark
// as a wrong note in Slowly. On his Slowly takes the target is the next note Slowly confirmed (the answer key); on his In
// time takes (no answer key) the target is the next strong onset. Every mark there counts as a false mark: the rule
// ships only with 0.
// usage: node lesson-wrongnote.mjs <replay dir> [answer_key.json] [--show]
import fs from 'node:fs';
import path from 'node:path';
import { NOTES } from '../../../js/notes.js';
import { weakWrong, WEAK_WRONG } from '../../../js/analyze.js';

const [dir, keyFile] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const show = process.argv.includes('--show');
// --all: drop the click and jump floors to see every candidate with its rise / level jump (to choose the floors)
if (process.argv.includes('--all')) { WEAK_WRONG.rise = -99; WEAK_WRONG.lvl = -99; }
const key = keyFile ? JSON.parse(fs.readFileSync(keyFile, 'utf8')) : {};
let files = 0, weak = 0, marks = 0, judged = 0;
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
  const { ev } = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const id = f.replace(/\.json$/, ''), ans = key[id];
  files++;
  for (const w of ev.filter((e) => e.weak)) {
    weak++;
    let target = null, nextPick = null;
    if (ans) { const k = ans.find((a) => a.t >= w.t - 0.05); if (k) { target = NOTES[k.key]; nextPick = k.t; } }
    else { const s = ev.find((e) => !e.weak && e.t > w.t + 0.02); if (s) { target = { midi: Math.round(s.midi * 2) / 2, finger: 1 }; nextPick = s.t; } }
    if (!target) continue;
    judged++;
    const before = ev.filter((e) => e.t < w.t - 0.01 && e.t >= w.t - 2.5);
    const mark = weakWrong(w, target, before) && !(nextPick != null && nextPick - w.t <= 0.2);   // PRE_PICK_WAIT: a pick within 0.2 s replaces it
    if (mark) { marks++; if (show) console.log('MARK', id, JSON.stringify(w), 'target', target.midi, 'next pick at', nextPick); }
  }
}
console.log(`files ${files}, weak onsets ${weak}, judged ${judged}, marked wrong ${marks}`);
