// Band-limited resampling for the upload (moved here unchanged from js/my-songs.js on 2026-12-18 by Builder 9, so the
// reader's worker, js/upload-worker.js, can make the copies itself: UP_RESAMPLE_WORKER in js/my-songs.js).
// band-limited resampling (windowed sinc: a Hann-windowed sinc, 16 zero crossings, cut at the lower Nyquist)
// UP_RESAMPLE (2026-12-12, the owner's upload orders item 1): EVERY step down uses this. Chromium's OfflineAudioContext
// resamples a buffer by interpolation with no low-pass, so the highs above the new Nyquist fold down into the band the
// analyzer reads (measured on hiss: see upload-in-app.md). The filter is the same as before; for rates with a small
// ratio (44.1 kHz -> 22.05 / 32 / 16 kHz) its taps are computed once per phase (polyphase), so a 5-minute recording
// takes seconds, not minutes; the output equals the direct form (resampleDirect) to float rounding.
export function resampleDirect(x, sIn, sOut) {
  const r = sOut / sIn, n = Math.floor(x.length * r), out = new Float32Array(n), fc = Math.min(1, r), half = 16;
  for (let i = 0; i < n; i++) {
    const c = i / r, a = Math.ceil(c - half / fc), b = Math.floor(c + half / fc); let s = 0;
    for (let j = Math.max(0, a); j <= Math.min(x.length - 1, b); j++) {
      const d = (j - c) * fc, w = 0.5 + 0.5 * Math.cos(Math.PI * d / half), sinc = d === 0 ? 1 : Math.sin(Math.PI * d) / (Math.PI * d);
      s += x[j] * fc * sinc * w;
    }
    out[i] = s;
  }
  return out;
}
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
export function resampleJS(x, sIn, sOut) {
  if (!Number.isInteger(sIn) || !Number.isInteger(sOut)) return resampleDirect(x, sIn, sOut);
  const g = gcd(sIn, sOut), p = sOut / g, q = sIn / g;
  if (p > 4096) return resampleDirect(x, sIn, sOut);
  const r = sOut / sIn, n = Math.floor(x.length * r), out = new Float32Array(n), fc = Math.min(1, r), half = 16, L = x.length;
  const lo = new Int32Array(p), taps = [];
  for (let ph = 0; ph < p; ph++) {   // output i = k * p + ph sits at input c = floor(i * q / p) + ph * q % p / p
    const fr = (ph * q % p) / p, a = Math.ceil(fr - half / fc), b = Math.floor(fr + half / fc), w = new Float64Array(b - a + 1);
    for (let m = a; m <= b; m++) { const d = (m - fr) * fc, win = 0.5 + 0.5 * Math.cos(Math.PI * d / half), sinc = d === 0 ? 1 : Math.sin(Math.PI * d) / (Math.PI * d); w[m - a] = fc * sinc * win; }
    lo[ph] = a; taps.push(w);
  }
  for (let i = 0; i < n; i++) {
    const ph = i % p, ci = Math.floor(i * q / p), w = taps[ph], j0 = ci + lo[ph];
    let s = 0;
    const m0 = Math.max(0, -j0), m1 = Math.min(w.length, L - j0);
    for (let m = m0; m < m1; m++) s += x[j0 + m] * w[m];
    out[i] = s;
  }
  return out;
}
// a step down or none (the worker has no OfflineAudioContext, so it never steps up): the page's resample() for sOut <= sIn
export function resampleDown(x, sIn, sOut) { return sIn === sOut ? x : resampleJS(x, sIn, sOut); }
