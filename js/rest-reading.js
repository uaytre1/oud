// A name is a reading of a performance. It never changes the detected
// pitch, offset, time, instrument tuning or a built-in song.
const tonicNames = ['do', 'doS', 're', 'miB', 'mi', 'fa', 'faS', 'sol', 'laB', 'la', 'si', 'siN'];
const chroma = (n) => ((n % 12) + 12) % 12;
const degree = (n, home) => chroma(n - home);
const median = (a) => a.slice().sort((a, b) => a - b)[a.length >> 1];
const near = (a, b) => Math.min(chroma(a - b), chroma(b - a)) < 0.24;

export function restReading(r, keys) {
  const stated = { family: r.maqamFamily, tonic: r.tonic };
  const original = { ...stated, or: r.maqamOr || null };
  const tonic = tonicNames.indexOf(stated.tonic);
  const firm = r.notes
    .filter((n) => n[3] !== 'g' && Number.isFinite(keys[n[1]]?.midi))
    .map((n) => ({ t: n[0], key: n[1], m: keys[n[1]].midi }))
    .sort((a, b) => a.t - b.t);
  if (tonic < 0 || !firm.length) return { ...original, uncertain: true, reason: 'few' };
  const groups = [];
  for (const n of firm) {
    const prev = groups.at(-1);
    if (prev && Math.abs(n.m - prev.m) < 0.05 && n.t - prev.last < 0.36) {
      prev.last = n.t;
      prev.hits++;
    } else groups.push({ ...n, last: n.t, hits: 1 });
  }
  const gaps = firm
    .slice(1)
    .map((n, i) => n.t - firm[i].t)
    .filter((d) => d > 0.075 && d < 1.3);
  const pace = median(gaps) || 0.25;
  const restGap = Math.max(0.36, 1.7 * pace);
  const ends = groups.filter((g, i) => !groups[i + 1] || groups[i + 1].t - g.last >= restGap);
  const length = firm.at(-1).t - firm[0].t;
  const tooShort = groups.length < 5 || length < 5 || (length < 12 && ends.length < 3);
  const detail = { rests: ends.length, last: firm.at(-1).key };
  const last = groups.at(-1);
  // Natural Nahawand and its relative Ajam can use one set of notes.
  // When the line *resolves* on the relative minor, prefer that reading
  // only after an approach and repeated returns, and keep both choices.
  if (stated.family === 'Ajam' && groups.length >= 8) {
    const root = chroma(tonic - 3);
    const onRoot = (g) => near(g.m, root);
    const land = groups.filter(onRoot);
    const cover = [0, 2, 3, 5].every((semi) => groups.some((n) => near(degree(n.m, root), semi)));
    const descending = land.some((g) => {
      const at = groups.indexOf(g);
      return (
        at >= 2 &&
        near(degree(groups[at - 1].m, root), 2) &&
        near(degree(groups[at - 2].m, root), 3) &&
        g.t - groups[at - 2].t < 2.5
      );
    });
    const separate = land.filter((g, i) => i === 0 || g.t - land[i - 1].t > Math.max(0.5, pace * 2));
    const returnsByLeap = land.filter((g) => {
      const at = groups.indexOf(g);
      if (!at) return false;
      const from = groups[at - 1];
      return g.m < from.m && (near(from.m - g.m, 3) || near(from.m - g.m, 5));
    });
    // A phrase may also return by third or fourth. A single leap in the
    // middle is weak evidence. Require the same destination at the end.
    const repeatedArrival = returnsByLeap.length > 1 && returnsByLeap.at(-1) === last;
    const ending =
      onRoot(last) &&
      (last.hits >= 2 || ends.filter(onRoot).length >= 2 || descending || repeatedArrival);
    const alt = { family: 'Nahawand', tonic: tonicNames[root] };
    const compatible = !r.maqamOr || (r.maqamOr.family === alt.family && r.maqamOr.tonic === alt.tonic);
    if (compatible && cover && separate.length >= 2 && (descending || repeatedArrival)) {
      if (ending) return { ...alt, or: stated, uncertain: true, reason: 'relative', ...detail };
      if (!near(last.m, tonic))
        return { ...stated, or: alt, uncertain: true, reason: 'shared', ...detail };
    }
  }
  const nested = !!r.maqamOr;
  const returns = groups.filter((n) => near(n.m, tonic));
  const established =
    returns.length >= 2 && (near(last.m, tonic) || ends.filter((g) => near(g.m, tonic)).length >= 2);
  // fewNotes (js/upload-analyze.js): five different notes or fewer fit several maqams
  const reason = r.fewNotes ? 'few' : nested ? 'shared' : tooShort ? 'short' : !established ? 'open' : 'home';
  return { ...original, uncertain: reason !== 'home', reason, ...detail };
}

// A second local reading for a specific, ambiguous pair of ajnas. This
// records two places worth hearing. It does not decide a regional tuning
// standard, transpose a performance, or edit detected events.
const rootOf = (x) => tonicNames.indexOf(x);
export function twoRegions(reading, rows, measure) {
  if (reading.maqamFamily !== 'Bayati' || !Array.isArray(reading.fits) || rows.length < 16) return null;
  const home = rootOf(reading.tonic);
  if (home < 0) return null;
  const upper = chroma(home + 5);
  if (
    reading.maqamOr &&
    (reading.maqamOr.family !== 'Nahawand' || reading.maqamOr.tonic !== tonicNames[upper])
  )
    return null;
  const seed = reading.fits.find(([name]) => name.startsWith('Bayati on '));
  if (!seed) return null;
  const ref = rootOf(seed[0].slice('Bayati on '.length));
  if (ref < 0) return null;
  const alt = reading.fits.find(([name]) => name === 'NahawandNat on ' + tonicNames[chroma(ref + 5)]);
  if (!alt || !(Number.isFinite(alt[1]) && Number.isFinite(seed[1]) && alt[1] <= seed[1] * 1.15))
    return null;
  const groups = [];
  for (const [i, n] of rows.entries()) {
    const m = Math.floor(n.m + 0.05),
      g = groups.at(-1);
    if (g && g.m === m && n.t - g.end < 0.39) {
      g.end = n.t;
      g.items.push(i);
    } else groups.push({ m, t: n.t, end: n.t, items: [i] });
  }
  // Hear the higher fourth as an arrival, not just part of an ascending
  // exercise. Require the five-note descent more than once.
  const landings = [];
  for (let i = 4; i < groups.length; i++) {
    const run = groups.slice(i - 4, i + 1),
      g = run[4];
    if (chroma(g.m) !== upper || g.t - run[0].t > 3.6) continue;
    if (!run.every((x, j) => x.m - g.m === [7, 5, 3, 2, 0][j])) continue;
    if (g.items.length >= 2 || !groups[i + 1] || groups[i + 1].t - g.t >= 0.25) landings.push(g);
  }
  if (landings.length < 2) return null;
  let budget = 72;
  const cache = new Map();
  const cents = (i) => {
    if (!cache.has(i)) {
      if (budget-- <= 0) return null;
      cache.set(i, measure(i));
    }
    return cache.get(i);
  };
  const pairs = [];
  for (let gi = 1; gi < groups.length - 1; gi++) {
    const target = groups[gi],
      root = target.m - 1;
    if (chroma(root) !== home) continue;
    const prev = groups[gi - 1],
      next = groups[gi + 1];
    if (next.m !== root || next.t - target.end > 0.7) continue;
    const low = prev.m === root + 3 && target.t - prev.end < 0.75;
    const highs = landings.filter((g) => g.m === root - 7 && target.t < g.t && g.t - target.end < 8);
    if (!low && !highs.length) continue;
    const neighbours = [];
    for (let j = Math.max(0, gi - 5); j <= Math.min(groups.length - 1, gi + 4); j++) {
      const g = groups[j];
      if (g.m !== root || Math.min(Math.abs(g.t - target.t), Math.abs(g.end - target.end)) > 1.4)
        continue;
      for (const ix of g.items) {
        if (Math.abs(rows[ix].t - target.t) > 1.4) continue;
        const c = cents(ix);
        if (Number.isFinite(c) && Math.abs(c) < 40) neighbours.push(c);
      }
    }
    if (!neighbours.length) continue;
    const pitches = target.items.map(cents).filter(Number.isFinite);
    if (!pitches.length) continue;
    const interval = Math.round(100 + median(pitches) - median(neighbours));
    pairs.push({ root, t: target.t, at: next.t, interval, high: highs.length > 0, low });
  }
  for (const first of landings) {
    const highRoot = first.m + 7;
    const high = pairs.filter((g) => g.high && g.root === highRoot);
    const low = pairs.filter((g) => g.low && g.root === highRoot - 12);
    if (high.length < 2 || low.length < 2) continue;
    const narrower = high.filter((g) => g.interval >= 70 && g.interval <= 114);
    const wider = low.filter((g) => g.interval >= 121 && g.interval <= 165);
    if (narrower.length < Math.max(2, 0.7 * high.length) || wider.length < Math.max(2, 0.7 * low.length))
      continue;
    if (median(wider.map((x) => x.interval)) - median(narrower.map((x) => x.interval)) < 24) continue;
    if (!narrower.some((g) => g.t < first.t) || wider[0].at <= first.t + 0.5) continue;
    const next = landings.find((g) => g.m === first.m && g.t > wider[0].at + 0.5);
    if (
      !next ||
      !wider.some((g) => g.at > next.t + 0.5) ||
      !narrower.some((g) => g.t > wider[0].at && g.t < next.t)
    )
      continue;
    const small = (g) => ({ t: g.t, interval: g.interval });
    return {
      upper: { family: 'Nahawand', tonic: tonicNames[upper] },
      lower: { family: 'Bayati', tonic: tonicNames[home] },
      first: first.t,
      answer: wider[0].at,
      reprise: next.t,
      high: narrower.map(small),
      low: wider.map(small),
    };
  }
  return null;
}
