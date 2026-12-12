// js/notes.js: note keys, names in quarter tones, the oud's strings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NOTES, nameOf, STRINGS, STRING5_OPTIONS, STRING6_OPTIONS, validS6Index, placeLow, isoName } from '../../../js/notes.js';

test('every note key has a pitch, a string and a finger; open strings have finger 0', () => {
  for (const [k, n] of Object.entries(NOTES)) {
    assert.ok(Number.isFinite(n.midi), k);
    assert.ok(Number.isInteger(n.string) && n.string >= 1 && n.string <= 6, k);
    assert.ok(Number.isInteger(n.finger) && n.finger >= 0, k);
    assert.ok(typeof n.ar === 'string' && n.ar.length, k);
  }
  assert.equal(NOTES.re.midi, 50); assert.equal(NOTES.re.finger, 0);
  assert.equal(NOTES.mi.midi, 51.3);   // the players' half-flat Mi (decisions 2026-11-21), not 51.5
  assert.equal(NOTES.la.midi, 57);
});
test('nameOf names any pitch in quarter tones with its octave', () => {
  assert.equal(nameOf(62).en, 'Re'); assert.equal(nameOf(62).octave, 4);
  assert.equal(nameOf(51.5).en, 'Mi half-flat');
  assert.equal(nameOf(51.3).en, 'Mi half-flat');
  assert.equal(nameOf(57).en, 'La');
  assert.equal(nameOf(58.5).en, 'Si half-flat');
});
test('isoName isolates a name with an accidental so it reads right to left', () => {
  assert.equal(isoName('ري'), 'ري');
  assert.ok(isoName('مي♭').startsWith('⁦'));
});
test('strings: the four top strings are the same on every oud; low string choices and the 6th string check', () => {
  const top = STRINGS.filter((s) => s.n <= 4).map((s) => s.midi);
  assert.deepEqual(top, [60, 55, 50, 45]);
  assert.ok(STRING5_OPTIONS.length >= 2 && STRING6_OPTIONS.length >= 2);
  for (let a = 0; a < STRING5_OPTIONS.length; a++) for (let b = 0; b < STRING6_OPTIONS.length; b++) {
    const k = validS6Index(a, b);
    assert.ok(STRING6_OPTIONS[k].midi < STRING5_OPTIONS[a].midi, `5th ${a}, 6th ${b} -> ${k}`);
  }
  assert.equal(typeof placeLow, 'function');
});
// HIGH_F5 (2026-12-12): every quarter-tone step from لا½♯ to the high فا has one key, named as nameOf names its pitch
test('high keys up to F5: one key per quarter tone above high La, named as nameOf', () => {
  for (let q = 139; q <= 154; q++) {
    const ks = Object.keys(NOTES).filter((k) => Math.abs(NOTES[k].midi - q / 2) <= 0.21);
    assert.equal(ks.length, 1, `${q / 2}: ${ks}`);
    const n = NOTES[ks[0]]; assert.equal(n.ar, nameOf(n.midi).ar, ks[0]); assert.equal(n.string, 1); assert.equal(n.finger, 4); assert.ok(n.high);
  }
});
