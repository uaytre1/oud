// SHOW (js/notes.js): the note that was heard is the note he sees and prints: the home note's name, the neck, the marks beside a note.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NOTES, SHOW, maqamLabel, homePcOf, isHomePc } from '../../../js/notes.js';
import { homeName, moveSong } from '../../../js/my-songs.js';
import { maqamArabic } from '../../../js/note-sheet.js';
import { PREF, SOLFA } from '../../../js/upload-analyze.js';
const plain = (s) => s.replace(/[\u2066-\u2069]/g, '');
const off = (k, f) => { const was = SHOW[k]; SHOW[k] = false; try { return f(); } finally { SHOW[k] = was; } };

test('HOME_MI: a home note Mi is مي♮, as the notes are written; only Sikah rests on مي½♭', () => {
  assert.equal(plain(maqamLabel('Kurd on Mi')), 'Kurd on مي♮');
  assert.equal(plain(maqamLabel('Sikah on Mi')), 'Sikah on مي½♭'); assert.equal(plain(maqamLabel('Sikah on Mi½♭')), 'Sikah on مي½♭');
  assert.equal(plain(maqamLabel('Bayati on Re or Kurd on Mi')), 'Bayati on ري or Kurd on مي♮'); assert.equal(plain(maqamLabel('Ajam on Si♭')), 'Ajam on سي♭');
  assert.equal(plain(homeName('Kurd', 'mi', NOTES)), 'مي♮'); assert.equal(plain(homeName('Sikah', 'mi½b', NOTES)), 'مي½♭'); assert.equal(plain(homeName('Bayati', 're', NOTES)), 'ري');
  assert.equal(maqamArabic('Kurd on Mi', { family: 'Kurd', tonic: 'mi', or: null }), 'كرد على مي♮');
  assert.equal(maqamArabic('Kurd on Mi', null), 'كرد على مي♮');
  const base = { maqam: 'Bayati on Re', maqamRead: { family: 'Bayati', tonic: 're', or: null }, versions: [{ id: 'upload', tuning: { offset: 0, shift: 0 }, passes: [{ id: 'p1', notes: [[0, 're', 1]] }] }] };
  const up = moveSong(base, 2, NOTES, PREF, SOLFA);
  assert.equal(plain(maqamLabel(up.maqam)).split(' on ')[1], plain(NOTES[up.versions[0].passes[0].notes[0][1]].ar));   // the home note as its own notes are written
});
test('HOME_MI: the drone and the big dot take the home note to the quarter tone', () => {
  assert.equal(homePcOf('Kurd on Mi'), 4); assert.equal(homePcOf('Sikah on Mi½♭'), 3.5); assert.equal(homePcOf('Ajam on Si♭'), 10); assert.equal(homePcOf('8 maqamat'), null);
  assert.ok(isHomePc(NOTES.re.midi, 2) && isHomePc(NOTES.reH.midi, 2)); assert.ok(!isHomePc(NOTES.reHF.midi, 2) && !isHomePc(NOTES.reHFL.midi, 2));
  assert.ok(isHomePc(NOTES.mi.midi, 3.5) && !isHomePc(NOTES.miB.midi, 3.5));
});
test('HOME_MI off: the names of build 937', () => off('HOME_MI', () => {
  assert.equal(plain(maqamLabel('Kurd on Mi')), 'Kurd on مي½♭'); assert.equal(plain(homeName('Kurd', 'mi', NOTES)), 'مي½♭');
  assert.equal(maqamArabic('Kurd on Mi', { family: 'Kurd', tonic: 'mi', or: null }), 'كرد على مي½♭');
}));

import { layEdits } from '../../../js/note-edit.js';
import { buildPass } from '../../../js/library.js';
test('EDIT_CLEAN: a high note corrected an octave down is the lower note in every way', () => {
  const raw = { id: 'p1', title: 'x', end: 2, notes: [[0, 'laH', 1], [1, 're', 1]] }, fix = () => layEdits(buildPass(raw), raw, new Map([[0, { key: 'la' }]])).notes[0];
  const n = fix(); assert.equal(n.midi, 57); assert.equal(n.string, 2); assert.equal(n.high, undefined);
  assert.equal(layEdits(buildPass(raw), raw, new Map([[0, { key: 'solH' }]])).notes[0].high, true);
  assert.equal(off('EDIT_CLEAN', fix).high, true);
});

import { STRINGS, STRING5_OPTIONS, STRING6_OPTIONS, placeLow, openMidi, neckStrings } from '../../../js/notes.js';
const oud = (a, b, five) => { const s = STRINGS.map((x) => ({ ...x })); Object.assign(s[4], STRING5_OPTIONS[a]); Object.assign(s[5], STRING6_OPTIONS[b]); return s.slice(0, five ? 5 : 6); };
test('OWN_NECK: the neck measures from this oud\'s own open strings', () => {
  try {
    placeLow(oud(1, 3));   // string 5 = فا, string 6 = دو (the دو دو set)
    assert.equal(openMidi(5), 41); assert.equal(openMidi(6), 36); assert.equal(plain(neckStrings()[5].ar), 'دو');
    assert.equal(NOTES.solL.string, 5); assert.equal(NOTES.solL.midi - openMidi(5), 2);   // finger 1, two half steps up: not on the nut
    for (const n of Object.values(NOTES)) assert.ok(n.midi - openMidi(n.string) > -0.3, `${n.name} under its string`);
    off('OWN_NECK', () => { assert.equal(openMidi(5), 43); assert.equal(openMidi(6), 41); });
    placeLow(oud(1, 0, true)); assert.equal(openMidi(5), 41);
  } finally { placeLow(STRINGS); }
});
test('PLACE_TRUE: a note this oud cannot play says so; between far strings it is up the lower one', () => {
  try {
    placeLow(oud(0, 0));   // string 5 = صول 43, string 6 = فا 41
    assert.ok(NOTES.doLL.under && NOTES.doLL.string === 6); assert.equal(NOTES.faL.under, undefined);
    placeLow(oud(1, 3)); assert.equal(NOTES.doLL.under, undefined); assert.equal(NOTES.doLL.finger, 0);   // the دو دو set has it
    placeLow(oud(0, 3)); assert.equal(NOTES.faSL.string, 6); assert.equal(NOTES.faSL.high, true);   // فا♯, six half steps over the low دو
    placeLow(oud(0, 0, true)); assert.ok(NOTES.faL.under && NOTES.faL.string === 5); assert.equal(NOTES.faSL.high, undefined);   // five strings: no string 6 is named
    for (const n of Object.values(NOTES)) assert.ok(n.string <= 5);
    off('PLACE_TRUE', () => { placeLow(oud(0, 0)); assert.equal(NOTES.doLL.under, undefined); });
  } finally { placeLow(STRINGS); }
});

import { maqamSaid, familySaid } from '../../../js/notes.js';
import { planWithMode } from '../../../js/learn-mode.js';
import { summaryLine } from '../../../js/my-songs.js';
test('MAYBE: an unsure maqam is never written as sure', () => {
  const s = { title: 'x', maqam: 'Kurd on Re', maqamSure: false }, two = { maqam: 'Kurd on Re or Nahawand on Sol', maqamSure: false }, sure = { maqam: 'Kurd on Re', maqamSure: true };
  assert.equal(plain(maqamSaid(s)), 'Possible Kurd on ري'); assert.equal(familySaid(s), 'Possible Kurd');
  assert.equal(plain(maqamSaid(two)), 'Kurd on ري or Nahawand on صول'); assert.equal(familySaid(two), 'Kurd or Nahawand');
  assert.equal(familySaid({ maqam: 'Bayati on Re or Bayati on La', maqamSure: false }), 'Possible Bayati');
  assert.equal(plain(maqamSaid(sure)), 'Kurd on ري'); assert.equal(plain(maqamSaid({ maqam: 'Bayati on Re' })), 'Bayati on ري'); assert.equal(familySaid({ maqam: 'Bayati on Re' }), 'Bayati');
  const items = [{ song: 'x', version: 'upload', pass: 'p1', section: 1, mode: 'slow', title: 't' }], say = (song) => ['ear', 'notes'].flatMap((mode) => planWithMode(items, { mode, song, learned: () => false })).map((x) => x.reason).join(' ');
  assert.ok(!/is in Kurd/.test(say(s))); assert.ok(/may be in Kurd/.test(say(s))); assert.ok(/is in Kurd/.test(say({ ...sure, title: 'x' })));
  const rec = { song: { ...s, made: '2026-12-24', versions: [{ passes: [{ notes: [[0, 're', 1]] }] }] } };
  assert.match(summaryLine(rec, 1), /possible Kurd on Re/);
  off('MAYBE', () => { assert.equal(plain(maqamSaid(s)), 'Kurd on ري'); assert.equal(familySaid(two), 'Kurd'); assert.ok(/is in Kurd/.test(say(s))); });
});

import { hintNotes, transposeScale, scaleKeys } from '../../../js/by-ear-core.js';
import { SONGS } from '../../../js/library.js';
test('HOME_SCALE: the ear hint offers the maqam on the song\'s own home; a moved scale never loses a quarter tone', () => {
  const maq = SONGS.find((s) => s.id === 'maqamat'), hint = (m, f) => hintNotes({ maqam: m }, maq, f, NOTES).map((n) => plain(n.ar)).join(' ');
  assert.equal(hint('Bayati on Sol', 'bayati'), 'صول لا½♭ سي♭ دو ري مي♭ فا صول');
  assert.equal(hint('Bayati on Re', 'bayati'), 'ري مي½♭ فا صول لا سي♭ دو ري');
  assert.equal(hint('Bayati on La', 'bayati'), 'لا سي½♭ دو ري مي♮ فا صول لا');
  assert.equal(hint('Ajam on Si♭', 'ajam'), 'سي♭ دو ري مي♭ فا صول لا سي♭');
  const rast = scaleKeys(maq.versions.find((v) => v.id === 'rast'));
  assert.deepEqual(transposeScale(rast, NOTES, 'Re'), []);   // no key for دو½♯: before, a plain دو stood there
  assert.equal(transposeScale(rast, NOTES, 'Sol').length, rast.length);
  assert.ok(off('HOME_SCALE', () => transposeScale(rast, NOTES, 'Re')).length);
});

import { groupsOf } from '../../../js/library.js';
test('UNSURE_SEEN: an unsure note practised with "All notes" stays marked; naming it makes it sure', () => {
  const raw = { id: 'p1', title: 'x', end: 3, notes: [[0, 're', 1, 'u'], [1, 'fa', 1], [1.3, 'fa', 1, 'r'], [2, 'sol', 1, 'u'], [2.4, 'sol', 1, 'r']] }, n = buildPass(raw).notes;
  assert.deepEqual(n.map((x) => !!x.unsure), [true, false, false, true, false]); assert.ok(n.every((x) => !x.grace));
  assert.deepEqual(groupsOf(n).map((g) => [g.key, g.count, !!g.unsure]), [['re', 1, true], ['fa', 2, false], ['sol', 2, true]]);   // UNSURE_STROKE: one unsure stroke of two marks the chip
  assert.equal(layEdits(buildPass(raw), { ...raw, notes: raw.notes.map((x) => (x[3] === 'u' ? [...x.slice(0, 3), 'g'] : x)) }, new Map([[0, { key: 're' }]])).notes[0].unsure, undefined);
  assert.ok(!('unsure' in buildPass({ ...raw, notes: raw.notes.map((x) => (x[3] === 'u' ? x.slice(0, 3) : x)) }).notes[0]));
});
test('UNSURE_STROKE: one unsure stroke in a repeated note marks the whole chip and says how many', () => {
  const g = (flags) => groupsOf(buildPass({ id: 'p1', title: 'x', end: 3, notes: flags.map((f, i) => [i * 0.3, 're', 1, ...(f ? [f] : [])]) }).notes)
    .map((x) => [x.count, !!x.unsure, x.unsureOf]);
  assert.deepEqual(g(['u', 'r', 'r']), [[3, true, 1]]);   // the first stroke unsure: before, "String 3, open" as if sure
  assert.deepEqual(g(['', 'r', 'r']), [[3, false, undefined]]);
  assert.deepEqual(g(['u']), [[1, true, undefined]]);
  assert.deepEqual(off('UNSURE_STROKE', () => g(['u', 'r', 'r'])), [[3, false, undefined]]);
});

import * as earCore from '../../../js/by-ear-core.js';
import { stepWords } from '../../../js/by-ear-core.js';
import fs from 'node:fs';
test('MAYBE_GAME: the call-and-response game never names an unsure maqam as sure', () => {
  const names = (song) => earCore.gameNames(song, 'Bayati', 'لا');
  const maybe = { maqam: 'Bayati on La', maqamSure: false }, sure = { maqam: 'Bayati on La', maqamSure: true };
  assert.equal(names(maybe).name, 'Possible Bayati on لا'); assert.equal(stepWords(2, names(maybe).family), '2 notes up in the scale');
  assert.equal(names({ ...maybe, maqam: 'Bayati on La or Kurd on La' }).name, 'Possible Bayati on لا');
  assert.equal(names(sure).name, 'Bayati on لا'); assert.equal(stepWords(2, names(sure).family), '2 notes up in Bayati');
  assert.equal(names({ maqam: 'Bayati on Re' }).name, 'Bayati on لا');   // the app's own songs carry no mark
  assert.deepEqual(off('MAYBE_GAME', () => names(maybe)), names(sure));
  const src = fs.readFileSync(new URL('../../../js/by-ear.js', import.meta.url), 'utf8');
  assert.match(src, /\.\.\.gameNames\(song, /);   // the game takes its names from here
});
