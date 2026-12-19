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
import { MAQAM_JINS, MAQAM_UPPER, MAQAM_STEP, lowerJins } from '../../../js/maqam-name.js';
const at = (on, f) => { const was = { j: MAQAM_JINS.ON, u: MAQAM_UPPER.ON }; Object.assign(MAQAM_JINS, { ON: on.j ?? was.j }); Object.assign(MAQAM_UPPER, { ON: on.u ?? was.u }); try { return f(); } finally { MAQAM_JINS.ON = was.j; MAQAM_UPPER.ON = was.u; } };
// Bayati on ري with a half-flat مي low (51.3, as the app writes it) and a plain مي♭ an octave up (its upper Nahawand)
const shuri = [[50, 51.3, 53, 55, 53, 51.3, 50], [55, 57, 58, 60, 62, 63, 62, 60, 58, 57], [62, 63, 62, 60, 58, 57, 55], [58, 57, 55, 53, 51.3, 50], [55, 53, 51.3, 50]];
test('MAQAM_JINS is off in the app, MAQAM_UPPER on (build 911)', () => { assert.equal(MAQAM_JINS.ON, false); assert.equal(MAQAM_UPPER.ON, true); });
test('MAQAM_JINS: a low half-flat مي and a high plain مي♭ is Bayati on ري, not Kurd (off: Kurd first, as today)', () => {
  const N = tune(shuri);
  const st = MAQAM_STEP.ON; MAQAM_STEP.ON = false;   // the JINS case alone, without build 918's MAQAM_STEP
  try { assert.equal(at({ j: false }, () => nameMaqam(N)).fam, 'Kurd'); } finally { MAQAM_STEP.ON = st; }
  const m = at({ j: true }, () => nameMaqam(N)); assert.equal(m.label, 'Bayati on re');
  assert.equal(at({ j: false }, () => nameMaqam(N)).fam, 'Bayati', 'MAQAM_STEP on (build 918): the 1.3 second step is Bayati with JINS off too');
});
test('MAQAM_JINS: a real Kurd second step (1.0) stays Kurd; the jins is measured in the home octave', () => {
  const kurd = shuri.map((p) => p.map((x) => (x === 51.3 ? 51 : x)));
  const m = at({ j: true }, () => nameMaqam(tune(kurd))); assert.equal(m.fam, 'Kurd'); assert.equal(m.tonic, 're');
  const J = lowerJins(tune(kurd).map((n, i, a) => ({ ...n, p: n.fine })), 2); assert.equal(J.H, 50); assert.deepEqual(J.fams, ['Kurd']);
});
test('MAQAM_UPPER: a clip resting on صول with nothing below it is not sure Nahawand: Bayati on ري beside it', () => {
  const upper = [[55, 57, 58, 60, 58, 57, 55], [58, 60, 62, 63, 62, 60, 58, 57], [62, 60, 58, 57, 55], [57, 58, 57, 55]];
  // off: not sure already since build 910 (Nahawand's two scales under one name count as a second reading; no "X or X")
  const off = at({ u: false }, () => nameMaqam(tune(upper))); assert.equal(off.sure, false); assert.equal(off.or, null);
  const m = at({ u: true }, () => nameMaqam(tune(upper)));
  assert.equal(m.label, 'Nahawand on sol'); assert.equal(m.sure, false); assert.equal(m.or.label, 'Bayati on re');
  const below = [[55, 53, 51, 50, 51, 53, 55], ...upper];   // plays the 4th below its home: today's answer stays
  assert.equal(at({ u: true }, () => nameMaqam(tune(below))).or?.label === 'Bayati on re', false);
});

// Builder 8b: MAQAM_REST and MAQAM_DIR (both off in the app)
import { MAQAM_REST, MAQAM_DIR } from '../../../js/maqam-name.js';
const with8b = (on, f) => { const was = { r: MAQAM_REST.ON, d: MAQAM_DIR.ON }; MAQAM_REST.ON = on.r ?? was.r; MAQAM_DIR.ON = on.d ?? was.d; try { return f(); } finally { MAQAM_REST.ON = was.r; MAQAM_DIR.ON = was.d; } };
// Rast on فا, the owner's video: rising with a half-flat مي (75.5), falling with a plain مي♭ (75)
const rastFa = [[65, 67, 68.5, 70, 72, 74, 75.5, 77], [77, 75, 74, 72, 70, 68.5, 67, 65], [65, 67, 68.5, 70, 72, 70, 68.5, 67, 65], [72, 74, 75.5, 77, 75, 74, 72, 70, 68.5, 67, 65]];
test('MAQAM_REST is on (build 911), MAQAM_DIR off in the app', () => { assert.equal(MAQAM_REST.ON, true); assert.equal(MAQAM_DIR.ON, false); });
test('MAQAM_DIR: a Rast tune that comes down through si flat fits Rast best (off: Bayati on its 2nd fits as well, only the home decides)', () => {
  const N = tune(rastFa), cost = (m, l) => m.cands.find((c) => c[0] === l)[1];
  const off = with8b({ d: false }, () => nameMaqam(N)), on = with8b({ d: true }, () => nameMaqam(N));
  assert.equal(cost(off, 'Rast on fa'), cost(off, 'Bayati on sol'));
  assert.equal(on.label, 'Rast on fa'); assert.ok(cost(on, 'Rast on fa') < cost(on, 'Bayati on sol'));
});
test('MAQAM_DIR: a Bayati tune that rises through its 6th (si flat) is still Bayati, not Rast', () => {
  const N = tune(bayati);
  assert.equal(with8b({ d: true }, () => nameMaqam(N)).label, 'Bayati on re');
});
test('MAQAM_DIR: Nahawand falling with si natural (the app exercise) keeps Nahawand', () => {
  const nah = [[60, 62, 63, 65, 67, 68, 71, 72], [72, 71, 68, 67, 65, 63, 62, 60], [67, 65, 63, 62, 60], [62, 63, 62, 60]];
  assert.equal(with8b({ d: true }, () => nameMaqam(tune(nah))).label, with8b({ d: false }, () => nameMaqam(tune(nah))).label);
});
test('MAQAM_REST: a tune that does not come to rest on its home is never sure, even with no second name', () => {
  const part = tune([[60, 62, 63.5, 65, 67, 65, 63.5], [63.5, 65, 67, 69, 70.5, 72, 70.5, 69, 67, 65, 63.5], [65, 63.5, 62, 63.5], [67, 65, 63.5]]);
  const off = with8b({ r: false }, () => nameMaqam(part)), on = with8b({ r: true }, () => nameMaqam(part));
  assert.equal(on.sure, false); assert.equal(on.label, off.label);
  assert.equal(with8b({ r: true }, () => nameMaqam(tune(bayati))).sure, true);   // a whole tune resting on its home stays sure
});

// Builder 8b: MAQAM_SIKAH (off in the app)
import { MAQAM_SIKAH } from '../../../js/maqam-name.js';
const sik = (on, f) => { const was = MAQAM_SIKAH.ON; MAQAM_SIKAH.ON = on; try { return f(); } finally { MAQAM_SIKAH.ON = was; } };
// Sikah on مي half-flat (63.5): the notes of Rast on دو, the phrases close on مي half-flat
const sikah = [[63.5, 65, 67, 65, 63.5], [63.5, 65, 67, 69, 70.5, 72, 70.5, 69, 67, 65, 63.5], [67, 65, 63.5, 62, 63.5], [65, 67, 65, 63.5, 62, 63.5]];
const rastDo = [[60, 62, 63.5, 65, 67, 65, 63.5, 62, 60], [67, 69, 70.5, 72, 70.5, 69, 67, 65, 63.5, 62, 60], [62, 63.5, 65, 63.5, 62, 60], [63.5, 62, 60]];
test('MAQAM_SIKAH is off in the app', () => assert.equal(MAQAM_SIKAH.ON, false));
test('MAQAM_SIKAH: a tune resting on مي half-flat is Sikah, never sure, with Rast on دو beside it (off: Rast)', () => {
  assert.equal(sik(false, () => nameMaqam(tune(sikah))).fam, 'Rast');
  const m = sik(true, () => nameMaqam(tune(sikah)));
  assert.equal(m.label, 'Sikah on mi½b'); assert.equal(m.sure, false); assert.equal(m.or.label, 'Rast on do');
});
test('MAQAM_SIKAH: a Rast tune resting on دو stays Rast on دو', () => {
  const m = sik(true, () => nameMaqam(tune(rastDo)));
  assert.equal(m.label, 'Rast on do');
});
test('MAQAM_SIKAH: a Bayati tune keeps its name and sureness', () => {
  const off = sik(false, () => nameMaqam(tune(bayati))), on = sik(true, () => nameMaqam(tune(bayati)));
  assert.equal(on.label, off.label); assert.equal(on.sure, off.sure);
});
