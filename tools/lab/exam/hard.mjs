// The hard part of the exam (2026-12-18, overnight queue A1): whole real recordings with a drum, singing, very fast
// playing and oddly tuned ouds, which the open exam (score.mjs) does not have. Each recording is read with the current
// reader (tools/lab/analyze_recording.mjs, cached per reader version as score.mjs does) and printed against its known
// answers: notes right / extra / missed, the key (the tonic, and the whole-step shift that fits the notes best) and the
// maqam family.
// usage: node tools/lab/exam/hard.mjs <hard dir> [--only id,id] [--jobs 1] [--label text]
//   <hard dir> holds hard.json (the answers, written by its make_truth.py) and audio/ (private: other players'
//   recordings, never in git). The card is also saved as <hard dir>/cards/<reader version>.txt.
// Scoring: items with notes use compare() of score.mjs (exact name within 60 ms, one to one; notes marked open count
// neither way; extra = written notes left over inside the truth's time span). Items with strokes (times only, اعبر على
// جفوني) pair strokes within 50 ms and score right and extra only (the known strokes are a lower bound); a written note on a drum hit where a stroke is unsure is "on drum", not extra.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { analyseAll, analyzerHash, compare, pairs, maqamOf } from './score.mjs';

const args = process.argv.slice(2), flag = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const dir = args[0]; if (!dir || !fs.existsSync(path.join(dir, 'hard.json'))) { console.error('usage: node tools/lab/exam/hard.mjs <hard dir> [--only id,id] [--jobs 1]'); process.exit(1); }
const only = flag('only', '') ? flag('only', '').split(',') : null;
const items = JSON.parse(fs.readFileSync(path.join(dir, 'hard.json'))).filter((x) => !only || only.includes(x.id));
items.forEach((x) => { x.file = path.join(dir, 'audio', x.audio); });
const result = await analyseAll(dir, items.map((x) => x.file), +flag('jobs', 1));

const lines = [], T = { sRight: 0, sN: 0, notes: 0, right: 0, extra: 0, missed: 0, other: 0, onDrum: 0, keyN: 0, keyRight: 0, famRight: 0 };
const pad = (s, n) => String(s).padEnd(n);
for (const x of items) {
  const r = result(x.file);
  if (r.error) { lines.push(`${pad(x.id, 12)} FAILED: ${r.why}`); continue; }
  const got = r.notes.filter((n) => n[1]).map((n) => ({ t: r.start + n[0], midi: r.midi[n[1]] }));
  let what = '';
  if (x.notes) {
    const c = compare(x.notes.map((n) => ({ t: n.t, midi: n.midi, open: !!n.open })), got, { added: true });
    T.notes += c.notes; T.right += c.right; T.extra += c.added; T.missed += c.missed; T.other += c.other + c.octave;
    what = `right ${c.right}/${c.notes} | other ${c.other} octave ${c.octave} | missed ${c.missed} | extra ${c.added}` + (c.open ? ` | open ${c.open}` : '') +
      ` | best key shift ${c.shift >= 0 ? '+' : ''}${c.shift} (right then ${c.rightAnyKey})`;
  } else if (x.strokes) {
    const W = [...x.strokes].sort((a, b) => a - b), G = got.map((g) => g.t).sort((a, b) => a - b), P = pairs(W, G, 0.05);
    const used = new Set(P.map(([, j]) => j)), rest = G.filter((_, j) => !used.has(j)), lo = W[0] - 0.1, hi = W[W.length - 1] + 0.1;
    const onDrum = rest.filter((t) => x.unsure.some((u) => Math.abs(u - t) <= 0.05)).length;
    const extra = rest.filter((t) => t >= lo && t <= hi).length - onDrum;
    const proven = new Set(x.proven), provenRight = P.filter(([i]) => proven.has(W[i])).length;
    T.sRight += P.length; T.sN += W.length; T.extra += extra; T.onDrum += onDrum;
    // the truth is a LOWER BOUND (lead, 2026-12-18: the owner hears faster picks and tremolos the study did not find):
    // right and extra are scored, missed is not
    what = `strokes right ${P.length} of ${W.length} known (proven ${provenRight}/${x.proven.length}) | extra ${extra} | on a drum hit ${onDrum} | missed not scored (the truth is a lower bound) | names not scored`;
  } else what = 'maqam only';
  const w = maqamOf(r.maqam), t = maqamOf(x.maqam);
  const tonicOk = !!(w && t && w.tonic === t.tonic), famOk = !!(w && t && w.fam === t.fam);
  T.keyN++; if (tonicOk) T.keyRight++; if (famOk) T.famRight++;
  const or = r.maqamOr ? ` (or ${r.maqamOr.family} on ${r.maqamOr.tonic})` : '';
  lines.push(`${pad(x.id, 12)} ${what}\n${''.padEnd(13)}maqam: read "${r.maqam}"${or}, truth "${x.maqam}"${x.weak ? ' (weak truth)' : ''} -> key ${tonicOk ? 'RIGHT' : 'WRONG'}, family ${famOk ? 'RIGHT' : 'WRONG'} | tuning read ${r.offset} | ${got.length} notes written`);
}
const out = [`HARD EXAM ${flag('label', '')}  reader ${analyzerHash()}  (${new Date().toISOString().slice(0, 16)})`, ...lines,
  `TOTAL notes right ${T.right}/${T.notes} (${(100 * T.right / Math.max(1, T.notes)).toFixed(1)}%) | wrong name ${T.other} | missed ${T.missed} | extra ${T.extra} | strokes (times only) right ${T.sRight} of ${T.sN} known | on a drum hit ${T.onDrum}`,
  `      key (tonic) right ${T.keyRight}/${T.keyN} | maqam family right ${T.famRight}/${T.keyN}`].join('\n');
console.log(out);
if (!only) { fs.mkdirSync(path.join(dir, 'cards'), { recursive: true }); fs.writeFileSync(path.join(dir, 'cards', analyzerHash() + '.txt'), out + '\n'); }
