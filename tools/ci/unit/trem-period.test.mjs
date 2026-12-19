import test from 'node:test';
import assert from 'node:assert/strict';
import { TREM_PERIOD, bandEnv, periodOf, periodSpans, periodKeeps, periodSplit, nameSpans } from '../../../js/trem-period.js';
import { NOTES } from '../../../js/notes.js';

// A made recording at 22050 Hz: plucks of a 220 Hz tone with a short click (a burst of noise, as a pick) and each pluck's
// COURSE PARTNER 50 ms later (the second string of the course, the same note, quieter), in a steady hiss.
const SR = 22050;
function plucks(times, len, partner = 0.05) {
  const y = new Float32Array(Math.round(len * SR));
  let seed = 11; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 - 0.5; };
  for (let i = 0; i < y.length; i++) y[i] = rnd() * 0.004;
  const one = (t, g) => {
    const s0 = Math.round(t * SR);
    for (let i = 0; s0 + i < y.length && i < 0.4 * SR; i++) {
      const u = i / SR, env = Math.exp(-u / 0.08), click = i < 0.004 * SR ? rnd() * 0.6 * g : 0;
      y[s0 + i] += g * 0.3 * env * (Math.sin(2 * Math.PI * 220 * u) + 0.5 * Math.sin(2 * Math.PI * 440 * u)) + click;
    }
  };
  for (const t of times) { one(t, 1); if (partner) one(t + partner, 0.5); }
  return y;
}
const at = (t0, rate, n) => Array.from({ length: n }, (_, i) => t0 + i / rate);
const keys = { la: { midi: 57 }, sol: { midi: 55 } };
const on = (f) => { const was = TREM_PERIOD.ON; TREM_PERIOD.ON = true; try { return f(); } finally { TREM_PERIOD.ON = was; } };

test('the switch is on in the app since build 916, with NAME on and TWO off', () => { assert.equal(TREM_PERIOD.ON, true); assert.equal(TREM_PERIOD.NAME, true); assert.equal(TREM_PERIOD.TWO, false); });

test('the period of a 14-a-second tremolo is read at 14, not at its course partners', () => {
  const y = plucks(at(0.5, 14, 14), 2), e = bandEnv(y, 4000, 10000), r = periodOf(e, 0.48, 1.5);
  assert.ok(Math.abs(r.rate - 14) < 1.5, `read ${r.rate}`);
});

test('repeated picks at 6 a second read at 6 (each pluck and its partner 50 ms later are not 2 strokes)', () => {
  const y = plucks(at(0.5, 6, 6), 2.2), e = bandEnv(y, 4000, 10000), r = periodOf(e, 0.48, 1.5);
  assert.ok(Math.abs(r.rate - 6) < 1, `read ${r.rate}`);
});

test('a written run of one note becomes a span only when its window reads fast', () => {
  const fast = plucks(at(0.5, 14, 14), 2), slow = plucks(at(0.5, 6, 6), 2.2);
  const written = (ts) => ({ start: 0, notes: ts.map((t, i) => [t, 'la', 0.1, i % 2 ? 'g' : '']), tremolo: [] });
  const a = written([0.5, 0.643, 0.786, 0.929, 1.071, 1.286, 1.429]);   // 7 of the 14 strokes written
  const b = written(at(0.5, 6, 6));
  on(() => { periodSpans(a, fast, keys); periodSpans(b, slow, keys); });
  assert.equal(a.tremolo.length, 1); assert.equal(a.tremolo[0].from, 'period'); assert.equal(a.tremolo[0].key, 'la');
  assert.equal(b.tremolo.length, 0);
});

test('the strict rule keeps a span whose window reads fast and whose note is written', () => {
  const y = plucks(at(0.5, 14, 14), 2), sp = { t0: 0.5, t1: 1.43, midi: 57 };
  assert.equal(periodKeeps(sp, [[0.5, 'la'], [0.93, 'la']], 0, y, keys), true);
  assert.equal(periodKeeps(sp, [[0.5, 'la']], 0, y, keys), false);   // one note of it written: not enough
});

test('a long span made of recurring five-stroke groups is cut into one span per group', () => {
  const groups = [0, 1, 2, 3, 4].flatMap((g) => at(0.5 + g * 0.9, 8, 5));
  const r = { start: 0, notes: groups.map((t) => [t, 'la', 0.1, '']), tremolo: [{ t0: 0.5, t1: 4.6, midi: 57, key: 'la', count: 25, rate: 5.9, from: 'train' }] };
  assert.equal(periodSplit(r, keys), 1);
  assert.equal(r.tremolo.length, 5);
  assert.ok(r.tremolo.every((s) => s.count === 5 && s.split));
  const even = { start: 0, notes: at(0.5, 6, 18).map((t) => [t, 'la', 0.1, '']), tremolo: [{ t0: 0.5, t1: 3.33, midi: 57, key: 'la', count: 18, rate: 6, from: 'train' }] };
  assert.equal(periodSplit(even, keys), 0);   // an even slow tremolo has no recurring rest: untouched
  assert.equal(even.tremolo.length, 1);
});

test('a span written a quarter tone off takes its measured note, and so do its notes of the old name', () => {
  const f = 440 * 2 ** ((NOTES.miN.midi - 69) / 12), y = new Float32Array(Math.round(2 * SR));
  for (let i = 0; i < y.length; i++) { const u = i / SR; for (let h = 1; h <= 5; h++) y[i] += 0.2 / h * Math.sin(2 * Math.PI * h * f * u); }
  const r = { start: 0, offset: 0, notes: [[0.5, 'mi', 0.1, ''], [0.7, 'mi', 0.1, 'g'], [1.6, 'mi', 0.1, '']], tremolo: [{ t0: 0.5, t1: 1.3, midi: NOTES.mi.midi, key: 'mi', count: 10, rate: 12 }] };
  const out = nameSpans(r, y, NOTES);
  assert.equal(out.length, 1); assert.equal(r.tremolo[0].key, 'miN');
  assert.deepEqual(r.notes.map((n) => n[1]), ['miN', 'miN', 'mi']);   // the note after the span keeps its name
  const r2 = { start: 0, offset: 0, notes: [[0.5, 'miN', 0.1, '']], tremolo: [{ t0: 0.5, t1: 1.3, midi: NOTES.miN.midi, key: 'miN', count: 10, rate: 12 }] };
  assert.equal(nameSpans(r2, y, NOTES).length, 0);   // written right: unchanged
});
