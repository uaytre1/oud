// THE EAR's rating (moved out of js/ear.js on 2026-12-11, code review F1, with no change to a single operation): pure
// functions on Float32Arrays, so the same code runs on the page and in js/ear-worker.js. See js/ear.js for what it means.
// rate(o, c, shift, offset): the recording o against a render c; the recording's chroma is rolled by -round(offset x 2)
// quarter-tone bins (js/ear.js passes offset 0 when EAR_MAC is off).
export const SR = 22050;
export function fft(re, im) {   // in place, radix 2
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) {
    const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const ur = re[i + k], ui = im[i + k], vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci, vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
        re[i + k] = ur + vr; im[i + k] = ui + vi; re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}
// power STFT, centred (reflect padding), periodic Hann; returns frames of nfft/2+1 powers
function stft(y, nfft, hop) {
  const pad = nfft >> 1, L = y.length, x = new Float64Array(L + 2 * pad);
  for (let i = 0; i < x.length; i++) { let j = i - pad; if (j < 0) j = -j; if (j >= L) j = 2 * L - 2 - j; x[i] = y[Math.max(0, Math.min(L - 1, j))] || 0; }
  const win = Float64Array.from({ length: nfft }, (_, k) => 0.5 - 0.5 * Math.cos(2 * Math.PI * k / nfft)), F = 1 + Math.floor(L / hop), out = [];
  for (let f = 0; f < F; f++) {
    const re = new Float64Array(nfft), im = new Float64Array(nfft);
    for (let k = 0; k < nfft; k++) re[k] = (x[f * hop + k] || 0) * win[k];
    fft(re, im); const p = new Float64Array(nfft / 2 + 1); for (let k = 0; k <= nfft / 2; k++) p[k] = re[k] * re[k] + im[k] * im[k]; out.push(p);
  }
  return out;
}
let MEL = null;
function melBank() {   // librosa.filters.mel(sr 22050, n_fft 2048, n_mels 128), Slaney scale and norm
  if (MEL) return MEL;
  const fsp = 200 / 3, minLogHz = 1000, minLogMel = minLogHz / fsp, step = Math.log(6.4) / 27;
  const toMel = (f) => (f < minLogHz ? f / fsp : minLogMel + Math.log(f / minLogHz) / step), toHz = (m) => (m < minLogMel ? m * fsp : minLogHz * Math.exp(step * (m - minLogMel)));
  const n = 128, nb = 1025, mmax = toMel(SR / 2), pts = Array.from({ length: n + 2 }, (_, i) => toHz(mmax * i / (n + 1)));
  MEL = [];
  for (let m = 0; m < n; m++) {
    const w = new Float64Array(nb), lo = pts[m], c = pts[m + 1], hi = pts[m + 2], norm = 2 / (hi - lo);
    for (let k = 0; k < nb; k++) { const f = k * SR / 2048, v = Math.max(0, Math.min((f - lo) / (c - lo), (hi - f) / (hi - c))); w[k] = v * norm; }
    MEL.push(w);
  }
  return MEL;
}
function onset(y) {
  const P = stft(y, 2048, 256), M = melBank(), F = P.length, S = P.map((p) => M.map((w) => { let s = 0; for (let k = 0; k < w.length; k++) if (w[k]) s += w[k] * p[k]; return 10 * Math.log10(Math.max(1e-10, s)); }));
  let top = -Infinity; for (const fr of S) for (const v of fr) if (v > top) top = v;
  for (const fr of S) for (let m = 0; m < fr.length; m++) fr[m] = Math.max(fr[m], top - 80);
  const o = new Float64Array(F);
  for (let f = 1; f < F; f++) { let s = 0; for (let m = 0; m < 128; m++) s += Math.max(0, S[f][m] - S[f - 1][m]); o[f] = s / 128; }
  const env = new Float64Array(F); for (let f = 0; f < F; f++) env[f] = f >= 5 ? o[f - 4] : 0;   // librosa pads lag + n_fft/(2 hop) = 5 frames in front
  const out = new Float64Array(F); for (let f = 0; f < F; f++) out[f] = Math.max(env[f], env[(f + 1) % F], env[(f - 1 + F) % F]);   // sound_rating's 3-frame max
  return out;
}
function rms(y) {
  const F = 1 + Math.floor(y.length / 512), out = new Float64Array(F);
  for (let f = 0; f < F; f++) { let s = 0; for (let k = 0; k < 1024; k++) { const j = f * 512 - 512 + k; const v = j >= 0 && j < y.length ? y[j] : 0; s += v * v; } out[f] = 20 * Math.log10(Math.sqrt(s / 1024) + 1e-6); }
  return out;
}
function chroma(y) {
  const P = stft(y, 4096, 512), cls = new Int16Array(2049).fill(-1);
  for (let k = 1; k <= 2048; k++) { const f = k * SR / 4096; if (f >= 55 && f <= 4200) cls[k] = ((Math.round(24 * Math.log2(f / 440)) % 24) + 24) % 24; }
  return P.map((p) => { const c = new Float64Array(24); for (let k = 1; k <= 2048; k++) if (cls[k] >= 0) c[cls[k]] += Math.sqrt(p[k]); let m = 0; for (const v of c) m = Math.max(m, v); if (m > 0) for (let i = 0; i < 24; i++) c[i] /= m; return c; });
}
const features = (y) => ({ o: onset(y), c: chroma(y), r: rms(y) });
function pear(a, b) {
  const n = Math.min(a.length, b.length); let ma = 0, mb = 0; for (let i = 0; i < n; i++) { ma += a[i]; mb += b[i]; } ma /= n; mb /= n;
  let sab = 0, saa = 0, sbb = 0; for (let i = 0; i < n; i++) { const u = a[i] - ma, v = b[i] - mb; sab += u * v; saa += u * u; sbb += v * v; }
  return saa < 1e-18 || sbb < 1e-18 ? 0 : sab / Math.sqrt(saa * sbb);
}
function sims(fo, fc) {
  const n = Math.min(fo.c.length, fc.c.length); let top = -Infinity; for (let i = 0; i < n; i++) top = Math.max(top, fo.r[i]);
  let s = 0, k = 0;
  for (let i = 0; i < n; i++) {
    if (fo.r[i] < top - 40) continue;
    let d = 0, na = 0, nb = 0; for (let j = 0; j < 24; j++) { d += fo.c[i][j] * fc.c[i][j]; na += fo.c[i][j] ** 2; nb += fc.c[i][j] ** 2; }
    s += d / (Math.sqrt(na) * Math.sqrt(nb) + 1e-9); k++;
  }
  return [pear(fo.o, fc.o), k ? s / k : 0, pear(fo.r, fc.r)];
}
// the rating of a candidate render c against the recording o (same length, 22050 Hz), chance = c shifted by `shift` s
export function rate(o, c, shift = 1.0, offset = 0) {
  const fo = features(o), k = Math.round(offset * 2);
  if (k) fo.c = fo.c.map((v) => Float64Array.from({ length: 24 }, (_, i) => v[(((i + k) % 24) + 24) % 24]));   // np.roll(chroma, -k)
  const n = c.length, sh = Math.round(shift * SR) % n, cr = new Float32Array(n);
  for (let i = 0; i < n; i++) cr[(i + sh) % n] = c[i];
  const s = sims(fo, features(c)), s0 = sims(fo, features(cr));
  const parts = s.map((x, i) => (s0[i] < 1 ? Math.max(0, 100 * (x - s0[i]) / (1 - s0[i])) : 0));
  return { rhythm: parts[0], melody: parts[1], loudness: parts[2], rating: (parts[0] + parts[1] + parts[2]) / 3 };
}
