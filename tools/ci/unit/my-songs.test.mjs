// js/my-songs.js: the upload's own steps that need no browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resampleJS, resampleDirect } from '../../../js/my-songs.js';

// UP_RESAMPLE: every step down is the windowed-sinc filter; the polyphase form equals the direct one, and a tone above the
// new Nyquist is taken out (Chromium's OfflineAudioContext folded a 12 kHz tone into 16 kHz at full level)
test('resampleJS: polyphase equals the direct form; highs above the new Nyquist are filtered out', () => {
  const x = Float32Array.from({ length: 44100 }, (_, i) => Math.sin(i * 0.37) * 0.5 + Math.sin(i * 0.011) * 0.3);
  for (const s of [22050, 32000, 16000]) {
    const a = resampleJS(x, 44100, s), b = resampleDirect(x, 44100, s);
    assert.equal(a.length, b.length);
    let d = 0; for (let i = 0; i < a.length; i++) d = Math.max(d, Math.abs(a[i] - b[i]));
    assert.ok(d < 1e-6, `${s}: ${d}`);
  }
  const tone = Float32Array.from({ length: 44100 }, (_, i) => 0.5 * Math.sin(2 * Math.PI * 12000 * i / 44100));
  const y = resampleJS(tone, 44100, 16000).slice(2000, -2000), rms = Math.sqrt(y.reduce((s, v) => s + v * v, 0) / y.length);
  assert.ok(rms < 0.001, `12 kHz at 16 kHz: rms ${rms}`);
});

// UP_MOVE: "Move the song" moves every note and tremolo span by whole half steps to the key of the new pitch, the maqam's
// home note with them, and the tuning read the other way; a move a note cannot make (no key there) is not offered
import { moveSong } from '../../../js/my-songs.js';
import { NOTES } from '../../../js/notes.js';
import { PREF as PREF0, SOLFA, HIGH_F5_KEYS } from '../../../js/upload-analyze.js';
const PREF = [...PREF0, ...HIGH_F5_KEYS];   // as the result screen passes it
test('moveSong: notes, spans, maqam and tuning move together; no key, no move', () => {
  const base = { id: 'my-x', title: 'x', maqam: 'Bayati on Re', maqamRead: { family: 'Bayati', tonic: 're', or: null },
    versions: [{ id: 'upload', tuning: { offset: -0.9, shift: 1 }, passes: [{ id: 'p1', notes: [[0, 're', 1], [0.4, 'mi', 1, 'g'], [0.8, 'sol', 1]], levels: [0, -3, 0],
      tremolo: [{ t0: 0.8, t1: 1.2, key: 'sol', midi: 55, times: [0.8, 0.9] }] }] }] };
  assert.equal(moveSong(base, 0, NOTES, PREF, SOLFA), base);
  assert.equal(moveSong(base, 1, NOTES, PREF, SOLFA), null);   // مي½♭ + 1 has no key
  const up = moveSong(base, 2, NOTES, PREF, SOLFA), p = up.versions[0].passes[0];
  assert.deepEqual(p.notes.map((n) => n[1]), ['miN', 'faHS', 'la']);
  assert.deepEqual(p.notes[1], [0.4, 'faHS', 1, 'g']);
  assert.equal(p.tremolo[0].key, 'la'); assert.equal(p.tremolo[0].midi, 57);
  assert.equal(up.maqam, 'Bayati on Mi'); assert.deepEqual(up.versions[0].tuning, { offset: -2.9, shift: 3, moved: 2 });
  assert.deepEqual(p.levels, [0, -3, 0]);
  assert.deepEqual(base.versions[0].passes[0].notes[0], [0, 're', 1]);   // the song as read is never changed
  const down = moveSong(base, -2, NOTES, PREF, SOLFA);
  assert.deepEqual(down.versions[0].passes[0].notes.map((n) => n[1]), ['doL', 'reHFL', 'fa']);
  assert.equal(down.maqam, 'Bayati on Do');
});
test('moveSong: a song with high La moves up into the high keys (HIGH_F5)', () => {
  const base = { id: 'my-y', maqam: 'Ajam on Do', maqamRead: { family: 'Ajam', tonic: 'do', or: null },
    versions: [{ id: 'upload', tuning: { offset: 0, shift: 0 }, passes: [{ id: 'p1', notes: [[0, 'do', 1], [0.5, 'laH', 1]] }] }] };
  assert.deepEqual(moveSong(base, 3, NOTES, PREF, SOLFA).versions[0].passes[0].notes.map((n) => n[1]), ['miH', 'doH']);
});

// ORN: an upload's ornaments ride on their main notes (fifth field) into the saved song, and move with "Move the song"
import { makeSong } from '../../../js/my-songs.js';
import { lastPass, ornPass, resolveOctaveTies } from '../../../js/upload-analyze.js';
import { classifyScene, scoreOudEvent, classifyLiveFrame, highPass4 } from '../../../js/oud-gate.js';
import { mergeDoubles } from '../../../js/ear.js';
test('makeSong keeps a main note\'s ornament; moveSong moves its pitch with the note', () => {
  const r = { notes: [[0, 're', 1, '', { kind: 'trill', midi: 51, len: 0.6, way: 'pair' }], [0.8, 'sol', 1]], levels: [0, 0], tremolo: [], end: 2,
    maqamFamily: 'Bayati', tonic: 're', maqamOr: null, maqam: 'Bayati on re', offset: 0, shift: 0, start: 0.5 };
  const song = makeSong(r, { id: 'my-o', name: 'o', duration: 3 }), p = song.versions[0].passes[0];
  assert.deepEqual(p.notes[0][4], { kind: 'trill', midi: 51, len: 0.6, way: 'pair' }); assert.equal(p.ornaments, 1);
  assert.equal(JSON.parse(JSON.stringify(song)).versions[0].passes[0].notes[0][4].kind, 'trill');   // survives storage
  const up = moveSong({ ...song, maqamRead: { family: 'Bayati', tonic: 're', or: null } }, 2, NOTES, PREF, SOLFA).versions[0].passes[0];
  assert.deepEqual(up.notes.map((n) => n[1]), ['miN', 'la']); assert.equal(up.notes[0][4].midi, 53); assert.equal(p.notes[0][4].midi, 51);
});

test('ornPass spans guard dropped mordent return and leading grace from Ear re-adds', () => {
  // Mordent: re (1.00) -> miN (1.08) -> re (1.15) held to 1.60; Ear ADD at 1.08 and 1.15 must both be filtered
  const rm = {
    start: 0, notes: [[0.2, 'sol', 1], [1.0, 're', 1], [1.08, 'miN', 1], [1.15, 're', 1], [1.6, 'sol', 1]],
    levels: [0, 0, -2, 0, 0], witnesses: [{}, {}, {}, {}, {}], tremolo: [],
    suggestions: [{ kind: 'ADD', t: 1.08 }, { kind: 'ADD', t: 1.15 }, { kind: 'ADD', t: 1.45 }],
    restrikeAfter: [{ t: 1.15 }, { t: 1.50 }],
  };
  ornPass(rm, NOTES, null, { trill: false, trillSound: false, mordent: true, grace: false, sound: false });
  assert.equal(rm.notes.length, 3);
  assert.equal(rm.notes[1][4].kind, 'mordent');
  assert.deepEqual(rm.suggestions.map((s) => s.t), [1.45]);
  assert.deepEqual(rm.restrikeAfter.map((s) => s.t), [1.50]);
});

test('ornPass detects 2-step unpicked fretted lead-ins without firing on picked scales', () => {
  const SR = 22050, y = new Float32Array(SR * 2);
  // Sharp HF (>2kHz) risha click ONLY at t=0.20s (first note picked); t=0.35s and t=0.50s are unpicked fretted steps
  for (let j = 0; j < Math.round(0.015 * SR); j++) y[Math.round(0.20 * SR) + j] = 0.6 * Math.sin(2 * Math.PI * 3800 * j / SR);
  const r = {
    start: 0,
    notes: [[0.2, 're', 1], [0.35, 'miN', 1], [0.5, 'fa', 1], [1.2, 'sol', 1]],
    levels: [0, -1, -2, 0], witnesses: [{}, {}, {}, {}], tremolo: [],
    suggestions: [{ kind: 'ADD', t: 0.35 }, { kind: 'ADD', t: 0.50 }, { kind: 'ADD', t: 0.90 }],
    restrikeAfter: [],
  };
  ornPass(r, NOTES, y, { trill: false, trillSound: false, mordent: false, leadin: true, grace: false, sound: false });
  assert.equal(r.notes.length, 2);
  assert.equal(r.notes[0][1], 'fa');
  assert.deepEqual(r.notes[0][4], { kind: 'grace', midi: 50, len: 0.3, way: 'same' });
  assert.deepEqual(r.suggestions.map((s) => s.t), [0.9]);
});

test('lastPass cleans sub-41 artifacts, start quiet clicks, and extra ghosts while rebasing start', () => {
  const r = {
    start: 0.04,
    notes: [
      [0.0, 'doLL', 1, 'g'],       // sub-41 quiet start click -> dropped & start rebased by +0.20
      [0.2, 'doLL', 1],            // sub-41 main -> lifted +12 st to doL
      [0.45, 're', 1, 'g'],        // preTouch55 (40 ms before miB, no witness) -> dropped
      [0.49, 'miB', 1],            // main note
      [0.55, 'miB', 1, 'g'],       // split60 (60 ms after miB outside tremolo) -> dropped
      [0.9, 'sol', 1, 'g'],        // deepFall (-7 dB rise, -5 dB level, no witness) -> dropped
      [1.2, 'fa', 1],              // main note kept
    ],
    levels: [-12, -5, -8, 0, -4, -5, 0],
    witnesses: [
      { sieve: null, pyin: null, rise: -2 },
      { sieve: 'doL', pyin: 'doLL', rise: 8 },
      { sieve: 'sol', pyin: 'fa', rise: 1 },
      { sieve: 'miB', pyin: 'miB', rise: 10 },
      { sieve: 'miB', pyin: 'miB', rise: 0 },
      { sieve: 'fa', pyin: 're', rise: -7 },
      { sieve: 'fa', pyin: 'fa', rise: 9 },
    ],
    tremolo: [{ t0: 1.0, t1: 1.4, start: 1.0, times: [1.0, 1.2, 1.4], key: 'fa', midi: 53 }],
    suggestions: [{ kind: 'ADD', t: 0.8 }],
    end: 2.2,
  };
  lastPass(r, NOTES, { dur: 4.0 });
  assert.equal(r.start, 0.24);
  assert.deepEqual(r.notes.map((n) => [n[0], n[1]]), [[0, 'doL'], [0.29, 'miB'], [1, 'fa']]);
  assert.equal(r.tremolo[0].t0, 0.8);
  assert.equal(r.suggestions[0].t, 0.6);

  // Start-of-file -12 dB decoder click (even if promoted to main) is dropped and rebased
  const r2 = {
    start: 0.035, notes: [[0, 'solL', 1], [1.88, 'si', 1]], levels: [-12, 4.1],
    witnesses: [{ sieve: 'solL', pyin: 'sol', rise: 34 }, { sieve: 'si', pyin: 'si', rise: 13 }], tremolo: [], end: 3,
  };
  lastPass(r2, NOTES, { dur: 5 });
  assert.equal(r2.start, 1.915);
  assert.deepEqual(r2.notes, [[0, 'si', 1]]);

  // PRE_ATTACK_DROP: quiet 55 ms pre-attack brush immediately before a much louder confirmed pluck is dropped
  const r3 = {
    start: 0.2,
    notes: [[0, 'doL', 1], [1.0, 'laB', 1], [1.055, 'miB', 1], [1.6, 'sol', 1], [1.66, 'sol', 1, 'r']],
    levels: [2, -12, 3.5, -5, 3.0],
    witnesses: [
      { sieve: 'doL', pyin: 'doL', rise: 14 },
      { sieve: 'laB', pyin: 'miB', rise: 6 },
      { sieve: 'miB', pyin: 'miB', rise: 18 },
      { sieve: 'sol', pyin: 'sol', rise: 8 },
      { sieve: 'sol', pyin: 'sol', rise: 20 },
    ],
    tremolo: [], end: 2.5,
  };
  lastPass(r3, NOTES, { dur: 4 });
  assert.deepEqual(r3.notes.map((n) => [n[0], n[1]]), [[0, 'doL'], [1.055, 'miB'], [1.66, 'sol']]);
});

test('mergeDoubles merges 60 ms same-key split doubles outside tremolos', () => {
  const r = { notes: [[1.0, 'sol', 1], [1.06, 'sol', 1, 'r'], [1.4, 'fa', 1]], levels: [0, -3, 0], witnesses: [{}, {}, {}], tremolo: [] };
  mergeDoubles(r, NOTES);
  assert.deepEqual(r.notes.map((n) => [n[0], n[1]]), [[1.0, 'sol'], [1.4, 'fa']]);
});

test('oud-gate classifies clean harmonic oud vs steady hiss and percussive drum hits', () => {
  const SR = 22050, dur = 3.0, N = SR * dur;
  // Synthetic clean harmonic oud plucks (every 0.5 s at 220 Hz + harmonics 2,3,4)
  const yClean = new Float32Array(N);
  for (let p = 0; p < 5; p++) {
    const i0 = Math.round((0.2 + p * 0.5) * SR);
    for (let j = 0; j < Math.round(0.35 * SR) && i0 + j < N; j++) {
      const t = j / SR, env = Math.exp(-t / 0.09);
      yClean[i0 + j] += env * (0.5 * Math.sin(2 * Math.PI * 220 * t) + 0.35 * Math.sin(2 * Math.PI * 440 * t) + 0.2 * Math.sin(2 * Math.PI * 660 * t) + 0.1 * Math.sin(2 * Math.PI * 880 * t));
    }
  }
  const sClean = classifyScene(yClean, SR);
  assert.equal(sClean.clean, true);
  assert.equal(sClean.noisy, false);
  assert.equal(sClean.drums, false);
  const evPluck = scoreOudEvent(yClean, 0.2, 220, SR);
  assert.equal(evPluck.isDrum, false);
  assert.ok(evPluck.oudScore >= 0.65);

  // Add darbuka dum (68 Hz) hits between plucks -> detected as drums, dum event flagged isDum
  const yDrums = Float32Array.from(yClean);
  for (let k = 0; k < 5; k++) {
    const i0 = Math.round((0.56 + k * 0.5) * SR);
    for (let j = 0; j < Math.round(0.14 * SR) && i0 + j < N; j++) {
      const t = j / SR;
      yDrums[i0 + j] += 0.9 * Math.exp(-t / 0.04) * Math.sin(2 * Math.PI * 68 * t);
    }
  }
  const sDrums = classifyScene(yDrums, SR);
  assert.equal(sDrums.drums, true);
  assert.equal(scoreOudEvent(yDrums, 0.56, 293.66, SR).isDum, true);

  // Live single-frame classifier: clean oud harmonic frame passes, 68 Hz knock frame rejected as isDum
  const liveOud = yClean.subarray(Math.round(0.2 * SR), Math.round(0.2 * SR) + 2048);
  const liveKnock = new Float32Array(2048);
  for (let j = 0; j < 2048; j++) liveKnock[j] = 0.9 * Math.sin(2 * Math.PI * 68 * j / SR);
  assert.equal(classifyLiveFrame(liveOud, SR, 220).isOud, true);
  assert.equal(classifyLiveFrame(liveKnock, SR, 293.66).isDum, true);

  // highPass4 (110 Hz): attenuates 75 Hz darbuka dum by > 12 dB while passing 220 Hz oud melody cleanly
  const dum75 = Float32Array.from({ length: SR }, (_, i) => Math.sin(2 * Math.PI * 75 * i / SR));
  const oud220 = Float32Array.from({ length: SR }, (_, i) => Math.sin(2 * Math.PI * 220 * i / SR));
  const rmsOf = (a) => Math.sqrt(a.slice(2000).reduce((s, v) => s + v * v, 0) / (a.length - 2000));
  const dumAttDb = 20 * Math.log10(rmsOf(highPass4(dum75, SR, 110)) / rmsOf(dum75));
  const oudAttDb = 20 * Math.log10(rmsOf(highPass4(oud220, SR, 110)) / rmsOf(oud220));
  assert.ok(dumAttDb <= -12, `75 Hz attenuation ${dumAttDb.toFixed(1)} dB`);
  assert.ok(oudAttDb >= -0.6, `220 Hz attenuation ${oudAttDb.toFixed(1)} dB`);
});

test('START_QUIET_DROP removes long-gap pre-play quiet g noise without dropping witnessed starts', () => {
  const r = {
    start: 0.337,
    notes: [
      [0.0, 'faL', 1, 'g'],       // -12 dB room thump 0.836 s before first real note; neither witness agrees
      [0.836, 're', 1],           // first real note
      [1.172, 're', 1, 'r'],
    ],
    levels: [-12, -0.5, 2.5],
    witnesses: [
      { sieve: 'mi', pyin: 'reLL', rise: 26.5 },
      { sieve: 're', pyin: 're', rise: 36.8 },
      { sieve: 're', pyin: 're', rise: -1.2 },
    ],
    tremolo: [],
    melAfter: [{ t: 1.172, from: 're', to: 're' }],
  };
  const out = lastPass(r, NOTES);
  assert.equal(out.startQuietDropped.length, 1);
  assert.equal(r.notes.length, 2);
  assert.equal(r.notes[0][0], 0);
  assert.equal(r.notes[0][1], 're');
  assert.equal(r.start, 1.173);
  assert.equal(r.melAfter[0].t, 0.336);

  // A quiet g start note whose witness DOES agree stays untouched
  const kept = {
    start: 0.3,
    notes: [[0.0, 're', 1, 'g'], [0.9, 'la', 1]],
    levels: [-10.5, 0],
    witnesses: [{ sieve: 're', pyin: 'sol', rise: 8 }, { sieve: 'la', pyin: 'la', rise: 20 }],
    tremolo: [],
  };
  lastPass(kept, NOTES);
  assert.equal(kept.notes.length, 2);

  // Leading -7.6 dB unwitnessed bump (+10.5 dB jump to real note) + trailing -12 dB unwitnessed end thump are both dropped
  const bookend = {
    start: 0.12,
    notes: [[0.0, 'miN', 1, 'g'], [0.35, 're', 1], [1.0, 'la', 1], [1.24, 'sol', 1, 'g']],
    levels: [-7.6, 2.9, 4.7, -12],
    witnesses: [
      { sieve: 'laL', pyin: null, rise: 17 },
      { sieve: 're', pyin: 're', rise: 25 },
      { sieve: 'la', pyin: 'la', rise: 18 },
      { sieve: 'doL', pyin: null, rise: 2 },
    ],
    tremolo: [],
  };
  const outB = lastPass(bookend, NOTES);
  assert.equal(outB.startQuietDropped.length, 1);
  assert.equal(outB.endQuietDropped.length, 1);
  assert.deepEqual(bookend.notes.map((n) => n[1]), ['re', 'la']);
});

test('resolveOctaveTies fixes 2-vs-2 2nd-harmonic octave-up re-strikes without hurting genuine high melody', () => {
  const keys = [['laL', 45], ['doL', 48], ['re', 50], ['sol', 55], ['la', 57], ['si', 58], ['do', 60], ['reH', 62], ['miH', 63], ['solH', 67]];
  const km = keys.map((k) => k[1]);
  // Re-struck re (50 -> 62 -> 57) with 2-vs-2 tie {pyin:50, sieve:50} vs {template:62, crepe:62}: must resolve to re (50)
  const nm = [
    { name: 're', midi: 50, agree: 1, who: { template: 50, pyin: 50, sieve: 50 } },
    { name: 'reH', midi: 62, agree: 2 / 3, who: { template: 62, pyin: 50, sieve: 50, crepe: 62 } },
    { name: 'la', midi: 57, agree: 1, who: { template: 57, pyin: 57, sieve: 57 } },
  ];
  assert.equal(resolveOctaveTies([1.173, 1.509, 1.817], nm, keys, km), 1);
  assert.equal(nm[1].name, 're');
  assert.equal(nm[1].midi, 50);

  // Low-register melody (doL 48 -> [doL/do tie] -> re 50) resolves to doL (48) because low register fits >=6 st closer
  const lowMel = [
    { name: 'doL', midi: 48, agree: 1, who: { template: 48, pyin: 48, sieve: 48 } },
    { name: 'do', midi: 60, agree: 2 / 3, who: { template: 60, pyin: 48, sieve: 48, crepe: 60 } },
    { name: 're', midi: 50, agree: 1, who: { template: 50, pyin: 50, sieve: 50 } },
  ];
  assert.equal(resolveOctaveTies([1.0, 1.3, 1.6], lowMel, keys, km), 1);
  assert.equal(lowMel[1].name, 'doL');

  // Genuine high melody (miH 63 -> solH 67 -> miH 63) with 2-vs-2 tie {pyin:55, sieve:55} vs {template:67, crepe:67}: must stay solH (67)
  const hi = [
    { name: 'miH', midi: 63, agree: 1, who: { template: 63, pyin: 63, sieve: 63 } },
    { name: 'solH', midi: 67, agree: 2 / 3, who: { template: 67, pyin: 55, sieve: 55, crepe: 67 } },
    { name: 'miH', midi: 63, agree: 1, who: { template: 63, pyin: 63, sieve: 63 } },
  ];
  assert.equal(resolveOctaveTies([1.0, 1.3, 1.6], hi, keys, km), 0);
  assert.equal(hi[1].name, 'solH');

  // Bass drone under high melody (laL 45 -> [laL/la tie] -> si 58) stays la (57)
  const bass = [
    { name: 'laL', midi: 45, agree: 1, who: { template: 45, pyin: 45, sieve: 45 } },
    { name: 'la', midi: 57, agree: 2 / 3, who: { template: 57, pyin: 45, sieve: 45, crepe: 57 } },
    { name: 'si', midi: 58, agree: 1, who: { template: 58, pyin: 58, sieve: 58 } },
  ];
  assert.equal(resolveOctaveTies([1.0, 1.2, 1.4], bass, keys, km), 0);
  assert.equal(bass[1].name, 'la');
});

test('W2_OCTAVE moves unsure g octave flips when both witnesses agree and melody sits >=6 st closer', () => {
  const r = {
    start: 0,
    notes: [[0.0, 're', 1], [0.4, 'siL', 1, 'g'], [0.8, 'do', 1]],
    levels: [0, -1, 0],
    witnesses: [{ sieve: 're', pyin: 're', rise: 10 }, { sieve: 'si', pyin: 'si', rise: 9 }, { sieve: 'do', pyin: 'do', rise: 10 }],
    tremolo: [],
  };
  const out = lastPass(r, NOTES, { twin: false, bleed: false, echo: false });
  assert.equal(r.notes[1][1], 'si');
  assert.equal(out.contourAt.length, 1);
});

test('ornPass mordent requires a short first note (<= 130 ms) so held beat phrases keep their return note', () => {
  // Held la (180 ms) -> passing si (116 ms) -> re-picked la (276 ms): NOT a mordent — all 3 notes must stay
  const phrase = {
    start: 0,
    notes: [[14.297, 'la', 5], [14.477, 'si', 5], [14.593, 'la', 5], [14.869, 'sol', 5]],
    levels: [2.9, -2.0, 4.0, -2.0],
    witnesses: [{}, {}, {}, {}],
    tremolo: [],
  };
  ornPass(phrase, NOTES, null, { trill: false, trillSound: false, mordent: true, leadin: false, grace: false, sound: false });
  assert.equal(phrase.notes.length, 4);
  assert.equal(phrase.notes[0][4], undefined);
});

test('analyze accepts optional iOS CoreML neural track (crepe + bp) without breaking web null path', async () => {
  const { analyze } = await import('../../../js/upload-analyze.js');
  // Synthesize a clean 3-note Bayati phrase (re -> fa -> sol, 0.5s apart) at 22050/32000/44100 Hz
  const synth = (sr) => {
    const out = new Float32Array(Math.round(sr * 2.2));
    const notes = [[0.2, 50], [0.7, 53], [1.2, 55], [1.6, 53]];
    for (const [t0, m] of notes) {
      const f = 440 * 2 ** ((m - 69) / 12);
      const i0 = Math.round(t0 * sr), len = Math.round(0.35 * sr);
      for (let i = 0; i < len && i0 + i < out.length; i++) {
        const tt = i / sr, env = Math.min(1, tt / 0.004) * Math.exp(-tt * 7);
        out[i0 + i] += 0.25 * env * (Math.sin(2 * Math.PI * f * tt) + 0.5 * Math.sin(4 * Math.PI * f * tt) + 0.25 * Math.sin(6 * Math.PI * f * tt));
      }
    }
    return out;
  };
  const y22 = synth(22050), y32 = synth(32000), y44 = synth(44100);
  const rWeb = analyze(y22, y32, y44, NOTES);
  assert.ok(rWeb.notes.length >= 3);
  assert.equal(rWeb.neuralRescued, undefined);
  assert.equal(rWeb.neuralVetoed, undefined);
  // With neural track (skipCrepe + bp + crepe), analyze completes cleanly and populates neuralRescued & neuralVetoed
  const tGrid = Array.from({ length: 100 }, (_, i) => +(i * 0.02).toFixed(3));
  const mGrid = tGrid.map((t) => (t < 0.65 ? 50 : t < 1.15 ? 53 : t < 1.55 ? 55 : 53));
  const cGrid = tGrid.map(() => 0.9);
  const bpT = Array.from({ length: 160 }, (_, i) => +(i * 0.012).toFixed(3));
  const bpO = bpT.map(() => 0.05);
  const rNative = analyze(y22, y32, y44, NOTES, () => {}, { neural: { crepe: { t: tGrid, m: mGrid, c: cGrid }, bp: { t: bpT, o: bpO }, skipCrepe: true } });
  assert.ok(rNative.notes.length >= 3);
  assert.equal(typeof rNative.neuralRescued, 'number');
  assert.equal(typeof rNative.neuralVetoed, 'number');
});

test('ACOUSTIC_ECHO_PRUNE drops fastBounceDrop, quietSameEcho, and floorNoWitG without touching real plucks', () => {
  // Synthesize two real plucks at 0.20 s and 0.65 s (no re-attack at 0.285 s or 0.45 s)
  const sr = 22050, y = new Float32Array(sr);
  const f = 440 * 2 ** ((50 - 69) / 12);
  for (const t0 of [0.20, 0.65]) {
    const i0 = Math.round(t0 * sr), i1 = Math.min(y.length, Math.round((t0 + 0.40) * sr));
    for (let i = i0; i < i1; i++) {
      const tt = (i - i0) / sr;
      const env = Math.min(1, tt / 0.003) * Math.exp(-tt * 14);
      y[i] += 0.4 * env * (Math.sin(2 * Math.PI * f * tt) + 0.4 * Math.sin(4 * Math.PI * f * tt));
    }
  }
  const r = {
    start: 0,
    notes: [
      [0.20, 're', 1],
      [0.285, 're', 1, 'r'],   // 85 ms decaying bounce on same key (fastBounceDrop)
      [0.45, 'la', 1, 'g'],    // -12 dB unwitnessed floor ghost in decay tail (floorNoWitG)
      [0.65, 're', 1],
    ],
    levels: [0, -3.5, -12, 0],
    witnesses: [
      { sieve: 're', pyin: 're', rise: 10 },
      { sieve: 're', pyin: 're', rise: -3.5 },
      { sieve: 'sol', pyin: null, rise: -3.0 },
      { sieve: 're', pyin: 're', rise: 10 },
    ],
    tremolo: [],
  };
  const out = lastPass(r, NOTES, { y });
  assert.equal(r.notes.length, 2);
  assert.equal(r.notes[0][1], 're');
  assert.equal(r.notes[1][1], 're');
  assert.ok(out.acousticPruned.some((x) => x[2] === 'fastBounceDrop'));
  assert.ok(out.acousticPruned.some((x) => x[2] === 'floorNoWitG'));
});

test('SUB_BASS_CLEAN drops true dual-witness sub-41 bass notes instead of lifting +12 st or blasting synth', () => {
  const r = {
    start: 0,
    notes: [
      [0.20, 'miLL', 1],   // real low bass pedal (both sieve & pyin read miLL) -> dropSub
      [0.60, 're', 1],
    ],
    levels: [-2, 0],
    witnesses: [
      { sieve: 'miLL', pyin: 'miLL', rise: 9 },
      { sieve: 're', pyin: 're', rise: 10 },
    ],
    tremolo: [],
  };
  const out = lastPass(r, NOTES);
  assert.equal(r.notes.length, 1);
  assert.equal(r.notes[0][1], 're');
  assert.ok(out.subBassCleaned.some((x) => x[2] === 'dropSub'));
});

test('lastPass drops impure monotone train tremolos over melody while keeping strict two-string tremolos', () => {
  const r = {
    start: 0,
    notes: [
      // Impure melody span: 4 notes across 3 different pitch classes
      [0.10, 'miN', 1], [0.25, 'faHS', 1], [0.40, 'sol', 1], [0.55, 'miN', 1],
      // Strict alternating two-string tremolo (re <-> sol)
      [1.00, 're', 1], [1.12, 'sol', 1], [1.24, 're', 1], [1.36, 'sol', 1], [1.48, 're', 1], [1.60, 'sol', 1],
    ],
    levels: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    witnesses: Array.from({ length: 10 }, () => ({ rise: 8 })),
    tremolo: [
      { t0: 0.10, t1: 0.55, midi: 53.5, key: 'faHS', rate: 7.8, count: 6, from: 'train' },
      { t0: 1.00, t1: 1.60, midi: 50, key: 're', rate: 8.3, count: 6, from: 'train' },
    ],
  };
  // Trigger lastPass tremolo filter by adding a dummy quiet ghost at t=2.0
  r.notes.push([2.0, 'doLL', 1, 'g']); r.levels.push(-12); r.witnesses.push({ rise: -2 });
  lastPass(r, NOTES);
  assert.equal(r.tremolo.length, 1);
  assert.equal(r.tremolo[0].key, 're');
});

test('ACOUSTIC_ECHO_PRUNE drops sameKeyRingG and floorWrongMain, and PRE_ATTACK_DROP bridges dropped intermediate notes', () => {
  const sr = 22050, y = new Float32Array(sr * 3);
  const addPluck = (t0, f0, amp, tau) => {
    const s0 = Math.round(t0 * sr), len = Math.round(1.0 * sr);
    for (let i = 0; i < len && s0 + i < y.length; i++) {
      const tt = i / sr, env = Math.exp(-tt / tau);
      let s = 0; for (let h = 1; h <= 24; h++) s += (1 / h) * Math.sin(2 * Math.PI * h * f0 * tt);
      y[s0 + i] += amp * env * s;
    }
  };
  addPluck(0.20, 293.66, 0.45, 0.35);  // real re at 0.20s -> still decaying smoothly at 0.50s (sameKeyRingG)
  addPluck(1.20, 392.00, 0.50, 0.20);  // real sol at 1.20s
  const r = {
    start: 0,
    notes: [
      [0.20, 're', 1],             // real main pluck
      [0.50, 're', 1, 'g'],        // same-key reverb ring 300 ms later, both witnesses hear ringing re, no click/rise -> sameKeyRingG
      [0.85, 'fa', 1],             // quiet floor wrong-pitch main note in decaying tail -> floorWrongMain
      [1.145, 'sol', 1],           // quiet pre-attack touch 55 ms before loud sol
      [1.170, 'mi', 1, 'g'],       // intermediate floor ghost dropped by ACOUSTIC_ECHO_PRUNE
      [1.20, 'sol', 1],            // real loud sol
    ],
    levels: [2.0, -4.0, -10.0, -10.5, -11.5, 1.5],
    witnesses: [
      { sieve: 're', pyin: 're', rise: 14 },
      { sieve: 're', pyin: 're', rise: -0.5 },
      { sieve: 'fa', pyin: 're', rise: 0.5 },
      { sieve: 'la', pyin: 'sol', rise: -4.0 },
      { sieve: 'la', pyin: 'fa', rise: -2.0 },
      { sieve: 'sol', pyin: 'sol', rise: 16 },
    ],
    tremolo: [],
  };
  const out = lastPass(r, NOTES, { y });
  assert.deepEqual(r.notes.map((n) => n[1]), ['re', 'sol']);
  assert.ok(out.acousticPruned.some((x) => x[2] === 'sameKeyRingG'));
  assert.ok(out.acousticPruned.some((x) => x[2] === 'floorWrongMain'));
  assert.ok(out.preAttackPruned.some((x) => x[2] === 'preSame'));
});

test('lastPass drops hollow slow reverb train spans while preserving quiet same-family tremolos', () => {
  const r = {
    start: 0,
    notes: [
      // Hollow slow reverb span: 8-stroke claim, only 2 written notes
      [0.20, 'sol', 1], [0.90, 'sol', 1, 'g'],
      // Genuine quiet (-8 dB) 6/s laL tremolo: 6 written 'g' strokes out of 6 claimed
      [2.00, 'laL', 1, 'g'], [2.16, 'laL', 1, 'g'], [2.33, 'laL', 1, 'g'], [2.50, 'laL', 1, 'g'], [2.66, 'laL', 1, 'g'], [2.83, 'laL', 1, 'g'],
      [3.50, 'doLL', 1, 'g'],
    ],
    levels: [0, -5, -8, -8, -8, -8, -8, -8, -12],
    witnesses: Array.from({ length: 9 }, () => ({ rise: 3 })),
    tremolo: [
      { t0: 0.20, t1: 1.00, midi: 55, key: 'sol', rate: 8.5, count: 8, from: 'train' },
      { t0: 2.00, t1: 2.83, midi: 45, key: 'laL', rate: 6.0, count: 6, from: 'train' },
    ],
  };
  lastPass(r, NOTES);
  assert.equal(r.tremolo.length, 1);
  assert.equal(r.tremolo[0].key, 'laL');
});

test('ACOUSTIC_ECHO_PRUNE drops quiet-room HF-click-immune reverb echoes (sameFallGNoCl, floorDecayG, deepDropMain, noWitDeepMain)', () => {
  const sr = 22050, y = new Float32Array(sr * 3);
  const addPluck = (t0, f0, amp, tau) => {
    const s0 = Math.round(t0 * sr), len = Math.round(1.0 * sr);
    for (let i = 0; i < len && s0 + i < y.length; i++) {
      const tt = i / sr, env = Math.exp(-tt / tau);
      let s = 0; for (let h = 1; h <= 8; h++) s += (1 / h) * Math.sin(2 * Math.PI * h * f0 * tt);
      y[s0 + i] += amp * env * s;
    }
  };
  addPluck(0.20, 349.23, 0.50, 0.11); // fast-decaying fa at 0.20s (bj = -4.3 dB <= -3.5 at 0.30s..0.45s!)
  addPluck(1.20, 440.00, 0.50, 0.25); // real la at 1.20s
  // Inject a tiny high-frequency (4 kHz) click blip at 0.30s and 0.42s so clickDb is high even while oud body drops
  for (const tb of [0.325, 0.42]) {
    const s0 = Math.round(tb * sr);
    for (let i = 0; i < 200; i++) y[s0 + i] += 0.015 * Math.sin(2 * Math.PI * 4500 * i / sr);
  }
  const r = {
    start: 0,
    notes: [
      [0.20, 'fa', 1],             // real fa
      [0.325, 'fa', 1, 'g'],       // same-key falling echo 125 ms later with HF click blip -> sameFallGNoCl
      [0.42, 'sol', 1, 'r'],       // decaying wrong-pitch main note with HF click blip (bj <= -3.5, lv <= -3.0, !agP) -> deepDropMain
      [0.58, 'fa', 1, 'g'],        // floor decaying ghost (!agS, lv=-11, bj<=-1.5) -> floorDecayG
      [1.20, 'la', 1],             // real la
    ],
    levels: [3.0, 0.4, -3.5, -11.0, 2.0],
    witnesses: [
      { sieve: 'fa', pyin: 'fa', rise: 15 },
      { sieve: 'doLL', pyin: 'fa', rise: -4.5 },
      { sieve: 'sol', pyin: 'mi', rise: 2.0 },
      { sieve: 'doLL', pyin: 'fa', rise: 3.0 },
      { sieve: 'la', pyin: 'la', rise: 16 },
    ],
    tremolo: [],
  };
  const out = lastPass(r, NOTES, { y });
  assert.deepEqual(r.notes.map((n) => n[1]), ['fa', 'la']);
  assert.ok(out.acousticPruned.some((x) => x[2] === 'sameFallGNoCl'));
  assert.ok(out.acousticPruned.some((x) => x[2] === 'deepDropMain'));
  assert.ok(out.acousticPruned.some((x) => x[2] === 'floorDecayG'));
});

test('ACOUSTIC_ECHO_PRUNE drops floorPlungeMain & deepFallSameR and PRE_ATTACK_DROP drops preSieveNext', () => {
  const sr = 22050, y = new Float32Array(sr * 3);
  const addPluck = (t0, f0, amp, tau) => {
    const s0 = Math.round(t0 * sr), len = Math.round(0.9 * sr);
    for (let i = 0; i < len && s0 + i < y.length; i++) {
      const tt = i / sr, env = Math.exp(-tt / tau);
      let s = 0; for (let h = 1; h <= 8; h++) s += (1 / h) * Math.sin(2 * Math.PI * h * f0 * tt);
      y[s0 + i] += amp * env * s;
    }
  };
  addPluck(0.20, 392.00, 0.50, 0.11); // fast-decaying sol (bj = -4.3 dB in tail)
  addPluck(0.85, 293.66, 0.35, 0.18); // ringing re decaying into 1.142s pre-attack touch
  addPluck(1.20, 261.63, 0.50, 0.25); // real doL at 1.20s
  const r = {
    start: 0,
    notes: [
      [0.20, 'sol', 1],            // real sol
      [0.29, 'sol', 1, 'r'],       // deep-falling trailing repeat (lv=-8.5, rs=-10.4) -> deepFallSameR
      [0.45, 'sol', 1],            // plunging -12 dB floor ghost (bj=-4.3, rs=-4.0) -> floorPlungeMain
      [1.142, 're', 1],            // pre-attack touch 58 ms before loud doL, sieve already reads doL -> preSieveNext
      [1.20, 'doL', 1],            // real loud doL
    ],
    levels: [2.0, -8.5, -12.0, -7.6, 1.6],
    witnesses: [
      { sieve: 'sol', pyin: 'sol', rise: 15 },
      { sieve: 'sol', pyin: 'sol', rise: -10.4 },
      { sieve: 'solL', pyin: 'sol', rise: -4.0 },
      { sieve: 'doL', pyin: 're', rise: 1.7 },
      { sieve: 'doL', pyin: 'doL', rise: 16 },
    ],
    tremolo: [],
  };
  const out = lastPass(r, NOTES, { y });
  assert.deepEqual(r.notes.map((n) => n[1]), ['sol', 'doL']);
  assert.ok(out.acousticPruned.some((x) => x[2] === 'deepFallSameR'));
  assert.ok(out.acousticPruned.some((x) => x[2] === 'floorPlungeMain'));
  assert.ok(out.preAttackPruned.some((x) => x[2] === 'preSieveNext'));
});
