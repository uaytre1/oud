// LONG_OPT (js/upload-analyze.js): less memory and time on long recordings, not one number changed. Every test reads the
// same input with the switch off and on and asks for the very same result; the hard cases are the outside review's
// (2026-12-18): a NaN in the time list, a tie one rounding step wide in pyin's Viterbi, a half-width over 63, the filter
// on 0 and 1 samples, the kept frames for short lengths, inputs never changed.
// Proof on real recordings: tools/lab/exam/same_reading.mjs LONG_OPT <recordings>.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../../../js/upload-analyze.js';

const { LONG_OPT, pyin, envelopes, _speed: S } = R;
const both = (fn) => { LONG_OPT.ON = false; const a = fn(); LONG_OPT.ON = true; let b; try { b = fn(); } finally { LONG_OPT.ON = false; } return [a, b]; };
const same = (a, b, msg) => assert.equal(JSON.stringify(b, (k, v) => (typeof v === 'number' && Number.isNaN(v) ? 'NaN' : v)),
  JSON.stringify(a, (k, v) => (typeof v === 'number' && Number.isNaN(v) ? 'NaN' : v)), msg);
const arr = (x) => Array.from(x);
let seed = 11; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
function oud(sec, sr) {   // plucked notes with two partials and a little noise, a new note every 0.25 s
  const n = Math.floor(sec * sr), y = new Float32Array(n), step = Math.floor(0.25 * sr), F = [146.83, 160.2, 174.61, 196, 220, 98];
  for (let p = 0; p < n; p += step) {
    const f = F[Math.floor(p / step) % F.length];
    for (let i = 0; i < Math.min(step, n - p); i++) { const t = i / sr; y[p + i] = Math.exp(-t * 6.5) * (0.5 * Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(4 * Math.PI * f * t)) + 0.01 * (rnd() - 0.5); }
  }
  return y;
}

test('the switch is off', () => { assert.equal(LONG_OPT.ON, false); });

// ---- windowPitch
test('windowPitch: the same pitches and confidences, sorted times', () => {
  const nf = 3000, t = Array.from({ length: nf }, (_, i) => i * 256 / 22050);
  const m = t.map(() => (rnd() < 0.3 ? NaN : 50 + 20 * rnd())), c = Float64Array.from(t, () => rnd());
  const ts = []; for (let x = 0.01; x < 34; x += 0.04 + 0.3 * rnd()) ts.push(x);
  ts.push(-1, 40, NaN);   // before the start, after the end, not a number
  const [a, b] = both(() => S.windowPitch({ t, m, c }, ts));
  same(a, b);
  for (const [lo, hi] of [[0.3, 0.6], [2, 2.08]]) {   // windows that keep a sure frame and the 80 ms fallback
    const [p, q] = both(() => S.windowPitch({ t, m, c }, [lo, hi])); same(p, q);
  }
});
test('windowPitch: a NaN in the time list is not taken as sorted (plain scan, same result)', () => {
  const t = [0.0, 0.01, NaN, 0.04, 0.05, 0.06, 0.07, 0.08, 0.09, 0.1];
  assert.equal(S.sortedTimes(t), false);
  assert.equal(S.sortedTimes([NaN, 1, 2]), false);
  assert.equal(S.sortedTimes([0, 1, 1, 2]), true);
  assert.equal(S.sortedTimes([]), true);
  // the review's first guard (t[i] < t[i - 1]) let this through and the binary search then found nothing
  let naive = true; for (let i = 1; i < t.length; i++) if (t[i] < t[i - 1]) { naive = false; break; }
  assert.equal(naive, true);
  const m = t.map((_, i) => 60 + i * 0.1), c = t.map(() => 0.9);
  const [a, b] = both(() => S.windowPitch({ t, m, c }, [0.005, 0.03]));
  same(a, b); assert.ok(!Number.isNaN(a.m[0]));
});
test('windowPitch: unsorted times keep the plain scan', () => {
  const t = [0.1, 0.05, 0.2, 0.15, 0.3], m = [60, 61, 62, 63, 64], c = [1, 1, 1, 1, 1];
  assert.equal(S.sortedTimes(t), false);
  const [a, b] = both(() => S.windowPitch({ t, m, c }, [0.0, 0.1, 0.2]));
  same(a, b);
});
test('windowPitch: the inputs are not changed', () => {
  const t = Float64Array.from({ length: 500 }, (_, i) => i * 0.0116), m = Array.from(t, () => 60 + rnd()), c = Array.from(t, () => rnd());
  const t0 = arr(t), m0 = m.slice(), c0 = c.slice(), ts = [0.5, 1, 2, 3], ts0 = ts.slice();
  both(() => S.windowPitch({ t, m, c }, ts));
  assert.deepEqual(arr(t), t0); assert.deepEqual(m, m0); assert.deepEqual(c, c0); assert.deepEqual(ts, ts0);
});
test('lowerBound: the first index not below x', () => {
  const t = [0, 1, 1, 1, 2, 5];
  for (const [x, i] of [[-1, 0], [0, 0], [0.5, 1], [1, 1], [1.5, 4], [5, 5], [6, 6]]) assert.equal(S.lowerBound(t, x), i);
  assert.equal(S.lowerBound([], 3), 0);
});

// ---- the CD_FLOOR pass: only the kept frames
test('stftEvery: the kept frames, and the same numbers, for lengths 0, 1, 1024, 5000', () => {
  for (const len of [0, 1, 1024, 5000]) {
    const y = Float32Array.from({ length: len }, () => rnd() - 0.5), nf = 1 + Math.floor(len / 256), stride = Math.max(4, Math.ceil(nf / 4000));
    const a = [], b = [];
    S.stft(y, 1024, 256, (t, re, im) => { if (t % stride === 0) a.push([t, arr(re.subarray(0, 513)), arr(im.subarray(0, 513))]); });
    const nfB = S.stftEvery(y, 1024, 256, stride, (t, re, im) => b.push([t, arr(re.subarray(0, 513)), arr(im.subarray(0, 513))]));
    assert.equal(nfB, nf);
    assert.deepEqual(b.map((r) => r[0]), a.map((r) => r[0]), `frames at length ${len}`);
    assert.deepEqual(b, a, `numbers at length ${len}`);
  }
});
test('envelopes: the same on a short recording, noisy (floor on) and clean', () => {
  const clean = oud(3, 22050), noisy = Float32Array.from(clean, (v) => v + 0.3 * (rnd() - 0.5));
  for (const y of [clean, noisy, new Float32Array(0), new Float32Array(1)]) {
    const y0 = arr(y), [a, b] = both(() => envelopes(y));
    same({ c: arr(a.env.complex), f: arr(a.env.flux), h: arr(a.env.hf), s: arr(a.hfs), n: a.noise }, { c: arr(b.env.complex), f: arr(b.env.flux), h: arr(b.env.hf), s: arr(b.hfs), n: b.noise });
    assert.deepEqual(arr(y), y0);
  }
});

// ---- the both-ways filter in one copy, bandLevel, rsAttacks
test('filtfiltOne: the same as the three-copy form, on 0, 1, 4 and 30000 samples; the input is not changed', () => {
  for (const sos of [S.LEVEL_SOS, S.FC3_SOS]) {
    for (const x of [new Float32Array(0), new Float32Array([0.5]), new Float32Array([0.1, -0.2, 0.3, -0.4]), Float32Array.from({ length: 30000 }, () => rnd() - 0.5)]) {
      const x0 = arr(x), f = (v) => S.sosfilt(sos, v), ref = f(f(Float64Array.from(x).reverse()).reverse()), got = S.filtfiltOne(sos, x);
      assert.ok(got instanceof Float64Array); assert.equal(got.length, ref.length);
      assert.deepEqual(arr(got), arr(ref)); assert.deepEqual(arr(x), x0);
    }
  }
});
test('bandLevel and rsAttacks: the same values; the caches go at release', () => {
  const y = oud(4, 22050), y0 = arr(y), ts = Array.from({ length: 60 }, (_, i) => i * 0.07 - 0.1);
  const [a, b] = both(() => ts.map((t) => S.bandLevel(y, t)));
  same(a, b);
  const [p, q] = both(() => [S.rsAttacks(y), S.rsAttacks(y)]);   // the second call with ON gives the kept list
  same(p, q); assert.ok(p[0].length > 3);
  LONG_OPT.ON = true; try { const r1 = S.rsAttacks(y); R.releaseLongCaches(); const r2 = S.rsAttacks(y); same(r1, r2); assert.notEqual(r1, r2); R.releaseLongCaches(); } finally { LONG_OPT.ON = false; }
  assert.deepEqual(arr(y), y0);
});
