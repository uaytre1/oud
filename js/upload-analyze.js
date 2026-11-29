// Upload a recording -> notes, in the browser (owner, 2026-11-29: "user uploads a file of oud playing, then it analyzes
// it and gets the plucks exactly good timing ... it should also detect what maqam it is ... it needs to be accurate
// though and consistent"). A port of the Mac pipeline, nothing leaves the phone:
//  1. picks: tools/transcribe/transcribe.py note_starts (complex-domain, spectral flux and treble-click detectors,
//     a pick needs two of three within 30 ms; its time = the complex-domain time);
//  2. maqam + tuning: tools/lab/import_pilot.py (8 families x 12 tonics, the player's tuning fitted to each, names only
//     on the found scale, range midi 36-69);
//  3. pitch of each pick: pyin, an onset harmonic template, CREPE and PESTO vote. The harmonic sieve breaks ties
//     unless the other candidate has a clearly stronger attack in the recording;
//  4. Three Witnesses (tools/mirror2/name_v8.py "song", rule A as in tools/lab/import_to_song.py): a note is a main note
//     only when the sieve and pyin both name its key and that pitch rises 5 dB at the pick; others are heard-only 'g';
//     notes under midi 41 are heard-only (the listener cannot hear them).
// Pure functions, no DOM: runs in a Worker (js/upload-worker.js) and in Node for tests (tools/lab/upload_compare.mjs).

import { pestoPitch } from './pesto.js';

// ------------------------------------------------------------------ FFT
const FFTS = new Map();
function plan(n) {
  let p = FFTS.get(n); if (p) return p;
  const rev = new Uint32Array(n), bits = Math.log2(n);
  for (let i = 0; i < n; i++) { let r = 0; for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b); rev[i] = r; }
  const cos = new Float64Array(n / 2), sin = new Float64Array(n / 2);
  for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos(-2 * Math.PI * i / n); sin[i] = Math.sin(-2 * Math.PI * i / n); }
  p = { rev, cos, sin, re: new Float64Array(n), im: new Float64Array(n) }; FFTS.set(n, p); return p;
}
// FFT of a real signal x (zero padded to n, a power of two). Returns the plan's re/im arrays (reused: copy if kept).
function rfft(x, n, off = 0, len = x.length - off, win = null) {
  const p = plan(n), { rev, cos, sin, re, im } = p;
  re.fill(0); im.fill(0);
  const L = Math.min(len, n);
  for (let i = 0; i < L; i++) { const v = x[off + i]; re[rev[i]] = win ? v * win[i] : v; }
  for (let size = 2; size <= n; size <<= 1) {
    const half = size >> 1, step = n / size;
    for (let s = 0; s < n; s += size) for (let j = 0; j < half; j++) {
      const k = j * step, a = s + j, b = a + half;
      const tr = re[b] * cos[k] - im[b] * sin[k], ti = re[b] * sin[k] + im[b] * cos[k];
      re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
    }
  }
  return p;
}
const hannP = (n) => Float64Array.from({ length: n }, (_, k) => 0.5 - 0.5 * Math.cos(2 * Math.PI * k / n));
const hannS = (n) => n === 1 ? Float64Array.of(1) : Float64Array.from({ length: n }, (_, k) => 0.5 - 0.5 * Math.cos(2 * Math.PI * k / (n - 1)));
// librosa.stft(center=True, pad_mode='constant'): calls fn(frameIndex, re, im) for each frame
function stft(y, nfft, hop, fn) {
  const nf = 1 + Math.floor(y.length / hop), w = hannP(nfft), buf = new Float64Array(nfft), h = nfft >> 1;
  for (let t = 0; t < nf; t++) {
    const a = t * hop - h;
    for (let i = 0; i < nfft; i++) { const j = a + i; buf[i] = j >= 0 && j < y.length ? y[j] : 0; }
    const p = rfft(buf, nfft, 0, nfft, w); fn(t, p.re, p.im);
  }
  return nf;
}
export function median(a) {
  const s = Float64Array.from(a).sort(), n = s.length; if (!n) return NaN;
  return n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2;
}
function percentile(a, q) {
  const s = Float64Array.from(a).sort(), x = q / 100 * (s.length - 1), i = Math.floor(x);
  return i + 1 < s.length ? s[i] + (s[i + 1] - s[i]) * (x - i) : s[i];
}
const roundEven = (x) => { const r = Math.round(x); return Math.abs(x % 1) === 0.5 && r % 2 ? r - 1 : r; };

// ------------------------------------------------------------------ 1. picks (transcribe.py envelopes / note_starts)
const SR = 22050, HOP = 128, FPS = SR / HOP;
const DETECTORS = [['complex', 0.20, 0.000], ['flux', 0.12, 0.028], ['hf', 0.13, 0.012]];
function melBank(sr, nfft, nm) {
  const fsp = 200 / 3, mlog = 15, step = Math.log(6.4) / 27;
  const toMel = (f) => f >= 1000 ? mlog + Math.log(f / 1000) / step : f / fsp;
  const toHz = (m) => m >= mlog ? 1000 * Math.exp(step * (m - mlog)) : fsp * m;
  const nb = nfft / 2 + 1, top = toMel(sr / 2), mf = [];
  for (let i = 0; i < nm + 2; i++) mf.push(toHz(top * i / (nm + 1)));
  const bank = [];
  for (let i = 0; i < nm; i++) {
    const en = 2 / (mf[i + 2] - mf[i]), row = { lo: nb, w: [] }, d0 = mf[i + 1] - mf[i], d1 = mf[i + 2] - mf[i + 1];
    const ws = new Float64Array(nb);
    for (let k = 0; k < nb; k++) { const f = k * sr / nfft; const v = Math.max(0, Math.min((f - mf[i]) / d0, (mf[i + 2] - f) / d1)); ws[k] = v * en; }
    let a = 0; while (a < nb && !ws[a]) a++; let b = nb; while (b > a && !ws[b - 1]) b--;
    row.lo = a; row.w = ws.slice(a, b); bank.push(row);
  }
  return bank;
}
export function envelopes(y) {
  // spectral flux (librosa.onset.onset_strength: mel power in dB, first difference, mean, centred)
  const bank = melBank(SR, 2048, 128); let S = [];
  stft(y, 2048, HOP, (t, re, im) => {
    const row = new Float64Array(128);
    for (let m = 0; m < 128; m++) { const { lo, w } = bank[m]; let s = 0; for (let k = 0; k < w.length; k++) { const j = lo + k; s += w[k] * (re[j] * re[j] + im[j] * im[j]); } row[m] = 10 * Math.log10(Math.max(1e-10, s)); }
    S.push(row);
  });
  let mx = -Infinity; for (const r of S) for (const v of r) if (v > mx) mx = v;
  for (const r of S) for (let m = 0; m < 128; m++) if (r[m] < mx - 80) r[m] = mx - 80;
  const T = S.length, flux = new Float64Array(T);
  for (let j = 0; j + 1 < T && j + 9 < T; j++) { let s = 0; for (let m = 0; m < 128; m++) s += Math.max(0, S[j + 1][m] - S[j][m]); flux[j + 9] = s / 128; }
  S = null;
  // rectified complex domain (n_fft 1024)
  const nb = 513, m1 = new Float64Array(nb), m2 = new Float64Array(nb), p1 = new Float64Array(nb), p2 = new Float64Array(nb);
  const cdRaw = [];
  stft(y, 1024, HOP, (t, re, im) => {
    let s = 0;
    for (let k = 0; k < nb; k++) {
      const mag = Math.hypot(re[k], im[k]), ph = Math.atan2(im[k], re[k]);
      if (t >= 2) {
        const a = 2 * p1[k] - p2[k], dr = re[k] - m1[k] * Math.cos(a), di = im[k] - m1[k] * Math.sin(a);
        if (mag >= m1[k]) s += Math.hypot(dr, di);
      }
      m2[k] = m1[k]; p2[k] = p1[k]; m1[k] = mag; p1[k] = ph;
    }
    cdRaw.push(s);
  });
  const med = median(cdRaw), complex = Float64Array.from(cdRaw, (v) => Math.log1p(v / (med + 1e-9)));
  // treble "click" rise (n_fft 512, > 1800 Hz, dB; 3-frame mean; rise over the min of the 7 frames up to now)
  const hf = [];
  stft(y, 512, HOP, (t, re, im) => { let s = 0; for (let k = 0; k < 257; k++) if (k * SR / 512 > 1800) s += re[k] * re[k] + im[k] * im[k]; hf.push(10 * Math.log10(s + 1e-12)); });
  const n = hf.length, R = (i) => hf[i < 0 ? -i - 1 : i >= n ? 2 * n - i - 1 : i];
  const hfs = Float64Array.from(hf, (_, i) => (R(i - 1) + R(i) + R(i + 1)) / 3);
  const Rs = (i) => hfs[i < 0 ? -i - 1 : i];
  const hfr = Float64Array.from(hfs, (v, i) => { let mn = Infinity; for (let j = i - 6; j <= i; j++) mn = Math.min(mn, Rs(j)); return Math.max(0, v - mn); });
  return { env: { complex, flux, hf: hfr }, hfs };
}
function peakPick(x, preMax, postMax, preAvg, postAvg, delta, wait) {
  const out = [], N = x.length, max = (a, b) => { let m = -Infinity; for (let i = a; i < b; i++) if (x[i] > m) m = x[i]; return m; };
  const mean = (a, b) => { let s = 0; for (let i = a; i < b; i++) s += x[i]; return s / (b - a); };
  let n = 1;
  if (x[0] >= max(0, Math.min(postMax, N)) && x[0] >= mean(0, Math.min(postAvg, N)) + delta) { out.push(0); n = wait + 1; }
  while (n < N) {
    if (x[n] !== max(Math.max(0, n - preMax), Math.min(n + postMax, N))) { n++; continue; }
    if (!(x[n] >= mean(Math.max(0, n - preAvg), Math.min(n + postAvg, N)) + delta)) { n++; continue; }
    out.push(n); n += wait + 1;
  }
  return out;
}
export function peaks(e, delta) {
  const p = percentile(e, 99) + 1e-9;
  return peakPick(Float64Array.from(e, (v) => v / p), 3, 3, 17, 5, Math.fround(delta), 6);
}
const mono = (ts, gap = 0.035) => { const o = []; for (const t of [...ts].sort((a, b) => a - b)) if (!o.length || t - o[o.length - 1] >= gap) o.push(t); return o; };
export function noteStarts(env, t0, t1, need = 2, tol = 0.03) {
  const lists = DETECTORS.map(([k, d, lat]) => mono(peaks(env[k], d).map((i) => i / FPS - lat).filter((t) => t >= t0 && t <= t1)));
  const all = []; lists.forEach((L, i) => L.forEach((t) => all.push([t, i])));
  all.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const used = new Array(all.length).fill(false), out = [];
  for (let a = 0; a < all.length; a++) {
    if (used[a]) continue;
    const [t] = all[a], cl = [all[a]]; used[a] = true;
    for (let b = a + 1; b < all.length; b++) {
      if (all[b][0] - t > tol) break;
      if (!used[b] && !cl.some((c) => c[1] === all[b][1])) { cl.push(all[b]); used[b] = true; }
    }
    if (new Set(cl.map((c) => c[1])).size >= need) {
      const p = cl.filter((c) => c[1] === 0).map((c) => c[0]);
      out.push([p.length ? p[0] : median(cl.map((c) => c[0])), cl.length]);
    }
  }
  out.sort((a, b) => a[0] - b[0]);
  const res = []; for (const r of out) if (!res.length || r[0] - res[res.length - 1][0] >= 0.035) res.push(r);
  return res.map((r) => r[0]);
}

// ------------------------------------------------------------------ pyin (librosa.pyin, same defaults)
function betaCdf(x) { return 1 - (1 - x) ** 19 - 19 * x * (1 - x) ** 18; }   // Beta(2, 18)
export function pyin(y, { fmin, fmax, sr, frame = 2048, hop = 512 }) {
  const h = frame >> 1, N = y.length + 2 * h, nf = 1 + Math.floor((N - frame) / hop);
  const minP = Math.floor(sr / fmax), maxP = Math.min(Math.ceil(sr / fmin), frame - 1), nT = maxP - minP + 1;
  const bps = 10, nB = Math.floor(12 * bps * Math.log2(fmax / fmin)) + 1, nS = 2 * nB;
  const thr = Float64Array.from({ length: 101 }, (_, i) => i / 100), bp = new Float64Array(100);
  for (let i = 0; i < 100; i++) bp[i] = betaCdf(thr[i + 1]) - betaCdf(thr[i]);
  const lam = 2, fr = new Float64Array(frame), nfft = 1 << Math.ceil(Math.log2(2 * frame - 1));
  const obsList = new Array(nf), vprob = new Float64Array(nf), yin = new Float64Array(nT), sh = new Float64Array(nT);
  const d = new Float64Array(maxP + 1), acf = new Float64Array(maxP + 1);
  for (let t = 0; t < nf; t++) {
    const a = t * hop - h;
    for (let i = 0; i < frame; i++) { const j = a + i; fr[i] = j >= 0 && j < y.length ? y[j] : 0; }
    const p = rfft(fr, nfft); const { re, im } = p;
    for (let k = 0; k < nfft; k++) { re[k] = re[k] * re[k] + im[k] * im[k]; im[k] = 0; }
    // inverse FFT of the power spectrum (real and even): forward FFT of it, divided by n
    const q = rfft(Float64Array.from(re), nfft);
    for (let k = 0; k <= maxP; k++) acf[k] = q.re[k] / nfft;
    let cs = 0;
    d[0] = 0;
    for (let k = 1; k <= maxP; k++) { const prev = k - 1 === 0 ? 0 : cs; d[k] = 2 * (acf[0] - acf[k]) - prev; if (k - 1 === 0) cs = fr[0] * fr[0]; cs += fr[k] * fr[k]; }
    // note: librosa zeroes the first cumulative energy (d[1] = 2(acf0 - acf1)); cs above follows that
    let run = 0;
    for (let k = 1; k <= maxP; k++) { run += d[k]; if (k >= minP) yin[k - minP] = d[k] / (run / k + 1.1754943508222875e-38); }
    for (let i = 0; i < nT; i++) {
      if (i === 0 || i === nT - 1) { sh[i] = 0; continue; }
      const A = yin[i + 1] + yin[i - 1] - 2 * yin[i], B = (yin[i + 1] - yin[i - 1]) / 2;
      sh[i] = Math.abs(B) >= Math.abs(A) ? 0 : -B / A;
    }
    const tr = [];
    if (yin[0] < yin[1]) tr.push(0);
    for (let i = 1; i < nT - 1; i++) if (yin[i] < yin[i - 1] && yin[i] <= yin[i + 1]) tr.push(i);
    if (nT > 1 && yin[nT - 1] < yin[nT - 2]) tr.push(nT - 1);
    const obs = new Map(); let vsum = 0;
    if (tr.length) {
      const probs = new Float64Array(tr.length);
      for (let ti = 0; ti < 100; ti++) {
        const th = thr[ti + 1]; let nb = 0; for (const i of tr) if (yin[i] < th) nb++;
        if (!nb) continue;
        const norm = (1 - Math.exp(-lam)) / (1 - Math.exp(-lam * nb)); let pos = 0;
        tr.forEach((i, j) => { if (yin[i] < th) { probs[j] += norm * Math.exp(-lam * pos) * bp[ti]; pos++; } });
      }
      let gm = 0; tr.forEach((i, j) => { if (yin[i] < yin[tr[gm]]) gm = j; });
      let below = 0; for (let ti = 0; ti < 100; ti++) if (!(yin[tr[gm]] < thr[ti + 1])) below++;
      let s = 0; for (let ti = 0; ti < below; ti++) s += bp[ti]; probs[gm] += 0.01 * s;
      tr.forEach((i, j) => {
        if (!probs[j]) return;
        const f0 = sr / (minP + i + sh[i]);
        const bin = Math.min(nB, Math.max(0, roundEven(12 * bps * Math.log2(f0 / fmin))));
        obs.set(bin, probs[j]);
      });
      for (const [b, v] of obs) if (b < nB) vsum += v;
    }
    vprob[t] = Math.min(1, Math.max(0, vsum)); obsList[t] = obs;
  }
  // Viterbi (local triangle transitions, voiced/unvoiced switch 0.01)
  const tw = Math.round(35.92 * 12 * hop / sr) * bps + 1, hw = tw >> 1, half = (tw + 1) / 2;
  const tri = Float64Array.from({ length: hw + 1 }, (_, k) => (half - k) / half), rowLog = new Float64Array(nB);
  for (let i = 0; i < nB; i++) { let s = 0; for (let j = Math.max(0, i - hw); j <= Math.min(nB - 1, i + hw); j++) s += tri[Math.abs(j - i)]; rowLog[i] = Math.log(s); }
  const TINY = 2.2250738585072014e-308, lsw = [Math.log(0.99), Math.log(0.01)];
  const ltri = Float64Array.from(tri, (v) => Math.log(v));
  const logObs = (t, s) => { if (s >= nB) return Math.log((1 - vprob[t]) / nB + TINY); const v = obsList[t].get(s); return Math.log((v || 0) + TINY); };
  let V = new Float64Array(nS), V2 = new Float64Array(nS); const ptr = new Uint16Array(nf * nS);
  for (let s = 0; s < nS; s++) V[s] = logObs(0, s) + Math.log(1 / nS + TINY);
  for (let t = 1; t < nf; t++) {
    for (let j = 0; j < nS; j++) {
      const vj = j >= nB ? 1 : 0, pj = j - vj * nB; let best = -Infinity, bk = 0;
      for (let vi = 0; vi < 2; vi++) {
        const sw = lsw[vi === vj ? 0 : 1];
        for (let pi = Math.max(0, pj - hw); pi <= Math.min(nB - 1, pj + hw); pi++) {
          const k = vi * nB + pi, v = V[k] + sw + ltri[Math.abs(pj - pi)] - rowLog[pi];
          if (v > best) { best = v; bk = k; }
        }
      }
      ptr[t * nS + j] = bk; V2[j] = logObs(t, j) + best;
    }
    [V, V2] = [V2, V];
  }
  let st = 0; for (let s = 1; s < nS; s++) if (V[s] > V[st]) st = s;
  const f0 = new Float64Array(nf), voiced = new Uint8Array(nf);
  for (let t = nf - 1; t >= 0; t--) {
    voiced[t] = st < nB ? 1 : 0; f0[t] = voiced[t] ? fmin * 2 ** ((st % nB) / (12 * bps)) : NaN;
    if (t) st = ptr[t * nS + st];
  }
  return { f0, voiced, vprob };
}

// ------------------------------------------------------------------ 2-3. tuning, maqam, pitch vote
const hz2m = (f) => 69 + 12 * Math.log2(f / 440), m2hz = (m) => 440 * 2 ** ((m - 69) / 12);
function windowPitch(tr, ts, a = 0.025, b = 0.15, minc = 0.3) {
  const { t, m, c } = tr, out = [], conf = [];
  ts.forEach((o, k) => {
    const nxt = k + 1 < ts.length ? ts[k + 1] : o + 1, hi = Math.max(o + a + 0.03, Math.min(nxt - 0.005, o + b));
    let s = []; for (let i = 0; i < t.length; i++) if (t[i] >= o + a && t[i] <= hi && !isNaN(m[i]) && c[i] >= minc) s.push(i);
    if (s.length < 2) { s = []; for (let i = 0; i < t.length; i++) if (t[i] >= o && t[i] <= o + 0.08 && !isNaN(m[i])) s.push(i); }
    if (!s.length) { out.push(NaN); conf.push(0); return; }
    const pairs = s.map((i) => [m[i], c[i] + 1e-3]).sort((x, y) => x[0] - y[0]);
    const tot = pairs.reduce((z, p) => z + p[1], 0); let cw = 0, pick = pairs[pairs.length - 1][0];
    for (const p of pairs) { cw += p[1]; if (cw >= tot / 2) { pick = p[0]; break; } }
    out.push(pick); conf.push(s.reduce((z, i) => z + c[i], 0) / s.length);
  });
  return { m: out, c: conf };
}
// tuning offset that puts the pitches closest to the keys (transcribe.fit_offset)
export const TUNE_MAX = 0.75;
export const TIE_RATIO = 1.05, TIE_ABS = 0.002;   // fits this close to the best are ties   // half steps: the widest tuning correction an upload may get
export function fitOffset(m, w, km, lo = -3.5, hi = 3.5, prior = 0.02) {
  const P = [], W = []; m.forEach((x, i) => { if (!isNaN(x)) { P.push(x); W.push(w[i]); } });
  if (!P.length) return { off: 0, cost: 1 };
  const ord = P.map((_, i) => i).sort((a, b) => P[a] - P[b]), ps = ord.map((i) => P[i]), ws = ord.map((i) => W[i]);
  const ks = Float64Array.from(km).sort(), sw = ws.reduce((a, b) => a + b, 0), ng = Math.round((hi - lo) / 0.01) + 1;
  let best = Infinity, bo = 0;
  for (let g = 0; g < ng; g++) {
    const d = lo + g * 0.01; let s = 0, j = 0;
    for (let i = 0; i < ps.length; i++) {
      const x = ps[i] - d;
      while (j + 1 < ks.length && Math.abs(ks[j + 1] - x) <= Math.abs(ks[j] - x)) j++;
      const e = Math.min(Math.abs(ks[j] - x), 0.6); s += ws[i] * e * e;
    }
    const c = s / sw + prior * Math.abs(d) / 3.5;
    if (c < best) { best = c; bo = d; }
  }
  return { off: bo, cost: best };
}
export const FAMILIES = { Bayati: [0, 1.5, 3, 5, 7, 8, 10], Rast: [0, 2, 3.5, 5, 7, 9, 10.5], Hijaz: [0, 1, 4, 5, 7, 8, 10],
  Saba: [0, 1.5, 3, 4, 7, 8, 10], Nahawand: [0, 2, 3, 5, 7, 8, 11], Kurd: [0, 1, 3, 5, 7, 8, 10],
  Ajam: [0, 2, 4, 5, 7, 9, 11], Sikah: [0, 1.5, 3.5, 5.5, 7, 8.5, 10.5] };
export const SOLFA = ['do', 'doS', 're', 'miB', 'mi', 'fa', 'faS', 'sol', 'laB', 'la', 'si', 'siN'];
const LO = 36, HI = 69;
function scaleKeys(pcs) {
  const k = [];
  for (const pc of pcs) for (let o = 1; o <= 6; o++) { const m = 12 * (o + 1) + pc; if (m >= LO && m <= HI) k.push([`p${pc}_${o}`.replace('.', 'h'), m]); }
  return k;
}
function spectrum(y, a, d, sr, N) {
  const i = Math.trunc(a * sr), n = Math.max(64, Math.trunc(d * sr)), lo = Math.max(0, i), hi = Math.min(y.length, i + n);
  const seg = new Float64Array(n); for (let j = lo; j < hi; j++) seg[j - lo] = y[j];
  const p = rfft(seg, N, 0, n, hannS(n)), out = new Float64Array(N / 2 + 1);
  for (let k = 0; k <= N / 2; k++) out[k] = Math.hypot(p.re[k], p.im[k]);
  return out;
}
// harmonic template on the new energy after each pick (transcribe.template_scores)
function templateScores(y, ts, km, off, beta = 0.6, gamma = 0.3, H = 8, dmax = 0.15, fmax = 4000) {
  const N = 1 << 14, df = SR / N, nb = N / 2 + 1, f = km.map((m) => m2hz(m + off));
  const band = (L, fr, tol = 0.015) => { const lo = Math.min(Math.max(Math.trunc(fr * (1 - tol) / df), 0), nb - 1), hi = Math.min(Math.max(Math.trunc(fr * (1 + tol) / df) + 1, 1), nb); let m = -Infinity; for (let i = lo; i < hi; i++) if (L[i] > m) m = L[i]; return hi > lo ? m : 0; };
  return ts.map((o, k) => {
    const nxt = k + 1 < ts.length ? ts[k + 1] : o + 0.5, d = Math.min(dmax, Math.max(0.045, nxt - o - 0.012));
    const A = spectrum(y, o + 0.008, d, SR, N), B = spectrum(y, o - 0.008 - d, d, SR, N), D = new Float64Array(nb), sel = [];
    for (let i = 0; i < nb; i++) { D[i] = Math.max(A[i] - gamma * B[i], 0); const fr = i * df; if (fr > 60 && fr < fmax) sel.push(D[i]); }
    const md = median(sel) + 1e-9, L = Float64Array.from(D, (v) => Math.log1p(v / md));
    return f.map((fj) => {
      let sp = 0, np = 0, sn = 0, nn = 0;
      for (let h = 1; h <= H; h++) { if (h * fj < fmax) { sp += band(L, h * fj); np++; } if (h > 1 && (h - 0.5) * fj < fmax) { sn += band(L, (h - 0.5) * fj); nn++; } }
      return sp / np - beta * (nn ? sn / nn : 0);
    });
  });
}

// ------------------------------------------------------------------ 4. Three Witnesses (name_v8.py, song mode)
const WSR = 32000, WN = 8192, WD = 16;
const cents = (a, b) => 1200 * Math.log2(a / b);
const PAD = 0.5;
class WAudio {
  // x: the recording at 32 kHz; like name_v8.py it is read with 0.5 s of silence before it (time t = sample (t + PAD) * SR)
  constructor(x, off) { this.x = new Float32Array(x.length + PAD * WSR); this.x.set(x, PAD * WSR); this.off = off; this.F = new Map(); }
  // CQT level (24 bins an octave from midi 36, filter_scale 0.5, as librosa.cqt in verify_version.py), computed
  // directly at the frames needed, on a grid moved by the player's tuning (the Mac measures a tuned copy)
  filt(b) {
    let q = this.F.get(b); if (q) return q;
    const f = m2hz(36 + this.off) * 2 ** (b / 24), alpha = (2 ** (2 / 24) - 1) / (2 ** (2 / 24) + 1), L = Math.max(2, Math.round(0.5 / alpha * WSR / f));
    const re = new Float64Array(L), im = new Float64Array(L); let ws = 0;
    for (let i = 0; i < L; i++) { const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / L), ph = 2 * Math.PI * f * (i - L / 2) / WSR; ws += w; re[i] = w * Math.cos(ph); im[i] = -w * Math.sin(ph); }
    for (let i = 0; i < L; i++) { re[i] /= ws; im[i] /= ws; }
    q = { L, re, im }; this.F.set(b, q); return q;
  }
  cq(b, tc) {
    const { L, re, im } = this.filt(b), c = Math.round((tc + PAD) * WSR) - (L >> 1), x = this.x;
    let a = 0, z = 0; const i0 = Math.max(0, -c), i1 = Math.min(L, x.length - c);
    for (let i = i0; i < i1; i++) { const v = x[c + i]; a += v * re[i]; z += v * im[i]; }
    return 20 * Math.log10(Math.hypot(a, z) + 1e-6);
  }
  level(m, lo, hi) {
    const b = roundEven((m - this.off - 36) * 2), rows = [b - 1, b, b + 1].filter((k) => k >= 0 && k < 108);
    const hop = 128 / WSR; let s = 0, n = 0;
    for (let i = Math.ceil(lo / hop - 1e-9); i * hop < hi; i++) { let mx = -Infinity; for (const r of rows) mx = Math.max(mx, this.cq(r, i * hop)); s += mx; n++; }
    return rows.length && n ? s / n : -120;
  }
  rise(F, t, g) { const m = hz2m(F); return this.level(m, t + 0.02, t + Math.max(0.03, Math.min(0.10, g))) - this.level(m, t - 0.08, t - 0.01); }
  nearAttackRise(midi, t, gap) {
    const f = m2hz(midi + this.off);
    let growth = -Infinity;
    for (const dt of [-0.025, 0, 0.025]) {
      growth = Math.max(growth, this.rise(f, t + dt, gap - dt), this.rise(2 * f, t + dt, gap - dt));
    }
    return growth;
  }
  peaks(t, g) {
    const x = this.x, L = Math.trunc(Math.min(Math.max(g - 0.025, 0.02), 0.08) * WSR), w = hannS(L);
    const a = Math.trunc((t + PAD + 0.015) * WSR), p = Math.trunc((t + PAD - 0.005) * WSR) - L;
    if (p < 0 || a + WD + L > x.length) return [[], []];
    const spec = (s) => { const q = rfft(x, WN, s, L, w); return [Float64Array.from(q.re.subarray(0, WN / 2 + 1)), Float64Array.from(q.im.subarray(0, WN / 2 + 1))]; };
    const [r1, i1] = spec(a), [r2, i2] = spec(a + WD), [rp, ip] = spec(p);
    const M = Float64Array.from(r1, (v, k) => Math.hypot(v, i1[k])); let mx = 0; for (const v of M) mx = Math.max(mx, v);
    const fs = [], ws = [], floor = mx * 10 ** (-45 / 20);
    for (let k = Math.trunc(70 * WN / WSR); k < Math.trunc(5000 * WN / WSR); k++) {
      if (!(M[k] > M[k - 1] && M[k] >= M[k + 1] && M[k] > floor)) continue;
      const Mp = Math.hypot(rp[k], ip[k]), nw = M[k] ** 2 - Mp ** 2;
      if (!(nw > 0.3 * M[k] ** 2)) continue;
      const ang = Math.atan2(i2[k] * r1[k] - r2[k] * i1[k], r2[k] * r1[k] + i2[k] * i1[k]);
      let dev = ang - 2 * Math.PI * k * WD / WN; dev = ((dev + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
      fs.push((k / WN + dev / (2 * Math.PI * WD)) * WSR); ws.push(nw ** 0.25);
    }
    return [fs, ws];
  }
  pyinF0(t, g) {
    const a = Math.trunc((t + PAD + 0.03) * WSR), b = Math.trunc((t + PAD + Math.max(0.045, Math.min(g - 0.01, 0.12))) * WSR);
    const seg = this.x.subarray(Math.max(0, a - 1024), Math.max(0, b + 1024));
    if (seg.length < 2048) return NaN;
    let { f0 } = pyin(seg, { fmin: 70, fmax: 1000, sr: WSR, frame: 2048, hop: 128 });
    if (f0.length > 16) f0 = f0.subarray(8, f0.length - 8);
    const ok = [...f0].filter(Number.isFinite); return ok.length ? median(ok) : NaN;
  }
}
function f0Near([f, w], F, tol) {
  const v = [], ww = [];
  f.forEach((x, i) => { const k = Math.max(1, roundEven(x / F)); if (Math.abs(cents(x, k * F)) < tol && k <= 12) { v.push(x / k); ww.push(w[i]); } });
  if (v.length < 2) return NaN;
  const o = v.map((_, i) => i).sort((a, b) => v[a] - v[b]), tot = ww.reduce((a, b) => a + b, 0); let c = 0;
  for (const i of o) { c += ww[i]; if (c >= tot / 2) return v[i]; }
  return v[o[o.length - 1]];
}
function sieve(f, w, F) {
  const s = w.reduce((a, b) => a + b, 0), wn = w.map((x) => x / s);
  const match = (shift) => { let z = 0; f.forEach((x, i) => { let c = Infinity; for (let k = 1; k <= 12; k++) { const mm = k - shift; if (mm * F < 5200) c = Math.min(c, Math.abs(cents(x, mm * F))); } z += wn[i] * Math.exp(-((c / 15) ** 2)); }); return z; };
  let empty = 0;
  for (let k = 1; k <= 6; k++) if (k * F >= 70 && k * F <= 5000 && !f.some((x, i) => Math.abs(cents(x, k * F)) < 30 && wn[i] > 0.03)) empty++;
  return match(0) - match(0.5) - 0.05 * empty;
}
// notes: [{t, g, key, midi}] -> per note {sieve, pyin, rise, originalRise}
function witnesses(A, notes, onStep) {
  const hzK = (m) => m2hz(m + A.off);
  const PK = notes.map((n) => A.peaks(n.t, n.g)), PY = notes.map((n, i) => { onStep && onStep(i / notes.length / 2); return A.pyinF0(n.t, n.g); });
  const F1 = notes.map((n, j) => f0Near(PK[j], hzK(n.midi), 80));
  const midiOf = Object.fromEntries(notes.map(n => [n.key, n.midi]));
  // Every written pitch can be considered, even if it is picked just once.
  // Its own attack is left out of the tuning estimate below.
  const candidates = Object.keys(midiOf).sort((a, b) => midiOf[a] - midiOf[b] || (a < b ? -1 : 1));
  const tune = (skip, est, keys) => {
    const out = {};
    for (const k of keys) { const v = []; notes.forEach((n, j) => { if (n.key === k && j !== skip && Number.isFinite(est[j])) v.push(est[j]); }); out[k] = v.length ? median(v) : NaN; }
    const off = keys.filter((k) => Number.isFinite(out[k])).map((k) => cents(out[k], hzK(midiOf[k]))), o = off.length ? median(off) : 0;
    const r = {}; for (const k of keys) r[k] = Number.isFinite(out[k]) ? out[k] : hzK(midiOf[k]) * 2 ** (o / 1200); return r;
  };
  return notes.map((n, i) => {
    onStep && onStep(0.5 + i / notes.length / 2);
    const T1 = tune(i, F1, candidates);
    const F2 = notes.map((m, j) => (j === i ? NaN : f0Near(PK[j], T1[m.key], 40)));
    const T = tune(i, F2, candidates), [f, w] = PK[i];
    let sv = null, best = -Infinity;
    if (f.length >= 2) for (const k of candidates) { const s = sieve(f, w, T[k]); if (s > best) { best = s; sv = k; } }
    let py = null;
    if (Number.isFinite(PY[i])) { let bd = Infinity; for (const k of candidates) { const d = Math.abs(cents(PY[i], T[k])); if (d < bd) { bd = d; py = k; } } }
    const rise = sv ? A.rise(T[sv], n.t, n.g) : null;
    const originalRise = sv && sv !== n.key && rise >= 5 ? A.rise(T[n.key], n.t, n.g) : rise;
    let outside = null;
    // The estimated scale can rule out a real pitch. Reconsider it only when
    // its new harmonics and attack both support the unquantized estimate.
    if (f.length >= 2) for (const trial of n.outside) {
      const hz = hzK(trial.midi), low = trial.octave ? hz / 2 : hz;
      if (!(Math.abs(cents(PY[i], low)) <= 22)) continue;
      if (sieve(f, w, hz) < Math.max(0.18, best + 0.20)) continue;
      const growth = A.rise(hz, n.t, n.g);
      // Adjacent pitches share nearby energy bins, so the exact harmonic
      // match can be decisive even when the two rise measurements are close.
      const minimum = A.rise(T[n.key], n.t, n.g) + (trial.octave ? 2 : -1);
      if (growth < Math.max(5, minimum)) continue;
      if (trial.octave && A.rise(low, n.t, n.g) >= 5) continue;
      outside = { key: trial.key, confirmed: !trial.octave };
      break;
    }
    return { sieve: sv, pyin: py, rise, originalRise, outside };
  });
}

// Narrow the first pitch window when the second pick may have dominated it.
function firstPitchOfFastPair(A, t, gap, candidates, second) {
  const [f, w] = A.peaks(t, gap);
  if (f.length < 2) return null;
  const ranked = candidates.map(c => [c, sieve(f, w, c.hz)]).sort((a, b) => b[1] - a[1]);
  const [first, score] = ranked[0];
  const margin = score - (ranked[1]?.[1] ?? score);
  if (Math.abs(first.midi - second.midi) < 0.75 || score < 0.25 || margin < 0.20) return null;
  return A.rise(first.hz, t, gap) >= 5 ? first.key : null;
}

// A clear change of pitch can corroborate a complex-domain peak that the other
// onset detectors miss during a fast pair. Keep the existing starts as anchors.
function recoverFastPicks(A, env, picks, appKeys) {
  const keys = [...new Set(picks.map(p => p.key))];
  const candidates = keys.map(key => ({ key, midi: appKeys[key].midi, hz: m2hz(appKeys[key].midi + A.off) }));
  const recovered = [];
  let next = 0;
  for (const frame of peaks(env.complex, DETECTORS[0][1])) {
    const t = frame / FPS;
    while (next < picks.length && picks[next].t <= t) next++;
    const previous = picks[next - 1];
    const since = t - (previous?.t ?? -Infinity), gap = (picks[next]?.t ?? t + 0.3) - t;
    if (!previous?.confirmed || since < 0.035 || since > 0.09 || gap < 0.035) continue;
    const [f, w] = A.peaks(t, gap);
    if (f.length < 2) continue;
    const pitch = hz2m(A.pyinF0(t, gap)) - A.off;
    const match = candidates.reduce((best, c) => Math.abs(c.midi - pitch) < Math.abs(best.midi - pitch) ? c : best);
    if (!(Math.abs(match.midi - pitch) <= 0.3) || match.midi < 41) continue;
    if (match.key === previous.key && since > 0.05) continue;
    if (A.rise(match.hz, t, gap) < 5) continue;
    const score = sieve(f, w, match.hz);
    if (candidates.some(c => c !== match && sieve(f, w, c.hz) > score - 0.15)) continue;
    if (match.key === previous.key) {
      const first = firstPitchOfFastPair(A, previous.t, since, candidates, match);
      if (!first) continue;
      previous.key = first;
      previous.confirmed = false;
    }
    recovered.push({ t, key: match.key, confirmed: true });
  }
  return recovered;
}

function pickPower(y, from, to) {
  const first = Math.max(2, Math.floor(from * SR)), last = Math.min(y.length, Math.floor(to * SR));
  let body = 0, click = 0;
  for (let i = first; i < last; i++) {
    body += y[i] ** 2;
    click += (y[i] - 2 * y[i - 1] + y[i - 2]) ** 2;
  }
  const n = Math.max(1, last - first);
  return [body / n, click / n];
}
const powerGrowth = (before, after) => 10 * Math.log10((after + 1e-10) / (before + 1e-10));

function isUnverifiedLeadIn(y, t, following) {
  const gap = (following?.t ?? Infinity) - t;
  if (gap < 0.065 || gap > 0.12) return false;
  const before = pickPower(y, t - 0.030, t - 0.008)[0];
  const current = Math.max(pickPower(y, t - 0.005, t + 0.010)[0], pickPower(y, t + 0.010, t + 0.025)[0]);
  const after = pickPower(y, following.t + 0.010, following.t + 0.030)[0];
  // A finger or pick can touch the string just before it plays. If this tap
  // barely moves its body energy, the next louder attack cannot verify it.
  return powerGrowth(before, current) < 4.5 && powerGrowth(current, after) >= 12;
}

// Re-name a fast pair when the wide first-pass window borrowed its pitch
// from the second attack. The short window ends before that second attack.
function recheckUnconfirmedPairs(A, y, env, picks, appKeys) {
  const candidates = [...new Set(picks.map(p => p.key))].map(key => {
    const midi = appKeys[key].midi;
    return { key, midi, hz: m2hz(midi + A.off) };
  });
  const rank = (t, gap) => {
    const [f, w] = A.peaks(t, gap);
    if (f.length < 2) return null;
    const ranked = candidates.map(c => ({ ...c, score: sieve(f, w, c.hz) })).sort((a, b) => b.score - a.score);
    const best = ranked[0];
    const other = ranked.slice(1).find(c => Math.abs(c.midi + 12 - best.midi) > 0.3);
    return { ...best, margin: best.score - (ranked[1]?.score ?? best.score), octaveMargin: best.score - (other?.score ?? best.score) };
  };
  const recovered = [];
  let renamed = 0;
  let next = 0;
  for (const frame of peaks(env.complex, 0.10)) {
    const t = frame / FPS;
    while (next < picks.length && picks[next].t <= t) next++;
    const previous = picks[next - 1];
    const since = t - (previous?.t ?? -Infinity), gap = (picks[next]?.t ?? t + 0.3) - t;
    const short = since >= 0.035 && since <= 0.05;
    if (!previous || (!short && (previous.confirmed || since < 0.055)) || since > 0.09 || gap < 0.065) continue;
    if (t - (recovered.at(-1)?.t ?? -Infinity) < 0.055) continue;
    const later = rank(t, gap);
    if (!later || later.midi < 41 || later.score < 0.35) continue;
    const laterPitch = hz2m(A.pyinF0(t, gap)) - A.off;
    const direct = Math.abs(laterPitch - later.midi) <= 0.25 && A.rise(later.hz, t, gap) >= 5;
    const upperOctave = Math.abs(laterPitch + 12 - later.midi) <= 0.25 && later.score >= 0.45 &&
      powerGrowth(pickPower(y, t - 0.026, t - 0.012)[1], pickPower(y, t + 0.004, t + 0.018)[1]) >= 5;
    if (short) {
      // When the second pick dominates the wide pitch window, pYIN may
      // follow its lower octave. Verify both attacks before splitting it.
      if (previous.key !== later.key || !(Math.abs(laterPitch + 12 - later.midi) <= 0.25) || later.octaveMargin < 0.17 ||
          A.rise(later.hz, t, gap) < 8 || A.rise(later.hz / 2, t, gap) >= 5) continue;
    } else if (later.margin < 0.17 || (!direct && !upperOctave)) continue;
    const early = rank(previous.t, since);
    const earlyPitch = hz2m(A.pyinF0(previous.t, since)) - A.off;
    if (!early || early.key === later.key || !(Math.abs(earlyPitch - early.midi) <= 0.25) ||
        early.score < 0.18 || early.margin < 0.15) continue;
    if (previous.key !== early.key) renamed++;
    previous.key = early.key;
    previous.alternative = null;
    recovered.push({ t, key: later.key, confirmed: direct });
  }
  return { recovered, renamed };
}

// On the same string the old note can still dominate a pitch window. Look for
// a new pick transient at the same pitch, inside a run of alike notes.
function recoverRepeatedPicks(A, y, env, picks, appKeys, shortImpulse = false) {
  const recovered = [];
  let next = 0;
  for (const frame of peaks(env.complex, shortImpulse ? 0.10 : 0.14)) {
    const t = frame / FPS;
    while (next < picks.length && picks[next].t <= t) next++;
    const previous = picks[next - 1], earlier = picks[next - 2], following = picks[next];
    if (!previous || t - previous.t > 0.32) continue;
    const last = Math.max(previous.t, recovered.at(-1)?.t ?? -Infinity);
    const gap = (following?.t ?? t + 0.3) - t;
    if (t - last < 0.05 || gap < 0.05) continue;
    const betweenRepeats = following?.key === previous.key && gap <= 0.32;
    const continuesRun = earlier?.key === previous.key && t - earlier.t <= 0.45;
    const midi = appKeys[previous.key].midi;
    if (midi < 41 || !(betweenRepeats || continuesRun)) continue;
    if (shortImpulse) {
      // A very short pick impulse can vanish in the 14 ms average. It can
      // inform playback during an established same-pitch run.
      if (!continuesRun || !previous.confirmed || t - previous.t > 0.14) continue;
      const pulse = Math.max(...[-0.006, 0, 0.006].map(dt => pickPower(y, t + dt, t + dt + 0.006)[1]));
      const before = pickPower(y, t - 0.018, t - 0.006)[1];
      if (powerGrowth(before, pulse) < 9) continue;
    } else {
      const [preBody, preClick] = pickPower(y, t - 0.026, t - 0.012);
      const [postBody, postClick] = pickPower(y, t + 0.004, t + 0.018);
      const click = powerGrowth(preClick, postClick);
      if (click < 8 && (click < 3 || powerGrowth(preBody, postBody) < 2.3)) continue;
    }
    const pitch = hz2m(A.pyinF0(t, gap)) - A.off;
    if (!(Math.abs(pitch - midi) <= 0.3)) continue;
    recovered.push({ t, key: previous.key, confirmed: !shortImpulse });
  }
  return recovered;
}


// ------------------------------------------------------------------ CREPE tiny (fourth pitch voter, as on the Mac)
// The weights (media/crepe-tiny.bin, tools/lab/export_crepe_tiny.py from torchcrepe, MIT) run here as plain loops.
// Same as torchcrepe: 1024 samples at 16 kHz, mean 0 / std 1, six conv layers (relu, batch norm, max pool 2), sigmoid.
const CIN = [1, 128, 16, 16, 16, 32], COUT = [128, 16, 16, 16, 32, 64], CK = [512, 64, 64, 64, 64, 64];
const CBINS = Float64Array.from({ length: 360 }, (_, i) => 69 + 12 * Math.log2(10 * 2 ** ((1997.3794084376191 + 20 * i) / 1200) / 440));
export function crepeModel(w) {
  let o = 0; const take = (n) => { const a = w.subarray(o, o + n); o += n; return a; };
  const L = CIN.map((ci, i) => { const co = COUT[i], k = CK[i]; return { ci, co, k, W: take(co * ci * k), b: take(co), g: take(co), be: take(co), mu: take(co), v: take(co) }; });
  const CW = take(360 * 256), CB = take(360);
  if (o !== w.length) throw new Error('CREPE weights: wrong size');
  return { L, CW, CB };
}
function crepeFrame(M, fr) {
  let x = [fr], len = 1024;
  M.L.forEach((l, li) => {
    const pl = li ? 31 : 254, pr = li ? 32 : 254, st = li ? 1 : 4, P = len + pl + pr, out = Math.floor((P - l.k) / st) + 1;
    const xp = x.map((c) => { const a = new Float32Array(P); a.set(c, pl); return a; }), y = [];
    for (let co = 0; co < l.co; co++) {
      const r = new Float32Array(out); r.fill(l.b[co]);
      for (let ci = 0; ci < l.ci; ci++) {
        const wo = (co * l.ci + ci) * l.k, W = l.W, a = xp[ci];
        const k4 = l.k & ~3;
        for (let t = 0; t < out; t++) {
          let s0 = 0, s1 = 0, s2 = 0, s3 = 0; const b0 = t * st;
          for (let j = 0; j < k4; j += 4) { const wj = wo + j, aj = b0 + j; s0 += W[wj] * a[aj]; s1 += W[wj + 1] * a[aj + 1]; s2 += W[wj + 2] * a[aj + 2]; s3 += W[wj + 3] * a[aj + 3]; }
          r[t] += (s0 + s1) + (s2 + s3);
        }
      }
      const sc = l.g[co] / Math.sqrt(l.v[co] + 0.0010000000474974513), h = Math.floor(out / 2), pooled = new Float32Array(h);
      for (let t = 0; t < out; t++) r[t] = (Math.max(0, r[t]) - l.mu[co]) * sc + l.be[co];
      for (let t = 0; t < h; t++) pooled[t] = Math.max(r[2 * t], r[2 * t + 1]);
      y.push(pooled);
    }
    x = y; len = y[0].length;
  });
  const feat = new Float32Array(256); for (let c = 0; c < 64; c++) for (let h = 0; h < 4; h++) feat[h * 64 + c] = x[c][h];
  const act = new Float64Array(360); let am = 0;
  for (let i = 0; i < 360; i++) { let z = M.CB[i]; const o = i * 256; for (let j = 0; j < 256; j++) z += M.CW[o + j] * feat[j]; act[i] = 1 / (1 + Math.exp(-z)); if (act[i] > act[am]) am = i; }
  let ws = 0, wm = 0; for (let i = Math.max(0, am - 4); i < Math.min(360, am + 5); i++) { ws += act[i]; wm += act[i] * CBINS[i]; }
  return [wm / Math.max(1e-9, ws), act[am]];
}
// frame k of 10 ms, centred at k * 0.01 s (torchcrepe.preprocess with pad=True)
export function crepeAt(M, y16, k, cache) {
  if (cache.has(k)) return cache.get(k);
  const fr = new Float32Array(1024), a = k * 160 - 512; let mu = 0;
  for (let i = 0; i < 1024; i++) { const j = a + i; fr[i] = j >= 0 && j < y16.length ? y16[j] : 0; mu += fr[i]; }
  mu /= 1024; let v = 0; for (let i = 0; i < 1024; i++) { fr[i] -= mu; v += fr[i] * fr[i]; }
  const sd = Math.max(1e-10, Math.sqrt(v / 1023)); for (let i = 0; i < 1024; i++) fr[i] /= sd;
  const r = crepeFrame(M, fr); cache.set(k, r); return r;
}
// transcribe.window_pitch on the CREPE track, computing only the frames it needs
function crepeWindow(M, y16, cache, o, nxt, a = 0.025, b = 0.15, minc = 0.3) {
  const hi = Math.max(o + a + 0.03, Math.min(nxt - 0.005, o + b)), nf = Math.floor(y16.length / 160) + 1;
  const frames = (lo, up) => { const r = []; for (let k = Math.max(0, Math.ceil(lo / 0.01 - 1e-9)); k < nf && k * 0.01 <= up + 1e-9; k++) r.push(k); return r; };
  let s = frames(o + a, hi).map((k) => crepeAt(M, y16, k, cache)).filter((r) => r[1] >= minc);
  if (s.length < 2) s = frames(o, o + 0.08).map((k) => crepeAt(M, y16, k, cache));
  if (!s.length) return NaN;
  const pairs = s.map((r) => [r[0], r[1] + 1e-3]).sort((x, y) => x[0] - y[0]), tot = pairs.reduce((z, p) => z + p[1], 0); let cw = 0;
  for (const p of pairs) { cw += p[1]; if (cw >= tot / 2) return p[0]; }
  return pairs[pairs.length - 1][0];
}

// ------------------------------------------------------------------ the whole thing
// y: mono Float32Array at 22050 Hz; y32 and y44: the same at 32000 and 44100 Hz; appKeys: js/notes.js NOTES;
// progress(fraction, words). The maqam step reads pitch at 44.1 kHz with fmin 65, as import_pilot.py does on a phone
// recording (measured 2026-11-29: at 22.05 kHz / fmin 60 one of the three test recordings tied with a quarter-tone
// neighbour and lost).
let VOTE_SIEVE = true; export const setVoteSieve = (v) => { VOTE_SIEVE = v; };
export const PREF = ['doLL', 'reLL', 'miBLL', 'miLL', 'faL', 'faHSL', 'solL', 'laBL', 'laL', 'siL', 'siLN', 'doL', 're', 'miB', 'mi', 'miN',
  'fa', 'faHS', 'faS', 'sol', 'laB', 'laHF', 'la', 'si', 'siN', 'do', 'reH', 'miH', 'miNH', 'faH', 'laBH', 'laH', 'doSL', 'doS', 'reHFL', 'reHF', 'reHSL', 'reHS'];
export function analyze(y, y32, y44, appKeys, progress = () => {}, { y16 = null, crepe = null, pesto = null } = {}) {
  const CM = crepe && y16 ? crepeModel(crepe) : null, ccache = new Map();
  const t0 = Date.now();
  progress(0.02, 'Finding the picks');
  const { env } = envelopes(y);
  const ts = noteStarts(env, 0, y.length / SR);
  if (!ts.length) throw new Error('No oud picks found in this recording.');
  progress(0.15, 'Listening to the pitch');
  const py = pyin(y, { fmin: 60, fmax: 900, sr: SR, frame: 2048, hop: 256 });
  const track = { t: Array.from(py.f0, (_, i) => i * 256 / SR), m: Array.from(py.f0, (f) => (f > 0 ? hz2m(f) : NaN)), c: py.vprob };
  progress(0.3, 'Finding the maqam');
  const pm = pyin(y44, { fmin: 65, fmax: 900, sr: 44100, frame: 2048, hop: 256 });
  const vm = [], vw = []; pm.f0.forEach((f, i) => { if (pm.voiced[i]) { vm.push(hz2m(f)); vw.push(pm.vprob[i] + 0.05); } });
  const fits = [];
  for (const fam of Object.keys(FAMILIES)) for (let tonic = 0; tonic < 12; tonic++) {
    const km = scaleKeys(FAMILIES[fam].map((i) => (tonic + i) % 12)).map((k) => k[1]);
    // Tuning is a fine correction only (2026-11-29, owner's takes): a wider range let a short clip fit the wrong
    // maqam with a 0.7-1.5 half-step "retune"; a bigger shift is a different tonic, which this loop already tries.
    const r = fitOffset(vm, vw, km, -TUNE_MAX, TUNE_MAX); fits.push({ cost: r.cost, fam, tonic });
  }
  const fitOrder = (a, b) => a.cost - b.cost || (a.fam < b.fam ? -1 : a.fam > b.fam ? 1 : a.tonic - b.tonic);
  const keysFor = ({ fam, tonic }) => scaleKeys(FAMILIES[fam].map(i => (tonic + i) % 12));
  let scaleFits = fits.sort(fitOrder), keys = keysFor(scaleFits[0]), km = keys.map(k => k[1]);
  progress(0.5, 'Naming the notes');
  const wp = windowPitch(track, ts);
  let tun = fitOffset(wp.m, wp.c.map(c => c + 0.05), km, -TUNE_MAX, TUNE_MAX);
  if (Math.abs(tun.off) > 0.75) {
    // If the whole recording implies a large retune, cross-check it with the
    // clearest pitched attacks. Noise between picks can dominate frame counts.
    const stable = ts.map((t, i) => ({ t, midi: wp.m[i], c: wp.c[i] })).filter(({ t, midi, c }) => {
      if (!(midi >= 41 && midi <= HI && c >= 0.25)) return false;
      const before = pickPower(y, t - 0.09, t - 0.01)[0], after = pickPower(y, t + 0.015, t + 0.095)[0];
      return powerGrowth(before, after) >= 8;
    });
    if (stable.length >= 3 && new Set(stable.map(p => Math.round(p.midi))).size >= 2) {
      const pitches = stable.map(p => p.midi), weights = stable.map(p => p.c);
      const anchored = fits.map(f => ({ ...f, ...fitOffset(pitches, weights, keysFor(f).map(k => k[1]), -0.75, 0.75) })).sort(fitOrder);
      if (anchored[0].cost <= 0.018) {
        scaleFits = anchored;
        keys = keysFor(anchored[0]);
        km = keys.map(k => k[1]);
        tun = anchored[0];
      }
    }
  }
  const win = scaleFits[0], off = Math.round(tun.off * 100) / 100;
  const S = templateScores(y, ts, km, off);
  // The Three Witnesses sieve reads the newly sounding partials at each pick.
  const A = new WAudio(y32, off);
  let pestoFrames = 0;
  const names = ts.map((t, i) => {
    const row = S[i], mu = row.reduce((a, b) => a + b, 0) / row.length, sd = Math.sqrt(row.reduce((a, b) => a + (b - mu) ** 2, 0) / row.length);
    const Z = row.map((v) => (v - mu) / (sd + 1e-9)), votes = new Array(km.length).fill(0), who = {};
    let crepePitch, pestoEstimate;
    const gap = (ts[i + 1] ?? t + 0.3) - t;
    const votePitch = (source, midi) => {
      if (!Number.isFinite(midi)) return;
      const target = midi - off;
      let closest = 0;
      km.forEach((k, j) => { if (Math.abs(target - k) < Math.abs(target - km[closest])) closest = j; });
      votes[closest]++;
      who[source] = km[closest];
    };
    let tz = 0; Z.forEach((z, j) => { if (z > Z[tz]) tz = j; }); votes[tz]++; who.template = km[tz];
    votePitch('pyin', wp.m[i]);
    if (VOTE_SIEVE) {
      const [f, w] = A.peaks(t, gap);
      if (f.length >= 2) { let sj = 0, best = -Infinity; km.forEach((k, j) => { const v = sieve(f, w, m2hz(k + off)); if (v > best) { best = v; sj = j; } }); votes[sj]++; who.sieve = km[sj]; }
    }
    // CREPE only where the three do not all agree (where they agree it cannot change the winner)
    const nv = (VOTE_SIEVE ? 3 : 2);
    if (CM && Math.max(...votes) < nv) {
      if (i % 4 === 0) progress(0.5 + 0.1 * i / ts.length, 'Naming the notes');
      crepePitch = crepeWindow(CM, y16, ccache, t, i + 1 < ts.length ? ts[i + 1] : t + 1);
      votePitch('crepe', crepePitch);
    }
    // One PESTO frame in the middle of the post-pick window is enough to break an unsettled vote.
    // The 10 ms grid follows the Mac pitch track. Do not run the model where its vote cannot change the winner.
    let sieveTie = -1;
    if (pesto && Math.max(...votes) < nv) {
      const end = Math.max(t + 0.055, Math.min((ts[i + 1] ?? t + 1) - 0.005, t + 0.15));
      const frame = Math.min(Math.floor(y.length / 221), Math.round((t + 0.025 + end) / 0.02));
      pestoEstimate = pestoPitch(pesto, y, frame);
      votePitch('pesto', pestoEstimate);
      pestoFrames++;
      // Prefer the four Mac voters. The sieve has a quarter vote in a tie.
      if (who.sieve != null) {
        sieveTie = km.indexOf(who.sieve);
        votes[sieveTie] -= 0.75;
      }
    }
    const scores = votes.map((v, j) => v + 0.01 * Z[j]);
    const bestPitch = () => scores.reduce((best, score, j) => score > scores[best] ? j : best, 0);
    let b = bestPitch();
    if (b === sieveTie) {
      scores[sieveTie] -= 0.25;
      const rival = bestPitch();
      if (rival !== b) {
        // Keep the tie-break if its pitch already has the minimum attack evidence
        // required by Three Witnesses. Otherwise check whether the rival does.
        const originalRise = A.rise(m2hz(km[b] + off), t, gap);
        if (originalRise < 5) {
          const rivalRise = A.rise(m2hz(km[rival] + off), t, gap);
          if (rivalRise >= Math.max(5, originalRise + 2)) b = rival;
        }
      }
    }
    return { name: keys[b][0], midi: km[b], agree: votes[b] / nv, who, crepePitch, pestoEstimate };
  });
  // to the app's keys (import_to_song.py key_of: the nearest key within 0.3 half step, in PREF order)
  const keyOf = (m) => { let best = null; for (const k of PREF) if (appKeys[k] && Math.abs(appKeys[k].midi - m) <= 0.3 && (!best || Math.abs(appKeys[k].midi - m) < Math.abs(appKeys[best].midi - m))) best = k; return best; };
  const scale = new Set(km.map(keyOf));
  const attackPitches = [...new Set(PREF.filter(k => appKeys[k]).map(k => appKeys[k].midi))];
  const supportedAttack = (key, t, gap) => {
    if (!key || gap < 0.10) return false;
    const midi = appKeys[key].midi;
    if (midi < 41) return false;
    const [f, weights] = A.peaks(t, gap);
    if (f.length < 2) return false;
    const score = sieve(f, weights, m2hz(midi + off));
    return score >= 0.25 && attackPitches.every(m => m === midi || sieve(f, weights, m2hz(m + off)) <= score - 0.12) &&
      A.nearAttackRise(midi, t, gap) >= 5;
  };
  const D = ts.map((t, i) => {
    const { midi, who, crepePitch, pestoEstimate } = names[i];
    const pitch = wp.m[i] - off;
    const outside = [];
    const candidate = keyOf(pitch);
    if (candidate && !scale.has(candidate) && wp.c[i] >= 0.4 && Math.abs(appKeys[candidate].midi - pitch) <= 0.18) {
      outside.push({ key: candidate, midi: appKeys[candidate].midi, octave: false });
    }
    const neural = keyOf((crepePitch + pestoEstimate) / 2 - off);
    // When both models hear the upper octave, the witness pass checks that
    // the lower octave did not have its own attack. Keep this in Listen only.
    if (neural && !scale.has(neural)) {
      const target = appKeys[neural].midi;
      if (Math.abs(crepePitch - off - target) <= 0.25 && Math.abs(pestoEstimate - off - target) <= 0.25 &&
          Math.abs(pitch + 12 - target) <= 0.25) outside.push({ key: neural, midi: target, octave: true });
    }
    const measured = candidate && wp.c[i] >= 0.5 && Math.abs(appKeys[candidate].midi - pitch) <= 0.2 ? candidate : null;
    const gap = (ts[i + 1] ?? t + 0.3) - t;
    const key = keyOf(midi) ?? (supportedAttack(measured, t, gap) ? measured : null);
    return { t, key, template: keyOf(who.template), outside, measured };
  }).filter((d) => d.key);
  if (!D.length) throw new Error('No notes on the oud found in this recording.');
  progress(0.6, 'Checking each note (Three Witnesses)');
  const first = D[0].t;
  const wn = D.map((d, i) => ({ t: d.t, g: i + 1 < D.length ? D[i + 1].t - d.t : 0.3, key: d.key, midi: appKeys[d.key].midi, outside: d.outside }));
  const W = witnesses(A, wn, (f) => progress(0.6 + 0.38 * f, 'Checking each note (Three Witnesses)'));
  const same = (a, b) => a && b && Math.abs(appKeys[a].midi - appKeys[b].midi) <= 0.3;
  let corrected = 0;
  const checked = D.map((d, i) => {
    const w = W[i];
    let key = d.key;
    if (w.outside) {
      corrected++;
      return { t: d.t, ...w.outside };
    }
    if (d.measured && Math.abs(appKeys[d.measured].midi - appKeys[key].midi) >= 0.35 && supportedAttack(d.measured, d.t, wn[i].g)) {
      corrected++;
      return { t: d.t, key: d.measured, confirmed: false };
    }
    // Recheck uncertain names against newly sounding harmonics. Do not replace an
    // attack that the original pitch already explains or move any pick times.
    if (w.sieve && !same(w.sieve, key) && w.originalRise < 5) {
      const agreesWithPyin = same(w.sieve, w.pyin);
      const hasStrongerAttack = w.rise >= Math.max(5, w.originalRise + 3);
      const agreesWithTemplate = same(w.sieve, d.template) && w.rise >= Math.max(8, w.originalRise + 6);
      if (hasStrongerAttack && (agreesWithPyin || agreesWithTemplate)) {
        key = w.sieve;
        corrected++;
      }
    }
    // String 6 (under فا قرار, 41): a phone barely records it, so pyin often reads a note an octave low there (owner,
    // 2026-11-29: "thinking he's playing s6 over and over"). Keep it only if its own pitch rises 5 dB at the pick;
    // otherwise it is the octave above. (w.rise is the named key's rise; recompute for an octave fix.)
    if (key && appKeys[key].midi < 41 && !(w.rise != null && w.rise >= 5)) {
      const up = keyOf(appKeys[key].midi + 12);
      if (up) { key = up; corrected++; }
    }
    const confirmed = !!(same(w.sieve, key) && same(w.pyin, key) && w.rise != null && w.rise >= 5);
    const conflicting = !confirmed && w.sieve && w.pyin && !same(w.sieve, key) && !same(w.pyin, key);
    return { t: d.t, key, confirmed, alternative: conflicting ? w : null };
  });
  progress(0.98, 'Rechecking fast picks');
  const recovered = recoverFastPicks(A, env, checked, appKeys);
  const anchored = [...checked, ...recovered].sort((a, b) => a.t - b.t);
  const { recovered: pairs, renamed } = recheckUnconfirmedPairs(A, y, env, anchored, appKeys);
  corrected += renamed;
  const withPairs = [...anchored, ...pairs].sort((a, b) => a.t - b.t);
  const repeats = recoverRepeatedPicks(A, y, env, withPairs, appKeys);
  const withRepeats = [...withPairs, ...repeats].sort((a, b) => a.t - b.t);
  const softRepeats = recoverRepeatedPicks(A, y, env, withRepeats, appKeys, true);
  const timeline = [...withRepeats, ...softRepeats].sort((a, b) => a.t - b.t);
  const notes = [], unlabelledPicks = [];
  let line = 1, inline = 0, lastMain = null, lastTime = null, confirmed = 0, low = 0;
  timeline.forEach((d, i) => {
    const t = Math.round((d.t - first) * 1000) / 1000;
    let key = d.key;
    let ok = d.confirmed;
    if (!ok && isUnverifiedLeadIn(y, d.t, timeline[i + 1])) {
      unlabelledPicks.push(t);
      return;
    }
    if (d.alternative) {
      const neighbors = [timeline[i - 1], timeline[i + 1]];
      const repeat = neighbors.some(n => n?.key === key && Math.abs(n.t - d.t) <= 0.32);
      const gap = (timeline[i + 1]?.t ?? d.t + 0.3) - d.t;
      // Preserve the time of a detected attack even if its pitch cannot be named.
      // Soft repeats can keep a stable pitch without another large rise.
      if (!repeat && gap >= 0.10 && A.nearAttackRise(appKeys[key].midi, d.t, gap) < 3) {
        if (d.alternative.rise >= 9) {
          key = d.alternative.sieve;
          corrected++;
        } else {
          unlabelledPicks.push(t);
          return;
        }
      }
    }
    if (ok) confirmed++;
    if (ok && appKeys[key].midi < 41) { ok = false; low++; }          // the listener cannot hear under فا قرار
    if (ok && lastMain !== null && inline >= 5 && (d.t - lastTime >= 0.45 || inline >= 14)) {
      line++; inline = 0;
    }
    const flag = ok && lastMain === key ? 'r' : ok ? '' : 'g';
    if (ok) lastMain = key;
    notes.push(flag ? [t, key, line, flag] : [t, key, line]); inline++;
    lastTime = d.t;
  });
  if (!notes.length) throw new Error('The picks were found, but their pitches could not be identified. Try a shorter oud passage.');
  progress(1, 'Done');
  return {
    notes, start: Math.round(first * 1000) / 1000, offset: off, maqam: `${win.fam} on ${SOLFA[win.tonic]}`,
    maqamFamily: win.fam, tonic: SOLFA[win.tonic], fits: scaleFits.slice(0, 4).map((f) => [`${f.fam} on ${SOLFA[f.tonic]}`, +f.cost.toFixed(3)]),
    votes: names.map((n) => n.who), crepeFrames: ccache.size, pestoFrames, picks: ts.length, dropped: ts.length - D.length,
    corrected, recovered: recovered.length + pairs.length, recoveredRepeats: repeats.length + softRepeats.length,
    unlabelledPicks, confirmed, lowHeardOnly: low,
    witnesses: W, end: Math.round((timeline.at(-1).t - first) * 1000) / 1000 + 1,
    seconds: (Date.now() - t0) / 1000,
  };
}
