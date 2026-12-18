// MAQAM_NAME lab, step 2: the namer (js/maqam-name.js) scored on readings that already exist; nothing is read again.
// Input: the JSON files written by maqam_fine.py (notes with their measured pitch, the reader's own name, and the truth
// in the READER's frame: family + home as the reader names notes, so a wrong key, which is KEY_WITNESS's, is not counted
// against the name). A confirmed table is a truth for scoring only, never an input to the namer.
// usage: node tools/lab/exam/maqam_name.mjs <notes dir> [--set tune|look|none] [--names]   (--names: no fine pitch)
import fs from 'node:fs';
import path from 'node:path';
import { nameMaqam } from '../../../js/maqam-name.js';

const args = process.argv.slice(2), dir = args[0], oset = args.includes('--set') ? args[args.indexOf('--set') + 1] : null;
const namesOnly = args.includes('--names');
const norm = (s) => (s || '').toLowerCase().replace('nahawandnat', 'nahawand');
const split = (lab) => { const m = /^(\w+) on (\w+)$/i.exec(lab || ''); return m ? [norm(m[1]), norm(m[2])] : [null, null]; };
const tally = {};
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
  const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  if (oset && d.set !== oset) continue;
  const notes = d.notes.map((n) => ({ t: n.t, midi: n.midi, fine: namesOnly ? null : n.fine, opt: n.opt }));
  const m = nameMaqam(notes), [rf, rt] = split(d.reader);
  const fam = norm(d.fam), home = norm(d.home);
  const judge = (f, t) => (fam ? `${f === fam ? 'F' : 'f'}${home ? (t === home ? 'H' : 'h') : '.'}` : '..');
  const nf = m ? norm(m.fam) : null, nt = m ? norm(m.tonic) : null;
  const both = m && m.or ? [[nf, nt], [norm(m.or.fam), norm(m.or.tonic)]] : [[nf, nt]];
  const s = (tally[d.set] = tally[d.set] || { n: 0, nH: 0, rF: 0, rH: 0, rB: 0, F: 0, H: 0, B: 0, named: 0, wrongSure: 0 });
  if (fam) {
    s.n++; if (home) s.nH++;
    if (rf === fam) s.rF++; if (home && rt === home) s.rH++; if (rf === fam && (!home || rt === home)) s.rB++;
    if (nf === fam) s.F++; if (home && nt === home) s.H++;
    const right = (x) => x[0] === fam && (!home || x[1] === home);
    if (right([nf, nt])) s.B++;
    if (both.some(right)) s.named++;
    if (m && m.sure && !right([nf, nt])) s.wrongSure++;
  }
  console.log(`${d.id.padEnd(16)} ${String(d.set).padEnd(4)} truth ${(d.fam || '-') + ' ' + (d.home || '?')} | reader ${d.reader} ${judge(rf, rt)} | new ${m ? m.label : '-'}${m && m.or ? ` or ${m.or.label}` : ''} ${m ? judge(nf, nt) : ''}${m && !m.sure ? ' (unsure)' : ''}`);
  if (args.includes('--why') && m) console.log(`    ${m.why} | ${JSON.stringify(m.cands)}`);
}
for (const [k, s] of Object.entries(tally)) if (s.n) console.log(`SET ${k}: ${s.n} with a family (${s.nH} with a home) | reader: family ${s.rF}, home ${s.rH}, both ${s.rB} | new: family ${s.F}, home ${s.H}, both ${s.B}, right among its one or two names ${s.named}, WRONG AND SURE ${s.wrongSure}`);
