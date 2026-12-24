// js/lesson-plan.js LINE_EDGE: Listen on a line of a recording plays that line's notes and no others.
import { test } from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const { LINE_EDGE, lineEdgeOn, lineEdge } = await import('../../../js/lesson-plan.js');
const { SONGS, addSong, buildPass, linesOf } = await import('../../../js/library.js');
for (const f of ['hob-eih', 'ahib-al-lail', 'hob-min-tihib', 'motashabiha']) addSong((await import(`../../../js/songs/${f}.js`)).default);   // the songs with a recording

test('the switch ships on', () => { assert.equal(LINE_EDGE, true); assert.equal(lineEdgeOn(), true); });
test('every line of every song: no note of another line, its own first and last note whole', () => {
  let n = 0;
  for (const s of SONGS) for (const v of s.versions) for (const raw of v.passes) {
    const all = buildPass(raw).notes;
    for (const L of linesOf(all)) for (const speed of [0.5, 0.6, 0.75, 1]) {
      const i = all.indexOf(L[0]), j = all.indexOf(L.at(-1)), prev = all[i - 1], next = all[j + 1], e = lineEdge(L, prev || null, next || null, speed), at = `${s.id} ${v.id} line ${L[0].line}`; n++;
      assert.ok(e.a <= L[0].t - 0.0299 && e.a >= L[0].t - 0.3001, at);
      if (prev && L[0].t - prev.t >= 0.06) assert.ok(e.a >= prev.t + 0.0299, at + ' begins inside the line before');
      if (!next) { assert.equal(e.b, null); continue; }
      const gap = next.t - L.at(-1).t; assert.ok(e.b <= next.t - 0.0299, at + ' ends inside the next line');
      assert.ok(e.b - L.at(-1).t >= Math.min(0.12 * speed, gap - 0.0301) - 1e-9, at + ' loses its last note');
      assert.ok(e.down > 0 && e.down <= 0.0601 && e.b - e.down > L.at(-1).t || gap <= 0.031, at + ' fades over the start of its last note');
    }
  }
  assert.ok(n > 1000, String(n));
});
test('a last note followed at once keeps its time; one with room ends 0.2 s, as heard, before the next', () => {
  const N = (t) => ({ t }), r = (x) => +x.toFixed(3);
  assert.equal(r(lineEdge([N(1), N(2)], null, N(2.1), 1).b), 2.07); assert.equal(r(lineEdge([N(1), N(2)], null, N(3), 1).b), 2.8); assert.equal(r(lineEdge([N(1), N(2)], null, N(3), 0.5).b), 2.9);
  assert.equal(r(lineEdge([N(1), N(2)], N(0.9), N(3), 1).a), 0.95); assert.equal(r(lineEdge([N(1), N(2)], N(0.2), N(3), 1).a), 0.7); assert.equal(r(lineEdge([N(1), N(2)], N(0.95), N(3), 1).a), 0.97);
});
