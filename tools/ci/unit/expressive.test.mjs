import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyseBank, refinePlucks } from '../../../js/risha.js';
const sr = 22050;
function pluck(source, phase = 0, extra = {}) {
  const data = Float32Array.from({ length: sr / 2 }, (_, i) => {
    const t = i / sr,
      w = 2 * Math.PI * 195.9977 * t;
    return (
      0.11 *
      (Math.sin(w + phase) + 0.47 * Math.sin(2 * w - phase) + 0.23 * Math.sin(6 * w + phase)) *
      Math.exp(-3 * t)
    );
  });
  return { pitch: 55, course: 2, stroke: 'down', source, bodyRms: 0.075, bodyGain: 1, data, ...extra };
}
function run(dt = 0.235, extra = {}, n = {}) {
  const s = pluck('A'),
    copy = pluck('same sample'),
    alternate = pluck('second recording', 0.23, extra);
  const bank = { sr, S: [s, copy, alternate] };
  const notes = [
    { midi: 55, string: 2, key: 'sol', gain: 0.86, t: 0 },
    { midi: 55, string: 2, key: 'sol', gain: 0.74, t: dt, ...n },
  ];
  const result = refinePlucks(
    notes.map((q, i) => ({ n: q, stroke: 'down', t: q.t, s: i ? copy : s, stops: [] })),
    bank,
  );
  return { bank, result, notes };
}
test('identical takes share an identity, nearby repeats can use a fresh recorded attack', () => {
  const { bank, result, notes } = run();
  const { takes } = analyseBank(bank);
  assert.equal(takes[0].identity, takes[1].identity);
  assert.notEqual(takes[0].identity, takes[2].identity);
  assert.equal(result[1].s.source, 'second recording');
  assert.ok(result[1].risha.alternate);
  assert.deepEqual(
    result.map((p) => [p.t, p.n.midi, p.n.gain, p.n.string, p.stroke]),
    [
      [0, 55, 0.86, 2, 'down'],
      [0.235, 55, 0.74, 2, 'down'],
    ],
  );
  assert.equal(result[1].n, notes[1]);
  assert.ok(result[0].stops.every((row) => row[0] >= 0));
});
test('another course, pitch, intentional stroke, damaged or synthetic recording cannot substitute', () => {
  for (const x of [
    { pitch: 56 },
    { course: 3 },
    { made: true },
    { choked: true },
    { bodyRms: 0 },
    { stroke: 'up' },
  ]) {
    const { result } = run(0.23, x, { stroke: 'down' });
    assert.equal(result[1].s.source, 'same sample');
  }
  for (const t of [0.051, 0.62]) assert.equal(run(t).result[1].s.source, 'same sample');
  assert.equal(run(0.3, {}, { grace: true }).result[1].s.source, 'same sample');
});
test('rapid pairs preserve the measured attack accent', () => {
  const q = run(0.14, { bodyRms: 0.1 }).result[1];
  assert.ok(q.risha.alternate);
  assert.ok(Math.abs(20 * Math.log10(q.vary) - q.risha.delta - q.risha.wrist - q.risha.contact) < 1e-6);
});
