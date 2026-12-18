// KEY_WITNESS (js/key-witness.js): the open strings and the neck decide where the notes are written.
import test from 'node:test';
import assert from 'node:assert/strict';
import { KEY_WITNESS, f0At, scatterOf, decide, words, keyWitness } from '../../../js/key-witness.js';

const SR = 22050;
// a tune on a normal oud: open strings (re 50, sol 55, do 60, la 45) land on their pitch every time, pressed notes wander
const OPEN = new Set([50, 55, 60]);   // string 4 (la) only pressed here: with all four open, do sol re and sol re la tie
const NAMES = [46, 48, 50, 51.5, 53, 55, 57, 58, 60, 62, 63];   // Bayati on re
function play(off = 0) {
  const notes = [], dur = 0.3; let t = 0.1, k = 0;
  for (let r = 0; r < 4; r++) for (const m of NAMES) { const cents = OPEN.has(m) ? 0 : [-14, 9, 17, -6, 12, -19][k++ % 6]; notes.push([t, m, m + off + cents / 100]); t += dur; }
  const y = new Float32Array(Math.ceil((t + 0.3) * SR));
  for (const [a, , s] of notes) {
    const f = 440 * 2 ** ((s - 69) / 12), i0 = Math.round(a * SR);
    for (let i = 0; i < dur * SR; i++) { let v = 0; for (let h = 1; h <= 6; h++) v += Math.sin(2 * Math.PI * f * h * i / SR) / h; y[i0 + i] += 0.2 * v * Math.exp(-i / SR / 0.4); }
  }
  return { y, notes: notes.map(([a, m]) => [a, m]) };
}

test('the switch is off', () => assert.equal(KEY_WITNESS.ON, false));

test('the exact pitch of a note is found within a few cents', () => {
  const { y } = play(0);
  const v = f0At(y, SR, 0.74, 50, 0.12);
  assert.ok(Math.abs(v - 50) <= 0.03, `read ${v}`);
});

test('a normal oud read in the right key: no move', () => {
  const { y, notes } = play(0);
  const d = decide(scatterOf(y, SR, notes, 0), notes.map((n) => n[1]), 0);
  assert.equal(d.move, 0, d.why);
});

test('the same playing read a fourth too high (names 5 up, offset 5 down): moved by 5', () => {
  const { y, notes } = play(0);
  const up = notes.map(([t, m]) => [t, m + 5]);
  const d = decide(scatterOf(y, SR, up, -5), up.map((n) => n[1]), -5);
  assert.equal(d.move, 5, d.why);
});

test('too few different notes: never a move', () => {
  const { y, notes } = play(0);
  const few = notes.filter(([, m]) => [50, 51.5, 53, 55, 57, 60].includes(m)).map(([t, m]) => [t, m + 5]);
  const d = decide(scatterOf(y, SR, few, -5), few.map((n) => n[1]), -5);
  assert.equal(d.move, 0);
  assert.match(d.why, /too few/);
});

test('a move that would make the oud sound 3 or more half steps high is refused (the فا case excepted)', () => {
  const { y, notes } = play(0);
  const up = notes.map(([t, m]) => [t, m + 2]);   // names 2 too high; with the offset read +1.5 the move would make the oud sound 3.5 high
  const d = decide(scatterOf(y, SR, up, -2), up.map((n) => n[1]), 1.5);
  assert.equal(d.move, 0);
  assert.match(d.why, /high/);
});

test('the tuning in words', () => {
  assert.equal(words(-3.3, 0), 'his oud sounds about 3 half steps low');
  assert.equal(words(0.1, 0), 'his oud sounds like a normal oud');
  assert.match(words(-1.22, 5), /string 1 may be فا/);            // شكواي: 3.8 high is impossible, so string 1 is فا, about 1 low
  assert.match(words(-2.8, 5), /^either his oud sounds about 2 half steps high, or string 1 is فا/);   // اعبر
});

test('the hook moves the reading to a usual home of the same notes, from the first names', () => {
  const { y, notes } = play(0);
  // today's reading names everything 5 too high: Bayati on sol at offset -5 (the true one is Bayati on re at 0)
  const FAMILIES = { Bayati: [0, 1.5, 3, 5, 7, 8, 10] }, USUAL_TONICS = { Bayati: [2, 7, 9] };
  const scaleKeys = (pcs) => { const k = []; for (const pc of pcs) for (let o = 1; o <= 6; o++) { const m = 12 * (o + 1) + pc; if (m >= 36 && m <= 69) k.push([`p${pc}_${o}`, m]); } return k; };
  const keys = scaleKeys(FAMILIES.Bayati.map((i) => (7 + i) % 12));
  const cur = { win: { fam: 'Bayati', tonic: 7 }, keys, km: keys.map((k) => k[1]), off: -5, shift: 0 }, T = {};
  const r = keyWitness(T, y, SR, notes.map((n) => n[0]), notes.map((n) => n[1] + 5), cur, { scaleKeys, FAMILIES, USUAL_TONICS, FAM_LABEL: (f) => f });
  assert.equal(T.keyWitness.move, 5, T.keyWitness.why);
  assert.deepEqual(r.win, { fam: 'Bayati', tonic: 2 });
  assert.equal(r.off, 0);
  assert.equal(r.shift, -5);
  assert.equal(T.keyWitness.from, 'Bayati on sol');
  // the same notes read in the right key: no move, null, the reading stays
  const keys0 = scaleKeys(FAMILIES.Bayati.map((i) => (2 + i) % 12)), T0 = {};
  assert.equal(keyWitness(T0, y, SR, notes.map((n) => n[0]), notes.map((n) => n[1]), { win: { fam: 'Bayati', tonic: 2 }, keys: keys0, km: keys0.map((k) => k[1]), off: 0, shift: 0 }, { scaleKeys, FAMILIES, USUAL_TONICS, FAM_LABEL: (f) => f }), null);
  assert.equal(T0.keyWitness.move, 0);
});
