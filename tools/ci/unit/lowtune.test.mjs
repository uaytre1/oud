// Builder 17 (2026-12-19, fix/lowtune): an oud tuned far down, its open strings, and a low Bayati second step.
// KEY_WITNESS.TUNE_RANGE and MAQAM_STEP, both OFF by default; with them off every decision is as before.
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

test('both switches are off by default', () => { assert.equal(KEY_WITNESS.TUNE_RANGE, false); assert.equal(MAQAM_STEP.ON, false); });
test('TUNE_RANGE off: witness 1 names +2 (an oud 1.8 half steps HIGH) and no move is made (as before)', () => {
  const d = decide(C, midis, -0.17);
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

// a Bayati tune on sol whose second step is played at 1.18 half steps (low), with phrase ends on sol
const tune = (step) => {
  const ph = [[55, 55 + step, 58, 60, 58, 55 + step, 55], [60, 62, 63, 62, 60, 58, 55 + step, 55], [63, 62, 60, 58, 55 + step, 55], [58, 60, 58, 55 + step, 55]];
  const out = []; let t = 0;
  for (const p of ph) p.forEach((m, i) => { out.push({ t, midi: Math.round(m), fine: m }); t += i === p.length - 1 ? 0.8 : 0.25; });
  return out;
};
test('MAQAM_STEP off: a second step of 1.18 is named Kurd (as before)', () => {
  assert.equal(nameMaqam(tune(1.18)).fam, 'Kurd');
});
test('MAQAM_STEP on: a second step of 1.18 is Bayati, Kurd beside it, not sure', () => {
  MAQAM_STEP.ON = true;
  try {
    const m = nameMaqam(tune(1.18));
    assert.equal(m.label, 'Bayati on sol'); assert.equal(m.sure, false); assert.equal(m.or && m.or.fam, 'Kurd');
    assert.equal(nameMaqam(tune(1.0)).fam, 'Kurd', 'a true half step stays Kurd');
  } finally { MAQAM_STEP.ON = false; }
});
