// Where does the analyzer lose fast strokes, and where does it add notes? (gate, 2026-11-30: strokes, not names, are the
// larger loss: twins missed 10.8%, added 21%, wrong name 7.6%; tremolo tests find 120 of 144 loud and 27 of 144 soft strokes.)
// For each true stroke it follows the analyzer's own stages, in its order (js/upload-analyze.js, nothing changed there):
//   each onset detector (complex 46 ms, flux 93 ms, treble 23 ms windows): a local maximum of its envelope (+-3 frames),
//   over its threshold (the mean of 17 frames before and 5 after, plus delta), kept by the 6-frame wait, kept by the 35 ms
//   gap inside the detector; then fired = any of those within 30 ms of the stroke; the 2-of-3 rule (noteStarts: events of
//   at least two detectors within 30 ms); the 35 ms merge of those picks; named with an app key (droppedAt); written.
// From the 2-of-3 rule on, picks are matched to strokes one to one, nearest first, within --tol (60 ms twins, 25 ms tremolo).
// For every written note with no true stroke: which detectors fired within 30 ms, time since the last true stroke, sure
// or unsure, and its level (0-50 ms after) against the last true stroke's.
// usage:
//   node strokes_print.mjs trace <audio> <trace.json>       one analysis (heavy: run under tools/lab/machine_lock.sh heavy)
//   node strokes_print.mjs detectors <audio> <t1,t2,...>     envelopes only (light): which detectors have a peak within
//     30 ms of each time, as JSON {t: "complex+flux"}; used by repeats_origin.py for pairs of written notes under 50 ms
//   node strokes_print.mjs table <out.md> --traces <dir> --trem <dir with <name>.wav/.json strokes> --twins <twins dir> <rec ...>
//     (reads <traces>/<name>.trace.json for each tremolo file and <traces>/<rec>.trace.json with <twins>/<rec>/truth.json;
//     the traces live apart because the test files are another builder's, read only)
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { envelopes, peaks, noteStarts, median, _debug } from '../../../js/upload-analyze.js';
import { analyzeRecording } from '../analyze_recording.mjs';

const { DETECTORS, FPS } = _debug, NAMES = { complex: 'complex', flux: 'flux', hf: 'treble' };
const pct = (a, q) => { const s = [...a].sort((x, y) => x - y), i = (s.length - 1) * q, lo = Math.floor(i); return s[lo] + (s[Math.min(lo + 1, s.length - 1)] - s[lo]) * (i - lo); };

// ---- trace: the stages of one recording
function stages(env, t1) {
  const det = {};
  for (const [k, d, lat] of DETECTORS) {
    const e = env[k], p = pct(e, 0.99) + 1e-9, x = Float64Array.from(e, (v) => v / p), N = x.length, delta = Math.fround(d);
    const max = (a, b) => { let m = -Infinity; for (let i = a; i < b; i++) if (x[i] > m) m = x[i]; return m; };
    const mean = (a, b) => { let s = 0; for (let i = a; i < b; i++) s += x[i]; return s / (b - a); };
    const lm = [], over = [];      // as peakPick (3, 3, 17, 5, delta, 6): local maxima, and those over the threshold
    for (let n = 0; n < N; n++) {
      if (x[n] !== max(Math.max(0, n - 3), Math.min(n + 3, N))) continue;
      lm.push(n); if (x[n] >= mean(Math.max(0, n - 17), Math.min(n + 5, N)) + delta) over.push(n);
    }
    const kept = peaks(e, d), T = (L) => L.map((i) => i / FPS - lat).filter((t) => t >= 0 && t <= t1);
    const mono = []; for (const t of T(kept)) if (!mono.length || t - mono[mono.length - 1] >= 0.035) mono.push(t);   // as noteStarts' mono
    det[k] = { localMax: T(lm), over: T(over), kept: T(kept), mono };
  }
  // the 2-of-3 rule, as noteStarts, keeping every event group (also those of one detector)
  const all = []; DETECTORS.forEach(([k], i) => det[k].mono.forEach((t) => all.push([t, i]))); all.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const used = new Array(all.length).fill(false), groups = [];
  for (let a = 0; a < all.length; a++) {
    if (used[a]) continue;
    const [t] = all[a], cl = [all[a]]; used[a] = true;
    for (let b = a + 1; b < all.length; b++) { if (all[b][0] - t > 0.03) break; if (!used[b] && !cl.some((c) => c[1] === all[b][1])) { cl.push(all[b]); used[b] = true; } }
    const ds = [...new Set(cl.map((c) => c[1]))], p = cl.filter((c) => c[1] === 0).map((c) => c[0]);
    groups.push({ t: p.length ? p[0] : median(cl.map((c) => c[0])), dets: ds.map((i) => DETECTORS[i][0]) });
  }
  const two = groups.filter((g) => g.dets.length >= 2).map((g) => g.t).sort((a, b) => a - b);
  const merged = []; for (const t of two) if (!merged.length || t - merged[merged.length - 1] >= 0.035) merged.push(t);
  return { det, groups, two, merged };
}
function trace(file, out) {
  const b = execFileSync('ffmpeg', ['-v', 'error', '-nostdin', '-i', file, '-vn', '-ac', '1', '-ar', '22050', '-f', 'f32le', '-'], { maxBuffer: 1 << 30 });
  const y = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  const { env } = envelopes(y), t1 = y.length / 22050, S = stages(env, t1), ts = noteStarts(env, 0, t1);
  const same = ts.length === S.merged.length && ts.every((t, i) => Math.abs(t - S.merged[i]) < 1e-9);
  if (!same) throw new Error(`the stage copy differs from noteStarts (${ts.length} against ${S.merged.length} picks)`);
  const r = analyzeRecording(file, () => {});
  const lvl = []; for (let i = 0; i + 220 <= y.length; i += 220) { let s = 0; for (let j = i; j < i + 220; j++) s += y[j] * y[j]; lvl.push(+(10 * Math.log10(s / 220 + 1e-12)).toFixed(2)); }
  fs.writeFileSync(out, JSON.stringify({ file, ...S, picks: ts.length, result: { notes: r.notes, start: r.start, droppedAt: r.droppedAt, picks: r.picks }, lvl10ms: lvl }));
  console.log(path.basename(file), ts.length, 'picks,', r.notes.length, 'written; stage copy = noteStarts: yes');
}

// ---- table
function match(truth, cand, tol) {      // one to one, nearest first: index of the candidate matched to each true time, or -1
  const pairs = [];
  truth.forEach((t, i) => cand.forEach((c, j) => { const d = Math.abs(c - t); if (d <= tol) pairs.push([d, i, j]); }));
  pairs.sort((a, b) => a[0] - b[0]);
  const ti = new Array(truth.length).fill(-1), cj = new Array(cand.length).fill(false);
  for (const [, i, j] of pairs) if (ti[i] < 0 && !cj[j]) { ti[i] = j; cj[j] = true; }
  return ti;
}
const near = (L, t, w = 0.03) => L.some((x) => Math.abs(x - t) <= w);
const COLS = ['complex', 'flux', 'treble', '2 fired', '2-of-3 pick', '35 ms merge', 'named', 'written'];
function alive(tr, truth, tol) {
  const written = tr.result.notes.map((n) => tr.result.start + n[0]);
  const dropped = new Set(tr.result.droppedAt.map(([t]) => t)), named = tr.merged.filter((t) => !dropped.has(Math.round(t * 1000) / 1000));
  const fired = truth.map((t) => DETECTORS.map(([k]) => near(tr.det[k].mono, t)));
  const mT = match(truth, tr.two, tol), mM = match(truth, tr.merged, tol), mN = match(truth, named, tol), mW = match(truth, written, tol);
  const rows = truth.map((t, i) => [fired[i][0], fired[i][1], fired[i][2], fired[i].filter(Boolean).length >= 2, mT[i] >= 0, mM[i] >= 0, mN[i] >= 0, mW[i] >= 0]);
  // inside each detector: local maximum, over the threshold, kept by the wait, kept by the 35 ms gap (within 30 ms)
  const inside = DETECTORS.map(([k]) => ['localMax', 'over', 'kept', 'mono'].map((s) => truth.filter((t) => near(tr.det[k][s], t)).length));
  return { rows, written, inside, mW };
}
const sum = (rows, keep) => COLS.map((_, c) => rows.filter(keep).filter((r) => r[c]).length);
const line = (label, n, v) => `| ${label} | ${n} | ${v.join(' | ')} |`;
const head = (first) => [`| ${first} | true | ${COLS.join(' | ')} |`, `|${'---|'.repeat(COLS.length + 2)}`];
const gapClass = (g) => (g < 0.12 ? 'under 120 ms' : g < 0.25 ? '120-250 ms' : g < 0.5 ? '250-500 ms' : 'over 500 ms');
const sinceClass = (g) => (g == null ? 'no true note before' : g < 0.1 ? 'under 100 ms' : g < 0.25 ? '100-250 ms' : g < 0.5 ? '250-500 ms' : 'over 500 ms');

function table(out, args) {
  const o = []; let i = 0, trem = null, twins = null, traces = null; const recs = [];
  while (i < args.length) { const a = args[i++]; if (a === '--trem') trem = args[i++]; else if (a === '--twins') twins = args[i++]; else if (a === '--traces') traces = args[i++]; else recs.push(a); }
  o.push('# Where the analyzer loses and adds strokes', '', `Made by tools/lab/exam/strokes_print.mjs on ${new Date().toISOString().slice(0, 10)}. Columns: how many true strokes are still alive after each stage (detectors: a peak within 30 ms; from "2-of-3 pick" on, matched one to one, nearest first). Nothing in the analyzer changed.`, '');
  if (trem) {
    o.push('## 1. Tremolo test files (24 strokes, every second 6 dB softer; matched within 25 ms)', '', ...head('file / strokes'));
    const T = { loud: COLS.map(() => 0), soft: COLS.map(() => 0), nl: 0, ns: 0 }, IN = { loud: DETECTORS.map(() => [0, 0, 0, 0]), soft: DETECTORS.map(() => [0, 0, 0, 0]) };
    for (const f of fs.readdirSync(trem).filter((f) => f.endsWith('.wav')).sort()) {
      const base = path.join(trem, f.slice(0, -4)), st = JSON.parse(fs.readFileSync(base + '.json', 'utf8')).strokes, tr = JSON.parse(fs.readFileSync(path.join(traces, f.slice(0, -4) + '.trace.json'), 'utf8'));
      for (const kind of ['loud', 'soft']) {
        const S = st.filter((s) => s.soft === (kind === 'soft')), a = alive(tr, S.map((s) => s.t), 0.025), v = sum(a.rows, () => true);
        o.push(line(`${f.slice(0, -4)} ${kind}`, S.length, v)); v.forEach((x, c) => { T[kind][c] += x; }); T[kind === 'soft' ? 'ns' : 'nl'] += S.length;
        a.inside.forEach((d, k) => d.forEach((x, s) => { IN[kind][k][s] += x; }));
      }
    }
    o.push(line('**all loud**', T.nl, T.loud), line('**all soft**', T.ns, T.soft), '');
    o.push('Inside each detector (all twelve files): strokes with, within 30 ms, a local maximum / one over the threshold / one kept by the 6-frame wait / one kept by the 35 ms gap', '', '| detector | loud | soft |', '|---|---|---|');
    DETECTORS.forEach(([k], j) => o.push(`| ${NAMES[k]} | ${IN.loud[j].join(' / ')} | ${IN.soft[j].join(' / ')} |`));
    o.push('');
  }
  if (twins) {
    o.push('## 2. Twins (twin.wav against truth.json; matched within 60 ms)', '', ...head('recording / gap to the note before'));
    const G = {}, added = [], IN = DETECTORS.map(() => [0, 0, 0, 0]);
    for (const r of recs) {
      const dir = path.join(twins, r), truth = JSON.parse(fs.readFileSync(path.join(dir, 'truth.json'), 'utf8')).notes.map((n) => n.t).sort((a, b) => a - b);
      const tr = JSON.parse(fs.readFileSync(path.join(traces, r + '.trace.json'), 'utf8')), a = alive(tr, truth, 0.06);
      const gaps = truth.map((t, k) => (k ? t - truth[k - 1] : 9));
      const all = sum(a.rows, () => true); o.push(line(`${r} all`, truth.length, all));
      alive(tr, truth.filter((_, k) => gaps[k] < 0.12), 0.06).inside.forEach((d, k) => d.forEach((x, q) => { IN[k][q] += x; }));
      for (const g of ['under 120 ms', '120-250 ms', '250-500 ms', 'over 500 ms']) {
        const keep = (_, k) => gapClass(gaps[k]) === g, v = sum(a.rows.map((x, k) => [x, k]).filter(([x, k]) => keep(x, k)).map(([x]) => x), () => true), n = gaps.filter((x) => gapClass(x) === g).length;
        G[g] = G[g] || { n: 0, v: COLS.map(() => 0) }; G[g].n += n; v.forEach((x, c) => { G[g].v[c] += x; });
      }
      const hit = new Set(a.mW.filter((j) => j >= 0)), L = (t) => { const k = Math.round(t * 100); const w = tr.lvl10ms.slice(k, k + 5); return 10 * Math.log10(w.reduce((s, x) => s + 10 ** (x / 10), 0) / Math.max(1, w.length)); };
      tr.result.notes.forEach((n, j) => {
        if (hit.has(j)) return;
        const t = a.written[j], before = truth.filter((x) => x <= t + 1e-9), lt = before.length ? before[before.length - 1] : null;
        const after = truth.find((x) => x > t + 1e-9), k = after == null ? -1 : truth.indexOf(after), nextMissed = k >= 0 && a.mW[k] < 0;
        const dets = DETECTORS.filter(([k]) => near(tr.det[k].mono, t)).map(([k]) => NAMES[k]);
        added.push({ r, t, dets: dets.join('+') || 'none', since: sinceClass(lt == null ? null : t - lt), sure: n[3] === 'g' ? 'unsure' : 'sure', lv: lt == null ? null : L(t) - L(lt),
          next: after == null ? 'no true note after' : (after - t < 0.1 ? 'under 100 ms' : after - t < 0.25 ? '100-250 ms' : 'over 250 ms') + (nextMissed ? ', that note missed' : ''),
          lt: lt == null ? 'none' : truth.indexOf(lt) >= 0 && a.mW[truth.indexOf(lt)] < 0 ? 'missed' : 'written' });
      });
    }
    o.push(...Object.entries(G).map(([g, x]) => line(`**all, ${g}**`, x.n, x.v)));
    const tot = COLS.map((_, c) => Object.values(G).reduce((s, x) => s + x.v[c], 0)); o.push(line('**all**', Object.values(G).reduce((s, x) => s + x.n, 0), tot), '');
    o.push('Inside each detector, true notes under 120 ms from the one before: with, within 30 ms, a local maximum / one over the threshold / one kept by the 6-frame wait / one kept by the 35 ms gap', '', '| detector | under 120 ms |', '|---|---|');
    DETECTORS.forEach(([k], j) => o.push(`| ${NAMES[k]} | ${IN[j].join(' / ')} |`)); o.push('');
    o.push(`### Added notes (written, no true note within 60 ms): ${added.length}`, '');
    const by = (f) => { const m = {}; for (const a of added) m[f(a)] = (m[f(a)] || 0) + 1; return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '); };
    o.push(`- detectors that fired within 30 ms: ${by((a) => a.dets)}`, `- time since the last true note: ${by((a) => a.since)}`, `- the last true note before it was: ${by((a) => a.lt)}`,
      `- time to the next true note: ${by((a) => a.next)}`, `- sure or unsure: ${by((a) => a.sure)}`);
    const lv = added.filter((a) => a.lv != null).map((a) => a.lv);
    if (lv.length) o.push(`- level 0-50 ms after, against the last true note: median ${pct(lv, 0.5).toFixed(1)} dB (quartiles ${pct(lv, 0.25).toFixed(1)} / ${pct(lv, 0.75).toFixed(1)}); ${lv.filter((x) => x < -6).length} of ${lv.length} more than 6 dB under it`);
    o.push(`- by recording: ${by((a) => a.r)}`, '');
  }
  fs.writeFileSync(out, o.join('\n') + '\n'); console.log(o.join('\n'));
}

function detectors(file, times) {
  const b = execFileSync('ffmpeg', ['-v', 'error', '-nostdin', '-i', file, '-vn', '-ac', '1', '-ar', '22050', '-f', 'f32le', '-'], { maxBuffer: 1 << 30 });
  const y = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), S = stages(envelopes(y).env, y.length / 22050);
  console.log(JSON.stringify(Object.fromEntries(times.map((t) => [t, DETECTORS.filter(([k]) => near(S.det[k].mono, t)).map(([k]) => NAMES[k]).join('+') || 'none']))));
}
const [cmd, ...rest] = process.argv.slice(2);
if (cmd === 'trace') trace(rest[0], rest[1]);
else if (cmd === 'detectors') detectors(rest[0], rest[1].split(',').map(Number));
else if (cmd === 'table') table(rest[0], rest.slice(1));
else console.error('usage: strokes_print.mjs trace <audio> <trace.json> | table <out.md> --trem <dir> --twins <dir> <rec ...>');
