import { test } from 'node:test';
import assert from 'node:assert/strict';
import { speechEvidence, speechOnly } from '../../../js/speech-check.js';
import { restReading } from '../../../js/rest-reading.js';
import { pitchEvidence } from '../../../js/intonation.js';
import { quietRepeats, forPractice } from '../../../js/quiet-repeats.js';
import { buildPass } from '../../../js/library.js';
import { NOTES } from '../../../js/notes.js';
import { Listener } from '../../../js/audio.js';

const sr = 22050,
  n = 3 * sr;
function wave(list, duration = 3) {
  const y = new Float32Array(Math.round(duration * sr));
  let seed = 14;
  const noise = () => (seed = Math.imul(48271, seed) >>> 0) / 2 ** 32 - 0.5;
  for (const [start, midi, length, level = 0.25] of list) {
    const j0 = Math.round(start * sr),
      f = 440 * 2 ** ((midi - 69) / 12);
    for (let j = 0; j < Math.min(y.length - j0, sr * length); j++) {
      const t = j / sr;
      let s = 0;
      for (let h = 1; h <= 9; h++) s += Math.sin(2 * Math.PI * f * h * t) / h ** 0.7;
      y[j + j0] += level * (s * Math.exp(-4 * t) + 0.5 * noise() * Math.exp(-95 * t));
    }
  }
  return y;
}

test('speech advice preserves stable open strings including quiet tails and is conservative on short data', () => {
  const y = wave([
    [0.2, 55, 0.73],
    [1, 60, 0.74],
    [2, 50, 0.8],
  ]);
  assert.equal(speechOnly(speechEvidence(y)), false);
  assert.equal(speechOnly(speechEvidence(y.slice(0, sr))), false);
  assert.equal(speechOnly(speechEvidence(new Float32Array(n))), false);
  const profile = {
    duration: 9,
    active: 8,
    voiced: 0.62,
    moving: 0.28,
    fine: 0.065,
    stable: 0.17,
    quiet: 0.12,
    perSec: 0.95,
    longest: 22,
  };
  assert.equal(speechOnly(profile), true);
  assert.equal(speechOnly({ ...profile, longest: 80 }), false);
  assert.equal(speechOnly({ ...profile, duration: 1 }), false);
  assert.equal(speechOnly({ ...profile, quiet: 0 }), false);
});

test('the resting note can change the order of two compatible names but not the recording', () => {
  const notes = ['si', 'la', 'sol', 'fa', 'reH', 'do', 'si', 'la', 'sol', 'sol'].map((k, i) => [
    i * 0.42,
    k,
    1,
  ]);
  const input = { notes, maqamFamily: 'Ajam', tonic: 'si' };
  const original = structuredClone(input);
  const r = restReading(input, NOTES);
  assert.equal(r.family, 'Nahawand');
  assert.equal(r.tonic, 'sol');
  assert.deepEqual(r.or, { family: 'Ajam', tonic: 'si' });
  assert.equal(r.uncertain, true);
  assert.deepEqual(input, original);
  assert.equal(restReading({ ...input, notes: notes.slice(0, 2) }, NOTES).reason, 'short');
  assert.equal(restReading({ ...input, notes: [...notes, [4.8, 'si', 2]] }, NOTES).family, 'Ajam');
});

test('a rejected add or an unknown pitch never supplies a half-flat suggestion', () => {
  const r = {
    offset: 0,
    start: 0,
    notes: [
      [0, 're', 1],
      [0.25, 'fa', 1],
      [0.5, 'miB', 1],
      [0.75, 're', 1],
      [1, 'fa', 1],
      [1.25, 'miB', 1],
      [1.5, 're', 1],
    ],
  };
  const y = wave(r.notes.map(([t, k]) => [t, NOTES[k].midi, 0.24]));
  assert.deepEqual(pitchEvidence(r, y, NOTES), []);
  assert.deepEqual(pitchEvidence(r, new Float32Array(n), NOTES), []);
  const shifted = wave(r.notes.map(([t, k]) => [t, k === 'miB' ? 51.3 : NOTES[k].midi, 0.24]));
  const readings = pitchEvidence(r, shifted, NOTES);
  assert.equal(readings.length, 1, 'physical aliases count once');
  assert.equal(readings[0].observations.length, 2);
  assert.equal(readings[0].to, 'mi');
  const grace = { ...r, notes: r.notes.map((n) => (n[1] === 'miB' ? [...n, 'g'] : n)) };
  assert.deepEqual(pitchEvidence(grace, shifted, NOTES), []);
});

test('optional repetitions do not erase, move or change a stored attack', () => {
  const r = {
    id: 'p1',
    notes: [
      [0, 'sol', 1],
      [0.17, 'sol', 1, 'r'],
      [0.25, 'la', 1],
      [0.75, 'si', 1],
    ],
    start: 0,
    end: 1.5,
  };
  const full = JSON.stringify(r.notes),
    p = { ...r, optionalRepeats: [{ index: 1, t: 0.17, key: 'sol' }] };
  const main = buildPass(forPractice(p), true);
  assert.deepEqual(
    main.notes.map((q) => q.key),
    ['sol', 'la', 'si'],
  );
  assert.equal(buildPass(p).notes.length, 4);
  assert.equal(JSON.stringify(p.notes), full);
  assert.equal(forPractice(p), forPractice(p));
  assert.equal(forPractice({ ...p, optionalRepeats: [{ index: 1, t: 0.18 }] }).notes[1][3], 'r');
  assert.equal(forPractice({ ...p, optionalRepeats: [{ index: 1, t: 0.17, key: 're' }] }).notes[1][3], 'r');
  const y = wave([
    [0, 55, 0.22],
    [0.25, 57, 0.4],
    [0.75, 58, 0.5],
  ]);
  const span = { t0: 0, t1: 0.24, way: { mode: 'flow' } };
  assert.deepEqual(quietRepeats({ ...r, tremolo: [span] }, y), []);
  assert.deepEqual(
    quietRepeats(
      {
        ...r,
        notes: [
          [0, 'sol', 1],
          [0.17, 'sol', 1, 'r', { kind: 'trill' }],
          [0.25, 'la', 1],
        ],
      },
      y,
    ),
    [],
  );
});
test('an inactive listener requests no new audio and live guards require opt-in', () => {
  const mic = new Listener();
  assert.equal(mic.guardEnabled, false);
  assert.equal(mic.guardSpeech, false);
});
