// Room reflections arrive after the same delay on different courses.
// Search locally around recurring written gaps, then check the sample
// alignment of transients. A regular rhythm alone must never count.
const sr = 22050,
  rd = Math.round;
const median = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1];
function compare(y, i, d, left, right, step = 1) {
  let xx = 0,
    yy = 0,
    xy = 0;
  const base = Math.floor(d),
    f = d - base;
  for (let a = i + left; a < i + right; a += step) {
    const b = a + base;
    const x = y[a] - 2 * y[a - 1] + y[a - 2],
      z = (1 - f) * (y[b] - 2 * y[b - 1] + y[b - 2]) + f * (y[b + 1] - 2 * y[b] + y[b - 1]);
    xx += x * x;
    yy += z * z;
    xy += x * z;
  }
  if (!(xx > 1e-8 && yy > 1e-9)) return { corr: 0, ratio: 0, relative: 0 };
  return { corr: xy / Math.sqrt(xx * yy), ratio: xy / xx, relative: Math.sqrt(yy / xx) };
}
export function reflections(r, y) {
  if (
    !y ||
    !Array.isArray(r?.notes) ||
    r.notes.length < 10 ||
    r.notes.length > 12000 ||
    !Number.isFinite(r.start ?? 0) ||
    r.start < 0
  )
    return [];
  const notes = r.notes,
    pairs = [],
    spans = Array.isArray(r.tremolo) ? r.tremolo.filter((v) => v?.way) : [],
    start = r.start || 0;
  if (spans.length > 240) return [];
  let last = null;
  for (let j = 0; j < notes.length; j++) {
    const n = notes[j];
    if (!Array.isArray(n) || !Number.isFinite(n[0])) return [];
    if (n[3] === 'g') continue;
    const a = last;
    last = n;
    if (!a || n[1] !== a[1] || n[3] !== 'r' || n[4] || a[4] || a[2] !== n[2]) continue;
    const gap = rd(sr * (n[0] - a[0])),
      i = rd(sr * (start + a[0]));
    if (gap < 0.075 * sr || gap > 0.395 * sr || i < 1000 || i + gap + 2000 >= y.length) continue;
    if (spans.some((v) => a[0] <= v.t1 + 0.035 && n[0] >= v.t0 - 0.035)) continue;
    pairs.push({ j, key: n[1], gap, i });
  }
  if (pairs.length < 4) return [];
  const data =
    pairs.length > 120
      ? Array.from({ length: 120 }, (_, i) => pairs[Math.floor((i * pairs.length) / 120)])
      : pairs;
  const bins = data
    .map((x) => data.filter((z) => Math.abs(z.gap - x.gap) < sr * 0.012))
    .sort((a, b) => b.length - a.length);
  const group = bins.find((g) => g.length >= 4 && new Set(g.map((p) => p.key)).size >= 3);
  if (!group) return [];
  const gap = median(group.map((q) => q.gap));
  const seed =
    group.length > 10
      ? Array.from({ length: 10 }, (_, j) => group[Math.floor((j * group.length) / 10)])
      : group;
  let best = -1,
    lag;
  for (let d = gap - rd(0.014 * sr); d <= gap + rd(0.014 * sr); d++) {
    let sum = 0;
    for (const q of seed) sum += compare(y, q.i, d, -220, 838, 5).corr;
    if (sum > best) {
      best = sum;
      lag = d;
    }
  }
  const nominal = lag;
  for (const delta of [-0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75]) {
    let value = 0;
    for (const q of seed) value += compare(y, q.i, nominal + delta, -220, 838, 5).corr;
    if (value > best) {
      best = value;
      lag = nominal + delta;
    }
  }
  const side = [];
  for (const q of seed) {
    const z = compare(y, q.i, lag, -940, -320);
    const z2 = compare(y, q.i, lag, 1020, 1590);
    side.push(z, z2);
  }
  const coherent = side.filter((z) => z.corr > 0.22 && z.ratio > 0.08 && z.ratio < 0.86).length;
  const info = pairs
    .slice(0, 768)
    .filter((q) => Math.abs(q.gap - lag) < 0.015 * sr)
    .map((q) => {
      const broad = compare(y, q.i, lag, -230, 960);
      const early = compare(y, q.i, lag, -200, 330);
      const late = compare(y, q.i, lag, 330, 940);
      const off = [-21, -7, -3, 3, 7, 21].map((h) => compare(y, q.i, lag + h, -230, 960, 2).corr);
      return {
        ...q,
        ...broad,
        early: early.corr,
        late: late.corr,
        contrast: broad.corr - Math.max(...off),
      };
    });
  const strong = info.filter(
    (z) => z.corr >= 0.51 && z.ratio > 0.08 && z.ratio < 0.72 && z.relative < 0.87 && z.contrast > 0.07,
  );
  const gain = median(strong.map((z) => z.ratio)),
    dev = median(strong.map((z) => Math.abs(z.ratio - gain)));
  // An isolated sample can be identical from its attack onwards.
  // A reflection also carries the preceding sound through the same delay.
  const pre = side.filter(
    (z, i) => i % 2 === 0 && z.corr > 0.1 && z.ratio > 0.06 && z.ratio < 0.84,
  ).length;
  if (pre < 2) return [];
  if (
    best / seed.length < 0.39 ||
    strong.length < 4 ||
    new Set(strong.map((z) => z.key)).size < 3 ||
    coherent < Math.max(3, seed.length * 0.42) ||
    dev > 0.29 * gain
  )
    return [];
  const positions = new Set(strong.map((z) => z.j));
  return strong
    .filter(
      (z) =>
        z.early > 0.35 &&
        z.late > 0.16 &&
        Math.abs(z.ratio - gain) < 0.46 * gain &&
        !positions.has(z.j - 1),
    )
    .map((z) => ({
      index: z.j,
      key: z.key,
      t: notes[z.j][0],
      reason: 'reflection',
      delay: rd((1000 * lag) / sr),
      match: rd(100 * z.corr),
    }));
}
