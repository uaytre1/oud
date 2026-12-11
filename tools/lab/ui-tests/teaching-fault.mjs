// SAME_FAULT measured on his saved takes (teaching builder, 2026-12-12): the takes of one line in a row, each one's first
// fault (topFault, js/analyze.js, the same function the lesson uses), and where the rule (faultRun >= SAME_FAULT_N) stops.
// usage: node teaching-fault.mjs <takes dir>   (private takes: never in git)
import fs from 'fs';
import path from 'path';
import { topFault } from '../../../js/analyze.js';
import { faultRun, SAME_FAULT_N } from '../../../js/lesson-plan.js';
const dir = process.argv[2];
const takes = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')))
  .filter((t) => t.mode === 'along').sort((a, b) => a.at - b.at);
let line = null, hist = [], run = 0;
for (const t of takes) {
  if (t.part !== line) { if (line) console.log(`  line ${line}: ${run} takes in a row`); line = t.part; hist = []; run = 0; }
  run++;
  const f = topFault(t.items, 'along'); hist.push(f ? f.key : null);
  const k = faultRun(hist, f && f.key);
  console.log(`line ${t.part} take ${run} at ${Math.round(t.speed * 100)}%: ${f ? f.key : '(none)'}  x${k}${k >= SAME_FAULT_N ? '  <- STOP' : ''}`);
  if (k >= SAME_FAULT_N) hist = [];   // the loop stopped and the exercise changed
}
console.log(`  line ${line}: ${run} takes in a row`);
