// Ornaments, phase 4 (2026-12-13): an upload's main note carries its ornament as its fifth field
// ([t, key, line, flag, {kind, midi, len, way}], js/upload-analyze.js ornPass). These tests pin the lesson side:
// js/library.js carries it (ORN_CARRY), js/analyze.js judges main notes only (ORN_JUDGE), js/plucks.js plays it with its
// main note (ORN_PLAY), and a song with no ornament (every built-in song) is built, judged and played exactly as before.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPass, SONGS, clearBuilt } from '../../../js/library.js';
import { analyzeTake, ornWindow, ornPitch } from '../../../js/analyze.js';
import { ornamentNotes } from '../../../js/plucks.js';
import { NOTES } from '../../../js/notes.js';

const G = { kind: 'grace', midi: 59, len: 0.07, way: 'same' };      // سي grace on دو
const GO = { kind: 'grace', midi: 59, len: 0.08, way: 'own' };
const M = { kind: 'mordent', midi: 62, len: 0.06, way: 'same' };    // دو ري دو
const T = { kind: 'trill', midi: 62, len: 0.5, way: 'each', notes: 6, rate: 10 };
const raw = () => ({ id: 'orn', title: 'orn', end: 8, notes: [
  [0, 'la', 1], [1, 'do', 1, '', G], [2, 'sol', 1], [3, 'do', 1, '', M], [4, 'la', 1, 'g'], [5, 'do', 2, '', T], [6.5, 'sol', 2], [7, 'do', 2, '', GO]] });

test('buildPass carries the fifth field as note.orn, in the full pass and in "main notes only"', () => {
  clearBuilt();
  const full = buildPass(raw()), main = buildPass(raw(), true);
  assert.deepEqual(full.notes.filter((n) => n.orn).map((n) => [n.t, n.orn.kind]), [[1, 'grace'], [3, 'mordent'], [5, 'trill'], [7, 'grace']]);
  assert.deepEqual(main.notes.filter((n) => n.orn).map((n) => [n.t, n.orn.kind]), [[1, 'grace'], [3, 'mordent'], [5, 'trill'], [7, 'grace']]);
  assert.equal(full.notes[1].orn.midi, 59);
  assert.ok(!('orn' in full.notes[0]), 'a note without one has no orn key');
});
test('a fifth field that is not an ornament is not carried', () => {
  clearBuilt();
  const p = buildPass({ id: 'x', title: 'x', end: 2, notes: [[0, 'la', 1, '', { kind: 'slide', midi: 57 }], [1, 'do', 1, '', { kind: 'grace' }]] });
  assert.ok(p.notes.every((n) => !('orn' in n)));
});
test('built-in songs: no note carries an ornament (they build exactly as before)', () => {
  clearBuilt();
  let notes = 0;
  for (const s of SONGS) for (const v of s.versions) for (const p of v.passes || []) for (const m of [false, true]) {
    const b = buildPass(p, m); notes += b.notes.length;
    assert.ok(b.notes.every((n) => !('orn' in n)), `${s.id} ${v.id} ${p.id}`);
  }
  assert.ok(notes > 1000);
});

// a take: every main note picked on time, plus the ornaments' own picks
const take = (ref, { orn = true, start = 10, speed = 1 } = {}) => {
  const out = [];
  for (const r of ref) {
    if (r.grace) continue;
    const at = (t) => start + (t - ref[0].t) / speed;
    const o = r.orn;
    if (orn && o && o.kind === 'grace' && o.way === 'own') out.push({ t: at(r.t - o.len), midi: o.midi, spread: 0 });
    out.push({ t: at(r.t) + 0.01, midi: r.midi + 0.05, spread: 0 });
    if (orn && o && o.kind === 'mordent') out.push({ t: at(r.t + o.len), midi: o.midi, spread: 0 }, { t: at(r.t + 2 * o.len), midi: r.midi, spread: 0 });
    if (orn && o && o.kind === 'trill') for (let i = 1; i < o.notes; i++) out.push({ t: at(r.t + i / o.rate), midi: i % 2 ? o.midi : r.midi, spread: 0 });
  }
  return out.sort((a, b) => a.t - b.t);
};
test('In time judges main notes only: the ornaments\' picks are neither extras nor wrong notes', () => {
  clearBuilt();
  const ref = buildPass(raw(), true).notes;
  const withOrn = analyzeTake(take(ref), ref, { mode: 'along', start: 10, speed: 1, judgeTiming: true, scaleNotes: ref });
  const plain = analyzeTake(take(ref, { orn: false }), ref, { mode: 'along', start: 10, speed: 1, judgeTiming: true, scaleNotes: ref });
  assert.equal(withOrn.extras.length, 0);
  assert.equal(withOrn.ornHeard, 1 + 2 + 5);   // the own grace, the mordent's neighbour and return, the trill's 5 after its main
  assert.deepEqual(withOrn.items.map((it) => it.status), plain.items.map((it) => it.status));
  assert.deepEqual(withOrn.score, plain.score);
  assert.ok(withOrn.items.filter((it) => !it.ref.grace).every((it) => it.status === 'ok'));
  // the same take judged as before (ornaments off): the ornament picks are extras
  const before = analyzeTake(take(ref), ref, { mode: 'along', start: 10, speed: 1, judgeTiming: true, scaleNotes: ref, ornaments: false });
  assert.ok(before.extras.length >= 3);
  assert.equal(before.ornHeard, undefined);
});
test('In time: a wrong note inside an ornament stretch is still wrong (only the ornament\'s own pitches are let off)', () => {
  clearBuilt();
  const ref = buildPass(raw(), true).notes;
  const played = take(ref).map((p) => (Math.abs(p.t - 17.01) < 1e-6 ? { ...p, midi: 66 } : p));   // the main note after an own grace played as فا#
  const r = analyzeTake(played, ref, { mode: 'along', start: 10, speed: 1, judgeTiming: true, scaleNotes: ref });
  assert.equal(r.items.find((it) => it.ref.t === 7).status, 'wrong');
  assert.equal(r.ornHeard, 8);
});
test('ornWindow and ornPitch: where an ornament sounds, and its other pitch only', () => {
  clearBuilt(); analyzeTake([], buildPass(raw(), true).notes);   // the song's scale, with the ornaments' pitches in it
  assert.deepEqual(ornWindow({ t: 1, orn: G }).map((x) => +x.toFixed(3)), [0.8, 1.27]);
  assert.deepEqual(ornWindow({ t: 1, orn: GO }).map((x) => +x.toFixed(3)), [0.72, 1.2]);
  assert.deepEqual(ornWindow({ t: 3, orn: M }).map((x) => +x.toFixed(3)), [2.8, 3.38]);
  assert.equal(ornPitch(59.1, { midi: 60, orn: G }), true);
  assert.equal(ornPitch(60, { midi: 60, orn: G }), false);
  assert.equal(ornPitch(55, { midi: 60, orn: G }), false);
  assert.equal(ornPitch(59, { midi: 60 }), false);
});
test('built-in passes are judged byte for byte as before (the ornament step never runs without an ornament)', () => {
  clearBuilt();
  let n = 0;
  for (const s of SONGS) for (const v of s.versions) for (const p of (v.passes || []).slice(0, 2)) {
    const ref = buildPass(p, true).notes.slice(0, 40); if (ref.length < 3) continue;
    // a take with jitter, a wrong note, a missed note and an extra
    const played = ref.filter((_, i) => i !== 2).map((r, i) => ({ t: 5 + (r.t - ref[0].t) + ((i * 37) % 7 - 3) * 0.02, midi: r.midi + (i === 4 ? 2 : 0.1), spread: 0 }));
    played.push({ t: 5.33, midi: 61, spread: 0 }); played.sort((a, b) => a.t - b.t);
    for (const mode of ['along', 'free']) {
      const a = analyzeTake(played, ref, { mode, start: 5, speed: 1, judgeTiming: true, scaleNotes: ref });
      const b = analyzeTake(played, ref, { mode, start: 5, speed: 1, judgeTiming: true, scaleNotes: ref, ornaments: false });
      assert.equal(JSON.stringify(a), JSON.stringify(b), `${s.id} ${v.id} ${p.id} ${mode}`); n++;
    }
  }
  assert.ok(n > 20);
});

const nt = (t, key, extra = {}) => ({ t, key, ...NOTES[key], dur: 1, gain: 0.9, ...extra });
test('ornamentNotes: no ornament -> the very same array', () => {
  const a = [nt(0, 'la'), nt(1, 'do')];
  assert.equal(ornamentNotes(a), a);
});
test('ornamentNotes: grace (same stroke), grace (own pick), mordent, trill', () => {
  const plain = (xs) => xs.map((x) => [+x.t.toFixed(3), x.midi, !!x.ornSoft]);
  assert.deepEqual(plain(ornamentNotes([nt(1, 'do', { orn: G })])), [[1, 59, false], [1.07, 60, true]]);
  assert.deepEqual(plain(ornamentNotes([nt(1, 'do', { orn: GO })])), [[0.92, 59, false], [1, 60, false]]);
  assert.deepEqual(plain(ornamentNotes([nt(3, 'do', { orn: M })])), [[3, 60, false], [3.06, 62, true], [3.12, 60, true]]);
  const tr = ornamentNotes([nt(5, 'do', { orn: T, dur: 1.5 })]);
  assert.deepEqual(tr.map((x) => x.midi), [60, 62, 60, 62, 60, 62, 60]);   // 6 notes, then back on the main note
  assert.ok(tr.every((x) => !x.ornSoft), 'each: every note picked');
  const pair = ornamentNotes([nt(5, 'do', { orn: { ...T, way: 'pair' }, dur: 1.5 })]);
  assert.deepEqual(pair.map((x) => !!x.ornSoft), [false, true, false, true, false, true, false]);
  // the extra notes carry no ornament of their own and the main note's string; soft ones at the quick level
  const g = ornamentNotes([nt(1, 'do', { orn: G, i: 7 })]);
  assert.ok(g.every((x) => !('orn' in x) && x.string === NOTES.do.string));
  assert.equal(g[1].ornOf, 7);
  assert.ok(Math.abs(g[1].gain - 0.9 * 0.85) < 1e-9);
});
test('ornamentNotes: a rash trill alternates the tremolo strokes inside it by its rate', () => {
  const R = { kind: 'trill', midi: 62, len: 0.4, way: 'rash', rate: 10 };
  const src = [nt(2, 'do', { orn: R })];
  const strokes = [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3].map((d) => nt(2 + d, 'do', { orn: R, trem: true }));
  const out = ornamentNotes(strokes, src);
  assert.deepEqual(out.map((x) => x.midi), [60, 60, 62, 62, 60, 60, 62]);
  assert.ok(out.every((x) => !('orn' in x)));
});
