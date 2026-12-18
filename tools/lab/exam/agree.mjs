// Several recordings of ONE song checked against each other (2026-12-18, overnight queue: the home note of one recording
// lands on passing notes; four recordings of محتار ادور انا should agree on where the song rests). Lab only, the reader is
// not changed.
// For each recording (the reader's result, as cached by score.mjs / hard.mjs or written by the video maker's read.json):
// the main notes, repeats joined; a note counts only when the three notes around it (before + it + after, or the two
// before, or the two after) are also played in ANOTHER recording, so what one recording alone has (a slip, a voice read as
// a note) does not vote. Votes over the agreed notes of all recordings: how long each pitch class lasts (share), the
// pauses of 0.45 s or more after it (share), and each recording's last note (share). Home = the best total. The maqam is
// then named, among the readings with exactly the same notes as the recordings' own reading, after that home.
// usage: node tools/lab/exam/agree.mjs <result.json> <result.json> ... [--song name] [--out song.json]
//   The recordings must be read in one key (the same maqam reading); one that is not is reported and left out.
import fs from 'node:fs';
import { NOTES } from '../../../js/notes.js';
import { FAMILIES, FAM_LABEL, SOLFA, USUAL_TONICS } from '../../../js/upload-analyze.js';

const args = process.argv.slice(2), opt = (n) => { const i = args.indexOf('--' + n); return i >= 0 ? args.splice(i, 2)[1] : null; };
const song = opt('song') || '', out = opt('out');
const pc = (m) => (((Math.round(m * 2) / 2) % 12) + 12) % 12;
const recs = args.map((f) => {
  const r = JSON.parse(fs.readFileSync(f)), midi = (k) => (r.midi && r.midi[k]) ?? NOTES[k]?.midi;
  const N = r.notes.filter((n) => n[1] && n[3] !== 'g' && midi(n[1]) != null).map((n) => [(r.start || 0) + n[0], midi(n[1])]);
  const runs = []; for (const [t, m] of N) { const l = runs[runs.length - 1]; if (l && l.m === m) l.last = t; else runs.push({ t, last: t, m }); }
  return { file: f, maqam: r.maqam, fam: r.maqamFamily, tonic: SOLFA.indexOf(r.tonic), offset: r.offset, runs };
});
const key0 = recs[0].maqam, used = recs.filter((r) => r.maqam === key0), left = recs.filter((r) => r.maqam !== key0);
const tri = (runs, k) => runs.slice(k, k + 3).map((x) => pc(x.m)).join(',');
const grams = used.map((r) => new Set(r.runs.slice(0, -2).map((_, k) => tri(r.runs, k))));
const held = new Array(12).fill(0), ends = new Array(12).fill(0), lasts = new Array(12).fill(0), alone = [];
used.forEach((r, i) => {
  let lastAgreed = null;
  r.runs.forEach((x, k) => {
    const ctx = [k - 2, k - 1, k].filter((a) => a >= 0 && a + 3 <= r.runs.length).map((a) => tri(r.runs, a));
    if (!ctx.some((c) => grams.some((g, j) => j !== i && g.has(c)))) { alone.push({ recording: i + 1, t: +x.t.toFixed(2), midi: x.m }); return; }
    const nx = k + 1 < r.runs.length ? r.runs[k + 1].t : x.last + 1, p = Math.floor(pc(x.m));
    held[p] += Math.min(nx - x.t, 2); if (nx - x.last >= 0.45) ends[p] += Math.min(nx - x.last, 2); lastAgreed = p;
  });
  if (lastAgreed != null) lasts[lastAgreed] += 1;
});
const share = (a) => { const s = a.reduce((u, v) => u + v, 0) || 1; return a.map((v) => v / s); };
const H = share(held), E = share(ends), L = share(lasts), score = H.map((v, p) => v + E[p] + L[p]);
const order = score.map((v, p) => [v, p]).sort((a, b) => b[0] - a[0]), home = order[0][1], margin = order[0][0] - order[1][0];
// the reading with the same notes whose tonic is the home
const setOf = (fam, t) => FAMILIES[fam].map((i) => (((t + i) % 12) + 12) % 12).sort((a, b) => a - b).join(',');
const r0 = used[0], fam0 = Object.keys(FAMILIES).find((f) => FAM_LABEL(f) === r0.fam) || r0.fam, mine = setOf(fam0, r0.tonic);
const named = Object.keys(FAMILIES).filter((f) => f !== 'Sikah' && USUAL_TONICS[f]?.includes(home) && setOf(f, home) === mine).sort()[0];
const result = {
  song, recordings: recs.map((r) => ({ file: r.file.split('/').pop(), maqam: r.maqam, offset: r.offset, used: r.maqam === key0 })),
  key: key0, home: SOLFA[home], margin: +margin.toFixed(2), maqam: named ? `${FAM_LABEL(named)} on ${SOLFA[home]}` : null,
  votes: Object.fromEntries(order.slice(0, 4).map(([v, p]) => [SOLFA[p], { total: +v.toFixed(2), held: +H[p].toFixed(2), pauses: +E[p].toFixed(2), last: +L[p].toFixed(2) }])),
  alone: alone.length, agreedShare: +(1 - alone.length / used.reduce((a, r) => a + r.runs.length, 0)).toFixed(2), aloneNotes: alone,
};
console.log(`${song} | ${used.length} recordings in one key (${key0})${left.length ? `, left out: ${left.map((r) => r.file.split('/').pop()).join(', ')}` : ''}`);
console.log(`home ${result.home} (margin ${result.margin}) -> ${result.maqam || 'no reading with the same notes rests there'} | votes ${JSON.stringify(result.votes)}`);
console.log(`notes only one recording has: ${result.alone} (agreed ${Math.round(100 * result.agreedShare)} %)`);
if (out) fs.writeFileSync(out, JSON.stringify(result, null, 1));
