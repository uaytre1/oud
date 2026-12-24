// SAME_FAST (2026-12-24, order 245): the places where an upload's minutes go (the reader's FFT, its CREPE voter, its least
// squares, the FFT of the second listening), with the very same additions and multiplications in the very same order for
// every number, so every result is the same to the last bit (tools/ci/unit/same-fast.test.mjs compares bits). Only the way
// there is shorter. FFT: the factors of a stage lie side by side, and two stages are done in one walk. CREPE: weights and
// frames are widened to 64 bit once instead of at every product, and two outputs are summed side by side. Both loops run
// two numbers at a time in WebAssembly where the worker has it (js/same-wasm.js).
// ON false: every path exactly as before.
import { wasmFor } from './same-wasm.js';
export const SAME_FAST = { ON: true };

// the room of one FFT size: its data (re, im) and its factors side by side, in WebAssembly's memory where there is some
export function fftRoom(n, at) {
  const w = n >= 64 ? wasmFor(n * 32) : null, arr = (i) => (w ? new Float64Array(w.buffer, i * n * 8, n) : new Float64Array(n));
  const re = arr(0), im = arr(1), C = arr(2), S = arr(3); for (let h = 1; h < n; h <<= 1) at(h, C, S);
  return { re, im, run: w ? () => { for (let h = butterflies(re, im, C, S, n, 2); h < n; h <<= 2) w.pass(0, n * 8, n * 16, n * 24, n * 8, h * 8); } : () => { butterflies(re, im, C, S, n); } };
}
// CREPE's six layers: the weights widened once, room for one layer's input and one output channel
export function convRoom(L) {
  const size = Math.max(...L.map((l, i) => l.ci * ((i ? 63 + 128 : 508 + 1024)))), W = L.reduce((z, l) => z + l.W.length, 0);
  const w = wasmFor((W + size + 128) * 8), B = w ? w.buffer : new ArrayBuffer((W + size + 128) * 8), all = new Float64Array(B, 0, W), a = new Float64Array(B, W * 8, size), r = new Float32Array(B, (W + size) * 8, 256), from = [];
  let o = 0; for (const l of L) { from.push(o); all.set(l.W, o); o += l.W.length; }
  return { r,
    load(x, P, left) { x.forEach((c, i) => { a.fill(0, i * P, (i + 1) * P); a.set(c, i * P + left); }); },
    add: w ? (li, wo, k4, ci, P, st, out) => w.conv((from[li] + wo) * 8, (W + ci * P) * 8, k4 * 8, st * 8, (W + size) * 8, out)
      : (li, wo, k4, ci, P, st, out) => conv(all, from[li] + wo, k4, a.subarray(ci * P, (ci + 1) * P), st, r, out) };
}

// the factors of the stage of half h lie at [h, 2h) of C (cos) and S (sin)
// all stages, in place, on data already in bit-reversed order
export function butterflies(re, im, C, S, n, upTo = n) {   // upTo: only the stages below it; gives the half of the next stage
  let h = 1;
  if (Math.log2(n) & 1) {   // an odd number of stages: the first one alone
    const c = C[1], s = S[1];
    for (let a = 0; a < n; a += 2) {
      const b = a + 1, x = re[b], y = im[b], tr = x * c - y * s, ti = x * s + y * c, u = re[a], v = im[a];
      re[b] = u - tr; im[b] = v - ti; re[a] = u + tr; im[a] = v + ti;
    }
    h = 2;
  }
  for (; h < upTo; h <<= 2) {
    const h2 = h << 1, h4 = h << 2;
    for (let i = 0; i < n; i += h4) for (let k = 0; k < h; k++) {
      const a = i + k, b = a + h, c = a + h2, d = c + h;
      const c1 = C[h + k], s1 = S[h + k], c2 = C[h2 + k], s2 = S[h2 + k], c3 = C[h2 + h + k], s3 = S[h2 + h + k];
      const rb = re[b], ib = im[b], rd = re[d], id = im[d], ra = re[a], ia = im[a], rc = re[c], ic = im[c];
      const t1 = rb * c1 - ib * s1, u1 = rb * s1 + ib * c1, t2 = rd * c1 - id * s1, u2 = rd * s1 + id * c1;
      const a0 = ra + t1, a1 = ia + u1, b0 = ra - t1, b1 = ia - u1, e0 = rc + t2, e1 = ic + u2, d0 = rc - t2, d1 = ic - u2;
      const t3 = e0 * c2 - e1 * s2, u3 = e0 * s2 + e1 * c2, t4 = d0 * c3 - d1 * s3, u4 = d0 * s3 + d1 * c3;
      re[a] = a0 + t3; im[a] = a1 + u3; re[c] = a0 - t3; im[c] = a1 - u3;
      re[b] = b0 + t4; im[b] = b1 + u4; re[d] = b0 - t4; im[d] = b1 - u4;
    }
  }
  return h;
}
// js/ear-rate.js fft: its factors are made by turning (cr, ci) step by step, so they are made here the same way, once
const EAR = new Map();
export function earFft(re, im) {
  const n = re.length; let p = EAR.get(n);
  if (!p) {
    const rev = new Uint32Array(n);
    for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; rev[i] = j; }
    p = { rev, ...fftRoom(n, (h, C, S) => {
      const a = -2 * Math.PI / (2 * h), wr = Math.cos(a), wi = Math.sin(a); let cr = 1, ci = 0;
      for (let k = 0; k < h; k++) { C[h + k] = cr; S[h + k] = ci; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; }
    }) };
    EAR.set(n, p);
  }
  const { rev, re: x, im: y } = p;
  for (let i = 0; i < n; i++) { const j = rev[i]; x[i] = re[j]; y[i] = im[j]; }
  p.run(); re.set(x); im.set(y);
}

// one channel's part of a convolution: r[t] += sum of W[wo + j] * a[t * st + j]; W and a are Float64Arrays holding 32-bit
// values, r is a Float32Array; four sums per output as before, added as (s0 + s1) + (s2 + s3)
export function conv(W, wo, k4, a, st, r, out) {
  let t = 0;
  for (; t + 1 < out; t += 2) {
    let s0 = 0, s1 = 0, s2 = 0, s3 = 0, z0 = 0, z1 = 0, z2 = 0, z3 = 0;
    for (let j = 0, w = wo, p = t * st, q = p + st; j < k4; j += 4, w += 4, p += 4, q += 4) {
      const w0 = W[w], w1 = W[w + 1], w2 = W[w + 2], w3 = W[w + 3];
      s0 += w0 * a[p]; s1 += w1 * a[p + 1]; s2 += w2 * a[p + 2]; s3 += w3 * a[p + 3];
      z0 += w0 * a[q]; z1 += w1 * a[q + 1]; z2 += w2 * a[q + 2]; z3 += w3 * a[q + 3];
    }
    r[t] += (s0 + s1) + (s2 + s3); r[t + 1] += (z0 + z1) + (z2 + z3);
  }
  for (; t < out; t++) {
    let s0 = 0, s1 = 0, s2 = 0, s3 = 0; const p = t * st;
    for (let j = 0; j < k4; j += 4) { s0 += W[wo + j] * a[p + j]; s1 += W[wo + j + 1] * a[p + j + 1]; s2 += W[wo + j + 2] * a[p + j + 2]; s3 += W[wo + j + 3] * a[p + j + 3]; }
    r[t] += (s0 + s1) + (s2 + s3);
  }
}

// the sums of least squares: G[i, j] = sum over q of cols[i][q] * cols[j][q] (j <= i) and r[i] = sum of cols[i][q] * b[q].
// Every sum is added in the order of q as before; four samples are taken at a time so each sum is loaded and stored once
export function gram(cols, b, G, r) {
  const k = cols.length, n = b.length, R = new Float64Array(4 * k); let q = 0;
  for (; q + 3 < n; q += 4) {
    for (let i = 0; i < k; i++) { const c = cols[i]; R[i] = c[q]; R[k + i] = c[q + 1]; R[2 * k + i] = c[q + 2]; R[3 * k + i] = c[q + 3]; }
    const b0 = b[q], b1 = b[q + 1], b2 = b[q + 2], b3 = b[q + 3];
    for (let i = 0; i < k; i++) {
      const o = i * k, x0 = R[i], x1 = R[k + i], x2 = R[2 * k + i], x3 = R[3 * k + i];
      r[i] = r[i] + x0 * b0 + x1 * b1 + x2 * b2 + x3 * b3;
      for (let j = 0, p = k, u = 2 * k, v = 3 * k; j <= i; j++, p++, u++, v++) G[o + j] = G[o + j] + x0 * R[j] + x1 * R[p] + x2 * R[u] + x3 * R[v];
    }
  }
  for (; q < n; q++) for (let i = 0; i < k; i++) { const x = cols[i][q], o = i * k; r[i] += x * b[q]; for (let j = 0; j <= i; j++) G[o + j] += x * cols[j][q]; }
}
