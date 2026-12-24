// Count to eight (js/risha-ladder.js): the ways, the counts and the pause, against lists written by hand from his words (orders 219 to 221, 236, 253).
// node --test tools/ci/unit/risha-ladder.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as L from '../../../js/risha-ladder.js';
import { NOTES, STRINGS } from '../../../js/notes.js';
import maqamat from '../../../js/songs/maqamat.js';
import warmups from '../../../js/songs/warmups.js';

const oud = (five, six) => STRINGS.filter((s) => s.n < 5).concat([{ n: 5, ar: 'x', name: 'x', midi: five }], six ? [{ n: 6, ar: 'y', name: 'y', midi: six }] : []);
const fafa = [{ n: 0, ar: 'فا', name: 'Fa', midi: 65 }, ...oud(41)];
const seq = (e, f) => e.map(f).join(' '), K = [1, 2, 3, 4, 8];
const bayati = () => L.scaleRoute(maqamat, NOTES);

const APP = fs.readFileSync(new URL('../../../js/app.js', import.meta.url), 'utf8');
test('one switch: every place in the app that knows the drill asks it, or asks for the drill it made', () => {
  assert.equal(typeof L.RISHA_LADDER.ON, 'boolean');
  assert.match(APP, /eight: RISHA_LADDER\.ON && 'eightView'/); assert.match(APP, /const ladder = RISHA_LADDER\.ON \? mountRishaLadder/);
  const uses = APP.replace(/\/\/.*\bjs\/risha-ladder.*/g, '').match(/(?<!-)\bladder(\?\.|\.)\w+/g);
  assert.deepEqual(uses.filter((x) => !x.startsWith('ladder?.')), ['ladder.render']);   // the screen's own render: only the address above reaches it
});

test('open strings: from the thick one on top to the floor and home, on the oud he has', () => {
  assert.equal(seq(L.openRoute(oud(41, 36)).out, (s) => s.string), '6 5 4 3 2 1');
  assert.equal(seq(L.openRoute(oud(41, 36)).home, (s) => s.string), '1 2 3 4 5 6');
  assert.equal(seq(L.openRoute(oud(43)).out, (s) => s.string), '5 4 3 2 1');                   // five strings: no sixth is made up
  assert.equal(seq(L.openRoute(fafa).out, (s) => s.string), '5 4 3 2 1 0');                    // الشرارة at the floor end
  assert.equal(seq(L.openRoute(fafa).out, (s) => s.midi), '41 45 50 55 60 65');
});

test('open strings, six of them, one and two strokes, written by hand', () => {
  const r = L.openRoute(oud(41, 36));
  assert.equal(seq(L.round(r, 1), (e) => e.string), '6 5 4 3 2 1 1 2 3 4 5 6');
  assert.equal(seq(L.round(r, 2), (e) => e.string), '6 6 5 5 4 4 3 3 2 2 1 1 1 2 3 4 5 6');
});

// Out and home of every scale, as the planner copied them from the app's own table (Scale references.md, 23 December)
const TABLE = `ajam | doL re miN fa sol la siN do | do siN la sol fa miN re doL
nahawand | doL re miB fa sol laB siN do | do siB laB sol fa miB re doL
rast | doL re miQ fa sol la siQ do | do siB la sol fa miQ re doL
kurd | re miB fa sol la siB do reH | reH do siB la sol fa miB re
bayati | re miQ fa sol la siB do reH | reH do siB la sol fa miQ re
bayati-sol | sol laHF siB do reH miH faH solH | solH faH miH reH do siB laHF sol
hijaz | re miB faS sol la siB do reH | reH do siB la sol faS miB re
saba | re miQ fa solB la siB do reH | reH do siB la solB fa miQ re
sikah | miQ fa sol la siQ do reH miHQ | miHQ reH do siQ la sol fa miQ`.split('\n').map((l) => l.split(' | '));
test('every scale goes out and comes home as it is written, at every number of strokes', () => {
  assert.deepEqual(L.scales(maqamat).map((x) => x.id), TABLE.map((x) => x[0]));
  for (const [id, out, home] of TABLE) {
    const r = L.scaleRoute(maqamat, NOTES, id);
    assert.equal(seq(r.out, (s) => s.key), out, id); assert.equal(seq(r.home, (s) => s.key), home, id);
    for (const s of [...r.out, ...r.home]) assert.deepEqual([s.midi, s.string, s.ar], [NOTES[s.key].midi, NOTES[s.key].string, NOTES[s.key].ar], id + ' ' + s.key);
    for (const k of K) {
      const e = L.round(r, k), one = (leg) => seq(e.filter((x) => x.leg === leg && x.strike === 1), (x) => r[leg][x.count - 1].key);
      assert.equal(one('out'), out); assert.equal(one('home'), home); assert.equal(e.length, 8 * k + 8);        // more strokes never change the scale
      assert.equal(e.at(-1).midi, e[0].midi); assert.equal(e.at(-1).at, 0);
    }
  }
});

test('three strokes on eight counts: eight groups of three, then eight single ones: 24 and 8', () => {
  const e = L.round(bayati(), 3), g = [];
  for (const x of e) if (x.strike === 1) g.push(`${x.leg} ${x.count}:${x.of}`);
  assert.equal(g.join(' '), 'out 1:3 out 2:3 out 3:3 out 4:3 out 5:3 out 6:3 out 7:3 out 8:3 home 1:1 home 2:1 home 3:1 home 4:1 home 5:1 home 6:1 home 7:1 home 8:1');
  assert.deepEqual([e.filter((x) => x.leg === 'out').length, e.filter((x) => x.leg === 'home').length], [24, 8]);
  assert.equal(seq(e.slice(20, 26), (x) => `${x.leg}${x.count}:${x.strike}/${x.of}@${x.at}`), 'out7:3/3@6 out8:1/3@7 out8:2/3@7 out8:3/3@7 home1:1/1@7 home2:1/1@6');   // the last group whole, then a new stroke on the same note
  assert.ok(e[0].first && e.at(-1).last); assert.ok(e.every((x) => x.counts === 8));
});

test('one stroke: still eight out and eight home, the turning note twice', () => {
  const e = L.round(bayati(), 1), t = e.filter((x) => x.at === 7);
  assert.equal(e.length, 16); assert.deepEqual(t.map((x) => [x.leg, x.count, x.midi]), [['out', 8, 62], ['home', 1, 62]]);
});

test('how many strokes: 5, 6 and 8 notes with 1, 2, 3, 4 and 8 strokes', () => {
  const n = (r) => K.map((k) => L.round(r, k).length);
  assert.deepEqual(n(L.openRoute(oud(43))), [10, 15, 20, 25, 45]);
  assert.deepEqual(n(L.openRoute(oud(41, 36))), [12, 18, 24, 30, 54]);
  assert.deepEqual(n(bayati()), [16, 24, 32, 40, 72]);
  assert.equal(L.rounds(bayati()).length, 112);                                                 // 1 to 4 one after the other
});

test('eight counts on open strings in his own order; a string may come again', () => {
  const o = oud(43), r = L.openEight(o, [5, 4, 3, 2, 1, 1, 2, 3]);
  assert.ok(r.ok); assert.equal(L.round(r, 3).length, 32); assert.equal(seq(r.home, (s) => s.string), '3 2 1 1 2 3 4 5');
  assert.match(L.openEight(o, [6, 4, 3, 2, 1, 1, 2, 3]).why, /no string 6/); assert.match(L.openEight(o, [5, null, null, null, null, null, null, null]).why, /1 of 8/);
});

test('his example: string 6 open to string 3 open, and back', () => {
  const by = [[6, 0], [5, 0], [5, 1], [5, 3], [4, 0], [4, 1], [4, 3], [3, 0]], o = oud(40, 38);
  const plain = L.eightFrom(o, 0), a = L.thirdOut(plain), b = L.eightPlaces(o, by.map(([string, finger]) => ({ string, finger })));
  for (const r of [a, b]) { assert.ok(r.ok, r.why); assert.deepEqual(r.out.map((s) => [s.string, s.finger]), by); }
  assert.equal(seq(a.out, (s) => s.midi), '38 40 42 43 45 47 48 50');                          // low ري to ري, "and then re"
  assert.equal(seq(L.round(b, 1), (e) => `${e.string}${e.finger}`), '60 50 51 53 40 41 43 30 30 43 41 40 53 51 50 60');
  assert.equal(seq(L.round(plain, 1), (e) => `${e.string}${e.finger}`), '60 50 51 52 40 41 42 30 30 42 41 40 52 51 50 60');   // the app's own fingers when nothing is chosen: the same notes
  assert.deepEqual(plain.out.map((s) => s.midi), b.out.map((s) => s.midi)); assert.equal(plain.maqam, undefined);              // a drill for the hands, not called a maqam
});

test('a start that does not fit this oud is closed and says why; nothing is moved', () => {
  const app = L.starts(STRINGS), open = app.filter((s) => s.ok);                                 // the app's first tuning: string 5 = صول 43
  assert.equal(app[0].ok, false); assert.match(app[0].why, /string 4 open sounds lower than string 5 finger 2/);
  assert.deepEqual([open[0].stop.string, open[0].stop.finger], [4, 0]);
  assert.ok(open.every((s) => L.eightFrom(STRINGS, s.index).ok));
  const late = app.at(-3); assert.equal(late.ok, false); assert.match(late.why, /Only 3 notes/);
  assert.equal(L.eightFrom(STRINGS, 0).out.length, 0); assert.equal(L.eightFrom(STRINGS, 99).ok, false); assert.equal(L.round(L.eightFrom(STRINGS, 0), 3).length, 0);
  assert.match(L.eightPlaces(oud(43), [[6, 0], [5, 0], [5, 1], [5, 3], [4, 0], [4, 1], [4, 3], [3, 0]].map(([string, finger]) => ({ string, finger }))).why, /no string 6/);
  assert.equal(L.eightPlaces(STRINGS, []).ok, false); assert.equal(L.scaleRoute(maqamat, NOTES, 'none').ok, false);
});

test('Bayati on ري starts on ري both ways: string 3 open going out, the high ري coming back', () => {
  const r = bayati(); assert.deepEqual([r.out[0].ar, r.out[0].string, r.out[0].finger], ['ري', 3, 0]); assert.deepEqual([r.home[0].ar, r.home[0].string, r.home[0].finger], ['ري', 1, 1]);
});
test('the fingers are the app\'s own; the shop teacher\'s finger 3 going out only when chosen, and the note never moves', () => {
  for (const [id] of TABLE) { const q = L.scaleRoute(maqamat, NOTES, id); for (const s of [...q.out, ...q.home]) assert.deepEqual([s.finger, s.unsure], [NOTES[s.key].finger, false], id); }
  const r = bayati(), t = L.thirdOut(r);
  assert.equal(seq(t.out.filter((s, i) => s.finger !== r.out[i].finger), (s) => `${s.key} ${s.finger} ${s.unsure}`), 'fa 3 true siB 3 true');
  assert.deepEqual(t.home, r.home); assert.deepEqual(t.out.map((s) => s.midi), r.out.map((s) => s.midi)); assert.equal(NOTES.fa.finger, 2); assert.equal(NOTES.siB.finger, 2);
});

test('never faster than the sound can show each stroke', () => { assert.equal(L.pulse(400), 60 / L.RISHA_LADDER.PACE_MAX); assert.equal(L.pulse(5), 2); });
test('every stroke comes at an even pace, the same in every round, with no wait at the turn', () => {
  const e = L.timed(L.rounds(L.openRoute(STRINGS)), 120);
  assert.ok(e.every((x, i) => Math.abs(x.t - i * 0.5) < 1e-9 && x.dur === 0.5));
});

function bench(events, opt) {
  let t = 10; const sent = [], heard = []; let live = null;
  const cut = () => { if (!live) return; for (const n of live.list) if (live.t0 + n.t <= t + 1e-9) heard.push(n.i); live = null; };
  const p = L.createPractice({ now: () => t, sound: { play(list, t0) { live = { list, t0 }; sent.push([list.length, t0]); }, stop: cut } });
  p.load(events, opt); return { p, sent, heard, go: (s) => { t += s; }, end: cut };
}
test('pause in the middle of a group: it goes on with the next stroke, none lost, none twice', () => {
  const e = L.rounds(bayati(), [3]), b = bench(e); b.p.setPace(120); b.p.play();
  b.go(0.12 + 0.5 * 4 + 0.1);                                                                    // five strokes have sounded: the second stroke of the second count
  assert.deepEqual([b.p.look().event.count, b.p.look().event.strike], [2, 2]);
  b.p.pause(); assert.equal(b.p.state.next, 5); b.go(30); assert.equal(b.p.look().i, 4);
  b.p.play(); b.go(0.2); assert.equal(b.p.look().event.strike, 3); b.go(100); assert.ok(b.p.look().ended); b.end();
  assert.deepEqual(b.heard, e.map((x) => x.i));
});
test('a new pace while it plays: every stroke once, in order', () => {
  const e = L.rounds(L.openRoute(STRINGS), [1, 2]), b = bench(e); b.p.setPace(100); b.p.play();
  for (const v of [140, 60, 160, 90]) { b.go(1.37); b.p.setPace(v); }
  b.go(200); b.p.look(); b.end(); assert.deepEqual(b.heard, e.map((x) => x.i));
});
test('a count-in before the first stroke, and a screen that waits for the sound to be heard', () => {
  let t = 5; const p = L.createPractice({ now: () => t, lead: () => 3, sound: { play() {}, stop() {} } }); p.setPace(60); p.load(L.round(bayati(), 3)); p.play();
  assert.equal(p.state.t0, 8); t = 7.99; assert.equal(p.look().i, -1); t = 8.05; assert.equal(p.look().i, 0); assert.equal(p.look(0.1).i, -1);
});
test('staying on one round: it starts again without a gap', () => {
  const e = L.rounds(L.openRoute(STRINGS), [2]), b = bench(e, { loop: true }); b.p.setPace(60); b.p.play();
  b.go(0.12 + 18 + 0.1); const l = b.p.look(); assert.equal(l.pass, 1); assert.ok(l.event.first); assert.equal(l.playing, true);
});

test('the round ends: three ticks at the same pace, then the first note again; Stop and a new pace keep the order (order 261)', () => {
  assert.equal(L.RISHA_LADDER.REST, 3);
  const one = L.withRest(L.round(L.openRoute(STRINGS), 2)), n = one.length - 3, b = bench(one, { loop: true });
  assert.deepEqual(one.slice(n).map((e) => e.rest), [1, 2, 3]); assert.ok(one[n - 1].last); assert.equal(L.withRest(one.slice(0, n), 0).length, n);
  b.p.setPace(60); b.p.play(); b.go(0.12 + n - 0.5); assert.ok(b.p.look().event.last);
  for (const k of [1, 2, 3]) { b.go(1); assert.equal(b.p.look().event.rest, k); assert.equal(b.p.look().pass, 0); }
  b.p.setPace(120); b.go(0.6); assert.ok(b.p.look().event.first, 'the first stroke comes one beat after the third tick'); assert.equal(b.p.look().pass, 1);
});

test('the app\'s own exercises are as they were', () => {
  assert.deepEqual(warmups.versions.find((v) => v.id === 'open-strings').lines, [['do', 'do', 'sol', 'sol'], ['re', 're', 'laL', 'laL'], ['laL', 're', 'sol', 'do']]);
  assert.deepEqual(maqamat.versions.map((v) => v.lines.flat().length), Array(9).fill(16));
});
