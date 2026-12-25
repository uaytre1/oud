// TURN_LIVE (2026-12-25): while the peg is turned, the number follows the string; no order is left over when it was still moving (js/tuner.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { TURN_LIVE, StringTracker, analyzeFrame, frameSize, setTunerRef } from '../../../js/tuner.js';
const SR = 22050, S = [60, 55, 50, 45, 43, 41].map((midi, k) => ({ n: k + 1, midi })), hz = (m) => 440 * 2 ** ((m - 69) / 12);
function run(cents, { dur = 2.6, tau = 0.9 } = {}) {   // a string 3 whose pitch follows cents(t)
  setTunerRef(440); const lead = Math.round(0.3 * SR), x = new Float32Array(lead + Math.round((dur + 1) * SR)); let ph = 0;
  for (let i = lead; i < x.length; i++) { const t = (i - lead) / SR; ph += 2 * Math.PI * hz(50 + cents(t) / 100) / SR; if (t < dur) for (const [h, a] of [[1, 1], [2, 0.7], [3, 0.45], [4, 0.3]]) x[i] += 0.25 * Math.min(1, t / 0.008) * Math.exp(-t / tau) * a * Math.sin(h * ph); }
  const tr = new StringTracker(S), f = frameSize(SR), out = []; for (let i = f; i <= x.length; i += Math.round(SR * 0.016)) { const t = i / SR; tr.push(analyzeFrame(x.subarray(i - f, i), SR), t); tr.tick(t); out.push({ t: t - 0.3, ...tr.view }); } return out;
}
const turn = (a, b) => (t) => a + (b - a) * Math.min(1, Math.max(0, (t - 0.4) / 1.4));
test('on in the app', () => assert.equal(TURN_LIVE, true));
test('turned from 60 low to 40 high: soon after it passes its note no reading is low any more', () => {
  const v = run(turn(-60, 40)), pass = 0.4 + 1.4 * 0.6, late = v.filter((q) => q.t > pass + 0.3 && q.t < 2.4 && q.settled != null); assert.ok(late.length > 20); assert.ok(late.every((q) => q.settled > -1), String(Math.min(...late.map((q) => q.settled))));
});
test('a string that is only plucked, its pitch falling a little as always, is not taken for turning', () => { const v = run((t) => 6 * Math.exp(-t / 0.15) - 2 * t / 2.6); assert.ok(v.filter((q) => q.t > 0.4).every((q) => !q.moving && !q.turned)); });
test('no tick while it moves through its note', () => { const v = run(turn(-60, 40)); assert.ok(v.filter((q) => q.inTune).every((q) => q.moving), 'in tune only in passing'); });
