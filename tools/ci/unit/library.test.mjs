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

test('simplified preserves real rhythmic timing, collapses tremolos, and strips quick decorative flicks', () => {
  const src = {
    id: 'upload', name: 'Mine',
    passes: [{
      id: 'p1', title: 'First', end: 4.0,
      notes: [
        [0.5, 're', 1],
        [0.9, 'miB', 1],             // 0.4 s real gap preserved
        [1.0, 'fa', 1],              // 100 ms quick passing flick into held sol -> stripped
        [1.1, 'sol', 1],             // held landing note (0.5 s) -> kept!
        [1.6, 'la', 1],              // tremolo start -> collapsed to 1 held beat
        [1.68, 'la', 1, 'r'],
        [1.76, 'la', 1, 'r'],
        [1.84, 'la', 1, 'r'],
        [2.3, 'fa', 2],              // line 2 after phrase pause -> kept with real gap!
        [2.39, 'sol', 2],            // 90 ms mordent flick + return -> collapsed into held fa
        [2.48, 'fa', 2],
        [3.1, 're', 2],
      ],
      levels: [0, 1, -3, 2, 1, 0, 0, 0, 0, -2, 0, 1],
      tremolo: [{ t0: 1.6, t1: 1.84, key: 'la', midi: 57, count: 4, rate: 12.5 }],
    }],
  };
  const s = { id: 'my-simp', title: 's', versions: [src] };
  addSong(s);
  const sim = s.versions[1], p = sim.passes[0];
  assert.equal(sim.paced, false);
  assert.deepEqual(p.notes.map((n) => [n[0], n[1]]), [
    [0, 're'], [0.4, 'miB'], [0.6, 'sol'], [1.1, 'la'], [1.8, 'fa'], [2.6, 're'],
  ]);
  assert.equal(p.levels.length, p.notes.length);
  removeSong('my-simp');

  // Same-note oud sustain chain (5 rapid picks on sol) thins to clean rhythmic beat pulses without line-start 'r'
  const src2 = {
    id: 'v1', name: 'Recorded',
    passes: [{
      id: 'p1', title: 'First time', end: 4.0,
      notes: [
        [0.0, 'la', 1], [0.04, 'si', 1],       // 40 ms phrase-opening grace flick -> stripped
        [0.5, 'sol', 1], [0.7, 'sol', 1, 'r'], [0.9, 'sol', 1, 'r'], [1.1, 'sol', 1, 'r'], [1.3, 'sol', 1, 'r'],
        [1.7, 'fa', 1], [2.2, 'mi', 2], [2.35, 'mi', 2, 'r'], [2.9, 're', 2],
      ],
    }],
  };
  const s2 = { id: 'my-simp2', title: 's2', versions: [src2] };
  addSong(s2);
  const p2 = s2.versions[1].passes[0];
  assert.deepEqual(p2.notes.map((n) => [n[0], n[1]]), [
    [0, 'si'], [0.46, 'sol'], [1.06, 'sol'], [1.66, 'fa'], [2.16, 'mi'], [2.86, 're'],
  ]);
  assert.ok(p2.notes.every((n, i) => i === 0 || n[2] === p2.notes[i - 1][2] || n[3] !== 'r'));
  removeSong('my-simp2');

  // Rhythm-aware bridge rescue: multi-note melodic 'g' bridge across >1 s gap rescues beat anchors (no awkward silent hole)
  // while leaving a real empty pause (0 dropped notes) completely untouched.
  const src3 = {
    id: 'v1', name: 'Recorded',
    passes: [{
      id: 'p1', title: 'First time', end: 4.5,
      notes: [
        [0.0, 'si', 1], [0.2, 'do', 1], [0.4, 'reH', 1], [0.6, 'si', 1],
        [1.4, 'la', 1], // 0.8 s REAL pause (0 dropped notes) -> must stay empty!
        [1.7, 'si', 1, 'g'], [1.95, 'do', 1, 'g'], [2.2, 'si', 1, 'g'], [2.45, 'reH', 2],
        [2.85, 'do', 2], [3.25, 'si', 2],
      ],
    }],
  };
  const s3 = { id: 'my-simp3', title: 's3', versions: [src3] };
  addSong(s3);
  const p3 = s3.versions[1].passes[0];
  assert.ok(!p3.notes.some((n) => n[0] > 0.65 && n[0] < 1.35), 'real pause stays empty');
  assert.ok(p3.notes.some((n) => n[0] > 1.5 && n[0] < 2.4 && (n[1] === 'do' || n[1] === 'si')), 'active melodic bridge rescued on beat');
  removeSong('my-simp3');

  // Moving-melody 'flow' rash spans keep every distinct melodic pitch change (never collapsed into one note + silence),
  // while long single-note tremolos (>= 1.05 s) emit gentle beat sustain pulses so the oud never dies into a silent hole.
  const src4 = {
    id: 'v1', name: 'Recorded',
    passes: [{
      id: 'p1', title: 'First time', end: 5.0,
      tremolo: [
        { t0: 0.0, t1: 2.0, key: 'sol', from: 'flow' },
        { t0: 2.5, t1: 4.0, key: 're', from: 'train' },
      ],
      notes: [
        [0.0, 'sol', 1], [0.1, 'sol', 1, 'r'], [0.5, 'fa', 1], [0.6, 'fa', 1, 'r'],
        [1.0, 'mi', 1], [1.5, 're', 1],
        [2.5, 're', 2], [2.6, 're', 2, 'r'], [2.7, 're', 2, 'r'], [3.9, 're', 2, 'r'],
        [4.3, 'do', 2],
      ],
    }],
  };
  const s4 = { id: 'my-simp4', title: 's4', versions: [src4] };
  addSong(s4);
  const p4 = s4.versions[1].passes[0];
  const flowKeys = p4.notes.filter((n) => n[0] <= 2.1).map((n) => n[1]);
  assert.deepEqual(flowKeys, ['sol', 'fa', 'mi', 're'], 'moving-melody flow span keeps all 4 melodic steps');
  const longTremHits = p4.notes.filter((n) => n[0] >= 2.45 && n[0] <= 4.05 && n[1] === 're');
  assert.ok(longTremHits.length >= 2, `long 1.5 s single-note tremolo emits sustain beat pulse (got ${longTremHits.length})`);
  removeSong('my-simp4');
});
