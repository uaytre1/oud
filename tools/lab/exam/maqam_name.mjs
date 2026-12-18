// MAQAM_NAME lab, step 2: the namer (js/maqam-name.js) scored on readings that already exist; nothing is read again.
// Input: the JSON files written by maqam_fine.py (notes with their measured pitch, the reader's own name, and the truth
// in the READER's frame: family + home as the reader names notes, so a wrong key, which is KEY_WITNESS's, is not counted
// against the name). A confirmed table is a truth for scoring only, never an input to the namer.
// usage: node tools/lab/exam/maqam_name.mjs <notes dir> [--set tune|look|none] [--names] [--why]   (--names: no fine pitch)
//        node tools/lab/exam/maqam_name.mjs --exam <exam dir> [--hash h] [--list]   the open exam's DEV half, cached
//        results, names only (they carry no measured pitch): the home choice alone is tested there. Never the sealed half.
//        node tools/lab/exam/maqam_name.mjs --spell-list <exam dir> <hash> <list.json>   the dev made + real items with a
//        maqam, for maqam_fine.py --audio (their measured pitch), then
//        node tools/lab/exam/maqam_name.mjs --spell <dir>   MAQAM_SPELL scored: notes changed, right and wrong by the chart
import fs from 'node:fs';
import path from 'node:path';
import { nameMaqam, spellChanges, SOLFA } from '../../../js/maqam-name.js';
// the reader's own name as the namer takes it ({ fam, tonic pitch class }); --no-reader leaves it out
const readerOf = (lab) => { const m = /^(\w+) on (\w+)$/.exec(lab || ''); const t = m ? SOLFA.indexOf(m[2]) : -1; return m && t >= 0 && !process.argv.includes('--no-reader') ? { fam: m[1], tonic: t } : null; };

const args = process.argv.slice(2);
if (args[0] === '--exam') { await exam(); process.exit(0); }
if (args[0] === '--spell-list') { await spellList(); process.exit(0); }
if (args[0] === '--spell') { spell(); process.exit(0); }
const dir = args[0], oset = args.includes('--set') ? args[args.indexOf('--set') + 1] : null;
const namesOnly = args.includes('--names');
const norm = (s) => (s || '').toLowerCase().replace('nahawandnat', 'nahawand');
const split = (lab) => { const m = /^(\w+) on (\w+)$/i.exec(lab || ''); return m ? [norm(m[1]), norm(m[2])] : [null, null]; };
const tally = {};
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
  const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  if (oset && d.set !== oset) continue;
  const notes = d.notes.map((n) => ({ t: n.t, midi: n.midi, fine: namesOnly ? null : n.fine, opt: n.opt }));
  const m = nameMaqam(notes, readerOf(d.reader)), [rf, rt] = split(d.reader);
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

async function exam() {
  const { examItems, resultFile, maqamRight, maqamOf } = await import('./score.mjs');
  const { analyzerHash } = await import('./dependencies.mjs');
  const edir = args[1], hash = args.includes('--hash') ? args[args.indexOf('--hash') + 1] : analyzerHash(), T = {};
  for (const x of examItems(edir, 'dev')) {
    if (!maqamOf(x.maqam)) continue;
    const f = resultFile(edir, x.audio, hash); if (!fs.existsSync(f)) { console.log('no cached result:', x.id); continue; }
    const r = JSON.parse(fs.readFileSync(f, 'utf8')); if (r.error) continue;
    const notes = r.notes.filter((n) => n[1] && r.midi[n[1]] != null).map((n) => ({ t: n[0], midi: r.midi[n[1]], fine: null, opt: n[3] === 'g' }));
    const m = nameMaqam(notes, readerOf(r.maqam)), t = (T[x.kind] ||= { n: 0, old: 0, oldNamed: 0, neu: 0, named: 0, sureWrong: 0, oldSureWrong: 0, lost: 0 });
    const ok = (lab) => !!maqamRight(lab, x.maqam), a = !!(m && ok(m.label)), b = a || !!(m && m.or && ok(m.or.label));
    const o = ok(r.maqam), ob = o || !!(r.maqamOr && ok(`${r.maqamOr.family} on ${r.maqamOr.tonic}`));
    t.n++; t.old += o; t.oldNamed += ob; t.neu += a; t.named += b; if (m && m.sure && !a) t.sureWrong++; if (!r.maqamOr && !o) t.oldSureWrong++; if (o && !a) t.lost++;
    if (args.includes('--list')) console.log(`${x.kind.padEnd(7)} ${x.id.slice(0, 46).padEnd(46)} truth ${x.maqam.padEnd(18)} old ${String(r.maqam).padEnd(16)}${r.maqamOr ? ' or ' + r.maqamOr.family + ' ' + r.maqamOr.tonic : ''} | new ${m ? m.label + (m.or ? ' or ' + m.or.label : '') : '-'}`);
  }
  for (const [k, t] of Object.entries(T)) console.log(`${k.padEnd(7)} ${t.n} | reader: right ${t.old}, among its names ${t.oldNamed}, wrong with no second name ${t.oldSureWrong} | new: right ${t.neu}, among its names ${t.named}, WRONG AND SURE ${t.sureWrong}, right before and not first now ${t.lost}`);
}

async function spellList() {
  const { examItems, resultFile } = await import('./score.mjs');
  const [edir, hash, out] = args.slice(1), L = [];
  for (const x of examItems(edir, 'dev')) {
    if (!['made', 'real'].includes(x.kind)) continue;
    const f = resultFile(edir, x.audio, hash); if (!fs.existsSync(f)) continue;
    L.push({ id: x.id, kind: x.kind, audio: x.audio, result: f, maqam: x.maqam || '', truth: x.notes.map((n) => ({ t: n.t, key: n.key, midi: n.midi })) });
  }
  fs.writeFileSync(out, JSON.stringify(L)); console.log(`${L.length} items`);
}
// MAQAM_SPELL scored per item: each changed note against the chart note paired with it (nearest within 60 ms): RIGHT when
// the new name's pitch is the chart's (within 0.15) and the old one's was not; WRONG when the old one was and the new is not
function spell() {
  const d = args[1], T = { changed: 0, right: 0, wrong: 0, neither: 0, items: 0, touched: 0 };
  for (const f of fs.readdirSync(d).filter((x) => x.endsWith('.json')).sort()) {
    const x = JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')), r = JSON.parse(fs.readFileSync(x.result, 'utf8'));
    const keys = Object.fromEntries(Object.entries(r.midi).map(([k, m]) => [k, { midi: m }]));
    const m = nameMaqam(x.notes, readerOf(r.maqam)); T.items++;
    const ch = m && m.sure ? spellChanges(x.notes, m, keys) : [];
    let rt = 0, wr = 0, ne = 0;
    for (const c of ch) {
      const n = x.notes[c.i], w = x.truth.filter((q) => Math.abs(q.t - n.t) <= 0.06).sort((a, b) => Math.abs(a.t - n.t) - Math.abs(b.t - n.t))[0];
      const tm = w ? (w.midi ?? r.midi[w.key]) : null, was = tm != null && Math.abs(keys[c.from].midi - tm) <= 0.15, now = tm != null && Math.abs(keys[c.to].midi - tm) <= 0.15;
      if (now && !was) rt++; else if (was && !now) wr++; else ne++;
    }
    T.changed += ch.length; T.right += rt; T.wrong += wr; T.neither += ne; if (ch.length) T.touched++;
    console.log(`${x.id.slice(0, 46).padEnd(46)} truth ${(x.maqam || '-').padEnd(16)} name ${m ? m.label + (m.sure ? '' : ' (unsure)') : '-'} | changed ${ch.length} (right ${rt}, wrong ${wr}, neither ${ne})${ch.length ? ' ' + [...new Set(ch.map((c) => c.from + '>' + c.to))].join(' ') : ''}`);
  }
  console.log(`SPELL: ${T.items} recordings, ${T.touched} touched | notes changed ${T.changed}: right ${T.right}, WRONG ${T.wrong}, neither ${T.neither}`);
}
