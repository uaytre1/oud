// SPDX-License-Identifier: LGPL-3.0-only
// Browser inference for the PESTO mir-1k_g7 model at 22.05 kHz.
// Model and CQT parameters are exported by tools/lab/export_pesto.py.
const BINS = 219, SHIFT = 20, OUT = 384, HOP = 221, HALF = 2048;

export function pestoModel(cqt, weights) {
  let cursor = 0;
  const bands = Array.from({ length: BINS }, () => {
    const start = cqt[cursor++], n = cqt[cursor++];
    const re = cqt.subarray(cursor, cursor + n), im = cqt.subarray(cursor + n, cursor + 2 * n);
    cursor += 2 * n;
    return { start, re, im };
  });
  if (cursor !== cqt.length) throw new Error('Invalid PESTO CQT size');
  cursor = 0;
  const take = n => { const w = weights.subarray(cursor, cursor + n); cursor += n; return w; };
  const gain = take(BINS), bias = take(BINS);
  const layers = [[1, 40, 39], [40, 40, 39], [40, 40, 39], [40, 30, 1], [30, 30, 1], [30, 10, 1], [10, 3, 1]].map(([ins, outs, width]) => ({
    ins, outs, width, w: take(ins * outs * width), bias: take(outs),
  }));
  const fc = take(1040);
  if (cursor !== weights.length) throw new Error('Invalid PESTO weights size');
  return { bands, gain, bias, layers, fc };
}

function logSpectrum(M, y, k) {
  const at = k * HOP - HALF, wave = new Float32Array(2 * HALF);
  for (let j = 0; j < wave.length; j++) {
    const i = at + j;
    wave[j] = y[i < 0 ? -i : i >= y.length ? 2 * y.length - i - 2 : i] || 0;
  }
  return Float32Array.from(M.bands, ({ start, re, im }) => {
    let a = 0, b = 0;
    for (let j = 0; j < re.length; j++) { a += wave[start + j] * re[j]; b += wave[start + j] * im[j]; }
    return Math.log(Math.max(1.1920928955078125e-7 ** 2, a * a + b * b));
  });
}

function convolution(x, { ins, outs, width, w, bias }, residual) {
  const out = new Float32Array(outs * BINS), pad = width >> 1, stride = BINS + 2 * pad;
  const padded = pad ? new Float32Array(ins * stride) : x;
  if (pad) for (let c = 0; c < ins; c++) padded.set(x.subarray(c * BINS, (c + 1) * BINS), c * stride + pad);
  for (let o = 0; o < outs; o++) {
    const at = o * BINS;
    out.fill(bias[o], at, at + BINS);
    for (let c = 0; c < ins; c++) {
      const wo = (o * ins + c) * width, co = c * stride;
      for (let b = 0; b < BINS; b++) {
        let sum = 0;
        for (let j = 0; j < width; j++) sum += padded[co + b + j] * w[wo + j];
        out[at + b] += sum;
      }
    }
    for (let b = at; b < at + BINS; b++) {
      out[b] = Math.max(out[b], 0.3 * out[b]);
      if (residual) out[b] += x[b];
    }
  }
  return out;
}

export function pestoPitch(M, y, k) {
  const crop = logSpectrum(M, y, k), mean = crop.reduce((a, b) => a + b, 0) / BINS;
  const std = Math.sqrt(crop.reduce((a, b) => a + (b - mean) ** 2, 0) / BINS + 1e-5);
  const z = crop.map((v, j) => (v - mean) * M.gain[j] / std + M.bias[j]);
  const x = M.layers.reduce((h, layer, i) => convolution(h, layer, i === 1 || i === 2), z);
  const logits = new Float64Array(OUT);
  let peak = 0;
  for (let j = 0; j < OUT; j++) {
    let act = 0, off = OUT - 1 - (j + SHIFT) % OUT;
    for (let i = 0; i < x.length; i++) act += x[i] * M.fc[i + off];
    logits[j] = act;
    if (act > logits[peak]) peak = j;
  }
  let mass = 0, pitch = 0;
  for (let d = -2; d <= 2; d++) {
    const j = Math.max(0, Math.min(OUT - 1, peak + d));
    const p = Math.exp(logits[j] - logits[peak]);
    mass += p;
    pitch += p * j / 3;
  }
  return pitch / mass;
}
