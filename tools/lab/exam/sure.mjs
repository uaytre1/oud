// THE SURE BENCHMARK (2026-12-18, Builder 1; the owner: "create a really sure bench mark ... many of the songs you have
// the notes exactly use them as 100 sure benchmark"). The app's own songs whose version has a recording in media/ and an
// approved chart timed to it (js/songs/*.js, version.media.starts): every note's name AND time is known.
// Per recording and in all: notes right (exact name within 60 ms, one to one, compare() of score.mjs; a quarter tone is
// its own note: مي half-flat read as مي♭ or مي is wrong), the quarter-tone errors apart, the TIMING of the right notes
// (median, 90th percentile and worst distance in ms between a written note and its true pick; share within 30 ms), the
// REPEATS (a true note on the same pitch as the note before, under 0.4 s after it: kept = written as its own note, else
// merged), extra notes (only where the chart is complete), and the maqam and its home note against the song's.
// Halves by SONG, fixed here and never moved: 'tune' (حب من تحب, متشابهة بالدور) to work on; 'look' (حب إيه, أحب الليل,
// the exam's sealed real recordings) only to report, never to choose a rule. No rule is ever tuned on one song.
// usage: node tools/lab/exam/sure.mjs <exam dir> [tune|look] [--jobs 2]   (results cached per reader version, as score.mjs)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { SONGS } from '../../../js/library.js';
import { NOTES } from '../../../js/notes.js';
import { analyseAll, analyzerHash, compare, pairs, maqamRight, maqamOf } from './score.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
export const HALF = { 'hob-min-tihib': 'tune', motashabiha: 'tune', 'hob-eih': 'look', 'ahib-al-lail': 'look' };
export const COMPLETE = new Set(['motashabiha']);   // charts that leave nothing out (its source: "90 verified notes")
export function sureItems(half = 'tune') {
  const out = [], seen = new Set();
  for (const s of SONGS) for (const v of s.versions || []) {
    if (!HALF[s.id] || HALF[s.id] !== half || v.id === 'simple' || !v.media || !v.media.starts) continue;
    const audio = path.join(REPO, 'media', v.media.file + '.m4a'); if (!fs.existsSync(audio)) continue;
    for (const p of v.passes || []) {
      const st = v.media.starts[p.id]; if (st == null) continue;
      const notes = p.notes.filter((n) => NOTES[n[1]]).map((n) => ({ t: +(st + n[0]).toFixed(3), key: n[1], midi: NOTES[n[1]].midi }));
      const sig = audio + '|' + notes.map((n) => n.t + n.key).join(','); if (seen.has(sig) || notes.length < 8) continue; seen.add(sig);
      out.push({ id: `${s.id}/${v.id}/${p.id}`, song: s.id, audio, maqam: s.maqam || '', complete: COMPLETE.has(s.id), notes });
    }
  }
  return out;
}
const q = (a, p) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
export function sureScore(x, r) {
  const got = r.notes.filter((n) => n[1] && r.midi[n[1]] != null).map((n) => ({ t: r.start + n[0], midi: r.midi[n[1]] }));
  const c = compare(x.notes, got, { added: x.complete });
  // quarter tones: a pair 0.5 apart (a half-flat read as flat or natural, or the other way)
  const W = [...x.notes].sort((a, b) => a.t - b.t), G = [...got].sort((a, b) => a.t - b.t), P = pairs(W.map((w) => w.t), G.map((g) => g.t));
  const quarter = P.filter(([i, j]) => Math.abs(Math.abs(G[j].midi - W[i].midi) - 0.5) < 0.2).length;
  // timing of right notes, paired up to 150 ms so that a late note is measured, not just missed
  const P2 = pairs(W.map((w) => w.t), G.map((g) => g.t), 0.15), dt = P2.filter(([i, j]) => Math.abs(G[j].midi - W[i].midi) <= 0.3).map(([i, j]) => 1000 * Math.abs(G[j].t - W[i].t));
  // repeats: kept when the repeat is paired (60 ms) with its own name
  const rightAt = new Set(P.filter(([i, j]) => Math.abs(G[j].midi - W[i].midi) <= 0.3).map(([i]) => i));
  const rep = W.map((w, i) => i > 0 && Math.abs(w.midi - W[i - 1].midi) < 0.3 && w.t - W[i - 1].t < 0.4 ? i : -1).filter((i) => i >= 0);
  const mq = maqamRight(r.maqam, x.maqam), t = maqamOf(x.maqam), w = maqamOf(r.maqam);
  return { ...c, quarter, dt, within30: dt.filter((d) => d <= 30).length, repeats: rep.length, repeatsKept: rep.filter((i) => rightAt.has(i)).length,
    maqamRight: mq, homeRight: !!(t && w && t.tonic && w.tonic === t.tonic), written: r.maqam };
}
async function main() {
  const args = process.argv.slice(2), flag = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
  const dir = args[0], half = ['tune', 'look'].includes(args[1]) ? args[1] : 'tune';
  if (!dir) { console.error('usage: node tools/lab/exam/sure.mjs <exam dir> [tune|look] [--jobs 2]'); process.exit(1); }
  const items = sureItems(half), result = await analyseAll(dir, items.map((x) => x.audio), +flag('jobs', 2));
  const T = { notes: 0, right: 0, other: 0, octave: 0, missed: 0, added: 0, addedOf: 0, quarter: 0, dt: [], within30: 0, repeats: 0, repeatsKept: 0, mq: 0, home: 0, n: 0 };
  console.log(`SURE BENCHMARK (${half} half)  reader ${analyzerHash()}`);
  for (const x of items) {
    const r = result(x.audio); if (r.error) { console.log(`${x.id}: FAILED ${r.why}`); continue; }
    const s = sureScore(x, r);
    for (const k of ['notes', 'right', 'other', 'octave', 'missed', 'quarter', 'within30', 'repeats', 'repeatsKept']) T[k] += s[k];
    if (x.complete) { T.added += s.added; T.addedOf += s.notes; }
    T.dt.push(...s.dt); T.n++; if (s.maqamRight) T.mq++; if (s.homeRight) T.home++;
    console.log(`${x.id.padEnd(34)} right ${s.right}/${s.notes} | other ${s.other} (quarter tone ${s.quarter}) octave ${s.octave} missed ${s.missed}${x.complete ? ` extra ${s.added}` : ''}` +
      ` | timing ms median ${q(s.dt, 0.5)?.toFixed(0)} p90 ${q(s.dt, 0.9)?.toFixed(0)} worst ${Math.max(0, ...s.dt).toFixed(0)}, within 30 ms ${s.within30}/${s.dt.length}` +
      ` | repeats kept ${s.repeatsKept}/${s.repeats} | maqam ${s.written} (${s.maqamRight ? 'right' : 'WRONG'}, home ${s.homeRight ? 'right' : 'wrong'}; truth ${x.maqam})`);
  }
  const p = (a, b) => (b ? (100 * a / b).toFixed(1) + '%' : '-');
  console.log(`ALL ${T.n} passes, ${T.notes} notes | RIGHT ${p(T.right, T.notes)} | other ${T.other} of them quarter tone ${T.quarter} | octave ${T.octave} | missed ${T.missed}` +
    ` | extra ${T.added} on ${T.addedOf} notes of complete charts | timing median ${q(T.dt, 0.5)?.toFixed(0)} ms p90 ${q(T.dt, 0.9)?.toFixed(0)} ms, within 30 ms ${p(T.within30, T.dt.length)}` +
    ` | repeats kept ${p(T.repeatsKept, T.repeats)} (${T.repeatsKept}/${T.repeats}) | maqam right ${T.mq}/${T.n}, home ${T.home}/${T.n}`);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
