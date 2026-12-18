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
export const REPICK = { ON: false, RISE: 3, MARGIN: 3, TREBLE: 7, FLOOR: 0, AFTER: 0.075, UP: 1, SKIP: 0.035, MAX_LEN: 1.5 };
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
export function repickPass(y, res, appKeys, K = REPICK) {
  if (!K.ON || !res.notes || !res.notes.length) return res;
  return addRepicks(res, keepRepicks(repickCandidates(y, res, appKeys), K));
}
