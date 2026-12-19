// LATE STROKES, the study before code (2026-12-19, Builder 12). On the fast benchmark's cached readings (no new reading):
// for every candidate stroke a finder offers in the gaps the FINISHED notes leave, is it a true missed stroke (within 30 ms),
// and what does Builder 5's namer (js/repick.js namePick, NAMER_DACF + PAIR) call it, against the truth's key?
// Finders: 'low' = the reader's three onset detectors with their bars x K (any one detector), 'flux' = Astra's attack
// measure (repick.js attacksAll), 'sa' = the reader's strokeAttacks. Counts per finder: true missed hit, on a written note's
// stroke (within 30 ms of a written note: skipped by every form), false (no true stroke within 30 ms); and the namer's
// verdicts on hits (right, wrong, unnamed) and on false ones (named = would be an extra).
// usage: node tools/lab/exam/late_study.mjs <bench dir> <made-dev|made-held> <cache dir> [--K 0.5] [--list]
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process'; import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), REPO = path.resolve(HERE, '../../..');
const args = process.argv.slice(2), [dir, part, cdir] = args;
const flag = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const U = await import(pathToFileURL(path.join(REPO, 'js/upload-analyze.js')).href);
const RP = await import(pathToFileURL(path.join(REPO, 'js/repick.js')).href);
const S = await import(pathToFileURL(path.join(HERE, 'score.mjs')).href);
const { NOTES } = await import(pathToFileURL(path.join(REPO, 'js/notes.js')).href);
const { rfft, DETECTORS, FPS, strokeAttacks } = U._debug;
const SR = 22050, TOL = 0.03, K = +flag('K', 0.5);
const made = JSON.parse(fs.readFileSync(path.join(dir, 'made/made.json'), 'utf8')).filter((p) => p.half === part.replace('made-', ''));
const key = (a) => { const st = fs.statSync(a); return crypto.createHash('sha1').update(`${a}|${st.size}|${Math.round(st.mtimeMs)}`).digest('hex').slice(0, 12) + '.json'; };
const merge = (ts, gap) => { const o = []; for (const t of [...ts].sort((a, b) => a - b)) if (!o.length || t - o[o.length - 1] > gap) o.push(t); return o; };
const T = {}, lines = [], rows = [];
const inc = (f, k, n = 1) => { (T[f] ||= {})[k] = (T[f][k] || 0) + n; };
NAMER: { RP.NAMER_DACF.ON = true; RP.NAMER_DACF.PAIR = true; }
for (const P of made) {
  const a = path.join(dir, 'made', P.audio), rf = path.join(cdir, key(a));
  if (!fs.existsSync(rf)) { console.log(`${P.id}: no cached reading`); continue; }
  const r = JSON.parse(fs.readFileSync(rf, 'utf8')), st = r.start || 0, off = r.offset || 0;
  const b = execFileSync('ffmpeg', ['-v', 'error', '-nostdin', '-i', a, '-vn', '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 30 });
  const y = new Float32Array(b.buffer, b.byteOffset, b.length / 4);
  const { env } = U.envelopes(y);
  const W = [...P.notes].sort((p, q) => p.t - q.t), G = r.notes.filter((n) => NOTES[n[1]]).map((n) => ({ t: st + n[0], key: n[1], m: NOTES[n[1]].midi })).sort((p, q) => p.t - q.t);
  const pr = S.pairs(W.map((w) => w.t), G.map((g) => g.t)), got = new Set(pr.map(([i]) => i));
  const missed = W.filter((_, i) => !got.has(i));
  const own = (() => { const c = {}; for (const g of G) c[g.key] = (c[g.key] || 0) + 1; return Object.keys(c).filter((k) => c[k] >= 2); })();
  const low = merge(DETECTORS.flatMap(([k, d, lat]) => U.peaks(env[k], d * K).map((i) => i / FPS - lat)), 0.025);
  const fl = RP.attacksAll(y, rfft).map((q) => q.t), sa = strokeAttacks(y);
  // every candidate of the union (low within 20 ms of flux or sa counts once), with its measures, for the rule study
  const lowD = DETECTORS.map(([k, d, lat]) => U.peaks(env[k], d * K).map((i) => i / FPS - lat));
  const U2 = merge([...low, ...fl, ...sa], 0.020), Gt = G.map((g) => g.t), RPC = RP.repickCandidates(y, r, NOTES);
  const near = (L, t, w = 0.020) => L.some((q) => Math.abs(q - t) <= w);
  for (const t of U2) {
    if (t < W[0].t - 0.1 || t > W[W.length - 1].t + 0.1) continue;
    if (G.some((g) => Math.abs(g.t - t) <= TOL)) { inc('union', 'on a written note'); continue; }
    const h = missed.filter((w) => Math.abs(w.t - t) <= TOL).sort((p, q) => Math.abs(p.t - t) - Math.abs(q.t - t))[0];
    const pi = Gt.filter((q) => q < t).length - 1, p = G[pi], q = G[pi + 1];
    const gaps = []; for (let j = Math.max(1, pi - 3); j <= Math.min(G.length - 1, pi + 4); j++) if (j !== pi + 1) gaps.push(Gt[j] - Gt[j - 1]);
    gaps.sort((u, v) => u - v); const s = gaps.length ? gaps[gaps.length >> 1] : 9;
    const host = p || G[0], nx = [...Gt, ...U2].filter((u) => u > t + 0.02).sort((u, v) => u - v)[0];
    RP.NAMER_DACF.LAB = true; const v = RP.namePick(y, t, host.m + off, nx, rfft); RP.NAMER_DACF.LAB = false;
    let k = null;
    if (v.named != null) { k = own.reduce((bk, q2) => (Math.abs(NOTES[q2].midi + off - v.named) < Math.abs(NOTES[bk].midi + off - v.named) ? q2 : bk), own[0]); if (Math.abs(NOTES[k].midi + off - v.named) > 0.4) k = null; }
    const ev = U.scoreOudEvent(y, t, 440 * 2 ** ((host.m + off - 69) / 12), SR), sc = r.scene || {};
    const inTrem = (r.tremolo || []).some((sp) => t >= st + sp.t0 - 0.03 && t <= st + sp.t1 + 0.03);
    rows.push({ id: P.id, t: +t.toFixed(3), hit: h ? h.key : null, hitM: h ? h.midi : null, kind: h ? h.kind : null, named: k, namedM: k ? NOTES[k].midi : null,
      gain: v.gain, dacf: v.dacf, praw: v.praw, rise: v.rise, gN: v.gN, m: host.m + off, nDet: lowD.filter((L) => near(L, t, 0.03)).length, low: near(low, t), flux: near(fl, t), sa: near(sa, t),
      s: +s.toFixed(3), dp: p ? +(t - p.t).toFixed(3) : null, dn: q ? +(q.t - t).toFixed(3) : null, pk: p ? p.key : null, nk: q ? q.key : null, inTrem, rp: (() => { const c = RPC.filter((c) => Math.abs(c.t - t) <= 0.015).sort((a, b) => b.rise - a.rise)[0]; return c ? { key: c.key, m: NOTES[c.key].midi, rise: +c.rise.toFixed(1), margin: +c.margin.toFixed(1), treble: +c.treble.toFixed(1), floor: +c.floor.toFixed(1), after: +c.after.toFixed(3), up: c.up, inTrem: c.inTrem } : null; })(), ev, drums: !!sc.drums, speech: !!sc.speech, noisy: !!sc.noisy, off, own: Object.fromEntries(own.map((q2) => [q2, NOTES[q2].midi])) });
  }
  inc('pieces', 'missed true', missed.length);
}
console.log(`LATE STROKES study ${part} K ${K}`);
for (const [f, o] of Object.entries(T)) console.log(f.padEnd(7), Object.entries(o).map(([k, v]) => `${k} ${v}`).join(' | '));
if (args.includes('--list')) console.log(lines.join('\n'));
if (flag('rows')) fs.writeFileSync(flag('rows'), JSON.stringify(rows));
