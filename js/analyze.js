// Compare a take with the reference: align notes, fit tempo, judge pitch and rhythm,
// and turn it into a few plain tips.
import { nameOf, sfOn, sfText } from './notes.js';

// When strings ring together, pitch detection can land an octave (or an octave and a fifth)
// away from the real note. Those readings count as the right note, with tuning unknown.
export function octaveRelated(d, tol) {
  return [12, -12, -19.02, 24, -24].some((k) => Math.abs(d - k) < tol);
}
// OWN_LOW (25 December 2026, a fresh reviewer: in the very first lesson string 6 فا, plucked alone, got "Right: دو"): فا 41 lies an octave and a fifth
// under دو 60, one of the misreadings above. In 54 real takes 12 of 237 ticks needed that kindness, 11 of them faint, but one was loud: a real ري (62) read
// as 42.7. So it stays in every song, and only a line of nothing but open strings (its point is to find the string) takes a LOUD, clear pluck at the pitch
// of one of his own low strings for that string. Only Slowly asks this (js/app.js waitNote). false = as before.
export const OWN_LOW = { ON: true, LVL: 8, RISE: 12, NEAR: 0.4 };
/** p: the pluck heard, r: the note asked, strings: the oud's open strings. true = it is one of the low strings, really plucked */
export const ownLow = (p, r, strings) => OWN_LOW.ON && Math.abs(p.midi - r.midi + 19.02) < 0.6 && p.up == null && !p.weak && p.lvl >= OWN_LOW.LVL && p.rise >= OWN_LOW.RISE &&
  strings.some((s) => s.midi < 45 && Math.abs(s.midi - p.midi) < OWN_LOW.NEAR);
// The notes this song uses, in every octave: a played pitch belongs to the nearest one.
let SCALE = [];
// ORN_JUDGE: an ornament's other pitch belongs to the scale too (it is played, though never written as a note), so a pick
// there is named as itself, not as the main note a half step away (a song with no ornament: the same scale as before)
export function setScale(notes) {
  const set = new Set(); for (const n of notes) for (const o of [-12, 0, 12]) { set.add(n.midi + o); if (ORN_JUDGE && n.orn && Number.isFinite(n.orn.midi)) set.add(n.orn.midi + o); }
  SCALE = [...set].sort((x, y) => x - y);
}
export function nearestInScale(m) {
  let best = null; for (const s of SCALE) if (best == null || Math.abs(s - m) < Math.abs(best - m)) best = s; return best;
}
// Quarter-tone notes (مي half-flat, لا half-flat) sit between two ordinary notes, so they are judged
// tightly: Mi♭ or natural Mi in their place is a different maqam, not "close enough".
export const isQuarter = (r) => Math.abs(r.midi - Math.round(r.midi)) > 0.1;
export function pitchTol(r) { return isQuarter(r) ? 0.3 : 0.6; }
// Quarter tones: the measured players sit a little low (مي ≈ 51.3), the textbook half-flat is a quarter
// tone (51.5). Accept up to +45 cents above the players and 25 below; Mi♭ (−30) and natural Mi (+70) stay wrong.
// Right-note window, widened 2026-11-26 for a beginner on a fretless neck (was ±60 cents; quarter tones -25/+45):
// the neighbouring half step is still wrong, but a finger a little off is the right note with a gentle hint.
// (2026-12-11: -0.3 put Mi♭ itself, 30 below 51.3, on the edge: a Mi♭ a cent sharp counted as half-flat. -0.27 keeps the
// widening and Mi♭ wrong, as this comment always said)
const within = (d, r) => (isQuarter(r) ? d > -0.27 && d < 0.5 : Math.abs(d) < 0.75);
// the one rule for "is this the expected note?" (used live and after a take)
export function pitchMatch(midi, r) {
  const d = midi - r.midi, ad = Math.abs(d), tol = pitchTol(r);
  if (within(d, r)) return 'ok';
  if (!isQuarter(r) && ad < 1.0 && SCALE.length && nearestInScale(midi) === r.midi) return 'ok';
  if (octaveRelated(d, tol)) return 'octave';
  return null;
}
// PASS_SURE (25 December 2026, a fresh reviewer): in Slowly a fast note that was not heard is passed over when the pick fits the note after it, so the lesson
// never waits for the microphone. A wrong سي♮ for the quick ري fitted the سي♭ after it, 99 cents off, and ري got a ✓. Now that next note must be nearer than
// PASS_NEAR half steps. false = as before.
export const PASS_SURE = true, PASS_NEAR = 0.6;
export const passFits = (midi, r) => { const how = pitchMatch(midi, r); return !!how && (!PASS_SURE || how === 'octave' || Math.abs(midi - r.midi) < PASS_NEAR); };
// AGAIN_SURE (25 December 2026, a second fresh reviewer): سي♮ played for دو, 99 cents over the سي♭ before it, was taken for "سي♭ again" and the line ended "Clean take".
// The note before must now be nearer than PASS_NEAR half steps, as in PASS_SURE. And an open string plucked before the first note (a tuning check, not
// counted) is now named. false = as before.
export const AGAIN_SURE = true;
/** was: the pitch he really played for that note. The same place plucked again is the same note, also when his finger was a little off both times (13 such plucks in the 54 real takes) */
export const againFits = (midi, r, was = null) => (AGAIN_SURE ? passFits(midi, r) || (was != null && !!pitchMatch(midi, r) && Math.abs(midi - was) < PASS_NEAR) : !!pitchMatch(midi, r));
// HONEST_GRADE (2026-12-12, the teaching critique F1: in his 41 In time takes of 2026-12-11, 37% of the notes counted
// "right" were 70 cents or more off, while the same card's tip said "too low: almost a half step"). pitchMatch / pitchCost
// still decide which note a pick IS (nearest-scale acceptance, 2026-11-21: the lesson moves on); the SCORE grades each
// accepted note by its cents: right within 25 (green), close under 60 (amber, half credit), 60 or more: not right.
// A note with no cents (an octave reading, a pitch that wobbled while it was measured) keeps the benefit of the doubt.
export const HONEST_GRADE = true;
export const GRADE = { right: 25, close: 60 };
export function gradeOf(cents) {
  if (cents == null) return 'right';
  const a = Math.abs(cents);
  return a <= GRADE.right ? 'right' : a < GRADE.close ? 'close' : 'far';
}
function pitchCost(p, r) {
  const d = p.midi - r.midi, ad = Math.abs(d);
  const tol = pitchTol(r);
  if (within(d, r)) return 0;
  // a wobbly or slightly off note still counts if the expected note is the nearest note of the song's scale
  if (!isQuarter(r) && ad < 1.0 && SCALE.length && nearestInScale(p.midi) === r.midi) return 0;
  if (octaveRelated(d, tol)) return 0.15;
  if (ad < 1.6) return 0.9;                          // a half step off: close, but wrong
  return 1.6;
}

// Needleman–Wunsch over (played, reference). timeFn(p) gives the played note's time
// mapped onto reference time, or null to ignore timing.
function align(played, ref, timeFn) {
  const P = played.length, R = ref.length;
  const C = Array.from({ length: P + 1 }, () => new Float64Array(R + 1));
  const B = Array.from({ length: P + 1 }, () => new Uint8Array(R + 1));
  const skipRef = (r) => (r.grace ? 0.25 : r.rep || r.quick ? 0.5 : 1.0);
  const extra = (p) => (p.legato ? 0.35 : 0.8);
  for (let i = 1; i <= P; i++) { C[i][0] = C[i - 1][0] + extra(played[i - 1]); B[i][0] = 1; }
  for (let j = 1; j <= R; j++) { C[0][j] = C[0][j - 1] + skipRef(ref[j - 1]); B[0][j] = 2; }
  for (let i = 1; i <= P; i++) {
    for (let j = 1; j <= R; j++) {
      const p = played[i - 1], r = ref[j - 1];
      let m = pitchCost(p, r);
      if (timeFn) { const tp = timeFn(p); if (tp != null) m += Math.min(1.2, Math.abs(tp - r.t) / 0.45); }
      const a = C[i - 1][j - 1] + m, b = C[i - 1][j] + extra(p), c = C[i][j - 1] + skipRef(r);
      if (a <= b && a <= c) { C[i][j] = a; B[i][j] = 0; }
      else if (b <= c) { C[i][j] = b; B[i][j] = 1; }
      else { C[i][j] = c; B[i][j] = 2; }
    }
  }
  const pairs = [], extras = [];
  let i = P, j = R;
  while (i > 0 || j > 0) {
    const k = B[i][j];
    if (i > 0 && j > 0 && k === 0) { pairs.push([i - 1, j - 1]); i--; j--; }
    else if (i > 0 && (j === 0 || k === 1)) { extras.push(i - 1); i--; }
    else { pairs.push([null, j - 1]); j--; }
  }
  return { pairs: pairs.reverse(), extras: extras.reverse() };
}

// robust line fit: played time = a + b * reference time (Theil–Sen)
function fitTempo(pts) {
  if (pts.length < 2) return pts.length ? { a: pts[0][1] - pts[0][0], b: 1 } : { a: 0, b: 1 };
  const slopes = [];
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
    const dx = pts[j][0] - pts[i][0]; if (dx > 0.2) slopes.push((pts[j][1] - pts[i][1]) / dx);
  }
  slopes.sort((x, y) => x - y);
  const b = slopes.length ? slopes[slopes.length >> 1] : 1;
  const ints = pts.map(([x, y]) => y - b * x).sort((x, y) => x - y);
  return { a: ints[ints.length >> 1], b };
}

/**
 * @param played  [{t, midi, legato}]
 * @param ref     reference notes of the section being practised (pass.notes slice)
 * @param opts    {mode:'free'|'along', start, speed}
 */
// TREM_ALONG (2026-12-03, the owner: In time judges a tremolo by its note sounding through its stretch): a written stroke
// of a tremolo (ref.tremSpan, js/library.js TREM_GROUP) after its first counts as played when no pick was matched to it
// but its note was heard at some time inside the tremolo's stretch (its first stroke to its last, 0.15 s either side).
// A learner's tremolo rarely hits each written stroke; the note sounding there is what he is asked for.
export const TREM_ALONG = true;
export const TREM_HEARD = true;     // see analyzeTake
export const TIPS_MAX = 3;          // see makeTips
export const TEMPO_FOLLOW = true;   // see analyzeTake
// ORN_JUDGE (2026-12-13, ornaments phase 4; the teachers: a grace "steals its time from the big note", a mordent is main,
// neighbour, main, a trill alternates the two): an upload's main note may carry its ornament (ref.orn = {kind, midi, len,
// way}, js/library.js). In time judges the MAIN notes only: a pick at the ornament's other pitch inside the ornament's
// stretch (ornWindow: a grace with its own pick sits just before the main note, one in the same stroke and a mordent or
// trill just after it) is neither an extra nor a wrong note, and inside a mordent or trill the main pitch picked again after
// its first pick is the ornament too. Those picks are taken out before the notes are matched. A take with no ornament in
// its notes (every built-in song) is judged exactly as before: nothing runs. opts.ornaments === false: as before.
export const ORN_JUDGE = true, ORN_SLACK = 0.2;
export function ornWindow(r) {
  const o = r.orn, len = Math.max(0.03, Math.min(2, +o.len || 0.1));
  if (o.kind === 'grace') return o.way === 'own' ? [r.t - len - ORN_SLACK, r.t + ORN_SLACK] : [r.t - ORN_SLACK, r.t + len + ORN_SLACK];
  if (o.kind === 'mordent') return [r.t - ORN_SLACK, r.t + 3 * len + ORN_SLACK];   // main, neighbour, main (js/plucks.js ornamentNotes)
  return [r.t - ORN_SLACK, r.t + len + ORN_SLACK];   // trill
}
// is the heard pitch the ornament's other note (and not the main note itself)?
export const ornPitch = (midi, r) => !!(r && r.orn && pitchMatch(midi, { midi: r.orn.midi }) === 'ok' && pitchMatch(midi, r) !== 'ok');
function dropOrnaments(played, refN, map) {
  const orn = refN.filter((r) => r.orn);
  const firstMain = new Map();   // ref -> the first pick at its main pitch inside its window
  return played.filter((p) => {
    const tp = map(p); if (tp == null) return true;
    for (const r of orn) {
      const [a, b] = ornWindow(r); if (tp < a || tp > b) continue;
      if (ornPitch(p.midi, r)) return false;
      if (r.orn.kind !== 'grace' && pitchMatch(p.midi, r) === 'ok') {
        if (!firstMain.has(r)) { firstMain.set(r, p); return true; }
        if (firstMain.get(r) !== p) return false;
      }
    }
    return true;
  });
}
export function analyzeTake(played, ref, opts = {}) {
  setScale(opts.scaleNotes || ref);
  if (!ref.length) return { items: [], extras: played, score: { notes: null, tuning: null, timing: null, tempo: 1, latency: 0 }, tips: [] };
  const r0 = ref[0].t;
  const refN = ref.map((n) => ({ ...n, t: n.t - r0 }));
  let map;                       // played time -> reference time
  let tempo = 1;
  if (opts.mode === 'along') {
    const speed = opts.speed || 1;
    map = (p) => (p.t - opts.start) * speed;
    tempo = speed;
  } else {
    const first = align(played, refN, null);
    const pts = first.pairs.filter(([p, r]) => p != null && pitchCost(played[p], refN[r]) < 1 && !refN[r].grace)
      .map(([p, r]) => [refN[r].t, played[p].t]);
    const fit = fitTempo(pts);
    map = (p) => (p.t - fit.a) / (fit.b || 1);
    tempo = fit.b ? 1 / fit.b : 1;           // >1 means faster than the real player
  }
  let ornHeard = 0;   // ORN_JUDGE: picks that were an ornament's notes
  if (ORN_JUDGE && opts.ornaments !== false && refN.some((r) => r.orn)) { const kept = dropOrnaments(played, refN, map); ornHeard = played.length - kept.length; played = kept; }
  const { pairs, extras: rawExtras } = align(played, refN, map);
  // Picking a long note again while it rings is normal oud playing, not a mistake:
  // an extra note with the same pitch as the note just before it is a re-pick.
  // Readings below the lowest string (low فا) are noise, not notes.
  const extras = rawExtras.filter((i) => played[i].midi >= 40 && !(i > 0 && Math.abs(played[i].midi - played[i - 1].midi) < 0.6));

  const items = refN.map((r) => ({ ref: r, status: 'missed', played: null, cents: null, dt: null }));
  for (const [p, r] of pairs) {
    if (p == null) continue;
    const pn = played[p], it = items[r];
    const c = pitchCost(pn, refN[r]);
    it.played = pn;
    // real elapsed seconds at the chosen speed, so the on-time window and the mic-delay limit mean the same
    // thing at 60% as at 100% (they grew by 1/speed before; found in Codex's review 2026-11-22)
    it.dt = (map(pn) - refN[r].t) / tempo;
    if (c === 0) {
      it.status = 'ok';
      // only judge tuning when the pitch held steady while it was measured
      it.cents = pn.spread != null && pn.spread > 0.4 ? null : Math.round((pn.midi - refN[r].midi) * 100);
    } else if (c === 0.15) { it.status = 'ok'; it.cents = null; it.octaveUnsure = true; }
    else if (c >= 0.9) { it.status = 'wrong'; it.semis = pn.midi - refN[r].midi; }
  }
  if (TREM_ALONG) {
    const spans = new Map();
    for (const it of items) { const s = it.ref.tremSpan; if (s) { if (!spans.has(s)) spans.set(s, []); spans.get(s).push(it); } }
    // TREM_HEARD (2026-12-12, the tremolo critique F3: one pick held through the span counted the whole tremolo, and as on
    // time): a stroke with no pick of its own counts only when a heard onset of its pitch, not already used by another
    // stroke, falls within 1.5 stroke gaps of it. One pick held = the first stroke only; a real tremolo keeps its strokes.
    const used = new Set(items.filter((it) => it.played).map((it) => it.played));
    for (const list of spans.values()) {
      if (list.length < 2) continue;
      const a = list[0].ref.t - 0.15, b = list[list.length - 1].ref.t + 0.15;
      const gaps = list.slice(1).map((it, k) => it.ref.t - list[k].ref.t).filter((g) => g > 0).sort((x, y) => x - y);
      const gap = gaps.length ? gaps[gaps.length >> 1] : 0.1;
      for (const it of list.slice(1)) {
        if (it.status !== 'missed') continue;
        if (TREM_HEARD) {
          let best = null;
          for (const pn of played) {
            if (used.has(pn) || pitchCost(pn, it.ref) !== 0) continue;
            const d = Math.abs(map(pn) - it.ref.t); if (d <= 1.5 * gap && (!best || d < best.d)) best = { pn, d };
          }
          if (best) { used.add(best.pn); it.status = 'ok'; it.held = true; }
        } else if (played.some((pn) => pitchCost(pn, it.ref) === 0 && map(pn) >= a && map(pn) <= b)) { it.status = 'ok'; it.held = true; }
      }
    }
  }
  // HONEST_GRADE: every note found gets its grade (right / close / far); a tremolo stroke heard (held) is right
  for (const it of items) if (it.status === 'ok') it.grade = it.held || it.octaveUnsure ? 'right' : gradeOf(it.cents);

  // Play along: the phone hears every pick a little late (mic delay). A steady offset up to 0.15 s is
  // taken as that delay and removed; anything beyond it is the player's own timing.
  let latency = 0;
  if (opts.mode === 'along') {
    const dts = items.filter((it) => it.status === 'ok' && it.dt != null && !it.ref.grace).map((it) => it.dt).sort((x, y) => x - y);
    if (dts.length >= 3) {
      const med = dts[dts.length >> 1];
      latency = Math.max(-0.05, Math.min(0.15, med));
      for (const it of items) if (it.dt != null) it.dt -= latency;
    }
  }

  // TEMPO_FOLLOW (2026-12-11, his 39 In time takes of that night at 40-50%: notes 75-100% but on time 0-33% in almost
  // every one. In one, the app asked 40% and he played the four notes evenly at about 75%: every note "early", and the
  // speed ladder then slowed him further, so he stayed at 40% for 30 takes): below full speed, when his own steady tempo
  // is faster than the one asked (up to full speed) and 70% of his notes sit within 0.12 s of it, the slow speed was
  // only a help. His timing is then judged at his own tempo and score.hisSpeed says the speed he played.
  let hisSpeed = null;
  if (TEMPO_FOLLOW && opts.mode === 'along' && (opts.speed || 1) < 1) {
    const ok = items.filter((it) => it.status === 'ok' && it.played && !it.ref.grace && !it.ref.rep);
    const fit = ok.length >= 3 ? fitTempo(ok.map((it) => [it.ref.t, it.played.t])) : null;   // played s per song s
    const his = fit && fit.b > 0 ? 1 / fit.b : 0;
    if (fit && his > opts.speed * 1.15 && his <= 1.15) {
      const off = (it) => it.played.t - (fit.a + fit.b * it.ref.t);
      if (ok.filter((it) => Math.abs(off(it)) <= 0.12).length >= 0.7 * ok.length) {
        hisSpeed = Math.min(1, his); latency = 0;
        for (const it of items) if (it.played && it.dt != null) it.dt = off(it);
      }
    }
  }

  // rhythm: compare each gap between matched notes with the real player's gap
  const matched = items.filter((it) => it.played && it.status !== 'wrong' && !it.ref.grace);
  for (let k = 0; k + 1 < matched.length; k++) {
    const a = matched[k], b = matched[k + 1];
    const refGap = b.ref.t - a.ref.t, myGap = map(b.played) - map(a.played);
    if (refGap > 0.12) { a.lengthRatio = myGap / refGap; a.lengthDiff = (myGap - refGap) / tempo; }
  }

  const counted = items.filter((it) => !it.ref.grace && !it.ref.rep);   // repeats have their own tip
  const ok = counted.filter((it) => it.status === 'ok').length;
  const nRight = counted.filter((it) => it.grade === 'right').length, nClose = counted.filter((it) => it.grade === 'close').length;
  const nFar = counted.filter((it) => it.grade === 'far').length;
  const judged = counted.filter((it) => it.status === 'ok' && it.cents != null);
  const inTune = judged.filter((it) => Math.abs(it.cents) <= 35).length;
  const onTime = counted.filter((it) => (it.played && it.status === 'ok' && Math.abs(it.dt) <= 0.12) || it.held).length;   // a tremolo stroke held through (TREM_ALONG) is on time
  const badLen = (it) => it.lengthRatio != null && Math.abs(it.lengthDiff) > 0.2 && (it.lengthRatio > 1.5 || it.lengthRatio < 0.65);
  const rhythmOk = matched.filter((it) => !badLen(it)).length;

  const judgeTiming = opts.judgeTiming !== false;
  const score = {
    notes: HONEST_GRADE ? Math.round(100 * (nRight + 0.5 * nClose) / counted.length) : Math.round(100 * ok / counted.length),
    right: nRight, close: nClose, far: nFar, found: ok,
    tuning: judged.length ? Math.round(100 * inTune / judged.length) : 0,
    timing: !judgeTiming ? null : opts.mode === 'along' ? (ok ? Math.round(100 * onTime / ok) : 0)
      : (matched.length ? Math.round(100 * rhythmOk / matched.length) : 0),
    tempo, latency: Math.round(latency * 1000), hisSpeed,
  };
  return { items, extras: extras.map((i) => played[i]), score, tips: makeTips(items, extras.map((i) => played[i]), opts), ...(ornHeard ? { ornHeard } : {}) };
}

function where(n) {
  if (sfOn()) return sfText(n);   // SF_ALL (js/notes.js)
  if (n.tooLow) return `lower than string ${n.string}`;   // LOW_SAID (js/notes.js)
  return n.finger ? `string ${n.string}, finger ${n.finger}` : `string ${n.string} open`;
}

function makeTips(items, extras, opts) {
  const tips = [];
  const add = (weight, text, refIdx, tuneString, kind = 'phrase', key = null) => tips.push({ weight, text, refIdx, tuneString, kind, key });
  // play along: a steady early/late is one tip, not one per note
  let steady = false;
  if (opts.mode === 'along' && opts.judgeTiming !== false) {
    const ok = items.filter((it) => it.status === 'ok' && it.dt != null && !it.ref.grace);
    const late = ok.filter((it) => it.dt > 0.12).length, early = ok.filter((it) => it.dt < -0.12).length;
    if (ok.length >= 4 && late >= 0.6 * ok.length) { steady = true; add(2.9, 'Steady, but behind the beat. Pick each note right as it reaches the line.', null, null, 'timing', 'late'); }
    else if (ok.length >= 4 && early >= 0.6 * ok.length) { steady = true; add(2.9, 'Steady, but ahead of the beat. Wait for each note to reach the line.', null, null, 'timing', 'early'); }
  }

  // repeated picks: one tip per group (e.g. فا ×4), not one per pick
  for (let k = 0; k < items.length; k++) {
    const r = items[k].ref; if (r.rep) continue;
    let j = k + 1; while (j < items.length && items[j].ref.rep && items[j].ref.key === r.key) j++;
    const count = j - k; if (count < 2) continue;
    const got = items.slice(k, j).filter((it) => it.status !== 'missed').length;
    if (got < count) add(2.6, `Pick ${r.ar} ${count} times here (${sfOn() ? where(r) : where(r).toLowerCase()}). You played it ${got} time${got === 1 ? '' : 's'}.`, r.i, null, 'phrase', `rep:${r.key}`);
  }
  for (const it of items) {
    const r = it.ref;
    if (r.grace) continue;
    if (it.status === 'missed' && (r.rep || r.quick)) continue;
    if (it.status === 'missed') add(3, `Missed ${r.ar} (${where(r)}).`, r.i, null, 'phrase', `miss:${r.key}`);
    else if (it.status === 'wrong') {
      const got = nameOf(it.played.midi);
      const s = it.semis;
      if (isQuarter(r) && Math.abs(s) < 1 && !r.tooLow) {
        add(3.3, `${r.ar} too ${s > 0 ? 'high' : 'low'} · finger ${r.finger} toward the ${s > 0 ? 'pegs' : 'body'}`, r.i, r.string, 'spacing', `pitch:${r.key}:${s > 0 ? 'high' : 'low'}`);
      } else if (Math.abs(s) < 1.6 && r.finger) {
        add(3.2, `${r.ar} came out as ${got.ar}: ${s < 0 ? 'too low' : 'too high'} by about a half step. ` +
          `Move finger ${r.finger} ${s < 0 ? 'toward the body (away from the pegs)' : 'toward the pegs'}.`, r.i, null, 'spacing', `pitch:${r.key}:${s < 0 ? 'low' : 'high'}`);
      } else if (Math.abs(s) < 1.6 && !r.tooLow) {
        add(3, `${r.ar} sounded like ${got.ar}. String ${r.string} may be out of tune: check it in the tuner.`, r.i, r.string, 'spacing', `tune:${r.string}`);
      } else add(3.4, `Expected ${r.ar} (${where(r)}), heard ${got.ar}.`, r.i, null, 'phrase', `wrong:${r.key}`);
    } else if (it.status === 'ok' && it.cents != null && Math.abs(it.cents) > (HONEST_GRADE ? GRADE.right : 35)) {
      const amount = Math.abs(it.cents) >= 70 ? `${it.cents > 0 ? 'too high' : 'too low'}: almost a half step` : `a little ${it.cents > 0 ? 'high' : 'low'}`;
      if (r.finger) add(1.6 + Math.abs(it.cents) / 100, `${r.ar} is ${amount} (${it.cents > 0 ? '+' : ''}${it.cents} cents). ` +
        `Move finger ${r.finger} slightly ${it.cents > 0 ? 'toward the pegs' : 'toward the body'}.`, r.i, null, 'spacing', `pitch:${r.key}:${it.cents > 0 ? 'high' : 'low'}`);
      else if (r.tooLow) add(1.5 + Math.abs(it.cents) / 100, `${r.ar} is ${amount} (${it.cents > 0 ? '+' : ''}${it.cents} cents). It is lower than string ${r.string}: no string to tune.`, r.i, null, 'spacing', `pitch:${r.key}:${it.cents > 0 ? 'high' : 'low'}`);
      else add(1.5 + Math.abs(it.cents) / 100, `String ${r.string} (${r.ar}) is ${it.cents > 0 ? 'sharp' : 'flat'} by ${Math.abs(it.cents)} cents. Tune it.`, r.i, r.string, 'spacing', `tune:${r.string}`);
    }
    if (opts.judgeTiming !== false && it.lengthRatio != null && it.status === 'ok' && Math.abs(it.lengthDiff) > 0.2) {
      if (it.lengthRatio > 1.7) add(1.4 + Math.min(1, it.lengthRatio / 4), `You held ${r.ar} too long. Move on to the next note sooner.`, r.i, null, 'timing', `long:${r.key}`);
      else if (it.lengthRatio < 0.55) add(1.4 + Math.min(1, 1 / it.lengthRatio / 4), `${r.ar} was rushed. Let it ring a bit longer.`, r.i, null, 'timing', `short:${r.key}`);
    }
    if (!steady && opts.judgeTiming !== false && opts.mode === 'along' && it.status === 'ok' && Math.abs(it.dt) > 0.15) {
      add(1.2 + Math.min(1, Math.abs(it.dt)), `${r.ar} came ${it.dt > 0 ? 'late' : 'early'}.`, r.i, null, 'timing', `dt:${r.key}:${it.dt > 0 ? 'late' : 'early'}`);
    }
  }
  const quickMissed = items.filter((it) => it.ref.quick && !it.ref.rep && it.status === 'missed').length;
  if (quickMissed >= 2) add(1.0, `${quickMissed} quick notes were not heard clearly. Pick them a little stronger.`, null, null, 'phrase', 'quick');
  const realExtras = extras.filter((e) => !e.legato);
  if (realExtras.length >= 3 && realExtras.length >= 0.15 * items.length) add(1.3, `${realExtras.length} extra notes. Fine if you meant them.`, null, null, 'phrase', 'extras');
  const slides = extras.filter((e) => e.legato);
  if (slides.length) add(1.1, `Some notes slid into each other. Lift the finger cleanly before the next note.`, null, null, 'phrase', 'slides');

  // one tuning message per string (a "check the tuner" and a "string is sharp" would repeat each other)
  const byString = new Map();
  for (const t of tips) if (t.tuneString) { const o = byString.get(t.tuneString); if (!o || o.weight < t.weight) byString.set(t.tuneString, t); }
  const kept = tips.filter((t) => !t.tuneString || byString.get(t.tuneString) === t);
  // merge repeats of the same problem on the same note
  const seen = new Map();
  for (const t of kept) {
    const k = t.text.replace(/\(.*?\)|\d+/g, '');
    if (!seen.has(k) || seen.get(k).weight < t.weight) seen.set(k, t);
  }
  const all = [...seen.values()].sort((a, b) => b.weight - a.weight);
  if (!TIPS_MAX) return all;
  // TIPS_MAX (2026-12-11 critique F7: 5.1 tips a take, up to 6, on 4-7 s takes): at most 3, in Abu Rami's order (spacing,
  // then timing, then the phrase), the strongest of each kind first, never two about the same note
  const order = { spacing: 0, timing: 1, phrase: 2 }, notes = new Set(), out = [];
  for (const t of all.slice().sort((a, b) => order[a.kind] - order[b.kind] || b.weight - a.weight)) {
    if (t.refIdx != null && notes.has(t.refIdx)) continue;
    if (t.refIdx != null) notes.add(t.refIdx);
    out.push(t); if (out.length >= TIPS_MAX) break;
  }
  return out;
}

// WEAK_WRONG (2026-12-11, the usability critique F6: a whole tone too high in Slowly got no mark when it reached the lesson as a
// WEAK onset, i.e. with a small level jump while the note before still rang). A weak onset is never a mistake by default
// (Listener: swells, talk, knocks). It counts as a wrong note only when all of these hold: 1 to 3.5 half steps from the
// note asked (a clear wrong note, not a near miss and not an octave), not the pitch (or an octave / octave and a fifth) of
// anything heard in the RING_S seconds before (a string still ringing or picked again), and a real pick's click and jump
// (rise and level jump at least RISE / LVL dB).
// MEASURED 2026-12-11 (tools/lab/ui-tests/lesson-replay.cjs + lesson-wrongnote.mjs, every onset of a recording through the
// lesson's own Listener): his 36 Slowly takes (779 weak onsets, 611 with a confirmed target) and 45 takes of 2026-12-10/11
// (104 weak) give 17 + 1 candidates with no floor, 6 + 1 at rise 6 / jump 3, 2 at 20 / 10, 0 from 30 / 15 up. But the
// virtual player's wrong note (the app's synthesized oud) is weak by the KNOCK gate (rise ~50, jump ~31), and at every floor
// that reaches it the made clips give knocks 20 of 20 and talk 15-32 weak onsets of that strength. No floor marks his takes
// zero times AND leaves knocks and talk alone, so js/app.js does not use it (judging unchanged; its switch was deleted 2026-12-12). A real wrong
// pick reaches Slowly as a normal onset and is already marked (virtual player, a wrong note after the low فا: marked).
export const WEAK_WRONG = { min: 0.9, max: 3.5, ringS: 2.5, rise: 6, lvl: 3 };
export function weakWrong(p, n, before = []) {
  if (!p || !n || p.legato || n.midi == null || p.midi == null) return false;
  const d = p.midi - n.midi, ad = Math.abs(d);
  if (ad < WEAK_WRONG.min || ad > WEAK_WRONG.max || pitchMatch(p.midi, n)) return false;
  if (before.some((q) => p.t - q.t <= WEAK_WRONG.ringS && [0, 12, -12, 24, -24, 19.02, -19.02].some((k) => Math.abs(p.midi - q.midi - k) < 0.6))) return false;
  return p.rise != null && p.rise >= WEAK_WRONG.rise && p.lvl != null && p.lvl >= WEAK_WRONG.lvl;
}

// SAME_FAULT (2026-12-12, the teaching critique F7 / fix 8: he looped one 5-note line 11 times with the same two tips): the
// one fault a teacher would name first, in Abu Rami's order, as a key that is equal when the fault is the same. Spacing: the
// note furthest off (close or far, or a wrong note under a half step and a half away) and its direction; timing (In time):
// steady late or early; phrase: the first note missed or wrong. Works on analyzeTake's items and on a saved take's items.
export function topFault(items, mode = 'along') {
  const main = (items || []).filter((it) => !(it.grace || (it.ref && it.ref.grace)));
  const ar = (it) => (it.ref ? it.ref.ar : it.ar);
  const off = main.filter((it) => it.status === 'ok' && it.cents != null && Math.abs(it.cents) > GRADE.right)
    .sort((a, b) => Math.abs(b.cents) - Math.abs(a.cents))[0];
  const near = main.find((it) => it.status === 'wrong' && it.semis != null && Math.abs(it.semis) < 1.6);
  if (off) return { kind: 'spacing', ar: ar(off), dir: off.cents < 0 ? 'low' : 'high', key: `spacing:${ar(off)}:${off.cents < 0 ? 'low' : 'high'}`, it: off };
  if (near) return { kind: 'spacing', ar: ar(near), dir: near.semis < 0 ? 'low' : 'high', key: `spacing:${ar(near)}:${near.semis < 0 ? 'low' : 'high'}`, it: near };
  if (mode === 'along') {
    const ok = main.filter((it) => it.status === 'ok' && it.dt != null);
    const late = ok.filter((it) => it.dt > 0.12).length, early = ok.filter((it) => it.dt < -0.12).length;
    if (ok.length >= 2 && late >= 0.6 * ok.length) return { kind: 'timing', dir: 'late', key: 'timing:late' };
    if (ok.length >= 2 && early >= 0.6 * ok.length) return { kind: 'timing', dir: 'early', key: 'timing:early' };
  }
  const bad = main.find((it) => it.status === 'missed' || it.status === 'wrong');
  if (bad) return { kind: 'phrase', ar: ar(bad), key: `phrase:${ar(bad)}`, it: bad };
  return null;
}

