// TREM_PERIOD (2026-12-19, Builder 15; OFF): a tremolo's STROKE PERIOD read from the whole window at once, for the
// tremolos whose single strokes are too weak to count. Every finder counts single attacks (strokeAttacks, trebleAttacks)
// or the 80-1500 Hz beat; in noise a stroke's click rises only 2-5 dB over the room, and one bank pluck renews its partials
// twice 40-60 ms apart (its course partner), so counted attacks are either missing or doubled. Here the onset strength
// of a band (the positive 6 ms rise of its 2 ms level, 4-10 kHz and 1.5-4 kHz) is AUTOCORRELATED over the window: every
// stroke and every partner line up only at the true period, so weak but regular clicks add up, and a partner (40-60 ms
// after each pluck) does not make a period of its own. The best lag 40-200 ms is taken, then its half (or third, quarter)
// when that still holds SUB of the best (a tremolo's up strokes are weaker: the best lag is often two strokes).
// Measured alone on the made truth (windows = the true spans and every run of 3+ repeated picks / slow notes of one
// note): read at RATE (9.5) a second or more in either band with strength STR (0.3): dev true tremolos 18 of 27, repeats
// at 6-8 a second 1 of 68; held 16 of 38 and 1 of 50 (held only looked at). A repeat and a tremolo differ in rate (the
// made set's repeats 6-8 a second, tremolos 10-20), so the period is the witness the written notes cannot give.
// Used two ways (both behind ON): (1) RUNS: a run of RUN+ written notes of one pitch class (sure or heard-only; octave
// twins and one stray between them allowed, under GAP s apart) with no span on it becomes a span ('period') when its
// window reads fast; (2) STRICT: lastPass's strict scene rule (drums or speech) keeps a span it would drop when its own
// window reads fast and OWN+ notes of its pitch class are written in it. ON false: nothing is read, nothing changes.
export const TREM_PERIOD = { ON: false, RUNS: true, STRICT: true, SUB: 0.5, STR: 0.3, RATE: 9.5, RATE_MAX: 22, COHERE: 0.12, DUR: 0.3, RUN: 3, GAP: 0.25, OWN: 2, SURE: 1, MIN: 5, SPLIT: true, REST: 2.2, REST_MIN: 0.25, GROUPS: 3, G_LO: 3, G_HI: 8, G_SPREAD: 2, G_CV: 0.25, G_KEEP: 4, BANDS: [[4000, 10000], [1500, 4000]] };
const SR = 22050, HOP = 44, FR = HOP / SR;

function biquad(x, type, fc) {   // RBJ 2nd-order Butterworth high or low pass
  const w = 2 * Math.PI * fc / SR, al = Math.sin(w) / (2 * Math.SQRT1_2), c = Math.cos(w), a0 = 1 + al;
  const b = type === 'hp' ? [(1 + c) / 2, -(1 + c), (1 + c) / 2] : [(1 - c) / 2, 1 - c, (1 - c) / 2];
  const b0 = b[0] / a0, b1 = b[1] / a0, b2 = b[2] / a0, a1 = -2 * c / a0, a2 = (1 - al) / a0, y = new Float32Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; }
  return y;
}
// the 2 ms level (dB) of one band of the recording (4th-order edges)
export function bandEnv(y, lo, hi) {
  let x = biquad(biquad(y, 'hp', lo), 'hp', lo);
  if (hi < SR / 2 - 100) x = biquad(biquad(x, 'lp', hi), 'lp', hi);
  const n = Math.floor(x.length / HOP), e = new Float64Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let j = i * HOP; j < (i + 1) * HOP; j++) s += x[j] * x[j]; e[i] = 10 * Math.log10(s / HOP + 1e-14); }
  return e;
}
// the stroke rate of the window a..b (s) in one band's level: { rate, str } (rate 0 when no period)
export function periodOf(e, a, b, SUB = TREM_PERIOD.SUB) {
  const i0 = Math.max(3, Math.floor(a / FR)), i1 = Math.min(e.length - 1, Math.ceil(b / FR));
  const o = []; for (let i = i0; i <= i1; i++) o.push(Math.max(0, e[i] - e[i - 3]));
  if (o.length < 40) return { rate: 0, str: 0 };
  const m = o.reduce((u, v) => u + v, 0) / o.length, z = o.map((v) => v - m);
  let z0 = 0; for (const v of z) z0 += v * v; z0 = z0 / z.length || 1;
  const L0 = Math.round(0.040 / FR), L1 = Math.round(0.200 / FR), ac = {};
  for (let L = L0; L <= L1 && L < z.length - 10; L++) { let s = 0; for (let i = L; i < z.length; i++) s += z[i] * z[i - L]; ac[L] = s / (z.length - L) / z0; }
  let best = -Infinity, bl = 0;
  for (let L = L0 + 1; L < L1 && ac[L + 1] != null; L++) if (ac[L] >= ac[L - 1] && ac[L] >= ac[L + 1] && ac[L] > best) { best = ac[L]; bl = L; }
  if (!bl) return { rate: 0, str: 0 };
  let pick = bl;
  for (const d of [4, 3, 2]) {
    const L = Math.round(bl / d); if (L < L0 || 1 / (L * FR) > TREM_PERIOD.RATE_MAX) continue;   // no tremolo strokes faster than RATE_MAX
    if (Math.max(ac[L - 1] ?? -1, ac[L] ?? -1, ac[L + 1] ?? -1) >= SUB * best) { pick = L; break; }
  }
  return { rate: 1 / (pick * FR), str: best };
}
// the fastest reading of the window over the bands that reads RATE or more at STR or more; null when none does
// COHERE: every band that reads with strength STR must agree (within COHERE, or at twice / half: a tremolo's weak up
// strokes can halve one band's reading); bands that disagree are not one stroke train (a drum and a voice beside a note).
export function fastWindow(envs, a, b, K = TREM_PERIOD) {
  let out = null; const strong = [];
  for (const e of envs) { const r = periodOf(e, a, b, K.SUB); if (r.str >= K.STR && r.rate > 0) strong.push(r); if (r.rate >= K.RATE && r.str >= K.STR && (!out || r.str > out.str)) out = r; }
  const near = (u, v) => [1, 2, 0.5].some((f) => Math.abs(u * f - v) <= K.COHERE * v);
  if (out && K.COHERE && strong.some((r) => !near(r.rate, out.rate))) return null;
  return out;
}
export function periodEnvs(y, K = TREM_PERIOD) { return K.BANDS.map(([lo, hi]) => bandEnv(y, lo, hi)); }
const pcEq = (u, v) => { const d = (((u - v) % 12) + 12) % 12; return d < 0.3 || d > 11.7; };
const r3 = (x) => Math.round(x * 1000) / 1000;
// (1) RUNS: new spans on written runs of one pitch class that read fast. res.tremolo gets them ('period'); returns them.
export function periodSpans(res, y, appKeys, K = TREM_PERIOD, envs = null) {
  const st = res.start || 0, mid = (k) => (k && appKeys[k] ? appKeys[k].midi : null);
  const N = res.notes.filter((n) => mid(n[1]) != null).map((n) => ({ t: st + n[0], m: mid(n[1]), k: n[1], g: n[3] === 'g' })).sort((u, v) => u.t - v.t);
  const spans = (res.tremolo || []).map((sp) => [st + sp.t0, st + sp.t1]), add = [];
  for (let i = 0; i < N.length;) {
    let j = i; const own = [i];
    for (;;) {
      if (j + 1 < N.length && pcEq(N[j + 1].m, N[i].m) && N[j + 1].t - N[j].t < K.GAP) { j++; own.push(j); }
      else if (j + 2 < N.length && pcEq(N[j + 2].m, N[i].m) && N[j + 2].t - N[j].t < K.GAP) { j += 2; own.push(j); }
      else break;
    }
    const a = N[i].t, b = N[j].t;
    if (own.length >= K.RUN && own.filter((q) => !N[q].g).length >= K.SURE && !spans.some(([u, v]) => Math.min(b, v) - Math.max(a, u) > 0.3 * Math.max(0.05, b - a))) {
      envs = envs || periodEnvs(y, K);
      const f = fastWindow(envs, a - 0.02, b + 0.1, K);
      if (f) {
        const cnt = {}; for (const q of own) cnt[N[q].k] = (cnt[N[q].k] || 0) + 1;
        const key = Object.keys(cnt).sort((u, v) => cnt[v] - cnt[u])[0], P = 1 / f.rate, n = Math.round((b - a) / P) + 1;
        if (n >= K.MIN && b - a >= K.DUR) add.push({ t0: r3(a - st), t1: r3(b - st), midi: appKeys[key].midi, key, count: n, rate: Math.round(f.rate * 100) / 100, from: 'period', times: Array.from({ length: n }, (_, q) => r3(a + q * P - st)) });
      }
    }
    i = j + 1;
  }
  if (add.length) res.tremolo = [...(res.tremolo || []), ...add].sort((u, v) => u.t0 - v.t0);
  return add;
}
// (2) STRICT: a span the strict scene rule would drop is kept when OWN+ notes of its pitch class are written in it and its
// window reads fast. notes = the reading's notes ([t, key, ...] in song time), st = its start.
export function periodKeeps(sp, notes, st, y, appKeys, K = TREM_PERIOD, cache = {}) {
  const mid = (k) => (k && appKeys[k] ? appKeys[k].midi : null);
  const own = notes.filter((n) => n[0] >= sp.t0 - 0.03 && n[0] <= sp.t1 + 0.03 && mid(n[1]) != null && pcEq(mid(n[1]), sp.midi));
  if (own.length < K.OWN) return false;
  cache.envs = cache.envs || periodEnvs(y, K);
  return !!fastWindow(cache.envs, st + sp.t0 - 0.02, st + sp.t1 + 0.02, K);
}
// (3) SPLIT, the RHYTHMIC RISHA (the owner's clip 2, "الريشة الخماسية الإيقاعية"; the teacher's maqsum: five strokes a cycle):
// a span whose own written strokes come in GROUPS with a recurring rest between them (a gap REST times the median gap and
// REST_MIN s or more, GROUPS or more groups of G_LO-G_HI strokes, their sizes within G_SPREAD of each other, the groups'
// start-to-start spacing within G_CV of its mean) is a pattern, not one long tremolo: a tremolo does not stop for 0.4 s
// every 0.9 s. It is cut into one span per group (G_KEEP or more strokes; smaller groups get no span, their notes stay).
// Clip 2's 11.2-16.5 s 'train' (27 strokes at 5/s) is six groups of 4-6 strokes, rests 0.34-0.45 s, a group every ~0.9 s.
export function periodSplit(res, appKeys, K = TREM_PERIOD) {
  const st = res.start || 0, mid = (k) => (k && appKeys[k] ? appKeys[k].midi : null), out = [];
  let n = 0;
  for (const sp of res.tremolo || []) {
    const own = res.notes.filter((x) => x[0] >= sp.t0 - 0.03 && x[0] <= sp.t1 + 0.03 && mid(x[1]) != null && pcEq(mid(x[1]), sp.midi))
      .map((x) => x[0]).sort((u, v) => u - v).filter((t, i, A) => i === 0 || t - A[i - 1] > 0.02);
    const g = own.slice(1).map((t, i) => t - own[i]), m = g.slice().sort((u, v) => u - v)[g.length >> 1] || 0;
    const cut = g.map((x) => x >= Math.max(K.REST * m, K.REST_MIN));
    const groups = []; let cur = [own[0]];
    for (let i = 0; i < g.length; i++) { if (cut[i]) { groups.push(cur); cur = []; } cur.push(own[i + 1]); }
    if (own.length) groups.push(cur);
    const inner = groups.length > 3 ? groups.slice(1, -1) : groups, sz = inner.map((G) => G.length);
    const starts = groups.map((G) => G[0]), sp2 = starts.slice(1).map((t, i) => t - starts[i]);
    const mean = sp2.reduce((u, v) => u + v, 0) / Math.max(1, sp2.length), sd = Math.sqrt(sp2.reduce((u, v) => u + (v - mean) ** 2, 0) / Math.max(1, sp2.length));
    const regular = groups.length >= K.GROUPS && sz.every((x) => x >= K.G_LO && x <= K.G_HI) && Math.max(...sz) - Math.min(...sz) <= K.G_SPREAD && sd <= K.G_CV * mean;
    if (!regular) { out.push(sp); continue; }
    n++;
    for (const G of groups) {
      if (G.length < K.G_KEEP) continue;
      const a = G[0], b = G[G.length - 1], rate = (G.length - 1) / Math.max(0.05, b - a);
      out.push({ ...sp, t0: r3(a), t1: r3(b), count: G.length, rate: Math.round(rate * 100) / 100, times: G.map(r3), split: true });
    }
  }
  res.tremolo = out;
  return n;
}
