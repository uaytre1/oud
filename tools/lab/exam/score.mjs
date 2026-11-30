// The exam's score card (tools/lab/exam/README.md). Runs the upload analyzer (js/upload-analyze.js, through
// tools/lab/analyze_recording.mjs) on every exam recording and compares note by note with the known answers.
// A note is RIGHT only with the exact name (same octave, within 0.3 half step) within 60 ms. Also counted: octave off,
// other note, missed, and (made recordings only, where every pick is known) ADDED notes that nobody played.
// usage: node tools/lab/exam/score.mjs <exam dir> [dev|sealed|all] [--jobs 2] [--label text]
//   dev = the half to work with; sealed = the half to look at only for a final score, never while fixing.
// Results are cached per version of the analyzer in <exam dir>/cache/<hash>/.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), REPO = path.join(HERE, '..', '..', '..');
const args = process.argv.slice(2), flag = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const dir = args[0], which = ['dev', 'sealed', 'all'].includes(args[1]) ? args[1] : 'dev', jobs = +flag('jobs', 2);
const items = [];
for (const m of JSON.parse(fs.readFileSync(path.join(dir, 'made', 'made.json')))) items.push({ ...m, audio: path.join(dir, 'made', m.audio) });
const charts = JSON.parse(fs.readFileSync(path.join(dir, 'charts.json')));
const REAL_SET = { 'real__hob-eih__main__p1': 'dev', 'real__hob-min-tihib__player-1__p1': 'dev', 'real__hob-min-tihib__player-1__p2': 'sealed', 'real__ahib-al-lail__solo__p1': 'sealed' };
for (const r of charts.real) if (REAL_SET[r.id]) items.push({ ...r, kind: 'real', set: REAL_SET[r.id], audio: path.join(REPO, r.audio), offset: null });
const takes = path.join(dir, 'takes', 'answer_key.json');
if (fs.existsSync(takes)) {
  Object.entries(JSON.parse(fs.readFileSync(takes))).forEach(([id, notes], k) => items.push({ id: 'take__' + id, kind: 'takes', set: k % 2 ? 'sealed' : 'dev', audio: path.join(dir, 'takes', id + '.m4a'), offset: null, maqam: '', notes }));
}
const use = items.filter((x) => which === 'all' || x.set === which);
const hash = crypto.createHash('sha1').update(fs.readFileSync(path.join(REPO, 'js/upload-analyze.js'))).update(fs.readFileSync(path.join(REPO, 'js/notes.js'))).digest('hex').slice(0, 10);
const cache = path.join(dir, 'cache', hash); fs.mkdirSync(cache, { recursive: true });
const ckey = (a) => path.join(cache, crypto.createHash('sha1').update(a).digest('hex').slice(0, 12) + '.json');
const todo = [...new Set(use.map((x) => x.audio))].filter((a) => !fs.existsSync(ckey(a)));
const runOne = (a) => new Promise((res) => {
  const p = spawn(process.execPath, [path.join(HERE, '..', 'analyze_recording.mjs'), a], { stdio: ['ignore', 'pipe', 'ignore'] }); let out = '';
  p.stdout.on('data', (d) => { out += d; }); p.on('close', () => { fs.writeFileSync(ckey(a), out.trim().startsWith('{') ? out : JSON.stringify({ error: true, notes: [], midi: {}, start: 0 })); res(); });
});
let k = 0; await Promise.all(Array.from({ length: jobs }, async () => { while (k < todo.length) { const a = todo[k++]; await runOne(a); process.stderr.write(`\r analysed ${k}/${todo.length}   `); } }));
if (todo.length) process.stderr.write('\n');
const T = {}, add = (kind, f, n = 1) => { (T[kind] ||= { notes: 0, right: 0, octave: 0, other: 0, missed: 0, added: 0, recs: 0, tuning: 0, tuned: 0, errors: 0 })[f] += n; };
const worst = [];
for (const x of use) {
  const r = JSON.parse(fs.readFileSync(ckey(x.audio))); add(x.kind, 'recs'); if (r.error) { add(x.kind, 'errors'); add(x.kind, 'notes', x.notes.length); add(x.kind, 'missed', x.notes.length); continue; }
  const got = r.notes.filter((n) => n[1]).map((n) => ({ t: r.start + n[0], midi: r.midi[n[1]] })), want = x.notes.map((n) => ({ t: n.t, midi: n.midi ?? r.midi[n.key] }));
  let right = 0;
  for (const w of want) {
    const near = got.filter((g) => Math.abs(g.t - w.t) <= 0.06); add(x.kind, 'notes');
    if (!near.length) { add(x.kind, 'missed'); continue; }
    const d = Math.min(...near.map((g) => Math.abs(g.midi - w.midi))), d12 = Math.min(...near.map((g) => Math.abs(Math.abs(g.midi - w.midi) - 12)));
    if (d <= 0.3) { add(x.kind, 'right'); right++; } else add(x.kind, d12 <= 0.3 ? 'octave' : 'other');
  }
  if (x.kind === 'made') {
    const lo = want[0].t - 0.1, hi = want[want.length - 1].t + 0.1, known = [...want.map((w) => w.t), ...(x.bass || [])];
    add('made', 'added', got.filter((g) => g.t >= lo && g.t <= hi && !known.some((t) => Math.abs(t - g.t) <= 0.06)).length);
    add('made', 'tuned'); if (Math.abs(r.offset - x.offset) <= 0.15) add('made', 'tuning');
  }
  worst.push([right / want.length, x.id, `${right}/${want.length}`, r.maqam, r.offset]);
}
console.log(`\nEXAM (${which}) ${flag('label', '')}  analyzer ${hash}`);
for (const [kind, c] of Object.entries(T)) {
  const p = (v) => (100 * v / c.notes).toFixed(1) + '%';
  console.log(`${kind.padEnd(6)} ${String(c.recs).padStart(3)} recordings ${String(c.notes).padStart(5)} notes | RIGHT ${p(c.right)} | octave off ${p(c.octave)} | other note ${p(c.other)} | missed ${p(c.missed)}` +
    (kind === 'made' ? ` | added ${c.added} (${p(c.added)}) | tuning read right ${c.tuning}/${c.tuned}` : '') + (c.errors ? ` | FAILED to analyse ${c.errors}` : ''));
}
worst.sort((a, b) => a[0] - b[0]); console.log('lowest:', worst.slice(0, 8).map((w) => `${w[1]} ${w[2]} (${w[3]}, ${w[4]})`).join(' ; '));
