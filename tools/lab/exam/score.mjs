// The exam's score card (tools/lab/exam/README.md). Runs the upload analyzer (js/upload-analyze.js, through
// tools/lab/analyze_recording.mjs) on every exam recording and compares note by note with the known answers.
// A note is RIGHT only with the exact name (same octave, within 0.3 half step) within 60 ms. Also counted: octave off,
// other note, missed, and (made recordings only, where every pick is known) ADDED notes that nobody played.
// usage: node tools/lab/exam/score.mjs <exam dir> [dev|sealed|all] [--jobs 2] [--label text]
//   dev = the half to work with; sealed = the half to look at only for a final score, never while fixing.
// Results are cached per version of the analyzer in <exam dir>/cache/<hash>/.
// compare() and card() are exported so other checks (cheats.mjs) are scored by exactly the same rules.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), REPO = path.join(HERE, '..', '..', '..');

// One recording: the true notes ({t, midi}) against the detected ones ({t, midi}). With added: true (made recordings,
// every pick known), detected notes more than 60 ms from every true note and every bass pick are counted as ADDED,
// between 0.1 s before the first true note and 0.1 s after the last.
// rightAnyKey / shift: the tune right in another key (2026-11-30, gate: a tune written in another key scored 0% and hid
// whether the notes or only the key went wrong): the right notes after moving every detected note by the whole number
// of half steps s (-6..+6) that makes the most right; s = 0 wins ties, then the smaller |s|.
export function compare(want, got, { added = false, bass = [] } = {}) {
  const c = { notes: 0, right: 0, octave: 0, other: 0, missed: 0, added: 0, rightAnyKey: 0, shift: 0 };
  const near = want.map((w) => got.filter((g) => Math.abs(g.t - w.t) <= 0.06));
  for (let s = 0; Math.abs(s) <= 6; s = s > 0 ? -s : 1 - s) {             // 0, 1, -1, 2, -2 ... 6, -6
    const r = near.filter((nr, i) => nr.some((g) => Math.abs(g.midi + s - want[i].midi) <= 0.3)).length;
    if (r > c.rightAnyKey) { c.rightAnyKey = r; c.shift = s; }
  }
  want.forEach((w, i) => {
    const nr = near[i]; c.notes++;
    if (!nr.length) { c.missed++; return; }
    const d = Math.min(...nr.map((g) => Math.abs(g.midi - w.midi))), d12 = Math.min(...nr.map((g) => Math.abs(Math.abs(g.midi - w.midi) - 12)));
    if (d <= 0.3) c.right++; else if (d12 <= 0.3) c.octave++; else c.other++;
  });
  if (added && want.length) {
    const lo = want[0].t - 0.1, hi = want[want.length - 1].t + 0.1, known = [...want.map((w) => w.t), ...bass];
    c.added = got.filter((g) => g.t >= lo && g.t <= hi && !known.some((t) => Math.abs(t - g.t) <= 0.06)).length;
  }
  return c;
}
// one line of the card for a part (kind) from its totals
export function card(kind, c) {
  const p = (v) => (100 * v / c.notes).toFixed(1) + '%';
  return `${kind.padEnd(6)} ${String(c.recs).padStart(3)} recordings ${String(c.notes).padStart(5)} notes | RIGHT ${p(c.right)} | any key ${p(c.rightAnyKey)} | octave off ${p(c.octave)} | other note ${p(c.other)} | missed ${p(c.missed)}` +
    (kind === 'made' ? ` | added ${c.added} (${p(c.added)})` + (c.tuned ? ` | tuning read right ${c.tuning}/${c.tuned}${c.nokey ? ` (${c.nokey} with no key left out)` : ''}` : '') + ` | in another key: ${c.otherKey} recordings` : '') + (c.errors ? ` | FAILED to analyse ${c.errors}` : '');
}
// the analyzer's version, and its results cached per version (also used by seven_tunings.mjs)
export const analyzerHash = () => crypto.createHash('sha1').update(fs.readFileSync(path.join(REPO, 'js/upload-analyze.js'))).update(fs.readFileSync(path.join(REPO, 'js/notes.js'))).digest('hex').slice(0, 10);
// where a recording's result is cached: by analyzer version, file path, size and modified time, so a re-made recording
// is never read from an old result (2026-11-30: the made part was re-made with trimmed plucks)
export function resultFile(dir, a, hash = analyzerHash()) {
  const st = fs.statSync(a, { throwIfNoEntry: false }), id = st ? `${a}|${st.size}|${Math.round(st.mtimeMs)}` : a;
  return path.join(dir, 'cache', hash, crypto.createHash('sha1').update(id).digest('hex').slice(0, 12) + '.json');
}
export async function analyseAll(dir, files, jobs) {
  fs.mkdirSync(path.join(dir, 'cache', analyzerHash()), { recursive: true });
  const ckey = (a) => resultFile(dir, a);
  const todo = [...new Set(files)].filter((a) => !fs.existsSync(ckey(a)));
  // a failed analysis is not cached (a wrong Node on PATH once filled the cache with failures for good) and says why:
  // the exception line it wrote to stderr, printed with the file
  const failed = new Map();
  const runOne = (a) => new Promise((res) => {
    const p = spawn(process.execPath, [path.join(HERE, '..', 'analyze_recording.mjs'), a], { stdio: ['ignore', 'pipe', 'pipe'] }); let out = '', err = '';
    p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { err += d; });
    p.on('close', () => {
      if (out.trim().startsWith('{')) fs.writeFileSync(ckey(a), out);
      else {
        // the exception's own line (Error: ..., SyntaxError: ...); else the last line that is not a stack frame or Node's version
        const lines = err.split('\n').map((l) => l.trim()).filter((l) => l && !/^at /.test(l) && !/^Node\.js v/.test(l));
        const why = lines.find((l) => /^[A-Za-z]*Error: /.test(l)) || lines.pop() || 'no output';
        failed.set(a, why); process.stderr.write(`\nFAILED to analyse ${a}: ${why}\n`);
      }
      res();
    });
  });
  let k = 0; await Promise.all(Array.from({ length: jobs }, async () => { while (k < todo.length) { const a = todo[k++]; await runOne(a); process.stderr.write(`\r analysed ${k}/${todo.length}   `); } }));
  if (todo.length) process.stderr.write('\n');
  return (a) => failed.has(a) ? { error: true, why: failed.get(a), notes: [], midi: {}, start: 0 } : JSON.parse(fs.readFileSync(ckey(a)));
}

async function main() {
  const args = process.argv.slice(2), flag = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
  const dir = args[0], which = ['dev', 'sealed', 'all'].includes(args[1]) ? args[1] : 'dev', jobs = +flag('jobs', 2);
  const items = [];
  for (const m of JSON.parse(fs.readFileSync(path.join(dir, 'made', 'made.json')))) items.push({ ...m, audio: path.join(dir, 'made', m.audio) });
  const charts = JSON.parse(fs.readFileSync(path.join(dir, 'charts.json')));
  // the same songs as the made halves (make_exam.py SONG_HALF): no tune in both halves
  const REAL_SET = { 'real__hob-min-tihib__player-1__p1': 'dev', 'real__hob-min-tihib__player-1__p2': 'dev', 'real__hob-eih__main__p1': 'sealed', 'real__ahib-al-lail__solo__p1': 'sealed' };
  for (const r of charts.real) if (REAL_SET[r.id]) items.push({ ...r, kind: 'real', set: REAL_SET[r.id], audio: path.join(REPO, r.audio), offset: null });
  const takes = path.join(dir, 'takes', 'answer_key.json');
  if (fs.existsSync(takes)) {
    Object.entries(JSON.parse(fs.readFileSync(takes))).forEach(([id, notes], k) => items.push({ id: 'take__' + id, kind: 'takes', set: k % 2 ? 'sealed' : 'dev', audio: path.join(dir, 'takes', id + '.m4a'), offset: null, maqam: '', notes }));
  }
  const use = items.filter((x) => which === 'all' || x.set === which);
  const result = await analyseAll(dir, use.map((x) => x.audio), jobs);
  const T = {}, add = (kind, f, n = 1) => { (T[kind] ||= { notes: 0, right: 0, octave: 0, other: 0, missed: 0, added: 0, recs: 0, tuning: 0, tuned: 0, errors: 0, rightAnyKey: 0, otherKey: 0, nokey: 0 })[f] += n; };
  const worst = [];
  for (const x of use) {
    const r = result(x.audio); add(x.kind, 'recs'); if (r.error) { console.log(`FAILED ${x.id}: ${r.why}`); add(x.kind, 'errors'); add(x.kind, 'notes', x.notes.length); add(x.kind, 'missed', x.notes.length); continue; }
    const got = r.notes.filter((n) => n[1]).map((n) => ({ t: r.start + n[0], midi: r.midi[n[1]] })), want = x.notes.map((n) => ({ t: n.t, midi: n.midi ?? r.midi[n.key] }));
    let c = compare(want, got, { added: x.kind === 'made', bass: x.bass || [] });
    // a recording in no maqam (made.json "nokey": the chromatic drill) has no key to read: it is scored in its best key
    // (every column, so they add up: 2026-11-30 fix, the first version moved only RIGHT and counted its notes twice)
    // and left out of "tuning read right" (gate, 2026-11-30)
    if (x.nokey) { const s = c.shift; c = { ...compare(want, got.map((g) => ({ ...g, midi: g.midi + s })), { added: true, bass: x.bass || [] }), shift: s }; add(x.kind, 'nokey'); }
    for (const f of ['notes', 'right', 'octave', 'other', 'missed', 'added', 'rightAnyKey']) add(x.kind, f, c[f]);
    if (c.shift) add(x.kind, 'otherKey');
    if (x.kind === 'made' && !x.nokey) { add('made', 'tuned'); if (Math.abs(r.offset - x.offset) <= 0.15) add('made', 'tuning'); }
    worst.push([c.right / want.length, x.id, `${c.right}/${want.length}`, r.maqam, r.offset]);
  }
  console.log(`\nEXAM (${which}) ${flag('label', '')}  analyzer ${analyzerHash()}`);
  for (const [kind, c] of Object.entries(T)) console.log(card(kind, c));
  worst.sort((a, b) => a[0] - b[0]); console.log('lowest:', worst.slice(0, 8).map((w) => `${w[1]} ${w[2]} (${w[3]}, ${w[4]})`).join(' ; '));
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
