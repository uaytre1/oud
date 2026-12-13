// Oud vs. Non-Oud Scene & Event Gate (2026-12-13, Antigravity — Priority 2)
// Pure DSP, zero DOM: usable by both the Upload Worker (js/upload-analyze.js) and live mic / playback.
// Design rule (owner): clean solo oud recordings MUST stay 100% untouched (scene.clean === true bypasses
// all interference gates). Only when background noise, drums/knocks, or talking are detected does the
// event gate prune non-oud hits (darbuka dum/tek, claps, knocks, spoken syllables) while keeping real oud plucks.

export const DEF_SR = 22050;

// 4th-order Butterworth high-pass filter (two cascaded biquads) used ONLY when heavy low-end
// percussion (darbuka dum, 65-95 Hz) is detected (scene.drums && dumRate >= 0.30).
// Strips sub-100 Hz drum thumps so pitch trackers (pyin, sieve, templates) lock onto the oud melody
// instead of the drum beat. Never runs on clean solo oud recordings.
export function highPass4(y, sr = DEF_SR, fc = 110) {
  const bq = (x, q) => {
    const w0 = 2 * Math.PI * fc / sr, c = Math.cos(w0), s = Math.sin(w0), a = s / (2 * q);
    const b0 = (1 + c) / 2, b1 = -(1 + c), b2 = (1 + c) / 2, a0 = 1 + a, a1 = -2 * c, a2 = 1 - a;
    const o = new Float32Array(x.length);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < x.length; i++) {
      const x0 = x[i], y0 = (b0 * x0 + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
      o[i] = y0; x2 = x1; x1 = x0; y2 = y1; y1 = y0;
    }
    return o;
  };
  return bq(bq(y, 0.5412), 1.3066);
}

function makeFft(N) {
  const rev = new Uint32Array(N), bits = Math.log2(N);
  for (let i = 0; i < N; i++) { let r = 0; for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b); rev[i] = r; }
  const cos = new Float64Array(N / 2), sin = new Float64Array(N / 2);
  for (let i = 0; i < N / 2; i++) { cos[i] = Math.cos(-2 * Math.PI * i / N); sin[i] = Math.sin(-2 * Math.PI * i / N); }
  const re = new Float64Array(N), im = new Float64Array(N);
  return (src, off, L, win) => {
    re.fill(0); im.fill(0);
    const M = Math.min(L, N);
    for (let i = 0; i < M; i++) re[rev[i]] = (src[off + i] || 0) * (win ? win[i] : 1);
    for (let s = 2; s <= N; s <<= 1) {
      const h = s >> 1, st = N / s;
      for (let a = 0; a < N; a += s) for (let j = 0; j < h; j++) {
        const k = j * st, u = a + j, v = u + h;
        const tr = re[v] * cos[k] - im[v] * sin[k], ti = re[v] * sin[k] + im[v] * cos[k];
        re[v] = re[u] - tr; im[v] = im[u] - ti; re[u] += tr; im[u] += ti;
      }
    }
    return { re, im };
  };
}

const FFT1024 = makeFft(1024);
const FFT2048 = makeFft(2048);
const HANN1024 = Float64Array.from({ length: 1024 }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / 1023));

// Average band power (dB) over [a, b] seconds in [fLo, fHi] Hz.
export function bandPowerDb(y, a, b, fLo, fHi, sr = DEF_SR) {
  const i0 = Math.max(0, Math.round(a * sr)), i1 = Math.min(y.length, Math.round(b * sr)), L = i1 - i0;
  if (L < 32) return -120;
  const N = L <= 1024 ? 1024 : 2048, fft = N === 1024 ? FFT1024 : FFT2048;
  const M = Math.min(L, N);
  const win = Float64Array.from({ length: M }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / Math.max(1, M - 1)));
  const { re, im } = fft(y, i0, M, win);
  const k0 = Math.max(1, Math.round(fLo * N / sr)), k1 = Math.min(N / 2, Math.round(fHi * N / sr));
  let e = 0; for (let k = k0; k <= k1; k++) e += re[k] * re[k] + im[k] * im[k];
  return 10 * Math.log10(e / M + 1e-20);
}

// Harmonic comb SNR (dB) at harmonics 1..4 of f0 in [t + 20ms, t + 95ms].
// Real oud plucks ring with sharp harmonic peaks (~20-35 dB above local floor);
// drum hits, knocks, claps, and unvoiced/noisy speech read much lower (~4-16 dB).
export function harmonicSnr(y, t, f0, sr = DEF_SR) {
  const i0 = Math.max(0, Math.round((t + 0.02) * sr)), i1 = Math.min(y.length, Math.round((t + 0.095) * sr)), L = i1 - i0;
  if (L < 256 || !Number.isFinite(f0) || f0 < 60) return 0;
  const N = 2048, M = Math.min(L, N);
  const win = Float64Array.from({ length: M }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (M - 1)));
  const { re, im } = FFT2048(y, i0, M, win);
  const db = new Float64Array(N / 2 + 1);
  for (let k = 0; k <= N / 2; k++) db[k] = 10 * Math.log10(re[k] * re[k] + im[k] * im[k] + 1e-20);
  const snrs = [];
  for (let h = 1; h <= 4; h++) {
    const f = f0 * h; if (f > 3500) break;
    const kc = Math.round(f * N / sr);
    let pk = -200; for (let k = Math.max(1, kc - 2); k <= Math.min(N / 2, kc + 2); k++) pk = Math.max(pk, db[k]);
    const fl = []; for (let k = Math.max(1, kc - 12); k <= Math.min(N / 2, kc + 12); k++) if (Math.abs(k - kc) > 3) fl.push(db[k]);
    fl.sort((a, b) => a - b);
    if (fl.length) snrs.push(pk - fl[fl.length >> 1]);
  }
  snrs.sort((a, b) => a - b);
  return snrs.length ? snrs[snrs.length >> 1] : 0;
}

// Per-event Oud-vs-Non-Oud classifier (usable by both upload analysis and live mic / playback).
// Returns acoustic features + boolean flags:
//   isDrum:   percussive snap (tek/clap: >=10 dB hi jump with <=1.2 dB oud-band rise) or thump (dum/knock: sub > oud, no tonal rise, low harmonicity)
//   isVoice:  non-plucked speech/noise event (weak harmonicity + no tonal pluck jump or steep falling pitch energy)
//   oudScore: 0..1 confidence that this event is a genuine oud pluck
export function scoreOudEvent(y, t, f0 = 220, sr = DEF_SR) {
  const sub = bandPowerDb(y, t, t + 0.06, 35, 95, sr);
  const oudNow = bandPowerDb(y, t, t + 0.06, 110, 1200, sr);
  const oudAfter = bandPowerDb(y, t + 0.01, t + 0.07, 110, 1400, sr);
  const oudBefore = bandPowerDb(y, t - 0.06, t - 0.005, 110, 1400, sr);
  const hiAfter = bandPowerDb(y, t, t + 0.03, 2200, 7000, sr);
  const hiBefore = bandPowerDb(y, t - 0.05, t - 0.005, 2200, 7000, sr);
  const subDom = sub - oudNow;
  const hiDom = hiAfter - oudNow;
  const oudJump = oudAfter - oudBefore;
  const hiJump = hiAfter - hiBefore;
  const hsnr = harmonicSnr(y, t, f0, sr);

  const isTek = hiJump >= 10.0 && oudJump <= 1.2 && (hiJump - oudJump) >= 11.0 && hiDom >= -8.0;
  const isDum = subDom >= -1.5 && oudJump <= 0.5 && hsnr < 12.0;
  const isDrum = isTek || isDum;
  const isVoice = !isDrum && hsnr < 14.0 && oudJump <= 0.5;
  // Continuous 0..1 score for live mic / playback gating
  let s = 0.5 + 0.025 * Math.max(-10, Math.min(15, hsnr - 16)) + 0.06 * Math.max(-4, Math.min(5, oudJump));
  if (isDrum) s -= 0.65;
  if (isVoice) s -= 0.35;
  const oudScore = Math.max(0, Math.min(1, Math.round(s * 100) / 100));
  return {
    subDom: +subDom.toFixed(1),
    hiDom: +hiDom.toFixed(1),
    oudJump: +oudJump.toFixed(1),
    hiJump: +hiJump.toFixed(1),
    hsnr: +hsnr.toFixed(1),
    isTek, isDum, isDrum, isVoice, oudScore,
  };
}

// Fast whole-clip scene classifier (~15 ms on 30 s audio).
// Clean solo oud recordings return clean: true so upload analysis leaves them 100% untouched.
export function classifyScene(y, sr = DEF_SR) {
  const N = 1024, H = 512, nf = Math.max(1, Math.floor((y.length - N) / H));
  const bin = (f) => Math.max(1, Math.min(N / 2, Math.round(f * N / sr)));
  const [b35, b95, b110, b1400, b2200, b6500] = [bin(35), bin(95), bin(110), bin(1400), bin(2200), bin(6500)];
  const rmsDb = new Float64Array(nf), subDb = new Float64Array(nf), oudDb = new Float64Array(nf), hiDb = new Float64Array(nf), flat = new Float64Array(nf);
  for (let f = 0; f < nf; f++) {
    const { re, im } = FFT1024(y, f * H, N, HANN1024);
    let tot = 0, sub = 0, oud = 0, hi = 0, logS = 0, linS = 0, cnt = 0;
    for (let k = 1; k <= N / 2; k++) {
      const p = re[k] * re[k] + im[k] * im[k]; tot += p;
      if (k >= b35 && k <= b95) sub += p;
      if (k >= b110 && k <= b1400) oud += p;
      if (k >= b2200 && k <= b6500) { hi += p; logS += Math.log(p + 1e-20); linS += p; cnt++; }
    }
    rmsDb[f] = 10 * Math.log10(tot + 1e-20);
    subDb[f] = 10 * Math.log10(sub + 1e-20);
    oudDb[f] = 10 * Math.log10(oud + 1e-20);
    hiDb[f] = 10 * Math.log10(hi + 1e-20);
    flat[f] = Math.exp(logS / Math.max(1, cnt)) / (linS / Math.max(1, cnt) + 1e-20);
  }
  const pct = (a, q) => { const s = Float64Array.from(a).sort(); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };
  const p90 = pct(rmsDb, 0.90);
  const hiFloorDb = pct(hiDb, 0.15) - p90;
  const medFlat = pct(flat, 0.50);

  // Detect genuine percussive hits:
  // - drum tek/clap: hi jumps >= 10 dB AND hi is loud relative to oud band (hiDb >= oudDb - 6) while oud band does not rise
  // - drum dum/knock: sub-95Hz surge near clip peak (>= p90 - 10), sub > oud, sharp sub rise >= 6 dB, no tonal oud rise
  let tekHits = 0, dumHits = 0, lastTek = -9, lastDum = -9, speechFrames = 0, activeFrames = 0;
  const actCut = p90 - 20;
  for (let f = 2; f + 3 < nf; f++) {
    if (rmsDb[f] < actCut) continue;
    activeFrames++;
    const hiBefore = Math.min(hiDb[f - 2], hiDb[f - 1]);
    const oudBefore = Math.max(oudDb[f - 2], oudDb[f - 1]);
    const oudAfter = Math.max(oudDb[f + 1], oudDb[f + 2]);
    const hiJump = hiDb[f] - hiBefore;
    const oudJump = oudAfter - oudBefore;
    if (f - lastTek >= 4 && hiJump >= 10 && hiDb[f] >= oudDb[f] - 6 && hiDb[f] >= p90 - 16 && oudJump <= 1.0 && (hiJump - oudJump) >= 11) {
      tekHits++; lastTek = f;
    }
    if (f - lastDum >= 4 && subDb[f] >= p90 - 10 && subDb[f] > oudDb[f] && subDb[f] - subDb[f - 2] >= 6 && oudJump <= 0.5) {
      dumHits++; lastDum = f;
    }
    // Speech / unvoiced consonant frame: sustained flat high energy competing with oud band
    if (flat[f] > 0.25 && hiDb[f] > oudDb[f] - 6 && oudDb[f] < p90 - 5) speechFrames++;
  }
  const dur = Math.max(1, y.length / sr);
  const tekRate = tekHits / dur, dumRate = dumHits / dur;
  const speechShare = speechFrames / Math.max(1, activeFrames);

  const noisy = hiFloorDb >= -29 && medFlat >= 0.36;
  const drums = tekRate >= 0.25 || dumRate >= 0.18;
  const speech = !noisy && speechShare >= 0.12;
  const clean = !noisy && !drums && !speech;

  return {
    clean, noisy, drums, speech,
    metrics: {
      hiFloorDb: +hiFloorDb.toFixed(1),
      medFlat: +medFlat.toFixed(3),
      tekRate: +tekRate.toFixed(2),
      dumRate: +dumRate.toFixed(2),
      speechShare: +speechShare.toFixed(3),
    },
  };
}

// Fast single-buffer classifier (~0.15 ms) for live mic / live playback frames (AnalyserNode Float32Array).
// Detects sub-95Hz drum/table knocks (isDum) and unpitched broadband hiss/claps (isFlatNoise) without touching
// clean plucked oud strings.
export function classifyLiveFrame(buf, sr = DEF_SR, f0 = 0) {
  const L = Math.min(buf.length, 2048);
  if (L < 256) return { isOud: true, isDum: false, isFlatNoise: false, subDom: -99, flat: 0, hsnr: 0 };
  const N = L <= 1024 ? 1024 : 2048, fft = N === 1024 ? FFT1024 : FFT2048;
  const win = Float64Array.from({ length: L }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (L - 1)));
  const { re, im } = fft(buf, 0, L, win);
  const bin = (f) => Math.max(1, Math.min(N / 2, Math.round(f * N / sr)));
  const [b35, b95, b110, b1400, b2200, b6500] = [bin(35), bin(95), bin(110), bin(1400), bin(2200), bin(6500)];
  let sub = 0, oud = 0, logS = 0, linS = 0, cnt = 0;
  const db = new Float64Array(N / 2 + 1);
  for (let k = 1; k <= N / 2; k++) {
    const p = re[k] * re[k] + im[k] * im[k];
    db[k] = 10 * Math.log10(p + 1e-20);
    if (k >= b35 && k <= b95) sub += p;
    if (k >= b110 && k <= b1400) oud += p;
    if (k >= b2200 && k <= b6500) { logS += Math.log(p + 1e-20); linS += p; cnt++; }
  }
  const subDom = 10 * Math.log10((sub + 1e-20) / (oud + 1e-20));
  const flat = Math.exp(logS / Math.max(1, cnt)) / (linS / Math.max(1, cnt) + 1e-20);
  let hsnr = 20;
  if (Number.isFinite(f0) && f0 >= 60) {
    const snrs = [];
    for (let h = 1; h <= 4; h++) {
      const f = f0 * h; if (f > 3500) break;
      const kc = Math.round(f * N / sr);
      let pk = -200; for (let k = Math.max(1, kc - 2); k <= Math.min(N / 2, kc + 2); k++) pk = Math.max(pk, db[k]);
      const fl = []; for (let k = Math.max(1, kc - 12); k <= Math.min(N / 2, kc + 12); k++) if (Math.abs(k - kc) > 3) fl.push(db[k]);
      fl.sort((a, b) => a - b);
      if (fl.length) snrs.push(pk - fl[fl.length >> 1]);
    }
    snrs.sort((a, b) => a - b);
    hsnr = snrs.length ? snrs[snrs.length >> 1] : 0;
  }
  const isDum = subDom >= 1.0 && hsnr < 12.0;
  const isFlatNoise = flat >= 0.48 && hsnr < 12.0;
  return { isOud: !isDum && !isFlatNoise, isDum, isFlatNoise, subDom: +subDom.toFixed(1), flat: +flat.toFixed(3), hsnr: +hsnr.toFixed(1) };
}
