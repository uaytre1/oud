// RHYTHM (step 3, the owner's order 68: "rhythm should be detected"): the إيقاع of an uploaded recording, read from every
// stroke's time (the reading's `strokes`, STROKES_OUT). The lead, 2026-12-19. Measured first (the team folder's
// Support/State/exam/rhythm/FINDINGS.md): the cycle right on 3 of 3 steady recordings; named right on 3 of 4, the fourth
// "not sure", none wrong.
// The cycle: in 8 s windows, the period in 0.55-2.6 s whose phase-folded strokes are most uneven, the median over windows.
// The name: strokes per cycle N (within 0.4 of a whole number, else not sure): 4 عربي, 3 عربي (the basic form), 5 مقسوم,
// 6 with even gaps نقازي (3 a beat), 6 uneven the five-stroke risha.
import { NOTES } from './notes.js';
export const RHYTHM = { ON: true, WIN: 8, NEAR: 0.4, EVEN: 0.45, MIN_STROKES: 24, AGREE: 0.06, AGREE_SHARE: 0.6 };   // AGREE: a name is sure only when at least AGREE_SHARE of the windows find the same cycle (within 6 %)

const fold = (ts, P, slots = 24) => {
  const h = new Array(slots).fill(0);
  for (const t of ts) h[Math.floor(((t / P) % 1) * slots) % slots]++;
  return h;
};
const uneven = (ts, P, slots = 24) => {
  const h = fold(ts, P, slots), n = ts.length || 1, e = n / slots;
  return Math.sqrt(h.reduce((s, x) => s + (x - e) ** 2, 0) / slots) / e / Math.sqrt(slots - 1);
};
const median = (a) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[b.length >> 1] : null; };

export function readRhythm(strokes, opt = RHYTHM) {
  const T = (strokes || []).filter((t) => Number.isFinite(t)).sort((a, b) => a - b);
  if (!opt.ON || T.length < opt.MIN_STROKES) return null;
  const best = [];
  for (let a = T[0]; a + opt.WIN <= T[T.length - 1] + 0.01; a += opt.WIN / 2) {
    const W = T.filter((t) => t >= a && t < a + opt.WIN).map((t) => t - a);
    if (W.length < 8) continue;
    let top = -1, at = null;
    for (let ms = 550; ms <= 2600; ms += 5) { const c = uneven(W, ms / 1000); if (c > top) { top = c; at = ms / 1000; } }
    best.push(at);
  }
  const P = median(best);
  if (!P) return null;
  const agree = best.filter((x) => Math.abs(x - P) <= opt.AGREE * P).length / best.length;   // the cycle must hold across the recording
  const per = T.length / ((T[T.length - 1] - T[0]) / P), N = Math.round(per), near = Math.abs(per - N) <= opt.NEAR && agree >= opt.AGREE_SHARE;
  const ioi = []; for (let i = 1; i < T.length; i++) { const g = T[i] - T[i - 1]; if (g >= 0.03 && g <= P) ioi.push(g); }
  const mean = ioi.reduce((s, g) => s + g, 0) / (ioi.length || 1);
  const cv = ioi.length ? Math.sqrt(ioi.reduce((s, g) => s + (g - mean) ** 2, 0) / ioi.length) / mean : 0;
  let name = null, words = null;
  if (near && N === 4) { name = 'arabi'; words = 'عربي'; }
  else if (near && N === 3) { name = 'arabi'; words = 'عربي'; }
  else if (near && N === 5) { name = 'maqsum'; words = 'مقسوم'; }
  else if (near && N === 6 && cv < opt.EVEN) { name = 'naqqazi'; words = 'نقازي'; }
  else if (near && N === 6) { name = 'five'; words = 'الريشة الخماسية'; }
  return { cycle: +P.toFixed(3), perCycle: +per.toFixed(2), agree: +agree.toFixed(2), name, words, sure: !!name };
}

/* RHYTHM_2: the rhythm from the ORDER of long and short gaps and from the light stroke, not from a count of strokes. A count alone (readRhythm above) called
   a شعبي song نقازي, a نقازي song عربي and a finger exercise عربي, each time as sure.
   A "round" is the ring of gaps a pattern repeats, whatever stroke it starts on. عربي (شعبي, سامري: the same movement at another speed): two long gaps and
   two short ones, measured at 29, 29, 21, 21 % of the round in a teacher's lessons and nearly the same in five songs by five players. Every 8 s of the
   recording is laid on each round AND on common rounds that have no name (even strokes, long-short, 2-1-1 ...). Something is said only when one round
   explains a stretch of 16 s or more far better than every other one (LEAD, natural log: 6 = 400 to 1), each of its strokes is really there in most rounds
   (FILL), and such stretches fill a third of the playing. Nothing here changes a note.
   THE LIGHT STROKE: the round of عربي is also the round of جورجينا (3-2-2-3 of ten), so the gaps alone never name it. In عربي the stroke between the two short
   gaps is the up stroke and the softest of the four; so the name is given only when that stroke is softer than the mean of the others, surely softer than
   two of them and as soft as the third, by the notes' own levels (LIGHT, LIGHT_GAP, LIGHT_TIE); in جورجينا it is the second strong one. Otherwise only what is true of both is said: four strokes a round, long, long, short, short.
   مقسوم (MAQSUM2, off: only one real recording of it, the one the rule was built on; it needs two more that a person has named): its round of gaps (1-2-1-2-2 of eight) is the best of all rounds in every window, AND the low string falls on its two دم, the first and
   the fourth stroke, and on no other; بلدي and سعيدي have the same gaps with other low strokes and stay without a name.
   NOT NAMED ON PURPOSE, only described: three strokes a beat (شعبي and نقازي are both played so, at the same speed), four quick strokes and two slow ones (عربي with
   a tremolo in it, or the five-stroke risha), even strokes (EVEN_SAY: رومبا, an exercise, or عربي played evenly). */
export const RHYTHM_2 = {
  ON: true,
  WIN: 8, HOP: 4, MIN_N: 14, SIG: 0.018, EPS: 0.15, CUT: 0.0075, STEP: 0.005,
  FIT: 0.3, SAME: 0.1, LEAD: 6, FILL: 0.5, NEAR: 0.045, WINDOWS: 3, COVER: 0.34, SHARE: 0.6,
  BEND: 0.12, STIFF: 60, REACH: 0.09,   /* the chain of rounds: how far one round may leave the speed of its moment, what that costs, how near a stroke must be to its place */
  LIGHT: -1.5, LIGHT_N: 8, LIGHT_GAP: 1, LIGHT_TIE: 0.5, LIGHT_SE: 3,   /* the light stroke: dB under the mean of the others, in how many rounds at least; dB under two of them at least; dB over the third at most; how many times its own error */
  MAQSUM2: false, MQ_LEAD: 3, MQ_LOW: 0.4, MQ_OFF: 0.2, MQ_N: 6,   /* مقسوم: how far its round leads, the low string on its two دم at least, on each other stroke at most, rounds at least */
  EVEN_SAY: true, EVEN_FILL: 0.8,   /* even strokes: how full the row must be */
  LOW: 5,   /* a low note: half steps under the middle of the round's others */
};
/* where a round's strokes fall, counted from the stroke the chain starts on. عربي starts on the low stroke (دم) */
export const ROUND_PLACES = { arabi: [0, 0.3, 0.5, 0.7], five: [0, 0.11, 0.22, 0.33, 0.44, 0.73], three: [0, 0.4, 0.7], maqsum: [0, 0.125, 0.375, 0.5, 0.75] };
const places = (gaps) => { const s = gaps.reduce((a, b) => a + b, 0); let x = 0; return gaps.map((g) => { const y = x / s; x += g; return y; }); };
const longShortShort = (a) => places([a, (1 - a) / 2, (1 - a) / 2]);
/* id: the pattern (several shapes may share one); p: where its strokes fall in the round (0 to 1); lo, hi: how many seconds a round may take */
const ROUNDS = [
  ...[1.25, 1.4, 1.55, 1.7].map((r) => ({ id: 'arabi', p: places([r, r, 1, 1]), lo: 0.62, hi: 1.4 })),
  ...[0.37, 0.4, 0.43].map((a) => ({ id: 'arabi', p: longShortShort(a), lo: 0.8, hi: 1.4 })),
  ...[0.37, 0.4, 0.43].map((a) => ({ id: 'three', p: longShortShort(a), lo: 0.42, hi: 0.64 })),
  ...[2.3, 2.6, 3].map((r) => ({ id: 'five', p: places([1, 1, 1, 1, r, r]), lo: 0.65, hi: 1.3 })),
  { id: 'maqsum', p: places([1, 2, 1, 2, 2]), lo: 0.9, hi: 3 },
  { id: 'even', p: [0], lo: 0.09, hi: 1.4 },
  ...[1.25, 1.5, 2, 3].map((r) => ({ id: 'pair', p: places([r, 1]), lo: 0.25, hi: 1.4 })),
  { id: '211', p: places([2, 1, 1]), lo: 0.4, hi: 2.6 },
  { id: '332', p: places([3, 3, 2]), lo: 0.4, hi: 2.6 },
  { id: '2211', p: places([2, 2, 1, 1]), lo: 0.62, hi: 2.8 },
  /* near neighbours of عربي's round: the seven (3-2-2), the nine (2-2-2-3) and 3-2-2-1; in less than 0.75 s they are no such bar */
  { id: '322', p: places([3, 2, 2]), lo: 0.75, hi: 2.6 },
  { id: '2223', p: places([2, 2, 2, 3]), lo: 0.75, hi: 2.6 },
  { id: '3221', p: places([3, 2, 2, 1]), lo: 0.75, hi: 2.6 },
  { id: '1112', p: places([1, 1, 1, 2]), lo: 0.4, hi: 2.6 },
  { id: '11112', p: places([1, 1, 1, 1, 2]), lo: 0.4, hi: 2.6 },
  { id: '111122', p: places([1, 1, 1, 1, 2, 2]), lo: 0.5, hi: 2.6 },
];
const TOLD = ['arabi', 'five', 'three'], IDS = [...TOLD, 'even', 'pair', '211', '332', '322', '2223', '3221', '1112', '11112', '111122', '2211', 'maqsum'];   /* the quick ones first: the first rival that wins ends the search */
const WORDS = { arabi: 'عربي', maqsum: 'مقسوم' };
/* the log chance of a stroke at every place of the circle: a bell on each of the round's strokes, plus a small chance anywhere */
function circle(memo, i, P, o) {
  const q = Math.round(Math.log(P) / 0.04), key = i * 1000 + q + 500;
  if (memo.has(key)) return memo.get(key);
  const len = Math.exp(q * 0.04), pos = ROUNDS[i].p, s = o.SIG / len, B = Math.max(8, Math.ceil(len / o.CUT));
  const k = 1 / (Math.sqrt(2 * Math.PI) * s * pos.length), g = new Float64Array(B * 2);
  for (let b = 0; b < B; b++) {
    let v = 0;
    for (const p of pos) { let d = Math.abs((b + 0.5) / B - p); if (d > 0.5) d = 1 - d; v += Math.exp(-0.5 * (d / s) ** 2); }
    g[b] = g[b + B] = Math.log(o.EPS + (1 - o.EPS) * k * v);
  }
  const top = new Float64Array(B * 2);   /* the best of four neighbouring starts: a quick way to pass over the ones that cannot win */
  for (let b = 0; b < B; b++) top[b] = top[b + B] = Math.max(g[b], g[(b + B * 2 - 2) % B], g[(b + B * 2 - 4) % B], g[(b + B * 2 - 6) % B]);
  const c = { g, top, B };
  memo.set(key, c);
  return c;
}
/* the best one pattern can do on these strokes: s, the mean log per stroke (0 = no better than strokes anywhere); P, seconds a round; ph, where it starts */
function bestRound(memo, x, id, o, lo = 0, hi = Infinity) {
  const n = x.length, u = new Int32Array(n);
  let top = { s: -Infinity };
  const at = (i, P) => {
    const { g, top: most, B } = circle(memo, i, P, o);
    for (let k = 0; k < n; k++) u[k] = Math.floor(((x[k] / P) % 1) * B) + B;
    for (let from = 0; from < B; from += 8) {
      let s = 0;
      for (let k = 0; k < n; k++) s += most[u[k] - from];
      if (s + 1e-6 < top.s) continue;   /* none of these four starts can be better */
      for (let ph = from; ph < from + 8 && ph < B; ph += 2) {
        s = 0;
        for (let k = 0; k < n; k++) s += g[u[k] - ph];
        if (s > top.s) top = { s, P, i, ph: ph / B };
      }
    }
  };
  ROUNDS.forEach((r, i) => { if (r.id === id) for (let P = Math.max(lo, r.lo); P <= Math.min(hi, r.hi); P *= 1 + o.STEP) at(i, P); });
  const { P, i } = top;
  for (let f = -4; f <= 4; f++) if (f) at(i, P * (1 + f * o.STEP / 5));
  return { ...top, s: top.s / n };
}
/* the share of the rounds in which the round's rarest stroke was really played */
function rarest(x, w, o) {
  const pos = ROUNDS[w.i].p, seen = pos.map(() => new Set());
  for (const t of x) { const c = t / w.P - w.ph; pos.forEach((p, k) => { const r = Math.round(c - p); if (Math.abs(c - p - r) * w.P <= o.NEAR) seen[k].add(r); }); }
  return Math.min(...seen.map((s) => s.size)) / (o.WIN / w.P);
}
/* the best chain of rounds over one stretch: every round has a start and a length, its strokes should fall on the pattern's places (pos), and its length
   should stay near the speed of that moment (speed: [[time, seconds a round], ...]). Solved for the whole stretch at once, every 5 ms, so one odd round
   cannot shift the others. → the start of every round and, last, the end of the last one */
export function roundChain(T, from, to, speed, pos, opt = RHYTHM_2) {
  const o = { ...RHYTHM_2, ...opt }, H = 0.005, n = Math.ceil((to - from) / H) + 1, x = T.filter((t) => t >= from && t <= to).map((t) => (t - from) / H), all = speed.map((s) => s[1]);
  const lo = Math.max(2, Math.round(Math.min(...all) * (1 - o.BEND) / H)), hi = Math.round(Math.max(...all) * (1 + o.BEND) / H), tab = [];
  for (let L = lo; L <= hi; L++) {
    const P = L * H, k = P / (Math.sqrt(2 * Math.PI) * 0.022 * pos.length), a = new Float64Array(L);
    for (let i = 0; i < L; i++) { let v = 0; for (const p of pos) { let d = Math.abs((i + 0.5) / L - p); if (d > 0.5) d = 1 - d; v += Math.exp(-0.5 * (d * P / 0.022) ** 2); } a[i] = Math.log(o.EPS + (1 - o.EPS) * k * v); }
    tab.push(a);
  }
  const best = new Float64Array(n + hi + 1).fill(-Infinity), back = new Int32Array(n + hi + 1).fill(-1);
  for (let i = 0; i < Math.min(hi, n); i++) best[i] = 0;
  let k0 = 0, s0 = 0;
  for (let i = 0; i < n; i++) {
    while (k0 < x.length && x[k0] < i) k0++;
    while (s0 + 1 < speed.length && Math.abs(speed[s0 + 1][0] - from - i * H) <= Math.abs(speed[s0][0] - from - i * H)) s0++;
    if (best[i] === -Infinity) continue;
    const P0 = speed[s0][1], a = Math.max(lo, Math.round(P0 * (1 - o.BEND) / H)), b = Math.min(hi, Math.round(P0 * (1 + o.BEND) / H));
    for (let L = a; L <= b; L++) {
      const g = tab[L - lo]; let s = best[i] - o.STIFF * ((L * H - P0) / P0) ** 2;
      for (let k = k0; k < x.length && x[k] < i + L; k++) s += g[Math.floor(x[k] - i)];
      if (s > best[i + L]) { best[i + L] = s; back[i + L] = i; }
    }
  }
  let end = Math.max(0, n - hi);
  for (let i = end; i < best.length; i++) if (best[i] > best[end]) end = i;
  const at = [];
  for (let i = end; i >= 0; i = back[i]) at.push(from + i * H);
  return at.reverse();
}
/* two clear stretches can share 4 s (their windows overlap): the later one then starts after the earlier one's last round, so no stroke is counted twice */
function apart(chains) {
  let end = -Infinity;
  return chains.map((c) => { const i = c.findIndex((t) => t >= end - 0.05), kept = i < 0 ? [] : c.slice(i); if (kept.length > 1) end = kept[kept.length - 1]; return kept; }).filter((c) => c.length > 1);
}
/* the stroke at every place of every round (its time, or null) */
export function roundStrokes(T, at, pos, opt = RHYTHM_2) {
  const reach = opt.REACH || RHYTHM_2.REACH;
  return at.slice(0, -1).map((t0, i) => {
    const P = at[i + 1] - t0, got = pos.map(() => null);
    for (const t of T) {
      const f = (t - t0) / P; if (f < -reach || f >= 1 - reach) continue;
      let k = 0; pos.forEach((p, j) => { if (Math.abs(f - p) < Math.abs(f - pos[k])) k = j; });
      if (Math.abs(f - pos[k]) <= reach && (got[k] === null || Math.abs(f - pos[k]) < Math.abs((got[k] - t0) / P - pos[k]))) got[k] = t;
    }
    return got;
  });
}
/* how light one stroke of the round is: its level against the mean of the round's other strokes (rounds with at least two others). → { by, err, n, there } */
export function lightStroke(rounds, place, loud) {
  const d = [], full = rounds.filter((g) => g.filter((t) => t !== null).length >= 3); let there = 0;
  for (const g of full) {
    if (g[place] === null) continue; there++;
    const mine = loud(g[place]), rest = g.filter((t, i) => i !== place && t !== null).map(loud).filter((v) => v !== null);
    if (mine !== null && rest.length >= 2) d.push(mine - rest.reduce((a, b) => a + b, 0) / rest.length);
  }
  const n = d.length, by = n ? d.reduce((a, b) => a + b, 0) / n : 0, err = n > 1 ? Math.sqrt(d.reduce((a, b) => a + (b - by) ** 2, 0) / (n - 1) / n) : Infinity;
  return { by, err, n, there: full.length ? there / full.length : 0 };
}
/* one stroke of the round against each other one, inside the same round: [{ by, err, n }, ...] in dB, null at its own place */
export function against(rounds, place, loud) {
  return (rounds[0] || []).map((_, k) => {
    if (k === place) return null;
    const d = []; for (const g of rounds) if (g[place] !== null && g[k] !== null) { const a = loud(g[place]), b = loud(g[k]); if (a !== null && b !== null) d.push(a - b); }
    const n = d.length, by = n ? d.reduce((a, b) => a + b, 0) / n : 0;
    return { by, err: n > 1 ? Math.sqrt(d.reduce((a, b) => a + (b - by) ** 2, 0) / (n - 1) / n) : Infinity, n };
  });
}
/* the share of rounds in which each place carries the round's low note. → [share, ...] and n, the rounds counted (three strokes with a pitch) */
export function lowStrokes(rounds, pitch, half = RHYTHM_2.LOW) {
  const mid = (a) => { const b = [...a].sort((x, y) => x - y); return b[b.length >> 1]; }, low = [], have = [], R = rounds.map((g) => g.map((t) => (t === null ? null : pitch(t)))).filter((g) => g.filter((m) => m !== null).length >= 3);
  (rounds[0] || []).forEach((_, i) => { low[i] = have[i] = 0; for (const g of R) if (g[i] !== null) { have[i]++; if (mid(g.filter((m, k) => k !== i && m !== null)) - g[i] >= half) low[i]++; } });
  return { share: low.map((x, i) => (have[i] ? x / have[i] : 0)), n: R.length };
}
/* what was struck at a stroke's time: the loudest level and the lowest pitch of its notes (a stroke on two strings is written as two notes), or null */
const struck = (notes, levels) => {
  const N = notes || [], L = levels && levels.length === N.length ? levels : null;
  const at = (t, take) => {
    let a = 0, b = N.length;
    while (a < b) { const m = (a + b) >> 1; if (N[m][0] < t - 0.02) a = m + 1; else b = m; }
    let v = null; for (let i = a; i < N.length && N[i][0] <= t + 0.02; i++) v = take(i, v);
    return v;
  };
  return {
    loud: (t) => (L ? at(t, (i, v) => (Number.isFinite(L[i]) && (v === null || L[i] > v) ? L[i] : v)) : null),
    pitch: (t) => at(t, (i, v) => { const m = NOTES[N[i][1]] && NOTES[N[i][1]].midi; return Number.isFinite(m) && (v === null || m < v) ? m : v; }),
  };
};
/* the strokes and the notes of a reading should run on one clock, but when the reader cuts the start (moveOrigin, js/align-reading.js) it moved the notes and not
   the strokes: 10 of 30 saved readings were 0.18 to 2.6 s apart. → how much later the strokes' clock is (0 when they agree, or when it cannot be told) */
export function clockShift(strokes, notes) {
  const N = (notes || []).map((n) => n[0]).filter(Number.isFinite), S = strokes; if (N.length < 8 || S.length < 8) return 0;
  const on = (d) => { let k = 0, j = 0; for (const t of N) { while (j < S.length && S[j] < t + d - 0.0015) j++; if (j < S.length && S[j] <= t + d + 0.0015) k++; } return k; };
  const now = on(0); if (now >= 0.6 * N.length) return 0;
  let best = now, by = 0; for (const s of S.slice(0, 60)) for (const t of N.slice(0, 4)) { const k = on(s - t); if (k > best) { best = k; by = s - t; } }
  return best >= 0.8 * N.length ? by : 0;
}
/* → { v: 2, name, words, risha, cycle, cover, sure, why } or null when there are too few strokes. name and words: a rhythm that is sure ('arabi', 'maqsum').
   risha: what the strokes do when no name is sure ('three' a beat, 'four' a round, 'five': four quick and two slow, 'even'). cycle: seconds a round (even: a stroke).
   opt.notes and opt.levels: the reading's notes and their levels, only read, for the light stroke and the low string. */
export function readRhythm2(strokes, opt = RHYTHM_2) {
  const o = { ...RHYTHM_2, ...opt }, T0 = (strokes || []).filter((t) => Number.isFinite(t)).sort((a, b) => a - b), late = clockShift(T0, o.notes), T = late ? T0.map((t) => t - late) : T0, memo = new Map(), W = [];   /* from here on everything is in the notes' clock */
  for (let a = T[0]; a + o.WIN <= T[T.length - 1] + 0.5; a += o.HOP) {
    const x = T.filter((t) => t >= a && t < a + o.WIN).map((t) => t - a), f = {};
    if (x.length >= o.MIN_N) for (const id of TOLD) { f[id] = bestRound(memo, x, id, o); f[id].fill = rarest(x, f[id], o); }
    W.push({ a, x, f: x.length >= o.MIN_N ? f : null });
  }
  const played = W.filter((w) => w.f).length;
  if (!played) return null;
  const runs = [];
  const close = (id, run) => {
    if (run.length < o.WINDOWS) return;
    const P = median(run.map((w) => w.f[id].P)), fill = median(run.map((w) => w.f[id].fill));
    let lead = Infinity, over = null;   /* the lead over the rival that explains this whole stretch best; the first rival that is too near ends it */
    if (fill >= o.FILL) for (const g of IDS) {
      if (g === id) continue;
      const q = run.reduce((z, w) => z + w.x.length * (w.f[id].s - (w.f[g] ||= bestRound(memo, w.x, g, o)).s) * o.HOP / o.WIN, 0);
      if (q < lead) { lead = q; over = g; }
      if (lead < o.LEAD) break;
    }
    const kept = fill >= o.FILL && lead >= o.LEAD;
    if (kept) runs.push({ id, n: run.length, P, from: run[0].a, to: run[run.length - 1].a + o.WIN, speed: run.map((w) => [w.a + o.WIN / 2, w.f[id].P]) });
    if (o.log) o.log({ id, from: run[0].a, to: run[run.length - 1].a + o.WIN, P, lead, over, fill, kept });   /* tests only */
  };
  for (const id of TOLD) {
    let run = [];
    for (const w of W) {
      const ok = w.f && w.f[id].s >= o.FIT, last = run[run.length - 1];
      if (run.length && (!ok || Math.abs(w.f[id].P - last.f[id].P) > o.SAME * w.f[id].P)) { close(id, run); run = []; }
      if (ok) run.push(w);
    }
    close(id, run);
  }
  const none = (why) => ({ v: 2, name: null, words: null, risha: null, cycle: null, cover: 0, sure: false, why }), hit = struck(o.notes, o.levels);
  const lightest = (R) => { const a = against(R, 2, hit.loud).filter(Boolean); return a.filter((x) => x.n >= o.LIGHT_N && x.by <= -o.LIGHT_GAP && x.by + 2 * x.err < 0).length >= 2 && a.every((x) => x.by <= o.LIGHT_TIE); };
  /* even strokes: asked only when nothing else was clear, so it can never change what was found */
  const steady = (why) => {
    if (!o.EVEN_SAY) return none(why);
    let run = [], n = 0, long = [];
    const end = () => { if (run.length >= o.WINDOWS) { n += run.length; if (run.length > long.length) long = run; } run = []; };
    for (const w of W) {
      const b = w.f && (w.f.even ||= bestRound(memo, w.x, 'even', o)), last = run[run.length - 1], ok = b && b.s >= o.FIT && rarest(w.x, b, o) >= o.EVEN_FILL && IDS.every((g) => g === 'even' || (w.f[g] ||= bestRound(memo, w.x, g, o)).s <= b.s);
      if (!ok || (last && Math.abs(b.P - last) > o.SAME * b.P)) end();
      if (ok) run.push(b.P);
    }
    end();
    return n / played < o.COVER ? none(why) : { v: 2, name: null, words: null, risha: 'even', cycle: +median(long).toFixed(3), cover: +(n / played).toFixed(2), sure: true, why: 'clear' };
  };
  const twoDum = (why) => {
    if (!o.MAQSUM2 || !o.notes) return steady(why);
    let run = [], best = [];
    for (const w of W) {
      const b = w.f && bestRound(memo, w.x, 'maqsum', o), last = run[run.length - 1], ok = b && b.s >= o.FIT && rarest(w.x, b, o) >= o.FILL && IDS.every((g) => g === 'maqsum' || (w.f[g] ||= bestRound(memo, w.x, g, o)).s <= b.s);
      if (!ok || (last && Math.abs(b.P - last.P) > o.SAME * b.P)) run = [];
      if (ok) { run.push({ w, P: b.P, s: b.s }); if (run.length > best.length) best = [...run]; }
    }
    if (best.length < o.WINDOWS || best.length / played < o.COVER) return steady(why);
    const lead = Math.min(...IDS.filter((g) => g !== 'maqsum').map((g) => best.reduce((q, { w, s }) => q + w.x.length * (s - w.f[g].s) * o.HOP / o.WIN, 0)));
    const c = roundChain(T, best[0].w.a, Math.min(best[best.length - 1].w.a + o.WIN, T[T.length - 1] + 0.1), best.map((b) => [b.w.a + o.WIN / 2, b.P]), ROUND_PLACES.maqsum, o), low = lowStrokes(roundStrokes(T, c, ROUND_PLACES.maqsum, o), hit.pitch, o.LOW);
    if (o.log) o.log({ maqsum: lead, low });   /* tests only */
    if (lead < o.MQ_LEAD || low.n < o.MQ_N || !low.share.every((x, i) => (i === 0 || i === 3 ? x >= o.MQ_LOW : x <= o.MQ_OFF))) return steady(why);
    return { v: 2, name: 'maqsum', words: WORDS.maqsum, risha: null, cycle: +median(best.map((b) => b.P)).toFixed(3), cover: +(best.length / played).toFixed(2), sure: true, why: 'clear' };
  };
  if (!runs.length) return twoDum('no stretch is clear');
  const count = (id) => runs.reduce((q, r) => q + (r.id === id ? r.n : 0), 0), id = [...TOLD].sort((a, b) => count(b) - count(a))[0], all = runs.reduce((q, r) => q + r.n, 0);
  if (count(id) / all < o.SHARE) return none('two rhythms');
  if (count(id) / played < o.COVER) return twoDum('only in a small part');
  const mine = runs.filter((r) => r.id === id), cycle = [...mine].sort((a, b) => b.n - a.n)[0].P;   /* the speed of its longest stretch */
  const said = { cycle: +cycle.toFixed(3), cover: +(count(id) / played).toFixed(2), sure: true, why: 'clear' };
  if (id !== 'arabi') return { v: 2, name: null, words: null, risha: id, ...said };
  const at = apart(mine.map((r) => roundChain(T, r.from, Math.min(r.to, T[T.length - 1] + 0.1), r.speed, ROUND_PLACES[id], o)));
  const R = at.flatMap((c) => roundStrokes(T, c, ROUND_PLACES.arabi, o)), light = lightStroke(R, 2, hit.loud), soft = light.n >= o.LIGHT_N && light.by <= o.LIGHT && light.by + o.LIGHT_SE * light.err < 0 && lightest(R);
  if (o.log) o.log({ soft, light, each: against(R, 2, hit.loud) });   /* tests only */
  return soft ? { v: 2, name: 'arabi', words: WORDS.arabi, risha: null, ...said } : { v: 2, name: null, words: null, risha: 'four', ...said, why: light.n >= o.LIGHT_N ? 'the light stroke is not there' : 'the levels are not known' };
}
/* what the song page says of an upload's rhythm, '' when there is nothing sure to say. A name only when it is sure; else what the strokes do, in plain words.
   RHYTHM_2 keeps its reading in a field of its own (rhythm2), so with the switch off a song says what it said before. A song saved before it says nothing: its
   name came from the count alone, which was wrong more often than right */
const SAYS = { three: '3 strokes a beat', four: '4 strokes a round: long, long, short, short', five: '6 strokes a round: 4 quick, 2 slow' };
export function rhythmSaid(song) {
  if (!RHYTHM_2.ON) return song.rhythm && song.rhythm.sure ? 'إيقاع ' + song.rhythm.words : '';
  const r = song.rhythm2;
  if (!r || !r.sure) return '';
  if (r.name) return 'Rhythm: ' + r.words +   /* an English word first: js/note-name.js draws Arabic words with only a dot between them as one right-to-left run, so "on ري · إيقاع عربي" came out swapped */
    (r.name === 'arabi' ? ' (usually down, down, down, up)' : '');
  return r.risha === 'even' ? `Even strokes, about ${Math.max(1, Math.round(1 / r.cycle))} a second` : SAYS[r.risha] || '';
}
