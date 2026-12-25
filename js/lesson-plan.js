// A short lesson made from local practice results. Items use the same routes as free practice.
export function joinedAfter(line) {
  const match = /^join-(\d+)$/.exec(String(line));
  return match ? Number(match[1]) : 0;
}

export function notesForSection(notes, line) {
  const join = joinedAfter(line);
  return line === 'all' ? notes : notes.filter(n => join ? n.line === join || n.line === join + 1 : n.line === line);
}

export const practiceSpeeds = [0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1];   // LOOP_GUIDE: 10% steps when Loop speeds up

export function planLesson({ song, version, pass, lines, get, warmup, hard, hasPractised }) {
  const learned = row => Boolean(row.time && (row.time.pass ?? row.time.score >= 70));
  const progress = Array.from({ length: lines }, (_, i) => get(i + 1));
  const next = progress.findIndex(row => !learned(row));
  const weakest = progress.reduce((worst, row, index) => {
    const score = p => p.recent ? Math.min(p.recent.notes, p.recent.timing) : p.time?.score ?? 100;
    return score(row) < score(progress[worst]) ? index : worst;
  }, 0);
  const line = (next < 0 ? weakest : next) + 1, row = progress[line - 1];
  const performance = row.recent || row.time;
  const items = [];
  const add = (source, mode, section, title, reason, minutes) =>
    items.push({ ...source, mode, section, title, reason, minutes });
  const goal = { song, version, pass };
  const shaky = performance && performance.notes < 80;
  add(warmup, 'slow', 1, hasPractised ? 'Warm up' : 'Your first four strokes',
    warmup.version === 'four-fingers' ? 'Warm up all four fingers on string 3.'
      : hasPractised ? 'Warm up with fingers 1 and 2.' : 'Follow the highlighted string, one stroke at a time.', 1);
  if (hard) add(hard, 'slow', 1, 'Your hard notes', 'A short drill from notes you’ve missed.', 2);
  if (!row.heard) add(goal, 'listen', line, `Listen · line ${line}`, 'Hear the rhythm and watch where the notes land.', 1);
  if (!row.slow || shaky) {
    add(goal, 'slow', line, `Slowly · line ${line}`, shaky ? 'Give the notes another pass before adding speed.' : 'The coach waits for every note.', 3);
  } else if (row.slow === 3 && (!performance || performance.notes >= 80)) {
    add(goal, 'ear', line, `By ear · line ${line}`, 'You know the notes. Try finding them after hearing the phrase.', 2);
  }
  const lastSpeed = Number.isFinite(performance?.speed) ? performance.speed : 0.5;
  const timingNeedsHelp = performance?.timing != null && performance.timing < 70;
  const suggestedSpeed = timingNeedsHelp || shaky
    ? practiceSpeeds.reduce((slower, speed) => speed < lastSpeed ? speed : slower, practiceSpeeds[0])
    : performance && (performance.notes ?? 0) >= 80 && (performance.timing ?? 100) >= 70
      ? practiceSpeeds.find(speed => speed > lastSpeed) ?? 1
      : 0.5;
  const target = `Line ${line} · ${Math.round(suggestedSpeed * 100)}% speed.`;
  const reason = timingNeedsHelp
    ? `${target} Focus on the beat. Last take: ${performance.timing}% on time.`
    : shaky ? `${target} Focus on clean picks. Last take: ${performance.notes}% of notes right.`
      : `${target} Put the notes and rhythm together.`;
  add(goal, 'time', line, `In time · line ${line}`, reason, 3);
  items.at(-1).speed = suggestedSpeed;
  const left = line > 1 && learned(progress[line - 2]) ? line - 1
    : line < lines && learned(progress[line]) ? line : 0;
  if (left) add(goal, 'time', 'join-' + left, 'Join the two lines', 'Keep playing through the change from one line to the next.', 2);
  return items;
}

// PASS_HOLDS (2026-12-12, the teaching critique F4 / fix 6: one Slowly run with any number of mistakes ticked a path step,
// and In time passed at 40% speed): rungs that hold weight, one rule shown on the card and used for the ticks.
// Slowly: two runs in a row with at most one mistake (a wrong or skipped note, or a note 60 cents or more off).
// In time: a clean take (notes 80%, on time 70%) at 80% speed or more. Stars by speed: 60% ★, 80% ★★, full ★★★.
export const PASS = { slowRuns: 2, slowMistakes: 1, timeSpeed: 0.8, notes: 80, timing: 70 };
export const slowRunOk = ({ mistakes = 0, skipped = 0 } = {}) => !skipped && mistakes <= PASS.slowMistakes;
export const nextSlowRun = (prev, ok) => (ok ? (prev || 0) + 1 : 0);
export const slowPassed = (runs) => (runs || 0) >= PASS.slowRuns;
export const timeClean = ({ notes, timing }) => notes >= PASS.notes && (timing == null ? 100 : timing) >= PASS.timing;
export const timePassed = ({ notes, timing, speed }) => timeClean({ notes, timing }) && speed >= PASS.timeSpeed - 1e-9;
export const timeStars = (speed) => (speed >= 1 - 1e-9 ? 3 : speed >= 0.8 - 1e-9 ? 2 : speed >= 0.6 - 1e-9 ? 1 : 0);
export const PASS_TEXT = { slow: 'Pass: 2 runs in a row, at most 1 mistake', time: 'Pass: 80% speed · 80% notes · 70% on time',
  slowShort: 'Pass: 2 good runs in a row', timeShort: 'Pass: clean at 80% speed' };
// SAME_FAULT: how many takes in a row (ending with this one) had the same first fault; the loop stops at SAME_FAULT_N
export const SAME_FAULT_N = 3;
export function faultRun(history, key) {
  if (!key) return 0;
  let k = 0; for (let i = history.length - 1; i >= 0 && history[i] === key; i--) k++;
  return k;
}
// CLEAN_TRUE (25 December 2026): In time a round counts from 80 % of the notes (PASS, settled), but the loop then also said "Clean! Faster: 60%"
// with a wrong note in it, so the player never heard which one. "Clean" is now said only when every note was right; else the word names the
// note first, and the round still goes on as before. OFF (false) = build 952.
export const CLEAN_TRUE = true;
// SPEED_KEPT (25 December 2026, a fresh reviewer): after a clean round at 50 % the loop goes on at 60 %, but after closing the app In time offered 50 % again, because
// only a round at 80 % or more counts as passed. A clean round now leads on to the next speed there too. OFF (false) = build 971.
export const SPEED_KEPT = true;
/** the speed In time opens with. best: the line's best round { speed, pass, notes, timing } or null; faster: the next speed up */
export const openSpeed = (best, faster) => (!best ? 0.5 : best.pass || (SPEED_KEPT && best.notes >= 80 && (best.timing == null || best.timing >= 70)) ? faster(best.speed) : best.speed);
// ROUND_SAYS (25 December 2026, a fresh reviewer): after an In time round the loop said only "Watch دو", for a wrong note and for one not heard alike, and
// after a silent round nothing. Now "Heard ري · play دو" (the words of Slowly), "دو not heard", "Nothing heard · move closer". OFF (false) = build 969.
export const ROUND_SAYS = true;
// MIXED_TONE (25 December 2026, a fresh reviewer): a right دو plucked while صول rang was first heard as a mix of both (فا sharp) and got a red mark in 3 of 10 rounds; 0.18 s
// later the same sound was heard right, but that correction came as a "slide" and was left out. Now it takes the waiting red mark away. It gives no tick, because the right
// tone can also be a string that rings on. OFF (false) = build 987.
export const MIXED_TONE = true, MIXED_S = 0.25;
/** pend: the pluck whose wrong verdict waits, slide: a new pitch without a pluck, fits(midi): is it the asked note */
export const settledRight = (pend, slide, fits) => MIXED_TONE && slide.t >= pend.t && slide.t - pend.t <= MIXED_S && !!fits(slide.midi);
// PASS_SEEN (25 December 2026, two fresh reviewers): Slowly goes on when a quick note was not heard and the next one was, but it gave the quick one a tick and said "Clean take,
// All 5 notes right", also when another note was played there. The lesson still goes on and the run still counts; the card has no tick and the result says "دو not heard".
// OFF (false) = build 986.
export const PASS_SEEN = true;
/** the words of a run without mistakes in which quick notes were passed over. names: those notes; right, of, unit: the count */
export const passWords = (names, right, of, unit) => ({ head: `${right} of ${of} ${unit} heard`, sub: `${[...new Set(names)].join(' · ')} not heard · ${names.length > 1 ? 'they are' : 'it is'} quick` });
// BEAT_SOFT (25 December 2026, a fresh reviewer: a softly plucked note that lay exactly on the beat was "not heard" in 10 of 11 rounds): In time left out every weak
// note near a tick, because the tick from the phone's speaker can wake a string that rings. A tick cannot make a tone that was not there: a weak note that was
// plucked, and whose tone (or its octave or twelfth) did not sound in the last BEAT_RING s, counts. OFF (false) = build 985.
export const BEAT_SOFT = true, BEAT_RING = 3;
/** n: a weak note near a tick { t, midi, plucked }, played: the notes heard before */
export const softOnBeat = (n, played = []) => BEAT_SOFT && n.plucked === true && !played.some((p) => n.t - p.t < BEAT_RING && n.t >= p.t && [0, 12, 19.02, 24].some((d) => Math.abs(Math.abs(p.midi - n.midi) - d) < 0.6));
// ROUND_COUNT (25 December 2026, a fresh reviewer: 9 of 70 results gave no reason): a clean round in the loop said only "Clean! Faster: 60%". Now "Clean! 7 of 7 · Faster: 60%".
// OFF (false) = build 978.
export const ROUND_COUNT = true;
/** the loop's line after a clean round. all: every counted note right; right, of: the count; next: the next speed in words */
export const roundLine = (all, right, of, next) => `${all ? 'Clean!' : 'Good!'} ${ROUND_COUNT && of > 0 ? `${right} of ${of} · ` : ''}Faster: ${next}`;
/** heard: the name of what sounded, asked: the note of the line */
export const heardPlay = (heard, asked) => (ROUND_SAYS && heard && heard !== asked ? `Heard ${heard} · play ${asked}` : `Watch ${asked}`);
/** the note to name after a round: items and extras (sounds that fit no note) as analyzeTake gives them. A wrong one before one not heard,
    before one off its place; null = every counted note right. A quick repeat the microphone may have missed is not counted and not named (the
    word is then "Good!"), unless another note sounded in its place */
export function noteToWatch(items, extras = [], name = () => null) {
  const main = items.filter((it) => !it.ref.grace), t = (it) => (it && it.played ? it.played.t : null);
  const other = (it) => {
    if (it.status !== 'missed') return false;
    const k = main.indexOf(it), from = t(main.slice(0, k).findLast(t)), to = t(main.slice(k + 1).find(t));
    return extras.find((x) => (from == null || x.t > from) && (to == null || x.t < to) && Math.abs(x.midi - it.ref.midi) > 0.75);
  };
  const bad = main.filter((it) => !(it.status === 'ok' && (it.grade == null || it.grade === 'right')));
  const wrong = bad.find((it) => it.status === 'wrong' || other(it)); if (wrong) return heardPlay(name((wrong.played || other(wrong) || {}).midi), wrong.ref.ar);
  const told = bad.filter((it) => !it.ref.rep), missed = told.find((it) => it.status === 'missed'); if (missed) return `${missed.ref.ar} not heard`;
  return told.length ? `${told[0].ref.ar} a little ${told[0].cents < 0 ? 'low' : 'high'}` : null;
}
// LINE_EDGE (2026-12-24, critic K3): Listen on a line of a recording (his uploads) always played the start of the NEXT line's first note
// (the end was that note itself, seen once a frame) and, on most lines, the last note of the line before. ON: the line fades out before
// the next note is struck and begins after the note before; a last note that is followed at once keeps all its time but the last 30 ms.
// On one phone: localStorage 'oudcoach.lineEdge' = 'true' / 'false'. Off: as it was.
export const LINE_EDGE = true;
export const lineEdgeOn = () => { let v = null; try { v = globalThis.localStorage?.getItem('oudcoach.lineEdge') ?? null; } catch (_) { v = null; } return v === null ? LINE_EDGE : v === 'true'; };
const EDGE = { LEAD: 0.2, FADE: 0.06, KEEP: 0.12, SAFE: 0.03 };   // s: end this long before the next note, fade, always keep this much of the last note (as heard); SAFE: never nearer to a foreign note (in the recording)
// where the sound of these notes begins (a) and ends (b, null = nothing follows) in the song's time; down: the length of the fade there.
// before, next: the notes on either side of them, or null
export function lineEdge(notes, before, next, speed) {
  const t = notes[0].t, last = notes[notes.length - 1].t;
  const a = before ? Math.max(t - 0.3, Math.min(t - EDGE.SAFE, Math.max(before.t + EDGE.SAFE, Math.min(t - 0.05, before.t + 0.12)))) : t - 0.3;
  const b = next ? Math.min(next.t - EDGE.SAFE, Math.max(last + EDGE.KEEP * speed, next.t - EDGE.LEAD * speed)) : null;
  return { a, b, down: next ? Math.max(0.001, Math.min(EDGE.FADE * speed, (b - last) / 3)) : 0 };
}
