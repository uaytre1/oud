// WHERE A TREMOLO SPAN IS LOST (2026-12-19, Builder 12). For every true tremolo span of the fast benchmark's made pieces,
// the step that lost it, from a reading made with TREM_TRACE on (res.tremTrace: the spans the finders made before lastPass,
// and those left after it; js/upload-analyze.js):
//   found                 a final span of its note (pitch class) covers half of it or more (fastbench's scoreSpans rule)
//   dropped by lastPass   the finders made one; lastPass removed it (strict = the scene is drums or speech: its rule wants 3-4
//                         SURE notes of the span's note at 4.8 or 8 a second, purity 0.75; else the train / purity rules)
//   dropped later         after lastPass (doubled strokes, completeAnalysis)
//   other note            the finders made a span there, of another note (a wrong key: see the piece's key line)
//   none made             no span at all; then the notes written inside it: of its note sure / heard-only, others
// Counts by cause, by kind, by piece, and the false spans by finder ('from') and scene. Cached readings only.
// usage: node tools/lab/exam/trem_lost.mjs <bench dir> <made-dev|made-held> <cache dir of a TREM_TRACE reading> [--list]
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
const args = process.argv.slice(2), [dir, part, cdir] = args;
const made = JSON.parse(fs.readFileSync(path.join(dir, 'made/made.json'), 'utf8')).filter((p) => p.half === part.replace('made-', ''));
const key = (a) => { const st = fs.statSync(a); return crypto.createHash('sha1').update(`${a}|${st.size}|${Math.round(st.mtimeMs)}`).digest('hex').slice(0, 12) + '.json'; };
const pc = (a, b) => Math.abs((((a - b + 6) % 12) + 12) % 12 - 6) < 0.3;
const C = {}, byKind = {}, byPiece = {}, falseBy = {}, lines = [];
const add = (o, k, c) => { (o[k] ||= {})[c] = (o[k][c] || 0) + 1; };
for (const P of made) {
  const rf = path.join(cdir, key(path.join(dir, 'made', P.audio)));
  if (!fs.existsSync(rf)) { console.log(`${P.id}: no cached reading`); continue; }
  const r = JSON.parse(fs.readFileSync(rf, 'utf8')), st = r.start || 0, tr = r.tremTrace;
  if (!tr) { console.log(`${P.id}: no tremTrace (read with upload-analyze:TREM_TRACE.ON=true)`); continue; }
  const sc = r.scene || {}, strict = !!(sc.drums || sc.speech), scene = sc.drums ? 'drums' : sc.speech ? 'speech' : sc.noisy ? 'noisy' : 'clean';
  // a key witness move (after lastPass, on the final notes) renames the spans; the finders' spans and those left after lastPass
  // (tremTrace) are from BEFORE it, so they always take the move; the final spans take it only when their pitch still disagrees
  // with their moved name (KEY_WITNESS.SPAN_MIDI off; the switch is not in r.switches). Builder 13.
  const move = (r.keyWitness && r.keyWitness.move) || 0;
  const stale = (r.tremolo || []).some((s) => r.midi[s.key] != null && !pc(s.midi, r.midi[s.key]));
  const abs = (L, mv, s0 = st) => (L || []).map((s) => ({ ...s, midi: s.midi - mv, midis: s.midis && s.midis.map((m) => m - mv), a: s.t0 + s0, b: s.t1 + s0 }));
  // the finders' spans are in the time base BEFORE lastPass (its moveOrigin may move r.start): tremTrace.startBefore
  const s0 = tr.startBefore != null ? tr.startBefore : st;
  const FIN = abs(tr.finders, move, s0), AL = abs(tr.afterLast, move), FL = abs(r.tremolo, stale ? move : 0), used = new Set();
  const notes = r.notes.filter((n) => r.midi[n[1]] != null).map((n) => ({ t: st + n[0], m: r.midi[n[1]], g: n[3] === 'g' }));
  for (const c of P.trem) {
    const ms = c.midis || [c.midi], ov = (s) => Math.max(0, Math.min(c.t1, s.b) - Math.max(c.t0, s.a)), mine = (s) => ms.some((m) => pc(s.midi, m)) && ov(s) > 0;
    const cov = (L) => L.filter(mine).reduce((x, s) => x + ov(s), 0) >= 0.5 * Math.max(c.t1 - c.t0, 1e-3);
    FL.filter(mine).forEach((s) => used.add(s));
    let why;
    if (cov(FL)) why = 'found';
    else if (cov(AL)) why = 'dropped later (doubled strokes / completeAnalysis)';
    else if (cov(FIN)) why = `dropped by lastPass (${strict ? 'strict scene rule' : 'train/purity rule'})`;
    else if (FIN.some((s) => ov(s) > 0.3 * (c.t1 - c.t0))) why = 'other note: a span there of another note';
    else {
      const ins = notes.filter((n) => n.t >= c.t0 - 0.03 && n.t <= c.t1 + 0.03), own = ins.filter((n) => ms.some((m) => pc(n.m, m)));
      const sure = own.filter((n) => !n.g).length;
      why = `none made: ${own.length >= 0.5 * c.count ? 'half or more of its strokes written' : own.length >= 3 ? '3 or more of its strokes written, under half' : 'under 3 of its strokes written'}`;
      lines.push(`${P.id} ${c.t0.toFixed(2)}-${c.t1.toFixed(2)} ${c.kind} ${c.interval || c.key} ${c.count} at ${c.rate}/s: written of its note ${own.length} (sure ${sure}), others ${ins.length - own.length}`);
    }
    C[why] = (C[why] || 0) + 1; add(byKind, c.kind, why); add(byPiece, `${P.id} (${scene})`, why);
    if (why !== 'found' && !why.startsWith('none')) lines.push(`${P.id} ${c.t0.toFixed(2)}-${c.t1.toFixed(2)} ${c.kind} ${c.interval || c.key} ${c.count} at ${c.rate}/s: ${why}`);
  }
  for (const s of FL) if (!used.has(s)) add(falseBy, `${s.from || '?'}${s.two ? ' two' : ''}`, scene);
}
const total = Object.values(C).reduce((p, q) => p + q, 0);
console.log(`TRUE TREMOLO SPANS, ${part}: ${total}`);
for (const [c, n] of Object.entries(C).sort((p, q) => q[1] - p[1])) console.log(`  ${String(n).padStart(4)}  ${c}`);
console.log('\nby kind'); for (const [k, o] of Object.entries(byKind)) console.log(`  ${k.padEnd(10)} ${Object.entries(o).map(([c, n]) => `${n} ${c}`).join(' | ')}`);
console.log('\nby piece'); for (const [k, o] of Object.entries(byPiece)) console.log(`  ${k.padEnd(34)} ${Object.entries(o).map(([c, n]) => `${n} ${c}`).join(' | ')}`);
console.log('\nfalse spans by finder: scene'); for (const [k, o] of Object.entries(falseBy)) console.log(`  ${k.padEnd(12)} ${Object.entries(o).map(([c, n]) => `${n} ${c}`).join(' | ')}`);
if (args.includes('--list')) console.log('\n' + lines.join('\n'));
