import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeFrame, frameSize, StringTracker, setTunerRef, beatClash, TUNE_HALF_CHECK, TUNE_PAIR_BEAT, SURE_STRING, lookAlikes, TUNE_THIRD_CHECK, OLD_WORD, LOW5_ASK, lowFifth, TUNE_NEW, OudMemory, soundMap, newPick, newSound, anew } from '../../../js/tuner.js';
import { STRINGS } from '../../../js/notes.js';

const SR = 44100;
const ARABIC6 = STRINGS.slice(0, 6);

function synthPluck({ f1, f2 = null, dur = 1.2, amps = [1, 0.7, 0.45, 0.3, 0.2], sr = SR, phi = 0.8, amp2 = 0.85 }) {
  const lead = Math.round(0.25 * sr), n = lead + Math.round(dur * sr), x = new Float32Array(n);
  for (let i = lead; i < n; i++) {
    const t = (i - lead) / sr, env = Math.min(1, t / 0.008) * Math.exp(-t / 0.85);
    let v = 0;
    for (let h = 0; h < amps.length; h++) {
      v += amps[h] * Math.sin(2 * Math.PI * (h + 1) * f1 * t);
      if (f2) v += amp2 * amps[h] * Math.sin(2 * Math.PI * (h + 1) * f2 * t + (h + 1) * phi);
    }
    x[i] = 0.25 * env * v;
  }
  return x;
}

function runTracker(x, { strings = ARABIC6, ref = 440, lock = null } = {}) {
  setTunerRef(ref);
  const tr = new StringTracker(strings), fsz = frameSize(SR), hop = Math.round(SR * 0.02);
  if (lock) tr.lock(lock);
  const views = [];
  for (let i = fsz; i <= x.length; i += hop) {
    const t = i / SR;
    const fr = analyzeFrame(x.subarray(i - fsz, i), SR);
    tr.push(fr, t);
    tr.tick(t);
    views.push({ t, ...tr.view });
  }
  setTunerRef(440);
  return views;
}

test('TUNE_HALF_CHECK: rejects fake half-frequency F2 on a flat String 2 (F3 174.6 Hz)', () => {
  assert.equal(TUNE_HALF_CHECK, true);
  // Real F3 = 174.61 Hz (String 2 G3 tuned 200 cents low, as on A=392 Hz ouds)
  const x = synthPluck({ f1: 174.61, amps: [1.0, 0.8, 0.4, 0.2] });
  const views = runTracker(x, { ref: 440 });
  const settled = views.filter((v) => v.string && v.settled != null);
  assert.ok(settled.length > 0, 'should settle on a string');
  const last = settled[settled.length - 1];
  assert.equal(last.string.n, 2, `expected String 2 (sol, -200c), got String ${last.string.n} (${last.settled}c)`);
  assert.ok(Math.abs(last.settled + 200) < 8, `expected ~-200c, got ${last.settled}`);
  assert.equal(last.inTune, false);
});

test('TUNE_HALF_CHECK: keeps real bass-cut low String 6 (F2 87.31 Hz) via 3rd & 5th odd partials', () => {
  // Phone mic cuts fundamental 1f by -24 dB, leaving strong 2f, 3f, 4f, 5f so YIN locks onto 2f = 174.6 Hz
  const x = synthPluck({ f1: 87.31, amps: [0.06, 1.0, 0.55, 0.45, 0.35] });
  const views = runTracker(x, { ref: 440 });
  const settled = views.filter((v) => v.string && v.settled != null);
  assert.ok(settled.length > 0, 'should settle on bass-cut low F2');
  const last = settled[settled.length - 1];
  assert.equal(last.string.n, 6, `expected String 6 (fa F2), got String ${last.string.n}`);
  assert.ok(Math.abs(last.settled) < 4, `expected near 0c, got ${last.settled}`);
  assert.equal(last.inTune, true);
});

test('TUNE_PAIR_BEAT: catches 15-28c clashing double courses even when average pitch is 0c', () => {
  assert.equal(TUNE_PAIR_BEAT, true);
  for (const [n, f0, dc, dur] of [[1, 261.63, 24, 1.15], [2, 196.0, 20, 1.15], [3, 146.83, 18, 2.1]]) {
    const f1 = f0 * 2 ** (-dc / 2400), f2 = f0 * 2 ** (dc / 2400);
    const x = synthPluck({ f1, f2, dur });   // BEAT_REPEAT: the same gap twice, so a slow beat needs a longer ring
    const views = runTracker(x, { ref: 440 });
    const end = views[views.length - 1];
    assert.equal(end.string?.n, n, `expected string ${n}`);
    assert.ok(end.clash, `expected pair clash detected on string ${n} (${dc}c apart)`);
    assert.ok(Math.abs(end.clash.cents - dc) <= 8, `expected ~${dc}c clash, got ${end.clash.cents}c`);
  }
});

test('TUNE_PAIR_BEAT: zero false clash on clean single strings and in-tune pairs (0-4c), and never on String 6', () => {
  for (const [n, f0] of [[1, 261.63], [2, 196.0], [3, 146.83], [4, 110.0], [5, 98.0]]) {
    for (const dc of [0, 3]) {
      const f1 = f0 * 2 ** (-dc / 2400), f2 = dc ? f0 * 2 ** (dc / 2400) : null;
      const x = synthPluck({ f1, f2, dur: 1.1 });
      const views = runTracker(x, { ref: 440 });
      const anyClash = views.some((v) => v.clash);
      assert.equal(anyClash, false, `false clash on string ${n} at ${dc}c`);
      const last = views.filter((v) => v.settled != null).pop();
      assert.equal(last?.inTune, true, `expected string ${n} at ${dc}c to be inTune`);
    }
  }
  // Single String 6 never flags pair clash even if beating artificially
  const x6 = synthPluck({ f1: 87.31 * 2 ** (-10 / 1200), f2: 87.31 * 2 ** (10 / 1200), dur: 1.2 });
  const v6 = runTracker(x6, { ref: 440, lock: 6 });
  assert.equal(v6.some((v) => v.clash), false, 'String 6 is single and must never report pair clash');
  assert.equal(beatClash([], [], 0), null);
});

test('TUNE_PAIR_BEAT: rapid repeated plucks of a tuned string (0.35 s apart) never mimic a pair clash', () => {
  const sr = SR, total = Math.round(2.4 * sr), x = new Float32Array(total);
  for (const t0 of [0.3, 0.65, 1.0, 1.35, 1.7]) {
    const i0 = Math.round(t0 * sr), len = Math.round(0.6 * sr);
    for (let k = 0; k < len && i0 + k < total; k++) {
      const t = k / sr, env = Math.min(1, t / 0.008) * Math.exp(-t / 0.45);
      x[i0 + k] += 0.2 * env * (Math.sin(2 * Math.PI * 146.83 * t) + 0.7 * Math.sin(2 * Math.PI * 293.66 * t) + 0.4 * Math.sin(2 * Math.PI * 440.49 * t));
    }
  }
  const views = runTracker(x, { ref: 440 });
  assert.equal(views.some((v) => v.clash), false, 'repeated tuned plucks must never trigger pair clash');
  assert.ok(views.some((v) => v.string?.n === 3 && v.inTune), 'repeated tuned D3 plucks should settle in tune');
});

test('A = 392 Hz reference pitch tracks whole-tone-low Arabic tuning (Bb3-F3-C3-G2) as Strings 1-4 in tune', () => {
  for (const [n, f] of [[1, 233.08], [2, 174.61], [3, 130.81], [4, 98.0]]) {
    const x = synthPluck({ f1: f, dur: 0.9 });
    const views = runTracker(x, { ref: 392 });
    const last = views.filter((v) => v.string && v.settled != null).pop();
    assert.equal(last?.string.n, n, `at A=392, ${f} Hz should track String ${n}, got ${last?.string.n}`);
    assert.ok(Math.abs(last.settled) <= 3, `expected <=3c at A=392, got ${last.settled}`);
    assert.equal(last.inTune, true);
  }
});

test('TUNE_PAIR_BEAT: plucking the mismatched pair again does not show "in tune" between the two warnings', () => {
  let seen = 0;
  for (const [n, f0] of [[1, 261.63], [2, 196.0]]) {
    const one = synthPluck({ f1: f0 * 2 ** (-12 / 1200), f2: f0 * 2 ** (13 / 1200), dur: 2.4 });
    const first = runTracker(one).find((v) => v.clash);
    assert.ok(first, `string ${n}: warned`);
    const again = Math.round((first.t + 0.15) * SR), x = new Float32Array(again + one.length), lead = Math.round(0.25 * SR);
    x.set(one.subarray(0, again)); for (let i = lead; i < one.length; i++) x[again + i - lead] += one[i];
    const between = runTracker(x).filter((v) => v.t > first.t && v.t < first.t + 1.1 && v.string?.n === n);
    seen += between.length;
    assert.ok(between.every((v) => v.clash), `string ${n}: the warning went away ${(between.find((v) => !v.clash)?.t - first.t).toFixed(2)} s after it came`);
  }
  assert.ok(seen > 60);
});

// SURE_STRING (23 December 2026): a string too high must never be told "Tighten"
const DODO = [60, 55, 50, 45, 41, 36].map((midi, k) => ({ n: k + 1, midi }));
const joined = (...xs) => { const z = new Float32Array(xs.reduce((a, x) => a + x.length, 0)); let o = 0; for (const x of xs) { z.set(x, o); o += x.length; } return z; };
const hzOf = (m) => 440 * 2 ** ((m - 69) / 12);

test('SURE_STRING: which strings below would sound the same by being too high', () => {
  assert.equal(SURE_STRING, true);
  const ns = (S, n, c, ticked) => lookAlikes(S, S.find((s) => s.n === n), c, ticked).map((s) => s.n);
  assert.deepEqual(ns(ARABIC6, 4, -70), [5], 'لا 70 low is صول 130 high');
  assert.deepEqual(ns(ARABIC6, 5, -40), [6], 'صول 40 low is فا 160 high');
  assert.deepEqual(ns(ARABIC6, 4, -70, (n) => n === 5), [], 'string 5 has its tick: no question');
  assert.deepEqual(lookAlikes(ARABIC6, ARABIC6.find((s) => s.n === 3), -40, undefined, 61.6).map((s) => s.n), [1], 'heard at 61.6, named string 3 by the octave below: it may be string 1, 160 high');
  assert.deepEqual(ns(ARABIC6, 2, -250), [3]);
  assert.deepEqual(ns(ARABIC6, 2, -100), [], 'string 3 would be 400 too high: no question');
  assert.deepEqual(ns(DODO, 4, -150), [5]);
  assert.deepEqual(ns(DODO, 4, -40), []);
  assert.deepEqual(ns(ARABIC6, 4, 30), [], '"Loosen" needs no question');
  assert.deepEqual(ns(ARABIC6, 6, -90), [], 'nothing lies below the lowest string');
});

test('SURE_STRING: it asks only about a string that settled in this very pluck, not about a fading sound under a new name', () => {
  const tr = new StringTracker(ARABIC6), by = (n) => ARABIC6.find((s) => s.n === n); tr.onsetT = 5;
  tr.cur = by(5); tr.first = null; assert.equal(tr.view.late, true, 'nothing settled yet');
  tr.first = { at: 5, n: 2 }; assert.equal(tr.view.late, true, 'the pluck was string 2'); tr.first = { at: 5, n: 5 }; assert.equal(tr.view.late, false);
});

test('SURE_STRING: a tapped string a whole step too high: told once it may be string 4, believed at the second pluck', () => {
  const one = synthPluck({ f1: hzOf(45), dur: 1.4 }), views = runTracker(joined(one, one), { lock: 5 }), cut = one.length / SR;
  const first = views.filter((v) => v.t < cut - 0.05), second = views.filter((v) => v.t > cut + 0.7);
  assert.ok(first.some((v) => v.mode === 'far' && v.other && v.other.n === 4), 'the first pluck: That was string 4');
  const last = second[second.length - 1];
  assert.equal(last.string && last.string.n, 5);
  assert.ok(Math.abs(last.settled - 200) < 6, `200 cents too high, got ${last.settled}`);
});

test('SURE_STRING: his answer holds near the pitch he answered about, and ends when he goes on to another string', () => {
  setTunerRef(440);
  const x = joined(synthPluck({ f1: hzOf(44.3), dur: 1.2 }), synthPluck({ f1: hzOf(50), dur: 1.2 })), tr = new StringTracker(ARABIC6), fsz = frameSize(SR), cut = 1.45;
  let told = false, mid = null, end = null;
  for (let i = fsz; i <= x.length; i += Math.round(SR * 0.02)) {
    const t = i / SR; tr.push(analyzeFrame(x.subarray(i - fsz, i), SR), t); tr.tick(t);
    if (!told && t > 0.6) { assert.equal(tr.view.string.n, 4, 'Auto takes it for string 4'); tr.believe(5, 44.3); told = true; }
    if (t < cut) mid = { n: tr.view.string && tr.view.string.n, c: tr.view.settled }; end = tr.view;
  }
  assert.equal(mid.n, 5); assert.ok(Math.abs(mid.c - 130) < 6, `130 too high, got ${mid.c}`);
  assert.equal(end.string && end.string.n, 3); assert.equal(end.locked, null, 'Auto again');
});

test('TUNE_THIRD_CHECK: string 6 tapped, string 1 or 2 plucked (19 half steps higher): never string 6, never in tune', () => {
  assert.equal(TUNE_THIRD_CHECK, true);
  for (const [strings, m, n] of [[ARABIC6, 60, 1], [DODO, 55, 2]]) {
    const views = runTracker(synthPluck({ f1: hzOf(m) }), { strings, lock: 6 });
    assert.equal(views.filter((v) => v.inTune).length, 0);
    assert.ok(views.some((v) => v.mode === 'far' && v.other && v.other.n === n), `That was string ${n}`);
  }
  // the real string 6 with its third partial the loudest is still string 6
  const real = runTracker(synthPluck({ f1: hzOf(41), amps: [0.1, 0.5, 1, 0.45, 0.2] }), { lock: 6 }).filter((v) => v.settled != null);
  assert.ok(real.length > 10 && Math.abs(real[real.length - 1].settled) < 4);
});

// RING_UNDER (23 December 2026): while string 2 fades, string 5 hums an octave below it. The hum is no new string; a new pick is.
test('a fading string stays that string: the hum an octave below is not a new one, a new pick is', () => {
  const t = new StringTracker([{ n: 2, midi: 55 }, { n: 5, midi: 43 }]), hz = 440 * 2 ** ((55 - 69) / 12); let at = 0;
  const go = (frames, db0, cands) => { for (let i = 0; i < frames; i++) { t.push({ db: db0 - i * 0.05, clarity: 0.95, cands }, at); t.tick(at); at += 1 / 60; } };
  const up = [{ f: hz, d: 0.03, k: 1, l1: -40, l2: -45 }, { f: hz / 2, d: 0.03, k: 2, oddDb: -25, l1: -65, l2: -40 }], low = [{ f: hz / 2, d: 0.12, k: 1, l1: -45, l2: -40 }];
  go(30, -80, []); go(30, -35, up); assert.equal(t.view.string.n, 2);
  go(40, -44, low); assert.equal(t.cur.n, 2);
  go(20, -70, []); go(20, -30, low); assert.equal(t.view.string.n, 5);
});

// OLD_WORD (24 December 2026): string 3 was 60 cents low, then it is turned 150 too high; the attack of that pluck slides and is taken for a voice
const slidePluck = (m, fall, dur = 1.6) => {
  const lead = Math.round(0.25 * SR), x = new Float32Array(lead + Math.round(dur * SR)); let ph = 0;
  for (let i = lead; i < x.length; i++) {
    const t = (i - lead) / SR; ph += 2 * Math.PI * hzOf(m + fall / 100 * Math.exp(-t / 0.03)) / SR;
    const env = Math.min(1, t / 0.008) * Math.exp(-t / 0.85); for (const [h, a] of [[1, 1], [2, 0.7], [3, 0.45], [4, 0.3]]) x[i] += 0.25 * env * a * Math.sin(h * ph);
  }
  return x;
};
test('OLD_WORD: a string turned from too low to too high does not keep the verdict of the pluck before', () => {
  assert.equal(OLD_WORD, true);
  const low = synthPluck({ f1: hzOf(49.4), dur: 1.6 }), cut = low.length / SR + 0.25;
  const views = runTracker(joined(low, slidePluck(51.5, 90))), before = views.filter((v) => v.t < cut - 0.1).pop();
  assert.ok(Math.abs(before.settled + 60) < 4 && !before.stale, 'first 60 low, and that stands while it rings');
  const after = views.filter((v) => v.t > cut + 0.25);
  assert.ok(after.every((v) => v.settled == null), 'the test sound is one the tracker does not read (else it proves nothing)');
  assert.ok(after.some((v) => v.prev != null && v.prev < -50), 'the old reading is still there');
  assert.ok(after.every((v) => v.prev == null || v.stale), 'but it is marked as old, so the screen gives no command from it');
});
test('OLD_WORD: the same string plucked again at the same pitch, or only a knock, takes nothing away', () => {
  const one = synthPluck({ f1: hzOf(49.4), dur: 1.4 }), knock = new Float32Array(Math.round(0.8 * SR)); let r = 7;
  for (let i = Math.round(0.2 * SR); i < knock.length; i++) { r = (r * 16807) % 2147483647; knock[i] = 0.3 * Math.exp(-(i / SR - 0.2) / 0.03) * (r / 1073741823.5 - 1); }
  const views = runTracker(joined(one, one, knock));
  assert.equal(views.filter((v) => v.stale).length, 0);
  assert.ok(views[views.length - 1].prev < -50 || views[views.length - 1].settled < -50, 'the last reading stands');
});

test('LOW5_ASK: a low string 5 on a 5-string oud is asked about, never told to tighten on a guess', () => {
  assert.equal(LOW5_ASK, true);
  assert.equal(lowFifth(43), null);      // it is صول
  assert.equal(lowFifth(42.6), null);    // صول, a little low: the normal word
  assert.equal(lowFifth(42), 1);         // half way: ask
  assert.equal(lowFifth(41), 1);         // فا
  assert.equal(lowFifth(40), 2);         // مي
  assert.equal(lowFifth(38), 3);         // ري
  assert.equal(lowFifth(30), null);
  assert.equal(lowFifth(null), null);
});

test('LOW5_ASK: a reading against another goal is not shown after the tuning was changed', () => {
  const five = ARABIC6.slice(0, 5), tr = new StringTracker(five);
  tr.cur = tr.strings.find((s) => s.n === 5); tr.lastSet = { n: 5, midi: 43, v: -200, t: 1 };
  assert.equal(tr.view.prev, -200);
  tr.cur = { ...tr.cur, midi: 41 };
  assert.equal(tr.view.prev, null);
});

// ---- TUNE_NEW.PLUCK (24 December 2026): one pluck counts for one string only. Where the fault of the old way is shown too, the test proves something.
/** Sounds put together: { at, f, amps, g, tau, rise, click }. click = the risha: 4 ms of hiss. */
function mix(sec, parts, sr = SR) {
  const x = new Float32Array(Math.round(sec * sr)); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
  for (let i = 0; i < x.length; i++) x[i] = rnd() * 4e-5;
  for (const { at, f, amps = [1, 0.7, 0.45, 0.3, 0.2], g = 0.2, tau = 0.8, rise = 0.006, click = true } of parts) {
    for (let i = Math.round(at * sr); i < x.length; i++) {
      const t = i / sr - at, e = g * Math.min(1, t / rise) * Math.exp(-t / tau); if (t > 0.1 && e < 1e-6) break;
      let v = 0; for (let h = 0; h < amps.length; h++) v += amps[h] * Math.sin(2 * Math.PI * (h + 1) * f * t + h);
      x[i] += e * v + (click && t < 0.004 ? g * 0.5 * rnd() : 0);
    }
  }
  return x;
}
/** The screen's own loop, 60 frames a second: the low-passed sound for the pitch and the map, the level above 2 kHz for the click. */
function listen(x, { strings = ARABIC6, on = true, lock = null, act = null } = {}) {
  const biq = (y, low, f) => { const w = 2 * Math.PI * f / SR, c = Math.cos(w), al = Math.sin(w) / 2, a0 = 1 + al, b0 = low ? (1 - c) / 2 : (1 + c) / 2, b1 = low ? 1 - c : -(1 + c), z = new Float32Array(y.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < y.length; i++) { const v = (b0 * (y[i] + x2) + b1 * x1 + 2 * c * y1 - (1 - al) * y2) / a0; x2 = x1; x1 = y[i]; y2 = y1; y1 = v; z[i] = v; } return z; };
  const lo = biq(biq(biq(x, false, 45), true, 1000), true, 1000), hi = biq(biq(x, false, 2000), false, 2000);
  const was = { ...TUNE_NEW }; TUNE_NEW.PLUCK = TUNE_NEW.WHOLE = on;
  try {
    const tr = new StringTracker(strings), out = [], N = 8192; if (lock) tr.lock(lock);
    for (let k = 1; k / 60 < x.length / SR; k++) {
      const t = k / 60, e = Math.floor(t * SR), buf = new Float32Array(N); for (let i = Math.max(0, N - e); i < N; i++) buf[i] = lo[e - N + i];
      const fr = analyzeFrame(buf, SR);
      if (on) { fr.map = soundMap(buf, SR); let s = 0; for (let i = Math.max(0, e - 1024); i < e; i++) s += hi[i] * hi[i]; fr.hf = 10 * Math.log10(s / 1024 + 1e-14); }
      if (act) act(tr, t);
      tr.push(fr, t); tr.tick(t);
      const v = tr.view; out.push({ t, n: v.mode === 'live' && v.string ? v.string.n : 0, mode: v.mode, other: v.other ? v.other.n : 0, credit: v.credit, settled: v.settled, onset: tr.onsetT });
    }
    return out;
  } finally { Object.assign(TUNE_NEW, was); }
}
const names = (V, from = 0, to = 99) => [...new Set(V.filter((v) => v.t >= from && v.t < to && v.n).map((v) => v.n))].sort().join('');

test('TUNE_NEW.PLUCK: high sol with the string an octave below ringing along never names or credits string 5', () => {
  const x = mix(2.4, [{ at: 0.5, f: hzOf(55), g: 0.2, tau: 0.28 }, { at: 0.52, f: hzOf(43), g: 0.03, tau: 1.6, rise: 0.12, click: false }]);
  assert.match(names(listen(x, { on: false })), /5/, 'the fault must show with the switch off, or this test proves nothing');
  const V = listen(x); assert.equal(names(V), '2'); assert.ok(V.some((v) => v.n === 2 && v.credit && v.settled != null));
});

test('TUNE_NEW.PLUCK: do and sol ringing together on a do-do oud never read as the low do (string 6)', () => {
  const x = mix(3.2, [{ at: 0.4, f: hzOf(55), g: 0.16, tau: 1.6 }, { at: 1.4, f: hzOf(60), g: 0.16, tau: 1.2 }]);
  assert.match(names(listen(x, { strings: DODO, on: false }), 1.4), /6/, 'the fault must show with the switch off');
  const V = listen(x, { strings: DODO }); assert.equal(names(V, 0, 1.4), '2'); assert.equal(names(V, 1.65), '1');
  assert.ok(V.every((v) => v.mode !== 'far'), 'the plucked string is known: never "not an open string"');
});

test('TUNE_NEW.PLUCK: the first name of a pluck is the right one, and it comes within 0.25 s', () => {
  for (const [n, m] of [[1, 60], [2, 55], [3, 50], [4, 45], [5, 43], [6, 41]]) {
    const V = listen(mix(1.4, [{ at: 0.5, f: hzOf(m) }])), first = V.find((v) => v.n);
    assert.equal(names(V), String(n)); assert.equal(first.n, n); assert.ok(first.t - 0.5 <= 0.25, `string ${n} named after ${(first.t - 0.5).toFixed(2)} s`);
  }
});

test('TUNE_NEW.PLUCK: a pair that swells by itself is one pluck, a second pluck is two', () => {
  const pair = (at, g = 0.12) => [{ at, f: hzOf(50) * 2 ** (-8 / 1200), g, tau: 1.2, amps: [1, 0.4, 0.2] }, { at: at + 0.002, f: hzOf(50) * 2 ** (8 / 1200), g: g * 0.95, tau: 1.2, amps: [1, 0.4, 0.2], click: false }];
  const picks = (V) => new Set(V.filter((v) => v.n === 3 && v.credit).map((v) => v.onset.toFixed(2))).size;
  assert.equal(picks(listen(mix(3, pair(0.5)))), 1); assert.equal(picks(listen(mix(4, [...pair(0.5), ...pair(2.2)]))), 2);
});

test('TUNE_NEW.PLUCK: locked on one string, the string before it may ring on without a word; a wrong pluck is named', () => {
  const ring = { at: 0.4, f: hzOf(41), g: 0.2, tau: 1.6 };
  const V = listen(mix(4, [ring, { at: 2.2, f: hzOf(45), g: 0.2, tau: 0.8 }]), { lock: 6, act: (tr, t) => { if (Math.abs(t - 1.2) < 0.005) tr.lock(5); } });
  assert.equal(names(V, 0, 1.2), '6'); assert.ok(V.filter((v) => v.t > 1.25 && v.t < 2.2).every((v) => v.mode === 'wait'), 'the old string must not be called a wrong string');
  assert.ok(V.some((v) => v.t > 2.2 && v.mode === 'far' && v.other === 4)); assert.equal(names(V, 1.25), '');
});

test('TUNE_NEW.PLUCK: scrape first, string 0.15 s later (a slow, short pluck): the string has the name, not the scrape', () => {
  const x = mix(2, [{ at: 0.5, f: hzOf(45), g: 0.006, tau: 0.3 }, { at: 0.62, f: hzOf(50), g: 0.2, tau: 0.4 }]);
  assert.equal(names(listen(x), 0.85), '3');
});

test('TUNE_NEW.PLUCK: the same string plucked again while it rings is the same string, a new one is new', () => {
  assert.equal(names(listen(mix(3, [{ at: 0.5, f: hzOf(45), tau: 1.5 }, { at: 1.3, f: hzOf(45.1), g: 0.25, tau: 0.8 }]))), '4');
  assert.equal(names(listen(mix(3, [{ at: 0.5, f: hzOf(45), tau: 1.5 }, { at: 1.3, f: hzOf(50), g: 0.35, tau: 0.8 }])), 1.6), '3');
});

test('TUNE_NEW.PLUCK: the tone the app plays itself is never read, the next pluck is', () => {
  const x = mix(5, [{ at: 1, f: hzOf(43), g: 0.2, tau: 1.4 }, { at: 3.6, f: hzOf(43), g: 0.2, tau: 0.8 }]);
  const V = listen(x, { act: (tr, t) => { if (t > 0.98 && t < 3) { const p = tr.push; tr.push = () => { tr.push = p; tr.rest(t); }; } } });
  assert.equal(names(V, 0, 3.6), ''); assert.equal(names(V, 3.6), '5');
});

test('TUNE_NEW.PLUCK: a string plucked again, softer than it still rings, under two others is new; ringing alone is not', () => {
  const near = 1.003, ring = [{ at: 0.3, f: hzOf(50), g: 0.1, tau: 1.5 }, { at: 0.35, f: hzOf(43), g: 0.1, tau: 1.5 }], old = { at: 0.4, f: hzOf(45), g: 0.12, tau: 1.2 }, x0 = mix(1.6, [...ring, old]);
  /* the risha stops the string: its old sound ends where the new one starts */
  const cut = mix(1.6, ring), e = Math.round(near * SR), again = Float32Array.from(x0, (v, i) => (i < e ? v : cut[i])), add = mix(1.6, [{ at: near, f: hzOf(45), g: 0.05, tau: 0.8 }]); for (let i = e; i < again.length; i++) again[i] += add[i];
  const look = (x) => { const k = Math.round((near + 0.16) * SR), N = newSound(x.subarray(Math.max(0, k - 32768), k), SR, 0.14, 0.5); return { N, P: newPick(N.rest, N.was, 0, 0.1) }; };
  const a = look(again); assert.ok(Math.abs(a.P.m - 45) < 0.4, `heard ${a.P.m.toFixed(1)}`); assert.ok(anew(a.N, 45) > -2, `new on its partials: ${anew(a.N, 45).toFixed(1)} dB`);
  const b = look(x0); for (const m of [43, 45, 50]) assert.ok(anew(b.N, m) < -6, `${m} only rings: ${anew(b.N, m).toFixed(1)} dB`);
});

test('newPick: the string plucked under another one that rings as loud', () => {
  for (const [ring, pluck] of [[55, 60], [60, 55], [45, 50], [43, 41], [41, 45], [50, 43]]) {
    const x = mix(1.6, [{ at: 0.2, f: hzOf(ring), g: 0.2, tau: 1.5 }, { at: 1, f: hzOf(pluck), g: 0.2, tau: 0.8 }]);
    const at = (t) => { const e = Math.round(t * SR); return soundMap(x.subarray(e - 8192, e), SR); };
    const r = newPick(at(1.17), at(0.9)); assert.ok(Math.abs(r.m - pluck) < 0.3, `${pluck} under ${ring}: heard ${r.m.toFixed(1)}`);
  }
});

test('TUNE_NEW.PLUCK: a thick string that starts on its third partial (or its second) ends under its own name', () => {
  for (const [strings, m, n, h] of [[DODO, 36, 6, 3], [DODO, 41, 5, 2], [ARABIC6, 41, 6, 3]]) {
    /* the first 0.15 s the high partial is far louder than all the rest, then the string sounds as usual */
    const x = mix(2, [{ at: 0.5, f: hzOf(m) * h, g: 0.25, tau: 0.05, amps: [1, 0.3] }, { at: 0.5, f: hzOf(m), g: 0.2, tau: 0.9, rise: 0.15 }]);
    const V = listen(x, { strings }), late = V.filter((v) => v.t > 1 && v.n); assert.ok(late.length > 10, `string ${n} is named`); assert.ok(late.every((v) => v.n === n), `string ${n}: named ${names(V, 1)}`);
  }
});

// TUNE_NEW.WHOLE (24 December 2026): which string it was, from every pluck so far
/** The memory alone: [string, cents off] one after another -> the names it gives. */
const story = (S, seq, tells = {}) => { const M = new OudMemory(S), got = []; seq.forEach(([n, c], i) => { const m = S.find((s) => s.n === n).midi + c / 100, w = M.weigh(m); M.start(m, 0, w.n); if (tells[i]) M.tell(tells[i]); M.settle(m); got.push({ n: w.n, m: M }); }); return { got: got.map((g) => g.n), M }; };

test('TUNE_NEW.WHOLE: an oud near its notes is named as before, in any order', () => {
  for (const S of [ARABIC6, DODO]) for (const order of [[1, 2, 3, 4, 5, 6], [6, 5, 4, 3, 2, 1], [3, 6, 1, 5, 2, 4]]) for (const c of [-40, 0, 40]) assert.deepEqual(story(S, order.map((n) => [n, c + (n % 2 ? 6 : -6)])).got, order);
});

test('TUNE_NEW.WHOLE: an oud 100, 200 or 300 cents low as a whole: right from the third string on, from thick to thin and back', () => {
  for (const S of [ARABIC6, DODO]) for (const low of [-100, -200, -300]) for (const order of [[6, 5, 4, 3, 2, 1], [1, 2, 3, 4, 5, 6]]) {
    const { got } = story(S, order.map((n) => [n, low + (n % 2 ? 12 : -12)])); assert.deepEqual(got.slice(2), order.slice(2), `${S === DODO ? 'do-do' : 'fa'} ${low} ${order.join('')}: ${got.join('')}`);
  }
});

test('TUNE_NEW.WHOLE: his answer sets the strings after it right', () => {
  const S = ARABIC6, seq = [[5, -200], [4, -200], [3, -200], [2, -200]];   /* صول a whole step low sounds just like فا */
  assert.equal(story(S, seq).got[0], 6, 'the first pluck alone cannot be known');
  assert.deepEqual(story(S, seq, { 0: 5 }).got.slice(2), [3, 2]);
  /* the second pluck is 43.0: string 4 a whole step low, or string 5 just tuned up. Both stay possible, so it can ask */
  const { M } = story(S, seq.slice(0, 2), { 0: 5 }); assert.ok(M.p[5] > 0.02 && M.p[4] > 0.02 && !(M.p[6] > 0.02), JSON.stringify(M.p));
});

test('TUNE_NEW.WHOLE: a string far too high is never sent higher: the memory names the string that would need the other direction', () => {
  const S = ARABIC6, M = new OudMemory(S); for (const [n, c] of [[6, 0], [5, 0], [4, 0]]) { const m = S.find((s) => s.n === n).midi + c / 100; M.start(m); M.settle(m); }
  M.start(52.6); M.settle(52.6);   /* ري 260 high, or صول 240 low: both not heard yet */
  assert.ok(M.p[3] > 0 && M.p[2] > 0); const guess = M.weigh(52.6).n, says = guess === 2 ? -240 : 260, other = [...(says < 0 ? lookAlikes(S, S.find((s) => s.n === guess), says, (n) => M.notThis(n)) : []), ...M.against(guess, says)].map((s) => s.n);   /* as the screen asks */
  assert.ok(guess === 3 || other.includes(3), 'when it says Tighten, string 3 is in the question');
  assert.equal(M.notThis(4), true); assert.equal(M.notThis(3), false);
});

test('TUNE_NEW.WHOLE: a new tuning forgets the old one', () => {
  const { M } = story(ARABIC6, [[6, -200], [5, -200], [4, -200]]); M.forget(); assert.equal(M.now, null); assert.deepEqual(M.H.map((h) => Object.keys(h.at).length), [0]); assert.equal(M.weigh(41).n, 6);
});

test('TUNE_NEW: the switches exist and what is off changes nothing the screen reads', () => {
  assert.deepEqual(Object.keys(TUNE_NEW), ['PLUCK', 'WHOLE', 'LEAD']); const was = { ...TUNE_NEW }; Object.assign(TUNE_NEW, { PLUCK: false, WHOLE: false, LEAD: false });
  try { const tr = new StringTracker(ARABIC6); tr.push(analyzeFrame(synthPluck({ f1: hzOf(45) }).subarray(20000, 20000 + frameSize(SR)), SR), 1); assert.equal(tr.own, null); assert.equal(tr.view.credit, true); } finally { Object.assign(TUNE_NEW, was); }
});
