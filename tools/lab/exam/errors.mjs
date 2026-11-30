// What kinds of errors the upload analyzer makes, and how far its "sure" notes can be trusted (gate's brief 7,
// 2026-11-30; the thinker's round 3, ideas 1 and 3: a miss table before any fix). Dev half only. Reads the cached
// results of score.mjs for the analyzer as it is now and never starts an analysis (a recording not in the cache is
// reported and left out). Prints tables of symbols and counts.
// A: every true note is right / octave / other / missed (the same rules as compare()), every extra pick is added, and
//    each kind is counted by its likely cause. B: "sure" = a note the Three Witnesses confirmed (no 'g' flag).
// usage: node tools/lab/exam/errors.mjs <exam dir> [--hash <analyzer hash>]   (default: the analyzer file as it is now;
//   --hash reads that cache folder by name, e.g. while js/upload-analyze.js has an uncommitted edit)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { compare, analyzerHash, resultFile } from './score.mjs';
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const args = process.argv.slice(2), dir = args[0], hash = args.includes('--hash') ? args[args.indexOf('--hash') + 1] : analyzerHash();
const cached = (a) => { const f = resultFile(dir, a, hash); if (!fs.existsSync(f)) return null; const r = JSON.parse(fs.readFileSync(f)); return r.error ? null : r; };
const BASS = { 57: 45, 62: 50 };                       // make_exam.py: the open string an octave (or a twelfth) under these
const READERS = ['template', 'pyin', 'sieve', 'crepe'];

// ---- the dev items, as score.mjs builds them
const items = [];
for (const m of JSON.parse(fs.readFileSync(path.join(dir, 'made', 'made.json')))) if (m.set === 'dev') items.push({ ...m, kind: 'made', audio: path.join(dir, 'made', m.audio) });
const REAL_DEV = ['real__hob-min-tihib__player-1__p1', 'real__hob-min-tihib__player-1__p2'];
for (const r of JSON.parse(fs.readFileSync(path.join(dir, 'charts.json'))).real) if (REAL_DEV.includes(r.id)) items.push({ ...r, kind: 'real', audio: path.join(REPO, r.audio) });
const tk = path.join(dir, 'takes', 'answer_key.json');
if (fs.existsSync(tk)) Object.entries(JSON.parse(fs.readFileSync(tk))).forEach(([id, notes], k) => { if (!(k % 2)) items.push({ id: 'take__' + id, kind: 'takes', audio: path.join(dir, 'takes', id + '.m4a'), notes }); });

// ---- per recording: detected notes (with flag, votes, lifted), true notes, and the class of each
function votesFor(r) {                                   // votes are per pick, notes only for picks with an app key: align by name
  const out = []; let i = 0;
  r.notes.forEach((n) => {
    const m = r.midi[n[1]], hit = (v, mm) => v.some((x) => Math.abs(x - mm) <= 0.3);
    let j = i; while (j < r.votes.length && !hit(Object.values(r.votes[j]), m) && !hit(Object.values(r.votes[j]), m - 12)) j++;
    if (j < r.votes.length) { const v = r.votes[j]; out.push({ v, lifted: !hit(Object.values(v), m) && hit(Object.values(v), m - 12) }); i = j + 1; } else out.push({ v: null, lifted: false });
  });
  return out;
}
const tot = {}, worst = {}, B = {};
const inc = (part, table, row, n = 1) => { ((tot[part] ||= {})[table] ||= {})[row] = ((tot[part][table] || {})[row] || 0) + n; };
const bump = (kind, id, n = 1) => { (worst[kind] ||= {})[id] = (worst[kind][id] || 0) + n; };
const missing = [];
for (const x of items) {
  const r = cached(x.audio); if (!r) { missing.push(x.id); continue; }
  const part = x.kind, VV = votesFor(r);
  const got = r.notes.map((n, i) => ({ t: r.start + n[0], midi: r.midi[n[1]], sure: n[3] !== 'g', i, votes: VV[i].v, lifted: VV[i].lifted }));
  const want = x.notes.map((n) => ({ t: n.t, midi: n.midi ?? r.midi[n.key] }));
  const c = compare(want, got, { added: part === 'made', bass: x.bass || [] }), sh = x.nokey ? c.shift : 0;   // a tune in no maqam: its any-key names
  got.forEach((g) => { g.midi += sh; });
  const copy = /__v1$/.test(x.id) ? 'hard copy (v1)' : /__v0$/.test(x.id) ? 'clean copy (v0)' : part;
  const bassAt = (t) => (x.bass || []).find((b) => Math.abs(b - t) <= 0.06), missedNotes = [];
  // A: each true note
  want.forEach((w, k) => {
    const near = got.filter((g) => Math.abs(g.t - w.t) <= 0.06), prev = want[k - 1], low = w.midi < 50 ? 'low string (midi under 50)' : 'not low';
    if (!near.length) {
      bump('missed', x.id); inc(part, 'missed: total', 'missed'); missedNotes.push(w);
      const gap = prev ? w.t - prev.t : Infinity, cause = [];
      if (prev && Math.abs(prev.midi - w.midi) <= 0.3 && gap < 1.5) cause.push('same note again while it rings (< 1.5 s)');
      if (bassAt(w.t) != null) cause.push('bass under it (60 ms)');
      if (gap >= 1.0) cause.push('first note after 1 s without a note');
      inc(part, 'missed: gap to the true note before', gap < 0.07 ? 'under 70 ms' : gap < 0.12 ? '70-120 ms' : 'over 120 ms');
      for (const cc of cause.length ? cause : ['none of these']) inc(part, 'missed: cause (a note can have several)', cc);
      inc(part, 'missed: register', low); inc(part, 'missed: copy', copy);
      return;
    }
    const best = near.reduce((a, b) => (Math.abs(b.midi - w.midi) < Math.abs(a.midi - w.midi) ? b : a)), d = best.midi - w.midi;
    if (Math.abs(d) <= 0.3) return;
    if (Math.abs(Math.abs(d) - 12) <= 0.3) {
      bump('octave', x.id); inc(part, 'octave: direction', d > 0 ? 'up' : 'down'); inc(part, 'octave: register', low);
      inc(part, 'octave: the octave rule lifted it', best.lifted ? 'lifted by the rule' : 'not lifted'); inc(part, 'octave: sure', best.sure ? 'sure (main)' : 'unsure (g)');
      return;
    }
    bump('other', x.id);
    const a = Math.abs(d), sg = d > 0 ? '+' : '-';
    inc(part, 'other: got minus want (half steps)', Math.abs(a - 0.5) <= 0.3 || Math.abs(a - 1.5) <= 0.3 ? `${sg}a quarter tone (0.5 / 1.5)` : Math.abs(a - 1) <= 0.3 ? `${sg}1` : Math.abs(a - 2) <= 0.3 ? `${sg}2` : Math.abs(a - 5) <= 0.3 ? `${sg}5` : Math.abs(a - 7) <= 0.3 ? `${sg}7` : 'other');
    if (x.nokey) inc(part, 'other: in the chromatic drill (nokey)', 'yes');
    else { inc(part, 'other: in the chromatic drill (nokey)', 'no'); inc(part, 'other: got minus want, outside the drill', Math.abs(a - 0.5) <= 0.3 || Math.abs(a - 1.5) <= 0.3 ? `${sg}a quarter tone` : Number.isInteger(Math.round(d)) && Math.abs(a - Math.round(a)) <= 0.3 ? `${sg}${Math.round(a)}` : 'other'); }
    const bm = bassAt(w.t) != null ? BASS[Math.round(w.midi)] : null;
    inc(part, 'other: the wrong name is', prev && Math.abs(best.midi - prev.midi) <= 0.3 ? 'the true note before it (still ringing)' : bm != null && Math.abs(best.midi - bm) <= 0.3 ? 'the bass under it' : 'neither');
    inc(part, 'other: sure', best.sure ? 'sure (main)' : 'unsure (g)'); inc(part, 'other: register', low); inc(part, 'other: copy', copy);
    if (best.votes) for (const rd of READERS) {
      const v = best.votes[rd]; if (v == null) { inc(part, `other: reader ${rd} voted`, 'not asked'); continue; }
      inc(part, `other: reader ${rd} voted`, Math.abs(v - best.midi + sh) <= 0.3 || Math.abs(v + 12 - best.midi + sh) <= 0.3 ? 'the wrong name' : Math.abs(v - w.midi + sh) <= 0.3 ? 'the right name' : 'a third name');
    } else inc(part, 'other: reader votes', 'not aligned');
  });
  // A: each added pick (made only)
  if (part === 'made' && want.length) {
    const lo = want[0].t - 0.1, hi = want[want.length - 1].t + 0.1, known = [...want.map((w) => w.t), ...(x.bass || [])];
    for (const g of got.filter((g) => g.t >= lo && g.t <= hi && !known.some((t) => Math.abs(t - g.t) <= 0.06))) {
      bump('added', x.id);
      const before = want.filter((w) => w.t < g.t).pop(), dist = Math.min(...want.map((w) => Math.abs(w.t - g.t))), bAfter = (x.bass || []).some((b) => g.t - b > 0.06 && g.t - b <= 0.15);
      inc(part, 'added: where', before && g.t - before.t <= 0.15 ? 'a double: 60-150 ms after a true note' : bAfter ? '60-150 ms after a bass pick' : dist <= 0.3 ? '150-300 ms from a true note' : 'nothing within 300 ms');
      const dd = before ? Math.abs(g.midi - before.midi) : null;
      inc(part, 'added: its name against the true note before', dd == null ? 'no note before' : dd <= 0.3 ? 'same name' : Math.abs(dd - 12) <= 0.3 ? 'an octave' : Math.abs(dd - 7) <= 0.3 || Math.abs(dd - 5) <= 0.3 ? 'a fifth (or fourth)' : 'other');
      inc(part, 'added: sure', g.sure ? 'sure (main)' : 'unsure (g)');
      // one pick, counted twice: an added pick with a missed true note within 200 ms (the pick found away from the truth)
      const mw = missedNotes.filter((w) => Math.abs(g.t - w.t) <= 0.2).sort((a, b) => Math.abs(g.t - a.t) - Math.abs(g.t - b.t))[0];
      if (!mw) inc(part, 'one pick, counted twice: added with a missed true note within 200 ms', 'no'); else {
        inc(part, 'one pick, counted twice: added with a missed true note within 200 ms', 'yes');
        const ms = 1000 * (g.t - mw.t), lo = Math.floor(ms / 20) * 20;
        inc(part, 'one pick, counted twice: pick minus truth (ms, 20 ms steps)', `${lo}..${lo + 20}`);
        inc(part, 'one pick, counted twice: name', Math.abs(g.midi - mw.midi) <= 0.3 ? 'same name' : 'another name');
      }
    }
  }
  // B: sure notes. A detected note is right when a true note within 60 ms has its exact name; "no truth" = no true
  // note within 60 ms (for made: added; for real: the chart may leave a flick out)
  const b = (B[part] ||= { notes: 0, sure: 0, sureRight: 0, sureNo: 0, unsure: 0, unsureRight: 0, unsureNo: 0, addedSure: 0, recs: [] });
  const verdict = (g) => { const near = want.filter((w) => Math.abs(w.t - g.t) <= 0.06); return !near.length ? 'none' : near.some((w) => Math.abs(w.midi - g.midi) <= 0.3) ? 'right' : 'wrong'; };
  got.forEach((g) => { g.v = verdict(g); b.notes++; if (g.sure) { b.sure++; if (g.v === 'right') b.sureRight++; if (g.v === 'none') b.sureNo++; } else { b.unsure++; if (g.v === 'right') b.unsureRight++; if (g.v === 'none') b.unsureNo++; } });
  if (part === 'made') b.addedSure += got.filter((g) => g.sure && g.v === 'none').length;
  // the stretch of 8-12 s with the most sure notes, at least 4 different sure names; its RIGHT is over its sure notes
  // (the ones the app would vouch for). With no unsure note allowed inside, such a stretch existed in only 5 of the 40
  // made recordings (2026-11-30), so unsure notes may sit in it.
  let best = null;
  for (let s = 0; s < got.length; s++) for (let e = s; e < got.length && got[e].t - got[s].t <= 12; e++) {
    if (got[e].t - got[s].t < 8) continue;
    const run = got.slice(s, e + 1).filter((g) => g.sure), names = new Set(run.map((g) => Math.round(g.midi * 2)));
    if (names.size >= 4 && (!best || run.length > best.length)) best = run;
  }
  const pr = (a) => { const j = a.filter((g) => g.v !== 'none'); return j.length ? j.filter((g) => g.v === 'right').length / j.length : null; };
  const wins = []; for (let t = got.length ? got[0].t : 0; got.length && t <= got[got.length - 1].t; t += 10) { const w = got.filter((g) => g.t >= t && g.t < t + 10), p = pr(w); if (p != null) wins.push(p); }
  b.recs.push({ id: x.id, stretch: best ? pr(best) : null, len: best ? best.length : 0, avg10: wins.length ? wins.reduce((a, q) => a + q, 0) / wins.length : null });
}

// ---- print
const pc = (a, n) => (n ? (100 * a / n).toFixed(1) + '%' : '-');
console.log(`ERROR TABLE (dev half, analyzer ${hash})${missing.length ? `  not in the cache, left out: ${missing.join(', ')}` : ''}`);
for (const [part, tables] of Object.entries(tot)) {
  console.log(`\n## ${part}`);
  for (const [name, rows] of Object.entries(tables)) {
    const n = name.startsWith('missed: cause') ? (tables['missed: total'] || {}).missed : Object.values(rows).reduce((a, q) => a + q, 0);
    console.log(`${name}: ` + Object.entries(rows).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v} (${pc(v, n)})`).join(' | '));
  }
}
console.log('\n## the ten recordings with the most of each kind');
for (const [kind, ids] of Object.entries(worst)) console.log(`${kind}: ` + Object.entries(ids).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([id, n]) => `${id} ${n}`).join(' ; '));
console.log('\n## sure notes (B)');
for (const [part, b] of Object.entries(B)) {
  const okS = b.sure - b.sureNo, okU = b.unsure - b.unsureNo, st = b.recs.filter((q) => q.stretch != null), a10 = b.recs.filter((q) => q.avg10 != null);
  console.log(`${part.padEnd(6)} ${b.notes} notes found | sure ${pc(b.sure, b.notes)} | RIGHT among sure ${pc(b.sureRight, okS)} (${b.sureNo} sure with no true note) | RIGHT among unsure ${pc(b.unsureRight, okU)} (${b.unsureNo} with no true note)` + (part === 'made' ? ` | added picks that are sure: ${b.addedSure}` : ''));
  console.log(`       surest 8-12 s stretch: found in ${st.length} of ${b.recs.length} recordings, 97% or better in ${st.filter((q) => q.stretch >= 0.97).length}, mean RIGHT ${pc(st.reduce((a, q) => a + q.stretch, 0), st.length)} | every 10 s stretch, mean RIGHT ${pc(a10.reduce((a, q) => a + q.avg10, 0), a10.length)}`);
  console.log('       per recording (stretch RIGHT / its sure notes / 10 s mean): ' + b.recs.map((q) => `${q.id.replace(/^(real|take)__/, '')} ${q.stretch == null ? '-' : Math.round(100 * q.stretch)}/${q.len}/${q.avg10 == null ? '-' : Math.round(100 * q.avg10)}`).join(' ; '));
}
