// js/note-name.js + js/notes.js: one sign set, one way to draw a name (words critique W1 W2 W3 W10).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NOTES, nameOf, placeLow, STRINGS, STRING5_OPTIONS, STRING6_OPTIONS, TUNING_PRESETS_6, arNotes, noteHTML, notesHTML, octaveOf, isNoteName, maqamLabel } from '../../../js/notes.js';

const strip = (s) => s.replace(/[\u2066-\u2069]/g, '');
const allNames = () => [
  ...Object.values(NOTES).map((n) => n.ar), ...STRINGS.map((s) => s.ar), ...STRING5_OPTIONS.map((s) => s.ar),
  ...STRING6_OPTIONS.map((s) => s.ar), ...TUNING_PRESETS_6.map((p) => p.ar),
  ...Array.from({ length: 48 }, (_, i) => nameOf(48 + i / 2).ar),
];

test('one sign set: no "#", "+" or "-" in any Arabic name, quarter tones as ½♭ / ½♯', () => {
  for (const a of allNames()) assert.ok(!/[#+\-]/.test(a), a);
  assert.equal(strip(nameOf(61.5).ar), 'ري½♭');
  assert.equal(strip(nameOf(50.5).ar), 'ري½♯');
  assert.equal(strip(nameOf(54).ar), 'فا♯');
  assert.equal(strip(nameOf(61).ar), 'دو♯');
  assert.equal(strip(NOTES.faS.ar), 'فا♯');
  assert.equal(strip(NOTES.faHS.ar), 'فا½♯');
});
test('natural مي and سي carry ♮ (the maqamat meet them in three forms); other naturals carry none', () => {
  for (const a of allNames().map(strip).flatMap((s) => s.split(' · '))) {
    if (/^(مي|سي)/.test(a)) assert.match(a, /[♭♯♮]$/, a);
    if (/^(دو|ري|فا|صول|لا)$/.test(a)) assert.ok(true);
    assert.ok(!/^(دو|ري|فا|صول|لا)♮/.test(a), a);
  }
  assert.equal(strip(nameOf(59).ar), 'سي♮');
  assert.equal(strip(NOTES.miLL.ar), 'مي♮');
});
test('the English names of nameOf are unchanged (the analysis and record-oud read them)', () => {
  assert.equal(nameOf(60.5).en, 'Do quarter-sharp'); assert.equal(nameOf(61.5).en, 'Re half-flat'); assert.equal(nameOf(54).en, 'Fa♯');
});
test('arNotes: a list is one right-to-left isolate, each name a left-to-right isolate; numbers stay outside', () => {
  const RLI = '\u2067', LRI = '\u2066', PDI = '\u2069';
  assert.equal(arNotes('Practice \u2066سي♭\u2069 دو لا first'), `Practice ${RLI}${LRI}سي♭${PDI} ${LRI}دو${PDI} ${LRI}لا${PDI}${PDI} first`);
  assert.equal(arNotes('play مي½♭ now'), `play ${LRI}مي½♭${PDI} now`);
  assert.equal(arNotes('string 5 = صول · 6 = فا'), `string 5 = ${LRI}صول${PDI} · 6 = ${LRI}فا${PDI}`);
  assert.equal(arNotes('(ري مي♭ فا# صول: wide'), `(${RLI}${LRI}ري${PDI} ${LRI}مي♭${PDI} ${LRI}فا♯${PDI} ${LRI}صول${PDI}${PDI}: wide`);
  assert.equal(arNotes('For your song · حب إيه'), `For your song · ${RLI}حب إيه${PDI}`);
  assert.equal(arNotes('Hello'), 'Hello');
});
test('noteHTML / notesHTML: the sign in a small span, inside the name; only low notes carry a register mark', () => {
  assert.equal(noteHTML(NOTES.si), '<bdi class="n" dir="ltr" lang="ar">سي<span class="nsign" role="img" aria-label="flat" lang="en">♭</span></bdi>');   // A4: lang + a spoken sign
  assert.equal(noteHTML('فا#'), '<bdi class="n" dir="ltr" lang="ar">فا<span class="nsign" role="img" aria-label="sharp" lang="en">♯</span></bdi>');
  assert.match(noteHTML('مي½♭'), /aria-label="half-flat" lang="en">½♭</);
  assert.equal(octaveOf(NOTES.faL), 'قرار'); assert.equal(octaveOf(NOTES.fa), ''); assert.equal(octaveOf(NOTES.reH), '');
  for (const n of Object.values(NOTES)) {
    const name = noteHTML(n, { oct: true });
    assert.doesNotMatch(name, /جواب/);
    assert.equal(name.includes('قرار'), !!n.low || /\((low|lowest)\b/i.test(n.name));
  }
  assert.match(noteHTML(NOTES.faL, { oct: true }), /<small class="oct">قرار<\/small>/);
  assert.equal(noteHTML(NOTES.fa, { oct: true }), '<bdi class="n" dir="ltr" lang="ar">فا</bdi>');
  assert.match(notesHTML([NOTES.si, NOTES.do, NOTES.la]), /^<bdi class="nr" dir="rtl" lang="ar">.*سي.* · .*دو.* · .*لا.*<\/bdi>$/);
  assert.ok(isNoteName('سي♭') && isNoteName('\u2066مي½♭\u2069') && !isNoteName('بياتي'));
});
test('فا قرار follows the chosen tuning without moving either higher فا', () => {
  const snapshot = new Map(Object.values(NOTES).map(n => [n, [n.string, n.finger]]));
  try {
    for (const [fifth, sixth, expected] of [[41, 36, 5], [41, 38, 5], [43, 41, 6], [41, null, 5]]) {
      const strings = STRINGS.slice(0, sixth ? 6 : 5).map(s => ({ ...s }));
      strings[4].midi = fifth;
      if (sixth) strings[5].midi = sixth;
      placeLow(strings);
      assert.deepEqual([NOTES.faL.string, NOTES.faL.finger], [expected, 0]);
      assert.deepEqual([NOTES.doL.string, NOTES.doL.finger], [4, 2]);
      for (const n of [NOTES.fa, NOTES.faH]) assert.deepEqual([n.string, n.finger], snapshot.get(n));
    }
  } finally {
    for (const [n, [course, finger]] of snapshot) Object.assign(n, { string: course, finger });
  }
});

test('maqamLabel: the home note in Arabic, the data unchanged', () => {
  assert.equal(maqamLabel('Bayati on Re'), 'Bayati on ري');
  assert.equal(maqamLabel('Nahawand on Sol'), 'Nahawand on صول');
  assert.equal(maqamLabel('Ajam and Rast on Do'), 'Ajam and Rast on دو');
  assert.equal(maqamLabel('Bayati on Si♭ or Kurd on Re'), 'Bayati on سي♭ or Kurd on ري');
  assert.equal(maqamLabel('Saba on Sol♯'.replace('♯', '')), 'Saba on صول');
  assert.equal(maqamLabel('8 maqamat'), '8 maqamat');
  assert.equal(maqamLabel('Sold on Lake'), 'Sold on Lake');
});
