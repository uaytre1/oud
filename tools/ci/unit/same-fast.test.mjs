// SAME_FAST (js/same-fast.js): the shorter ways through the FFTs and the CREPE convolution give the same bits as the old
// ones. Whole recordings: tools/lab/exam/same_reading.mjs SAME_FAST <recordings>.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SAME_FAST, conv, convRoom, gram } from '../../../js/same-fast.js';
import { wasmFor } from '../../../js/same-wasm.js';
const { fft, rate } = await import('../../../js/ear-rate.js'), { crepeModel, crepeAt } = await import('../../../js/upload-analyze.js');
let seed = 7; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 1073741824 - 1; };
const bits = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('hex');
const both = (f) => { const was = SAME_FAST.ON; try { SAME_FAST.ON = false; const a = f(); SAME_FAST.ON = true; return [a, f()]; } finally { SAME_FAST.ON = was; } };
test('the second listening\'s FFT, bit for bit, every size', () => {
  for (let n = 2; n <= 8192; n *= 2) { const x = Float64Array.from({ length: n }, rnd), y = Float64Array.from({ length: n }, (_, i) => (i % 3 ? 0 : rnd()));
    const [a, b] = both(() => { const re = x.slice(), im = y.slice(); fft(re, im); return bits(re) + bits(im); }); assert.ok(a === b, `size ${n}`); }
});
test('32-bit arrays keep the old way (they round at every stage)', () => {
  const x = Float32Array.from({ length: 256 }, rnd); const [a, b] = both(() => { const re = x.slice(), im = new Float32Array(256); fft(re, im); return bits(re) + bits(im); }); assert.ok(a === b);
});
test('the rating of a made sound', () => {
  const y = Float32Array.from({ length: 22050 }, (_, i) => Math.sin(i * 0.09) * Math.exp(-(i % 5000) / 2000)), z = y.map((v, i) => v + 0.01 * Math.sin(i * 0.2));
  const [a, b] = both(() => JSON.stringify(rate(y, z, 0, 0))); assert.equal(a, b);
});
test('the convolution', () => {
  for (const [k, st, out] of [[512, 4, 256], [64, 1, 65], [64, 1, 1]]) {
    const W = Float32Array.from({ length: 2 * k }, rnd), a = Float32Array.from({ length: out * st + k }, rnd), want = new Float32Array(out).fill(0.3), got = want.slice();
    for (let t = 0; t < out; t++) { const s = [0, 0, 0, 0]; for (let j = 0; j < k; j++) s[j & 3] += W[k + j] * a[t * st + j]; want[t] += (s[0] + s[1]) + (s[2] + s[3]); }
    conv(Float64Array.from(W), k, k, Float64Array.from(a), st, got, out); assert.equal(bits(got), bits(want));
    const room = convRoom([{ ci: 1, W }]); if (a.length > 1532) continue; room.load([a], a.length, 0); room.r.fill(0.3); room.add(0, k, k, 0, a.length, st, out); assert.equal(bits(room.r.slice(0, out)), bits(want));
  }
});
test('a CREPE frame with made weights', () => {
  const w = Float32Array.from({ length: 487096 }, () => Math.abs(rnd()) * 0.01),   // positive: the variances among them are looked under a root
    y = Float32Array.from({ length: 4000 }, (_, i) => Math.sin(i * 0.11));
  const [a, b] = both(() => JSON.stringify(crepeAt(crepeModel(w), y, 9, new Map()))); assert.equal(a, b); assert.match(a, /\d/);
});
test('the sums of least squares', () => {
  for (const n of [1323, 40, 3]) { const k = 9, cols = Array.from({ length: k }, () => Float64Array.from({ length: n }, (_, i) => (i ? rnd() : 0))), b = Float64Array.from({ length: n }, rnd), G = new Float64Array(k * k), r = new Float64Array(k), W = G.slice(), w = r.slice();
    for (let q = 0; q < n; q++) for (let i = 0; i < k; i++) { w[i] += cols[i][q] * b[q]; for (let j = 0; j <= i; j++) W[i * k + j] += cols[i][q] * cols[j][q]; }
    gram(cols, b, G, r); assert.equal(bits(G) + bits(r), bits(W) + bits(w)); }
});
if (typeof document === 'undefined') test('this computer has WebAssembly, so its loops were the ones compared', () => assert.ok(wasmFor(1000)));
