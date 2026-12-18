// UP_PROOF (js/key-witness.js, off): the reader's KEY check may tune the oud UP only when the open strings confirm it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { KEY_WITNESS, keyWitnessLast, upByKey } from '../../../js/key-witness.js';
import { NOTES } from '../../../js/notes.js';
import { PREF, FAMILIES, USUAL_TONICS, FAM_LABEL } from '../../../js/upload-analyze.js';

const SR = 22050, NAMES = [46, 48, 50, 51.5, 53, 55, 57, 58, 60, 62, 63];   // Bayati on re
const OPEN = new Set([50, 55, 60]);
function play() {   // open strings land on their pitch every time, pressed notes wander (a real oud)
  const notes = [], dur = 0.3; let t = 0.1, k = 0;
  for (let r = 0; r < 4; r++) for (const m of NAMES) { const cents = OPEN.has(m) ? 0 : [-14, 9, 17, -6, 12, -19][k++ % 6]; notes.push([t, m, m + cents / 100]); t += dur; }
  const y = new Float32Array(Math.ceil((t + 0.3) * SR));
  for (const [a, , s] of notes) {
    const f = 440 * 2 ** ((s - 69) / 12), i0 = Math.round(a * SR);
    for (let i = 0; i < dur * SR; i++) { let v = 0; for (let h = 1; h <= 6; h++) v += Math.sin(2 * Math.PI * f * h * i / SR) / h; y[i0 + i] += 0.2 * v * Math.exp(-i / SR / 0.4); }
  }
  return { y, notes: notes.map(([a, m]) => [a, m]) };
}
const keyAt = (m) => PREF.find((k) => NOTES[k] && Math.abs(NOTES[k].midi - m) <= 0.21);
// a reading the KEY check moved up: readTuning chose shift 2 (Bayati on sol, the oud 2.26 low), the KEY check took shift -3
function upReading() {
  const { y, notes } = play();
  const res = { notes: notes.map(([t, m]) => [t, keyAt(m), 1]), start: 0, offset: 2.74, shift: -3, keyQuick: [5, 0, 2], maqam: 'Bayati on re', switches: {} };
  return { y, res };
}
const H = { win: { fam: 'Bayati', tonic: 2 }, shift: -3, PREF, FAMILIES, USUAL_TONICS, FAM_LABEL };
const flat = (res) => new Map([...new Set(res.notes.map((n) => NOTES[n[1]].midi))].map((m) => [m, [4, 2]]));   // every note equally steady (made audio)
const withUp = (fn) => { const was = KEY_WITNESS.UP_PROOF; KEY_WITNESS.UP_PROOF = true; try { return fn(); } finally { KEY_WITNESS.UP_PROOF = was; } };
const withOff = (fn) => { const was = KEY_WITNESS.UP_PROOF; KEY_WITNESS.UP_PROOF = false; try { return fn(); } finally { KEY_WITNESS.UP_PROOF = was; } };

test('UP_PROOF is on in the app (build 913)', () => { assert.equal(KEY_WITNESS.UP_PROOF, true); });

test('upByKey: the half steps the KEY check tuned the oud up, 0 without the third keyQuick number', () => {
  assert.equal(upByKey({ shift: -3, keyQuick: [5, 0, 2] }), 5);
  assert.equal(upByKey({ shift: -3, keyQuick: [5, 0] }), 0);
  assert.equal(upByKey({ shift: 2, keyQuick: [5, 0, 2] }), 0);
  assert.equal(upByKey({ shift: 0, keyQuick: null }), 0);
});

test('off: an unconfirmed up move stays as it is', () => withOff(() => {
  const { y, res } = upReading();
  assert.equal(keyWitnessLast(res, y, SR, NOTES, H, { c: flat(res) }).move, 0);
  assert.equal(res.offset, 2.74);
}));

test('on: open strings that do not confirm the up move undo it (the oud read tuned down, names 5 up)', () => withUp(() => {
  const { y, res } = upReading(), before = res.notes.map((n) => NOTES[n[1]].midi);
  const kw = keyWitnessLast(res, y, SR, NOTES, H, { c: flat(res) });
  assert.equal(kw.move, -5, kw.why);
  assert.equal(kw.upUndone, 5);
  assert.equal(res.offset, -2.26);
  assert.equal(res.maqam, 'Bayati on sol');
  res.notes.forEach((n, i) => assert.ok(Math.abs(NOTES[n[1]].midi - before[i] - 5) <= 0.21, `${n[1]} for ${before[i]} + 5`));
}));

test('on: open strings where the up reading puts them keep it (a real oud tuned up)', () => withUp(() => {
  const { y, res } = upReading(), before = JSON.stringify(res.notes);
  const kw = keyWitnessLast(res, y, SR, NOTES, H);
  assert.equal(kw.witness1, 0, kw.why);
  assert.equal(kw.move, 0);
  assert.equal(JSON.stringify(res.notes), before);
}));

test('on: a reading the KEY check did not move up is never touched by UP_PROOF', () => withUp(() => {
  const { y, res } = upReading(); res.keyQuick = [5, 0, -3];
  assert.equal(keyWitnessLast(res, y, SR, NOTES, H, { c: flat(res) }).move, 0);
}));

test('on: when the open strings can name nothing, the up move stands (as before)', () => withUp(() => {
  const { y, res } = upReading();
  const kw = keyWitnessLast(res, y, SR, NOTES, H, { c: new Map([[55, [4, 2]]]) });
  assert.equal(kw.witness1, null);
  assert.equal(kw.move, 0);
  assert.equal(res.offset, 2.74);
}));
