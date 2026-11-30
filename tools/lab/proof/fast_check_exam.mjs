// The exam's real and takes lines of the fast real check, scored by the exam's own compare() (tools/lab/exam/score.mjs).
// usage: node tools/lab/proof/fast_check_exam.mjs <exam dir> <readings dir>   -> one JSON line
//   <readings dir>/real__hob-min-tihib-player-1.json: the reading of media/hob-min-tihib-player-1.m4a
//   <readings dir>/take__<id>.json: the reading of each working-half take (exam/takes/<id>.m4a, even index of answer_key.json)
import fs from 'node:fs';
import path from 'node:path';
import { compare } from '../exam/score.mjs';

const [dir, rd, only] = process.argv.slice(2);                   // only: comma list of take ids (the quick set)
const ONLY = only ? new Set(only.split(',')) : null;
const charts = JSON.parse(fs.readFileSync(path.join(dir, 'charts.json')));
const DEV_REAL = ['real__hob-min-tihib__player-1__p1', 'real__hob-min-tihib__player-1__p2'];   // score.mjs REAL_SET, dev half
const got = (r) => r.notes.filter((n) => n[1]).map((n) => ({ t: r.start + n[0], midi: r.midi[n[1]] }));
const want = (notes, r) => notes.map((n) => ({ t: n.t, midi: n.midi ?? r.midi[n.key], open: !!n.open }));
const sum = (a, c) => { for (const k of ['notes', 'right', 'missed']) a[k] = (a[k] || 0) + c[k]; return a; };
const out = { real: {}, takes: {} };
const rr = JSON.parse(fs.readFileSync(path.join(rd, 'real__hob-min-tihib-player-1.json')));
for (const r of charts.real) if (DEV_REAL.includes(r.id)) sum(out.real, compare(want(r.notes, rr), got(rr), { added: false }));
const key = JSON.parse(fs.readFileSync(path.join(dir, 'takes', 'answer_key.json')));
Object.entries(key).forEach(([id, notes], k) => {
  if (k % 2) return;                                   // the working (dev) half, as score.mjs
  if (ONLY && !ONLY.has(id)) return;
  const f = path.join(rd, `take__${id}.json`);
  if (!fs.existsSync(f)) return;
  const r = JSON.parse(fs.readFileSync(f));
  sum(out.takes, compare(want(notes, r), got(r), { added: false }));
});
console.log(JSON.stringify(out));
