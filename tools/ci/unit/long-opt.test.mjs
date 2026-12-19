// LONG_OPT (js/upload-analyze.js): less memory and time on long recordings, not one number changed. Every test reads the
// same input with the switch off and on and asks for the very same result; the hard cases are the outside review's
// (2026-12-18): a NaN in the time list, a tie one rounding step wide in pyin's Viterbi, a half-width over 63, the filter
// on 0 and 1 samples, the kept frames for short lengths, inputs never changed.
// Proof on real recordings: tools/lab/exam/same_reading.mjs LONG_OPT <recordings>.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../../../js/upload-analyze.js';

const { LONG_OPT, pyin, envelopes, _speed: S } = R;
const both = (fn) => { const was = LONG_OPT.ON; LONG_OPT.ON = false; let a, b; try { a = fn(); LONG_OPT.ON = true; b = fn(); } finally { LONG_OPT.ON = was; } return [a, b]; };   // the app's own value comes back (on since build 914)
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

test('the switch is on in the app (build 914)', () => { assert.equal(LONG_OPT.ON, true); });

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
  const was = LONG_OPT.ON; LONG_OPT.ON = true; try { const r1 = S.rsAttacks(y); R.releaseLongCaches(); const r2 = S.rsAttacks(y); same(r1, r2); assert.notEqual(r1, r2); R.releaseLongCaches(); } finally { LONG_OPT.ON = was; }
  assert.deepEqual(arr(y), y0);
});

// ---- pyin
for (const [sr, fmin, frame, hop] of [[22050, 60, 2048, 256], [44100, 65, 2048, 256], [22050, 60, 1024, 128], [22050, 60, 2048, 2048]]) {
  test(`pyin: the same f0, voiced and vprob (sr ${sr}, frame ${frame}, hop ${hop})`, () => {
    const y = oud(sr === 44100 ? 1.5 : 2.5, sr), y0 = arr(y);
    const [a, b] = both(() => pyin(y, { fmin, fmax: 900, sr, frame, hop }));
    assert.deepEqual(Object.keys(b), Object.keys(a));
    same(arr(a.f0), arr(b.f0)); same(arr(a.voiced), arr(b.voiced)); same(arr(a.vprob), arr(b.vprob));
    if (hop <= 256) assert.ok(arr(a.voiced).some(Boolean) && !arr(a.voiced).every(Boolean));
    assert.deepEqual(arr(y), y0);
  });
}
test('pyin: empty and one-sample input', () => {
  for (const y of [new Float32Array(0), new Float32Array([0.3])]) {
    const [a, b] = both(() => pyin(y, { fmin: 60, fmax: 900, sr: 22050, frame: 2048, hop: 256 }));
    same(arr(a.f0), arr(b.f0)); same(arr(a.voiced), arr(b.voiced)); same(arr(a.vprob), arr(b.vprob));
  }
});

// the original Viterbi loop, word for word (js/upload-analyze.js pyin), as the reference
function viterbiRef({ nf, nB, nS, hw, ltri, rowLog, lsw, logObs, fmin, bps, TINY }) {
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
  for (let t = nf - 1; t >= 0; t--) { voiced[t] = st < nB ? 1 : 0; f0[t] = voiced[t] ? fmin * 2 ** ((st % nB) / (12 * bps)) : NaN; if (t) st = ptr[t * nS + st]; }
  return { f0, voiced };
}
function problem(nB, hw, nf, obsOf) {   // a Viterbi problem in pyin's own form (Maps of bin -> probability per frame)
  const TINY = 2.2250738585072014e-308, half = (2 * hw + 2) / 2, tri = Float64Array.from({ length: hw + 1 }, (_, k) => (half - k) / half);
  const rowLog = new Float64Array(nB);
  for (let i = 0; i < nB; i++) { let s = 0; for (let j = Math.max(0, i - hw); j <= Math.min(nB - 1, i + hw); j++) s += tri[Math.abs(j - i)]; rowLog[i] = Math.log(s); }
  const obsList = Array.from({ length: nf }, (_, t) => obsOf(t)), vprob = Float64Array.from(obsList, (o) => Math.min(1, [...o].reduce((a, [b, v]) => a + (b < nB ? v : 0), 0)));
  const logObs = (t, s) => { if (s >= nB) return Math.log((1 - vprob[t]) / nB + TINY); const v = obsList[t].get(s); return Math.log((v || 0) + TINY); };
  return { nf, nB, nS: 2 * nB, hw, ltri: Float64Array.from(tri, Math.log), rowLog, lsw: [Math.log(0.99), Math.log(0.01)], logObs, fmin: 60, bps: 10, vprob, TINY, obsList };
}
const runLong = (P) => S.viterbiLong(P, { f0: null, voiced: null, vprob: P.vprob });
test('Viterbi: random problems give the reference path, half-width 3, 25, 63 and 64 (two-byte fallback)', () => {
  for (const [nB, hw] of [[40, 3], [120, 25], [200, 63], [300, 64]]) {
    const P = problem(nB, hw, 60, () => { const m = new Map(); const k = Math.floor(rnd() * 4); for (let i = 0; i < k; i++) m.set(Math.floor(rnd() * (nB + 1)), rnd() * 0.3); return m; });
    const a = viterbiRef(P), b = runLong(P);
    same(arr(a.f0), arr(b.f0), `hw ${hw}`); same(arr(a.voiced), arr(b.voiced), `hw ${hw}`);
  }
});
test('Viterbi: one byte holds every back-pointer up to half-width 63; 255 is state 0', () => {
  for (const hw of [1, 15, 25, 63]) {
    const nB = 200;
    for (let pj = 0; pj < nB; pj += 7) for (let pi = Math.max(0, pj - hw); pi <= Math.min(nB - 1, pj + hw); pi++) for (const vi of [0, 1]) {
      const k = vi * nB + pi, c = S.packPtr(k, pj, nB, hw);
      assert.ok(c >= 0 && c <= 254); assert.equal(S.unpackPtr(c, pj, nB, hw), k);
    }
    assert.equal(S.unpackPtr(S.packPtr(0, nB - 1, nB, hw), nB - 1, nB, hw), 0);   // bk kept at 0 outside the window
  }
});
test('Viterbi: a tie one rounding step wide goes the same way off and on (the review\'s first form flipped it)', () => {
  // two predecessors of voiced bin 0, pi = 0 and pi = 1, whose sums differ by one rounding step, so that the order of the
  // additions decides the winner: the new loop must pick what the old one picks
  const nB = 3, hw = 1, P = problem(nB, hw, 2, (t) => (t === 0 ? new Map() : new Map([[0, 0.9]])));
  P.rowLog = Float64Array.of(Math.log(1.5), Math.log(1.6), Math.log(1.5)); P.ltri = Float64Array.of(Math.log(1), Math.log(0.5));   // the review's numbers
  const { ltri, rowLog, lsw, TINY } = P, c0 = Math.log(1 / (2 * nB) + TINY), base = P.logObs;
  const orig = (v0, v1) => ((v1 + lsw[0]) + ltri[1]) - rowLog[1] > ((v0 + lsw[0]) + ltri[0]) - rowLog[0];
  const flip = (v0, v1) => ((v1 - rowLog[1]) + ltri[1]) + lsw[0] > ((v0 - rowLog[0]) + ltri[0]) + lsw[0];   // the review's first form
  // the start values V[s] = logObs(0, s) + c0 are set to the review's V0 = -63.7, V1 = -62.94231429830248 exactly
  const F = new Float64Array(1), I = new BigInt64Array(F.buffer), ulp = (x, k) => { F[0] = x; I[0] += BigInt(k); return F[0]; };
  const startOf = (V) => { for (let k = -8; k <= 8; k++) { const d = ulp(V - c0, k); if (d + c0 === V) return d; } return null; };
  const V0 = -63.7, V1 = -62.94231429830248, d0 = startOf(V0), d1 = startOf(V1);
  assert.ok(d0 != null && d1 != null);
  assert.notEqual(orig(V0, V1), flip(V0, V1), 'the order of the additions decides this tie');
  P.logObs = (t, s) => (t > 0 ? base(t, s) : s === 0 ? d0 : s === 1 ? d1 : -1e4);
  const a = viterbiRef(P), b = runLong(P);
  same(arr(a.f0), arr(b.f0)); same(arr(a.voiced), arr(b.voiced));
  assert.equal(b.voiced[0], 1);
  assert.equal(b.f0[0] > P.fmin ? 1 : 0, orig(V0, V1) ? 1 : 0);   // the old order's winner
  assert.notEqual(b.f0[0] > P.fmin ? 1 : 0, flip(V0, V1) ? 1 : 0);   // and not the first form's
});
