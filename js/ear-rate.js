// THE EAR's rating (moved out of js/ear.js on 2026-12-11, code review F1, with no change to a single operation): pure
// functions on Float32Arrays, so the same code runs on the page and in js/ear-worker.js. See js/ear.js for what it means.
// rate(o, c, shift, offset): the recording o against a render c; the recording's chroma is rolled by -round(offset x 2)
// quarter-tone bins (js/ear.js passes offset 0 when EAR_MAC is off).
import { SAME_FAST, earFft } from './same-fast.js';
export const SR = 22050;
export function fft(re, im) {   // in place, radix 2
  const n = re.length;
  if (SAME_FAST.ON && re instanceof Float64Array && im instanceof Float64Array) { earFft(re, im); return; }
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
// Centred FFT with reflected edges. Only the mel/chroma projections survive
// a frame. A full five-minute recording previously retained hundreds of MiB
// of spectra at a time. Use exactly the original operations and bin order.
// project must consume the scratch powers immediately.
const windows = new Map();
function spectra(y, size, hop, project) {
  let win = windows.get(size);
  if (!win) {
    win = Float64Array.from({ length: size }, (_, k) => 0.5 - 0.5 * Math.cos(2 * Math.PI * k / size));
    windows.set(size, win);
  }
  const half = size / 2, length = y.length;
  const re = new Float64Array(size), im = new Float64Array(size), powers = new Float64Array(half + 1);
  for (let f = 0; f <= Math.floor(length / hop); f++) {
    const start = f * hop - half;
    if (start >= 0 && start + size <= length) {
      for (let k = 0; k < size; k++) re[k] = (y[start + k] || 0) * win[k];
    } else {
      for (let k = 0; k < size; k++) {
        let j = start + k;
        if (j < 0) j = -j;
        if (j >= length) j = 2 * length - 2 - j;
        re[k] = (y[Math.max(0, Math.min(length - 1, j))] || 0) * win[k];
      }
    }
    im.fill(0);
    fft(re, im);
    for (let k = 0; k <= half; k++) powers[k] = re[k] * re[k] + im[k] * im[k];
    project(powers, f);
  }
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
    let first = 0, end = nb;
    while (first < end && !w[first]) first++;
    while (end > first && !w[end - 1]) end--;
    MEL.push({ first, weights: w.slice(first, end) });
  }
  return MEL;
}
function onset(y) {
  const bands = melBank(), F = 1 + Math.floor(y.length / 256);
  // Only these 128 values per frame require the global noise floor.
  const values = new Float64Array(F * 128);
  let top = -Infinity;
  spectra(y, 2048, 256, (p, f) => {
    for (let m = 0; m < 128; m++) {
      const { first, weights } = bands[m];
      let s = 0;
      for (let j = 0; j < weights.length; j++) s += weights[j] * p[first + j];
      const v = 10 * Math.log10(Math.max(1e-10, s));
      values[f * 128 + m] = v;
      if (v > top) top = v;
    }
  });
  const env = new Float64Array(F);
  for (let f = 1; f + 4 < F; f++) {
    let s = 0;
    for (let m = 0; m < 128; m++) {
      const j = f * 128 + m;
      s += Math.max(0, Math.max(values[j], top - 80) - Math.max(values[j - 128], top - 80));
    }
    env[f + 4] = s / 128;   // lag of one plus four centred frames
  }
  const out = new Float64Array(F); for (let f = 0; f < F; f++) out[f] = Math.max(env[f], env[(f + 1) % F], env[(f - 1 + F) % F]);   // sound_rating's 3-frame max
  return out;
}
function rms(y) {
  const F = 1 + Math.floor(y.length / 512), out = new Float64Array(F);
  for (let f = 0; f < F; f++) { let s = 0; for (let k = 0; k < 1024; k++) { const j = f * 512 - 512 + k; const v = j >= 0 && j < y.length ? y[j] : 0; s += v * v; } out[f] = 20 * Math.log10(Math.sqrt(s / 1024) + 1e-6); }
  return out;
}
// The frequency classes are fixed by the analysis rate and window length.
const pitchBins = [];
for (let k = 1; k <= 2048; k++) {
  const f = k * SR / 4096;
  if (f >= 55 && f <= 4200) pitchBins.push({ k, pitch: ((Math.round(24 * Math.log2(f / 440)) % 24) + 24) % 24 });
}
function chroma(y) {
  const rows = [];
  spectra(y, 4096, 512, (p) => {
    const c = new Float64Array(24);
    for (const { k, pitch } of pitchBins) c[pitch] += Math.sqrt(p[k]);
    let m = 0;
    for (const v of c) m = Math.max(m, v);
    if (m > 0) for (let i = 0; i < 24; i++) c[i] /= m;
    rows.push(c);
  });
  return rows;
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
