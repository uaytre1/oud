// Six prints for the critic's findings and the placebo idea (gate's brief 10, 2026-11-30). Dev half only; reads the
// cached results of score.mjs (print 6 analyses the four real dev recordings if they are not cached yet). Prints tables,
// changes nothing. Needs the analyzer's `droppedAt` (picks dropped for having no app key) and its `_debug` export
// (WAudio, sieve, the detectors' bars): both are in js/upload-analyze.js for this.
// usage: [PLACEBO_BAR=1] node tools/lab/exam/prints.mjs <exam dir> [--hash <analyzer hash>] [--save <file>]   (ffmpeg on PATH)
//  1 dropped picks: on a true note or not, by the scale midi that had no key
//  2 the octave rule's lifts: right or wrong x the same low name just before x the sieve's vote
//  3 the takes: shift, offset, fits, picks, wrong notes
//  4 the three detectors at missed notes (and four times of the owner's video 2): one only / apart / under the bar
//  5 names used once in a recording: right, sure
//  6 placebo picks on the four real dev recordings: sure / unsure / placebo, the analyzer's own measures
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { compare, analyzerHash, resultFile, analyseAll } from './score.mjs';
import { envelopes, _debug } from '../../../js/upload-analyze.js';
const { WAudio, sieve, DETECTORS, FPS, m2hz } = _debug;
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const args = process.argv.slice(2), dir = args[0], hash = args.includes('--hash') ? args[args.indexOf('--hash') + 1] : analyzerHash();
const cached = (a) => { const f = resultFile(dir, a, hash); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : null; };
const pcm = (file, rate) => { const b = execFileSync('ffmpeg', ['-v', 'error', '-nostdin', '-i', file, '-vn', '-ac', '1', '-ar', String(rate), '-f', 'f32le', '-'], { maxBuffer: 1 << 30 }); return new Float32Array(b.buffer, b.byteOffset, b.length / 4); };
const pct = (a, q) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y), x = q / 100 * (s.length - 1), i = Math.floor(x); return i + 1 < s.length ? s[i] + (s[i + 1] - s[i]) * (x - i) : s[i]; };
const spread = (a) => [5, 25, 50, 75, 95].map((q) => { const v = pct(a.filter(Number.isFinite), q); return Number.isFinite(v) ? v.toFixed(1) : '-'; }).join(' / ');
const near = (a, b, tol = 0.3) => Math.abs(a - b) <= tol;
const PLACEBO_BAR = +(process.env.PLACEBO_BAR || 0.5);
let seed = 20261130; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);

// ---- dev items (as score.mjs)
const made = JSON.parse(fs.readFileSync(path.join(dir, 'made', 'made.json'))).filter((m) => m.set === 'dev').map((m) => ({ ...m, kind: 'made', audio: path.join(dir, 'made', m.audio) }));
const REAL_DEV = ['real__hob-min-tihib__player-1__p1', 'real__hob-min-tihib__player-1__p2'];
const real = JSON.parse(fs.readFileSync(path.join(dir, 'charts.json'))).real.filter((r) => REAL_DEV.includes(r.id)).map((r) => ({ ...r, kind: 'real', audio: path.join(REPO, r.audio) }));
const takes = Object.entries(JSON.parse(fs.readFileSync(path.join(dir, 'takes', 'answer_key.json')))).filter((_, k) => !(k % 2)).map(([id, notes]) => ({ id: 'take__' + id, kind: 'takes', audio: path.join(dir, 'takes', id + '.m4a'), notes }));
const detected = (r) => r.notes.map((n, i) => ({ t: r.start + n[0], key: n[1], midi: r.midi[n[1]], sure: n[3] !== 'g', i }));
const truth = (x, r) => x.notes.map((n) => ({ t: n.t, key: n.key, midi: n.midi ?? r.midi[n.key] }));
function votesFor(r) {                                   // votes are per pick; align them to the notes by name (errors.mjs)
  const out = []; let i = 0;
  r.notes.forEach((n) => {
    const m = r.midi[n[1]], hit = (v, mm) => v.some((x) => near(x, mm));
    let j = i; while (j < r.votes.length && !hit(Object.values(r.votes[j]), m) && !hit(Object.values(r.votes[j]), m - 12)) j++;
    if (j < r.votes.length) { const v = r.votes[j]; out.push({ v, lifted: !hit(Object.values(v), m) && hit(Object.values(v), m - 12) }); i = j + 1; } else out.push({ v: null, lifted: false });
  });
  return out;
}
const out = [], say = (s = '') => { out.push(s); console.log(s); };
say(`PRINTS (dev half, analyzer ${hash})`);

// ---- 1. dropped picks
{
  say('\n## 1. Picks dropped for having no app key (made dev)');
  const byMidi = {}, BUCKETS = [58.5, 63.5, 37, 42, 66, 67, 39.5, 44.5, 46.5, 60.5, 65.5, 68.5]; let on = 0, off = 0, miss = 0; const names = {};
  for (const x of made) {
    const r = cached(x.audio); if (!r) { say(`  ${x.id}: not in the cache`); continue; }
    if (!r.droppedAt) { say(`  ${x.id}: this result has no droppedAt (an older analyzer)`); continue; }
    const want = truth(x, r), rows = [];
    for (const [t, m] of r.droppedAt) {
      const b = BUCKETS.find((q) => near(q, m, 0.26)); byMidi[b ?? 'other'] = (byMidi[b ?? 'other'] || 0) + 1;
      const w = want.filter((w) => Math.abs(w.t - t) <= 0.06).sort((a, b) => Math.abs(a.t - t) - Math.abs(b.t - t))[0];
      if (w) { on++; names[w.key] = (names[w.key] || 0) + 1; rows.push(`${t.toFixed(2)} ${m} on ${w.key}`); } else { off++; rows.push(`${t.toFixed(2)} ${m} none`); }
    }
    if (rows.length) say(`  ${x.id}: ${r.droppedAt.length} dropped: ${rows.join(', ')}`);
  }
  say(`  total: ${on + off} dropped; on a true note (60 ms) ${on}, with none ${off}`);
  say(`  their true names: ${Object.entries(names).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ')}`);
  say(`  by the scale midi that had no key: ${Object.entries(byMidi).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ')}`);
}

// ---- 2. the octave rule's lifts
{
  say('\n## 2. The octave rule\'s lifts (made dev): right / wrong x the true note before (1.5 s) had the same low name x the sieve voted the low name');
  const T = {}; let n = 0;
  for (const x of made) {
    const r = cached(x.audio); if (!r) continue;
    const got = detected(r), V = votesFor(r), want = truth(x, r);
    got.forEach((g, i) => {
      if (!V[i].lifted) return; n++;
      const w = want.filter((w) => Math.abs(w.t - g.t) <= 0.06).sort((a, b) => Math.abs(a.t - g.t) - Math.abs(b.t - g.t))[0];
      const verdict = !w ? 'no true note' : near(w.midi, g.midi) ? 'right lift' : near(w.midi, g.midi - 12) ? 'wrong lift' : 'another name';
      const before = want.filter((u) => u.t < g.t - 0.03 && g.t - u.t <= 1.5).pop();
      const k = `${verdict} | before: ${before && near(before.midi, g.midi - 12) ? 'same low name' : 'not'} | sieve: ${V[i].v && V[i].v.sieve != null && near(V[i].v.sieve, g.midi - 12) ? 'low name' : 'not low'}`;
      T[k] = (T[k] || 0) + 1;
    });
  }
  say(`  ${n} lifts`); for (const [k, v] of Object.entries(T).sort()) say(`  ${k}: ${v}`);
}

// ---- 3. the takes
{
  say('\n## 3. Dev takes: shift, offset, the top four fits, picks, wrong notes (got minus want)');
  for (const x of takes) {
    const r = cached(x.audio); if (!r) { say(`  ${x.id}: not in the cache`); continue; }
    const got = detected(r), wrong = [];
    for (const w of truth(x, r)) {
      const nr = got.filter((g) => Math.abs(g.t - w.t) <= 0.06); if (!nr.length) { wrong.push('missed'); continue; }
      const b = nr.reduce((a, c) => (Math.abs(c.midi - w.midi) < Math.abs(a.midi - w.midi) ? c : a)); if (!near(b.midi, w.midi)) wrong.push(`${w.key}->${b.key} ${(b.midi - w.midi) > 0 ? '+' : ''}${+(b.midi - w.midi).toFixed(2)}${b.sure ? ' sure' : ''}`);
    }
    say(`  ${x.id.replace('take__', '')}: shift ${r.shift}, offset ${r.offset}, ${r.picks} picks | ${r.fits.map((f) => `${f[0]} ${f[1]}`).join('; ')} | wrong ${wrong.length}/${x.notes.length}: ${wrong.join(', ')}`);
  }
}

// ---- detectors: the envelopes, normalised as peaks() does, with each frame's bar (peakPick: local mean + delta)
function detectors(y) {
  const { env } = envelopes(y);
  return DETECTORS.map(([k, delta, lat]) => {
    const e = env[k], p = pct(Array.from(e), 99) + 1e-9, x = Float64Array.from(e, (v) => v / p), N = x.length;
    const bar = Float64Array.from(x, (_, n) => { let s = 0; const a = Math.max(0, n - 17), b = Math.min(n + 5, N); for (let i = a; i < b; i++) s += x[i]; return s / (b - a) + Math.fround(delta); });
    const isMax = (n) => { let m = -Infinity; for (let i = Math.max(0, n - 3); i < Math.min(n + 3, N); i++) m = Math.max(m, x[i]); return x[n] === m; };
    const maxima = []; for (let n = 0; n < N; n++) if (isMax(n)) maxima.push({ t: n / FPS - lat, h: x[n], bar: bar[n] });
    return { name: k, maxima, x, bar, lat };
  });
}
function atTime(D, t) {                                  // per detector: its nearest local maximum within 100 ms
  return D.map((d) => { let b = null; for (const m of d.maxima) if (Math.abs(m.t - t) <= 0.1 && (!b || Math.abs(m.t - t) < Math.abs(b.t - t))) b = m; return b ? { dt: b.t - t, over: b.h - b.bar, h: b.h, bar: b.bar } : null; });
}
function pile(A) {
  const over = A.filter((a) => a && a.over >= 0);
  if (!over.length) return 'none over its bar';
  if (over.length === 1) return 'one detector only';
  const ts = over.map((a) => a.dt); return Math.max(...ts) - Math.min(...ts) > 0.03 ? 'two or three, more than 30 ms apart' : 'two or three within 30 ms';
}
// ---- 4. the detectors at missed notes
{
  say('\n## 4. The three detectors at missed true notes (made dev) and at four times of video 2 (complex / flux / hf: nearest peak within 100 ms: ms from the truth, height minus bar)');
  const piles = {}, under = [];
  const fmt = (A) => A.map((a, i) => `${DETECTORS[i][0]} ${a ? `${a.dt >= 0 ? '+' : ''}${Math.round(1000 * a.dt)} ms ${a.over >= 0 ? '+' : ''}${a.over.toFixed(2)}` : '-'}`).join(' | ');
  for (const x of made) {
    const r = cached(x.audio); if (!r) continue;
    const got = detected(r), missed = truth(x, r).filter((w) => !got.some((g) => Math.abs(g.t - w.t) <= 0.06));
    if (!missed.length) continue;
    const D = detectors(pcm(x.audio, 22050));
    for (const w of missed) {
      const dr = (r.droppedAt || []).find(([t]) => Math.abs(t - w.t) <= 0.06);
      const A = atTime(D, w.t), p = dr ? `${pile(A)}, then DROPPED (named ${dr[1]}, no app key)` : pile(A); piles[p] = (piles[p] || 0) + 1; if (p === 'none over its bar') under.push(Math.max(...A.filter(Boolean).map((a) => a.over))); say(`  ${x.id} ${w.t.toFixed(3)} ${w.key}: ${p}: ${fmt(A)}`);
    }
  }
  say(`  piles: ${Object.entries(piles).map(([k, v]) => `${k} ${v}`).join(' | ')}${under.length ? ` | under the bar by (best detector): ${spread(under.map((u) => -u))} (5/25/50/75/95th)` : ''}`);
  const v2 = path.join(dir, 'real', 'tuned', 'owner-video2__+0.wav');
  if (fs.existsSync(v2)) { const D = detectors(pcm(v2, 22050)); for (const t of [7.05, 7.76, 8.91, 11.58]) { const A = atTime(D, t); say(`  video 2 at ${t} s: ${pile(A)}: ${fmt(A)}`); } }
}

// ---- 5. names used once
{
  say('\n## 5. Notes whose key appears once in the recording');
  for (const [part, items] of [['made', made], ['real', real], ['takes', takes]]) {
    let n = 0, right = 0, judged = 0, sure = 0, all = 0;
    for (const x of items) {
      const r = cached(x.audio); if (!r) continue;
      const got = detected(r), want = truth(x, r), cnt = {}; got.forEach((g) => { cnt[g.key] = (cnt[g.key] || 0) + 1; }); all += got.length;
      for (const g of got.filter((g) => cnt[g.key] === 1)) {
        n++; if (g.sure) sure++;
        const w = want.filter((w) => Math.abs(w.t - g.t) <= 0.06); if (w.length) { judged++; if (w.some((u) => near(u.midi, g.midi))) right++; }
      }
    }
    say(`  ${part}: ${n} of ${all} notes have a key used once; sure ${sure}; with a true note ${judged}, right ${right}`);
  }
  say('  tools/mirror2/name_v8.py: leaving the note\'s own key out is deliberate in "song" mode, to verify a chart without');
  say('  telling the witnesses the answer ("Leave-one-out ... the candidate keys are rebuilt without the note under test",');
  say('  Codex review 2026-11-28); its takes mode uses all the version\'s keys because "a key played once in a 4-note line');
  say('  was never offered" (2026-11-28 re-score).');
}

// ---- 6. placebo picks
{
  say(`\n## 6. Placebo picks, the four real dev recordings: sure / unsure / placebo (5th / 25th / 50th / 75th / 95th percentile); placebo = 150 ms from every detector peak over ${PLACEBO_BAR === 0.5 ? 'half its bar (as briefed)' : 'its whole bar (variant)'}`);
  const REC = ['hob-min-tihib-player-1', 'owner-video1', 'pilot-auto', 'pilot-song1'].map((n) => path.join(dir, 'real', 'tuned', `${n}__+0.wav`));
  const res = await analyseAll(dir, REC, 3), ALL = { sure: {}, unsure: {}, placebo: {} };
  const M = ['rise dB at the name', 'rise dB at its 3rd harmonic', 'new partials', 'sieve best', ...DETECTORS.map(([k]) => `${k}: height minus bar`)];
  const add = (o, k, v) => { (o[k] ||= []).push(v); };
  for (const a of REC) {
    const r = res(a); if (r.error) { say(`  ${path.basename(a)}: analysis failed`); continue; }
    const y = pcm(a, 22050), A = new WAudio(pcm(a, 32000), r.offset), D = detectors(y), got = detected(r);
    const picks = [...got.map((g) => g.t), ...(r.droppedAt || []).map(([t]) => t)].sort((p, q) => p - q);
    const nextPick = (t) => { const n = picks.find((p) => p > t + 0.03); return n == null ? 0.3 : n - t; };
    const cands = [...new Set(got.map((g) => g.midi))];
    // placebo: 10 ms grid inside the playing, 150 ms or more from every detector peak over half its bar
    // as briefed (peaks over half their bar) no time was free (the envelopes have a small local maximum every few frames);
    // PLACEBO_BAR=1 uses peaks over their whole bar (what the detector itself would call a peak), labelled in the print
    const busy = D.flatMap((d) => d.maxima.filter((m) => m.h >= PLACEBO_BAR * m.bar).map((m) => m.t)).sort((p, q) => p - q);
    const grid = []; for (let t = picks[0] + 0.15; t < picks[picks.length - 1] - 0.15; t += 0.01) if (!busy.some((b) => Math.abs(b - t) < 0.15)) grid.push(t);
    const sure = got.filter((g) => g.sure), unsure = got.filter((g) => !g.sure), place = [];
    for (let k = 0; k < sure.length && grid.length; k++) { const i = Math.floor(rnd() * grid.length); const t = grid.splice(i, 1)[0]; const before = [...got].reverse().find((g) => g.t < t); if (before) place.push({ t, midi: before.midi }); }
    const R = { sure: {}, unsure: {}, placebo: {} };
    const measure = (kind, t, midi) => {
      const g = nextPick(t), F = m2hz(midi + r.offset), [f, w] = A.peaks(t, g);
      const vals = [A.rise(F, t, g), A.rise(3 * F, t, g), f.length, f.length >= 2 ? Math.max(...cands.map((c) => sieve(f, w, m2hz(c + r.offset)))) : NaN,
        ...D.map((d) => { let best = -Infinity; const lo = Math.max(0, Math.round((t + d.lat - 0.02) * FPS)), hi = Math.min(d.x.length - 1, Math.round((t + d.lat + 0.02) * FPS)); for (let n = lo; n <= hi; n++) best = Math.max(best, d.x[n] - d.bar[n]); return best; })];
      vals.forEach((v, i) => { add(R[kind], M[i], v); add(ALL[kind], M[i], v); });
    };
    sure.forEach((p) => measure('sure', p.t, p.midi)); unsure.forEach((p) => measure('unsure', p.t, p.midi)); place.forEach((p) => measure('placebo', p.t, p.midi));
    say(`  ${path.basename(a)}: ${sure.length} sure, ${unsure.length} unsure, ${place.length} placebo times (of ${grid.length + place.length} free grid times)`);
    for (const m of M) say(`    ${m.padEnd(30)} sure ${spread(R.sure[m] || [])} | unsure ${spread(R.unsure[m] || [])} | placebo ${spread(R.placebo[m] || [])}`);
  }
  say('  all four together:');
  for (const m of M) say(`    ${m.padEnd(30)} sure ${spread(ALL.sure[m] || [])} | unsure ${spread(ALL.unsure[m] || [])} | placebo ${spread(ALL.placebo[m] || [])}`);
  const hist = (a, edges) => edges.map((e, i) => { const lo = i ? edges[i - 1] : -Infinity, n = a.filter((v) => v >= lo && v < e).length; return `${i ? `${lo}..${e}` : `< ${e}`}: ${n}`; }).concat(`>= ${edges[edges.length - 1]}: ${a.filter((v) => v >= edges[edges.length - 1]).length}`).join(' | ');
  for (const kind of ['unsure', 'sure', 'placebo']) {
    say(`  ${kind}: rise dB histogram: ${hist(ALL[kind]['rise dB at the name'] || [], [0, 3, 6, 9, 12, 15, 20])}`);
    say(`  ${kind}: new partials histogram: ${hist(ALL[kind]['new partials'] || [], [1, 2, 3, 4, 6, 8, 12])}`);
  }
}
if (args.includes('--save')) fs.writeFileSync(args[args.indexOf('--save') + 1], out.join('\n') + '\n');
