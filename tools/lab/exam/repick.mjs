// REPICK in the lab (2026-12-18, Builder 1): the re-pick step (js/repick.js) applied to a CACHED reading, so a rule can be
// tried on the exam without reading every recording again. This is exactly what the reader does with REPICK.ON: the step
// runs last (completeAnalysis), on the finished reading and the reader's own 22050 Hz sound, and changes nothing else.
// usage: node tools/lab/exam/repick.mjs <exam dir> [--hash b26e897118] [--rule '{"MARGIN":4}'] [--cands <dir>] [--only made|real|hard] [--why]
//   [--dump file.json] [--recall --rules '[{...},{...}]']
//   made / real: the open exam's DEV half only (never the sealed half); hard: <exam dir>/hard (the hard card's items with notes
//   or strokes). Prints, before -> after: RIGHT and ADDED (made), RIGHT (real), right / extra / missed (hard notes), strokes
//   right / extra / on a drum hit (hard strokes, اعبر على جفوني), and how many re-picks were written.
//   --why: every written re-pick against the truth (the nearest true note: same pitch or not, already written or not).
//   --dump: every candidate the rule keeps, labelled, with its measures. --recall: written same-pitch repeats taken out of the
//   made recordings' readings; how many each rule finds again.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { execFileSync } from 'node:child_process';
import { examItems, resultFile, compare, pairs } from './score.mjs';
import { REPICK, REPICK2, BURSTS, fastBursts, repickCandidates, keepRepicks, addRepicks, nameCandidates, judgeRepicks } from '../../../js/repick.js';
import { _debug } from '../../../js/upload-analyze.js';
import { NOTES } from '../../../js/notes.js';

const args = process.argv.slice(2), flag = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const dir = args[0], hash = flag('hash', 'b26e897118'), only = flag('only', ''), why = args.includes('--why');
const K = { ...REPICK, ON: true, ...JSON.parse(flag('rule', '{}')) };
// --v2: REPICK v2, the namer as a gate (K2 knobs by --rule2); --alt <repo>: where the exam's cached readings were made from
// (the cache key holds the recording's path); --loose '{...}': the candidates named (a superset of every rule tried)
const V2 = args.includes('--v2'), K2 = { ...REPICK2, ...JSON.parse(flag('rule2', '{}')) }, ALT = flag('alt', ''), REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
const LOOSE = { ...K, ...JSON.parse(flag('loose', '{"RISE":3,"MARGIN":3,"TREBLE":4,"FLOOR":12,"AFTER":0.05,"UP":1}')) };
const rf2 = (d, a) => { const f = resultFile(d, a, hash); return fs.existsSync(f) || !ALT ? f : resultFile(d, a.replace(REPO, ALT), hash); };
const SRC = fs.readFileSync(new URL('../../../js/repick.js', import.meta.url), 'utf8');
// candidates are keyed by the measuring part of js/repick.js only (up to keepRepicks), the names by the namer's part
const code = flag('code', crypto.createHash('sha1').update(SRC.slice(0, SRC.indexOf('export function keepRepicks'))).digest('hex').slice(0, 8));
const ncode = crypto.createHash('sha1').update(SRC.slice(SRC.indexOf('// ---- REPICK v2'))).digest('hex').slice(0, 8);
const cdir = path.join(flag('cands', path.join(dir, 'cache', 'repick')), code); fs.mkdirSync(cdir, { recursive: true });
const decode = (f) => { const b = execFileSync('ffmpeg', ['-v', 'error', '-nostdin', '-i', f, '-vn', '-ac', '1', '-ar', '22050', '-f', 'f32le', '-'], { maxBuffer: 1 << 30 }); return new Float32Array(b.buffer, b.byteOffset, b.length / 4); };
function cands(audio, r) {   // the measures of every candidate, cached per recording and per version of js/repick.js
  const f = path.join(cdir, path.basename(resultFile('', audio, hash)));
  if (fs.existsSync(f)) return JSON.parse(fs.readFileSync(f));
  const C = repickCandidates(decode(audio), r, NOTES); fs.writeFileSync(f, JSON.stringify(C)); return C;
}
function named(audio, r, C) {   // v2: the namer's verdict on every candidate the LOOSE rule passes, cached per namer version
  const nd = path.join(cdir, 'names-' + ncode); fs.mkdirSync(nd, { recursive: true });
  const f = path.join(nd, path.basename(resultFile('', audio, hash)) + '-' + crypto.createHash('sha1').update(JSON.stringify(LOOSE)).digest('hex').slice(0, 6));
  if (fs.existsSync(f)) return JSON.parse(fs.readFileSync(f));
  const N = nameCandidates(decode(audio), r, keepRepicks(C, LOOSE).map((c) => ({ ...c })), NOTES, _debug.rfft); fs.writeFileSync(f, JSON.stringify(N)); return N;
}
const unnamedAt = {};
function choose(audio, r, C, id) {   // the kept candidates under the rule (v1) or the rule + the namer (v2)
  if (!V2) return keepRepicks(C, K);
  const j = judgeRepicks(named(audio, r, C), K, K2, NOTES, r.offset || 0); unnamedAt[id] = j.unnamed.map((c) => c.t); return j.kept;
}
const after = (r, C, audio, id) => addRepicks({ ...r, notes: r.notes.map((n) => n.slice()), levels: r.levels && r.levels.slice(), witnesses: r.witnesses && r.witnesses.slice() }, choose(audio, r, C, id));
const gotOf = (r) => r.notes.filter((n) => n[1]).map((n) => ({ t: r.start + n[0], midi: r.midi[n[1]] }));
const out = [`REPICK lab  reader cache ${hash}  candidates ${code}  namer ${ncode}  rule ${JSON.stringify(K)}` + (V2 ? `  v2 ${JSON.stringify(K2)}` : '  (v1)')];
// --why: where a written re-pick lands against the truth: the nearest true note (ms, same pitch or not) and whether the reading already has a note on it
const near = (W, t, m, G) => { const w = W.reduce((b, u) => (Math.abs(u.t - t) < Math.abs(b.t - t) ? u : b), W[0]); const d = Math.round(1000 * (w.t - t));
  const taken = G.some((g) => Math.abs(g.t - w.t) <= 0.06 && Math.abs(g.midi - w.midi) <= 0.3);
  return Math.abs(d) > 60 ? `no true note within 60 ms (nearest ${d} ms)` : `true note ${d} ms, ${Math.abs(w.midi - m) <= 0.3 ? 'same pitch' : 'OTHER pitch ' + w.midi + ' vs ' + m}${taken ? ', already written' : ', not written before'}`; };
const dump = flag('dump', ''), D = [];
// --dump <file>: every candidate the base rule keeps, labelled: true when a truth note (same pitch; any stroke on اعبر) lies
// within 50 ms and no note of the reading does
function label(set, C, r, truth) {
  const G = gotOf(r);
  for (const c of keepRepicks(C, { ...K, MIN_RUN: 1 })) {
    const m = r.midi[c.key], hit = truth.find((w) => Math.abs(w.t - c.t) <= 0.05 && (w.midi == null || Math.abs(w.midi - m) <= 0.3));
    const free = hit && !G.some((g) => Math.abs(g.t - hit.t) <= 0.05 && (hit.midi == null || Math.abs(g.midi - hit.midi) <= 0.3));
    const n = C.filter((d) => d.note === c.note && keepRepicks([d], { ...K, MIN_RUN: 1 }).length).length;
    D.push({ set, ...c, inNote: n, near: truth.length && truth[0].midi != null ? near(truth, c.t, m, G) : '', label: free ? 'true' : (truth.drum && truth.drum.some((u) => Math.abs(u - c.t) <= 0.05) ? 'drum' : 'false') });
  }
}
const T = {}, add = (k, f, v) => { (T[k] ||= {})[f] = (T[k][f] || 0) + v; };

if (!only || only === 'made' || only === 'real') {
  for (const x of examItems(dir, 'dev').filter((x) => (x.kind === 'made' || x.kind === 'real') && (!only || x.kind === only))) {
    const rf = rf2(dir, x.audio); if (!fs.existsSync(rf)) { out.push(`no cached reading: ${x.id}`); continue; }
    const r = JSON.parse(fs.readFileSync(rf)), C = cands(x.audio, r), r2 = after(r, C, x.audio, x.id);
    const want = x.notes.map((n) => ({ t: n.t, midi: n.midi ?? r.midi[n.key], open: !!n.open })), opt = { added: x.kind === 'made', bass: x.bass || [] };
    const a = compare(want, gotOf(r), opt), b = compare(want, gotOf({ ...r2, midi: r.midi }), opt);
    add(x.kind, 'recs', 1); add(x.kind, 'notes', a.notes); add(x.kind, 'r0', a.right); add(x.kind, 'r1', b.right); add(x.kind, 'a0', a.added); add(x.kind, 'a1', b.added); add(x.kind, 'w', r2.repickAt.length); add(x.kind, 'sec', want[want.length - 1].t - want[0].t);
    if (dump) label(x.kind, C, r, want);
    if (why) for (const q of r2.repickAt) out.push(`  ${x.id} ${q.join(' ')} | ${near(want, r.start + q[0], r.midi[q[1]], gotOf(r))}`);
  }
  for (const k of ['made', 'real']) if (T[k]) { const c = T[k]; out.push(`${k.padEnd(5)} ${c.recs} recordings ${c.notes} notes | RIGHT ${c.r0} -> ${c.r1}` + (k === 'made' ? ` | ADDED ${c.a0} -> ${c.a1}` : '') + ` | re-picks written ${c.w} (${(c.w / c.sec).toFixed(3)} a second)`); }
}
if (!only || only === 'hard') {
  const H = path.join(dir, 'hard');
  for (const x of JSON.parse(fs.readFileSync(path.join(H, 'hard.json')))) {
    if (!x.notes && !x.strokes) continue;
    const audio = path.join(H, 'audio', x.audio), rf = resultFile(H, audio, hash); if (!fs.existsSync(rf)) { out.push(`no cached reading: ${x.id}`); continue; }
    const r = JSON.parse(fs.readFileSync(rf)), C = cands(audio, r), r2 = after(r, C, audio, x.id), g0 = gotOf(r), g1 = gotOf({ ...r2, midi: r.midi });
    if (dump) { const tr = x.notes ? x.notes.map((n) => ({ t: n.t, midi: n.midi })) : x.strokes.map((t) => ({ t, midi: null })); if (x.unsure) tr.drum = x.unsure; label(x.id, C, r, tr); }
    if (x.notes) {
      const want = x.notes.map((n) => ({ t: n.t, midi: n.midi, open: !!n.open })), a = compare(want, g0, { added: true }), b = compare(want, g1, { added: true });
      if (why) for (const q of r2.repickAt) out.push(`  ${x.id} ${q.join(' ')} | ${near(want, r.start + q[0], r.midi[q[1]], g0)}`);
      out.push(`${x.id.padEnd(12)} right ${a.right} -> ${b.right} of ${a.notes} | extra ${a.added} -> ${b.added} | missed ${a.missed} -> ${b.missed} | re-picks written ${r2.repickAt.length}`);
      add('hard', 'r0', a.right); add('hard', 'r1', b.right); add('hard', 'a0', a.added); add('hard', 'a1', b.added);
    } else {
      const W = [...x.strokes].sort((p, q) => p - q), lo = W[0] - 0.1, hi = W[W.length - 1] + 0.1;
      const sc = (G) => { G = G.map((g) => g.t).sort((p, q) => p - q); const P = pairs(W, G, 0.05), used = new Set(P.map(([, j]) => j)), rest = G.filter((_, j) => !used.has(j));
        const onDrum = rest.filter((t) => x.unsure.some((u) => Math.abs(u - t) <= 0.05)).length; return { right: P.length, extra: rest.filter((t) => t >= lo && t <= hi).length - onDrum, onDrum }; };
      const a = sc(g0), b = sc(g1);
      out.push(`${x.id.padEnd(12)} strokes right ${a.right} -> ${b.right} of ${W.length} known | extra ${a.extra} -> ${b.extra} (the known strokes are a lower bound) | on a drum hit ${a.onDrum} -> ${b.onDrum} | re-picks written ${r2.repickAt.length}`);
      if (V2) out.push(`${''.padEnd(12)} there but not nameable: ${(unnamedAt[x.id] || []).length} at ${(unnamedAt[x.id] || []).map((t) => t.toFixed(2)).join(' ')}`);
    }
  }
  if (T.hard) out.push(`hard notes right ${T.hard.r0} -> ${T.hard.r1} | extra ${T.hard.a0} -> ${T.hard.a1}`);
}
if (args.includes('--recall')) {   // the control: written same-pitch repeats taken out of the reading; how many does the rule find again?
  const rules = JSON.parse(flag('rules', '[{}]')), R = rules.map(() => 0); let gone = 0;
  for (const x of examItems(dir, 'dev').filter((x) => x.kind === 'made')) {
    const rf = resultFile(dir, x.audio, hash); if (!fs.existsSync(rf)) continue;
    const r = JSON.parse(fs.readFileSync(rf)), want = x.notes.map((n) => ({ t: n.t, midi: n.midi })).sort((p, q) => p.t - q.t), G = gotOf(r);
    const drop = new Set(), T2 = [];
    r.notes.forEach((n, i) => {
      if (!n[1] || i === 0 || drop.has(i - 1)) return; const p = r.notes[i - 1], t = r.start + n[0];
      if (!p[1] || Math.abs(r.midi[p[1]] - r.midi[n[1]]) > 0.3 || n[0] - p[0] > 0.6 || p[3] === 'g') return;
      const w = want.find((u) => Math.abs(u.t - t) <= 0.04 && Math.abs(u.midi - r.midi[n[1]]) <= 0.3); if (!w) return;
      drop.add(i); T2.push(t);
    });
    if (!T2.length) continue; gone += T2.length;
    const y = decode(x.audio), r2 = { ...r, notes: r.notes.filter((_, i) => !drop.has(i)) }, C0 = repickCandidates(y, r2, NOTES);
    const C = V2 ? nameCandidates(y, r2, keepRepicks(C0, LOOSE).map((c) => ({ ...c })), NOTES, _debug.rfft) : C0;   // v2: the namer on the loose set
    rules.forEach((u, k) => { const kept = V2 ? judgeRepicks(C, { ...K, ...u }, K2, NOTES, r.offset || 0).kept : keepRepicks(C, { ...K, ...u }); R[k] += T2.filter((t) => kept.some((c) => Math.abs(c.t - t) <= 0.04)).length; });
  }
  rules.forEach((u, k) => out.push(`recall ${JSON.stringify(u)}: ${R[k]} of ${gone} same-pitch repeats found again (${(100 * R[k] / Math.max(1, gone)).toFixed(0)} %)`));
}
if (args.includes('--bursts')) {   // BURSTS: fast picking found by Astra's attack measure, each attack named or "there, not named"
  const bcode = crypto.createHash('sha1').update(SRC.slice(SRC.indexOf('// ---- BURSTS'))).digest('hex').slice(0, 8), KB = { ...BURSTS, ...JSON.parse(flag('burst', '{}')) };
  const bd = path.join(cdir, '..', 'bursts-' + bcode); fs.mkdirSync(bd, { recursive: true });
  const bursts = (audio, r) => { const f = path.join(bd, path.basename(resultFile('', audio, hash)) + '-' + crypto.createHash('sha1').update(JSON.stringify(KB)).digest('hex').slice(0, 6));
    if (fs.existsSync(f)) return JSON.parse(fs.readFileSync(f)); const B = fastBursts(decode(audio), r, NOTES, _debug.rfft, KB); fs.writeFileSync(f, JSON.stringify(B)); return B; };
  const plus = (r, B) => { const G = gotOf(r); for (const b of B) for (const q of b.strokes) if (!q.written && q.key && !G.some((g) => Math.abs(g.t - (r.start + q.t)) <= 0.06)) G.push({ t: r.start + q.t, midi: r.midi[q.key] ?? NOTES[q.key].midi }); return G.sort((a, b) => a.t - b.t); };
  const S = {}, sum = (k, f, v) => { (S[k] ||= {})[f] = (S[k][f] || 0) + v; };
  out.push(`BURSTS ${bcode} ${JSON.stringify(KB)}`);
  for (const x of examItems(dir, 'dev').filter((x) => (x.kind === 'made' || x.kind === 'real') && (!only || only === 'bursts' || x.kind === only))) {
    const rf = rf2(dir, x.audio); if (!fs.existsSync(rf)) continue;
    const r = JSON.parse(fs.readFileSync(rf)), B = bursts(x.audio, r), want = x.notes.map((n) => ({ t: n.t, midi: n.midi ?? r.midi[n.key], open: !!n.open })), opt = { added: x.kind === 'made', bass: x.bass || [] };
    const a = compare(want, gotOf(r), opt), b = compare(want, plus(r, B), opt);
    sum(x.kind, 'r0', a.right); sum(x.kind, 'r1', b.right); sum(x.kind, 'a0', a.added || 0); sum(x.kind, 'a1', b.added || 0); sum(x.kind, 'n', a.notes); sum(x.kind, 'bursts', B.length);
    sum(x.kind, 'named', B.reduce((s, q) => s + q.strokes.filter((z) => !z.written && z.key).length, 0)); sum(x.kind, 'unnamed', B.reduce((s, q) => s + q.strokes.filter((z) => !z.written && !z.key).length, 0));
  }
  for (const [k, c] of Object.entries(S)) out.push(`${k.padEnd(5)} ${c.n} notes | RIGHT ${c.r0} -> ${c.r1}` + (k === 'made' ? ` | ADDED ${c.a0} -> ${c.a1}` : '') + ` | bursts ${c.bursts}, attacks named and new ${c.named}, there not named ${c.unnamed}`);
  if (!only || only === 'hard' || only === 'bursts') {
    const H = path.join(dir, 'hard');
    for (const x of JSON.parse(fs.readFileSync(path.join(H, 'hard.json')))) {
      if (!x.strokes && !x.notes) continue; if (flag('item', '') && !x.id.includes(flag('item', ''))) continue;
      const audio = path.join(H, 'audio', x.audio), rf = resultFile(H, audio, hash); if (!fs.existsSync(rf)) continue;
      const r = JSON.parse(fs.readFileSync(rf)), B = bursts(audio, r);
      if (x.notes) { const want = x.notes.map((n) => ({ t: n.t, midi: n.midi })), a = compare(want, gotOf(r), { added: true }), b = compare(want, plus(r, B), { added: true });
        out.push(`${x.id.padEnd(12)} right ${a.right} -> ${b.right} of ${a.notes} | extra ${a.added} -> ${b.added} | bursts ${B.length}`); continue; }
      const W = [...x.strokes].sort((p, q) => p - q), lo = W[0] - 0.1, hi = W[W.length - 1] + 0.1;
      const sc = (G) => { G = G.map((g) => g.t).sort((p, q) => p - q); const P = pairs(W, G, 0.05), used = new Set(P.map(([, j]) => j)), rest = G.filter((_, j) => !used.has(j));
        const onDrum = rest.filter((t) => x.unsure.some((u) => Math.abs(u - t) <= 0.05)).length; return { right: P.length, extra: rest.filter((t) => t >= lo && t <= hi).length - onDrum, onDrum }; };
      const a = sc(gotOf(r)), b = sc(plus(r, B)); let un = 0;
      out.push(`${x.id.padEnd(12)} strokes right ${a.right} -> ${b.right} of ${W.length} known | extra ${a.extra} -> ${b.extra} | on a drum hit ${a.onDrum} -> ${b.onDrum} | bursts ${B.length}`);
      for (const q of B) { const u = q.strokes.filter((z) => !z.written && !z.key); un += u.length;
        out.push(`   ${(r.start + q.t0).toFixed(2)}-${(r.start + q.t1).toFixed(2)} s  ${q.count} attacks at ${q.rate}/s: ` + q.strokes.map((z) => z.written ? z.key : z.key ? '+' + z.key : '?').join(' ') + (u.length ? `  | not named at ${u.map((z) => (r.start + z.t).toFixed(2)).join(' ')}` : '')); }
      out.push(`   there, not named: ${un} attacks`);
    }
  }
}
console.log(out.join('\n'));
if (dump) fs.writeFileSync(dump, JSON.stringify(D));
