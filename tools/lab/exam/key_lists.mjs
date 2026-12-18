// Builds key_last.mjs lists from cached readings (keyed as the exam keys them: sha1 of "audio|size|mtime").
// usage: node tools/lab/exam/key_lists.mjs hard <hard dir> <reader dir name> <out.json>
//        node tools/lab/exam/key_lists.mjs list <list.json with audio, true_*> <cache dir with the readings> <out.json>
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const TRUE_X = { 'tihib-whole': 0, abor: 5, 'mohtar-r3': 0, 'mohtar-r1': 0, 'mohtar-r2': 0, 'mohtar-r4': 0, shakwai: 5, rah: 0, ayni: null, intahal: -2, 'intahal-t': 0 };
const sha = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 12);
const fileId = (a) => { const st = fs.statSync(a); return `${a}|${st.size}|${Math.round(st.mtimeMs)}`; };
const [mode, a, b, out] = process.argv.slice(2);
let items;
if (mode === 'hard') items = JSON.parse(fs.readFileSync(path.join(a, 'hard.json'))).map((it) => { const audio = path.join(a, 'audio', it.audio); return { id: it.id, audio, reading: path.join(a, 'cache', b, sha(fileId(audio)) + '.json'), true_x: TRUE_X[it.id] ?? null }; });
else if (mode === 'truth') {
  // b: the cache dir; a: a list of {id, audio (absolute), notes: [{midi}]} (made.json / noisy.json joined by the caller).
  // true_x is MEASURED from the note truth: the move of the reading's names that matches the most true notes (by count of
  // each midi, rounded), 0 on a tie. Items whose best match is under half the notes get true_x null (no clear truth).
  const { NOTES } = await import('../../../js/notes.js');
  items = JSON.parse(fs.readFileSync(a)).map((it) => {
    const reading = path.join(b, sha(fileId(it.audio)) + '.json'); if (!fs.existsSync(reading)) return null;
    const r = JSON.parse(fs.readFileSync(reading)), got = r.notes.filter((n) => n[3] !== 'g' && NOTES[n[1]]).map((n) => Math.round(NOTES[n[1]].midi));
    const want = new Map(); it.notes.forEach((n) => want.set(Math.round(n.midi), (want.get(Math.round(n.midi)) || 0) + 1));
    let best = [0, -1];
    for (const x of [0, -1, 1, -2, 2, -3, 3, -4, 4, -5, 5, -6, 6, -7, 7]) { const w = new Map(want); let m = 0; for (const g of got) { const k = g - x; if (w.get(k) > 0) { m++; w.set(k, w.get(k) - 1); } } if (m > best[1]) best = [x, m]; }
    return { id: it.id, audio: it.audio, reading, true_x: best[1] >= 0.5 * Math.min(got.length, it.notes.length) ? best[0] : null, matched: `${best[1]}/${it.notes.length}` };
  }).filter(Boolean);
}
else { const j = JSON.parse(fs.readFileSync(a)); items = (Array.isArray(j) ? j : j.items).map((it) => ({ ...it, reading: path.join(b, sha(fileId(it.audio)) + '.json') })); }
items = items.filter((it) => fs.existsSync(it.reading));
fs.writeFileSync(out, JSON.stringify(items, null, 1));
console.log(`${items.length} items with a reading -> ${out}`);
