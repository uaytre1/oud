// Builder 17 (2026-12-19, fix/lowtune): an oud tuned far down, its open strings, and a low Bayati second step.
// KEY_WITNESS.TUNE_RANGE, MAQAM_STEP and MAQAM_STEP_SPELL: ON since build 918 (the judge's run and the lead's run with all three);
// with them off every decision is as before (the 'off' tests below switch them off themselves).
import test from 'node:test';
import assert from 'node:assert/strict';
import { KEY_WITNESS, decide } from '../../../js/key-witness.js';
import { MAQAM_STEP, nameMaqam } from '../../../js/maqam-name.js';

// per written name: [count, scatter in cents], as the reader measured them on a video of an oud 3.17 half steps low,
// played on strings 1 and 2, written with offset -0.17 (so in mi instead of sol). Open strings 1 and 2 sound at 57 and 52;
// 41-50 is mostly his speaking voice (the would-be open string 3 at 47 has 46.6 cents)
const C = new Map([[52, [92, 5.2]], [50, [20, 45.1]], [48, [16, 39.2]], [45, [9, 23.7]], [47, [10, 46.6]], [43, [3, 53.3]],
  [57, [132, 2.2]], [55, [68, 10.4]], [53, [62, 9.6]], [59, [82, 10.4]], [60, [43, 8.9]], [62, [9, 8.9]], [41, [3, 4.4]]]);
const midis = []; for (const [m, [n]] of C) for (let i = 0; i < n; i++) midis.push(m);

test('both switches are on by default since build 918', () => { assert.equal(KEY_WITNESS.TUNE_RANGE, true); assert.equal(MAQAM_STEP.ON, true); });
test('TUNE_RANGE off: witness 1 names +2 (an oud 1.8 half steps HIGH) and no move is made (as before)', () => {
  const d = decide(C, midis, -0.17, { ...KEY_WITNESS, TUNE_RANGE: false });
  assert.equal(d.x1, 2); assert.equal(d.move, 0);
});
test('TUNE_RANGE on: only tunings an oud can have; the open strings at -3 move the song to sol', () => {
  const d = decide(C, midis, -0.17, { ...KEY_WITNESS, TUNE_RANGE: true });
  assert.equal(d.x1, -3); assert.equal(d.move, -3, d.why);
});
test('TUNE_RANGE on: pressed notes as steady as open strings (a made or separated copy) refuse the move', () => {
  const flat = new Map(C); flat.set(59, [82, 0.0]); flat.set(64, [5, 0.3]);
  const d = decide(flat, midis, -0.17, { ...KEY_WITNESS, TUNE_RANGE: true });
  assert.equal(d.move, 0); assert.match(d.why, /as steady as open strings/);
});

// a فا-string oud 2.73 half steps low whose low course rings steady under the neck's reach (43 written, 10 notes, 5.2 cents)
const F = new Map([[41, [4, 61.4]], [43, [10, 5.2]], [46, [5, 4.4]], [48, [8, 14.1]], [50, [5, 48.8]], [51, [3, 23.7]], [53, [31, 4.4]], [55, [45, 3]],
  [56.5, [30, 4.4]], [58, [39, 11.8]], [60, [53, 1.5]], [62, [43, 10.4]], [63, [32, 9.6]], [65, [10, 0]], [67, [16, 8.1]]]);
const fm = []; for (const [m, [n]] of F) for (let i = 0; i < n; i++) fm.push(m);
test('TUNE_RANGE: a steady low course under the reach is an open string, not a note out of reach', () => {
  assert.match(decide(F, fm, -2.73, { ...KEY_WITNESS, TUNE_RANGE: false }).why, /the neck speaks against \+5/);
  assert.equal(decide(F, fm, -2.73, { ...KEY_WITNESS, TUNE_RANGE: true }).move, 5);
});

// a Bayati tune on sol whose second step is played at 1.18 half steps (low), with phrase ends on sol
const tune = (step) => {
  const ph = [[55, 55 + step, 58, 60, 58, 55 + step, 55], [60, 62, 63, 62, 60, 58, 55 + step, 55], [63, 62, 60, 58, 55 + step, 55], [58, 60, 58, 55 + step, 55]];
  const out = []; let t = 0;
  for (const p of ph) p.forEach((m, i) => { out.push({ t, midi: Math.round(m), fine: m }); t += i === p.length - 1 ? 0.8 : 0.25; });
  return out;
};
test('MAQAM_STEP off: a second step of 1.18 is named Kurd (as before)', () => {
  const was = MAQAM_STEP.ON; MAQAM_STEP.ON = false;
  try { assert.equal(nameMaqam(tune(1.18)).fam, 'Kurd'); } finally { MAQAM_STEP.ON = was; }
});
test('MAQAM_STEP on: a second step of 1.18 is Bayati, Kurd beside it, not sure', () => {
  const was = MAQAM_STEP.ON; MAQAM_STEP.ON = true;
  try {
    const m = nameMaqam(tune(1.18));
    assert.equal(m.label, 'Bayati on sol'); assert.equal(m.sure, false); assert.equal(m.or && m.or.fam, 'Kurd');
    assert.equal(nameMaqam(tune(1.0)).fam, 'Kurd', 'a true half step stays Kurd');
  } finally { MAQAM_STEP.ON = was; }
});

// MAQAM_STEP_SPELL: Bayati's second degree, played 1.17 above the home and written لا♭ (nearest key), is written لا½♭
import { MAQAM_STEP_SPELL, stepSpellMap } from '../../../js/maqam-name.js';
import { NOTES } from '../../../js/notes.js';
test('MAQAM_STEP_SPELL is on by default since build 918', () => assert.equal(MAQAM_STEP_SPELL.ON, true));
test('MAQAM_STEP_SPELL: a neutral step written plain is respelled in Bayati, a true half step is not', () => {
  const ns = (laFine) => [...[1, 2, 3].map(() => ({ key: 'sol', midi: 55, fine: 54.95 })), ...[1, 2, 3].map(() => ({ key: 'laB', midi: 56, fine: laFine }))];
  const half = Object.keys(NOTES).find((k) => Math.abs(NOTES[k].midi - 56.5) <= 0.3);
  assert.equal(stepSpellMap(ns(56.12), { fam: 'Bayati', tonic: 'sol' }, NOTES).get('laB'), half);
  assert.equal(stepSpellMap(ns(55.97), { fam: 'Bayati', tonic: 'sol' }, NOTES).size, 0, 'played as a half step: kept');
  assert.equal(stepSpellMap(ns(56.12), { fam: 'Kurd', tonic: 'sol' }, NOTES).size, 0, 'a Kurd name: kept');
});
