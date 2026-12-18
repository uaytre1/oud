// The new maqam reading (js/maqam-home.js) on the exam's cached analyzer results: maqam right, old against new, per part.
// No analysis is run: it reads cache/<analyzer hash>/. usage: node tools/lab/exam/maqam_home.mjs <exam dir> [dev] [--hash h] [--list]
import { examItems, resultFile, maqamRight, maqamOf } from './score.mjs';
import { analyzerHash } from './dependencies.mjs';
import { readMaqam } from '../../../js/maqam-home.js';
import fs from 'node:fs';
const args = process.argv.slice(2), dir = args[0], which = args[1] && !args[1].startsWith('--') ? args[1] : 'dev';
const hash = args.includes('--hash') ? args[args.indexOf('--hash') + 1] : analyzerHash(), list = args.includes('--list');
const T = {};
for (const x of examItems(dir, which)) {
  if (!maqamOf(x.maqam)) continue;
  const f = resultFile(dir, x.audio, hash); if (!fs.existsSync(f)) { console.log('no cached result:', x.id); continue; }
  const r = JSON.parse(fs.readFileSync(f, 'utf8')); if (r.error) continue;
  const notes = r.notes.filter((n) => n[1] && r.midi[n[1]] != null).map((n) => ({ t: n[0], midi: r.midi[n[1]], opt: n[3] === 'g' }));
  const m = readMaqam(notes), t = (T[x.kind] ||= { n: 0, old: 0, neu: 0, whole: 0, wholeRight: 0 });
  const neuRight = !!(m && m.fam && maqamRight(`${m.fam} on ${m.tonic}`, x.maqam));
  t.n++; t.old += maqamRight(r.maqam, x.maqam) ? 1 : 0; t.neu += neuRight ? 1 : 0;
  if (m?.sure === 'whole') { t.whole++; t.wholeRight += neuRight ? 1 : 0; }
  if (list) console.log(`${x.kind.padEnd(7)} ${x.id.slice(0, 46).padEnd(46)} truth ${x.maqam.padEnd(18)} old ${String(r.maqam).padEnd(18)} new ${m ? m.label : '-'}  steps ${m ? m.steps.join(',') : ''}`);
}
for (const [k, t] of Object.entries(T)) console.log(`${k.padEnd(7)} maqam right: old ${t.old}/${t.n}, new ${t.neu}/${t.n} | named as a whole piece ${t.whole}, of them right ${t.wholeRight}`);
