// PHRASE_LINES (js/library.js): the lines of the six songs end where the music does.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mendPass, SONG_MEND, phraseLines, PHRASE_LINES, SONGS, buildPass, linesOf, groupsOf, phraseMove, moveTicks, moveEar } from '../../../js/library.js';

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
      const L = linesOf(buildPass(v.passes[0], true).notes), most = 12, least = 3;
      for (const l of L) { assert.ok(l.length >= least && l.length <= most, `${id} ${v.id} line ${l[0].line}: ${l.length}`); assert.ok(groupsOf(l).length <= 8); }
      const N = v.passes[0].notes.map((n) => n[2]); assert.ok(N.every((x, i) => !i || x === N[i - 1] || x === N[i - 1] + 1), id + ' lines in order');
      assert.equal(L.length, N.at(-1), `${id} ${v.id}: lines as written`);
    }
    const [a, b] = s.versions.map((v) => v.passes[0].notes.at(-1)[2]); assert.equal(a, b, id + ': Main and Simple share their line numbers');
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
  const want = { shakwai: 285, 'ahibbak-madri': 370, 'damat-huzn': 166, wahashtini: 172, 'hob-min-tihib-2': 181, 'ya-ahl-al-ishq': 241 };
  for (const id of six) {
    const p = SONGS.find((x) => x.id === id).versions[0].passes[0];
    assert.equal(p.notes.length, want[id], id); assert.equal(p.levels.length, want[id], id); assert.equal(p.mends, undefined);
    assert.ok(p.notes.every((n, i) => !i || n[0] > p.notes[i - 1][0]), id);
  }
  const key = (id, t) => SONGS.find((x) => x.id === id).versions[0].passes[0].notes.find((n) => n[0] === t)?.[1];
  assert.equal(key('shakwai', 32.473), 'si'); assert.equal(key('ahibbak-madri', 70.909), 'faS'); assert.equal(key('wahashtini', 40.273), undefined);
  for (const t of [7.163, 10.571, 17.502, 21.078, 24.578, 28.085, 31.48, 38.348, 41.796]) assert.equal(key('damat-huzn', t), 'solL', 'low sol at ' + t);
});

test('saved ticks follow the notes: a new line is ticked only when every old line it takes notes from was', () => {
  const s = { id: 'x' }, move = { pass: 'p1', lines: { 1: [1], 2: [1, 2], 3: [2], 4: [2, 3], 5: [3] }, same: [[5, 3]] };
  const T = (score, speed, pass) => ({ score, speed, pass });
  const all = { 'x/p1/1': { heard: 1, slow: 3, time: T(90, 1, true) }, 'x/p1/2': { heard: 1, slow: 1, time: T(95, 0.7, true) }, 'x/p1/9': { heard: 1 }, 'x/p1/all': { heard: 1 }, 'x/main/p1/join-1': { slow: 1 }, 'xy/p1/3': { slow: 2 } };
  assert.deepEqual(moveTicks(all, s, move), { 'x/p1/all': { heard: 1 }, 'xy/p1/3': { slow: 2 }, 'x/p1/1': all['x/p1/1'], 'x/p1/2': all['x/p1/2'], 'x/p1/3': all['x/p1/2'] });
  assert.deepEqual(moveEar({ 'x/main/p1/3': { found: true }, 'x/main/p1/3/every': { blind: 1 }, 'x/main/p1/1': { found: true }, 'x/main/p1/join-1': {}, 'x/simple/p1/3': { found: true } }, s, 'main', move),
    { 'x/main/p1/5': { found: true }, 'x/main/p1/5/every': { blind: 1 }, 'x/simple/p1/3': { found: true } });
});

test('the six songs: every line ticked stays every line ticked, there and back; one line ticked never ticks a line with other notes', () => {
  for (const id of six) for (const vid of ['main', 'simple']) {
    const s = SONGS.find((x) => x.id === id), to = phraseMove(s, vid, true), back = phraseMove(s, vid, false), pre = id + '/p1/';
    const n = linesOf(buildPass(s.versions.find((v) => v.id === vid).passes[0], true).notes).length, was = Object.keys(back.lines).length;
    assert.equal(Object.keys(to.lines).length, n);
    const full = Object.fromEntries(Array.from({ length: was }, (_, i) => [pre + (i + 1), { heard: 1, slow: 2 }]));
    const now = moveTicks(full, s, to); assert.equal(Object.keys(now).length, n, `${id} ${vid}`); assert.deepEqual(moveTicks(now, s, back), full);
    for (let l = 1; l <= was; l++) for (const k of Object.keys(moveTicks({ [pre + l]: { heard: 1 } }, s, to))) assert.deepEqual(to.lines[k.slice(pre.length)], [l]);
  }
  assert.equal(phraseMove(SONGS.find((x) => !x.versions.some((v) => v.phrases)), 'main'), null);
});
