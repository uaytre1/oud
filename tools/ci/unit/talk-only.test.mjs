// OUD_CHECK.TALK (2026-12-25): somebody only talking is refused; an oud, also with talk over it, is not; off = as before
import test from 'node:test';
import assert from 'node:assert/strict';
import { oudCheck, OUD_CHECK } from '../../../js/upload-analyze.js';
const good = Array.from({ length: 40 }, () => ({ template: 60, sieve: 60, pyin: 60 }));
const rec = (vocalGlide, fit) => ({ votes: good, scene: { metrics: { vocalGlide } }, fits: [['Ajam on re', fit]] });
test('talk: slides and fits no maqam', () => { const o = oudCheck(rec(0.34, 0.169)); assert.equal(o.notOud, true); assert.equal(o.talk, true); });
test('one sign alone never refuses', () => { assert.equal(oudCheck(rec(0.4, 0.09)).notOud, false); assert.equal(oudCheck(rec(0.1, 0.2)).notOud, false); });
test('the nearest real uploads stay', () => { for (const [g, f] of [[0.189, 0.122], [0.181, 0.136], [0.161, 0.091]]) assert.equal(oudCheck(rec(g, f)).notOud, false); });
test('a reading without the signs is judged as before', () => assert.equal(oudCheck({ votes: good }).notOud, false));
test('off: as before, no new word', () => { OUD_CHECK.TALK = false; try { assert.deepEqual(oudCheck(rec(0.34, 0.169)), oudCheck({ votes: good })); } finally { OUD_CHECK.TALK = true; } });
