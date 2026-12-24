// The ear that finds an oud pluck under a noise: a fan, talk or a television hides a pluck's level and its click from
// the detector, but not its lines. A plucked string puts its energy into a few thin lines at 1, 2, 3 ... times its pitch, all of
// them at the same moment, standing still and dying away; a fan spreads the same energy over every pitch, and a voice moves.
// So this ear looks at lines, not at loudness: a long look (0.17 s) after the moment against a long look before it, each line
// against the noise beside it, and only at the pitches that matter (the note the lesson asks for and the notes around it).
// It reads the raw microphone through a second tap in the Listener (js/audio.js); the detector is not touched. Only in Slowly.
// OUD_EAR: the whole thing (off = the app before it: no row in Settings, no tap, no ear). On, the "Noisy room" switch in Settings is there,
// off at first; until he turns it on there is still no tap and no ear.
// EAR_AUTO (off: it missed two of its marks, detection.md): the ear opens by itself after 8 s of steady loud noise (see _gate); closed, every
// note goes out exactly as before.
// KNOCK_GONE: a sound that came with a click and is gone after 0.1 s is a knock on the wood, never a note, while the ear is open (see gone)
export const OUD_EAR = false, EAR_AUTO = false, KNOCK_GONE = true;

export const LOOK = 2048, HOP = 256;   // one look and the step between two looks, in samples of about 12000 a second (0.17 s, 0.021 s)
const KEEP = 64, TOP = 4300, SIDE = 12;   // looks kept (1.4 s), highest line used (Hz), noise taken from this many bins on each side

const EVERY = 4, SECONDS = 47, NEAR = 10;   // the floor: one look in four, 4 s of them, 10 bins on each side

const TEN = Float32Array.from({ length: 160 }, (_, q) => 10 ** ((q - 100 + 1.6) / 10));   // the middle of a noise in whole dB (_floor) -> its mean power
export class Looks {
  constructor(rate, keep = KEEP) {
    this.keep = keep; this.dec = Math.max(1, Math.round(rate / 12000)); this.rate = rate; this.fs = rate / this.dec; this.df = this.fs / LOOK; this.step = HOP / this.fs;
    this.bins = Math.min(LOOK / 2, Math.ceil(TOP / this.df) + SIDE);
    const T = this.T = 12 * this.dec, h = this.h = new Float32Array(T); let s = 0;   // low-pass in front of the thinning
    for (let i = 0; i < T; i++) { const u = i - (T - 1) / 2, w = .42 - .5 * Math.cos(2 * Math.PI * (i + .5) / T) + .08 * Math.cos(4 * Math.PI * (i + .5) / T), c = .9 / this.dec; h[i] = w * (u === 0 ? c : Math.sin(Math.PI * c * u) / (Math.PI * u)); s += h[i]; }
    for (let i = 0; i < T; i++) h[i] /= s;
    this.win = new Float32Array(LOOK); for (let i = 0; i < LOOK; i++) this.win[i] = .5 - .5 * Math.cos(2 * Math.PI * (i + .5) / LOOK);
    this.re = new Float64Array(LOOK); this.im = new Float64Array(LOOK); this.y = new Float32Array(LOOK); this.v = []; this.next = null;
    this.cos = new Float64Array(LOOK / 2); this.sin = new Float64Array(LOOK / 2); for (let i = 0; i < LOOK / 2; i++) { this.cos[i] = Math.cos(2 * Math.PI * i / LOOK); this.sin[i] = -Math.sin(2 * Math.PI * i / LOOK); }
    this.hist = new Int16Array(160); this.past = []; this.floor = null; this.blows = []; this.oud = new Float32Array(this.bins); this.know();
  }
  // what an oud's line of this height should be: the curve of his plucks, made louder or softer, and what was learned of this oud (extra)
  know(level = 0, extra = null) { this.usual = level; for (let b = 1; b < this.bins; b++) { const f = b * this.df; this.oud[b] = shape(f) + level + (extra ? extra(f) : 0); } this.oud[0] = this.oud[1]; }
  // buf = the newest sound of the microphone (an analyser's time buffer), end = the audio clock at its end. Makes every look on the
  // clock's own grid that fits into it; returns how many are new. A look carries its number i and the time t of its middle
  feed(buf, end) {
    this.buf = buf; this.end = end; let made = 0; const last = Math.floor(end / this.step + 1e-9);
    if (this.next == null || this.next < last - 40) { this.next = Math.max(0, last - 24); this.v = []; this.past = []; this.floor = null; }
    for (; this.next <= last; this.next++) if (this.wave(this.next * this.step, LOOK, this.y)) { this._look(this.next); made++; }
    return made;
  }
  // n thinned samples that end at time t, or null when the buffer does not reach back so far
  wave(t, n, out = new Float32Array(n)) {
    const { buf, dec, h, T } = this, e = buf.length - Math.round((this.end - t) * this.rate), s = e - n * dec - T + dec; if (s < 0 || e > buf.length) return null;
    for (let m = 0, o = s; m < n; m++, o += dec) { let a = 0; for (let k = 0; k < T; k++) a += h[k] * buf[o + k]; out[m] = a; }
    return out;
  }
  // the blow itself, on the raw sound: c3 = the largest rise of the 4-10 kHz level over any 6 ms within 30 ms of the moment, against the quietest
  // 6 ms of the 40 ms before (the click of the pick; a voice or a swelling fan has none), c3m = the same from 1.5 to 4 kHz, die and dieh =
  // the loudest 6 ms against what is left 60 to 150 ms later, under and over 1.5 kHz (a knock is over at once, a string rings on)
  blow(t) {
    const old = this.blows.find((q) => Math.abs(q[0] - t) < .012); if (old) return old[1]; const { buf, rate } = this, zero = buf.length - Math.round((this.end - t) * rate), a = zero - Math.round(.09 * rate), b = zero + Math.round(.155 * rate); if (a < 0 || b > buf.length) return [20, 20, 3, 8];
    const x = buf.subarray(a, b), o = zero - a, w = Math.round(.006 * rate), h = Math.round(.0015 * rate), back = Math.round(.04 * rate), H = power(x, 4000, 10000, rate), M = power(x, 1500, 4000, rate), L = power(x, 100, 1500, rate), s = (v) => Math.round(v * rate);
    const lv = (C, k, l) => 10 * Math.log10((C[k + l] - C[k]) / l + 1e-12), rise = (C) => { let r = -99; for (let j = o - s(.03); j < o + s(.03); j += h) { let mn = 1e9; for (let k = j - back; k <= j - w; k += h) mn = Math.min(mn, lv(C, k, w)); r = Math.max(r, lv(C, j, w) - mn); } return r; };
    const die = (C) => { let p = -99; for (let j = o - s(.02); j < o + s(.04); j += h) p = Math.max(p, lv(C, j, w)); return p - lv(C, o + s(.06), s(.09)); }, v = [rise(H), rise(M), die(L), die(M)]; this.blows.push([t, v]); if (this.blows.length > 40) this.blows.shift(); return v;
  }
  _look(i) {
    const { re, im, win, bins, y } = this; for (let k = 0; k < LOOK; k++) { re[k] = y[k] * win[k]; im[k] = 0; } this._fft();
    const o = this.v.length >= this.keep ? this.v.shift() : { L: new Float32Array(bins), F: new Float32Array(bins), P: new Float32Array(bins), Q: new Float32Array(bins) }, L = o.L, P = o.P;
    for (let b = 0; b < bins; b++) { P[b] = re[b] * re[b] + im[b] * im[b] + 1e-12; L[b] = 10 * Math.log10(P[b]); }
    this._floor(L, o.F); for (let b = 0; b < bins; b++) o.Q[b] = TEN[Math.round(o.F[b]) + 100]; if (i % EVERY === 0) this._learn(i - 3); o.N = this.floor; o.i = i; o.t = i * this.step - (LOOK * this.dec + this.T) / 2 / this.rate; this.v.push(o);
  }
  get(i) { const v = this.v, o = v.length ? v[v.length - 1 - (v[v.length - 1].i - i)] : null; return o && o.i === i ? o : null; }
  // the noise beside a line: the middle level of the bins around it (a sliding median; lines are thin, so they do not lift it)
  _floor(L, F) {
    const H = this.hist, n = L.length, q = (v) => Math.max(0, Math.min(159, Math.round(v + 100))); H.fill(0); let c = 0, m = 0, below = 0;   // whole dB from -100 to 59
    for (let b = 0; b < Math.min(n, SIDE); b++) { H[q(L[b])]++; c++; }
    for (let b = 0; b < n; b++) {
      if (b + SIDE < n) { const v = q(L[b + SIDE]); H[v]++; c++; if (v < m) below++; }
      if (b - SIDE - 1 >= 0) { const v = q(L[b - SIDE - 1]); H[v]--; c--; if (v < m) below--; }
      const half = c >> 1; while (below > half) below -= H[--m]; while (below + H[m] <= half) below += H[m++];
      F[b] = m - 100;
    }
  }
  // The floor of the room, learned line by line over the last 4 s: the middle of what each bin held (a fan stands still, a ringing string
  // does not stay; while the ear is closed it is worked out four times less often, `lazy`), then the middle of the bins around it (a string is thin and does not lift its neighbours' middle, so the oud is not
  // learned as noise). n = bin by bin, m = smoothed, wob = how much the noise moves (dB; 0 = perfectly steady)
  _learn(i) {
    const o = this.get(i), { past, bins } = this; if (!o) return; const cp = past.length >= SECONDS ? past.shift() : new Float32Array(bins); cp.set(o.P); past.push(cp); const c = past.length; if (c < 6 || (this.lazy && this.floor && (i + 3) % (4 * EVERY))) return;
    const n = new Float32Array(bins), m = new Float32Array(bins), h = new Float32Array(c), z = new Float32Array(2 * NEAR + 1), hi = Math.floor(.9 * (c - 1)); let w = 0;
    for (let b = 0; b < bins; b++) { for (let j = 0; j < c; j++) h[j] = past[j][b]; h.sort(); n[b] = h[(c - 1) >> 1] / .693; if (b >= 12 && b < 260) w += 10 * Math.log10((h[hi] / 2.3 + 1e-12) / (n[b] + 1e-12)); }
    for (let b = 0; b < bins; b++) { const a = Math.max(0, b - NEAR), e = Math.min(bins, b + NEAR + 1), q = z.subarray(0, e - a); q.set(n.subarray(a, e)); q.sort(); m[b] = q[q.length >> 1]; }
    this.floor = { n, m, wob: w / 248 };
  }
  _fft() {
    const { re, im, cos, sin } = this, n = LOOK;
    for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { const t = re[i]; re[i] = re[j]; re[j] = t; } }
    for (let l = 2; l <= n; l <<= 1) { const half = l >> 1, step = n / l; for (let i = 0; i < n; i += l) for (let k = 0, a = 0; k < half; k++, a += step) { const u = i + k, v = u + half, wr = cos[a], wi = sin[a], tr = re[v] * wr - im[v] * wi, ti = re[v] * wi + im[v] * wr; re[v] = re[u] - tr; im[v] = im[u] - ti; re[u] += tr; im[u] += ti; } }
  }
}

// running power of a band (two second-order filters on each side), so that the level of any stretch of it costs nothing
function power(x, lo, hi, rate) {
  const y = Float32Array.from(x), C = new Float64Array(x.length + 1); for (const [high, f] of [[1, lo], [0, Math.min(hi, .45 * rate)], [1, lo], [0, Math.min(hi, .45 * rate)]]) { const w = 2 * Math.PI * f / rate, a = Math.sin(w) / 1.414, c = Math.cos(w), a0 = 1 + a, b1 = high ? -(1 + c) : 1 - c, b0 = high ? (1 + c) / 2 : (1 - c) / 2, a1 = -2 * c, a2 = 1 - a; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < y.length; i++) { const v = y[i], o = (b0 * v + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = v; y2 = y1; y1 = o; y[i] = o; } }
  for (let i = 0; i < y.length; i++) C[i + 1] = C[i] + y[i] * y[i]; return C;
}
let A4 = 440;   // the tuning that is set (js/audio.js REF): the note numbers of the lesson count from it, see OudEar.tuned
export const hz = (midi) => A4 * 2 ** ((midi - 69) / 12);
export const LINES = 10, BACK = 7;   // lines looked at; the look before the moment ends 0.15 s before the look after it
export const HALF = (LOOK / 2 + 6) / 12000;   // from the moment of a pluck to the middle of the first look that holds nothing else (s)
// how loud each line of an oud pluck is, by its height alone (one curve through 1,280 lines of 128 of his plucks; a line lies about 7 dB
// off it, either way). 0 = his usual loudness in a lesson, measured in the units of a look
const NODE = [65, 82, 110, 150, 220, 330, 500, 750, 1100, 1600, 2400, 3600].map(Math.log), LOUD = [-8, -13.7, -5.9, -1.7, -2.6, -3, -10.1, -10.7, -19.4, -27.1, -33.8, -38.6];
export function shape(f) { const u = Math.log(f); if (u <= NODE[0]) return LOUD[0]; for (let k = 1; k < NODE.length; k++) if (u <= NODE[k]) return LOUD[k - 1] + (LOUD[k] - LOUD[k - 1]) * (u - NODE[k - 1]) / (NODE[k] - NODE[k - 1]); return LOUD[LOUD.length - 1]; }
const GAINS = [-18, -14, -10, -6, -2, 2, 6, 10], S0 = 5, S1 = 7, two = (X, b) => Math.max(X[b], X[b + 1]);
const rise = new Float64Array(LINES), want = new Float64Array(LINES), POW = GAINS.map((g) => 10 ** (g / 10));
const say = (r, e) => { const v = r * r / (2 * S0 * S0) - (r - e) ** 2 / (2 * S1 * S1) - .336; return v > 5 ? 5 : v < -3 ? -3 : v; };
// Is there a pluck of this pitch between look B (before) and look A (after)? Every line of the pitch is held against the louder of the
// noise beside it now and the same place before; then: does the rise fit an oud pluck at some loudness better than no pluck at all?
// A line buried in the noise says nothing, a line that should stand out and does not speaks against it. usual = the player's own loudness
export function pluck(E, A, B, midi, spread = 50) {
  const { df, oud } = E, n = A.L.length, best = { s: -99, c: 0, g: 0, K: 0 };
  for (let c = -spread; c <= spread; c += 10) {
    const f0 = hz(midi + c / 100); let K = 0;
    for (; K < LINES; K++) { const p = f0 * (K + 1) / df, b = Math.floor(p); if (b + 2 >= n) break; const a = two(A.L, b), r = Math.max(two(A.F, b), two(B.L, b)); rise[K] = Math.max(-6, Math.min(25, a - r)); want[K] = 10 ** ((oud[b] - r) / 10); }
    for (let g = 0; g < GAINS.length; g++) { let s = 0; for (let k = 0; k < K; k++) s += say(rise[k], Math.min(25, 4.342945 * Math.log(1 + want[k] * POW[g]))); if (s > best.s) { best.s = s; best.c = c; best.g = GAINS[g]; best.K = K; } }
  }
  return best;
}

// ---- second form: evidence against the learned floor, over several looks
// Every line of the pitch, at 1 to 5 looks after the moment: how much likelier is what stands there if an oud pluck of some loudness was
// struck than if there is only the room (its floor, what stands beside the line now, what rang there before)? Sum of x s/(1+s) - ln(1+s),
// x = power against the floor, s = the line an oud would have against the floor. A line under the noise says nothing; many weak ones add up
export const STAGES = [0, 3, 7, 11, 16], AT = STAGES;   // looks a decision waits for (0 to 0.34 s): one look more is added up at each stage
const FADE = -.45, MANY_LINES = 14, GDB = [-14, -11, -8, -5, -2, 1, 4, 7, 10], NG = GDB.length, T0 = -80, TN = 400, GAIN = new Float64Array(TN), COST = new Float64Array(TN), LN = 20 / Math.LN10;
for (let i = 0; i < TN; i++) { const q = 10 ** ((T0 + i / 2) / 10); GAIN[i] = q / (1 + q); COST[i] = Math.log(1 + q); }
// adds one look (number j of AT) to the running sums of a pitch at look i. S = [sums for every step of 10 cents and every loudness]
function add(E, S, i, j, midi, spread) {
  const A = E.get(i), B = E.get(i - BACK), D = E.get(i - 11), o = E.get(i + AT[j]); if (!A || !A.N || !B || !D || !o) return false;
  const { n, m } = A.N, { df, bins, oud } = E; let p = 0;
  for (let c = -spread; c <= spread; c += 10, p += NG) { const f0 = hz(midi + c / 100);
    for (let h = 1; h <= MANY_LINES; h++) { const b = Math.round(f0 * h / df); if (b + 2 >= bins) break;
      const mb = m[b], base = n[b] > mb ? (n[b] < 8 * mb ? n[b] : 8 * mb) : mb, before = (B.P[b] + D.P[b]) / 2 - 1.5 * base, r = (o.Q[b] > base ? o.Q[b] : base) + (before > 0 ? before : 0), x = o.P[b] / r;
      const w = Math.round(2 * (oud[b] + FADE * (.6 + h * .12) * AT[j] - T0) - LN * Math.log(r));
      for (let g = 0; g < NG; g++) { let q = w + 2 * GDB[g]; q = q < 0 ? 0 : q >= TN ? TN - 1 : q; const u = x * GAIN[q] - COST[q]; S[p + g] += u > 9 ? 9 : u; } } }
  return true;
}
const best = (S, spread) => { let e = -99, at = 0; for (let k = 0; k < S.length; k++) if (S[k] > e) { e = S[k]; at = k; } return { e, c: Math.floor(at / NG) * 10 - spread, g: GDB[at % NG] }; };
// the running evidence of one pitch: next(i) = a new look has come; gives for every stage the look it is about and its evidence there
export class Track {
  constructor(E, midi, spread = 40) { Object.assign(this, { E, midi, spread }); this.S = new Map(); this.P = STAGES.map(() => []); }
  next(i) {
    const { E, midi, spread, S } = this; S.set(i, new Float64Array((spread / 5 + 1) * NG)); S.delete(i - AT[AT.length - 1] - 1);
    STAGES.forEach((st, n) => { const k = i - st, q = S.get(k), P = this.P[n]; if (q && add(E, q, k, n, midi, spread)) P.push({ k, ...best(q, spread) }); else P.push({ k, e: -99, c: 0, g: 0 }); if (P.length > 24) P.shift(); });
  }
  // a top of the track of stage n, two looks ago: a moment that may be a pluck
  top(n) { const P = this.P[n], j = P.length - 3, q = P[j]; return q && j >= 4 && q.e > 1 && P[j - 1].e <= q.e && P[j - 2].e <= q.e && P[j - 3].e <= q.e && P[j - 4].e <= q.e && P[j + 1].e < q.e && P[j + 2].e < q.e ? q : null; }
}

// ---- the judge: what more there is to say about a likely pluck
export const FACTS = ['stage', 'e', 'g', 'z', 'top', 'over', 'wob', 'hum', 's', 'again', 'near', 'loud', 'miss', 'share', 'thin', 'fall', 'drift', 'jump', 'seen', 'low', 'mid', 'high', 'same', 'other', 'rise', 'lvl', 'c3', 'c3m', 'die', 'dieh'];
const cut = (v, a, b) => (v < a ? a : v > b ? b : v);
export const alike = (a, b) => [0, 12, -12, 24, -24].some((k) => Math.abs(a - b - k) < .5);
// i = the look, o = evidence() there, own = what the noise itself scores at pitches nobody asked for (lately / right now), heard = what the
// detector said near this moment: { same, other (2 a note, 1 a weak one, 0 nothing), rise, lvl, click }, or a function of the moment that tells it
export function facts(E, i, midi, stage, o, { own = 2, now = 0, heard = null, blow = true } = {}) {
  const { df, oud } = E, A = E.get(i), B = E.get(i - BACK), h = pluck(E, A, B, midi), n = A.L.length, f0 = hz(midi + h.c / 100), K = h.K, X = E.get(i + stage) || A;
  const at = (k) => Math.floor(f0 * (k + 1) / df), ex = (k) => oud[at(k)] + h.g;
  let again = 0; { const less = stage * .5; for (let k = 0; k < K; k++) { const b = at(k), r = Math.max(two(X.F, b), two(B.L, b)); again += say(cut(two(X.L, b) - r, -6, 25), Math.min(25, 4.342945 * Math.log(1 + 10 ** ((ex(k) - less - r) / 10)))); } }
  let miss = 0, mn = 0, w = 0, thin = 0, fall = 0; const strong = [], lev = [], res = [0, 0, 0], rn = [0, 0, 0];
  for (let k = 0; k < K; k++) {
    const b = at(k), a = two(A.L, b), fl = two(A.F, b), be = two(B.L, b), r = Math.max(fl, be), u = cut(a - r, 0, 20);
    if (u > 4) { w += u; strong.push([k, u]); lev.push(a - oud[b]); fall += u * (two(X.L, b) - a); const q = Math.max(2, Math.round(.02 * f0 * (k + 1) / df)); thin += u * (a - Math.max(A.L[Math.max(0, b - q - 1)], A.L[Math.min(n - 1, b + 2 + q)])); }
  }
  lev.sort((a, b) => a - b); const loud = lev.length ? (lev[(lev.length - 1) >> 1] + lev[lev.length >> 1]) / 2 : -20;   // its loudness, from the lines that stand out
  for (let k = 0; k < K; k++) { const b = at(k), a = two(A.L, b), r = Math.max(two(A.F, b), two(B.L, b)), e = oud[b] + loud; if (e - r > 3) { miss += (a - e) ** 2; mn++; const j = k < 2 ? 0 : k < 5 ? 1 : 2; res[j] += cut(a - e, -20, 20); rn[j]++; } }   // how far its lines lie off an oud's pattern
  let drift = 0; { let bs = -1e9; for (let c = -60; c <= 60; c += 10) { const f1 = hz(midi + (h.c + c) / 100) / df; let s = 0; for (let k = 1; k <= K; k++) { const b = Math.floor(f1 * k); if (b + 2 >= n) break; s += cut(two(X.L, b) - two(X.F, b), 0, 25); } s -= Math.abs(c) * .02; if (s > bs) { bs = s; drift = Math.abs(c) / 10; } } }   // a string stays where it is, a voice moves
  let on = 0, all = 0; const lo = Math.max(8, Math.floor(90 / df)), hi = Math.min(n - 1, Math.ceil(2600 / df)); for (let b = lo; b < hi; b++) { const r = Math.min(20, A.L[b] - Math.max(A.F[b], B.L[b])); if (r > 4) { all += r; const m = b * df / f0, q = Math.abs(m - Math.round(m)) * f0 / df; if (q < 2.2 && Math.round(m) >= 1 && Math.round(m) <= 14) on += r; } }   // how much of all that rose is this pitch
  // the best other pitch at the same moment, a tone or more away and no octave: when he plays another note, that one fits better
  let other = -99; { const S = new Float64Array(NG), n1 = STAGES.indexOf(stage), me = midi + o.c / 100; for (let d = .75; d <= 9; d += .25) for (const q of [me - d, me + d]) { S.fill(0); let ok = true; for (let j = 0; j <= n1 && ok; j++) ok = add(E, S, i, j, q, 0); if (ok) for (let g = 0; g < NG; g++) if (S[g] > other) other = S[g]; } }
  const atk = attackOf(E, A.t - HALF, f0, strong), t = A.t - HALF + atk.at, d = (typeof heard === 'function' ? heard(t) : heard) || { same: 0, other: 0, rise: 0, lvl: 0, click: 0 }, s = cut(h.s, -9, 50);
  return { t, c: h.c, v: [stage, o.e, o.g, o.e - own, o.e - now, o.e - other, A.N.wob, 10 * Math.log10(A.N.m[Math.round(2 * f0 / df)] + 1e-12) - E.usual, s, cut(again, -15, 50), Math.abs(h.c) / 10, cut(loud, -24, 24) / 4, cut(Math.sqrt(miss / Math.max(1, mn)), 0, 20),
    all ? on / all : 0, w ? cut(thin / w, -5, 25) : 0, w ? cut(fall / w, -25, 5) : 0, drift, atk.jump, strong.length / K, ...res.map((r, j) => (rn[j] ? r / rn[j] : 0)), d.same, d.other, d.rise, d.lvl, ...(blow ? E.blow(t) : [0, 0, 0, 0])] };
}
// the strongest lines together, one period of the string at a time: how suddenly they came (jump, dB), whether they still grew
// afterwards (grow, dB: a pluck is loudest at once, a voice swells) and the exact moment (at, s from u)
export function attackOf(E, u, f0, strong) {
  const fs = E.fs, L = Math.max(24, Math.round(fs / f0)), pad = Math.round(.075 * fs), n = 2 * pad + Math.round(.05 * fs) + L, y = E.wave(u + (n - pad) / fs + E.T / 2 / E.rate, n), none = { at: 0, jump: 0, grow: 0, peak: 0 };
  if (!y || !strong.length) return none;
  const top = [...strong].sort((a, b) => b[1] - a[1]).slice(0, 5), hop = Math.max(12, Math.round(.004 * fs)), M = Math.floor((n - L) / hop), e = new Float64Array(M);
  for (const [k] of top) {
    const w = 2 * Math.PI * f0 * (k + 1) / fs, cw = Math.cos(w), sw = Math.sin(w), cr = new Float64Array(n + 1), ci = new Float64Array(n + 1); let c = 1, s = 0;
    for (let i = 0; i < n; i++) { cr[i + 1] = cr[i] + y[i] * c; ci[i + 1] = ci[i] + y[i] * s; const t = c * cw - s * sw; s = c * sw + s * cw; c = t; }
    const p = new Float64Array(M); let m = 0; for (let i = 0; i < M; i++) { const a = i * hop, d = cr[a + L] - cr[a], q = ci[a + L] - ci[a]; p[i] = d * d + q * q; m += p[i]; }
    for (let i = 0; i < M; i++) e[i] += p[i] / (m + 1e-12);
  }
  // the moment that parts quiet from loud best: 24 ms before against 24 ms after a gap of one step
  const W = Math.max(2, Math.round(.024 * fs / hop)), G = Math.max(1, Math.ceil(L / hop)); let best = -99, at = -1;
  for (let i = W; i + G + W <= M; i++) { let a = 0, b = 0; for (let j = 0; j < W; j++) { a += e[i - 1 - j]; b += e[i + G + j]; } const d = 10 * Math.log10((b + 1e-9) / (a + 1e-9)) + 10 * Math.log10(b / W * M + 1e-9) * .5; if (d > best) { best = d; at = i; } }
  if (at < 0) return none;
  let a = 0, b = 0, l = 0, ln = 0, mx = 0, all = 0; for (let j = 0; j < W; j++) { a += e[at - 1 - j]; b += e[at + G + j]; } for (let j = at + G + W; j < Math.min(M, at + G + 3 * W); j++) { l += e[j]; ln++; } for (let i = 0; i < M; i++) { mx = Math.max(mx, e[i]); all += e[i]; }
  return { at: (at * hop + L - pad) / fs, jump: cut(10 * Math.log10((b + 1e-9) / (a + 1e-9)), -5, 25), grow: ln ? cut(10 * Math.log10((l / ln + 1e-9) / (b / W + 1e-9)), -12, 12) : 0, peak: cut(10 * Math.log10(mx * M / (all + 1e-9)), 0, 12) };
}


// what the numbers weigh: trees, fitted in tools/lab/live on his plucks of repetitions 1-2 under noises (never on the kept-apart ones).
// A node = [number, bar, next if under, next if over], a leaf = [what it adds]. The answer is log odds
export const JUDGE = {"names":["e","g","z","top","over","wob","hum","s","again","near","loud","miss","share","thin","fall","drift","seen","low","mid","high","same","other"],"b":-0.134,"trees":[[[4,17.331,1,8],[4,2.847,2,5],[6,-8.635,3,4],[-0.441],[-0.242],[6,-16.024,6,7],[-0.315],[0.258],[7,1.392,9,12],[6,-10.945,10,11],[-0.341],[0.317],[8,-2.869,13,14],[-0.166],[0.455]],[[4,22.678,1,8],[1,-6.5,2,5],[4,5.997,3,4],[-0.372],[-0.214],[4,1.888,6,7],[-0.249],[0.123],[2,32.241,9,12],[6,-22.864,10,11],[-0.353],[0.063],[15,2.5,13,14],[0.372],[-0.007]],[[4,12.577,1,8],[6,-11.157,2,5],[1,-9.5,3,4],[-0.331],[-0.23],[4,1.569,6,7],[-0.195],[0.193],[2,70.345,9,12],[5,1.143,10,11],[0.309],[-0.096],[15,2.5,13,14],[0.334],[0.078]],[[16,0.586,1,8],[1,-9.5,2,5],[3,79.504,3,4],[-0.301],[-0.122],[12,0.26,6,7],[-0.207],[0.076],[0,68.325,9,12],[5,1.36,10,11],[0.285],[-0.105],[8,-1.91,13,14],[-0.057],[0.293]],[[4,8.931,1,8],[6,-10.721,2,5],[1,-3.5,3,4],[-0.27],[-0.131],[0,2.774,6,7],[-0.179],[0.101],[10,-2.89,9,12],[17,11.228,10,11],[-0.329],[0.107],[11,10.377,13,14],[0.234],[-0.092]],[[12,0.306,1,8],[1,-6.5,2,5],[4,2.847,3,4],[-0.268],[-0.171],[12,0.193,6,7],[-0.19],[-0.015],[2,86.547,9,12],[5,1.36,10,11],[0.217],[-0.066],[10,4.768,13,14],[0.253],[-0.857]],[[4,3.871,1,8],[6,-5.045,2,5],[1,-9.5,3,4],[-0.26],[-0.155],[0,1.739,6,7],[-0.083],[0.129],[8,3.081,9,12],[5,1.143,10,11],[0.177],[-0.172],[13,7.888,13,14],[-0.132],[0.21]],[[2,54.197,1,8],[1,-9.5,2,5],[8,11.933,3,4],[-0.237],[0.007],[4,1.014,6,7],[-0.132],[0.043],[11,9.826,9,12],[15,2.5,10,11],[0.222],[-0.06],[19,4.381,13,14],[-0.04],[-0.816]],[[0,110.385,1,8],[12,0.223,2,5],[6,-5.045,3,4],[-0.209],[0.044],[20,0.25,6,7],[0.067],[-0.11],[1,8.5,9,12],[12,0.277,10,11],[-0.136],[0.222],[5,8.06,13,14],[0.163],[-0.518]],[[8,9.001,1,8],[1,-12.5,2,5],[4,130.111,3,4],[-0.242],[0.122],[4,1.308,6,7],[-0.109],[0.043],[13,9.823,9,12],[14,-0.682,10,11],[0.04],[-0.212],[11,11.221,13,14],[0.205],[-0.129]],[[2,151.42,1,8],[11,12.163,2,5],[2,3.759,3,4],[-0.134],[0.045],[6,-1.916,6,7],[-0.204],[0.34],[12,0.225,9,12],[2,166.184,10,11],[0.028],[-0.326],[10,-2.953,13,14],[-0.184],[0.225]],[[2,155.075,1,8],[4,-2.5,2,5],[1,-6.5,3,4],[-0.217],[-0.061],[8,-3.936,6,7],[-0.305],[0.018],[12,0.28,9,12],[6,-33.556,10,11],[-0.52],[0.095],[1,8.5,13,14],[0.218],[-0.094]],[[12,0.24,1,8],[6,-12.243,2,5],[1,-12.5,3,4],[-0.235],[-0.126],[6,1.052,6,7],[-0.024],[0.366],[15,1.5,9,12],[11,9.764,10,11],[0.137],[-0.069],[5,6.197,13,14],[0.053],[-0.143]],[[2,180.724,1,8],[10,-1.921,2,5],[6,-33.032,3,4],[-0.332],[-0.127],[11,12.05,6,7],[0.031],[-0.143],[7,12.654,9,12],[6,-33.967,10,11],[-0.555],[0.058],[11,4.382,13,14],[0.02],[0.228]],[[2,7.655,1,8],[6,-8.635,2,5],[0,7.928,3,4],[-0.211],[-0.064],[0,2.437,6,7],[-0.056],[0.107],[4,-29.17,9,12],[1,-6.5,10,11],[-0.236],[-0.048],[5,4.976,13,14],[0.157],[0.007]],[[13,17.942,1,8],[6,-32.359,2,5],[7,22.005,3,4],[-0.297],[0.023],[20,0.75,6,7],[0.032],[-0.104],[11,9.764,9,12],[8,4.744,10,11],[-0.005],[0.244],[10,0.276,13,14],[0.136],[-0.194]],[[7,0.545,1,8],[6,-4.596,2,5],[20,1.5,3,4],[-0.159],[0.007],[17,-3.429,6,7],[-0.046],[0.11],[9,4.5,9,12],[1,8.5,10,11],[0.07],[-0.258],[7,7.464,13,14],[-0.05],[-0.298]],[[2,180.724,1,8],[10,-2.531,2,5],[6,-34.098,3,4],[-0.352],[-0.145],[8,-4.349,6,7],[-0.247],[0.007],[5,10.092,9,12],[4,98.753,10,11],[-0.202],[0.206],[11,4.267,13,14],[-0.658],[0.076]],[[4,-30.726,1,8],[1,-6.5,2,5],[20,0.25,3,4],[-0.239],[-0.101],[5,6.688,6,7],[-0.26],[0.064],[0,3.621,9,12],[6,-4.11,10,11],[-0.165],[0.033],[5,7.577,13,14],[0.086],[-0.023]],[[13,18.208,1,8],[20,0.25,2,5],[7,1.646,3,4],[-0.057],[0.094],[2,121.87,6,7],[-0.159],[0.092],[12,0.369,9,12],[6,-38.472,10,11],[-0.521],[-0.048],[10,4.386,13,14],[0.189],[-0.428]],[[4,-30.726,1,8],[16,0.472,2,5],[17,5.425,3,4],[-0.217],[0.204],[1,-3.5,6,7],[-0.156],[0.272],[8,-3.151,9,12],[5,4.687,10,11],[0.114],[-0.208],[7,-0.03,13,14],[-0.064],[0.045]],[[11,9.704,1,8],[13,17.942,2,5],[20,0.25,3,4],[0.045],[-0.07],[8,7.982,6,7],[-0.021],[0.219],[19,3.02,9,12],[6,-34.693,10,11],[-0.263],[-0.034],[12,0.443,13,14],[-0.043],[-0.549]],[[10,-2.701,1,8],[6,-33.556,2,5],[7,36.027,3,4],[-0.328],[-0.829],[17,10.183,6,7],[-0.126],[0.185],[11,17.2,9,12],[1,8.5,10,11],[0.027],[-0.186],[16,0.106,13,14],[0.089],[-0.255]],[[9,3.5,1,8],[11,3.44,2,5],[7,19.899,3,4],[-0.059],[-0.52],[11,9.704,6,7],[0.063],[-0.043],[16,0.95,9,12],[6,-29.012,10,11],[-0.181],[-0.036],[3,248.059,13,14],[-0.605],[0.102]],[[2,206.56,1,8],[6,-33.967,2,5],[8,25.806,3,4],[-0.285],[0.086],[0,5.943,6,7],[-0.068],[0.024],[7,12.654,9,12],[6,-33.556,10,11],[-0.347],[0.037],[11,4.382,13,14],[-0.003],[0.204]],[[4,-36.234,1,8],[5,7.711,2,5],[17,11.228,3,4],[-0.234],[0.134],[16,0.472,6,7],[-0.162],[0.16],[0,1.573,9,12],[6,-4.596,10,11],[-0.185],[-0.007],[14,0.593,13,14],[0.027],[-0.13]],[[13,19.202,1,8],[6,-23.607,2,5],[2,117.675,3,4],[-0.113],[0.076],[20,0.75,6,7],[0.052],[-0.091],[12,0.383,9,12],[6,-38.472,10,11],[-0.432],[-0.012],[17,-11.126,13,14],[-0.117],[0.19]],[[11,4.196,1,8],[7,26.613,2,5],[5,9.259,3,4],[-0.03],[-0.187],[5,6.463,6,7],[0.15],[-0.416],[13,15.051,9,12],[6,-28.812,10,11],[-0.118],[0.013],[1,5.5,13,14],[0.097],[-0.18]],[[0,9.21,1,8],[6,-10.47,2,5],[20,1.5,3,4],[-0.179],[-0.015],[4,-2.828,6,7],[-0.221],[0.029],[17,-0.064,9,12],[11,17.2,10,11],[0.06],[-0.173],[5,0.481,13,14],[0.123],[-0.061]],[[0,237.002,1,8],[6,-33.967,2,5],[7,37.975,3,4],[-0.201],[0.149],[1,8.5,6,7],[0.01],[-0.155],[20,0.75,9,12],[6,-32.165,10,11],[-0.259],[0.036],[21,1.5,13,14],[0.191],[-0.153]],[[8,-0.962,1,8],[6,-11.519,2,5],[1,-9.5,3,4],[-0.175],[-0.079],[4,-2.828,6,7],[-0.202],[0.031],[9,4.5,9,12],[18,-10.417,10,11],[-0.076],[0.045],[16,0.707,13,14],[-0.046],[-0.358]],[[0,2.437,1,8],[6,-4.11,2,5],[19,-4.347,3,4],[-0.047],[-0.177],[12,0.19,6,7],[0.112],[-0.039],[4,-36.234,9,12],[5,7.711,10,11],[-0.222],[-0.025],[20,0.25,13,14],[0.049],[-0.023]],[[6,-44.714,1,6],[7,40.878,2,5],[4,18.324,3,4],[-0.248],[-0.555],[0.194],[13,15.051,7,10],[12,0.567,8,9],[0.0],[-0.182],[8,14.62,11,12],[-0.028],[0.128]],[[7,-0.252,1,8],[20,1.5,2,5],[6,-10.47,3,4],[-0.171],[-0.016],[0,-0.526,6,7],[-0.2],[0.366],[20,0.25,9,12],[6,-28.812,10,11],[-0.126],[0.071],[1,2.5,13,14],[0.005],[-0.187]],[[0,20.045,1,8],[6,-15.684,2,5],[5,5.661,3,4],[-0.229],[-0.042],[4,-2.828,6,7],[-0.13],[0.02],[4,15.317,9,12],[5,6.069,10,11],[-0.053],[0.178],[5,6.118,13,14],[0.103],[-0.051]],[[13,7.399,1,8],[6,-18.775,2,5],[12,0.423,3,4],[-0.087],[-0.229],[5,0.589,6,7],[-0.034],[0.074],[4,-30.726,9,12],[17,-2.632,10,11],[-0.213],[0.015],[11,3.557,13,14],[-0.132],[0.035]],[[2,155.075,1,8],[18,7.159,2,5],[6,-34.316,3,4],[-0.138],[0.003],[13,16.063,6,7],[-0.435],[0.128],[5,7.114,9,12],[4,78.674,10,11],[-0.605],[0.19],[6,-21.253,13,14],[0.058],[-0.27]],[[8,-8.204,1,8],[4,98.753,2,5],[12,0.227,3,4],[0.106],[-0.257],[10,0.336,6,7],[-0.313],[0.159],[14,0.0,9,12],[0,12.997,10,11],[-0.03],[0.028],[8,11.933,13,14],[-0.025],[-0.198]],[[11,14.034,1,8],[1,8.5,2,5],[13,13.716,3,4],[-0.004],[0.058],[5,0.765,6,7],[0.203],[-0.232],[16,0.106,9,12],[20,1.5,10,11],[-0.018],[0.639],[5,9.11,13,14],[-0.173],[-0.025]],[[6,1.052,1,8],[0,1.429,2,5],[16,0.05,3,4],[0.144],[-0.12],[6,-44.714,6,7],[-0.343],[0.003],[10,0.954,9,10],[-0.155],[12,0.18,11,12],[0.346],[0.113]]],"steady":1,"moving":2.4,"no":3,"early":1,"mild":3,"quiet":6,"crowd":7,"extra":1.5};
export function weigh(v, J = JUDGE) { const x = J.pick || (J.pick = J.names.map((n) => FACTS.indexOf(n))); let s = J.b; for (const T of J.trees) { let q = T[0]; while (q.length > 1) q = T[v[x[q[0]]] <= q[1] ? q[2] : q[3]]; s += q[0]; } return s; }

// ---- what this oud, this phone and this room make of a pluck: learned from the first plucks nobody doubts, kept as numbers only
// (how loud his plucks are here, and how far each part of the curve lies above or below the built-in one). The middle of the last plucks
// counts, so one wrong teacher (a fan's hum, a voice, another oud) cannot move it; nothing is learned while nothing is asked
const PARTS = [0, 130, 220, 400, 800, 1600, 1e9], PLACE = [90, 170, 300, 570, 1130, 2300].map(Math.log), middle = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2 : 0; };
export class Profile {
  constructor(saved = null) { this.list = saved && Array.isArray(saved.list) ? saved.list.slice(-30) : []; }
  save() { return { list: this.list.map((r) => r.map((v) => (v == null ? null : Math.round(v * 10) / 10))) }; }
  learn(E, A, midi) {
    const f0 = hz(midi), n = A.L.length, lev = [], part = PLACE.map(() => []); for (let k = 1; k <= LINES; k++) { const b = Math.floor(f0 * k / E.df); if (b + 2 >= n) break; const a = two(A.L, b), d = a - shape(f0 * k), r = 10 * Math.log10(A.N.m[b] + 1e-12); if (a - Math.max(r, A.F[b]) < 8) continue; lev.push(d); part[PARTS.findIndex((p) => p > f0 * k) - 1].push(d); }
    if (lev.length < 3) return false; const l = middle(lev); this.list.push([l, ...part.map((p) => (p.length ? middle(p) - l : null))]); if (this.list.length > 30) this.list.shift(); return true;
  }
  get level() { return this.list.length < 2 ? 0 : middle(this.list.map((r) => r[0])); }
  // each part of the curve, held back while few plucks speak for it, at most 12 dB, joined smoothly
  tell(E) { const c = PLACE, v = c.map((_, k) => { const a = this.list.map((r) => r[k + 1]).filter((x) => x != null); return Math.max(-12, Math.min(12, a.length < 3 ? 0 : middle(a) * a.length / (a.length + 4))); });
    E.know(this.level, (f) => { const u = Math.log(f); if (u <= c[0]) return v[0]; for (let k = 1; k < c.length; k++) if (u <= c[k]) return v[k - 1] + (v[k] - v[k - 1]) * (u - c[k - 1]) / (c[k] - c[k - 1]); return v[c.length - 1]; }); }
}

// ---- the ear itself, fed with the newest sound about 40 times a second
const DECOYS = [40.5, 44.5, 49.5, 54.5, 58.5, 63.5], LATELY = 236, high = (a, q) => { const s = Float64Array.from(a).sort(); return s[Math.floor(q * (s.length - 1))]; };
const OPEN = -40, SHUT = -44, LONG = 8, STILL = 6;   // dB, dB, s, s
export class OudEar {
  constructor(rate = 48000, { judge = JUDGE, loudAt = -40, softAt = -52, log = null, profile = null, auto = EAR_AUTO, on = false } = {}) { this.auto = auto; this.on = on; this.open = on; this.judge = judge; this.known = new Profile(profile); this.loudAt = loudAt; this.softAt = softAt; this.log = log; this.want = []; this.rate = rate; this.reset(rate); }
  reset(rate = this.rate) { this.rate = rate; this.E = new Looks(rate); this.past = new Map(); this.told = []; this.last = -1; this.D = STAGES.map(() => []); this.said = []; this.clicks = []; this.noise = DECOYS.map((m) => new Track(this.E, m, 0)); this.now = 0; this.trust = []; this.others = []; this.votes = new Map(); this.levels = []; this.open = this.on || (this.auto && this.open); this.known.tell(this.E); }   // a room that was loud a moment ago still is: it closes by itself
  // the "Noisy room" switch in Settings: open at once and for as long as it is on
  button(on) { if (this.on && !on) { this._shut(); this.levels = []; } this.on = !!on; if (on) this.open = true; return this; }
  // The room, for the ear that opens by itself. Its learned floor (120-2500 Hz) must stay over OPEN for 8 s without one dip: a fan, a
  // television, a singer do that, his own ringing strings and a loud word do not. Measured: none of his 54 quiet takes ever opens it (the
  // highest reaches -42), a fan 12 dB under his pluck does. It closes after 6 s under SHUT. A phone that hears louder than his asks for more
  _gate() {
    const l = this.level(), q = this.levels; if (l == null || (q.length && this.now - q[q.length - 1][0] < .2)) return; q.push([this.now, l + Math.min(0, this.E.usual)]); while (q.length > 2 && q[1][0] <= this.now - LONG) q.shift();
    const over = (secs) => q[0][0] <= this.now - secs + .3 && q.filter((v) => v[0] >= this.now - secs);
    if (this.on) this.open = true; else if (!this.auto) this.open = false;
    else if (!this.open) { const w = over(LONG); if (w && w.every((v) => v[1] > OPEN)) this.open = true; }
    else { const w = over(STILL); if (w && w.every((v) => v[1] < SHUT)) this._shut(); }
  }
  _shut() { this.open = false; this.past.clear(); this.D = STAGES.map(() => []); this.noise = DECOYS.map((m) => new Track(this.E, m, 0)); }   // what was half heard is over
  // A knock on the wood: it came with a click and nothing is left of it 60 to 150 ms later. A plucked string rings on (his plucks lose 11 dB
  // at most in a quiet room, knocks 16 in the middle and up to 40). The end of a string he damps has no click, so it is not meant
  // buf, end = the newest sound and the audio clock at its end
  gone(n, buf, end) { if (!KNOCK_GONE || !(n.rise >= 20)) return false; this.E.buf = buf; this.E.end = end; return this.E.blow(n.t)[2] > 14; }
  clicked(t) { let r = 0; for (const [u, v] of this.clicks) if (Math.abs(u - t) < .06) r = Math.max(r, v); return r; }
  // the oud's A in hertz: with 390 set, the asked دو lies 2 half steps lower, and so do its lines
  tuned(a) { if (a === A4) return; A4 = a; this.past.clear(); this.votes.clear(); this.noise = DECOYS.map((m) => new Track(this.E, m, 0)); }
  // the pitches the lesson waits for now (midi numbers, quarter tones too); an empty list = nothing is asked
  ask(list) { this.want = [...list]; for (const m of [...this.past.keys()]) if (!this.want.includes(m)) this.past.delete(m); }
  // what the detector heard: a note (kind 2), a weak one (1, or 0.5 when it was no pluck), and the click of a pick
  note(n, kind) { this.said.push({ t: n.t, midi: n.midi, kind, rise: n.rise || 0, lvl: n.lvl || 0 }); if (this.said.length > 24) this.said.shift(); }
  click(t, rise) { this.clicks.push([t, rise]); if (this.clicks.length > 24) this.clicks.shift(); }
  _heard(midi, t) { const d = { same: 0, other: 0, rise: 0, lvl: 0, click: 0 }; let q = null; for (const n of this.said) if (Math.abs(n.t - t) < .12) { const y = alike(n.midi, midi); if (y) d.same = Math.max(d.same, n.kind); else d.other = Math.max(d.other, n.kind > 1 ? 2 : 1); if (!q || (y && !alike(q.midi, midi))) q = n; } if (q) { d.rise = q.rise; d.lvl = q.lvl; } for (const [u, r] of this.clicks) if (Math.abs(u - t) < .06) d.click = Math.max(d.click, r); return d; }
  _own(n, i) { const a = []; let now = -9; for (const [j, e] of this.D[n]) { if (j < i - 14 && e > -9) a.push(e); if (Math.abs(j - i) <= 1) now = Math.max(now, e); } return { own: a.length < 15 ? 2 : high(a, .9), now }; }
  _judge(i, m, n, o, what = 'asked') { const f = facts(this.E, i, m, STAGES[n], o, { ...this._own(n, i), blow: !!this.log || this.judge.names.includes('die'), heard: (t) => this._heard(m, t) }), p = weigh(f.v, this.judge); if (this.log) this.log({ what, m, t: f.t, stage: STAGES[n], v: f.v, p, now: this.now }); return { t: f.t, c: f.c, p }; }
  // several looks added up tell surely THAT he plucked, but a knock or a weak look just before can pull the moment forward by up to 0.2 s. The
  // first look alone fits best where the pluck begins, so that one gives the moment
  _moment(k, m, t) { let e = -99, at = k; for (let j = k - 2; j <= k + 10; j++) { const S = new Float64Array(5 * NG); if (!add(this.E, S, j, 0, m, 20)) continue; const o = best(S, 20); if (o.e > e) { e = o.e; at = j; } } return Math.abs(at - k) < 3 ? t : this.E.get(at).t - HALF; }
  // buf = the newest sound (an analyser's time buffer), end = the audio clock at its end. Returns the asked plucks found in it:
  // { t, midi (what was played, in the asked note's neighbourhood), p (log odds), want, stage }
  hear(buf, end) {
    const { E } = this, out = []; this.now = end; if (!E.feed(buf, end) || !E.v.length) return out; const newest = E.v[E.v.length - 1].i, bar = this.bar(); this._gate(); E.lazy = !this.open; if (!this.open) { this.last = newest; this._study(newest); return out; } if (this.judge.finds === false) { this.last = newest; return out; }
    for (let i = Math.max(this.last + 1, E.v[0].i); i <= newest; i++) if (i % 2 === 0) { for (const T of this.noise) T.next(i); STAGES.forEach((s, n) => { let e = -9; for (const T of this.noise) e = Math.max(e, T.P[n][T.P[n].length - 1].e); const D = this.D[n]; D.push([i - s, e]); if (D.length > LATELY / 2 + 8) D.shift(); }); }
    const from = this.last < 0 ? newest - 14 : this.last + 1; this.last = newest; this._study(newest);
    for (const m of this.want) {
      let T = this.past.get(m); const fresh = !T; if (fresh) this.past.set(m, T = new Track(E, m, 40));   // a new question also looks back over the last 0.3 s: he may have played already
      for (let i = fresh ? newest - 14 : from; i <= newest; i++) { T.next(i); for (let n = 0; n < STAGES.length; n++) {
        const q = T.top(n); if (!q) continue; const f = this._judge(q.k, m, n, q); if (!(f.p > bar)) continue; f.t = this._moment(q.k, m, f.t); if ( this.told.some((z) => z.want === m && Math.abs(z.t - f.t) < .2)) continue;
        const z = { t: f.t, midi: m + f.c / 100, want: m, p: f.p, stage: STAGES[n] }; this.told.push(z); if (this.told.length > 40) this.told.shift(); out.push(z);
      } }
    }
    return out;
  }
  // a pluck nobody doubts (the asked note, heard as such by the detector and by this ear): the oud is learned from it, but never in a loud room:
  // there only his loudest plucks stand out, and an ear that learned from those (+9.5 dB in a fan) misses the others
  sure(midi, t) { const l = this.level(); if (l == null || l + this.E.usual > this.loudAt) return; if (this.want.some((m) => Math.abs(m - midi) < .6)) this.trust.push({ midi, t }); }
  _study(newest) {
    const { E } = this; while (this.trust.length) { const { midi, t } = this.trust[0], near = E.v.filter((o) => o.t - HALF >= t - .03 && o.t - HALF <= t + .05); if (!near.length || near[near.length - 1].i + AT[1] > newest) return; this.trust.shift();
      let q = null; for (const A of near) { const S = new Float64Array(9 * NG); if (add(E, S, A.i, 0, midi, 40) && add(E, S, A.i, 1, midi, 40)) { const o = best(S, 40); if (!q || o.e > q.e) q = { A, ...o }; } }
      if (q && q.e > 25 && this.known.learn(E, q.A, midi + q.c / 100)) this.known.tell(E); }
  }
  // How sure it must be. A fan stands still, and then nothing but a string draws lines: a low bar is safe. A voice, a television or music
  // draws lines of its own all the time: a higher one. wob (the floor's own measure of how much the noise moves) is under 1.3 for a fan
  // while he plays over it, 6 and more for talk, singing and television
  bar() { const v = this.E.v, N = v.length ? v[v.length - 1].N : null, J = this.judge, u = N ? cut((N.wob - 1.5) / 3.5, 0, 1) : 1; return J.steady + u * (J.moving - J.steady) + (this.loud() ? 0 : J.extra || 0); }   // where the detector hears well itself, this ear adds only what it is surer of
  // Must the asked note wait for a second opinion? Only in a room that is loud (the learned floor, 120-2500 Hz, against his usual pluck, over
  // -40: 3 % of the moments in his 54 takes). Anywhere else what the detector ticks is ticked at once, as before this ear
  strict() { return this.loud(); }
  // how much less certain this ear may be in a quieter room and still let a reading through
  // Another oud in the room is an oud too, and as loud as his (measured: his plucks lie 26 dB apart, so loudness does not tell them apart). But
  // nobody looks for one note with two plucks a second: when strings of other pitches come that thick (crowd in 4 s), somebody else plays, and
  // for as long as that lasts no mistake is told. Returns whether this one may be told
  mistake(t) { this.others = this.others.filter((u) => u > t - 4); this.others.push(t); return this.others.length < (this.judge.crowd || 1e9); }
  ease() { const l = this.level(), J = this.judge; return l == null ? J.mild || 0 : l > this.loudAt ? 0 : l > this.softAt ? J.mild || 0 : J.quiet || 0; }
  loud() { const l = this.level(); return l != null && l > this.loudAt; }
  level() { const v = this.E.v, N = v.length ? v[v.length - 1].N : null; if (!N) return null; const { df } = this.E, a = Math.floor(120 / df), b = Math.ceil(2500 / df); let s = 0; for (let k = a; k < b; k++) s += 10 * Math.log10(N.m[k] + 1e-12); return s / (b - a) - this.E.usual; }
  // the second opinion on a note the detector reports: the log odds that a string of this pitch was plucked at this moment, with the last
  // stage that can be told by now; null while it is too early
  vote(midi, t) {
    const { E } = this; if (!E.v.length) return null; const newest = E.v[E.v.length - 1].i; let n = STAGES.length - 1; const near = E.v.filter((o) => o.t - HALF >= t - .035 && o.t - HALF <= t + .055); if (!near.length || E.v[E.v.length - 1].t - HALF < t + .015) return null;
    while (n > 0 && near[near.length - 1].i + STAGES[n] > newest) n--; if (this.judge.finds === false) n = 0; const key = midi + ' ' + t, old = this.votes.get(key); if (old && old.n === n && old.c === near.length) return old.r; let q = null;   // nothing new since the last time
    for (const A of near) { const S = new Float64Array(9 * NG); let ok = true; for (let j = 0; j <= n && ok; j++) ok = add(E, S, A.i, j, midi, 40); if (!ok) continue; const o = best(S, 40); if (!q || o.e > q.e) q = { k: A.i, ...o }; }
    const r = q ? { p: this._judge(q.k, midi, n, q, 'read').p, stage: STAGES[n], last: n === STAGES.length - 1 || this.judge.finds === false } : null; if (this.votes.size > 12) this.votes.delete(this.votes.keys().next().value); this.votes.set(key, { n, c: near.length, r }); return r;
  }
}
