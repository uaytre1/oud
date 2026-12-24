// PHRASE_LINES (js/library.js): the lines of the six songs end where the music does.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mendPass, SONG_MEND, phraseLines, PHRASE_LINES, SONGS, buildPass, linesOf, groupsOf } from '../../../js/library.js';

const six = ['shakwai', 'ahibbak-madri', 'damat-huzn', 'wahashtini', 'hob-min-tihib-2', 'ya-ahl-al-ishq'];
const run = (keys, t0, step = 0.2) => keys.map((k, i) => [+(t0 + i * step).toFixed(3), k, 1]);

test('a line ends at the rest, whatever the page break said', () => {
  const a = run(['re', 'mi', 'fa', 'sol', 'la', 'sol'], 0), b = run(['fa', 'mi', 're', 'mi', 'fa', 're'], 1.7), c = run(['sol', 'la', 'si', 'la', 'sol', 'fa'], 3.4);
  const rows = [...a, ...b, ...c].map((n, i) => [n[0], n[1], i < 9 ? 1 : 2]);
  const lines = phraseLines(rows, 're').map((n) => n[2]);
  assert.deepEqual(lines, [1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3]);
});

test('times, names, strengths and quick notes are untouched; the repeat mark follows the line', () => {
  const rows = [...run(['re', 'mi', 'fa', 'sol', 'sol'], 0), ...run(['sol', 'fa', 'mi', 're', 're'], 1.8)]; rows[4][3] = 'r'; rows[5][3] = 'r'; rows[6][3] = 'g'; rows[9][3] = 'r';
  const out = phraseLines(rows, 're');
  assert.deepEqual(out.map((n) => [n[0], n[1]]), rows.map((n) => [n[0], n[1]]));
  assert.equal(out[4][3], 'r'); assert.equal(out[5][2], 2); assert.notEqual(out[5][3], 'r'); assert.equal(out[6][3], 'g'); assert.equal(out[9][3], 'r');
});

test('the six songs: 3 to 12 notes a line, Main and Simple, no line cut again by LINE_SPLIT', () => {
  assert.equal(PHRASE_LINES.ON, true);
  for (const id of six) {
    const s = SONGS.find((x) => x.id === id); assert.ok(s, id);
    for (const v of s.versions) {
      const L = linesOf(buildPass(v.passes[0], true).notes), most = 12, least = v.id === 'main' ? 3 : 1;
      for (const l of L) { assert.ok(l.length >= least && l.length <= most, `${id} ${v.id} line ${l[0].line}: ${l.length}`); assert.ok(groupsOf(l).length <= 8); }
      const N = v.passes[0].notes.map((n) => n[2]); assert.ok(N.every((x, i) => !i || x === N[i - 1] || x === N[i - 1] + 1), id + ' lines in order');
      assert.equal(L.length, N.at(-1), `${id} ${v.id}: lines as written`);
    }
  }
});

test('SONG_MEND: a name changed, a note left out, a note put in; strengths stay with their notes, repeat marks follow', () => {
  assert.equal(SONG_MEND.ON, true);
  const p = { id: 'p1', end: 3, notes: [[0, 're', 1], [0.3, 'mi', 1], [0.6, 'fa', 1], [0.9, 'fa', 1, 'r'], [1.2, 'sol', 1]], levels: [1, 2, 3, 4, 5],
    mends: [[0.3, 'mi', 're'], [0.6, 'fa', null], [1, null, 'la'], [1.2, 'do', 're']] };
  const out = mendPass(p);
  assert.deepEqual(out.notes, [[0, 're', 1], [0.3, 're', 1, 'r'], [0.9, 'fa', 1], [1, 'la', 1], [1.2, 'sol', 1]]);
  assert.deepEqual(out.levels, [1, 2, 4, 3, 5]);
  assert.equal(p.notes[1][1], 'mi'); assert.equal(mendPass(out), out);
});

test('the mends of the six songs are all found and leave the notes in order', () => {
  const want = { shakwai: 285, 'ahibbak-madri': 370, 'damat-huzn': 166, wahashtini: 173, 'hob-min-tihib-2': 181, 'ya-ahl-al-ishq': 241 };
  for (const id of six) {
    const p = SONGS.find((x) => x.id === id).versions[0].passes[0];
    assert.equal(p.notes.length, want[id], id); assert.equal(p.levels.length, want[id], id); assert.equal(p.mends, undefined);
    assert.ok(p.notes.every((n, i) => !i || n[0] > p.notes[i - 1][0]), id);
  }
  const key = (id, t) => SONGS.find((x) => x.id === id).versions[0].passes[0].notes.find((n) => n[0] === t)?.[1];
  assert.equal(key('shakwai', 32.473), 'si'); assert.equal(key('ahibbak-madri', 70.909), 'faS'); assert.equal(key('damat-huzn', 41.796), 'solL'); assert.equal(key('wahashtini', 40.273), 'miN');
});
