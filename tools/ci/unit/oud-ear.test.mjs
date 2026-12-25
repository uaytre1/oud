// js/oud-ear.js, the ear that finds an oud pluck under a noise (OUD_EAR, off), on made sound: plain strings under made noise
import test from 'node:test'; import assert from 'node:assert/strict';
import { OUD_EAR, Looks, OudEar, Profile, Track, JUDGE, STAGES, shape, hz, weigh, FACTS } from '../../../js/oud-ear.js';

const SR = 48000;
function rng(seed) { let s = seed * 48271 % 2147483647; return () => (s = s * 48271 % 2147483647) / 2147483647; }
// a steady noise, louder below, like a fan (level = its strength)
function fan(secs, level, seed = 3) { const r = rng(seed), x = new Float32Array(Math.round(secs * SR)); let a = 0; for (let i = 0; i < x.length; i++) { a += .08 * (r() - .5 - a); x[i] = level * a; } return x; }
// a plucked string: lines at 1, 2, 3 ... times its pitch as loud as the ear's own curve says, together at once, the high ones dying first
function string(x, t, midi, db = 0) { const f0 = hz(midi), s = Math.round(t * SR); for (let h = 1; h <= 10; h++) { const g = 10 ** ((shape(f0 * h) + db) / 20) * 4 / 2048, w = 2 * Math.PI * f0 * h / SR, d = 1.2 / (1 + .15 * h); for (let i = 0; i < 1.4 * SR && s + i < x.length; i++) x[s + i] += g * Math.min(1, i / 60) * Math.exp(-i / SR / d) * Math.sin(w * i + h); } return x; }
function play(x, f) { const buf = new Float32Array(32768); for (let e = 1200; e <= x.length; e += 1200) { const a = Math.max(0, e - 32768); buf.fill(0); buf.set(x.subarray(a, e), 32768 - (e - a)); f(buf, e / SR); } }
const plain = { names: ['e'], b: 0, trees: [[[0, 14, 1, 2], [-3], [3]]], steady: 0, moving: 0, no: 1 };   // a judge that looks at the evidence alone

test('the ear is in the app since 25 December 2026; it opens only with the switch "Noisy room", off at first', () => { assert.equal(OUD_EAR, true); });
test('the floor learns a fan and does not learn a string that rings in it', () => {
  const x = string(string(string(fan(6, .03), 2, 50), 3.4, 50), 4.8, 50), L = new Looks(SR), Z = new Looks(SR); play(x, (b, t) => L.feed(b, t)); play(fan(6, .03), (b, t) => Z.feed(b, t));
  const a = L.v[L.v.length - 1].N, z = Z.v[Z.v.length - 1].N, k = Math.round(hz(50) * 2 / L.df); assert.ok(a && z);
  assert.ok(Math.abs(10 * Math.log10(a.m[k] / z.m[k])) < 3, 'the smoothed floor under a ringing line stays the fan\'s'); assert.ok(z.wob < 1.3, 'a fan stands still: ' + z.wob);
});
test('a string under a fan is found at its moment, and the fan alone is silent', () => {
  const x = string(string(fan(6, .03), 3, 50), 4.5, 50), E = new OudEar(SR, { judge: plain, on: true }), got = []; E.ask([50]); play(x, (b, t) => got.push(...E.hear(b, t)));
  assert.equal(got.length, 2, JSON.stringify(got)); assert.ok(Math.abs(got[0].t - 3) < .05 && Math.abs(got[1].t - 4.5) < .05, JSON.stringify(got)); assert.ok(Math.abs(got[0].midi - 50) < .3);
  const Z = new OudEar(SR, { judge: plain, on: true }), none = []; Z.ask([50, 55]); play(fan(6, .03), (b, t) => none.push(...Z.hear(b, t))); assert.deepEqual(none, []);
});
test('another note than the asked one is not taken for it', () => {
  const x = string(fan(5, .01), 3, 52), E = new OudEar(SR, { judge: plain, on: true }), got = []; E.ask([50]); play(x, (b, t) => got.push(...E.hear(b, t))); assert.deepEqual(got, []);
});
test('evidence adds up: every stage sees at least the looks of the one before', () => {
  const x = string(fan(5, .03), 3, 50), L = new Looks(SR), T = new Track(L, 50), top = STAGES.map(() => 0); let last = -1; play(x, (b, t) => { if (!L.feed(b, t)) return; const n = L.v[L.v.length - 1].i; for (let i = last < 0 ? n : last + 1; i <= n; i++) { T.next(i); STAGES.forEach((_, k) => { top[k] = Math.max(top[k], T.P[k][T.P[k].length - 1].e); }); } last = n; });
  assert.ok(top[0] > 14 && top[1] > top[0] && top[2] > top[1], top.join(' '));
});
test('the oud is learned from sure plucks only, by the middle, and comes back from what was kept', () => {
  const x = fan(12, .002); for (let k = 0; k < 6; k++) string(x, 2 + 1.5 * k, 50, -10); const E = new OudEar(SR, { judge: plain }); let n = 0; E.ask([50]);
  play(x, (b, t) => { E.hear(b, t); while (n < 6 && t > 2.25 + 1.5 * n) { E.sure(50, 2 + 1.5 * n); n++; } }); assert.ok(E.known.list.length >= 5, 'learned ' + E.known.list.length); assert.ok(Math.abs(E.known.level + 10) < 4, 'level ' + E.known.level);
  const was = E.known.level; E.known.list.push([25, 0, 0, 0, 0, 0, 0]); assert.ok(Math.abs(E.known.level - was) < 2, 'one wrong teacher moves nothing'); assert.equal(new Profile(JSON.parse(JSON.stringify(E.known.save()))).list.length, E.known.list.length);
  E.sure(57, 9); assert.equal(E.trust.length, 0, 'a note that is not asked teaches nothing'); assert.equal(new Profile({ list: 'no' }).level, 0);
});
test('the bar follows the noise: low over a fan, high over a moving noise or an unknown one', () => {
  const E = new OudEar(SR, { judge: { ...plain, steady: -1, moving: 2 } }); assert.equal(E.bar(), 2, 'nothing known of the room yet'); play(fan(4, .03), (b, t) => E.hear(b, t)); assert.ok(E.bar() < -.8, String(E.bar()));
});
test('the judge in the file is whole: known facts, leaves reached, a finite answer', () => {
  if (!JUDGE.names.length) return; for (const n of JUDGE.names) assert.ok(FACTS.includes(n), n); const p = weigh(FACTS.map(() => 0)), q = weigh(FACTS.map(() => 40)); assert.ok(Number.isFinite(p) && Number.isFinite(q));
});

// ---- the Listener's side (js/audio.js): what is told, held back, or said once
async function listener() {
  let now = 0; class AC { constructor() { this.state = 'running'; this.sampleRate = SR; } get currentTime() { return now; } resume() { return Promise.resolve(); } suspend() { return Promise.resolve(); } }
  globalThis.window ||= globalThis; globalThis.document ||= { hidden: false, addEventListener() {} }; window.AudioContext = AC; const A = await import('../../../js/audio.js?oud-ear-test'), clock = A.audioCtx(); Object.defineProperty(clock, 'currentTime', { configurable: true, get: () => now });
  const L = new A.Listener(), got = [], ear = { want: [], judge: { no: 3 }, noisy: true, open: true, knock: false, gone() { return this.knock; }, clicked() { return 0; }, finds: [], v: null, asked: null, taught: [], tuned() {}, ask(l) { this.want = [...l]; }, note() {}, click() {}, sure(m, t) { this.taught.push(m); }, loud() { return this.noisy; }, strict() { return this.noisy; }, ease() { return 0; }, mistake() { return this.may !== false; }, bar() { return 1; }, hear() { return this.finds.splice(0); }, vote() { return this.v; } };
  Object.assign(L, { ear, earAt: -1, earHold: [], earSaid: [], earBuf: new Float32Array(4), earTap: { getFloatTimeDomainData() {} } }); L.onNote = (n) => got.push(['note', n.midi]); L.onWeak = (n) => got.push(['weak', n.midi, n.plucked, n.why]); return { L, ear, got, at(t) { now = t; L._second(); } };
}
test('listener: with nothing asked a note goes straight out, loud room or not', async () => { const { L, got } = await listener(); L._out({ t: 1, midi: 50 }); assert.deepEqual(got, [['note', 50]]); });
test('listener: in a loud room a note waits for the second opinion; noise becomes a weak note that is no answer', async () => {
  const { L, ear, got, at } = await listener(); L.ask([50]); L._out({ t: 1, midi: 50 }); assert.deepEqual(got, []); at(1.1); assert.deepEqual(got, [], 'too early to say'); ear.v = { p: 2, last: false }; at(1.2); assert.deepEqual(got, [['note', 50]]);
  L._out({ t: 2, midi: 55 }); at(2.2); assert.equal(got.length, 1, 'another pitch needs more: 2 is under 3'); ear.v = { p: 2, last: true }; at(2.4); assert.deepEqual(got[1], ['weak', 55, false, 'noise']);
  ear.v = { p: 0, last: true }; L._outWeak({ t: 3, midi: 50, plucked: true }); at(3.4); assert.deepEqual(got[2], ['weak', 50, false, 'noise'], 'the asked pitch gets the second opinion'); L._outWeak({ t: 4, midi: 57, plucked: true }); assert.deepEqual(got[3], ['weak', 57, false, 'noise'], 'any other weak note in a loud room is noise');
});
test('listener: one pluck is told once and never answers two questions', async () => {
  const { L, ear, got, at } = await listener(); ear.noisy = false; ear.v = { p: 9, last: false }; L.ask([50]); L._out({ t: 1, midi: 50 }); ear.finds = [{ t: 1.02, midi: 50, want: 50, p: 9 }]; at(1.3); assert.equal(got.length, 1);
  L.ask([38]); ear.finds = [{ t: 1.02, midi: 38, want: 38, p: 9 }]; at(1.4); L.ask([57]); ear.finds = [{ t: 1.01, midi: 57, want: 57, p: 9 }]; at(1.5); assert.equal(got.length, 1, 'the old pluck does not answer the new question');
  ear.finds = [{ t: 2, midi: 57, want: 57, p: 9 }]; at(2.3); assert.deepEqual(got[1], ['note', 57]); L._outWeak({ t: 3, midi: 57, plucked: true }); ear.finds = [{ t: 3.01, midi: 57, want: 57, p: 9 }]; at(3.3); assert.equal(got.length, 3, 'a weak pluck that was told is not told again');
});
test('the short impact check: a knock is over at once, a string rings on, a swell has no click', () => {
  const x = fan(4, .002), r = rng(5); string(x, 1.5, 50, 6); for (let i = 0; i < 90; i++) x[Math.round(1.5 * SR) + i] += .12 * (r() - .5) * (1 - i / 90); let k = 0; for (let i = 0; i < .03 * SR; i++) { k += .3 * (r() - .5 - k); x[Math.round(2.5 * SR) + i] += .5 * k * Math.exp(-i / 300); } for (let i = 0; i < .6 * SR; i++) x[Math.round(3.2 * SR) + i] += .05 * Math.min(1, i / (.2 * SR)) * Math.sin(2 * Math.PI * 200 * i / SR);
  const L = new Looks(SR), at = {}; play(x, (b, t) => { L.feed(b, t); for (const q of [1.5, 2.5, 3.2]) if (!at[q] && t > q + .2) at[q] = L.blow(q); });
  assert.ok(at[1.5][0] > 15 && at[1.5][2] < 8, 'string ' + at[1.5].map((v) => v.toFixed(0))); assert.ok(at[2.5][2] > 12, 'knock ' + at[2.5].map((v) => v.toFixed(0))); assert.ok(at[3.2][0] < 8, 'swell ' + at[3.2].map((v) => v.toFixed(0)));
});
test('a clear pluck is told from the first look: at most 0.24 s after it', () => {
  const x = string(fan(5, .02), 3, 50, 4), E = new OudEar(SR, { judge: plain }); let at = 0; E.ask([50]); play(x, (b, t) => { E.hear(b, t); if (!at && t > 3.19) { const v = E.vote(50, 3); if (v && v.p > 0) at = t; } }); assert.ok(at && at < 3.24, 'told at ' + at);
});
test('when strings come faster than anybody looks for a note, somebody else plays: no mistake is told', async () => {
  const E = new OudEar(SR, { judge: { ...plain, crowd: 7 } }), told = []; for (let k = 0; k < 6; k++) told.push(E.mistake(1 + k * 1.2)); assert.ok(told.every(Boolean), 'his own search is told'); for (let k = 0; k < 8; k++) told.push(E.mistake(20 + k * .4)); assert.deepEqual(told.slice(-2), [false, false]); assert.equal(E.mistake(40), true, 'and it ends with the other player');
  const { L, ear, got } = await listener(); L.ask([50]); ear.v = { p: 9, last: false }; ear.may = false; L._out({ t: 1, midi: 55 }); assert.deepEqual(got, [['weak', 55]].map((v) => [...v, false, 'noise']));
});
test('listener: in a quiet room the asked note goes out at once, another one is looked at first', async () => {
  const { L, ear, got, at } = await listener(); ear.noisy = false; L.ask([50]); L._out({ t: 1, midi: 50 }); assert.deepEqual(got, [['note', 50]]); ear.v = { p: -4, last: true }; L._out({ t: 2, midi: 57 }); assert.deepEqual(got[1], ['weak', 57, false, 'noise']); L._outWeak({ t: 3, midi: 50, plucked: true }); assert.deepEqual(got[2], ['weak', 50, true, undefined]);
});
test('listener: the lesson says itself which pitch is the asked note', async () => {
  const { L, ear, got } = await listener(); ear.noisy = false; ear.v = { p: -4, last: true }; L.ask([57], (m) => Math.abs(m - 57) < .9); L._out({ t: 1, midi: 56.2 }); assert.deepEqual(got, [['note', 56.2]]); L.ask([57]); L._out({ t: 2, midi: 56.2 }); assert.equal(got[1][0], 'weak');
});

test('closed, as in any room that is not loud: every note goes out at once and unchanged, whatever is asked', async () => {
  const { L, ear, got, at } = await listener(); ear.open = false; ear.noisy = true; ear.v = { p: -9, last: true }; L.ask([50]); L._out({ t: 1, midi: 50 }); L._out({ t: 2, midi: 57 }); L._outWeak({ t: 3, midi: 50, plucked: true }); L._outWeak({ t: 4, midi: 57, plucked: true }); at(5);
  assert.deepEqual(got, [['note', 50], ['note', 57], ['weak', 50, true, undefined], ['weak', 57, true, undefined]]);
  ear.open = true; ear.v = null; L._out({ t: 6, midi: 57 }); assert.equal(got.length, 4, 'waits'); ear.open = false; at(6.1); assert.deepEqual(got[4], ['note', 57], 'the room went quiet: nothing is kept back');
});
test('the ear opens by itself after 8 s of steady loud noise, not before, not for a loud word, and closes when the room is quiet again', () => {
  const x = new Float32Array(40 * SR), f = fan(40, 1), at = (t) => (t < 4 ? .002 : t < 7 ? .5 : t < 12 ? .002 : t < 26 ? .1 : .002); for (let i = 0; i < x.length; i++) x[i] = f[i] * at(i / SR);
  const E = new OudEar(SR, { judge: plain, auto: true }), on = []; E.ask([50]); play(x, (b, t) => { E.hear(b, t); on.push([t, E.open]); }); const first = on.find((v) => v[1]), last = on.findLast((v) => v[1]);
  assert.ok(first && first[0] > 19.5 && first[0] < 24, 'opened at ' + (first && first[0])); assert.ok(last[0] > 30 && last[0] < 36, 'closed at ' + last[0]);
  const O = new OudEar(SR, { judge: plain, auto: false }); play(x.subarray(12 * SR, 24 * SR), (b, t) => O.hear(b, t)); assert.equal(O.open, false, 'without EAR_AUTO never'); assert.equal(new OudEar(SR, { on: true }).open, true, 'the switch in Settings opens it at once');
});
test('KNOCK_GONE: a click with nothing left after it is a knock, a string and a damped string are not', async () => {
  const x = fan(4, .002), r = rng(5); string(x, 1.5, 50, 6); let k = 0; for (let i = 0; i < .03 * SR; i++) { k += .3 * (r() - .5 - k); x[Math.round(2.5 * SR) + i] += .5 * k * Math.exp(-i / 300); } const E = new OudEar(SR, { judge: plain }), got = {}; play(x, (b, t) => { E.hear(b, t); for (const q of [1.5, 2.5]) if (!(q in got) && t > q + .2) got[q] = [E.gone({ t: q, rise: 30 }, b, t), E.gone({ t: q, rise: 5 }, b, t)]; });
  assert.deepEqual(got[1.5], [false, false]); assert.deepEqual(got[2.5], [true, false], 'without a click it is the end of a string');
  const { L, ear, got: g } = await listener(); ear.knock = true; ear.open = false; L.ask([50]); L._out({ t: .5, midi: 50, rise: 30 }); assert.equal(g.pop()[0], 'note', 'a closed ear changes nothing, not even a knock'); ear.open = true; L._out({ t: 1, midi: 50, rise: 30 }); L._outWeak({ t: 2, midi: 50, rise: 30, plucked: true }); L._outWeak({ t: 3, midi: 50, rise: 55, plucked: false, why: 'knock' }); assert.deepEqual(g, [1, 2, 3].map(() => ['weak', 50, false, 'gone']));
});
test('the tap comes and goes with the ear while the microphone runs on, and the switch opens and shuts it', async () => {
  const { L } = await listener(); let off = 0; Object.assign(L, { earTap: { disconnect() { off++; }, getFloatTimeDomainData() {} }, ear: null }); L._wear(); assert.equal(off, 1); assert.equal(L.earTap, null); L.onNote = null; L._out({ t: 1, midi: 50 }); L.ask([50]);
  const E = new OudEar(SR, { auto: true }); assert.equal(E.open, false); assert.equal(E.button(true).open, true); E.reset(SR); assert.equal(E.open, true); assert.equal(E.button(false).open, false); E.reset(SR); assert.equal(E.open, false);
});
test('the ear listens in the tuning that is set: with A = 390 the asked note lies lower, and its old place is another note', () => {
  const at440 = 50, low = 12 * Math.log2(390 / 440), hear = (a, sounds) => { const E = new OudEar(SR, { judge: plain, on: true }), got = []; E.tuned(a); E.ask([50]); play(string(fan(5, .01), 3, sounds), (b, t) => got.push(...E.hear(b, t))); return got; };
  const x = string(fan(5, .01), 3, at440 + low), run = (a) => { const E = new OudEar(SR, { judge: plain, on: true }), got = []; E.tuned(a); E.ask([50]); play(x, (b, t) => got.push(...E.hear(b, t))); return got; };
  try { assert.equal(hear(440, 50).length, 1); assert.equal(run(440).length, 0, 'standard tuning: this is no 50'); const g = run(390); assert.equal(g.length, 1); assert.ok(Math.abs(g[0].midi - 50) < .3, JSON.stringify(g)); } finally { new OudEar(SR).tuned(440); }
});
