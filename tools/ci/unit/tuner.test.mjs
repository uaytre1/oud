import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeFrame, frameSize, StringTracker, setTunerRef, beatClash, TUNE_HALF_CHECK, TUNE_PAIR_BEAT, SURE_STRING, lookAlikes, TUNE_THIRD_CHECK, OLD_WORD, LOW5_ASK, lowFifth } from '../../../js/tuner.js';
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
