// Init script for tools/lab/live/replay.cjs: the page's clocks (timers, frames, performance.now, Date, the audio clock) are one
// virtual clock. It follows real time while the page loads; the replay then stops it and moves it by hand, so a minute of
// playing takes a second or two, gives the same result every time and does not depend on how busy the computer is.
(() => {
  const R = { st: window.setTimeout.bind(window), now: performance.now.bind(performance) }, D = Date, dateBase = 1798000000000;
  const V = window.__vt = { free: true, t: R.now(), q: new Map(), id: 1e6, after: null, wait: (ms) => new Promise((r) => R.st(r, ms)) };
  const add = (fn, at, a, every, raf) => { const i = ++V.id; V.q.set(i, { i, fn, at, a, every, raf }); return i; };
  window.setTimeout = (fn, ms, ...a) => (typeof fn === 'function' ? add(fn, V.t + Math.max(0, +ms || 0), a) : 0);
  window.setInterval = (fn, ms, ...a) => add(fn, V.t + Math.max(4, +ms || 0), a, Math.max(4, +ms || 0));
  window.clearTimeout = window.clearInterval = window.cancelAnimationFrame = (i) => { V.q.delete(i); };
  window.requestAnimationFrame = (fn) => add(fn, (Math.floor(V.t * 0.06 + 1e-6) + 1) / 0.06, [], 0, true);
  performance.now = () => V.t;
  window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(dateBase + V.t); } static now() { return Math.round(dateBase + V.t); } };
  V.to = async (T) => {
    for (;;) {
      let n = null; for (const x of V.q.values()) if (x.at <= T && (!n || x.at < n.at || (x.at === n.at && x.i < n.i))) n = x;
      if (!n) break;
      V.t = Math.max(V.t, n.at); if (n.every) n.at += n.every; else V.q.delete(n.i);
      try { if (n.raf) n.fn(V.t); else n.fn(...n.a); } catch (e) { console.error('timer', e && e.stack || e); }
      for (let k = 0; k < 4; k++) await 0;
      if (V.after) V.after();
    }
    V.t = Math.max(V.t, T);
  };
  let r0 = R.now(), v0 = V.t, busy = false;
  const loop = async () => { if (V.free && !busy) { busy = true; await V.to(v0 + R.now() - r0); busy = false; } R.st(loop, 4); };
  R.st(loop, 0);
  const cd = Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, 'currentTime');
  Object.defineProperty(BaseAudioContext.prototype, 'currentTime', { configurable: true, get() { return V.free || this instanceof OfflineAudioContext ? cd.get.call(this) : V.ac + (V.t - V.vt) / 1000; } });
  V.hold = async (ac) => { V.free = false; while (busy) await V.wait(2); V.ac = cd.get.call(ac); V.vt = V.t; };
  // the microphone: a silent stream (the sound's messages are handed to the Listener by the replay)
  const silent = () => { const ac = new AudioContext(), d = ac.createMediaStreamDestination(), g = ac.createGain(); g.gain.value = 0; g.connect(d); return d.stream; };
  if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = async () => silent();
})();
