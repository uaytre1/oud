// BY_EAR core (the By ear builder, 2026-12-12): the pure parts of the By ear mode (js/by-ear.js), no page and no sound, so
// the unit tests (tools/ci/unit/by-ear.test.mjs) can run them in Node.
// The owner's request: a By ear mode beside Slowly and In time (find the hidden notes with higher / lower / right, a Hint
// that steps sound -> string -> finger, the note shown after 30 s, then the line blind 3 times with a 1.2 s peek, its
// contour, a bridge into the next line), a spaced review of the lines learned by ear (1 -> 3 -> 7 -> 14 days), and a
// 3-5 note maqam echo game.

export const RIGHT_TOL = 0.45;          // a note is right within 0.45 half step of the hidden note (the owner's number)
export const CLOSE_TOL = 1.6;           // under 1.6 half steps: "a little higher / lower" (the lesson's CLOSE_GENTLE bar)
export const REVEAL_S = 30;             // a hidden note shows itself after 30 s on it
export const PEEK_MS = 1200;            // a peek in Blind shows the names for 1.2 s
export const BLIND_ROUNDS = 3;          // the whole line blind, 3 times
export const HINTS = ['sound', 'scale', 'string', 'finger'];   // the Hint button, step by step (critique B4: the step heard, then how far in the scale)
export const REVIEW_DAYS = [1, 3, 7, 14];             // spaced review: a day, 3 days, a week, two weeks; then learned for good
export const GAME_MIN = 3, GAME_MAX = 5;               // the maqam echo game: phrases of 3 to 5 notes

// higher / lower / right for a pick at `midi` against the hidden note `want` (midi numbers, quarter tones as .5).
// The phone mic often hears a note an octave off, so the same note an octave away counts as right ("never punished for
// the mic", quality.md); `octave` says so.
export function judgePitch(midi, want, tol = RIGHT_TOL) {
  const d = midi - want;
  if (Math.abs(d) <= tol) return { verdict: 'right', d, octave: false, close: true };
  const o = d - 12 * Math.round(d / 12);
  if (Math.abs(d) > 6 && Math.abs(o) <= tol) return { verdict: 'right', d, octave: true, close: true };
  return { verdict: d < 0 ? 'higher' : 'lower', d, octave: false, close: Math.abs(d) < CLOSE_TOL };
}
// the words for a verdict, at most 4 (read at arm's length)
export function verdictWords(j) {
  if (j.verdict === 'right') return j.octave ? '✓ Right (other octave)' : '✓ Right';
  const arrow = j.verdict === 'higher' ? '↑' : '↓', word = j.verdict === 'higher' ? 'higher' : 'lower';
  return j.close ? `A little ${word} ${arrow}` : `${word[0].toUpperCase()}${word.slice(1)} ${arrow}`;
}

// ---- days (local calendar days as "YYYY-MM-DD", like the app's dayKey)
const pad = (n) => String(n).padStart(2, '0');
export const dayKeyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export function addDays(key, n) {
  const [y, m, d] = key.split('-').map(Number);
  return dayKeyOf(new Date(y, m - 1, d + n, 12));
}
export function daysBetween(a, b) {
  const t = (k) => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((t(b) - t(a)) / 864e5);
}

// ---- spaced review (stored as oudcoach.byear.review: { key: item })
// stage k: the next review comes REVIEW_DAYS[k] days after the last one. Learned -> stage 0 (tomorrow). A passed review moves
// up one stage; passing the 14-day review ends it (done). A failed review goes back one stage (never below the first).
export function learnedItem(base, today) {
  return { ...base, stage: 0, learned: today, last: today, due: addDays(today, REVIEW_DAYS[0]), done: false, reviews: 0 };
}
export function reviewed(item, ok, today) {
  const reviews = (item.reviews || 0) + 1;
  if (ok) {
    const stage = item.stage + 1;
    if (stage >= REVIEW_DAYS.length) return { ...item, stage, last: today, due: null, done: true, reviews };
    return { ...item, stage, last: today, due: addDays(today, REVIEW_DAYS[stage]), done: false, reviews };
  }
  const stage = Math.max(0, item.stage - 1);
  return { ...item, stage, last: today, due: addDays(today, REVIEW_DAYS[stage]), done: false, reviews };
}
export const isDue = (item, today) => !!item && !item.done && !!item.due && item.due <= today;
export function dueList(all, today) {
  return Object.entries(all || {}).filter(([, it]) => isDue(it, today))
    .map(([key, it]) => ({ key, ...it })).sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : a.key < b.key ? -1 : 1));
}
// a review passes with at most one slip and no peek
export const reviewPassed = ({ misses = 0, peeks = 0 } = {}) => misses <= 1 && peeks === 0;
// "tomorrow", "in 3 days", "in a week", "in 2 weeks"
export function whenWords(days) {
  return days <= 1 ? 'tomorrow' : days === 7 ? 'in a week' : days === 14 ? 'in 2 weeks' : `in ${days} days`;
}

// ---- the line's contour: the up / down shape of its notes, no names
// midis: one per note; returns the points of a polyline in a w x h box (pad inside), a flat line in the middle. rtl: the
// first note on the right, as the line's chips read (right to left, like the lesson's strip)
// xs (optional): the x of each note given by the page (the centre of its chip, B6), else spread evenly
export function contourPoints(midis, w = 280, h = 56, pad = 8, rtl = false, xs = null) {
  if (!midis.length) return [];
  const lo = Math.min(...midis), hi = Math.max(...midis), span = Math.max(hi - lo, 4);   // 4 half steps at least: a small step looks small
  const mid = (lo + hi) / 2, n = midis.length;
  return midis.map((m, i) => ({
    x: +(xs && xs.length === n ? xs[i] : n === 1 ? w / 2 : rtl ? w - pad - (i * (w - 2 * pad)) / (n - 1) : pad + (i * (w - 2 * pad)) / (n - 1)).toFixed(1),
    y: +(h / 2 - ((m - mid) / span) * (h - 2 * pad)).toFixed(1),
  }));
}
// states: one per note, '' (hidden), 'ok' (found / played), 'now' (asked now), 'shown' (its name is on screen)
export function contourSVG(midis, states = [], { w = 280, h = 56, rtl = true, label = 'The shape of the line', xs = null } = {}) {
  const P = contourPoints(midis, w, h, 8, rtl, xs);
  const path = P.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join('');
  const dots = P.map((p, i) => `<circle class="bc-dot ${states[i] || ''}" cx="${p.x}" cy="${p.y}" r="${states[i] === 'now' ? 7 : 5}"/>`).join('');
  return `<svg class="be-contour" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}: ${shapeWords(midis)}"><path class="bc-line" d="${path}"/>${dots}</svg>`;
}
// the shape in words, for VoiceOver: "up, up, down, same"
export function shapeWords(midis) {
  const out = [];
  for (let i = 1; i < midis.length; i++) { const d = midis[i] - midis[i - 1]; out.push(Math.abs(d) < 0.25 ? 'same' : d > 0 ? 'up' : 'down'); }
  return out.join(', ') || 'one note';
}

// the bridge: the last 2 notes of this line and the first 2 of the next (fewer when a line is shorter)
export function bridgeOf(thisLine, nextLine) {
  if (!thisLine.length || !nextLine || !nextLine.length) return [];
  return [...thisLine.slice(-2), ...nextLine.slice(0, 2)];
}

// what a line asks for next: find its notes, then blind (round k of 3), then the bridge, then it is learned. A line of 1 or 2
// notes has nothing to find (its first note is given): it starts blind (critique B11)
export const FIND_MIN = 3;
export function nextPhase(lp = {}, hasBridge = false, count = FIND_MIN) {
  if (!lp.found && count >= FIND_MIN) return { phase: 'find' };
  if ((lp.blind || 0) < BLIND_ROUNDS) return { phase: 'blind', round: (lp.blind || 0) + 1 };
  if (hasBridge && !lp.bridged) return { phase: 'bridge' };
  return { phase: 'learned' };
}

// ---- the maqam echo game
// a small seeded random (tests and the same phrase on "again")
export function rng(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
// a phrase of `len` notes from a scale of `n` notes (indices, 0 = the home note): mostly steps, sometimes a skip of one,
// never the same note twice in a row, kept inside the scale; it starts low in the scale (the first five notes) and a phrase
// of 4 or more ends on the home note or the fifth note when it can reach one with a step
export function makePhrase(n, len, rand = Math.random) {
  if (n < 2) return Array.from({ length: len }, () => 0);
  const top = n - 1, out = [Math.floor(rand() * Math.min(5, n))];
  while (out.length < len) {
    const cur = out[out.length - 1], last = out.length === len - 1;
    let step = (rand() < 0.72 ? 1 : 2) * (rand() < 0.5 ? -1 : 1);
    if (last && len >= 4) { const home = [0, Math.min(4, top)].find((h) => h !== cur && Math.abs(h - cur) <= 2); if (home != null) { out.push(home); continue; } }
    let nx = cur + step;
    if (nx < 0 || nx > top) nx = cur - step;
    nx = Math.max(0, Math.min(top, nx));
    if (nx === cur) nx = cur === 0 ? 1 : cur - 1;
    out.push(nx);
  }
  return out;
}
// the level after a phrase: 2 clean in a row adds a note (up to 5); a phrase with 4 slips or more takes one away (down to 3)
export function nextLevel({ len, streak }, clean, misses) {
  if (clean) { const s = streak + 1; return s >= 2 && len < GAME_MAX ? { len: len + 1, streak: 0 } : { len, streak: s }; }
  return { len: misses >= 4 && len > GAME_MIN ? len - 1 : len, streak: 0 };
}
// the maqam's scale as note keys, up from the home note (js/songs/maqamat.js: its first two lines are the scale going up)
export function scaleKeys(maqamVersion) {
  if (!maqamVersion || !maqamVersion.lines) return [];
  return [...maqamVersion.lines[0], ...maqamVersion.lines[1]].filter((k, i, a) => a.indexOf(k) === i);
}

// "1 note", "3 notes" (critique B11: "1 notes")
export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// ---- long lines (critique B1): a line of more than 12 notes is worked in parts of at most 8 (an upload's long line); the
// chips and the contour show one part at a time, never two rows
export const PART_MAX = 12, PART_SIZE = 8;
export function partsOf(n) {
  if (n <= PART_MAX) return [[0, n]];
  const k = Math.ceil(n / PART_SIZE), size = Math.ceil(n / k), out = [];
  for (let a = 0; a < n; a += size) out.push([a, Math.min(n, a + size)]);
  return out;
}
export const partAt = (n, i) => { const P = partsOf(n); return P.find(([a, b]) => i >= a && i < b) || P[P.length - 1]; };

// ---- the echo game's key (critique B2: Nahawand on Sol was played on Do): the song's tonic from "Nahawand on Sol"
import { SHOW, maybeMaqam } from './notes.js';
const quarter = (m) => Math.round(m * 2) / 2;   // 51.3 (مي half-flat as played) is the quarter tone 51.5
export const LETTERS = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'];
export function tonicOf(maqamText) {
  // TONIC_SIGN (2026-12-12, build-arabic.md: "on Si♭" was read as Si natural): the sign after the letter is kept
  const m = /\bon\s+([A-Za-z]+)([♭♯#]?)/.exec(maqamText || ''); if (!m) return null;
  const t = m[1][0].toUpperCase() + m[1].slice(1).toLowerCase();
  return LETTERS.includes(t) ? t + (m[2] === '#' ? '♯' : m[2]) : null;
}
export const letterOf = (note) => { const m = /^(Do|Re|Mi|Fa|Sol|La|Si)/.exec((note && note.name) || ''); return m ? m[1] : null; };
/** how the game names its scale: `name` in the title, `family` in the hint "2 notes up in Bayati" (MAYBE_GAME) */
export function gameNames(song, family, home) {
  const maybe = SHOW.MAYBE_GAME && maybeMaqam(song);
  return { family: maybe ? 'the scale' : family, name: `${maybe ? 'Possible ' : ''}${family} on ${home}` };
}
/** the maqam's notes in the song's own key (HOME_SCALE): its version on that home when there is one, else the family's scale moved there */
export function hintNotes(song, maq, family, notes) {
  const t = tonicOf(song.maqam), exact = t && maq.versions.find((x) => x.id === `${family}-${t.toLowerCase()}`), v = exact || maq.versions.find((x) => x.id === family); if (!v) return [];
  const keys = [...new Set([...v.lines[0], ...v.lines[1]])].filter((k) => notes[k]);
  return exact || !t || notes[keys[0]].name.split(' ')[0] === t ? keys.map((k) => ({ ...notes[k], key: k })) : transposeScale(keys, notes, t);
}
// the scale `keys` (NOTES keys, the home note first) moved so its home note is `tonic` (a letter: 'Sol'), at or above the
// scale's own home note; each step goes to the NOTES key at that pitch (within a sixth of a tone; quarter tones .3 / .5) with
// the letter it moved to (فا♯ not صول♭). Returns note objects with their key; [] when a step has no key at that pitch.
export function transposeScale(keys, notes, tonic) {
  const first = notes[keys[0]]; if (!first || !tonic) return keys.map((k) => ({ ...notes[k], key: k }));
  const letter = tonic.replace(/[♭♯]$/, ''), acc = tonic.endsWith('♭') ? -1 : tonic.endsWith('♯') ? 1 : 0;
  const from = LETTERS.indexOf(letterOf(first)), to = LETTERS.indexOf(letter); if (from < 0 || to < 0) return [];
  if (from === to && !acc && Math.abs(first.midi - Math.round(first.midi)) < 0.01 && ((Math.round(first.midi) % 12) + 12) % 12 === { Do: 0, Re: 2, Mi: 4, Fa: 5, Sol: 7, La: 9, Si: 11 }[letter]) return keys.map((k) => ({ ...notes[k], key: k }));
  const base = ({ Do: 0, Re: 2, Mi: 4, Fa: 5, Sol: 7, La: 9, Si: 11 }[letter] + acc + 12) % 12;
  let tm = Math.round(first.midi) - (((Math.round(first.midi) % 12) + 12) % 12) + base; if (tm < first.midi - 0.01) tm += 12;
  const shift = tm - first.midi, steps = (to - from + 7) % 7, all = Object.entries(notes);
  const out = [];
  for (const k of keys) {
    const n = notes[k], want = n.midi + shift, letter = LETTERS[(LETTERS.indexOf(letterOf(n)) + steps) % 7];
    const fits = (x) => Math.abs(x.midi - want) <= 0.36 && (!SHOW.HOME_SCALE || Math.abs(first.midi - Math.round(first.midi)) > 0.01 || quarter(x.midi) === quarter(n.midi) + shift);
    const near = all.filter(([, x]) => fits(x) && !x.low).sort((a, b) => (letterOf(b[1]) === letter) - (letterOf(a[1]) === letter) || Math.abs(a[1].midi - want) - Math.abs(b[1].midi - want) || a[1].string - b[1].string);
    const any = near.length ? near : all.filter(([, x]) => fits(x)).sort((a, b) => (letterOf(b[1]) === letter) - (letterOf(a[1]) === letter));
    if (!any.length) return [];
    out.push({ ...any[0][1], key: any[0][0] });
  }
  return out;
}

// ---- critique B4 (c): a hint between the sound and the string: how many notes of the maqam's scale up or down from the last
// note found. scale: the scale's midis (one octave up from the home note; the octave note may be there too)
export function scaleSteps(scale, from, to, tol = 0.35) {
  const pcs = [...new Set((scale || []).map((m) => +m.toFixed(2)))].sort((a, b) => a - b).filter((m, i, a) => i === 0 || Math.abs(m - a[0] - 12) > tol);
  if (pcs.length < 5) return null;
  const deg = (m) => { for (let i = 0; i < pcs.length; i++) { const d = (m - pcs[i]) / 12, o = Math.round(d); if (Math.abs(m - pcs[i] - 12 * o) <= tol) return o * pcs.length + i; } return null; };
  const a = deg(from), b = deg(to);
  return a == null || b == null ? null : b - a;
}
export function stepWords(k, name = 'the scale') {
  if (k === 0) return 'The same note again';
  const n = Math.abs(k);
  return `${n === 1 ? 'The next note' : `${n} notes`} ${k > 0 ? 'up' : 'down'} in ${name}`;
}
