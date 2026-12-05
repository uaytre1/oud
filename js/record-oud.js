// Guided Oud Sample Recorder (docs/memory/songs-and-audio/oud-sound.md).
// Lets the owner record clean, labeled single-note WAVs with zero talking:
// 1. Shows how strings 5 and 6 are tuned (any of the app's tunings; presets to change it) and runs a live open-string
//    tune check.
// 2. Walks through every string (thickest to thinnest), fingers 0–4, half-flats (مي½♭, سي½♭),
//    ↓ down (صد) ×3 and ↑ up (رد) ×3, plus fast alternating and tremolo extras on string 3.
// 3. Checks pitch live on every pluck, coaches in plain words, keeps only good takes,
//    supports multiple runs, and packs everything into one .zip (WAVs + manifest.json).

import { nameOf, NOTES, TUNING_PRESETS_6, STRING5_OPTIONS, STRING6_OPTIONS } from './notes.js';
import { analyzeFrame, frameSize, hzToMidi, latinName, IN_TUNE, StringTracker } from './tuner.js';
import { loadPlucks, playPlucks, plucksReady } from './plucks.js';

const OUT_SR = 32000;          // 32 kHz mono 16-bit PCM WAV (clean, compact, matches oud-sound.md)
const PREROLL_S = 0.12;        // keep 120 ms before onset so pick attack is never clipped
const RING_S = 2.6;            // capture 2.6 s after onset for single notes
const FAST_S = 4.0;            // 8x fast alternating capture duration
const TREM_S = 5.5;            // 5 s tremolo capture duration
const CHECK_START_S = 0.08;    // skip initial pick transient when checking pitch
const CHECK_END_S = 0.52;      // evaluate pitch within first ~0.5 s
const OPEN_TOL = 15;           // cents tolerance for open strings
const FINGER_TOL = 35;         // cents tolerance for fingered notes (matches oud-sound.md)
const HF_TOL = 30;             // cents tolerance for half-flats (مي½♭, سي½♭)

const median = (a) => {
  if (!a.length) return null;
  const s = [...a].sort((x, y) => x - y), k = s.length >> 1;
  return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2;
};

// SHOW_HOW (2026-12-05, wish 10, the owner: "It guided me, and I am a beginner ... You need to show me how. And tremolos
// I can't do good"): every step that asks for a STROKE PATTERN (fast picks, tremolo, the test phrases "x4 fast",
// "8 tremolo strokes", "8 times ... two a second") showed one line of text and "Hear" played one pluck. Now its card shows
// two short lines and a risha guide (down and up arrows lit in turn at a slow, steady pace: follow the light), "Hear"
// plays the pattern in his own plucks, and while it records the card counts down "Keep going · N s". Note steps unchanged.
const SHOW_HOW = true;
export function howFor(step, strs) {
  if (!SHOW_HOW || !step || step.kind !== 'extra') return null;
  const t = step.extraType === 'test' ? step.tag : step.extraType;
  const at = (n, pace, midi, string, t0 = 0) => Array.from({ length: n }, (_, k) => ({ t: t0 + k / pace, dur: 1 / pace + 0.3, midi, string }));
  const m = step.midi, s = step.string;
  if (t === 'tremolo') return { lines: ['One string, tiny strokes ↓↑↓↑', 'Slow and even is fine'], beats: 0, pace: 4, ex: at(12, 4, m, s) };
  if (t === 'fast8') return { lines: ['8 strokes: down, up, down, up', 'Follow the light'], beats: 8, pace: 4, ex: at(8, 4, m, s) };
  if (t === 'test_repeat4') return { lines: ['4 strokes: down, up, down, up', 'Then let it ring'], beats: 4, pace: 4, ex: [...at(4, 4, m, s), ...at(4, 4, m, s, 2.5)] };
  if (t === 'test_tremolo') return { lines: ['8 small strokes ↓↑, then stop', 'Do it three times'], beats: 8, pace: 4, ex: [0, 3, 6].flatMap((t0) => at(8, 4, m, s, t0)) };
  // FORM 2: the other test phrases: what to play in plain words, and Hear plays the phrase in his plucks (no risha guide:
  // beats null). A slide and the song's line cannot be played by plucks: lines only, Hear plays the first note.
  const s2 = strs.find((x) => x.n === 2), s4 = strs.find((x) => x.n === 4), s5 = strs.find((x) => x.n === 5);
  const seq = (ms, gap, t0 = 0, gains = null) => ms.map(([mm, st], k) => ({ t: t0 + k * gap, dur: gap + 0.4, midi: mm, string: st, ...(gains ? { gain: gains[k % gains.length] } : {}) }));
  const bay = [[m, s], [m + 1.3, s], [m + 3, s], [m + 5, s]];
  if (t === 'test_slow_fast') return { lines: ['ري مي½♭ فا صول, slowly', 'Then the same four, fast'], beats: null, ex: [...seq(bay, 1), ...seq(bay, 0.25, 4.6)] };
  if (t === 'test_soft') return { lines: ['ري مي½♭ فا صول', 'Loud, soft, loud, soft'], beats: null, ex: seq(bay, 0.9, 0, [0.95, 0.3]) };
  if (t === 'test_slide') return { lines: ['Pluck ري once', 'Slide the finger up to مي½♭'], beats: null, ex: null };
  if (t === 'test_low_then_mid' && s5) return { note: s5.ar, neck: [5, 0, [[3, 2]]], lines: ['String 5 once, let it ring', 'Then فا on S3, four times'], beats: null, ex: [{ t: 0, dur: 6, midi: s5.midi, string: 5 }, ...seq([[m + 3, s], [m + 3, s], [m + 3, s], [m + 3, s]], 0.8, 1.2)] };
  if (t === 'test_bass_melody' && s4 && s2) return { note: 'لا', neck: [4, 0, [[2, 1]]], lines: ['Open لا with لا on S2', 'Together, four times, slowly'], beats: null,
    ex: [0, 1.2, 2.4, 3.6].flatMap((t0) => [{ t: t0, dur: 1.2, midi: s4.midi, string: 4 }, { t: t0 + 0.02, dur: 1.2, midi: s2.midi + 2, string: 2 }]) };
  if (t === 'test_ring_under' && s4 && s2) return { note: 'لا', neck: [4, 0, [[2, 1]]], lines: ['Open لا once, let it ring', 'Then لا صول لا on S2'], beats: null,
    ex: [{ t: 0, dur: 5, midi: s4.midi, string: 4 }, ...seq([[s2.midi + 2, 2], [s2.midi, 2], [s2.midi + 2, 2]], 0.8, 1.2)] };
  if (t === 'test_hob_eih' && s2) {
    const five = [[s2.midi + 4, 2], [s2.midi + 5, 2], [s2.midi + 2, 2], [s2.midi, 2], [m, s]];
    return { note: 'سي', neck: [2, 3, [[3, 0]]], lines: ['سي دو لا صول ري, slowly', 'Then the same five, fast'], beats: null, ex: [...seq(five, 1), ...seq(five, 0.3, 5.6)] };
  }
  if (t === 'test_bayati_updown') {
    const up = [...bay, [m + 7, s], [m + 8, s], [m + 10, s], [m + 12, s]];
    return { lines: ['The Bayati scale on ري, up', 'Then back down, slowly'], beats: null, ex: seq([...up, ...up.slice(0, -1).reverse()], 0.7) };
  }
  if (t === 'test_hob_eih_line') return { note: 'سي', neck: [2, 3, [[3, 0]]], lines: ['Line 1 of حب إيه, slowly', 'As the song plays it, twice'], beats: null, ex: null };
  if (t === 'test_same_again') {
    const s2 = strs.find((x) => x.n === 2);
    return { neck: [3, 0, [[2, 1]]], lines: ['ري ×8, then لا ×8', 'Follow the light'], beats: 8, pace: 2, ex: [...at(8, 2, m, s), ...(s2 ? at(8, 2, s2.midi + 2, 2, 4.5) : [])] };
  }
  return null;
}

// Build Fable's exact sequence from docs/memory/songs-and-audio/oud-sound.md
export function buildPlan(strings, mode = 'full') {
  const ordered = [...strings].sort((a, b) => b.n - a.n); // thickest -> thinnest
  // 'low' (owner, 2026-11-28: the full run "took too long"; his strings 5 and 6 had to be recorded again): only strings
  // 5 and 6, then 8 fast picks on every open string (the fast-pick sound of each string comes from real playing).
  const list = mode === 'quick' ? ordered.filter((s) => s.n === 3) : mode === 'low' ? ordered.filter((s) => s.n >= 5) : ordered;
  const steps = [];
  const addNote = (s, finger, midi, ar, label, opts = {}) => {
    for (const stroke of opts.strokes || ['down', 'up']) {
      for (let rep = 1; rep <= (opts.reps || 3); rep++) {
        steps.push({
          kind: 'note',
          string: s.n,
          stringAr: s.ar,
          finger,
          midi,
          ar,
          label,
          stroke,
          rep,
          totalReps: opts.reps || 3,
          halfFlat: !!opts.halfFlat,
          tag: opts.tag || `s${s.n}_f${finger}`,
        });
      }
    }
  };
  const extra = (s, type) => steps.push(type === 'fast8'
    ? { kind: 'extra', extraType: 'fast8', string: s.n, stringAr: s.ar, finger: 0, midi: s.midi, ar: s.ar,
      label: `String ${s.n} · open · 8× fast صد رد`, stroke: 'alt', rep: 1, totalReps: 1, tag: `s${s.n}_open_fast8`, dur: FAST_S }
    : { kind: 'extra', extraType: 'tremolo', string: s.n, stringAr: s.ar, finger: 0, midi: s.midi, ar: s.ar,
      label: `String ${s.n} · open · 5 s tremolo`, stroke: 'trem', rep: 1, totalReps: 1, tag: `s${s.n}_open_tremolo`, dur: TREM_S });

  // 'needed' (owner, 2026-11-28: "make record my oud for the specific stuff you need, not the whole run, and for my
  // friend whose oud is 5 strings ... tremolos and a couple of stuff"). 6 strings: only the positions graded "record
  // again" (tools/lab/oud/grade_plucks.py, docs/memory/songs-and-audio/oud-sound.md "Grading plucks"), then 8 fast picks
  // and a 5 s tremolo on every open string. 5 strings (a friend's oud): every open string down x3 and up x3, 8 fast
  // picks and a 5 s tremolo.
  // Revised the same day (owner: "don't make it long ... so he finishes it ... I don't think you can use the tremolos
  // ... include stuff that will actually benefit you for studying them or testing the new system or improving Mirror"):
  // short: 2 down + 2 up; no tremolo samples; then 5 TEST PHRASES whose notes we know (ground truth for note
  // recognition: fast repeats, slow vs fast, soft notes, a slide, one tremolo), on string 3 (ري) and string 2 (صول).
  if (mode === 'needed') {
    const OFF = [0, 2, 3, 4, 5];
    const by = (n) => ordered.find((s) => s.n === n);
    if (ordered.length >= 6) {
      for (const [n, f] of [[6, 0], [6, 1], [6, 2], [6, 3], [6, 4], [5, 0], [5, 2]]) {   // graded "record again", the worst
        const s = by(n); if (!s) continue; const m = s.midi + OFF[f];
        addNote(s, f, m, nameOf(m).ar, `String ${n} · ${f ? 'finger ' + f : 'open'}`, { reps: 2 });
      }
      // Added 2026-11-30 (owner: "be more strict on the plucks ... update my record my oud so that I can do that
      // easily"). tools/lab/oud/audit_plucks.py left no good take for the first three; the last three are notes the
      // songs use that have no pluck at all, so today they are other plucks shifted (docs/memory/songs-and-audio/oud-sound.md).
      for (const [n, up, f, tag, hf, where] of [[1, 2, 1, 's1_f1', '', 'finger 1'], [2, 3.3, 2, 's2_f2_hf', 'سي½♭', 'finger 2 (half-flat)'],
        [2, 5, 4, 's2_f4', '', 'finger 4'], [2, 1.5, 1, 's2_f1_hf', 'لا½♭', 'finger 1 (half-flat)'],
        [1, 7, 4, 's1_p7', '', 'high صول (hand moved up)'], [1, 9, 4, 's1_p9', '', 'high لا (hand moved up)']]) {
        const s = by(n); if (!s) continue; const m = s.midi + up;
        addNote(s, f, m, hf || nameOf(m).ar, `String ${n} · ${where}`, { reps: 2, halfFlat: !!hf, tag });
      }
    } else {
      for (const s of ordered) addNote(s, 0, s.midi, s.ar, `String ${s.n} · open`, { reps: 2 });
    }
    // Tremolo samples (owner, 2026-11-28: "put them in record my oud so I do them as what you need"): one real recorded
    // tremolo per tremolo note, played back as one sound (Codex + Claude: not stroke by stroke). أحب الليل 5-10 s needs
    // دو (string 1 open) and لا half-flat (string 2 finger 1). Tags s1_open_tremolo, s2_f1_hf_tremolo.
    for (const [n, f, up, tag] of [[1, 0, 0, 's1_open_tremolo'], [2, 1, 1.5, 's2_f1_hf_tremolo']]) {
      const s = by(n); if (!s) continue; const m = s.midi + up;
      steps.push({ kind: 'extra', extraType: 'tremolo', string: n, stringAr: s.ar, finger: f, midi: m, ar: nameOf(m).ar,
        label: `String ${n} · ${f ? 'finger ' + f : 'open'} · ${nameOf(m).ar} · 5 s tremolo`, stroke: 'trem', rep: 1, totalReps: 1, tag, dur: TREM_S });
    }
    const s3 = by(3), s5n = by(5);
    const lowKey = (m) => Object.keys(NOTES).filter((k) => Math.abs(NOTES[k].midi - m) < 0.01).sort((a, b) => (b.endsWith('L') - a.endsWith('L')) || a.length - b.length)[0] || nameOf(m).en;
    if (s3) {
      const T = [   // [tag, what to play (shown on screen), seconds, the notes played: the answer a recogniser must find]
        ['test_repeat4', 'ري ×4 fast: ↓↑↓↑ on string 3 open', 3.5, 're re re re'],
        ['test_slow_fast', 'ري مي½♭ فا صول slowly, then the same 4 fast', 9, 're miHF fa sol re miHF fa sol'],
        ['test_soft', 'ري مي½♭ فا صول: loud, soft, loud, soft', 6, 're miHF fa sol (2nd and 4th soft)'],
        ['test_slide', 'Pick ري, then slide up to مي½♭ without picking again', 4, 're then miHF by slide (one pick)'],
        ['test_tremolo', 'Tremolo on ري: 8 strokes, stop; three times', 7, 're tremolo 8 strokes x3 (counted: the answer key for tremolo rate)'],
        // 2026-11-30: the cases the upload analyzer gets wrong, played by him so the answers are known (tools/lab/exam)
        // string 5 as this oud has it (any tuning: in ري · صول it is صول); its answer key from the real pitch
        ['test_low_then_mid', `${s5n ? s5n.ar : 'فا'} once (string 5 open), let it ring, then فا on string 3 ×4`, 6, `${s5n ? lowKey(s5n.midi) : 'faL'} fa fa fa fa (the low one keeps ringing)`],
        ['test_bass_melody', 'Open لا (string 4) and لا on string 2 together, 4 times, slowly', 7, 'la + laL together x4 (the melody note is la)'],
        ['test_ring_under', 'Open لا (string 4) once, let it ring, then لا صول لا on string 2', 6, 'laL then la sol la over the ringing low la'],
        ['test_hob_eih', 'سي دو لا صول ري: slowly, then the same 5 fast', 9, 'si do la sol re, si do la sol re'],
        // 2026-11-30 (gate, the thinker's round 4): more phrases with known notes, so the exam has his own oud in it
        ['test_bayati_updown', 'ري مي½♭ فا صول لا سي♭ دو ري up, then back down, slowly; twice', 16, 're miHF fa sol la siB do reH do siB la sol fa miHF re, x2'],
        // line 1 of حب إيه Main as in the app (js/songs: 10 notes, 4.4 s at full speed): twice at about 60% is ~15 s
        ['test_hob_eih_line', 'The first line of حب إيه as in the app, slowly, twice', 16, 'si do la sol re faL fa fa fa fa, x2'],
        ['test_same_again', 'ري on string 3 open, 8 times, about two a second; then لا on string 2, 8 times', 10, 're x8, la x8'],
      ];
      T.forEach(([tag, say, dur, answer], k) => steps.push({ kind: 'extra', extraType: 'test', string: 3, stringAr: s3.ar, finger: 0,
        midi: s3.midi, ar: 'ري…', label: `Test ${k + 1} of ${T.length}`, say, answer, stroke: 'test', rep: 1, totalReps: 1, tag, dur }));
    }
    return steps;
  }

  for (const s of list) {
    // Open string
    addNote(s, 0, s.midi, s.ar, `String ${s.n} · open`);
    // Finger 1 (+2 semitones)
    const f1 = nameOf(s.midi + 2);
    addNote(s, 1, s.midi + 2, f1.ar, `String ${s.n} · finger 1`);
    // Half-flat مي½♭ on string 3 (51.3)
    if (s.n === 3) {
      addNote(s, 1, 51.3, 'مي½♭', 'String 3 · finger 1 (half-flat)', { halfFlat: true, tag: 's3_f1_hf' });
    }
    // Finger 2 (+3 semitones)
    const f2 = nameOf(s.midi + 3);
    addNote(s, 2, s.midi + 3, f2.ar, `String ${s.n} · finger 2`);
    // Half-flat سي½♭ on string 2 (58.3)
    if (s.n === 2) {
      addNote(s, 2, 58.3, 'سي½♭', 'String 2 · finger 2 (half-flat)', { halfFlat: true, tag: 's2_f2_hf' });
    }
    // Finger 3 (+4 semitones)
    const f3 = nameOf(s.midi + 4);
    addNote(s, 3, s.midi + 4, f3.ar, `String ${s.n} · finger 3`);
    // Finger 4 (+5 semitones)
    const f4 = nameOf(s.midi + 5);
    addNote(s, 4, s.midi + 5, f4.ar, `String ${s.n} · finger 4`);
  }

  if (mode === 'low') {
    for (const s of ordered) steps.push({ kind: 'extra', extraType: 'fast8', string: s.n, stringAr: s.ar, finger: 0, midi: s.midi, ar: s.ar,
      label: `String ${s.n} · open · 8× fast صد رد`, stroke: 'alt', rep: 1, totalReps: 1, tag: `s${s.n}_open_fast8`, dur: FAST_S });
    return steps;
  }
  // Two extras on string 3 (ري open)
  const s3 = ordered.find((s) => s.n === 3);
  if (s3) {
    steps.push({
      kind: 'extra',
      extraType: 'fast8',
      string: 3,
      stringAr: s3.ar,
      finger: 0,
      midi: s3.midi,
      ar: s3.ar,
      label: 'String 3 · open · 8× fast صد رد',
      stroke: 'alt',
      rep: 1,
      totalReps: 1,
      tag: 's3_open_fast8',
      dur: FAST_S,
    });
    steps.push({
      kind: 'extra',
      extraType: 'tremolo',
      string: 3,
      stringAr: s3.ar,
      finger: 0,
      midi: s3.midi,
      ar: s3.ar,
      label: 'String 3 · open · 5 s tremolo',
      stroke: 'trem',
      rep: 1,
      totalReps: 1,
      tag: 's3_open_tremolo',
      dur: TREM_S,
    });
  }
  return steps;
}

// Test recording (owner, 2026-12-02: "add it in the record my oud website"; .22 was rejected: "It isn't the same as the
// others ... they guided me step by step and they listened if it was correct or not. And it stopped itself. I didn't
// need to press because pressing makes sound"). So these are plan steps like Full and Quick: the same card, the same
// listener and pitch check, the same automatic save and next. The engine checks the FIRST pluck of a step and then
// records for the step's time, so a step of 4 plucks records them all but checks only the first (lead's marks file,
// 2026-12-02). Each step is saved with what was asked (note keys in order, strings, stroke count). The truth they give:
// ringing out, the same string again while it rings, a true upper note over a ringing low string (the octave pair),
// and sounds that are not playing. No tremolo, nothing fast, no run.
export function buildTestPlan(strings) {
  const by = (n) => strings.find((s) => s.n === n), low = [...strings].sort((a, b) => b.n - a.n)[0];
  const keyFor = (m) => Object.keys(NOTES).filter((k) => Math.abs(NOTES[k].midi - m) < 0.01).sort((a, b) => (b.endsWith('L') - a.endsWith('L')) || a.length - b.length)[0] || nameOf(m).en;
  const s1 = by(1), s2 = by(2), s3 = by(3), s4 = by(4), up = s2.midi + 2, x = (v, n) => Array(n).fill(v);
  const at = (n, f) => `String ${n} · ${f ? 'finger ' + f : 'open'}`;
  const steps = [];
  const note = (s, f, midi, o) => steps.push({ kind: 'note', test: true, string: s.n, stringAr: s.ar, finger: f, midi, ar: nameOf(midi).ar, label: at(s.n, f),
    stroke: 'test', rep: 1, totalReps: 1, halfFlat: false, ...o });
  // ex: what "Hear it first" plays in his plucks ({t, dur, midi, string})
  for (const s of [low, s3, s1]) note(s, 0, s.midi, { tag: `test_ring_s${s.n}`, pill: 'Pluck once · let it ring until silent', dur: 6,
    keys: [keyFor(s.midi)], strings: [s.n], strokes: 1, ex: [{ t: 0, dur: 4, midi: s.midi, string: s.n }] });
  for (const s of [s4, s3, s2]) note(s, 0, s.midi, { tag: `test_again_s${s.n}`, pill: 'Pluck 4 times, slowly · let each ring', dur: 6.5,
    keys: x(keyFor(s.midi), 4), strings: x(s.n, 4), strokes: 4, ex: [0, 1.2, 2.4, 3.6].map((t) => ({ t, dur: t === 3.6 ? 2.5 : 1.2, midi: s.midi, string: s.n })) });
  note(s2, 1, up, { tag: 'test_upper_alone', pill: 'Pluck 4 times, slowly', dur: 6,
    keys: x(keyFor(up), 4), strings: x(2, 4), strokes: 4, ex: [0, 1.2, 2.4, 3.6].map((t) => ({ t, dur: 1.2, midi: up, string: 2 })) });
  note(s4, 0, s4.midi, { tag: 'test_upper_over_s4', label: `${at(4, 0)}, then ${at(2, 1)}`, ar: `${s4.ar} ← ${nameOf(up).ar}`,
    pill: 'String 4 once, then string 2 · finger 1 four times', dur: 7.5, more: [[2, 1]],
    keys: [keyFor(s4.midi), ...x(keyFor(up), 4)], strings: [4, 2, 2, 2, 2], strokes: 5,
    ex: [{ t: 0, dur: 6, midi: s4.midi, string: 4 }, ...[1.2, 2.4, 3.6, 4.8].map((t) => ({ t, dur: 1.2, midi: up, string: 2 }))] });
  const quiet = (tag, ar, pill, dur, o) => steps.push({ kind: 'extra', extraType: 'test', test: true, string: 0, stringAr: '', finger: 0, midi: s3.midi, ar,
    label: 'No playing', stroke: 'test', rep: 1, totalReps: 1, tag, pill, say: pill, dur, keys: [], strings: [], strokes: 0, ex: null, ...o });
  quiet('test_quiet_talk', 'Talk', 'Talk for 5 seconds · do not touch the strings', 6, { sounds: 'voice' });
  quiet('test_quiet_knock', 'Knock', 'Knock the table 5 times, then the oud 5 times', 9, { sounds: 'table knocks then oud body knocks', knocks: 10 });
  return steps;
}

// Linear resample Float32Array to target sample rate and encode 16-bit mono WAV
function encodeWav16(samples, srcSr, dstSr = OUT_SR) {
  let pcm;
  if (srcSr === dstSr) {
    pcm = samples;
  } else {
    const ratio = srcSr / dstSr;
    const outLen = Math.max(1, Math.floor(samples.length / ratio));
    pcm = new Float32Array(outLen);
    for (let i = 0; i < outLen; i++) {
      const pos = i * ratio;
      const idx = Math.floor(pos);
      const frac = pos - idx;
      const a = samples[idx] || 0;
      const b = samples[Math.min(samples.length - 1, idx + 1)] || 0;
      pcm[i] = a + (b - a) * frac;
    }
  }
  // Gentle 15 ms fade-out at end to avoid clicks
  const fadeN = Math.min(Math.floor(dstSr * 0.015), pcm.length);
  for (let i = 0; i < fadeN; i++) pcm[pcm.length - 1 - i] *= i / fadeN;

  const buf = new ArrayBuffer(44 + pcm.length * 2);
  const v = new DataView(buf);
  const str = (off, s) => { for (let i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i)); };
  str(0, 'RIFF');
  v.setUint32(4, 36 + pcm.length * 2, true);
  str(8, 'WAVE');
  str(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);          // PCM
  v.setUint16(22, 1, true);          // mono
  v.setUint32(24, dstSr, true);
  v.setUint32(28, dstSr * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  str(36, 'data');
  v.setUint32(40, pcm.length * 2, true);
  for (let i = 0; i < pcm.length; i++) {
    const s = Math.max(-1, Math.min(1, pcm[i]));
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Uint8Array(buf);
}

// Compact fingerboard SVG showing the target string & finger (1..4, or open circle at nut)
function miniNeckSVG(stringNo, finger, count, halfFlat, more = []) {   // more: extra [string, finger] marks (one test step)
  const rows = count === 5 ? [5, 4, 3, 2, 1] : [6, 5, 4, 3, 2, 1];
  const W = 260, H = rows.length * 18 + 16;
  const xNut = 32, xEnd = W - 14;
  const fingerX = [xNut, 76, 122, 168, 214];
  let out = `<svg viewBox="0 0 ${W} ${H}" class="ro-neck-svg" aria-hidden="true">`;
  out += `<line x1="${xNut}" y1="8" x2="${xNut}" y2="${H - 8}" stroke="currentColor" stroke-width="3" opacity="0.5"/>`;
  rows.forEach((n, i) => {
    const y = 16 + i * 18;
    const extra = more.find((m) => m[0] === n), active = n === stringNo || !!extra, f = extra ? extra[1] : finger, hf = extra ? false : halfFlat;
    out += `<line x1="${xNut}" y1="${y}" x2="${xEnd}" y2="${y}" stroke="currentColor" stroke-width="${active ? 2.4 : 1}" opacity="${active ? 0.95 : 0.25}"/>`;
    out += `<text x="14" y="${y + 4}" font-size="11" text-anchor="middle" fill="currentColor" opacity="${active ? 1 : 0.45}">S${n}</text>`;
    if (active) {
      let cx = fingerX[Math.min(4, f)] || xNut;
      if (hf) cx -= 11; // slightly toward the nut
      if (f === 0) {
        out += `<circle cx="${xNut}" cy="${y}" r="6.5" fill="var(--bg)" stroke="var(--gold)" stroke-width="2.6"/>`;
      } else {
        out += `<circle cx="${cx}" cy="${y}" r="8" fill="var(--gold)"/>`;
        out += `<text x="${cx}" y="${y + 3.5}" font-size="10.5" font-weight="800" text-anchor="middle" fill="var(--on-gold)">${f}</text>`;
      }
    }
  });
  out += '</svg>';
  return out;
}

export function createOudRecorder({ $, el, audioCtx, playNote, strings, courses, setCourses, setString5Fa, setString5Midi, setString6Midi, toast, zipBlob }) {
  let phase = 'tune';          // 'tune' | 'record' | 'done'
  let mode = 'full';           // 'full' | 'quick'
  let runNo = 1;
  let plan = [];
  let idx = 0;
  let takes = [];              // [{ id, run, file, wav: Uint8Array, meta }]
  let tunedSet = new Set();    // string numbers confirmed in tune during Phase 0
  let tunedHold = { n: null, since: 0 };

  // Audio graph state
  let running = false;
  let stream = null, src = null, lp1 = null, lp2 = null, ana = null, proc = null, sink = null;
  let raf = 0, buf = null, sr = 48000;
  let tracker = null;

  // Ring buffer for pre-roll + active capture
  let ring = null, ringPos = 0;
  let floorDb = -75, lastFrameT = 0;
  let cap = null;              // active capture object
  let cooldownUntil = 0;
  let playAudioUrl = null, playAudioEl = null;

  const curStrings = () => strings();
  const isString5Fa = () => {
    const s5 = curStrings().find((s) => s.n === 5);
    return !!(s5 && s5.midi === 41);
  };

  function resetCapture() {
    cap = null;
    cooldownUntil = performance.now() / 1000 + 0.35;
  }

  function stopMic() {
    running = false;
    cancelAnimationFrame(raf);
    cap = null;
    if (proc) { proc.onaudioprocess = null; try { proc.disconnect(); } catch (_) {} proc = null; }
    if (sink) { try { sink.disconnect(); } catch (_) {} sink = null; }
    if (ana) { try { ana.disconnect(); } catch (_) {} ana = null; }
    if (lp2) { try { lp2.disconnect(); } catch (_) {} lp2 = null; }
    if (lp1) { try { lp1.disconnect(); } catch (_) {} lp1 = null; }
    if (src) { try { src.disconnect(); } catch (_) {} src = null; }
    if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; }
    updateMicButtons();
  }

  async function startMic() {
    if (running) { stopMic(); return; }
    try {
      const ctx = audioCtx();
      if (ctx.state === 'suspended') await ctx.resume();
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 },
      });
      sr = ctx.sampleRate;
      src = ctx.createMediaStreamSource(stream);
      lp1 = ctx.createBiquadFilter(); lp1.type = 'lowpass'; lp1.frequency.value = 2000; lp1.Q.value = 0.707;
      lp2 = ctx.createBiquadFilter(); lp2.type = 'lowpass'; lp2.frequency.value = 2000; lp2.Q.value = 0.707;
      ana = ctx.createAnalyser();
      const need = frameSize(sr);
      let n = 1024; while (n < need) n <<= 1;
      ana.fftSize = n;
      buf = new Float32Array(n);
      src.connect(lp1); lp1.connect(lp2); lp2.connect(ana);

      // Raw mono capture into rolling pre-roll buffer + active capture chunks
      const ringLen = Math.ceil(sr * PREROLL_S);
      ring = new Float32Array(ringLen);
      ringPos = 0;
      proc = ctx.createScriptProcessor(2048, 1, 1);
      sink = ctx.createGain(); sink.gain.value = 0;
      proc.onaudioprocess = (ev) => {
        const ch = ev.inputBuffer.getChannelData(0);
        if (cap && cap.recording) {
          const copy = new Float32Array(ch.length);
          copy.set(ch);
          cap.chunks.push(copy);
          cap.samples += ch.length;
        }
        // Always update rolling pre-roll ring
        for (let i = 0; i < ch.length; i++) {
          ring[ringPos] = ch[i];
          ringPos = (ringPos + 1) % ring.length;
        }
      };
      src.connect(proc); proc.connect(sink); sink.connect(ctx.destination);

      tracker = new StringTracker(curStrings());
      floorDb = -75;
      lastFrameT = performance.now() / 1000;
      cooldownUntil = lastFrameT + 0.3;
      running = true;
      updateMicButtons();
      loop();
    } catch (e) {
      toast('Microphone access is needed to tune and record.');
      stopMic();
    }
  }

  function snapshotPreRoll() {
    const out = new Float32Array(ring.length);
    const tail = ring.length - ringPos;
    out.set(ring.subarray(ringPos), 0);
    out.set(ring.subarray(0, ringPos), tail);
    return out;
  }

  function setStatus(state, text) {
    const msg = $('#roMsg');
    const card = $('#roCard');
    if (msg) msg.textContent = text;
    if (card) card.dataset.state = state; // 'idle' | 'listen' | 'ok' | 'warn'
  }

  // the risha guide (SHOW_HOW): arrows lit in turn at the step's pace; a counted pattern rests one second, then again
  let guideTimer = 0;
  function startGuide(how) {
    clearInterval(guideTimer);
    const g = $('#roGuide'); if (!g) return;
    const n = how.beats || 8, total = how.beats ? n + Math.round(how.pace) : n;
    g.innerHTML = Array.from({ length: n }, (_, k) => `<span>${k % 2 ? '↑' : '↓'}</span>`).join('');
    let i = 0;
    guideTimer = setInterval(() => { const sp = g.children; for (let k = 0; k < sp.length; k++) sp[k].classList.toggle('on', k === i % total); i++; }, 1000 / how.pace);
  }
  function stopGuide() { clearInterval(guideTimer); guideTimer = 0; }

  function setLevel(db) {
    const pct = Math.max(0, Math.min(100, ((db + 75) / 60) * 100));
    const bar = phase === 'tune' ? $('#roTuneLvl') : $('#roLvl');
    if (bar) bar.style.width = `${pct}%`;
  }

  // Pick the YIN candidate closest to targetMidi (handles 2nd/3rd harmonics on low strings cleanly)
  function pickCandidate(cands, targetMidi) {
    if (!cands || !cands.length) return null;
    let best = null, bestDist = 1e9;
    for (const c of cands) {
      const m = hzToMidi(c.f);
      const dist = Math.abs(m - targetMidi);
      if (dist < bestDist) { bestDist = dist; best = { midi: m, dist, d: c.d, k: c.k }; }
    }
    return best;
  }

  function loop() {
    if (!running) return;
    raf = requestAnimationFrame(loop);
    const t = performance.now() / 1000;
    const dt = Math.min(0.2, Math.max(0.005, t - lastFrameT));
    lastFrameT = t;

    ana.getFloatTimeDomainData(buf);
    const fr = analyzeFrame(buf, sr);
    setLevel(fr.db);

    if (phase === 'tune') {
      handleTuneFrame(fr, t);
    } else if (phase === 'record') {
      handleRecordFrame(fr, t, dt);
    }
  }

  function handleTuneFrame(fr, t) {
    const st = tracker.push(fr, t);
    const outNote = $('#roTuneNote');
    const outCents = $('#roTuneCents');
    const outHint = $('#roTuneHint');
    const card = $('#roTuneCard');
    if (!st.string || st.mode === 'wait') {
      if (outHint) outHint.textContent = 'Play one open string at a time';
      if (card) card.dataset.state = 'listen';
      tunedHold.n = null;
      return;
    }
    const cents = Math.round(st.cents || 0);
    const inTune = Math.abs(cents) <= IN_TUNE;
    if (outNote) outNote.innerHTML = `<bdi class="ar">${st.string.ar}</bdi> <small>S${st.string.n} · ${latinName(st.string.midi)}</small>`;
    if (outCents) outCents.textContent = `${cents > 0 ? '+' : ''}${cents}¢`;
    if (card) card.dataset.state = inTune ? 'ok' : 'warn';
    if (inTune) {
      if (outHint) outHint.textContent = '✓ In tune — hold steady';
      if (tunedHold.n !== st.string.n) { tunedHold = { n: st.string.n, since: t }; }
      else if (t - tunedHold.since >= 0.35 && !tunedSet.has(st.string.n)) {
        tunedSet.add(st.string.n);
        renderTuneChips();
        if (outHint) outHint.textContent = `✓ String ${st.string.n} in tune!`;
      }
    } else {
      tunedHold.n = null;
      if (outHint) outHint.textContent = cents < 0 ? 'Too low — tighten peg' : 'Too high — loosen peg';
    }
  }

  // what a test step asked for, saved with its take (and with a skip)
  const testMeta = (st) => ({ test: true, tag: st.tag, asked: `${st.label} · ${st.pill}`, keys: st.keys, strings: st.strings, strokes: st.strokes,
    sounds: st.sounds || null, knocks: st.knocks || null, skipped: false });

  function handleRecordFrame(fr, t, dt) {
    const step = plan[idx];
    if (!step) return;

    // Adaptive noise floor (only updates when not actively capturing)
    if (!cap) {
      if (fr.db < floorDb) floorDb = Math.max(-90, fr.db);
      else floorDb = Math.min(-45, floorDb + dt * 1.2);
    }

    // Start capture on level jump
    if (!cap && t >= cooldownUntil) {
      const jump = fr.db - floorDb;
      if (jump >= 7 && fr.db > -52) {
        const pre = snapshotPreRoll();
        cap = {
          startT: t,
          recording: true,
          chunks: [pre],
          samples: pre.length,
          midis: [],
          allMidis: [],
          peakDb: fr.db,
          checked: false,
          passed: false,
          targetDur: step.kind === 'extra' || step.test ? step.dur : RING_S,
        };
        setStatus('listen', step.kind === 'extra' ? 'Recording… keep going' : step.test && step.strokes > 1 ? 'Listening… keep going' : 'Listening… let it ring');
      }
      return;
    }

    if (!cap) return;
    const elapsed = t - cap.startT;
    if (fr.db > cap.peakDb) cap.peakDb = fr.db;
    if (step.kind === 'extra' && howFor(step, curStrings())) {   // SHOW_HOW: how long to keep going
      const left = Math.max(1, Math.ceil(cap.targetDur - elapsed));
      if (left !== cap.leftShown) { cap.leftShown = left; setStatus('listen', `Keep going · ${left} s`); }
    }

    // Collect pitch during evaluation window
    if (step.kind === 'note' && !cap.checked && elapsed >= CHECK_START_S && elapsed <= CHECK_END_S) {
      if (fr.cands.length && fr.clarity > 0.45) {
        const near = pickCandidate(fr.cands, step.midi);
        if (near) cap.midis.push(near.midi);
        const top = hzToMidi(fr.cands[0].f);
        cap.allMidis.push(top);
      }
    }

    // Evaluate pitch once check window ends
    if (step.kind === 'note' && !cap.checked && elapsed > CHECK_END_S) {
      cap.checked = true;
      const med = median(cap.midis);
      if (med == null) {
        cap.recording = false;
        setStatus('warn', 'Too quiet — pluck a bit firmer');
        resetCapture();
        return;
      }
      const cents = Math.round((med - step.midi) * 100);
      const tol = step.finger === 0 ? OPEN_TOL : step.halfFlat ? HF_TOL : FINGER_TOL;
      if (Math.abs(cents) <= tol) {
        cap.passed = true;
        cap.measuredMidi = +med.toFixed(3);
        cap.cents = cents;
        setStatus('ok', step.test && step.strokes > 1 ? `✓ Right note — keep going, ${step.strokes - 1} more` : `✓ Great (${cents > 0 ? '+' : ''}${cents}¢) — let ring`);
      } else {
        cap.recording = false;
        let msg;
        if (Math.abs(cents) > 120) {
          const heard = nameOf(median(cap.allMidis) || med);
          msg = `Heard ${heard.ar} — need ${step.ar}`;
        } else if (step.finger === 0) {
          msg = cents < 0 ? `Retune peg (${cents}¢)` : `Retune peg (+${cents}¢)`;
        } else {
          msg = cents < 0
            ? `Too low (${cents}¢) — slide toward body`
            : `Too high (+${cents}¢) — slide toward pegs`;
        }
        setStatus('warn', msg);
        resetCapture();
        return;
      }
    }

    // Finish capture when duration reached
    const needSamples = Math.floor((cap.targetDur + PREROLL_S) * sr);
    if (elapsed >= cap.targetDur || cap.samples >= needSamples) {
      cap.recording = false;
      const full = new Float32Array(cap.samples);
      let off = 0;
      for (const c of cap.chunks) { full.set(c, off); off += c.length; }
      const wav = encodeWav16(full, sr, OUT_SR);
      const file = `run${runNo}_${step.tag}_${step.stroke}_${step.rep}.wav`;
      const take = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        run: runNo,
        file,
        wav,
        meta: {
          file,
          run: runNo,
          kind: step.kind,
          extraType: step.extraType || null,
          say: step.say || null,          // test phrases: what he was asked to play
          answer: step.answer || null,    // and the notes that are in it (ground truth for testing recognition)
          string: step.string,
          finger: step.finger,
          ar: step.ar,
          halfFlat: !!step.halfFlat,
          stroke: step.stroke,
          rep: step.rep,
          targetMidi: step.midi,
          measuredMidi: cap.measuredMidi ?? null,
          cents: cap.cents ?? null,
          peakDb: Math.round(cap.peakDb * 10) / 10,
          sampleRate: OUT_SR,
          durationS: +(full.length / sr).toFixed(2),
          recordedAt: new Date().toISOString(),
          ...(step.test ? testMeta(step) : {}),
        },
      };
      // Replace any previous take for the exact same slot in this run
      takes = takes.filter((x) => x.file !== file);
      takes.push(take);
      cap = null;
      cooldownUntil = t + 0.55;
      if (step.test) floorDb = fr.db;   // test steps: the string still ringing must not start the next step

      // Advance to next step
      idx++;
      if (idx >= plan.length) {
        stopMic();
        phase = 'done';
        render();
      } else {
        renderRecordStep();
        // too quiet (his string 6 takes: median -47.5 dB on this meter, strings 1-2 about -40; owner heard them as bad)
        if (take.meta.peakDb < -46) setStatus('warn', '✓ Saved, but quiet: phone in front, about 20 cm from the sound hole');
        else setStatus('ok', '✓ Saved! Ready for next');
      }
    }
  }

  function updateMicButtons() {
    const tb = $('#roTuneStart');
    if (tb) tb.textContent = running ? '⏹ Stop tune check' : '🎤 Check tuning';
    const rb = $('#roStart');
    if (rb) rb.textContent = running ? '⏸ Pause mic' : '🎤 Start listening';
  }

  function renderTuneChips() {
    const box = $('#roTuneList');
    if (!box) return;
    box.innerHTML = '';
    const ordered = [...curStrings()].sort((a, b) => b.n - a.n);
    for (const s of ordered) {
      const done = tunedSet.has(s.n);
      const b = el('button', 'ro-str' + (done ? ' ok' : ''),
        `<b>S${s.n} · <bdi class="ar">${s.ar}${s.n === 5 && s.midi === 41 ? ' قرار' : ''}</bdi></b>` +
        `<small>${done ? '✓ In tune' : latinName(s.midi) + ' · tap to hear'}</small>`);
      b.type = 'button';
      b.addEventListener('click', () => {
        playNote(s.midi, 0, 1.4, 0.7);
        if (tracker) tracker.lock(s.n);
      });
      box.append(b);
    }
  }

  function renderRecordStep() {
    const step = plan[idx];
    if (!step) return;
    const total = plan.length;
    $('#roProgFill').style.width = `${Math.round((idx / total) * 100)}%`;
    $('#roProgTxt').textContent = `Run ${runNo} · Step ${idx + 1} of ${total} · ${takes.length} saved`;
    $('#roNote').textContent = step.ar;
    $('#roWhere').innerHTML = step.label.replace(/[\u0600-\u06FF][\u0600-\u06FF½♭\-]*/g, (w) => `<bdi>${w}</bdi>`);   // an Arabic name inside English reads in order (labels are the app's own text)
    const strokeText = step.test ? step.pill : step.kind === 'extra'
      ? (step.say || (step.extraType === 'fast8' ? '↓↑ 8× fast alternating (صد رد)' : '↓↑ 5 seconds steady tremolo'))
      : `${step.stroke === 'down' ? '↓ Down (صد)' : '↑ Up (رد)'} · ${step.rep} of ${step.totalReps}`;
    $('#roStroke').textContent = strokeText;
    $('#roNeck').innerHTML = step.string ? miniNeckSVG(step.string, step.finger, curStrings().length, step.halfFlat, step.more) : '';
    const how = howFor(step, curStrings());   // SHOW_HOW
    if (how && how.neck) $('#roNeck').innerHTML = miniNeckSVG(how.neck[0], how.neck[1], curStrings().length, false, how.neck[2]);   // the phrase's own strings
    if (how && step.extraType === 'test') $('#roNote').textContent = how.note || step.ar.replace('…', '');   // its first note
    $('#roHow').hidden = !how;
    $('#roStroke').hidden = !!(how && step.extraType === 'test');   // a test phrase's lines say it all: no second copy in the pill
    if (how) { $('#roHowTxt').innerHTML = how.lines.join('<br>'); if (how.beats === null) { stopGuide(); $('#roGuide').innerHTML = ''; } else startGuide(how); } else stopGuide();
    if (!running) setStatus('idle', 'Tap Start listening, then pluck');
    else setStatus('listen', step.kind === 'extra' ? (step.test ? 'Start when ready: it listens and stops by itself' : 'Play when ready') : step.test ? 'Pluck when ready' : `Play ${step.stroke === 'down' ? '↓ down' : '↑ up'} — let ring`);
    const expBtn = $('#roExportMid');
    if (expBtn) {
      expBtn.hidden = !takes.length;
      expBtn.textContent = `📦 Export .zip (${takes.length})`;
    }
    const playBtn = $('#roPlayLast');
    if (playBtn) playBtn.disabled = !takes.length;
    const redoBtn = $('#roRedo');
    if (redoBtn) redoBtn.disabled = idx === 0 && !takes.length;
  }

  function render() {
    const view = $('#recordOudView');
    if (!view) return;
    $('#roPhaseTune').hidden = phase !== 'tune';
    $('#roPhaseRecord').hidden = phase !== 'record';
    $('#roPhaseDone').hidden = phase !== 'done';
    if (phase !== 'record') stopGuide();
    window.scrollTo(0, 0);

    if (phase === 'tune') {
      const cCount = courses ? courses() : curStrings().length;
      $$('#roCoursesSeg button').forEach((b) => b.classList.toggle('on', +b.dataset.c === cCount));
      const s5 = curStrings().find((s) => s.n === 5);
      const s6 = curStrings().find((s) => s.n === 6);
      const box = $('#roFaCheck');
      if (cCount === 5) {
        box.className = 'ro-fa ok';
        box.innerHTML = `<b>✓ 5-string oud · String 5 is <bdi class="ar">${s5 ? s5.ar : '—'}</bdi> (${s5 ? latinName(s5.midi) : ''})</b>` +
          '<small>Tap the note your 5th (lowest) string is tuned to:</small>' +
          `<div class="seg" id="roS5Seg" style="margin-top:6px">` +
          `<button data-m="41" type="button" class="${s5 && s5.midi === 41 ? 'on' : ''}">فا · low F</button>` +
          `<button data-m="43" type="button" class="${s5 && s5.midi === 43 ? 'on' : ''}">صول · low G</button>` +
          `<button data-m="38" type="button" class="${s5 && s5.midi === 38 ? 'on' : ''}">ري · low D</button></div>`;
        if (setString5Midi) {
          $$('#roS5Seg button').forEach((b) => b.addEventListener('click', () => {
            setString5Midi(+b.dataset.m);
            tunedSet.delete(5);
            if (tracker) tracker.setStrings(curStrings());
            render();
          }));
        }
      } else {
        // any of the app's 6-string tunings is fine (gate, 2026-11-30, owner: "what tuning you need for 5 and 6, i have it
        // on traditional right now"): the plan only needs to know what each string is, a beginner should not retune two
        // double courses for an 8-minute session. The app's presets as buttons, for when the setting is not his tuning.
        box.className = 'ro-fa ok';
        const on = (p) => s5 && s6 && STRING5_OPTIONS[p.s5].midi === s5.midi && STRING6_OPTIONS[p.s6].midi === s6.midi;
        box.innerHTML = `<b>✓ 6-string oud · string 5 is <bdi class="ar">${s5 ? s5.ar : '—'}</bdi> · string 6 is <bdi class="ar">${s6 ? s6.ar : '—'}</bdi></b>` +
          '<small>Not your tuning? Change it here</small>' +
          `<div class="seg" id="roTuningSeg" style="margin-top:6px;flex-wrap:wrap">` +
          ['re-sol', 'do-fa', 'fa-sol', 're-fa', 'do-mi'].map((id) => TUNING_PRESETS_6.find((p) => p.id === id)).filter(Boolean)
            .map((p) => `<button data-p="${p.id}" type="button" class="${on(p) ? 'on' : ''}"><bdi class="ar">${p.ar}</bdi></button>`).join('') + '</div>';
        $$('#roTuningSeg button').forEach((b) => b.addEventListener('click', () => {
          const p = TUNING_PRESETS_6.find((q) => q.id === b.dataset.p); if (!p || !setString5Midi || !setString6Midi) return;
          setString5Midi(STRING5_OPTIONS[p.s5].midi); setString6Midi(STRING6_OPTIONS[p.s6].midi);   // string 5 first: string 6 must sit under it
          tunedSet.delete(5); tunedSet.delete(6);
          if (tracker) tracker.setStrings(curStrings());
          render();
        }));
      }
      $$('#roModeSeg button').forEach((b) => b.classList.toggle('on', b.dataset.m === mode));
      const planNow = mode === 'test' ? buildTestPlan(curStrings()) : buildPlan(curStrings(), mode), nTakes = planNow.length;
      $('#roModeHint').textContent = mode === 'test' ? `${nTakes} steps, about 2 minutes. It shows each one, listens, and moves on by itself.`
        : mode === 'needed'
        ? `${nTakes} takes, about ${Math.max(2, Math.round(planNow.reduce((a, s) => a + (s.kind === 'extra' ? s.dur + 4 : 6), 0) / 60))} minutes. Only what the team still needs:`
        : `${nTakes} takes.`;
      // the list of what is needed, grouped: "String 6 · finger 2 · ↓3 ↑3", "String 3 · 5 s tremolo"
      const need = $('#roNeed'); need.hidden = mode !== 'needed';
      if (mode === 'needed') {
        const groups = new Map();
        for (const st of planNow) {
          const g = groups.get(st.tag) || { label: st.say ? `${st.label}:` : st.label, ar: st.say || st.ar, down: 0, up: 0, extra: st.kind === 'extra' };
          if (st.stroke === 'down') g.down++; else if (st.stroke === 'up') g.up++;
          groups.set(st.tag, g);
        }
        need.innerHTML = '<ul>' + [...groups.values()].map((g) => `<li><b>${g.label}</b> <bdi class="ar">${g.ar}</bdi>` +
          (g.extra ? '' : ` <small>${g.down ? '↓ ×' + g.down : ''}${g.down && g.up ? ' · ' : ''}${g.up ? '↑ ×' + g.up : ''}</small>`) + '</li>').join('') + '</ul>';
      }
      renderTuneChips();
      updateMicButtons();
    } else if (phase === 'record') {
      renderRecordStep();
      updateMicButtons();
    } else if (phase === 'done') {
      const noteTakes = takes.filter((t) => t.meta.cents != null);
      const avgCents = noteTakes.length
        ? Math.round(noteTakes.reduce((s, t) => s + Math.abs(t.meta.cents), 0) / noteTakes.length)
        : 0;
      $('#roDoneStats').innerHTML =
        `<b>Run ${runNo} complete — ${takes.filter((t) => t.wav).length} clean recordings saved</b>` +
        `<small>Average tuning accuracy: ±${avgCents}¢ · 32 kHz WAV + manifest.json ready to share.</small>`;
      $('#roExportDone').textContent = `📦 Export .zip (${takes.length} files)`;
      $('#roNextRun').textContent = `🔁 Start Run ${runNo + 1}`;
    }
  }

  async function exportZip() {
    if (!takes.length) { toast('No recordings saved yet.'); return; }
    toast(`Packing ${takes.length} WAV files…`, 2500);
    const enc = new TextEncoder();
    const manifest = {
      app: 'Oud Coach — Record My Oud',
      exportedAt: new Date().toISOString(),
      courses: curStrings().length,
      strings: curStrings(),
      runs: runNo,
      count: takes.length,
      takes: takes.map((t) => t.meta),
    };
    const entries = [
      { name: 'manifest.json', data: enc.encode(JSON.stringify(manifest, null, 2)) },
      ...takes.filter((t) => t.wav).map((t) => ({ name: t.file, data: t.wav })),   // a skipped test step has no file
    ];
    const d = new Date(), p = (n) => String(n).padStart(2, '0');
    const name = `oud-samples-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.zip`;
    const file = new File([zipBlob(entries)], name, { type: 'application/zip' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: `Oud samples (${takes.length})` });
        toast('Shared! Send it to Antigravity / Claude.');
        return 'shared';
      } catch (e) {
        if (e && e.name === 'AbortError') return 'cancelled';
      }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 8000);
    toast('Saved .zip file. Send it in chat.');
    return 'downloaded';
  }

  function playLastTake() {
    const last = [...takes].reverse().find((t) => t.wav);   // a skipped test step has no sound
    if (!last) return;
    if (playAudioEl) { playAudioEl.pause(); playAudioEl = null; }
    if (playAudioUrl) { URL.revokeObjectURL(playAudioUrl); playAudioUrl = null; }
    playAudioUrl = URL.createObjectURL(new Blob([last.wav], { type: 'audio/wav' }));
    playAudioEl = new Audio(playAudioUrl);
    playAudioEl.play().catch(() => {});
  }

  // Bind UI controls once
  const $$ = (s) => [...document.querySelectorAll(s)];
  $$('#roCoursesSeg button').forEach((b) => b.addEventListener('click', () => {
    if (setCourses) setCourses(+b.dataset.c);
    tunedSet.clear();
    if (tracker) tracker.setStrings(curStrings());
    render();
    toast(`Set for a ${b.dataset.c}-string oud.`);
  }));
  $$('#roModeSeg button').forEach((b) => b.addEventListener('click', () => {
    mode = b.dataset.m;
    render();
  }));
  $('#roTuneStart').addEventListener('click', () => startMic());
  $('#roGoRecord').addEventListener('click', async () => {
    const wasRunning = running;
    plan = mode === 'test' ? buildTestPlan(curStrings()) : buildPlan(curStrings(), mode);
    idx = 0;
    phase = 'record';
    render();
    if (!wasRunning) await startMic();
    else resetCapture();
  });
  $('#roStart').addEventListener('click', () => startMic());
  $('#roHear').addEventListener('click', async () => {
    const step = plan[idx];
    const how = howFor(step, curStrings());   // SHOW_HOW: a stroke pattern is heard as the pattern, in his plucks
    if (step && (step.test || (how && how.ex))) {   // a test step: the whole step in his plucks (nothing for talk and knocks)
      const ex = step.test ? step.ex : how.ex;
      if (!ex) return;
      const ac = audioCtx(); if (ac.state === 'suspended') await ac.resume();
      if (!plucksReady()) await loadPlucks();
      if (how && how.beats !== null) startGuide(how);   // the light starts with the sound
      if (plucksReady()) playPlucks(ex, ac.currentTime + 0.1, ex[0].t); else ex.forEach((n) => playNote(n.midi, n.t, n.dur, 0.7));
      return;
    }
    if (step) playNote(step.midi, 0, 1.4, 0.7);
  });
  $('#roRedo').addEventListener('click', () => {
    if (idx > 0) idx--;
    const step = plan[idx];
    if (step) {
      const f = `run${runNo}_${step.tag}_${step.stroke}_${step.rep}.wav`;
      takes = takes.filter((x) => x.file !== f);
    }
    resetCapture();
    renderRecordStep();
    toast('Ready to redo this note.');
  });
  $('#roPlayLast').addEventListener('click', playLastTake);
  $('#roSkip').addEventListener('click', () => {
    const st = plan[idx];
    if (st && st.test) {
      const file = `run${runNo}_${st.tag}_${st.stroke}_${st.rep}.wav`;
      takes = takes.filter((x) => x.file !== file);
      takes.push({ id: `${Date.now()}-skip`, run: runNo, file, wav: null, meta: { file: null, run: runNo, kind: st.kind, ...testMeta(st), skipped: true } });
    }
    resetCapture();
    idx++;
    if (idx >= plan.length) { stopMic(); phase = 'done'; render(); }
    else renderRecordStep();
  });
  $('#roBackTune').addEventListener('click', () => {
    stopMic();
    phase = 'tune';
    render();
  });
  $('#roExportMid').addEventListener('click', exportZip);
  $('#roExportDone').addEventListener('click', exportZip);
  $('#roNextRun').addEventListener('click', async () => {
    runNo++;
    plan = mode === 'test' ? buildTestPlan(curStrings()) : buildPlan(curStrings(), mode);
    idx = 0;
    phase = 'record';
    render();
    await startMic();
  });
  $('#roDoneTune').addEventListener('click', () => {
    stopMic();
    phase = 'tune';
    render();
  });

  return {
    render,
    stop: stopMic,
    start: startMic,
    exportZip,
    getState: () => ({ phase, mode, runNo, idx, total: plan.length, saved: takes.length, isString5Fa: isString5Fa(), strings: curStrings() }),
  };
}
