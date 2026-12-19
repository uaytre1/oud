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

test('on in the app (build 912), the first-names hook off', () => { assert.equal(KEY_WITNESS.ON, true); assert.equal(KEY_WITNESS.FIRST, false); });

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
  const d = decide(scatterOf(y, SR, up, -2), up.map((n) => n[1]), 1.5, { ...KEY_WITNESS, TUNE_RANGE: false });   // the old guard's own words
  assert.equal(d.move, 0);
  assert.match(d.why, /high/);
  assert.equal(decide(scatterOf(y, SR, up, -2), up.map((n) => n[1]), 1.5).move, 0, 'TUNE_RANGE on (build 918): refused too');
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

// KEY_LAST (Builder 4b): the witnesses on the reader's FINAL notes; a move renames the finished reading
import { keyWitnessLast, keyNameMap, f0Fast, scatterFast } from '../../../js/key-witness.js';
import { NOTES } from '../../../js/notes.js';
import { PREF, FAMILIES as FAM, USUAL_TONICS as UT, FAM_LABEL as FL } from '../../../js/upload-analyze.js';
const keyAt = (m) => PREF.find((k) => NOTES[k] && Math.abs(NOTES[k].midi - m) <= 0.21);
function reading(up) {   // the made tune, written `up` half steps too high (offset -up), as a finished reading
  const { y, notes } = play(0);
  const res = { notes: notes.map(([t, m]) => [t, keyAt(m + up), 1]), start: 0, offset: -up, shift: 0, maqam: 'x', tremolo: [{ t0: 0, t1: 0.2, key: keyAt(55 + up) }], switches: { re: 're' } };
  return { y, res };
}
const H = (fam, tonic) => ({ win: { fam, tonic }, shift: 0, PREF, FAMILIES: FAM, USUAL_TONICS: UT, FAM_LABEL: FL });

test('KEY_LAST: a reading written a fourth too high is renamed in the fingered key, the sound unchanged', () => {
  const { y, res } = reading(5);
  assert.ok(res.notes.every((n) => n[1]), 'every made note has a key');
  const kw = keyWitnessLast(res, y, SR, NOTES, H('Bayati', 7));
  assert.equal(kw.move, 5, kw.why);
  assert.equal(res.offset, 0);
  assert.equal(res.maqam, 'Bayati on re');
  assert.equal(res.tremolo[0].key, 'sol');
  assert.equal(res.switches.re, 're', 'the switches are never renamed');
  const back = play(0).notes;
  res.notes.forEach((n, i) => assert.ok(Math.abs(NOTES[n[1]].midi - back[i][1]) <= 0.21, `${n[1]} for ${back[i][1]}`));
});

test('KEY_LAST: the same tune in the right key, and a dry run, change nothing', () => {
  const { y, res } = reading(0), before = JSON.stringify(res.notes);
  assert.equal(keyWitnessLast(res, y, SR, NOTES, H('Bayati', 2)).move, 0);
  assert.equal(JSON.stringify(res.notes), before);
  const r5 = reading(5), b5 = JSON.stringify(r5.res);
  assert.equal(keyWitnessLast(r5.res, r5.y, SR, NOTES, H('Bayati', 7), { dry: true }).move, 5);
  assert.equal(JSON.stringify(r5.res), b5);
});

test('KEY_LAST: the app quarter tones map to their key after a whole-step move (la half-flat 56.5 to mi half-flat 51.3)', () => {
  assert.equal(keyNameMap(NOTES, 5, PREF).get('laHF'), 'mi');
});

test('guards: no move below the lowest tuning, none that puts the tune below the ري string', () => {
  const c = new Map([[50, [6, 0]], [55, [5, 1.5]], [52, [6, 20]], [53, [7, 7]], [57, [7, 3]], [58, [3, 1.5]], [60, [3, 9]], [62, [5, 1.5]]]);
  const ms = [50, 52, 53, 55, 57, 58, 60, 62, 50, 52, 53, 55];
  assert.match(decide(c, ms, 0.08, { ...KEY_WITNESS, TUNE_RANGE: false }).why, /low/);   // -5 at offset 0.08: the oud would sound 4.9 low (the old guard's words)
  assert.equal(decide(c, ms, 0.08).move, 0, 'TUNE_RANGE on (build 918): no move either');
  assert.match(decide(c, ms, 0.08, { ...KEY_WITNESS, LOW: null }).why, /both witnesses/);
});

test('the fast pitch agrees with the exact one within 2 cents', () => {
  const { y, notes } = play(0);
  for (const [t, m] of notes.slice(0, 12)) { const a = f0At(y, SR, t + 0.04, m, 0.14), b = f0Fast(y, SR, t + 0.04, m, 0.14); assert.ok(Math.abs(a - b) <= 0.02, `${m}: ${a} ${b}`); }
  assert.equal(scatterFast(y, SR, notes, 0).size, scatterOf(y, SR, notes, 0).size);
});

// KEY_NAMER (the judge, 2026-12-18, on live 910 with MAQAM_NAME on): the namer speaks before the witness, so after a move
// it must name the MOVED notes again; else the page shows the witness's name with the namer's sureness and the private
// trial the namer's unmoved name (res.maqam and res.maqamName disagree)
import { applyMaqamName } from '../../../js/maqam-name.js';
import { readFileSync } from 'node:fs';
test('KEY_NAMER: after a move the maqam and the namer agree (the hook names the moved notes again)', () => {
  const { y, res } = reading(5), { notes } = play(0);
  const track = { t: [], m: [], c: [] }; notes.forEach(([t, m], i) => { const e = i + 1 < notes.length ? notes[i + 1][0] : t + 0.3; for (let q = t; q < e; q += 0.0116) { track.t.push(q); track.m.push(m); track.c.push(0.9); } });
  res.maqam = 'Bayati on sol';
  applyMaqamName(res, track, NOTES);
  const kw = keyWitnessLast(res, y, SR, NOTES, H('Bayati', 7));
  assert.equal(kw.move, 5, kw.why);
  if (res.maqamName) assert.notEqual(res.maqamName.label, res.maqam, 'without the second naming they disagree (the fault)');
  applyMaqamName(res, track, NOTES);   // what the hook does after a move
  assert.ok(res.maqamName, 'named');
  assert.equal(res.maqam, res.maqamName.label);
  assert.equal(`${res.maqamFamily} on ${res.tonic}`, res.maqamName.label);
  assert.equal(res.maqamName.reader, kw.to, "the witness's name is the namer's prior");
  const src = readFileSync(new URL('../../../js/upload-analyze.js', import.meta.url), 'utf8');
  assert.match(src, /keyWitnessLast\([^;]*\);\s*if \(kw\.move && MAQAM_NAME\.ON\) applyMaqamName\(done, track, appKeys\)/, 'the hook names the moved notes again');
});
