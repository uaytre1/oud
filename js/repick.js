// REPICK (2026-12-18, Builder 1): the same note picked again while it still rings. A re-pick of a ringing string makes only a
// small jump, so the stroke counters (two of three over their bar) miss most of them: in اعبر على جفوني the reader writes 193
// notes and a study found 116 re-picks inside them (Oud Video Maker, jobs/abor/STUDY-2.md, measure 2b). Three witnesses,
// all on the reader's own sound (22050 Hz), for each written note from its start to the next note:
//   1. the note's own partials (1 to 6 times its pitch, a band of +-30 Hz each, 1 ms steps) jump RISE dB or more within 12 ms;
//   2. they jump MARGIN dB more than the bands half-way between the partials (a drum hit or a click raises every band; a pick
//      raises the note's own);
//   3. a treble click (4 to 10 kHz) of TREBLE dB or more within 10 ms;
// and the partials come back to within FLOOR dB of the note's first peak, 50 ms or more after the last stroke.
// Stricter than the study (its rule added about 0.25 false re-picks a second on the exam's made recordings), see the knobs.
// Never inside a tremolo span (its strokes are counted there already), never on a heard-only note, and never an invented
// name: a re-pick is the note it sits in, written again at its own time.
// NOT WIRED INTO THE READER (2026-12-18): with these knobs it writes no false re-pick on the exam's made recordings (dev,
// 40 recordings, 989 s), but on the checked real recordings about half of what it writes is not a same-note stroke (the same
// stroke seen twice, or a different note whose partials it shares); numbers in the log. Lab: tools/lab/exam/repick.mjs.
// To try it in the reader: call repickPass last (after completeAnalysis) with REPICK.ON = true.
export const REPICK = { ON: false, AFTER_EAR: true, RISE: 3, MARGIN: 3, TREBLE: 7, FLOOR: 0, AFTER: 0.075, UP: 1, SKIP: 0.035, MAX_LEN: 1.5 };
const SR = 22050, MS = 22;   // 1 ms frames as the study (sr // 1000 samples)
const TREBLE_SOS = [[0.12270262522778112, -0.24540525045556225, 0.12270262522778112, 1.0, -0.2854340502424792, 0.08224603131223177], [1.0, 2.0, 1.0, 1.0, 1.44810888916173, 0.5398127758707263], [1.0, -2.0, 1.0, 1.0, -0.6193060342249346, 0.5443657482643461], [1.0, 2.0, 1.0, 1.0, 1.7467579179530632, 0.8272552974804415]];   // scipy butter(4, [4000, 10000], 'bandpass', fs 22050, sos)

function pass(sos, x) {
  for (const [b0, b1, b2, , a1, a2] of sos) { let u = 0, v = 0; for (let i = 0; i < x.length; i++) { const q = x[i], o = b0 * q + u; u = b1 * q - a1 * o + v; v = b2 * q - a2 * o; x[i] = o; } }
  return x;
}
const both = (sos, x) => pass(sos, pass(sos, Float64Array.from(x)).reverse()).reverse();
function frames(x) {   // 1 ms mean power -> dB
  const n = Math.floor(x.length / MS), out = new Float64Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let j = i * MS; j < (i + 1) * MS; j++) s += x[j] * x[j]; out[i] = 10 * Math.log10(s / MS + 1e-14); }
  return out;
}
// Butterworth low pass of order 3 (bilinear, pre-warped) as one first-order and one second-order section
function lowpass3(fc) {
  const K = Math.tan(Math.PI * fc / SR), n1 = 1 / (1 + K), n2 = 1 / (1 + K + K * K);
  return [[K * n1, K * n1, 0, 1, (K - 1) * n1, 0], [K * K * n2, 2 * K * K * n2, K * K * n2, 1, 2 * (K * K - 1) * n2, (1 - K + K * K) * n2]];
}
// the envelope of x in a band fc +- bw (complex shift to 0 Hz, the low pass both ways), as 1 ms mean amplitudes in dB:
// the same band as scipy's butter(3, [fc - bw, fc + bw], 'band') with the Hilbert envelope the study used
function bandDb(x, fc, bw) {
  const L = x.length, re = new Float64Array(L), im = new Float64Array(L), w = 2 * Math.PI * fc / SR;
  for (let i = 0; i < L; i++) { re[i] = x[i] * Math.cos(w * i); im[i] = -x[i] * Math.sin(w * i); }
  const sos = lowpass3(bw), R = both(sos, re), I = both(sos, im), n = Math.floor(L / MS), out = new Float64Array(n);
  for (let k = 0; k < n; k++) { let s = 0; for (let j = k * MS; j < (k + 1) * MS; j++) s += Math.hypot(R[j], I[j]); out[k] = 20 * Math.log10(2 * s / MS + 1e-9); }
  return out;
}
const powMean = (rows) => { const n = rows[0].length, out = new Float64Array(n); for (let i = 0; i < n; i++) { let s = 0; for (const r of rows) s += 10 ** (r[i] / 10); out[i] = 10 * Math.log10(s / rows.length); } return out; };
function rise(db, win = 12) { const d = new Float64Array(db.length); for (let i = win; i < db.length; i++) { let m = Infinity; for (let j = i - win; j < i; j++) m = Math.min(m, db[j]); d[i] = db[i] - m; } return d; }
function findPeaks(d, height, dist) {   // scipy.signal.find_peaks(d, height, distance): local maxima, then the highest first
  const pk = [];
  for (let i = 1; i < d.length - 1; i++) {
    if (!(d[i] > d[i - 1])) continue; let j = i; while (j + 1 < d.length && d[j + 1] === d[i]) j++;
    if (j + 1 < d.length && d[j + 1] < d[i] && d[i] >= height) pk.push((i + j) >> 1); i = j;
  }
  const keep = new Set(pk), order = [...pk].sort((a, b) => d[b] - d[a]);
  for (const p of order) { if (!keep.has(p)) continue; for (const q of pk) if (q !== p && Math.abs(q - p) < dist && keep.has(q) && d[q] <= d[p]) keep.delete(q); }
  return pk.filter((p) => keep.has(p));
}

// every candidate re-pick with its measures (the rule is applied by keepRepicks, so a lab tool can try rules on one reading)
export function repickCandidates(y, res, appKeys) {
  const st = res.start || 0, off = res.offset || 0, notes = res.notes || [], spans = res.tremolo || [];
  const tre = frames(both(TREBLE_SOS, y));
  const lift = (e, i, back = 40) => { if (i < back || i + 11 > e.length) return 0; let j = i - 10; for (let k = i - 10; k <= i + 10; k++) if (e[k] > e[j]) j = k; let m = Infinity; for (let k = j - back; k < j; k++) m = Math.min(m, e[k]); return e[j] - m; };
  const out = [];
  notes.forEach((n, i) => {
    const key = n[1]; if (!key || !appKeys[key] || n[3] === 'g') return;
    const a = st + n[0], nx = i + 1 < notes.length ? st + notes[i + 1][0] : a + 0.6, b = Math.min(nx, a + REPICK.MAX_LEN);
    if (b - a < 0.06) return;
    const f0 = 440 * 2 ** ((appKeys[key].midi + off - 69) / 12), bw = Math.min(30, f0 * 0.25);
    const i0 = Math.max(0, Math.floor((a - 0.05) * SR)), x = y.subarray(i0, Math.min(y.length, Math.floor((b + 0.02) * SR)));
    const H = [], G = [];
    for (let k = 1; k <= 6; k++) {
      const fh = k * f0, fg = (k + 0.5) * f0;
      if (fh - bw < 30 || fh + bw > SR / 2 - 100 || fg + bw > SR / 2 - 100) continue;
      H.push(bandDb(x, fh, bw)); G.push(bandDb(x, fg, bw));
    }
    if (!H.length) return;
    const Hm = powMean(H), Gm = powMean(G), rh = rise(Hm), rg = rise(Gm), t0 = i0 / SR, ia = Math.round((a - t0) * 1000), rk = H.map((h) => rise(h));
    let first = -Infinity; for (let k = Math.max(0, ia - 5); k < Math.min(Hm.length, ia + 40); k++) first = Math.max(first, Hm[k]);
    for (const p of findPeaks(rh, REPICK.RISE, 50)) {
      const t = t0 + p / 1000; if (t < a + REPICK.SKIP || t > b - 0.01) continue;
      let top = -Infinity; for (let k = p; k < Math.min(Hm.length, p + 15); k++) top = Math.max(top, Hm[k]);
      const gi = Math.round(t * 1000);
      out.push({ t: Math.round(t * 1000) / 1000, note: i, key, rise: rh[p], margin: rh[p] - rg[p], treble: lift(tre, gi),
        floor: top - first, after: t - a, k1: rk[0][p], up: rk.filter((r) => Math.max(r[p - 3] || 0, r[p], r[p + 3] || 0) >= 3).length, parts: rk.length, inTrem: spans.some((s) => t >= st + s.t0 - 0.03 && t <= st + s.t1 + 0.03) });
    }
  });
  return out;
}
// the rule: the three witnesses, the floor, AFTER s or more after the note's own start (closer is the same stroke seen twice),
// UP partials or more rising each on their own, not in a tremolo span. (Tried and not kept: a drum-thump limit under 150 Hz and
// a "rival note" test, whose partials rise more: neither told true re-picks from false ones; see the log of 2026-12-18.)
export function keepRepicks(C, K = REPICK) {
  return C.filter((c) => !c.inTrem && c.rise >= K.RISE && c.margin >= K.MARGIN && c.treble >= K.TREBLE && c.floor >= -K.FLOOR && c.after >= K.AFTER && c.up >= K.UP);
}
// the re-picks written into the reading: [t, key, line] after the note they sit in; levels and witnesses kept aligned
export function addRepicks(res, kept) {
  const st = res.start || 0, at = [];
  for (const c of [...kept].sort((p, q) => p.t - q.t)) {
    const t = Math.round((c.t - st) * 1000) / 1000; let i = res.notes.findIndex((n) => n[0] > t); if (i < 0) i = res.notes.length;
    const host = res.notes[i - 1]; if (!host || host[1] !== c.key) continue;
    res.notes.splice(i, 0, [t, c.key, host[2]]);
    if (res.levels) res.levels.splice(i, 0, res.levels[i - 1]);
    if (res.witnesses) res.witnesses.splice(i, 0, { sieve: c.key, pyin: c.key, rise: null, repick: true });
    at.push([t, c.key, Math.round(c.margin * 10) / 10, Math.round(c.treble * 10) / 10]);
  }
  res.repickAt = at;
  return res;
}
// ---- REPICK v2 (2026-12-18, Builder 5): the stroke NAMED from its own sound, not from the note it sits in --------------
// v1's false re-picks on real recordings were the same stroke seen twice, or another note struck that shares partials. The
// video maker's fast-pick namer (Oud Video Maker tool/fast_picks.py verdict, 0 wrong names on 247 known fast picks at 12-17
// a second, clean and with a hand drum) names a stroke by what it ADDS: the harmonic sum (partials 1-6, weight 1/sqrt k) of
// the spectrum after the stroke minus the spectrum before it, on a 0.125 half-step grid; and pYIN on the same short window.
// NAMED when the two agree within half a step (octave-free); written only when that name is the ringing note itself (within
// half a step) AND the named pitch rises GAIN dB or more. Window: W = 46 ms from 8 ms after the stroke, cut 5 ms before the
// next stroke, never under 30 ms; "before" is the W before 4 ms ahead of the stroke. Ported to the reader's 22050 Hz sound
// in sounding pitch (the note's key + the reading's offset), so no tuned copy is needed. A stroke the namer cannot name
// stays out of the notes and is listed in res.repickUnnamed (its second), never guessed.
const NM = { LAG: 0.008, W0: 0.046, WMIN: 0.030, NFFT: 16384, G0: 40, G1: 88, GS: 0.125 };
const NM_GRID = Float64Array.from({ length: Math.round((NM.G1 - NM.G0) / NM.GS) + 1 }, (_, i) => NM.G0 + NM.GS * i);
const fold = (d) => ((d + 6) % 12 + 12) % 12 - 6;
const hannSym = (n) => Float64Array.from({ length: n }, (_, k) => (n === 1 ? 1 : 0.5 - 0.5 * Math.cos(2 * Math.PI * k / (n - 1))));
function nmSpec(y, a, b, rfft) {   // |rfft(window x Hann, 16384)| / len, as fast_picks._spec
  const i0 = Math.max(0, Math.floor(a * SR)), i1 = Math.min(y.length, Math.floor(b * SR)), n = i1 - i0;
  if (n < 64) return null;
  const p = rfft(y, NM.NFFT, i0, n, hannSym(n)), out = new Float64Array(NM.NFFT / 2 + 1);
  for (let k = 0; k <= NM.NFFT / 2; k++) out[k] = Math.hypot(p.re[k], p.im[k]) / n;
  return out;
}
function nmHsum(S) {   // per grid pitch: sum over partials 1-6 of S at k f0 (linear interpolation) / sqrt(k)
  const df = SR / NM.NFFT, sc = new Float64Array(NM_GRID.length);
  NM_GRID.forEach((m, i) => {
    const hz = 440 * 2 ** ((m - 69) / 12); let s = 0;
    for (let k = 1; k <= 6; k++) { const x = hz * k / df, j = Math.floor(x); if (j + 1 >= S.length) break; s += (S[j] + (S[j + 1] - S[j]) * (x - j)) / Math.sqrt(k); }
    sc[i] = s;
  });
  return sc;
}
const BETA = (() => { const cdf = (x) => 1 - (1 - x) ** 19 - 19 * x * (1 - x) ** 18, b = new Float64Array(100); for (let i = 0; i < 100; i++) b[i] = cdf((i + 1) / 100) - cdf(i / 100); return b; })();
function nmPyin(y, a, len) {   // pYIN's best guess (voiced or not), frames of 1024 (512 when short), hop 64, no centring: the median, midi
  const i0 = Math.max(0, Math.floor(a * SR)); let x = y.subarray(i0, Math.min(y.length, i0 + len));
  const fl = x.length >= 1024 ? 1024 : 512; if (x.length < fl) { const z = new Float64Array(fl); z.set(x); x = z; }
  const minP = Math.floor(SR / 1040), maxP = Math.min(Math.ceil(SR / 70), fl - 1), out = [];
  for (let s = 0; s + fl <= x.length; s += 64) {
    const d = new Float64Array(maxP + 2);
    for (let k = 1; k <= maxP + 1; k++) { let v = 0; for (let j = s; j < s + fl - k; j++) { const q = x[j] - x[j + k]; v += q * q; } d[k] = v; }
    const c = new Float64Array(maxP + 2); let run = 0;
    for (let k = 1; k <= maxP + 1; k++) { run += d[k]; c[k] = d[k] * k / (run + 1e-30); }
    const tr = []; for (let k = minP; k <= maxP; k++) if (c[k] < c[k - 1] && c[k] <= c[k + 1]) tr.push(k);
    if (!tr.length) continue;
    const pr = new Float64Array(tr.length);
    for (let ti = 0; ti < 100; ti++) {
      const th = (ti + 1) / 100, below = tr.filter((k) => c[k] < th).length; if (!below) continue;
      const norm = (1 - Math.exp(-2)) / (1 - Math.exp(-2 * below)); let pos = 0;
      tr.forEach((k, j) => { if (c[k] < th) { pr[j] += norm * Math.exp(-2 * pos) * BETA[ti]; pos++; } });
    }
    let best = 0; tr.forEach((k, j) => { if (pr[j] > pr[best] || (pr[best] === 0 && c[k] < c[tr[best]])) best = j; });
    const k = tr[best], A = c[k + 1] + c[k - 1] - 2 * c[k], B = (c[k + 1] - c[k - 1]) / 2, sh = Math.abs(B) >= Math.abs(A) ? 0 : -B / A;
    out.push(69 + 12 * Math.log2(SR / (k + sh) / 440));
  }
  if (!out.length) return NaN;
  out.sort((p, q) => p - q); const h = out.length >> 1; return out.length % 2 ? out[h] : (out[h - 1] + out[h]) / 2;
}
// the namer at one stroke: m = the ringing note's SOUNDING midi, next = the next stroke's time (s, absolute)
export function namePick(y, t, m, next, rfft) {
  const W = Math.max(NM.WMIN, Math.min(NM.W0, (next != null ? next - t : 1) - NM.LAG - 0.005));
  const A = nmSpec(y, t + NM.LAG, t + NM.LAG + W, rfft), B = nmSpec(y, t - 0.004 - W, t - 0.004, rfft);
  if (!A || !B) return { W, rise: null, gain: null, pyin: null, named: null };
  const D = A.map((v, k) => Math.max(v - B[k], 0)), hd = nmHsum(D), ha = nmHsum(A), hb = nmHsum(B);
  let i = 0; for (let j = 1; j < hd.length; j++) if (hd[j] > hd[i]) i = j;
  const rise = NM_GRID[i], gain = 20 * Math.log10((ha[i] + 1e-12) / (hb[i] + 1e-12)), p = nmPyin(y, t + NM.LAG, Math.floor((W + 0.001) * SR));
  const named = Number.isFinite(p) && Math.abs(fold(rise - p)) <= 0.5 ? m + fold(rise - m) : null;
  return { W: +W.toFixed(3), rise, gain: +gain.toFixed(1), pyin: Number.isFinite(p) ? +p.toFixed(2) : null, named: named == null ? null : +named.toFixed(2) };
}
// every candidate gets the namer's verdict (fields W, rise, gain, pyin, named); the next stroke = the next written note or candidate
export function nameCandidates(y, res, C, appKeys, rfft) {
  const st = res.start || 0, off = res.offset || 0;
  const S = [...(res.notes || []).filter((n) => n[1]).map((n) => st + n[0]), ...C.map((c) => c.t)].sort((a, b) => a - b);
  for (const c of C) {
    const nx = S.find((u) => u > c.t + 0.02);
    Object.assign(c, namePick(y, c.t, appKeys[c.key].midi + off, nx, rfft));
  }
  return C;
}
// v2's rule: the candidate passes the stroke witnesses (keepRepicks with K's knobs) AND the namer names the ringing note
// itself with a rise of GAIN dB; with K.NAMER false it is v1. The passed but unnamed ones are returned apart.
export const REPICK2 = { NAMER: true, GAIN: 5, SAME: 0.5 };
export function judgeRepicks(C, K = REPICK, K2 = REPICK2, appKeys = null, off = 0) {
  const base = keepRepicks(C, K);
  if (!K2.NAMER) return { kept: base, unnamed: [] };
  const own = (c) => c.named != null && c.gain != null && c.gain >= K2.GAIN && appKeys && Math.abs(c.named - (appKeys[c.key].midi + off)) <= K2.SAME;
  return { kept: base.filter(own), unnamed: base.filter((c) => !own(c)) };
}
export function repickPass(y, res, appKeys, K = REPICK, rfft = null) {
  if (!K.ON || !res.notes || !res.notes.length) return res;
  let C = repickCandidates(y, res, appKeys);
  if (REPICK2.NAMER && rfft) C = nameCandidates(y, res, keepRepicks(C, K), appKeys, rfft);
  const { kept, unnamed } = REPICK2.NAMER && rfft ? judgeRepicks(C, K, REPICK2, appKeys, res.offset || 0) : { kept: keepRepicks(C, K), unnamed: [] };
  res.repickUnnamed = unnamed.map((c) => Math.round(c.t * 1000) / 1000);
  if (BURSTS.ON && rfft) burstPass(y, res, appKeys, rfft);   // BURSTS: fast picking on one note or changing notes
  if (!K.AFTER_EAR) return addRepicks(res, kept);
  // in the reader: written AFTER The Ear Pass with the other re-strike finders (r.restrikeAfter, written as 'r' unless a note
  // lies within 60 ms), so The Ear judges the reading it judges today (upload-analyzer-map trap 1)
  const st = res.start || 0; res.restrikeAfter = res.restrikeAfter || [];
  for (const c of kept) res.restrikeAfter.push({ t: Math.round((c.t - st) * 1000) / 1000, key: c.key, repick: true });
  res.repickAt = kept.map((c) => [Math.round((c.t - st) * 1000) / 1000, c.key]);
  return res;
}

// ---- BURSTS (2026-12-18, Builder 5; the owner: "he applied tremelos really well, if it's across two strings use the same
// thing he used for even one string tremelo"): Astra's attack measure (js/alternating-rolls.js attacks(), the SuperFlux
// principle: positive log-magnitude change against the largest adjacent bin 12 ms before, 29 ms frames every 2 ms; a copy,
// that file is not changed) on the passages of fast picking nobody claimed (no tremolo span), with one note OR changing notes.
// Per burst: every attack with its time and the rate; each attack's note only where the namer names it (namePick, any key
// the reading writes 3 times or more, within 0.4 half step), otherwise "there, not named" (key null). An attack within 30 ms
// of a written note is that note. Nothing is filled by guessing; only named attacks can be written (BURSTS.WRITE).
export const BURSTS = { ON: true, WRITE: true, GAP: 0.10, MIN: 5, LEN: 0.25, RATE: 8, NEAR: 0.03, RUN_GAP: 0.29, OWN: 3, TOL: 0.4, GAIN: 5 };
export function _burstAttacks(...a) { return burstAttacks(...a); }
function burstAttacks(y, left, right, fft) {   // alternating-rolls.js attacks(), line for line
  const frame = 640, size = 2048, hop = 44, lag = 6, hi = 760;
  const lo = Math.max(0, Math.round((left - 0.09) * SR)), stop = Math.min(y.length, Math.ceil((right + 0.1) * SR));
  const w = Float64Array.from({ length: frame }, (_, k) => 0.5 - 0.5 * Math.cos((2 * Math.PI * k) / (frame - 1)));
  const hist = Array.from({ length: lag }, () => new Float32Array(hi + 1));
  let power = 0; for (let s = lo; s < stop; s++) power += y[s] * y[s];
  const rms = Math.sqrt(power / Math.max(1, stop - lo)); if (!(rms > 1e-5)) return [];
  const scale = 320 / (rms * Math.sqrt(frame * size)), values = [];
  for (let i = 0, start = lo; start + frame <= stop; start += hop, i++) {
    const { re, im } = fft(y, size, start, frame, w), past = hist[i % lag];
    let sum = 0, prev = past[9];
    for (let j = 9; j <= hi; j++) {
      const now = Math.sqrt(re[j] * re[j] + im[j] * im[j]) * scale, old = past[j];
      if (j > 9 && j < hi) { const top = Math.max(old, prev, past[j + 1]); if (now > top) sum += Math.log1p((now - top) / (1 + top)); }
      past[j] = now; prev = old;
    }
    values.push(i >= lag ? sum : 0);
  }
  if (values.length < 3) return [];
  const loud = values.slice().sort((a, b) => a - b)[Math.floor(0.95 * values.length)], peaks = [];
  for (let i = 1; i + 1 < values.length; i++) {
    const v = values[i];
    if (v < 0.18 * loud || v < 1 || values[i - 1] >= v || values[i + 1] > v) continue;
    const t = (lo + i * hop + frame / 2) / SR - 0.007;
    if (t < left - 0.032 || t > right + 0.032) continue;
    const low = Math.max(Math.min(...values.slice(Math.max(0, i - 12), i)), Math.min(...values.slice(i + 1, i + 13)));
    if (v - low < 0.075 * loud) continue;
    peaks.push({ t, v });
  }
  peaks.sort((a, b) => b.v - a.v);
  const kept = []; for (const x of peaks) if (!kept.some((p) => Math.abs(p.t - x.t) < 0.033)) kept.push(x);
  return kept.sort((a, b) => a.t - b.t);
}
// the attacks of the whole recording: Astra's measure in 3 s pieces (its bars are relative to the piece), each piece keeping
// the attacks of its middle 2.5 s (the first and the last piece their edges too)
export function attacksAll(y, fft, step = 2.5, pad = 0.25) {
  const dur = y.length / SR, out = [];
  for (let c = 0; c < dur; c += step) for (const q of burstAttacks(y, Math.max(0, c - pad), Math.min(dur, c + step + pad), fft)) if (q.t >= c && q.t < c + step) out.push(q);
  return out.sort((a, b) => a.t - b.t);
}
export function fastBursts(y, res, appKeys, fft, K = BURSTS) {
  const st = res.start || 0, off = res.offset || 0, spans = res.tremolo || [];
  const rows = (res.notes || []).filter((n) => n[1] && appKeys[n[1]]).map((n) => ({ t: st + n[0], key: n[1], m: appKeys[n[1]].midi })).sort((a, b) => a.t - b.t);
  const count = {}; for (const r of rows) count[r.key] = (count[r.key] || 0) + 1;
  const own = Object.keys(count).filter((k) => count[k] >= K.OWN);
  const claimed = (a, b) => spans.some((s) => s.t0 + st < b + 0.025 && s.t1 + st > a - 0.025);
  const out = [];
  const A = attacksAll(y, fft);   // the whole recording, not only around written notes: in fast passages they are few
  {
    for (let p = 0; p < A.length;) {
      let q = p + 1; while (q < A.length && A[q].t - A[q - 1].t < K.GAP) q++;
      const T = A.slice(p, q); p = q;
      const t0 = T[0].t, t1 = T[T.length - 1].t, rate = T.length > 1 ? (T.length - 1) / (t1 - t0) : 0;
      if (T.length < K.MIN || t1 - t0 < K.LEN || rate < K.RATE || claimed(t0, t1)) continue;
      const S = [...rows.map((r) => r.t), ...T.map((x) => x.t)].sort((u, v) => u - v);
      const strokes = T.map((x) => {
        const w = rows.find((r) => Math.abs(r.t - x.t) <= K.NEAR);
        if (w) return { t: x.t, key: w.key, written: true };
        const host = [...rows].reverse().find((r) => r.t < x.t) || rows[0];
        const v = namePick(y, x.t, host.m + off, S.find((u) => u > x.t + 0.02), fft);
        let key = null;
        if (v.named != null && v.gain >= K.GAIN) {
          const k = own.reduce((bk, k) => (Math.abs(appKeys[k].midi + off - v.named) < Math.abs(appKeys[bk].midi + off - v.named) ? k : bk), own[0] || host.key);
          if (k && Math.abs(appKeys[k].midi + off - v.named) <= K.TOL) key = k;
        }
        return { t: x.t, key, written: false, gain: v.gain, named: v.named };
      });
      out.push({ t0: Math.round((t0 - st) * 1000) / 1000, t1: Math.round((t1 - st) * 1000) / 1000, rate: Math.round(rate * 10) / 10, count: T.length, gap: Math.round(1000 * Math.max(...T.slice(1).map((x, k) => x.t - T[k].t))) / 1000,
        strokes: strokes.map((s) => ({ ...s, t: Math.round((s.t - st) * 1000) / 1000 })) });
    }
  }
  return out;
}
// the bursts into the reading: res.bursts (for the screen and the video maker: rate, every attack, named or not) and, with
// WRITE, the named attacks that are not written yet as re-strike adds (written after The Ear, as 'r')
export function burstPass(y, res, appKeys, fft, K = BURSTS) {
  const B = fastBursts(y, res, appKeys, fft, K); res.bursts = B;
  if (K.WRITE) { res.restrikeAfter = res.restrikeAfter || []; for (const b of B) for (const s of b.strokes) if (!s.written && s.key) res.restrikeAfter.push({ t: s.t, key: s.key, burst: true }); }
  return res;
}
