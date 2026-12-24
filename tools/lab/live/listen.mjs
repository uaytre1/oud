// The app's own Listener (js/audio.js of any site folder) in Node, fed with the stock detector's messages (detect.mjs) on a made
// clock: which picks become a strong note, a weak note, a sound thrown away, or a pick without a pitch. No lesson rules here:
// those run in the real page (replay.cjs). usage: const L = await hearing('<site folder>'); const ev = L.hear(msgs, x)
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { SR } from './detect.mjs';

// the three filters in front of LOW_READ's analyser (Web Audio's own formulas, Q = 0 dB)
function biquad(x, type, f) {
  const w = 2 * Math.PI * f / SR, a = Math.sin(w) / 2, c = Math.cos(w), lp = type === 'lowpass';
  const b0 = lp ? (1 - c) / 2 : (1 + c) / 2, b1 = lp ? 1 - c : -(1 + c), a0 = 1 + a, a1 = -2 * c, a2 = 1 - a;
  const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = (b0 * x[i] + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; }
  return y;
}
export async function hearing(site, { openLow = null } = {}) {
  let now = 0;
  class AC { constructor() { this.state = 'running'; this.sampleRate = SR; } get currentTime() { return now; } resume() { return Promise.resolve(); } suspend() { return Promise.resolve(); } }
  globalThis.window ||= globalThis; globalThis.document ||= { hidden: false, addEventListener() {} };
  window.AudioContext = AC;
  const A = await import(pathToFileURL(path.resolve(site, 'js/audio.js')).href + '?h=' + hearing.n++);
  const clock = A.audioCtx(); Object.defineProperty(Object.getPrototypeOf(clock), 'currentTime', { configurable: true, get: () => now });
  return {
    A,
    // msgs from detect(x); lag = s from the audio thread to the page. Returns [{ at, t, kind, midi, rise, lvl, why, plucked, ... }]
    // live(L, clock) may hang more on the Listener (js/live-feedback.js); acts = [[second, fn], ...] run when the clock gets there, fn(L) with the Listener
    hear(msgs, x, { lag = 0.005, live = null, acts = [], ear = null } = {}) {
      const L = new A.Listener(), out = []; L.running = true; if (openLow) L.openLow = openLow;
      const low = biquad(biquad(biquad(x, 'highpass', 45), 'lowpass', 1000), 'lowpass', 1000);
      L.lowNodes = [0, 0, 0, { getFloatTimeDomainData(b) { const e = Math.max(0, Math.min(low.length, Math.round((now - lag) * SR))), s = e - b.length; b.fill(0); b.set(low.subarray(Math.max(0, s), e), Math.max(0, -s)); } }];
      L.lowBuf = new Float32Array(8192);
      if (ear) {   /* OUD_EAR: the second ear on the raw sound, as Listener.start() would hang it up */
        ear.reset(SR); Object.assign(L, { ear, earAt: 0, earHold: [], earSaid: [], earBuf: new Float32Array(32768), earTap: { getFloatTimeDomainData(b) { const e = Math.round(now * SR), s = e - b.length, z = Math.min(x.length, e); b.fill(0); if (z > Math.max(0, s)) b.set(x.subarray(Math.max(0, s), z), Math.max(0, -s)); } } });
      }
      let got = 0; const row = (kind, n) => { got++; out.push({ at: +now.toFixed(3), kind, t: n.t, midi: n.midi, rise: n.rise ?? null, lvl: n.lvl ?? null, why: n.why || null, plucked: n.plucked ?? null, legato: !!n.legato, ear: n.ear ?? null }); };
      L.onNote = (n) => row(n.legato ? 'slide' : 'note', n); L.onWeak = (n) => row('weak', n);
      if (L._jump) L.onNoPitch = (n) => { got++; out.push({ at: +now.toFixed(3), kind: 'nopitch', t: n.t, midi: null, rise: n.rise, lvl: n.lvl, db: n.db, cut: n.cut }); };
      const fin = L._finishPending;   /* build 927 has no such event: seen from outside */
      if (!L._jump) L._finishPending = function (end) { const p = this.pending, g = got, h = this.holdWait ? this.holdWait.length : 0; fin.call(this, end); if (p && got === g && (this.holdWait ? this.holdWait.length : 0) === h) out.push({ at: +now.toFixed(3), kind: 'nopitch', t: p.t, midi: null, rise: p.rise, lvl: null, cut: !end }); };
      now = 0; if (live) live(L, () => now); const jobs = [...acts].sort((a, b) => a[0] - b[0]);
      for (const m of msgs) {
        while (jobs.length && jobs[0][0] <= m[0] + lag) { now = jobs[0][0]; jobs.shift()[1](L); }
        now = m[0] + lag;
        if (m[1] === 'o') L._msg({ type: 'onset', t: m[2], strength: m[3], db: m[4] });
        else if (m[1] === 'c') { out.push({ at: +now.toFixed(3), kind: 'click', t: m[2], rise: m[3] }); L._msg({ type: 'click', t: m[2], rise: m[3] }); }
        else L._msg({ type: 'frame', t: m[2], f0: m[3], conf: m[4], db: m[5] });
      }
      return out;
    },
  };
}
hearing.n = 0;
