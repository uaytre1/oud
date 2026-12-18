// MAQAM_NAME (2026-12-18, Builder 3; the owner: "maqam all needs to be correct", "there is no wrong maqams"): the maqam
// named from the MEASURED pitch of the notes and from where the tune comes to rest, not from the written names alone.
// Why (measured on 24 cached readings of the video maker, pYIN beside each): the reader snaps every note to the scale it
// fitted, so a half-flat second step written as a plain one can never be told from the names (بياتي read as كرد or عجم),
// and notes shared by several maqams (عجم فا = كرد لا = نهاوند ري) are named after the wrong home. The field does it this
// way: a fine pitch-class distribution matched against scale templates (Gedik & Bozkurt 2010, template matching on pitch
// histograms; Chordia & Senturk: finer bins help), the tonic from where phrases and the piece end (the karar / qarar).
// 1. FIT: each family x tonic is scored by how far the measured pitches lie from its notes (quarter tones are their
//    own notes: بياتي's second step is 1.5 half steps, كرد's 1, نهاوند's 2), weighted by how long each note lasts.
// 2. HOME: each pitch class gets a home score: how long it is held, the phrase ends on it (a pause after it), the last
//    notes of the piece, and whether it is the lowest note held often (the qarar is usually low).
// 3. NAME: among the readings that fit nearly as well as the best (FIT_TOL), the one whose tonic has the best home score.
//    When another reading with a different name is close on both, it is named beside it ("or"), with the reason.
// Only the maqam's NAME changes: never a note, a key or the tuning (the key is KEY_WITNESS's).
// Pure, no DOM. notes: [{ t, midi, fine, opt }] in the reader's note frame (fine = measured pitch minus the tuning offset).
export const MAQAM_NAME = {
  ON: false,
  FIT_TOL: 0.012,     // a reading within this mean squared distance (half steps^2) of the best fit stays a candidate
  CAP: 0.6,           // a pitch further than this from every scale note counts as this far
  W_HELD: 1, W_END: 1, W_LAST: 1.2, W_LOW: 0.5,
  PAUSE: 0.45, HOLD: 2.2,   // a phrase end: a note followed by a pause of PAUSE s, or held HOLD times the usual note
  LAST_N: 3,          // the last notes of the piece vote, the very last most
  CLOSE: 0.25,        // a second name with another home is shown when its home score is within this of the first
  DECIDE: 8,          // a second name on the SAME home is shown unless this many notes clearly side with the first
  SIDE: 0.2,          // a note sides with a scale when it is within this of its note and 0.3 or more from the other's
};
// [family, its notes above the tonic in half steps]; Sikah left out (its tonic is a quarter tone: not in the reader's names)
export const FAMS = {
  Bayati: [0, 1.5, 3, 5, 7, 8, 10], Kurd: [0, 1, 3, 5, 7, 8, 10], Nahawand: [0, 2, 3, 5, 7, 8, 10, 11],
  Ajam: [0, 2, 4, 5, 7, 9, 11], Rast: [0, 2, 3.5, 5, 7, 9, 10, 10.5], Hijaz: [0, 1, 4, 5, 7, 8, 10],
  Saba: [0, 1.5, 3, 4, 7, 8, 10],
};
// a jins of the lower part, for the reason given in words
const JINS = { Bayati: 'بياتي', Kurd: 'كرد', Nahawand: 'نهاوند', Ajam: 'عجم', Rast: 'راست', Hijaz: 'حجاز', Saba: 'صبا' };
export const SOLFA = ['do', 'doS', 're', 'miB', 'mi', 'fa', 'faS', 'sol', 'laB', 'la', 'si', 'siN'];
const pcf = (x) => (((x % 12) + 12) % 12);
const near = (a, b) => { const d = Math.abs(pcf(a) - pcf(b)); return Math.min(d, 12 - d); };

function prep(notes) {
  const N = notes.filter((n) => !n.opt && Number.isFinite(n.midi)).sort((a, b) => a.t - b.t);
  return N.map((n, i) => ({ ...n, dur: Math.min(i + 1 < N.length ? N[i + 1].t - n.t : 1, 2),
    p: Number.isFinite(n.fine) && Math.abs(n.fine - n.midi) < 0.8 ? n.fine : n.midi }));
}
export function fitAll(N) {
  const out = [], W = N.reduce((a, n) => a + Math.min(n.dur, 1.5), 0) || 1;
  for (const fam of Object.keys(FAMS)) for (let tonic = 0; tonic < 12; tonic++) {
    let s = 0;
    for (const n of N) { const e = Math.min(...FAMS[fam].map((i) => near(n.p, tonic + i)), MAQAM_NAME.CAP); s += Math.min(n.dur, 1.5) * e * e; }
    out.push({ fam, tonic, cost: s / W });
  }
  return out.sort((a, b) => a.cost - b.cost);
}
export function homeScores(N) {
  const held = new Array(12).fill(0), ends = new Array(12).fill(0), last = new Array(12).fill(0), low = new Array(12).fill(0);
  const pc = (n) => (Math.abs(n.midi - Math.round(n.midi)) < 0.25 ? pcf(Math.round(n.midi)) : -1);   // a quarter tone is no home
  const durs = N.map((n) => n.dur).sort((a, b) => a - b), usual = durs[durs.length >> 1] || 0.3;
  N.forEach((n, i) => {
    const p = pc(n); if (p < 0) return;
    held[p] += Math.min(n.dur, 1.5);
    if (i + 1 < N.length && (n.dur >= MAQAM_NAME.PAUSE || n.dur >= MAQAM_NAME.HOLD * usual)) ends[p] += Math.min(n.dur, 2);
  });
  // the last notes, the very last most; a quarter-tone note keeps its share (it is no home) so the others are not inflated
  const tail = N.slice(-MAQAM_NAME.LAST_N); let lastW = 0;
  tail.forEach((n, k) => { const p = pc(n); lastW += k + 1; if (p >= 0) last[p] += k + 1; });
  // the lowest note held at least 3 % of the time
  const by = new Map(); let T = 0;
  for (const n of N) { const m = Math.round(n.midi); by.set(m, (by.get(m) || 0) + Math.min(n.dur, 1.5)); T += Math.min(n.dur, 1.5); }
  const lowM = Math.min(...[...by].filter(([, v]) => v >= 0.03 * T).map(([m]) => m));
  if (Number.isFinite(lowM)) low[pcf(lowM)] = 1;
  const sh = (a) => { const s = a.reduce((x, y) => x + y, 0); return s ? a.map((v) => v / s) : a; };
  const H = sh(held), E = sh(ends), L = last.map((v) => (lastW ? v / lastW : 0));
  const score = H.map((_, p) => MAQAM_NAME.W_HELD * H[p] + MAQAM_NAME.W_END * E[p] + MAQAM_NAME.W_LAST * L[p] + MAQAM_NAME.W_LOW * low[p]);
  let lastPc = -1; for (let i = N.length - 1; i >= 0 && lastPc < 0; i--) lastPc = pc(N[i]);
  score.lastPc = lastPc; score.endsOn = ends.map((_, p) => N.filter((n, i) => i + 1 < N.length && pc(n) === p && (n.dur >= MAQAM_NAME.PAUSE || n.dur >= MAQAM_NAME.HOLD * usual)).length);
  return score;
}
// how many notes clearly side with scale a, and with scale b (same tonic): near a note of one, far from every note of the other
function sides(N, a, b) {
  const da = (p, c) => Math.min(...FAMS[c.fam].map((i) => near(p, c.tonic + i)));
  let x = 0, y = 0;
  for (const n of N) { const ea = da(n.p, a), eb = da(n.p, b); if (ea <= MAQAM_NAME.SIDE && eb >= 0.3) x++; else if (eb <= MAQAM_NAME.SIDE && ea >= 0.3) y++; }
  return [x, y];
}
const label = (c) => `${c.fam} on ${SOLFA[c.tonic]}`;
// the measured second step above the tonic (median of the notes near it), for the reason in words
function secondStep(N, tonic) {
  const xs = N.map((n) => pcf(n.p - tonic)).filter((d) => d > 0.6 && d < 2.4).sort((a, b) => a - b);
  return xs.length >= 3 ? +xs[xs.length >> 1].toFixed(2) : null;
}
// the reading: { fam, tonic, label, sure, or, why, cands } or null when there are too few notes to tell
export function nameMaqam(notes) {
  const N = prep(notes); if (N.length < 12) return null;
  const fits = fitAll(N), best = fits[0].cost, home = homeScores(N);
  const cands = fits.filter((f) => f.cost <= best + MAQAM_NAME.FIT_TOL).map((f) => ({ ...f, home: home[f.tonic] }));
  cands.sort((a, b) => b.home - a.home || a.cost - b.cost);
  const win = cands[0];
  // the same home, another family (بياتي or كرد on ري): the notes that tell them apart decide; too few, and both are named
  const same = cands.filter((c) => c.tonic === win.tonic && c.fam !== win.fam).map((c) => ({ ...c, sides: sides(N, win, c) }));
  const weak = same.filter((c) => c.sides[0] < MAQAM_NAME.DECIDE || c.sides[1] >= c.sides[0]).sort((a, b) => a.cost - b.cost)[0];
  const far = cands.find((c) => c.tonic !== win.tonic);
  // a WHOLE piece comes to rest on its home: the last note is the home and at least two phrases end there. A part that
  // does not (a middle part, a clip cut short) is never named alone: the next home is named beside it.
  const rests = home.lastPc === win.tonic && home.endsOn[win.tonic] >= 2;
  const other = weak || (far && (win.home - far.home < MAQAM_NAME.CLOSE || !rests) ? far : null), close = !!other;
  const step = secondStep(N, win.tonic);
  const why = `rests on ${SOLFA[win.tonic]} (home ${win.home.toFixed(2)}${far ? `, next ${SOLFA[far.tonic]} ${far.home.toFixed(2)}` : ''}); `
    + `notes fit ${label(win)} (${win.cost.toFixed(3)}, best ${best.toFixed(3)})${step != null ? `; second step measured ${step} half steps` : ''}`;
  return {
    fam: win.fam, tonic: SOLFA[win.tonic], label: label(win), sure: !close, or: close ? { fam: other.fam, tonic: SOLFA[other.tonic], label: label(other) } : null,
    rests, why: why + (rests ? '' : '; the piece does not end on it with two phrase ends there: a part, so not sure') + (weak ? `; ${weak.sides[0]} notes side with ${win.fam}, ${weak.sides[1]} with ${weak.fam}: too few to be sure` : ''), jins: JINS[win.fam], step, cands: cands.slice(0, 5).map((c) => [label(c), +c.cost.toFixed(4), +c.home.toFixed(2)]),
  };
}
// The measured pitch of each written note, as the lab tool takes it from pYIN: the confidence-weighted median of the
// track 25-150 ms after the note's start (cut at the next note), minus the tuning offset.
export function fineFromTrack(res, track, appKeys) {
  const st = res.start || 0, off = res.offset || 0, { t, m, c } = track, out = [];
  const N = res.notes.filter((n) => appKeys[n[1]]);
  let j = 0;
  N.forEach((n, k) => {
    const a = st + n[0], nxt = k + 1 < N.length ? st + N[k + 1][0] : a + 1, hi = Math.max(a + 0.055, Math.min(nxt - 0.005, a + 0.15));
    while (j < t.length && t[j] < a + 0.025) j++;
    const s = []; for (let i = j; i < t.length && t[i] <= hi; i++) if (!Number.isNaN(m[i])) s.push([m[i], (c ? c[i] : 1) + 1e-3]);
    let fine = null;
    if (s.length >= 2) { s.sort((x, y) => x[0] - y[0]); const tot = s.reduce((z, q) => z + q[1], 0); let cw = 0; for (const q of s) { cw += q[1]; if (cw >= tot / 2) { fine = q[0] - off; break; } } }
    out.push({ t: a, midi: appKeys[n[1]].midi, fine, opt: n[3] === 'g' });
  });
  return out;
}
// The reader's hook (js/upload-analyze.js, behind MAQAM_NAME.ON): names the maqam on the finished notes. The reader's own
// name is kept in maqamName.reader; when the namer is sure its name is shown, else both are ("or").
export function applyMaqamName(res, track, appKeys) {
  const m = nameMaqam(fineFromTrack(res, track, appKeys)); res.maqamName = m && { ...m, reader: res.maqam };
  if (!m) return res;
  res.maqam = m.label; res.maqamFamily = m.fam; res.tonic = m.tonic;
  res.maqamOr = m.or ? { family: m.or.fam, tonic: m.or.tonic } : null;
  return res;
}
