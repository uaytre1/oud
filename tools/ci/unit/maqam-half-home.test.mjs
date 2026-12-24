import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const { maqamLabel } = await import('../../../js/notes.js');
const { maqamArabic } = await import('../../../js/note-sheet.js');
const { maqamText } = await import('../../../js/my-songs.js');
const { SOLFA_OF } = await import('../../../js/maqam-name.js');

// a maqam whose home is a quarter tone (Sikah, Huzam) beside the first name: MAQAM_SURE and MAQAM_SIKAH give one (both off as delivered)
const AR = { 0.5: 'دو½♯', 1.5: 'ري½♭', 2.5: 'ري½♯', 3.5: 'مي½♭', 4.5: 'فا½♭', 5.5: 'فا½♯', 6.5: 'صول½♭', 7.5: 'صول½♯', 8.5: 'لا½♭', 9.5: 'لا½♯', 10.5: 'سي½♭', 11.5: 'دو½♭' };
test('a half-flat home is written once and properly, as a label and in the Arabic line, for every home', () => {
  for (const [h, ar] of Object.entries(AR)) {
    const or = { family: 'Sikah', tonic: SOLFA_OF(+h) }, t = maqamText('Rast', 'do', or);
    assert.equal(maqamLabel(t), `Rast on دو or Sikah on ${ar}`, t);
    assert.equal(maqamArabic(t, { family: 'Rast', tonic: 'do', or }), `راست على دو أو سيكاه على ${ar}`, t);
    assert.equal(maqamArabic(t), `راست على دو أو سيكاه على ${ar}`, t + ', without the reading');
  }
});
test('Huzam has its Arabic name too', () => {
  const or = { family: 'Huzam', tonic: 'mi½b' };
  assert.equal(maqamArabic(maqamText('Hijaz', 'sol', or), { family: 'Hijaz', tonic: 'sol', or }), 'حجاز على صول أو هزام على مي½♭');
});
test('the whole-tone homes read as before', () => {
  assert.equal(maqamLabel(maqamText('Rast', 'do', { family: 'Bayati', tonic: 're' })), 'Rast on دو or Bayati on ري');
  assert.equal(maqamLabel('Bayati on Mi'), 'Bayati on مي♮'); assert.equal(maqamLabel('Sikah on Mi'), 'Sikah on مي½♭'); assert.equal(maqamLabel('Kurd on Si♭'), 'Kurd on سي♭'); assert.equal(maqamLabel('Kurd on Si'), 'Kurd on سي♮');
  assert.equal(maqamArabic('Rast on Do or Bayati on Re', { family: 'Rast', tonic: 'do', or: { family: 'Bayati', tonic: 're' } }), 'راست على دو أو بياتي على ري');
  assert.equal(maqamArabic('Kurd on Mi'), 'كرد على مي♮');
});
