// Seven tunings: does the analyzer name the same notes when the same playing is tuned differently? No answer key is
// needed (an idea accepted 2026-11-30): a player tunes his oud wherever he likes, and the note NAMES must not change.
// Every real exam recording is copied at -3, -2, -0.91, -0.5, 0, +0.3 and +0.6 half steps with ffmpeg
// (aresample=44100,asetrate=44100*2^(d/12),aresample=44100: this also plays it faster or slower by the same factor, so a
// pick at time t is at t / 2^(d/12) in the copy). Each copy is analysed with tools/lab/analyze_recording.mjs (cached per
// analyzer version like score.mjs; the copies are kept in <exam dir>/real/tuned).
// For every named pick of the 0 copy: the pick nearest the scaled time (within 60 ms, scaled) in every other copy.
// A pick passes when all seven give the same note name (same app key, midi within 0.3).
// Printed per recording: picks, % the same in all seven, % found in all seven, and each copy's reported tuning against
// what it should be (the 0 copy's tuning plus d; right = within 0.15), with the % of picks named as in the 0 copy.
// usage: node tools/lab/exam/seven_tunings.mjs <exam dir> [--quick] [--jobs N]
//   --quick: only -0.91, 0 and +0.6, on the three shortest recordings.      (ffmpeg on PATH)
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { analyseAll, analyzerHash } from './score.mjs';
const args = process.argv.slice(2), dir = args[0], quick = args.includes('--quick');
const jobs = args.includes('--jobs') ? +args[args.indexOf('--jobs') + 1] : 2;
const D = quick ? [-0.91, 0, 0.6] : [-3, -2, -0.91, -0.5, 0, 0.3, 0.6];
const real = path.join(dir, 'real'), tuned = path.join(real, 'tuned'); fs.mkdirSync(tuned, { recursive: true });
const copy = (name, d) => {
  const out = path.join(tuned, `${name}__${d >= 0 ? '+' : ''}${d}.wav`);
  if (!fs.existsSync(out)) execFileSync('ffmpeg', ['-v', 'error', '-nostdin', '-y', '-i', path.join(real, name + '.wav'), '-ac', '1',
    '-af', `aresample=44100,asetrate=${(44100 * 2 ** (d / 12)).toFixed(4)},aresample=44100`, '-c:a', 'pcm_s16le', out]);
  return out;
};
let recs = fs.readdirSync(real).filter((f) => f.endsWith('.wav')).map((f) => f.slice(0, -4)).sort();
if (quick) recs = recs.sort((a, b) => fs.statSync(copy(a, 0)).size - fs.statSync(copy(b, 0)).size).slice(0, 3);   // the 0 copies are all 44.1 kHz 16-bit mono
const files = recs.flatMap((r) => D.map((d) => copy(r, d)));
const result = await analyseAll(dir, files, jobs);
console.log(`\nSEVEN TUNINGS${quick ? ' (quick)' : ''}  analyzer ${analyzerHash()}  copies at ${D.join(' ')} half steps`);
console.log('recording'.padEnd(24), 'picks', 'same in all', 'found in all', ' | tuning read (should be) per copy');
const tot = { picks: 0, same: 0, found: 0, tuning: 0, tuned: 0 };
for (const name of recs) {
  const R = Object.fromEntries(D.map((d) => [d, result(copy(name, d))]));
  const pick = (r) => r.error ? [] : r.notes.filter((n) => n[1]).map((n) => ({ t: r.start + n[0], key: n[1], midi: r.midi[n[1]] }));
  const P = Object.fromEntries(D.map((d) => [d, pick(R[d])]));
  let same = 0, found = 0; const each = Object.fromEntries(D.map((d) => [d, 0]));   // same as the 0 copy, per copy
  for (const p of P[0]) {
    let all = true, eq = true;
    for (const d of D) {
      if (d === 0) continue;
      const f = 2 ** (d / 12), t = p.t / f, near = P[d].filter((q) => Math.abs(q.t - t) <= 0.06 / f);
      if (!near.length) { all = false; eq = false; continue; }
      const q = near.reduce((a, b) => (Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a));
      if (Math.abs(q.midi - p.midi) > 0.3) eq = false; else each[d]++;
    }
    if (all) found++; if (eq) same++;
  }
  const o0 = R[0].offset, tun = D.map((d) => {
    const want = o0 + d, got = R[d].offset, ok = got != null && o0 != null && Math.abs(got - want) <= 0.15;
    if (d !== 0) { tot.tuned++; if (ok) tot.tuning++; }
    return `${d}: ${got == null ? 'none' : got.toFixed(2)}${d === 0 ? '' : ` (${want.toFixed(2)})${ok ? ' ok' : ' WRONG'} same ${P[0].length ? Math.round(100 * each[d] / P[0].length) : 0}%`}`;
  });
  const n = P[0].length, pc = (v) => (n ? (100 * v / n).toFixed(1) : '-') + '%';
  tot.picks += n; tot.same += same; tot.found += found;
  console.log(name.padEnd(24), String(n).padStart(5), pc(same).padStart(11), pc(found).padStart(12), ' |', tun.join(' ; ') + (D.some((d) => R[d].error) ? ' | FAILED to analyse a copy' : ''));
}
const pc = (v, n) => (n ? (100 * v / n).toFixed(1) : '-') + '%';
console.log('ALL'.padEnd(24), String(tot.picks).padStart(5), pc(tot.same, tot.picks).padStart(11), pc(tot.found, tot.picks).padStart(12), ` | tuning read right ${tot.tuning}/${tot.tuned}`);
