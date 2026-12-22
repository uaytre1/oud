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
// ON since 2026-12-18 (build 910): Builder 3's lab and the judge's run on the video maker's real readings with measured pitch
// (fix/maqam 29942fc): real recordings named right 9 of 16 by the reader, 12 of 16 with the namer; maqam family on the hard
// card 4 -> 9 of 11; sure and wrong 1 (a recording whose truth is doubtful); 24 made recordings of the open exam's dev half:
// no right name lost. The notes are never changed: OFF against ON, every note, level and tuning value identical.
export const MAQAM_NAME = {
  ON: true,
  FIT_TOL: 0.012,     // a reading within this mean squared distance (half steps^2) of the best fit stays a candidate
  CAP: 0.6,           // a pitch further than this from every scale note counts as this far
  W_HELD: 1, W_END: 1, W_LAST: 1.2, W_LOW: 0.5,
  PAUSE: 0.45, HOLD: 2.2,   // a phrase end: a note followed by a pause of PAUSE s, or held HOLD times the usual note
  LAST_N: 3,          // the last notes of the piece vote, the very last most
  CLOSE: 0.25,        // a second name with another home is shown when its home score is within this of the first
  DECIDE: 8,          // a second name on the SAME home is shown unless this many notes clearly side with the first
  SIDE: 0.2,          // a note sides with a scale when it is within this of its note and 0.3 or more from the other's
  MARGIN: 0.5,        // the reader's own name stays first unless another home beats its home by this much (from the tune
                      // set: the one needed move, محتار 3 عجم فا -> كرد لا, won by 0.73)
};
// [family, its notes above the tonic in half steps]: exactly the reader's own scales (js/upload-analyze.js FAMILIES),
// Sikah left out (its tonic is a quarter tone: not in the reader's names). Fixed 2026-12-18 after the judge's run: a Rast
// with both sib and si½b, and a Nahawand with both 7ths, made Rast on do the same notes as Bayati on re and Nahawand a
// superset that always fits best; the clean حب من تحب part was then named Rast on do. One scale per name, as the reader.
export const FAMS = {
  Bayati: [0, 1.5, 3, 5, 7, 8, 10], Kurd: [0, 1, 3, 5, 7, 8, 10], Nahawand: [0, 2, 3, 5, 7, 8, 11], NahawandNat: [0, 2, 3, 5, 7, 8, 10],
  Ajam: [0, 2, 4, 5, 7, 9, 11], Rast: [0, 2, 3.5, 5, 7, 9, 10.5], Hijaz: [0, 1, 4, 5, 7, 8, 10],
  Saba: [0, 1.5, 3, 4, 7, 8, 10],
};
export const FAM_LABEL = (f) => (f === 'NahawandNat' ? 'Nahawand' : f);
// a jins of the lower part, for the reason given in words
const JINS = { Bayati: 'بياتي', Kurd: 'كرد', Nahawand: 'نهاوند', NahawandNat: 'نهاوند', Ajam: 'عجم', Rast: 'راست', Hijaz: 'حجاز', Saba: 'صبا' };
export const SOLFA = ['do', 'doS', 're', 'miB', 'mi', 'fa', 'faS', 'sol', 'laB', 'la', 'si', 'siN'];
const pcf = (x) => (((x % 12) + 12) % 12);
const near = (a, b) => { const d = Math.abs(pcf(a) - pcf(b)); return Math.min(d, 12 - d); };

function prep(notes) {
  const N = notes.filter((n) => !n.opt && Number.isFinite(n.midi)).sort((a, b) => a.t - b.t);
  const M = N.map((n, i) => ({ ...n, dur: Math.min(i + 1 < N.length ? N[i + 1].t - n.t : 1, 2),
    p: Number.isFinite(n.fine) && Math.abs(n.fine - n.midi) < 0.8 ? n.fine : n.midi }));
  M.forEach((n, i) => { n.dir = i ? Math.sign(Math.round(2 * (n.p - M[i - 1].p))) : 0; });   // -1 coming down, +1 going up
  return M;
}
// MAQAM_DIR (2026-12-18, Builder 8b; the owner's video of the eight: Rast "في الهبوط سي بيمول", Nahawand rises with si
// natural and falls with si flat): the 7th of these two families depends on the melody's DIRECTION. A note reached from
// above is scored against the falling 7th, any other against the rising one: not a superset scale (a rising si flat still
// costs), so it cannot always fit best (the reason both 7ths in one scale were rejected on 2026-12-18).
export const MAQAM_DIR = { ON: false };
// [rising 7ths, falling 7ths]: coming down either 7th is allowed (the falling si flat is usual, not required; the app's own
// Nahawand exercise falls with si natural), going up only the rising one
const DIR7 = { Rast: [[10.5], [10, 10.5]], Nahawand: [[11], [10, 11]] };
const scaleFor = (fam, n) => (MAQAM_DIR.ON && DIR7[fam] ? [...FAMS[fam].slice(0, 6), ...DIR7[fam][n.dir < 0 ? 1 : 0]] : FAMS[fam] || QFAMS[fam]);
// MAQAM_SIKAH (2026-12-18, Builder 8b; the owner's video: السيكاه and سيكاه الهزام rest on مي half-flat): two families
// whose home is a half-flat note. Sikah has exactly Rast's notes (Rast on do = Sikah on mi half-flat), so only where the
// tune rests can tell them, and that is not measured on any real recording yet: a Sikah or Huzam name is NEVER sure, and
// a Rast name is not sure when the half-flat third above its home is a home nearly as strong (CLOSE x Rast's home): then
// both are named. Homes are counted on quarter-tone bins while it is on.
export const MAQAM_SIKAH = { ON: false, CLOSE: 0.5 };
export const QFAMS = { Sikah: [0, 1.5, 3.5, 5.5, 7, 8.5, 10.5], Huzam: [0, 1.5, 3.5, 4.5, 7.5, 8.5, 10.5] };
export const SOLFA_OF = (t) => (t % 1 ? `${SOLFA[Math.ceil(t) % 12]}½b` : SOLFA[t]);
export function fitAll(N) {
  const out = [], W = N.reduce((a, n) => a + Math.min(n.dur, 1.5), 0) || 1;
  const fams = MAQAM_SIKAH.ON ? { ...FAMS, ...QFAMS } : FAMS;
  for (const fam of Object.keys(fams)) for (let k = 0; k < 12; k++) {
    const tonic = QFAMS[fam] ? k + 0.5 : k; if (QFAMS[fam] && !MAQAM_SIKAH.ON) continue;
    let s = 0;
    for (const n of N) { const e = Math.min(...scaleFor(fam, n).map((i) => near(n.p, tonic + i)), MAQAM_NAME.CAP); s += Math.min(n.dur, 1.5) * e * e; }
    out.push({ fam, tonic, cost: s / W });
  }
  return out.sort((a, b) => a.cost - b.cost);
}
export function homeScores(N, q = false) {   // q (MAQAM_SIKAH): 24 bins, a half-flat note can be a home (bin = 2 x pitch class)
  const B = q ? 24 : 12, held = new Array(B).fill(0), ends = new Array(B).fill(0), last = new Array(B).fill(0), low = new Array(B).fill(0);
  const pc = q ? (n) => ((Math.round(2 * n.midi) % 24) + 24) % 24
    : (n) => (Math.abs(n.midi - Math.round(n.midi)) < 0.25 ? pcf(Math.round(n.midi)) : -1);   // a quarter tone is no home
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
  for (const n of N) { const m = q ? Math.round(2 * n.midi) / 2 : Math.round(n.midi); by.set(m, (by.get(m) || 0) + Math.min(n.dur, 1.5)); T += Math.min(n.dur, 1.5); }
  const lowM = Math.min(...[...by].filter(([, v]) => v >= 0.03 * T).map(([m]) => m));
  if (Number.isFinite(lowM)) low[q ? ((Math.round(2 * lowM) % 24) + 24) % 24 : pcf(lowM)] = 1;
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
const label = (c) => `${FAM_LABEL(c.fam)} on ${SOLFA_OF(c.tonic)}`;
// the measured second step above the tonic (median of the notes near it), for the reason in words
function secondStep(N, tonic) {
  const xs = N.map((n) => pcf(n.p - tonic)).filter((d) => d > 0.6 && d < 2.4).sort((a, b) => a - b);
  return xs.length >= 3 ? +xs[xs.length >> 1].toFixed(2) : null;
}
// MAQAM_JINS (2026-12-18, Builder 8; the owner's sheet of the eight maqams: a maqam is told by its marked notes, then its
// resting note): a family is named after its LOWER jins, the notes just above the home in the home's own octave (the
// qarar). The fit above uses pitch classes, so an upper octave note joins the lower one: حب من تحب plays a half-flat مي
// low (Bayati on ري) and a plain مي♭ an octave up (its upper Nahawand on صول), and the fit then likes Kurd on ري. Here
// only notes from the lowest held home up to its 4th count: the measured 2nd step (median) says minor (Kurd, Hijaz),
// neutral (Bayati, Saba) or whole (Nahawand, Ajam, Rast); the 3rd step splits Rast (3.5) and Ajam/Hijaz (4) from the rest.
// Bands from measured real players: Kurd 0.89-1.0 (محتار), Bayati 1.33-1.51 (medians), so the edge is LOW 1.17; a whole
// step is 2. Silent (no family set) with fewer than MIN notes on the step, or within GUARD of an edge.
export const MAQAM_JINS = { ON: false, LOW: 1.17, HIGH: 1.75, MIN: 3, ORDER: 2, GUARD: 0.06, MIN3: 3 };   // ORDER: with this many
// notes on the step (fewer than MIN) the jins may put a family FIRST but never makes the name sure (few but right)
const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; };
export function lowerJins(N, tonic) {
  // the qarar: the lowest home (pitch within 0.35 of the home, an octave chosen) played at least twice
  const oct = new Map();
  for (const n of N) { const d = n.p - tonic, k = Math.round(d / 12); if (Math.abs(d - 12 * k) < 0.35) oct.set(k, (oct.get(k) || 0) + 1); }
  const ks = [...oct].filter(([, c]) => c >= 2).map(([k]) => k).sort((a, b) => a - b); if (!ks.length) return { fams: null };
  const H = tonic + 12 * ks[0], rel = N.map((n) => n.p - H);
  const s2 = rel.filter((d) => d > 0.6 && d < 2.4), s3 = rel.filter((d) => d > 2.6 && d < 4.4);
  const step2 = med(s2), step3 = s3.length >= MAQAM_JINS.MIN3 ? med(s3) : null, J = MAQAM_JINS;
  const out = { H, step2: step2 && +step2.toFixed(2), n2: s2.length, step3: step3 && +step3.toFixed(2), n3: s3.length, fams: null };
  if (s2.length < J.ORDER || Math.abs(step2 - J.LOW) < J.GUARD || Math.abs(step2 - J.HIGH) < J.GUARD) return out;
  let fams = step2 < J.LOW ? ['Kurd', 'Hijaz'] : step2 < J.HIGH ? ['Bayati', 'Saba'] : ['Nahawand', 'Ajam', 'Rast'];
  if (step3 != null) {
    const by3 = step3 < 3.25 ? ['Kurd', 'Bayati', 'Saba', 'Nahawand'] : step3 < 3.75 ? ['Rast'] : ['Hijaz', 'Ajam'];
    const both = fams.filter((f) => by3.includes(f)); if (both.length) fams = both;
  }
  out.fams = fams; out.strong = s2.length >= J.MIN; return out;
}
// MAQAM_UPPER (2026-12-18, Builder 8): Bayati's upper jins is Nahawand on its 4th (بياتي ري rises to نهاوند صول; the
// reader's own regionEvidence knows the pair). A clip that stays in that upper region and rests on صول names Nahawand on
// صول with every note right, while the song is Bayati on ري: nothing in such a clip can tell. So a Nahawand name whose
// clip plays (almost) nothing in the fourth BELOW its home, where Bayati's own lower jins would sit, is never sure: Bayati
// on the 4th below is named beside it. A clip that does play below its home keeps today's answer.
// ON since 2026-12-18 (build 911): the maqam exam (130 items, nothing read again), against build 910: no first name changed
// on any item; it only adds "or Bayati" (9 items) or lowers sureness (1); the truth is now in the "or" on 8 held-out items
// (was 1), right 28 of 39 (tune) and 25 of 36 (held-out) unchanged; sure and wrong held-out 0, tune 2 (both unchanged).
export const MAQAM_UPPER = { ON: true, LOW_MIN: 2 };
// MAQAM_REST (2026-12-18, Builder 8b): found on made Sikah and Rast tunes: "a part, so not sure" was written in the reason
// but the name was shown SURE when no other reading fitted nearly as well (no second name to show). With it on, a name
// whose piece does not rest on it (last note there and two phrase ends there) is never sure; it has no "or" then.
// ON since 2026-12-18 (build 911): the maqam exam against build 910: on 54 made melodies of all eight maqams plus Huzam,
// sure and wrong 9 -> 0 (Sikah and Rast tunes shown as sure Rast or Bayati); real tune and held-out halves: right 28 and 25
// unchanged, no first name changed on any of 130 items, it only makes 15 names not sure (none made sure).
export const MAQAM_REST = { ON: true };
// MAQAM_STEP (2026-12-19, Builder 17, OFF; the owner: "It should always find the maqam right"): Kurd and Bayati on one
// home differ ONLY in the second step (Kurd a half step, 1.0; Bayati a neutral step, 1.5 in theory). Players take Bayati's
// step lower than 1.5, and the fit (squared distance to 1.0 or 1.5) then likes Kurd: a teacher's دمعة حزن (بياتي on sol,
// the same song read بياتي by another player at 1.5) has its second step at 1.18 and was named "Kurd" SURE (the notes at
// 1.18 lie within SIDE 0.2 of Kurd's 1.0, so they all "side" with Kurd). Measured on the maqam exam (the step in the
// namer's own home): every Kurd recording with a known name sits at 0.89-1.03 (محتار 1-4, a Kurd teacher); every recording
// with its step between 1.1 and 1.4 is Bayati (or Saba) by its truth (1.18 the teacher, 1.2 حب من تحب opus, 1.3 its exact
// charts and متشابهة). ON: a Kurd name whose measured second step is LO or more (MIN notes on it) becomes Bayati on the same
// home with Kurd beside it, never sure below SURE_AT. Only the name and its sureness: no note changes.
export const MAQAM_STEP = { ON: true, LO: 1.1, SURE_AT: 1.4, MIN: 3 };
// MAQAM_NEUTRAL (2026-12-22, Claude, OFF; the owner's order 170: "more sure rather than be hesitant"): 21 of the 23 right but
// unsure names of the exam's tune half are unsure only because the clip does not come to rest on its home. A second step
// measured NEUTRAL above the named home (median LO to HI, MIN notes) is a note that Kurd and Nahawand do not have, so a Bayati
// or Saba name with it may be sure in a clip that ends elsewhere. Not when the measured evidence asks for another name (kept),
// and not beside Rast or the other one of the two (they share the neutral note). Only the sureness changes: no name, no note.
// Rast a whole step below has exactly Bayati's notes (Rast on do, Bayati on re): only the home tells them apart. So the Rast
// home must be weak: under RAST of the named home's own score (2 made Rast tunes were sure Bayati without this).
// LO and HI: what real Bayati and Saba recordings measured (1.3 to 1.54), a little wider. With 1.2 to 1.75 a Nahawand or Hijaz
// played 0.3 off became a sure Bayati or Saba (Antigravity's critique; 17 of 720 bent made clips).
export const MAQAM_NEUTRAL = { ON: false, LO: 1.28, HI: 1.6, MIN: 3, RAST: 0.5 };
export function upperOf(N, win) {
  if (FAM_LABEL(win.fam) !== 'Nahawand') return null;
  const oct = new Map();
  for (const n of N) { const d = n.p - win.tonic, k = Math.round(d / 12); if (Math.abs(d - 12 * k) < 0.35) oct.set(k, (oct.get(k) || 0) + 1); }
  const ks = [...oct].filter(([, c]) => c >= 2).map(([k]) => k).sort((a, b) => a - b); if (!ks.length) return null;
  const H = win.tonic + 12 * ks[0], below = N.filter((n) => !n.opt && n.p > H - 5.4 && n.p < H - 0.6).length;
  return below < MAQAM_UPPER.LOW_MIN ? { fam: 'Bayati', tonic: pcf(win.tonic - 5), upper: true, below } : null;
}
// the reading: { fam, tonic, label, sure, or, why, cands } or null when there are too few notes to tell
export function nameMaqam(notes, reader = null) {   // reader: { fam, tonic (pitch class) }, the reader's own name
  const N = prep(notes); if (N.length < 12) return null;
  const Q = MAQAM_SIKAH.ON, fits = fitAll(N), best = fits[0].cost, home = homeScores(N, Q), bin = (t) => (Q ? Math.round(2 * t) % 24 : t);
  let cands = fits.filter((f) => f.cost <= best + MAQAM_NAME.FIT_TOL).map((f) => ({ ...f, home: home[bin(f.tonic)] }));
  // a Sikah reading is only ever the other face of a Rast reading with the same notes (Rast on its 6th below)
  if (Q) cands = cands.filter((c) => c.fam !== 'Sikah' || cands.some((r) => r.fam === 'Rast' && r.tonic === pcf(c.tonic - 3.5)));
  cands.sort((a, b) => b.home - a.home || a.cost - b.cost);
  let win = cands[0], kept = null;
  // THE READER FIRST (2026-12-18, the judge: the clean and echo حب من تحب lost Bayati on re): the reader's own name, when it
  // fits as well, stays first unless the measured evidence beats it clearly: another home by MARGIN, or the same home with
  // DECIDE notes that clearly side with another family (and more than side with the reader's). Otherwise the namer's
  // reading is only the second name.
  const R = reader && cands.find((c) => FAM_LABEL(c.fam) === FAM_LABEL(reader.fam) && c.tonic === reader.tonic);
  if (R && R !== win) {
    const sd = win.tonic === R.tonic ? sides(N, win, R) : null;
    const beats = sd ? sd[0] >= MAQAM_NAME.DECIDE && sd[0] > sd[1] : win.home - R.home >= MAQAM_NAME.MARGIN;
    if (!beats) { kept = win; win = R; }
  }
  // MAQAM_JINS (off): the family from the lower jins measured in the home's own octave (see lowerJins)
  const jw = MAQAM_JINS.ON ? lowerJins(N, win.tonic) : null, jok = (c) => !jw || !jw.fams || jw.fams.includes(FAM_LABEL(c.fam));
  const jsure = (c) => !jw || !jw.strong || jok(c);   // only a strong jins drops a same-home second name
  if (jw && jw.fams && !jok(win) && (jw.strong || !R || win !== R)) {   // a weak jins (2 notes) never overrules the reader's own name
    const alt = cands.filter((c) => c.tonic === win.tonic && jok(c)).sort((a, b) => a.cost - b.cost)[0];
    if (alt) { if (kept && kept === alt) kept = null; win = alt; }
  }
  // the same home, another family (بياتي or كرد on ري): the notes that tell them apart decide; too few, and both are named
  const same = cands.filter((c) => c.tonic === win.tonic && c.fam !== win.fam && jsure(c)).map((c) => ({ ...c, sides: sides(N, win, c) }));
  const weak = same.filter((c) => c.sides[0] < MAQAM_NAME.DECIDE || c.sides[1] >= c.sides[0]).sort((a, b) => a.cost - b.cost)[0];
  const far = cands.find((c) => c.tonic !== win.tonic && !QFAMS[c.fam]);   // a half-flat home is never the second name, only Sikah beside its Rast twin (MAQAM_SIKAH)
  // a WHOLE piece comes to rest on its home: the last note is the home and at least two phrases end there. A part that
  // does not (a middle part, a clip cut short) is never named alone: the next home is named beside it.
  const rests = home.lastPc === bin(win.tonic) && home.endsOn[bin(win.tonic)] >= 2;
  let other = (kept && FAM_LABEL(kept.fam) + kept.tonic !== FAM_LABEL(win.fam) + win.tonic ? kept : null) || weak || (far && (win.home - far.home < MAQAM_NAME.CLOSE || !rests) ? far : null);
  const up = MAQAM_UPPER.ON && !(kept && other === kept) ? upperOf(N, win) : null; if (up) other = up;   // Bayati below is the more telling second name
  // MAQAM_SIKAH (off): Sikah / Huzam never sure; Rast beside a strong half-flat third home names Sikah beside it
  let sik = null;
  if (Q && QFAMS[win.fam]) {
    sik = 'q'; if (!other) other = win.fam === 'Sikah' ? { fam: 'Rast', tonic: pcf(win.tonic - 3.5) } : (far || cands.find((c) => c !== win) || null);
  } else if (Q && FAM_LABEL(win.fam) === 'Rast') {
    const st = win.tonic + 3.5, sh = home[bin(st)];
    if (sh >= MAQAM_SIKAH.CLOSE * win.home || home.lastPc === bin(st)) { sik = 'r'; other = { fam: 'Sikah', tonic: st }; }
  }
  // MAQAM_REST (off): a part that does not come to rest on its home is never sure, even with no second candidate (today
  // the "not sure" words were written but the name was still shown sure when nothing else fitted)
  // MAQAM_STEP (off): a Kurd whose measured second step is neutral is Bayati, with Kurd beside it
  let stepSwap = null;
  if (MAQAM_STEP.ON && FAM_LABEL(win.fam) === 'Kurd') {
    const xs = N.map((n) => pcf(n.p - win.tonic)).filter((d) => d > 0.6 && d < 2.4).sort((a, b) => a - b), st = xs.length >= MAQAM_STEP.MIN ? xs[xs.length >> 1] : null;
    const bay = st != null && st >= MAQAM_STEP.LO && fits.find((f) => f.fam === 'Bayati' && f.tonic === win.tonic);
    if (bay) { stepSwap = { from: win, st }; other = win; win = { ...bay, home: win.home }; }
  }
  let close = !!other || (MAQAM_REST.ON && !rests) || !!sik || !!(stepSwap && stepSwap.st < MAQAM_STEP.SURE_AT);
  if (MAQAM_NEUTRAL.ON && close && !sik && !stepSwap && !(kept && other === kept) && ['Bayati', 'Saba'].includes(FAM_LABEL(win.fam)) && !(other && ['Rast', 'Bayati', 'Saba', 'Sikah'].includes(FAM_LABEL(other.fam)))) {
    const xs = N.map((n) => pcf(n.p - win.tonic)).filter((d) => d > 0.6 && d < 2.4).sort((a, b) => a - b), st = xs.length >= MAQAM_NEUTRAL.MIN ? xs[xs.length >> 1] : null;
    if (st != null && st >= MAQAM_NEUTRAL.LO && st <= MAQAM_NEUTRAL.HI && home[bin(pcf(win.tonic - 2))] < MAQAM_NEUTRAL.RAST * win.home) { close = false; other = null; }
  }
  const showOr = !!other && label(other) !== label(win);   // two scales under one name (Nahawand, NahawandNat): no "X or X"; still not sure (build 910)
  const step = secondStep(N, win.tonic);
  const jwhy = jw ? `; lower jins at ${jw.H}: 2nd ${jw.step2} (${jw.n2}), 3rd ${jw.step3} (${jw.n3}) -> ${jw.fams ? jw.fams.join('/') + (jw.strong ? '' : ' (order only)') : 'silent'}` : '';
  const why = `rests on ${SOLFA_OF(win.tonic)} (home ${win.home.toFixed(2)}${far ? `, next ${SOLFA_OF(far.tonic)} ${far.home.toFixed(2)}` : ''}); `
    + `notes fit ${label(win)} (${win.cost.toFixed(3)}, best ${best.toFixed(3)})${step != null ? `; second step measured ${step} half steps` : ''}`;
  return {
    fam: FAM_LABEL(win.fam), tonic: SOLFA_OF(win.tonic), label: label(win), sure: !close, or: showOr ? { fam: FAM_LABEL(other.fam), tonic: SOLFA_OF(other.tonic), label: label(other) } : null,
    rests, readerFirst: !!kept, why: why + (kept ? `; the reader's ${label(win)} kept first: the measured evidence for ${label(kept)} is not clear enough` : '') + (rests ? '' : '; the piece does not end on it with two phrase ends there: a part, so not sure') + (weak ? `; ${weak.sides[0]} notes side with ${win.fam}, ${weak.sides[1]} with ${weak.fam}: too few to be sure` : '') + jwhy + (up ? `; plays ${up.below} notes below its home: maybe the upper part of ${label(up)}` : '') + (sik === 'q' ? '; a half-flat home: never sure until measured on real Sikah recordings' : sik === 'r' ? `; it also rests on the half-flat third (${label(other)}): Rast or Sikah` : '') + (stepSwap ? `; the second step ${stepSwap.st.toFixed(2)} is above a half step (Kurd 0.89-1.03 on every known Kurd recording): Bayati, Kurd beside it` : ''), jins: JINS[win.fam], step, jw, cands: cands.slice(0, 5).map((c) => [label(c), +c.cost.toFixed(4), +c.home.toFixed(2)]),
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
// MAQAM_SPELL (2026-12-18, the lead: a maqam named بياتي while the notes still say a plain مي is still wrong to PLAY): the
// reader writes every note in the scale it fitted, so when it fitted the wrong scale a half-flat note is written plain (or
// the reverse). Where the namer is SURE and a written note name's measured pitches sit clearly on the named maqam's own
// note a quarter tone away (at least MIN notes of that name, SHARE of them within SNAP of it and 0.1 nearer it than what is
// written: the app's half-flat keys sit only 0.3 from the plain ones), every note of that name is respelled to the maqam's note in the same octave. Nothing else changes: no time,
// no other name, no note added or removed. A recording with no quarter tones named a maqam without them changes nothing.
export const MAQAM_SPELL = { ON: false, SNAP: 0.2, SHARE: 0.6, MIN: 2 };
// MAQAM_STEP_SPELL (2026-12-19, Builder 17, OFF; the owner: "get the main notes" right): a note is WRITTEN as a degree of
// the maqam the namer names, however the player tunes it. Measured on a teacher's دمعة حزن (بياتي on صول, all 65 main notes
// known): 9 of the 11 main notes still wrong were his لا½♭ written لا♭; their measured pitch is 1.17 half steps above his
// home (median of 9, 1.14-1.35), so the nearest key is لا♭ (0.12 away) and the reader, which names each note by the nearest
// key of its fitted scale, writes لا♭. Bayati's second degree is لا½♭ however low the player takes it, and the namer only
// calls a tune Bayati when that step is neutral (MAQAM_STEP: 1.1 or more). ON: when the first name is a family whose second
// step is 1.5 (Bayati, Saba), every written key one plain half step above the home (any octave) whose notes measure (median,
// MIN notes or more, against the home's own measured pitch) LO to HI above the home is respelled to the half-flat key
// between: notes, tremolo spans and their pitch numbers. The same band as MAQAM_STEP, so the name and the notes agree. A
// note played as a true half step (under LO) keeps its plain name. OFF: as before.
export const MAQAM_STEP_SPELL = { ON: true, LO: 1.1, HI: 1.75, MIN: 2 };
export function stepSpellMap(notes, name, keys) {   // notes: [{ key, midi, fine }]; name: { fam, tonic (SOLFA name) } -> Map key -> key
  const out = new Map(), fam = FAMS[name.fam] ? name.fam : null, tonic = SOLFA.indexOf(name.tonic);
  if (!fam || FAMS[fam][1] !== 1.5 || tonic < 0) return out;
  const dev = (n) => (Number.isFinite(n.fine) && Math.abs(n.fine - n.midi) < 0.8 ? n.fine - n.midi : null);
  const hd = notes.filter((n) => pcf(n.midi) === tonic && Number.isInteger(n.midi)).map(dev).filter((v) => v != null), hRef = med(hd) ?? 0;
  const by = new Map(); for (const n of notes) if (n.key && pcf(n.midi) === pcf(tonic + 1) && Number.isInteger(n.midi)) (by.get(n.key) || by.set(n.key, []).get(n.key)).push(n);
  for (const [key, g] of by) {
    const d = g.map(dev).filter((v) => v != null); if (d.length < MAQAM_STEP_SPELL.MIN) continue;
    const step = 1 + med(d) - hRef; if (step < MAQAM_STEP_SPELL.LO || step > MAQAM_STEP_SPELL.HI) continue;
    const w = keys[key]?.midi, target = w + 0.5;
    const to = Object.keys(keys).filter((k) => Number.isFinite(keys[k]?.midi) && Math.abs(keys[k].midi - target) <= 0.3).sort((a, b) => Math.abs(keys[a].midi - target) - Math.abs(keys[b].midi - target))[0];
    if (to && to !== key) out.set(key, to);
  }
  return out;
}
// notes: [{ key, midi, fine }], name: { fam, tonic } (tonic as a SOLFA name or a pitch class), keys: { key: { midi } }
// -> [{ i, from, to }]
export function spellChanges(notes, name, keys) {
  if (!name || !FAMS[name.fam]) return [];
  const tonic = typeof name.tonic === 'number' ? name.tonic : SOLFA.indexOf(name.tonic); if (tonic < 0) return [];
  const deg = FAMS[name.fam].map((i) => tonic + i);
  const byKey = new Map(); notes.forEach((n, i) => { if (n.key) (byKey.get(n.key) || byKey.set(n.key, []).get(n.key)).push(i); });
  const out = [];
  for (const [key, idx] of byKey) {
    const w = keys[key]?.midi; if (!Number.isFinite(w)) continue;
    // the maqam's note a quarter tone (0.3 to 0.7 half step) from what is written
    const t = deg.find((d) => { const x = near(w, d); return x >= 0.25 && x <= 0.75; }); if (t == null) continue;
    const target = w + ((((t - w) % 12) + 18) % 12 - 6); if (Math.abs(target - w) > 0.75) continue;
    const meas = idx.map((i) => notes[i].fine).filter((f) => Number.isFinite(f) && Math.abs(f - w) < 1);
    if (meas.length < MAQAM_SPELL.MIN) continue;
    const onT = meas.filter((f) => Math.abs(f - target) <= MAQAM_SPELL.SNAP && Math.abs(f - target) + 0.1 <= Math.abs(f - w)).length;
    if (onT < MAQAM_SPELL.SHARE * meas.length) continue;
    // the app key for it: the nearest midi within 0.35 of the maqam's note
    const to = Object.keys(keys).filter((k) => Math.abs(keys[k].midi - target) <= 0.35).sort((a, b) => Math.abs(keys[a].midi - target) - Math.abs(keys[b].midi - target))[0];
    if (!to || to === key || Math.abs(keys[to].midi - w) < 0.2) continue;
    for (const i of idx) out.push({ i, from: key, to });
  }
  return out.sort((a, b) => a.i - b.i);
}
// The reader's hook (js/upload-analyze.js, behind MAQAM_NAME.ON): names the maqam on the finished notes. The reader's own
// name is kept in maqamName.reader; when the namer is sure its name is shown, else both are ("or").
export function applyMaqamName(res, track, appKeys) {
  const rd = /^(\w+) on (\w+)$/.exec(res.maqam || ''), reader = rd ? { fam: rd[1], tonic: SOLFA.indexOf(rd[2]) } : null;
  const m = nameMaqam(fineFromTrack(res, track, appKeys), reader && reader.tonic >= 0 ? reader : null); res.maqamName = m && { ...m, reader: res.maqam };
  if (!m) return res;
  res.maqam = m.label; res.maqamFamily = m.fam; res.tonic = m.tonic;
  res.maqamOr = m.or ? { family: m.or.fam, tonic: m.or.tonic } : null;
  if (MAQAM_SPELL.ON && m.sure) {   // the notes' names on the named maqam's own quarter tones (see MAQAM_SPELL)
    const f = fineFromTrack(res, track, appKeys), idx = res.notes.map((n, i) => (appKeys[n[1]] ? i : -1)).filter((i) => i >= 0);
    const ch = spellChanges(idx.map((i, k) => ({ key: res.notes[i][1], fine: f[k].fine })), m, appKeys);
    for (const c of ch) res.notes[idx[c.i]][1] = c.to;
    res.maqamSpelled = ch.map((c) => ({ t: res.notes[idx[c.i]][0], from: c.from, to: c.to }));
  }
  if (MAQAM_STEP_SPELL.ON) {   // MAQAM_STEP_SPELL (off): Bayati's second degree written as Bayati's, from the measured step
    const f = fineFromTrack(res, track, appKeys), idx = res.notes.map((n, i) => (appKeys[n[1]] ? i : -1)).filter((i) => i >= 0);
    const map = stepSpellMap(idx.map((i, k) => ({ key: res.notes[i][1], midi: appKeys[res.notes[i][1]].midi, fine: f[k].fine })), m, appKeys);
    if (map.size) {
      let n = 0; for (const i of idx) if (map.has(res.notes[i][1])) { res.notes[i][1] = map.get(res.notes[i][1]); n++; }
      for (const L of [res.tremolo, res.tremDoubled]) for (const sp of L || []) if (map.has(sp.key)) { sp.key = map.get(sp.key); if (typeof sp.midi === 'number') sp.midi = appKeys[sp.key].midi; }
      res.maqamStepSpelled = { keys: [...map], notes: n };
    }
  }
  return res;
}
// MAQAM_NAME in the page (js/my-songs.js, private trial): the review there (restReading, readEndings, regionEvidence)
// starts from the reader's name and may move it (a relative Nahawand, a second region). When the namer ran (nm =
// res.maqamName, set only when MAQAM_NAME is on), ITS name and sureness are kept, and what the card shows beside it must
// not contradict it: the review's listening cues (returns) are kept only for the same home and family, its two regions
// only when they are the same pair. nm absent: everything exactly as the review made it.
export function keepNamer(nm, mr, cues, regions) {
  if (!nm || !mr || !nm.fam || !nm.tonic) return { mr, cues, regions };
  const or = nm.or ? { family: nm.or.fam, tonic: nm.or.tonic } : null;
  const sameOr = (a, b) => (!a && !b) || !!(a && b && a.family === b.family && a.tonic === b.tonic);
  const same = mr.family === nm.fam && mr.tonic === nm.tonic;
  if (same && sameOr(mr.or || null, or)) {   // the review agrees: keep its words, the namer decides how sure
    const reason = nm.sure && !['home', 'answer'].includes(mr.reason) ? 'home' : mr.reason;
    return { mr: { ...mr, uncertain: !nm.sure, reason }, cues, regions };
  }
  return { mr: { ...mr, family: nm.fam, tonic: nm.tonic, or, uncertain: !nm.sure, reason: nm.sure ? 'home' : 'shared', namer: true },
    cues: same ? cues : [], regions: null };
}
