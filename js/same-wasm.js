// The two inner loops of js/same-fast.js as WebAssembly, two 64-bit numbers at a time (2026-12-24). Every number goes
// through the same additions and multiplications in the same order as in the JavaScript, so the result has the same bits;
// tools/ci/unit/same-fast.test.mjs compares them. The bytes are put together here, by the few words below, so nothing is
// downloaded and no build step is needed. Where the browser has no WebAssembly SIMD (iOS before 16.4, Lockdown Mode)
// wasmFor() gives null and the JavaScript is used.
const leb = (n) => { const o = []; do { let b = n & 127; n >>>= 7; if (n) b |= 128; o.push(b); } while (n); return o; };
const sleb = (n) => { const o = []; for (;;) { const b = n & 127; n >>= 7; if ((n === 0 && !(b & 64)) || (n === -1 && (b & 64))) { o.push(b); return o; } o.push(b | 128); } };
const vec = (a) => [...leb(a.length), ...a.flat()], section = (id, b) => [id, ...leb(b.length), ...b];
const get = (i) => [0x20, ...leb(i)], set = (i) => [0x21, ...leb(i)], num = (n) => [0x41, ...sleb(n)];
const plus = (a, b) => [...a, ...b, 0x6a], minus = (a, b) => [...a, ...b, 0x6b], twice = (a) => [...a, ...num(1), 0x74], under = (a, b) => [...a, ...b, 0x49];   // 32-bit whole numbers
const simd = (op) => [0xfd, ...leb(op)], load2 = (at, off = 0) => [...at, ...simd(0), 3, ...leb(off)], store2 = (at, v) => [...at, ...v, ...simd(11), 3, 0];
const add2 = (a, b) => [...a, ...b, ...simd(0xf0)], sub2 = (a, b) => [...a, ...b, ...simd(0xf1)], mul2 = (a, b) => [...a, ...b, ...simd(0xf2)], zero2 = [...simd(12), ...new Array(16).fill(0)];
const lane = (a, i) => [...a, ...simd(0x21), i], add1 = (a, b) => [...a, ...b, 0xa0];
const LOOP = [0x03, 0x40], END = [0x0b], again = (when) => [...when, 0x0d, 0];
const func = (whole, pairs, body) => { const b = [...vec([[...leb(whole), 0x7f], [...leb(pairs), 0x7b]]), ...body, 0x0b]; return [...leb(b.length), ...b]; };   // locals: whole numbers, then pairs

// conv(W, a, k, st, r, out): bytes for the places, k and st; see conv in js/same-fast.js
function convCode() {
  const [W, A, K, ST, R, OUT, w, p, end, q] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], s = [10, 11, 12, 13], wa = 14, wb = 15;
  const sum = (x, y) => add1(add1(lane(get(x), 0), lane(get(x), 1)), add1(lane(get(y), 0), lane(get(y), 1)));
  const put = (off, v) => [...get(R), ...add1([...get(R), 0x2a, 2, off, 0xbb], v), 0xb6, 0x38, 2, off];   // r[t] = fround(r[t] + v)
  const one = (acc, x, at, off) => [...add2(get(acc), mul2(get(x), load2(get(at), off))), ...set(acc)];
  const outputs = (two) => [
    ...zero2, ...set(s[0]), ...zero2, ...set(s[1]), ...zero2, ...set(s[2]), ...zero2, ...set(s[3]),
    ...get(W), ...set(w), ...get(A), ...set(p), ...plus(get(A), get(ST)), ...set(q),
    ...LOOP, ...load2(get(w)), ...set(wa), ...load2(get(w), 16), ...set(wb), ...one(s[0], wa, p, 0), ...one(s[1], wb, p, 16),
    ...(two ? [...one(s[2], wa, q, 0), ...one(s[3], wb, q, 16), ...plus(get(q), num(32)), ...set(q)] : []),
    ...plus(get(p), num(32)), ...set(p), ...plus(get(w), num(32)), ...set(w), ...again(under(get(w), get(end))), ...END,
    ...put(0, sum(s[0], s[1])), ...(two ? put(4, sum(s[2], s[3])) : [])];
  return func(4, 6, [...plus(get(W), get(K)), ...set(end),
    0x02, 0x40, ...LOOP, ...under(get(OUT), num(2)), 0x0d, 1, ...outputs(true), ...plus(get(R), num(8)), ...set(R), ...plus(get(A), twice(get(ST))), ...set(A), ...minus(get(OUT), num(2)), ...set(OUT), 0x0c, 0, ...END, ...END,
    ...get(OUT), 0x04, 0x40, ...outputs(false), ...END]);
}
// pass(re, im, C, S, n, h): bytes; two stages of the FFT in one walk for h of 2 numbers and more; see butterflies
function passCode() {
  const [RE, IM, C, S, N, H, x, block] = [0, 1, 2, 3, 4, 5, 6, 7], base = [8, 9, 10, 11, 12, 13, 14, 15], tw = [16, 17, 18, 19, 20, 21];   // re a b c d, im a b c d; c1 s1 c2 s2 c3 s3
  const P = 22, [c1, s1, c2, s2, c3, s3, rb, ib, rd, id, t1, u1, t2, u2, a0, a1, b0, b1, e0, e1, d0, d1, t3, u3, t4, u4, ra, ia, rc, ic] = Array.from({ length: 30 }, (_, i) => P + i);
  const at = (l) => plus(get(l), get(x)), to = (l, v) => [...v, ...set(l)], m = (a, b) => mul2(get(a), get(b));
  const turn = (t, u, r, i, c, s) => [...to(t, sub2(m(r, c), m(i, s))), ...to(u, add2(m(r, s), m(i, c)))];
  const both = (lo, hi, a, b) => [...to(lo, add2(get(a), get(b))), ...to(hi, sub2(get(a), get(b)))];
  const bases = [0, 1, 2, 3].flatMap((j) => [RE, IM].flatMap((z, q) => to(base[j + 4 * q], j ? plus(get(base[j - 1 + 4 * q]), get(H)) : plus(get(z), get(block)))));
  const factors = [C, S].flatMap((z, q) => [0, 1, 2].flatMap((j) => to(tw[2 * j + q], plus(j ? get(tw[2 * j - 2 + q]) : get(z), get(H)))));
  const st = (l, v) => store2(at(l), v);
  return func(16, 30, [...factors, ...num(0), ...set(block),
    ...LOOP, ...bases, ...num(0), ...set(x),
    ...LOOP, ...[c1, s1, c2, s2, c3, s3].flatMap((l, j) => to(l, load2(at(tw[j])))),
    ...[[ra, 0], [rb, 1], [rc, 2], [rd, 3], [ia, 4], [ib, 5], [ic, 6], [id, 7]].flatMap(([l, j]) => to(l, load2(at(base[j])))),
    ...turn(t1, u1, rb, ib, c1, s1), ...turn(t2, u2, rd, id, c1, s1), ...both(a0, b0, ra, t1), ...both(a1, b1, ia, u1), ...both(e0, d0, rc, t2), ...both(e1, d1, ic, u2),
    ...turn(t3, u3, e0, e1, c2, s2), ...turn(t4, u4, d0, d1, c3, s3),
    ...st(base[0], add2(get(a0), get(t3))), ...st(base[4], add2(get(a1), get(u3))), ...st(base[2], sub2(get(a0), get(t3))), ...st(base[6], sub2(get(a1), get(u3))),
    ...st(base[1], add2(get(b0), get(t4))), ...st(base[5], add2(get(b1), get(u4))), ...st(base[3], sub2(get(b0), get(t4))), ...st(base[7], sub2(get(b1), get(u4))),
    ...plus(get(x), num(16)), ...set(x), ...again(under(get(x), get(H))), ...END,
    ...plus(get(block), twice(twice(get(H)))), ...set(block), ...again(under(get(block), get(N))), ...END]);
}
let mod;   // undefined: not asked yet; null: this browser cannot
function made() {
  if (mod !== undefined) return mod;
  if (typeof document !== 'undefined') return (mod = null);   // the page's own rule (Content-Security-Policy, index.html) allows no WebAssembly there; the reading runs in workers
  try {
    const b = new Uint8Array([0, 0x61, 0x73, 0x6d, 1, 0, 0, 0, ...section(1, vec([[0x60, 6, ...new Array(6).fill(0x7f), 0]])), ...section(2, vec([[1, 0x65, 1, 0x6d, 2, 0, 1]])), ...section(3, [2, 0, 0]),
      ...section(7, vec([[1, 0x63, 0, 0], [1, 0x70, 0, 1]])), ...section(10, vec([convCode(), passCode()]))]);
    mod = typeof WebAssembly === 'object' && WebAssembly.validate(b) ? new WebAssembly.Module(b) : null;
  } catch (_) { mod = null; }
  return mod;
}
// a room of its own of so many bytes, with the two loops over it; null when this browser cannot
export function wasmFor(bytes) {
  if (!made()) return null;
  try { const m = new WebAssembly.Memory({ initial: Math.ceil(bytes / 65536) }), x = new WebAssembly.Instance(mod, { e: { m } }).exports; return { buffer: m.buffer, conv: x.c, pass: x.p }; } catch (_) { return null; }
}
