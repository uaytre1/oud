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
test('on in the app (build 910)', () => assert.equal(MAQAM_NAME.ON, true));
test('two scales under one name give no "X or X": Nahawand on sol without its seventh stays unsure, with no repeated or', () => {
  const nah = [[55, 57, 58, 60, 62, 60, 58, 57, 55], [58, 60, 62, 63, 62, 60, 58, 57], [62, 60, 58, 57, 55], [57, 58, 57, 55]];
  const m = nameMaqam(tune(nah));
  assert.equal(m.label, 'Nahawand on sol'); assert.equal(m.sure, false);
  assert.ok(!m.or || m.or.label !== m.label);
});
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
import { MAQAM_SPELL, spellChanges } from '../../../js/maqam-name.js';
const K = { re: { midi: 50 }, miB: { midi: 51 }, mi: { midi: 51.3 }, fa: { midi: 53 }, sol: { midi: 55 }, la: { midi: 57 }, si: { midi: 58 } };
test('MAQAM_SPELL is off in the app', () => assert.equal(MAQAM_SPELL.ON, false));
test('a مي♭ played half-flat in بياتي is respelled; nothing else changes', () => {
  const notes = [['re', 50], ['miB', 51.45], ['fa', 53], ['miB', 51.5], ['re', 50], ['sol', 55]].map(([key, fine]) => ({ key, fine }));
  const ch = spellChanges(notes, { fam: 'Bayati', tonic: 're' }, K);
  assert.deepEqual(ch.map((c) => [c.i, c.from, c.to]), [[1, 'miB', 'mi'], [3, 'miB', 'mi']]);
});
test('a مي♭ played plain in كرد, or measured between, is left alone', () => {
  const plain = [['re', 50], ['miB', 51.02], ['miB', 50.97], ['fa', 53]].map(([key, fine]) => ({ key, fine }));
  assert.equal(spellChanges(plain, { fam: 'Kurd', tonic: 're' }, K).length, 0);
  assert.equal(spellChanges(plain, { fam: 'Bayati', tonic: 're' }, K).length, 0);
  const between = [['miB', 51.22], ['miB', 51.25], ['re', 50]].map(([key, fine]) => ({ key, fine }));
  assert.equal(spellChanges(between, { fam: 'Bayati', tonic: 're' }, K).length, 0);
});
test('a half-flat written for a plain مي♭ in كرد goes back to مي♭', () => {
  const notes = [['mi', 51.0], ['mi', 50.95], ['re', 50]].map(([key, fine]) => ({ key, fine }));
  assert.deepEqual(spellChanges(notes, { fam: 'Kurd', tonic: 're' }, K).map((c) => c.to), ['miB', 'miB']);
});
import { keepNamer } from '../../../js/maqam-name.js';
test('keepNamer: switch off (no namer result) changes nothing', () => {
  const mr = { family: 'Ajam', tonic: 'fa', or: null, uncertain: false, reason: 'home' }, cues = [{ t: 1 }], regions = { upper: 1 };
  const o = keepNamer(undefined, mr, cues, regions);
  assert.equal(o.mr, mr); assert.equal(o.cues, cues); assert.equal(o.regions, regions);
});
test('keepNamer: the review moved the name (relative Nahawand): the namer\'s sure name is kept, cues dropped', () => {
  const nm = { fam: 'Kurd', tonic: 'la', sure: true, or: null };
  const mr = { family: 'Nahawand', tonic: 're', or: { family: 'Ajam', tonic: 'fa' }, uncertain: true, reason: 'relative', rests: 4 };
  const o = keepNamer(nm, mr, [{ t: 1 }, { t: 9 }], null);
  assert.deepEqual([o.mr.family, o.mr.tonic, o.mr.or, o.mr.uncertain, o.mr.reason, o.mr.rests], ['Kurd', 'la', null, false, 'home', 4]);
  assert.deepEqual(o.cues, []); assert.equal(o.regions, null);
});
test('keepNamer: same name as the review: its cues stay, the namer decides how sure', () => {
  const nm = { fam: 'Bayati', tonic: 're', sure: true, or: null };
  const mr = { family: 'Bayati', tonic: 're', or: null, uncertain: true, reason: 'short' }, cues = [{ t: 1 }, { t: 9 }];
  const o = keepNamer(nm, mr, cues, null);
  assert.equal(o.mr.uncertain, false); assert.equal(o.mr.reason, 'home'); assert.equal(o.cues, cues);
  const a = keepNamer(nm, { ...mr, reason: 'answer', uncertain: true }, cues, null);
  assert.equal(a.mr.reason, 'answer');
});
test('keepNamer: two regions are shown only when they are the namer\'s own pair', () => {
  const regions = { upper: { family: 'Nahawand', tonic: 'sol' }, lower: { family: 'Bayati', tonic: 're' } };
  const mr = { family: 'Bayati', tonic: 're', or: regions.upper, uncertain: true, reason: 'regions' };
  const pair = keepNamer({ fam: 'Bayati', tonic: 're', sure: false, or: { fam: 'Nahawand', tonic: 'sol' } }, mr, [], regions);
  assert.equal(pair.regions, regions); assert.equal(pair.mr.reason, 'regions');
  const sure = keepNamer({ fam: 'Bayati', tonic: 're', sure: true, or: null }, mr, [], regions);
  assert.equal(sure.regions, null); assert.equal(sure.mr.or, null); assert.equal(sure.mr.uncertain, false);
});
import { makeSong } from '../../../js/my-songs.js';
test('the saved song keeps the namer\'s "not sure" even with no second name; without the namer, as before', () => {
  const r = { notes: [[0, 'sol', 1], [0.8, 'la', 1]], levels: [0, 0], tremolo: [], end: 2, maqamFamily: 'Nahawand', tonic: 'sol', maqamOr: null,
    maqam: 'Nahawand on sol', offset: 0, shift: 0, start: 0.5, maqamName: { fam: 'Nahawand', tonic: 'sol', sure: false, or: null } };
  const s = makeSong(r, { id: 'my-n', name: 'n', duration: 3 });
  assert.ok(!/ or /.test(s.maqam)); assert.equal(s.maqamSure, false);
  assert.equal(makeSong({ ...r, maqamName: undefined }, { id: 'my-n', name: 'n', duration: 3 }).maqamSure, true);
  assert.equal(makeSong({ ...r, maqamName: { ...r.maqamName, sure: true } }, { id: 'my-n', name: 'n', duration: 3 }).maqamSure, true);
});
