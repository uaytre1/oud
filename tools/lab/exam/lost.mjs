// WHERE A MISSED STROKE IS LOST (2026-12-19, Builder 11). For every true stroke of the fast benchmark's made pieces that the
// reading did not write (score.mjs pairing, as fastbench.mjs counts "missed"), the step that lost it:
//   0 of 3   no onset detector peaks within TOL of it (noteStarts' three lists: complex, flux, treble click)
//   1 of 3   one detector only: the 2-of-3 rule turns it away
//   picked   2 or 3 detectors agree and it is a pick (ts), but no note is written: then the reading's own drop lists near it
//            (droppedAt, *Pruned, *Dropped ...) name the rule, else 'no list' (a silent drop)
//   2 of 3, not a pick: two detectors but noteStarts did not keep it (its 35 ms spacing or the clustering)
//   near     a written note lies within 60 ms but is paired with another true stroke (two strokes, one note)
// Counts by cause, by kind of stroke and by piece; cached readings only (the fastbench cache), the envelopes computed here.
// usage: node tools/lab/exam/lost.mjs <bench dir> <made-dev|made-held> <cache dir of the reading> [--reader <repo>] [--list]
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process'; import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2), [dir, part, cdir] = args;
const flag = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const repo = path.resolve(flag('reader', path.resolve(HERE, '../../..')));
const U = await import(pathToFileURL(path.join(repo, 'js/upload-analyze.js')).href);
const S = await import(pathToFileURL(path.join(HERE, 'score.mjs')).href);
const DET = [['complex', 0.20, 0.000], ['flux', 0.12, 0.028], ['hf', 0.13, 0.012]];   // js/upload-analyze.js DETECTORS
const SR = 22050, FPS = SR / 128, TOL = 0.03;
const made = JSON.parse(fs.readFileSync(path.join(dir, 'made/made.json'), 'utf8')).filter((p) => p.half === part.replace('made-', ''));
const key = (a) => { const st = fs.statSync(a); return crypto.createHash('sha1').update(`${a}|${st.size}|${Math.round(st.mtimeMs)}`).digest('hex').slice(0, 12) + '.json'; };
const C = {}, byKind = {}, byPiece = {}, lines = [];
const add = (o, k, c) => { (o[k] ||= {})[c] = (o[k][c] || 0) + 1; };
for (const P of made) {
  const a = path.join(dir, 'made', P.audio), rf = path.join(cdir, key(a));
  if (!fs.existsSync(rf)) { console.log(`${P.id}: no cached reading in ${cdir}`); continue; }
  const r = JSON.parse(fs.readFileSync(rf, 'utf8')), st = r.start || 0;
  const b = execFileSync('ffmpeg', ['-v', 'error', '-nostdin', '-i', a, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 30 });
  const y = new Float32Array(b.buffer, b.byteOffset, b.length / 4);
  const { env } = U.envelopes(y), lists = DET.map(([k, d, lat]) => U.peaks(env[k], d).map((i) => i / FPS - lat)), ts = U.noteStarts(env, 0, y.length / SR);
  // the reading's drop lists: every array field whose entries start with a time (s, from the reading's start)
  const drops = [];
  for (const [f, v] of Object.entries(r)) if (/Dropped|Pruned|droppedAt|Gated|softDropped|merged/.test(f) && Array.isArray(v)) v.forEach((e) => { const t = Array.isArray(e) ? e[0] : e && e.t; if (typeof t === 'number') drops.push([t + st, f]); });
  const W = [...P.notes].sort((p, q) => p.t - q.t), G = r.notes.filter((n) => r.midi[n[1]] != null).map((n) => st + n[0]).sort((p, q) => p - q);
  const pairs = S.pairs(W.map((w) => w.t), G), got = new Set(pairs.map(([i]) => i)), used = new Set(pairs.map(([, j]) => j));
  W.forEach((w, i) => {
    if (got.has(i)) return;
    const nd = lists.filter((L) => L.some((t) => Math.abs(t - w.t) <= TOL)).length, picked = ts.some((t) => Math.abs(t - w.t) <= TOL);
    const near = G.some((g, j) => used.has(j) && Math.abs(g - w.t) <= 0.06);
    let c;
    if (picked) { const d = drops.filter(([t]) => Math.abs(t - w.t) <= 0.05).map(([, f]) => f); c = near ? 'near: a note within 60 ms belongs to another stroke' : 'picked, no note: ' + (d.length ? [...new Set(d)].join('+') : 'no list'); }
    else if (nd >= 2) c = near ? 'near: a note within 60 ms belongs to another stroke' : '2 of 3, not a pick';
    else c = `${nd} of 3 detectors` + (nd === 1 ? ' (' + DET[lists.findIndex((L) => L.some((t) => Math.abs(t - w.t) <= TOL))][0] + ')' : '') + (near ? ', a note near (another stroke\'s)' : '');
    C[c] = (C[c] || 0) + 1; add(byKind, w.kind, c); add(byPiece, P.id, c);
    const prev = W[i - 1], gap = prev ? Math.round(1000 * (w.t - prev.t)) : null;
    lines.push(`${P.id} ${w.t.toFixed(3)} ${w.kind} ${w.key} gap ${gap} ms (prev ${prev ? prev.key : '-'}): ${c}`);
  });
}
const total = Object.values(C).reduce((p, q) => p + q, 0);
console.log(`MISSED true strokes, ${part}: ${total}`);
for (const [c, n] of Object.entries(C).sort((p, q) => q[1] - p[1])) console.log(`  ${String(n).padStart(4)}  ${c}`);
console.log('\nby kind'); for (const [k, o] of Object.entries(byKind)) console.log(`  ${k.padEnd(6)} ${Object.entries(o).sort((p, q) => q[1] - p[1]).map(([c, n]) => `${n} ${c}`).join(' | ')}`);
console.log('\nby piece'); for (const [k, o] of Object.entries(byPiece)) console.log(`  ${k.padEnd(26)} ${Object.entries(o).sort((p, q) => q[1] - p[1]).map(([c, n]) => `${n} ${c}`).join(' | ')}`);
if (args.includes('--list')) console.log('\n' + lines.join('\n'));
