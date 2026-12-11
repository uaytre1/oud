// js/library.js: a pass of written notes -> the note objects every screen uses; lines and groups (chips).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPass, linesOf, groupsOf, SONGS, LINE_MAX, LINE_MIN, clearBuilt, addSong, removeSong, xLabel } from '../../../js/library.js';
import { NOTES } from '../../../js/notes.js';

const raw = () => ({ id: 'u', title: 'u', end: 3, notes: [[0, 're', 1], [0.5, 'mi', 1], [1, 'fa', 1, 'r'], [1.1, 'fa', 1, 'r'], [1.5, 'sol', 1, 'g'], [2, 'la', 1]] });

test('each note lasts until the next; flags: g = heard-only, r = a repeat, quick under 0.16 s', () => {
  const p = buildPass(raw());
  assert.deepEqual(p.notes.map((n) => n.dur), [0.5, 0.5, 0.1, 0.4, 0.5, 1]);
  assert.equal(p.notes[4].grace, true);
  assert.equal(p.notes[2].rep, true);
  assert.equal(p.notes[2].quick, true);
  assert.equal(p.notes[4].quick, false);   // a heard-only note is never "quick"
  assert.equal(p.notes[0].ar, NOTES.re.ar);
  assert.equal(p.notes[0].midi, 50);
});
test('"Main notes only" drops heard-only notes and keeps repeats; the kept note rings on', () => {
  const p = buildPass(raw(), true);
  assert.deepEqual(p.notes.map((n) => n.key), ['re', 'mi', 'fa', 'fa', 'la']);
  assert.equal(p.notes[3].dur, 0.9);
});
test('a built pass is cached per written pass and per mode', () => {
  const r = raw();
  assert.equal(buildPass(r), buildPass(r));
  assert.notEqual(buildPass(r), buildPass(r, true));
  clearBuilt();
});
test('an unknown note key is an error, not a silent wrong note', () => {
  assert.throws(() => buildPass({ id: 'x', title: 'x', end: 1, notes: [[0, 'nope', 1]] }), /Unknown note key/);
});
test('levels: as loud as one strength overall (power mean 0.9), soft-compressed into +-4 dB', () => {
  const p = buildPass({ ...raw(), levels: [0, 0, -12, 8, 0, 0] });
  const g = p.notes.map((n) => n.gain), pm = Math.sqrt(g.reduce((s, x) => s + x * x, 0) / g.length);
  assert.ok(Math.abs(pm - 0.9) < 1e-3, String(pm));
  const db = (x) => 20 * Math.log10(x / g[0]);
  assert.ok(db(g[3]) < 4.01 && db(g[3]) > 3, String(db(g[3])));
  assert.ok(db(g[2]) > -4.01 && db(g[2]) < -3, String(db(g[2])));
});
test('groups: repeated picks are one chip (fa x2) unless In time splits them', () => {
  const p = buildPass(raw(), true), g = groupsOf(p.notes);
  assert.deepEqual(g.map((x) => [x.key, x.count]), [['re', 1], ['mi', 1], ['fa', 2], ['la', 1]]);
  assert.equal(xLabel(g[2]), '×2');
  assert.equal(groupsOf(p.notes, { splitRepeats: true }).length, 5);
});
test('linesOf: notes by line, in order', () => {
  const notes = [{ line: 1 }, { line: 2 }, { line: 2 }, { line: 3 }];
  assert.deepEqual(linesOf(notes).map((l) => l.length), [1, 2, 1]);
});
test('a long line is split at its longest pause into pieces of 3 to 8 groups', () => {
  const keys = ['re', 'mi', 'fa', 'sol', 'la', 'sol', 'fa', 'mi', 're', 'mi', 'fa', 'sol', 'la', 'si'];
  const notes = keys.map((k, i) => [+(i * 0.5 + (i === 7 ? 0.6 : 0) + (i > 7 ? 0.6 : 0)).toFixed(3), k, 1]);
  const p = buildPass({ id: 'long', title: 'l', end: 9, notes });
  const lines = linesOf(p.notes);
  assert.equal(lines.length, 2);
  assert.equal(lines[1][0].t, notes[7][0]);   // the long pause
  for (const l of lines) { const n = groupsOf(l).length; assert.ok(n >= LINE_MIN && n <= LINE_MAX, String(n)); }
  assert.deepEqual(p.lineMap, { 1: [1, 2] });
});
test('every built-in song version builds: known keys, times in order, lines numbered from 1 without gaps', () => {
  let passes = 0;
  for (const s of SONGS) for (const v of s.versions) for (const raw of v.passes) {
    for (const main of [false, true]) {
      const p = buildPass(raw, main);
      for (let i = 1; i < p.notes.length; i++) assert.ok(p.notes[i].t >= p.notes[i - 1].t - 1e-9, `${s.id}/${v.id}/${raw.id} note ${i} out of order`);
      const ls = [...new Set(p.notes.map((n) => n.line))].sort((a, b) => a - b);
      assert.deepEqual(ls, ls.map((_, k) => k + 1), `${s.id}/${v.id}/${raw.id} lines`);
    }
    passes++;
  }
  assert.ok(passes >= 30, String(passes));
});
test('a song made on the phone is prepared like a built-in one (a Simple version added) and can be removed', () => {
  const s = { id: 'my-test', title: 't', versions: [{ id: 'upload', name: 'Mine', passes: [raw()] }] };
  addSong(s);
  assert.ok(SONGS.includes(s));
  assert.equal(s.versions[1].id, 'simple');
  assert.ok(s.versions[1].passes[0].notes.every((n) => n[3] !== 'g'));
  removeSong('my-test');
  assert.ok(!SONGS.some((x) => x.id === 'my-test'));
});
