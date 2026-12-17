// MAQAM_HOME (2026-12-18, owner: "the maqam detection needs to be so much better. It's so weak right now."): name the
// maqam the way a player does, from where the tune comes to rest, not from which notes are used most.
// 1. THE HOME NOTE (القرار): every phrase end (a note followed by a pause of PAUSE s or more, or held HOLD times the
//    usual note length) votes for its note, weighted by how long it is held; the last note of the piece votes LAST times.
// 2. THE LOWER GROUP (جنس) from the home note: the measured second, third and fourth steps above it name the family
//    (1 then 3 كرد, 1.5 then 3 then 5 بياتي, 1.5 then 3 then 4 صبا, 2 then 3 نهاوند, 2 then 3.5 راست, 2 then 4 عجم,
//    1 then 4 حجاز). The upper group, from the fourth or fifth above, is reported apart.
// 3. HOW SURE: only a piece whose last note is the home note, with at least two phrase ends on it, gets a full maqam
//    name ("whole"); otherwise "part": the group it shows, never a full name.
// Pure, no DOM: notes are [{ t, midi, opt }] in the app's note frame (after the tuning offset). Nothing else is changed.
export const MAQAM_HOME = { ON: false, PAUSE: 0.45, HOLD: 2.2, LAST: 3, CAP: 2.0, TOL: 0.3 };
const FAMS = [   // [name, steps above the home note]: the lower group (jins) of each family
  ['Saba', [1.5, 3, 4]], ['Bayati', [1.5, 3, 5]], ['Kurd', [1, 3, 5]], ['Hijaz', [1, 4, 5]],
  ['Nahawand', [2, 3, 5]], ['Rast', [2, 3.5, 5]], ['Ajam', [2, 4, 5]], ['Sikah', [1.5, 3.5]],
];
const pc = (m) => (((m % 12) + 12) % 12);
const q = (m) => Math.round(m * 2) / 2;   // to the nearest quarter tone: the app's names
export function homeNote(notes) {
  const N = notes.filter((n) => !n.opt && Number.isFinite(n.midi)).sort((a, b) => a.t - b.t);
  if (N.length < 4) return null;
  const gaps = N.slice(1).map((n, i) => n.t - N[i].t), usual = [...gaps].sort((a, b) => a - b)[gaps.length >> 1] || 0.3;
  const vote = new Map(), ends = new Map();
  N.forEach((n, i) => {
    const held = i + 1 < N.length ? N[i + 1].t - n.t : MAQAM_HOME.CAP;
    const last = i === N.length - 1, end = last || held >= MAQAM_HOME.PAUSE || held >= MAQAM_HOME.HOLD * usual;
    if (!end) return;
    const k = pc(q(n.midi)), w = Math.min(held, MAQAM_HOME.CAP) * (last ? MAQAM_HOME.LAST : 1);
    vote.set(k, (vote.get(k) || 0) + w); ends.set(k, (ends.get(k) || 0) + 1);
  });
  const best = [...vote.entries()].sort((a, b) => b[1] - a[1])[0]; if (!best) return null;
  const total = [...vote.values()].reduce((a, b) => a + b, 0), home = best[0];
  const lastPc = pc(q(N[N.length - 1].midi));
  // the home note's lowest place in the piece: the group is measured up from there
  const low = Math.min(...N.filter((n) => pc(q(n.midi)) === home).map((n) => q(n.midi)));
  return { home, low, share: best[1] / total, ends: ends.get(home) || 0, lastIsHome: lastPc === home };
}
export function lowerGroup(notes, low) {
  const used = new Map();
  for (const n of notes) if (!n.opt && Number.isFinite(n.midi)) { const d = q(n.midi) - low; if (d > 0.4 && d < 5.6) used.set(d, (used.get(d) || 0) + 1); }
  const steps = [...used.keys()].sort((a, b) => a - b), fit = [];
  for (const [fam, want] of FAMS) {
    // every step of the family must be used (within TOL), and no used step may sit between them unexplained
    const hit = want.map((s) => steps.find((d) => Math.abs(d - s) <= MAQAM_HOME.TOL));
    if (hit.some((h) => h == null)) continue;
    const stray = steps.filter((d) => d < want[want.length - 1] + MAQAM_HOME.TOL && !want.some((s) => Math.abs(d - s) <= MAQAM_HOME.TOL));
    fit.push({ fam, steps: want, stray: stray.length, uses: hit.reduce((a, d) => a + used.get(d), 0) });
  }
  fit.sort((a, b) => a.stray - b.stray || b.steps.length - a.steps.length || b.uses - a.uses);
  return { steps, fam: fit[0]?.fam || null, alt: fit[1] && fit[1].stray === fit[0].stray ? fit[1].fam : null };
}
const TONIC = ['do', 'do#', 're', 'mi♭', 'mi', 'fa', 'fa#', 'sol', 'la♭', 'la', 'si♭', 'si'];
export const tonicName = (p) => (Number.isInteger(p) ? TONIC[p] : TONIC[Math.floor(p)] + '+');   // a quarter-tone home: rare
// the reading: { label, fam, tonic, sure: 'whole' | 'part', home, steps } or null when it cannot be read
export function readMaqam(notes) {
  const h = homeNote(notes); if (!h) return null;
  const g = lowerGroup(notes, h.low), tonic = tonicName(h.home);
  const whole = h.lastIsHome && h.ends >= 2 && !!g.fam;
  return {
    fam: g.fam, alt: g.alt, tonic, sure: whole ? 'whole' : 'part', home: h.home, share: +h.share.toFixed(2), ends: h.ends, steps: g.steps,
    label: g.fam ? (whole ? `${g.fam} on ${tonic}` : `part: ${g.fam} group on ${tonic}`) : `part: rests on ${tonic}`,
  };
}
