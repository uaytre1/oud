// TREM_TRUE (2026-12-23, Claude; found while checking whether Listen plays what the page shows, team folder T80 / C2).
// THE FAULT: a tremolo chip may say ×17 where the player picked five times. The Ear (js/ear.js earTrem) gives a span its way when
// the app's sound with those strokes is closer to the recording; nobody counted the picks. Four chips in five songs: three false.
// THE RULE: count the picks really heard in the span; under SHARE of the strokes the chip would claim, the span loses its way, so
// the page shows its notes as they are written (js/library.js TREM_SHOW shows, and js/plucks.js plays, only a span with a way).
// No note is added, moved, renamed or removed.
// A pick = a sudden rise of 1.5 to 9 kHz (24 ms windows, 3 ms steps, against the sound 12 ms before) over the span's own floor
// (middle + 4 x the middle distance from it) and the highest within 24 ms.
// The count is trusted only where the counter hears the ordinary notes around it: of the sure notes within NEAR s, outside every
// span and not the repeat of one ('r', a softer pick), at least CLEAR (and at least NOTES of them) must have a pick of their own. In noise, or under a drum, it takes nothing back.
// Measured (exam/trem-truth-2026-12-23): 24 tremolos with known strokes 54 to 144 % heard (one string: 75 % or more), known real
// ones by players 55 to 75 %; false ones 6 to 35 %. Under noise and drums 6 of 29 true ones fell under SHARE, with 58 to 71 % of
// the notes around them heard; clear recordings 91 to 100 %. ON false: every way The Ear gives stays.
export const TREM_TRUE = { ON: true, SHARE: 0.45, NEAR: 3, CLEAR: 0.85, NOTES: 5 };

const SR = 22050, H = 66, W = 264, N = 512, B0 = Math.ceil(1500 * N / SR), B1 = Math.floor(9000 * N / SR);
const COS = Float64Array.from({ length: N / 2 }, (_, i) => Math.cos(2 * Math.PI * i / N)), SIN = Float64Array.from({ length: N / 2 }, (_, i) => -Math.sin(2 * Math.PI * i / N));
const HANN = Float64Array.from({ length: W }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (W - 1))), REV = Uint16Array.from({ length: N }, (_, i) => { let r = 0; for (let b = 1, j = i; b < N; b <<= 1, j >>= 1) r = (r << 1) | (j & 1); return r; });
function logBand(y, at) {
  const re = new Float64Array(N), im = new Float64Array(N), out = new Float64Array(B1 - B0 + 1);
  for (let i = 0; i < W; i++) re[REV[i]] = (y[at + i] || 0) * HANN[i];
  for (let len = 2; len <= N; len <<= 1) { const h = len >> 1, st = N / len; for (let i = 0; i < N; i += len) for (let j = 0; j < h; j++) { const c = COS[j * st], s = SIN[j * st], a = i + j, b = a + h, x = re[b] * c - im[b] * s, z = re[b] * s + im[b] * c; re[b] = re[a] - x; im[b] = im[a] - z; re[a] += x; im[a] += z; } }
  for (let k = B0; k <= B1; k++) out[k - B0] = Math.log(1e-4 + Math.hypot(re[k], im[k]));
  return out;
}
const middle = (v) => { const s = Float64Array.from(v).sort(), n = s.length; return n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2; };
// the picks heard between a and b (seconds of y, 22050 a second)
export function picksHeard(y, a, b) {
  const s0 = Math.max(0, Math.round((a - 0.6) * SR)), s1 = Math.min(y.length, Math.round((b + 0.6) * SR)), n = Math.floor((s1 - s0 - W) / H);
  if (n < 30) return [];
  const L = Array.from({ length: n }, (_, i) => logBand(y, s0 + i * H)), d = new Float64Array(n - 4);
  for (let i = 0; i < d.length; i++) { let v = 0; for (let k = 0; k < L[i].length; k++) { const x = L[i + 4][k] - L[i][k]; if (x > 0) v += x; } d[i] = v / L[i].length; }
  const m = middle(d), th = m + 4 * middle(d.map((x) => Math.abs(x - m))), out = [];
  for (let i = 3; i < d.length - 3; i++) {
    if (!(d[i] > th)) continue;
    let top = true; for (let j = Math.max(0, i - 8); j <= Math.min(d.length - 1, i + 8) && top; j++) if (d[j] > d[i]) top = false;
    const t = (s0 + (i + 2) * H + W / 2) / SR; if (top && t >= a - 0.02 && t <= b + 0.02) out.push(t);
  }
  return out;
}
// the counter's own check: how many of the sure notes around a span have a pick it hears
export function hearsAround(r, y, sp, K = TREM_TRUE) {
  const st = r.start || 0, T = []; let ok = 0;
  for (const n of r.notes) { const t = n[0]; if (n[3] || t < sp.t0 - K.NEAR || t > sp.t1 + K.NEAR || r.tremolo.some((q) => t >= q.t0 - 0.05 && t <= q.t1 + 0.05) || (T.length && t - T[T.length - 1] <= 0.08)) continue; T.push(t); }
  for (const t of T) if (picksHeard(y, st + t - 0.04, st + t + 0.04).length) ok++;
  return { notes: T.length, share: T.length ? ok / T.length : 0 };
}
// every span with a way, checked against the sound; returns the doubtful ones, out: true = taken back (for the upload's log)
export function tremTrue(r, y, K = TREM_TRUE) {
  const back = [];
  for (const sp of r.tremolo || []) {
    if (!sp.way) continue;
    const claims = sp.way.mode !== 'grid' && sp.times && sp.times.length ? sp.times.length : sp.count || Math.floor((sp.t1 - sp.t0) * sp.rate + 0.5) + 1, st = r.start || 0, P = picksHeard(y, st + sp.t0, st + sp.t1), heard = P.length;
    if (sp.trimmed) {   // TREM_TRIM: what was cut out of a longer claim must stand in the sound without a hole of its own
      const edge = [st + sp.t0, ...P, st + sp.t1], hole = Math.max(...edge.slice(1).map((t, i) => t - edge[i])) * sp.rate;
      if (hole > TREM_TRIM.HOLE) { back.push({ t0: sp.t0, key: sp.key, claims, heard, hole: Math.round(hole * 10) / 10, out: true }); delete sp.way; delete sp.wayRating; continue; }
    }
    if (heard >= K.SHARE * claims) continue;
    const c = hearsAround(r, y, sp, K), clear = c.notes >= K.NOTES && c.share >= K.CLEAR;
    back.push({ t0: sp.t0, key: sp.key, claims, heard, notes: c.notes, share: Math.round(c.share * 100) / 100, out: clear });
    if (clear) { delete sp.way; delete sp.wayRating; }
  }
  return back;
}

// TREM_TRIM (2026-12-23, the printed sheet of a real recording: the player's tremolo began at 30.14 s, the app's at 29.38 s, three
// single notes and a hole of half a second glued to its front; in another song a tremolo of one note ran under three sure notes of
// another pitch): before The Ear judges it, a tremolo of ONE note is cut where its strokes stop (a gap over HOLE strokes and SHORT s)
// and where the player surely picks another note; the longest piece stays, from its first written note on. A piece under LEAST
// strokes is no tremolo: it gets no way, its notes are shown as written. A piece that stays must have its picks in the sound with no
// hole over HOLE strokes (tremTrue; without it a new x8 appeared over a quarter second of silence in one of eleven recordings). Flow tremolos (a key per stroke) are left alone.
// No note is added, moved, renamed or removed. ON false: the whole span, as before.
export const TREM_TRIM = { ON: true, HOLE: 2.5, SHORT: 0.15, NEAR: 0.03, LEAST: 4 };
export function tremTrim(r, pitch, K = TREM_TRIM) {   // pitch: a note's key to its pitch class
  const cut = [];
  for (const sp of r.tremolo || []) {
    delete sp.cut; delete sp.trimmed; if (sp.from === 'flow' || sp.midis || sp.key2 || !(sp.rate > 0)) continue;
    const own = pitch(sp.key), counted = !!(sp.times && sp.times.length), k = sp.count || Math.floor((sp.t1 - sp.t0) * sp.rate + 0.5) + 1, T = counted ? sp.times : Array.from({ length: k }, (_, i) => (sp.start ?? sp.t0) + i / sp.rate);
    const inside = r.notes.filter((n) => n[0] >= sp.t0 - K.NEAR && n[0] <= sp.t1 + K.NEAR), others = inside.filter((n) => n[3] !== 'g' && pitch(n[1]) !== own).map((n) => n[0]), mine = inside.filter((n) => pitch(n[1]) === own).map((n) => n[0]);
    const pieces = [[]];
    T.forEach((t, i) => {
      if (others.some((o) => Math.abs(o - t) <= K.NEAR)) { pieces.push([]); return; }   // that pick is the other note's
      const last = pieces[pieces.length - 1], b = last.length ? T[last[last.length - 1]] : null;
      if (b != null && (t - b > Math.max(K.SHORT, K.HOLE / sp.rate) || others.some((o) => o > b && o < t))) pieces.push([i]); else last.push(i);
    });
    if (pieces.length === 1) continue;
    const live = pieces.map((q) => { const at = q.length ? mine.find((m) => m >= T[q[0]] - K.NEAR && m <= T[q[q.length - 1]] + K.NEAR) : null, prev = q.length ? Math.max(-1, ...others.filter((o) => o < T[q[0]])) : -1; return at == null ? [] : prev >= 0 ? q.filter((i) => T[i] >= at - K.NEAR) : q; });
    const best = live.reduce((a, q) => (q.length > a.length ? q : a), []);
    if (best.length === T.length) continue;
    cut.push({ t0: sp.t0, key: sp.key, strokes: T.length, left: best.length });
    if (best.length < K.LEAST) { sp.cut = true; continue; }
    sp.trimmed = true;
    const a = T[best[0]], b = T[best[best.length - 1]], G = sp.gains && sp.gains.length === T.length ? best.map((i) => sp.gains[i]) : null;
    sp.t0 = Math.max(sp.t0, a - 0.005); sp.t1 = Math.min(sp.t1, b + 0.02); sp.start = a; sp.count = best.length; if (counted) sp.times = best.map((i) => T[i]); if (G) sp.gains = G; else delete sp.gains;
  }
  return cut;
}
