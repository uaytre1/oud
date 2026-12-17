import test from 'node:test';
import assert from 'node:assert/strict';
import { phraseTones, readEndings } from '../../../js/phrase-endings.js';
const names = ['do', 'doS', 're', 'miB', 'mi', 'fa', 'faS', 'sol', 'laB', 'la', 'si', 'siN'];
const melody = [7, 5, 3, 2, 0, 0, 2, 3, 0, 0, 2, 3, 0, 0, 7, 5, 3, 2, 0, 0, 7];
function notes(list, root = 55, step = 0.24) {
  const keys = {},
    rows = list.map((d, i) => {
      const name = 'm' + (root + d);
      keys[name] = { midi: root + d };
      return [+(step * i).toFixed(3), name, 1];
    });
  return {
    r: { notes: rows, end: list.length * step },
    keys,
    initial: { family: 'Ajam', tonic: names[(root + 3) % 12], reason: 'open' },
  };
}
const run = ({ r, keys, initial }) => readEndings(r, keys, initial);
test('repeated lower-jins returns can order two plausible names in different keys and speeds', () => {
  for (const root of [48, 50, 53, 55, 57, 59])
    for (const step of [0.26, 0.32, 0.48, 0.61]) {
      const x = notes(melody, root, step),
        copy = structuredClone(x),
        { mode, cues } = run(x);
      assert.equal(mode.family, 'Nahawand');
      assert.equal(mode.tonic, names[root % 12]);
      assert.equal(mode.uncertain, true);
      assert.equal(mode.or.family, 'Ajam');
      assert.equal(mode.or.tonic, x.initial.tonic);
      assert.equal(cues.length, 2);
      for (const z of cues) assert.ok(x.r.notes.some((n) => n[0] === z.t && n[1] === z.key));
      assert.deepEqual(x, copy);
    }
});
test('do not relabel from a scale, repeated identical run, a conflicting family or a clear major finish', () => {
  for (const sequence of [
    [0, 2, 3, 5, 7, 8, 10, 12, 10, 8, 7, 5, 3, 2, 0],
    [...melody, 7, 5, 3, 3],
    Array(40).fill(0),
    [...Array(6)].flatMap(() => [7, 5, 3, 2, 0, 0]),
  ]) {
    const x = notes(sequence, 55, 0.43);
    assert.deepEqual(run(x).mode, x.initial);
  }
  const x = notes(melody, 55, 0.4);
  x.initial.or = { family: 'Hijaz', tonic: 're' };
  assert.deepEqual(run(x).mode, x.initial);
});
test('a turn with different spacing is audible twice, a grace note cannot prove a return', () => {
  const x = notes([5, 3, 1.3, 0, 0, 0, 5, 3, 1.5, 0, 0], 50, 0.28);
  x.initial = { family: 'Bayati', tonic: 're' };
  assert.equal(run(x).cues.length, 2);
  x.r.notes[8][3] = 'g';
  assert.equal(run(x).cues.length, 0);
  x.r.notes[2][1] = 'missing';
  assert.equal(run(x).cues.length, 0);
});
test('a single pulse, simultaneous pitches and rolls cannot vote repeatedly for a cadence', () => {
  const x = notes([5, 3, 1.3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 50, 0.16);
  x.initial = { family: 'Bayati', tonic: 're' };
  x.r.notes.push([0.48, 'm55', 1]);
  assert.equal(phraseTones(x.r, x.keys).tones.at(-1).hits, 11);
  assert.deepEqual(run(x).cues, []);
  assert.deepEqual(readEndings({}, x.keys, null), { mode: null, cues: [] });
});

test('short material stays tentative and overlapping excerpts are left out', () => {
  const cut = notes(melody, 55, 0.24);
  assert.deepEqual(run(cut).mode, cut.initial);
  const small = notes([5, 3, 1.3, 0, 0, 0, 5, 3, 1.5, 0, 0], 50, 0.27);
  small.initial = { family: 'Bayati', tonic: 're' };
  assert.deepEqual(run(small).cues, []);
});

test('the shared first three tones leave Bayati and Saba unresolved', () => {
  for (const family of ['Bayati', 'Saba']) {
    for (const center of [50, 55, 57]) {
      const x = notes([0, 1.3, 3, 1.3, 0, 0, 1.5, 3, 3, 1.3, 0, 0], center, 0.5);
      x.initial = { family, tonic: names[center % 12], reason: 'home', uncertain: false };
      const before = structuredClone(x);
      assert.equal(run(x).mode.reason, 'fourth');
      assert.equal(run(x).mode.uncertain, true);
      assert.deepEqual(x, before);
      const y = notes(
        [0, 1.3, 3, family === 'Bayati' ? 5 : 4, 3, 1.3, 0, 0, 1.5, 3, 1.5, 0, 0],
        center,
        0.5,
      );
      y.initial = x.initial;
      assert.equal(run(y).mode.reason, 'home');
      y.r.notes[3][3] = 'g';
      assert.equal(run(y).mode.reason, 'fourth');
    }
  }
});
test('two upper descents enclosing a lower answer select two audible, separate cues', () => {
  const up = [12, 10, 8, 7, 5, 5, 5],
    down = [5, 3, 1.3, 0, 0, 0];
  for (const root of [48, 50, 55, 57]) {
    const x = notes([...up, 7, 8, 7, ...down, 2, 3, 5, ...up], root, 0.32);
    x.initial = { family: 'Bayati', tonic: names[root % 12], reason: 'home', uncertain: false };
    const before = structuredClone(x);
    const { mode, cues } = run(x);
    assert.equal(mode.reason, 'answer');
    assert.equal(mode.family, 'Bayati');
    assert.equal(mode.uncertain, true);
    assert.equal(mode.or, undefined);
    assert.deepEqual(
      cues.map((z) => x.keys[z.key].midi),
      [root + 5, root],
    );
    assert.ok(cues[0].t + cues[0].tail < cues[1].t - cues[1].lead);
    assert.deepEqual(x, before);
    x.r.notes.splice(-up.length);
    assert.notEqual(run(x).mode.reason, 'answer');
    x.r.notes.push(...before.r.notes.slice(-up.length));
    x.r.notes[11][3] = 'g';
    assert.notEqual(run(x).mode.reason, 'answer');
  }
});
test('many plucks of one note cannot identify a mode by themselves', () => {
  const x = notes(Array(60).fill(0), 50, 0.15);
  x.initial = { family: 'Rast', tonic: 're', reason: 'home', uncertain: false };
  assert.equal(run(x).mode.reason, 'fragment');
  assert.equal(run(x).mode.uncertain, true);
});
