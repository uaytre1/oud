// The exam's score card (tools/lab/exam/README.md). Runs the upload analyzer (js/upload-analyze.js, through
// tools/lab/analyze_recording.mjs) on every exam recording and compares note by note with the known answers.
// A note is RIGHT only with the exact name (same octave, within 0.3 half step) within 60 ms, notes paired one to one. Also counted: octave off,
// other note, missed, and (made recordings only, where every pick is known) ADDED notes that nobody played.
// usage: node tools/lab/exam/score.mjs <exam dir> [dev|sealed|all] [--jobs 2] [--label text] [--trem <trem-exam dir>]
//   dev = the half to work with; sealed = the half to look at only for a final score, never while fixing.
// Results are cached per version of the analyzer in <exam dir>/cache/<hash>/.
// compare() and card() are exported so other checks (cheats.mjs) are scored by exactly the same rules.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), REPO = path.join(HERE, '..', '..', '..');

// One recording: the true notes ({t, midi}) against the detected ones ({t, midi}). Paired ONE TO ONE in time order
// (pairs() below): each true note and each detected note is used at most once, as many pairs within 60 ms as possible,
// then the least total timing error; the name is scored only after pairing, so a wrong pitch cannot make or break a pair.
// (Until 2026-11-30 each true note searched +-60 ms on its own: two true strokes 80 ms apart with ONE written note
// between scored 2/2, and one stroke written twice scored 1/1 with nothing added; found by Codex.) With added: true
// (made recordings, every pick known), detected notes left over, not paired to a bass pick either (the same way), are
// ADDED, between 0.1 s before the first true note and 0.1 s after the last.
// rightAnyKey / shift: the tune right in another key (2026-11-30, gate: a tune written in another key scored 0% and hid
// whether the notes or only the key went wrong): the right notes after moving every detected note by the whole number
// of half steps s (-6..+6) that makes the most right; s = 0 wins ties, then the smaller |s|.
export function pairs(A, B, tol = 0.06) {      // A, B sorted times -> [[i, j], ...]: most pairs within tol, then least error
  const n = A.length, m = B.length, cnt = [], err = [], how = [];
  for (let i = 0; i <= n; i++) { cnt.push(new Int32Array(m + 1)); err.push(new Float64Array(m + 1)); how.push(new Uint8Array(m + 1)); }
  const better = (c, e, i, j) => c > cnt[i][j] || (c === cnt[i][j] && e < err[i][j] - 1e-12);
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    if (!i && !j) continue;
    cnt[i][j] = -1;
    if (i && better(cnt[i - 1][j], err[i - 1][j], i, j)) { cnt[i][j] = cnt[i - 1][j]; err[i][j] = err[i - 1][j]; how[i][j] = 1; }
    if (j && better(cnt[i][j - 1], err[i][j - 1], i, j)) { cnt[i][j] = cnt[i][j - 1]; err[i][j] = err[i][j - 1]; how[i][j] = 2; }
    const d = i && j ? Math.abs(A[i - 1] - B[j - 1]) : Infinity;
    if (d <= tol && better(cnt[i - 1][j - 1] + 1, err[i - 1][j - 1] + d, i, j)) { cnt[i][j] = cnt[i - 1][j - 1] + 1; err[i][j] = err[i - 1][j - 1] + d; how[i][j] = 3; }
  }
  const out = []; let i = n, j = m;
  while (i || j) { const h = how[i][j]; if (h === 3) { out.push([i - 1, j - 1]); i--; j--; } else if (h === 1) i--; else j--; }
  return out.reverse();
}
// the pairing used by compare() and errors.mjs: of = true note index -> its written note; left = written notes paired to
// no true note and to no bass pick, inside 0.1 s before the first true note .. 0.1 s after the last (the added ones)
export function pairNotes(want, got, bass = []) {
  const W = want.map((w, i) => [w, i]).sort((a, b) => a[0].t - b[0].t), G = got.map((g, j) => [g, j]).sort((a, b) => a[0].t - b[0].t);
  const P = pairs(W.map(([w]) => w.t), G.map(([g]) => g.t)), of = new Map(P.map(([i, j]) => [W[i][1], G[j][0]]));
  const used = new Set(P.map(([, j]) => j)), rest = G.filter((_, j) => !used.has(j)), Bs = [...bass].sort((a, b) => a - b);
  const onBass = new Set(pairs(Bs, rest.map(([g]) => g.t)).map(([, j]) => j));
  const lo = W.length ? W[0][0].t - 0.1 : 0, hi = W.length ? W[W.length - 1][0].t + 0.1 : 0;
  return { of, left: rest.filter(([g], j) => !onBass.has(j) && g.t >= lo && g.t <= hi).map(([g]) => g) };
}
// The strict score (lead thinker, 2026-12-01, "real-exam.md"): for a part whose truth is complete, right / (true notes +
// added notes), and per 100 true notes: named as the note before (a wrong name equal to the true note before it, the
// owner's first fault), added, missed, written twice (an added note within 60 ms of a paired note with the same name),
// octave, other name; right also at 30 ms. A true note marked "open": true in the key (the readers could not agree)
// counts neither way: a written note paired with it is not scored and not added, and an open note not written is not
// missed; their number is in c.open.
export function compare(want, got, { added = false, bass = [] } = {}) {
  const c = { notes: 0, right: 0, octave: 0, other: 0, missed: 0, added: 0, rightAnyKey: 0, shift: 0, prevName: 0, twice: 0, right30: 0, open: 0 };
  const { of, left } = pairNotes(want, got, bass);
  const order = want.map((w, i) => i).sort((a, b) => want[a].t - want[b].t), before = new Map(order.map((i, k) => [i, k ? want[order[k - 1]] : null]));
  for (let s = 0; Math.abs(s) <= 6; s = s > 0 ? -s : 1 - s) {             // 0, 1, -1, 2, -2 ... 6, -6
    const r = want.filter((w, i) => !w.open && of.has(i) && Math.abs(of.get(i).midi + s - w.midi) <= 0.3).length;
    if (r > c.rightAnyKey) { c.rightAnyKey = r; c.shift = s; }
  }
  want.forEach((w, i) => {
    if (w.open) { c.open++; return; }
    c.notes++;
    if (!of.has(i)) { c.missed++; return; }
    const g = of.get(i), d = Math.abs(g.midi - w.midi), b = before.get(i);
    if (d <= 0.3) { c.right++; if (Math.abs(g.t - w.t) <= 0.03) c.right30++; }
    else { if (Math.abs(d - 12) <= 0.3) c.octave++; else c.other++; if (b && Math.abs(g.midi - b.midi) <= 0.3) c.prevName++; }
  });
  if (added && want.length) {
    c.added = left.length;
    const paired = [...of.values()];
    c.twice = left.filter((g) => paired.some((p) => Math.abs(p.t - g.t) < 0.06 && Math.abs(p.midi - g.midi) <= 0.3)).length;
  }
  return c;
}
// one line of the card for a part (kind) from its totals
export function card(kind, c) {
  const p = (v) => (100 * v / c.notes).toFixed(1) + '%', h = (v) => (100 * v / c.notes).toFixed(1);
  return `${kind.padEnd(6)} ${String(c.recs).padStart(3)} recordings ${String(c.notes).padStart(5)} notes | RIGHT ${p(c.right)} | any key ${p(c.rightAnyKey)} | octave off ${p(c.octave)} | other note ${p(c.other)} | missed ${p(c.missed)}` +
    (kind === 'made' || kind === 'n-made' ? ` | added ${c.added} (${p(c.added)})` + (c.tuned ? ` | tuning read right ${c.tuning}/${c.tuned}${c.nokey ? ` (${c.nokey} with no key left out)` : ''}` : '') + ` | in another key: ${c.otherKey} recordings` : '') + (c.errors ? ` | FAILED to analyse ${c.errors}` : '') +
    (c.complete ? `\n${''.padEnd(6)} STRICT ${(100 * c.right / (c.notes + c.added)).toFixed(1)}% (right / (true + added)) | per 100 true notes: named as the note before ${h(c.prevName)}, added ${h(c.added)}, missed ${h(c.missed)}, written twice ${h(c.twice)}, octave ${h(c.octave)}, other ${h(c.other)} | right at 30 ms ${p(c.right30)} | open ${c.open} (${(100 * c.open / (c.notes + c.open)).toFixed(1)}%)`
      : `\n${''.padEnd(6)} strict: not scored (the truth leaves notes out)`);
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

// every exam item of a half (also used by saved.mjs, the "as saved" column)
export function examItems(dir, which = 'dev') {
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
  // NOISY (2026-12-12, upload orders item 4): degraded copies of dev recordings (make_exam.py degraded): parts n-real and
  // n-made, dev only; each item says its damage in `degr` (echo, opus16, limiter, hiss)
  const noisy = path.join(dir, 'noisy', 'noisy.json');
  if (fs.existsSync(noisy)) for (const m of JSON.parse(fs.readFileSync(noisy))) items.push({ ...m, audio: path.join(dir, 'noisy', m.audio), offset: null });
  return items.filter((x) => which === 'all' || x.set === which);
}
// MAQAM_EXAM (2026-12-11, the upload critic F5: the "likely maqam" was wrong on all 11 dev recordings of حب من تحب and
// nothing measured it): the truth's maqam as { fam, tonic } when the item names one (a family, and a tonic when it says
// one: "Nahawand on Sol", "Ajam on دو", "Hijaz حجاز", "دولاب بياتي"); null for an exercise with no maqam in its name
const FAM_WORDS = { Bayati: /bayati|بيات/i, Rast: /rast|راست/i, Hijaz: /hijaz|حجاز/i, Saba: /saba|صبا/i, Nahawand: /nahawand|نهاوند/i, Kurd: /kurd|كرد/i, Ajam: /ajam|عجم/i, Sikah: /sikah|سيكاه/i };
const TONIC_WORDS = [['do', /^(do|دو)$/i], ['re', /^(re|ري)$/i], ['mi', /^(mi|مي)$/i], ['fa', /^(fa|فا)$/i], ['sol', /^(sol|صول)$/i], ['la', /^(la|لا)$/i], ['si', /^(si|سي)$/i]];
export function maqamOf(label) {
  const fam = Object.keys(FAM_WORDS).find((f) => FAM_WORDS[f].test(label || '')); if (!fam) return null;
  const on = /\bon\s+(\S+)\s*$/i.exec(label || ''), t = on ? TONIC_WORDS.find(([, re]) => re.test(on[1].replace('♭', ''))) : null;
  return { fam, tonic: t ? t[0] : null };
}
// the written maqam ("Nahawand on sol") against the truth: right when the family matches, and the tonic where the truth has one
export function maqamRight(written, truth) {
  const w = maqamOf(written), t = maqamOf(truth); if (!t) return null; if (!w) return false;
  return w.fam === t.fam && (!t.tonic || w.tonic === t.tonic);
}

async function main() {
  const args = process.argv.slice(2), flag = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
  const dir = args[0], which = ['dev', 'sealed', 'all'].includes(args[1]) ? args[1] : 'dev', jobs = +flag('jobs', 2);
  const use = examItems(dir, which);
  const result = await analyseAll(dir, use.map((x) => x.audio), jobs);
  const T = {}, add = (kind, f, n = 1) => { (T[kind] ||= { notes: 0, right: 0, octave: 0, other: 0, missed: 0, added: 0, recs: 0, tuning: 0, tuned: 0, errors: 0, rightAnyKey: 0, otherKey: 0, nokey: 0, prevName: 0, twice: 0, right30: 0, open: 0, complete: 0 }); T[kind][f] = (T[kind][f] || 0) + n; };
  const worst = [], D = {};
  for (const x of use) {
    const r = result(x.audio); add(x.kind, 'recs'); if (r.error) { console.log(`FAILED ${x.id}: ${r.why}`); add(x.kind, 'errors'); add(x.kind, 'notes', x.notes.length); add(x.kind, 'missed', x.notes.length); continue; }
    const got = r.notes.filter((n) => n[1]).map((n) => ({ t: r.start + n[0], midi: r.midi[n[1]] })), want = x.notes.map((n) => ({ t: n.t, midi: n.midi ?? r.midi[n.key], open: !!n.open }));
    let c = compare(want, got, { added: x.kind === 'made' || !!x.complete, bass: x.bass || [] });
    // a recording in no maqam (made.json "nokey": the chromatic drill) has no key to read: it is scored in its best key
    // (every column, so they add up: 2026-11-30 fix, the first version moved only RIGHT and counted its notes twice)
    // and left out of "tuning read right" (gate, 2026-11-30)
    if (x.nokey) { const s = c.shift; c = { ...compare(want, got.map((g) => ({ ...g, midi: g.midi + s })), { added: true, bass: x.bass || [] }), shift: s }; add(x.kind, 'nokey'); }
    for (const f of ['notes', 'right', 'octave', 'other', 'missed', 'added', 'rightAnyKey', 'prevName', 'twice', 'right30', 'open']) add(x.kind, f, c[f]);
    if (x.kind === 'made' || x.complete) T[x.kind].complete = 1;          // strict only where every played note is in the key
    if (c.shift) add(x.kind, 'otherKey');
    if (x.kind === 'made' && !x.nokey) { add('made', 'tuned'); if (Math.abs(r.offset - x.offset) <= 0.15) add('made', 'tuning'); }
    if (r.oud && r.oud.notOud) { add(x.kind, 'refused'); console.log(`REFUSED as not oud (UP_NOT_OUD): ${x.id} ${JSON.stringify(r.oud)}`); }
    const mq = maqamRight(r.maqam, x.maqam); if (mq != null) { add(x.kind, 'mqN'); if (mq) add(x.kind, 'mqRight'); if (mq || (r.maqamOr && maqamRight(`${r.maqamOr.family} on ${r.maqamOr.tonic}`, x.maqam))) add(x.kind, 'mqNamed'); }
    worst.push([c.right / want.length, x.id, `${c.right}/${want.length}`, r.maqam, r.offset]);
    if (x.degr) { const k = `${x.kind} ${x.degr}`; (D[k] ||= { right: 0, notes: 0, added: 0 }); D[k].right += c.right; D[k].notes += c.notes; D[k].added += c.added; }
  }
  console.log(`\nEXAM (${which}) ${flag('label', '')}  analyzer ${analyzerHash()}`);
  for (const [kind, c] of Object.entries(T)) console.log(card(kind, c) + (c.mqN ? `\n${''.padEnd(6)} maqam right ${c.mqRight || 0}/${c.mqN}, named (first or "or" name) ${c.mqNamed || 0}/${c.mqN} (recordings whose truth names a maqam)` : '') + `\n${''.padEnd(6)} refused as not oud: ${c.refused || 0} of ${c.recs} (must be 0)`);
  if (Object.keys(D).length) console.log('noisy copies, RIGHT per damage: ' + Object.entries(D).map(([k, d]) => `${k} ${d.right}/${d.notes}${k.startsWith('n-made') ? ` +${d.added}` : ''}`).join(' | '));
  if (flag('trem', '')) console.log((await import('./trem.mjs')).tremCard(flag('trem', ''), which === 'sealed' ? 'sealed' : 'dev'));   // TREM_EXAM_PRINT
  worst.sort((a, b) => a[0] - b[0]); console.log('lowest:', worst.slice(0, 8).map((w) => `${w[1]} ${w[2]} (${w[3]}, ${w[4]})`).join(' ; '));
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
