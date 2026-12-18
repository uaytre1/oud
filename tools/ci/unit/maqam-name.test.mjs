import test from 'node:test';
import assert from 'node:assert/strict';
import { MAQAM_NAME, nameMaqam, applyMaqamName, fineFromTrack } from '../../../js/maqam-name.js';

// a made tune: phrases of 0.25 s notes, each ending held 0.8 s; fine = the played pitch (a quarter tone where it is one)
const tune = (phrases, written = (m) => m) => {
  const out = []; let t = 0;
  for (const p of phrases) p.forEach((m, i) => { out.push({ t, midi: written(m), fine: m }); t += i === p.length - 1 ? 0.8 : 0.25; });
  return out;
};
const bayati = [[50, 51.5, 53, 55, 53, 51.5, 50], [55, 57, 58, 57, 55, 53, 51.5, 53], [53, 51.5, 50, 48, 50], [55, 53, 51.5, 50]];
test('off in the app', () => assert.equal(MAQAM_NAME.ON, false));
test('a half-flat second step written as a plain one is still بياتي: the measured pitch decides', () => {
  const m = nameMaqam(tune(bayati, (x) => Math.floor(x)));   // the reader wrote مي♭ (51) for the played 51.5
  assert.equal(m.label, 'Bayati on re'); assert.equal(m.sure, true);
});
test('the same tune played with a plain مي♭ is كرد', () => {
  const m = nameMaqam(tune(bayati.map((p) => p.map((x) => (x === 51.5 ? 51 : x)))));
  assert.equal(m.fam, 'Kurd'); assert.equal(m.tonic, 're');
});
test('same notes, other home: كرد لا, not عجم فا, when the tune rests on لا', () => {
  const kurdLa = [[57, 58, 60, 62, 60, 58, 57], [60, 62, 64, 65, 64, 62, 60, 58, 57], [62, 60, 58, 57, 55, 57], [58, 60, 58, 57]];
  const m = nameMaqam(tune(kurdLa));
  assert.equal(m.label, 'Kurd on la');
});
test('a part that does not end on its home is never named alone', () => {
  const part = tune(bayati.slice(0, 2)).concat(tune([[55, 57, 55]]).map((n) => ({ ...n, t: n.t + 20 })));
  const m = nameMaqam(part);
  assert.equal(m.sure, false); assert.ok(m.or);
});
test('too few notes: no name', () => assert.equal(nameMaqam(tune([[50, 51.5, 53]])), null));
test('the hook changes only the name, never a note', () => {
  const N = tune(bayati), keys = { re: { midi: 50 }, miB: { midi: 51 }, fa: { midi: 53 }, sol: { midi: 55 }, la: { midi: 57 }, si: { midi: 58 }, doL: { midi: 48 } };
  const key = (m) => Object.keys(keys).find((k) => keys[k].midi === Math.floor(m));
  const res = { start: 1, offset: 0.2, maqam: 'Ajam on si', notes: N.map((n) => [n.t, key(n.fine), 1]) };
  const track = { t: [], m: [], c: [] };
  for (let t = 0; t < 1 + N[N.length - 1].t + 1; t += 0.01) {
    const n = [...N].reverse().find((x) => x.t + 1 <= t); track.t.push(t); track.m.push(n ? n.fine + 0.2 : NaN); track.c.push(0.9);
  }
  const before = JSON.stringify(res.notes);
  const f = fineFromTrack(res, track, keys);
  assert.ok(Math.abs(f[1].fine - 51.5) < 0.02);
  applyMaqamName(res, track, keys);
  assert.equal(JSON.stringify(res.notes), before);
  assert.equal(res.maqam, 'Bayati on re'); assert.equal(res.maqamName.reader, 'Ajam on si');
});
