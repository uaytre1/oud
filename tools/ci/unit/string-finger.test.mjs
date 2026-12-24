// SF_ALL (24 December 2026): S2·F1 under every note. Each label is the note's own string and finger in js/notes.js, for every oud's low strings;
// nothing is drawn with the setting off or with the switch off.
import { test } from 'node:test';
import assert from 'node:assert/strict';
const { NOTES, placeLow, sfText, sfHTML, setSf, sfOn, SHOW } = await import('../../../js/notes.js');

// the low strings of an oud: [string number, midi]. String 5 فا (41) or صول (43); string 6 دو (36) or فا (41); none on a five-string oud
const OUDS = { 'فا and low دو (دو دو)': [[4, 45], [5, 41], [6, 36]], 'صول and low فا': [[4, 45], [5, 43], [6, 41]], 'five strings, فا': [[4, 45], [5, 41]], 'five strings, صول': [[4, 45], [5, 43]] };
const set = (o) => placeLow(OUDS[o].map(([n, midi]) => ({ n, midi })));
const said = (n) => { const t = sfText(n, '·'), m = /^S([0-6])·(F[1-4]|open|high|low)$/.exec(t); assert.ok(m, `${n.key || n.ar}: ${t}`); return { string: +m[1], place: m[2] }; };

for (const oud of Object.keys(OUDS)) test(`every label is the note's own string and finger: ${oud}`, () => {
  set(oud); setSf(true); let seen = 0;
  for (const [key, n] of Object.entries(NOTES)) {
    if (n.string == null) continue; seen++;
    const l = said({ ...n, key });
    assert.equal(l.string, n.string, key);
    if (/^F/.test(l.place)) assert.equal(+l.place[1], n.finger, key);
    else if (l.place === 'open') assert.ok(!n.finger && !n.high && !n.under && !n.tooLow, key);
    else assert.ok(l.place === 'high' ? n.high : n.under || n.tooLow, key);
    const h = sfHTML(n); assert.ok(h.includes('dir="ltr"'), key); assert.equal(h.replace(/<[^>]+>/g, ''), sfText(n, '·'), key);
  }
  assert.ok(seen > 30, `${seen} notes`); setSf(false);
});
test('the owner\'s own examples and strings.md: 1 to 5 are دو صول ري لا فا, open', () => {
  set('فا and low دو (دو دو)');
  const at = (ar, string) => Object.values(NOTES).find((n) => n.string === string && !n.finger && !n.high && !n.under && !n.tooLow && n.ar.replace(/[\u2066-\u2069]/g, '') === ar);
  for (const [ar, s] of [['دو', 1], ['صول', 2], ['ري', 3], ['لا', 4], ['فا', 5]]) { const n = at(ar, s); assert.ok(n, `${ar} on ${s}`); assert.equal(sfText(n), `S${s} · open`); }
});
test('off: no label, in Settings or by the switch', () => {
  const n = NOTES.la || Object.values(NOTES)[0];
  setSf(false); assert.equal(sfOn(), false); assert.equal(sfHTML(n), '');
  setSf(true); SHOW.SF_ALL = false; assert.equal(sfHTML(n), ''); SHOW.SF_ALL = true; assert.ok(sfHTML(n)); assert.equal(sfHTML(null), ''); setSf(false);
});
