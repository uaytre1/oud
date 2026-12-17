import { test } from 'node:test';
import assert from 'node:assert/strict';
import { regionEvidence } from '../../../js/intonation.js';
import { twoRegions } from '../../../js/rest-reading.js';

function testPhrase(shift = 0, upperDistance = 100, lowerDistance = 145) {
  const names = ['do', 'doS', 're', 'miB', 'mi', 'fa', 'faS', 'sol', 'laB', 'la', 'si', 'siN'];
  const lower = 50 + shift,
    upper = lower + 5;
  const tonic = names[lower % 12],
    other = names[upper % 12];
  const reading = {
    maqamFamily: 'Bayati',
    tonic,
    fits: [
      ['Bayati on ' + tonic, 0.05],
      ['NahawandNat on ' + other, 0.055],
    ],
    start: 0.21,
    offset: -0.17,
  };
  const first = [12, 10, 13.3, 12, 10, 8, 7, 5, 5, 7, 5],
    second = [5, 3, 1.3, 0, 0, 3, 5];
  const rows = [...first, ...second, ...first, ...second].map((m, i) => ({
    t: +(i * 0.23).toFixed(3),
    m: lower + m,
    c: m === 1.3 ? lowerDistance - 100 : m === 13.3 ? upperDistance - 100 : 0,
  }));
  return { reading, rows };
}
const fit = ({ reading, rows }) => twoRegions(reading, rows, (i) => rows[i].c);
test('an earlier and a later landing are reported without editing the notes', () => {
  for (const k of [-2, 0, 2, 5, 7]) {
    const trial = testPhrase(k),
      copy = structuredClone(trial),
      evidence = fit(trial);
    assert.equal(evidence.lower.tonic, trial.reading.tonic);
    assert.ok(evidence.first < evidence.answer && evidence.answer < evidence.reprise);
    assert.deepEqual(
      evidence.high.map((x) => x.interval),
      [100, 100],
    );
    assert.deepEqual(
      evidence.low.map((x) => x.interval),
      [145, 145],
    );
    assert.deepEqual(trial, copy);
  }
});
test('do not name a change from a single register, a single pass, or a conflicting family', () => {
  for (const c of [100, 114, 129, 146]) assert.equal(fit(testPhrase(0, c, c)), null);
  for (const family of ['Ajam', 'Rast', 'Hijaz']) {
    const x = testPhrase();
    x.reading.maqamFamily = family;
    assert.equal(fit(x), null);
  }
  for (const how of ['one', 'up', 'down', 'wrong', 'ascending', 'backward', 'weak', 'far']) {
    const x = testPhrase();
    if (how === 'one') x.rows = x.rows.slice(0, x.rows.length / 2);
    if (how === 'up') x.rows = x.rows.filter((a) => a.m >= 55);
    if (how === 'down') x.rows = x.rows.filter((a) => a.m <= 55);
    if (how === 'wrong') x.reading.tonic = 'sol';
    if (how === 'ascending') x.rows.sort((a, b) => a.m - b.m);
    if (how === 'backward')
      x.rows.reverse().forEach((v, i) => {
        v.t = i * 0.25;
      });
    if (how === 'weak')
      x.rows.forEach((a) => {
        if (!Number.isInteger(a.m)) a.c = null;
      });
    if (how === 'far') x.reading.fits[1][1] = 0.2;
    assert.equal(fit(x), null, how);
  }
});
function acousticExample(same = false, partials = 7) {
  const { reading, rows } = testPhrase(),
    keys = {},
    rate = 22050;
  const notes = rows.map((row, i) => {
    keys[i] = { midi: row.m };
    return [row.t, String(i), 1];
  });
  reading.end = rows.length * 0.23;
  reading.notes = notes;
  const y = new Float32Array(Math.ceil(rate * (reading.end + reading.start + 0.1)));
  for (const { t, m, c } of rows) {
    const freq = 440 * 2 ** ((Math.floor(m) + (same ? 0 : c) / 100 + reading.offset - 69) / 12);
    for (let j = 0; j < 0.214 * rate; j++) {
      const s = j / rate;
      for (let h = 1; h <= partials; h++)
        y[Math.round((t + reading.start) * rate) + j] +=
          (0.28 * Math.sin(2 * Math.PI * h * freq * s) * Math.exp(-5 * s)) / h;
    }
  }
  return { reading, y, keys };
}
test('measured partials decide the two intervals, not the half-flat labels', () => {
  const x = acousticExample(),
    result = regionEvidence(x.reading, x.y, x.keys);
  assert.ok(result);
  assert.ok(result.low.every((n) => Math.abs(n.interval - 145) < 4));
  assert.ok(result.high.every((n) => Math.abs(n.interval - 100) < 4));
  for (const bad of [acousticExample(true), acousticExample(false, 1)]) {
    assert.equal(regionEvidence(bad.reading, bad.y, bad.keys), null);
  }
  x.reading.tremolo = [{ t0: 0, t1: x.reading.end }];
  assert.equal(regionEvidence(x.reading, x.y, x.keys), null);
});
