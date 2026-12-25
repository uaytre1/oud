// Tuner: hears one open string, finds which of the six it is, and shows how far it is from the right
// pitch (A4 = 440 Hz or the chosen A; green within 3 cents on the settled reading, amber to 10, red beyond).
//
// It has its own pitch analysis on the mic (an AnalyserNode behind two native low-pass filters), so it
// does not depend on the lesson detector's gates. The pure parts (analyzeFrame, StringTracker) use no
// DOM, so they can also be run on WAV files in Node.
//
// Why not plain YIN + nearest note: a phone mic barely hears the fundamental of the low strings
// (F2 87 Hz, G2 98 Hz), so YIN often locks onto the 2nd harmonic and reads an octave up. Each frame
// therefore offers a few period candidates (YIN's pick, its double, triple and half), and the tracker
// scores them against the strings the oud actually has, preferring the string already ringing.

import { nameOf, STRING5_OPTIONS, STRING6_OPTIONS, TUNING_PRESETS_6 } from './notes.js';
import { word } from './words.js';   // PLAIN_WORDS
import { DOZAN, REF_MIN, REF_MAX } from './ref-tuning.js';
import { micHelp } from './audio.js';   // MIC_WHY: one wording for every mic failure (review T4)
import { note as noteErr } from './errlog.js';   // ERRLOG (review T3)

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
// first green pluck the hint says "Pluck it once more to confirm" (2026-12-12: it cannot tell the two strings of a course
// apart, so it no longer asks for "the other string of the pair").
export const TUNE_PAIRS = true, PAIR_GAP = 3;
// TUNE_QUICK (2026-12-19, the owner: "make it as quick as a tuning page"; measured: the needle already follows within
// 0-100 ms, but the verdict waited about 0.4 s after every pluck): the settled reading starts 0.12 s after the pick and needs
// 6 readings, so the verdict comes after about 0.2 s; the 3-cent green and the pair check are unchanged. OFF: false.
export const TUNE_QUICK = true;
// CALM_DIP (25 December 2026, a fourth fresh reviewer: 15 of 2,254 plucks that were in tune flashed "Tighten" for 0.03 to 0.4 s, for 4 to 9 cents): a ringing string's pitch dips a little by
// itself. Within one pluck, a string that was in tune stays in tune while the dip is under DIP_MAX cents and shorter than DIP_S; a peg that is turned goes further or stays. OFF (false) = build 983.
export const CALM_DIP = true, DIP_MAX = 10, DIP_S = 0.6;
export class Calm {
  constructor() { this.at = null; this.ok = null; this.out = null; }
  /** settled: the settled reading in cents (null: none), t: now, at: when this pluck began, n: the string. Gives the reading to show */
  see(settled, t, at, n) {
    if (!CALM_DIP) return settled;
    if (this.at !== at || this.n !== n) { this.at = at; this.n = n; this.ok = null; this.out = null; }
    if (settled == null) return settled;
    if (Math.abs(settled) <= IN_TUNE_FINE) { this.ok = settled; this.out = null; return settled; }
    if (this.ok == null || Math.abs(settled) >= DIP_MAX) { this.ok = null; this.out = null; return settled; }
    if (this.out == null) this.out = t;
    if (t - this.out < DIP_S) return this.ok;
    this.ok = null; return settled;
  }
}
export const TUNE_SETTLED = true, IN_TUNE_FINE = 3, TICK_LOSE = 5, SETTLE_SKIP = TUNE_QUICK ? 0.12 : 0.25, SETTLE_N = TUNE_QUICK ? 6 : 12;
// TUNE_HALF_CHECK (2026-12-20, real user video at A = 392 Hz): YIN's k=2 (half-frequency) rescue helps a phone mic hear
// low strings (F2 87 Hz, G2 98 Hz), but without an odd-harmonic check it mistook a 200-cent-flat String 2 (F3 174.5 Hz)
// for an in-tune String 6 (F2 87.3 Hz, green!). A real low string keeps odd multiples (1f, 3f, 5f) even when bass-cut
// (-3..-11 dB vs even 2f, 4f); a fake half-frequency has none (-23..-46 dB). Reject k=2 below HALF_ODD_DB.
export const TUNE_HALF_CHECK = true, HALF_ODD_DB = -18;
// TUNE_THIRD_CHECK (23 December 2026): the same for k=3 on a tapped string. String 6 فا is 19 half steps under string 1 دو, so three periods of دو
// look like فا: tap string 6, pluck string 1, and string 6 got its tick (10 of 180 pairs of tapped and plucked string, made tones and real plucks).
// A real low string has partials that are no multiple of 3 (60 readings of real low plucks: 2 % under -8 dB, also with the bass cut or in noise;
// false ones: half under -15 to -27). "That was string 1" now sees through both false low readings. OFF (false) = before.
export const TUNE_THIRD_CHECK = true, THIRD_OWN_DB = -9;
const falseLow = (c) => c.oddDb != null && (c.k === 2 ? TUNE_HALF_CHECK && c.oddDb < HALF_ODD_DB : TUNE_THIRD_CHECK && c.oddDb < THIRD_OWN_DB);
// TUNE_PAIR_BEAT (2026-12-20, real user video): strumming both strings of a paired course (1-5) together when they are
// 15-30 cents apart averages onto the middle and shows green on a normal tuner while clashing audibly. Track narrowband
// levels at f and 2f during a pluck; repeated deep dips (BEAT_PROM dB) or one deep cancellation cycle (BEAT_DEEP dB)
// at a beat rate matching 10-55 cents marks the pair as clashing so it never ticks green and asks to tune one string at a time.
// Checked on 162 real plucks (22 Dec): one dip pair alone also came from bass-cut sound (12 of 66), and readings of 40 cents and more were
// false. So the cap is 35 cents and the same gap must come twice in a row (BEAT_REPEAT: within a quarter of an octave of each other).
// BEAT_HOLD: a wobbling pair swells again and looks like a new pluck; the warning stays 1.5 s, and after such a swell or a new
// pluck until the string has rung BEAT_CLEAR s without a wobble (it flashed and went back to "in tune" before).
export const TUNE_PAIR_BEAT = true, BEAT_PROM = 8.5, BEAT_MIN_C = 13, BEAT_MAX_C = 35, BEAT_REPEAT = 0.25, BEAT_HOLD = 1.5, BEAT_CLEAR = 1;
// TUNE_NEW (24 December 2026): the shelved one-pluck tuner of 22 December joined with today's. All false = build 940.
// PLUCK: a pluck belongs to the string that is NEW in the sound after the pick, not to what rings; nothing else is named or ticked until the next pick.
// WHOLE (needs PLUCK): the pitches heard so far say which string a sound is on an oud that lies low as a whole; a command only when the direction is sure.
// LEAD: "Guide me string by string" goes on to the next string by itself after a tick.
// To try them on a page: localStorage 'oudcoach.tune' = 'PLUCK,WHOLE,LEAD', then reload.
export const TUNE_NEW = { PLUCK: true, WHOLE: true, LEAD: false };
try { const w = (localStorage.getItem('oudcoach.tune') || '').split(','); for (const k in TUNE_NEW) if (w.includes(k)) TUNE_NEW[k] = true; } catch (_) { /* no storage (Node, private mode) */ }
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
const MIN_F = 55, MIN_F_LOW = 49, MAX_F = 1100;                  // period search range (open strings are 73–262 Hz; WHOLE: a low دو three half steps down is 55)
const DEC_RATE = 12000;                          // YIN runs on a copy decimated to about this rate
const WIN = 0.042;                               // integration window, seconds
const geo = (sr) => {
  const D = Math.max(1, Math.round(sr / DEC_RATE)), fs = sr / D;
  const tMax = Math.ceil(fs / (TUNE_NEW.WHOLE ? MIN_F_LOW : MIN_F)) + 2, tMin = Math.max(2, Math.floor(fs / MAX_F)), W = Math.round(WIN * fs);
  return { D, fs, tMax, tMin, W, n: W + tMax + 2 };
};
/** Samples analyzeFrame needs (use an AnalyserNode with at least this fftSize). */
export function frameSize(sr) { const g = geo(sr); return Math.max(g.n * g.D, g.W * g.D + (g.tMax + 2) * g.D + 4); }

let scratch = { y: null, d: null, h: null };
function toneMag(y, fs, f) {
  const n = y.length;
  if (!n || f <= 0 || f >= fs * 0.49) return 0;
  if (!scratch.h || scratch.h.length !== n) scratch.h = Float64Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1)));
  const h = scratch.h, w = (2 * Math.PI * f) / fs, coeff = 2 * Math.cos(w);
  let s1 = 0, s2 = 0;
  for (let i = 0; i < n; i++) { const s0 = y[i] * h[i] + coeff * s1 - s2; s2 = s1; s1 = s0; }
  return Math.sqrt(Math.max(0, s1 * s1 + s2 * s2 - coeff * s1 * s2)) / (n * 0.5);
}
function halfOddDb(y, fs, fLow) {
  const odd = Math.max(toneMag(y, fs, fLow), toneMag(y, fs, 3 * fLow), toneMag(y, fs, 5 * fLow));
  const even = Math.max(toneMag(y, fs, 2 * fLow), toneMag(y, fs, 4 * fLow));
  return 20 * Math.log10((odd + 1e-12) / (even + 1e-12));
}
function thirdOddDb(y, fs, fLow) {
  const own = Math.max(...[1, 2, 4, 5].map((h) => toneMag(y, fs, h * fLow))), of3 = Math.max(toneMag(y, fs, 3 * fLow), toneMag(y, fs, 6 * fLow));
  return 20 * Math.log10((own + 1e-12) / (of3 + 1e-12));
}
export function beatClash(b1, b2, f0) {
  if (!f0 || f0 < 50) return null;
  const span = (pts) => { if (!pts || pts.length < 10) return 0; let lo = Infinity, hi = -Infinity; for (const [, v] of pts) { if (v < lo) lo = v; if (v > hi) hi = v; } return hi - lo; };
  // A real detuned pair beats at 2*f0 twice as fast as at f0; a noisy/weak fundamental with a flat 2nd harmonic is never a pair clash
  if (span(b2) < 4.5) return null;
  const check = (pts, h) => {
    if (!pts || pts.length < 14) return null;
    const troughs = [];
    for (let i = 2; i < pts.length - 2; i++) {
      const v = pts[i][1], ti = pts[i][0];
      if (v <= pts[i - 1][1] && v < pts[i + 1][1] && v <= pts[i - 2][1] && v <= pts[i + 2][1]) {
        let li = i - 1; while (li > 0 && ti - pts[li][0] < 0.65) li--;
        let ri = i + 1; while (ri < pts.length - 1 && pts[ri][0] - ti < 0.65) ri++;
        let lp = li; for (let j = li + 1; j < i; j++) if (pts[j][1] > pts[lp][1]) lp = j;
        let rp = i + 1; for (let j = i + 2; j <= ri; j++) if (pts[j][1] > pts[rp][1]) rp = j;
        if (pts[lp][1] < -12 || pts[rp][1] < -12) continue;   // buried partial, not the dominant harmonic
        const prom = Math.min(pts[lp][1] - v, pts[rp][1] - v);
        if (prom >= BEAT_PROM) {
          if (troughs.length && ti - troughs[troughs.length - 1].t < 0.08) {
            if (v < troughs[troughs.length - 1].v) troughs[troughs.length - 1] = { t: ti, v, prom };
          } else troughs.push({ t: ti, v, prom });
        }
      }
    }
    const gaps = [];
    for (let k = 0; k + 1 < troughs.length; k++) {
      const g = troughs[k + 1].t - troughs[k].t, c = g >= 0.09 ? 1731.2 / (h * f0 * g) : 0;
      if (c >= BEAT_MIN_C && c <= BEAT_MAX_C) gaps.push({ c, prom: Math.min(troughs[k].prom, troughs[k + 1].prom) });
    }
    for (let k = 0; k + 1 < gaps.length; k++) {
      const a = gaps[k], b = gaps[k + 1];
      if (Math.abs(Math.log2(a.c / b.c)) < BEAT_REPEAT) return { cents: Math.round((a.c + b.c) / 2), depth: Math.round(Math.min(a.prom, b.prom) * 10) / 10 };
    }
    return null;
  };
  return check(b1, 1) || check(b2, 2);
}
/**
 * Pitch of the newest samples. x: Float32Array, already low-passed below ~2 kHz. sr: sample rate.
 * Returns { db, clarity, cands: [{ f, d, k }] }: d is YIN's dip (0 = perfectly periodic) and
 * k says which multiple of YIN's own pick the candidate is.
 */
export function analyzeFrame(x, sr) {
  const { D, fs, tMax, tMin, W, n } = geo(sr), N = x.length;
  let ss = 0;
  for (let i = N - W * D; i < N; i++) ss += x[i] * x[i];
  const db = 10 * Math.log10(ss / (W * D) + 1e-20);
  if (db < -110) return { db, clarity: 0, cands: [] };
  if (!scratch.y || scratch.y.length !== n) scratch = { y: new Float32Array(n), d: new Float32Array(tMax + 2), h: null };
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
    const lag = refine(x, frac * D, D, W * D), f = sr / lag;
    const cand = { f, d: d[b], k };
    if (k === 2) cand.oddDb = halfOddDb(y, fs, f); else if (k === 3 && TUNE_THIRD_CHECK) cand.oddDb = thirdOddDb(y, fs, f);
    cand.l1 = 20 * Math.log10(toneMag(y, fs, f) + 1e-12);
    cand.l2 = 20 * Math.log10(toneMag(y, fs, 2 * f) + 1e-12);
    cands.push(cand);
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

// ---- PLUCK: which string was PLUCKED = what is new in the sound after the pick
// The period reader above names whatever rings: after high صول an octave string ringing along, or two strings ringing together
// that share a deeper period (صول with دو reads as a low دو nobody played). So the pick itself is looked at: the sound map
// (85 ms, steps of 12 Hz) after the pick, minus three times the map from just before it, is matched with the partials of every
// pitch from 33 to 66.5. Prototype on a third of the open real plucks: right string 94-97 % at 0.16-0.2 s, also with another
// string ringing as loud or twice as loud (build 927's own reading: 24 of 36).
// Who was plucked is a vote, not one moment (23 December: 8 short, scraped or doubled plucks were lost). From VOTE_FROM s after the pick every
// frame says which pitch is new; the steadiest answer has it, a loud frame counts more (a slow attack: 0.1 s of scrape before the string). The period reader is the second witness: a pluck ALONE dB above all before it is
// named early when both agree, or when the period is very clear for 5 frames and the map said the same twice (alone it can sit an octave too high); a period that stays on the last string's pitch through a
// new pick is that string again. When the vote is empty at LOOSE_AT the period reader names it, without credit for a tick.
const VOTE_FROM = 0.03, ALONE = 15, OWN_EARLY = 0.06, LOOSE_AT = 0.16, CLOSE = 1.2, CLEAR = 0.15, SOLID = 0.08;
const LOW_TILL = 0.3, LOW_LOOKS = 5;
const NEW_SURE = 0.7, NEW_LOUD = -2, OWN_PARTS = -10;   // PICK_AHEAD, a pick without a jump in loudness: how well the rest fits a string, how loud it is on that string's partials against what was carried on (dB)
const OWN_AT = 0.16, OWN_LAST = 0.5, OWN_NEAR = 1, SOFT_NEAR = 1.2, CLICK_MIN = 9, CLICK_SURE = 16, JUMP_SURE = 14;   // s after the pick; semitones round the plucked pitch; dB above 2 kHz (twice); dB without a click
const MAP_N = 1024, MAP_TOP = 1100, PICK_LO = 33, PICK_LOW = 31.5, PICK_HI = 66.5, NEW_OVER = 3;
let tw = null;
/** Power per bin (bins of sr / D / 1024 Hz up to 1.1 kHz) of the newest 1024 decimated samples. */
export function soundMap(x, sr) {
  const { D, fs } = geo(sr), n = MAP_N, N = x.length;
  if (!tw || tw.n !== n) { tw = { n, c: new Float64Array(n / 2), s: new Float64Array(n / 2), h: Float64Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1))), re: new Float64Array(n), im: new Float64Array(n) }; for (let i = 0; i < n / 2; i++) { tw.c[i] = Math.cos((2 * Math.PI * i) / n); tw.s[i] = -Math.sin((2 * Math.PI * i) / n); } }
  const { re, im, c, s, h } = tw;
  for (let i = 0; i < n; i++) { const j = N - (n - i) * D; re[i] = j >= 0 ? x[j] * h[i] : 0; im[i] = 0; }
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { const q = re[i]; re[i] = re[j]; re[j] = q; } }
  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1, step = n / len;
    for (let i = 0; i < n; i += len) for (let k = 0; k < half; k++) {
      const u = i + k, v = u + half, a = c[k * step], b = s[k * step], tr = re[v] * a - im[v] * b, ti = re[v] * b + im[v] * a;
      re[v] = re[u] - tr; im[v] = im[u] - ti; re[u] += tr; im[u] += ti;
    }
  }
  const hz = fs / n, p = new Float64Array(Math.ceil(MAP_TOP / hz) + 2), g = 4 / (n * n);
  for (let i = 0; i < p.length; i++) p[i] = (re[i] * re[i] + im[i] * im[i]) * g;
  p.hz = hz;
  return p;
}
/** The pitch whose partials best explain what is new since `pre` (null = everything): { m, s, at(midi) }; s = strength of the match. */
export function newPick(map, pre, shift = 0, over = NEW_OVER) {
  const hz = map.hz, a = new Float64Array(map.length); let top = 0;
  for (let i = 0; i < a.length; i++) { const v = map[i] - (pre ? over * pre[i] : 0); if (v > 0) { a[i] = v ** 0.35; if (a[i] > top) top = a[i]; } }
  if (!top) return null;
  const val = (f) => { const b = f / hz, i = Math.floor(b), r = b - i; return i + 1 < a.length ? a[i] * (1 - r) + a[i + 1] * r : 0; };
  const score = (m) => {   /* partials found minus what lies between them; per root of their number, so neither the octave below nor above wins by counting */
    const f = 440 * 2 ** ((m + shift - 69) / 12); let u = 0, k = 0;
    for (let h = f; h <= 1000; h += f) { if (h < 75) continue; u += val(h) - 0.5 * (val(h - f / 2) + val(h + f / 2)); k++; }
    return k ? u / Math.sqrt(k) / top : 0;
  };
  let m = 0, s = 0;
  for (let q = TUNE_NEW.WHOLE ? PICK_LOW : PICK_LO; q <= PICK_HI; q += 0.1) { const v = score(q); if (v > s) { s = v; m = q; } }
  return s > 0 ? { m, s, at: score } : null;
}

// ---- PICK_AHEAD: what rings goes on as it was, what is left over is new (23 December)
// "The map after minus three times the map before" loses a string that is plucked again: its new sound lies where its old sound was (quick
// plucks over ringing strings: 61 of 72 named right). But a ringing string is predictable and a plucked one is not: from the 0.36 s before the
// pick the sound is carried on (linear prediction, Burg) and taken away from what is really heard. The rest is matched with the partials: 72 of 72,
// a new string 215 of 216 (rig/ahead.mjs). Nothing here grows with ringing. Needs fr.wave (the last 0.68 s); without it, or with nothing
// ringing before the pick, the old way counts. Only with PLUCK.
const PICK_AHEAD = true;
const AH = { RATE: 3000, GUARD: 0.06, PRE: 0.36, MIN: 0.12, WIN: 0.15, ORDER: 220, KEEP: 0.1 };
let ahT = null;
/** x (newest sample last) from `from` to `to` seconds before its end, at about 3 kHz: { y, fs }. */
function lowWave(x, sr, from, to) {
  const D = Math.max(1, Math.round(sr / AH.RATE)), n = 8 * D + 1;
  if (!ahT || ahT.D !== D) { const c = 0.42 / D, w = new Float64Array(n); let q = 0; for (let i = 0; i < n; i++) { const u = i - (n - 1) / 2; w[i] = (0.5 - 0.5 * Math.cos((2 * Math.PI * (i + 1)) / (n + 1))) * (u ? Math.sin(2 * Math.PI * c * u) / (Math.PI * u) : 2 * c); q += w[i]; } for (let i = 0; i < n; i++) w[i] /= q; ahT = { D, w }; }
  const w = ahT.w, h = (n - 1) / 2, a = Math.round(x.length - from * sr), N = Math.floor((Math.round(x.length - to * sr) - a) / D), y = new Float64Array(Math.max(0, N));
  for (let i = 0; i < N; i++) { const c = a + i * D - h; let v = 0; for (let j = 0; j < n; j++) { const k = c + j; if (k >= 0 && k < x.length) v += x[k] * w[j]; } y[i] = v; }
  return { y, fs: sr / D };
}
/** The prediction of y from its own past: P numbers. */
function burg(y, P) {
  const N = y.length, f = Float64Array.from(y), b = Float64Array.from(y), a = new Float64Array(P + 1), q = new Float64Array(P + 1); a[0] = 1;
  for (let m = 1; m <= P; m++) {
    let u = 0, d = 1e-30; for (let n = m; n < N; n++) { u += f[n] * b[n - 1]; d += f[n] * f[n] + b[n - 1] * b[n - 1]; }
    const k = (-2 * u) / d; q.set(a); for (let i = 1; i <= m; i++) a[i] = q[i] + k * q[m - i];
    for (let n = N - 1; n >= m; n--) { const F = f[n], B = b[n - 1]; f[n] = F + k * B; b[n] = B + k * F; }
  }
  return a;
}
/** Power per bin of a short piece at rate fs, up to 1.1 kHz (as soundMap, finer steps). */
function mapOf(y, fs) {
  const n = 1024, L = Math.min(n, y.length), hz = fs / n, p = new Float64Array(Math.ceil(MAP_TOP / hz) + 2), re = new Float64Array(n), im = new Float64Array(n); let ws = 0;
  for (let i = 0; i < L; i++) { const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (L - 1)); re[i] = y[y.length - L + i] * w; ws += w; }
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { const q = re[i]; re[i] = re[j]; re[j] = q; } }
  for (let len = 2; len <= n; len <<= 1) { const h = len >> 1; for (let k = 0; k < h; k++) { const c = Math.cos((-2 * Math.PI * k) / len), s = Math.sin((-2 * Math.PI * k) / len); for (let i = k; i < n; i += len) { const v = i + h, tr = re[v] * c - im[v] * s, ti = re[v] * s + im[v] * c; re[v] = re[i] - tr; im[v] = im[i] - ti; re[i] += tr; im[i] += ti; } } }
  for (let i = 0; i < p.length; i++) p[i] = ((re[i] * re[i] + im[i] * im[i]) * 4) / (ws * ws);
  p.hz = hz; return p;
}
/** x: the last 0.6 s and more (newest sample last); the pick was `age` s ago; `quiet`: the sound may only be used from so many seconds before the
    pick on (a pluck before it). A: kept between the frames of one pick. Returns { rest, was, share }: the maps of what is new and of what was
    carried on, and their loudness against each other (dB); null when there is too little sound before the pick. */
export function newSound(x, sr, age, quiet = AH.PRE, A = {}, win = AH.WIN) {
  const cut = age + AH.GUARD, pre = Math.min(AH.PRE, quiet - AH.GUARD, x.length / sr - cut - 0.03); if (pre < AH.MIN) return null;
  const { y, fs } = lowWave(x, sr, cut + pre, cut), all = lowWave(x, sr, cut, 0).y, P = A.a ? A.a.length - 1 : Math.min(AH.ORDER, Math.floor(y.length * 0.45)), a = (A.a ||= burg(y, P)), M = all.length, z = new Float64Array(P + M);
  for (let i = 0; i < P; i++) z[i] = y[y.length - P + i];
  for (let i = P; i < P + M; i++) { let v = 0; for (let j = 1; j <= P; j++) v -= a[j] * z[i - j]; z[i] = v; }
  const L = Math.min(M, Math.round(win * fs)), d = new Float64Array(L), q = new Float64Array(L); let e = 1e-14, g = 1e-14;
  for (let i = 0; i < L; i++) { q[i] = z[P + M - L + i]; d[i] = all[M - L + i] - q[i]; e += d[i] * d[i]; g += q[i] * q[i]; }
  return { rest: mapOf(d, fs), was: mapOf(q, fs), share: 10 * Math.log10(e / g) };
}

/** How loud the rest is against what was carried on, only on the partials of pitch m (dB). A string plucked again is stopped and starts anew: its old
    sound, which the prediction still holds, is missing, so this is about 0 dB or more even when the new pluck is the softer one. */
export function anew(N, m, shift = 0) {
  const f = 440 * 2 ** ((m + shift - 69) / 12), { rest, was } = N; let e = 1e-14, g = 1e-14;
  for (let h = f; h <= 1000; h += f) { const b = Math.round(h / rest.hz); for (let i = Math.max(0, b - 4); i <= b + 4 && i < rest.length; i++) { e += rest[i]; g += was[i]; } }
  return 10 * Math.log10(e / g);
}

/** The partials of pitch m that are not partials of the pitch R times higher, against those that are (dB). */
function ownParts(map, m, R, shift = 0) {
  const f = 440 * 2 ** ((m + shift - 69) / 12); let e = 1e-14, g = 1e-14; if (R < 2) return 99;
  for (let k = 1; k * f <= 1000; k++) { if (k * f < 75) continue; const b = Math.round((k * f) / map.hz); let v = 0; for (let i = Math.max(0, b - 4); i <= b + 4 && i < map.length; i++) v += map[i]; if (k % R) e += v; else g += v; }
  return 10 * Math.log10(e / g);
}

// ---- WHOLE: which string of THIS oud (24 December 2026)
// On an oud that lies low one pitch fits two strings: string 3 at 2.8 half steps under its note is 2.2 over string 4. So the tuner keeps a few likely
// stories of what it heard (which string stands where) and weighs every pluck in each of them. A string not heard yet is most likely near its note, or off
// by as much as the others, sooner low than high (new strings sink). A string heard before is where it was, or on the way to its note; hardly ever away from it (a peg slips down; the wrong peg turned is one that was in tune).
// Strings keep their order. All pitches here are half steps at A = 440, so a change of A loses nothing. The shares were set by thinking; only
// WHOLE_OTHER was picked from four values on made sessions (0.3 told one wrong direction in 336 plucks, 0.05 asked too often).
const lap = (x, b) => Math.exp(-Math.abs(x) / b) / (2 * b);
export const WHOLE_LOW = 450, WHOLE_HIGH = 300, WHOLE_OTHER = 0.1, WHOLE_CLEAR = 0.02;
export class OudMemory {
  constructor(strings = []) { this.S = [...strings].sort((a, b) => a.midi - b.midi || a.n - b.n).filter((s, i, a) => !i || s.midi !== a[i - 1].midi); this.forget(); }
  forget() { this.H = [{ w: 1, at: {}, was: {}, g: [], last: 0 }]; this.now = null; }
  /** A string not heard yet, d cents from its note; g: how far off the others were when first heard. */
  fresh(d, g) {
    if (d < -WHOLE_LOW || d > WHOLE_HIGH) return 0;
    const wide = d < -400 ? 0.03 : d > 60 ? 0.4 : 1, a = (0.65 * lap(d, 25) + wide * ((d <= 60 ? 0.2 * Math.exp(Math.min(0, d) / 200) / 260 : 0) + 0.15 / 650));
    if (!g.length) return a; const m = median(g); return 0.6 * lap(d - m, 35) + 0.25 * lap(d - m, 120) * (d > 100 && d > m ? 0.3 : 1) + 0.15 * a;
  }
  /** A string heard before: moved by d cents, its way to the note was `way` cents. */
  moved(d, way) {
    const on = way ? d * Math.sign(way) : 0, L = Math.abs(way) + 30;   /* on: cents towards the note */
    return 0.6 * lap(d, 12) + (on > 0 ? 0.35 * (on <= L ? 1 / (L + 80) : Math.exp(-(on - L) / 50) / (L + 80)) : 0) + (d > 0 && Math.abs(way) > 15 ? 0.01 : 0.02) * lap(d, 150);
  }
  /** Every story with this pluck in it. m: half steps against the chosen A, shift: that A. */
  tell_(m, shift, told, like) {
    const abs = m + shift, out = [];
    for (const h of this.H) for (const s of this.S) {
      if (told && s.n !== told) continue;
      const p = h.at[s.n], d = (m - s.midi) * 100; let w = p == null ? this.fresh(d, h.g) : this.moved((abs - p) * 100, (s.midi + shift - p) * 100);
      if (told && !(w > 1e-9)) w = 1e-9;
      if (h.last === s.n && p != null && (Math.abs(abs - p) < 0.5 || (abs - p) * (s.midi + shift - p) > 0)) w *= 2;   /* he goes on with the string he is tuning */ if (like === s.n) w *= 6;
      /* their order: a string heard for the first time against where the others stood when first heard (one may be tuned already), one heard before when it passes another now */
      for (const o of this.S) if (o !== s && h.at[o.n] != null) { const up = o.midi < s.midi ? 1 : -1, q = p == null ? h.was[o.n] : h.at[o.n]; if ((q - abs) * up > 0.3 && !(p != null && (q - p) * up > 0.3)) w *= 0.02; }
      if (w > 1e-9) out.push({ w: w * h.w, h, s, d });
    }
    return out;
  }
  /** { p: { string: share }, n: the likeliest, dev: how far (half steps) from where that string is expected } for a pluck at m; n = 0: no string. */
  weigh(m, shift = 0, told = 0, like = 0) {
    const A = this.tell_(m, shift, told, like), sum = A.reduce((a, x) => a + x.w, 0), p = {}; if (sum < 2e-6) return { p, n: 0, dev: 99 };
    for (const x of A) p[x.s.n] = (p[x.s.n] || 0) + x.w / sum;
    const n = +Object.keys(p).reduce((a, b) => (p[b] > p[a] ? b : a)), s = this.S.find((x) => x.n === n), h = this.H[0], g = h.g.length ? median(h.g) / 100 : 0;
    return { p, n, dev: Math.min(Math.abs(m - s.midi), Math.abs(m - s.midi - g), h.at[n] != null ? Math.abs(m + shift - h.at[n]) : 99) };
  }
  /** The pluck before this one goes into the stories (only when it was read clearly), and this one begins. */
  start(m, shift = 0, n = 0, like = 0) {
    const N = this.now; this.now = null;
    if (N && N.ok) {
      const by = new Map(); for (const x of this.tell_(N.m - N.shift, N.shift, N.told, N.like)) {
        const at = { ...x.h.at, [x.s.n]: N.end }, first = x.h.at[x.s.n] == null, g = first ? [...x.h.g, x.d] : x.h.g, was = first ? { ...x.h.was, [x.s.n]: N.m } : x.h.was, k = x.s.n + '|' + this.S.map((s) => (at[s.n] == null ? '' : at[s.n].toFixed(2))).join(), o = by.get(k);
        if (o) o.w += x.w; else by.set(k, { w: x.w, at, was, g, last: x.s.n });
      }
      const L = [...by.values()].sort((a, b) => b.w - a.w).slice(0, 40), sum = L.reduce((a, x) => a + x.w, 0); if (sum > 0) { L.forEach((x) => { x.w /= sum; }); this.H = L.filter((x) => x.w > 1e-6); }
    }
    this.now = { m: m + shift, end: m + shift, shift, n, told: 0, like, ok: false }; this.look();
  }
  look() { const N = this.now; this.p = this.weigh(N.m - N.shift, N.shift, N.told, N.like).p; }
  /** The settled pitch of this pluck: the first one is where the string stood, the last one where it stands. */
  settle(abs) { const N = this.now; if (!N) return; if (!N.ok) { N.ok = true; if (Math.abs(abs - N.m) < 0.6) { N.m = abs; this.look(); } } N.end = abs; }
  /** He tapped its peg: this pluck was string n. */
  tell(n) { if (this.now) { this.now.told = n; this.now.n = n; this.look(); } }
  /** This pluck is surely not string n, because n was heard before and stands elsewhere. */
  notThis(n) { return !!this.now && this.H.every((h) => h.at[n] != null || h.w < 0.05) && (this.p[n] || 0) < WHOLE_CLEAR; }
  /** The strings that fit nearly as well and would ask for the other direction (cents: what the named string n says). */
  against(n, cents) { return this.now && Math.abs(cents) > IN_TUNE ? this.S.filter((s) => s.n !== n && (this.p[s.n] || 0) > WHOLE_OTHER && ((this.now.end - this.now.shift - s.midi) * cents < 0)) : []; }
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
export const TUNER_GLIDE = true, GLIDE_WIN = 0.3, GLIDE_SHARE = 0.55, GLIDE_SKIP = 0, GLIDE_SPAN = 25;
// WRONG_STRING (2026-12-12, tuner-design critique T3: locked to string 4, string 3 read "+503¢ · Far too high · loosen"):
// locked, a pitch that sits within OTHER_NEAR cents of another open string and more than OTHER_FAR cents from the locked
// one is that other string: "That was string 3", no needle, no verdict.
export const WRONG_STRING = true, OTHER_NEAR = 40, OTHER_FAR = 150;
// SURE_STRING (23 December 2026, order 197: a string too HIGH must never hear "Tighten", it can snap): one pitch can be two strings. String 5
// صول 1.3 half steps too high is also string 4 لا 0.7 too low, and Auto said "Tighten". Now Auto only says it when no string below would
// sound the same by being up to SHARP_MAX cents too high (a string with its tick is out); else it asks "Which string is it?" and a tap on the
// peg answers. The string the guide asked for needs no question. A tapped string plucked again after "That was string 4" is believed: string 5
// a whole step too high heard that for ever. OFF (false) = build 928.
export const SURE_STRING = true, SHARP_MAX = 300;
// RING_UNDER (23 December 2026, the owner's own oud: string 2 was called string 5 in 37 to 49 % of its ringing): as an upper string fades,
// the lower ones hum along with it an octave below, and for 1.5 s after a pick another string may be taken up. A pluck that was
// clearly the upper note (RUNG frames in which its half was tested and has no partials of its own) stays that note until the next
// pick (or a rise of RUNG_UP dB, a soft one): a pitch 12, 19 or 24 half steps under it is that hum and is not read. The tapped string itself is never kept out.
// OFF (false) = build 934.
export const RING_UNDER = true, RUNG = 6, RUNG_UP = 3;
// OLD_WORD (24 December 2026): until a new pluck has settled, the screen shows the verdict of the pluck before. A pluck that is never read
// (its attack slides and is taken for a voice, TUNER_GLIDE) left that verdict standing for up to 4 s: string 3 at 60 cents low, then turned 150
// too high, still said "Tighten" for 2.8 s, and that can snap it. Now the old verdict goes ("Listening…") as soon as the new sound itself, once
// its attack is over, lies on the other side of the goal or in another zone: OLD_WORD_N readings, more than TICK_LOSE from the old one.
// A knock or a sound without a pitch near the string takes nothing away. OFF (false) = build 945.
export const OLD_WORD = true, OLD_WORD_N = 3;
// LOW5_ASK (25 December 2026): a 5-string oud has صول, فا, مي or ري on string 5, and the app takes صول until somebody says so. A right low فا then
// heard "Tighten, far too low", and following that can snap the string. While nobody has chosen, a string 5 more than LOW5_FROM cents low
// (against the strings already heard, so a whole oud tuned lower is no reason) gets no command: the question sheet asks which note it is.
// One answer, kept in Settings; it is never asked again. OFF (false) = build 951.
export const LOW5_ASK = true, LOW5_FROM = 50;
/** which low note a string 5 heard at pitch h may be (index in STRING5_OPTIONS), null = it is صول or nothing we know */
export const lowFifth = (h) => (h == null || h > 43 - LOW5_FROM / 100 || h < 37 ? null : h >= 40.4 ? 1 : h >= 39.4 ? 2 : 3);
// TIGHTEN_SURE (25 December 2026, a fresh reviewer): four ways were left in which a string that is right or too high still heard "Tighten".
// 1 Its peg tapped, a right low دو on string 6: "501 cents low": now the question "Low دو on string 6?" (from TAP_LOW cents on), and no
//   command at all to a tapped string more than SHARP_MAX low. 2 A string with its tick, turned far too high, was the next string "low": the
//   cents and the needle stay, the word is "Too low", and the hint names the other string. 3 The octave check blamed the upper string when the low
//   one was too high: now the one further from its own note is named. 4 A string exactly 300 too high: LIKE_MAX. OFF (false) = build 962.
export const TIGHTEN_SURE = true, TAP_LOW = 150, LIKE_MAX = 315;
/** octave check: which of the two open strings is named, and how far it is from the other's octave. dL, dH: cents each lies from its own note */
export const octBlame = (dL, dH) => (TIGHTEN_SURE && Math.abs(dL) > Math.abs(dH) ? { low: true, cents: dL - dH } : { low: false, cents: dH - dL });
// LOOSEN_SURE (25 December 2026, the same reviewer): string 4 a half step too low sounds like string 5 a half step too high, and heard "String 5, Loosen".
// "Loosen" from HIGH_ASK cents on now asks "Which string is it?" too, when a string above that has no tick yet would sound the same by being up to
// LOW_MAX too low. A small "Loosen" needs no question. OFF (false) = build 963.
export const LOOSEN_SURE = true, HIGH_ASK = 50, LOW_MAX = 150;
export const lowLikes = (strings, s, cents, ticked = () => false) => (LOOSEN_SURE && cents >= HIGH_ASK ? strings.filter((x) => x.midi > s.midi && !ticked(x.n) &&
  (x.midi - s.midi) * 100 - cents > 0 && (x.midi - s.midi) * 100 - cents <= LOW_MAX) : []);
// CALM_NAME (25 December 2026, the same reviewer): talk and knocks flashed a string's name, note and cents on the screen, and a knock left them there for
// 2 s as "Last reading" (51 of 90 sounds). In Auto a name now waits for the first settled reading of the pluck (0.2 s), or for NAME_WAIT s of one string
// when the sound is too weak to settle; a sound that never settled leaves nothing behind. A tapped string keeps its name. OFF (false) = build 964.
export const CALM_NAME = true, NAME_WAIT = 0.35;
// HELP_WHOLE (25 December 2026, a fresh reviewer): when the microphone is blocked, both help lines ended in "…" on a phone, just before the word
// "Allow". They now take two lines (style-tuner.css, data-help). OFF (false) = build 966.
export const HELP_WHOLE = true;
// TURN_LIVE (25 December 2026, a second fresh reviewer): the number is the middle of the last second. While the peg is turned and the string rings, "Tighten"
// stood up to 0.7 s after the string had passed its note, and for good when the sound died first: following it can snap the string. Now, when the newest
// TURN_N readings all lie more than TURN_OFF cents to one side of that middle, only they count; a string that was still moving when its sound died shows
// "Pluck it once more" and no order; and a tick waits until the pitch has stood still for TURN_REST s. OFF (false) = build 973.
export const TURN_LIVE = true, TURN_N = 5, TURN_OFF = 5, TURN_REST = 0.3, TURN_END = 0.6;
// ASK_LESS (25 December 2026, the second fresh reviewer): string 4 only 20 cents low was asked about at every pluck ("Which string is it? Tap its peg"), with both
// hands on the oud. Under ASK_FROM cents there is no question any more, and no order either: "Too low", the cents, and the hint "If it is string 5, it is too
// high". From there on the question stays. OFF (false) = as before.
export const ASK_LESS = true, ASK_FROM = 50;
const zone = (c) => (Math.abs(c) <= IN_TUNE_FINE ? 0 : Math.sign(c));   /* the word it gives: in tune, tighten, loosen */
// oct: the pitch heard, when string s was only found an octave below it: then the strings just under oct fit as well.
// FAR_HIGH (25 December 2026, a third fresh reviewer): the other strings had their tick, one was 330 to 400 cents too high: it sounded like its neighbour, low, and heard
// "Tighten" under that name. A string with its tick that suddenly reads FAR_FROM cents low is hardly that string when one below it without a tick would sound the
// same by being up to FAR_MAX too high: "Too low" and the hint, no order. The usual tuning (the named string has no tick yet) is not touched. OFF (false) = build 976.
export const FAR_HIGH = true, FAR_MAX = 460, FAR_FROM = 45;
/** strings without a tick that would sound like string s (which has one), `cents` low, by being more than LIKE_MAX and at most FAR_MAX too high */
export const farHigh = (strings, s, cents, ticked = () => false) => (FAR_HIGH && cents <= -FAR_FROM && ticked(s.n) ? strings.filter((x) => x.midi < s.midi && !ticked(x.n) && (s.midi - x.midi) * 100 + cents > LIKE_MAX && (s.midi - x.midi) * 100 + cents <= FAR_MAX) : []);
export const lookAlikes = (strings, s, cents, ticked = () => false, oct = null) => (cents < 0 ? strings.filter((x) => x.n !== s.n && !ticked(x.n) &&
  ((x.midi < s.midi && (s.midi - x.midi) * 100 + cents <= (TIGHTEN_SURE ? LIKE_MAX : SHARP_MAX)) || (oct != null && (oct - x.midi) * 100 >= -45 && (oct - x.midi) * 100 <= (TIGHTEN_SURE ? LIKE_MAX : SHARP_MAX)))) : []);

// SLOW_NOW (25 December 2026, two fresh reviewers): while a peg is turned up on a ringing string, "Tighten" stood up to 0.46 s after the string had passed its note, up to 20 cents too
// high (29 of 66 clips): the number on the screen is a middle and comes behind. When the newest readings are SLOW_UP cents or more above that middle and close to the note, or over it,
// the word is "Slowly". OFF (false) = build 989.
export const SLOW_NOW = true, SLOW_N = 3, SLOW_UP = 2.5, SLOW_FROM = -14;
/** settled: the number on the screen (cents), newest: the last readings, oldest first */
export const nearlyThere = (settled, newest) => { if (settled >= 0 || newest.length < SLOW_N) return false; const m = [...newest].sort((a, b) => a - b)[newest.length >> 1]; return m >= SLOW_FROM && m - settled >= SLOW_UP; };

// SAFE_TIGHTEN (25 December 2026, a fifth fresh reviewer: 3 of 5,918 plucks; a soft string 1 was read one or two octaves lower and a string that was in tune heard "Tighten", 70 to 490 cents):
// "Tighten" can snap a string, so without a tapped peg it is said only when it is likely: not from SAFE_FAR cents on, and not to a string that was in tune and suddenly reads SAFE_JUMP
// cents low or more (a peg seldom slips that far, a misread name does). Then "Too low" and "Is this string 6? Tap its peg"; the tap brings the order. OFF (false) = build 988.
export const SAFE_TIGHTEN = true, SAFE_FAR = 160, SAFE_JUMP = 45;
/** which strings the card has called "in tune", also without a tick (the two plucks of a pair a few cents apart), and which string was named in the pluck before */
export class HeardOk {
  constructor() { this.clear(); }
  clear() { this.ok = new Set(); this.at = null; this.n = 0; this.before = 0; }
  see(n, at, ok) { if (this.at !== at) { this.before = this.n; this.at = at; } this.n = n; if (ok) this.ok.add(n); }
  /** string n was in tune, and another string was plucked since: a big jump now is hardly its peg (the second string of a pair, plucked right after the first, may well be low) */
  sudden(n, at) { return this.ok.has(n) && (this.at === at ? this.before : this.n) !== n; }
}
/** cents: how far the string reads from its note (minus: low), tuned: it had its tick */
export const notSurely = (cents, tuned) => SAFE_TIGHTEN && (cents < -SAFE_FAR || (!!tuned && cents <= -SAFE_JUMP));

// FIRST_BOTH (25 December 2026, a fourth fresh reviewer): the first string plucked, 5 or 6, was a half step too high and was called its neighbour, "String 4 is 101 cents low" (25 of 25).
// One pluck alone cannot tell the two apart, so both are said, and no name stands on the card. OFF (false) = build 984.
export const FIRST_BOTH = true;
/** the other strings that would sound the same as string s, `cents` off, by being off the other way */
export const bothWays = (strings, s, cents, oct = null) => (!FIRST_BOTH ? [] : (cents < 0 ? lookAlikes(strings, s, cents, undefined, oct) : lowLikes(strings, s, cents)).filter((x) => x.midi !== s.midi).map((x) => x.n).sort((a, b) => a - b));

/** a sound with no settled reading, and none of this string before it: no name for it yet (v: the tracker's view) */
// CALM_OLD (25 December 2026): one clear moment of talk was kept as "String 2, 158 cents low" and came back with every sentence after it. The reading of
// an earlier pluck now stands in for a sound that has not settled only when that sound lies within OLD_NEAR cents of it. false = build 975.
export const CALM_OLD = true, OLD_NEAR = 40;
export const nameless = (v) => CALM_NAME && !v.locked && !!v.string && v.settled == null && (v.prev == null || (CALM_OLD && (v.cents == null || Math.abs(v.cents - v.prev) > OLD_NEAR))) && !v.stale && (v.mode === 'hold' || (v.mode === 'live' && v.age < NAME_WAIT));
/** Turns frames into a steady reading: which string, how many cents, live / held / waiting. */
export class StringTracker {
  constructor(strings = []) { this.strings = strings; this.locked = null; this.mem = new OudMemory(strings); this.calm = new Calm(); this.reset(); }
  reset() {
    Object.assign(this, { cur: null, buf: [], sbuf: [], target: null, disp: null, lastGood: -1e9, mode: 'wait', heard: null,
      floor: null, lv: [], onsetT: -1e9, peakDb: -120, pend: null, pendN: 0, farSince: null, glitch: 0, snap: true, tickT: null, db: -120, lastT: null, bestD: 1, nbuf: [], lowRun: [], lowHeard: null, gl: [], other: null, lastSet: null, b1: [], b2: [], beatF: [], clash: null, clashHold: null, trust: false, told: false, said: null, now: [],
      maps: [], hfs: [], clicks: [], pre: null, own: null, soft: null, softOwn: null, loudest: null, pickT: null, closed: null, preDb: -120, votes: [], ys: [], loose: false, prevOwn: null, lastPick: -1e9, ahead: null });
  }
  setStrings(s) {
    const same = s.length === this.strings.length && s.every((x, i) => x.midi === this.strings[i].midi);
    this.strings = s;
    if (!same) { this.clear(); this.mem = new OudMemory(s); }
  }
  lock(n, keep = false) {   /* keep: a pick that has just begun goes on (PLUCK; otherwise what still rings is closed) */
    this.locked = n || null; this.trust = this.told = false; this.said = null;
    if (TUNE_NEW.PLUCK && n && !keep && !(this.own && this.own.at === this.onsetT && this.own.n === n)) this.closed = this.onsetT;   /* what still rings is the string before: the next pick counts */
    this.clear();
  }
  /** SURE_STRING: he said (or the guide asked) that the sound at pitch m is string n. It holds within 1.2 half steps of m;
      another string, a peg turned far or the tick ends it, and Auto listens again. */
  believe(n, m) { this.lock(n, true); if (this.own && this.own.at === this.onsetT) this.own.n = n; if (TUNE_NEW.WHOLE) this.mem.tell(n); this.trust = this.told = true; this.toldM = m; }
  letGo() { this.locked = null; this.trust = this.told = false; this.said = null; this.awayRun = 0; }
  /** PLUCK: the app itself sounds (Hear): nothing is read until the next pick, and the levels start afresh after it. */
  rest(t) { Object.assign(this, { lastT: t, lv: [], hfs: [], clicks: [], maps: [], soft: null, softOwn: null, closed: this.onsetT, farSince: null, gl: [] }); }
  clear() { Object.assign(this, { cur: null, buf: [], sbuf: [], target: null, disp: null, mode: 'wait', peakDb: -120, pend: null, pendN: 0, snap: true, bestD: 1, nbuf: [], lowRun: [], lowHeard: null, other: null, b1: [], b2: [], beatF: [], clash: null, clashHold: null }); }

  push(fr, t) {
    const dt = this.lastT == null ? 0 : Math.min(0.2, t - this.lastT); this.lastT = t;
    if (this.clashHold && this.mode === 'hold' && t < this.clashHold.until) this.clashHold.until = Math.max(this.clashHold.until, t + 0.3);   // the last reading keeps its warning
    this.db = fr.db;
    // noise floor: drops at once, creeps up 1 dB/s
    this.floor = this.floor == null || fr.db < this.floor ? Math.max(-100, fr.db) : this.floor + dt;
    // a pick = level jumps 6 dB within ~120 ms. A new string is only taken up after a pick, so a steady
    // hum or buzz in the room never shows as a string.
    this.lv.push([t, fr.db]); while (this.lv.length && this.lv[0][0] < t - 0.12) this.lv.shift();
    const lo = Math.min(...this.lv.map((v) => v[1]));
    const beatRebound = TUNE_PAIR_BEAT && this.clash && this.cur && t - this.onsetT < 2.2 && fr.db < this.peakDb - 2;
    const one = TUNE_NEW.PLUCK && fr.map, jump = fr.db - lo > 6 && t - this.onsetT > 0.15 && !beatRebound;
    if (one ? this.onePick(fr, t, jump) : jump) { this.votes = []; this.ys = []; this.loose = false; this.onsetT = t; this.peakDb = fr.db; this.buf = []; this.sbuf = []; this.now = []; this.glitch = 0; this.bestD = 1; this.nbuf = []; this.b1 = []; this.b2 = []; this.beatF = []; this.clash = null; if (this.clashHold && t < this.clashHold.until) this.clashHold.until = Math.max(this.clashHold.until, t + BEAT_CLEAR); }
    else {
      // A softer re-pluck of the same ringing string (+3.5 dB jump near peakDb) starts a fresh beat buffer so repeated plucks never mimic a beat cycle
      if (TUNE_PAIR_BEAT && t - this.onsetT > 0.18 && fr.db - lo > 3.5 && fr.db >= this.peakDb - 3 && !beatRebound) { this.b1 = []; this.b2 = []; this.beatF = []; }
      if (fr.db > this.peakDb) this.peakDb = fr.db;
    }
    const fresh = t - this.onsetT < 0.3, recent = t - this.onsetT < 1.5;
    const lowSet = this.strings.some((s) => s.midi < LOW_MIDI);
    const loud = fr.db > this.floor + (lowSet ? 4 : 5) && fr.db > -95;
    if (OLD_WORD && loud && this.cur && t - this.onsetT >= SETTLE_SKIP) {   /* where this very sound lies, read or not */
      let d = null; for (const c of fr.cands) { const v = (midiRef(c.f) - this.cur.midi) * 100; if (c.d < 0.3 && !falseLow(c) && Math.abs(v) <= SHARP_MAX && (d == null || Math.abs(v) < Math.abs(d))) d = v; }
      if (d != null) { this.now.push(d); if (this.now.length > 5) this.now.shift(); }
    }
    // TUNER_GLIDE: the share of gliding steps over the last GLIDE_WIN s of confident readings
    let c0 = fr.cands.find((c) => c.k === 1 && c.d < 0.3);
    if (one && this.closed != null && this.closed === this.onsetT) { this.farSince = null; return; }
    if (one && loud) this.decideOwn(fr, t);
    const own = one && this.own && this.own.at === this.onsetT ? this.own : null;
    if (own && own.alone && c0 && loud && t - this.onsetT < LOW_TILL) this.lower(own, c0);
    this.loose = !!one && !own && t - this.onsetT >= LOOSE_AT && this.peakDb - this.preDb > ALONE;
    if (one && !own && !this.loose) { this.farSince = null; this.pend = null; this.pendN = 0; return; }   /* PLUCK: no reading before the pick has its string (the first partials of an attack read as anything) */
    // TUNER_GLIDE: the share of gliding steps over the last GLIDE_WIN s of confident readings
    if (c0 && loud && t - this.onsetT >= GLIDE_SKIP) this.gl.push([t, midiRef(c0.f)]);   /* the attack's first frames settle by 10 cents: not a glide */
    while (this.gl.length && this.gl[0][0] < Math.max(t - GLIDE_WIN, this.onsetT - 0.02)) this.gl.shift();
    if (TUNER_GLIDE && this.voiceAt === this.onsetT) { this.farSince = null; this.pend = null; this.pendN = 0; return; }   // this sound is a voice until the next pick
    if (TUNER_GLIDE && loud && this.gl.length >= 4) {
      let n = 0, g = 0;
      for (let k = 1; k < this.gl.length; k++) {
        if (this.gl[k][0] - this.gl[k - 1][0] > 0.04) continue;
        const d = Math.abs(this.gl[k][1] - this.gl[k - 1][1]) * 100; n++; if (d >= 8 && d <= 80) g++;
      }
      const last4 = this.gl.slice(-4).map((x) => x[1]), span = (Math.max(...last4) - Math.min(...last4)) * 100;   /* a voice moves; an attack settling moves ~10 cents */
      if (n >= 3 && g / n >= GLIDE_SHARE && span >= GLIDE_SPAN && span <= 300) {
        this.voiceAt = this.onsetT; this.farSince = null; this.pend = null; this.pendN = 0;
        if (this.cur && this.curAt === this.onsetT) { this.cur = null; this.target = null; this.disp = null; this.mode = 'wait'; this.snap = true; }   // a voice taken for a string a moment ago
        return;
      }
    }
    if (RING_UNDER && loud) {
      const half = fr.cands.find((c) => c.k === 2), m0 = c0 && midiRef(c0.f);
      if (this.rung && (this.rung.at !== this.onsetT || fr.db - lo > RUNG_UP)) this.rung = null;
      if (c0 && c0.d < 0.15 && half && falseLow(half) && t - this.onsetT > 0.05) { if (!this.rung || Math.abs(this.rung.m - m0) > 1) this.rung = { at: this.onsetT, m: m0, n: 1 }; else { this.rung.n++; this.rung.m = m0; } }
      if (this.rung && this.rung.n >= RUNG) {
        const L = this.locked && this.strings.find((s) => s.n === this.locked), hum = (c) => { const m = midiRef(c.f), d = this.rung.m - m; return (Math.abs(d - 12) < 0.6 || Math.abs(d - 19) < 0.6 || Math.abs(d - 24) < 0.6) && !(L && Math.abs(m - L.midi) < 2.5); };
        if (c0 && hum(c0)) { fr = { ...fr, cands: fr.cands.filter((c) => c.k === 0.5) }; c0 = null; }
      }
    }
    // WRONG_STRING: locked, and the YIN pick is another open string while no reading fits the locked one
    if (own && this.locked && own.n !== this.locked) {   /* PLUCK: the pick itself was another string (or no string), so nothing here moves the needle */
      const O = this.strings.find((s) => s.n === own.n) || null;
      if (loud && (O || t - this.onsetT < 1.5)) { this.mode = 'far'; this.heard = O ? O.midi : own.m; this.other = O; this.cur = null; this.target = null; this.disp = null; this.snap = true; this.farSince = t; this.lastGood = -1e9; }
      else this.farSince = null;
      return;
    }
    if (WRONG_STRING && this.locked && loud && recent && c0 && !own) {
      const L = this.strings.find((s) => s.n === this.locked), m0 = midiRef(c0.f);
      const fitsLocked = L && fr.cands.some((c) => c.d < 0.3 && !(TUNE_THIRD_CHECK && falseLow(c)) && Math.abs(midiRef(c.f) - L.midi) * 100 <= OTHER_FAR);
      const O = !fitsLocked && L && this.strings.filter((s) => s.n !== L.n && Math.abs(m0 - s.midi) * 100 <= OTHER_NEAR && Math.abs(s.midi - L.midi) * 100 > OTHER_FAR)
        .sort((x, y) => Math.abs(m0 - x.midi) - Math.abs(m0 - y.midi))[0];
      const high = SURE_STRING && O && m0 > L.midi && (m0 - L.midi) * 100 <= SHARP_MAX;   // it may as well be the tapped string, too high
      if (high && this.said && this.said.n === O.n && this.onsetT - this.said.at > 0.6) { this.trust = true; this.mode = 'wait'; }   // told once, plucked again: believe him
      if (this.told && !fr.cands.some((c) => c.d < 0.3 && Math.abs(midiRef(c.f) - this.toldM) <= 1.2)) { this.awayRun = (this.awayRun || 0) + 1; if (this.awayRun >= 3) { this.letGo(); this.cur = null; } return; }
      this.awayRun = 0;
      if (high && this.trust) { this.other = null; this.otherRun = 0; }
      else if (O) {
        this.otherRun = this.other && this.other.n === O.n ? (this.otherRun || 0) + 1 : 1; this.other = O;
        if (this.otherRun >= 3) { if (!this.said || this.said.n !== O.n) this.said = { n: O.n, at: this.onsetT }; this.mode = 'far'; this.heard = m0; this.cur = null; this.target = null; this.disp = null; this.snap = true; this.farSince = t; this.lastGood = -1e9; }
        return;
      }
    }
    let best = null;
    if (loud) {
      const pool = own ? this.strings.filter((s) => s.n === own.n) : this.locked ? this.strings.filter((s) => s.n === this.locked) : this.strings;
      for (const c of fr.cands) {
        if (c.k === 3 && !this.locked && !own) continue;   // in Auto a 12th above a string would pass for that string
        if (falseLow(c) && !(own && own.n)) continue;   // (PLUCK: the map has heard its partials) no partials of its own: fake half-frequency of a mid string
        const m = midiRef(c.f);
        for (const s of pool) {
          const dev = (m - s.midi) * 100;
          if (own) { if (Math.abs(m - own.m) > OWN_NEAR) continue; }   /* PLUCK: the string that was plucked, near the pitch it was plucked at (it follows a turning peg) */
          else if (Math.abs(dev) > (this.locked ? 650 : c.k === 1 ? 250 : 75)) continue;   // other multiples only fix an octave slip
          if (WRONG_STRING && this.locked && this.mode === 'far' && this.other && Math.abs(dev) > OTHER_FAR) continue;   // the other string fading
          let sc = c.d + K_PEN[c.k] + (own ? Math.abs(m - own.m) * 100 : Math.abs(dev)) * (this.locked ? 0.0003 : 0.0015);
          const same = this.cur && s.n === this.cur.n;
          if (!same && !recent && !own) continue;
          if (same && !fresh) sc -= 0.12;
          const low = s.midi < LOW_MIDI;
          if (c.d > (same ? (low ? D_SAME_LOW : D_SAME) : (low ? D_NEW_LOW : D_NEW))) continue;     // how periodic the sound must be
          if (!best || sc < best.sc) best = { s, dev, sc, c, m };
        }
      }
    }
    if (!best && own && own.n) { this.farSince = null; return; }   /* PLUCK: its string is known; when others cover it the last reading stays, never "not an open string" */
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
    this.farSince = null; this.other = null; this.otherRun = 0; if (Math.abs(best.dev) <= OTHER_FAR) this.said = null;
    if (!this.cur || best.s.n !== this.cur.n) {
      if (this.pend === best.s.n) this.pendN++; else { this.pend = best.s.n; this.pendN = 1; }
      if (this.pendN < (!this.cur || this.mode !== 'live' || own ? 2 : fresh ? 2 : 6)) return;
      this.cur = best.s; this.now = []; this.curAt = this.onsetT; this.curT = t; this.peakDb = fr.db; this.buf = []; this.sbuf = []; this.snap = true; this.glitch = 0; this.bestD = 1; this.nbuf = []; this.b1 = []; this.b2 = []; this.beatF = []; this.clash = null;
    }
    this.pend = null; this.pendN = 0;
    if (TUNE_PAIR_BEAT && best.c.l1 != null && t - this.onsetT >= 0.08 && t - this.onsetT <= 2) {
      const dtb = t - this.onsetT;
      if (!this.b1.length || dtb - this.b1[this.b1.length - 1][0] >= 0.015) {
        // Track harmonic levels RELATIVE to broadband fr.db: immune to decay and repeated plucks (where f, 2f and fr.db move together),
        // while true pair beating plunges f0 when 2f0 peaks (cos(2θ)=+1 at cos(θ)=-1) and plunges 2f0 while f0 stays up!
        this.b1.push([dtb, best.c.l1 - fr.db]); this.b2.push([dtb, best.c.l2 - fr.db]);
        if (this.b1.length > 120) { this.b1.shift(); this.b2.shift(); }
        if (this.beatF.length < 25) this.beatF.push(best.c.f);
        if (!this.clash && this.b1.length >= 14 && (this.clash = beatClash(this.b1, this.b2, median(this.beatF)))) this.clashHold = { n: this.cur.n, clash: this.clash, until: t + BEAT_HOLD };
      }
    }
    if (own) this.oct = null; else if (SURE_STRING) {   /* named by the octave below the pitch heard: remembered for this pluck, "Tighten" must fit both */
      const c1_ = best.c.k === 2 ? fr.cands.find((c) => c.k === 1 && c.d < 0.3) : null; if (c1_) { this.oct = midiRef(c1_.f); this.octAt = this.onsetT; } else if (best.c.k !== 2 || this.octAt !== this.onsetT) this.oct = null;
    }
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
    if (TURN_LIVE && this.sbuf.length >= SETTLE_N + TURN_N) {
      const mid = median(this.sbuf), last = this.sbuf.slice(-TURN_N);
      if (last.every((x) => x - mid > TURN_OFF) || last.every((x) => mid - x > TURN_OFF)) { this.sbuf = this.sbuf.slice(-SETTLE_N); this.movedAt = t; }
    }
    if (this.sbuf.length >= SETTLE_N) this.lastSet = { n: this.cur.n, midi: this.cur.midi, v: median(this.sbuf), t };   // ONE_TRUTH: shown until the next pluck settles
    if (this.sbuf.length >= SETTLE_N && (!this.first || this.first.at !== this.onsetT)) this.first = { at: this.onsetT, n: this.cur.n };   // SURE_STRING: who this pluck was
    if (this.snap || this.disp == null || this.mode !== 'live' && t - this.lastGood > 1) { this.disp = this.target; this.snap = false; }
    this.lastGood = t; this.mode = 'live'; this.heard = best.m;
    if (own) { own.m += (best.m - own.m) * 0.3; if (TUNE_NEW.WHOLE && this.sbuf.length >= SETTLE_N) this.mem.settle(median(this.sbuf.slice(-6)) / 100 + this.cur.midi + REF_SHIFT); }
  }
  /** PLUCK: is this moment a new pick? `jump` = build 927's sign (6 dB louder within 0.12 s). A pair a few cents apart swells by as much
      without a pick, and a soft pick under a loud string makes no jump: the risha's click (the level above 2 kHz) tells them apart.
      Real plucks jump there by 22 dB and more (p10), a ringing string never by more than 16 (54 plucks each, rig/click.mjs). */
  onePick(fr, t, jump) {
    this.loudest = Math.max(fr.db, (this.loudest ?? -120) - 8 * Math.min(0.2, t - (this.pickT ?? t))); this.pickT = t;
    const H = this.hfs, hf = fr.hf ?? null;
    let click = 0;
    if (hf != null) { while (H.length > 1 && H[0][0] < t - 0.06) H.shift(); if (H.length) click = hf - Math.min(...H.map((v) => v[1])); H.push([t, hf]); }
    this.clicks.push([t, click]); while (this.clicks[0][0] < t - 0.06) this.clicks.shift();
    const M = this.maps; M.push([t, fr.map]); while (M[0][0] < t - 0.4) M.shift();
    const before = (at) => { let q = null; for (const v of M) if (v[0] <= at - 0.1) q = v[1]; return q; };
    const top = Math.max(...this.clicks.map((v) => v[1])), ringing = this.cur && this.mode === 'live' && t - this.lastGood < 0.15;
    const plucked = hf == null || top >= CLICK_MIN || (!ringing && fr.db - Math.min(...this.lv.map((v) => v[1])) > JUMP_SURE);
    const swell = this.own === null && t - this.onsetT < 0.3 && top < CLICK_MIN && hf != null;   /* a slow attack: loud 0.15 s after its own click, no new pick */
    if (jump && plucked && !swell) { if (!(this.own === null && t - this.onsetT < 0.3 && this.pre)) { this.pre = before(t); this.preDb = Math.min(...this.lv.map((v) => v[1])); }   /* a scrape just before the pluck: both are new */
      this.ahead = { at: t, quiet: t - this.lastPick - 0.04, A: {} }; this.lastPick = t; this.own = null; this.soft = null; return true; }
    // a click without a jump while something rings: a soft pick, or only a finger on the wood; what is new 0.16 s later tells
    if (hf != null && !this.soft && (PICK_AHEAD && fr.wave ? click >= CLICK_MIN : ringing && click >= CLICK_SURE) && t - this.onsetT > 0.2) this.soft = { t, ahead: { at: t, quiet: t - this.lastPick - 0.04, A: {} }, pre: before(t), db: this.lv.length > 1 ? this.lv[0][1] : fr.db, up: 0 };
    if (this.soft) {
      const S = this.soft; S.up = Math.max(S.up, fr.db - S.db);
      if (S.early === undefined && t - S.t >= 0.06 - 1e-6) S.early = this.above(fr, t, S.ahead, 0.08);
      if (t - S.t >= OWN_AT - 1e-6) {
        this.soft = null;
        const N = this.above(fr, t, S.ahead), P = N ? this.pickOf(N.rest, N.was, null, AH.KEEP) : this.pickOf(fr.map, S.pre), last = this.own ? this.own.n : this.cur ? this.cur.n : 0;
        const own = N && P ? Math.min(anew(N, P.m, REF_SHIFT), S.early ? anew(S.early, P.m, REF_SHIFT) : 0) : 0, same = !!P && P.n === last;   /* a wrong prediction starts small and grows, a new pluck is there from the first moment */
        const part = !!P && !!this.own && P.dev > 0.4 && [12, 19, 24].some((d) => Math.abs(P.m - this.own.m - d) <= 0.5);   /* a partial of the string that rings, and no string stands there */
        if (P && P.n && P.strong && !part && P.dev <= SOFT_NEAR && (N ? P.s >= NEW_SURE && own >= NEW_LOUD : !same || S.up > 2.5)) { this.ahead = S.ahead; this.lastPick = S.t; this.pre = S.pre; this.preDb = S.db; this.own = null; this.softOwn = P; return true; }
      }
    }
    return false;
  }

  /** PICK_AHEAD: what is new since the pick A (null: nothing to compare with). */
  above(fr, t, A, win) { return PICK_AHEAD && fr.wave && A ? newSound(fr.wave(), fr.sr, t - A.at, A.quiet, A.A, win) : null; }

  /** Which string the new part of the sound belongs to: { m, n, strong }; n = 0 when it is no string of this oud. */
  pickOf(map, pre, y = null, over = NEW_OVER) {
    const r = newPick(map, pre, REF_SHIFT, over); if (!r || r.s < 0.5) return null;
    let e = 0, a = 0; for (let i = 0; i < map.length; i++) { a = Math.max(a, map[i]); e = Math.max(e, map[i] - (pre ? over * pre[i] : 0)); }
    // the period is the better pitch (a string plucked again while it rings: the map loses its middle), also when the map took a partial of it:
    // the period reader takes the shortest clear period, so with a pick 10 dB above the ring a low answer is the pluck, not the ring under it
    const up = r.m - (y ?? r.m), part = [12, 19, 24].some((d) => Math.abs(up - d) <= 0.6);
    // over what rings (`over` = KEEP) the period can be one that several strings share: the lower pitch must have partials of its own in the rest
    const low = over !== AH.KEEP || (y != null && ownParts(map, y, Math.round(2 ** (up / 12)), REF_SHIFT) >= OWN_PARTS);
    const m = y != null && (Math.abs(up) <= CLOSE || (low && ((up > 11 && r.at(y) >= 0.75 * r.s) || (part && this.peakDb - this.preDb > 10)))) ? y : r.m;
    return { m, map: r.m, s: r.s, strong: e > a * 0.01, ...this.who(m) };
  }
  who(m) {
    const L = this.locked && this.strings.find((s) => s.n === this.locked), near = [...this.strings].sort((x, y) => Math.abs(x.midi - m) - Math.abs(y.midi - m))[0], dev = near ? Math.abs(near.midi - m) : 99;
    if (L && this.told && Math.abs(m - this.toldM) <= 1.2) return { n: L.n, dev: 0 };   /* SURE_STRING: his answer holds near the pitch he answered about */
    if (L && !this.told) {
      if (Math.abs(L.midi - m) <= OTHER_FAR / 100) return { n: L.n, dev };
      if (TUNE_NEW.WHOLE) { const w = this.mem.weigh(m, REF_SHIFT, 0, L.n); if (w.n) return { n: w.n, dev: w.dev }; }
      return { n: Math.abs(L.midi - m) <= 6.5 && dev > OTHER_NEAR / 100 ? L.n : dev <= OTHER_NEAR / 100 ? near.n : 0, dev };
    }
    if (TUNE_NEW.WHOLE) { const w = this.mem.weigh(m, REF_SHIFT, 0, this.asked); return { n: w.n, dev: w.dev }; }
    return { n: dev <= 2.5 ? near.n : 0, dev };
  }
  /** A thick string can start on its third partial (low دو heard as صول a twelfth up, for 0.2 s). The period reader takes the shortest period that fits, so when
      it stays on one an octave or a twelfth LOWER right after a pick that had nothing ringing under it, the lower one was plucked. */
  lower(own, c) {
    const m = midiRef(c.f); own.low = c.d < 0.1 && [12, 19, 24].some((d) => Math.abs(own.m - m - d) <= 0.6) ? own.low + 1 : 0;
    if (own.low < LOW_LOOKS) return;
    const P = { m, ...this.who(m) }; if (!P.n) return;
    this.voiceAt = null; this.gl = []; this.said = null; this.mine(P); Object.assign(own, { n: P.n, m, low: 0, alone: false });   /* (the partial wanders at the start: no voice) */ if (TUNE_NEW.WHOLE) { this.mem.now = null; this.mem.start(m, REF_SHIFT, P.n, this.locked || this.asked || 0); }
  }
  /** The pick has its pitch: what a tap or an answer said still counts for it, or not. */
  mine(P) {
    if (this.told && Math.abs(P.m - this.toldM) > 1.2) { this.letGo(); Object.assign(P, this.who(P.m)); }
    const L = this.locked && !this.told && this.strings.find((s) => s.n === this.locked);
    if (L && P.n && P.n !== L.n) {   /* told once "That was string 4", plucked again: believe him, when it may be the tapped string too high */
      const high = P.m > L.midi && (P.m - L.midi) * 100 <= SHARP_MAX;
      if (high && this.said && this.said.n === P.n && this.onsetT - this.said.at > 0.6) { P.n = L.n; P.dev = 0; } else this.said = { n: P.n, at: this.onsetT };
    }
  }
  /** By 0.16 s after the pick the string that was plucked owns this pluck; nothing else is named or credited until the next pick. */
  decideOwn(fr, t) {
    if (this.own && this.own.at === this.onsetT) return;
    let P = this.softOwn; this.softOwn = null;
    if (!P) {
      const age = t - this.onsetT, alone = this.peakDb - this.preDb > ALONE;
      if (age > OWN_LAST || age < VOTE_FROM) return;
      const c1 = fr.cands.find((c) => c.k === 1 && c.d < CLEAR), y = c1 ? midiRef(c1.f) : null; this.ys.push([y, c1 ? c1.d : 1]);
      const N = alone ? null : this.above(fr, t, this.ahead), p = N ? this.pickOf(N.rest, N.was, y, AH.KEEP) : this.pickOf(fr.map, this.pre, y); if (p) { p.db = fr.db; p.sure = !!N; this.votes.push(p); }
      if (age < OWN_AT - 1e-6) {
        if (!alone || age < OWN_EARLY) return;
        const both = this.votes.slice(-2), run = this.ys.slice(-5), ym = run.map((v) => v[0]);
        if (p && both.length === 2 && y != null && this.ys.length > 1 && this.ys[this.ys.length - 2][0] != null && both.every((v) => v.n && v.dev < CLOSE && Math.abs(v.map - y) <= 0.6)) P = p;
        else if (run.length === 5 && run.every((v) => v[1] < SOLID) && this.votes.filter((v) => Math.abs(v.map - y) <= CLOSE).length >= 2 && Math.max(...ym) - Math.min(...ym) <= 0.6) P = { m: y, s: 1, strong: true, ...this.who(y) };
        else return;
        if (!P.n) return;
      } else {
        const was = this.prevOwn, ys = this.ys.filter((v) => v[0] != null);
        P = this.votes.map((v) => ({ v, w: this.votes.reduce((a, q) => a + (Math.abs(q.m - v.m) <= 0.6 ? q.s * 10 ** ((q.db - this.peakDb) / 20) : 0), 0) })).sort((a, b) => b.w - a.w)[0]; P = P && P.v;
        if (was && was.n && !this.locked && !this.votes.some((v) => v.sure) && this.onsetT - was.at < 10 && ys.length >= 5 && ys.length >= 0.75 * this.ys.length && ys.every((v) => Math.abs(v[0] - was.m) <= 0.8)
          && !(P && P.n !== was.n && [12, 19, 24].some((d) => Math.abs(Math.abs(P.m - was.m) - d) <= 0.5))) P = { m: median(ys.map((v) => v[0])), s: 1, strong: true, n: was.n, dev: 0 };
        const by = P ? this.votes.filter((q) => Math.abs(q.m - P.m) <= 0.6).length + 4 * ys.some((v) => Math.abs(v[0] - P.m) <= 0.6) : 0;
        if (!P || (!P.n && age < OWN_LAST - 0.05) || (by < 4 && age < 0.3)) return;   /* not clear yet: asked again with every frame until OWN_LAST, then this pick stays unread */
      }
    }
    this.mine(P); this.own = { at: this.onsetT, n: P.n, m: P.m, alone: this.peakDb - this.preDb > ALONE, low: 0 }; this.prevOwn = this.own; if (TUNE_NEW.WHOLE) this.mem.start(P.m, REF_SHIFT, P.n, this.locked || this.asked || 0);
    const s = this.strings.find((x) => x.n === P.n);
    // named at once when it is about as loud as what was heard last (another string may still cover its reading); a faint one waits for its own reading
    if (s && (!this.locked || this.locked === s.n) && fr.db > this.loudest - 12 && (!this.cur || this.cur.n !== s.n || this.curAt !== this.onsetT)) {
      if (!this.cur || this.cur.n !== s.n) { this.cur = s; this.curT = t; this.target = null; this.disp = null; this.buf = []; this.sbuf = []; this.nbuf = []; this.glitch = 0; this.bestD = 1; this.b1 = []; this.b2 = []; this.beatF = []; this.clash = null; this.snap = true; }
      this.curAt = this.onsetT; this.mode = 'live'; this.lastGood = t;
    }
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
    const real = TUNE_SETTLED && this.sbuf && this.sbuf.length >= SETTLE_N ? median(this.sbuf) : null;
    // in at IN_TUNE_FINE, out again only past IN_TUNE_FINE + 1 (a string hovering at 3 cents flipped 11 times)
    const settled = this.calm.see(real, this.lastT, this.onsetT, this.cur ? this.cur.n : 0);   // CALM_DIP
    this.fineIn = settled != null && Math.abs(settled) <= IN_TUNE_FINE + (this.fineIn && settled === real ? 1 : 0);
    const inTune = TUNE_SETTLED ? this.fineIn : c != null && Math.abs(Math.round(c)) <= IN_TUNE;
    const prev = settled == null && this.cur && this.lastSet && this.lastSet.n === this.cur.n && (!LOW5_ASK || this.lastSet.midi === this.cur.midi) ? this.lastSet.v : null;   /* LOW5_ASK: cents to another goal are no reading */
    const m = OLD_WORD && prev != null && this.now.length >= OLD_WORD_N ? median(this.now) : null, stale = m != null && zone(m) !== zone(prev) && Math.abs(m - prev) > TICK_LOSE;
    return { mode: this.mode, string: this.cur, oct: this.oct, late: !!this.cur && !(this.first && this.first.at === this.onsetT && this.first.n === this.cur.n), cents: c, inTune, settled, prev, stale, slow: SLOW_NOW && settled != null && nearlyThere(settled, this.sbuf.slice(-SLOW_N)), moving: TURN_LIVE && this.movedAt != null && this.movedAt >= this.onsetT && this.lastT - this.movedAt < TURN_REST, turned: TURN_LIVE && (this.mode === 'hold' || this.lastT - this.lastGood > 0.1) && this.movedAt != null && this.movedAt >= this.onsetT && this.lastGood - this.movedAt < TURN_END, age: this.cur && this.lastT != null && this.curT != null ? this.lastT - this.curT : 0, almost: c != null && Math.abs(settled ?? c) <= IN_TUNE,
      heard: this.heard, locked: this.locked, db: this.db, other: this.mode === 'far' ? this.other : null, credit: !TUNE_NEW.PLUCK || (!this.loose && (this.own ? this.own.at === this.onsetT && !!this.cur && this.own.n === this.cur.n : this.curAt === this.onsetT)),
      clash: TUNE_PAIR_BEAT && this.cur && this.cur.n <= 5 ? this.clash || (this.clashHold && this.clashHold.n === this.cur.n && this.lastT < this.clashHold.until ? this.clashHold.clash : null) : null };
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

// TUNER_CALM (2026-12-12, tuner-design critique round 2, fixes 1-8, 12, 13): one calm screen.
// - It listens as soon as it opens (listen()); no Start / Stop. The one brass button is always the next step.
// - Six pegs on top (low to high, string 6 on the left), one pip per string of the course, filled per in-tune pluck.
// - ONE_TRUTH: the needle, the number and the colour all come from one value: the settled reading of this pluck, else the
//   last settled reading of the same string, else (neutral colour, "Listening…") the live median.
// - Colours match the gauge: green within IN_TUNE_FINE, amber within IN_TUNE, red beyond.
// - PAIRS_SESSION: each course keeps its last two plucks for the whole tuning session (T1: the lesson step stalled at
//   4 of 6 on a tuned oud); a new pick within PAIR_MERGE s of the last one on the same course is the same pluck.
// - REF_ASK: two strings that sit REF_ASK_OFF+ cents off together (within REF_ASK_SPREAD of each other) ask once, before
//   any red, "Keep my oud at A = 415?" (T4); until a second string is heard, a string that far off shows no verdict.
// MIC_BACK (23 December): a microphone the phone took away while tuning is opened again by itself (see keepMic). Off = as before: the tuner stays deaf.
export const MIC_BACK = true;
// TUNER_RETURN (23 December): the app was left with the tuner open and is shown again: the tuner listens again. The app's own handler stops
// everything first, so the tuner's handler found nothing to go back to: "Starting…" for good, no microphone and no button. Off = as before.
export const TUNER_RETURN = true;
export const TUNER_CALM = true, PAIR_MERGE = 0.6, REF_ASK_OFF = 40, REF_ASK_SPREAD = 20, OCT_OPEN = 4, OCT_FRETTED = 12, TICK_KEEP_MIN = 10;
const centsWords = (c) => { const r = Math.round(Math.abs(c)); return r === 0 ? 'Right on the note' : `${r} cent${r === 1 ? '' : 's'} ${c < 0 ? 'low' : 'high'}`; };

/**
 * The tuner screen. opts: { audioCtx, strings: () => [{n, ar, name, midi}], toast, applyTuning, refPitch: {get, set},
 * songNotes: () => { label, notes }, playTone(midi, dur), guide: { on(), done(), skip() } (Today's lesson tune step),
 * back: () => { label, fn, n } | null (opened from a lesson: the way back, and the string it asked for) }.
 * Elements (index.html #tunerView): #tuStrings #tuCard #tuLevel #tuMode #tuString #tuLatin #tuGauge #tuNote #tuWord
 * #tuCents #tuHint #tuHear #tuOct #tuSeg #tuSkip #tuStart #tuRef #tuRefSheet #tuRefB #tuRefYes #tuRefNo.
 */
export function createTuner({ audioCtx, strings, toast = () => {}, applyTuning = null, refPitch = null, songNotes = null, playTone = null, guide = null, back = null, after = null, onTuned = null, string5 = null }) {
  const $ = (s) => document.querySelector(s);
  const ui = { card: $('#tuCard'), str: $('#tuString'), note: $('#tuNote'), latin: $('#tuLatin'), word: $('#tuWord'), cents: $('#tuCents'), hint: $('#tuHint'),
    mode: $('#tuMode'), lvl: $('#tuLevel'), list: $('#tuStrings'), btn: $('#tuStart'), hear: $('#tuHear'), oct: $('#tuOct'), seg: $('#tuSeg'), skip: $('#tuSkip'),
    ref: $('#tuRef'), sheet: $('#tuRefSheet'), sheetB: $('#tuRefB'), yes: $('#tuRefYes'), no: $('#tuRefNo'), sheetT: $('#tuRefT') };
  let needle = buildGauge($('#tuGauge'));
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tr = new StringTracker(strings()), nt = new NoteTracker();
  let active = false, want = false, gen = 0, stream = null, nodes = [], an = null, buf = null, an2 = null, buf2 = null, an3 = null, buf3 = null, raf = 0, lastA = 0, silentSince = null, heardAny = false, micErr = null, backAt = -9e9, backTimer = 0, pend = 0;
  let anyNote = false, ask = null, oct = null, shown = {}, act = null, suggest = null, nextN = null, needleDeg = 0, needleT = null, retTimer = 0, resumeOnShow = false;
  const heardOk = new HeardOk(), wasTuned = new Set(), tunedNow = new Set(), pairs = new Map(), settledBy = new Map();   // course midi -> { plucks: [{ onset, v }] }; string n -> last settled cents
  let leadAt = 0, tickAt = 0, refAsk = null, refDeclined = false, startedAt = 0, fifth = null;
  const log = [], LEAD_NEXT = 1.4, wave = () => { an3.getFloatTimeDomainData(buf3); return buf3; };
  const set = (key, elm, prop, val) => { if (shown[key] !== val) { shown[key] = val; elm[prop] = val; } };
  const byN = (n) => tr.strings.find((x) => x.n === n);
  const courseOf = (s) => tr.strings.filter((x) => x.midi === s.midi);
  const paired = (s) => TUNE_PAIRS && s && tr.strings.some((x) => x.midi === s.midi && x.n <= 5);
  const pipsOf = (s) => { if (tunedNow.has(s.n)) return paired(s) ? 2 : 1; const P = pairs.get(s.midi); return P ? Math.min(paired(s) ? 2 : 1, P.plucks.filter((q) => Math.abs(q.v) <= IN_TUNE_FINE + 1).length) : 0; };
  const nextString = () => [...tr.strings].sort((a, b) => b.n - a.n).find((x) => !tunedNow.has(x.n)) || null;
  const allDone = () => tr.strings.length > 0 && tr.strings.every((x) => tunedNow.has(x.n));

  // ---- pegs: six round pegs, string 6 on the left (low) to string 1 on the right (high), like the oud's own order of pitch
  let both = false;   // FIRST_BOTH: the card says two strings, so no peg is lit
  function pegs() {
    const v = tr.view, ul = ui.list; ul.innerHTML = '';
    for (const s of [...tr.strings].sort((a, b) => b.n - a.n)) {
      const on = !anyNote && !oct && !ask && v.string && v.string.midi === s.midi && v.mode !== 'wait' && !nameless(v) && !both, done = tunedNow.has(s.n), pip = pipsOf(s), np = paired(s) ? 2 : 1;
      const cls = ['tstr', done ? 'tuned' : '', on ? 'on' : '', tr.locked === s.n ? 'lock' : '', !tr.locked && (ask ? ask.ns.includes(s.n) : nextN === s.n && !done) ? 'next' : ''].join(' ').replace(/\s+/g, ' ').trim();
      const li = document.createElement('li');
      li.innerHTML = `<button type="button" class="${cls}" data-n="${s.n}" aria-pressed="${tr.locked === s.n}" aria-label="String ${s.n}, ${latinName(s.midi)}${done ? ', in tune' : ''}">` +
        `<span class="tz-peg"><span class="ar">${s.ar}</span></span><span class="tz-pips" aria-hidden="true">${Array.from({ length: np }, (_, k) => `<i class="${k < pip ? 'f' : ''}"></i>`).join('')}</span><span class="tn">${s.n}</span></button>`;
      ul.append(li);
    }
    shown.pegs = pegKey();
  }
  const pegKey = () => { const v = tr.view; return `${anyNote}|${!!oct}|${tr.strings.map((s) => s.midi).join()}|${tr.locked}|${nextN}|${ask ? ask.ns : ''}|${v.mode !== 'wait' && v.string && !nameless(v) && !both ? v.string.midi : ''}|${tr.strings.map((s) => pipsOf(s)).join('')}|${[...tunedNow].join()}`; };
  ui.list.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-n]'); if (!b) return;
    if (anyNote) setAny(false);
    const n = +b.dataset.n, told = !!ask && (ask.ns.includes(n) || (TUNE_NEW.WHOLE && !!byN(n) && Math.abs(ask.m(n) - byN(n).midi) <= 4.5)); if (told && n !== ask.guess) settledBy.delete(ask.guess);
    if (told) tr.believe(n, ask.m(n)); else tr.lock(tr.locked === n ? null : n); ask = null; suggest = null; leadAt = 0; clearTimeout(retTimer); retTimer = 0;
    draw(true);
  });

  // ---- the links row (fixed height): Hear the string, Octave check, Any note / Open strings, Skip tuning (Today's lesson)
  let hearTarget = null, muteUntil = -1;
  ui.hear.addEventListener('click', () => {
    if (!hearTarget || !playTone) return;
    const ac = audioCtx(); ac.resume().catch(() => {});
    playTone(hearTarget.midi, 1.8); muteUntil = ac.currentTime + 3.4;   /* TUNE_HEAR: its own tone is not a reading */
  });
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
  const startOct = () => { const P = octPairs(); if (!P.length) return; if (anyNote) setAny(false); tr.lock(null); ask = null; oct = { pairs: P, i: 0, stage: 0, s: [], res: [], until: 0 }; draw(true); };
  const stopOct = () => { oct = null; draw(true); };
  ui.oct.addEventListener('click', startOct);
  ui.skip.addEventListener('click', () => { if (guide) guide.skip(); });
  // OCTAVE_CHECK (2026-12-11, Abu Rami's عيار): the low open string, then the same note an octave up; reads the frame's own
  // pitch (the string tracker folds an octave up into the open string). Pass mark: OCT_OPEN cents for two open strings (the
  // tuner's own bar), OCT_FRETTED for a fretted note (the finger's place counts too).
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
        const c = Math.round((median(oct.s.slice(-20)) - oct.low - 12) * 100), ok = Math.abs(c) <= (p.d === 0 ? OCT_OPEN : OCT_FRETTED);
        oct.res.push(ok); oct.ok = ok; oct.cents = c; oct.blame = p.d === 0 ? octBlame((oct.low - p.L.midi) * 100, (oct.low + 12 - p.H.midi) * 100 + c) : null; oct.until = t + 2.8; draw(true);
      }
    }
  }
  function octView() {
    if (oct.done) {
      const k = oct.res.filter(Boolean).length, all = k === oct.res.length;
      return { state: all ? 'ok' : 'near', str: 'Octave check', note: all ? '✓' : `${k}/${oct.res.length}`, latin: '', word: all ? '✓ All octaves match' : `${k} of ${oct.res.length} match`,
        cents: all ? 'Your oud is in tune.' : 'Tune the string it named, then check again.', hint: '' };
    }
    const p = oct.pairs[oct.i], head = `Octave ${oct.i + 1} of ${oct.pairs.length}`;
    const hi = `string ${p.H.n}${p.d ? ` · finger ${FING[p.d]}` : ''}`;
    if (oct.until) {
      const low = !!(oct.blame && oct.blame.low), c = low ? -oct.cents : oct.cents, X = low ? p.L : p.H;   // TIGHTEN_SURE
      return { state: oct.ok ? 'ok' : 'far', str: head, note: p.ar, latin: '', val: c,
        word: oct.ok ? '✓ Same note' : p.d === 0 ? (c < 0 ? `↑ Tighten string ${X.n}` : `↓ Loosen string ${X.n}`) : (c < 0 ? '↑ Finger toward the body' : '↓ Finger toward the pegs'),
        cents: oct.ok ? `Strings ${p.L.n} and ${p.H.n} agree` : `${Math.abs(c)} cents ${c < 0 ? 'low' : 'high'}${p.d ? ` (or string ${p.H.n} is ${c < 0 ? 'low' : 'high'})` : ''}`, hint: '' };
    }
    if (oct.stage === 0) return { state: 'listen', str: head, note: p.L.ar, latin: latinName(p.L.midi), word: `Open string ${p.L.n}`, cents: 'Pluck it and let it ring', hint: '' };
    return { state: 'listen', str: head, note: p.ar, latin: latinName(p.L.midi + 12), word: `Now ${hi}`, cents: 'The same note, an octave higher', hint: '' };
  }

  // ---- ANY_NOTE: the nearest note of the song he is on (a finger's place)
  function setAny(on) {
    if (!ANY_NOTE || on === anyNote) return;
    anyNote = on; ask = null; oct = null; tr.clear(); nt.reset();
    if (on && songNotes) nt.setNotes(songNotes().notes);
    needle = buildGauge($('#tuGauge'), on ? NOTE_OK : null);
    draw(true);
  }
  ui.seg.hidden = !ANY_NOTE || !songNotes;
  ui.seg.addEventListener('click', (e) => { const b = e.target.closest('[data-tm]'); if (b) setAny(b.dataset.tm === 'note'); });

  // ---- a low string the Settings do not expect (owner, 2026-11-28): offer the matching string-6 tuning
  function lowFix(h) {
    if (h == null || !applyTuning || h > 41.6) return null;
    const S = strings(), s6 = S.find((s) => s.n === 6); if (!s6) return null;
    const k6 = STRING6_OPTIONS.findIndex((o) => Math.abs(o.midi - h) < 0.6);
    if (k6 < 0 || STRING6_OPTIONS[k6].midi === s6.midi) return null;
    const p = TUNING_PRESETS_6.find((q) => q.s6 === k6 && q.s5 === 1) || TUNING_PRESETS_6.find((q) => q.s6 === k6);
    return p ? { s5: p.s5, s6: p.s6, ar: p.ar, low: STRING6_OPTIONS[k6].ar } : { s5: 1, s6: k6, ar: `${STRING6_OPTIONS[k6].ar} · فا`, low: STRING6_OPTIONS[k6].ar };
  }

  // ---- REF_ASK (REF_PITCH, decided 2026-12-11: never tell him to retune to 440; Abu Rami tunes at 415-420)
  function refCheck() {
    if (!refPitch || refDeclined || refAsk) return;
    const vals = [...settledBy.entries()];
    const far = vals.filter(([, c]) => Math.abs(c) >= REF_ASK_OFF);
    let pick = null;
    if (far.length >= 2) { const c = far.map(([, x]) => x); if (Math.max(...c) - Math.min(...c) <= REF_ASK_SPREAD) pick = far; }
    if (!pick && vals.length >= 3) { const c = vals.map(([, x]) => x), m = c.reduce((a, b) => a + b, 0) / c.length; if (Math.abs(m) >= 15 && Math.max(...c) - Math.min(...c) <= REF_ASK_SPREAD) pick = vals; }
    if (!pick) return;
    const mean = pick.reduce((a, [, c]) => a + c, 0) / pick.length;
    let hz = Math.round(refPitch.get() * 2 ** (mean / 1200));
    if (!DOZAN.STEP) for (const std of [392, 415, 420, 432]) if (Math.abs(hz - std) <= 2) { hz = std; break; }
    if (hz < (DOZAN.STEP ? REF_MIN : 385) || hz > (DOZAN.STEP ? REF_MAX : 452) || hz === refPitch.get()) return;
    refAsk = { hz, cents: Math.round(mean), ns: pick.map(([n]) => n).sort((a, b) => a - b) };
  }
  // ---- LOW5_ASK: which note is string 5? (string5: { sure(): somebody chose it, set(index) })
  const askFifth = () => LOW5_ASK && !!string5 && tr.strings.length === 5 && !string5.sure();
  function fifthCheck(h) {
    if (fifth || refAsk || !askFifth()) return;
    const o = [...settledBy.entries()].filter(([n]) => n !== 5).map(([, c]) => c);
    if (!o.length && refPitch && !refDeclined) return;   // the first string heard: "Pluck another string" (REF_ASK) comes before
    const k = lowFifth(h - (o.length ? median(o) / 100 : 0)); if (k == null) return;
    fifth = { list: [k, 0, 1, 2, 3].filter((x, i, a) => a.indexOf(x) === i), i: 0 }; ask = null;   // the note it sounds like, then صول, then the others settledBy.delete(5);
  }
  function answerFifth(k) { fifth = null; settledBy.delete(5); pairs.clear(); tr.clear(); shown = {}; string5.set(k); draw(true); }
  ui.yes.addEventListener('click', () => {
    if (fifth) { answerFifth(fifth.list[fifth.i]); return; }
    if (!refAsk) return; const hz = refAsk.hz;
    refPitch.set(hz); if (LOW5_ASK) tr.lastSet = null; refAsk = null; settledBy.clear(); pairs.clear(); tr.clear(); shown = {};
    toast(`Tuning pitch A = ${hz} Hz. The tuner and the lessons follow it; 440 is in Settings.`, 4500); draw(true);
  });
  ui.no.addEventListener('click', () => { if (fifth) { fifth.i = (fifth.i + 1) % fifth.list.length; draw(true); return; } refAsk = null; refDeclined = true; draw(true); });

  // ---- the next step (the one brass button)
  ui.btn.addEventListener('click', () => { if (act && act.fn) act.fn(); });
  function nextAct(v, state, fix) {
    if (state === 'tap') return { label: 'Start listening', fn: () => { audioCtx().resume().catch(() => {}); } };
    if (micErr || state === 'mic') return { label: 'Try the microphone again', fn: () => { stop(); want = true; start(); } };
    if (refAsk || fifth) return null;
    if (oct) return oct.done ? { label: 'Back to tuning', fn: stopOct } : { label: 'Stop the octave check', fn: stopOct, quiet: true };
    const ret = back && back();
    if (ret) return { label: ret.label, fn: ret.fn };
    if (fix) return { label: `Use <b dir="rtl">${fix.ar}</b> tuning`, fn: () => applyTuning(fix) };
    if (anyNote) return { label: 'Tune the open strings', fn: () => setAny(false), quiet: true };
    // U7 (fix round 2026-12-13): Tune as a tool hands back to what he was about to play: every string in tune -> "Play line N ›"
    // (the octave check stays as the link beside it)
    if (allDone()) return guide && guide.on() ? { label: 'Next step ›', fn: () => guide.done() } : (after && after()) || { label: 'Check the octaves', fn: startOct };
    if (['near', 'far', 'listen', 'check'].includes(state) && (v.mode === 'live' || v.mode === 'hold')) return null;
    if (state === 'ok' && v.string && !tunedNow.has(v.string.n)) return null;   // "Pluck it once more to confirm" first   // tuning a string: the instruction is the only thing
    if (tr.locked && !tunedNow.has(tr.locked)) return null;   // tuning the string he chose: nothing else to do yet
    const N = suggest && !tunedNow.has(suggest) ? byN(suggest) : nextString();
    if (!N) return null;
    // RC9 (recheck 2026-12-13: "Pluck any open string" over a button "Start with string 6" said two things at once): before
    // any string is in tune the button offers the guided way in plain words; once a string is suggested, the big line says
    // "Pluck string N" and the button steps aside (one instruction)
    if (suggest === N.n && !tr.locked) return null;
    const first = !tunedNow.size && !suggest;
    return { label: first ? 'Guide me string by string' : `Next: string ${N.n} <bdi class="ar">${N.ar}</bdi>`, fn: () => { suggest = N.n; if (tr.locked) tr.lock(N.n); draw(true); }, n: N.n };
  }

  function draw(force) {
    if (force) shown = {};
    const V = anyNote ? viewNote() : viewStrings();
    set('state', ui.card.dataset, 'state', V.state);
    set('held', ui.card.dataset, 'held', String(!!V.held));
    set('help', ui.card.dataset, 'help', String(HELP_WHOLE && !anyNote && (V.state === 'mic' || !!(micErr && !active))));
    set('val', ui.card.dataset, 'val', V.val == null ? '' : String(Math.round(V.val)));
    set('str', ui.str, 'textContent', V.str || ' ');
    set('latin', ui.latin, 'textContent', V.latin || '');
    set('note', ui.note, 'textContent', V.note || '');
    set('word', ui.word, 'textContent', V.word || '');
    set('wlong', ui.word.classList, 'value', (V.word || '').length > 16 ? 'tz-word long' : 'tz-word');
    const whole = (x) => (shown.help === 'true' ? x.replace(/ ›/g, '\u00a0›') : x);   // HELP_WHOLE: no line begins with an arrow
    set('cents', ui.cents, 'textContent', whole(V.cents || ''));
    set('hint', ui.hint, 'textContent', whole(V.hint || ''));
    set('mode', ui.mode, 'textContent', anyNote ? 'Any note' : tr.locked ? `String ${tr.locked} only` : 'Auto');
    if (refPitch) set('ref', ui.ref, 'textContent', `A ${refPitch.get()}`);
    // the needle: the same value as the number and the colour
    needle.__to = V.val != null && !['wait', 'off', 'other', 'mic'].includes(V.state) ? degOf(Math.max(-50, Math.min(50, V.val))) : 0;
    const lv = active ? Math.max(0, Math.min(1, ((anyNote ? nt.view.db : tr.view.db) + 80) / 55)) : 0, lvs = `${(lv * 100).toFixed(0)}%`;
    if (shown.lv !== lvs) { shown.lv = lvs; ui.lvl.style.width = lvs; }
    if (shown.pegs !== pegKey()) pegs();
    // links
    hearTarget = V.hear || null;
    const hk = hearTarget && playTone ? hearTarget.label : '';
    if (shown.hear !== hk) { shown.hear = hk; ui.hear.hidden = !hk; if (hk) ui.hear.innerHTML = `▶ ${hk}`; }
    const ok = !anyNote && !oct && active && (!allDone() || !!(after && after() && !(guide && guide.on()))) ? 'Octave check' : '';   /* during the check, the brass row stops it; U7: beside Play line N */
    if (shown.ok !== ok) { shown.ok = ok; ui.oct.hidden = !ok; }
    const sk = anyNote ? 'strings' : 'note';
    if (shown.seg !== sk) { shown.seg = sk; const b = ui.seg.querySelector('[data-tm]'); b.dataset.tm = sk; b.textContent = sk === 'note' ? 'Any note' : 'Open strings'; }
    const g = !!(guide && guide.on()) && !allDone() && !oct;
    if (shown.skip !== g) { shown.skip = g; ui.skip.hidden = !g; }
    // the sheet
    const rk = fifth ? `5|${fifth.list[fifth.i]}` : refAsk ? `${refAsk.hz}` : '';
    if (shown.sheet !== rk) {
      shown.sheet = rk; ui.sheet.hidden = !rk;
      if (LOW5_ASK && ui.sheetT) ui.sheetT.textContent = fifth ? 'Which note is your string 5?' : FIRST_BOTH && refAsk && refAsk.cents > 0 ? 'Your oud is tuned higher, all together' : 'Your oud is tuned lower, all together';
      if (fifth) {
        const k = fifth.list[fifth.i], o = STRING5_OPTIONS[k].ar;
        ui.sheetB.textContent = fifth.i === 0 ? `It sounds like low ${o}. Not sure? Choose ${o}: then the string never gets too tight.` : `Choose ${o} only if you know your oud has it on string 5.`;
        ui.yes.textContent = `My string 5 is ${o}`; ui.no.textContent = 'Another note';
      } else
      if (refAsk) {
        const S = refAsk.ns, c = refAsk.cents;
        ui.sheetB.textContent = `String${S.length > 1 ? 's' : ''} ${S.slice(0, -1).join(', ')}${S.length > 1 ? ' and ' : ''}${S[S.length - 1]} ${S.length > 2 ? 'are all' : S.length > 1 ? 'are both' : 'is'} about ${Math.abs(c)} cents ${c < 0 ? 'under' : 'over'} A = ${refPitch.get()}. Many players tune at A = ${refAsk.hz}. Keep your oud as it is, and the tuner and the lessons follow it.`;
        ui.yes.textContent = `Keep my oud at A = ${refAsk.hz}`; ui.no.textContent = `No, I tune to A = ${refPitch.get()}`;
      }
    }
    // the brass button
    act = nextAct(anyNote ? nt.view : tr.view, V.state, V.fix);
    nextN = act && act.n ? act.n : !tr.locked && suggest ? suggest : null;
    if (shown.pegs !== pegKey()) pegs();
    const ak = act ? `${act.label}|${!!act.quiet}` : '';
    if (shown.act !== ak) {
      shown.act = ak; ui.btn.classList.toggle('tz-off', !act); ui.btn.setAttribute('aria-hidden', String(!act)); ui.btn.tabIndex = act ? 0 : -1;
      ui.btn.classList.toggle('primary', !!act && !act.quiet); ui.btn.classList.toggle('second', !!act && !!act.quiet);
      if (act) ui.btn.innerHTML = act.label;
    }
    return needle.__to;
  }

  // ---- the open strings
  const askView = () => ({ state: 'check', str: `String ${ask.ns.join(' or ')}`, note: '', latin: '', word: 'Which string is it?', cents: 'Tap its peg', hint: '' });
  function viewStrings() {
    both = false;
    const v = tr.view, s = v.string, live = v.mode === 'live' || v.mode === 'hold';
    if (active && !oct && s && v.mode === 'live' && v.settled != null && v.credit) {
      // PAIRS_SESSION: every settled pluck of a course, kept for the session; a re-pick inside PAIR_MERGE s is the same pluck
      const clash = !!(TUNE_PAIR_BEAT && v.clash && paired(s));
      const P = pairs.get(s.midi) || { plucks: [] }; pairs.set(s.midi, P);
      if (clash) {
        if (P.plucks.length && P.plucks[P.plucks.length - 1].onset === tr.onsetT) P.plucks.pop();
      } else {
        const last = P.plucks[P.plucks.length - 1];
        if (!last || (last.onset !== tr.onsetT && tr.onsetT - last.onset >= PAIR_MERGE)) { P.plucks.push({ onset: tr.onsetT, v: v.settled }); if (P.plucks.length > 2) P.plucks.shift(); }
        else { last.onset = tr.onsetT; last.v = v.settled; }
      }
      settledBy.set(s.n, v.settled); courseOf(s).forEach((x) => settledBy.set(x.n, v.settled));
      refCheck();
      const pq = P.plucks, pairOk = !paired(s) || (pq.length === 2 && pq.every((q) => Math.abs(q.v) <= IN_TUNE_FINE + 1) && Math.abs(pq[0].v - pq[1].v) <= PAIR_GAP);
      if (v.inTune && pairOk && !clash && !v.moving) { courseOf(s).forEach((x) => { tunedNow.add(x.n); wasTuned.add(x.n); }); tickAt = Date.now(); onTuned?.(s.n); }
      else if (clash || Math.abs(v.settled) > TICK_LOSE) courseOf(s).forEach((x) => { tunedNow.delete(x.n); if (Math.abs(v.settled) < FAR_FROM) wasTuned.delete(x.n); });   // FAR_HIGH: a tick lost by a jump is remembered
      if (suggest && tunedNow.has(suggest)) { suggest = null; if (TUNE_NEW.LEAD) leadAt = tr.lastT + LEAD_NEXT; }
      if (tr.told && tunedNow.has(tr.locked)) tr.letGo();
    }
    if (LOW5_ASK && active && !oct) {
      if (s && s.n === 5 && v.mode === 'live' && v.settled != null && !v.late) fifthCheck(s.midi + v.settled / 100);
      else if (!s && tr.lowHeard != null) { fifthCheck(tr.lowHeard); if (fifth) tr.lowHeard = null; }
      if (fifth) return { state: 'check', str: 'String 5', note: '', latin: '', word: 'Which note is it?', cents: '', hint: '' };
    }
    const L = tr.locked ? byN(tr.locked) : null, Sg = !L && suggest ? byN(suggest) : null;
    if (!active) {
      const T = L || Sg;
      return { state: 'off', str: T ? `String ${T.n}` : '', note: T ? T.ar : '', latin: T ? latinName(T.midi) : '', word: micErr ? micErr.title : 'Starting…',
        cents: micErr ? micErr.fix : '', hint: micErr ? micErr.hint : '' };
    }
    if (audioCtx().state !== 'running' && performance.now() - startedAt > 1000) return { state: 'tap', str: '', note: '', latin: '', word: 'Tap to start listening', cents: 'The phone needs one tap for sound', hint: '' };
    if (oct) return { ...octView() };
    const hearOf = (x) => x ? { midi: x.midi, label: `Hear <bdi class="ar">${x.ar}</bdi>` } : null;
    const bare = nameless(v);   // CALM_NAME
    if (bare && v.mode === 'live') { ask = null; return { state: 'listen', val: null, str: '', note: '', latin: '', word: 'Listening…', cents: '', hint: '' }; }
    if (live && s && !bare) {
      if (v.stale || v.turned) { ask = null; return { state: 'listen', held: v.mode === 'hold', val: null, str: `String ${courseOf(s).map((x) => x.n).join(' or ')}`, note: s.ar, latin: latinName(s.midi), word: 'Listening…', cents: '', hint: v.mode === 'hold' ? 'Pluck it once more' : '', hear: hearOf(L || s) }; }   // OLD_WORD
      const set_ = v.settled != null, val = set_ ? v.settled : v.prev != null ? v.prev : tr.target;
      const phase = set_ ? 'set' : v.prev != null ? 'prev' : 'listen';
      const inT = phase === 'set' ? v.inTune : phase === 'prev' ? Math.abs(val) <= IN_TUNE_FINE : false;
      let state = phase === 'listen' ? 'listen' : inT ? 'ok' : Math.abs(val) <= IN_TUNE ? 'near' : 'far';
      const names = courseOf(s).map((x) => x.n).join(' or ');
      const r = Math.round(val), up = r < 0;
      heardOk.see(s.n, tr.onsetT, inT && phase === 'set');
      let word = phase === 'listen' ? 'Listening…' : inT ? '✓ In tune' : up ? (phase === 'set' && v.slow ? 'Slowly' : '↑ Tighten') : '↓ Loosen';   // SLOW_NOW
      let cents = val == null ? '' : Math.abs(r) > 50 && phase !== 'listen' ? `Far too ${up ? 'low' : 'high'} · ${Math.abs(r)} cents` : centsWords(val);
      let hint = '';
      if (state === 'ok' && paired(s)) {
        const P = (pairs.get(s.midi) || { plucks: [] }).plucks, gap = P.length === 2 ? Math.round(Math.abs(P[0].v - P[1].v)) : null;
        hint = tunedNow.has(s.n) ? 'Both plucks in tune' : P.length < 2 || Math.abs(P[0].v) > IN_TUNE_FINE + 1 ? 'Pluck it once more to confirm' : gap > PAIR_GAP ? `The two plucks are ${gap} cents apart · pluck again` : 'Pluck it once more to confirm';
      }
      if (TUNE_PAIR_BEAT && v.clash && paired(s) && phase !== 'listen') {
        if (state === 'ok' || state === 'near') {
          state = 'near'; word = 'Strings don\'t match'; cents = `Pair about ${v.clash.cents} cents apart`; hint = 'Mute one string · tune one at a time';
        } else {
          hint = `The pair also clashes (~${v.clash.cents}¢ apart) · tune one string at a time`;
        }
      }
      // REF_ASK: far off, nothing in tune yet, no answer yet: no verdict until a second string says if the whole oud sits there
      if (refPitch && !refDeclined && tunedNow.size === 0 && phase !== 'listen' && Math.abs(val) >= REF_ASK_OFF && Math.abs(val) <= 230 && [...settledBy.keys()].filter((n) => !courseOf(s).some((x) => x.n === n)).length === 0) {
        state = 'check'; word = 'Pluck another string'; cents = `String ${names} is ${centsWords(val)}`; hint = 'Is the whole oud tuned lower?';
        const o = tr.locked ? [] : bothWays(tr.strings, s, val, v.oct);   // FIRST_BOTH
        if (o.length) { ask = null; both = true; return { state, held: v.mode === 'hold', val: null, str: '', note: '', latin: '', word, cents: `String ${names} too ${val < 0 ? 'low' : 'high'}, or string ${o.join(' or ')} too ${val < 0 ? 'high' : 'low'}`, hint: 'The next string tells', hear: null }; }
      }
      if (refAsk) { state = 'check'; word = 'Keep it there?'; cents = `String ${names} is ${centsWords(val)}`; hint = ''; }
      // LOW5_ASK: no command to a low string 5 before somebody said which note it is
      if (word === '↑ Tighten' && s.n === 5 && askFifth()) {
        const o = [...settledBy.entries()].filter(([n]) => n !== 5).map(([, c]) => c);
        if (lowFifth(s.midi + (val - (o.length ? median(o) : 0)) / 100) != null) {
          ask = null; const base = { held: v.mode === 'hold', val: null, str: `String ${names}`, note: s.ar, latin: latinName(s.midi), cents: '', hint: '', hear: hearOf(L || s) };
          return o.length || !refPitch || refDeclined ? { ...base, state: 'listen', word: 'Listening…' } : { ...base, state: 'check', word: 'Pluck another string' };
        }
      }
      if (TIGHTEN_SURE && word === '↑ Tighten' && tr.locked === s.n && val < -TAP_LOW) {
        const fix = s.n === 6 ? lowFix(s.midi + val / 100) : null;
        if (fix) { ask = null; return { state: 'check', held: v.mode === 'hold', val: null, str: 'String 6', note: fix.low, latin: '', word: `Low ${fix.low} on string 6?`, cents: 'Your oud has another low string', hint: '', fix }; }
        if (val < -SHARP_MAX) { word = 'Too low'; hint = `Is this string ${names}?`; }
      }
      // SURE_STRING: "Tighten" only to a string that is surely this one
      const not = (n) => (TUNE_NEW.WHOLE && tr.mem.now ? tr.mem.notThis(n) : tunedNow.has(n));   // WHOLE: what the plucks so far rule out; else the strings with a tick
      const R = SURE_STRING && !tr.locked && suggest !== s.n && word === '↑ Tighten' ? lookAlikes(tr.strings, s, val, not, v.oct) : SURE_STRING && !tr.locked && suggest !== s.n && word === '↓ Loosen' ? lowLikes(tr.strings, s, val, not) : [], heardAs = (n) => (v.oct != null && tr.strings.some((x) => x.n === n && Math.abs(v.oct - x.midi) <= SHARP_MAX / 100) ? v.oct : s.midi + val / 100);
      if (TUNE_NEW.WHOLE && !tr.locked && v.credit && !refAsk && state !== 'check' && phase === 'set') for (const x of tr.mem.against(s.n, val)) if (!R.some((r) => r.n === x.n)) R.push(byN(x.n) || x);
      if (R.length && v.late) { ask = null; return { state: 'listen', held: v.mode === 'hold', val: null, str: `String ${names}`, note: s.ar, latin: latinName(s.midi), word: 'Listening…', cents: '', hint: '', hear: hearOf(L || s) }; }   // not settled in this pluck yet, or the same pluck fading under a new name: no command and no question
      if (R.length && R.some((x) => x.n === suggest) && (!TUNE_NEW.WHOLE || !tr.mem.now || (tr.mem.p[suggest] || 0) > WHOLE_OTHER)) { ask = null; settledBy.delete(s.n); tr.believe(suggest, heardAs(suggest)); return viewStrings(); }   // the guide asked for that one
      if (R.length && ASK_LESS && Math.abs(val) < ASK_FROM) {
        const up_ = val < 0; ask = null; word = up_ ? 'Too low' : 'Too high'; hint = `If it is string ${R.map((x) => x.n).sort((a, b) => a - b).join(' or ')}, it is too ${up_ ? 'high' : 'low'}`; R.length = 0;
      }
      if (R.length) { ask = { guess: s.n, m: heardAs, ns: [...R, s].map((x) => x.n).sort((a, b) => a - b), at: tr.onsetT }; return askView(); }
      if (TUNE_NEW.WHOLE && ask && ask.at === tr.onsetT && ask.guess === s.n && !tr.locked && !refAsk && word === '↑ Tighten') return askView();   /* asked once in this pluck: the question stays, also when the pitch trembles round a limit */
      ask = null;
      const T = TIGHTEN_SURE && !tr.locked && suggest !== s.n && word === '↑ Tighten' ? [...lookAlikes(tr.strings, s, val, undefined, v.oct), ...farHigh(tr.strings, s, val, (n) => tunedNow.has(n) || wasTuned.has(n))].filter((x) => !courseOf(s).includes(x)) : [];   // only strings with a tick are left here
      if (T.length) { word = 'Too low'; hint = `If it is string ${T.map((x) => x.n).sort((a, b) => a - b).join(' or ')}, it is too high`; }
      if (word === '↑ Tighten' && !tr.locked && notSurely(val, tunedNow.has(s.n) || wasTuned.has(s.n) || heardOk.sudden(s.n, tr.onsetT))) { word = 'Too low'; hint = `Is this string ${names}? Tap its peg`; }   // SAFE_TIGHTEN
      const ret = back && back(), rn = ret && (ret.n || tr.locked);   // from a lesson: the string it asked for (or the one locked)
      if (rn && tunedNow.has(rn) && courseOf(s).some((x) => x.n === rn)) {
        hint = `String ${rn} is in tune · back to the lesson`;
        if (!retTimer) retTimer = setTimeout(() => { retTimer = 0; const r2 = back && back(); if (r2 && tunedNow.has(r2.n || tr.locked)) r2.fn(); }, 2000);
      }
      if (v.mode === 'hold' && !/^If it is/.test(hint)) hint = `Last reading${hint ? ' · ' + hint : ''}`;   // the "If it is string 5" line is long enough alone
      return { state, held: v.mode === 'hold', val, str: `String ${names}`, note: s.ar, latin: latinName(s.midi), word, cents, hint, hear: hearOf(L || s) };
    }
    if (ask && v.mode === 'wait' && !L) return askView();   // the question stays until a tap or the next pluck
    ask = null;
    if (v.mode === 'far') {
      if (v.other && L) return { state: 'other', str: `Tuning string ${L.n}`, note: v.other.ar, latin: latinName(v.other.midi), word: `That was string ${v.other.n}`, cents: `Pluck string ${L.n}, ${L.ar}`, hint: 'Or tap its peg to tune it', hear: hearOf(L) };
      return { state: 'other', str: 'Not an open string', note: v.heard != null ? nameOf(v.heard).ar : '', latin: v.heard != null ? latinName(v.heard) : '', word: 'Pluck an open string', cents: '', hint: '' };
    }
    // waiting
    const fix = lowFix(tr.lowHeard);
    if (!heardAny && silentSince != null && tr.lastT != null && tr.lastT - silentSince > 3) {
      return { state: 'mic', str: '', note: '', latin: '', word: 'No sound from the mic', cents: 'Safari: aA › Website Settings › Microphone', hint: 'Home Screen app: iPhone Settings › Safari › Microphone' };
    }
    if (fix) return { state: 'wait', str: 'String 6', note: fix.low, latin: '', word: `Low ${fix.low} on string 6?`, cents: 'Your oud has another low string', hint: '', fix };
    const T = L || Sg;
    if (T) return { state: 'wait', str: `String ${T.n}`, note: T.ar, latin: latinName(T.midi), word: `Pluck string ${T.n}`, cents: tunedNow.size ? `${tunedNow.size} of ${tr.strings.length} in tune` : '', hint: L ? '' : 'Any open string works too', hear: hearOf(T) };
    return { state: 'wait', str: '', note: '', latin: '', word: 'Pluck any open string', cents: tunedNow.size ? `${tunedNow.size} of ${tr.strings.length} in tune` : word('open'), hint: 'Tap a peg to tune only that string' };
  }

  // ---- any note of the song
  function viewNote() {
    const v = nt.view, n = v.note, live = v.mode === 'live' || v.mode === 'hold', label = songNotes ? songNotes().label : 'the song';
    if (!active) return { state: 'off', str: '', note: '', word: micErr ? micErr.title : 'Starting…', cents: micErr ? micErr.fix : '', hint: micErr ? micErr.hint : '' };
    if (live && n) {
      const val = v.settled ?? v.cents, set_ = v.settled != null, open = !n.finger, r = Math.round(val), low = !!n.tooLow;   // low: LOW_SAID (js/notes.js), no string is tuned to it
      const state = !set_ ? 'listen' : v.inTune ? 'ok' : v.almost ? 'near' : 'far';
      const word = !set_ ? 'Listening…' : v.inTune ? '✓ In tune' : low ? (r < 0 ? 'Too low' : 'Too high') : r < 0 ? (open ? (SURE_STRING && lookAlikes(tr.strings, n, val, (k) => !TIGHTEN_SURE && tunedNow.has(k), v.oct).length ? 'Too low' : '↑ Tighten') : '↑ Slide toward the body') : (open ? '↓ Loosen' : '↓ Slide toward the pegs');
      return { state, held: v.mode === 'hold', val, str: n.name.replace(/ \((high|low)\)$/, ''), note: n.ar, latin: n.string ? (low ? `lower than string ${n.string}` : open ? `open string ${n.string}` : `string ${n.string} · finger ${n.finger}`) : '',
        word, cents: centsWords(val), hint: v.mode === 'hold' ? 'Last reading' : '', hear: { midi: n.midi, label: `Hear <bdi class="ar">${n.ar}</bdi>` } };
    }
    if (v.mode === 'far') return { state: 'other', str: 'Not a note of this song', note: v.heard != null ? nameOf(v.heard).ar : '', latin: v.heard != null ? latinName(v.heard) : '', word: `Play a note of ${label}`, cents: '', hint: '' };
    return { state: 'wait', str: '', note: '', latin: '', word: 'Play a note', cents: `Any note of ${label}`, hint: 'The tuner names the nearest one' };
  }

  function loop(now) {
    if (!active) return;
    raf = requestAnimationFrame(loop);
    const ac = audioCtx(), t = ac.currentTime;
    if (ac.state !== 'running' && now - (loop.res || 0) > 1000) { loop.res = now; ac.resume().catch(() => {}); }
    let to;
    if (now - lastA >= 15) {                     // ≤ ~60 analyses a second, even on 120 Hz screens
      lastA = now;
      an.getFloatTimeDomainData(buf);
      const fr = analyzeFrame(buf, ac.sampleRate);
      if (an2) { fr.map = soundMap(buf, ac.sampleRate); fr.sr = ac.sampleRate; fr.wave = wave; an2.getFloatTimeDomainData(buf2); let e = 0; for (let i = 0; i < buf2.length; i++) e += buf2[i] * buf2[i]; fr.hf = 10 * Math.log10(e / buf2.length + 1e-14); }
      tr.asked = suggest || 0;
      if (leadAt && t >= leadAt) { leadAt = 0; const N = nextString(); if (N && !tr.locked && !ask) suggest = N.n; }
      if (t < muteUntil) { fr.cands = []; fr.db = -120; }
      if (anyNote) { nt.push(fr, t); nt.tick(t); tr.lastT = t; } else if (TUNE_NEW.PLUCK && t < muteUntil) tr.rest(t); else tr.push(fr, t);
      if (t >= muteUntil) { if (fr.db < -110) { silentSince ??= t; if (MIC_BACK && heardAny && t - silentSince > 5 && now - backAt > 4000) { backAt = now; reopenMic(); return; } } else { silentSince = null; heardAny = true; } }
      if (!anyNote) { tr.tick(t); octStep(t, fr); }
      to = draw();
      const v = tr.view;
      if (log.length < 30000) log.push({ t: +t.toFixed(3), db: +fr.db.toFixed(1), mode: v.mode, n: v.string ? v.string.n : 0,
        cents: v.cents == null ? null : +v.cents.toFixed(2), settled: v.settled == null ? null : +v.settled.toFixed(2), inTune: v.inTune, state: shown.state, deg: +needleDeg.toFixed(2),
        raw: fr.cands.map((c) => [+hzToMidi(c.f).toFixed(3), +c.d.toFixed(3), c.k]) });
    } else { if (anyNote) nt.tick(t); else tr.tick(t); to = draw(); }
    // the needle eases to the shown value (60 ms); with Reduce Motion it jumps
    const dt = needleT == null ? 0 : Math.min(0.1, (now - needleT) / 1000); needleT = now;
    needleDeg = reduce ? to : needleDeg + (to - needleDeg) * (1 - Math.exp(-dt / 0.06));
    const tf = `rotate(${needleDeg.toFixed(2)} ${CX} ${CY})`;
    if (shown.tf !== tf) { shown.tf = tf; needle.setAttribute('transform', tf); }
  }

  async function start() {
    if (active || (MIC_BACK && pend && pend === gen)) return;   /* one opening at a time */
    const my = pend = ++gen, ac = audioCtx();
    const resumed = ac.resume().catch(() => {});  // in the tap itself when there is one: iOS only starts audio from a gesture
    micErr = null; draw(true);
    let s;
    try {
      s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } });
    } catch (e) { if (pend === my) pend = 0; noteErr(e, 'tuner mic'); if (my === gen) { micErr = micHelp(e); draw(true); } return; }   /* MIC_WHY: blocked / busy / no mic / https, each in its own words */
    await Promise.race([resumed, new Promise((r) => setTimeout(r, 300))]);   /* opened without a tap, resume() waits for one: go on, the button asks */
    if (my !== gen) { s.getTracks().forEach((t) => t.stop()); return; }
    pend = 0; stream = s; if (MIC_BACK) keepMic(s);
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
    an2 = an3 = null;
    if (TUNE_NEW.PLUCK) {   /* the risha's click: the level above 2 kHz over the last 1024 samples; and the last 0.7 s, for what rang before a pick */
      const h1 = mk('highpass', 2000), h2 = mk('highpass', 2000), k = (a, n) => { a.fftSize = n; a.smoothingTimeConstant = 0; return a; };
      an2 = k(ac.createAnalyser(), 1024); buf2 = new Float32Array(1024); an3 = k(ac.createAnalyser(), 32768); buf3 = new Float32Array(32768);
      src.connect(h1).connect(h2).connect(an2).connect(sink); hp.connect(an3).connect(sink); nodes.push(h1, h2, an2, an3);
    }
    tr.setStrings(strings()); tr.reset(); nt.reset(); if (anyNote && songNotes) nt.setNotes(songNotes().notes); log.length = 0; silentSince = null; heardAny = false;
    active = true; lastA = 0; needleT = null; startedAt = performance.now();
    draw(true);
    raf = requestAnimationFrame(loop);
  }

  /* MIC_BACK: the phone took the microphone away (a call, another app, a new audio route). A pause is waited for (2.5 s, as the lesson's
     listener does); an ended microphone, or one that sends nothing at all for 5 s after it was heard, is opened again, once in 4 s at most.
     When that is refused the page says so with its button, as at the start. */
  function keepMic(s) {
    const k = s.getAudioTracks()[0]; if (!k) return;
    const again = () => { if (stream !== s || !active || document.hidden) return; const n = performance.now(), left = 4000 - (n - backAt); if (left > 0) { clearTimeout(backTimer); backTimer = setTimeout(again, left); return; } backAt = n; reopenMic(); };
    k.addEventListener('ended', again);
    const paused = () => { if (stream !== s) return; clearTimeout(backTimer); backTimer = setTimeout(() => { if (k.muted) again(); }, 2500); };   /* (an older microphone's events mean nothing) */
    k.addEventListener('mute', paused); if (k.muted) setTimeout(paused, 0);   /* it may arrive paused */
  }
  function reopenMic() { const w = want; stop(); want = w; start(); }

  function stop() {
    clearTimeout(backTimer);
    if (TUNER_RETURN && document.hidden && (active || want)) resumeOnShow = true;
    gen++; want = false; clearTimeout(retTimer); retTimer = 0;
    if (!active) { if (stream) stream.getTracks().forEach((t) => t.stop()); stream = null; draw(true); return; }   /* also when start() failed after the microphone was given */
    active = false; cancelAnimationFrame(raf);
    nodes.forEach((n) => { try { n.disconnect(); } catch (_) {} }); nodes = [];
    if (stream) stream.getTracks().forEach((t) => t.stop());
    stream = null; an = null; an2 = an3 = null; leadAt = 0;
    tr.reset(); nt.reset(); oct = null; ask = null; muteUntil = -1; needleDeg = 0; draw(true);
  }

  /** The screen opened: listen at once. A session's ticks and pairs last TICK_KEEP_MIN minutes after the last tick. */
  function listen() {
    if (Date.now() - tickAt > TICK_KEEP_MIN * 60e3) { tunedNow.clear(); wasTuned.clear(); heardOk.clear(); pairs.clear(); settledBy.clear(); suggest = null; refAsk = null; refDeclined = false; fifth = null; tr.mem.forget(); }
    want = true; start();
  }

  function render() { tr.setStrings(strings()); if (fifth && !askFifth()) fifth = null; if (anyNote && songNotes) nt.setNotes(songNotes().notes); draw(true); }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { resumeOnShow = active || want || (TUNER_RETURN && resumeOnShow); if (active) { const w = resumeOnShow; stop(); resumeOnShow = w; } }
    else if (resumeOnShow) { resumeOnShow = false; const v = $('#tunerView'); if (v && !v.hidden) { want = true; start(); } }
  });
  render();
  return { start: listen, listen, stop, render, get active() { return active; }, tracker: tr, notes: nt, setAny, log, get tuned() { return [...tunedNow]; } };
}
