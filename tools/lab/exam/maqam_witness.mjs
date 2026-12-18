// Builder 8 (2026-12-18): each HOME witness measured ALONE on the maqam exam (tools/lab/exam/maqam_exam.mjs's items):
// among the homes the fit leaves open (the tonics of the readings within FIT_TOL of the best fit), which home does each
// witness pick, and is it right? A witness is silent when its pick is not clear (margin) or not among the open homes.
// usage: node tools/lab/exam/maqam_witness.mjs <state dir> [--half tune|held|all] [--list]
import fs from 'node:fs';
import path from 'node:path';
import { fitAll, MAQAM_NAME, SOLFA } from '../../../js/maqam-name.js';

const args = process.argv.slice(2), D = args[0], half = args.includes('--half') ? args[args.indexOf('--half') + 1] : 'tune';
// the items, exactly as the exam builds them: reuse its loader by importing it with a list flag is not possible, so
// the exam writes them: node maqam_exam.mjs <dir> --dump <file>
const src = args.includes('--items') ? args[args.indexOf('--items') + 1] : path.join(D, 'b8', 'items.json');   // Builder 8b: another dump (with --made)
const items = JSON.parse(fs.readFileSync(src, 'utf8')).filter((x) => half === 'all' || x.half === half);
const pcf = (x) => (((x % 12) + 12) % 12);
const USUAL = { Bayati: [2, 7, 9], Rast: [0, 7, 5], Hijaz: [2, 7, 9, 0], Saba: [2, 7, 9], Nahawand: [0, 7, 2, 9], Kurd: [2, 7, 9], Ajam: [0, 5, 10, 7], NahawandNat: [0, 7, 2, 9] };
function prep(notes) {
  const N = notes.filter((n) => !n.opt && Number.isFinite(n.midi)).sort((a, b) => a.t - b.t);
  return N.map((n, i) => ({ ...n, dur: Math.min(i + 1 < N.length ? N[i + 1].t - n.t : 1, 2),
    p: Number.isFinite(n.fine) && Math.abs(n.fine - n.midi) < 0.8 ? n.fine : n.midi }));
}
const pcOf = (n) => (Math.abs(n.midi - Math.round(n.midi)) < 0.25 ? pcf(Math.round(n.midi)) : -1);
// pick the best home by a score over the open homes; silent under the margin
const pick = (score, open, margin = 1.25) => {
  const s = open.map((h) => [h, score[h] || 0]).sort((a, b) => b[1] - a[1]);
  if (!s.length || s[0][1] <= 0) return null;
  if (s.length > 1 && s[0][1] < margin * s[1][1]) return null;
  return s[0][0];
};
const W = {
  last: (N, open) => { for (let i = N.length - 1; i >= 0; i--) { const p = pcOf(N[i]); if (p >= 0) return open.includes(p) ? p : null; } return null; },
  ends: (N, open) => {
    const usual = N.map((n) => n.dur).sort((a, b) => a - b)[N.length >> 1], s = {};
    N.forEach((n, i) => { const p = pcOf(n); if (p >= 0 && i + 1 < N.length && (n.dur >= 0.45 || n.dur >= 2.2 * usual)) s[p] = (s[p] || 0) + Math.min(n.dur, 2); });
    return pick(s, open);
  },
  held: (N, open) => { const s = {}; for (const n of N) { const p = pcOf(n); if (p >= 0) s[p] = (s[p] || 0) + Math.min(n.dur, 1.5); } return pick(s, open, 1.15); },
  count: (N, open) => { const s = {}; for (const n of N) { const p = pcOf(n); if (p >= 0) s[p] = (s[p] || 0) + 1; } return pick(s, open, 1.15); },
  low: (N, open) => {
    const by = new Map(); let T = 0;
    for (const n of N) { const m = Math.round(n.midi); by.set(m, (by.get(m) || 0) + Math.min(n.dur, 1.5)); T += Math.min(n.dur, 1.5); }
    const lowM = Math.min(...[...by].filter(([m, v]) => v >= 0.03 * T && Math.abs(m - Math.round(m)) < 0.25).map(([m]) => m));
    return Number.isFinite(lowM) && open.includes(pcf(lowM)) ? pcf(lowM) : null;
  },
  // the lowest note of each of the last three phrases (a phrase ends at a pause), the most frequent of them
  closeLow: (N, open) => {
    const ph = []; let cur = [];
    N.forEach((n, i) => { cur.push(n); if (i + 1 === N.length || n.dur >= 0.45) { ph.push(cur); cur = []; } });
    const s = {};
    for (const p of ph.slice(-3)) { const lo = p.filter((n) => pcOf(n) >= 0).sort((a, b) => a.midi - b.midi)[0]; if (lo) s[pcOf(lo)] = (s[pcOf(lo)] || 0) + 1; }
    return pick(s, open, 1.01);
  },
  // the note each phrase ends on (any phrase), counted
  phraseEnd: (N, open) => {
    const s = {};
    N.forEach((n, i) => { if ((i + 1 === N.length || n.dur >= 0.45) && pcOf(n) >= 0) s[pcOf(n)] = (s[pcOf(n)] || 0) + 1; });
    return pick(s, open, 1.3);
  },
  // Builder 8b: phrase ends reached by a FALLING step (the note before is 0.5 to 2.5 half steps higher): a karar is
  // usually approached from above
  fallClose: (N, open) => {
    const s = {};
    N.forEach((n, i) => { if (i && (i + 1 === N.length || n.dur >= 0.45) && pcOf(n) >= 0) { const d = N[i - 1].p - n.p; if (d >= 0.5 && d <= 2.5) s[pcOf(n)] = (s[pcOf(n)] || 0) + 1; } });
    return pick(s, open, 1.3);
  },
  // Builder 8b: the first phrase's lowest note and the piece's last note agree: a whole piece opens near and closes on its home
  firstLast: (N, open) => {
    let k = N.findIndex((n) => n.dur >= 0.45); if (k < 0) return null;
    const lo = N.slice(0, k + 1).filter((n) => pcOf(n) >= 0).sort((a, b) => a.midi - b.midi)[0];
    let lp = -1; for (let i = N.length - 1; i >= 0 && lp < 0; i--) lp = pcOf(N[i]);
    return lo && pcOf(lo) === lp && open.includes(lp) ? lp : null;
  },
  // the usual home of the families that fit: speaks only when exactly one open home is usual for its own family
  usual: (N, open, cands) => { const u = [...new Set(cands.filter((c) => USUAL[c.fam]?.includes(c.tonic)).map((c) => c.tonic))]; return u.length === 1 ? u[0] : null; },
};
const T = {};
for (const x of items) {
  if (!x.truth.home) continue;
  const N = prep(x.notes); if (N.length < 12) continue;
  const fits = fitAll(N), best = fits[0].cost, cands = fits.filter((f) => f.cost <= best + MAQAM_NAME.FIT_TOL);
  const open = [...new Set(cands.map((c) => c.tonic))], truth = SOLFA.indexOf(x.truth.home);
  if (!open.includes(truth) || open.length < 2) continue;   // only items where the home is really in question
  const line = [];
  for (const [k, f] of Object.entries(W)) {
    const p = f(N, open, cands), t = (T[k] ||= { right: 0, wrong: 0, silent: 0 });
    if (p == null) t.silent++; else if (p === truth) t.right++; else t.wrong++;
    line.push(`${k} ${p == null ? '-' : SOLFA[p] + (p === truth ? '' : '!')}`);
  }
  if (args.includes('--list')) console.log(`${x.id.slice(0, 40).padEnd(40)} truth ${x.truth.home.padEnd(4)} open ${open.map((h) => SOLFA[h]).join('/')} | ${line.join(' | ')}`);
}
for (const [k, t] of Object.entries(T)) console.log(`${k.padEnd(10)} right ${t.right} | wrong ${t.wrong} | silent ${t.silent}`);
