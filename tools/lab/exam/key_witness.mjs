// The key witness as the APP runs it (js/key-witness.js, KEY_WITNESS), in the lab.
// Two ways to use it:
//   read  <list.json> <cache dir> [from to]   reads each recording with the whole reader and KEY_WITNESS switched ON (one at a
//                                             time; heavy: run it under the machine lock), into <cache dir>/<reader>/<sha>.json.
//                                             The result's keyWitness holds the move, why, the words and the evidence.
//   score <list.json | hard dir> <cache dir> [--final <reader version>] [--rule '{"HIGH":null}'] [--json out.json]
//                                             judges the rule on the evidence: from the ON readings of `read`, or with --final
//                                             from the CACHED final readings of the hard card (its names after the whole reader,
//                                             close to the first names the hook sees; the scatter is measured here, cached).
//                                             A list item with `reading` (key_witness.py's --list form) uses that reading.
//                                             A change of the rule's numbers (--rule) is judged in a second, nothing is read.
// list.json: [{id, audio, true_x | true_rule: "standard"}]: true_x is the move the reader's names need (+5: written 5 half
// steps too high); "standard": the oud plays at standard pitch, so the right move makes offset + x round to 0; null: unknown.
// The hard card's answers are TRUE_X below (as in key_witness.py, with where each comes from there).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { KEY_WITNESS, scatterOf, decide, words } from '../../../js/key-witness.js';

const TRUE_X = { 'tihib-whole': 0, abor: 5, 'mohtar-r3': 0, 'mohtar-r1': 0, 'mohtar-r2': 0, 'mohtar-r4': 0, shakwai: 5, rah: 0, ayni: null, intahal: -2, 'intahal-t': 0 };
const SR = 22050, SOL = ['do', 'doS', 're', 'miB', 'mi', 'fa', 'faS', 'sol', 'laB', 'la', 'si', 'siN'];
const decode = (f, rate) => { const b = execFileSync('ffmpeg', ['-v', 'error', '-nostdin', '-i', f, '-vn', '-ac', '1', '-ar', String(rate), '-f', 'f32le', '-'], { maxBuffer: 1 << 30 }); return new Float32Array(b.buffer, b.byteOffset, b.length / 4); };
const sha = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 12);
const fileId = (a) => { const st = fs.statSync(a); return `${a}|${st.size}|${Math.round(st.mtimeMs)}`; };

const [mode, src, cdir, ...rest] = process.argv.slice(2), flag = (n) => { const i = rest.indexOf('--' + n); return i >= 0 ? rest[i + 1] : null; };
fs.mkdirSync(cdir, { recursive: true });
let items;
if (fs.statSync(src).isDirectory()) items = JSON.parse(fs.readFileSync(path.join(src, 'hard.json'))).map((it) => ({ id: it.id, audio: path.join(src, 'audio', it.audio), true_x: TRUE_X[it.id] ?? null }));
else { const j = JSON.parse(fs.readFileSync(src)); items = (Array.isArray(j) ? j : j.items).map((it) => ({ ...it, true_x: it.true_x !== undefined ? it.true_x : it.true_rule ? 'standard' : null })); }
if (flag('only')) items = items.filter((it) => flag('only').split(',').includes(it.id));

if (mode === 'read') {
  const { analyzerHash } = await import('./score.mjs');
  KEY_WITNESS.ON = true;
  const { analyzeRecording } = await import('../analyze_recording.mjs');
  const { NOTES } = await import('../../../js/notes.js');
  const dir = path.join(cdir, analyzerHash() + '-kw-on'); fs.mkdirSync(dir, { recursive: true });
  const [a, b] = [+(rest[0] ?? 0), +(rest[1] ?? items.length)], t0 = Date.now();
  for (const it of items.slice(a, b)) {
    const f = path.join(dir, sha(fileId(it.audio)) + '.json'); if (fs.existsSync(f)) continue;
    try { const r = analyzeRecording(it.audio, () => {}); fs.writeFileSync(f, JSON.stringify({ ...r, midi: Object.fromEntries(Object.entries(NOTES).map(([k, n]) => [k, n.midi])) })); }
    catch (e) { console.log(`${it.id} FAILED ${String(e.message).split('\n')[0]}`); }
    process.stderr.write(`\r read ${it.id}   `);
  }
  console.log(`\nread items ${a}-${b} into ${dir} in ${Math.round((Date.now() - t0) / 1000)} s`);
  process.exit(0);
}

// the evidence: { off, win, notes (midis for the neck), c (scatter) }
function evidence(it) {
  if (flag('final') || it.reading) {   // a list item may name its own cached final reading (key_witness.py --list form)
    const audio = it.audio, hd = path.dirname(path.dirname(audio));
    const r = JSON.parse(fs.readFileSync(it.reading || path.join(hd, 'cache', flag('final'), sha(fileId(audio)) + '.json')));
    if (!r.midi) r.midi = JSON.parse(fs.readFileSync(it.midi_map));
    const cf = path.join(cdir, 'final-' + sha(fileId(audio) + '|' + (it.reading || flag('final')) + '|' + KEY_WITNESS.MIN_GAP) + '.json');
    const named = r.notes.filter((n) => n[1] && r.midi[n[1]] != null), notes = named.map((n) => [r.start + n[0], r.midi[n[1]]]);
    let c; if (fs.existsSync(cf)) c = JSON.parse(fs.readFileSync(cf)); else { c = [...scatterOf(decode(audio, SR), SR, notes, r.offset)]; fs.writeFileSync(cf, JSON.stringify(c)); }
    return { off: r.offset, read: r.maqam, midis: named.filter((n) => n[3] !== 'g').map((n) => r.midi[n[1]]), c };
  }
  const { analyzerHash } = globalThis.__ah;
  const r = JSON.parse(fs.readFileSync(path.join(cdir, analyzerHash() + '-kw-on', sha(fileId(it.audio)) + '.json'))), kw = r.keyWitness;
  return { off: kw.off, read: kw.from || r.maqam, midis: kw.names.flatMap(([m, n]) => Array(n).fill(m)), c: kw.scatter.map(([m, n, s]) => [m, [n, s]]), hook: kw };
}
if (!flag('final') && !items.some((it) => it.reading)) globalThis.__ah = await import('./score.mjs');
if (flag('rule')) Object.assign(KEY_WITNESS, JSON.parse(flag('rule')));

const out = []; let right = 0, falseMoves = 0, missed = 0, unknown = 0;
for (const it of items) {
  let e; try { e = evidence(it); } catch (err) { console.log(`${it.id.slice(0, 34).padEnd(34)} no evidence (${String(err.message).split('\n')[0].slice(0, 80)})`); continue; }
  const d = decide(new Map(e.c), e.midis, e.off);
  const tx = it.true_x === 'standard' ? -Math.round(e.off) : it.true_x;
  const ok = tx == null ? '?' : d.move === tx ? 'RIGHT' : d.move !== 0 ? 'FALSE MOVE' : `no move (needed ${tx > 0 ? '+' : ''}${tx})`;
  if (tx == null) unknown++; else if (d.move === tx) right++; else if (d.move !== 0) falseMoves++; else missed++;
  const sg = (v) => (v == null ? 'none' : (v > 0 ? '+' : '') + v);
  console.log(`${it.id.slice(0, 34).padEnd(34)} read ${e.read} off ${e.off.toFixed(2)} | ${new Set(e.midis).size} names | true ${tx == null ? '?' : sg(tx)} | open strings ${sg(d.x1)} | move ${sg(d.move)} ${ok} (${d.why})${e.hook && e.hook.move !== d.move ? ` | THE HOOK MOVED ${sg(e.hook.move)}` : ''} | ${words(e.off, d.move)}`);
  out.push({ id: it.id, move: d.move, witness1: d.x1, why: d.why, true_x: tx, words: words(e.off, d.move) });
}
console.log(`right ${right} of ${right + falseMoves + missed} | FALSE MOVES ${falseMoves} | needed a move, none made ${missed} | no answer ${unknown} | rule ${JSON.stringify(KEY_WITNESS)}`);
if (flag('json')) fs.writeFileSync(flag('json'), JSON.stringify(out, null, 1));
