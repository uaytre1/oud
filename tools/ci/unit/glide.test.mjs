// DOT_GLIDE and RUN_UP (js/glide.js): when the finger dot leaves and lands, and how long a loop round waits before its first note.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MOTION, LAND, glideTime, glidePlan, nextAfter, runUp, evenClock, createDot } from '../../../js/glide.js';

test('both switches are on', () => assert.deepEqual(MOTION, { DOT_GLIDE: true, RUN_UP: true }));
test('a glide is calm: 0.2 to 0.42 s, longer for a longer way', () => {
  assert.ok(glideTime(20) >= 0.2); assert.equal(glideTime(400), 0.42); assert.ok(glideTime(160) > glideTime(60));
});
test('the dot rests on its note first and lands just before the next sound', () => {
  for (const gap of [0.09, 0.12, 0.17, 0.25, 0.4, 0.9, 3]) for (const dist of [12, 60, 160, 290]) {
    const p = glidePlan(gap, dist), lands = p.leave + p.dur;
    assert.ok(p.leave >= 0.13 * gap - 1e-9, `rests ${gap} ${dist}`); assert.ok(lands < gap && gap - lands <= LAND + 1e-9, `lands ${gap} ${dist}`);
    assert.ok(p.dur <= glideTime(dist) + 1e-9); assert.ok(p.dur === 0 || p.dur >= 0.05);
  }
  assert.equal(glidePlan(0.07, 100).dur, 0);   /* too quick to travel: it is simply there */
});
test('In time shows the next place 0.12 s after a note, sooner between quick notes', () => {
  assert.equal(nextAfter(1), 0.12); assert.ok(Math.abs(nextAfter(0.2) - 0.04) < 1e-9); assert.equal(nextAfter(-1), 0);
});
test('the run-up: whole beats; with the 0.8 s end of a round about 3 to 4.5 s to the first note, at every speed', () => {
  for (const beat of [0.4, 0.44, 0.5, 0.6, 0.75, 0.9]) for (const speed of [0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]) for (const word of [false, true]) {
    const b = beat / speed, r = runUp(b, word); assert.ok(Number.isInteger(r.beats) && r.beats >= 1); assert.ok(Math.abs(r.seconds - r.beats * b) < 1e-9);
    assert.ok(r.seconds >= 2 && r.seconds <= 4.2, `${beat} at ${speed}: ${r.seconds}`); assert.ok(r.seconds + 1e-9 >= runUp(b, false).seconds);
  }
});
test('the even clock takes the steps out of the audio clock, stays on it and follows a real jump', () => {
  const c = evenClock(); let out = [], real = 0;
  for (let k = 0; k < 300; k++) { const t = k / 60; real = Math.floor(t / 0.0213) * 0.0213; out.push([c(real, t * 1000), t]); }
  const steps = out.slice(61).map((x, i) => x[0] - out[60 + i][0]); assert.ok(Math.max(...steps) - Math.min(...steps) < 0.004, 'even'); assert.ok(out.slice(60).every(([v, t]) => Math.abs(v - t) < 0.022));
  assert.equal(c(real + 1, 5001), real + 1);
});

/* a page of nothing but what createDot touches */
function page() {
  const calls = [];
  const node = (tag = 'div') => ({ tag, style: {}, kids: [], parentNode: null, textContent: '', attrs: {}, classList: { toggle() {} }, setAttribute(k, v) { this.attrs[k] = v; },
    animate(frames, o) { const a = { frames, o, node: this, playState: 'running', effect: { getComputedTiming: () => ({ progress: a.k ?? 0 }) }, cancel() { a.playState = 'idle'; } }; calls.push(a); return a; },
    parts: {}, querySelector(q) { return (this.parts[q] ||= node(q)); }, querySelectorAll(q) { return q === '.fn' ? [this.querySelector('num'), this.querySelector('was')] : [this.querySelector('ring'), this.querySelector('fo')]; } });
  const made = []; globalThis.document = { createElement: () => { const n = node(); made.push(n); return n; }, timeline: { currentTime: 5 } };
  const host = { querySelector: () => null, insertAdjacentHTML() {}, replaceChildren(...k) { for (const x of k) x.parentNode = host; } };
  return { host, calls, made };
}
const P = { a: { x: 100, y: 50, finger: 1 }, b: { x: 200, y: 90, finger: 2 }, o: { x: 74, y: 50, open: true } };
test('one dot: first at once, then one move, none for the same place, and from where it is when the way changes', () => {
  const g = page(), d = createDot({ host: g.host, W: 340, place: (n) => n, still: false }); d.draw('<svg></svg>'); d.go(P.a); assert.equal(g.calls.length, 0);
  d.go(P.b); const moves = () => g.calls.filter((c) => c.node === g.made[0]); assert.equal(moves().length, 1); assert.equal(moves()[0].startTime, 5);
  d.go({ ...P.b }); assert.equal(moves().length, 1, 'a repeated note stays still');
  moves()[0].k = 0.5; d.go(P.a); assert.equal(moves().length, 2); assert.equal(moves()[0].playState, 'idle');
  assert.equal(moves()[1].frames[0].transform, `translate(${((150 - 30) / 60 * 100).toFixed(3)}%, ${((70 - 30) / 60 * 100).toFixed(3)}%)`);
  d.draw('<svg></svg>'); assert.equal(g.made.length, 2, 'a new note keeps the same dot'); d.go(null); assert.equal(g.made[0].style.visibility, 'hidden');
  d.go(P.b); assert.equal(g.made[0].style.visibility, ''); assert.equal(moves().length, 3, 'an empty card on the way does not make it jump');
});
test('an open string: the disc fades into the ring at the nut; Reduce Motion: no movement', () => {
  const g = page(), d = createDot({ host: g.host, W: 340, place: (n) => n, still: false }); d.draw(''); d.go(P.a); d.go(P.o);
  const disc = g.made[0].querySelector('.fdot'), fade = g.calls.find((c) => c.node === disc); assert.equal(disc.style.opacity, '0'); assert.equal(fade.frames[0].opacity, 1); assert.equal(fade.frames.at(-1).opacity, 0);
  const s = page(), q = createDot({ host: s.host, W: 340, place: (n) => n, still: true }); q.draw(''); q.go(P.a); q.go(P.b); assert.equal(s.calls.length, 0);
});
