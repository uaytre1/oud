// MAQAM_FEW (js/notes.js): an upload with fewer than 12 sure notes never says its maqam as if it were known.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { maybeMaqam, fewForMaqam, maqamSaid, familySaid, SHOW } from '../../../js/notes.js';
import { studyScale, studyNotes } from '../../../js/ear-exercises.js';

const song = (main, o = {}) => ({ mine: true, maqam: 'Bayati on Re', maqamSure: true, versions: [{ passes: [{ notes: [...Array.from({ length: main }, (_, i) => [i, 're']), [99, 're', 1, 'g'], [100, 're', 1, 'g']] }] }], ...o });
test('under 12 sure notes: possible, whatever was saved; the unsure picks do not count', () => {
  assert.equal(SHOW.MAQAM_FEW, true);
  assert.equal(fewForMaqam(song(11)), true);
  assert.equal(maybeMaqam(song(11)), true);
  assert.match(maqamSaid(song(11)), /^Possible Bayati/);
  assert.equal(familySaid(song(11)), 'Possible Bayati');
});
test('12 notes or more: as the reading said', () => {
  assert.equal(maybeMaqam(song(12)), false);
  assert.equal(familySaid(song(12)), 'Bayati');
  assert.equal(maybeMaqam(song(12, { maqamSure: false })), true);
});
test('the app\'s own songs and a song without a maqam are left alone', () => {
  assert.equal(maybeMaqam(song(5, { mine: false })), false);
  assert.equal(maybeMaqam(song(5, { maqam: '' })), false);
  assert.equal(fewForMaqam(null), false);
});
test('the ear exercises do not build on such a guess', () => {
  assert.ok(studyScale(song(12)));
  assert.equal(studyScale(song(11)), null);
  assert.equal(studyNotes(song(11)), null);
});
