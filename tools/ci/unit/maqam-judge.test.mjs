import test from 'node:test';
import assert from 'node:assert/strict';
import { MAQAM_SURE, MAQAM_FIRST, judgeMaqam } from '../../../js/maqam-judge.js';
import { nameMaqam, applyMaqamName, SOLFA_OF } from '../../../js/maqam-name.js';

// a made tune: phrases of 0.25 s notes, each ending held 0.8 s
const tune = (phrases, bend = 0) => { const out = []; let t = 0; for (const p of phrases) p.forEach((m, i) => { out.push({ t, midi: m, fine: m + bend }); t += i === p.length - 1 ? 0.8 : 0.25; }); return out; };
const bayati = [[50, 51.5, 53, 55, 53, 51.5, 50], [55, 57, 58, 57, 55, 53, 51.5, 53], [53, 51.5, 50, 48, 50], [55, 53, 51.5, 50], [50, 51.5, 53, 55, 57, 55, 53, 51.5, 50], [53, 55, 53, 51.5, 50]];
const rast = [[48, 50, 51.5, 53, 55, 53, 51.5, 50, 48], [55, 57, 58.5, 60, 58.5, 57, 55], [55, 53, 51.5, 50, 48], [48, 50, 51.5, 53, 55], [53, 51.5, 50, 48, 50, 48]];
const on = (S, F, f) => { MAQAM_SURE.ON = S; MAQAM_FIRST.ON = F; try { return f(); } finally { MAQAM_SURE.ON = false; MAQAM_FIRST.ON = false; } };
const ask = (N) => judgeMaqam(nameMaqam(N), N, SOLFA_OF);

test('SURE is on, FIRST is off (build 948); with both off the namer\'s own answer comes back untouched', () => {
  assert.equal(MAQAM_SURE.ON, true); assert.equal(MAQAM_FIRST.ON, false); MAQAM_SURE.ON = false;
  const N = tune(bayati), m = nameMaqam(N); assert.equal(judgeMaqam(m, N, SOLFA_OF), m); assert.equal(judgeMaqam(null, N, SOLFA_OF), null); MAQAM_SURE.ON = true;
});
test('a whole Bayati tune that rests on its home stays sure', () => {
  const r = on(true, true, () => ask(tune(bayati))); assert.equal(r.label, 'Bayati on re'); assert.equal(r.sure, true); assert.equal(r.or, null);
});
test('the same tune with a second step between Kurd and Bayati is not sure, and two names are given', () => {
  const N = tune(bayati).map((n) => (n.midi === 51.5 ? { ...n, fine: 51.12 } : n)), r = on(true, false, () => ask(N));
  assert.equal(r.sure, false); assert.ok(r.or); assert.notEqual(r.or.label, r.label);
});
test('Rast is never said as sure: Sikah and Bayati have the same notes', () => {
  assert.equal(nameMaqam(tune(rast)).sure, true);   // the namer alone is sure
  const r = on(true, false, () => ask(tune(rast))); assert.equal(r.label, 'Rast on do'); assert.equal(r.sure, false); assert.ok(r.or);
});
// the three ways the first form of MAQAM_SURE said a wrong name as sure where the namer was not sure (found by the check of 24 December)
test('a Kurd whose second step is a quarter of a half step high or more is never a sure Bayati', () => {
  for (const s2 of [51.25, 51.28, 51.3]) {
    const N = tune([...bayati, ...bayati]).map((n) => (n.midi === 51.5 ? { ...n, midi: 51, fine: s2 } : n)), m = nameMaqam(N), r = on(true, false, () => ask(N));
    assert.equal(m.sure, false, `the namer is not sure at ${s2}`); assert.equal(r.sure, false, `${r.label} at ${s2}`); assert.ok(r.or);
  }
});
test('a part of a Rast that rests on its second note but does not come home there is never a sure Bayati', () => {
  const part = [[50, 51.5, 53, 51.5, 50], [55, 53, 51.5, 53, 51.5, 50], [50, 51.5, 53, 55, 53, 51.5, 50], [53, 55, 57, 58, 57, 55, 53], [51.5, 53, 51.5, 50, 48, 50], [55, 57, 55, 53, 51.5, 50], [53, 51.5, 50, 51.5, 53], [57, 55, 53, 51.5, 53, 55], [55, 53, 51.5, 50, 51.5, 53, 55]];
  const N = tune(part), r = on(true, false, () => ask(N)); assert.equal(nameMaqam(N).sure, false); assert.equal(r.sure, false, r.label);
});
test('notes without a single pause: no phrase end is heard, so never sure where the namer is not', () => {
  const N = tune([...bayati, ...bayati]).map((n, i) => ({ ...n, t: i * 0.09 })), r = on(true, false, () => ask(N)); assert.equal(nameMaqam(N).sure, false); assert.equal(r.sure, false, r.label);
});
test('half a half step off the keys: never sure', () => {
  for (const d of [0.5, -0.5]) { const r = on(true, true, () => ask(tune(bayati, d))); assert.equal(r.sure, false); }
});
test('MAQAM_FIRST: a name that rests on its home is never moved', () => {
  const r = on(false, true, () => ask(tune(rast))); assert.equal(r.label, 'Rast on do'); assert.equal(r.sure, true);
});
test('the hook: with both on, only what is shown changes, never a note', () => {
  const keys = { re: { midi: 50 }, miB: { midi: 51 }, miQ: { midi: 51.3 }, fa: { midi: 53 }, sol: { midi: 55 }, la: { midi: 57 }, si: { midi: 58 }, doL: { midi: 48 } };
  const N = tune(bayati), key = (m) => Object.keys(keys).find((k) => keys[k].midi === Math.floor(m));
  const res = () => ({ start: 0, offset: 0, maqam: 'Kurd on re', notes: N.map((n) => [n.t, key(n.midi), 1]) });
  const T = { t: [], m: [], c: [] }; for (let t = 0; t < N.at(-1).t + 1; t += 0.01) { const n = N.filter((x) => x.t <= t + 1e-9).at(-1); T.t.push(t); T.m.push(n.midi); T.c.push(1); }
  const a = applyMaqamName(res(), T, keys), b = on(true, true, () => applyMaqamName(res(), T, keys));
  assert.deepEqual(a.notes, b.notes); assert.equal(b.maqam, 'Bayati on re');
});
