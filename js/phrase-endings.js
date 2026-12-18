// A return is an approach plus an arrival. Repeated strokes on one
// course are a single destination. A line number is only a page break.
const names = ['do', 'doS', 're', 'miB', 'mi', 'fa', 'faS', 'sol', 'laB', 'la', 'si', 'siN'];
const mod = (m) => ((m % 12) + 12) % 12;
const distance = (a, b) => Math.abs(mod(a - b + 6) - 6);
const middle = (xs) => xs.slice().sort((a, b) => a - b)[xs.length >> 1] ?? 0.24;
const round = (n) => Math.round(n * 1000) / 1000;
const exact = (n, d) => Math.abs(n - d) < 0.075;

// Written intervals only. Never assign a pitch from a maqam. In particular,
// a short lower jins cannot settle which upper jins the player will use.
const lower = {
  Ajam: [[2], [4]],
  Nahawand: [[2], [3]],
  Kurd: [[1], [3]],
  Bayati: [[1.3, 1.5], [3]],
  Rast: [[2], [3.3, 3.5]],
  Hijaz: [[1], [4]],
  Saba: [[1.3, 1.5], [3]],
};

export function phraseTones(reading, keys) {
  const notes = (reading?.notes || [])
    .map(([t, key, , flag], i) => ({ i, t, key, flag, m: keys[key]?.midi }))
    .filter((z) => Number.isFinite(z.m) && Number.isFinite(z.t) && z.t >= 0 && z.flag !== 'g')
    .sort((a, b) => a.t - b.t || a.i - b.i);
  const gaps = notes
    .slice(1)
    .map((n, i) => n.t - notes[i].t)
    .filter((n) => n > 0.085 && n < 1.25);
  const pace = middle(gaps),
    tones = [];
  const fuse = Math.min(0.86, Math.max(0.39, 1.36 * pace));
  for (const n of notes) {
    const g = tones.at(-1);
    if (g && n.t - g.last < 0.016) {
      if (!exact(n.m - g.m, 0)) g.mixed = true;
      continue;
    }
    if (g && exact(n.m - g.m, 0) && n.t - g.last < fuse) {
      g.last = n.t;
      g.hits++;
    } else tones.push({ ...n, last: n.t, hits: 1 });
  }
  for (let i = 0; i < tones.length; i++) {
    const g = tones[i],
      next = tones[i + 1];
    g.gap = (next?.t ?? g.last + pace) - g.last;
    g.held = g.gap + g.last - g.t;
    g.stays = g.hits > 1 || !next || g.held >= 1.38 * pace;
    g.pause = !next || g.gap >= Math.max(0.38, 1.68 * pace);
  }
  return { tones, pace };
}

function approaches(groups, root, family) {
  const { tones, pace } = groups,
    out = [],
    scale = lower[family];
  if (!scale || root < 0) return out;
  const maxGap = Math.min(1.5, Math.max(0.55, 2.35 * pace));
  const is = (m, step) => scale[step - 2].some((d) => exact(m, d));
  for (let i = 2; i < tones.length; i++) {
    const a = tones[i - 2],
      b = tones[i - 1],
      z = tones[i];
    if (
      distance(z.m, root) > 0.08 ||
      a.mixed ||
      b.mixed ||
      z.mixed ||
      a.gap > maxGap ||
      b.gap > maxGap ||
      Math.min(a.gap, b.gap) < 0.075
    )
      continue;
    const u = a.m - z.m,
      v = b.m - z.m;
    const descent = is(u, 3) && is(v, 2);
    const turn = is(u, 2) && is(v, 3);
    if (!descent && !turn) continue;
    const start = tones[i - 3],
      d = (start?.m ?? -100) - z.m;
    const broad =
      !!start &&
      !start.mixed &&
      start.gap >= 0.075 &&
      start.gap <= maxGap &&
      (descent ? exact(d, 5) || exact(d, 7) : exact(d, 0));
    if (!z.stays && !broad) continue;
    out.push({
      index: i,
      t: z.t,
      key: z.key,
      from: a.t,
      kind: descent ? 'descent' : 'turn',
      held: z.stays,
      broad,
      final: i === tones.length - 1,
      count: z.hits,
      until: tones[i + 1]?.t ?? z.last + 0.52,
    });
  }
  return out;
}
function independent(list, pace) {
  const selected = [];
  for (const a of list) {
    if (
      !selected.length ||
      (a.from > selected.at(-1).t && a.t - selected.at(-1).t >= Math.max(0.58, 2.5 * pace))
    )
      selected.push(a);
  }
  return selected;
}
// Include the lead-in. Leave a guard before the following pluck so a
// slow video seek or a delayed animation frame does not teach its pitch.
function pack(a, notes) {
  let next = a.until;
  for (const [t, key] of notes) if (t > a.t + 0.014 && key !== a.key && t < next) next = t;
  const tail = Math.min(0.48, next - a.t - 0.055);
  if (tail < 0.17) return null;
  return {
    t: round(a.t),
    key: a.key,
    kind: a.kind,
    tail: round(tail),
    lead: round(Math.min(2.25, Math.max(1.12, a.t - a.from + 0.19))),
  };
}

// Ajam and its relative natural Nahawand can share the same pitch set.
// Resolve only the order of the two suggestions. Require repeated movement
// *into* the relative resting note, with a different route on a later visit.
// Leave an explicit second choice, even when the endpoint is persuasive.
export function readEndings(reading, keys, initial) {
  if (!initial?.family || !reading?.notes?.length) return { mode: initial, cues: [] };
  const start = names.indexOf(initial.tonic);
  if (start < 0 || !Object.hasOwn(lower, initial.family)) return { mode: initial, cues: [] };
  const g = phraseTones(reading, keys),
    { tones, pace } = g;
  let mode = initial;
  let home = independent(approaches(g, start, initial.family), pace);
  if (tones.length >= 10 && tones.at(-1).t - tones[0].t >= 5 && initial.family === 'Ajam') {
    const other = mod(start - 3),
      last = tones.at(-1);
    const compatible =
      !initial.or || (initial.or.family === 'Nahawand' && initial.or.tonic === names[other]);
    const alt = independent(approaches(g, other, 'Nahawand'), pace);
    const cadence = alt.some((z) => z.broad && z.kind === 'descent');
    const turn = alt.some((z) => z.broad && z.kind === 'turn');
    const returns = tones.filter(
      (q, i) =>
        i &&
        distance(q.m, other) < 0.08 &&
        exact(tones[i - 1].m - q.m, 3) &&
        tones[i - 1].gap < Math.max(0.5, 2 * pace) &&
        tones[i - 1].gap >= 0.08 &&
        !q.mixed,
    );
    const repeatedEnd = last.hits >= 2 && distance(last.m, other) < 0.08;
    const prev = tones.at(-2);
    const lands =
      repeatedEnd &&
      prev.gap <= Math.max(0.5, 2 * pace) &&
      exact(prev.m - last.m, 2) &&
      !last.mixed &&
      !prev.mixed;
    // Count different ways into a destination. A repeated accented turn
    // alone must not outweigh a later descent that settles elsewhere.
    const broad = (list) => list.filter((z) => z.broad);
    const recent = alt.at(-1)?.t > (home.at(-1)?.t ?? -1);
    const winner =
      recent && broad(alt).length >= broad(home).length && alt.filter((z) => z.held).length >= 2;
    const ending =
      distance(last.m, start) > 0.2 &&
      (distance(last.m, other) < 0.08 ||
        distance(last.m, other + 7) < 0.08 ||
        distance(last.m, other - 2) < 0.08);
    const breadth = [0, 2, 3, 5, 7].every((k) => tones.some((t) => distance(t.m, other + k) < 0.08));
    const support =
      (winner && cadence && turn && alt.length >= 3 && alt.at(-1).t - alt[0].t >= 4 * pace) ||
      (lands && returns.length >= 2 && returns.at(-1).t - returns[0].t >= 3 * pace);
    if (compatible && breadth && ending && support) {
      mode = {
        ...initial,
        family: 'Nahawand',
        tonic: names[other],
        or: { family: initial.family, tonic: initial.tonic },
        reason: 'relative',
        uncertain: true,
      };
      home = alt;
    }
  }
  mode = qualify(mode, g, start, home);
  if (mode.family === 'Bayati' && !mode.or) {
    const contrast = answeringPhrase(g, start, home, reading.notes);
    if (contrast) return { mode: { ...mode, reason: 'answer', uncertain: true }, cues: contrast };
  }
  // The two times shown to the player must be different, audible visits.
  // Omit a second cue when it would simply replay the first one.
  const first = home.find((a) => pack(a, reading.notes));
  const lastCue = home
    .slice()
    .reverse()
    .find((a) => pack(a, reading.notes));
  const a = first && pack(first, reading.notes),
    b = lastCue && pack(lastCue, reading.notes);
  const cues = a && b && b.t - a.t >= Math.max(1.65, 5 * pace, b.lead + a.tail) ? [a, b] : [];
  return { mode, cues };
}

// With only the first three degrees, Bayati and Saba can share the same
// fragment. Look for the fourth against that tonic, never against a global
// sample tuning. A second region may have a different fourth of its own.
function qualify(mode, group, root, visits) {
  if (mode.uncertain || mode.or || mode.reason !== 'home') return mode;
  const { tones } = group;
  const firm = tones.filter((g) => !g.mixed && (g.held >= 0.1 || g.hits >= 2));
  const count = (d) => firm.filter((q) => distance(q.m, root + d) < 0.08).length;
  const degree = (j) => lower[mode.family][j].some((d) => count(d) > 0);
  const possible = (reason) => ({ ...mode, uncertain: true, reason });
  if (!degree(0) || !degree(1)) return possible('fragment');
  if (mode.family === 'Bayati' || mode.family === 'Saba') {
    const expected = mode.family === 'Bayati' ? 5 : 4;
    const other = 9 - expected;
    if (!count(expected) || count(other) > count(expected)) return possible('fourth');
  }
  // Re-picking or holding the root does not alone establish a cadence.
  if (
    !visits.length &&
    !firm.some(
      (g, i) =>
        i &&
        distance(g.m, root) < 0.08 &&
        g.pause &&
        firm[i - 1].m - g.m > 0.9 &&
        firm[i - 1].m - g.m <= 5.1 &&
        firm[i - 1].gap <= 0.8,
    )
  )
    return possible('open');
  return mode;
}

// Bayati can visit a Nahawand jins on degree four. Two independent visits
// with a lower answer between them warrant a listening comparison. Only a
// separately measured interval check may promote a second mode to the list.
function answeringPhrase(group, root, visits, notes) {
  const ends = independent(approaches(group, mod(root + 5), 'Nahawand'), group.pace).filter(
    (p) => p.held,
  );
  // Require the actual descent both before and after the answer. A
  // turn may stand in for playback if a grace note clips the first one.
  const descents = ends.filter((p) => p.kind === 'descent');
  if (descents.length < 2 || !descents.some((p) => p.broad)) return null;
  const lowerEnds = visits.filter((z) => z.kind === 'descent' && z.held);
  const last = descents.at(-1);
  for (const a of ends) {
    if (a.t < descents[0].t || a.from < descents[0].from) continue;
    if (a === last || last.from <= a.t + 4 * group.pace) continue;
    const first = pack(a, notes);
    if (!first) continue;
    const answer = lowerEnds.find(
      (z) =>
        z.from > a.t + first.tail &&
        z.t + Math.max(0.45, 2 * group.pace) < last.from &&
        z.t - a.t > 2.3 &&
        exact(group.tones[a.index].m - group.tones[z.index].m, 5),
    );
    if (!answer) continue;
    const second = pack(answer, notes);
    if (second && a.t + first.tail < answer.t - second.lead) return [first, second];
  }
  return null;
}
