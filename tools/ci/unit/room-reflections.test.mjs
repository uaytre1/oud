import test from 'node:test';
import assert from 'node:assert/strict';
import { reflections } from '../../../js/room-reflections.js';
import { forPractice } from '../../../js/quiet-repeats.js';
import { optionalRebounds } from '../../../js/pick-review.js';
const sr = 22050;
function take(delay, variant = 'echo') {
  const notes = [],
    levels = [];
  const lag = Math.round(delay * sr),
    sep = Math.max(lag + sr * 0.22, sr * 0.51);
  const y = new Float32Array(6.2 * sr);
  let seed = 0x173cef;
  const noise = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296 - 0.5;
  for (let j = 0; j < 9; j++) {
    const onset = Math.round(sr * 0.18 + sep * j),
      idx = variant === 'single' ? 0 : j % 3;
    const k = ['do', 'fa', 'sol'][idx];
    notes.push([onset / sr, k, 1], [(onset + lag) / sr, k, 1, 'r']);
    levels.push(-1, -8);
    const f = [262, 175, 196][idx];
    for (let n = -960; n < 1640; n++) {
      const a =
        n >= 0
          ? 0.28 * Math.sin((2 * Math.PI * f * n) / sr) * Math.exp(-n / 1200) +
            0.1 * noise() * Math.exp(-n / 980)
          : variant === 'sampler'
            ? 0
            : 0.008 * noise();
      const b = variant === 'fresh' ? noise() * 0.046 : variant === 'sampler' && n < 0 ? 0 : a * 0.43;
      y[onset + n] += a;
      y[onset + n + lag] += b;
    }
  }
  const r = { notes, levels, offset: 0, start: 0 };
  if (variant === 'roll') r.tremolo = [{ t0: 0, t1: 6, way: 'two' }];
  if (variant === 'ornament') for (let j = 1; j < notes.length; j += 2) notes[j][4] = 'orn';
  return { r, y };
}
test('a common delayed copy on different courses can be skipped in practice only', () => {
  for (const delay of [0.119, 0.154, 0.207, 0.277]) {
    const { r, y } = take(delay),
      copy = structuredClone(r);
    const f = reflections(r, y);
    assert.equal(f.length, 9);
    assert.ok(
      f.every(
        (x) => x.reason === 'reflection' && x.delay === Math.round(delay * 1000) && x.index % 2 === 1,
      ),
    );
    const p = forPractice({ ...r, optionalRepeats: f });
    assert.equal(p.notes.filter((q) => q[3] !== 'g').length, 9);
    assert.deepEqual(r, copy);
    const later = structuredClone(r);
    later.notes[1][1] = 'sol';
    assert.equal(forPractice({ ...later, optionalRepeats: f }).notes[1][3], 'r');
  }
});
test('a steady rhythm, re-used samples, embellishments, rolls and one course are insufficient', () => {
  for (const kind of ['fresh', 'sampler', 'ornament', 'roll', 'single']) {
    const { r, y } = take(0.139, kind);
    assert.deepEqual(reflections(r, y), [], kind);
  }
});
test('do not apply the echo detector to a separated, missing or speech-heavy signal', () => {
  const { r, y } = take(0.193);
  const echoes = (v, m) => optionalRebounds(v, y, m).filter((q) => q.reason === 'reflection');
  assert.equal(echoes(r).length, 9);
  assert.deepEqual(echoes(r, new Float32Array(1240)), []);
  assert.deepEqual(echoes({ ...r, scene: { speech: true } }), []);
  assert.deepEqual(echoes({ ...r, scene: { metrics: { vocalGlide: 0.09 } } }), []);
  assert.deepEqual(reflections(r, null), []);
  assert.deepEqual(reflections(r, new Float32Array(43)), []);
  assert.deepEqual(reflections({ ...r, notes: [...r.notes, null] }, y), []);
});

test('Simple keeps each original anchor and ignores stale or unrelated echo flags', async () => {
  const { simplified } = await import('../../../js/library.js');
  const { r, y } = take(0.193);
  r.end = 5.1;
  const v = (p) => ({ id: 'upload', name: 'Exercise', passes: [p] });
  const f = reflections(r, y),
    copy = structuredClone(r);
  const simplify = (extras) => simplified(v({ ...r, optionalRepeats: extras })).passes[0].notes;
  const base = simplify([]);
  const clean = simplify(f);
  assert.ok(clean.length < base.length);
  assert.equal(clean.length, 9);
  assert.deepEqual(
    clean.map((n) => n[1]),
    r.notes.filter((n) => n[3] !== 'r').map((n) => n[1]),
  );
  for (const bad of [{ delay: 301 }, { key: 'la' }, { index: 0 }, { reason: 'ring' }])
    assert.deepEqual(simplify(f.map((q) => ({ ...q, ...bad }))), base);
  assert.deepEqual(r, copy);
});
