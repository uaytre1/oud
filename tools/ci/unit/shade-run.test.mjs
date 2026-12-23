// SHADE_RUN (js/shade-run.js, off): a run of si (or mi) that sounds the sister shade gets it; one note alone, or a drifting tuning, never does.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SHADE_RUN, SISTER, shadeRun } from '../../../js/shade-run.js';
import { applyMelAfter } from '../../../js/ear.js';
import { NOTES } from '../../../js/notes.js';

const SR = 22050, M = (k) => NOTES[k].midi;
function make(list, flags = {}) {   // [key, how far it really sounds from it], .4 s apart; the pYIN track says what sounds
  const y = new Float32Array(Math.ceil((list.length * .4 + 1) * SR)), track = { t: [], m: [], c: [] }; list.forEach(([k, d], i) => { const f = 440 * 2 ** ((M(k) + d - 69) / 12), a = Math.round((i * .4 + .2) * SR); for (let n = 0; n < .38 * SR; n++) for (let h = 1; h <= 6; h++) y[a + n] += .1 / h * Math.sin(2 * Math.PI * f * h * n / SR) * Math.exp(-n / SR / .3); });
  for (let j = 0; j * 256 < y.length; j++) { const t = j * 256 / SR, i = Math.floor((t - .2) / .4), q = t >= .2 && list[i]; track.t.push(t); track.m.push(q ? M(q[0]) + q[1] : NaN); track.c.push(q ? .9 : 0); }
  return { y, track, r: { start: .2, offset: 0, notes: list.map(([k], i) => flags[i] ? [i * .4, k, 1, flags[i]] : [i * .4, k, 1]) } }; }
const names = (r) => (applyMelAfter(r, NOTES), r.notes.map((n) => n[1]).join(' '));

test('SHADE_RUN is one of the app\'s switches, and the shades are sisters', () => { assert.equal(typeof SHADE_RUN.ON, 'boolean'); for (const k in SISTER) assert.equal(SISTER[SISTER[k]], k); });
test('a phrase with si half flat is written so, the si flat before and after stays', () => {
  const { y, track, r } = make([['si', 0], ['la', 0], ['sol', 0], ['si', .55], ['do', 0], ['si', .55], ['la', 0], ['sol', 0], ['si', 0], ['la', 0]]);
  assert.equal(shadeRun(y, track, r, NOTES), 2); assert.equal(names(r), 'si la sol siQ do siQ la sol si la');
});
test('one note alone is left', () => { const { y, track, r } = make([['si', 0], ['la', 0], ['sol', 0], ['si', .55], ['do', 0], ['si', 0], ['la', 0], ['sol', 0]]); assert.equal(shadeRun(y, track, r, NOTES), 0); });
test('a drifting tuning is no shade', () => { const { y, track, r } = make([['re', .4], ['la', .4], ['sol', .4], ['si', .45], ['do', .4], ['si', .45], ['la', .4], ['sol', .4]]); assert.equal(shadeRun(y, track, r, NOTES), 0); });
test('two measures must agree', () => { const { y, track, r } = make([['si', 0], ['la', 0], ['sol', 0], ['si', 0], ['do', 0], ['si', 0], ['la', 0], ['sol', 0]]); track.m = track.m.map((m) => Math.abs(m - 58) < .01 ? 58.55 : m); assert.equal(shadeRun(y, track, r, NOTES), 0); });
test('unsure notes and notes made sure later follow the phrase', () => {
  const { y, track, r } = make([['re', 0], ['la', 0], ['sol', 0], ['si', .55], ['si', .55], ['si', .55], ['la', 0], ['sol', 0]], { 4: 'g' }); r.promoteAfter = [{ t: 1.6, key: 'si', gap: .07 }];
  assert.equal(shadeRun(y, track, r, NOTES), 2); assert.equal(r.promoteAfter[0].key, 'siQ'); assert.equal(names(r), 're la sol siQ siQ siQ la sol');
});
