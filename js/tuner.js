// Tuner: hears one open string, finds which of the six it is, and shows how far it is from the right
// pitch (A4 = 440 Hz, green within ±10 cents, like Pano Tuner).
//
// It has its own pitch analysis on the mic (an AnalyserNode behind two native low-pass filters), so it
// does not depend on the lesson detector's gates. The pure parts (analyzeFrame, StringTracker) use no
// DOM, so they can also be run on WAV files in Node.
//
// Why not plain YIN + nearest note: a phone mic barely hears the fundamental of the low strings
// (F2 87 Hz, G2 98 Hz), so YIN often locks onto the 2nd harmonic and reads an octave up. Each frame
// therefore offers a few period candidates (YIN's pick, its double, triple and half), and the tracker
// scores them against the strings the oud actually has, preferring the string already ringing.

import { nameOf, STRING6_OPTIONS, TUNING_PRESETS_6 } from './notes.js';

export const A4 = 440;
export const IN_TUNE = 10;                       // cents either side that count as in tune (record-oud; the tuner's amber zone)
// TUNE_SETTLED (2026-12-11, the owner: "the tuning should be better than piano tuner"; a design review of the tuner):
// the tuner read an exact tone to 0.05 cents on every string (synthetic plucks, scratchpad tune/synth.mjs) but judged
// "in tune" on a reading of 5 frames (80 ms) within 10 cents, and a single passing frame gave a string its tick for
// good. His real plucks move 2-5 cents (p10-p90) after the attack: the string itself, sharp at the pick, then the two
// strings of a course beating. So the verdict is now taken on the SETTLED reading (the median of the readings from
// SETTLE_SKIP s after the pick, at least SETTLE_N of them): green within IN_TUNE_FINE (3 cents; 10 cents between a
// course's two strings beats audibly), amber "almost" within IN_TUNE, and a string's tick is lost again when its
// settled reading is later more than TICK_LOSE off. The needle zooms in: 4 degrees a cent inside 10 cents.
// TUNE_PAIRS (2026-12-11, a second design review: two strings of a course 8 cents apart can average to green; unisons are
// what a piano tuner really tunes): strings 1-5 are pairs (string 6 is one string). The last two plucks of a course are
// kept (each its settled reading); the ✓ needs both within IN_TUNE_FINE and within PAIR_GAP of each other. After the
// first green pluck the hint asks for the other string of the pair.
export const TUNE_PAIRS = true, PAIR_GAP = 3;
export const TUNE_SETTLED = true, IN_TUNE_FINE = 3, TICK_LOSE = 5, SETTLE_SKIP = 0.25, SETTLE_N = 12;
export const hzToMidi = (f) => 69 + 12 * Math.log2(f / A4);
// REF_PITCH (js/audio.js): the tuner reads strings against the chosen reference (A = 440 by default; 415-432 offered
// when all strings sit low together). hzToMidi above stays at 440 for the sample recorder.
let REF_SHIFT = 0;
export function setTunerRef(hz) { REF_SHIFT = 12 * Math.log2((+hz || 440) / 440); }
const midiRef = (f) => hzToMidi(f) - REF_SHIFT;
const LATIN = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
export const latinName = (midi) => { const r = Math.round(midi); return LATIN[((r % 12) + 12) % 12] + (Math.floor(r / 12) - 1); };
const median = (a) => { const s = [...a].sort((x, y) => x - y), k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };

// ---------------------------------------------------------------- one frame
const MIN_F = 55, MAX_F = 1100;                  // period search range (open strings are 73–262 Hz)
const DEC_RATE = 12000;                          // YIN runs on a copy decimated to about this rate
const WIN = 0.042;                               // integration window, seconds
const geo = (sr) => {
  const D = Math.max(1, Math.round(sr / DEC_RATE)), fs = sr / D;
  const tMax = Math.ceil(fs / MIN_F) + 2, tMin = Math.max(2, Math.floor(fs / MAX_F)), W = Math.round(WIN * fs);
  return { D, fs, tMax, tMin, W, n: W + tMax + 2 };
};
/** Samples analyzeFrame needs (use an AnalyserNode with at least this fftSize). */
export function frameSize(sr) { const g = geo(sr); return Math.max(g.n * g.D, g.W * g.D + (g.tMax + 2) * g.D + 4); }

let scratch = { y: null, d: null };
/**
 * Pitch of the newest samples. x: Float32Array, already low-passed below ~2 kHz. sr: sample rate.
 * Returns { db, clarity, cands: [{ f, d, k }] }: d is YIN's dip (0 = perfectly periodic) and
 * k says which multiple of YIN's own pick the candidate is.
 */
export function analyzeFrame(x, sr) {
  const { D, tMax, tMin, W, n } = geo(sr), N = x.length;
  let ss = 0;
  for (let i = N - W * D; i < N; i++) ss += x[i] * x[i];
  const db = 10 * Math.log10(ss / (W * D) + 1e-20);
  if (db < -110) return { db, clarity: 0, cands: [] };
  if (!scratch.y || scratch.y.length !== n) scratch = { y: new Float32Array(n), d: new Float32Array(tMax + 2) };
  const y = scratch.y, d = scratch.d, start = N - n * D;
  let mean = 0;
  for (let j = 0; j < n; j++) { y[j] = x[start + j * D]; mean += y[j]; }
  mean /= n;
  for (let j = 0; j < n; j++) y[j] -= mean;
  // cumulative mean normalised difference (YIN)
  d[0] = 1; let run = 0;
  for (let tau = 1; tau <= tMax; tau++) {
    let s = 0;
    for (let i = 0; i < W; i++) { const v = y[i] - y[i + tau]; s += v * v; }
    run += s; d[tau] = run > 0 ? (s * tau) / run : 1;
  }
  let g = 9;
  for (let tau = tMin; tau <= tMax; tau++) if (d[tau] < g) g = d[tau];
  if (g > 0.6) return { db, clarity: 1 - g, cands: [] };
  // YIN's pick: the first dip that is nearly as deep as the deepest one
  let t0 = -1;
  for (let tau = tMin; tau <= tMax; tau++) {
    if (d[tau] <= g + 0.1) { while (tau < tMax && d[tau + 1] < d[tau]) tau++; t0 = tau; break; }
  }
  const cands = [], seen = new Set();
  for (const k of [1, 2, 3, 0.5]) {
    const L = t0 * k;
    if (L < tMin || L > tMax - 1) continue;
    const r = Math.max(2, Math.round(L * 0.04));
    let b = -1;
    for (let tau = Math.max(tMin, Math.round(L) - r); tau <= Math.min(tMax - 1, Math.round(L) + r); tau++) if (b < 0 || d[tau] < d[b]) b = tau;
    if (b < 1 || seen.has(b) || d[b] > 0.6) continue;
    seen.add(b);
    let frac = b;
    const a = d[b - 1], c = d[b], e = d[b + 1], den = a - 2 * c + e;
    if (den > 0) frac = b + Math.max(-0.5, Math.min(0.5, (0.5 * (a - e)) / den));
    const lag = refine(x, frac * D, D, W * D);
    cands.push({ f: sr / lag, d: d[b], k });
  }
  return { db, clarity: 1 - g, cands };
}

// The decimated lag is only good to a few cents; redo the difference function at full rate around it.
function refine(x, guess, D, Wf) {
  const N = x.length, lo = Math.max(2, Math.floor(guess - D - 1)), hi = Math.ceil(guess + D + 1);
  const s0 = N - Wf - hi - 2;
  if (s0 < 0) return guess;
  const e = new Float64Array(hi - lo + 3);
  for (let tau = lo - 1; tau <= hi + 1; tau++) {
    let s = 0;
    for (let i = 0; i < Wf; i++) { const v = x[s0 + i] - x[s0 + i + tau]; s += v * v; }
    e[tau - lo + 1] = s;
  }
  let m = 1;
  for (let j = 2; j <= hi - lo + 1; j++) if (e[j] < e[m]) m = j;
  const a = e[m - 1], c = e[m], f = e[m + 1], den = a - 2 * c + f;
  const off = den > 0 ? Math.max(-0.5, Math.min(0.5, (0.5 * (a - f)) / den)) : 0;
  return lo - 1 + m + off;
}

// ---------------------------------------------------------------- over time
const K_PEN = { 1: 0, 2: 0.06, 3: 0.1, 0.5: 0.1 };   // assuming YIN picked a harmonic costs a little
const HOLD = 0.35;          // s without a reading before the display shows "last reading"
const FORGET = 4;           // s before a held reading is cleared
const SMOOTH = 0.07;        // s, needle time constant when far from the target (moves quickly)
const SMOOTH_NEAR = 0.16;   // s, near the target (within 15 cents) the needle settles calmly instead of trembling
// (owner, 2026-11-28: "make the tuning more smooth ... responsive and smooth and easy to use"; strings 5 and 6 were not
// heard on his iPhone with the right tuning). Low strings (below 46) on a phone mic are quieter and less periodic in
// their first frames, so they get a slightly lower loudness margin and a looser periodicity bar.
const LOW_MIDI = 46, D_NEW = 0.25, D_SAME = 0.3, D_NEW_LOW = 0.32, D_SAME_LOW = 0.36;
// TUNER_GLIDE (2026-12-12, listening critique F7: talking showed a live string 24 s of 30): a voice slides, a plucked string
// holds its pitch. Of the confident frame-to-frame steps in the last GLIDE_WIN s, when GLIDE_SHARE or more are 8-80 cents
// (the lesson Listener's THE GLIDE, js/audio.js), the frame is not taken as a string.
export const TUNER_GLIDE = true, GLIDE_WIN = 0.3, GLIDE_SHARE = 0.55;
// WRONG_STRING (2026-12-12, tuner-design critique T3: locked to string 4, string 3 read "+503¢ · Far too high · loosen"):
// locked, a pitch that sits within OTHER_NEAR cents of another open string and more than OTHER_FAR cents from the locked
// one is that other string: "That was string 3", no needle, no verdict.
export const WRONG_STRING = true, OTHER_NEAR = 40, OTHER_FAR = 150;

/** Turns frames into a steady reading: which string, how many cents, live / held / waiting. */
export class StringTracker {
  constructor(strings = []) { this.strings = strings; this.locked = null; this.reset(); }
  reset() {
    Object.assign(this, { cur: null, buf: [], sbuf: [], target: null, disp: null, lastGood: -1e9, mode: 'wait', heard: null,
      floor: null, lv: [], onsetT: -1e9, pend: null, pendN: 0, farSince: null, glitch: 0, snap: true, tickT: null, db: -120, lastT: null, bestD: 1, nbuf: [], lowRun: [], lowHeard: null, gl: [], other: null, lastSet: null });
  }
  setStrings(s) {
    const same = s.length === this.strings.length && s.every((x, i) => x.midi === this.strings[i].midi);
    this.strings = s;
    if (!same) this.clear();
  }
  lock(n) { this.locked = n || null; this.clear(); }
  clear() { Object.assign(this, { cur: null, buf: [], sbuf: [], target: null, disp: null, mode: 'wait', pend: null, pendN: 0, snap: true, bestD: 1, nbuf: [], lowRun: [], lowHeard: null, other: null }); }

  push(fr, t) {
    const dt = this.lastT == null ? 0 : Math.min(0.2, t - this.lastT); this.lastT = t;
    this.db = fr.db;
    // noise floor: drops at once, creeps up 1 dB/s
    this.floor = this.floor == null || fr.db < this.floor ? Math.max(-100, fr.db) : this.floor + dt;
    // a pick = level jumps 6 dB within ~120 ms. A new string is only taken up after a pick, so a steady
    // hum or buzz in the room never shows as a string.
    this.lv.push([t, fr.db]); while (this.lv.length && this.lv[0][0] < t - 0.12) this.lv.shift();
    const lo = Math.min(...this.lv.map((v) => v[1]));
    if (fr.db - lo > 6 && t - this.onsetT > 0.15) { this.onsetT = t; this.buf = []; this.sbuf = []; this.glitch = 0; this.bestD = 1; this.nbuf = []; }
    const fresh = t - this.onsetT < 0.3, recent = t - this.onsetT < 1.5;
    const lowSet = this.strings.some((s) => s.midi < LOW_MIDI);
    const loud = fr.db > this.floor + (lowSet ? 4 : 5) && fr.db > -95;
    // TUNER_GLIDE: the share of gliding steps over the last GLIDE_WIN s of confident readings
    const c0 = fr.cands.find((c) => c.k === 1 && c.d < 0.3);
    if (c0 && loud) this.gl.push([t, midiRef(c0.f)]);
    while (this.gl.length && this.gl[0][0] < Math.max(t - GLIDE_WIN, this.onsetT - 0.02)) this.gl.shift();
    if (TUNER_GLIDE && this.voiceAt === this.onsetT) { this.farSince = null; this.pend = null; this.pendN = 0; return; }   // this sound is a voice until the next pick
    if (TUNER_GLIDE && loud && this.gl.length >= 3) {
      let n = 0, g = 0;
      for (let k = 1; k < this.gl.length; k++) {
        if (this.gl[k][0] - this.gl[k - 1][0] > 0.04) continue;
        const d = Math.abs(this.gl[k][1] - this.gl[k - 1][1]) * 100; n++; if (d >= 8 && d <= 80) g++;
      }
      if (n >= 2 && g / n >= GLIDE_SHARE) {
        this.voiceAt = this.onsetT; this.farSince = null; this.pend = null; this.pendN = 0;
        if (this.cur && this.curAt === this.onsetT) { this.cur = null; this.target = null; this.disp = null; this.mode = 'wait'; this.snap = true; }   // a voice taken for a string a moment ago
        return;
      }
    }
    // WRONG_STRING: locked, and the YIN pick is another open string while no reading fits the locked one
    if (WRONG_STRING && this.locked && loud && recent && c0) {
      const L = this.strings.find((s) => s.n === this.locked), m0 = midiRef(c0.f);
      const fitsLocked = L && fr.cands.some((c) => c.d < 0.3 && Math.abs(midiRef(c.f) - L.midi) * 100 <= OTHER_FAR);
      const O = !fitsLocked && L && this.strings.filter((s) => s.n !== L.n && Math.abs(m0 - s.midi) * 100 <= OTHER_NEAR && Math.abs(s.midi - L.midi) * 100 > OTHER_FAR)
        .sort((x, y) => Math.abs(m0 - x.midi) - Math.abs(m0 - y.midi))[0];
      if (O) {
        this.otherRun = this.other && this.other.n === O.n ? (this.otherRun || 0) + 1 : 1; this.other = O;
        if (this.otherRun >= 3) { this.mode = 'far'; this.heard = m0; this.cur = null; this.target = null; this.disp = null; this.snap = true; this.farSince = t; this.lastGood = -1e9; }
        return;
      }
    }
    let best = null;
    if (loud) {
      const pool = this.locked ? this.strings.filter((s) => s.n === this.locked) : this.strings;
      for (const c of fr.cands) {
        if (c.k === 3 && !this.locked) continue;   // in Auto a 12th above a string would pass for that string
        const m = midiRef(c.f);
        for (const s of pool) {
          const dev = (m - s.midi) * 100;
          if (Math.abs(dev) > (this.locked ? 650 : c.k === 1 ? 250 : 75)) continue;   // other multiples only fix an octave slip
          if (WRONG_STRING && this.locked && this.mode === 'far' && this.other && Math.abs(dev) > OTHER_FAR) continue;   // the other string fading
          let sc = c.d + K_PEN[c.k] + Math.abs(dev) * (this.locked ? 0.0003 : 0.0015);
          const same = this.cur && s.n === this.cur.n;
          if (!same && !recent) continue;
          if (same && !fresh) sc -= 0.12;
          const low = s.midi < LOW_MIDI;
          if (c.d > (same ? (low ? D_SAME_LOW : D_SAME) : (low ? D_NEW_LOW : D_NEW))) continue;     // how periodic the sound must be
          if (!best || sc < best.sc) best = { s, dev, sc, c, m };
        }
      }
    }
    if (!best) {
      // a clear pitch that is no open string: say so only if it lasts (no flicker)
      const c1 = fr.cands.find((c) => c.k === 1);
      // a low string the Settings do not have (below the lowest string): remembered for the tuning offer even when the
      // pitch is not clear enough for "not an open string" (low strings on a phone mic are less periodic)
      if (loud && recent && c1 && c1.d < 0.3 && !this.locked) {
        const m1 = midiRef(c1.f);
        if (m1 > 33 && m1 < 41.6) {
          (this.lowRun ||= []).push([t, m1]); while (this.lowRun[0][0] < t - 0.6) this.lowRun.shift();
          if (this.lowRun.length >= 8) this.lowHeard = median(this.lowRun.map((x) => x[1]));
        }
      }
      if (loud && recent && c1 && c1.d < 0.2 && !this.locked) {
        this.farSince ??= t;
        if (t - this.farSince > 0.5 && t - this.lastGood > HOLD) { this.mode = 'far'; this.other = null; this.heard = midiRef(c1.f); this.cur = null; this.target = null; this.disp = null; this.snap = true; }
      } else this.farSince = null;
      return;
    }
    this.farSince = null; this.other = null; this.otherRun = 0;
    if (!this.cur || best.s.n !== this.cur.n) {
      if (this.pend === best.s.n) this.pendN++; else { this.pend = best.s.n; this.pendN = 1; }
      if (this.pendN < (!this.cur || this.mode !== 'live' ? 2 : fresh ? 2 : 6)) return;
      this.cur = best.s; this.curAt = this.onsetT; this.buf = []; this.sbuf = []; this.snap = true; this.glitch = 0; this.bestD = 1; this.nbuf = [];
    }
    this.pend = null; this.pendN = 0;
    let v = best.dev;
    // As the string fades the frames get noisy. A noisy frame keeps the reading alive but does not move
    // it, unless several noisy frames in a row agree (the peg is being turned while the string rings).
    this.bestD = Math.min(this.bestD, best.c.d);
    if (this.buf.length && best.c.d > Math.max(0.15, this.bestD + 0.06)) {
      this.nbuf.push(v); if (this.nbuf.length > 5) this.nbuf.shift();
      const agree = this.nbuf.length === 5 && Math.max(...this.nbuf) - Math.min(...this.nbuf) < 8;
      if (!agree) {
        if (Math.abs(v - this.target) < 15) { this.lastGood = t; if (this.mode === 'hold') this.mode = 'live'; }
        return;
      }
      v = median(this.nbuf);
    } else this.nbuf = [];
    // a stray frame is ignored, unless it persists
    if (this.buf.length >= 3 && Math.abs(v - median(this.buf)) > 35) {
      if (++this.glitch < 4) { this.lastGood = t; return; }
      this.buf = [];
    }
    this.glitch = 0;
    this.buf.push(v); if (this.buf.length > 5) this.buf.shift();
    this.target = median(this.buf);
    if (t - this.onsetT >= SETTLE_SKIP) { this.sbuf.push(v); if (this.sbuf.length > 60) this.sbuf.shift(); }   // TUNE_SETTLED
    if (this.sbuf.length >= SETTLE_N) this.lastSet = { n: this.cur.n, midi: this.cur.midi, v: median(this.sbuf), t };   // ONE_TRUTH: shown until the next pluck settles
    if (this.snap || this.disp == null || this.mode !== 'live' && t - this.lastGood > 1) { this.disp = this.target; this.snap = false; }
    this.lastGood = t; this.mode = 'live'; this.heard = best.m;
  }

  /** Call every animation frame with the audio clock; moves the needle smoothly and ages the reading. */
  tick(t) {
    const dt = this.tickT == null ? 0 : Math.max(0, Math.min(0.1, t - this.tickT)); this.tickT = t;
    if (this.mode === 'live' && t - this.lastGood > HOLD) this.mode = 'hold';
    if (this.mode === 'hold' && t - this.lastGood > FORGET) this.clear();
    if (this.mode === 'far' && this.farSince == null && t - (this.farEnd ??= t) > 1.5) { this.mode = 'wait'; this.farEnd = null; }
    if (this.mode !== 'far') this.farEnd = null;
    if (this.target != null && this.disp != null && this.mode === 'live') {
      const tc = Math.abs(this.target) < 15 && Math.abs(this.target - this.disp) < 10 ? SMOOTH_NEAR : SMOOTH;
      this.disp += (this.target - this.disp) * (1 - Math.exp(-dt / tc));
    }
  }

  get view() {
    const c = this.disp;
    const settled = TUNE_SETTLED && this.sbuf && this.sbuf.length >= SETTLE_N ? median(this.sbuf) : null;
    // in at IN_TUNE_FINE, out again only past IN_TUNE_FINE + 1 (a string hovering at 3 cents flipped 11 times)
    this.fineIn = settled != null && Math.abs(settled) <= IN_TUNE_FINE + (this.fineIn ? 1 : 0);
    const inTune = TUNE_SETTLED ? this.fineIn : c != null && Math.abs(Math.round(c)) <= IN_TUNE;
    const prev = settled == null && this.cur && this.lastSet && this.lastSet.n === this.cur.n ? this.lastSet.v : null;
    return { mode: this.mode, string: this.cur, cents: c, inTune, settled, prev, almost: c != null && Math.abs(settled ?? c) <= IN_TUNE,
      heard: this.heard, locked: this.locked, db: this.db, other: this.mode === 'far' ? this.other : null };
  }
}

// ANY_NOTE (2026-12-11, TODO "the tuner only reads open strings"; the owner: the tuner must beat a piano tuner app, which
// reads any note): a second mode names the nearest note OF THE SONG he is on (its main notes, quarter tones included) and
// shows the cents to it, so a finger placed a little off shows as too high or too low instead of as another note. A pitch
// more than 60 cents from every note of the song is "not a note of this song" with its own name. In tune: the settled
// reading (as TUNE_SETTLED) within NOTE_OK cents, a finger's reach; the open strings keep their 3 cents in Open strings.
export const ANY_NOTE = true, NOTE_OK = 8, NOTE_NEAR = 60;
export class NoteTracker {
  constructor(notes = []) { this.notes = notes; this.reset(); }
  setNotes(n) { const same = n.length === this.notes.length && n.every((x, i) => x.midi === this.notes[i].midi); this.notes = n; if (!same) this.reset(); }
  reset() {
    Object.assign(this, { cur: null, buf: [], sbuf: [], target: null, disp: null, pend: null, pendN: 0, floor: null, lv: [], onsetT: -1e9,
      lastGood: -1e9, lastT: null, tickT: null, mode: 'wait', heard: null, farSince: null, db: -120 });
  }
  push(fr, t) {
    const dt = this.lastT == null ? 0 : Math.min(0.2, t - this.lastT); this.lastT = t; this.db = fr.db;
    this.floor = this.floor == null || fr.db < this.floor ? Math.max(-100, fr.db) : this.floor + dt;
    this.lv.push([t, fr.db]); while (this.lv.length && this.lv[0][0] < t - 0.12) this.lv.shift();
    const lo = Math.min(...this.lv.map((v) => v[1]));
    if (fr.db - lo > 6 && t - this.onsetT > 0.15) { this.onsetT = t; this.buf = []; this.sbuf = []; }
    const recent = t - this.onsetT < 1.5, loud = fr.db > this.floor + 5 && fr.db > -95;
    if (!loud) { this.farSince = null; return; }   /* (review 2026-12-11) so "not a note of this song" clears in silence */
    let best = null;
    for (const c of fr.cands) {
      if (c.k === 3 || c.d > 0.3) continue;
      const m = midiRef(c.f);
      for (const n of this.notes) {
        const dev = (m - n.midi) * 100;
        if (Math.abs(dev) > NOTE_NEAR) continue;
        const sc = c.d + K_PEN[c.k] + Math.abs(dev) * 0.0015 - (this.cur && n.midi === this.cur.midi ? 0.05 : 0);
        if (!best || sc < best.sc) best = { n, dev, sc, m };
      }
    }
    if (!best) {
      const c1 = fr.cands.find((c) => c.k === 1);
      if (recent && c1 && c1.d < 0.2) {
        this.farSince ??= t;
        if (t - this.farSince > 0.4 && t - this.lastGood > HOLD) { this.mode = 'far'; this.heard = midiRef(c1.f); this.cur = null; this.target = null; this.disp = null; }
      } else this.farSince = null;
      return;
    }
    this.farSince = null;
    if (!this.cur || best.n.midi !== this.cur.midi) {
      if (this.pend === best.n.midi) this.pendN++; else { this.pend = best.n.midi; this.pendN = 1; }
      if (this.pendN < 3) return;
      this.cur = best.n; this.buf = []; this.sbuf = []; this.disp = null;
    }
    this.pend = null; this.pendN = 0;
    this.buf.push(best.dev); if (this.buf.length > 5) this.buf.shift();
    this.target = median(this.buf);
    if (t - this.onsetT >= SETTLE_SKIP) { this.sbuf.push(best.dev); if (this.sbuf.length > 60) this.sbuf.shift(); }
    if (this.disp == null || this.mode !== 'live') this.disp = this.target;
    this.lastGood = t; this.mode = 'live'; this.heard = best.m;
  }
  tick(t) {
    const dt = this.tickT == null ? 0 : Math.max(0, Math.min(0.1, t - this.tickT)); this.tickT = t;
    if (this.mode === 'live' && t - this.lastGood > HOLD) this.mode = 'hold';
    if (this.mode === 'hold' && t - this.lastGood > FORGET) { const keep = { floor: this.floor, lv: this.lv, onsetT: this.onsetT, lastT: this.lastT }; this.reset(); Object.assign(this, keep); }
    if (this.mode === 'far' && this.farSince == null && t - (this.farEnd ??= t) > 1.5) { this.mode = 'wait'; this.farEnd = null; }
    if (this.mode !== 'far') this.farEnd = null;
    if (this.target != null && this.disp != null && this.mode === 'live') this.disp += (this.target - this.disp) * (1 - Math.exp(-dt / SMOOTH_NEAR));
  }
  get view() {
    const settled = this.sbuf.length >= 8 ? median(this.sbuf) : null, c = settled ?? this.disp;
    return { mode: this.mode, note: this.cur, cents: this.disp, settled, inTune: settled != null && Math.abs(settled) <= NOTE_OK,
      almost: c != null && Math.abs(c) <= 2 * NOTE_OK, heard: this.heard, db: this.db };
  }
}

// ---------------------------------------------------------------- screen
const SVGNS = 'http://www.w3.org/2000/svg';
const DEG_PER_CENT = 1.4;                     // ±50 cents = ±70°
const CX = 150, CY = 152, R = 128;
// TUNE_SETTLED: 4 degrees a cent inside 10 cents (3 cents = 12 degrees, visible), 0.75 a cent from 10 to 50 (still 70)
const degOf = (c) => (TUNE_SETTLED ? Math.sign(c) * (Math.abs(c) <= 10 ? 4 * Math.abs(c) : 40 + 0.75 * (Math.min(Math.abs(c), 60) - 10)) : c * DEG_PER_CENT);
const polar = (c, r) => { const a = (degOf(c) * Math.PI) / 180; return [CX + r * Math.sin(a), CY - r * Math.cos(a)]; };
const fmtCents = (c) => { const r = Math.round(c); return r === 0 ? '0' : (r > 0 ? '+' : '−') + Math.abs(r); };

function buildGauge(svg, zone = null) {   /* zone: ANY_NOTE's green half-width in cents */
  const add = (tag, attrs, parent = svg) => { const e = document.createElementNS(SVGNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.append(e); return e; };
  const arc = (c1, c2, r) => { const [x1, y1] = polar(c1, r), [x2, y2] = polar(c2, r); return `M${x1.toFixed(1)} ${y1.toFixed(1)} A${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`; };
  svg.innerHTML = '';
  add('path', { d: arc(-50, 50, R), class: 'g-track' });
  if (zone) { add('path', { d: arc(-2 * zone, 2 * zone, R), class: 'g-near' }); add('path', { d: arc(-zone, zone, R), class: 'g-zone' }); } else {
  if (TUNE_SETTLED) add('path', { d: arc(-IN_TUNE, IN_TUNE, R), class: 'g-near' });
  add('path', { d: arc(TUNE_SETTLED ? -IN_TUNE_FINE : -IN_TUNE, TUNE_SETTLED ? IN_TUNE_FINE : IN_TUNE, R), class: 'g-zone' }); }
  const ticks = TUNE_SETTLED ? [-50, -40, -30, -20, -10, -8, -6, -4, -2, 0, 2, 4, 6, 8, 10, 20, 30, 40, 50] : Array.from({ length: 21 }, (_, k) => -50 + 5 * k);
  for (const c of ticks) {
    const major = TUNE_SETTLED ? c % 10 === 0 : c % 10 === 0, [x1, y1] = polar(c, R + 9), [x2, y2] = polar(c, R + (c === 0 ? 24 : major ? 18 : 13));
    add('line', { x1, y1, x2, y2, class: c === 0 ? 'g-tick g-zero' : major ? 'g-tick' : 'g-tick g-minor' });
  }
  // DESIGN_9 (2026-12-11 critique): the labels sit outside the ticks, beyond the needle's tip (R + 14) and clear of the
  // note in the middle, so neither the needle (even pinned at the scale's end) nor a long note name covers "+50" or "+10"
  for (const c of TUNE_SETTLED ? [-50, -10, 10, 50] : [-50, -25, 25, 50]) {
    const [x, y] = polar(c, R + 36);
    add('text', { x, y: y + 5, class: 'g-lab' }).textContent = c > 0 ? `+${c}` : `−${-c}`;
  }
  const g = add('g', { class: 'g-needle' });
  add('line', { x1: CX, y1: CY - R + 16, x2: CX, y2: CY - R - 14, class: 'g-tip' }, g);
  return g;
}

/**
 * The tuner screen. opts: { audioCtx: () => AudioContext, strings: () => [{n, ar, name, midi}], toast }.
 * Elements (index.html #tunerView): #tuCard #tuString #tuLatin #tuNote #tuGauge #tuCents #tuHint
 * #tuMode #tuLevel #tuStrings #tuStart.
 */
export function createTuner({ audioCtx, strings, toast = () => {}, applyTuning = null, refPitch = null, songNotes = null, playTone = null }) {   /* playTone(midi, dur): TUNE_HEAR */   /* songNotes: () => { label, notes } (ANY_NOTE) */
  const $ = (s) => document.querySelector(s);
  const ui = { card: $('#tuCard'), str: $('#tuString'), note: $('#tuNote'), latin: $('#tuLatin'), cents: $('#tuCents'), hint: $('#tuHint'),
    mode: $('#tuMode'), lvl: $('#tuLevel'), list: $('#tuStrings'), btn: $('#tuStart') };
  let needle = buildGauge($('#tuGauge'));
  // TUNE_HEAR (2026-12-11, goal: better than a piano tuner, which plays the target note): "▶ Hear string N" (or the
  // note, in Any note) plays the target in the app's oud sound at the chosen A. The mic is not read while it sounds,
  // so the tuner never takes its own tone for the string. Shown only when there is a target (a locked or heard string).
  const hearBtn = document.createElement('button'); hearBtn.type = 'button'; hearBtn.className = 'btn second wide tu-hear'; hearBtn.hidden = true;
  ui.btn.after(hearBtn);
  let hearTarget = null, muteUntil = -1;
  hearBtn.addEventListener('click', () => {
    if (!hearTarget || !playTone) return;
    const ac = audioCtx(); ac.resume().catch(() => {});
    playTone(hearTarget.midi, 1.8); muteUntil = ac.currentTime + 3.4;   /* (review) an open string's buffer is 2.4 s, then the room's tail and the output delay */
  });
  let lastStr = null, lastNote = null;   /* the last string / note read: the button stays after the reading fades */
  const showHear = (t) => {   /* t: { midi, label } or null */
    hearTarget = t; const k = t && playTone ? t.label : '';
    if (shown.hear !== k) { shown.hear = k; hearBtn.hidden = !k; if (k) hearBtn.innerHTML = `▶ ${k}`; }
  };
  // ANY_NOTE: Open strings | Any note (#tuSeg); Any note hides the strings and the string-only offers
  let anyNote = false;
  const nt = new NoteTracker(), seg = $('#tuSeg'), tip = $('#tunerView .tu-tip');
  function setAny(on) {
    if (!ANY_NOTE || on === anyNote) return;
    anyNote = on; oct = null; pair = null; lastStr = lastNote = null; tr.clear(); nt.reset();
    if (on && songNotes) nt.setNotes(songNotes().notes);
    seg.querySelectorAll('[data-tm]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.tm === 'note') === on)));
    ui.list.hidden = on; if (tip) tip.hidden = on;
    needle = buildGauge($('#tuGauge'), on ? NOTE_OK : null);
    draw(true);
  }
  if (seg) { seg.hidden = !ANY_NOTE || !songNotes; seg.addEventListener('click', (e) => { const b = e.target.closest('[data-tm]'); if (b) setAny(b.dataset.tm === 'note'); }); }
  // A low string the Settings do not expect (owner, 2026-11-28: "strings 5 and 6 don't pick up correctly"; his oud is
  // دو · فا, the default is فا · صول, so his string 6 showed nothing and string 5 showed as string 6). When a steady low
  // note matches another string-6 tuning, offer to switch to it with one tap.
  const fixBtn = document.createElement('button'); fixBtn.type = 'button'; fixBtn.className = 'btn tu-fix'; fixBtn.hidden = true;
  ui.hint.after(fixBtn);
  function lowFix(h) {
    if (h == null || !applyTuning || h > 41.6) return null;
    const S = strings(), s6 = S.find((s) => s.n === 6); if (!s6) return null;
    const k6 = STRING6_OPTIONS.findIndex((o) => Math.abs(o.midi - h) < 0.6);
    if (k6 < 0 || STRING6_OPTIONS[k6].midi === s6.midi) return null;
    const p = TUNING_PRESETS_6.find((q) => q.s6 === k6 && q.s5 === 1) || TUNING_PRESETS_6.find((q) => q.s6 === k6);
    return p ? { s5: p.s5, s6: p.s6, ar: p.ar, low: STRING6_OPTIONS[k6].ar } : { s5: 1, s6: k6, ar: `${STRING6_OPTIONS[k6].ar} · فا`, low: STRING6_OPTIONS[k6].ar };
  }
  // OCTAVE_CHECK (2026-12-11, Abu Rami's عيار after tuning): each low open string against the same note an octave up on
  // a higher string (his three: open ري with ري on string 1, open لا with لا on string 2, open string 5 with string 2).
  // He plays the low one, then the high one; the app hears both and says if they are the same note. An open pair that
  // differs means a string is off; a fretted pair also checks where the finger sits.
  const octBtn = document.createElement('button'); octBtn.type = 'button'; octBtn.className = 'btn second tu-oct'; octBtn.hidden = true;
  octBtn.innerHTML = 'Check the octaves <bdi class="ar">العيار</bdi>';
  fixBtn.after(octBtn);
  // REF_PITCH offer (2026-12-11): Pano Tuner makes you set A = 415/420 by hand (Abu Rami does). Here, when three or more
  // strings each hold steady about the same distance from 440 (within 20 cents of each other, 15+ cents off), the oud is
  // tuned together at another pitch: one tap keeps it there, and the lessons then hear it in tune too.
  const refBtn = document.createElement('button'); refBtn.type = 'button'; refBtn.className = 'btn second tu-refoffer'; refBtn.hidden = true;
  octBtn.before(refBtn);
  const refLab = document.querySelector('#tunerView .tu-ref');
  const devs = new Map();   // string n -> its recent steady readings (cents)
  function refOffer() {
    if (!refPitch) return null;
    const meds = [...devs.values()].filter((a) => a.length >= 12).map(median);
    if (meds.length < 3) return null;
    const mean = meds.reduce((a, b) => a + b, 0) / meds.length;
    if (Math.abs(mean) < 15 || Math.max(...meds) - Math.min(...meds) > 20) return null;
    const hz = Math.round(refPitch.get() * 2 ** (mean / 1200));
    return hz >= 400 && hz <= 452 && hz !== refPitch.get() ? { hz, cents: Math.round(mean), n: meds.length } : null;
  }
  let oct = null;
  const FING = [0, 1, 1, 2, 3, 4];
  function octPairs() {
    const S = [...tr.strings].sort((a, b) => a.midi - b.midi), out = [];
    for (const L of S) {
      if (L.n < 3) continue;
      let best = null;
      for (const H of S) { const d = Math.round(L.midi + 12 - H.midi); if (H.n < L.n && d >= 0 && d <= 5 && (!best || d < best.d)) best = { H, d }; }
      if (best) out.push({ L, H: best.H, d: best.d, ar: nameOf(L.midi + 12).ar });
    }
    return out.sort((a, b) => a.L.n - b.L.n);
  }
  const highWhere = (p) => `string ${p.H.n}${p.d ? ` · finger ${FING[p.d]}` : ' · open'}`;
  octBtn.addEventListener('click', () => {
    if (oct) { oct = null; draw(true); return; }
    const pairs = octPairs(); if (!pairs.length) return;
    tr.lock(null); oct = { pairs, i: 0, stage: 0, s: [], res: [], until: 0 }; draw(true);
  });
  // reads the frame's own pitch: the string tracker folds an octave up into the open string, which is the very note asked for
  function octStep(t, fr) {
    if (!oct || oct.done) return;
    const p = oct.pairs[oct.i];
    if (oct.until) {
      if (t < oct.until) return;
      oct.until = 0; oct.i++; oct.stage = 0; oct.s = [];
      if (oct.i >= oct.pairs.length) oct.done = true;
      draw(true); return;
    }
    const c1 = fr.db > tr.floor + 5 && fr.db > -70 ? fr.cands.find((c) => c.k === 1 && c.d < 0.2) : null, m = c1 ? midiRef(c1.f) : null;
    if (oct.stage === 0) {
      if (m != null && Math.abs(m - p.L.midi) < 0.7) oct.s.push(m);
      if (oct.s.length >= 20) { oct.low = median(oct.s.slice(-20)); oct.stage = 1; oct.s = []; draw(true); }
    } else {
      if (m != null && Math.abs(m - oct.low - 12) < 0.7) oct.s.push(m);
      if (oct.s.length >= 20) {
        const c = Math.round((median(oct.s.slice(-20)) - oct.low - 12) * 100), ok = Math.abs(c) <= 12;
        oct.res.push(ok);
        oct.msg = ok ? `✓ Same note: strings ${p.L.n} and ${p.H.n} agree`
          : p.d === 0 ? `String ${p.H.n} is ${Math.abs(c)}¢ ${c < 0 ? 'low: tighten it' : 'high: loosen it'}`
          : `${Math.abs(c)}¢ ${c < 0 ? 'low: finger a little toward the body' : 'high: finger a little toward the pegs'} (or string ${p.H.n} is ${c < 0 ? 'low' : 'high'})`;
        oct.cents = c; oct.until = t + 2.8; draw(true);
      }
    }
  }
  function octDraw() {
    if (oct.done) {
      const k = oct.res.filter(Boolean).length;
      return { str: 'Octave check', note: k === oct.res.length ? '✓' : `${k}/${oct.res.length}`, latin: '', hint: k === oct.res.length ? 'All octaves match. Your oud is in tune.' : `${k} of ${oct.res.length} match. Tune the string it named, then check again.` };
    }
    const p = oct.pairs[oct.i], head = `Octave ${oct.i + 1} of ${oct.pairs.length}`;
    if (oct.until) return { str: head, note: p.ar, latin: '', hint: oct.msg };
    if (oct.stage === 0) return { str: head, note: p.L.ar, latin: latinName(p.L.midi), hint: `Play open string ${p.L.n} and let it ring` };
    return { str: head, note: p.ar, latin: latinName(p.L.midi + 12), hint: `Now the same note higher: ${highWhere(p)}` };
  }
  const tr = new StringTracker(strings());
  let heardAny = false, gen = 0, active = false, stream = null, nodes = [], an = null, buf = null, raf = 0, lastA = 0, silentSince = null, shown = {};
  const log = [];

  const set = (key, elm, prop, val) => { if (shown[key] !== val) { shown[key] = val; elm[prop] = val; } };

  function chips() {
    const v = tr.view, ul = ui.list;
    ul.innerHTML = '';
    // Design D (2026-11-27): the strings drawn as the neck, string 6 on top and string 1 at the bottom like the lesson
    // neck; the string being tuned glows (brass, green when in tune); a ✓ stays on every string heard in tune this session
    for (const s of [...tr.strings].sort((a, b) => b.n - a.n)) {
      const on = v.string && v.string.midi === s.midi && v.mode !== 'wait';   // two strings may share a pitch
      const cls = ['tstr', on ? (v.inTune ? 'ok' : 'off') : '', tr.locked === s.n ? 'lock' : '', tunedNow.has(s.n) ? 'tuned' : ''].join(' ').trim();
      const li = document.createElement('li');
      li.innerHTML = `<button type="button" class="${cls}" data-n="${s.n}" aria-pressed="${tr.locked === s.n}" aria-label="String ${s.n}, ${latinName(s.midi)}${tunedNow.has(s.n) ? ', in tune' : ''}">` +
        `<span class="tn">${s.n}</span><span class="tline" aria-hidden="true"></span><span class="ar">${s.ar}</span><i>${latinName(s.midi)}</i><b class="tok" aria-hidden="true">${tunedNow.has(s.n) ? '✓' : ''}</b></button>`;
      ul.append(li);
    }
    shown.chips = chipKey();
  }
  const tunedNow = new Set();
  let pair = null;   // TUNE_PAIRS: { midi, plucks: [{ onset, v }] } of the course being tuned   // strings heard in tune since the tuner started (session only)
  const chipKey = () => { const v = tr.view; return `${tr.strings.map((s) => s.midi).join()}|${tr.locked}|${v.mode !== 'wait' && v.string ? v.string.n : ''}|${v.inTune}|${[...tunedNow].join()}`; };
  ui.list.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-n]'); if (!b) return;
    const n = +b.dataset.n;
    tr.lock(tr.locked === n ? null : n);
    draw(true);
  });

  function drawNote() {   /* ANY_NOTE */
    const v = nt.view, n = v.note, live = v.mode === 'live' || v.mode === 'hold', label = songNotes ? songNotes().label : '';
    set('state', ui.card.dataset, 'state', !active ? 'off' : live ? (v.inTune ? 'ok' : v.almost ? 'near' : 'far') : v.mode === 'far' ? 'other' : 'wait');
    set('held', ui.card.dataset, 'held', String(v.mode === 'hold'));
    set('mode', ui.mode, 'textContent', 'Any note');
    if (refPitch && refLab) set('refLab', refLab, 'textContent', `A4 = ${refPitch.get()} Hz`);
    let str = ' ', note = '—', latin = '', cents = '', hint;
    if (!active) hint = `Tap Start, then play a note of ${label}`;
    else if (live) {
      const rc = v.settled ?? v.cents, r = Math.round(rc), open = !n.finger;
      str = n.name.replace(/ \((high|low)\)$/, ''); note = n.ar; latin = n.string ? (open ? `open string ${n.string}` : `string ${n.string} · finger ${n.finger}`) : '';
      cents = `${fmtCents(rc)}¢`;
      const up = open ? 'tighten' : 'slide toward the body', down = open ? 'loosen' : 'slide toward the pegs';
      hint = v.inTune ? '✓ In tune' : v.settled == null && v.almost ? 'Let it ring…' : r < 0 ? `↑ Too low · ${up}` : `↓ Too high · ${down}`;
      if (v.mode === 'hold') hint = `Last reading · ${hint.replace('✓ ', '')}`;
    } else if (v.mode === 'far') {
      str = 'Not a note of this song'; note = v.heard != null ? nameOf(v.heard).ar : '—'; latin = v.heard != null ? latinName(v.heard) : '';
      hint = `Play a note of ${label}`;
    } else {
      hint = `Play a note of ${label}`;
      if (!heardAny && silentSince != null && tr.lastT != null && tr.lastT - silentSince > 3) hint = 'No sound from the mic. Check Safari → aA → Website Settings → Microphone';
    }
    set('str', ui.str, 'textContent', str); set('note', ui.note, 'textContent', note); set('latin', ui.latin, 'textContent', latin);
    set('cents', ui.cents, 'textContent', cents); set('hint', ui.hint, 'textContent', hint);
    if (shown.ob !== 'any') { shown.ob = 'any'; octBtn.hidden = true; refBtn.hidden = true; fixBtn.hidden = true; shown.ref = shown.fix = 'any'; }
    const deg = live && v.cents != null ? degOf(Math.max(-50, Math.min(50, v.cents))) : 0, tf = `rotate(${deg.toFixed(2)} ${CX} ${CY})`;
    if (shown.tf !== tf) { shown.tf = tf; needle.setAttribute('transform', tf); }
    const lvs = `${((active ? Math.max(0, Math.min(1, (v.db + 80) / 55)) : 0) * 100).toFixed(0)}%`;
    if (shown.lv !== lvs) { shown.lv = lvs; ui.lvl.style.width = lvs; }
    set('btn', ui.btn, 'textContent', active ? '■ Stop tuner' : '🎤 Start tuner');
    if (n) lastNote = n;
    const hn = active ? lastNote : null;
    showHear(hn ? { midi: hn.midi, label: `Hear <bdi class="ar">${hn.ar}</bdi>` } : null);
    return deg;
  }
  function draw(force) {
    if (force) shown = {};
    if (anyNote) return drawNote();
    const v = tr.view, s = v.string, live = v.mode === 'live' || v.mode === 'hold';
    // TUNE_PAIRS: each pluck's settled reading (a new pick = a new pluck), the last two per course
    const paired = TUNE_PAIRS && TUNE_SETTLED && s && tr.strings.some((x) => x.midi === s.midi && x.n <= 5);
    if (paired && active && !oct && v.mode === 'live' && v.settled != null) {
      if (!pair || pair.midi !== s.midi) pair = { midi: s.midi, plucks: [] };
      const last = pair.plucks[pair.plucks.length - 1];
      if (!last || last.onset !== tr.onsetT) { pair.plucks.push({ onset: tr.onsetT, v: v.settled }); if (pair.plucks.length > 2) pair.plucks.shift(); } else last.v = v.settled;
    }
    const pairOk = !paired || (pair && pair.midi === s.midi && pair.plucks.length === 2 && pair.plucks.every((q) => Math.abs(q.v) <= IN_TUNE_FINE + 1) && Math.abs(pair.plucks[0].v - pair.plucks[1].v) <= PAIR_GAP);
    if (active && v.mode === 'live' && v.inTune && s && pairOk) tr.strings.filter((x) => x.midi === s.midi).forEach((x) => tunedNow.add(x.n));
    else if (TUNE_SETTLED && active && v.mode === 'live' && s && v.settled != null && Math.abs(v.settled) > TICK_LOSE) tr.strings.filter((x) => x.midi === s.midi).forEach((x) => tunedNow.delete(x.n));
    if (active && !oct && v.mode === 'live' && s && tr.target != null && tr.buf.length >= 3) {   // REF_PITCH: steady readings per string
      const a = devs.get(s.n) || []; a.push(tr.target); if (a.length > 40) a.shift(); devs.set(s.n, a);
    }
    const state = !active ? 'off' : oct ? (oct.done ? (oct.res.every(Boolean) ? 'ok' : 'near') : oct.until ? (Math.abs(oct.cents) <= 12 ? 'ok' : 'far') : 'near') : live ? (v.inTune ? 'ok' : Math.abs(v.cents) <= 30 ? 'near' : 'far') : v.mode === 'far' ? 'other' : 'wait';
    set('state', ui.card.dataset, 'state', state);
    set('held', ui.card.dataset, 'held', String(v.mode === 'hold'));
    set('mode', ui.mode, 'textContent', tr.locked ? `🔒 String ${tr.locked}` : 'Auto');
    if (refPitch && refLab) set('refLab', refLab, 'textContent', `A4 = ${refPitch.get()} Hz`);   // REF_PITCH
    let str = '', note = '', latin = '', cents = '', hint = '', fix = null;
    if (!active) {
      const L = tr.locked && tr.strings.find((x) => x.n === tr.locked);
      str = L ? `String ${L.n}` : ' '; note = L ? L.ar : '—'; latin = L ? latinName(L.midi) : '';
      hint = L ? `Tap Start, then play string ${L.n}` : 'Tap Start, then play one open string';
    } else if (live) {
      str = `String ${tr.strings.filter((x) => x.midi === s.midi).map((x) => x.n).join(' or ')}`;
      note = s.ar; latin = latinName(s.midi);
      const rc = TUNE_SETTLED && v.settled != null ? v.settled : v.cents;
      cents = `${fmtCents(rc)}¢`;
      const r = Math.round(rc);
      hint = v.inTune ? '✓ In tune' : r < 0 ? (r < -50 ? '↑ Far too low · tighten' : '↑ Too low · tighten') : r > 50 ? '↓ Far too high · loosen' : '↓ Too high · loosen';
      if (TUNE_SETTLED && !v.inTune && v.almost) hint = v.settled == null ? 'Let it ring…' : r < 0 ? '↑ Almost · tighten a hair' : '↓ Almost · loosen a hair';
      if (TUNE_PAIRS && v.inTune && v.mode === 'live' && pair && pair.midi === s.midi && tr.strings.some((x) => x.midi === s.midi && x.n <= 5)) {
        const P = pair.plucks, gap = P.length === 2 ? Math.round(Math.abs(P[0].v - P[1].v)) : null;
        // the earlier pluck may be this same string before the peg was turned: never say which string it was
        if (P.length < 2 || Math.abs(P[0].v) > IN_TUNE_FINE + 1) hint = '✓ In tune · now pluck the other string of the pair';
        else if (gap > PAIR_GAP) hint = `✓ In tune · the pair is ${gap}¢ apart: match the other string`;
        else hint = '✓ Both plucks in tune';   // two plucks of one string pass too: the tuner cannot tell the two strings apart
      }
      if (v.mode === 'hold') hint = `Last reading · ${hint.replace('✓ ', '')}`;
    } else if (v.mode === 'far') {
      str = 'Not an open string';
      note = v.heard != null ? nameOf(v.heard).ar : '—'; latin = v.heard != null ? latinName(v.heard) : '';
      hint = 'Play one open string';
    } else {
      const L = tr.locked && tr.strings.find((x) => x.n === tr.locked);
      str = L ? `String ${L.n}` : ' ';
      note = L ? L.ar : '—'; latin = L ? latinName(L.midi) : '';
      hint = L ? `Play string ${L.n}` : 'Play one open string';
      if (!heardAny && silentSince != null && tr.lastT != null && tr.lastT - silentSince > 3) hint = 'No sound from the mic. Check Safari → aA → Website Settings → Microphone';
    }
    if (active && oct) { const o = octDraw(); str = o.str; note = o.note; latin = o.latin; hint = o.hint; cents = oct.until && oct.cents != null ? `${fmtCents(oct.cents)}¢` : ''; }
    set('str', ui.str, 'textContent', str);
    set('note', ui.note, 'textContent', note);
    set('latin', ui.latin, 'textContent', latin);
    set('cents', ui.cents, 'textContent', cents);
    if (active && !live && !oct) {
      fix = lowFix(tr.lowHeard != null ? tr.lowHeard : v.mode === 'far' ? v.heard : null);
      if (fix) hint = `Sounds like low ${fix.low} on string 6`;
    }
    set('hint', ui.hint, 'textContent', hint);
    const ob = !active ? 'hide' : oct ? (oct.done ? 'again' : 'stop') : tunedNow.size >= tr.strings.length ? 'ready' : 'show';
    if (shown.ob !== ob) {
      shown.ob = ob; octBtn.hidden = ob === 'hide'; octBtn.classList.toggle('primary', ob === 'ready'); octBtn.classList.toggle('second', ob !== 'ready');
      octBtn.innerHTML = ob === 'stop' ? 'Stop the octave check' : ob === 'again' ? 'Back to tuning' : 'Check the octaves <bdi class="ar">العيار</bdi>';
    }
    const ro = active && !oct ? refOffer() : null, rk = ro ? `${ro.hz}` : '';
    if (shown.ref !== rk) {
      shown.ref = rk; refBtn.hidden = !ro;
      if (ro) {
        refBtn.innerHTML = `All ${ro.n} strings are ${Math.abs(ro.cents)}¢ ${ro.cents < 0 ? 'low' : 'high'} together · keep it: A = ${ro.hz} Hz`;
        refBtn.onclick = () => { refPitch.set(ro.hz); devs.clear(); tr.clear(); shown = {}; toast(`Tuning pitch A = ${ro.hz} Hz. The tuner and the lessons follow it; 440 is in Settings.`, 4500); };
      }
    }
    const fk = fix ? `${fix.s5}/${fix.s6}` : '';
    if (shown.fix !== fk) {
      shown.fix = fk; fixBtn.hidden = !fix;
      if (fix) { fixBtn.innerHTML = `Use <b dir="rtl">${fix.ar}</b> tuning`; fixBtn.onclick = () => { applyTuning(fix); fixBtn.hidden = true; }; }
    }
    const deg = oct ? (oct.until && oct.cents != null ? degOf(Math.max(-50, Math.min(50, oct.cents))) : 0)
      : live && v.cents != null ? degOf(Math.max(-50, Math.min(50, v.cents))) : 0;
    const tf = `rotate(${deg.toFixed(2)} ${CX} ${CY})`;
    if (shown.tf !== tf) { shown.tf = tf; needle.setAttribute('transform', tf); }
    const lv = active ? Math.max(0, Math.min(1, (v.db + 80) / 55)) : 0;
    const lvs = `${(lv * 100).toFixed(0)}%`;
    if (shown.lv !== lvs) { shown.lv = lvs; ui.lvl.style.width = lvs; }
    if (shown.chips !== chipKey()) chips();
    set('btn', ui.btn, 'textContent', active ? '■ Stop tuner' : '🎤 Start tuner');
    if (s && v.mode !== 'wait') lastStr = s;
    { const L = tr.locked ? tr.strings.find((x) => x.n === tr.locked) : active ? lastStr : null;   /* TUNE_HEAR */
      showHear(L && !oct ? { midi: L.midi, label: `Hear string ${L.n}` } : null); }
    return deg;
  }

  function loop(now) {
    if (!active) return;
    raf = requestAnimationFrame(loop);
    const ac = audioCtx(), t = ac.currentTime;
    if (ac.state !== 'running' && now - (loop.res || 0) > 1000) { loop.res = now; ac.resume().catch(() => {}); }
    if (now - lastA >= 15) {                     // ≤ ~60 analyses a second, even on 120 Hz screens
      lastA = now;
      an.getFloatTimeDomainData(buf);
      const fr = analyzeFrame(buf, ac.sampleRate);
      if (t < muteUntil) { fr.cands = []; fr.db = -120; }   /* TUNE_HEAR: its own tone is not a reading */
      if (anyNote) { nt.push(fr, t); nt.tick(t); tr.lastT = t; } else tr.push(fr, t);   /* ANY_NOTE */
      if (t >= muteUntil) { if (fr.db < -110) silentSince ??= t; else { silentSince = null; heardAny = true; } }   /* (review) its own tone's mute is not a silent mic */
      if (!anyNote) { tr.tick(t); octStep(t, fr); }
      const deg = draw();
      const v = tr.view;
      if (log.length < 30000) log.push({ t: +t.toFixed(3), db: +fr.db.toFixed(1), mode: v.mode, n: v.string ? v.string.n : 0,
        cents: v.cents == null ? null : +v.cents.toFixed(2), target: tr.target == null ? null : +tr.target.toFixed(2), inTune: v.inTune, deg: +deg.toFixed(2),
        raw: fr.cands.map((c) => [+hzToMidi(c.f).toFixed(3), +c.d.toFixed(3), c.k]) });
    } else { if (anyNote) nt.tick(t); else tr.tick(t); draw(); }
  }

  async function start() {
    if (active) { stop(); return; }
    const my = ++gen, ac = audioCtx();
    const resumed = ac.resume().catch(() => {});  // in the tap itself: iOS only starts audio from a gesture
    let s;
    try {
      s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } });
    } catch (_) { if (my === gen) toast('Microphone blocked. On iPhone: "aA" → Website Settings → Microphone → Allow.'); return; }
    await resumed;
    if (my !== gen) { s.getTracks().forEach((t) => t.stop()); return; }
    if (ac.state !== 'running') { try { await ac.resume(); } catch (_) {} }
    stream = s;
    const src = ac.createMediaStreamSource(stream);
    const mk = (type, f) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = 0; return b; };
    const hp = mk('highpass', 45), lp1 = mk('lowpass', 1000), lp2 = mk('lowpass', 1000);
    an = ac.createAnalyser();
    let size = 2048; while (size < frameSize(ac.sampleRate)) size *= 2;
    an.fftSize = Math.min(32768, size); an.smoothingTimeConstant = 0;
    buf = new Float32Array(an.fftSize);
    const sink = ac.createGain(); sink.gain.value = 0;    // keeps the graph pulling on Safari, silently
    src.connect(hp).connect(lp1).connect(lp2).connect(an).connect(sink).connect(ac.destination);
    nodes = [src, hp, lp1, lp2, an, sink];
    tr.setStrings(strings()); tr.reset(); nt.reset(); if (anyNote && songNotes) nt.setNotes(songNotes().notes); log.length = 0; silentSince = null; heardAny = false; tunedNow.clear(); devs.clear(); pair = null;
    active = true; lastA = 0;
    draw(true);
    raf = requestAnimationFrame(loop);
  }

  function stop() {
    gen++;
    if (!active) return;
    active = false; cancelAnimationFrame(raf);
    nodes.forEach((n) => { try { n.disconnect(); } catch (_) {} }); nodes = [];
    if (stream) stream.getTracks().forEach((t) => t.stop());
    stream = null; an = null;
    tr.reset(); nt.reset(); oct = null; lastStr = lastNote = null; muteUntil = -1; draw(true);
  }

  function render() { tr.setStrings(strings()); if (anyNote && songNotes) nt.setNotes(songNotes().notes); draw(true); }

  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') stop(); });
  render();
  return { start, stop, render, get active() { return active; }, tracker: tr, notes: nt, setAny, log };
}
