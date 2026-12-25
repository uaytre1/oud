// His own plucks (the app's "Record my oud" zip: one pluck a file, recorded by the phone's own microphone), read straight from the
// zip into memory, at 48 kHz, with the moment of the attack. Private sound: the zip is a path you pass, nothing is written.
import { execFileSync } from 'node:child_process';
export const SR = 48000;

function wavs(buf) {   // several WAV files one after the other (unzip -p)
  const out = []; let o = 0;
  while (o + 44 <= buf.length && buf.toString('ascii', o, o + 4) === 'RIFF') {
    const end = o + 8 + buf.readUInt32LE(o + 4); let p = o + 12, rate = 0, x = null;
    while (p + 8 <= end) {
      const id = buf.toString('ascii', p, p + 4), n = buf.readUInt32LE(p + 4);
      if (id === 'fmt ') rate = buf.readUInt32LE(p + 12);
      if (id === 'data') { x = new Float32Array(n >> 1); for (let i = 0; i < x.length; i++) x[i] = buf.readInt16LE(p + 8 + 2 * i) / 32768; }
      p += 8 + n + (n & 1);
    }
    out.push({ rate, x }); o = end;
  }
  return out;
}
export function resample(x, from, to = SR) {   // windowed sinc
  if (from === to) return x;
  const r = to / from, n = Math.floor(x.length * r), y = new Float32Array(n), c = Math.min(1, r), H = 16, T = new Map();
  for (let i = 0; i < n; i++) {
    const p = i / r, k = Math.floor(p), f = Math.round((p - k) * 960);
    let w = T.get(f);
    if (!w) { w = []; for (let j = -H + 1; j <= H; j++) { const u = j - f / 960; w.push((u === 0 ? c : Math.sin(Math.PI * c * u) / (Math.PI * u)) * (0.5 + 0.5 * Math.cos(Math.PI * u / (H + 0.001)))); } T.set(f, w); }
    let s = 0; for (let j = 0; j < 2 * H; j++) { const q = k - H + 1 + j; if (q >= 0 && q < x.length) s += x[q] * w[j]; }
    y[i] = s;
  }
  return y;
}
export const db = (v) => 20 * Math.log10(Math.max(1e-9, v));
export function rms(x, a = 0, b = x.length) { let s = 0; a = Math.max(0, a); b = Math.min(x.length, b); for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / Math.max(1, b - a)); }
// the attack: the largest jump of the level (4 ms against the 20 ms before it), then back to where the rise begins
// from, to = where to look (s): the app keeps about 0.1 s before the pick
export function attack(x, from = 0.03, to = 0.4) {
  const h = 48, N = Math.min(Math.floor(x.length / h) - 4, Math.round(to * 1000) + 60), e = new Float32Array(N); for (let i = 0; i < N; i++) e[i] = db(rms(x, i * h, i * h + 192) + 1e-7);
  let best = 0, at = 20; for (let i = Math.max(20, Math.round(from * 1000)); i < N - 60; i++) { let m = 0; for (let j = 4; j < 20; j++) m += e[i - j]; const d = Math.min(30, e[i + 3] - m / 16) + 0.3 * (e[i + 3] + 60); if (d > best) { best = d; at = i; } }
  while (at > 1 && e[at] - e[at - 1] > 0.5) at--;
  return at * h;
}
export function loadPlucks(zip) {
  const man = JSON.parse(execFileSync('unzip', ['-p', zip, 'manifest.json'], { maxBuffer: 2 ** 26 }).toString('utf8'));
  const names = execFileSync('unzip', ['-Z1', zip], { maxBuffer: 2 ** 24 }).toString('utf8').split('\n').filter((n) => n.endsWith('.wav'));
  const all = wavs(execFileSync('unzip', ['-p', zip, '*.wav'], { maxBuffer: 2 ** 28 })), by = new Map(man.takes.map((t) => [t.file, t]));
  return names.map((file, i) => { const t = by.get(file) || {}; return { file, string: t.string, finger: t.finger, stroke: t.stroke, rep: t.rep, kind: t.kind, target: t.targetMidi, midi: t.measuredMidi, peakDb: t.peakDb, rate: all[i].rate, raw: all[i].x, get x() { const v = resample(this.raw, this.rate); Object.defineProperty(this, 'x', { value: v }); return v; } }; });
}

// ---- playing made from single plucks
// room = his own room noise (the ends of his takes, where the string has died away), joined with soft crossings
export function room(P, secs, seed = 1) {
  const rnd = rng(seed), quiet = P.filter((p) => p.kind === 'note' && p.string <= 2 && p.finger > 0).map((p) => p.x).map((x) => ({ x, r: rms(x, x.length - 24000) })).sort((a, b) => a.r - b.r).slice(0, 24);
  const n = Math.round(secs * SR), y = new Float32Array(n), L = 24000, F = 4800;
  for (let i = 0; i < n; i += L - F) {
    const q = quiet[Math.floor(rnd() * quiet.length)].x, o = q.length - L;
    for (let j = 0; j < L && i + j < n; j++) y[i + j] += q[o + j] * Math.sqrt(Math.min(1, j / F, (L - 1 - j) / F));
  }
  return y;
}
export function rng(seed) { let s = seed * 48271 % 2147483647 || 7; return () => (s = s * 48271 % 2147483647) / 2147483647; }
// events = [{ t, x (a pluck at 48 kHz), at (its attack, samples), gain (dB), course, hold (s, null = rings out) }]. The same course struck
// again damps the ring before it: his own fast picks showed the old ring about 9 dB down within 15 ms, fading on beneath the new
// pick (docs/memory/songs-and-audio/oud-sound.md F1); other courses go on ringing. bed = the room.
export function play(events, bed, { damp = 9, dampT = 0.015, tail = 0.35 } = {}) {
  const y = Float32Array.from(bed), pre = 240;
  events = [...events].sort((a, b) => a.t - b.t);
  events.forEach((e, k) => {
    const g = 10 ** ((e.gain || 0) / 20), s = Math.round(e.t * SR) - pre, next = events.slice(k + 1).find((q) => q.course === e.course), cut = next ? Math.round(next.t * SR) - Math.round(0.004 * SR) : Infinity;
    const end = e.x.length - 2400, stop = e.hold != null ? Math.round((e.t + e.hold) * SR) : Infinity;
    for (let j = 0; j < pre + end - e.at; j++) {
      const q = s + j; if (q < 0 || q >= y.length) continue;
      let v = g * (e.x[e.at - pre + j] || 0) * Math.min(1, j / 96, (pre + end - e.at - j) / 7200);
      if (q > cut) { const u = (q - cut) / SR; v *= 10 ** (-(damp * Math.min(1, u / dampT) + 60 * Math.max(0, u - dampT) / (tail * 3)) / 20); }
      if (q > stop) v *= Math.max(0, 1 - (q - stop) / 2400);
      y[q] += v;
    }
  });
  return y;
}
