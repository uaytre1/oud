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
      onRoot(last) && (last.hits >= 2 || ends.filter(onRoot).length >= 2 || descending || repeatedArrival);
    const alt = { family: 'Nahawand', tonic: tonicNames[root] };
    const compatible = !r.maqamOr || (r.maqamOr.family === alt.family && r.maqamOr.tonic === alt.tonic);
    if (compatible && cover && separate.length >= 2 && (descending || repeatedArrival)) {
      if (ending) return { ...alt, or: stated, uncertain: true, reason: 'relative', ...detail };
      if (!near(last.m, tonic)) return { ...stated, or: alt, uncertain: true, reason: 'shared', ...detail };
    }
  }
  const nested = !!r.maqamOr;
  const returns = groups.filter((n) => near(n.m, tonic));
  const established =
    returns.length >= 2 && (near(last.m, tonic) || ends.filter((g) => near(g.m, tonic)).length >= 2);
  const reason = nested ? 'shared' : tooShort ? 'short' : !established ? 'open' : 'home';
  return { ...original, uncertain: reason !== 'home', reason, ...detail };
}
