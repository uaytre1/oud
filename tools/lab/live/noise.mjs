// The noise bench: his own plucks, one after the other as in a Slowly lesson, under a noise at five loudness steps, through the stock
// detector (js/detector-worklet.js, never changed) and the app's own Listener. Everything is made in memory; sounds are private
// (paths come in from outside). noises() reads the cut noises, scene() makes one stretch of playing, judge() counts like a lesson.
import fs from 'node:fs';
import { loadPlucks, attack, room, play, rng, rms, db, SR } from './plucks.mjs';

export const OUD = -54;               // dBFS: the middle loudness of a pluck in his 54 lesson takes (rms of the first 0.3 s, 100-5000 Hz)
export const STEPS = [-12, -6, 0, 6, 12];   // the noise against that: 0 = as loud as the oud
const BANK = 6;                       // his single plucks of 28 November are 6 dB louder than that

// what is asked and played: rep = which repetitions of the pluck zip
export function bank(zip, reps) {
  return loadPlucks(zip).filter((p) => p.kind === 'note' && reps.includes(p.rep)).map((p) => ({ x: p.x, at: attack(p.x), kind: p.kind, string: p.string, finger: p.finger, rep: p.rep, course: p.string, target: p.target, midi: p.midi, file: p.file }));
}
// active level -20 dBFS; the file's first and last 30 ms are fades, laid over each other here so that it goes round without a gap
export function noise(dir, name) { const b = fs.readFileSync(`${dir}/${name}.f32`), x = new Float32Array(b.buffer, b.byteOffset, b.length >> 2), F = 1440, y = x.slice(0, x.length - F); for (let i = 0; i < F; i++) y[i] += x[x.length - F + i]; return y; }
// the plucks in a mixed order (never the same or a neighbouring pitch twice running), one every `gap` s, over his room and the noise
export function scene(P, N, step, { gap = 1.5, seed = 1, gain = -BANK, all = null } = {}) {
  const rnd = rng(seed), left = [...P], ev = []; let last = -99;
  while (left.length) { let k = Math.floor(rnd() * left.length); for (let j = 0; j < 40 && Math.abs(left[k].target - last) < 1.1; j++) k = Math.floor(rnd() * left.length); const p = left.splice(k, 1)[0]; last = p.target; ev.push({ t: 1 + ev.length * gap + .2 * (rnd() - .5), x: p.x, at: p.at, gain, course: p.course, target: p.target, midi: p.midi, file: p.file }); }
  const secs = 1 + ev.length * gap + .6, bed = room(all || P, secs, seed + 5), y = play(ev, bed.map((v) => v * 10 ** (-BANK / 20)));
  let o = 0; if (N) { const g = 10 ** ((OUD + step + 20) / 20); o = Math.floor(rnd() * N.length); for (let i = 0; i < y.length; i++) y[i] += g * N[(i + o) % N.length]; }
  return { x: y, ev, secs, o };   // o = the sample of the noise at the start
}
export function alone(N, step, secs, seed = 1, roomOf = null) {   // the noise with nobody playing
  const n = Math.round(secs * SR), y = roomOf ? room(roomOf, secs, seed + 5).map((v) => v * 10 ** (-BANK / 20)) : new Float32Array(n), g = 10 ** ((OUD + step + 20) / 20), o = Math.floor(rng(seed)() * N.length);
  for (let i = 0; i < n; i++) y[i] += g * N[(i + o) % N.length];
  return y;
}
// the lesson's own test of a pitch without a scale: within half a step of the asked note, or the same note in another octave
export function same(midi, want) { const d = Math.abs(midi - want); return d < .5 || Math.abs(d - 12) < .5 || Math.abs(d - 24) < .5; }
// what a Slowly lesson makes of the rows (listen.mjs): per pluck right / wrong / unclear / nothing; between plucks: sounds that would tick or blame
export function judge(rows, ev, { shift = 0, from = -.06, to = .5 } = {}) {
  const takes = (r) => r.kind === 'note' || r.kind === 'slide' || (r.kind === 'weak' && r.plucked !== false);
  const out = { n: ev.length, right: 0, wrong: 0, unclear: 0, nothing: 0, tick: 0, blame: 0, late: [], per: [] };
  ev.forEach((e, i) => {
    const want = e.target + shift, w = rows.filter((r) => r.t >= e.t + from && r.t < e.t + to), ok = w.find((r) => takes(r) && r.kind !== 'slide' && same(r.midi, want)), bad = w.find((r) => r.kind === 'note' && !same(r.midi, want) && !(ok && ok.t - r.t < .2 && ok.t >= r.t) && !(ok && r.t > ok.t));
    const k = ok ? (bad ? 'wrong' : 'right') : bad ? 'wrong' : w.length ? 'unclear' : 'nothing'; out[k]++; out.per.push(k[0]);
    if (ok && !bad) out.late.push(ok.at - e.t);
    const nx = ev[i + 1], end = nx ? nx.t + from : e.t + 1.4;
    for (const r of rows) if (r.t >= e.t + to && r.t < end && takes(r) && r.kind !== 'slide') { if (nx && same(r.midi, nx.target)) out.tick++; else if (r.kind === 'note' && !same(r.midi, e.target)) out.blame++; }
  });
  return out;
}
export { SR, db, rms, rng };
