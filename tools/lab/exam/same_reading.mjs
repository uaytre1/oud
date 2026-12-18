// Is a speed switch of the reader exactly neutral? (2026-12-18, Builder 1; long uploads)
// Reads each recording twice with js/upload-analyze.js, the switch off then on, and compares the two results field by
// field (only the run's own time, `seconds`, and the switch list are left out). Prints the time of each read.
// usage: node tools/lab/exam/same_reading.mjs <SWITCH> <recording> ... (SWITCH: an exported { ON } object of the reader)
// Exit 1 when any result differs. Recordings are private: never in git.
import * as R from '../../../js/upload-analyze.js';
import { analyzeRecording } from '../analyze_recording.mjs';

const [name, ...files] = process.argv.slice(2);
const sw = R[name];
if (!sw || typeof sw.ON !== 'boolean') { console.error(`${name}: not a switch of the reader`); process.exit(2); }
const strip = (r) => JSON.stringify({ ...r, seconds: 0, switches: null }, (k, v) => (typeof v === 'number' && Number.isNaN(v) ? 'NaN' : v));
function firstDiff(a, b, path = '') {
  if (JSON.stringify(a) === JSON.stringify(b)) return null;
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const d = firstDiff(a[k], b[k], path + '.' + k); if (d) return d; }
  }
  return `${path}: ${JSON.stringify(a)?.slice(0, 120)} / ${JSON.stringify(b)?.slice(0, 120)}`;
}
let bad = 0, tOff = 0, tOn = 0;
for (const f of files) {
  sw.ON = false; let t = Date.now(); const a = analyzeRecording(f); const sa = (Date.now() - t) / 1000;
  sw.ON = true; t = Date.now(); const b = analyzeRecording(f); const sb = (Date.now() - t) / 1000;
  sw.ON = false;
  const same = strip(a) === strip(b);
  tOff += sa; tOn += sb; if (!same) bad++;
  console.log(`${same ? 'SAME' : 'DIFFERENT'}  off ${sa.toFixed(1)} s  on ${sb.toFixed(1)} s  notes ${a.notes.length}  ${f.split('/').pop()}${same ? '' : '\n   first difference ' + firstDiff(JSON.parse(strip(a)), JSON.parse(strip(b)))}`);
}
console.log(`${name}: ${files.length - bad} of ${files.length} the same; time off ${tOff.toFixed(1)} s, on ${tOn.toFixed(1)} s (${(100 * (1 - tOn / tOff)).toFixed(1)} % less)`);
process.exit(bad ? 1 : 0);
