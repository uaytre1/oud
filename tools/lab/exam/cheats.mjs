// Does the exam's scorer count what it says it counts? Two fake analyzers on the made dev half, scored by the same
// compare() as score.mjs (an idea accepted 2026-11-30: a test that cannot tell a known error rate is no test).
//  (b) the true notes with known errors, chosen by a fixed seed: exactly 5% of the notes moved an octave, 5% moved to a
//      neighbouring note (1 or 2 half steps), 5% dropped, and extra notes, 5% of the count, at times at least 0.15 s
//      from every true note and bass pick. The card must read octave, other and missed each 5% (within 0.5), and
//      every extra that was placed must be counted as added (dense charts leave too few free spots for a full 5%:
//      2026-11-30, 106 of 122 placed; the gate set this rule). If it does not, the scorer has a bug: fix the scorer,
//      never this test.
//  (d) the true notes all moved up 2 half steps (the tune in another key): RIGHT about 0%, any key 100%.
//  (c) every note named as the note before it (the first keeps its own name): a lazy analyzer must score far below
//      the real one.
//  (e) the true notes exactly, plus extra notes (5% asked for, placed as in (b)): the strict score must be exactly
//      right / (true + added) = N / (N + placed), lowered by the extras and nothing else (2026-12-01, the strict score).
//  (c) also checks the strict count "named as the note before": every wrong name of the lazy analyzer is the note before,
//      so it must equal octave + other (100% of the wrong names).
// usage: node tools/lab/exam/cheats.mjs <exam dir>
import fs from 'node:fs'; import path from 'node:path';
import { compare, card } from './score.mjs';
const dir = process.argv[2];
const made = JSON.parse(fs.readFileSync(path.join(dir, 'made', 'made.json'))).filter((m) => m.set === 'dev');
let seed = 20261130; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);   // fixed seed
let carry = 0, wanted = 0, placed = 0;   // extras asked for and extras that found a free spot (dense charts have few)
let carryE = 0, placedE = 0;             // the same for (e)
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const fakes = {
  b(want, bass) {                     // k per recording carries the rounding over, so the whole half gets exactly 5%
    const n = want.length, k = Math.round(carry + n * 0.05) - Math.round(carry), idx = shuffle([...want.keys()]); carry += n * 0.05;
    const oct = new Set(idx.slice(0, k)), nb = new Set(idx.slice(k, 2 * k)), drop = new Set(idx.slice(2 * k, 3 * k));
    const got = [];
    want.forEach((w, i) => {
      if (drop.has(i)) return;
      if (oct.has(i)) got.push({ t: w.t, midi: w.midi + (rnd() < 0.5 ? -12 : 12) });
      else if (nb.has(i)) got.push({ t: w.t, midi: w.midi + (rnd() < 0.5 ? -1 : 1) * (rnd() < 0.5 ? 1 : 2) });
      else got.push({ t: w.t, midi: w.midi });
    });
    const lo = want[0].t, hi = want[n - 1].t, busy = [...want.map((w) => w.t), ...bass];
    for (let e = 0, tries = 0; e < k && tries < 10000; tries++) {             // extras only where nothing was played
      const t = lo + rnd() * (hi - lo);
      if (busy.every((b) => Math.abs(b - t) >= 0.15)) { got.push({ t, midi: want[Math.floor(rnd() * n)].midi }); busy.push(t); e++; }
    }
    wanted += k; placed += got.length - (n - k);
    return got.sort((x, y) => x.t - y.t);
  },
  c: (want) => want.map((w, i) => ({ t: w.t, midi: want[Math.max(0, i - 1)].midi })),
  d: (want) => want.map((w) => ({ t: w.t, midi: w.midi + 2 })),
  e(want, bass) {
    const n = want.length, k = Math.round(carryE + n * 0.05) - Math.round(carryE); carryE += n * 0.05;
    const got = want.map((w) => ({ t: w.t, midi: w.midi })), lo = want[0].t, hi = want[n - 1].t, busy = [...want.map((w) => w.t), ...bass];
    for (let e = 0, tries = 0; e < k && tries < 10000; tries++) {
      const t = lo + rnd() * (hi - lo);
      if (busy.every((b) => Math.abs(b - t) >= 0.15)) { got.push({ t, midi: want[Math.floor(rnd() * n)].midi }); busy.push(t); e++; placedE++; }
    }
    return got.sort((x, y) => x.t - y.t);
  },
};
for (const [name, fake] of Object.entries(fakes)) {
  const T = { notes: 0, right: 0, octave: 0, other: 0, missed: 0, added: 0, recs: 0, rightAnyKey: 0, shift: 0, otherKey: 0, prevName: 0, twice: 0, right30: 0, open: 0, complete: 1 };
  for (const m of made) {
    const want = m.notes.map((n) => ({ t: n.t, midi: n.midi })), c = compare(want, fake(want, m.bass || []), { added: true, bass: m.bass || [] });
    T.recs++; for (const f of Object.keys(c)) T[f] += c[f]; if (c.shift) T.otherKey++;
  }
  console.log(`cheat (${name})`, card('made', T));
  if (name === 'e') {
    const want = 100 * T.notes / (T.notes + placedE), got = 100 * T.right / (T.notes + T.added);
    console.log(Math.abs(got - want) < 0.005 && T.added === placedE && T.right === T.notes
      ? `PASS: ${placedE} extras placed (${(100 * placedE / T.notes).toFixed(2)}% of the notes) take the strict score from 100% to ${got.toFixed(2)}% = N / (N + placed), RIGHT stays 100%`
      : `FAIL: strict ${got.toFixed(3)}% where ${want.toFixed(3)}% (added ${T.added}, placed ${placedE}, right ${T.right} of ${T.notes})`);
  }
  if (name === 'c') console.log(T.prevName === T.octave + T.other && T.prevName > 0
    ? `PASS: named as the note before ${T.prevName} = every wrong name (${(100 * T.prevName / T.notes).toFixed(1)} per 100 true notes; the rest are repeats, right by being the same note)`
    : `FAIL: named as the note before ${T.prevName}, wrong names ${T.octave + T.other}`);
  if (name === 'd') console.log(T.right / T.notes <= 0.01 && T.rightAnyKey === T.notes ? 'PASS: RIGHT about 0% and any key 100%' : `FAIL: RIGHT ${(100 * T.right / T.notes).toFixed(2)}%, any key ${(100 * T.rightAnyKey / T.notes).toFixed(2)}%`);
  if (name === 'b') {
    const off = ['octave', 'other', 'missed'].map((f) => [f, 100 * T[f] / T.notes]).filter(([, v]) => Math.abs(v - 5) > 0.5);
    console.log(`extras: ${placed} placed of ${wanted} asked for (placed share ${(100 * placed / T.notes).toFixed(2)}% of the notes), ${T.added} counted as added`);
    const bad = [...off.map(([f, v]) => `${f} ${v.toFixed(2)}% where 5% was put in`), ...(T.added !== placed ? [`added ${T.added} where ${placed} were placed`] : [])];
    console.log(bad.length ? `FAIL: the scorer reads ${bad.join(', ')}` : 'PASS: octave, other and missed each read 5% (within 0.5), and every extra placed is counted');
  }
}
