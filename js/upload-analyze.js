// Upload a recording -> notes, in the browser (owner, 2026-11-29: "user uploads a file of oud playing, then it analyzes
// it and gets the plucks exactly good timing ... it should also detect what maqam it is ... it needs to be accurate
// though and consistent"). A port of the Mac pipeline, nothing leaves the phone:
//  1. picks: tools/transcribe/transcribe.py note_starts (complex-domain, spectral flux and treble-click detectors,
//     a pick needs two of three within 30 ms; its time = the complex-domain time);
//  2. maqam + tuning: tools/lab/import_pilot.py (8 families x 12 tonics, the player's tuning fitted to each, names only
//     on the found scale, range midi 36-69);
//  3. pitch of each pick: pyin (a port of librosa.pyin) and the harmonic template on the new energy vote (the Mac also
//     has CREPE and PESTO; they do not run here);
//  4. Three Witnesses (tools/mirror2/name_v8.py "song", rule A as in tools/lab/import_to_song.py): a note is a main note
//     only when the sieve and pyin both name its key and that pitch rises 5 dB at the pick; others are heard-only 'g';
//     notes under midi 41 are heard-only (the listener cannot hear them).
// History (2026-11-30): builds 29.9-30.1 added a PESTO voter, pitch re-checks, recovered fast / repeated picks, unnamed
// picks and a tuning limit. Against the approved charts they scored the same as 29.8 (80.7% vs 80.4% right), and the
// owner's ear on notes-alone samples put 29.8 first on every clip ("new sounds the worst on all, there is added or
// missed notes"). This file is 29.8 again plus measured fixes: the octave rule (approved charts 85.1%), the
// usual-key reading of the tuning below (2026-11-30, replaces the half-step rule), and the extra note keys of 30.1. docs/memory/songs-and-audio/upload-in-app.md.
// Pure functions, no DOM: runs in a Worker (js/upload-worker.js) and in Node for tests (tools/lab/upload_compare.mjs).
import { alternatingRolls } from './alternating-rolls.js';
import { DOUBLED, doubledStrokes } from './doubled-strokes.js';
import { MAQAM_NAME, applyMaqamName } from './maqam-name.js';   // MAQAM_NAME hook (Builder 3)
import { alignReading, moveOrigin } from './align-reading.js';
import { classifyScene, scoreOudEvent, highPass4 } from './oud-gate.js';
import { KEY_WITNESS, keyWitness, keyWitnessLast } from './key-witness.js';   // KEY_WITNESS hooks (Builder 4, 4b)
import { FAST_PICKS, fastPicks, dropUnsureAdded } from './fast-picks.js';   // FAST_PICKS hook (Builder 11, off)
import { LATE_STROKES, lateStrokes } from './late-strokes.js';   // LATE_STROKES hook (Builder 12, off)
import { TREM_PERIOD, periodSpans, periodKeeps, periodSplit, nameSpans } from './trem-period.js';   // TREM_PERIOD hooks (Builder 15; ON since build 916, 2026-12-19)
import { UNSURE_WITNESS, unsureWitness } from './unsure-witness.js';   // UNSURE_WITNESS hook (Builder 16, off)
import { UNSURE_KEEP, unsureKeep } from './unsure-keep.js';   // UNSURE_KEEP hook: heard right, written unsure
import { SHADE_RUN, shadeRun } from './shade-run.js';   // SHADE_RUN hook: a si or mi that changes its shade for a phrase
import { SAME_FAST, fftRoom, convRoom, gram } from './same-fast.js';   // SAME_FAST: the same numbers, sooner
export { SAME_FAST };   // for tools/lab/exam/same_reading.mjs
export { classifyScene, scoreOudEvent };

// ------------------------------------------------------------------ FFT
const FFTS = new Map();
function plan(n) {
  let p = FFTS.get(n); if (p) return p;
  const rev = new Uint32Array(n), bits = Math.log2(n);
  for (let i = 0; i < n; i++) { let r = 0; for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b); rev[i] = r; }
  const cos = new Float64Array(n / 2), sin = new Float64Array(n / 2);
  for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos(-2 * Math.PI * i / n); sin[i] = Math.sin(-2 * Math.PI * i / n); }
  p = { rev, cos, sin, re: new Float64Array(n), im: new Float64Array(n) }; FFTS.set(n, p); return p;
}
// FFT of a real signal x (zero padded to n, a power of two). Returns the plan's re/im arrays (reused: copy if kept).
function rfft(x, n, off = 0, len = x.length - off, win = null) {
  const p = plan(n);
  if (SAME_FAST.ON && !p.run) {
    const { cos, sin } = p; Object.assign(p, fftRoom(n, (h, C, S) => { const step = n / (2 * h); for (let k = 0; k < h; k++) { C[h + k] = cos[k * step]; S[h + k] = sin[k * step]; } }));
  }
  const { rev, cos, sin, re, im } = p;
  re.fill(0); im.fill(0);
  const L = Math.min(len, n);
  for (let i = 0; i < L; i++) { const v = x[off + i]; re[rev[i]] = win ? v * win[i] : v; }
  if (SAME_FAST.ON) { p.run(); return p; }
  for (let size = 2; size <= n; size <<= 1) {
    const half = size >> 1, step = n / size;
    for (let s = 0; s < n; s += size) for (let j = 0; j < half; j++) {
      const k = j * step, a = s + j, b = a + half;
      const tr = re[b] * cos[k] - im[b] * sin[k], ti = re[b] * sin[k] + im[b] * cos[k];
      re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
    }
  }
  return p;
}
// READ_MEMO (2026-12-18, Builder 1; long uploads stop on the phone): the reader asks for the same pure result many times
// (on a 60 s recording 1633 pitch reads of note windows, 825 of them different; in witnesses, the same partial match once
// for every other note). With ON, a result already computed is given again instead of computed again: the same numbers,
// so the same notes; only the time changes. Kept per reading (windows: per length, for the whole page). Off: as before.
// ON since 2026-12-18 (morning, 11): tools/lab/exam/same_reading.mjs, 11 of 11 recordings (dev real, made, damaged,
// hand drum, 3 min) give exactly the same result field by field; 7 to 20 % less time, more on longer recordings.
export const READ_MEMO = { ON: true };
// LONG_OPT (2026-12-18, Builder 7 "speed"; long uploads stop on the phone): the same numbers with less memory and time on
// long recordings: windowPitch finds its frames by binary search (only on a time list that is sorted and has no NaN),
// the CD_FLOOR pass computes only the frames it keeps, bandLevel / rsAttacks filter both ways in one copy and the level
// band is let go when the reading ends, pyin reuses one power buffer and keeps its Viterbi back-pointers in one byte
// (two when the half-width is over 63) with the additions in the very same order. Proof:
// tools/lab/exam/same_reading.mjs LONG_OPT <recordings>, field by field. Off: every path exactly as before.
// ON since 2026-12-19 (build 914): Builder 7 (fix/speed 2aaf7f9) same_reading.mjs on 11 recordings, every field identical,
// the reading about 8 % faster; the release check of 914 compared a real, a made and the 3-minute recording again OFF / ON.
export const LONG_OPT = { ON: true };
const hannP0 = (n) => Float64Array.from({ length: n }, (_, k) => 0.5 - 0.5 * Math.cos(2 * Math.PI * k / n));
const hannS0 = (n) => n === 1 ? Float64Array.of(1) : Float64Array.from({ length: n }, (_, k) => 0.5 - 0.5 * Math.cos(2 * Math.PI * k / (n - 1)));
const HANN_P = new Map(), HANN_S = new Map();   // READ_MEMO: every caller only reads a window
const hannP = (n) => { if (!READ_MEMO.ON) return hannP0(n); let w = HANN_P.get(n); if (!w) { w = hannP0(n); HANN_P.set(n, w); } return w; };
const hannS = (n) => { if (!READ_MEMO.ON) return hannS0(n); let w = HANN_S.get(n); if (!w) { w = hannS0(n); HANN_S.set(n, w); } return w; };
// librosa.stft(center=True, pad_mode='constant'): calls fn(frameIndex, re, im) for each frame
function stft(y, nfft, hop, fn) {
  const nf = 1 + Math.floor(y.length / hop), w = hannP(nfft), buf = new Float64Array(nfft), h = nfft >> 1;
  for (let t = 0; t < nf; t++) {
    const a = t * hop - h;
    for (let i = 0; i < nfft; i++) { const j = a + i; buf[i] = j >= 0 && j < y.length ? y[j] : 0; }
    const p = rfft(buf, nfft, 0, nfft, w); fn(t, p.re, p.im);
  }
  return nf;
}
// LONG_OPT: stft's frames 0, every, 2 every, ... only (the same frame, window and FFT as stft for each of them)
function stftEvery(y, nfft, hop, every, fn) {
  const nf = 1 + Math.floor(y.length / hop), w = hannP(nfft), buf = new Float64Array(nfft), h = nfft >> 1;
  for (let t = 0; t < nf; t += every) {
    const a = t * hop - h;
    for (let i = 0; i < nfft; i++) { const j = a + i; buf[i] = j >= 0 && j < y.length ? y[j] : 0; }
    const p = rfft(buf, nfft, 0, nfft, w); fn(t, p.re, p.im);
  }
  return nf;
}
// The treble click of a pick (rule P2, 2026-12-02): 4-10 kHz power 0-15 ms after the pick against 35-5 ms before, dB
// (the second builder's measure, there by a 4th-order Butterworth band; here by the FFT of the two windows, Hann).
function clickDb(y, t, sr = SR) {
  const band = (a, b) => {
    const i0 = Math.max(0, Math.round(a * sr)), i1 = Math.min(y.length, Math.round(b * sr)), L = i1 - i0;
    if (L < 16) return null;
    let n = 1; while (n < L) n <<= 1;
    const p = rfft(y, n, i0, L, hannS(L)), k0 = Math.ceil(4000 * n / sr), k1 = Math.min(n >> 1, Math.floor(10000 * n / sr));
    let e = 0; for (let k = k0; k <= k1; k++) e += p.re[k] * p.re[k] + p.im[k] * p.im[k];
    return e / L;   // power per sample, so the two window lengths compare
  };
  const after = band(t, t + 0.015), before = band(t - 0.035, t - 0.005);
  return after == null || before == null ? null : 10 * Math.log10((after + 1e-20) / (before + 1e-20));
}
function broadbandJump(y, t, sr = SR) {
  const band = (a, b) => {
    const i0 = Math.max(0, Math.round(a * sr)), i1 = Math.min(y.length, Math.round(b * sr)), L = i1 - i0;
    if (L < 16) return null;
    let n = 1; while (n < Math.max(L, 2048)) n <<= 1;
    const p = rfft(y, n, i0, L, hannS(L)), k0 = Math.ceil(80 * n / sr), k1 = Math.min(n >> 1, Math.floor(4000 * n / sr));
    let e = 0; for (let k = k0; k <= k1; k++) e += p.re[k] * p.re[k] + p.im[k] * p.im[k];
    return e / L;
  };
  const after = band(t + 0.005, t + 0.060), before = band(t - 0.065, t - 0.010);
  return after == null || before == null ? -99 : 10 * Math.log10((after + 1e-20) / (before + 1e-20));
}
// Bass balance of a whole recording (octave v3, 2026-12-02): power 100-125 Hz (the low la) against 200-250 Hz (its
// octave), dB. Phone videos passed through an app cut the bass (-16..-18 on the owner's two marked videos; the working
// real recording -3): there the readers hear a low string's second partial and write the octave up.
// The low string's 3rd-harmonic rise at a pick, dB (the judge's "rise3", proof/oct3-judge/witness.py, ported as it is):
// FFT of max(len, 8192) points with a symmetric Hann window, the band +-40 cents around f, the level 20-100 ms after the
// pick minus 80-10 ms before. A low string struck at the pick renews its 3rd harmonic, which the octave above does not have.
export function rise3(y, t, f, sr = SR) {
  const band = (a, b) => {
    const i0 = Math.max(0, Math.floor((t + a) * sr)), i1 = Math.min(y.length, Math.max(0, Math.floor((t + b) * sr))), L = i1 - i0;
    if (L <= 0) return -200;
    let n = 1; while (n < Math.max(L, 8192)) n <<= 1;
    const p = rfft(y, n, i0, L, hannS(L)), df = sr / n, lo = Math.floor(f * 2 ** (-40 / 1200) / df), hi = Math.ceil(f * 2 ** (40 / 1200) / df);
    let e = 0; for (let k = lo; k <= hi; k++) e += p.re[k] * p.re[k] + p.im[k] * p.im[k];
    return 10 * Math.log10(e / L + 1e-20);
  };
  return band(0.02, 0.10) - band(-0.08, -0.01);
}
export function bassBalance(y, sr = SR) {
  const n = 4096, k = (f) => Math.round(f * n / sr), [a0, a1, b0, b1] = [k(100), k(125), k(200), k(250)];
  let a = 0, b = 0;
  stft(y, n, n >> 1, (t, re, im) => { for (let i = a0; i < a1; i++) a += re[i] * re[i] + im[i] * im[i]; for (let i = b0; i < b1; i++) b += re[i] * re[i] + im[i] * im[i]; });
  return 10 * Math.log10((a + 1e-20) / (b + 1e-20));
}
export function median(a) {
  const s = Float64Array.from(a).sort(), n = s.length; if (!n) return NaN;
  return n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2;
}
function percentile(a, q) {
  const s = Float64Array.from(a).sort(), x = q / 100 * (s.length - 1), i = Math.floor(x);
  return i + 1 < s.length ? s[i] + (s[i + 1] - s[i]) * (x - i) : s[i];
}
const roundEven = (x) => { const r = Math.round(x); return Math.abs(x % 1) === 0.5 && r % 2 ? r - 1 : r; };

// ------------------------------------------------------------------ 1. picks (transcribe.py envelopes / note_starts)
const SR = 22050, HOP = 128, FPS = SR / HOP;
const SOFT_GAP = true, SG_GAP = 0.35, SG_CLEAR = 0.10, SG_HF = 4.5, SG_CONF = 0.35, SG_TOL = 0.35;
// Rule P2 (2026-12-02; the second builder's rule, the owner's suggestion "the pick touches before it plucks"): the first
// of two written notes is a pick's touch, not a stroke, when the second comes within 100 ms and is 6 dB or more louder,
// the first's click is at most 30 dB, and no written note lies in the 500 ms before the first (a note after quiet).
const P2_PITCHED = true;
const P2_ON = true, P2_GAP = 0.100, P2_LOUDER = 6, P2_CLICK = 30, P2_QUIET = 0.5;
// Main notes by the click (F1, 2026-12-02; owner: "many of the notes are considered decoration, where they aren't"): a
// note is main, not "listen only", when it is sure (sieve, pyin, a 5 dB rise) OR the sieve names it and its pick has a
// treble click of F1_CLICK dB or more. Hiss and ring tails have no click (-3.7..-1.5 dB on the clean set); the real
// chart's true "listen only" notes have one (2.4..22). Only the flag changes: times, names and levels do not.
const F1_ON = true, F1_CLICK = 2;
// Octave v3 (2026-12-02, the owner reopened the octave ideas): piece 1 = the lift rule by rising even and odd partials
// (O2b); piece 2 = the neighbours' octave, only in a recording whose bass is cut (BASS_CUT dB or less). One switch each.
// Piece 1 is OFF (2026-12-02): it fixed none of the owner's marked video notes and, with piece 2, cost part I short 6 plants.
const OCT3_LIFT = false, OCT3_NEIGHBOURS = true, BASS_CUT = -10;
// OCT4 (2026-12-02, count O5): piece 2 moves a note only when the second witness agrees: a move DOWN needs the low
// string's 3rd harmonic to rise OCT4_BAR dB or more at the pick (the low string was struck), a move UP needs it under.
// OCT3_NEIGHBOURS = false turns the whole octave change off.
const OCT4_BAR = 2;
// LIFT_KEEP (2026-12-05, second builder): the lift rule asks a bass name's 1st or 3rd partial to rise 5 dB, but a low string
// that is ALREADY ringing cannot rise at a re-strike or at the next note on its course (a re-strike does not make its own
// partials rise: the key exam). So a low name is not lifted when the note just before it (within LIFT_KEEP_GAP s) is a
// MAIN note under re within 2 half steps of it, and that note is not a bass under the tune, and the note's own sieve and pyin both name the low key (the last main note of 48 or
// more before it, within 1 s, is not 10 or more half steps above it: LOW's case, a low open string struck WITH the tune note). Measured: the made exam's low melodies (doL siLN doL) 10 notes written an
// octave up; on the three charts no such note (their low doubles before a lift are heard-only).
const LIFT_KEEP = true, LIFT_KEEP_GAP = 0.6;
// OCT_RUN_LOW (2026-12-07, Antigravity): on bass-cut phone recordings (bass <= BASS_CUT), pyin latches onto the 2nd
// harmonic (+12 st) of low strings while sieve still reads the true low fundamental. (1) LIFT_KEEP protects ringing low
// runs when sieve names the low key; (2) after OCT3_NEIGHBOURS, contiguous same-pitch-class runs with >=50% low-octave
// evidence move down when melody continuity fits the low octave >=4 st better than high, or for multi-stroke low-register
// runs (>=75% low evidence, pyin low on >=1 stroke, both neighbours <=52); (3) rescued 'g' notes whose sieve matches and
// whose level/click/broadband jump confirms a real stroke are promoted cleanly.
const OCT_RUN_LOW = true;
// PYIN_OWN_AGREE (2026-12-07, Antigravity): fixes the PYIN_OWN paradox where a 'g' note with BOTH sieve and pyin
// agreeing and sustain rise >= 5 dB was refused promotion solely because sieve agreed.
const PYIN_OWN_AGREE = true;
// SUBHARM_GUARD (2026-12-07, Antigravity): keeps impossible sub-bass (< 41, under faL) out of ATTACK2 main notes.
const SUBHARM_GUARD = true;
// RESTRIKE (2026-12-02, the owner on the Arabic-text video: "it thinks re is finger 1 string 1; it's actually string 3";
// second builder): a note written exactly an octave ABOVE the last note of its name within RS_WINDOW s, while that lower
// string still rings (its partial at most RS_RING dB under its level just after it was struck), with a split vote, in a
// bass-cut recording, is the LOWER note struck again: it moves DOWN to it. It never lifts a note (lifting broke struck
// low strings before). Try 2: the lower note must be a practice note (not listen-only) and the moved note on string 1 or
// 2 (a high string): both are about the oud, not one clip. RESTRIKE_ON = false: as before.
const RESTRIKE_ON = false, RS_WINDOW = 1.0, RS_RING = 20;   // OFF since .43: The Ear heard 7 of its moves on the B&W video as farther from the recording
// THE EAR PASS, RENAME, switch EAR_RENAME (2026-12-02, the second builder's "HARM FOUND IN RESTRIKE"; the owner: worse =
// off, then keep both): RESTRIKE's moves are no longer made here; each goes out as an `earRename` candidate {t, from, to}
// and the page makes it only if The Ear's 2 seconds around it rise (js/ear.js, the-ear.md E4). EAR_RENAME = false: none.
const EAR_RENAME = true, READER_RENAME = true;   // READER_RENAME: the readers' other name as a RENAME source (THE SUGGESTER)
// WITNESS_RENAME (2026-12-03, as the Mac's RENAME pass, proof/join join_rename.py): the other name comes from the Three
// Witnesses' sieve and pyin keys on each written note (the first that is 0.3-2.3 half steps away), not the vote readers'
// pitches alone (both are proposed; on Player 1 the readers never proposed 26.62 s la -> si, the Mac's second right rename)
const WITNESS_RENAME = true;
// W2_RENAME (2026-12-04, the second builder's pitch-witness gate, rule W2): where a written note's two witnesses, sieve
// and pyin, name the SAME other key more than 0.3 and at most 2.3 half steps from it, that key is written (flag kept),
// before The Ear Pass and without it. On the charts: 0 wrong in 374 rename suggestions; Player 2 3.639 s reH -> do (a
// true fix The Ear refused for its loudness). The Ear Pass's RENAME is unchanged.
const W2_RENAME = true, W2_GUARD = true;   // W2_GUARD (second builder (i)): no Ear Pass rename is proposed within 1 s of a note W2 renamed
// W2_CAND (2026-12-04, REPAIR of round 1's bank row: 166 -> 157 of his own single plucks): the witnesses choose only among
// the keys of the clip's OTHER notes, so where no other note has the written key both can name only a neighbour and
// "agree"; W2 then renames a right note. W2 renames only where the written key is on another note too.
const W2_CAND = true;
const MEL_RENAME = true;
// MEL_AFTER (2026-12-04, MEL_RENAME form 3): The Ear judges the whole clip from its start, so two renames 9-19 s away made it
// drop its right 26.616 la -> si on Player 1 (49.7 -> 51.1 kept on .69; 53.7 -> 50.5 dropped after them). The melody judge's
// renames are therefore handed to The Ear Pass (r.melAfter) and made at its end, on notes it left with the same name.
const MEL_AFTER = true;   // the melody judge for renames (the block before the readers' renames)
// KEY (2026-12-02, the owner's upload of Player 1's original video, the oud tuned UP 3 half steps): readings that sound
// the same (a maqam on tonic T at tuning d, and on T + k at d - k) differ only in where the app's key list has gaps:
// a pick named on a scale note the app has no key for is dropped. The usual-key reading below never reads an oud tuned
// up, so the upload was written a fourth off with 20 of 202 picks dropped (high sol, high la half-flat). Now the
// readings of the tie group on a usual tonic, moved by k = -3..+3 (tuned up as well as down; |k| >= 2 needs 30 picks),
// are compared (only with 30 picks or more, as step 4 asks of a large move: a 16-pick take of his flipped on 3
// picks): when today's reading drops picks by a quick look (the pyin window pitch on the reading's nearest scale
// key), the notes are also named in the other reading that drops fewest by that look, and it replaces today's only when
// it writes at least KEY_SHARE (5 in 100) more of the picks. Measured: the upload 10 in 100 more; video 33, 1.4.
// WARNING: this evidence exists only because the app lacks keys (high sol above all); adding them removes it.
// KEY_ON = false: as before.
const KEY_ON = true, KEY_SHARE = 0.05;
// LOW (2026-12-02, the owner: "too low needs a fix, it isn't fine, the octave"): where a player strikes the low open
// string with the tune, the app wrote the low string (solL, laL, doLL) where the charts hold the tune note; at those
// moments the sound shows the low string struck and the upper note not renewed, so no sound rule can find it, but the
// melody can. A written note under 48 whose nearest neighbours of 48 or more (within 1 s before and after) are both
// practice notes and both 10 or more half steps above it gets the TUNE NOTE ADDED at its time: the smallest move of 12,
// 19 or 24 half steps that has an app key and lands within 7 half steps of the two neighbours' mean; the low note stays,
// as listen-only, so Listen still plays what was played. (Measured on the charts: 20 of 26 such moments; 0 added on the
// clean files, the tremolo, fast8 and the black and white video.) LOW_ON = false: as before.
const LOW_ON = true;
// LOW2 (2026-12-02, wrong names on the charts with .34): LOW's two neighbours are the nearest PRACTICE notes of 48 or more
// (listen-only notes skipped), not simply the nearest notes: 6 of the 18 notes still written with another name on Player
// 1 and 2 were low strings LOW left because a listen-only note stood next to them. LOW2_ON = false: as before.
const LOW2_ON = true;
// V1R2 (2026-12-02, fast notes; V1 reopened under the owner's word, as ADDITIONS ONLY): after every note of today's
// analysis is written exactly as before, a second pick finder whose bar is the mean of the window's frames NOT higher
// than the candidate (V1: a louder stroke just before no longer lifts the bar) gives extra picks; each is named on its
// own window and ADDED. An extra pick near a written note (35 ms, or the same name within 50 ms) is the one dropped;
// no written note's time, name, level or flag changes. V1R2_ON = false: as before.
const V1R2_ON = true;
// V1R3 (2026-12-02): an extra pick is added only if its pick has a click (clickDb, as F1) of V1R3_CLICK dB or more, read
// at the note's time as written (the start plus its rounded time: where the second builder's count read it).
const V1R3_CLICK = 2;
// FC3 (2026-12-02, fast notes, the second builder): a second source of extra picks, ADDED ONLY like V1R2's: a moment
// where one onset detector accepted a peak and a second came within FC3_NEAR of its bar (the two-of-three rule missed
// it), not within 35 ms of a pick, is added when its click by C3 is FC3_BAR dB or more. C3 = the largest rise of the
// 4-10 kHz level over any 6 ms window starting within 30 ms of the moment, against the quietest 6 ms window starting in
// the 40 ms before that window (a click that does not hang on where one window starts; count C3: true notes over hiss
// 0.976 -> 0.997, video 12's 13 missed strokes over the bar 6 -> 13). Read after V1R3's additions; no written note
// changes. FC3_ON = false: as before.
const FC3_ON = false, FC3_NEAR = 0.06, FC3_BAR = 4.70;   // OFF since .34: the owner on video 12, "there are added notes in after, it's worse"
// MISS (2026-12-02, the lead's recipe for the notes still missed on the charts; second builder): FC3's machinery, ADDED
// ONLY, with these conditions instead: two detectors with a local peak within 30 ms, each within MISS_NEAR of its bar
// (count K's candidates; none needs to be over it); INSIDE fast playing: a written note MISS_GAP_LO-MISS_GAP_HI before
// it AND another written note within MISS_SPAN on either side (a single pluck ringing alone never qualifies); C3 at
// least FC3_BAR; no written note within MISS_CLEAR. Read after QUIET (its gaps are to notes that stay). Narrowed
// twice on Player 1's own rows (said): C3 raised first separated nothing; the gap window 60-200 -> 150-200 ms did.
// MISS_ON = false: as before.
// THE SUGGESTER (2026-12-03, the owner: "it needs all to be automatic so that the Ear pass can be better ... maybe a
// system that suggests more notes"): the analyzer returns ONE list `suggestions` {kind ADD | RENAME | REMOVE, t, the
// change, source}; it proposes, The Ear (js/ear.js, the page) decides. Sources: MISS, FC3 and V1R2 (EAR_POOL), RESTRIKE
// and the readers' other name (RENAME), listen-only notes (EAR_REMOVE). It may be generous: a wrong suggestion costs only time.
// THE EAR PASS, ADD, switch EAR_ADD (2026-12-02, the second builder's "THE ENGINE, ADD use": the machine ear kept 3 of MISS's 8 candidates on Player
// 1, all real missed notes, and refused all 3 false ones): MISS's notes are not written here; they go out as
// `earAdd` candidates, and the page keeps each only if the machine ear's rating of the 2 s around it rises when it is
// added (js/ear.js, js/my-songs.js). EAR_ADD = false: MISS's notes are written directly, as judged before.
const EAR_ADD = true;
// THE EAR PASS, ADD, POOLED, switch EAR_POOL (2026-12-02, the owner: "Phone video from app needs to be fixed ... fast
// notes"): more candidates for The Ear Pass ADD, none written directly: V1R2's extra picks whose click is under
// V1R3_CLICK (V1R3 drops them), and FC3's near picks (one detector over its bar, a second within FC3_NEAR, C3 at least
// FC3_BAR: it found video 12's six right additions), beside MISS's. EAR_POOL = false: MISS's only, as before.
// ON since build 2026-12-02.52 (the second builder's PASS line for the pooled ADD; Player 1 by the chart 185 -> 189, no
// note added wrongly; Player 2 101 -> 101)
// OFF in .53 (lead, 2026-12-03): The Ear accepted some wrong suggestions when offered many.
// ON again since 2026-12-04 behind POOL_SIEVE (the second builder's rule A, wrong accepted 0 on both charts): a pooled
// candidate (FC3's or V1R2's) is offered to The Ear Pass only if its own sieve witness names its key or an octave of it
// (|midi(sieve) - midi(key)| mod 12 within 0.26). MISS's candidates are offered as before.
// POOL_V1R2 = false (second builder (k), 2026-12-04): V1R2's clickless picks are not offered (as live): FC3's only.
// EAR_S1 (second builder, 2026-12-04, (l)): S1's soft-pluck candidates (one detector within S1_NEAR under its bar) join the
// pool behind rule A, a click at F1_CLICK or over; where two sources name one moment within 35 ms differently, both go.
const EAR_POOL = true, POOL_SIEVE = true, POOL_V1R2 = false, EAR_S1 = true, S1_NEAR = 0.20;
const sieveNames = (w, key, appKeys) => !!(w && w.sieve && appKeys[w.sieve] && appKeys[key]) && (() => { const d = Math.abs(appKeys[w.sieve].midi - appKeys[key].midi) % 12; return d <= 0.26 || d >= 12 - 0.26; })();
// (.53's note: (lead, 2026-12-03): The Ear's own exam (373 suggestions with known truth on Player 1) showed it accepts some wrong suggestions when it is offered many; the pool offers many on phone videos, where nothing can check it. MISS's candidates and the renames stay (0 wrong on both charts).
// THE EAR PASS, REMOVE, switch EAR_REMOVE (2026-12-02, the owner: "... and extra notes"; the second builder's REMOVE use):
// every listen-only ('g') note but the song's first goes out as an `earRemove` candidate, and the page takes it out only
// if The Ear's 2 seconds around it rise without it. EAR_REMOVE = false: none.
const EAR_REMOVE = false;
const MISS_ON = true, MISS_NEAR = 0.10, MISS_GAP_LO = 0.150, MISS_GAP_HI = 0.200, MISS_SPAN = 0.400, MISS_CLEAR = 0.050;
// QUIET (2026-12-02, the second builder): a written note is dropped when it has no click by C3 (under FC3_BAR) AND it is
// more than QUIET_DB dB under the recording's loudest written note (80-4000 Hz, 40 ms after the pick): room noise in a
// quiet recording, not a stroke. (Count: the tremolo file's 19 notes in room noise at -60 dBFS lie 28-31 dB under its
// plucks, C3 under 4.70 for 16; on Player 1 and 2 no chart note meets either.) QUIET_ON = false: as before.
const QUIET_ON = true, QUIET_DB = 20, QUIET_LOCAL = true, QUIET_WIN = 8;
// TREM_SPAN (2026-12-02, the owner: "tremolos, you need to be able to identify them and play them smoothly"; second
// builder): a tremolo is one note struck again and again at a steady rate, so the 80-1500 Hz loudness BEATS. In 0.5 s
// windows every 50 ms, the strongest beat 6-25 per second must stand TREM_STRENGTH times over the mean of 4-40 per
// second, the window within 25 dB of the recording's loudest, and the beat's rate stay within 1 per second of the run's
// median for TREM_WINDOWS windows in a row (20 = about 1.5 s). Output: spans {t0, t1, midi, rate} in song time beside
// the notes; the notes are NOT changed. (Labelled: the Arabic-text video's ending tremolo, 55.5-57.55 s at about 22 a
// second, a run of 36 windows; the longest run on any recording without a tremolo was 15: Player 2, hiss 13, tails 12.)
const TREM_SPAN = true, TREM_STRENGTH = 6, TREM_WINDOWS = 20;
// TREM_RUNS (2026-12-02, the lead: "video 12's 10-17.5 s is a tremolo"; second builder): short spans as well, where the
// same note is WRITTEN two or more times in a row with gaps of TREM_RUN_GAP or less and the loudness inside the run beats
// 6-25 a second at TREM_RUN_STRENGTH times the 4-40 mean (a run of 0.35 s at least is measured). Video 12's dense middle
// is such runs (sol sol, fa fa, si si si si ...), each a short tremolo of 2-4 written strokes under about 10 a second.
const TREM_RUNS = true, TREM_RUN_GAP = 0.25, TREM_RUN_STRENGTH = 4;
const TREM_SOS = [[0.0010389229897135577, 0.0020778459794271154, 0.0010389229897135577, 1.0, -1.3765887948300026, 0.48823520948529575], [1.0, 2.0, 1.0, 1.0, -1.5965217443988307, 0.7501183295234568], [1.0, -2.0, 1.0, 1.0, -1.955040807121931, 0.9556549070348207], [1.0, -2.0, 1.0, 1.0, -1.983503371332313, 0.9840324011397705]];   // scipy butter(4, [80, 1500], 'bandpass', fs 22050, sos)
const TREM_SG = [-0.01413053927, -0.01268864751, -0.01127588487, -0.009892251361, -0.008537746979, -0.007212371723, -0.005916125593, -0.00464900859, -0.003411020714, -0.002202161964, -0.00102243234, 0.0001281681566, 0.001249639527, 0.002341981771, 0.003405194888, 0.004439278879, 0.005444233744, 0.006420059482, 0.007366756093, 0.008284323578, 0.009172761936, 0.01003207117, 0.01086225127, 0.01166330225, 0.0124352241, 0.01317801683, 0.01389168043, 0.0145762149, 0.01523162025, 0.01585789647, 0.01645504356, 0.01702306153, 0.01756195037, 0.01807171008, 0.01855234067, 0.01900384213, 0.01942621447, 0.01981945767, 0.02018357176, 0.02051855671, 0.02082441254, 0.02110113924, 0.02134873682, 0.02156720526, 0.02175654459, 0.02191675478, 0.02204783585, 0.02214978779, 0.02222261061, 0.0222663043, 0.02228086886, 0.0222663043, 0.02222261061, 0.02214978779, 0.02204783585, 0.02191675478, 0.02175654459, 0.02156720526, 0.02134873682, 0.02110113924, 0.02082441254, 0.02051855671, 0.02018357176, 0.01981945767, 0.01942621447, 0.01900384213, 0.01855234067, 0.01807171008, 0.01756195037, 0.01702306153, 0.01645504356, 0.01585789647, 0.01523162025, 0.0145762149, 0.01389168043, 0.01317801683, 0.0124352241, 0.01166330225, 0.01086225127, 0.01003207117, 0.009172761936, 0.008284323578, 0.007366756093, 0.006420059482, 0.005444233744, 0.004439278879, 0.003405194888, 0.002341981771, 0.001249639527, 0.0001281681566, -0.00102243234, -0.002202161964, -0.003411020714, -0.00464900859, -0.005916125593, -0.007212371723, -0.008537746979, -0.009892251361, -0.01127588487, -0.01268864751, -0.01413053927];   // scipy savgol_coeffs(101, 2): the slow decay taken out
function tremoloSpans(y) {
  const fw = (x) => sosfilt(TREM_SOS, x), yl = fw(fw(Float64Array.from(y).reverse()).reverse());   // forward and back, as filtfilt (no edge padding)
  const h = Math.floor(0.002 * SR), n = Math.floor(yl.length / h), lvl = new Float64Array(n), e = new Float64Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let j = i * h; j < (i + 1) * h; j++) s += yl[j] * yl[j]; lvl[i] = 20 * Math.log10(Math.sqrt(s / h) + 1e-9); }
  const half = 50;
  for (let i = 0; i < n; i++) { let s = 0; for (let k = -half; k <= half; k++) s += TREM_SG[k + half] * lvl[Math.min(n - 1, Math.max(0, i + k))]; e[i] = lvl[i] - s; }
  const win = 250, N = 2048, hw = hannS(win), fr = (k) => k / (N * 0.002), out = [];
  let loud = -Infinity; for (let s0 = 0; s0 + win < n; s0 += 25) { let m = 0; for (let i = s0; i < s0 + win; i++) m += lvl[i]; loud = Math.max(loud, m / win); }
  let cur = [];
  const close = () => { if (cur.length >= TREM_WINDOWS) out.push(cur); };
  for (let s0 = 0; s0 + win < n; s0 += 25) {
    let mean = 0, lv = 0; for (let i = s0; i < s0 + win; i++) { mean += e[i]; lv += lvl[i]; } mean /= win; lv /= win;
    const x = new Float64Array(win); for (let i = 0; i < win; i++) x[i] = e[s0 + i] - mean;
    const p = rfft(x, N, 0, win, hw); let best = -1, bk = 0, ref = 0, rc = 0;
    for (let k = 0; k <= N / 2; k++) { const f = fr(k), pw = p.re[k] * p.re[k] + p.im[k] * p.im[k]; if (f >= 4 && f <= 40) { ref += pw; rc++; } if (f >= 6 && f <= 25 && pw > best) { best = pw; bk = k; } }
    const r = { t: s0 * 0.002, rate: fr(bk), ok: best / (ref / rc) >= TREM_STRENGTH && lv > loud - 25 };
    const med = cur.length ? median(cur.map((c) => c.rate)) : r.rate;
    if (r.ok && Math.abs(r.rate - med) <= 1) cur.push(r); else { close(); cur = r.ok ? [r] : []; }
  }
  close();
  const spans = out.map((c) => ({ a: c[0].t, b: c[c.length - 1].t + 0.3, rate: median(c.map((x) => x.rate)) }));
  spans.e = e;   // the detrended loudness (2 ms), for the short runs
  return spans;
}
// TREM_COUNT, the STROKE COUNT in the app (2026-12-02, the owner's tremolo mark T1-T2: "the same rate and number of strokes"): each span also gets the
// recording's own strokes, counted from the pick's treble as tools/lab/proof/strokes.py counts them (4-10 kHz both ways,
// 1 ms frames; an attack is the highest frame within 15 ms, 10 dB over the lowest of the 40 ms before it, no more than
// 20 dB under the file's 99.5th percentile, 40 ms after the attack before; calibrated on fast8's hand labels): count,
// start (the first stroke) and rate ((count - 1) / their spread); the loudness beat's rate stays as `beat`.
const TREM_COUNT = true;
// TREM_RUNS3 (2026-12-02, the owner's Arabic-text video: "at about second 14 there is a tremolo"): three or more of the
// same written note in a row (gaps of TREM_RUN_GAP or less) are a span even where the loudness beat is weak (his la run at
// 14.56-14.96 s); TREM_STROKES: each span also carries its strokes' own times and levels (80-4000 Hz over 40 ms after
// each treble attack, against the span's first written stroke), so Listen can play them as played. A run taken by
// TREM_RUNS3 alone (weak beat) ends 50 ms after its last written stroke. TREM_RUNS3 / TREM_STROKES = false: as before.
const TREM_RUNS3 = true, TREM_STROKES = true;
// TREM_BEATFILL (2026-12-04, the lead: the Arabic video's 55.41 s span, "1 stroke at 22/s"): the treble counter needs
// 40 ms between attacks, so a tremolo near 22 a second gives it one stroke for 2 s. Where it finds fewer than half the
// strokes the loudness beat says the span holds (4 or more), on a long span the beat itself found (1 s or more; not a
// short run, whose beat over a few strokes is not to be trusted: video 12's 6.13 s run read 22 a second), the span takes the beat: its count and rate, strokes on an
// even grid from the span's start, each stroke's level from the recording (from: 'beat').
const TREM_BEATFILL = true;
// TREM_MIN (2026-12-04, the owner's own upload logs: of the Arabic video's 25 "tremolos" 13 held 1-3 strokes in 0.2-0.4 s,
// of the black and white video's 25, 17: two fast notes on one key, not a tremolo): a span is a tremolo only with 4 or
// more counted strokes and 0.3 s or longer; a shorter one is dropped and its notes stay as written.
const TREM_MIN = true;
// ATTACK2 (2026-12-04, the second builder's "(B) THE NOTES NOTHING OFFERS", with its same-key veto; made without The Ear):
// a stroke attack (strokeAttacks) with no written note within 60 ms is named by the window pitch 0.02-0.16 s after it (the
// nearest of the reading's own keys within 0.5 half step), skipped when a written note of that key lies within 0.12 s, and
// MADE (flag '', the level of the note before) only when that key's fundamental and 2nd partial each stand 6 dB or more
// higher 0.01-0.09 s after the attack than 0.09-0.01 s before. (Player 1 +1 at 30.044 la, the take +1 at 31.762 la.)
const ATTACK2 = true;
// A2_LOUD (2026-12-04, REPAIR of round 2: ring-c-wobble 0 -> 5, ring-c-leveller 3 -> 4, the tremolo-prep drill 0 -> 1, all
// ADDED by ATTACK2 in ringing): a ringing note pumped by a wobble or a leveller, or a bump in a pluck's tail, lifts a pitch
// with no new stroke, and it is quiet: its loudest 20 ms in the 0.1 s after the attack stood 7.8 to 27.6 dB under the median
// of the same for the main notes within 3 s (the real ones: Player 1 30.044 la -0.8, the take 31.762 la -1.9). So an ATTACK2
// note is made only when it is no more than 5 dB under that median.
const A2_LOUD = true;
// RESTRIKE3 (2026-12-04, the owner: "i need a fix for the re strikes of the string still ringing"; the second builder's
// RESTRIKE3 FORM 2, ported line for line from tools/lab/proof/restrike2.py adds() with RS3=1 RS3AND=1 RS2_BAR=11.8,
// upper.py and train_fill.py attacks()): after the reading, a stroke attack (rsAttacks: 4-10 kHz, 2 ms frames, 6 dB over
// the lowest of the 20 ms before, 30 dB under the 99.5th percentile within 1 s) with NO written note within 60 ms, where
// the last written note is 0.075-0.6 s before (still ringing); pyin 0.02-0.12 s after within half a step of that note's
// pitch class; the witness: the BREAK (complex-domain novelty in the note's own partials 1-8 under 4 kHz, the most in
// -10..+30 ms against the median of -150..-40 ms) over 11.8 dB, or over 8 with the UPPER partials (4th-16th under 5 kHz,
// 6 dB up and 6 dB over the floor, best of -10..+15 ms) coming back on a third or more (0.34); and loud as a stroke
// (A2_LOUD's measure). Written again as that note ('r'). Second builder on .67: Player 1 +1, the take +2, 0 wrong.
const RESTRIKE3 = true;
// RESTRIKE5 FORM 3 (2026-12-05, the second builder: tools/lab/proof/last_rules.py rule_R5 with R5_MIN=8 R5_M=8 and
// sustain.py rise(), ported line for line): a pick's click dies in about 15 ms but a struck string's partials SUSTAIN. A
// stroke attack (rsAttacks) with no written note within 60 ms, 0.075-0.6 s after a written note of key K, is written as K
// when K's SUSTAIN RISE (partials 1-8 under 5 kHz, each the peak of a +-0.3 half-step band in 45 ms Hann frames zero-padded
// to 8192, 25-70 ms after against 50-5 ms before, the median over the partials) is over 8 dB and 8 dB or more over every
// written key of another pitch class. Found on the analyzer's own notes and written AFTER The Ear Pass, as RESTRIKE3.
const RESTRIKE5 = true;
// RESTRIKE7 (2026-12-06, the owner's "fast strokes"; the second builder's RESTRIKE7 form 2, Support/State/proof/restrike/r6.py
// with R7=1 R7S=1 RS_NOPYIN=1, RS3 RS3AND RS4, bar 12): the FAST re-strike (70-110 ms after the last stroke of the same key)
// is already loud, so its partials do not rise and pyin hears the ringing note: found by ELIMINATION. A stroke attack with
// no written note (nor a RESTRIKE3/5 add) within 60 ms, 0.075-0.6 s after a written note of key K; the break with its
// background after that note (brk_after) over 12 dB, or over 8 with K's upper partials coming back (0.34); loud as a
// stroke; no written key of another pitch class with a sustain rise of 3 dB or more there, and K's own not under -6 dB (a
// stopped string falls) -> K again ('r'), written after The Ear Pass as RESTRIKE3/5.
const RESTRIKE7 = true;
// PYIN_OWN (2026-12-05, the second builder's named cause: on phone and teacher recordings the SIEVE witness names the
// written key at only 21-31 in 100 (78-93 on the charts), and the rise is measured AT THE SIEVE'S KEY, so one wrong sieve
// name fails two of the Three Witnesses and right notes stay heard-only; ported from tools/lab/proof/teacher_d7npd.py
// pyin_own): after the reading, a heard-only note becomes MAIN when its PYIN witness names its key and its SIEVE does not,
// its OWN key's sustain rise (RESTRIKE5's measure) is 5 dB or more, its midi is not under the 10th percentile of the main
// notes' midi minus 0.3, and no main note of its pitch class lies within 100 ms of it.
const PYIN_OWN = true;
// KEY_GATE FORM 2 (2026-12-05, the second builder: on a crowded recording several strings rise at every stroke, so a
// note made main by PYIN_OWN or written by MISS2 can be another string's; ported from keygate_quick.py gate() with KG2=1):
// at such a note's time, the SUSTAIN RISE of its own key and of every key the reading writes; the note stays HEARD-ONLY
// when a key of another pitch class rises 9 dB or more above its own, or its own key's rise is under -3 dB. FORM 3 (form 2
// on the build: the teacher video's extras 62 -> 55 but found 23 -> 22: B4's sol at 52.442 is an Ear ADD that The Ear kept
// on .76 and dropped once fewer notes were made main before it, The Ear judging the whole clip): PYIN_OWN promotes as
// before and KEY_GATE's demotions are made AFTER The Ear Pass (r.demoteAfter), so The Ear judges the reading it judges today.
const KEY_GATE = true;
// HIGH_KEYS (2026-12-12, the owner's list item 2, "high notes (midi 60 and up, reH)"): KEY_GATE reads a high note's own rise
// from its partials 2-5 and makes it heard-only only when another pitch class rises HK_GATE dB over it (9 for the rest);
// a high maqam note finds its app key within HK_TOL half step (0.3 for the rest). The third part the owner named, partials
// 2-5 weighing twice in the naming template, was measured and left out (ideas ledger: it lost 3 right notes as saved).
// false = as before.
const HIGH_KEYS = true, HK_TOL = 0.38, HK_GATE = 13;
// SOFT_NAME (2026-12-06, the owner: "we need to fix soft plucks, and name them" / "fix it, it looks really promising"; the
// lead's two helpers' measures, tools/lab/proof/soft_name.py and soft_gate.py, ported by the second builder; proof
// tools/lab/proof/miss2_gate.py): a soft stroke right after a louder one has an attack but no name, because the louder notes
// still ringing cover its partials. THE COMB: the ringing frequencies of the 60 ms before the attack (spectral peaks, peeled
// once) are fitted ON the 60 ms from 15 ms after it (Hann-weighted least squares on cos, sin, t cos, t sin, each frequency
// refined twice) and subtracted: the ringing goes (18-25 dB), whatever beats or decays; the residue's peaks are read with a
// 5-cent harmonic comb. THE NAME is the recording's OWN key whose measured pitch (the comb's median at that key's written
// notes) lies within 0.25 half step (this player's reH is 30 cents sharp); else the nearest key. THE GATE (soft_gate form 1):
// 5 partials, a lead of 3 over the best unrelated comb, score 8, THE STEP (its partials 2 dB louder after the attack than
// before: the note itself going on falls), not a key written in the 0.12 s after or the 0.6 s before, not within 0.95 half
// step of a note written in the 0.6 s before; THE OCTAVE CHECK (no name when the octave or twelfth below it is a key the
// recording plays whose own comb there scores 6: every held-out wrong name was such an octave). It names the MISS2
// candidates MISS2's own namer leaves unnamed; MISS2's gates follow; written after The Ear as MISS2's adds (and not where
// The Ear put the same key within 0.12 s).
const SOFT_NAME = true;
// SOFT_FINDER (2026-12-05, the owner: "we need to fix soft plucks, and name them"; proof tools/lab/proof/sf_replay.py, causes
// sf_diag.py): (1) the comb also reads every stroke attack with no written note within 45 ms (MISS2's 30 ms merge keeps the
// first time, so a stroke's own attack just after a detector peak was never read); (2) MISS2's loudness gate (A2_LOUD: within
// 5 dB of the main notes around) is 10 dB for a COMB name AT A STROKE ATTACK (a treble click: a pluck's own sign): a soft pluck
// 6 dB under the music after a louder note is exactly the note wanted. A single detector's peak with no stroke attack keeps
// 5 dB (form 2a gave it 10 too and added a faH at no plant). Shadow plants 11 -> 12, the three truths unchanged with and
// without the signs-both group, hiss-white and ring-c-wobble no add. (3) The ringing-neighbour gate takes the LAST of two notes
// written at the same time, as the Python proof does (the port took the first: a faH passed on a plant clip after do + faL).
const SOFT_FINDER = true;
const SF_LOUD = 10;
// MISS2 (2026-12-05, the lead's "develop and join": the plants' MISSED kind, 65 of 70 lost in the picker, and its naming
// cause, every namer leaning on the clip's own keys): FIND generously (a stroke attack or a moment ONE onset detector
// marks, with no written note within 45 ms), NAME it (the scale key whose partials SUSTAIN most, 8 dB clear of every other
// pitch class; else pyin's key when it lies on the scale), GATE it (A2_LOUD: as loud as a stroke against the main notes
// within 3 s; no written note of its pitch class within 0.12 s, which also covers a course's second string within 75 ms).
// Written after The Ear Pass (r.restrikeAfter). FORM 2 (form 1's quick check: Player 1 right 188 -> 190 but added 12 -> 15,
// Player 2 added 2 -> 5, hiss-white 25 -> 29, ring-c-wobble 0 -> 18; its wrong notes: the same key added again 30-50 ms
// later, low names under the tune (open bass strings sustaining), the ringing note pumped): joins (a) the veto against its
// OWN adds too, (b) PYIN_OWN's range gate (not under the main notes' 10th percentile minus 0.3), (c) A2_RING's gate (not
// within 1.3 half steps, any octave, of the last written note when it lies within 3 s: re-strikes are RESTRIKE3/5's).
// FORM 3 (form 2: Player 1 188 -> 190 with added +1, Player 2 added +1, hiss and wobble unchanged, but the shadow plants
// right 8 -> 8; why each plant was lost, traced: no name 5, no candidate 4, the pitch-class veto 4 (one of them NAMED
// RIGHT, ex32 23.553 solL, vetoed by a sol an octave up), under the range 2, one right add (ex35 15.656 si) lost because
// the writer skipped it for a note 40-60 ms away while MISS2 finds at 45 ms): the veto is now the double it is meant for,
// the SAME KEY within 0.12 s or the same pitch class within 75 ms (a course's second string); MISS2's adds are written
// unless a note lies within 45 ms (r.restrikeAfter win). FORM 4 (form 3: plants right 8 -> 9, Player 1 190 but added
// 12 -> 15: the adds now written 45-60 ms from a note are THAT note's stroke heard a few ms late under a NEIGHBOUR's name
// (17.466 sol by la, 26.915 si by do, 24.339 fa by mi, 22.186 fa by mi, 26.987 fa by sol); the plant ex35 15.656 si by reH
// is three half steps away): an add within 60 ms of a written note must lie more than 2 half steps from it (pitch class).
// FORM 5 (the tester's read of the teacher video on .75: practice notes the teacher does not write 55 -> 65; read from its
// adds there: several are a stroke the reading already holds as a HEARD-ONLY note of the same pitch class just past the
// veto's windows, 77-142 ms away): no add of a pitch class a heard-only note holds within 0.15 s (that stroke is found and
// judged already; PYIN_OWN may promote it). Heard-only notes only, so an octave of a main note does not veto a real stroke.
// FORM 6 (form 5 removed 1 of the video's 13 adds: the others' twin 128-142 ms before is MISS2's OWN add, which the veto
// held only for the same key within 0.12 s): its own adds veto the same pitch class within 0.15 s too.
const MISS2 = true;
// MISS2_ECHO (2026-12-05, second builder; the owner: "I don't want it to get confused with the echo of the note played
// before"): MISS2's OWN name (the sustain rise, else pyin) is refused when that key was written in the 0.6 s before the
// candidate: the key is still ringing there, so what rises is its echo, not a new stroke (SOFT_NAME's comb has had this
// gate since .86). Measured on the exam's made recordings of other tunes: 6 of MISS2's 10 adds were such echoes, all wrong;
// on the three charts none of its 6 adds is one (its 3 right adds kept).
const MISS2_ECHO = true;
// MISS2_OPEN (2026-12-05, second builder; MISS2_ECHO's form 2): no finger lifts an OPEN string, so after it is struck it
// rings and answers other strokes for 1-2 s; MISS2's own name is also refused when it is an open-string key (the app's
// ring-2 strings: midi 36 41 45 50 55 60) written in the 2 s before. Measured on every MISS2 add read (the charts, the
// exam's made recordings, a lesson recording): 8 wrong removed (the hearing agent: Player 1 33.73 sol "ringing"), the 4
// right kept (a real open sol struck 5.4 s after the last one among them).
const MISS2_OPEN = true, OPEN_MIDI = [36, 41, 45, 50, 55, 60], OPEN_RING = 2.0;
let LAST_LISTS = null;   // the main call's three detector lists (MISS2's finder)
// PICK_SHADOW2 (2026-12-06, the owner's "strokes right after the louder one"; PICK_SHADOW forms 1-2 lowered the bar of the
// picking itself and so moved the WHOLE peak sequence): an ADD-ONLY pass. The base picking is untouched; each detector is
// peak-picked again with the SHADOW bar (where the last peak lies inside the 17 frames before, the median of the frames
// since it instead of their mean) and only the peaks it ADDS become extra MISS2 candidates (named and gated by MISS2).
const PICK_SHADOW2 = true;
let LAST_SHADOW = null;
// TREM_ONE (2026-12-04, the lead's fix after the tremolo exam, "a tremolo is ONE long note"; built with the second
// builder's measured rules): tremolo SPANS only, never a written note. TREM_GRID: spans are found as a GRID TRAIN of stroke
// attacks (strokeAttacks): in 1.5 s windows the period and phase most attacks sit on, walked out both ways, the period
// re-taken from the whole train, of overlapping trains the one with more hits kept; the count is the grid's, the train
// trimmed to its family's written notes (5 or more). A span is named once from its whole stretch (the sieve on its long
// window among its notes' own octaves), its octave from the MELODY (the main notes within 2 s before and after); two notes
// 3+ half steps apart taking turns are one two-note span. TREM_RECOUNT: an older span with 4+ written notes of its family
// is recounted by the train detector. Exam (octave-free): dev 16 -> 24 of 34, sealed2 16 -> 18; notes on real recordings
// unchanged; no span on the clean files.
const TREM_ONE = true, TREM_RECOUNT = true, TREM_GRID = true;
// TREM_SPLIT (2026-12-04, the second builder's SHORT REAL TREMOLOS): FAM19 in fam() (the twelfth is 19 above, not any fifth);
// each grid train SPLIT into runs walked with the wide family (pitch class or a fifth, one stray passed over), then FAM19R
// (the family from the run's lowest note; a fifth joins only when the run itself is 7 a second or more); FAST (a run is a
// tremolo only when 1.6x faster than the main notes 1.5 s each side);
// a run needs 5+ family notes; its span is first to last note +- 0.3 P, count = length / P + 1.
const TREM_SPLIT = true;
// TREM_TRIM (2026-12-06, the owner's wish 1: "a melody figure is never played as a tremolo"): a span is trimmed to the run
// of its own note's strokes and split at a melody turn; a piece under 4 strokes is no tremolo. See where it runs, after TREM_MIN.
const TREM_TRIM = true;
// TREM_FLOW (2026-12-06, the owner on the Arabic-text video's fast tremolo: "it needs to flow smoothly no weird pauses, imagine
// a human hand moving fast and smoothly not stopping"; measured: its strokes are UNEVEN (gaps 32-100 ms at 18 a second), so no
// fixed-period grid follows them and a long slow train won: 3.6 and 6.4 strokes a second where the player makes 18, with a hole
// of 0.85 s between the two spans). A tremolo is ONE note struck again and again, so the sign is counted per stroke: in a
// dense run of stroke attacks (each gap FLOW_GAP or less) every stroke is named by the key, among the keys written in the
// run, whose partials sound highest in the frame after it (strokeKeys); FLOW_MIN strokes or more of ONE pitch class in a row
// (one odd stroke passed over) over FLOW_LEN seconds or more are a tremolo chain. (Counted on the notes of .85: the Arabic
// video's chains hold 17, 14 and 14 strokes; a melody's fast runs hold 2-4 attacks a note: see the build's log entry for
// Player 1, Player 2 and the owner's take.) A run's chains, first to last, are ONE passage (a tremolo that moves between
// notes): a span from 'flow' whose strokes are the recording's OWN attacks (times), each with its own key (keys, midis,
// strings) and loudness (gains). It replaces the spans it covers only when they hold under FLOW_SHARE of its strokes (a span
// that already counts the strokes stays as it is). A chain must also KEEP THE SOUND UP (FLOW_FALL, FLOW_UPS): the 80-4000 Hz
// level after its strokes may not fall 5 dB from its first third to its last, and 15 in 100 of its strokes or more must be
// louder than the one before (ring-c-wobble's single note dying away under treble bursts read as 17 strokes: it falls 6.8 dB
// and 1 step in 12 rises; the true tremolos fall 2.2 dB at most and rise at 27-48 in 100 of their steps). Notes are never
// changed. Inside a chain a TOUCH of another note is kept only as 2+ strokes of one other class, each sounding FLOW_CLEAR (a
// power ratio of 2, 3 dB) over the chain's key; any other odd stroke is a weak stroke of the chain's own key (the owner: "he
// just plucked hard and it sounded different": an unclear stroke is not another note). TREM_FLOW = false: as before.
// TREM_TOUCH (2026-12-05, the tremolo score: the Arabic-text video's do tremolo played do where the sound is si, si 1.00 /
// do 0.16-0.44): a touch of another note inside a chain (2+ strokes of ONE other class) is kept when at least HALF its
// strokes are clear over the chain's key; before, one weak stroke turned the whole touch back to the chain's note.
// Measured: the Arabic video 85.2 -> 87.0 on the tremolo score; every other reading's flow keys identical. false: every stroke clear.
const TREM_TOUCH = true;
// REACH_STOP (2026-12-11, the outside review's fix 1b): a passage's reach (FLOW_REACH) walked 22 strokes past the end of
// a real re tremolo into a descending run (motashabiha 16.8-18.2 s): the open re still ringing made the strokes read as
// re. The reach now stops before the first stroke written as another note once the reached strokes carry REACH_CLASSES
// other pitch classes (a run); a tremolo with one touched note keeps its reach.
export const REACH_STOP = true, REACH_CLASSES = 2, REACH_NEAR = 0.05;
const TREM_FLOW = true, FLOW_GAP = 0.12, FLOW_MIN = 12, FLOW_PURE = 0.85, FLOW_LONG = 20, FLOW_HALF = 0.5, FLOW_LEN = 0.6, FLOW_REACH = 0.16, FLOW_SHARE = 0.6, FLOW_FALL = 5, FLOW_UPS = 0.15, FLOW_CLEAR = 2;
const flowWin = new Map();
function strokeKeys(y, T, cands, appKeys, off) {   // per stroke: the candidate key whose partials 2-12 (under 5 kHz; the median of each one's peak within a quarter of a half step) are highest in a Hann frame from 8 ms after the stroke to the next stroke (30-62 ms)
  const N = 1 << 14, out = []; out.lv = [];   // out.lv[i]: every candidate's level at stroke i
  for (let i = 0; i < T.length; i++) {
    const i0 = Math.round((T[i] + 0.008) * SR), L = Math.round(Math.min(0.062, Math.max(0.030, (i + 1 < T.length ? T[i + 1] - T[i] : 1) - 0.008)) * SR);
    if (i0 < 0 || i0 + L > y.length) { out.push(null); out.lv.push(null); continue; }
    if (!flowWin.has(L)) flowWin.set(L, hannS(L));
    const p = rfft(y, N, i0, L, flowWin.get(L)), lvs = {}; let best = null, bv = -Infinity;
    for (const k of cands) {
      const f = m2hz(appKeys[k].midi + off), lv = [];
      for (let h = 2; h <= 12 && h * f <= 5000; h++) { const lo = Math.floor(h * f * 2 ** (-0.25 / 12) * N / SR), hi = Math.ceil(h * f * 2 ** (0.25 / 12) * N / SR); let m = 0; for (let q = lo; q <= hi; q++) m = Math.max(m, p.re[q] * p.re[q] + p.im[q] * p.im[q]); lv.push(m); }
      const v = lv.length ? median(lv) : -1; lvs[k] = v; if (v > bv) { bv = v; best = k; }
    }
    out.push(best); out.lv.push(lvs);
  }
  return out;
}
function flowSpans(y, Atk, at, notes, appKeys, off) {   // the tremolo passages (TREM_FLOW): [{ T: stroke times, K: a key per stroke, chains }]
  const out = [], pcOf = (k) => (k == null ? -1 : (((Math.round(appKeys[k].midi * 2) / 2) % 12) + 12) % 12);
  for (let i = 0; i < Atk.length;) {
    let j = i; while (j + 1 < Atk.length && Atk[j + 1] - Atk[j] <= FLOW_GAP) j++;
    if (j - i + 1 >= FLOW_MIN) {
      const T = Atk.slice(i, j + 1), cands = [...new Set(notes.filter((n, q) => appKeys[n[1]] && at[q] >= T[0] - 0.15 && at[q] <= T[T.length - 1] + 0.15).map((n) => n[1]))];
      if (cands.length) {
        const K = strokeKeys(y, T, cands, appKeys, off), P = K.map(pcOf), ch = [];
        for (const c of new Set(P)) {   // a chain of class c runs while another c stroke comes within the next 4 strokes
          if (c < 0) continue;
          for (let s = 0; s < T.length;) {
            if (P[s] !== c) { s++; continue; }
            let e = s, n = 1;
            for (;;) { let q = e + 1; while (q < T.length && q <= e + 4 && P[q] !== c) q++; if (q < T.length && q <= e + 4) { e = q; n++; } else break; }
            const all = e - s + 1;
            if (T[e] - T[s] >= FLOW_LEN && ((n >= FLOW_MIN && n >= FLOW_PURE * all) || (n >= FLOW_LONG && n >= FLOW_HALF * all))) {
              // FLOW_FALL / FLOW_UPS: a tremolo's strokes keep the sound up; one note dying away under treble bursts falls stroke after stroke
              const L = []; for (let q = s; q <= e; q++) L.push(bandLevel(y, T[q]));
              const k3 = Math.max(1, Math.floor(L.length / 3)), mean = (v) => v.reduce((u, w) => u + w, 0) / v.length;
              const fall = mean(L.slice(0, k3)) - mean(L.slice(-k3)), ups = L.slice(1).filter((v, q) => v - L[q] >= 0.5).length / (L.length - 1);
              if (fall >= FLOW_FALL || ups < FLOW_UPS) { s = e + 1; continue; }
              // the chain's key: the octave the app WROTE this class in (its main notes first, heard-only ones after); the
              // stroke names alone lean to the low octave (his set2 video d at 40.2 s: sol written five times, the strokes named solL)
              const cnt = new Map(); notes.forEach((nn, q) => { if (appKeys[nn[1]] && pcOf(nn[1]) === c && at[q] >= T[s] - 0.15 && at[q] <= T[e] + 0.15) cnt.set(nn[1], (cnt.get(nn[1]) || 0) + (nn[3] === 'g' ? 1 : 100)); });
              if (!cnt.size) for (let q = s; q <= e; q++) if (P[q] === c) cnt.set(K[q], (cnt.get(K[q]) || 0) + 1);
              ch.push({ s, e, c, n, key: [...cnt].sort((u, v) => v[1] - u[1])[0][0] });
            }
            s = e + 1;
          }
        }
        if (ch.length) {
          ch.sort((u, v) => u.s - v.s);
          const s0 = ch[0].s, e0 = Math.max(...ch.map((x) => x.e)), keys = K.slice();
          for (const x of ch) for (let q = x.s; q <= x.e; q++) if (P[q] === x.c) keys[q] = x.key;   // a chain's own strokes: its most common key
          const clear = (q, key) => K.lv[q] && K.lv[q][K[q]] >= FLOW_CLEAR * Math.max(1e-30, K.lv[q][key] ?? 0);   // the stroke's own key sounds FLOW_CLEAR (3 dB) over the chain's key
          for (const x of ch) {   // inside a chain a touch of another note is kept only as 2+ strokes of ONE other class, each of them CLEAR over the chain's key; any other odd stroke takes the chain's key
            for (let q = x.s; q <= x.e;) {
              if (P[q] === x.c || ch.some((o) => o !== x && o.c === P[q] && q >= o.s && q <= o.e)) { q++; continue; }
              let z = q; while (z + 1 <= x.e && P[z + 1] !== x.c) z++;
              const same = P.slice(q, z + 1).every((p) => p === P[q] && p >= 0);
              const nClear = P.slice(q, z + 1).filter((p, w) => clear(q + w, x.key)).length;   // TREM_TOUCH: half of the touch's strokes clear is enough
              if (!(z > q && same && (TREM_TOUCH ? 2 * nClear >= z - q + 1 : nClear === z - q + 1))) for (let w = q; w <= z; w++) keys[w] = x.key;
              q = z + 1;
            }
          }
          for (let q = s0 + 1; q <= e0; q++) if (keys[q] == null) keys[q] = keys[q - 1];
          for (let q = s0 + 1; q < e0; q++) if (!ch.some((x) => q >= x.s && q <= x.e) && keys[q] !== keys[q - 1] && keys[q - 1] === keys[q + 1]) keys[q] = keys[q - 1];   // between chains a lone stroke between two of one key takes theirs
          // the reach: outward over the strokes of the edge chain's class while each gap is FLOW_REACH or less (one or two odd strokes passed over)
          const first = ch[0], last = ch.reduce((u, v) => (v.e > u.e ? v : u)), pre = [], post = [];
          const near = (B) => [...new Set([...cands, ...notes.filter((n, q) => appKeys[n[1]] && at[q] >= B[0] - 0.15 && at[q] <= B[B.length - 1] + 0.15).map((n) => n[1])])];   // the reached strokes are named among the keys written around THEM too (set2 video d at 48.1 s: fa fa fa miB after a sol tremolo were named sol)
          { const B = []; for (let k = i + s0 - 1; k >= 0 && Atk[k + 1] - Atk[k] <= FLOW_REACH && B.length < 60; k--) B.unshift(Atk[k]);
            if (B.length) { const kb = strokeKeys(y, [...B, T[s0]], near(B), appKeys, off).slice(0, B.length); let q = B.length - 1;
              for (;;) { if (q >= 0 && pcOf(kb[q]) === first.c) { pre.unshift(B[q]); q--; } else if (q >= 1 && pcOf(kb[q - 1]) === first.c) { pre.unshift(B[q - 1], B[q]); q -= 2; } else if (q >= 2 && pcOf(kb[q - 2]) === first.c) { pre.unshift(B[q - 2], B[q - 1], B[q]); q -= 3; } else break; } } }
          { const B = []; for (let k = i + e0 + 1; k < Atk.length && Atk[k] - Atk[k - 1] <= FLOW_REACH && B.length < 60; k++) B.push(Atk[k]);
            if (B.length) { const kb = strokeKeys(y, B, near(B), appKeys, off); let q = 0;
              for (;;) { if (q < B.length && pcOf(kb[q]) === last.c) { post.push(B[q]); q++; } else if (q + 1 < B.length && pcOf(kb[q + 1]) === last.c) { post.push(B[q], B[q + 1]); q += 2; } else if (q + 2 < B.length && pcOf(kb[q + 2]) === last.c) { post.push(B[q], B[q + 1], B[q + 2]); q += 3; } else break; } } }
          if (REACH_STOP) {   // REACH_STOP: the reach ends where the written notes become a run (2+ other classes)
            const cls = (t) => { let b = null, d = REACH_NEAR; notes.forEach((nn, q) => { if (appKeys[nn[1]] && Math.abs(at[q] - t) <= d) { d = Math.abs(at[q] - t); b = pcOf(nn[1]); } }); return b; };
            const cut = (B, c) => { const seen = new Set(); let firstOther = -1; for (let q = 0; q < B.length; q++) { const k = cls(B[q]); if (k == null || k === c) continue; if (firstOther < 0) firstOther = q; seen.add(k); if (seen.size >= REACH_CLASSES) return firstOther; } return B.length; };
            const np = cut(post, last.c); post.splice(np);
            const rp = pre.slice().reverse(), nq = cut(rp, first.c); pre.splice(0, pre.length - nq);
          }
          out.push({ T: [...pre, ...T.slice(s0, e0 + 1), ...post], K: [...pre.map(() => first.key), ...keys.slice(s0, e0 + 1), ...post.map(() => last.key)], chains: ch.map((x) => [T[x.s], T[x.e], x.n, x.key, x.e - x.s + 1]), reach: [pre.length, post.length] });
        }
      }
    }
    i = j + 1;
  }
  return out;
}
// TREM_SHORT (2026-12-05, the owner: "Tremolos should be really improved", "Tremolos some are fast some are slower some are
// even and some aren't", "it should also be generous about trying them"; TREM_FLOW needs 12 strokes of one note, so a SHORT
// fast tremolo (6-11 strokes at 12-18 a second) is left to the grid, which locks on every second or third stroke of an uneven
// hand (the Arabic-text video 42.7 s: 7 strokes at 14/s, 2 of the 7 sure ones unplayed; his other uploads: sol x7 at 17.6/s
// written 3 times, re x6 at 15.7/s written once). The strokes are the CALIBRATED counter's (trebleAttacks: 10 dB over the
// 40 ms before, 40 ms apart: fixed on the only hand-labelled strokes, fast8; a course's two strings are one stroke). Measured
// on .98's readings: Player 1 and Player 2 have NO run of 6 such strokes under 110 ms apart (a melody's notes are 120-200 ms
// apart once a course's second attack is not counted), his take two, both of 3-4 notes (no one note leads). So: a run of
// calibrated strokes (each gap SHORT_GAP or less) whose strokes, named as TREM_FLOW names them (strokeKeys), hold SHORT_MIN or
// more of ONE note (a lone odd stroke passed over, the note SHORT_PURE of the chain) over SHORT_LEN seconds and keep the
// sound up (FLOW_FALL, FLOW_UPS) is a short tremolo: a span from 'flow' with those strokes (the recording's own times, one
// key: the octave the app wrote; an odd stroke takes it, "he just plucked hard and it sounded different"). Not inside a
// TREM_FLOW passage; it replaces the spans it overlaps only when they hold under FLOW_SHARE of its strokes; notes never
// change; The Ear still chooses whether it is played that way. TREM_SHORT = false: as before.
// FLOW_STRICT (2026-12-05, the owner via the hearing agent Antigravity, which listened to the Arabic-text video's fast
// tremolo slowed to 60%: "about 10 / about 12 strokes, EVEN ... the 30-40 ms weak hits before a strong down stroke are NOT
// separate strokes"; its ear on the .92 clip: "jittery and machine-gunny instead of a smooth rolling ~12/s pulse"): a
// TREM_FLOW passage is still FOUND on the dense attack list (strokeAttacks), but its STROKES are the calibrated counter's
// (trebleAttacks: 40 ms apart, fixed on fast8's hand labels; it counts the two clips 10 and 12, the looser list 14 and 15),
// each on the app's own attack within 20 ms, each with the key of the nearest found stroke. FLOW_STRICT = false: as before.
const FLOW_STRICT = true;
function strictStrokes(F, SA, Atk) {   // FLOW_STRICT: the passage's strokes from the calibrated counter
  const T = F.T, a = T[0] - 0.02, b = T[T.length - 1] + 0.02, TT = [], KK = [];
  for (const t of SA) {
    if (t < a || t > b) continue;
    const q = Atk.reduce((u, v) => (Math.abs(v - t) < Math.abs(u - t) ? v : u), Infinity), u = Math.abs(q - t) <= 0.02 ? q : t;
    let k = 0; for (let i = 1; i < T.length; i++) if (Math.abs(T[i] - u) < Math.abs(T[k] - u)) k = i;
    if (TT.length && u - TT[TT.length - 1] < 0.03) continue;
    TT.push(u); KK.push(F.K[k]);
  }
  return TT.length >= 4 ? { ...F, T: TT, K: KK, strict: [T.length, TT.length] } : F;
}
// TREM_ONSET (2026-12-06, the owner: "make the number higher from 54 to at least 70", The Ear's closeness of the Arabic-text
// video's fast tremolo; the first builder's FLOW_ONSET, measured): The Ear's rhythm part is a per-onset timing test (the
// recording against itself moved 10 ms loses 14 points), and a passage's strokes from the treble-click counter sit 5 ms
// early with a spread of 13 ms against the recording's own onsets (22.7-26.5 s: 52 in 100 within 10 ms). Each stroke of a
// FLOW passage (not a short one) moves to the peak of the recording's onset strength (128-band mel flux, n_fft 1024, hop
// 64) from ONSET_BACK before to ONSET_FWD after it, never before the stroke before it: 88 in 100 within 10 ms. The span is
// marked onset: true so js/plucks.js plays the strokes where they are put. TREM_ONSET = false: as before.
const TREM_ONSET = true, ONSET_HOP = 64, ONSET_BACK = 0.030;
function onsetSnap(y, F) {   // TREM_ONSET: the passage's strokes onto the recording's own onsets
  const T = F.T, a = Math.max(0, T[0] - 0.3), i0 = Math.round(a * SR), i1 = Math.min(y.length, Math.round((T[T.length - 1] + 0.3) * SR));
  if (i1 - i0 < 2048) return F;
  const seg = y.subarray(i0, i1), bank = melBank(SR, 1024, 128), S = [];
  stft(seg, 1024, ONSET_HOP, (t, re, im) => {
    const row = new Float64Array(128);
    for (let m = 0; m < 128; m++) { const { lo, w } = bank[m]; let s = 0; for (let k = 0; k < w.length; k++) { const j = lo + k; s += w[k] * (re[j] * re[j] + im[j] * im[j]); } row[m] = 10 * Math.log10(Math.max(1e-10, s)); }
    S.push(row);
  });
  let mx = -Infinity; for (const r of S) for (const v of r) if (v > mx) mx = v;
  for (const r of S) for (let m = 0; m < 128; m++) if (r[m] < mx - 80) r[m] = mx - 80;
  const d = new Float64Array(S.length + 1);   // d[k]: the mean rise from frame k-2 to k-1 (as onset_snap.py measured it)
  for (let j = 0; j + 1 < S.length; j++) { let s = 0; for (let m = 0; m < 128; m++) s += Math.max(0, S[j + 1][m] - S[j][m]); d[j + 2] = s / 128; }
  const w = Math.floor(ONSET_BACK * SR / ONSET_HOP), fw = Math.floor(w / 3), TT = [];
  for (const t of T) {
    const f = Math.round((t - a) * SR / ONSET_HOP), lo = Math.max(0, f - w), hi = Math.min(d.length - 1, f + fw);
    let k = lo; for (let q = lo + 1; q <= hi; q++) if (d[q] > d[k]) k = q;
    TT.push(Math.max(TT.length ? TT[TT.length - 1] : -Infinity, a + k * ONSET_HOP / SR));
  }
  return { ...F, T: TT, onset: true };
}
const TREM_SHORT = true, SHORT_GAP = 0.11, SHORT_MIN = 6, SHORT_PURE = 0.8, SHORT_LEN = 0.3, SHORT_MELODY = true;
function shortSpans(y, S, at, notes, appKeys, off, busy, Atk = []) {   // the short tremolos (TREM_SHORT): [{ T, K, chains, reach }] in TREM_FLOW's form
  const out = [], pcOf = (k) => (k == null ? -1 : (((Math.round(appKeys[k].midi * 2) / 2) % 12) + 12) % 12);
  for (let i = 0; i < S.length;) {
    let j = i; while (j + 1 < S.length && S[j + 1] - S[j] <= SHORT_GAP) j++;
    const T = S.slice(i, j + 1); i = j + 1;
    if (T.length < SHORT_MIN || busy.some(([a, b]) => T[0] <= b + 0.1 && T[T.length - 1] >= a - 0.1)) continue;
    const cands = [...new Set(notes.filter((n, q) => appKeys[n[1]] && at[q] >= T[0] - 0.1 && at[q] <= T[T.length - 1] + 0.1).map((n) => n[1]))];
    if (!cands.length) continue;
    const K = strokeKeys(y, T, cands, appKeys, off), P = K.map(pcOf);
    let best = null;
    for (const c of new Set(P)) {   // a chain of class c runs while the next stroke, or the one after it, is c (one lone odd stroke passed over)
      if (c < 0) continue;
      for (let s = 0; s < T.length;) {
        if (P[s] !== c) { s++; continue; }
        let e = s, n = 1;
        for (;;) { if (e + 1 < T.length && P[e + 1] === c) { e++; n++; } else if (e + 2 < T.length && P[e + 2] === c) { e += 2; n++; } else break; }
        const all = e - s + 1;
        if (n >= SHORT_MIN && n >= SHORT_PURE * all && T[e] - T[s] >= SHORT_LEN && (!best || n > best.n)) {
          const L = []; for (let q = s; q <= e; q++) L.push(bandLevel(y, T[q]));
          const k3 = Math.max(1, Math.floor(L.length / 3)), mean = (v) => v.reduce((u, w) => u + w, 0) / v.length;
          const fall = mean(L.slice(0, k3)) - mean(L.slice(-k3)), ups = L.slice(1).filter((v, q) => v - L[q] >= 0.5).length / (L.length - 1);
          if (fall < FLOW_FALL && ups >= FLOW_UPS) best = { s, e, c, n };
        }
        s = e + 1;
      }
    }
    if (!best) continue;
    const cnt = new Map(); notes.forEach((nn, q) => { if (appKeys[nn[1]] && pcOf(nn[1]) === best.c && at[q] >= T[best.s] - 0.1 && at[q] <= T[best.e] + 0.1) cnt.set(nn[1], (cnt.get(nn[1]) || 0) + (nn[3] === 'g' ? 1 : 100)); });
    if (!cnt.size) for (let q = best.s; q <= best.e; q++) if (P[q] === best.c) cnt.set(K[q], (cnt.get(K[q]) || 0) + 1);
    const key = [...cnt].sort((u, v) => v[1] - u[1])[0][0], TT = [], KK = [];
    for (let q = best.s; q <= best.e; q++) {
      // form 2: the stroke on the app's own attack when one lies within 20 ms (both counters hear one pluck at slightly different
      // frames); a lone odd stroke keeps its own key when a note of that key is written at it (within 60 ms): a real other note
      const a = Atk.reduce((u, v) => (Math.abs(v - T[q]) < Math.abs(u - T[q]) ? v : u), Infinity);
      TT.push(Math.abs(a - T[q]) <= 0.02 ? a : T[q]);
      KK.push(P[q] !== best.c && K[q] != null && notes.some((nn, w) => nn[1] === K[q] && Math.abs(at[w] - T[q]) <= 0.06) ? K[q] : key);
    }
    out.push({ T: TT, K: KK, chains: [[TT[0], TT[TT.length - 1], best.n, key, TT.length]], reach: [0, 0], short: true });
  }
  return out;
}
// EAR_TREM (2026-12-03): the page lets The Ear choose, per tremolo span, the way it is played (js/ear.js earTrem;
// js/plucks.js plays a span only by the chosen way). EAR_TREM = false: every span as written.
const EAR_TREM = true;
const LEVEL_SOS = [[0.03205633801267216, 0.06411267602534432, 0.03205633801267216, 1.0, -0.4858644781188199, 0.09676204679187622], [1.0, 2.0, 1.0, 1.0, -0.6312697002422648, 0.49651614841926145], [1.0, -2.0, 1.0, 1.0, -1.9571775305702839, 0.9577186825482692], [1.0, -2.0, 1.0, 1.0, -1.9826231416617166, 0.9831435020152851]];   // scipy butter(4, [80, 4000], 'bandpass', fs 22050, sos)
let levelBand = null, levelOf = null;
function bandLevel(y, t) {   // 80-4000 Hz (Butterworth, both ways) over the 40 ms after t, dB: the tremolo loop's own measure
  if (levelOf !== y) {
    if (LONG_OPT.ON) { levelBand = null; levelBand = filtfiltOne(LEVEL_SOS, y); }   // LONG_OPT: one copy, the old band let go first
    else { const f = (x) => sosfilt(LEVEL_SOS, x); levelBand = f(f(Float64Array.from(y).reverse()).reverse()); }
    levelOf = y;
  }
  const i0 = Math.max(0, Math.floor(t * SR)), i1 = Math.min(levelBand.length, Math.floor((t + 0.04) * SR));
  if (i1 - i0 < 16) return -200;
  let e = 0; for (let i = i0; i < i1; i++) e += levelBand[i] * levelBand[i];
  return 10 * Math.log10(e / (i1 - i0) + 1e-12);
}
// strokeAttacks: the second builder's stroke detector (4-10 kHz, 2 ms frames, 6 dB over the lowest of the 20 ms before,
// within 30 dB of the band's 99.5th percentile within 1 s, 30 ms apart), used by ATTACK2
const R3_ON = false;   // R3 (half-rate midpoints) measured worse in the train: off
// bandRise (ATTACK2's own measure, as the second builder's rule): the energy in a narrow band (+-0.3 half step around f)
// of a Hann window zero-padded to 2^14, 0.01-0.09 s after t against 0.09-0.01 s before, in dB
function bandRise(y, t, f) {
  const N = 1 << 14, k0 = Math.floor(f * 2 ** (-0.3 / 12) * N / SR), k1 = Math.ceil(f * 2 ** (0.3 / 12) * N / SR);
  const e = (a, b) => { const i0 = Math.max(0, Math.round(a * SR)), L = Math.max(8, Math.min(y.length, Math.round(b * SR)) - i0), x = new Float64Array(L); for (let i = 0; i < L; i++) x[i] = y[i0 + i] || 0;
    const p = rfft(x, N, 0, L, hannS(L)); let s = 0; for (let k = k0; k <= k1; k++) s += p.re[k] * p.re[k] + p.im[k] * p.im[k]; return 10 * Math.log10(s + 1e-20); };
  return e(t + 0.01, t + 0.09) - e(t - 0.09, t - 0.01);
}
let rsOf = null, rsList = null;   // LONG_OPT: the last recording's rsAttacks (pure in y; its three callers only read it)
function rsAttacks(y) {   // tools/lab/proof/train_fill.py attacks(), line for line (RESTRIKE3)
  if (LONG_OPT.ON && rsOf === y) return rsList;
  const A = rsAttacks0(y);
  if (LONG_OPT.ON) { rsOf = y; rsList = A; }
  return A;
}
function rsAttacks0(y) {
  const f = (x) => sosfilt(FC3_SOS, x), yb = LONG_OPT.ON ? filtfiltOne(FC3_SOS, y) : f(f(Float64Array.from(y).reverse()).reverse());
  const h = 44, N = Math.floor(yb.length / h), e = new Float64Array(N);
  for (let i = 0; i < N; i++) { let s = 0; for (let j = i * h; j < (i + 1) * h; j++) s += yb[j] * yb[j]; e[i] = 10 * Math.log10(s / h + 1e-14); }
  const fs = h / SR, W = Math.floor(1 / fs), loc = new Float64Array(N);
  for (let i = 0; i < N; i += 25) { const v = percentile(e.subarray(Math.max(0, i - W), Math.min(N, i + W)), 99.5); for (let k = i; k < Math.min(N, i + 25); k++) loc[k] = v; }
  const A = [];
  for (let i = 10; i < N - 3; i++) {
    let mx = -Infinity, mn = Infinity; for (let k = i - 3; k <= i + 3; k++) mx = Math.max(mx, e[k]); for (let k = i - 10; k < i; k++) mn = Math.min(mn, e[k]);
    if (e[i] === mx && e[i] - mn >= 6 && e[i] >= loc[i] - 30 && (!A.length || i * fs - A[A.length - 1] >= 0.030)) A.push(i * fs);
  }
  return A;
}
const medianOf = (v) => { const s = Float64Array.from(v).sort(), n = s.length; return n ? (n % 2 ? s[(n - 1) >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2) : NaN; };   // np.median
function susFrame(y, t0) {   // sustain.py frame(): 45 ms Hann (np.hanning) at round(t0 SR), rfft 8192, dB
  const W = Math.floor(0.045 * SR), i = Math.round(t0 * SR); if (i < 0 || i + W > y.length) return null;
  const p = rfft(y, 8192, i, W, hannS(W)), o = new Float64Array(4097); for (let k = 0; k <= 4096; k++) o[k] = 20 * Math.log10(Math.hypot(p.re[k], p.im[k]) + 1e-9); return o;
}
function susLevels(S, f) {   // sustain.py levels(): partials 1-8 under 5 kHz, the peak of a +-0.3 half-step band (else the nearest bin)
  const out = [], bw = SR / 8192;
  for (let k = 1; k <= 8; k++) {
    const F = k * f; if (F > 5000) break;
    let lo = Math.ceil(F * 2 ** (-0.3 / 12) / bw - 1e-12), hi = Math.floor(F * 2 ** (0.3 / 12) / bw + 1e-12); if (hi < lo) lo = hi = Math.round(F / bw);
    let m = -Infinity; for (let q = lo; q <= hi; q++) m = Math.max(m, S[q]); out.push(m);
  }
  return out;
}
function rsBreak(y, t, f, prev) {   // restrike2.py brk(): STFT of y padded 512 each side, frames 1024, hop 64, Hann; with prev, sharp_break.py brk_after (the background [prev + 0.03, t - 0.015], else the frame nearest t - 0.015)
  const bins = [...new Set(Array.from({ length: 8 }, (_, q) => (q + 1) * f).filter((F) => F < 4000).map((F) => Math.round(F / (SR / 1024))))].sort((u, v) => u - v);
  const g0 = prev == null ? t - 0.15 : Math.min(prev + 0.03, t - 0.015), g1 = prev == null ? t - 0.04 : t - 0.015;
  const win = hannS(1024), j0 = Math.max(0, Math.ceil((g0 - 0.01) * SR / 64) - 2), j1 = Math.floor((t + 0.03) * SR / 64), Z = new Map(), buf = new Float64Array(1024);
  const frameZ = (j) => { if (Z.has(j)) return Z.get(j); for (let i = 0; i < 1024; i++) { const k = j * 64 - 512 + i; buf[i] = k >= 0 && k < y.length ? y[k] : 0; } const p = rfft(buf, 1024, 0, 1024, win), z = bins.map((b) => [p.re[b], p.im[b]]); Z.set(j, z); return z; };
  const W = [], G = [], near = [];
  for (let j = Math.max(2, j0); j <= j1; j++) {
    const tm = j * 64 / SR, inW = tm >= t - 0.01 && tm <= t + 0.03, inG = tm >= g0 && tm <= g1; if (!inW && !inG && !(prev != null && Math.abs(tm - g1) < 0.003)) continue;
    const a = frameZ(j - 2), b = frameZ(j - 1), c = frameZ(j); let num = 0, den = 0;
    for (let q = 0; q < bins.length; q++) {
      const mag = Math.hypot(b[q][0], b[q][1]), ph = 2 * Math.atan2(b[q][1], b[q][0]) - Math.atan2(a[q][1], a[q][0]);
      num += Math.hypot(c[q][0] - mag * Math.cos(ph), c[q][1] - mag * Math.sin(ph)); den += mag;
    }
    const cd = num / (den + 1e-9); if (inW) W.push(cd); if (inG) G.push(cd); if (prev != null) near.push([Math.abs(tm - g1), cd]);
  }
  if (prev != null && !G.length && near.length) G.push(near.sort((u, v) => u[0] - v[0])[0][1]);
  return W.length && G.length ? 20 * Math.log10(Math.max(...W) / (medianOf(G) + 1e-9)) : -99;
}
// ---- SOFT_NAME's comb (tools/lab/proof/soft_name.py and soft_gate.py, line for line; np.round is half to even) ----
const SN_NF = 16384, SN_BIN = SR / SN_NF, SN_FLO = 70, SN_FHI = 5500, SN_PRE = 0.060, SN_END = 0.008, SN_A0 = 0.015, SN_A1 = 0.075;
const SN_GRID = Float64Array.from({ length: 861 }, (_, i) => 37.5 + 0.05 * i), SN_GF = SN_GRID.map((m) => 440 * 2 ** ((m - 69) / 12));
const SN_RELATED = [12, 19, 24, 28, 7, 5, 17, 31];
function snSpec(x, windowed = false) {   // 20 log10 |rfft(x [x Hann], 16384)| (x 2 / sum(Hann) when windowed here)
  const n = x.length, w = windowed ? null : hannS(n), p = rfft(x, SN_NF, 0, n, w), out = new Float64Array(SN_NF / 2 + 1);
  const g = windowed ? 1 : 2 / w.reduce((u, v) => u + v, 0);
  for (let k = 0; k <= SN_NF / 2; k++) out[k] = 20 * Math.log10(Math.hypot(p.re[k], p.im[k]) * g + 1e-12);
  return out;
}
function snPeaks(m, n, over, drop = 60) {   // soft_name.peaks: local maxima 70-5500 Hz, `over` dB over the band's median, within `drop` of its top
  const lo = Math.ceil(SN_FLO / SN_BIN - 1e-9), hi = Math.floor(SN_FHI / SN_BIN + 1e-9), band = Array.from(m.slice(lo, hi + 1)), med = medianOf(band), top = Math.max(...band), out = [];
  for (let j = lo + 1; j < hi; j++) {
    if (!(m[j] > m[j - 1] && m[j] >= m[j + 1] && m[j] > med + over && m[j] > top - drop)) continue;
    const a = m[j - 1], b = m[j], g = m[j + 1], p = 0.5 * (a - g) / (a - 2 * b + g - 1e-12); out.push([(j + p) * SN_BIN, b - 0.25 * (a - g) * p]);
  }
  return out.sort((u, v) => v[1] - u[1]).slice(0, n).sort((u, v) => u[0] - v[0]);
}
function snBasis(F, n) {   // columns cos w, sin w, 30 t cos w, 30 t sin w per frequency; t centred, w = np.hanning(n)
  const w = hannS(n), cols = [];
  for (const f of F) {
    const c = new Float64Array(n), s = new Float64Array(n), tc = new Float64Array(n), ts = new Float64Array(n);
    for (let i = 0; i < n; i++) { const t = (i - n / 2) / SR, ph = 2 * Math.PI * f * t; c[i] = Math.cos(ph) * w[i]; s[i] = Math.sin(ph) * w[i]; tc[i] = t * c[i] * 30; ts[i] = t * s[i] * 30; }
    cols.push(c, s, tc, ts);
  }
  return cols;
}
function snLsq(cols, b) {   // least squares (normal equations, Cholesky, a ridge in place of numpy's rcond 1e-6) -> [coefficients, fit]
  const k = cols.length, n = b.length, G = new Float64Array(k * k), r = new Float64Array(k);
  if (SAME_FAST.ON) gram(cols, b, G, r); else {
  const row = new Float64Array(k);   // XtX built sample by sample (one row of X at a time: contiguous, the same sums)
  for (let q = 0; q < n; q++) {
    for (let i = 0; i < k; i++) row[i] = cols[i][q];
    const bq = b[q];
    for (let i = 0; i < k; i++) { const ri = row[i]; if (ri === 0) continue; r[i] += ri * bq; const o = i * k; for (let j = 0; j <= i; j++) G[o + j] += ri * row[j]; }
  }
  }
  for (let i = 0; i < k; i++) for (let j = 0; j < i; j++) G[j * k + i] = G[i * k + j];
  let tr = 0; for (let i = 0; i < k; i++) tr += G[i * k + i];
  for (let lam = 1e-12 * tr; ; lam *= 100) {
    const Lm = Float64Array.from(G); for (let i = 0; i < k; i++) Lm[i * k + i] += lam; let ok = true;
    for (let j = 0; j < k && ok; j++) { let d = Lm[j * k + j]; for (let q = 0; q < j; q++) d -= Lm[j * k + q] ** 2; if (!(d > 0)) { ok = false; break; } d = Math.sqrt(d); Lm[j * k + j] = d; for (let i = j + 1; i < k; i++) { let v = Lm[i * k + j]; for (let q = 0; q < j; q++) v -= Lm[i * k + q] * Lm[j * k + q]; Lm[i * k + j] = v / d; } }
    if (!ok) continue;
    const z = new Float64Array(k), c = new Float64Array(k);
    for (let i = 0; i < k; i++) { let v = r[i]; for (let q = 0; q < i; q++) v -= Lm[i * k + q] * z[q]; z[i] = v / Lm[i * k + i]; }
    for (let i = k - 1; i >= 0; i--) { let v = z[i]; for (let q = i + 1; q < k; q++) v -= Lm[q * k + i] * c[q]; c[i] = v / Lm[i * k + i]; }
    const fit = new Float64Array(n); for (let i = 0; i < k; i++) { const ci = cols[i], v = c[i]; for (let q = 0; q < n; q++) fit[q] += v * ci[q]; }
    return [c, fit];
  }
}
// The projection's window is always 1323 samples (60 ms): its X^T X needs only S_p(D) = sum w^2 t^p e^(i 2 pi D t) (p = 0, 1, 2)
// at the frequencies' differences and sums, read from three 2^18-point transforms made once (0.084 Hz grid, linear
// interpolation of the centred, smooth function). The same normal equations as snLsq, built in O(k^2) instead of O(k^2 n).
const SN_NW = 1323, SN_NT = 1 << 18; let SN_TAB = null;
function snTables() {
  if (SN_TAB) return SN_TAB;
  const n = SN_NW, w = hannS(n), T = [];
  for (let pw = 0; pw <= 2; pw++) {
    const x = new Float64Array(n); for (let i = 0; i < n; i++) { const t = (i - n / 2) / SR; x[i] = w[i] * w[i] * t ** pw; }
    const P = rfft(x, SN_NT, 0, n), H = SN_NT / 2 + 1, re = new Float64Array(H), im = new Float64Array(H);
    for (let k = 0; k < H; k++) { const D = k * SR / SN_NT, ph = -2 * Math.PI * D * (n / 2) / SR, c = Math.cos(ph), sn = Math.sin(ph), yr = P.re[k], yi = -P.im[k]; re[k] = c * yr - sn * yi; im[k] = c * yi + sn * yr; }
    T.push([re, im]);
  }
  return (SN_TAB = T);
}
function snS(pw, D) {   // S_p(D) -> [re, im]; S_p(-D) = conj S_p(D)
  const [re, im] = snTables()[pw], neg = D < 0, x = Math.abs(D) * SN_NT / SR, k = Math.floor(x), f = x - k;
  if (k + 1 >= re.length) return [re[re.length - 1], neg ? -im[im.length - 1] : im[im.length - 1]];
  const r = re[k] + f * (re[k + 1] - re[k]), i = im[k] + f * (im[k + 1] - im[k]); return [r, neg ? -i : i];
}
function snLsqFast(F, xw) {   // the same solve as snLsq(snBasis(F, 1323), xw), X^T X from the tables
  const n = SN_NW, k = 4 * F.length, G = new Float64Array(k * k), r = new Float64Array(k), w = hannS(n);
  const cols = snBasis(F, n);
  for (let i = 0; i < k; i++) { const ci = cols[i]; let v = 0; for (let q = 0; q < n; q++) v += ci[q] * xw[q]; r[i] = v; }
  for (let a = 0; a < F.length; a++) for (let b = 0; b <= a; b++) {
    const dm = F[a] - F[b], dp = F[a] + F[b];
    for (let pa = 0; pa < 2; pa++) for (let pb = 0; pb < 2; pb++) {
      const pw = pa + pb, sc = 30 ** pw, [cm, sm] = snS(pw, dm), [cp, spp] = snS(pw, dp);
      const cc = 0.5 * (cm + cp) * sc, ss = 0.5 * (cm - cp) * sc, cs = 0.5 * (spp - sm) * sc, sc2 = 0.5 * (spp + sm) * sc;   // cos_a cos_b, sin_a sin_b, cos_a sin_b, sin_a cos_b
      const ia = 4 * a + 2 * pa, ib = 4 * b + 2 * pb;
      const put = (i, j, v) => { G[i * k + j] = v; G[j * k + i] = v; };
      put(ia, ib, cc); put(ia + 1, ib + 1, ss); put(ia, ib + 1, cs); put(ia + 1, ib, sc2);
    }
  }
  return snSolve(G, r, k, cols, n);
}
function snSolve(G, r, k, cols, n) {   // (G + ridge) c = r by Cholesky -> [c, fit]
  let tr = 0; for (let i = 0; i < k; i++) tr += G[i * k + i];
  for (let lam = 1e-12 * tr; ; lam *= 100) {
    const Lm = Float64Array.from(G); for (let i = 0; i < k; i++) Lm[i * k + i] += lam; let ok = true;
    for (let j = 0; j < k && ok; j++) { let d = Lm[j * k + j]; for (let q = 0; q < j; q++) d -= Lm[j * k + q] ** 2; if (!(d > 0)) { ok = false; break; } d = Math.sqrt(d); Lm[j * k + j] = d; for (let i = j + 1; i < k; i++) { let v = Lm[i * k + j]; for (let q = 0; q < j; q++) v -= Lm[i * k + q] * Lm[j * k + q]; Lm[i * k + j] = v / d; } }
    if (!ok) continue;
    const z = new Float64Array(k), c = new Float64Array(k);
    for (let i = 0; i < k; i++) { let v = r[i]; for (let q = 0; q < i; q++) v -= Lm[i * k + q] * z[q]; z[i] = v / Lm[i * k + i]; }
    for (let i = k - 1; i >= 0; i--) { let v = z[i]; for (let q = i + 1; q < k; q++) v -= Lm[q * k + i] * c[q]; c[i] = v / Lm[i * k + i]; }
    const fit = new Float64Array(n); for (let i = 0; i < k; i++) { const ci = cols[i], v = c[i]; for (let q = 0; q < n; q++) fit[q] += v * ci[q]; }
    return [c, fit];
  }
}
function snRinging(y, a, prev) {   // soft_name.ringing (FORM 2: peeled once)
  const e = a - SN_END; let s = a - SN_END - SN_PRE;
  if (prev != null) s = Math.min(Math.max(s, prev + 0.010), e - 0.030);
  const i0 = roundEven(s * SR), i1 = roundEven(e * SR); if (i0 < 0 || i1 > y.length) return null;
  const seg = Float64Array.from(y.subarray(i0, i1)), m0 = snSpec(seg); let F = snPeaks(m0, 30, 10);
  if (F.length) {
    const lo = Math.ceil(SN_FLO / SN_BIN - 1e-9), hi = Math.floor(SN_FHI / SN_BIN + 1e-9); let top = -1e9; for (let j = lo; j <= hi; j++) top = Math.max(top, m0[j]);
    const n = seg.length, w = hannS(n), xw = seg.map((v, i) => v * w[i]), [, fit] = snLsq(snBasis(F.map((x) => x[0]), n), xw);
    const g = 2 / w.reduce((u, v) => u + v, 0), rest = xw.map((v, i) => v - fit[i]), p = rfft(rest, SN_NF, 0, n), m = new Float64Array(SN_NF / 2 + 1);
    for (let k2 = 0; k2 <= SN_NF / 2; k2++) m[k2] = 20 * Math.log10(Math.hypot(p.re[k2], p.im[k2]) * g + 1e-12);
    const more = snPeaks(m, 15, 10).filter(([f, d]) => d > top - 45 && Math.min(...F.map((x) => Math.abs(f - x[0]))) > 8);
    if (more.length) F = [...F, ...more].sort((u, v) => u[0] - v[0]);
  }
  return F;
}
function snProject(y, a, F, a0 = SN_A0, a1 = SN_A1) {   // soft_name.project: -> [residue (windowed), the windowed stretch, refined frequencies]
  const i0 = roundEven((a + a0) * SR), i1 = roundEven((a + a1) * SR); if (i1 > y.length || i0 < 0) return null;
  const n = i1 - i0, w = hannS(n), xw = Float64Array.from({ length: n }, (_, i) => y[i0 + i] * w[i]); F = F.slice();
  if (!F.length) return [xw, xw, F];
  for (let it = 0; it < 2; it++) {
    const [c] = n === SN_NW ? snLsqFast(F, xw) : snLsq(snBasis(F, n), xw);
    F = F.map((f, q) => { const A = c[4 * q], B = c[4 * q + 1], C = c[4 * q + 2] * 30, D = c[4 * q + 3] * 30, lim = Math.max(4, 0.006 * f), df = (A * D - B * C) / (A * A + B * B + 1e-18) / (2 * Math.PI); return f + Math.min(lim, Math.max(-lim, df)); });
  }
  const [, fit] = n === SN_NW ? snLsqFast(F, xw) : snLsq(snBasis(F, n), xw);
  return [xw.map((v, i) => v - fit[i]), xw, F];
}
function snResidue(res) {   // soft_gate.residue: peaks 10 dB over a 300-bin running median (scipy percentile_filter, rank 150, reflect)
  const p = rfft(res, SN_NF, 0, res.length), N2 = SN_NF / 2 + 1, m = new Float64Array(N2);
  for (let k = 0; k < N2; k++) m[k] = 20 * Math.log10(Math.hypot(p.re[k], p.im[k]) + 1e-12);
  const lo = Math.ceil(SN_FLO / SN_BIN - 1e-9), hi = Math.floor(SN_FHI / SN_BIN + 1e-9), at = (i) => m[i < 0 ? -i - 1 : i >= N2 ? 2 * N2 - i - 1 : i];
  const win = []; for (let i = lo - 150; i < lo + 150; i++) win.push(at(i)); win.sort((u, v) => u - v);
  const ins = (v) => { let a = 0, b = win.length; while (a < b) { const c = (a + b) >> 1; if (win[c] < v) a = c + 1; else b = c; } win.splice(a, 0, v); };
  const del = (v) => { let a = 0, b = win.length; while (a < b) { const c = (a + b) >> 1; if (win[c] < v) a = c + 1; else b = c; } win.splice(a, 1); };
  const sv = new Float64Array(N2);
  for (let i = lo; i <= hi; i++) { if (i > lo) { del(at(i - 151)); ins(at(i + 149)); } sv[i] = m[i] - win[150]; }
  const pf = [], ps = [];
  for (let j = lo + 1; j < hi; j++) {
    if (!(m[j] > m[j - 1] && m[j] >= m[j + 1] && sv[j] >= 10)) continue;
    const a = m[j - 1], b = m[j], g = m[j + 1], q = 0.5 * (a - g) / (a - 2 * b + g - 1e-12); pf.push((j + q) * SN_BIN); ps.push(sv[j]);
  }
  return [pf, ps];
}
function snNear(sorted, f) {   // the distance to the nearest of sorted, and its index
  if (!sorted.length) return [1e9, 0];
  let a = 0, b = sorted.length; while (a < b) { const c = (a + b) >> 1; if (sorted[c] < f) a = c + 1; else b = c; }
  const i = Math.min(Math.max(a, 1), sorted.length - 1), j = sorted.length > 1 ? i - 1 : 0, dl = Math.abs(f - sorted[j]), dh = Math.abs(sorted[i] - f);
  return dl <= dh ? [dl, j] : [dh, i];
}
function snComb(pf, ps, Fr) {   // soft_name.comb over the 5-cent grid: per candidate its score, counts, found partials
  const FrS = Fr.slice().sort((u, v) => u - v), out = [];
  for (let g = 0; g < SN_GF.length; g++) {
    const f0 = SN_GF[g], fd = [], hh = [], kk = [], vv = []; let last = 0, nm6 = 0, nl6 = 0;
    for (let h = 1; h <= 16; h++) {
      const fh = f0 * h; if (fh > 5200) { fd.push(0); continue; }
      const masked = snNear(FrS, fh)[0] < 20, [dp, k] = snNear(pf, fh), found = !masked && dp <= 5 + 0.004 * fh;
      fd.push(masked ? 2 : found ? 1 : 3); if (h <= 6) { nl6++; if (masked) nm6++; }
      if (found) { hh.push(h); kk.push(k); vv.push(Math.min(ps.length ? ps[k] : 0, 30) / 10); last = h; }
    }
    let miss = 0; for (let h = 1; h < last; h++) if (fd[h - 1] === 3) miss++;
    const odd = hh.filter((h) => h % 2 === 1).length;
    out.push({ score: vv.reduce((u, v) => u + v, 0) - 0.5 * miss, nfound: hh.length, nmiss: miss, odd, first: hh.length ? hh[0] : 0, lowmask: nm6 / Math.max(1, nl6), hh, kk, vv });
  }
  return out;
}
function snLev(m, f) {   // soft_gate.lev: the highest level within 15 Hz
  const k = roundEven(15 / SN_BIN), q = roundEven(f / SN_BIN); let b = -1e9; for (let i = Math.max(0, q - k); i <= q + k && i < m.length; i++) b = Math.max(b, m[i]); return b;
}
function snRead(y, a, prev, scaleMidi) {   // soft_gate.read_window (the 60 ms window): the best free comb described, and the best score at each scale key
  const F = snRinging(y, a, prev); if (!F) return null;
  const v = snProject(y, a, F.map((x) => x[0]), SN_A0, SN_A1); if (!v) return null;
  const [res, xw, Fr] = v, [pf, ps] = snResidue(res); if (!pf.length) return { free: null, keys: {} };
  let i1 = roundEven((a - SN_END) * SR), i0 = i1 - roundEven(SN_PRE * SR);
  if (prev != null) i0 = Math.min(Math.max(i0, roundEven((prev + 0.010) * SR)), i1 - roundEven(0.030 * SR));
  const C = snComb(pf, ps, Fr), sc = C.map((c) => (c.odd >= 2 ? c.score : -9)), keys = {};
  for (const [q, mq] of Object.entries(scaleMidi)) { let b = -1e9; for (let g = 0; g < C.length; g++) if (C[g].odd >= 2 && Math.abs(SN_GRID[g] - mq) <= 0.25) b = Math.max(b, sc[g]); if (b > -1e9) keys[q] = b; }
  let gi = 0; for (let g = 1; g < sc.length; g++) if (sc[g] > sc[gi]) gi = g;
  if (!(C[gi].odd >= 2)) return { free: null, keys };
  const c = C[gi]; let num = 0, den = 0; c.hh.forEach((h, q) => { num += c.vv[q] * h * pf[c.kk[q]]; den += c.vv[q] * h * h; });
  const f0 = num / den, midi = 69 + 12 * Math.log2(f0 / 440); let other = -Infinity;
  for (let g = 0; g < C.length; g++) { const d = Math.abs(SN_GRID[g] - SN_GRID[gi]); if (C[g].odd >= 2 && d > 0.6 && !SN_RELATED.includes(roundEven(d * 2) / 2)) other = Math.max(other, sc[g]); }
  if (other === -Infinity) other = 0;
  const gA = 20 * Math.log10(2 / hannS(xw.length).reduce((u, w) => u + w, 0)), mAft = snSpec(xw, true).map((v) => v + gA), mPre = snSpec(Float64Array.from(y.subarray(Math.max(0, i0), i1)));
  const st = c.kk.map((k) => snLev(mAft, pf[k]) - snLev(mPre, pf[k]));
  return { free: { midi, score: sc[gi], nfound: c.nfound, lead: sc[gi] - other, step: medianOf(st), first: c.first }, keys };
}
function rsUpper(y, t, f) {   // upper.py count(y, t, f, k0=4, k1=16, rise=6, noise=6, win=0.035) -> count / max(1, available)
  const w = 0.035, n = Math.floor(w * SR), NF = 4096, win = hannS(n), FR = (k) => k * SR / NF;
  const frame = (t0) => { const i = Math.round(t0 * SR); if (i < 0 || i + n > y.length) return null; const p = rfft(y, NF, i, n, win), o = new Float64Array(NF / 2 + 1); for (let k = 0; k <= NF / 2; k++) o[k] = 20 * Math.log10(Math.hypot(p.re[k], p.im[k]) + 1e-9); return o; };
  const Bf = frame(t - 0.005 - w), Af = frame(t + 0.005); if (!Bf || !Af) return 0;
  const fl = []; for (let k = 0; k <= NF / 2; k++) if (FR(k) >= 100 && FR(k) <= 5000) fl.push(Af[k]); const floor = medianOf(fl);
  let c = 0, cnt = 0;
  for (let k = 4; k <= 16; k++) {
    const F = k * f; if (F > 5000) break;
    let lo = Math.ceil(F * 2 ** (-0.3 / 12) / (SR / NF) - 1e-12), hi = Math.floor(F * 2 ** (0.3 / 12) / (SR / NF) + 1e-12);
    if (hi < lo) { lo = hi = Math.round(F / (SR / NF)); }
    let a = -Infinity, b = -Infinity; for (let q = lo; q <= hi; q++) { a = Math.max(a, Af[q]); b = Math.max(b, Bf[q]); }
    cnt++; if (a - b >= 6 && a >= floor + 6) c++;
  }
  return c / Math.max(1, cnt);
}
function strokeAttacksInfo(y) {
  const f = (x) => sosfilt(FC3_SOS, x), yb = f(f(Float64Array.from(y).reverse()).reverse());
  const h = Math.floor(0.002 * SR), n = Math.floor(yb.length / h), e = new Float64Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let j = i * h; j < (i + 1) * h; j++) s += yb[j] * yb[j]; e[i] = 10 * Math.log10(s / h + 1e-14); }
  // R1 (second builder, "TREM_ONE's TWO FAULTS MEASURED"): the 30 dB floor under the band's 99.5th percentile within
  // 1 s of the frame, not the clip's (a quiet low-la tremolo's up strokes come back)
  const blk = 250, NB = Math.ceil(n / blk), topB = new Float64Array(NB);
  for (let q = 0; q < NB; q++) { const a = Math.max(0, q * blk - 500 + blk / 2), b = Math.min(n, q * blk + 500 + blk / 2); topB[q] = percentile(e.subarray(a, b), 99.5); }
  const out = [];
  for (let i = 10; i < n - 3; i++) {
    let mx = -Infinity, mn = Infinity; for (let k = i - 3; k <= i + 3; k++) mx = Math.max(mx, e[k]); for (let k = i - 10; k < i; k++) mn = Math.min(mn, e[k]);
    const t = i * h / SR;
    if (e[i] === mx && e[i] - mn >= 6 && e[i] >= topB[Math.floor(i / blk)] - 30 && (!out.length || t - out[out.length - 1].t >= 0.03)) out.push({ t, db: e[i], rise: e[i] - mn });
  }
  // R3: where two found attacks are 80-180 ms apart, the highest frame within 20 in 100 of the gap around their midpoint
  // is an attack too, if it is a local peak and 3 dB or more over the lowest level since the first attack
  const add = [];
  if (R3_ON) for (let k = 0; k + 1 < out.length; k++) {
    const g = out[k + 1].t - out[k].t; if (g < 0.08 || g > 0.18) continue;
    const ia = Math.round(out[k].t * SR / h), ib = Math.round(out[k + 1].t * SR / h), im = (ia + ib) / 2, w = 0.2 * (ib - ia);
    let bi = -1; for (let i = Math.ceil(im - w); i <= Math.floor(im + w); i++) if (bi < 0 || e[i] > e[bi]) bi = i;
    if (bi < 1 || bi >= n - 1 || e[bi] < e[bi - 1] || e[bi] < e[bi + 1]) continue;
    let lo = Infinity; for (let i = ia; i <= bi; i++) lo = Math.min(lo, e[i]);
    if (e[bi] - lo >= 3) add.push({ t: bi * h / SR, db: e[bi], rise: e[bi] - lo });
  }
  const items = R3_ON ? [...out, ...add].sort((a, b) => a.t - b.t) : out;
  return { items, t: items.map((x) => x.t), e, h };
}
function strokeAttacks(y) { return strokeAttacksInfo(y).t; }
function trebleAttacks(y) {
  const f = (x) => sosfilt(FC3_SOS, x), yb = f(f(Float64Array.from(y).reverse()).reverse());
  const h = Math.floor(0.001 * SR), n = Math.floor(yb.length / h), e = new Float64Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let j = i * h; j < (i + 1) * h; j++) s += yb[j] * yb[j]; e[i] = 10 * Math.log10(s / h + 1e-14); }
  const top = percentile(e, 99.5), out = [];
  for (let i = 40; i < n - 15; i++) {
    let mx = -Infinity, mn = Infinity; for (let k = i - 15; k <= i + 15; k++) mx = Math.max(mx, e[k]); for (let k = i - 40; k < i; k++) mn = Math.min(mn, e[k]);
    const t = i * h / SR;   // a frame is h = 22 samples (0.998 ms): i / 1000 drifted late by 0.23% (30 ms at 15 s)
    if (e[i] === mx && e[i] - mn >= 10 && e[i] >= top - 20 && (!out.length || t - out[out.length - 1] >= 0.04)) out.push(t);
  }
  return out;
}
function runBeat(e, a, b) {   // the strongest beat 6-25/s of e over [a, b) s and its strength against the 4-40/s mean
  const i0 = Math.max(0, Math.floor(a / 0.002)), i1 = Math.min(e.length, Math.floor(Math.max(b, a + 0.35) / 0.002)), L = i1 - i0;
  if (L < 32) return { rate: 0, st: 0 };
  let m = 0; for (let i = i0; i < i1; i++) m += e[i]; m /= L;
  const x = new Float64Array(L); for (let i = 0; i < L; i++) x[i] = e[i0 + i] - m;
  const N = 2048, p = rfft(x, N, 0, L, hannS(L)); let best = -1, bk = 0, ref = 0, rc = 0;
  for (let k = 0; k <= N / 2; k++) { const f = k / (N * 0.002), pw = p.re[k] * p.re[k] + p.im[k] * p.im[k]; if (f >= 4 && f <= 40) { ref += pw; rc++; } if (f >= 6 && f <= 25 && pw > best) { best = pw; bk = k; } }
  return { rate: bk / (N * 0.002), st: best / (ref / rc) };
}
const FC3_SOS = [[0.12270262522778112, -0.24540525045556225, 0.12270262522778112, 1.0, -0.2854340502424792, 0.08224603131223177], [1.0, 2.0, 1.0, 1.0, 1.44810888916173, 0.5398127758707263], [1.0, -2.0, 1.0, 1.0, -0.6193060342249346, 0.5443657482643461], [1.0, 2.0, 1.0, 1.0, 1.7467579179530632, 0.8272552974804415]];   // scipy butter(4, [4000, 10000], 'bandpass', fs 22050, sos)
function sosfilt(sos, x) {   // as scipy.signal.sosfilt (direct form II transposed, zero initial state)
  let y = Float64Array.from(x);
  for (const [b0, b1, b2, , a1, a2] of sos) {
    let z1 = 0, z2 = 0;
    for (let i = 0; i < y.length; i++) { const v = y[i], o = b0 * v + z1; z1 = b1 * v - a1 * o + z2; z2 = b2 * v - a2 * o; y[i] = o; }
  }
  return y;
}
// LONG_OPT: sosfilt(sos, sosfilt(sos, copy of x reversed) reversed) in ONE copy, the same operations in the same order
// (sosfilt copies its input, then filters the copy in place: here the copy is made once); x itself is never changed
function sosfiltInPlace(sos, y) {
  for (const [b0, b1, b2, , a1, a2] of sos) {
    let z1 = 0, z2 = 0;
    for (let i = 0; i < y.length; i++) { const v = y[i], o = b0 * v + z1; z1 = b1 * v - a1 * o + z2; z2 = b2 * v - a2 * o; y[i] = o; }
  }
  return y;
}
function filtfiltOne(sos, x) { const y = Float64Array.from(x).reverse(); sosfiltInPlace(sos, y); y.reverse(); return sosfiltInPlace(sos, y); }
export function releaseLongCaches() { levelBand = null; levelOf = null; rsOf = null; rsList = null; }   // LONG_OPT: at the end of analyze()
function c3At(yb, t, sr = SR) {   // C3, dB (proof/wrong-notes/c2/c3.py, ported as it is)
  const w6 = Math.floor(0.006 * sr), h = Math.floor(0.0015 * sr), back = Math.floor(0.04 * sr);
  const lv = (j) => { let s = 0; for (let i = j; i < j + w6; i++) s += (yb[i] || 0) ** 2; return 10 * Math.log10(s / w6 + 1e-20); };
  let best = -99;
  for (let j = Math.max(0, Math.floor((t - 0.03) * sr)); j < Math.floor((t + 0.03) * sr); j += h) {
    let mn = Infinity; for (let k = Math.max(0, j - back); k < j - w6 + 1; k += h) mn = Math.min(mn, lv(k));
    if (mn < Infinity) best = Math.max(best, lv(j) - mn);
  }
  return best;
}
function nearPicks(env, near = FC3_NEAR, needOver = true, minDet = 2) {   // moments with one detector over its bar and a second within FC3_NEAR under it (count K's candidates)
  const ev = [];
  DETECTORS.forEach(([k, d, lat], di) => {
    const e = env[k], p = percentile(e, 99) + 1e-9, x = Float64Array.from(e, (v) => v / p), N = x.length, cs = new Float64Array(N + 1);
    for (let i = 0; i < N; i++) cs[i + 1] = cs[i] + x[i];
    for (let n = 0; n < N; n++) {
      let mx = -Infinity; for (let i = Math.max(0, n - 3); i < Math.min(N, n + 3); i++) if (x[i] > mx) mx = x[i];
      if (x[n] !== mx) continue;
      const a = Math.max(0, n - 17), b = Math.min(N, n + 5), mg = x[n] - (cs[b] - cs[a]) / (b - a) - Math.fround(d);
      if (mg >= -near) ev.push([n / FPS - lat, di, mg]);
    }
  });
  ev.sort((u, v) => u[0] - v[0] || u[1] - v[1]);
  const used = new Array(ev.length).fill(false), out = [];
  for (let i = 0; i < ev.length; i++) {
    if (used[i]) continue;
    const best = new Map([[ev[i][1], [ev[i][2], i, ev[i][0]]]]);
    for (let j = i + 1; j < ev.length && ev[j][0] - ev[i][0] <= 0.03; j++) {
      if (used[j]) continue;
      const [t2, k2, m2] = ev[j]; if (!best.has(k2) || m2 > best.get(k2)[0]) best.set(k2, [m2, j, t2]);
    }
    if (best.size < minDet) continue;
    const ms = [...best.values()].map((v) => v[0]).sort((u, v) => v - u);
    if (needOver && ms[0] < 0) continue;
    for (const v of best.values()) used[v[1]] = true;
    out.push(best.has(0) ? best.get(0)[2] : median([...best.values()].map((v) => v[2])));
  }
  return out;
}
const DETECTORS = [['complex', 0.20, 0.000], ['flux', 0.12, 0.028], ['hf', 0.13, 0.012]];
function melBank(sr, nfft, nm) {
  const fsp = 200 / 3, mlog = 15, step = Math.log(6.4) / 27;
  const toMel = (f) => f >= 1000 ? mlog + Math.log(f / 1000) / step : f / fsp;
  const toHz = (m) => m >= mlog ? 1000 * Math.exp(step * (m - mlog)) : fsp * m;
  const nb = nfft / 2 + 1, top = toMel(sr / 2), mf = [];
  for (let i = 0; i < nm + 2; i++) mf.push(toHz(top * i / (nm + 1)));
  const bank = [];
  for (let i = 0; i < nm; i++) {
    const en = 2 / (mf[i + 2] - mf[i]), row = { lo: nb, w: [] }, d0 = mf[i + 1] - mf[i], d1 = mf[i + 2] - mf[i + 1];
    const ws = new Float64Array(nb);
    for (let k = 0; k < nb; k++) { const f = k * sr / nfft; const v = Math.max(0, Math.min((f - mf[i]) / d0, (mf[i + 2] - f) / d1)); ws[k] = v * en; }
    let a = 0; while (a < nb && !ws[a]) a++; let b = nb; while (b > a && !ws[b - 1]) b--;
    row.lo = a; row.w = ws.slice(a, b); bank.push(row);
  }
  return bank;
}
const CD_FLOOR = true, CDF_M1 = -15, CDF_FLAT = 0.95, CDF_COLS = 4000;
export function envelopes(y) {
  // spectral flux (librosa.onset.onset_strength: mel power in dB, first difference, mean, centred)
  const bank = melBank(SR, 2048, 128); let S = [];
  stft(y, 2048, HOP, (t, re, im) => {
    const row = new Float64Array(128);
    for (let m = 0; m < 128; m++) { const { lo, w } = bank[m]; let s = 0; for (let k = 0; k < w.length; k++) { const j = lo + k; s += w[k] * (re[j] * re[j] + im[j] * im[j]); } row[m] = 10 * Math.log10(Math.max(1e-10, s)); }
    S.push(row);
  });
  let mx = -Infinity; for (const r of S) for (const v of r) if (v > mx) mx = v;
  for (const r of S) for (let m = 0; m < 128; m++) if (r[m] < mx - 80) r[m] = mx - 80;
  const T = S.length, flux = new Float64Array(T);
  for (let j = 0; j + 1 < T && j + 9 < T; j++) { let s = 0; for (let m = 0; m < 128; m++) s += Math.max(0, S[j + 1][m] - S[j][m]); flux[j + 9] = s / 128; }
  S = null;
  // rectified complex domain (n_fft 1024)
  const nb = 513, m1 = new Float64Array(nb), m2 = new Float64Array(nb), p1 = new Float64Array(nb), p2 = new Float64Array(nb);
  const cdRaw = [];
  // CD_FLOOR (2026-12-12, the owner's upload orders item 2): on a NOISY recording the complex-domain detector reads each
  // bin above its own floor (2 x the 25th percentile of |X[k]| over every 4th frame; at most CDF_COLS frames, so a long
  // file keeps memory small), phase kept. Noisy = the floor is near the loud frames in 1-5 kHz (median over bins of
  // p25 / p95 over CDF_M1 dB) AND flat like hiss in 2-8 kHz (geometric / arithmetic mean of p25 over CDF_FLAT). Clean dev
  // is never switched on (made, real and takes: 1-5 kHz at most -13.4 dB; where that is over -20, flatness at most 0.81),
  // so it reads as before; the hiss copies are (-11.6 / -12.1, flatness 1.00).
  const nf = 1 + Math.floor(y.length / HOP), stride = Math.max(4, Math.ceil(nf / CDF_COLS)), nc = Math.ceil(nf / stride), colM = new Float32Array(nb * nc);
  { let c = 0; const col = (t, re, im) => { if (t % stride === 0 && c < nc) { for (let k = 0; k < nb; k++) colM[k * nc + c] = Math.hypot(re[k], im[k]); c++; } };
    if (LONG_OPT.ON) stftEvery(y, 1024, HOP, stride, col); else stft(y, 1024, HOP, col); }   // LONG_OPT: only the kept frames are computed
  const pct = (k, q) => percentile(colM.subarray(k * nc, (k + 1) * nc), q), p25 = Float64Array.from({ length: nb }, (_, k) => pct(k, 25));
  const r15 = [], fl = []; for (let k = 0; k < nb; k++) { const f = k * SR / 1024; if (f > 1000 && f < 5000) r15.push(20 * Math.log10((p25[k] + 1e-12) / (pct(k, 95) + 1e-12))); if (f > 2000 && f < 8000) fl.push(p25[k]); }
  const nm1 = median(r15), flat = Math.exp(fl.reduce((a, v) => a + Math.log(v + 1e-12), 0) / fl.length) / (fl.reduce((a, v) => a + v, 0) / fl.length + 1e-20);
  const floorOn = CD_FLOOR && nm1 > CDF_M1 && flat > CDF_FLAT, floor = floorOn ? Float64Array.from(p25, (v) => 2 * v) : null;
  stft(y, 1024, HOP, (t, re, im) => {
    let s = 0;
    if (floor) for (let k = 0; k < nb; k++) { const m = Math.hypot(re[k], im[k]), g = m > floor[k] ? (m - floor[k]) / m : 0; re[k] *= g; im[k] *= g; }
    for (let k = 0; k < nb; k++) {
      const mag = Math.hypot(re[k], im[k]), ph = Math.atan2(im[k], re[k]);
      if (t >= 2) {
        const a = 2 * p1[k] - p2[k], dr = re[k] - m1[k] * Math.cos(a), di = im[k] - m1[k] * Math.sin(a);
        if (mag >= m1[k]) s += Math.hypot(dr, di);
      }
      m2[k] = m1[k]; p2[k] = p1[k]; m1[k] = mag; p1[k] = ph;
    }
    cdRaw.push(s);
  });
  const med = median(cdRaw), complex = Float64Array.from(cdRaw, (v) => Math.log1p(v / (med + 1e-9)));
  // treble "click" rise (n_fft 512, > 1800 Hz, dB; 3-frame mean; rise over the min of the 7 frames up to now)
  const hf = [];
  stft(y, 512, HOP, (t, re, im) => { let s = 0; for (let k = 0; k < 257; k++) if (k * SR / 512 > 1800) s += re[k] * re[k] + im[k] * im[k]; hf.push(10 * Math.log10(s + 1e-12)); });
  const n = hf.length, R = (i) => hf[i < 0 ? -i - 1 : i >= n ? 2 * n - i - 1 : i];
  const hfs = Float64Array.from(hf, (_, i) => (R(i - 1) + R(i) + R(i + 1)) / 3);
  const Rs = (i) => hfs[i < 0 ? -i - 1 : i];
  const hfr = Float64Array.from(hfs, (v, i) => { let mn = Infinity; for (let j = i - 6; j <= i; j++) mn = Math.min(mn, Rs(j)); return Math.max(0, v - mn); });
  return { env: { complex, flux, hf: hfr }, hfs, noise: { m1: +nm1.toFixed(2), flat: +flat.toFixed(3), floor: floorOn } };
}
function peakPick(x, preMax, postMax, preAvg, postAvg, delta, wait, v1 = false, shadow = false) {
  const out = [], N = x.length, max = (a, b) => { let m = -Infinity; for (let i = a; i < b; i++) if (x[i] > m) m = x[i]; return m; };
  const mean = (a, b) => { let s = 0; for (let i = a; i < b; i++) s += x[i]; return s / (b - a); };
  const below = (a, b, h) => { let s = 0, k = 0; for (let i = a; i < b; i++) if (x[i] <= h) { s += x[i]; k++; } return s / k; };   // V1's bar
  let n = 1;
  if (x[0] >= max(0, Math.min(postMax, N)) && x[0] >= mean(0, Math.min(postAvg, N)) + delta) { out.push(0); n = wait + 1; }
  while (n < N) {
    if (x[n] !== max(Math.max(0, n - preMax), Math.min(n + postMax, N))) { n++; continue; }
    const lastP = out.length ? out[out.length - 1] : -1, since = shadow && !v1 && lastP >= 0 && n - lastP <= preAvg && n - lastP > 1;
    const bar = v1 ? below(Math.max(0, n - preAvg), Math.min(n + postAvg, N), x[n]) : since ? (() => { const s = Array.prototype.slice.call(x, lastP + 1, n).sort((u, v) => u - v), m = s.length; return m % 2 ? s[(m - 1) >> 1] : (s[m / 2 - 1] + s[m / 2]) / 2; })() : mean(Math.max(0, n - preAvg), Math.min(n + postAvg, N));
    if (!(x[n] >= bar + delta)) { n++; continue; }
    out.push(n); n += wait + 1;
  }
  return out;
}
export function peaks(e, delta, v1 = false) {
  const p = percentile(e, 99) + 1e-9;
  return peakPick(Float64Array.from(e, (v) => v / p), 3, 3, 17, 5, Math.fround(delta), 6, v1);
}
const mono = (ts, gap = 0.035) => { const o = []; for (const t of [...ts].sort((a, b) => a - b)) if (!o.length || t - o[o.length - 1] >= gap) o.push(t); return o; };
export function noteStarts(env, t0, t1, need = 2, tol = 0.03, v1 = false) {
  const lists = DETECTORS.map(([k, d, lat]) => mono(peaks(env[k], d, v1).map((i) => i / FPS - lat).filter((t) => t >= t0 && t <= t1)));
  if (!v1) LAST_LISTS = lists;
  if (!v1 && PICK_SHADOW2) LAST_SHADOW = DETECTORS.map(([k, d, lat], di) => {   // the shadow pass: only the peaks the base pass does not have
    const p = percentile(env[k], 99) + 1e-9, sh = peakPick(Float64Array.from(env[k], (v) => v / p), 3, 3, 17, 5, Math.fround(d), 6, false, true).map((i) => i / FPS - lat).filter((t) => t >= t0 && t <= t1);
    return sh.filter((t) => !lists[di].some((q) => Math.abs(q - t) < 0.010));
  });
  const all = []; lists.forEach((L, i) => L.forEach((t) => all.push([t, i])));
  all.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const used = new Array(all.length).fill(false), out = [];
  for (let a = 0; a < all.length; a++) {
    if (used[a]) continue;
    const [t] = all[a], cl = [all[a]]; used[a] = true;
    for (let b = a + 1; b < all.length; b++) {
      if (all[b][0] - t > tol) break;
      if (!used[b] && !cl.some((c) => c[1] === all[b][1])) { cl.push(all[b]); used[b] = true; }
    }
    if (new Set(cl.map((c) => c[1])).size >= need) {
      const p = cl.filter((c) => c[1] === 0).map((c) => c[0]);
      out.push([p.length ? p[0] : median(cl.map((c) => c[0])), cl.length]);
    }
  }
  out.sort((a, b) => a[0] - b[0]);
  const res = []; for (const r of out) if (!res.length || r[0] - res[res.length - 1][0] >= 0.035) res.push(r);
  return res.map((r) => r[0]);
}

// ------------------------------------------------------------------ pyin (librosa.pyin, same defaults)
function betaCdf(x) { return 1 - (1 - x) ** 19 - 19 * x * (1 - x) ** 18; }   // Beta(2, 18)
export function pyin(y, { fmin, fmax, sr, frame = 2048, hop = 512 }) {
  const h = frame >> 1, N = y.length + 2 * h, nf = 1 + Math.floor((N - frame) / hop);
  const minP = Math.floor(sr / fmax), maxP = Math.min(Math.ceil(sr / fmin), frame - 1), nT = maxP - minP + 1;
  const bps = 10, nB = Math.floor(12 * bps * Math.log2(fmax / fmin)) + 1, nS = 2 * nB;
  const thr = Float64Array.from({ length: 101 }, (_, i) => i / 100), bp = new Float64Array(100);
  for (let i = 0; i < 100; i++) bp[i] = betaCdf(thr[i + 1]) - betaCdf(thr[i]);
  const lam = 2, fr = new Float64Array(frame), nfft = 1 << Math.ceil(Math.log2(2 * frame - 1));
  const obsList = new Array(nf), vprob = new Float64Array(nf), yin = new Float64Array(nT), sh = new Float64Array(nT);
  const d = new Float64Array(maxP + 1), acf = new Float64Array(maxP + 1), pwr = LONG_OPT.ON ? new Float64Array(nfft) : null;
  for (let t = 0; t < nf; t++) {
    const a = t * hop - h;
    for (let i = 0; i < frame; i++) { const j = a + i; fr[i] = j >= 0 && j < y.length ? y[j] : 0; }
    const p = rfft(fr, nfft); const { re, im } = p;
    let q;
    if (pwr) { for (let k = 0; k < nfft; k++) pwr[k] = re[k] * re[k] + im[k] * im[k]; q = rfft(pwr, nfft); }   // LONG_OPT: one buffer for every frame
    else {
      for (let k = 0; k < nfft; k++) { re[k] = re[k] * re[k] + im[k] * im[k]; im[k] = 0; }
      // inverse FFT of the power spectrum (real and even): forward FFT of it, divided by n
      q = rfft(Float64Array.from(re), nfft);
    }
    for (let k = 0; k <= maxP; k++) acf[k] = q.re[k] / nfft;
    let cs = 0;
    d[0] = 0;
    for (let k = 1; k <= maxP; k++) { const prev = k - 1 === 0 ? 0 : cs; d[k] = 2 * (acf[0] - acf[k]) - prev; if (k - 1 === 0) cs = fr[0] * fr[0]; cs += fr[k] * fr[k]; }
    // note: librosa zeroes the first cumulative energy (d[1] = 2(acf0 - acf1)); cs above follows that
    let run = 0;
    for (let k = 1; k <= maxP; k++) { run += d[k]; if (k >= minP) yin[k - minP] = d[k] / (run / k + 1.1754943508222875e-38); }
    for (let i = 0; i < nT; i++) {
      if (i === 0 || i === nT - 1) { sh[i] = 0; continue; }
      const A = yin[i + 1] + yin[i - 1] - 2 * yin[i], B = (yin[i + 1] - yin[i - 1]) / 2;
      sh[i] = Math.abs(B) >= Math.abs(A) ? 0 : -B / A;
    }
    const tr = [];
    if (yin[0] < yin[1]) tr.push(0);
    for (let i = 1; i < nT - 1; i++) if (yin[i] < yin[i - 1] && yin[i] <= yin[i + 1]) tr.push(i);
    if (nT > 1 && yin[nT - 1] < yin[nT - 2]) tr.push(nT - 1);
    const obs = new Map(); let vsum = 0;
    if (tr.length) {
      const probs = new Float64Array(tr.length);
      for (let ti = 0; ti < 100; ti++) {
        const th = thr[ti + 1]; let nb = 0; for (const i of tr) if (yin[i] < th) nb++;
        if (!nb) continue;
        const norm = (1 - Math.exp(-lam)) / (1 - Math.exp(-lam * nb)); let pos = 0;
        tr.forEach((i, j) => { if (yin[i] < th) { probs[j] += norm * Math.exp(-lam * pos) * bp[ti]; pos++; } });
      }
      let gm = 0; tr.forEach((i, j) => { if (yin[i] < yin[tr[gm]]) gm = j; });
      let below = 0; for (let ti = 0; ti < 100; ti++) if (!(yin[tr[gm]] < thr[ti + 1])) below++;
      let s = 0; for (let ti = 0; ti < below; ti++) s += bp[ti]; probs[gm] += 0.01 * s;
      tr.forEach((i, j) => {
        if (!probs[j]) return;
        const f0 = sr / (minP + i + sh[i]);
        const bin = Math.min(nB, Math.max(0, roundEven(12 * bps * Math.log2(f0 / fmin))));
        obs.set(bin, probs[j]);
      });
      for (const [b, v] of obs) if (b < nB) vsum += v;
    }
    vprob[t] = Math.min(1, Math.max(0, vsum)); obsList[t] = obs;
  }
  // Viterbi (local triangle transitions, voiced/unvoiced switch 0.01)
  const tw = Math.round(35.92 * 12 * hop / sr) * bps + 1, hw = tw >> 1, half = (tw + 1) / 2;
  const tri = Float64Array.from({ length: hw + 1 }, (_, k) => (half - k) / half), rowLog = new Float64Array(nB);
  for (let i = 0; i < nB; i++) { let s = 0; for (let j = Math.max(0, i - hw); j <= Math.min(nB - 1, i + hw); j++) s += tri[Math.abs(j - i)]; rowLog[i] = Math.log(s); }
  const TINY = 2.2250738585072014e-308, lsw = [Math.log(0.99), Math.log(0.01)];
  const ltri = Float64Array.from(tri, (v) => Math.log(v));
  const logObs = (t, s) => { if (s >= nB) return Math.log((1 - vprob[t]) / nB + TINY); const v = obsList[t].get(s); return Math.log((v || 0) + TINY); };
  if (LONG_OPT.ON) return viterbiLong({ nf, nB, nS, hw, ltri, rowLog, lsw, logObs, fmin, bps, vprob, TINY, obsList }, { f0: null, voiced: null, vprob });
  let V = new Float64Array(nS), V2 = new Float64Array(nS); const ptr = new Uint16Array(nf * nS);
  for (let s = 0; s < nS; s++) V[s] = logObs(0, s) + Math.log(1 / nS + TINY);
  for (let t = 1; t < nf; t++) {
    for (let j = 0; j < nS; j++) {
      const vj = j >= nB ? 1 : 0, pj = j - vj * nB; let best = -Infinity, bk = 0;
      for (let vi = 0; vi < 2; vi++) {
        const sw = lsw[vi === vj ? 0 : 1];
        for (let pi = Math.max(0, pj - hw); pi <= Math.min(nB - 1, pj + hw); pi++) {
          const k = vi * nB + pi, v = V[k] + sw + ltri[Math.abs(pj - pi)] - rowLog[pi];
          if (v > best) { best = v; bk = k; }
        }
      }
      ptr[t * nS + j] = bk; V2[j] = logObs(t, j) + best;
    }
    [V, V2] = [V2, V];
  }
  let st = 0; for (let s = 1; s < nS; s++) if (V[s] > V[st]) st = s;
  const f0 = new Float64Array(nf), voiced = new Uint8Array(nf);
  for (let t = nf - 1; t >= 0; t--) {
    voiced[t] = st < nB ? 1 : 0; f0[t] = voiced[t] ? fmin * 2 ** ((st % nB) / (12 * bps)) : NaN;
    if (t) st = ptr[t * nS + st];
  }
  return { f0, voiced, vprob };
}

// LONG_OPT: pyin's Viterbi with the same numbers. (1) The back-pointers in ONE byte when the half-width allows it (hw <= 63):
// bit 7 = voiced (0) or unvoiced (1) before, bits 0-6 = the bin moved + hw; 255 = state 0 (the start value of bk, kept when
// no value beat -Infinity). Over 63 the plain two-byte table. (2) One pass over pi for both target states, each keeping
// its own best: every sum is ((V[k] + sw) + ltri) - rowLog as before (V[k] + sw made once per frame, the same double),
// and each target still sees vi = 0 before vi = 1 and pi upward, with the same strict '>' (so a tie goes the same way).
function viterbiLong({ nf, nB, nS, hw, ltri, rowLog, lsw, logObs, fmin, bps, vprob, TINY, obsList }, out) {
  const one = hw <= 63, ptr = one ? new Uint8Array(nf * nS) : new Uint16Array(nf * nS);
  let V = new Float64Array(nS), V2 = new Float64Array(nS);
  for (let s = 0; s < nS; s++) V[s] = logObs(0, s) + Math.log(1 / nS + TINY);
  const A0 = new Float64Array(nB), A1 = new Float64Array(nB), B0 = new Float64Array(nB), B1 = new Float64Array(nB), ob = new Float64Array(nB), logT = Math.log(0 + TINY);
  for (let t = 1; t < nf; t++) {
    // A: from voiced bin pi, B: from unvoiced bin pi; 0: to a voiced state, 1: to an unvoiced one (sw = lsw[vi === vj ? 0 : 1])
    for (let pi = 0; pi < nB; pi++) { A0[pi] = V[pi] + lsw[0]; A1[pi] = V[pi] + lsw[1]; B0[pi] = V[nB + pi] + lsw[1]; B1[pi] = V[nB + pi] + lsw[0]; }
    ob.fill(logT); for (const [b, v] of obsList[t]) if (b < nB) ob[b] = Math.log((v || 0) + TINY);   // logObs(t, s) for s < nB
    const unv = Math.log((1 - vprob[t]) / nB + TINY), row = t * nS;
    for (let pj = 0; pj < nB; pj++) {
      const lo = Math.max(0, pj - hw), hi = Math.min(nB - 1, pj + hw);
      let b0 = -Infinity, k0 = 0, b1 = -Infinity, k1 = 0;
      for (let pi = lo; pi <= hi; pi++) {
        const lt = ltri[Math.abs(pj - pi)], rl = rowLog[pi];
        const u = A0[pi] + lt - rl; if (u > b0) { b0 = u; k0 = pi; }
        const w = A1[pi] + lt - rl; if (w > b1) { b1 = w; k1 = pi; }
      }
      for (let pi = lo; pi <= hi; pi++) {
        const lt = ltri[Math.abs(pj - pi)], rl = rowLog[pi];
        const u = B0[pi] + lt - rl; if (u > b0) { b0 = u; k0 = nB + pi; }
        const w = B1[pi] + lt - rl; if (w > b1) { b1 = w; k1 = nB + pi; }
      }
      V2[pj] = ob[pj] + b0; V2[nB + pj] = unv + b1;
      if (one) { ptr[row + pj] = packPtr(k0, pj, nB, hw); ptr[row + nB + pj] = packPtr(k1, pj, nB, hw); }
      else { ptr[row + pj] = k0; ptr[row + nB + pj] = k1; }
    }
    [V, V2] = [V2, V];
  }
  let st = 0; for (let s = 1; s < nS; s++) if (V[s] > V[st]) st = s;
  const f0 = new Float64Array(nf), voiced = new Uint8Array(nf);
  for (let t = nf - 1; t >= 0; t--) {
    voiced[t] = st < nB ? 1 : 0; f0[t] = voiced[t] ? fmin * 2 ** ((st % nB) / (12 * bps)) : NaN;
    if (t) { const c = ptr[t * nS + st]; st = one ? unpackPtr(c, st < nB ? st : st - nB, nB, hw) : c; }
  }
  out.f0 = f0; out.voiced = voiced; return out;
}
function packPtr(k, pj, nB, hw) { const vi = k >= nB ? 1 : 0, dv = k - vi * nB - pj + hw; return dv >= 0 && dv <= 2 * hw ? (vi << 7) | dv : 255; }
function unpackPtr(c, pj, nB, hw) { return c === 255 ? 0 : (c >> 7) * nB + pj + (c & 127) - hw; }

// ------------------------------------------------------------------ 2-3. tuning, maqam, pitch vote
const hz2m = (f) => 69 + 12 * Math.log2(f / 440), m2hz = (m) => 440 * 2 ** ((m - 69) / 12);
// LONG_OPT: the first index whose time is not below x (t sorted, no NaN)
function lowerBound(t, x) { let lo = 0, hi = t.length; while (lo < hi) { const mid = (lo + hi) >>> 1; if (t[mid] < x) lo = mid + 1; else hi = mid; } return lo; }
function sortedTimes(t) {   // LONG_OPT: ascending with no NaN (!(a >= b) is true for a NaN), else the plain scan is kept
  if (t.length && Number.isNaN(t[0])) return false;
  for (let i = 1; i < t.length; i++) if (!(t[i] >= t[i - 1])) return false;
  return true;
}
function windowPitch(tr, ts, a = 0.025, b = 0.15, minc = 0.3) {
  const { t, m, c } = tr, out = [], conf = [], fast = LONG_OPT.ON && sortedTimes(t);
  ts.forEach((o, k) => {
    const nxt = k + 1 < ts.length ? ts[k + 1] : o + 1, hi = Math.max(o + a + 0.03, Math.min(nxt - 0.005, o + b));
    let s = [];
    if (fast) {   // the same indices in the same order: t[i] >= lo is i >= lowerBound(lo); t[i] <= hi holds up to the first that fails
      const lo1 = o + a; for (let i = lowerBound(t, lo1); i < t.length && t[i] <= hi; i++) if (!isNaN(m[i]) && c[i] >= minc) s.push(i);
      if (s.length < 2) { s = []; const hi2 = o + 0.08; for (let i = lowerBound(t, o); i < t.length && t[i] <= hi2; i++) if (!isNaN(m[i])) s.push(i); }
    } else {
      for (let i = 0; i < t.length; i++) if (t[i] >= o + a && t[i] <= hi && !isNaN(m[i]) && c[i] >= minc) s.push(i);
      if (s.length < 2) { s = []; for (let i = 0; i < t.length; i++) if (t[i] >= o && t[i] <= o + 0.08 && !isNaN(m[i])) s.push(i); }
    }
    if (!s.length) { out.push(NaN); conf.push(0); return; }
    const pairs = s.map((i) => [m[i], c[i] + 1e-3]).sort((x, y) => x[0] - y[0]);
    const tot = pairs.reduce((z, p) => z + p[1], 0); let cw = 0, pick = pairs[pairs.length - 1][0];
    for (const p of pairs) { cw += p[1]; if (cw >= tot / 2) { pick = p[0]; break; } }
    out.push(pick); conf.push(s.reduce((z, i) => z + c[i], 0) / s.length);
  });
  return { m: out, c: conf };
}
export const _speed = { windowPitch, sortedTimes, lowerBound, viterbiLong, packPtr, unpackPtr, stftEvery, stft, sosfilt, filtfiltOne, bandLevel, rsAttacks, LEVEL_SOS, FC3_SOS };   // LONG_OPT's parts, for tools/ci/unit/long-opt.test.mjs
// tuning offset that puts the pitches closest to the keys (transcribe.fit_offset)
export function fitOffset(m, w, km, lo = -3.5, hi = 3.5, prior = 0.02) {
  const P = [], W = []; m.forEach((x, i) => { if (!isNaN(x)) { P.push(x); W.push(w[i]); } });
  if (!P.length) return { off: 0, cost: 1 };
  const ord = P.map((_, i) => i).sort((a, b) => P[a] - P[b]), ps = ord.map((i) => P[i]), ws = ord.map((i) => W[i]);
  const ks = Float64Array.from(km).sort(), sw = ws.reduce((a, b) => a + b, 0), ng = Math.round((hi - lo) / 0.01) + 1;
  let best = Infinity, bo = 0;
  for (let g = 0; g < ng; g++) {
    const d = lo + g * 0.01; let s = 0, j = 0;
    for (let i = 0; i < ps.length; i++) {
      const x = ps[i] - d;
      while (j + 1 < ks.length && Math.abs(ks[j + 1] - x) <= Math.abs(ks[j] - x)) j++;
      const e = Math.min(Math.abs(ks[j] - x), 0.6); s += ws[i] * e * e;
    }
    const c = s / sw + prior * Math.abs(d) / 3.5;
    if (c < best) { best = c; bo = d; }
  }
  return { off: bo, cost: best };
}
export const FAMILIES = { Bayati: [0, 1.5, 3, 5, 7, 8, 10], Rast: [0, 2, 3.5, 5, 7, 9, 10.5], Hijaz: [0, 1, 4, 5, 7, 8, 10],
  Saba: [0, 1.5, 3, 4, 7, 8, 10], Nahawand: [0, 2, 3, 5, 7, 8, 11], Kurd: [0, 1, 3, 5, 7, 8, 10],
  Ajam: [0, 2, 4, 5, 7, 9, 11], Sikah: [0, 1.5, 3.5, 5.5, 7, 8.5, 10.5],
  // NAHAWAND_NAT (2026-12-10): Nahawand with its falling (natural) 7th, as most Arabic and Gulf songs play it. Exactly the
  // notes of Kurd on its 5th and Ajam on its 3rd, so it only adds a NAME to a tie and never moves a key (adding the 7th to
  // Nahawand itself moved the upload chart's key: 196 -> 3 right). Shown as Nahawand (FAM_LABEL).
  NahawandNat: [0, 2, 3, 5, 7, 8, 10] };
export const FAM_LABEL = (f) => (f === 'NahawandNat' ? 'Nahawand' : f);
export const SOLFA = ['do', 'doS', 're', 'miB', 'mi', 'fa', 'faS', 'sol', 'laB', 'la', 'si', 'siN'];
// HIGH_F5 (2026-12-12, the owner's upload orders item 6): js/notes.js has a key for every quarter tone up to the high فا
// (midi 77; HIGH_F5_KEYS, not in PREF; SOFT_NAME's key search stops at HI), but the NAMES the reading votes on stop at HI: with the vote's candidates up to 77
// (tried: HI_NAME) the template and sieve gave 17 dev recordings octave- and twelfth-up names (Hijaz on do: every doS ->
// doSH), made 96.7 -> 96.6. A note is named above لا only when its own pitch witnesses say so: not built yet (ledger).
const LO = 36, HI = 69;
function scaleKeys(pcs) {
  const k = [];
  for (const pc of pcs) for (let o = 1; o <= 6; o++) { const m = 12 * (o + 1) + pc; if (m >= LO && m <= HI) k.push([`p${pc}_${o}`.replace('.', 'h'), m]); }
  return k;
}
function spectrum(y, a, d, sr, N) {
  const i = Math.trunc(a * sr), n = Math.max(64, Math.trunc(d * sr)), lo = Math.max(0, i), hi = Math.min(y.length, i + n);
  const seg = new Float64Array(n); for (let j = lo; j < hi; j++) seg[j - lo] = y[j];
  const p = rfft(seg, N, 0, n, hannS(n)), out = new Float64Array(N / 2 + 1);
  for (let k = 0; k <= N / 2; k++) out[k] = Math.hypot(p.re[k], p.im[k]);
  return out;
}
// How strong each stroke was (2026-12-01, "5b", chosen by the second builder on exact truth: the twins' own voices, test
// half 99% within 3 dB; tools/lab/proof/level_measure.py): the note's OWN partials (each harmonic up to 4 kHz, +-30 cents),
// 5-60 ms after the pick, against the clip's median note; since build .19 for every note (fix (g), below).
// js/library.js buildPass turns a level into the gain.
// the sound of a note's own partials 5-60 ms after its pick, dB (strokeLevels' reading)
function levelAfter(y, t, f0) {
  const P = (t, a, b, f0) => {
    const n = Math.max(64, Math.trunc((b - a) * SR)), N = 1 << Math.ceil(Math.log2(Math.max(n, 4096))), df = SR / N, s = spectrum(y, t + a, b - a, SR, N);
    let p = 0;
    for (let k = 1; k * f0 <= 4000; k++) {
      const f = k * f0, lo = Math.ceil(f * 2 ** (-30 / 1200) / df), hi = Math.floor(f * 2 ** (30 / 1200) / df);
      if (hi < lo) p += s[Math.round(f / df)] ** 2; else for (let j = lo; j <= hi; j++) p += s[j] ** 2;
    }
    return p / n;
  };
  return 10 * Math.log10(P(t, 0.005, 0.060, f0) + 1e-20);
}
function strokeLevels(y, ts, f0s) {
  const after = ts.map((t, i) => levelAfter(y, t, f0s[i]));
  const mid = median(after);
  // held between 12 dB under the middle (a wrongly named note is read on a comb not its own and could come out almost
  // silent) and 8 dB over it (the 99th percentile of the players' true levels on the twins, 7.07 dB, rounded up; lead,
  // 2026-12-01: the bound comes from the truth, not from the score).
  // Since build .19 (fix (g), the critic's): every note gets this reading. Before, a note whose own partials did not
  // rise 3 dB over the 20 ms before (a light re-strike under a ringing note) got none and played at the clip's middle,
  // as loud as a main note; on the twins' choosing half such notes truly sit 5.8 dB under the middle (10th-90th
  // -9.6..-0.3) and this reading is within 3 dB of their truth for 84%.
  return after.map((a) => Math.round(10 * Math.max(-12, Math.min(8, a - mid))) / 10);
}
// harmonic template on the new energy after each pick (transcribe.template_scores)
function templateScores(y, ts, km, off, beta = 0.6, H = 8, dmax = 0.15, fmax = 4000) {
  const N = 1 << 14, df = SR / N, nb = N / 2 + 1, f = km.map((m) => m2hz(m + off));
  const band = (L, fr, tol = 0.015) => { const lo = Math.min(Math.max(Math.trunc(fr * (1 - tol) / df), 0), nb - 1), hi = Math.min(Math.max(Math.trunc(fr * (1 + tol) / df) + 1, 1), nb); let m = -Infinity; for (let i = lo; i < hi; i++) if (L[i] > m) m = L[i]; return hi > lo ? m : 0; };
  return ts.map((o, k) => {
    const nxt = k + 1 < ts.length ? ts[k + 1] : o + 0.5, d = Math.min(dmax, Math.max(0.045, nxt - o - 0.012));
    const A = spectrum(y, o + 0.008, d, SR, N), B = spectrum(y, o - 0.008 - d, d, SR, N);
    // since build .18 (N2): the NEW sound = all of "before" taken off (it was 30%), measured against the floor of the
    // sound after the pick (the median of "after", 60 Hz to fmax)
    const D1 = new Float64Array(nb), selA = [];
    for (let i = 0; i < nb; i++) { D1[i] = Math.max(A[i] - B[i], 0); const fr = i * df; if (fr > 60 && fr < fmax) selA.push(A[i]); }
    const mdA = median(selA) + 1e-9, L1 = Float64Array.from(D1, (v) => Math.log1p(v / mdA));
    const score = (LL) => f.map((fj) => {
      let sp = 0, np = 0, sn = 0, nn = 0;
      for (let h = 1; h <= H; h++) { if (h * fj < fmax) { sp += band(LL, h * fj); np++; } if (h > 1 && (h - 0.5) * fj < fmax) { sn += band(LL, (h - 0.5) * fj); nn++; } }
      return sp / np - beta * (nn ? sn / nn : 0);
    });
    return score(L1);
  });
}

// ------------------------------------------------------------------ 4. Three Witnesses (name_v8.py, song mode)
const WSR = 32000, WN = 8192, WD = 16;
const cents = (a, b) => 1200 * Math.log2(a / b);
const PAD = 0.5;
class WAudio {
  // x: the recording at 32 kHz; like name_v8.py it is read with 0.5 s of silence before it (time t = sample (t + PAD) * SR)
  constructor(x, off) { this.x = new Float32Array(x.length + PAD * WSR); this.x.set(x, PAD * WSR); this.off = off; this.F = new Map(); this.memo = { py: new Map(), pk: new Map() }; }
  // CQT level (24 bins an octave from midi 36, filter_scale 0.5, as librosa.cqt in verify_version.py), computed
  // directly at the frames needed, on a grid moved by the player's tuning (the Mac measures a tuned copy)
  filt(b) {
    let q = this.F.get(b); if (q) return q;
    const f = m2hz(36 + this.off) * 2 ** (b / 24), alpha = (2 ** (2 / 24) - 1) / (2 ** (2 / 24) + 1), L = Math.max(2, Math.round(0.5 / alpha * WSR / f));
    const re = new Float64Array(L), im = new Float64Array(L); let ws = 0;
    for (let i = 0; i < L; i++) { const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / L), ph = 2 * Math.PI * f * (i - L / 2) / WSR; ws += w; re[i] = w * Math.cos(ph); im[i] = -w * Math.sin(ph); }
    for (let i = 0; i < L; i++) { re[i] /= ws; im[i] /= ws; }
    q = { L, re, im }; this.F.set(b, q); return q;
  }
  cq(b, tc) {
    const { L, re, im } = this.filt(b), c = Math.round((tc + PAD) * WSR) - (L >> 1), x = this.x;
    let a = 0, z = 0; const i0 = Math.max(0, -c), i1 = Math.min(L, x.length - c);
    for (let i = i0; i < i1; i++) { const v = x[c + i]; a += v * re[i]; z += v * im[i]; }
    return 20 * Math.log10(Math.hypot(a, z) + 1e-6);
  }
  level(m, lo, hi) {
    const b = roundEven((m - this.off - 36) * 2), rows = [b - 1, b, b + 1].filter((k) => k >= 0 && k < 108);
    const hop = 128 / WSR; let s = 0, n = 0;
    for (let i = Math.ceil(lo / hop - 1e-9); i * hop < hi; i++) { let mx = -Infinity; for (const r of rows) mx = Math.max(mx, this.cq(r, i * hop)); s += mx; n++; }
    return rows.length && n ? s / n : -120;
  }
  rise(F, t, g) { const m = hz2m(F); return this.level(m, t + 0.02, t + Math.max(0.03, Math.min(0.10, g))) - this.level(m, t - 0.08, t - 0.01); }
  // READ_MEMO: the same (t, g) gives the same result (pure in this.x, t, g); callers only read it
  peaks(t, g) { if (!READ_MEMO.ON) return this.peaks0(t, g); const k = t + ',' + g; let v = this.memo.pk.get(k); if (!v) { v = this.peaks0(t, g); this.memo.pk.set(k, v); } return v; }
  pyinF0(t, g) { if (!READ_MEMO.ON) return this.pyinF00(t, g); const k = t + ',' + g; let v = this.memo.py.get(k); if (v === undefined) { v = this.pyinF00(t, g); this.memo.py.set(k, v); } return v; }
  peaks0(t, g) {
    const x = this.x, L = Math.trunc(Math.min(Math.max(g - 0.025, 0.02), 0.08) * WSR), w = hannS(L);
    const a = Math.trunc((t + PAD + 0.015) * WSR), p = Math.trunc((t + PAD - 0.005) * WSR) - L;
    if (p < 0 || a + WD + L > x.length) return [[], []];
    const spec = (s) => { const q = rfft(x, WN, s, L, w); return [Float64Array.from(q.re.subarray(0, WN / 2 + 1)), Float64Array.from(q.im.subarray(0, WN / 2 + 1))]; };
    const [r1, i1] = spec(a), [r2, i2] = spec(a + WD), [rp, ip] = spec(p);
    const M = Float64Array.from(r1, (v, k) => Math.hypot(v, i1[k])); let mx = 0; for (const v of M) mx = Math.max(mx, v);
    const fs = [], ws = [], floor = mx * 10 ** (-45 / 20);
    for (let k = Math.trunc(70 * WN / WSR); k < Math.trunc(5000 * WN / WSR); k++) {
      if (!(M[k] > M[k - 1] && M[k] >= M[k + 1] && M[k] > floor)) continue;
      const Mp = Math.hypot(rp[k], ip[k]), nw = M[k] ** 2 - Mp ** 2;
      if (!(nw > 0.3 * M[k] ** 2)) continue;
      const ang = Math.atan2(i2[k] * r1[k] - r2[k] * i1[k], r2[k] * r1[k] + i2[k] * i1[k]);
      let dev = ang - 2 * Math.PI * k * WD / WN; dev = ((dev + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
      fs.push((k / WN + dev / (2 * Math.PI * WD)) * WSR); ws.push(nw ** 0.25);
    }
    return [fs, ws];
  }
  pyinF00(t, g) {
    const a = Math.trunc((t + PAD + 0.03) * WSR), b = Math.trunc((t + PAD + Math.max(0.045, Math.min(g - 0.01, 0.12))) * WSR);
    const seg = this.x.subarray(Math.max(0, a - 1024), Math.max(0, b + 1024));
    if (seg.length < 2048) return NaN;
    let { f0 } = pyin(seg, { fmin: 70, fmax: 1000, sr: WSR, frame: 2048, hop: 128 });
    if (f0.length > 16) f0 = f0.subarray(8, f0.length - 8);
    const ok = [...f0].filter(Number.isFinite); return ok.length ? median(ok) : NaN;
  }
}
function f0Near([f, w], F, tol) {
  const v = [], ww = [];
  f.forEach((x, i) => { const k = Math.max(1, roundEven(x / F)); if (Math.abs(cents(x, k * F)) < tol && k <= 12) { v.push(x / k); ww.push(w[i]); } });
  if (v.length < 2) return NaN;
  const o = v.map((_, i) => i).sort((a, b) => v[a] - v[b]), tot = ww.reduce((a, b) => a + b, 0); let c = 0;
  for (const i of o) { c += ww[i]; if (c >= tot / 2) return v[i]; }
  return v[o[o.length - 1]];
}
function sieve(f, w, F) {
  const s = w.reduce((a, b) => a + b, 0), wn = w.map((x) => x / s);
  const match = (shift) => { let z = 0; f.forEach((x, i) => { let c = Infinity; for (let k = 1; k <= 12; k++) { const mm = k - shift; if (mm * F < 5200) c = Math.min(c, Math.abs(cents(x, mm * F))); } z += wn[i] * Math.exp(-((c / 15) ** 2)); }); return z; };
  let empty = 0;
  for (let k = 1; k <= 6; k++) if (k * F >= 70 && k * F <= 5000 && !f.some((x, i) => Math.abs(cents(x, k * F)) < 30 && wn[i] > 0.03)) empty++;
  return match(0) - match(0.5) - 0.05 * empty;
}
// notes: [{t, g, key, midi, cand: [{key, midi}]}] -> per note {sieve, pyin, rise}
// WIT_LOO (outside review, speed chat round 3; analyst lab 2026-12-18): witnesses()' two leave-one-out tunings per note
// computed from per-key sorted lists (only the note's own key changes when it is left out; o is recomputed over every
// key as tune() does) instead of a full scan of every note per note: O(N^2 K) -> about O(N K + sum of key counts^2).
// Lab: identical results (same_reading) on 3 real recordings; no measurable time gain at 37-68 s (the per-note spectra
// and pYIN dominate); it only matters on long uploads (about 1500+ notes).
// ON since 2026-12-19 (build 915): checked again by the 915 release with tools/lab/exam/same_reading.mjs (3 recordings, each
// in its own process: the same reading).
export const WIT_LOO = { ON: true };
// the median of sorted s with one value equal to x left out (s holds x), exactly as median() of the remaining values
function medianWithout(s, x) {
  let lo = 0, hi = s.length; while (lo < hi) { const m = (lo + hi) >> 1; if (s[m] < x) lo = m + 1; else hi = m; }
  const n = s.length - 1; if (!n) return NaN;
  const at = (q) => s[q < lo ? q : q + 1];
  return n % 2 ? at(n >> 1) : (at(n / 2 - 1) + at(n / 2)) / 2;
}
function witnesses(A, notes, onStep) {
  const hzK = (m) => m2hz(m + A.off);
  const PK = notes.map((n) => A.peaks(n.t, n.g)), PY = notes.map((n, i) => { onStep && onStep(i / notes.length / 2); return A.pyinF0(n.t, n.g); });
  const F1 = notes.map((n, j) => f0Near(PK[j], hzK(n.midi), 80));
  const midiOf = {}; notes.forEach((n) => { midiOf[n.key] = n.midi; n.cand.forEach((c) => { midiOf[c.key] = c.midi; }); });
  const tune = (skip, est, keys) => {
    const out = {};
    for (const k of keys) { const v = []; notes.forEach((n, j) => { if (n.key === k && j !== skip && Number.isFinite(est[j])) v.push(est[j]); }); out[k] = v.length ? median(v) : NaN; }
    const off = keys.filter((k) => Number.isFinite(out[k])).map((k) => cents(out[k], hzK(midiOf[k]))), o = off.length ? median(off) : 0;
    const r = {}; for (const k of keys) r[k] = Number.isFinite(out[k]) ? out[k] : hzK(midiOf[k]) * 2 ** (o / 1200); return r;
  };
  const allKeys = [...new Set(notes.map((n) => n.key))], F2M = READ_MEMO.ON ? notes.map(() => new Map()) : null;
  if (WIT_LOO.ON && F2M) {
    const byKey = new Map(); notes.forEach((m, j) => { let a = byKey.get(m.key); if (!a) byKey.set(m.key, a = []); a.push(j); });
    const S1 = new Map(), M1 = new Map();
    for (const [k, js] of byKey) { const v = js.map((j) => F1[j]).filter(Number.isFinite); S1.set(k, Float64Array.from(v).sort()); M1.set(k, v.length ? median(v) : NaN); }
    const finish = (out, keys) => {   // tune()'s last two lines
      const off = keys.filter((k) => Number.isFinite(out[k])).map((k) => cents(out[k], hzK(midiOf[k]))), o = off.length ? median(off) : 0;
      const r = {}; for (const k of keys) r[k] = Number.isFinite(out[k]) ? out[k] : hzK(midiOf[k]) * 2 ** (o / 1200); return r;
    };
    const f2 = (j, F) => { let v = F2M[j].get(F); if (v === undefined) { v = f0Near(PK[j], F, 40); F2M[j].set(F, v); } return v; };
    const M2 = new Map();
    const m2Of = (k, F, skip) => { const v = []; for (const j of byKey.get(k)) if (j !== skip) { const x = f2(j, F); if (Number.isFinite(x)) v.push(x); } return v.length ? median(v) : NaN; };
    return notes.map((n, i) => {
      onStep && onStep(0.5 + i / notes.length / 2);
      const cand = n.cand.map((c) => c.key), allk = [...new Set([...allKeys, ...cand])].sort((a, b) => midiOf[a] - midiOf[b] || (a < b ? -1 : 1));
      const out1 = {}; for (const k of allk) out1[k] = byKey.has(k) ? (k === n.key && Number.isFinite(F1[i]) ? medianWithout(S1.get(k), F1[i]) : M1.get(k)) : NaN;
      const T1 = finish(out1, allk), out2 = {};
      for (const k of allk) {
        if (!byKey.has(k)) { out2[k] = NaN; continue; }
        if (k === n.key) { out2[k] = m2Of(k, T1[k], i); continue; }
        const ck = k + '|' + T1[k]; let v = M2.get(ck); if (v === undefined) { v = m2Of(k, T1[k], -1); M2.set(ck, v); } out2[k] = v;   // untouched by the skip
      }
      const T = finish(out2, allk), [f, w] = PK[i];
      let sv = null, best = -Infinity;
      if (f.length >= 2) for (const k of cand) { const s = sieve(f, w, T[k]); if (s > best) { best = s; sv = k; } }
      let py = null;
      if (Number.isFinite(PY[i])) { let bd = Infinity; for (const k of cand) { const d = Math.abs(cents(PY[i], T[k])); if (d < bd) { bd = d; py = k; } } }
      return { sieve: sv, pyin: py, rise: sv ? A.rise(T[sv], n.t, n.g) : null };
    });
  }
  return notes.map((n, i) => {
    onStep && onStep(0.5 + i / notes.length / 2);
    const cand = n.cand.map((c) => c.key), allk = [...new Set([...allKeys, ...cand])].sort((a, b) => midiOf[a] - midiOf[b] || (a < b ? -1 : 1));
    // READ_MEMO: f0Near is pure in (PK[j], F, 40), and T1[key] takes only a few values over all i: each is computed once
    const T1 = tune(i, F1, allk), F2 = notes.map((m, j) => {
      if (j === i) return NaN;
      if (!F2M) return f0Near(PK[j], T1[m.key], 40);
      const F = T1[m.key]; let v = F2M[j].get(F); if (v === undefined) { v = f0Near(PK[j], F, 40); F2M[j].set(F, v); } return v;
    });
    const T = tune(i, F2, allk), [f, w] = PK[i];
    let sv = null, best = -Infinity;
    if (f.length >= 2) for (const k of cand) { const s = sieve(f, w, T[k]); if (s > best) { best = s; sv = k; } }
    let py = null;
    if (Number.isFinite(PY[i])) { let bd = Infinity; for (const k of cand) { const d = Math.abs(cents(PY[i], T[k])); if (d < bd) { bd = d; py = k; } } }
    return { sieve: sv, pyin: py, rise: sv ? A.rise(T[sv], n.t, n.g) : null };
  });
}


// ------------------------------------------------------------------ CREPE tiny (fourth pitch voter, as on the Mac)
// The weights (media/crepe-tiny.bin, tools/lab/export_crepe_tiny.py from torchcrepe, MIT) run here as plain loops.
// Same as torchcrepe: 1024 samples at 16 kHz, mean 0 / std 1, six conv layers (relu, batch norm, max pool 2), sigmoid.
const CIN = [1, 128, 16, 16, 16, 32], COUT = [128, 16, 16, 16, 32, 64], CK = [512, 64, 64, 64, 64, 64];
const CBINS = Float64Array.from({ length: 360 }, (_, i) => 69 + 12 * Math.log2(10 * 2 ** ((1997.3794084376191 + 20 * i) / 1200) / 440));
// CREPE_F16 (2026-12-11, a review: install size): media/crepe-tiny.bin holds the weights as float16 (974 KB, was 1.9 MB
// in float32). Measured on 2000 frames of his take: 1998 within 1 cent, confident frames at most 1.5 cents apart,
// confidence within 0.001. crepeWeights() takes either file (an old float32 copy still loads) and gives float32.
const CREPE_N = 487096;   /* floats in the model */
export function crepeWeights(buf) {
  const b = buf instanceof ArrayBuffer ? buf : buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  if (b.byteLength === CREPE_N * 4) return new Float32Array(b);
  if (b.byteLength !== CREPE_N * 2) throw new Error('CREPE weights: wrong size');
  const h = new Uint16Array(b), w = new Float32Array(h.length);
  for (let i = 0; i < h.length; i++) { const x = h[i], s = x & 0x8000 ? -1 : 1, e = (x >> 10) & 0x1f, m = x & 0x3ff;
    w[i] = e === 0 ? s * m * 2 ** -24 : e === 31 ? (m ? NaN : s * Infinity) : s * (1 + m / 1024) * 2 ** (e - 15); }
  return w;
}
export function crepeModel(w) {
  let o = 0; const take = (n) => { const a = w.subarray(o, o + n); o += n; return a; };
  const L = CIN.map((ci, i) => { const co = COUT[i], k = CK[i]; return { ci, co, k, W: take(co * ci * k), b: take(co), g: take(co), be: take(co), mu: take(co), v: take(co) }; });
  const CW = take(360 * 256), CB = take(360);
  if (o !== w.length) throw new Error('CREPE weights: wrong size');
  return { L, CW, CB };
}
function crepeFrame(M, fr) {
  let x = [fr], len = 1024;
  M.L.forEach((l, li) => {
    const pl = li ? 31 : 254, pr = li ? 32 : 254, st = li ? 1 : 4, P = len + pl + pr, out = Math.floor((P - l.k) / st) + 1;
    const room = SAME_FAST.ON ? M.room || (M.room = convRoom(M.L)) : null; if (room) room.load(x, P, pl);
    const xp = room ? null : x.map((c) => { const a = new Float32Array(P); a.set(c, pl); return a; }), y = [];
    for (let co = 0; co < l.co; co++) {
      const r = room ? room.r : new Float32Array(out); r.fill(l.b[co]);
      if (room) for (let ci = 0; ci < l.ci; ci++) room.add(li, (co * l.ci + ci) * l.k, l.k & ~3, ci, P, st, out);
      else for (let ci = 0; ci < l.ci; ci++) {
        const wo = (co * l.ci + ci) * l.k, W = l.W, a = xp[ci];
        const k4 = l.k & ~3;
        for (let t = 0; t < out; t++) {
          let s0 = 0, s1 = 0, s2 = 0, s3 = 0; const b0 = t * st;
          for (let j = 0; j < k4; j += 4) { const wj = wo + j, aj = b0 + j; s0 += W[wj] * a[aj]; s1 += W[wj + 1] * a[aj + 1]; s2 += W[wj + 2] * a[aj + 2]; s3 += W[wj + 3] * a[aj + 3]; }
          r[t] += (s0 + s1) + (s2 + s3);
        }
      }
      const sc = l.g[co] / Math.sqrt(l.v[co] + 0.0010000000474974513), h = Math.floor(out / 2), pooled = new Float32Array(h);
      for (let t = 0; t < out; t++) r[t] = (Math.max(0, r[t]) - l.mu[co]) * sc + l.be[co];
      for (let t = 0; t < h; t++) pooled[t] = Math.max(r[2 * t], r[2 * t + 1]);
      y.push(pooled);
    }
    x = y; len = y[0].length;
  });
  const feat = new Float32Array(256); for (let c = 0; c < 64; c++) for (let h = 0; h < 4; h++) feat[h * 64 + c] = x[c][h];
  const act = new Float64Array(360); let am = 0;
  for (let i = 0; i < 360; i++) { let z = M.CB[i]; const o = i * 256; for (let j = 0; j < 256; j++) z += M.CW[o + j] * feat[j]; act[i] = 1 / (1 + Math.exp(-z)); if (act[i] > act[am]) am = i; }
  let ws = 0, wm = 0; for (let i = Math.max(0, am - 4); i < Math.min(360, am + 5); i++) { ws += act[i]; wm += act[i] * CBINS[i]; }
  return [wm / Math.max(1e-9, ws), act[am]];
}
// frame k of 10 ms, centred at k * 0.01 s (torchcrepe.preprocess with pad=True)
export function crepeAt(M, y16, k, cache) {
  if (cache.has(k)) return cache.get(k);
  const fr = new Float32Array(1024), a = k * 160 - 512; let mu = 0;
  for (let i = 0; i < 1024; i++) { const j = a + i; fr[i] = j >= 0 && j < y16.length ? y16[j] : 0; mu += fr[i]; }
  mu /= 1024; let v = 0; for (let i = 0; i < 1024; i++) { fr[i] -= mu; v += fr[i] * fr[i]; }
  const sd = Math.max(1e-10, Math.sqrt(v / 1023)); for (let i = 0; i < 1024; i++) fr[i] /= sd;
  const r = crepeFrame(M, fr); cache.set(k, r); return r;
}
// transcribe.window_pitch on the CREPE track, computing only the frames it needs
// CREPE_FEW (2026-12-11, a review of main: reading took 108 s for 59 s of audio, 54% of it in crepeFrame): at most
// CREPE_MAX frames of a note's window (evenly spread, its first and last kept), not every 10 ms
export const CREPE_FEW = true, CREPE_MAX = 3;
const fewOf = (r) => { if (!CREPE_FEW || r.length <= CREPE_MAX) return r; const o = []; for (let i = 0; i < CREPE_MAX; i++) o.push(r[Math.round(i * (r.length - 1) / (CREPE_MAX - 1))]); return [...new Set(o)]; };
function crepeWindow(M, y16, cache, o, nxt, a = 0.025, b = 0.15, minc = 0.3) {
  const hi = Math.max(o + a + 0.03, Math.min(nxt - 0.005, o + b)), nf = Math.floor(y16.length / 160) + 1;
  const frames = (lo, up) => { const r = []; for (let k = Math.max(0, Math.ceil(lo / 0.01 - 1e-9)); k < nf && k * 0.01 <= up + 1e-9; k++) r.push(k); return fewOf(r); };
  let s = frames(o + a, hi).map((k) => crepeAt(M, y16, k, cache)).filter((r) => r[1] >= minc);
  if (s.length < 2) s = frames(o, o + 0.08).map((k) => crepeAt(M, y16, k, cache));
  if (!s.length) return NaN;
  const pairs = s.map((r) => [r[0], r[1] + 1e-3]).sort((x, y) => x[0] - y[0]), tot = pairs.reduce((z, p) => z + p[1], 0); let cw = 0;
  for (const p of pairs) { cw += p[1]; if (cw >= tot / 2) return p[0]; }
  return pairs[pairs.length - 1][0];
}

// ------------------------------------------------------------------ the whole thing
// y: mono Float32Array at 22050 Hz; y32 and y44: the same at 32000 and 44100 Hz; appKeys: js/notes.js NOTES;
// progress(fraction, words). The maqam step reads pitch at 44.1 kHz with fmin 65, as import_pilot.py does on a phone
// recording (measured 2026-11-29: at 22.05 kHz / fmin 60 one of the three test recordings tied with a quarter-tone
// neighbour and lost).
// HOME_SOUND (2026-12-18, overnight queue A2b; the hard-songs card: 6 of 11 whole songs had the right notes and the wrong
// home, e.g. محتار ادور انا "Ajam on fa" for Kurd on la, the same notes): the home note heard in the SOUND, not taken from
// the written names. Each stretch from one pick to the next is given the pitch class pyin hears at its start (mean pyin
// confidence CONF or more, within 0.3 of a half step, after the tuning offset) and weighted by how long it lasts (at most 2 s). Votes: how long each pitch class is held in the whole piece
// (share), the stretches followed by a real pause (END_GAP s or END_TIMES the usual gap; weighted by the pause, at most 2 s),
// and the last stretch that still sounds (LAST). The home is the best total when it leads by MARGIN. Then, among the
// readings with the same notes (the exact tie group), the one whose tonic is that home is named. Only the maqam's name
// changes, never a note or the tuning. OFF until the hard card and the open exam's maqam part say better.
export const HOME_SOUND = { ON: false, END_GAP: 0.45, END_TIMES: 2.2, LAST: 2, MARGIN: 0.15, CONF: 0, QUIET: false, QUIET_DB: 20, QUIET_S: 0.25 };   // CONF: windowPitch's mean pyin confidence is low on most real notes; 0.5 left only 6 of 97 (محتار 4)
// QUIET (2026-12-18): phrase ends are where the SOUND goes quiet (the whole band's level, 20 ms frames, QUIET_DB under the
// file's loud level, 95th percentile, for QUIET_S s or more), not where the picks leave a gap; the stretch sounding when the
// quiet starts votes by the quiet's length (at most 2 s). Used when the file has 2 quiets or more, else the pick gaps.
// No voice-removed sound exists in this path: with singing, the voice can fill a quiet (said plainly, not solved).
// Tried 2026-12-18 with HOME_SOUND on: hard card key 3 -> 2 of 11 (the teacher's انتحل heard home on mi), so QUIET is false.
export function quietStarts(y, sr = SR) {
  const h = Math.round(0.02 * sr), n = Math.floor(y.length / h), L = new Float64Array(n);
  for (let i = 0; i < n; i++) { let e = 0; for (let j = i * h; j < (i + 1) * h; j++) e += y[j] * y[j]; L[i] = 10 * Math.log10(e / h + 1e-12); }
  const loud = percentile(L, 95), out = [];
  for (let i = 0; i < n;) {
    if (L[i] < loud - HOME_SOUND.QUIET_DB) { let j = i; while (j < n && L[j] < loud - HOME_SOUND.QUIET_DB) j++; if ((j - i) * 0.02 >= HOME_SOUND.QUIET_S) out.push([i * 0.02, (j - i) * 0.02]); i = j; } else i++;
  }
  return out;
}
export function homeFromSound(tr, ts, off, quiets = null) {
  if (!tr || !tr.t || ts.length < 8) return null;
  // each stretch's pitch from the sound at its start (windowPitch: 25-150 ms after the pick, pyin); the tail of a long
  // note is not used: pyin slips to a fifth or an octave below as a note dies away (measured on محتار: do read as fa)
  const w = windowPitch(tr, ts), last = tr.t[tr.t.length - 1];
  const pcOf = (m) => { if (isNaN(m)) return -1; const x = m - off, r = Math.round(x); return Math.abs(x - r) > 0.3 ? -1 : ((r % 12) + 12) % 12; };
  const held = new Array(12).fill(0), ends = new Array(12).fill(0), seg = ts.map((t, k) => (w.c[k] >= HOME_SOUND.CONF ? pcOf(w.m[k]) : -1));
  const gaps = ts.slice(1).map((t, k) => t - ts[k]), usualGap = [...gaps].sort((a, b) => a - b)[gaps.length >> 1] || 0.3;
  const useQuiet = HOME_SOUND.QUIET && quiets && quiets.length >= 2;
  ts.forEach((a, k) => {
    if (seg[k] < 0) return; const g = k + 1 < ts.length ? ts[k + 1] - a : Math.min(2, last - a);
    held[seg[k]] += Math.min(g, 2);
    if (!useQuiet && k + 1 < ts.length && (g >= HOME_SOUND.END_GAP || g >= HOME_SOUND.END_TIMES * usualGap)) ends[seg[k]] += Math.min(g, 2);
  });
  if (useQuiet) for (const [q, d] of quiets) {   // the last pick before the quiet starts (within 3 s), with a pitch
    let k = -1; for (let i = 0; i < ts.length && ts[i] < q; i++) k = i;
    while (k >= 0 && seg[k] < 0) k--;
    if (k >= 0 && q - ts[k] <= 3) ends[seg[k]] += Math.min(d, 2);
  }
  for (let k = ts.length - 1; k >= 0; k--) if (seg[k] >= 0) { ends[seg[k]] += HOME_SOUND.LAST; break; }
  const sh = held.reduce((a, b) => a + b, 0) || 1, se = ends.reduce((a, b) => a + b, 0) || 1;
  const score = held.map((v, p) => v / sh + ends[p] / se), order = score.map((v, p) => [v, p]).sort((a, b) => b[0] - a[0]);
  return { home: order[0][1], margin: +(order[0][0] - order[1][0]).toFixed(3), score: score.map((v) => +v.toFixed(3)), quiets: useQuiet ? quiets.length : 0 };
}
export const NEAR_KEY = true, NEAR_TOL = 0.05;   // a key that wins by a hair does not move the oud (readTuning)
export const MAQAM_UNSURE = true, MAQAM_ALT_SHARE = 0.6;   // the label names a second maqam when not sure (readTuning)
export const OPEN_TONIC = true, END_TONIC = true, IN_TUNE_FIRST = true, K0_TOL = 0.15, K1_MIN = 10;   // a tie of same-note maqams goes to the one the piece opens on (readTuning)
let VOTE_SIEVE = true; export const setVoteSieve = (v) => { VOTE_SIEVE = v; };
// The usual tonics of each maqam (pitch class of the tonic), from the app's own maqam exercises and songs. Sikah: its
// tonic, مي half-flat, sits between 3 and 4.
export const USUAL_TONICS = { Bayati: [2, 7, 9], Rast: [0, 7, 5], Hijaz: [2, 7, 9, 0], Saba: [2, 7, 9], Nahawand: [0, 7, 2, 9],
  Kurd: [2, 7, 9], Ajam: [0, 5, 10, 7], Sikah: [3, 4], NahawandNat: [0, 7, 2, 9] };
// Maqam and tuning, the usual-key reading (gate, 2026-11-30): the whole half steps of a tuning cannot be heard (one
// maqam on tonic T at offset d and on T-1 at d+1 are the same sounds; reading them from the open strings was measured
// and failed), so they are CHOSEN: every recording is written in the usual key of its maqam, as if the oud were tuned
// down (or a little up) by what is left. That is how every approved song of the app was made ("tuning offset -2.28
// removed": حب إيه is Bayati on ري whatever the video's pitch), what the owner heard in video 2 (سي دو لا صول ري), and
// the same for a recording and its re-tuned copies. An oud is tuned down, never up (gate, 2026-11-30): only readings
// that lower the oud are ever chosen.
// pm = pyin of the 44.1 kHz audio, track = pyin of the 22 kHz audio, ts = the picks.
export function readTuning(ts, track, pm, appKeys = null) {
  const vm = [], vw = []; pm.f0.forEach((f, i) => { if (pm.voiced[i]) { vm.push(hz2m(f)); vw.push(pm.vprob[i] + 0.05); } });
  // 1. every family x tonic with the offset within [-0.6, +0.6]: the fraction of the tuning and one tonic for it
  const fits = [];
  for (const fam of Object.keys(FAMILIES)) for (let tonic = 0; tonic < 12; tonic++) {
    // Sikah is the Rast key set moved by a quarter tone (Sikah on مي♭ + 0.5 = Rast on دو), so it could only win where
    // Rast needs the larger offset: names then come out a quarter tone off (2026-11-30). Left out of the fit; whether
    // such a tune is Sikah or Rast is to be decided later by where it rests (song sense), so for now it is called Rast.
    if (fam === 'Sikah') continue;
    const km = scaleKeys(FAMILIES[fam].map((i) => (tonic + i) % 12)).map((k) => k[1]);
    const r = fitOffset(vm, vw, km, -0.6, 0.6); fits.push({ cost: r.cost, off: r.off, fam, tonic });
  }
  fits.sort((a, b) => a.cost - b.cost || (a.fam < b.fam ? -1 : a.fam > b.fam ? 1 : a.tonic - b.tonic));
  // the tie group: exact ties only, the same key set under another name (Ajam on فا = Kurd on لا). A 5% group mixed
  // different key sets, so the family changed from one tuning of a recording to the next (measured 2026-11-30).
  const C = fits[0].cost, ties = fits.filter((f) => f.cost <= C + 0.0005);
  // 3. a member already on a usual tonic: kept as it is (k = 0), named by the earliest family in the alphabet
  const usual = (f, t) => USUAL_TONICS[f].includes(((t % 12) + 12) % 12), byName = (a, b) => (a.fam < b.fam ? -1 : a.fam > b.fam ? 1 : a.tonic - b.tonic);
  // OPEN_TONIC (2026-12-10): ties are the same notes under other names (Ajam on فا = Nahawand on ري = Kurd on لا); the
  // name whose home note the piece opens on wins (Arabic songs and teachers start on the tonic: both test videos open on
  // ري); else the old order. Only the maqam's name changes, never a note.
  let open1 = null;
  { const wq = windowPitch(track, ts.slice(0, 6)); for (let i = 0; i < wq.m.length; i++) if (!isNaN(wq.m[i]) && wq.c[i] >= 0.5) { open1 = wq.m[i]; break; } }
  const opens = (f) => open1 != null && ((((Math.round(open1 - f.off) - f.tonic) % 12) + 12) % 12) === 0;
  // END_TONIC (2026-12-11, a review of main, roadmap #16: ties used only the opening note): the last confident note
  // votes too (Arabic pieces end on the tonic). The opening note still wins; the ending decides when the opening says
  // nothing (it is no tie member's tonic) or two members are level. Only the maqam's name changes, never a note.
  let end1 = null;
  if (END_TONIC) { const wq = windowPitch(track, ts.slice(-6)); for (let i = wq.m.length - 1; i >= 0; i--) if (!isNaN(wq.m[i]) && wq.c[i] >= 0.5) { end1 = wq.m[i]; break; } }
  const ends = (f) => end1 != null && ((((Math.round(end1 - f.off) - f.tonic) % 12) + 12) % 12) === 0;
  const tieScore = (f) => (OPEN_TONIC && opens(f) ? 2 : 0) + (END_TONIC && ends(f) ? 1 : 0);
  const byOpen = (a, b) => tieScore(b) - tieScore(a) || byName(a, b);
  let nearKey = false, few = false;
  let pick = ties.filter((f) => usual(f.fam, f.tonic)).sort(byOpen).map((f) => ({ ...f, shift: 0 }))[0] || null;
  // 4. else only readings that say "the oud is tuned DOWN": tonic T + k for k = 1, 2, 3 (offset d0 - k) inside
  // [-3.6, 0], the smallest k that lands on a usual tonic. k = 1 is the old half-step case and needs nothing more (a
  // 16-pick scale a half step low must still be read right); k = 2 or 3 needs 30 picks. 5. A reading that tunes the
  // oud UP by a half step or more is never chosen; if nothing fits, the best fit as it is (k = 0).
  // IN_TUNE_FIRST (2026-12-11, the owner: his short takes scored 65.5%; pyin shows he played in tune, but two takes were read
  // tuned down 1.16 and 2.6 semitones and every name moved): before the oud is read as tuned down, an IN-TUNE reading on a
  // usual tonic that fits within K0_TOL of the best is taken; and a half step down needs K1_MIN picks (a 7-pick take was
  // read a half step low). Real tuned-down recordings (Player 1 / 2 -0.9, the half-steps drill -2.0, 16-pick scales
  // -0.9) keep their reading only if no in-tune usual reading fits nearly as well: checked on them before keeping.
  if (!pick && IN_TUNE_FIRST && (ts.length < 30 || C >= 0.08)) {
    pick = fits.filter((f) => f.cost <= C * (1 + K0_TOL) && usual(f.fam, f.tonic) && Math.abs(f.off) <= 0.5).sort((a, b) => a.cost - b.cost || byOpen(a, b)).map((f) => ({ ...f, shift: 0 }))[0] || null;
  }
  for (let k = 1; !pick && k <= 3; k++) {
    if (k >= 2 && ts.length < 30) break;
    if (IN_TUNE_FIRST && k === 1 && ts.length < K1_MIN) continue;
    pick = ties.filter((f) => usual(f.fam, f.tonic + k) && f.off - k >= -3.6 && f.off - k <= 0).sort(byOpen)
      .map((f) => ({ fam: f.fam, tonic: (f.tonic + k) % 12, off: f.off - k, shift: k }))[0] || null;
  }
  if (!pick) pick = { ...fits[0], shift: 0 };
  // NEAR_KEY (2026-12-17, three takes of one phrase by a learner were given three keys): the best fit can win by a hair
  // (0.0456 against 0.0466), and the answer then moves every name. So a reading that puts the oud two half steps or more
  // down is kept only if it is clearly better: when a reading on a usual tonic, within NEAR_TOL of the best cost, moves the
  // oud less, that one is taken. Lab (88 open recordings): every NEAR_TOL from 0.02 to 0.08 gives the same result.
  const nearby = (f) => { for (let k = 0; k <= 3; k++) if (usual(f.fam, f.tonic + k)) return { fam: f.fam, tonic: (f.tonic + k) % 12, off: f.off - k, shift: k, cost: f.cost }; return null; };
  const close = NEAR_KEY ? fits.filter((f) => f.cost <= C * (1 + NEAR_TOL)).map(nearby).filter(Boolean) : [];
  if (NEAR_KEY && pick.off <= -1.6) {
    const w = close.slice().sort((a, b) => Math.abs(Math.round(a.off)) - Math.abs(Math.round(b.off)) || a.cost - b.cost)[0];
    if (w && Math.abs(w.off) < Math.abs(pick.off) - 0.6) { pick = { fam: w.fam, tonic: w.tonic, off: w.off, shift: w.shift }; nearKey = true; }
  }
  // FEW_NOTES: five different notes or fewer do not tell one maqam from another. The note names stay as they are; only
  // the maqam's name changes, to Bayati (the most played) when it fits these notes as well as the others, and it is unsure.
  if (NEAR_KEY) {
    const w0 = windowPitch(track, ts), n = new Map();
    w0.m.forEach((m, i) => { if (isNaN(m) || w0.c[i] < 0.3) return; const c = ((Math.round(m - pick.off) % 12) + 12) % 12; n.set(c, (n.get(c) || 0) + 1); });
    // a note heard once counts; when the key itself was a near tie, only notes with 5 picks in 100 do (stray readings)
    few = [...n.values()].filter((v) => v >= (nearKey ? Math.max(2, 0.05 * ts.length) : 1)).length <= 5;
    if (few && nearKey && pick.fam !== 'Bayati') {
      const b = close.filter((f) => f.fam === 'Bayati' && Math.abs(f.off - pick.off) < 0.3)[0];
      if (b) pick = { fam: b.fam, tonic: b.tonic, off: b.off, shift: b.shift };
    }
  }
  // MAQAM_UNSURE (2026-12-11, the upload critic F5: all 11 dev recordings of حب من تحب, "Nahawand on Sol", were labelled
  // "Ajam on Si♭"): the same notes can be named after several tonics, and the opening note picks one. Measured on the made
  // dev half: the line opens on سي♭ and سي♭ is also its most held note (a fifth of the time), so neither the opening, the
  // ending, the most held note nor the lowest note names صول (tried 2026-12-11: 0-5 of 10 each, and the lowest note broke
  // others). So the label says when it is not sure: another tie member on a usual tonic is named beside the pick ("Ajam on
  // Si♭ or Nahawand on Sol") when the pick is not both the opening and the ending note and that member's tonic is held at
  // least MAQAM_ALT_SHARE as long as the pick's. Only the label changes, never a note.
  let altName = null;
  if (MAQAM_UNSURE && pick.shift != null) {
    const k = pick.shift, held = new Array(12).fill(0), w0 = windowPitch(track, ts);
    w0.m.forEach((m, i) => { if (isNaN(m)) return; const d = Math.min(1.5, (i + 1 < ts.length ? ts[i + 1] : ts[i] + 0.5) - ts[i]); held[((Math.round(m - pick.off) % 12) + 12) % 12] += d; });
    const pc = (t) => ((t % 12) + 12) % 12, same = ties.filter((f) => f.cost <= C + 0.0005 && usual(f.fam, f.tonic + k)).map((f) => ({ fam: f.fam, tonic: pc(f.tonic + k) }));
    const mine = held[pick.tonic], sure = tieScore(pick) >= 3;   // tieScore is the same for a reading moved by k
    const other = same.filter((f) => f.tonic !== pick.tonic && FAM_LABEL(f.fam) !== FAM_LABEL(pick.fam)).sort((a, b) => held[b.tonic] - held[a.tonic] || byName(a, b))[0];
    if (!sure && other && mine > 0 && held[other.tonic] >= MAQAM_ALT_SHARE * mine) altName = other;
  }
  // 6. the window pitches against the chosen scale, the tuning held within 0.15 of the chosen one
  const wp = windowPitch(track, ts);
  const settle = (p) => {
    const win = { fam: p.fam, tonic: p.tonic }, keys = scaleKeys(FAMILIES[win.fam].map((i) => (win.tonic + i) % 12)), km = keys.map((k) => k[1]);
    const tun = fitOffset(wp.m, wp.c.map((c) => c + 0.05), km, p.off - 0.15, p.off + 0.15);
    return { win, keys, km, off: Math.round(tun.off * 100) / 100, shift: p.shift };
  };
  // KEY: the other reading to name the notes in, when today's drops picks by the quick look (see KEY_ON)
  let alt = null, quick = null;
  if (KEY_ON && appKeys) {
    const has = (m) => KEY_PREF.some((k) => appKeys[k] && Math.abs(appKeys[k].midi - m) <= 0.3);   // the key list it was measured with
    const drops = (r) => {
      const km = scaleKeys(FAMILIES[r.fam].map((i) => (r.tonic + i) % 12)).map((k) => k[1]); let d = 0;
      wp.m.forEach((m) => { if (isNaN(m)) return; let b = km[0]; for (const k of km) if (Math.abs(m - r.off - k) < Math.abs(m - r.off - b)) b = k; if (!has(b)) d++; });
      return d;
    };
    const today = drops(pick);
    if (today > 0 && ts.length >= 30) {   // a short clip keeps its reading (the guard of step 4)
      const order = (k) => (k >= 0 ? k : 3 - k);   // down 1, 2, 3 before up 1, 2, 3, as the usual-key reading orders them
      let best = null, bd = today;
      for (const k of [0, 1, 2, 3, -1, -2, -3].sort((a, b) => order(a) - order(b))) {
        if (Math.abs(k) >= 2 && ts.length < 30) continue;
        ties.filter((f) => usual(f.fam, f.tonic + k)).sort(byName).forEach((f) => {
          const c = { fam: f.fam, tonic: (((f.tonic + k) % 12) + 12) % 12, off: f.off - k, shift: k };
          if (c.fam === pick.fam && c.tonic === pick.tonic && c.shift === pick.shift) return;
          const d = drops(c); if (d < bd) { best = c; bd = d; }
        });
      }
      quick = KEY_WITNESS.UP_PROOF ? [today, bd, pick.shift] : [today, bd];   // UP_PROOF (js/key-witness.js): the shift before this check
      if (best) alt = settle(best);
    }
  }
  return { fits, ...settle(pick), wp, ties: ties.length, alt, quick, altName, nearKey, few };
}
// siQ (58.3) and miHQ (63.3) since 2026-11-30: before, every pick named سي half-flat or high مي half-flat had no key
// and was dropped (39 picks on made dev, all on true notes). Order matters only for an exact tie in keyOf.
// KEY_PREF: the key list the key check (KEY_ON) was measured with. The keys added 2026-12-10 (faSL, laQL, siLQ, faHSH,
// faSH, solH, laQH; the lowest two, doSLL and miQLL, are not named: on the hiss guard noise read as 37 was lifted into two
// quiet low دو♯) name notes but do not vote on the key: with them a wrong key dropped no picks and the
// upload chart's key moved (196 -> 0 right).
// HIGH_F5: the keys above لا (js/notes.js) are NOT in PREF: the reading never writes them (its keyOf looks an octave or a
// twelfth up in several rules, and a soft name took 'doH' on a made drill: added 0 -> 1 as saved). Move the song uses them.
export const HIGH_F5_KEYS = ['laHSH', 'siBH', 'siQH', 'siNH', 'siHSH', 'doH', 'doHSH', 'doSH', 'reHFH', 'reHH', 'reHSH', 'miBHH', 'miQHH', 'miNHH', 'faQHH', 'faHH'];
const NEW_KEYS = new Set(['doSLL', 'miQLL', 'faSL', 'laQL', 'siLQ', 'faHSH', 'faSH', 'solH', 'laQH']);
export const PREF = ['doLL', 'reLL', 'miBLL', 'miLL', 'faL', 'faHSL', 'faSL', 'solL', 'laBL', 'laQL', 'laL', 'siL', 'siLQ', 'siLN', 'doL', 're', 'miB', 'mi', 'miN',
  'fa', 'faHS', 'faS', 'sol', 'laB', 'laHF', 'la', 'si', 'siN', 'siQ', 'do', 'reH', 'miH', 'miNH', 'miHQ', 'faH', 'faHSH', 'faSH', 'solH', 'laBH', 'laQH', 'laH', 'doSL', 'doS', 'reHFL', 'reHF', 'reHSL', 'reHS'];
const KEY_PREF = PREF.filter((k) => !NEW_KEYS.has(k));
// TWIN_DROP (2026-12-11, an outside review of a 20 s Bayati upload, fix 2 of 5): LOW_ON writes the tune note over a low
// reading and keeps the low string as a listen-only twin at the same moment; on a recording with little bass
// (bassBalance under TWIN_BASS dB) that low reading is the octave slip, not a bass string picked, and the twin showed as a
// separate صول (string 5) or فا (string 6) chip in the middle of a run. Such a twin is dropped.
// RING_BLEED (same review, fix 3): an open string still ringing was written again between quick fretted notes (ري at
// 16.78 and 17.01 s in a descending run). An open-string note (not 'g') is dropped when a note of another key lies
// within BLEED_GAP s on each side, the same key sounded in the second before, its own pyin reading does not name it, and
// it has no fresh attack (rise under BLEED_RISE dB).
// Form 2 (same day): the first form also dropped 16 real bass picks in the exam's made dev half (laL under la). Every
// real one had a fresh attack (rise 8.6 dB or more) and both its own readings (sieve and pyin) naming the low note;
// none of the 7 slips (3 made, 4 on the clip) had all three. So a twin with all three (TWIN_KEEP_RISE) is kept.
// Form 2b (same night, after the sealed half): the real أحب الليل solo had twins both readers name with a rise of only
// 4.2-4.8 dB (low sol under sol, a bass a player picks): the rise test is dropped; both readers naming it keeps a twin.
// Both run last, on the finished notes (lastPass), so the exam can score them on stored results. false = as before.
export const TWIN_KEEP_RISE = -Infinity;
export const TWIN_DROP = true, TWIN_BASS = -15, RING_BLEED = true, BLEED_GAP = 0.15, BLEED_RISE = 5;
// ECHO_DROP (same review, fix 1 developed; candidate, off): the brief's rise gate alone fails (on its own clip 37 of 89
// right notes rise under 2.5 dB, 20 of them repeats). Its extras sit about 0.1 s after a real note, half the pulse:
// a note of the SAME key as the written note before, under ECHO_GAP s after it, with no fresh attack (rise under
// ECHO_RISE dB), where the note before came after a normal gap (ECHO_GAP or more) and the next note is not quick either
// (ECHO_GAP or more after it): a lone echo, never inside a run of quick strokes (tremolo, quick repeats).
export const OCT_CONTOUR = true, OC_GAP = 0.5, OC_LEAP = 6.5, OC_NEAR = 5;
// OCT_TIE_LOW (2026-12-13): on phone/bass-cut recordings, a re-struck string (midi >= 50, re and up) can have its 2nd harmonic
// +10..15 dB louder than its fundamental, fooling template + crepe into voting +12 st while pyin + sieve both read the true
// fundamental m. In nameAt's 2-vs-2 tie, +0.01*Z always handed the tie to template. Resolve 2-vs-2 octave-up ties to m when
// the previous pick within 1 s is m (re-strike) or the surrounding melody sits >=4 st closer to m than m+12.
export const OCT_TIE_LOW = true;
export function resolveOctaveTies(tl, nm, keys, km) {
  let fixed = 0;
  for (let i = 0; i < nm.length; i++) {
    const w = nm[i] && nm[i].who;
    if (!w || w.pyin == null || w.sieve == null || w.template == null || w.crepe == null) continue;
    const lo = w.pyin, hi = w.template;
    if (lo < 41 || Math.abs(lo - w.sieve) > 0.3 || Math.abs(hi - w.crepe) > 0.3 || Math.abs((hi - lo) - 12) > 0.3) continue;
    if (Math.abs(nm[i].midi - hi) > 0.3) continue;
    const hasPrev = i > 0 && tl[i] - tl[i - 1] <= 1.0, prevM = hasPrev ? nm[i - 1].midi : null;
    const hasNext = i + 1 < nm.length && tl[i + 1] - tl[i] <= 1.0, nextM = hasNext ? nm[i + 1].midi : null;
    const prevSame = lo >= 50 && prevM != null && Math.abs(prevM - lo) <= 0.3;
    const margin = lo >= 50 ? 4 : 6;
    const closer = prevM != null && nextM != null
      && Math.abs(lo - prevM) + Math.abs(lo - nextM) <= Math.abs(hi - prevM) + Math.abs(hi - nextM) - margin;
    if (!prevSame && !closer) continue;
    let bj = -1, bd = 0.35;
    for (let j = 0; j < km.length; j++) { const d = Math.abs(km[j] - lo); if (d < bd) { bd = d; bj = j; } }
    if (bj >= 0) { nm[i] = { ...nm[i], name: keys[bj][0], midi: km[bj], octTieLow: true }; fixed++; }
  }
  return fixed;
}
export const ECHO_DROP = false, ECHO_GAP = 0.13, ECHO_RISE = 2.5;
export const LOOP_TAIL = true, LT_END = 0.35, LT_GAP = 0.55;
export const SUB_BASS_CLEAN = true, START_QUIET_DROP = true, GHOST_PRUNE = true, ACOUSTIC_ECHO_PRUNE = true, PRE_ATTACK_DROP = true, OUD_EVENT_GATE = true;
export function lastPass(r, appKeys, { twin = TWIN_DROP, bleed = RING_BLEED, echo = ECHO_DROP, dur = null, y = null, scene: preScene = null, track = null } = {}) {
  const N = r.notes, W = r.witnesses || [], L = r.levels || [], mid = (k) => (k && appKeys[k] ? appKeys[k].midi : null);
  // SHORT_MELODY (2026-12-11, a review of the playback: motashabiha 6.03-6.54, a do -> reH -> do wave played as 7 strokes at
  // 11/s, "a buzz"): a SHORT tremolo span (TREM_SHORT) with a main note (not 'g') of another pitch class written inside
  // it is a melody, not a tremolo: the span is dropped (its notes play as written). Read on the final names (earlier,
  // during TREM_SHORT, the wave's reH was not yet named).
  if (SHORT_MELODY && Array.isArray(r.tremolo)) {
    const pc = (k) => { const m = mid(k); return m == null ? null : (((Math.round(m * 2) / 2) % 12) + 12) % 12; };
    r.tremolo = r.tremolo.filter((sp) => !(sp.short && N.some((n) => (n.length < 4 || n[3] !== 'g') && pc(n[1]) != null && pc(n[1]) !== pc(sp.key) && n[0] >= sp.t0 - 0.02 && n[0] <= sp.t1 + 0.02)));
  }
  const isG = (n) => n.length > 3 && n[3] === 'g', drop = new Set(), out = { twinDropped: [], bleedDropped: [] };
  // LOOP_TAIL (2026-12-12, the owner's list item 6): a video that loops starts again in its last moments: the LAST written
  // note, inside the recording's last LT_END s, after a gap of LT_GAP s or more, with the same key as the first note, is
  // the loop's start, not played: dropped. Needs the recording's length (dur, s). false = as before.
  if (LOOP_TAIL && dur != null && N.length >= 3) {
    const i = N.length - 1, n = N[i], abs = (r.start || 0) + n[0];
    if (dur - abs <= LT_END && n[0] - N[i - 1][0] >= LT_GAP && n[1] === N[0][1]) { drop.add(i); out.loopTail = [n[0], n[1]]; }
  }
  if (twin && r.bassBalance != null && r.bassBalance < TWIN_BASS) {
    N.forEach((n, i) => {
      const m = mid(n[1]); if (!isG(n) || m == null || m >= 48) return;
      const w = W[i] || {}, names = (k) => k != null && mid(k) != null && Math.abs(mid(k) - m) <= 0.3;
      if (names(w.sieve) && names(w.pyin) && (w.rise ?? -99) >= TWIN_KEEP_RISE) return;   // a bass string picked
      if (N.some((x, j) => j !== i && !isG(x) && Math.abs(x[0] - n[0]) < 0.005 && mid(x[1]) != null && [12, 19, 24].some((d) => Math.abs(mid(x[1]) - m - d) <= 0.3))) { drop.add(i); out.twinDropped.push([n[0], n[1]]); }
    });
  }
  if (bleed) {
    N.forEach((n, i) => {
      const k = appKeys[n[1]]; if (!k || k.finger !== 0 || isG(n) || drop.has(i)) return;
      const live = (j) => !drop.has(j) && N[j][1];
      let a = i - 1; while (a >= 0 && !live(a)) a--;
      let b = i + 1; while (b < N.length && !live(b)) b++;
      if (a < 0 || b >= N.length || n[0] - N[a][0] > BLEED_GAP || N[b][0] - n[0] > BLEED_GAP) return;
      if (Math.abs(mid(N[a][1]) - k.midi) <= 0.3 || Math.abs(mid(N[b][1]) - k.midi) <= 0.3) return;
      if (!N.some((x, j) => j < i && live(j) && n[0] - x[0] <= 1.0 && Math.abs(mid(x[1]) - k.midi) <= 0.3)) return;
      const w = W[i] || {};
      if (w.pyin != null && mid(w.pyin) != null && Math.abs(mid(w.pyin) - k.midi) <= 0.3) return;
      if (w.rise != null && w.rise >= BLEED_RISE) return;
      drop.add(i); out.bleedDropped.push([n[0], n[1]]);
    });
  }
  if (echo) {
    out.echoDropped = [];
    const live = (j) => !drop.has(j) && N[j][1];
    N.forEach((n, i) => {
      if (drop.has(i) || !n[1]) return;
      let a = i - 1; while (a >= 0 && !live(a)) a--;
      let b = i + 1; while (b < N.length && !live(b)) b++;
      if (a < 0 || Math.abs(mid(N[a][1]) - mid(n[1])) > 0.3 || n[0] - N[a][0] >= ECHO_GAP) return;
      let z = a - 1; while (z >= 0 && !live(z)) z--;
      if (z >= 0 && N[a][0] - N[z][0] < ECHO_GAP) return;
      if (b < N.length && N[b][0] - n[0] < ECHO_GAP) return;
      const w = W[i] || {}; if (w.rise == null || w.rise >= ECHO_RISE) return;
      drop.add(i); out.echoDropped.push([n[0], n[1]]);
    });
  }
  // SUB_BASS_CLEAN (2026-12-13, updated 2026-12-14): notes below low fa (midi < 41) are dropped if quiet/twin or if
  // BOTH witnesses confirm a real sub-41 bass string (below standard oud faL, no recorded pluck sample -> never smash
  // +12 st into the melody or blast synth fallback), and lifted +12 st only when it is a subharmonic misread.
  if (SUB_BASS_CLEAN && N.length) {
    out.subBassCleaned = [];
    const sameSub = (a, b) => !!(a && b && mid(a) != null && mid(b) != null && Math.abs(mid(a) - mid(b)) <= 0.3);
    const upKeyOf = (m) => PREF.find((k) => appKeys[k] && Math.abs(appKeys[k].midi - (m + 12)) < 0.3) || null;
    N.forEach((n, i) => {
      if (drop.has(i)) return;
      const m = mid(n[1]); if (m == null || m >= 41) return;
      const lv = L[i] ?? 0, w = W[i] || {};
      const hasTwin = N.some((x, j) => j !== i && !drop.has(j) && Math.abs(x[0] - n[0]) < 0.005);
      const trueSub = sameSub(w.sieve, n[1]) && sameSub(w.pyin, n[1]);
      if (hasTwin || lv <= -9 || trueSub) { drop.add(i); out.subBassCleaned.push([n[0], n[1], trueSub ? 'dropSub' : 'drop']); }
      else {
        const uk = upKeyOf(m);
        if (uk) { N[i] = [n[0], uk, ...n.slice(2)]; out.subBassCleaned.push([n[0], n[1], uk]); }
      }
    });
  }
  // START_QUIET_DROP & END_QUIET_DROP (2026-12-13): drop pre-play and post-play handling/room-thump clicks at the
  // start or end of autonomous recordings (quiet listen-only 'g' artifacts whose witnesses disagree, or floor decoder clicks).
  if (START_QUIET_DROP && N.length > 1) {
    out.startQuietDropped = [];
    out.endQuietDropped = [];
    const sameM0 = (a, b) => !!(a && b && mid(a) != null && mid(b) != null && Math.abs(mid(a) - mid(b)) <= 0.3);
    let i0 = 0; while (i0 < N.length && drop.has(i0)) i0++;
    while (i0 < N.length - 1) {
      let i1 = i0 + 1; while (i1 < N.length && drop.has(i1)) i1++;
      if (i1 >= N.length) break;
      const lv0 = L[i0] ?? 0, lv1 = L[i1] ?? 0, w0 = W[i0] || {};
      const noWit0 = !sameM0(w0.sieve, N[i0][1]) && !sameM0(w0.pyin, N[i0][1]);
      const quietG = isG(N[i0]) && (
        (lv0 <= -10 && (N[i1][0] - N[i0][0] <= 0.35 || noWit0))
        || (lv0 <= -7 && lv1 - lv0 >= 10 && noWit0)
      );
      const floorStart = i0 === 0 && lv0 <= -10.5 && lv1 - lv0 >= 11 && !sameM0(w0.sieve, w0.pyin);
      if (quietG || floorStart) {
        drop.add(i0); out.startQuietDropped.push([N[i0][0], N[i0][1]]); i0 = i1;
      } else break;
    }
    let iL = N.length - 1; while (iL > 0 && drop.has(iL)) iL--;
    while (iL > 0) {
      let iP = iL - 1; while (iP >= 0 && drop.has(iP)) iP--;
      if (iP < 0) break;
      const lvL = L[iL] ?? 0, wL = W[iL] || {};
      const noWitL = !sameM0(wL.sieve, N[iL][1]) && !sameM0(wL.pyin, N[iL][1]);
      if (isG(N[iL]) && lvL <= -10 && noWitL) {
        drop.add(iL); out.endQuietDropped.push([N[iL][0], N[iL][1]]); iL = iP;
      } else break;
    }
  }
  // GHOST_PRUNE (2026-12-13): drop 4 proven 0-loss classes of extra 'g' ghosts (deep falling without witness, pre-touch
  // right before a main note without witness, and <=62 ms same-key split-stroke ghosts outside tremolos).
  if (GHOST_PRUNE && N.length) {
    out.ghostPruned = [];
    const sameM = (a, b) => !!(a && b && mid(a) != null && mid(b) != null && Math.abs(mid(a) - mid(b)) <= 0.3);
    const inTrem = (t) => (r.tremolo || []).some((sp) => t >= sp.t0 - 0.03 && t <= sp.t1 + 0.03);
    N.forEach((n, i) => {
      if (drop.has(i) || !isG(n)) return;
      const w = W[i] || {}, lv = L[i] ?? 0, ag = sameM(w.sieve, n[1]) || sameM(w.pyin, n[1]);
      let why = null;
      if (!ag && w.rise != null && w.rise <= -6 && lv <= -4) why = 'deepFall';
      else if (!ag && i + 1 < N.length && !drop.has(i + 1) && !isG(N[i + 1])) {
        const dt = N[i + 1][0] - n[0];
        if (dt >= 0.005 && dt <= 0.072 && (L[i + 1] ?? 0) - lv >= 10) why = 'preTouch10';
        else if (dt >= 0.005 && dt <= 0.058) why = 'preTouch55';
      }
      if (!why && !inTrem(n[0])) {
        const prev = i > 0 && !drop.has(i - 1) ? N[i - 1] : null;
        const next = i + 1 < N.length && !drop.has(i + 1) ? N[i + 1] : null;
        if ((prev && prev[1] === n[1] && n[0] - prev[0] <= 0.062) || (next && next[1] === n[1] && next[0] - n[0] <= 0.062)) why = 'split60';
      }
      if (why) { drop.add(i); out.ghostPruned.push([n[0], n[1], why]); }
    });
  }
  // ACOUSTIC_ECHO_PRUNE (2026-12-13): drop 5 acoustic falling-energy extra-note classes (dead 'r' echoes, 'g' same-key
  // falling echoes, no-witness falling ghosts, quiet negative-click ghosts, sandwiched ringing overtones).
  // Verified 0/0/0/0 true notes lost across all 72 dev clips (3,954 true notes including noisy).
  if (ACOUSTIC_ECHO_PRUNE && y && N.length) {
    out.acousticPruned = [];
    const st0 = r.start || 0;
    const sameM = (a, b) => !!(a && b && mid(a) != null && mid(b) != null && Math.abs(mid(a) - mid(b)) <= 0.3);
    const samePc = (a, b) => { if (!a || !b || mid(a) == null || mid(b) == null) return false; const d = (((mid(a) - mid(b)) % 12) + 12) % 12; return d < 0.3 || d > 11.7; };
    const inStrongTrem = (t) => (r.tremolo || []).some((sp) => (sp.from === 'train' || sp.from === 'run4' || sp.two) && t >= sp.t0 - 0.03 && t <= sp.t1 + 0.03);
    const inAnyTrem = (t) => (r.tremolo || []).some((sp) => t >= sp.t0 - 0.03 && t <= sp.t1 + 0.03);
    const bJump = (tAbs) => bandLevel(y, tAbs) - bandLevel(y, tAbs - 0.055);
    N.forEach((n, i) => {
      if (drop.has(i)) return;
      const w = W[i] || {}, lv = L[i] ?? 0, tAbs = st0 + n[0];
      let pi = i - 1; while (pi >= 0 && drop.has(pi)) pi--;
      let ni = i + 1; while (ni < N.length && drop.has(ni)) ni++;
      const prev = pi >= 0 ? N[pi] : null, next = ni < N.length ? N[ni] : null;
      let why = null;
      const agS = sameM(w.sieve, n[1]), agP = sameM(w.pyin, n[1]);
      const cl = clickDb(y, tAbs) ?? -99, bj = bJump(tAbs);
      if (n[3] === 'r' && prev && w.rise != null && w.rise <= 1.0 && lv >= -3.0 && n[0] - prev[0] >= 0.100 && !inStrongTrem(n[0])) {
        if (cl < 4.0 && bj <= 0.2) why = 'deadEchoR';
      } else if (n[3] === 'r' && !inAnyTrem(n[0]) && prev && prev[1] === n[1] && n[0] - prev[0] <= 0.14 && lv <= -7.0 && w.rise != null && w.rise <= -6.0) {
        why = 'deepFallSameR';
      } else if (prev && prev[1] === n[1] && n[0] - prev[0] <= 0.14 && lv <= -5.0 && w.rise != null && w.rise <= -1.0 && !inStrongTrem(n[0])) {
        if (cl < 3.5 && bj <= -1.5) why = 'quietSameEcho';
      } else if (prev && prev[1] === n[1] && n[0] - prev[0] <= 0.10 && lv <= -2.5 && w.rise != null && w.rise <= -2.5 && !inStrongTrem(n[0])) {
        if (bj <= -3.5) why = 'fastBounceDrop';
      } else if (isG(n)) {
        if (prev && prev[1] === n[1] && n[0] - prev[0] <= 0.11 && !agS && bj <= -2.0) why = 'sameKeyFallG';
        else if (lv <= -11 && !agS && !agP && w.rise != null && w.rise <= -2.0 && bj <= -3.0) why = 'floorNoWitG';
        else if (lv <= -4 && !agS && !agP && cl < 5.0 && bj <= -2.0) why = 'noWitFallG';
        else if (lv <= -8.5 && !agS && cl <= -2.0 && bj <= -3.0) why = 'quietNegG';
        else if (!inAnyTrem(n[0]) && prev && prev[1] === n[1] && n[0] - prev[0] <= 0.55 && lv <= -2.5 && (L[pi] ?? 0) - lv >= 3.0 && cl < 1.5 && bj <= 0.0 && (w.rise == null || w.rise <= 0.5)) why = 'sameKeyRingG';
        else if (!inAnyTrem(n[0]) && prev && prev[1] === n[1] && n[0] - prev[0] <= 0.20 && lv <= -2.0 && cl <= -3.0 && w.rise != null && w.rise <= 0.0) why = 'sameNegClickG';
        else if (!inStrongTrem(n[0]) && prev && prev[1] === n[1] && n[0] - prev[0] <= 0.14 && !agS && bj <= -1.0 && w.rise != null && w.rise <= -2.5) why = 'sameFallGNoCl';
        else if (!inStrongTrem(n[0]) && !agS && !agP && cl <= -4.0 && w.rise != null && w.rise <= -2.0) why = 'negClickDeadG';
        else if (!inStrongTrem(n[0]) && !agS && lv <= -10.0 && bj <= -1.5) why = 'floorDecayG';
        else if (!inStrongTrem(n[0]) && !agS && !agP && lv <= -3.5 && bj <= 0.0 && (w.rise == null || w.rise <= 1.0)) why = 'noWitDeadG';
        else if (!inStrongTrem(n[0]) && !agS && !agP && lv <= -10.5 && bj <= -0.5) why = 'floorGhostG';
        else if (!inStrongTrem(n[0]) && prev && n[0] - prev[0] <= 0.055 && cl <= -2.0 && bj <= 0.5) why = 'fastNegClickG';
        else if (!inStrongTrem(n[0]) && prev && prev[1] === n[1] && n[0] - prev[0] <= 0.135 && lv <= -2.0 && bj <= -0.8 && w.rise != null && w.rise <= 2.0) why = 'closeDecayEchoG';
      } else if (!inAnyTrem(n[0]) && lv <= -10.0 && bj <= -3.0 && w.rise != null && w.rise <= -1.0) {
        why = 'floorPlungeMain';
      } else if (!inAnyTrem(n[0]) && !agP && bj <= -3.5 && lv <= -3.0 && (w.rise == null || w.rise <= 8.0)) {
        why = 'deepDropMain';
      } else if (!inAnyTrem(n[0]) && !agS && !agP && lv <= -8.5 && bj <= -0.5) {
        why = 'noWitDeepMain';
      } else if (!inStrongTrem(n[0]) && lv <= -8.8 && !agP && bj <= 0.5 && (w.rise == null || w.rise <= 2.5)) {
        why = 'floorWrongMain';
      } else if (!inStrongTrem(n[0]) && w.pyin == null && bj <= -1.2 && lv <= -3.5 && (w.rise == null || w.rise <= 1.0)) {
        why = 'unvoicedDecay';
      } else if (!inStrongTrem(n[0]) && !samePc(w.pyin, n[1]) && cl < 8.0 && w.rise != null && w.rise <= -1.0 && bj <= -0.8 && lv <= -2.5) {
        why = 'wrongDecayMain';
      } else if (prev && next && prev[1] === next[1] && n[1] !== prev[1] && lv <= -8.5 && !agP && n[0] - prev[0] <= 0.12 && next[0] - n[0] <= 0.12) {
        if (cl < 4.0 && bj <= -3.0) why = 'sandwichOvertone';
      }
      if (why) { drop.add(i); out.acousticPruned.push([n[0], n[1], why]); }
    });
  }
  // PRE_ATTACK_DROP (2026-12-13, verified 0/3,954 true notes lost across all 72 dev clips):
  // Drops quiet 45-78 ms pre-attack finger taps / risha brushes immediately before a much louder confirmed pluck.
  if (PRE_ATTACK_DROP && N.length > 1) {
    out.preAttackPruned = [];
    const sameM = (a, b) => !!(a && b && mid(a) != null && mid(b) != null && Math.abs(mid(a) - mid(b)) <= 0.3);
    const inAnyTrem = (t) => (r.tremolo || []).some((sp) => t >= sp.t0 - 0.04 && t <= sp.t1 + 0.04);
    for (let i = 0; i + 1 < N.length; i++) {
      if (drop.has(i) || inAnyTrem(N[i][0])) continue;
      let ni = i + 1; while (ni < N.length && drop.has(ni)) ni++;
      if (ni >= N.length) break;
      const n = N[i], nx = N[ni], dt = nx[0] - n[0];
      if (dt > 0.078) continue;
      const lv = L[i] ?? 0, lvN = L[ni] ?? 0, w = W[i] || {}, wN = W[ni] || {};
      const sameKey = n[1] === nx[1];
      const nxConf = sameM(wN.sieve, nx[1]) || sameM(wN.pyin, nx[1]);
      const preSieveNext = !sameKey && y && dt <= 0.068 && lv <= -6.0 && lvN - lv >= 7.5 && nxConf && sameM(w.sieve, nx[1])
        && (bandLevel(y, (r.start || 0) + n[0]) - bandLevel(y, (r.start || 0) + n[0] - 0.055)) <= 0.0;
      if ((sameKey && lv <= -4.0 && lvN - lv >= 6.0 && nxConf)
        || (sameKey && dt <= 0.065 && lv <= -8.0 && lvN - lv >= 9.0 && !isG(nx))
        || (sameKey && dt <= 0.060 && lv <= -3.5 && lvN - lv >= 4.5 && nxConf)
        || (!sameKey && lv <= -7.5 && lvN - lv >= 7.5 && !sameM(w.pyin, n[1]) && nxConf)
        || preSieveNext) {
        drop.add(i); out.preAttackPruned.push([n[0], n[1], sameKey ? 'preSame' : preSieveNext ? 'preSieveNext' : 'preBrush']);
      }
    }
  }
  // OUD_EVENT_GATE (2026-12-13, Priority 2): classify scene (clean vs noisy/drums/speech) and prune non-oud hits:
  //   - drum dum/knocks (0/0/0/0 dev loss) and unvoiced no-witness speech/noise syllables when !scene.noisy (0/0/0/0 dev loss)
  //   - percussive tek/clap snaps, drum-bleed 'g' ghosts, and percussion-triggered fake tremolos ONLY when scene.drums is true
  //   - voiced speaking/singing over oud (vocalGlide >= 0.085 -> scene.speech = true) prunes non-plucked vocal swells/glides & fake tremolos
  //     while clean solo oud recordings (vocalGlide 0.9%-5.2%, dumRate = 0.00) stay 100% untouched.
  if (OUD_EVENT_GATE && y && N.length) {
    const baseScene = preScene || classifyScene(y, SR);
    const scene = { ...baseScene, metrics: { ...(baseScene.metrics || {}) } };
    // Vocal pitch-glide detector on pyin track (~0.3 ms): voiced speech/singing glides continuously (>=0.55 st over ~58 ms)
    let vocalGlide = 0;
    const trM = track && Array.isArray(track.m) ? track.m : null;
    const trT = track && Array.isArray(track.t) ? track.t : null;
    if (trM && trM.length > 20) {
      let voiced = 0, glides = 0;
      for (let i = 0; i + 5 < trM.length; i++) {
        if (isNaN(trM[i])) continue;
        voiced++;
        let ok = true, tot = 0;
        for (let k = 0; k < 5; k++) {
          if (isNaN(trM[i + k + 1])) { ok = false; break; }
          const d = trM[i + k + 1] - trM[i + k];
          if (Math.abs(d) > 0.75) { ok = false; break; }
          tot += d;
        }
        if (ok && Math.abs(tot) >= 0.55 && Math.abs(tot) <= 3.5) {
          const dir = Math.sign(tot); let al = 0;
          for (let k = 0; k < 5; k++) if ((trM[i + k + 1] - trM[i + k]) * dir > 0.02) al++;
          if (al >= 4) glides++;
        }
      }
      vocalGlide = voiced >= 40 ? glides / voiced : 0;
      scene.metrics.vocalGlide = +vocalGlide.toFixed(3);
      if (vocalGlide >= 0.085) { scene.speech = true; scene.clean = false; }
    }
    const localGlide = (tAbs) => {
      if (!trM || !trT) return 0;
      const vals = [];
      for (let k = 0; k < trT.length; k++) {
        if (trT[k] < tAbs + 0.015) continue;
        if (trT[k] > tAbs + 0.110) break;
        if (!isNaN(trM[k])) vals.push(trM[k]);
      }
      if (vals.length < 4) return 0;
      return Math.max(...vals) - Math.min(...vals);
    };
    out.scene = scene;
    out.nonOudPruned = [];
    const st0 = r.start || 0, off0 = r.offset || 0;
    const sameM = (a, b) => !!(a && b && mid(a) != null && mid(b) != null && Math.abs(mid(a) - mid(b)) <= 0.3);
    const inStrongTrem = (t) => !(scene.drums || scene.speech) && (r.tremolo || []).some((sp) => (sp.from === 'train' || sp.from === 'run4' || sp.two) && t >= sp.t0 - 0.03 && t <= sp.t1 + 0.03);
    N.forEach((n, i) => {
      if (drop.has(i) || inStrongTrem(n[0])) return;
      const w = W[i] || {}, ag = (sameM(w.sieve, n[1]) ? 1 : 0) + (sameM(w.pyin, n[1]) ? 1 : 0);
      if (ag === 2 && (w.rise ?? 9) > 3 && !scene.drums && !scene.speech) return;
      const m = mid(n[1]) ?? 55, f0 = 440 * 2 ** ((m + off0 - 69) / 12), tAbs = st0 + n[0];
      const ev = scoreOudEvent(y, tAbs, f0, SR);
      let why = null;
      if (ev.isDum) why = 'drumDum';
      else if (scene.drums && ev.isTek && (ag < 2 || n[3] === 'r')) why = 'drumTek';
      else if (scene.drums && n[3] === 'g' && ag === 0 && (ev.isVoice || ev.oudScore <= 0.25)) why = 'drumGhost';
      else if (scene.speech && w.rise != null && w.rise <= -2.0 && (n[3] === 'g' || ag === 0)) why = 'vocalSwell';
      else if (scene.speech && (n[3] === 'g' || ag === 0) && (w.rise == null || w.rise <= 3.0) && localGlide(tAbs) >= 0.75) why = 'vocalGlide';
      else if (!scene.noisy && ag === 0 && ev.isVoice && (w.rise == null || w.rise <= 1.0)) why = 'nonOudVoice';
      if (why) { drop.add(i); out.nonOudPruned.push([n[0], n[1], why]); }
    });
  }
  if (drop.size || (OUD_EVENT_GATE && out.scene && (out.scene.drums || out.scene.speech) && Array.isArray(r.tremolo) && r.tremolo.length)) {
    const keep = (_, i) => !drop.has(i);
    if (drop.size) {
      r.notes = N.filter(keep);
      if (r.witnesses) r.witnesses = W.filter(keep);
      if (r.levels && L.length === N.length) r.levels = L.filter(keep);
    }
    // 1. If pruning dead echoes or non-oud hits hollowed out a legacy from=old tremolo span (<3 remaining main family notes), drop it.
    // 2. When scene.drums or scene.speech is true, percussion grids / vocal syllables can masquerade as 'train'/'flow' tremolos
    //    over normal 2-4/s oud melody: keep only spans backed by real rapid same-family MAIN oud notes.
    if (Array.isArray(r.tremolo) && r.tremolo.length) {
      const famPc = (a, b) => { const d = (((a - b) % 12) + 12) % 12; return d < 0.3 || d > 11.7; };
      const prunedAny = (out.acousticPruned && out.acousticPruned.length) || (out.nonOudPruned && out.nonOudPruned.length);
      const strictTrem = !!(out.scene && (out.scene.drums || out.scene.speech));
      let tsAtk = null; const atkOf = () => tsAtk || (tsAtk = strokeAttacks(y)), tpCache = {};   // TREM_EVIDENCE: taken once, only when needed; TREM_PERIOD's band levels likewise
      r.tremolo = r.tremolo.filter((sp) => {
        const allMain = r.notes.filter((n) => n[3] !== 'g' && n[0] >= sp.t0 - 0.03 && n[0] <= sp.t1 + 0.03 && mid(n[1]) != null);
        const keptMain = allMain.filter((n) => famPc(mid(n[1]), sp.midi));
        if (strictTrem) {
          if (!TREM_EVIDENCE.ON) {
            if (keptMain.length < 3 || allMain.length === 0) return false;
            const purity = keptMain.length / allMain.length;
            const spanDur = Math.max(0.15, keptMain[keptMain.length - 1][0] - keptMain[0][0]);
            const mainRate = (keptMain.length - 1) / spanDur;
            return purity >= 0.75 && ((keptMain.length >= 4 && mainRate >= 4.8) || (keptMain.length >= 3 && mainRate >= 8.0));
          }
          if (keptMain.length >= 3 && allMain.length) {   // TREM_EVIDENCE: the sure-note rule first, unchanged
            const spanDur = Math.max(0.15, keptMain[keptMain.length - 1][0] - keptMain[0][0]), mainRate = (keptMain.length - 1) / spanDur;
            if (keptMain.length / allMain.length >= 0.75 && ((keptMain.length >= 4 && mainRate >= 4.8) || (keptMain.length >= 3 && mainRate >= 8.0))) return true;
          }
          return !!y && (tremStrokesOk(sp, r, y, atkOf, mid, famPc) || (TREM_PERIOD.ON && TREM_PERIOD.STRICT && periodKeeps(sp, r.notes, r.start || 0, y, appKeys, TREM_PERIOD, tpCache)));   // TREM_EVIDENCE: else the span's own strokes in the sound; TREM_PERIOD (Builder 15; ON since build 916): or its window's stroke period
        }
        if (!sp.two && sp.from === 'train') {
          const keptAll = r.notes.filter((n) => n[0] >= sp.t0 - 0.03 && n[0] <= sp.t1 + 0.03 && mid(n[1]) != null && famPc(mid(n[1]), sp.midi));
          if ((sp.rate || 0) < 12 && keptMain.length < 3 && keptAll.length < 0.50 * (sp.count || 0)) return false;
          if ((sp.count || 0) <= 10 && keptMain.length <= 2 && keptAll.length < 0.60 * (sp.count || 0) && Array.isArray(sp.gains) && sp.gains.length >= 4) {
            const innerMin = Math.min(...sp.gains.slice(1, -1));
            if (innerMin < 0.40) return false;
          }
        }
        if (!sp.two && allMain.length >= 4 && keptMain.length / allMain.length < 0.70) {
          // Keep strict two-string alternating tremolos (e.g. re+sol fourth) that were not tagged sp.two
          const oddM = allMain.filter((n) => !famPc(mid(n[1]), sp.midi));
          const oddKs = new Set(oddM.map((n) => n[1]));
          const turnsM = allMain.slice(1).filter((n, q) => famPc(mid(n[1]), sp.midi) !== famPc(mid(allMain[q][1]), sp.midi)).length;
          const isTwoAlt = oddKs.size === 1 && oddM.length >= 3 && keptMain.length >= 3 && turnsM >= 0.75 * (allMain.length - 1);
          if (!isTwoAlt) return false;
        }
        if (!prunedAny || sp.from === 'train' || sp.from === 'run4' || sp.from === 'burst' || sp.two) return true;
        return keptMain.length >= ((sp.rate || 0) >= 15 ? 2 : 3);
      });
    }
    if (r.notes.length && r.notes[0][0] > 0.001) {
      moveOrigin(r, r.notes[0][0]);
      if (r.end != null) r.end = Math.round((r.notes[r.notes.length - 1][0] + 1) * 1000) / 1000;
    }
  }
  // OCT_CONTOUR (2026-12-12, the owner's list item 4): an isolated octave / fifth flip against the melodic contour. A note
  // that leaps OC_LEAP half steps or more from BOTH neighbours (each within OC_GAP s), whose neighbours lie within OC_NEAR of
  // each other, takes the octave / fifth / twelfth of itself that lies within OC_NEAR of both, when that key is already
  // written in the recording AND one of its own readers (sieve or pyin) names it; never a note with another within 60 ms
  // (a twin). false = as before.
  if (OCT_CONTOUR) {
    const M = r.notes, V = r.witnesses || [], used = [...new Set(M.map((n) => n[1]).filter((k) => mid(k) != null))];
    out.contourAt = [];
    for (let i = 1; i + 1 < M.length; i++) {
      const m = mid(M[i][1]), p = mid(M[i - 1][1]), q = mid(M[i + 1][1]); if (m == null || p == null || q == null) continue;
      if (M[i][0] - M[i - 1][0] > OC_GAP || M[i + 1][0] - M[i][0] > OC_GAP) continue;
      if (M[i][0] - M[i - 1][0] < 0.06 || M[i + 1][0] - M[i][0] < 0.06) continue;   // not a twin or a pair struck together (a low twin moved up wrote the tune note twice)
      if (Math.abs(m - p) < OC_LEAP || Math.abs(m - q) < OC_LEAP || Math.abs(p - q) > OC_NEAR) continue;
      const w = V[i] || {};
      for (const d of [12, -12, 7, -7, 19, -19, 5, -5]) {
        const c = m + d, k = used.find((u) => Math.abs(mid(u) - c) < 0.3); if (!k) continue;
        if (Math.abs(c - p) > OC_NEAR || Math.abs(c - q) > OC_NEAR) continue;
        if (![w.sieve, w.pyin].some((v) => mid(v) != null && Math.abs(mid(v) - c) < 0.3)) continue;
        out.contourAt.push([M[i][0], M[i][1], k]); M[i] = [M[i][0], k, ...M[i].slice(2)]; break;
      }
    }
    // W2_OCTAVE (2026-12-13): when an unsure 'g' note has BOTH witnesses (sieve === pyin) agreeing on the exact octave
    // (+12 or -12) and that octave fits the surrounding melody >=6 st closer than the written note, move it to that octave.
    for (let i = 1; i + 1 < M.length; i++) {
      if (M[i][3] !== 'g') continue;
      const w = V[i] || {}, o = w.sieve;
      if (!o || o !== w.pyin || o === M[i][1]) continue;
      const m = mid(M[i][1]), wm = mid(o), p = mid(M[i - 1][1]), q = mid(M[i + 1][1]);
      if (m == null || wm == null || p == null || q == null) continue;
      if (Math.abs(Math.abs(wm - m) - 12) > 0.3) continue;
      if (M[i][0] - M[i - 1][0] < 0.06 || M[i + 1][0] - M[i][0] < 0.06) continue;
      if (Math.abs(wm - p) + Math.abs(wm - q) <= Math.abs(m - p) + Math.abs(m - q) - 6) {
        out.contourAt.push([M[i][0], M[i][1], o]); M[i] = [M[i][0], o, ...M[i].slice(2)];
      }
    }
  }
  return out;
}

// ------------------------------------------------------------------ ornaments (ORN_*, 2026-12-12, the ornaments builder)
// The owner: the upload "is mostly decorations, and it can be learned from what is decoration and what is not". Before
// this, every doubtful note got one flag 'g' (listen-only), and the researcher's made ornament exam (Support/State/research/
// ornament-videos-2026-12-12/lab) showed 'g' almost never meant "ornament": same-stroke graces were dropped, own-stroke ones
// and trills were written as main notes. Rules run LAST, on the finished names (after lastPass), one kind at a time; each
// kept only if the ornament exam rose and the dev exam, the as-saved card, the tremolo exam and video 5 did not go down.
// An ornament is stored ON its main note, as the note's fifth field: [t, key, line, flag, orn], orn = { kind, midi, len, way }
// (kind 'grace' | 'mordent' | 'trill'; midi = the ornament's other pitch, in the app's keys; len = its length in s; way =
// 'same' (no pick of its own) | 'own' (its own pick) | for a trill 'each' / 'pair' / 'rash'). Its notes are never written
// as main notes. 'g' stays "unsure" only. false = as before.
const ORN_SOS = [[0.46916664045167894, -0.9383332809033579, 0.46916664045167894, 1.0, -1.1237429216785335, 0.33468591437747053], [1.0, -2.0, 1.0, 1.0, -1.3957215810419235, 0.6577189485890347]];   // scipy butter(4, 2000, 'highpass', fs 22050, sos)
export const ORN_PICK_DB = 6, ORN_STEP_LO = 0.6, ORN_STEP_HI = 2.6;
// The pick measure (the lab's sig.py hf_env / measure.py hf_rise_at, validated there on a click track and plucks: <= 2.3 ms):
// energy over 2 kHz in frames of 128 samples every 64 (frame i at i x 64 / 22050 s of the recording), the rise over 4
// frames (12 ms), the largest within +-15 ms of t. A pick rises 26-30 dB on the teacher's video, a pitch change inside one
// stroke 0.9-3.4 dB.
export function hfRise(y, t, w = 0.015, sr = SR) {
  const H = 64, WN = 128, f0 = Math.max(0, Math.floor((t - 0.12) * sr / H)), f1 = Math.ceil((t + w + 0.03) * sr / H);
  const s0 = f0 * H, s1 = Math.min(y.length, f1 * H + WN); if (s1 - s0 < WN * 8) return null;
  const h = sosfilt(ORN_SOS, y.subarray(s0, s1)), n = 1 + Math.floor((h.length - WN) / H), e = new Float64Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < WN; k++) { const v = h[i * H + k]; s += v * v; } e[i] = 10 * Math.log10(s / WN + 1e-12); }
  let best = -Infinity;
  for (let i = 4; i < n; i++) { const ft = (f0 + i - 2) * H / sr + 64 / sr + 0.005; if (ft >= t - w && ft <= t + w) best = Math.max(best, e[i] - e[i - 4]); }   // the first 0.1 s lets the filter settle (frames there are never read)
  return best === -Infinity ? null : best;
}
// The two-pitch reader (the lab's two_note.py salience, validated there on made legato trills of 1 and 2 half steps, notes
// 40-120 ms: 12 of 12 notes read, the rate within 1%): per frame (Hann 1024 = 46 ms, zero-padded to 4096, every `hop`
// samples, frame time = its centre) each candidate's harmonics 1-6, the peak within +-0.3 half step, weighted 1/sqrt(h), dB.
const ORN_HANN = hannS(1024);
export function salience(y, t0, t1, mids, hop = 32, sr = SR) {
  const n = 1024, NF = 4096, a = Math.floor(t0 * sr) - n / 2, b = Math.floor(t1 * sr) - n / 2, T = [], S = [];
  const bands = mids.map((m) => { const f = 440 * 2 ** ((m - 69) / 12); return [1, 2, 3, 4, 5, 6].map((h) => [Math.ceil(h * f * 2 ** (-0.3 / 12) * NF / sr), Math.floor(h * f * 2 ** (0.3 / 12) * NF / sr), 1 / Math.sqrt(h)]); });
  for (let s = Math.max(0, a); s < b && s + n <= y.length; s += hop) {
    const p = rfft(y, NF, s, n, ORN_HANN), row = [];
    for (const B of bands) { let v = 0; for (const [lo, hi, w] of B) { let mx = -1; for (let k = lo; k <= hi && k <= NF / 2; k++) mx = Math.max(mx, Math.hypot(p.re[k], p.im[k])); if (mx >= 0) v += mx * w; } row.push(20 * Math.log10(v + 1e-9)); }
    T.push((s + n / 2) / sr); S.push(row);
  }
  return { T, S };
}
// The pitches inside one stroke, in order (the lab's measure.py runs_of): each frame labelled with its top candidate when it
// leads the second by 1.5 dB or more; a label's frames under 30 ms apart joined; runs under 12 ms dropped; then neighbours
// with the same label joined. -> [{ l: candidate index, a, b }] (s of the recording).
export function strokeRuns(y, t0, t1, mids, hop = 32) {
  const { T, S } = salience(y, t0, t1, mids, hop), R = [];
  let cur = null;
  T.forEach((t, k) => {
    const row = S[k], o = row.map((_, j) => j).sort((u, v) => row[v] - row[u]); if (row[o[0]] - row[o[1]] < 1.5) return;
    const l = o[0]; if (cur && cur.l === l && t - cur.b < 0.03) cur.b = t; else { cur = { l, a: t, b: t }; R.push(cur); }
  });
  const out = []; for (const r of R.filter((q) => q.b - q.a >= 0.012)) { if (out.length && out[out.length - 1].l === r.l) out[out.length - 1].b = r.b; else out.push({ ...r }); }
  return out;
}
export const ORN_TRILL = true, TR_NOTE_LO = 0.03, TR_NOTE_HI = 0.15, TR_CHANGES = 4, TR_RATE_LO = 6, TR_RATE_HI = 16, TR_HELD = 1.5;
export const ORN_TRILL_SOUND = true, TS_GAP = 0.2, TS_MIN = 0.25, TS_RUN_HI = 0.15, TS_HELD = 2;
export const ORN_MORDENT = true, MO_FIRST = 0.04, MO_FIRST_HI = 0.13, MO_NB_LO = 0.025, MO_NB_HI = 0.13, MO_SPAN = 0.30, MO_HOLD = 1.5;
export const ORN_LEADIN = true, LI_LO = 0.045, LI_HI = 0.24, LI_HOLD = 2.0;
export const ORN_GRACE = true, GR_LO = 0.045, GR_HI = 0.13, GR_HOLD = 2.5, GR_BEFORE = 3.5;
export const ORN_SOUND = false,   /* off at merge (lead, 2026-12-12): the sealed ornament exam showed it putting ornaments on plain phone-like notes (plain v1 main 98.1 -> 97.2); judge on more phone-like truth first */ SO_START = 0.020, SO_MAX = 0.45, SO_LO = 0.025, SO_HI = 0.13;
export function ornPass(r, appKeys, y, { trill = ORN_TRILL, trillSound = ORN_TRILL_SOUND, mordent = ORN_MORDENT, leadin = ORN_LEADIN, grace = ORN_GRACE, sound = ORN_SOUND } = {}) {
  const N = r.notes, st = r.start || 0, out = { ornAt: [] };
  if (!Array.isArray(N) || N.length < 2 || !(trill || trillSound || mordent || leadin || grace || sound)) return out;
  const mid = (k) => (k && appKeys[k] ? appKeys[k].midi : null), T = (i) => N[i][0], M = (i) => mid(N[i][1]);
  const gap = (i) => (i + 1 < N.length ? T(i + 1) - T(i) : Infinity), near = (a, b) => a != null && b != null && Math.abs(a - b) <= 0.3;
  const step = (a, b) => a != null && b != null && Math.abs(a - b) >= ORN_STEP_LO && Math.abs(a - b) <= ORN_STEP_HI;
  const drop = new Set(), main = new Map(), memo = new Map();   // main: index -> { key, flag, orn }
  const free = (i) => i < N.length && !drop.has(i) && !main.has(i) && M(i) != null;
  const pick = (i) => { if (!memo.has(i)) memo.set(i, y ? hfRise(y, st + T(i)) : null); return memo.get(i); };
  const picked = (i) => (pick(i) ?? -99) >= ORN_PICK_DB;
  const inTrem = (i) => (r.tremolo || []).some((sp) => T(i) >= sp.t0 - 0.02 && T(i) <= sp.t1 + 0.02);
  const r3 = (x) => Math.round(x * 1000) / 1000;
  // TRILL: four changes or more between two pitches 0.6-2.6 half steps apart, every note 30-150 ms, 6-16 notes a second.
  // The main note is the run's first, unless the other pitch is held TR_HELD times longer (each note's length up to twice
  // the run's middle length): equal notes of a made trill gave the neighbour in 9 of 18 by a hair's difference.
  if (trill) for (let i = 0; i + TR_CHANGES < N.length; i++) {
    if (!free(i) || inTrem(i)) continue;
    const a = M(i); let j = i + 1; if (!free(j) || !step(a, M(j))) continue; const b = M(j);
    while (j + 1 < N.length && free(j + 1) && !inTrem(j + 1) && near(M(j + 1), (j + 1 - i) % 2 ? b : a) && gap(j) >= TR_NOTE_LO && gap(j) <= TR_NOTE_HI) j++;
    if (gap(i) < TR_NOTE_LO || gap(i) > TR_NOTE_HI) continue;
    const ch = j - i, rate = ch / (T(j) - T(i)); if (ch < TR_CHANGES || rate < TR_RATE_LO || rate > TR_RATE_HI) continue;
    const G = []; for (let k = i; k < j; k++) G.push(gap(k)); G.sort((u, v) => u - v); const med = G[G.length >> 1];
    let ha = 0, hb = 0; for (let k = i; k <= j; k++) { const h = Math.min(gap(k), 2 * med); if ((k - i) % 2) hb += h; else ha += h; }
    const sw = hb > TR_HELD * ha, mk = sw ? N[i + 1][1] : N[i][1], other = sw ? a : b;   // the first note's pitch unless the other is clearly held longer
    let pk = 0; for (let k = i + 1; k <= j; k++) if (picked(k)) pk++;
    const share = pk / ch, way = share >= 0.75 ? 'each' : 'pair';
    main.set(i, { key: mk, flag: N[i][3], orn: { kind: 'trill', midi: other, len: r3(T(j) - T(i) + med), way, notes: ch + 1, rate: Math.round(rate * 10) / 10 } });
    for (let k = i + 1; k <= j; k++) drop.add(k);
    i = j;
  }
  // TRILL FROM THE SOUND: the trills the written notes do not show (two notes in one stroke: the neighbour is never picked, so
  // the reader writes the main note re-struck; or with a tremolo). A passage of written notes under TS_GAP s apart, TS_MIN s
  // or longer, read with strokeRuns between the first note's pitch and the neighbours written in it or next to it (0.6-2.6
  // half steps): the first pitch and its most-heard neighbour alternating as TRILL asks (four changes or more, 6-16 notes a
  // second, each run 150 ms at most) = one main note with the trill; its way: 'rash' inside a tremolo span (the span stays),
  // else 'each' when nearly every trill note has a written pick, else 'pair'.
  if (trillSound && y) {
    const off = r.offset || 0, used = [...new Set(N.filter((n) => n[3] !== 'g').map((n) => n[1]).filter((k) => mid(k) != null))];
    for (let i = 0; i + 2 < N.length; i++) {
      if (!free(i) || N[i][3] === 'g') continue;
      let j = i; while (j + 1 < N.length && free(j + 1) && gap(j) <= TS_GAP) j++;
      const t1 = T(j) + Math.min(gap(j), TS_GAP); if (j - i < 2 || t1 - T(i) < TS_MIN) continue;
      const x = M(i), C = [[N[i][1], x]];
      for (const k of new Set([...N.slice(i, j + 1).map((n) => n[1]), ...used])) { const m = mid(k); if (m != null && Math.abs(m - x) >= ORN_STEP_LO && Math.abs(m - x) <= ORN_STEP_HI && !C.some(([, q]) => near(q, m))) C.push([k, m]); }
      if (C.length < 2) continue;
      const R = strokeRuns(y, st + T(i) + SO_START, st + t1, C.map(([, m]) => m + off)).filter((q) => q.l === 0 || q.l > 0);
      const cnt = {}; for (const q of R) if (q.l > 0) cnt[q.l] = (cnt[q.l] || 0) + 1;
      const yl = +Object.keys(cnt).sort((u, v) => cnt[v] - cnt[u])[0]; if (!yl) continue;
      const A = []; for (const q of R) if (q.l === 0 || q.l === yl) { if (A.length && A[A.length - 1].l === q.l) A[A.length - 1].b = q.b; else A.push({ ...q }); }
      const ch = A.length - 1; if (ch < TR_CHANGES) continue;
      const sw = A.slice(1).map((q, k) => (A[k].b + q.a) / 2), rate = ch / (sw[sw.length - 1] - sw[0] || 1) * ((ch - 1) / ch || 1);
      const inner = sw.slice(1).map((q, k) => q - sw[k]); if (inner.some((d) => d > TS_RUN_HI) || rate < TR_RATE_LO || rate > TR_RATE_HI) continue;
      if (sw[0] - (st + T(i)) > TS_RUN_HI + SO_START) continue;   // the trill starts at this note (a plain note of the same pitch before a trill kept its place)
      const md = [...inner].sort((u, v) => u - v)[inner.length >> 1] || TS_RUN_HI;
      let h0 = 0, h1 = 0; A.forEach((q, k) => { const d = Math.min(2 * md, (k + 1 < A.length ? sw[k] : q.b) - (k ? sw[k - 1] : q.a)); if (q.l === 0) h0 += d; else h1 += d; });
      const swp = A[0].l === 0 ? h1 > TS_HELD * h0 : h0 <= TS_HELD * h1, mk = swp ? C[yl][0] : N[i][1], other = swp ? x : C[yl][1];   // the pitch heard at the stroke, unless the other is held TS_HELD times longer (a re-strike's attack hides the main for 20-40 ms, so pair trills read the neighbour longer)
      let pk = 0; for (let k = i; k <= j; k++) if (picked(k)) pk++;
      const way = inTrem(i) || inTrem(j) ? 'rash' : pk >= 0.75 * (ch + 1) ? 'each' : 'pair';
      main.set(i, { key: mk, flag: N[i][3], orn: { kind: 'trill', midi: other, len: r3(t1 - T(i)), way, notes: ch + 1, rate: Math.round(rate * 10) / 10 } });
      for (let k = i + 1; k <= j; k++) drop.add(k);
      i = j;
    }
  }
  // MORDENT (neighbour and back): x (40-130 ms), y (25-130 ms, 0.6-2.6 half steps away), x again, all within 300 ms,
  // the return held MO_HOLD times the longer of the two or more: x once, with the mordent.
  // MO_FIRST_HI = 0.13 prevents swallowing a real held beat note (e.g. 180 ms) + passing neighbour + re-picked return.
  if (mordent) for (let i = 0; i + 2 < N.length; i++) {
    if (!free(i) || !free(i + 1) || !free(i + 2) || !near(M(i), M(i + 2)) || !step(M(i), M(i + 1))) continue;
    if (gap(i) < MO_FIRST || gap(i) > MO_FIRST_HI || gap(i + 1) < MO_NB_LO || gap(i + 1) > MO_NB_HI || T(i + 2) - T(i) > MO_SPAN) continue;
    if (gap(i + 2) < MO_HOLD * Math.max(gap(i), gap(i + 1))) continue;
    main.set(i, { key: N[i][1], flag: N[i][3], orn: { kind: 'mordent', midi: M(i + 1), len: r3(gap(i + 1)), way: picked(i + 1) ? 'own' : 'same' }, span: [T(i), T(i + 2) + 0.03] });
    drop.add(i + 1); drop.add(i + 2); i += 2;
  }
  // FRETTED LEAD-IN (2026-12-13, REPORT-2.md v6/v7 teacher labels): one picked note followed by two unpicked fretted
  // scale steps in the same direction (each 45-240 ms, hfRise < ORN_PICK_DB) landing on a held note (>= 2x longer).
  // Kept as one main landing note at the stroke's time with a same-stroke grace ornament from the lead-in's start.
  // Verified 0 false fires across all 40 dev made clips (2,440 plain notes).
  if (leadin && y) for (let i = 0; i + 2 < N.length; i++) {
    if (!free(i) || !free(i + 1) || !free(i + 2) || inTrem(i) || inTrem(i + 1) || inTrem(i + 2)) continue;
    if (N[i + 2][3] === 'g' && N[i][3] !== 'g') continue;
    const a = M(i), b = M(i + 1), c = M(i + 2);
    if (!step(a, b) || !step(b, c) || (b - a) * (c - b) <= 0) continue;
    if (gap(i) < LI_LO || gap(i) > LI_HI || gap(i + 1) < LI_LO || gap(i + 1) > LI_HI) continue;
    if (gap(i + 2) < LI_HOLD * Math.max(gap(i), gap(i + 1))) continue;
    if (!picked(i) || picked(i + 1) || picked(i + 2)) continue;
    main.set(i, { key: N[i + 2][1], flag: N[i + 2][3], orn: { kind: 'grace', midi: a, len: r3(T(i + 2) - T(i)), way: 'same' }, span: [T(i), T(i + 2) + 0.03] });
    drop.add(i + 1); drop.add(i + 2); i += 2;
  }
  // GRACE: a note 30-130 ms long, 0.6-2.6 half steps from the next, the next held GR_HOLD times longer or more. With no pick
  // at the next note (one stroke, the teacher's "with the same risha"): the main note is at the grace's stroke with the
  // next note's name. With a pick of its own there: the main note stays where it is struck and the grace goes.
  if (grace) for (let i = 0; i + 1 < N.length; i++) {
    if (!free(i) || !free(i + 1) || !step(M(i), M(i + 1)) || gap(i) < GR_LO || gap(i) > GR_HI || gap(i + 1) < GR_HOLD * gap(i)) continue;
    if (N[i + 1][3] === 'g' && N[i][3] !== 'g') continue;
    if (i > 0 && T(i) - T(i - 1) < GR_BEFORE * gap(i)) continue;   // an ISOLATED short note: the note before it held GR_BEFORE times its length or more (Player 1's quick reH reH do, sol sol la are figures his chart writes as notes)   // an unsure note never displaces a sure one (two made mordents whose return was not written lost their main note)
    const orn = { kind: 'grace', midi: M(i), len: r3(gap(i)) };
    if (picked(i + 1)) { main.set(i + 1, { key: N[i + 1][1], flag: N[i + 1][3], orn: { ...orn, way: 'own' }, span: [T(i) - 0.02, T(i + 1) - 0.005] }); drop.add(i); }
    else { main.set(i, { key: N[i + 1][1], flag: N[i + 1][3], orn: { ...orn, way: 'same' }, span: [T(i), T(i + 1) + 0.03] }); drop.add(i + 1); }
    i++;
  }
  // SOUND: what the written notes cannot show, read inside each stroke (strokeRuns) between the note's own pitch and its
  // nearest written neighbours 0.6-2.6 half steps above and below: a neighbour first, 25-130 ms, then the note held to the
  // stroke's end = a grace in the same stroke (the note keeps its time and name); the note, a neighbour 25-130 ms, the note
  // again = a mordent in the same stroke (a same-name note written for the return without a pick of its own goes); a short
  // first pitch that is the WRITTEN name, then a neighbour held to the end = the note was named after its grace: renamed,
  // unless that neighbour is the note before's pitch (still ringing: a made sol became fa that way).
  if (sound && y) {
    const off = r.offset || 0, used = [...new Set(N.filter((n) => n[3] !== 'g').map((n) => n[1]).filter((k) => mid(k) != null))].map((k) => [k, mid(k)]);
    for (let i = 0; i < N.length; i++) {
      if (!free(i) || N[i][3] === 'g' || inTrem(i)) continue;
      const x = M(i), t0 = st + T(i) + SO_START, t1 = st + T(i) + Math.min(SO_MAX, gap(i) - 0.01); if (t1 - t0 < 0.1) continue;
      const nb = (sg) => used.filter(([, m]) => sg * (m - x) >= ORN_STEP_LO && sg * (m - x) <= ORN_STEP_HI).sort((u, v) => Math.abs(u[1] - x) - Math.abs(v[1] - x))[0];
      const C = [[N[i][1], x], nb(1), nb(-1)].filter(Boolean); if (C.length < 2) continue;
      const R = strokeRuns(y, t0, t1, C.map(([, m]) => m + off)); if (R.length < 2 || R.length > 3) continue;
      const len = (q) => q.b - q.a, toEnd = R[R.length - 1].b >= t1 - 0.03, sw = (R[0].b + R[1].a) / 2 - (st + T(i));
      if (R.length === 2 && toEnd && sw >= SO_LO && sw <= SO_HI && len(R[1]) >= 2 * sw) {
        if (R[0].l !== 0 && R[1].l === 0) main.set(i, { key: N[i][1], flag: N[i][3], orn: { kind: 'grace', midi: C[R[0].l][1], len: r3(sw), way: 'same' } });
        else if (R[0].l === 0 && R[1].l !== 0 && !(i > 0 && near(M(i - 1), C[R[1].l][1]))) main.set(i, { key: C[R[1].l][0], flag: N[i][3], orn: { kind: 'grace', midi: x, len: r3(sw), way: 'same' } });
      } else if (R.length === 2 && toEnd && R[0].l === 0 && R[1].l !== 0 && sw >= 0.04 && t1 - (st + T(i)) - sw >= SO_LO && t1 - (st + T(i)) - sw <= SO_HI + 0.01 && free(i + 1) && N[i + 1][1] === N[i][1] && T(i + 1) - T(i) <= 0.3 && !picked(i + 1)) {
        // the mordent whose return the reader wrote as its own note (same name, no pick): the note, the neighbour to the next
        // written note, then that note = x once with the mordent
        main.set(i, { key: N[i][1], flag: N[i][3], orn: { kind: 'mordent', midi: C[R[1].l][1], len: r3(t1 - (st + T(i)) - sw), way: 'same' } }); drop.add(i + 1);
      } else if (R.length === 3 && R[0].l === 0 && R[2].l === 0 && toEnd) {
        const a1 = (R[0].b + R[1].a) / 2, b1 = (R[1].b + R[2].a) / 2;
        if (a1 - (st + T(i)) >= 0.04 && b1 - a1 >= SO_LO && b1 - a1 <= SO_HI) {
          main.set(i, { key: N[i][1], flag: N[i][3], orn: { kind: 'mordent', midi: C[R[1].l][1], len: r3(b1 - a1), way: 'same' } });
          for (let k = i + 1; k < N.length && T(k) <= T(i) + 0.3; k++) if (free(k) && N[k][1] === N[i][1] && !picked(k)) drop.add(k);
        }
      }
    }
  }
  if (!main.size) return out;
  const L = r.levels, W = r.witnesses, keep = (_, i) => !drop.has(i), spans = [];
  N.forEach((n, i) => {
    const m = main.get(i); if (!m) return;
    const flag = m.flag === 'g' ? 'g' : '';   // 'r' (re-struck) belongs to the dropped stroke's reading
    N[i] = [n[0], m.key, n[2], flag, m.orn];
    spans.push(m.span || [n[0] + 0.005, n[0] + m.orn.len + 0.03]); out.ornAt.push([r3(st + n[0]), m.key, m.orn.kind, m.orn.way, m.orn.midi]);
  });
  r.notes = N.filter(keep); if (Array.isArray(L) && L.length === N.length) r.levels = L.filter(keep); if (Array.isArray(W) && W.length === N.length) r.witnesses = W.filter(keep);
  // The Ear Pass and the after-renames must not write an ornament's notes back as main notes
  const inside = (t) => spans.some(([a, b]) => t >= a && t <= b);
  if (Array.isArray(r.suggestions)) r.suggestions = r.suggestions.filter((s) => !(s.kind === 'ADD' && inside(s.t)));
  if (Array.isArray(r.restrikeAfter)) r.restrikeAfter = r.restrikeAfter.filter((s) => !inside(s.t));
  return out;
}

export function analyze(y, y32, y44, appKeys, progress = () => {}, { y16 = null, crepe = null, neural = null } = {}) {
  const CM = crepe && y16 ? crepeModel(crepe) : null, ccache = new Map();
  const trackWin = (tr, o, nxt, a = 0.025, b = 0.15, minc = 0.25) => {
    if (!tr || !tr.t || !tr.t.length) return NaN;
    const hi = Math.max(o + a + 0.03, Math.min(nxt - 0.005, o + b));
    const pairs = [];
    let lo = 0, hiI = tr.t.length;
    while (lo < hiI) { const mid = (lo + hiI) >> 1; if (tr.t[mid] < o + a) lo = mid + 1; else hiI = mid; }
    for (let k = lo; k < tr.t.length && tr.t[k] <= hi; k++) {
      const m = tr.m[k], c = tr.c[k] ?? 0;
      if (m != null && !isNaN(m) && c >= minc) pairs.push([m, c + 1e-3]);
    }
    if (pairs.length < 2) {
      let lo2 = 0, hi2 = tr.t.length;
      while (lo2 < hi2) { const mid = (lo2 + hi2) >> 1; if (tr.t[mid] < o) lo2 = mid + 1; else hi2 = mid; }
      for (let k = lo2; k < tr.t.length && tr.t[k] <= o + 0.08; k++) {
        const m = tr.m[k], c = tr.c[k] ?? 0;
        if (m != null && !isNaN(m)) pairs.push([m, c + 1e-3]);
      }
    }
    if (!pairs.length) return NaN;
    pairs.sort((x, y) => x[0] - y[0]);
    const tot = pairs.reduce((z, p) => z + p[1], 0);
    let cw = 0;
    for (const p of pairs) { cw += p[1]; if (cw >= tot / 2) return p[0]; }
    return pairs[pairs.length - 1][0];
  };
  const t0 = Date.now();
  // UP_ETA2 (2026-12-11, the upload critic: the page's time left was wrong for minutes): the reading's progress is its
  // share of the TIME a reading takes, never back. The marks below are the mean shares of the reading's stages, timed on
  // four files (a real player, a made copy, one of his takes, noise; each stage's share varies about 2x between them).
  // Only the progress numbers changed: no note, name or time.
  { const report = progress; let most = 0; progress = (f, w) => { most = Math.max(most, Math.min(1, f)); report(most, w); }; }
  let nameSpan = [0.17, 0.45];   // the share the naming loop below fills (the first naming, then the added picks')
  progress(0.01, 'Finding the picks');
  // DRUM_DUM_HPF (2026-12-13, Priority 2): classify scene once upfront (~15 ms). ONLY when steady low-end percussion
  // (darbuka dum, dumRate >= 0.30) is present, high-pass the pitch-tracking copies (pyin, templateScores, sieve) at 110 Hz
  // so 70-90 Hz drum thumps never hijack pitch, tuning, or maqam. Clean solo oud (dumRate = 0.00) is 100% untouched.
  const preScene = OUD_EVENT_GATE ? classifyScene(y, SR) : null;
  const drumDumCut = !!(preScene && preScene.drums && preScene.metrics.dumRate >= 0.30);
  const yPy = drumDumCut ? highPass4(y, SR, 110) : y;
  const y32Py = drumDumCut ? highPass4(y32, 32000, 110) : y32;
  const y44Py = drumDumCut ? highPass4(y44, 44100, 110) : y44;
  const { env, noise } = envelopes(y);
  let ts = noteStarts(env, 0, y.length / SR);
  let fastAdded = []; if (FAST_PICKS.ON) { fastAdded = fastPicks(env, ts, peaks, DETECTORS, FPS, y.length / SR); ts = [...ts, ...fastAdded].sort((a, b) => a - b); }   // FAST_PICKS hook (Builder 11)
  const ts0 = ts.slice();   // today's picks, before any merge (V1R2 adds only away from them)
  if (!ts.length) throw new Error('No oud picks found in this recording.');
  progress(0.035, 'Listening to the pitch');
  const py = pyin(yPy, { fmin: drumDumCut ? 100 : 60, fmax: 900, sr: SR, frame: 2048, hop: 256 });
  const track = { t: Array.from(py.f0, (_, i) => i * 256 / SR), m: Array.from(py.f0, (f) => (f > 0 ? hz2m(f) : NaN)), c: py.vprob };
  progress(0.08, 'Finding the maqam');
  const pm = pyin(y44Py, { fmin: drumDumCut ? 100 : 65, fmax: 900, sr: 44100, frame: 2048, hop: 256 });
  const T = readTuning(ts, track, pm, appKeys), { fits, wp } = T;
  let { win, keys, km, off } = T, shift = T.shift;
  // SOFT_GAP (2026-12-12, the owner's list item 1; form 2): a soft pick only ONE detector catches, inside a long gap
  // between the 2-of-3 picks, is a pick when its treble click rises SG_HF dB (clickDb), pyin hears a pitch there with
  // confidence SG_CONF or more, and that pitch is within SG_TOL half step of a maqam note. Form 1 put it among the picks
  // and moved the naming windows of the notes around it (a take's sol became low sol): now it is only ADDED at the end, as a
  // listen-only note named by that pyin pitch, and nothing else changes; form 3 leaves the moments The Ear Pass has a
  // candidate for to The Ear. false = as before.
  const softGapAt = [];
  if (SOFT_GAP && LAST_LISTS) {
    const one = []; LAST_LISTS.forEach((L, di) => L.forEach((t) => { if (!LAST_LISTS.some((M, dj) => dj !== di && M.some((q) => Math.abs(q - t) <= 0.03))) one.push(t); }));
    for (const c of mono(one, 0.035)) {
      let p = -Infinity, n = Infinity; for (const q of ts) { if (q < c) p = q; else { n = q; break; } }
      if (c - p < SG_CLEAR || n - c < SG_CLEAR || n - p < SG_GAP) continue;
      const cl = clickDb(y, c); if (cl == null || cl < SG_HF) continue;
      const fr = []; for (let i = 0; i < track.t.length; i++) if (track.t[i] >= c + 0.02 && track.t[i] <= Math.min(n, c + 0.12)) fr.push(i);
      const vm = fr.filter((i) => !isNaN(track.m[i])); if (!vm.length || median(fr.map((i) => track.c[i])) < SG_CONF) continue;
      const m = median(vm.map((i) => track.m[i])) - off; let bk = null; for (const k of km) if (Math.abs(k - m) <= SG_TOL && (bk == null || Math.abs(k - m) < Math.abs(bk - m))) bk = k;
      if (bk != null) softGapAt.push([c, bk]);
    }
  }
  progress(0.17, 'Naming the notes');
  let S = templateScores(yPy, ts, km, off);
  // third voter (the browser has no CREPE / PESTO): Three Witnesses' harmonic sieve on the new partials at the pick
  let A = new WAudio(y32Py, off);
  const nameAt = (tl, Sr, wpv, i) => {
    const t = tl[i], row = Sr[i], mu = row.reduce((a, b) => a + b, 0) / row.length, sd = Math.sqrt(row.reduce((a, b) => a + (b - mu) ** 2, 0) / row.length);
    const Z = row.map((v) => (v - mu) / (sd + 1e-9)), votes = new Array(km.length).fill(0), who = {};
    let tz = 0; Z.forEach((z, j) => { if (z > Z[tz]) tz = j; }); votes[tz]++; who.template = km[tz];
    if (!isNaN(wpv.m[i])) { let pj = 0; km.forEach((k, j) => { if (Math.abs(wpv.m[i] - off - k) < Math.abs(wpv.m[i] - off - km[pj])) pj = j; }); votes[pj]++; who.pyin = km[pj]; }
    if (VOTE_SIEVE) {
      const [f, w] = A.peaks(t, i + 1 < tl.length ? tl[i + 1] - t : 0.3);
      if (f.length >= 2) { let sj = 0, best = -Infinity; km.forEach((k, j) => { const v = sieve(f, w, m2hz(k + off)); if (v > best) { best = v; sj = j; } }); votes[sj]++; who.sieve = km[sj]; }
    }
    // CREPE / native CoreML neural pitch voters (CREPE-full, SwiftF0, PESTO) where the acoustic three do not all agree
    const nv = (VOTE_SIEVE ? 3 : 2);
    const nxtT = i + 1 < tl.length ? tl[i + 1] : t + 1;
    const voteMidi = (m, label, weight = 1) => {
      if (isNaN(m)) return;
      let j0 = 0; km.forEach((k, j) => { if (Math.abs(m - off - k) < Math.abs(m - off - km[j0])) j0 = j; });
      votes[j0] += weight; who[label] = km[j0];
    };
    const needExtra = Math.max(...votes) < nv;
    if (neural) {
      if (neural.crepe && (neural.allFrames || needExtra)) voteMidi(trackWin(neural.crepe, t, nxtT), 'crepe', neural.crepeW ?? 1);
      if (neural.swift && (neural.allFrames || needExtra)) voteMidi(trackWin(neural.swift, t, nxtT), 'swift', neural.swiftW ?? 1);
      if (neural.pesto && (neural.allFrames || needExtra)) voteMidi(trackWin(neural.pesto, t, nxtT), 'pesto', neural.pestoW ?? 1);
    }
    if (CM && !(neural && neural.skipCrepe) && needExtra) {
      if (i % 4 === 0) progress(nameSpan[0] + (nameSpan[1] - nameSpan[0]) * i / tl.length, 'Naming the notes');
      voteMidi(crepeWindow(CM, y16, ccache, t, nxtT), 'crepe', 1);
    }
    let b = 0; votes.forEach((v, j) => { if (v + 0.01 * Z[j] > votes[b] + 0.01 * Z[b]) b = j; });
    return { name: keys[b][0], midi: km[b], agree: votes[b] / nv, who };
  };
  let names = ts.map((t, i) => nameAt(ts, S, wp, i));
  if (OCT_TIE_LOW) resolveOctaveTies(ts, names, keys, km);
  // KEY: the notes named in the other reading too; it replaces today's when it writes KEY_SHARE more of the picks
  let keyWritten = null;
  if (T.alt) {
    const has = (m) => KEY_PREF.some((k) => appKeys[k] && Math.abs(appKeys[k].midi - m) <= 0.3), written = (nm) => nm.filter((n) => has(n.midi)).length;
    const before = { win, keys, km, off, shift, S, A, names };
    ({ win, keys, km, off, shift } = T.alt); S = templateScores(yPy, ts, km, off); A = new WAudio(y32Py, off);
    const n2 = ts.map((t, i) => nameAt(ts, S, wp, i));
    if (OCT_TIE_LOW) resolveOctaveTies(ts, n2, keys, km);
    keyWritten = [written(names), written(n2)];
    if (keyWritten[1] - keyWritten[0] >= KEY_SHARE * ts.length) { names = n2; T.altName = null; }   // MAQAM_UNSURE was read for the other key
    else ({ win, keys, km, off, shift, S, A, names } = before);
  }
  // KEY_WITNESS hook (Builder 4): the key from the open strings and the neck, on the first names; a move names the notes again
  if (KEY_WITNESS.ON && KEY_WITNESS.FIRST) { const kw = keyWitness(T, y, SR, ts, names.map((n) => n.midi), { win, keys, km, off, shift }, { scaleKeys, FAMILIES, USUAL_TONICS, FAM_LABEL });
    if (kw) { ({ win, keys, km, off, shift } = kw); S = templateScores(yPy, ts, km, off); A = new WAudio(y32Py, off); names = ts.map((t, i) => nameAt(ts, S, wp, i)); if (OCT_TIE_LOW) resolveOctaveTies(ts, names, keys, km); T.altName = null; } }
  // HOME_SOUND: the maqam named after the home note heard in the sound, among the readings with exactly the same notes
  // (the same pitch classes, quarter tones included); the names of the notes, the keys and the tuning stay as they are
  let homeSound = null;
  if (HOME_SOUND.ON) {
    homeSound = homeFromSound(track, ts, off, HOME_SOUND.QUIET ? quietStarts(y) : null);
    if (homeSound && homeSound.margin >= HOME_SOUND.MARGIN && win.tonic !== homeSound.home) {
      const setOf = (fam, t) => FAMILIES[fam].map((i) => (((t + i) % 12) + 12) % 12).sort((a, b) => a - b).join(',');
      const mine = setOf(win.fam, win.tonic), h = homeSound.home;
      const c = Object.keys(FAMILIES).filter((f) => f !== 'Sikah' && USUAL_TONICS[f] && USUAL_TONICS[f].includes(h) && setOf(f, h) === mine).sort()[0];
      if (c) {   // the old reading becomes the "or" name when the "or" name was the new one (nothing named is lost)
        const was = { fam: win.fam, tonic: win.tonic }; homeSound.from = `${FAM_LABEL(win.fam)} on ${SOLFA[win.tonic]}`; win = { fam: c, tonic: h }; homeSound.moved = true;
        if (!T.altName || (T.altName.tonic === h && FAM_LABEL(T.altName.fam) === FAM_LABEL(c))) T.altName = was;
      }
    }
  }
  // One stroke written twice (2026-11-30, the owner heard "two notes fast, the first is wrong"): two neighbouring picks
  // under 50 ms apart with the same name are one stroke (no player strikes one course that fast; real tremolo is 60 ms
  // and more), so the weaker goes: the lower peak of the complex onset envelope within 2 frames of the pick. Two
  // different names that close (a bass with a melody note) stay. Tuning and maqam were read before this.
  const strength = (t) => { const c = env.complex, i = Math.round(t * FPS); let m = 0; for (let j = Math.max(0, i - 2); j <= Math.min(c.length - 1, i + 2); j++) m = Math.max(m, c[j]); return m; };
  const keep = ts.map(() => true);
  for (let i = 1, j = 0; i < ts.length; i++) {
    if (ts[i] - ts[j] < 0.05 && Math.abs(names[i].midi - names[j].midi) <= 0.3) { if (strength(ts[i]) > strength(ts[j])) { keep[j] = false; j = i; } else keep[i] = false; }
    else j = i;
  }
  let merged = keep.filter((k) => !k).length;
  ts = ts.filter((_, i) => keep[i]); names = names.filter((_, i) => keep[i]);
  // to the app's keys (import_to_song.py key_of: the nearest key within 0.3 half step, in PREF order)
  const keyOf0 = (m, tol = 0.3) => { let best = null; for (const k of PREF) if (appKeys[k] && Math.abs(appKeys[k].midi - m) <= tol && (!best || Math.abs(appKeys[k].midi - m) < Math.abs(appKeys[best].midi - m))) best = k; return best; };
  // HIGH_KEYS: a high maqam note (midi 60 and up) finds its key within HK_TOL
  const keyOf = (m) => keyOf0(m) || (HIGH_KEYS && m >= 60 && km.some((k) => Math.abs(k - m) < 0.01) ? keyOf0(m, HK_TOL) : null);
  const D = ts.map((t, i) => ({ t, key: keyOf(names[i].midi), agree: names[i].agree, octTieLow: !!names[i].octTieLow })).filter((d) => d.key);
  // the picks dropped because their name has no app key: [time, the scale midi it was named] (2026-11-30, for the exam)
  const droppedAt = ts.map((t, i) => [Math.round(t * 1000) / 1000, names[i].midi]).filter(([, m]) => !keyOf(m));
  if (!D.length) throw new Error('No notes on the oud found in this recording.');
  progress(0.45, 'Checking each note');
  const first = D[0].t;
  const wn = D.map((d, i) => ({ t: d.t, g: i + 1 < D.length ? D[i + 1].t - d.t : 0.3, key: d.key, midi: appKeys[d.key].midi }));
  wn.forEach((n, i) => { const c = new Map(); wn.forEach((m, j) => { if (j !== i) c.set(m.key, m.midi); }); n.cand = [...c].map(([key, midi]) => ({ key, midi })).sort((a, b) => a.midi - b.midi || (a.key < b.key ? -1 : 1)); });
  const W = witnesses(A, wn, (f) => progress(0.45 + 0.07 * f, 'Checking each note'));
  const same = (a, b) => a && b && Math.abs(appKeys[a].midi - appKeys[b].midi) <= 0.3;
  const bass = bassBalance(y);
  const notes = [], at = [], liftedAt = new Set(), rescuedAt = new Set(), octTieAt = new Set(); let liftKept = 0, line = 1, inline = 0, lastMain = null, confirmed = 0, low = 0, lifted = 0, byNeighbours = 0, octRunLow = 0;
  D.forEach((d, i) => {
    const t = Math.round((d.t - first) * 1000) / 1000, w = W[i];
    // Octave (fable-method.md section 4 step 4: "keep the octave the pick itself adds"): a bass name (under re, 50) or
    // the note an octave up. Piece 1 of octave v3 (O2b): a struck string renews ALL its partials alike, so the rise of
    // the lower pitch's ODD multiples (3rd and 5th, which the upper note does not have) is compared with the rise of its
    // EVEN ones (2nd and 4th, shared by both octaves). Where the even partials rise 3 dB or more: odd within 6 dB of even =
    // the lower note was struck; odd further under = the upper. Where they do not rise (a string only ringing), the rule
    // until .24 stands: the bass name stays only if its fundamental or 3rd rises 5 dB. (Measured 2026-12-01: made dev test
    // half octave-off 42 -> 34; every tremolo rename toward the truth; the real chart unmoved.)
    const pn = notes.length ? notes[notes.length - 1] : null, pm = pn ? appKeys[pn[1]].midi : 99;
    const bassCut = OCT_RUN_LOW && bass <= BASS_CUT;
    let prevLow = LIFT_KEEP && i > 0 && (pn[3] !== 'g' || bassCut) && d.t - D[i - 1].t <= LIFT_KEEP_GAP && pm < 50 && Math.abs(pm - appKeys[d.key].midi) <= 2.01;
    if (prevLow && !(w && same(w.sieve, d.key) && (same(w.pyin, d.key) || (bassCut && w.pyin && appKeys[w.pyin] && Math.abs(appKeys[w.pyin].midi - appKeys[d.key].midi - 12) <= 0.3)))) prevLow = false;   // its own readers both hear the low key (or pyin 2nd harmonic on bass-cut)
    if (prevLow) for (let k = notes.length - 2; k >= 0 && at[notes.length - 1] - at[k] <= 1.0; k--) {   // not a bass under the tune (LOW's test)
      if (notes[k][3] === 'g' || appKeys[notes[k][1]].midi < 48) continue;
      if (appKeys[notes[k][1]].midi >= pm + 10) prevLow = false;
      break;
    }
    if (appKeys[d.key].midi < 50 && keyOf(appKeys[d.key].midi + 12) && !prevLow) {
      const f0 = m2hz(appKeys[d.key].midi + off), r = (k) => A.rise(k * f0, d.t, wn[i].g), even = (r(2) + r(4)) / 2;
      const up = OCT3_LIFT && even >= 3 ? (r(3) + r(5)) / 2 < even - 6 : Math.max(r(1), r(3)) < 5;
      if (up) { d.key = keyOf(appKeys[d.key].midi + 12); lifted++; liftedAt.add(i); }
    } else if (prevLow && appKeys[d.key].midi < 50) { liftKept++; if (bassCut) rescuedAt.add(d.t); }
    if (d.octTieLow) { rescuedAt.add(d.t); octTieAt.add(d.t); }
    const sure = !!(same(w.sieve, d.key) && same(w.pyin, d.key) && w.rise != null && w.rise >= 5);
    if (sure) confirmed++;
    let ok = sure || (F1_ON && !!same(w.sieve, d.key) && (clickDb(y, d.t) ?? -99) >= F1_CLICK);   // main by the click (F1)
    if (ok && appKeys[d.key].midi < 41) { ok = false; if (sure) low++; }          // the listener cannot hear under فا قرار
    if (i && inline >= 5 && (d.t - D[i - 1].t >= 0.45 || inline >= 14)) { line++; inline = 0; }
    const flag = ok && lastMain === d.key ? 'r' : ok ? '' : 'g';
    if (ok) lastMain = d.key;
    notes.push(flag ? [t, d.key, line, flag] : [t, d.key, line]); at.push(d.t); inline++;
  });
  // Piece 2 of octave v3 with OCT4's witness (count N and rise3, only where the bass is cut): a note an octave from the note before, where the note
  // after has the note before's pitch (or, the last of a run, another pitch class and the note before within 1 s), and
  // whose vote was split or which the lift rule lifted, takes the note before's octave. Left to right, the note before
  // as corrected. (Count N, 2026-12-02: right on all 6 of the owner's marked video notes; wrong on bass-rich charts, so
  // it is gated by the recording's bass balance.)
  if (OCT3_NEIGHBOURS && bass <= BASS_CUT) {
    const mid = (j) => appKeys[notes[j][1]].midi;
    for (let j = 1; j < notes.length; j++) {
      const p = mid(j - 1), m = mid(j), q = j + 1 < notes.length ? mid(j + 1) : null;
      if (Math.abs(Math.abs(m - p) - 12) > 0.3) continue;
      const otherClass = q == null || Math.abs((((q - p) % 12) + 18) % 12 - 6) > 0.3;
      if (!((q != null && Math.abs(q - p) <= 0.3) || (otherClass && at[j] - at[j - 1] <= 1.0))) continue;
      if (!(D[j].agree < 1 || liftedAt.has(j))) continue;
      const lo = Math.min(m, p), r3 = rise3(y, at[j], 3 * m2hz(lo + off)), down = p < m;   // the second witness (OCT4)
      if (down ? r3 < OCT4_BAR : r3 >= OCT4_BAR) continue;
      notes[j][1] = notes[j - 1][1]; byNeighbours++;
      if (down) rescuedAt.add(at[j]);
    }
  }
  if (OCT_RUN_LOW && bass <= BASS_CUT && notes.length > 2) {
    const mid = (j) => appKeys[notes[j][1]].midi, pcOf = (m) => ((Math.round(m) % 12) + 12) % 12;
    for (let passN = 0; passN < 2; passN++) {
      for (let i = 0; i < notes.length;) {
        const pc0 = pcOf(mid(i));
        let j = i;
        while (j + 1 < notes.length && at[j + 1] - at[j] <= 0.8 && pcOf(mid(j + 1)) === pc0) j++;
        let hi = -1;
        for (let k = i; k <= j; k++) { const mk = mid(k); if (mk >= 53 && mk < 62 && mk > hi) hi = mk; }
        const lo = hi > 0 ? hi - 12 : -1, loKey = lo >= 41 && lo < 50 ? keyOf(lo) : null;
        if (loKey) {
          let lowEv = 0, pyinLo = 0, confHi = 0;
          for (let k = i; k <= j; k++) {
            const w = W[k], mk = mid(k);
            const svM = w && w.sieve && appKeys[w.sieve] ? appKeys[w.sieve].midi : -99;
            const pyM = w && w.pyin && appKeys[w.pyin] ? appKeys[w.pyin].midi : -99;
            if (Math.abs(mk - lo) <= 0.3 || Math.abs(svM - lo) <= 0.3 || Math.abs(pyM - lo) <= 0.3) lowEv++;
            if (Math.abs(pyM - lo) <= 0.3) pyinLo++;
            if (notes[k][3] !== 'g' && Math.abs(svM - hi) <= 0.3 && Math.abs(pyM - hi) <= 0.3) confHi++;
          }
          const rlen = j - i + 1;
          if (lowEv > 0 && lowEv >= 0.5 * rlen) {
            let preM = null, postM = null;
            for (let k = i - 1; k >= 0 && at[i] - at[k] <= 1.5; k--) {
              const mk = mid(k);
              if (mk >= 41 && mk < 68 && pcOf(mk) !== pc0) { if (notes[k][3] !== 'g') { preM = mk; break; } if (preM == null) preM = mk; }
            }
            for (let k = j + 1; k < notes.length && at[k] - at[j] <= 1.5; k++) {
              const mk = mid(k);
              if (mk >= 41 && mk < 68 && pcOf(mk) !== pc0) { if (notes[k][3] !== 'g') { postM = mk; break; } if (postM == null) postM = mk; }
            }
            if (preM != null && postM != null) {
              const condA = Math.abs(lo - preM) + Math.abs(lo - postM) <= Math.abs(hi - preM) + Math.abs(hi - postM) - 4;
              const condB = confHi === 0 && rlen >= 2 && preM <= 52.1 && postM <= 52.1 && lowEv >= 0.75 * rlen && pyinLo >= 1;
              if (condA || condB) {
                for (let k = i; k <= j; k++) {
                  if (Math.abs(mid(k) - hi) <= 0.3) { notes[k][1] = loKey; octRunLow++; rescuedAt.add(at[k]); }
                }
              }
            }
          }
        }
        i = j + 1;
      }
    }
  }
  // RESTRIKE: a re-strike of a ringing low string written an octave up moves down (see RESTRIKE_ON)
  let restruck = 0; const renameAt = [];
  if ((RESTRIKE_ON || EAR_RENAME) && bass <= BASS_CUT) {
    for (let j = 1; j < notes.length; j++) {
      if (!(D[j].agree < 1)) continue;
      const m = appKeys[notes[j][1]].midi;
      let i = -1; for (let k = j - 1; k >= 0 && at[j] - at[k] <= RS_WINDOW; k--) if (Math.abs(appKeys[notes[k][1]].midi - (m - 12)) <= 0.3) { i = k; break; }
      if (i < 0) continue;
      if (notes[i][3] === 'g' || !(appKeys[notes[j][1]].string <= 2)) continue;   // try 2: a practice note below; the moved note on string 1 or 2
      const lo = m - 12 + off, now = A.level(lo, at[j] - 0.03, at[j]), then = A.level(lo, at[i] + 0.02, at[i] + 0.1);
      if (!(now >= then - RS_RING)) continue;
      if (!RESTRIKE_ON) { renameAt.push({ at: at[j], from: notes[j][1], to: notes[i][1] }); continue; }   // a candidate for The Ear Pass
      notes[j][1] = notes[i][1]; restruck++;
    }
  }
  // the same check on the written names: the octave rule can lift a note to its neighbour's name (2 in the six uploads)
  for (let i = notes.length - 1; i > 0; i--) {
    if (notes[i][1] === notes[i - 1][1] && at[i] - at[i - 1] < 0.05) { const k = strength(at[i]) > strength(at[i - 1]) ? i - 1 : i; notes.splice(k, 1); at.splice(k, 1); W.splice(k, 1); merged++; }   // witnesses stay one per note
  }
  const levels = strokeLevels(y, at, notes.map((n) => m2hz(appKeys[n[1]].midi + off)));
  if (OCT_RUN_LOW && rescuedAt.size) {
    for (let idx = 0; idx < notes.length; idx++) {
      if (!rescuedAt.has(at[idx]) || notes[idx][3] !== 'g') continue;
      const key = notes[idx][1], w = W[idx], lv = levels[idx];
      if (appKeys[key].midi < 41 || !(w && same(w.sieve, key))) continue;
      const clk = clickDb(y, at[idx]) ?? -99, bj = broadbandJump(y, at[idx]), rs = w.rise ?? -99;
      if (!(clk >= F1_CLICK || (bj >= 3 && (lv == null || lv >= -5)) || (lv != null && lv >= -1 && (rs >= 2.5 || octTieAt.has(at[idx]))))) continue;
      let p = idx - 1; while (p >= 0 && notes[p][3] === 'g') p--;
      notes[idx] = p >= 0 && notes[p][1] === key ? [notes[idx][0], key, notes[idx][2], 'r'] : [notes[idx][0], key, notes[idx][2]];
    }
  }
  // Rule P2: drop the touch before a stroke (see P2_ON). Pairs are read on the written notes as they are; the second
  // note stays as written (time and name). On his 192 bank plucks the first remaining note is then named right more
  // often; inside the songs we hold no pair starts from quiet (the second builder's count).
  let touches = 0, rebase = 0;
  if (P2_ON) {
    const drop = [];
    for (let j = 1; j < notes.length; j++) {
      const a = j - 1;
      if (at[j] - at[a] > P2_GAP || levels[j] == null || levels[a] == null || levels[j] - levels[a] < P2_LOUDER) continue;
      if (a > 0 && at[a] - at[a - 1] <= P2_QUIET) continue;
      const c = clickDb(y, at[a]); if (c == null || c > P2_CLICK) continue;
      // P2_PITCHED (2026-12-12, the owner's list item 3): a pickup with its own pitch (pyin names it) that differs from the
      // next note is a note played before it, not the pick's touch: kept
      if (P2_PITCHED && Math.abs(appKeys[notes[a][1]].midi - appKeys[notes[j][1]].midi) > 0.3 && W[a] && same(W[a].pyin, notes[a][1])) continue;
      drop.push(a);
    }
    for (const a of drop.reverse()) {
      const was = notes[a], nxt = notes[a + 1];
      // the stroke after it was written as a repeat of a main note that is now gone: it is the main note itself
      if (nxt && nxt[3] === 'r' && (was[3] == null || was[3] === 'r') && was[1] === nxt[1]) {
        let k = a - 1; while (k >= 0 && notes[k][3] === 'g') k--;
        if (k < 0 || notes[k][1] !== nxt[1]) nxt.length = 3;
      }
      notes.splice(a, 1); at.splice(a, 1); W.splice(a, 1); levels.splice(a, 1); touches++;
    }
    // the first note dropped: the song starts at the stroke after it (note times are from the first written note)
    if (notes.length && notes[0][0] > 0) { const s0 = notes[0][0]; for (const n of notes) n[0] = Math.round((n[0] - s0) * 1000) / 1000; rebase = s0; }
  }
  progress(0.53, 'Looking for quick notes'); nameSpan = [0.53, 0.62];
  const earAdd = [];   // THE EAR PASS, ADD: candidates for the page (see EAR_ADD, EAR_POOL)
  // V1R2: V1's extra picks, added only (see V1R2_ON)
  let added = 0;
  if (V1R2_ON && notes.length) {
    const base = first + rebase, last = at[at.length - 1];
    const ex = noteStarts(env, 0, y.length / SR, 2, 0.03, true).filter((e) => e >= base && e <= last + 1 && !ts0.some((q) => Math.abs(q - e) < 0.035));
    if (ex.length) {
      const comb = [...ts0, ...ex].sort((u, v) => u - v), S2 = templateScores(yPy, comb, km, off), wp2 = windowPitch(track, comb);
      let cand = ex.map((e) => { const nm = nameAt(comb, S2, wp2, comb.indexOf(e)); return { t: e, key: keyOf(nm.midi) }; }).filter((c) => c.key);
      // a clash with a written note: the new pick goes (35 ms of any written note, or the same name within 50 ms)
      cand = cand.filter((c) => !at.some((q, j) => Math.abs(q - c.t) < 0.035 || (Math.abs(q - c.t) < 0.05 && notes[j][1] === c.key)));
      cand = cand.filter((c, n) => !cand.some((o, m) => m < n && Math.abs(o.t - c.t) < 0.05 && o.key === c.key));
      if (cand.length) {
        // the witnesses read on the written notes and the new ones together (their own tuning read uses every note); only the new ones' are used
        const all = [...at.map((q, j) => ({ t: q, key: notes[j][1], neu: false })), ...cand.map((c) => ({ t: c.t, key: c.key, neu: true }))].sort((u, v) => u.t - v.t);
        const wnA = all.map((d, i) => ({ t: d.t, g: i + 1 < all.length ? all[i + 1].t - d.t : 0.3, key: d.key, midi: appKeys[d.key].midi }));
        wnA.forEach((n, i) => { const c = new Map(); wnA.forEach((m, j) => { if (j !== i) c.set(m.key, m.midi); }); n.cand = [...c].map(([key, midi]) => ({ key, midi })).sort((a, b) => a.midi - b.midi || (a.key < b.key ? -1 : 1)); });
        const WA = witnesses(A, wnA);
        const midLive = median(at.map((q, j) => levelAfter(y, q, m2hz(appKeys[notes[j][1]].midi + off))));
        all.forEach((d, i) => {
          if (!d.neu) return;
          let key = d.key; const w = WA[i], g = wnA[i].g;
          if (appKeys[key].midi < 50 && keyOf(appKeys[key].midi + 12)) {   // the lift rule, as for every note
            const f0 = m2hz(appKeys[key].midi + off), r = (k) => A.rise(k * f0, d.t, g), even = (r(2) + r(4)) / 2;
            const up = OCT3_LIFT && even >= 3 ? (r(3) + r(5)) / 2 < even - 6 : Math.max(r(1), r(3)) < 5;
            if (up) key = keyOf(appKeys[key].midi + 12);
          }
          const pos = at.findIndex((q) => q > d.t), k = pos < 0 ? at.length : pos;
          if ((k > 0 && Math.abs(at[k - 1] - d.t) < 0.05 && notes[k - 1][1] === key) || (k < at.length && Math.abs(at[k] - d.t) < 0.05 && notes[k][1] === key)) return;
          const sure = !!(same(w.sieve, key) && same(w.pyin, key) && w.rise != null && w.rise >= 5);
          let ok = sure || (F1_ON && !!same(w.sieve, key) && (clickDb(y, d.t) ?? -99) >= F1_CLICK);
          if (ok && appKeys[key].midi < 41) ok = false;
          let p = k - 1; while (p >= 0 && notes[p][3] === 'g') p--;
          const flag = ok && p >= 0 && notes[p][1] === key ? 'r' : ok ? '' : 'g', ln = k > 0 ? notes[k - 1][2] : notes[0][2], tt = Math.round((d.t - base) * 1000) / 1000;
          const lv = Math.round(10 * Math.max(-12, Math.min(8, levelAfter(y, d.t, m2hz(appKeys[key].midi + off)) - midLive))) / 10;
          if ((clickDb(y, Math.round(base * 1000) / 1000 + tt) ?? -99) < V1R3_CLICK) {   // V1R3: a pick's click, or nothing is added
            if (EAR_ADD && EAR_POOL && POOL_V1R2 && (!POOL_SIEVE || sieveNames(w, key, appKeys))) earAdd.push({ source: 'V1R2', t: tt, abs: d.t, note: flag ? [tt, key, ln, flag] : [tt, key, ln], level: lv });   // EAR_POOL: The Ear decides
            return;
          }
          notes.splice(k, 0, flag ? [tt, key, ln, flag] : [tt, key, ln]); at.splice(k, 0, d.t); W.splice(k, 0, w); levels.splice(k, 0, lv); added++;
        });
      }
    }
  }
  // LOW: the tune note above a low open string, added (see LOW_ON)
  let lowAdded = 0;
  if (LOW_ON && !drumDumCut) {
    const mid = (j) => appKeys[notes[j][1]].midi, side = (j, dir) => { for (let k = j + dir; k >= 0 && k < notes.length; k += dir) if (mid(k) >= 48 && !(LOW2_ON && notes[k][3] === 'g')) return k; return -1; };
    for (let j = 0; j < notes.length; j++) {
      const m = mid(j); if (m >= 48) continue;
      const a = side(j, -1), b = side(j, 1);
      if (a < 0 || b < 0 || at[j] - at[a] > 1.0 || at[b] - at[j] > 1.0) continue;
      if (notes[a][3] === 'g' || notes[b][3] === 'g' || mid(a) < m + 10 || mid(b) < m + 10) continue;
      const mean = (mid(a) + mid(b)) / 2, d = [12, 19, 24].find((x) => keyOf(m + x) && Math.abs(m + x - mean) <= 7);
      if (d == null) continue;
      const key = keyOf(m + d);
      let p = j - 1; while (p >= 0 && notes[p][3] === 'g') p--;
      const flag = p >= 0 && notes[p][1] === key ? 'r' : '';
      // the tune note first (it is the one to practise), the low string after it at the same time, listen-only
      const lowNote = [notes[j][0], notes[j][1], notes[j][2], 'g'];
      notes[j] = flag ? [notes[j][0], key, notes[j][2], flag] : [notes[j][0], key, notes[j][2]];
      notes.splice(j + 1, 0, lowNote);
      at.splice(j + 1, 0, at[j]); W.splice(j + 1, 0, W[j]); levels.splice(j + 1, 0, levels[j]); lowAdded++; j++;
    }
  }
  // QUIET: notes in near-silence (see QUIET_ON)
  let quiet = 0;
  if (QUIET_ON && notes.length > 1) {
    const yq = sosfilt(FC3_SOS, y), base = first + rebase;
    const bandLv = (t) => {
      const i0 = Math.max(0, Math.round(t * SR)), i1 = Math.min(y.length, Math.round((t + 0.04) * SR)), L = i1 - i0;
      if (L < 16) return -200;
      let n = 1; while (n < L) n <<= 1;
      const p = rfft(y, n, i0, L, hannS(L)), k0 = Math.ceil(80 * n / SR), k1 = Math.min(n >> 1, Math.ceil(4000 * n / SR) - 1);
      let e = 0; for (let k = k0; k <= k1; k++) e += p.re[k] * p.re[k] + p.im[k] * p.im[k];
      return 10 * Math.log10(e / L + 1e-20);
    };
    const lv = at.map(bandLv), top = Math.max(...lv);
    // QUIET_LOCAL (2026-12-11, a review of main, roadmap #14): "quiet" against the loudest written note within
    // QUIET_WIN s, not the whole recording's (a loud passage made a soft passage minutes away read as room noise)
    const topNear = (i) => { if (!QUIET_LOCAL) return top; let m = -Infinity; for (let j = 0; j < lv.length; j++) if (Math.abs(at[j] - at[i]) <= QUIET_WIN && lv[j] > m) m = lv[j]; return m; };
    for (let i = notes.length - 1; i >= 0 && notes.length > 1; i--) {
      if (lv[i] >= topNear(i) - QUIET_DB) continue;
      if (c3At(yq, at[i]) >= FC3_BAR) continue;
      notes.splice(i, 1); at.splice(i, 1); W.splice(i, 1); levels.splice(i, 1); lv.splice(i, 1); quiet++;
    }
    if (quiet && notes.length && notes[0][0] > 0) { const s0 = notes[0][0]; for (const n of notes) n[0] = Math.round((n[0] - s0) * 1000) / 1000; rebase += s0; }
  }
  progress(0.62, 'Looking for quick notes'); nameSpan = [0.62, 0.74];
  // FC3: the near picks, added only, each with C3 >= FC3_BAR (see FC3_ON). Read after V1R2/V1R3: no written note changes.
  // (Run after LOW, merged in .33: LOW reads the notes as it was judged on, and adds no new times, so FC3's candidates
  // are the same; the other order let FC3's listen-only additions block 2 of LOW's chart moments.)
  let addedFC3 = 0;
  if ((FC3_ON || MISS_ON || (EAR_ADD && EAR_POOL)) && notes.length) {
    const base = first + rebase, last = at[at.length - 1];
    const fc3set = FC3_ON || (EAR_ADD && EAR_POOL) ? nearPicks(env) : [], missSet = MISS_ON ? nearPicks(env, MISS_NEAR, false) : [];
    const s1set = EAR_ADD && EAR_POOL && EAR_S1 ? nearPicks(env, S1_NEAR, false, 1).filter((e) => !fc3set.some((q) => Math.abs(q - e) < 0.035) && !missSet.some((q) => Math.abs(q - e) < 0.035)) : [];
    const ex2 = (FC3_ON ? fc3set : [...fc3set, ...missSet.filter((e) => !fc3set.some((q) => Math.abs(q - e) < 0.035)), ...s1set].sort((u, v) => u - v)).filter((e) => e >= base && e <= last + 1 && !ts0.some((q) => Math.abs(q - e) < 0.035) && !at.some((q) => Math.abs(q - e) < 0.035));
    if (ex2.length) {
      const yb = sosfilt(FC3_SOS, y);
      const fast = (e) => {   // MISS: inside fast playing, and not a double of a written note
        let p = -Infinity, other = false;
        for (const q of at) { if (q < e && q > p) p = q; }
        for (const q of at) if (q !== p && Math.abs(q - e) <= MISS_SPAN) other = true;
        return e - p >= MISS_GAP_LO && e - p <= MISS_GAP_HI && other && !at.some((q) => Math.abs(q - e) < MISS_CLEAR);
      };
      const isS1 = (e) => s1set.includes(e);
      const keep = ex2.filter((e) => isS1(e) ? (clickDb(y, e) ?? -99) >= F1_CLICK : (FC3_ON || fc3set.includes(e) || fast(e)) && c3At(yb, e) >= FC3_BAR);
      if (keep.length) {
        const comb = [...new Set([...ts0, ...at, ...keep])].sort((u, v) => u - v), S2 = templateScores(yPy, comb, km, off), wp2 = windowPitch(track, comb);
        let cand = keep.map((e) => { const nm = nameAt(comb, S2, wp2, comb.indexOf(e)); return { t: e, key: keyOf(nm.midi) }; }).filter((c) => c.key);
        cand = cand.filter((c) => !at.some((q, j) => Math.abs(q - c.t) < 0.035 || (Math.abs(q - c.t) < 0.05 && notes[j][1] === c.key)));
        cand = cand.filter((c, n) => !cand.some((o, m) => m < n && Math.abs(o.t - c.t) < 0.05 && o.key === c.key));
        if (cand.length) {
          const all = [...at.map((q, j) => ({ t: q, key: notes[j][1], neu: false })), ...cand.map((c) => ({ t: c.t, key: c.key, neu: true }))].sort((u, v) => u.t - v.t);
          const wnA = all.map((d, i) => ({ t: d.t, g: i + 1 < all.length ? all[i + 1].t - d.t : 0.3, key: d.key, midi: appKeys[d.key].midi }));
          wnA.forEach((n, i) => { const c = new Map(); wnA.forEach((m, j) => { if (j !== i) c.set(m.key, m.midi); }); n.cand = [...c].map(([key, midi]) => ({ key, midi })).sort((a, b) => a.midi - b.midi || (a.key < b.key ? -1 : 1)); });
          const WA = witnesses(A, wnA);
          const midLive = median(at.map((q, j) => levelAfter(y, q, m2hz(appKeys[notes[j][1]].midi + off))));
          all.forEach((d, i) => {
            if (!d.neu) return;
            let key = d.key; const w = WA[i], g = wnA[i].g;
            if (appKeys[key].midi < 50 && keyOf(appKeys[key].midi + 12)) {
              const f0 = m2hz(appKeys[key].midi + off), r = (k) => A.rise(k * f0, d.t, g), even = (r(2) + r(4)) / 2;
              const up = OCT3_LIFT && even >= 3 ? (r(3) + r(5)) / 2 < even - 6 : Math.max(r(1), r(3)) < 5;
              if (up) key = keyOf(appKeys[key].midi + 12);
            }
            const pos = at.findIndex((q) => q > d.t), k = pos < 0 ? at.length : pos;
            if ((k > 0 && Math.abs(at[k - 1] - d.t) < 0.05 && notes[k - 1][1] === key) || (k < at.length && Math.abs(at[k] - d.t) < 0.05 && notes[k][1] === key)) return;
            const sure = !!(same(w.sieve, key) && same(w.pyin, key) && w.rise != null && w.rise >= 5);
            let ok = sure || (F1_ON && !!same(w.sieve, key) && (clickDb(y, d.t) ?? -99) >= F1_CLICK);
            if (ok && appKeys[key].midi < 41) ok = false;
            let p = k - 1; while (p >= 0 && notes[p][3] === 'g') p--;
            const flag = ok && p >= 0 && notes[p][1] === key ? 'r' : ok ? '' : 'g', ln = k > 0 ? notes[k - 1][2] : notes[0][2], tt = Math.round((d.t - base) * 1000) / 1000;
            const lv = Math.round(10 * Math.max(-12, Math.min(8, levelAfter(y, d.t, m2hz(appKeys[key].midi + off)) - midLive))) / 10;
            if (EAR_ADD && (!FC3_ON || EAR_POOL)) { const fc3 = fc3set.some((q) => Math.abs(q - d.t) < 0.001), s1 = s1set.some((q) => Math.abs(q - d.t) < 0.001); if ((fc3 || s1) && POOL_SIEVE && !sieveNames(w, key, appKeys)) return; earAdd.push({ source: fc3 ? 'FC3' : s1 ? 'S1' : 'MISS', t: tt, abs: d.t, note: flag ? [tt, key, ln, flag] : [tt, key, ln], level: lv }); return; }   // for the page's ear
            notes.splice(k, 0, flag ? [tt, key, ln, flag] : [tt, key, ln]); at.splice(k, 0, d.t); W.splice(k, 0, w); levels.splice(k, 0, lv); addedFC3++;
          });
        }
      }
    }
  }
  progress(0.74, 'Finding the tremolos');
  // TREM_SPAN: the tremolo spans, beside the notes (see TREM_SPAN)
  let attack2 = 0;
  if (ATTACK2 && notes.length) {
    const own = [...new Set(notes.map((n) => n[1]))].filter((k) => appKeys[k]), base2 = first + rebase;
    const mainAt = at.filter((q, k) => notes[k][3] !== 'g'), peak20 = (t0) => { let b = -200; for (let d = 0; d < 0.1 - 1e-9; d += 0.005) { const i0 = Math.round((t0 + d) * SR), i1 = i0 + Math.round(0.02 * SR); let e = 0, c = 0; for (let i = Math.max(0, i0); i < Math.min(y.length, i1); i++) { e += y[i] * y[i]; c++; } if (c) b = Math.max(b, 10 * Math.log10(e / c + 1e-18)); } return b; };   // A2_LOUD's measure
    for (const t of strokeAttacks(y)) {
      if (at.some((q) => Math.abs(q - t) <= 0.06)) continue;
      const f = A.pyinF0(t + 0.02, 0.14); if (!Number.isFinite(f) || f <= 0) continue;
      const m = hz2m(f) - off; let key = null, bd = 0.5;
      for (const k of own) { const d = Math.abs(appKeys[k].midi - m); if (d <= bd) { bd = d; key = k; } }
      if (!key || (SUBHARM_GUARD && appKeys[key].midi < 41) || notes.some((n, k) => appKeys[n[1]] && Math.abs((((appKeys[n[1]].midi - appKeys[key].midi) % 12) + 12) % 12) < 0.3 && Math.abs(at[k] - t) <= 0.12)) continue;   // the veto by PITCH CLASS: a note of that key in any octave within 0.12 s (the Arabic video's reH / re at 1.509 s)
      const f0 = m2hz(appKeys[key].midi + off);
      if (!(bandRise(y, t, f0) >= 6 && bandRise(y, t, 2 * f0) >= 6)) continue;
      if (A2_LOUD) { const nb = mainAt.filter((q) => Math.abs(q - t) > 0.05 && Math.abs(q - t) <= 3).map(peak20).sort((u, v) => u - v); if (nb.length && peak20(t) < nb[nb.length >> 1] - 5) continue; }
      const pos = at.findIndex((q) => q > t), k = pos < 0 ? at.length : pos, tt = Math.round((t - base2) * 1000) / 1000, ln = k > 0 ? notes[k - 1][2] : notes[0][2];
      notes.splice(k, 0, [tt, key, ln]); at.splice(k, 0, t); levels.splice(k, 0, k > 0 ? levels[k - 1] : 0); if (W.length >= k) W.splice(k, 0, { sieve: null, pyin: null, rise: null }); attack2++;
    }
  }
  const tremolo = [];
  if (TREM_SPAN && notes.length) {
    const base = first + rebase;
    const long = tremoloSpans(y);
    for (const sp of long) {
      let j = -1; for (let i = 0; i < at.length; i++) if (at[i] <= sp.a + 0.05) j = i;   // the note held into the span
      if (j < 0) continue;
      const t0 = sp.a - at[j] <= 0.15 ? at[j] : sp.a;
      tremolo.push({ t0: Math.round((t0 - base) * 1000) / 1000, t1: Math.round((sp.b - base) * 1000) / 1000, midi: appKeys[notes[j][1]].midi, key: notes[j][1], rate: Math.round(sp.rate * 100) / 100 });
    }
    if (TREM_RUNS) {   // short spans over runs of the same written note (see TREM_RUNS)
      for (let i = 0; i < notes.length;) {
        let j = i; while (j + 1 < notes.length && notes[j + 1][1] === notes[i][1] && at[j + 1] - at[j] <= TREM_RUN_GAP) j++;
        if (j > i) {
          const a = at[i], b = at[j] + (at[j] - at[j - 1]), bt = runBeat(long.e, a, b);
          const inside = tremolo.some((sp) => a - base >= sp.t0 - 0.03 && a - base <= sp.t1);
          if ((bt.st >= TREM_RUN_STRENGTH || (TREM_RUNS3 && j - i >= 2)) && !inside) tremolo.push({ t0: Math.round((a - base) * 1000) / 1000, t1: Math.round(((bt.st >= TREM_RUN_STRENGTH ? b : at[j] + 0.05) - base) * 1000) / 1000, midi: appKeys[notes[i][1]].midi, key: notes[i][1], rate: Math.round(bt.rate * 100) / 100, run: j - i + 1 });
        }
        i = j + 1;
      }
      tremolo.sort((u, v) => u.t0 - v.t0);
    }
    if (TREM_COUNT && tremolo.length) {
      const A = trebleAttacks(y);
      for (const sp of tremolo) {
        const s = A.filter((t) => t >= sp.t0 + base - 0.02 && t <= sp.t1 + base);
        sp.beat = sp.rate; sp.count = s.length;
        if (s.length) sp.start = Math.round((s[0] - base) * 1000) / 1000;
        if (s.length >= 2 && s[s.length - 1] > s[0]) sp.rate = Math.round((s.length - 1) / (s[s.length - 1] - s[0]) * 100) / 100;
        if (TREM_STROKES && s.length) {
          const w0 = at.find((q, j) => Math.abs(appKeys[notes[j][1]].midi - sp.midi) < 0.3 && q >= sp.t0 + base - 0.03 && q <= sp.t1 + base + 0.03);
          const L0 = bandLevel(y, w0 ?? s[0]);   // against the span's first WRITTEN stroke, whose strength the player starts from
          sp.times = s.map((t) => Math.round((t - base) * 1000) / 1000);
          sp.gains = s.map((t) => Math.round(Math.min(1.5, Math.max(0.3, 10 ** ((bandLevel(y, t) - L0) / 20))) * 1000) / 1000);
        }
        const want = sp.beat ? Math.floor((sp.t1 - sp.t0) * sp.beat) + 1 : 0;
        if (TREM_BEATFILL && !sp.run && sp.t1 - sp.t0 >= 1 && want >= 4 && s.length < want / 2) {
          const g = Array.from({ length: want }, (_, i) => sp.t0 + base + i / sp.beat), L0 = bandLevel(y, g[0]);
          sp.count = want; sp.rate = sp.beat; sp.start = sp.t0; sp.from = 'beat';
          if (TREM_STROKES) { sp.times = g.map((t) => Math.round((t - base) * 1000) / 1000); sp.gains = g.map((t) => Math.round(Math.min(1.5, Math.max(0.3, 10 ** ((bandLevel(y, t) - L0) / 20))) * 1000) / 1000); }
        }
      }
    }
  }
  if (TREM_ONE && TREM_SPAN && notes.length) {
    const base = first + rebase, atkInfo = strokeAttacksInfo(y), Atk = atkInfo.t, AtkI = atkInfo.items, atkE = atkInfo.e, atkH = atkInfo.h;
    const TREM_OCT_F0 = true, TREM_HALF_GUARD = true, TREM_EDGE_TRIM = true, TREM_MID_HALF = true, TREM_FAST_TRAIN = true;
    const nearIdx = (t, tol) => { let lo = 0, hi = Atk.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (Atk[m] < t) lo = m + 1; else hi = m; } let b = -1; for (const k of [lo - 1, lo]) if (k >= 0 && k < Atk.length && Math.abs(Atk[k] - t) <= tol && (b < 0 || Math.abs(Atk[k] - t) < Math.abs(Atk[b] - t))) b = k; return b; };
    const near = (t, tol) => { const k = nearIdx(t, tol); return k >= 0 ? Atk[k] : null; };
    const spanF0Db = (midi, a, b) => {
      const f = m2hz(midi + off), i0 = Math.max(0, Math.round((a + 0.02) * SR)), i1 = Math.min(y.length, Math.round(Math.max(a + 0.12, b) * SR));
      const win = Math.round(0.04 * SR), hop = Math.round(0.02 * SR); if (i1 - i0 < win) return -120;
      const w = 2 * Math.PI * f / SR, c = 2 * Math.cos(w); let sum = 0, cnt = 0;
      for (let s = i0; s + win <= i1; s += hop) {
        let q1 = 0, q2 = 0;
        for (let k = 0; k < win; k++) { const hw = 0.5 - 0.5 * Math.cos(2 * Math.PI * k / (win - 1)); const q0 = c * q1 - q2 + y[s + k] * hw; q2 = q1; q1 = q0; }
        sum += (q1 * q1 + q2 * q2 - q1 * q2 * c) / (win * win); cnt++;
      }
      return cnt ? 10 * Math.log10(sum / cnt + 1e-18) : -120;
    };
    const trains = [];
    const checkMidHalf = (a0, b0, P0) => {
      if (!TREM_MID_HALF || P0 < 0.092 || P0 > 0.165) return P0;
      const sub = AtkI.filter((x) => x.t >= a0 - 0.03 && x.t <= b0 + 0.03);
      if (sub.length < 4) return P0;
      const topH = Math.max(...sub.map((x) => x.db));
      let checked = 0, midHit = 0; const midDbs = [];
      for (let i = 0; i + 1 < sub.length; i++) {
        const g = sub[i + 1].t - sub[i].t; if (g < 0.8 * P0 || g > 1.25 * P0) continue;
        checked++;
        const ia = Math.round(sub[i].t * SR / atkH), ib = Math.round(sub[i + 1].t * SR / atkH), im = (ia + ib) / 2, hw = 0.22 * (ib - ia);
        let bi = -1; for (let j = Math.max(1, Math.ceil(im - hw)); j <= Math.min(atkE.length - 2, Math.floor(im + hw)); j++) if (bi < 0 || atkE[j] > atkE[bi]) bi = j;
        if (bi > 0 && atkE[bi] >= atkE[bi - 1] && atkE[bi] >= atkE[bi + 1]) {
          let lo = Infinity; for (let j = ia; j <= bi; j++) lo = Math.min(lo, atkE[j]);
          const nbMin = Math.min(sub[i].db, sub[i + 1].db);
          if (atkE[bi] - lo >= 1.5 && atkE[bi] >= nbMin - 7) { midHit++; midDbs.push(atkE[bi]); }
        }
      }
      return checked >= 3 && midHit >= 0.75 * checked && midDbs.length && median(midDbs) >= topH - 8 ? P0 / 2 : P0;
    };
    if (TREM_GRID && Atk.length >= 4) for (let w0 = Atk[0]; w0 <= Atk[Atk.length - 1]; w0 += 0.375) {
      const WnI = AtkI.filter((x) => x.t >= w0 && x.t < w0 + 1.5); if (WnI.length < 4) continue;
      const Wn = WnI.map((x) => x.t), f0 = Wn[0], l0 = Wn[Wn.length - 1];
      const topW = Math.max(...WnI.map((x) => x.db));
      let best = null;
      for (let Pm = 42; Pm <= 200; Pm++) {
        const P = Pm / 1000, tol = 0.3 * P;
        for (let ph = 0; ph < P; ph += 0.002) {
          let hit = 0, empty = 0, k = 0;
          for (let g = w0 + ph; g < w0 + 1.5; g += P) {
            while (k < Wn.length && Wn[k] < g - tol) k++;
            if (k < Wn.length && Math.abs(Wn[k] - g) <= tol) {
              const x = WnI[k];
              hit += TREM_HALF_GUARD ? (x.db < topW - 14 ? 0.1 : x.rise < 10 && x.db < topW - 8 ? 0.2 : 1) : 1;
            } else if (g > f0 && g < l0) empty++;
          }
          const sc = hit - 0.5 * empty; if (!best || sc > best.sc) best = { sc, P, ph };
        }
      }
      let P = best.P, ph = best.ph;
      // TREM_HALF_GUARD: reject 2x harmonic lock when one parity holds strong real picks and the other holds weak resonant ripples
      if (TREM_HALF_GUARD && 2 * P <= 0.220) {
        const tol = 0.3 * P, ev = [], od = []; let ne = 0, no = 0, si = 0;
        for (let g = w0 + ph; g < w0 + 1.5; g += P, si++) {
          if (g < f0 - tol || g > l0 + tol) continue;
          const m = WnI.find((x) => Math.abs(x.t - g) <= tol);
          if (si % 2 === 0) { ne++; if (m) ev.push(m); } else { no++; if (m) od.push(m); }
        }
        const stat = (arr, n) => ({ rate: n ? arr.length / n : 0, rise: arr.length ? median(arr.map((x) => x.rise)) : 0, db: arr.length ? median(arr.map((x) => x.db)) : -120 });
        const se = stat(ev, ne), so = stat(od, no);
        const [hi, lo, shift] = se.db >= so.db ? [se, so, 0] : [so, se, P];
        if (hi.rate >= 0.85 && hi.rise >= 15 && (lo.db < hi.db - 14 || (lo.rate < 0.70 && lo.rise < 10 && lo.db < hi.db - 7))) { P *= 2; ph = (ph + shift) % P; }
      }
      let tol = 0.3 * P;
      let anchor = Wn[0], ad = Infinity;
      for (const t of Wn) { const d = Math.abs(((t - w0 - ph) % P + P) % P); const dd = Math.min(d, P - d); if (dd < ad) { ad = dd; anchor = t; } }
      const walk = (dir) => { const hits = []; let g = anchor, last3 = [1, 1, 1];
        for (;;) { g += dir * P; const a = near(g, tol); last3 = [...last3.slice(1), a !== null ? 1 : 0]; if (a !== null) { hits.push(a); g = a; } if (last3.reduce((u, v) => u + v, 0) < 2 || g < 0 || g > Atk[Atk.length - 1] + P) break; }
        return hits; };
      let H = [...walk(-1).reverse(), anchor, ...walk(1)];
      if (H.length >= 4) {   // (A) the period from the WHOLE train, the walk repeated once with it (the second builder's port)
        const idx = H.map((t) => Math.round((t - H[0]) / P)), gs = [];
        for (let i = 0; i + 1 < H.length; i++) if (idx[i + 1] > idx[i]) gs.push((H[i + 1] - H[i]) / (idx[i + 1] - idx[i]));
        if (gs.length) { P = median(gs); tol = 0.3 * P; H = [...walk(-1).reverse(), anchor, ...walk(1)]; }
      }
      if (H.length < 4) continue;
      if (TREM_HALF_GUARD && 2 * P <= 0.220) {
        const hI = H.map((t) => { const k = nearIdx(t, 0.01); return k >= 0 ? AtkI[k] : { t, db: -60, rise: 6 }; });
        const ev = [], od = [];
        hI.forEach((x) => { const slot = Math.round((x.t - H[0]) / P); if (slot % 2 === 0) ev.push(x); else od.push(x); });
        const nSlots = Math.round((H[H.length - 1] - H[0]) / P) + 1, ne = Math.ceil(nSlots / 2), no = Math.floor(nSlots / 2);
        const stat = (arr, n) => ({ rate: n ? arr.length / n : 0, rise: arr.length ? median(arr.map((x) => x.rise)) : 0, db: arr.length ? median(arr.map((x) => x.db)) : -120 });
        const se = stat(ev, ne), so = stat(od, no);
        const [hi, lo] = se.db >= so.db ? [se, so] : [so, se];
        if (hi.rate >= 0.85 && hi.rise >= 15 && (lo.db < hi.db - 14 || (lo.rate < 0.70 && lo.rise < 10 && lo.db < hi.db - 7))) {
          const keep = se.db >= so.db ? ev : od;
          if (keep.length >= 4) { P *= 2; H = keep.map((x) => x.t); }
        }
      }
      const a = H[0], b = H[H.length - 1], n = Math.round((b - a) / P) + 1;
      // (B) of overlapping trains the one with MORE strong hits is kept (a noisy 2x harmonic never replaces a clean 1x train)
      const tr = Array.from({ length: n }, (_, i) => a + i * (b - a) / Math.max(1, n - 1)); tr.hits = H.length; tr.P = P;
      const topTr = Math.max(...H.map((t) => { const k = nearIdx(t, 0.01); return k >= 0 ? AtkI[k].db : -120; }));
      tr.score = TREM_HALF_GUARD ? H.reduce((s, t) => { const k = nearIdx(t, 0.01); const x = k >= 0 ? AtkI[k] : { db: -120, rise: 0 }; return s + (x.db < topTr - 14 ? 0.1 : x.rise < 10 && x.db < topTr - 8 ? 0.2 : 1); }, 0) : H.length;
      const ov = trains.filter((T) => Math.min(b, T[T.length - 1]) - Math.max(a, T[0]) > 0);
      if (!ov.length) trains.push(tr);
      else if (ov.every((T) => tr.score > T.score)) { for (const T of ov) trains.splice(trains.indexOf(T), 1); trains.push(tr); }
    }
    trains.sort((u, v) => u[0] - v[0]);
    const fam = (m, k) => { const d = (((m - k) % 12) + 12) % 12; return d < 0.3 || d > 11.7 || (TREM_SPLIT ? Math.abs(m - k - 19) < 0.3 : m > k && Math.abs(d - 7) < 0.3); };   // FAM19: the twelfth is 19 above (a plain fifth made the Arabic video's re-la melody at 53.77 s a 're tremolo')
    const inSpan = (a, b) => { const inn = []; at.forEach((q, k) => { if (q >= a - 0.03 && q <= b + 0.03) inn.push(k); }); return inn; };
    const nameOf = (a, b, inn) => {   // one name for the whole stretch, and the notes of its family inside it
      const cnt = new Map(); inn.forEach((k) => cnt.set(notes[k][1], (cnt.get(notes[k][1]) || 0) + 1));
      const top = [...cnt].sort((u, v) => v[1] - u[1])[0][0], cs = new Map();
      for (const [k] of cnt) for (const dm of [0, 12, -12]) { const q = keyOf(appKeys[k].midi + dm); if (q) cs.set(q, appKeys[q].midi); }
      const g = Math.min(2, Math.max(0.4, b - a)), w = witnesses(A, [{ t: a, g, key: top, midi: appKeys[top].midi, cand: [...cs].map(([key, midi]) => ({ key, midi })) }])[0];
      let name = (w && w.sieve) || top;
      {
        const opts = [-24, -12, 0, 12, 24].map((d) => keyOf(appKeys[name].midi + d)).filter((k) => k && appKeys[k].midi >= 41).sort((u, v) => appKeys[u].midi - appKeys[v].midi);
        let pickedOct = null;
        if (TREM_OCT_F0 && opts.length > 1) {
          // Acoustic fundamental check: a true low string has f0 within 14 dB of 2*f0; a mid/high string has <-15 dB at f0/2.
          // On extreme bass-cut clips (bass <= -18), still allow dropping DOWN if f0 is real, but avoid lifting a written low note blindly.
          const f0s = opts.map((k) => spanF0Db(appKeys[k].midi, a, b));
          for (let q = 0; q < opts.length; q++) {
            if (q + 1 >= opts.length || f0s[q] >= f0s[q + 1] - 14) { pickedOct = opts[q]; break; }
          }
          if (pickedOct && bass <= -18 && appKeys[top].midi < 50 && appKeys[pickedOct].midi > appKeys[top].midi) pickedOct = null;
        }
        if (pickedOct) {
          name = pickedOct;
        } else {
          const isMain = (k) => notes[k][3] !== 'g' && (at[k] < a - 0.03 || at[k] > b + 0.03);
          let pre = -1, post = -1; at.forEach((q, k) => { if (isMain(k) && q < a && q >= a - 2) pre = k; if (post < 0 && isMain(k) && q > b && q <= b + 2) post = k; });
          if (pre >= 0 && post >= 0) {
            const cost = (k) => Math.abs(appKeys[k].midi - appKeys[notes[pre][1]].midi) + Math.abs(appKeys[k].midi - appKeys[notes[post][1]].midi);
            name = opts.sort((u, v) => cost(u) - cost(v))[0];
          } else {   // no melody on both sides: the octave most strokes were written in
            const byOct = new Map(); inn.forEach((k) => { const q = opts.find((o) => Math.abs(appKeys[o].midi - appKeys[notes[k][1]].midi) < 0.3); if (q) byOct.set(q, (byOct.get(q) || 0) + 1); });
            if (byOct.size) name = [...byOct].sort((u, v) => v[1] - u[1])[0][0];
          }
        }
      }
      const nm = appKeys[name].midi, mine = inn.filter((k) => fam(appKeys[notes[k][1]].midi, nm));
      return { name, nm, mine };
    };
    const made = [];
    const mainsT = []; at.forEach((q, k) => { if (notes[k][3] !== 'g') mainsT.push(q); });
    const surRate = (t0r, t1r) => mainsT.filter((t) => (t >= t0r - 1.5 && t < t0r - 0.03) || (t > t1r + 0.03 && t <= t1r + 1.5)).length / 3;
    const pcIs = (x, m) => { const d = (((x - m) % 12) + 12) % 12; return d < 0.3 || d > 11.7; };
    for (let T of trains) {
      let a = T[0], b = T[T.length - 1]; const inn = inSpan(a, b);
      if (!inn.length) continue;
      if (TREM_SPLIT) {   // the second builder's SHORT REAL TREMOLOS (grid_port.py GRID_SPLIT FAM19R GRID_FAST)
        const P = T.P || (b - a) / Math.max(1, T.length - 1), IN = inn.map((k) => ({ k, t: at[k], m: appKeys[notes[k][1]].midi })).sort((u, v) => u.t - v.t);
        const wide = (x, m) => pcIs(x, m) || pcIs(x - 7, m), made0 = made.length;   // (a) the run is walked with the WIDE family (pitch class, or 7 mod 12)
        for (let i = 0; i < IN.length;) {
          let j = i; const infam = (k) => wide(IN[k].m, IN[i].m) || wide(IN[i].m, IN[k].m);
          for (;;) { if (j + 1 < IN.length && infam(j + 1)) j++; else if (j + 2 < IN.length && infam(j + 2) && (notes[IN[j + 1].k][3] === 'g' || (j + 3 < IN.length && infam(j + 3)))) j += 2; else break; }   // a run goes on through one stray 'g' note, or a main stray note only if 2+ family notes continue after it
          let nf = 0; for (let k = i; k <= j; k++) if (infam(k)) nf++;
          let ok = true, Pseg = P, i0 = i, j0 = j, sr0 = 0;
          if (nf >= 4) {   // FAM19R: the family from the run's LOWEST family note (never an arbitrary stray note stepped over by j+=2)
            const seg = IN.slice(i, j + 1), famSeg = seg.filter((_, idx) => infam(i + idx));
            const lo = Math.min(...(famSeg.length ? famSeg : seg).map((x) => x.m)), isFifth = (m) => pcIs(m - 7, lo);
            const core = seg.filter((x) => pcIs(x.m, lo) || Math.abs(x.m - lo - 19) < 0.3 || (isFifth(x.m) && x.m - lo >= 18.7)).length;
            const fifth = seg.filter((x) => isFifth(x.m) && x.m - lo < 18.7).length;
            if (TREM_EDGE_TRIM) {
              while (j0 - i0 >= 4) { const nextA = Atk.find((t) => t > IN[i0].t + 0.04); if (nextA && nextA - IN[i0].t > Math.max(0.22, 2.1 * P)) i0++; else break; }
              while (j0 - i0 >= 4) { let prevA = null; for (let q = Atk.length - 1; q >= 0; q--) if (Atk[q] < IN[j0].t - 0.04) { prevA = Atk[q]; break; } if (prevA && IN[j0].t - prevA > Math.max(0.22, 2.1 * P)) j0--; else break; }
            }
            const subA = Atk.filter((t) => t >= IN[i0].t - 0.03 && t <= IN[j0].t + 0.03);
            if (subA.length >= 4 && (IN[i0].t - a > 0.8 || b - IN[j0].t > 0.8)) {
              const gs = subA.slice(1).map((t, k) => t - subA[k]).filter((g) => g >= 0.04 && g <= 0.22);
              if (gs.length >= 3 && Math.abs(median(gs) - P) / P > 0.15) Pseg = median(gs);
            }
            Pseg = checkMidHalf(IN[i0].t, IN[j0].t, Pseg);
            const t0r = IN[i0].t, t1r = IN[j0].t, rr = (j0 - i0) / Math.max(1e-3, t1r - t0r), sr = surRate(t0r, t1r), gr = 1 / Pseg;
            sr0 = sr;
            // Only count a low +7 st fifth as part of a monotone tremolo when it is a minor stray (<=25%), never an alternating melody (e.g. laL <-> miN)
            const lowFifthOk = Math.max(rr, gr) >= 7 && fifth <= 0.25 * Math.max(1, core + fifth);
            nf = core + (lowFifthOk ? fifth : 0);
            const slowRealOk = gr < 11 ? rr >= 0.55 * gr : rr >= 0.22 * gr;
            const fastMelOk = slowRealOk && (sr < 3.0 || (gr < 11 ? rr >= Math.max(0.62 * gr, 1.25 * sr) : rr >= 0.35 * gr));
            ok = gr >= 4.85 && fastMelOk && (gr >= 1.8 * sr || (Math.max(rr, gr) >= 1.6 * sr && rr >= 1.35 * sr));
          }
          if ((nf >= 5 || (TREM_FAST_TRAIN && nf === 4 && 1 / Pseg >= 13 && (sr0 < 3.0 || (j0 - i0) / Math.max(1e-3, IN[j0].t - IN[i0].t) >= 11))) && ok) {   // its span: first to last note +- 0.3 P (not beyond the train); count = length / P + 1; rate = 1 / P
            const seg2 = IN.slice(i0, j0 + 1), pcs = new Map(); seg2.forEach((x) => { const c = ((Math.round(x.m * 2) / 2) % 12 + 12) % 12; pcs.set(c, (pcs.get(c) || 0) + 1); });
            const topPc = [...pcs].sort((u, v) => v[1] - u[1])[0][0], topK = seg2.filter((x) => pcIs(x.m, topPc)).map((x) => x.k);   // named among the octaves of its most common written pitch class (the Arabic 21.8-25.1 s run, do 13 / si 6, was named si)
            let a1 = Math.max(a, IN[i0].t - 0.3 * Pseg), b1 = Math.min(b, IN[j0].t + 0.3 * Pseg);
            if (TREM_EDGE_TRIM) {
              const preA = Atk.find((t) => t >= a - 0.01 && t < IN[i0].t - 0.5 * Pseg && IN[i0].t - t <= 1.10 * Pseg && !at.some((q) => Math.abs(q - t) < 0.04));
              if (preA != null) a1 = Math.min(a1, preA);
              if (1 / Pseg >= 12) { let kPrev = IN[i0].k - 1; while (kPrev >= 0 && a1 - at[kPrev] <= 0.25 && pcIs(appKeys[notes[kPrev][1]].midi, topPc)) { a1 = at[kPrev]; kPrev--; } }
            }
            const n1 = Math.round((b1 - a1) / Pseg) + 1, ks = topK.length ? topK : seg2.map((x) => x.k);
            const { name, nm } = nameOf(a1, b1, ks), G = Array.from({ length: n1 }, (_, q) => a1 + q * Pseg), L0 = bandLevel(y, a1);
            made.push({ t0: Math.round((a1 - base) * 1000) / 1000, t1: Math.round((b1 - base) * 1000) / 1000, midi: nm, key: name, rate: Math.round(100 / Pseg) / 100, count: n1,
              start: Math.round((a1 - base) * 1000) / 1000, times: G.map((t) => Math.round((t - base) * 1000) / 1000), gains: G.map((t) => Math.round(Math.min(1.5, Math.max(0.3, 10 ** ((bandLevel(y, t) - L0) / 20))) * 1000) / 1000), from: 'train' });
          }
          i = j + 1;
        }
        // TREM_FAST_TRAIN: at >=13/s noteStarts cannot emit every stroke (<77 ms); accept a dense same-family attack train
        // with 2-4 written notes, or at ultra-fast >=18/s (<=55.6 ms, where noteStarts' 50 ms merge collapses a short burst to 1)
        // with 1 anchored written note and >=5 grid-locked attacks well above surrounding rate.
        const ultraFastOne = 1 / P >= 18 && T.hits >= 5 && IN.length === 1 && IN[0].t <= a + 0.08 && 1 / P >= 2.5 * surRate(a, b);
        if (TREM_FAST_TRAIN && made.length === made0 && 1 / P >= 13 && T.hits >= (1 / P >= 16 ? 4 : 5) && (IN.length >= 2 || ultraFastOne) && 1 / P >= 1.6 * surRate(a, b) && !made.some((x) => x.t0 + base < b && x.t1 + base > a)) {
          const pcs = new Map(); IN.forEach((x) => { const c = ((Math.round(x.m * 2) / 2) % 12 + 12) % 12; pcs.set(c, (pcs.get(c) || 0) + 1); });
          const [topPc, topN] = [...pcs].sort((u, v) => v[1] - u[1])[0];
          if (topN >= 0.7 * IN.length) {
            const topK = IN.filter((x) => pcIs(x.m, topPc)).map((x) => x.k);
            let a1 = a, b1 = b;
            if (!pcIs(IN[0].m, topPc) && topK.length) a1 = Math.max(a, at[topK[0]] - 0.3 * P);
            if (!pcIs(IN[IN.length - 1].m, topPc) && topK.length) b1 = Math.min(b, IN[IN.length - 1].t - 0.05);
            const { name, nm } = nameOf(a1, b1, topK), n1 = Math.round((b1 - a1) / P) + 1, G = Array.from({ length: n1 }, (_, q) => a1 + q * P), L0 = bandLevel(y, a1);
            const trebFast = IN.length <= 3 ? trebleAttacks(y).filter((t) => t >= a1 - 0.02 && t <= b1 + 0.02).length : n1;
            if (trebFast >= Math.max(3, Math.ceil(0.45 * n1))) {
              made.push({ t0: Math.round((a1 - base) * 1000) / 1000, t1: Math.round((b1 - base) * 1000) / 1000, midi: nm, key: name, rate: Math.round(100 / P) / 100, count: n1,
                start: Math.round((a1 - base) * 1000) / 1000, times: G.map((t) => Math.round((t - base) * 1000) / 1000), gains: G.map((t) => Math.round(Math.min(1.5, Math.max(0.3, 10 ** ((bandLevel(y, t) - L0) / 20))) * 1000) / 1000), from: 'train' });
            }
          }
        }
        if (made.length === made0 && !made.some((x) => x.t0 + base < b && x.t1 + base > a)) {   // two notes taking turns over the whole train
          const cnt = new Map(); IN.forEach((x) => { const v = Math.round(x.m); cnt.set(v, (cnt.get(v) || 0) + 1); });
          const vals = [...cnt].sort((u, v) => v[1] - u[1]).map((q) => q[0]);
          if (vals.length >= 2 && Math.abs(vals[0] - vals[1]) >= 3) {
            const top = IN.filter((x) => Math.round(x.m) === vals[0] || Math.round(x.m) === vals[1]), seq = top.map((x) => Math.round(x.m)), turns = seq.slice(1).filter((v, q) => v !== seq[q]).length;
            if (turns >= 0.6 * (seq.length - 1) && seq.length >= 5 && top.length >= 0.8 * IN.length) {
              const P2 = checkMidHalf(a, b, P), n2 = Math.round((b - a) / P2) + 1, G2 = Array.from({ length: n2 }, (_, q) => a + q * P2);
              const A0 = notes[top[0].k][1], B0 = notes[top.find((x) => Math.round(x.m) !== Math.round(top[0].m)).k][1], L0 = bandLevel(y, a);
              made.push({ t0: Math.round((a - base) * 1000) / 1000, t1: Math.round((b - base) * 1000) / 1000, midi: appKeys[A0].midi, key: A0, midi2: appKeys[B0].midi, key2: B0, rate: Math.round(100 / P2) / 100, count: n2,
                start: Math.round((a - base) * 1000) / 1000, times: G2.map((t) => Math.round((t - base) * 1000) / 1000), gains: G2.map((t) => Math.round(Math.min(1.5, Math.max(0.3, 10 ** ((bandLevel(y, t) - L0) / 20))) * 1000) / 1000), from: 'train', two: true });
            }
          }
        }
        continue;
      }
      const { name, nm, mine } = nameOf(a, b, inn);
      if (mine.length >= 0.6 * inn.length && inn.length < 0.5 * T.length) continue;   // a train with too few written notes in it
      if (TREM_GRID && mine.length >= 0.6 * inn.length && mine.length < 5) continue;   // a family needs 5+ written notes (a 3-note repeat at 12/s got a train with 4)
      if (mine.length < 0.6 * inn.length) {   // mostly other notes: a melody, or two notes taking turns
        const c2 = new Map(); inn.forEach((k) => c2.set(notes[k][1], (c2.get(notes[k][1]) || 0) + 1));
        const [[k1, n1] = [], [k2, n2] = []] = [...c2].sort((u, v) => v[1] - u[1]);
        const seq = inn.map((k) => notes[k][1]).filter((k) => k === k1 || k === k2), turns = seq.slice(1).filter((k, i) => k !== seq[i]).length;
        if (!k2 || n1 + n2 < 0.8 * inn.length || turns < 0.6 * (seq.length - 1) || Math.abs(appKeys[k1].midi - appKeys[k2].midi) < 3 || (TREM_GRID && n1 + n2 < 4)) continue;
        const A0 = seq[0], B0 = A0 === k1 ? k2 : k1, ln = notes[inn[0]][2];
        const L0 = bandLevel(y, a);
        made.push({ t0: Math.round((a - base) * 1000) / 1000, t1: Math.round((b - base) * 1000) / 1000, midi: appKeys[A0].midi, key: A0, midi2: appKeys[B0].midi, key2: B0, rate: Math.round((T.length - 1) / (b - a) * 100) / 100, count: T.length,
          start: Math.round((a - base) * 1000) / 1000, times: T.map((t) => Math.round((t - base) * 1000) / 1000), gains: T.map((t) => Math.round(Math.min(1.5, Math.max(0.3, 10 ** ((bandLevel(y, t) - L0) / 20))) * 1000) / 1000), from: 'train', two: true });
        continue;
      }
      // GRID_COUNT (the second builder's count rule): the train runs from the first to the last WRITTEN note of its family
      // inside it, each end widened by 0.3 P and not beyond the walk; its count is the grid's, round(length x rate) + 1
      if (TREM_GRID && mine.length) {
        const P = (b - a) / Math.max(1, T.length - 1), fa = Math.max(a, Math.min(...mine.map((k) => at[k])) - 0.3 * P), fb = Math.min(b, Math.max(...mine.map((k) => at[k])) + 0.3 * P);
        const n = Math.max(1, Math.round((fb - fa) / P) + 1); T = Array.from({ length: n }, (_, i) => fa + i * P); a = T[0]; b = T[T.length - 1];
        if (T.length < 4) continue;
      }
      const L0 = bandLevel(y, a);
      made.push({ t0: Math.round((a - base) * 1000) / 1000, t1: Math.round((b - base) * 1000) / 1000, midi: nm, key: name, rate: Math.round((T.length - 1) / Math.max(1e-3, b - a) * 100) / 100, count: T.length,
        start: Math.round((a - base) * 1000) / 1000, times: T.map((t) => Math.round((t - base) * 1000) / 1000), gains: T.map((t) => Math.round(Math.min(1.5, Math.max(0.3, 10 ** ((bandLevel(y, t) - L0) / 20))) * 1000) / 1000), from: 'train' });
    }
    if (made.length) {
      for (let i = tremolo.length - 1; i >= 0; i--) if (made.some((m) => tremolo[i].t0 <= m.t1 && tremolo[i].t1 >= m.t0)) tremolo.splice(i, 1);
      tremolo.push(...made); tremolo.sort((u, v) => u.t0 - v.t0);
    }
    // TREM_FAST_TRAIN (4-stroke fast written run): when a 4+ stroke >=11/s same-note written run missed the attack grid (e.g. 3/4 attacks found), keep it directly
    if (TREM_FAST_TRAIN) for (let i = 0; i < notes.length;) {
      let j = i; while (j + 1 < notes.length && notes[j + 1][1] === notes[i][1] && at[j + 1] - at[j] <= 0.12) j++;
      if (j - i + 1 >= 4) {
        const a0 = at[i], b0 = at[j], rr = (j - i) / Math.max(1e-3, b0 - a0);
        if (rr >= 11 && rr >= 1.6 * surRate(a0, b0) && !tremolo.some((m) => (m.count || 0) >= 4 && a0 - base <= m.t1 && b0 - base >= m.t0)) {
          for (let q = tremolo.length - 1; q >= 0; q--) if (a0 - base <= tremolo[q].t1 && b0 - base >= tremolo[q].t0) tremolo.splice(q, 1);
          const ks = Array.from({ length: j - i + 1 }, (_, k) => i + k), { name, nm } = nameOf(a0, b0, ks), L0 = bandLevel(y, a0);
          const G = ks.map((k) => at[k]);
          tremolo.push({ t0: Math.round((a0 - base) * 1000) / 1000, t1: Math.round((b0 - base) * 1000) / 1000, midi: nm, key: name, rate: Math.round(rr * 100) / 100, count: ks.length,
            start: Math.round((a0 - base) * 1000) / 1000, times: G.map((t) => Math.round((t - base) * 1000) / 1000), gains: G.map((t) => Math.round(Math.min(1.5, Math.max(0.3, 10 ** ((bandLevel(y, t) - L0) / 20))) * 1000) / 1000), from: 'run4' });
        }
      }
      i = j + 1;
    }
    tremolo.sort((u, v) => u.t0 - v.t0);
    for (const sp of tremolo) {   // the older spans (the loudness beat's) are named once the same way
      if (sp.from === 'train' || sp.from === 'burst' || sp.two) continue;
      const a = sp.t0 + base, b = sp.t1 + base, inn = inSpan(a, b); if (!inn.length) continue;
      const { name, nm, mine } = nameOf(a, b, inn);
      if (mine.length < 0.6 * inn.length) continue;
      sp.key = name; sp.midi = nm;
    }
    {   // TREM_RECOUNT: the measured causes were counts short (the older spans keep the treble counter's count) and late starts
      const SA = strokeAttacks(y);
      const trainAround = (a, b) => {
        const P = SA.filter((t) => t >= a - 0.5 && t <= b + 0.3); let best = null;
        for (let i = 0; i < P.length;) {
          let j = i;
          while (j + 1 < P.length) {
            const g = P[j + 1] - P[j]; if (g < 1 / 24 || g > 2.6 / 5) break;
            if (j > i) { const gs = []; for (let k = i + 1; k <= j; k++) gs.push(P[k] - P[k - 1]); const md = median(gs); if (g < 0.5 * md || g > 2.6 * md) break; }
            j++;
          }
          if (j - i + 1 >= 4) {
            const R = P.slice(i, j + 1), md = median(R.slice(1).map((t, k) => t - R[k])), F = [R[0]];
            for (let k = 1; k < R.length; k++) { const m = Math.round((R[k] - R[k - 1]) / md); for (let q = 1; q < m && m <= 3; q++) F.push(R[k - 1] + q * (R[k] - R[k - 1]) / m); F.push(R[k]); }
            const ov = Math.min(b, F[F.length - 1]) - Math.max(a, F[0]);
            if (md <= 1 / 5 && ov > 0 && (!best || F.length > best.length)) best = F;
          }
          i = j > i ? j + 1 : i + 1;
        }
        return best;
      };
      if (TREM_RECOUNT) for (const sp of tremolo) {
        if (sp.two || (TREM_GRID && (sp.from === 'train' || sp.from === 'burst')) || inSpan(sp.t0 + base, sp.t1 + base).filter((k) => fam(appKeys[notes[k][1]].midi, sp.midi)).length < 4) continue;   // only a span with 4+ written notes of its family is recounted (short runs recounted to 4+ became false spans: hiss-white)   // it corrects a span's count, it never makes one (short runs recounted to 4+ became false spans: hiss-white)
        const a = sp.t0 + base, b = sp.t1 + base, F = trainAround(a, b);
        if (!F || F.length <= (sp.count || 0)) continue;
        const L0 = bandLevel(y, F[0]), md = median(F.slice(1).map((t, k) => t - F[k]));
        sp.times = F.map((t) => Math.round((t - base) * 1000) / 1000); sp.count = F.length; sp.rate = Math.round(100 / md) / 100;
        sp.t0 = Math.min(sp.t0, sp.times[0]); sp.t1 = Math.max(sp.t1, sp.times[sp.times.length - 1]); sp.start = sp.times[0];
        sp.gains = F.map((t) => Math.round(Math.min(1.5, Math.max(0.3, 10 ** ((bandLevel(y, t) - L0) / 20))) * 1000) / 1000); sp.recount = true;
      }
      for (let i = tremolo.length - 1; i > 0; i--) {   // (c) one key, closer than two stroke gaps: one span
        const p = tremolo[i - 1], q = tremolo[i];
        if (p.key === q.key && !(TREM_GRID && (p.from === 'train' || q.from === 'train')) && q.t0 - p.t1 < Math.max(0.8, 2.5 / Math.max(1, p.rate))) {   // grid trains are not joined: they keep their own count and rate   // a long uneven tremolo comes in pieces: one key within 0.8 s is one span   // a missed stroke leaves a gap of two strokes and its jitter
          p.t1 = q.t1; if (p.times && q.times) { p.times = [...p.times, ...q.times]; p.gains = [...(p.gains || []), ...(q.gains || [])]; }
          p.count = (p.count || 0) + (q.count || 0); if (p.times && p.times.length > 1) { const gs = p.times.slice(1).map((t, k) => t - p.times[k]).filter((g) => g < 0.25); if (gs.length) p.rate = Math.round(100 / median(gs)) / 100; }   // the rate from the strokes' own median gap (a joined span's length holds its gap)
          tremolo.splice(i, 1);
        }
      }
      if (TREM_GRID) for (const sp of tremolo) if (sp.from === 'train' && !sp.two && sp.rate) sp.count = Math.round((sp.t1 - sp.t0) * sp.rate) + 1;   // GRID_COUNT after the join
      // TREM_OLD_GUARD (2026-12-13): legacy loudness/run spans (not from grid train / run4 / two-string) must pass the same
      // rate, tempo-contrast, written-count and family-purity gates so normal repeated melody notes never turn into tremolos.
      for (let i = tremolo.length - 1; i >= 0; i--) {
        const sp = tremolo[i];
        if (sp.from === 'train' || sp.from === 'run4' || sp.from === 'burst' || sp.two) continue;
        const a = sp.t0 + base, b = sp.t1 + base, inn = inSpan(a, b), mainInn = inn.filter((k) => notes[k][3] !== 'g');
        const mine = inn.filter((k) => fam(appKeys[notes[k][1]].midi, sp.midi)), mainMine = mainInn.filter((k) => fam(appKeys[notes[k][1]].midi, sp.midi));
        const r0 = sp.rate || 0, sr = surRate(a, b), need = r0 >= 15 ? 2 : 4, needMain = r0 >= 15 ? 2 : 3;
        const wRate = mainMine.length >= 2 ? (mainMine.length - 1) / Math.max(0.05, at[mainMine[mainMine.length - 1]] - at[mainMine[0]]) : 0;
        const fastOk = sr < 3.0 || (r0 < 11 ? wRate >= Math.max(0.62 * r0, 1.25 * sr) : wRate >= 0.35 * r0);
        if (r0 < 5.0 || r0 < 1.6 * sr || !fastOk || mine.length < need || mainMine.length < needMain || (mainInn.length > 0 && mainMine.length < 0.70 * mainInn.length)) tremolo.splice(i, 1);
      }
    }
  }
  if (TREM_MIN) for (let i = tremolo.length - 1; i >= 0; i--) { const sp = tremolo[i]; if (!((sp.count ?? 0) >= 4 && (sp.rate || 0) >= 4.85 && sp.t1 - sp.t0 >= ((sp.rate || 0) >= 12 ? 0.16 : 0.3))) tremolo.splice(i, 1); }
  // TREM_TRIM (2026-12-06, the second builder; the owner on Player 1's 6.70-7.66 s: "the tremolo isn't that good"). That
  // stretch is si la la la si (the chart: 58 57 57 57 58), played as a la tremolo at 16.7 a second. A span's FAMILY: its key's
  // pitch class, its twelfth, the fifth above (the twelfth of the string an octave below: inside the exam's true laL tremolos
  // the analyzer writes miNH) and a two-string span's second key's. Over its MAIN written notes in order: an odd note at an
  // edge is trimmed off; a turn (2+ odd notes together), or a lone odd note with under 3 family notes on a side, cuts the
  // span; a lone odd note with 3+ family notes each side is a misread stroke and stays. A piece is kept only with 4+ FAMILY
  // STROKES (the family's written notes, listen-only too, 40 ms apart; a listen-only note within 100 ms after a main family
  // note is its ring) over 0.3 s or more, and plays exactly those strokes. (TREM_EVEN, form 1, read the pitch class without
  // the fifth and dropped whole spans: the exam's dev half 25 -> 23. Its evenness bar is gone: Player 1's 27.21 la, a chart
  // run of 4, measures 0.59. Replay on the .80 readings: 8 of 9 pieces on Player 1 and Player 2 match the chart's run.)
  // Form 3: odd notes that are ONE key in strict turns with the family (3+ each, 80 in 100 of the steps a change) are a
  // two-string tremolo's second string read without its key2 (form 2 cut the new sealed half's re+sol tremolo at every sol).
  // Form 4: a span with ONE odd note is never cut (form 3 cut a true doL tremolo at a lone misread la near its end).
  const tremTrimmed = [];   // what TREM_TRIM changed (reported in the result as tremTrim)
  if (TREM_TRIM && tremolo.length) {
    const b0 = first + rebase, fam = (m, k) => { const d = (((m - k) % 12) + 12) % 12; return d < 0.3 || d > 11.7 || Math.abs(m - k - 19) < 0.3 || (m > k && Math.abs(d - 7) < 0.3); };
    for (let i = tremolo.length - 1; i >= 0; i--) {
      const sp = tremolo[i], k2 = sp.key2 && appKeys[sp.key2] ? appKeys[sp.key2].midi : null;
      const isFam = (n) => fam(appKeys[n[1]].midi, sp.midi) || (k2 != null && fam(appKeys[n[1]].midi, k2));
      const inn = notes.filter((n) => appKeys[n[1]] && n[0] >= sp.t0 - 0.03 && n[0] <= sp.t1 + 0.03), main = inn.filter((n) => n[3] !== 'g');
      const odd = main.map((n) => !isFam(n));
      if (!odd.some(Boolean)) continue;
      const oddKeys = new Set(main.filter((n, j) => odd[j]).map((n) => n[1])), nOdd = odd.filter(Boolean).length;
      const turns = main.slice(1).filter((n, j) => odd[j + 1] !== odd[j]).length;
      if (nOdd === 1) continue;   // form 4: ONE odd note is a misread stroke, never a melody figure (sealed6's doL tremolo had a lone la at its end)
      if (oddKeys.size === 1 && nOdd >= 3 && main.length - nOdd >= 3 && turns >= 0.8 * (main.length - 1)) continue;   // form 3: one other key in strict turns = the second string
      const cuts = [];
      for (let j = 0; j < main.length; j++) {
        if (!odd[j]) continue;
        let L = 0, R = 0; for (let q = j - 1; q >= 0 && !odd[q]; q--) L++; for (let q = j + 1; q < main.length && !odd[q]; q++) R++;
        const lone = !(j > 0 && odd[j - 1]) && !(j + 1 < main.length && odd[j + 1]);
        if (!(lone && L >= 3 && R >= 3)) cuts.push(main[j][0]);
      }
      if (!cuts.length) continue;
      const edges = [null, ...cuts, null], pieces = [];
      for (let e = 0; e + 1 < edges.length; e++) {
        const lo = edges[e] == null ? sp.t0 - 0.03 : edges[e] + 0.04, hi = edges[e + 1] == null ? sp.t1 + 0.03 : edges[e + 1] - 0.04;
        const F = [];
        for (const n of inn.filter((n) => n[0] >= lo && n[0] <= hi && isFam(n))) {
          if (n[3] === 'g' && inn.some((m) => m[3] !== 'g' && isFam(m) && n[0] - m[0] >= 0 && n[0] - m[0] <= 0.100)) continue;   // its ring
          if (!F.length || n[0] - F[F.length - 1] >= 0.040) F.push(n[0]);
        }
        if (F.length >= 4 && F[F.length - 1] - F[0] >= 0.3) {
          const L0 = bandLevel(y, F[0] + b0), md = median(F.slice(1).map((t, k) => t - F[k])), rPiece = Math.round(100 / md) / 100;
          if (rPiece >= 4.85) pieces.push({ ...sp, t0: F[0], t1: F[F.length - 1], start: F[0], times: F, count: F.length, rate: rPiece,
            gains: F.map((t) => Math.round(Math.min(1.5, Math.max(0.3, 10 ** ((bandLevel(y, t + b0) - L0) / 20))) * 1000) / 1000), trimmed: true });
        }
      }
      tremTrimmed.push({ t0: sp.t0, t1: sp.t1, key: sp.key, count: sp.count, rate: sp.rate, pieces: pieces.map((p) => [p.t0, p.t1, p.count]) });
      tremolo.splice(i, 1, ...pieces);
    }
  }
  // TREM_FAST_BURST (2026-12-14): short ultra-fast rash bursts (16-25/s, 0.16-0.65 s, 5+ strokes) inside a melody
  // lose the 1.5 s grid search because surrounding silence penalizes empty 45 ms slots. Runs AFTER TREM_TRIM so
  // trimmed/dropped legacy spans never shadow a true burst, gated strictly on real risha clicks (>=4 trebleAttacks,
  // >=5 positive clickDb strokes, steady bandSpread <= 5 dB) so sustained ringing notes never false-trigger.
  if (TREM_ONE && TREM_SPAN && notes.length) {
    const baseB = first + rebase, AtkB = strokeAttacks(y), TrebB = trebleAttacks(y);
    const mainsTB = []; at.forEach((q, k) => { if (notes[k][3] !== 'g') mainsTB.push(q); });
    const surRateB = (t0r, t1r) => mainsTB.filter((t) => (t >= t0r - 1.5 && t < t0r - 0.03) || (t > t1r + 0.03 && t <= t1r + 1.5)).length / 3;
    for (let i = 0; i < AtkB.length; ) {
      let j = i;
      while (j + 1 < AtkB.length && AtkB[j + 1] - AtkB[j] <= 0.095) j++;
      const seg = AtkB.slice(i, j + 1);
      if (seg.length >= 5) {
        const a0 = seg[0], b0 = seg[seg.length - 1], dur = b0 - a0;
        const ov = tremolo.some((sp) => sp.from && Math.min(b0, sp.t1 + baseB) - Math.max(a0, sp.t0 + baseB) > 0.05);
        if (!ov && dur >= 0.16 && dur <= 0.65) {
          const nTreb = TrebB.filter((t) => t >= a0 - 0.02 && t <= b0 + 0.02).length;
          const posClicks = seg.filter((t) => (clickDb(y, t) ?? -99) >= 0).length;
          const bLvs = seg.map((t) => bandLevel(y, t));
          const spread = Math.max(...bLvs) - Math.min(...bLvs);
          if (nTreb >= 4 && posClicks >= 5 && spread <= 5.0) {
            let best = null;
            for (let Pm = 40; Pm <= 60; Pm++) {
              const P = Pm / 1000, tol = 0.22 * P;
              for (let ph = -tol; ph <= tol; ph += 0.002) {
                let hit = 0, empty = 0, errSum = 0, k = 0;
                for (let g = a0 + ph; g <= b0 + tol; g += P) {
                  while (k < seg.length && seg[k] < g - tol) k++;
                  if (k < seg.length && Math.abs(seg[k] - g) <= tol) { hit++; errSum += Math.abs(seg[k] - g); }
                  else empty++;
                }
                if (hit < 5 || empty > 1) continue;
                const sc = hit - 0.5 * empty - 3 * (errSum / hit) / P;
                if (!best || sc > best.sc) best = { sc, P, hit, empty, n: hit + empty };
              }
            }
            const inn = [];
            at.forEach((q, k) => { if (q >= a0 - 0.04 && q <= b0 + 0.03) inn.push(k); });
            const mainInn = inn.filter((k) => notes[k][3] !== 'g');
            const checkInn = mainInn.length ? mainInn : inn;
            const pcs = new Set(checkInn.map((k) => Math.round((appKeys[notes[k][1]]?.midi ?? 0) * 2) % 24));
            if (best && checkInn.length >= 1 && pcs.size <= 1 && 1 / best.P >= 2.0 * surRateB(a0, b0)) {
              for (let q = tremolo.length - 1; q >= 0; q--) {
                if (!tremolo[q].from && Math.min(b0, tremolo[q].t1 + baseB) - Math.max(a0, tremolo[q].t0 + baseB) > 0.05) tremolo.splice(q, 1);
              }
              const kName = notes[checkInn[0]][1], nm = appKeys[kName].midi;
              const G = Array.from({ length: best.n }, (_, q) => a0 + q * best.P), L0 = bandLevel(y, a0);
              tremolo.push({ t0: Math.round((a0 - baseB) * 1000) / 1000, t1: Math.round((b0 - baseB) * 1000) / 1000, midi: nm, key: kName, rate: Math.round(100 / best.P) / 100, count: best.n,
                start: Math.round((a0 - baseB) * 1000) / 1000, times: G.map((t) => Math.round((t - baseB) * 1000) / 1000), gains: G.map((t) => Math.round(Math.min(1.5, Math.max(0.3, 10 ** ((bandLevel(y, t) - L0) / 20))) * 1000) / 1000), from: 'burst' });
            }
          }
        }
      }
      i = j + 1;
    }
    tremolo.sort((u, v) => u.t0 - v.t0);
  }
  const tremFlow = [];   // what TREM_FLOW made (reported in the result as tremFlow)
  if (TREM_FLOW && notes.length) {
    const b0 = first + rebase, r3 = (v) => Math.round(v * 1000) / 1000;
    const SAtk = strokeAttacks(y), SA = TREM_SHORT || FLOW_STRICT ? trebleAttacks(y) : [];
    let FL = flowSpans(y, SAtk, at, notes, appKeys, off);
    if (TREM_SHORT) FL.push(...shortSpans(y, SA, at, notes, appKeys, off, FL.map((f) => [f.T[0], f.T[f.T.length - 1]]), SAtk));
    if (FLOW_STRICT) FL = FL.map((F) => (F.short ? F : strictStrokes(F, SA, SAtk)));
    if (TREM_ONSET) FL = FL.map((F) => (F.short ? F : onsetSnap(y, F)));
    for (const F of FL) {
      const T = F.T.map((t) => r3(t - b0)), a = T[0], b = T[T.length - 1], over = tremolo.filter((sp) => sp.t0 <= b && sp.t1 >= a);
      const inside = (sp) => (sp.times && sp.times.length ? sp.times.filter((t) => t >= a - 0.03 && t <= b + 0.03).length : Math.max(0, Math.round((Math.min(b, sp.t1) - Math.max(a, sp.t0)) * (sp.rate || 0))));
      const had = over.reduce((n, sp) => n + inside(sp), 0);
      if (had >= FLOW_SHARE * T.length) { tremFlow.push({ t0: a, t1: b, count: T.length, kept: 'spans', had, ...(F.short ? { short: true } : {}) }); continue; }   // the spans already there count its strokes: they stay
      for (const sp of over) {   // a span reaching out of the passage keeps its outside part when that is still a tremolo (4+ strokes over 0.3 s)
        const k = tremolo.indexOf(sp), parts = [];
        if (sp.times && sp.times.length && !sp.two) for (const side of [sp.times.map((t, q) => [t, q]).filter(([t]) => t < a - 0.03), sp.times.map((t, q) => [t, q]).filter(([t]) => t > b + 0.03)]) {
          if (side.length >= 4 && side[side.length - 1][0] - side[0][0] >= 0.3) parts.push({ ...sp, t0: side[0][0], t1: side[side.length - 1][0], start: side[0][0], times: side.map((x) => x[0]), gains: sp.gains ? side.map((x) => sp.gains[x[1]]) : undefined, count: side.length });
        }
        tremolo.splice(k, 1, ...parts);
      }
      const cnt = new Map(); F.K.forEach((k) => cnt.set(k, (cnt.get(k) || 0) + 1));
      const top = [...cnt].sort((u, v) => v[1] - u[1])[0][0], L0 = bandLevel(y, F.T[0]), gaps = T.slice(1).map((t, q) => t - T[q]);
      tremolo.push({ t0: a, t1: b, midi: appKeys[top].midi, key: top, rate: Math.round(100 / median(gaps)) / 100, count: T.length, start: a, times: T,
        gains: F.T.map((t) => Math.round(Math.min(1.5, Math.max(0.3, 10 ** ((bandLevel(y, t) - L0) / 20))) * 1000) / 1000), from: 'flow',
        keys: F.K, midis: F.K.map((k) => appKeys[k].midi), strings: F.K.map((k) => appKeys[k].string), ...(F.short ? { short: true } : {}), ...(F.onset ? { onset: true } : {}) });
      tremolo.sort((u, v) => u.t0 - v.t0);
      tremFlow.push({ t0: a, t1: b, count: T.length, had, chains: F.chains.map(([s, e, n, k, all]) => [r3(s - b0), r3(e - b0), n, k, all]), reach: F.reach, ...(F.short ? { short: true } : {}), ...(F.strict ? { strict: F.strict } : {}) });
    }
  }
  for (const c of earAdd) { const t = Math.round((c.abs - (first + rebase)) * 1000) / 1000; c.t = t; c.note[0] = t; delete c.abs; }   // song time after every move of the start
  earAdd.sort((a, b) => a.t - b.t);
  if (EAR_S1) { const clash = new Set(); earAdd.forEach((c, i) => earAdd.forEach((o, j) => { if (j !== i && Math.abs(o.t - c.t) < 0.035 && o.note[1] !== c.note[1]) clash.add(i); })); for (let i = earAdd.length - 1; i >= 0; i--) if (clash.has(i)) earAdd.splice(i, 1); }   // EAR_S1: two sources naming one moment differently: both dropped
  for (let i = earAdd.length - 1; i > 0; i--) if (earAdd[i].t - earAdd[i - 1].t < 0.035) earAdd.splice(i, 1);   // one candidate per stroke (FC3's and V1R2's can find the same)
  // THE SUGGESTER, RENAME from the readers (2026-12-02, the second builder's RENAME pass on both charts, 0 wrong renames):
  // a written note whose sieve or pyin names another key 0.3-2.3 half steps away is proposed under that other name
  const readerRenames = [];
  let w2Renamed = 0; const w2At = [];   // W2_GUARD: the times W2 renamed
  if (W2_RENAME && W.length === notes.length) {
    notes.forEach((n, k) => {
      const w = W[k], o = w && w.sieve;
      if (!o || o !== w.pyin || o === n[1] || !appKeys[o] || !appKeys[n[1]]) return;
      if (W2_CAND && !notes.some((m, j) => j !== k && m[1] === n[1])) return;   // the witnesses choose among the OTHER notes' keys: with no other note of this key they could not have named it
      const d = Math.abs(appKeys[o].midi - appKeys[n[1]].midi);
      if (d > 0.3 && d <= 2.3) { n[1] = o; w2Renamed++; w2At.push(at[k]); }
    });
  }
  if (EAR_RENAME && READER_RENAME && WITNESS_RENAME && W.length === notes.length) {
    notes.forEach((n, k) => {
      const w = W[k]; if (!w || !n[1] || !appKeys[n[1]]) return;
      for (const o of [w.sieve, w.pyin]) {
        if (o && o !== n[1] && appKeys[o]) { const d = Math.abs(appKeys[o].midi - appKeys[n[1]].midi); if (d > 0.3 && d <= 2.3) { readerRenames.push({ at: at[k], from: n[1], to: o, source: 'WITNESS' }); break; } }
      }
    });
  }
  // MEL_RENAME (2026-12-04, the second builder's MELODY JUDGE FOR RENAMES, no Ear): a MAIN written note (not 'g') whose
  // sieve or pyin witness names another key more than 2.3 half steps away (and not 12 or 24) is renamed to it when it sits
  // in the melody better: with b and a the main notes just before and after, |new - b| + |new - a| < |old - b| + |old - a| - 4;
  // one rename per note, the first witness that qualifies. (Player 1 and the take: laL -> fa at 16.39 s.)
  let melRenamed = 0; const melAfter = [];
  if (MEL_RENAME && W.length === notes.length) {
    const main = notes.map((n, k) => k).filter((k) => notes[k][3] !== 'g' && appKeys[notes[k][1]]);
    main.forEach((k, idx) => {
      if (idx === 0 || idx === main.length - 1) return;
      const n = notes[k], w = W[k]; if (!w) return;
      const bm = appKeys[notes[main[idx - 1]][1]].midi, am = appKeys[notes[main[idx + 1]][1]].midi, om = appKeys[n[1]].midi;
      for (const o of [w.sieve, w.pyin]) {
        if (!o || o === n[1] || !appKeys[o]) continue;
        const d = Math.abs(appKeys[o].midi - om); if (d <= 2.3 || Math.abs(d - 12) < 0.3 || Math.abs(d - 24) < 0.3) continue;
        const nm = appKeys[o].midi;
        if (Math.abs(nm - bm) + Math.abs(nm - am) < Math.abs(om - bm) + Math.abs(om - am) - 4) { if (MEL_AFTER) melAfter.push({ t: n[0], from: n[1], to: o }); else n[1] = o; melRenamed++; }
        break;
      }
    });
  }
  if (EAR_RENAME && READER_RENAME) {   // the readers' other names too (a name the witnesses already proposed is not proposed twice)
    notes.forEach((n, k) => {
      const i = ts.indexOf(at[k]); if (i < 0 || !names[i].who) return;
      const m = appKeys[n[1]].midi, seen = new Set();
      for (const src of ['sieve', 'pyin']) {
        const v = names[i].who[src]; if (v == null) continue;
        const d = Math.abs(v - m), key = keyOf(v);
        if (d >= 0.3 && d <= 2.3 && key && key !== n[1] && !seen.has(key) && !readerRenames.some((c) => c.at === at[k] && c.to === key)) { seen.add(key); readerRenames.push({ at: at[k], from: n[1], to: key, source: 'READERS-' + src }); }
      }
    });
  }
  // THE EAR PASS, RENAME: the candidates whose note is still written, in song time
  const earRename = [...renameAt.map((c) => ({ ...c, source: 'RESTRIKE' })), ...readerRenames].filter((c) => at.some((q, k) => Math.abs(q - c.at) < 0.0005 && notes[k][1] === c.from)).filter((c) => !(W2_GUARD && w2At.some((q) => Math.abs(q - c.at) <= 1.0))).map((c) => ({ t: Math.round((c.at - (first + rebase)) * 1000) / 1000, from: c.from, to: c.to, source: c.source }));
  progress(0.82, 'Checking each note again');
  let restrike3 = 0, restrike3At = [], restrike5At = [], restrike7At = [];
  if (RESTRIKE3 && notes.length) {
    const st = Math.round((first + rebase) * 1000) / 1000, N = notes.filter((n) => appKeys[n[1]]).map((n) => ({ t: st + n[0], n })), T = N.map((x) => x.t);
    const main = N.filter((x) => x.n[3] !== 'g').map((x) => x.t), adds = [];
    const peak20 = (t0) => { let b = -200; for (let d = 0; d < 0.1 - 1e-9; d += 0.005) { const i0 = Math.round((t0 + d) * SR), i1 = i0 + Math.floor(0.02 * SR); let e = 0, c = 0; for (let i = Math.max(0, i0); i < Math.min(y.length, i1); i++) { e += y[i] * y[i]; c++; } if (c) b = Math.max(b, 10 * Math.log10(e / c + 1e-14)); } return b; };
    for (const a of rsAttacks(y)) {
      if (!T.length || Math.min(...T.map((q) => Math.abs(q - a))) <= 0.060) continue;
      let bi = -1; for (let k = 0; k < T.length; k++) if (T[k] < a) bi = k;
      if (bi < 0 || !(a - T[bi] >= 0.075 && a - T[bi] <= 0.6)) continue;
      const n = N[bi].n, m = appKeys[n[1]].midi;
      const i0 = Math.floor((a + 0.02) * SR), i1 = Math.floor((a + 0.12) * SR); if (i1 - i0 < 1024 || i1 > y.length) continue;
      const py = pyin(y.subarray(i0, i1), { fmin: 60, fmax: 1000, sr: SR, frame: 1024, hop: 128 }), fv = [];
      for (let q = 0; q < py.f0.length; q++) if (py.voiced[q] && py.f0[q] > 0) fv.push(69 + 12 * Math.log2(py.f0[q] / 440));
      if (!fv.length) continue;
      const p = medianOf(fv) - off; if (Math.abs((((p - m + 6) % 12) + 12) % 12 - 6) > 0.5) continue;
      let f = 440 * 2 ** ((m + off - 69) / 12); while (f < 90) f *= 2;
      const bk = rsBreak(y, a, f); let up = 0; for (const d of [-0.010, -0.005, 0, 0.005, 0.010, 0.015]) up = Math.max(up, rsUpper(y, a + d, f));
      if (!(bk > 11.8 || (bk > 8 && up >= 0.34))) continue;
      const nb = main.filter((q) => Math.abs(q - a) > 0.05 && Math.abs(q - a) <= 3).map(peak20).sort((u, v) => u - v);
      if (nb.length && peak20(a) < nb[nb.length >> 1] - 5) continue;
      adds.push({ a, key: n[1], line: n[2], bk });
    }
    // written AFTER The Ear Pass (js/ear.js applyAfter): made before it, its right 17.488 sol on the take made The Ear drop its
    // right 18.745 rename (The Ear judges the whole clip); a note is skipped where The Ear has put a note within 60 ms
    restrike3At = adds.map((x) => [Math.round(x.a * 1000) / 1000, x.key, Math.round(x.bk * 10) / 10]);
    restrike3 = adds.length;
    if (RESTRIKE5) {   // last_rules.py rule_R5 (R5_MIN = R5_M = 8)
      const keys = [...new Set(N.map((x) => x.n[1]))].sort(), hzOf = (k) => 440 * 2 ** ((appKeys[k].midi + off - 69) / 12);
      for (const a of rsAttacks(y)) {
        if (!T.length || Math.min(...T.map((q) => Math.abs(q - a))) <= 0.060) continue;
        let bi = -1; for (let k = 0; k < T.length; k++) if (T[k] < a) bi = k;
        if (bi < 0 || !(a - T[bi] >= 0.075 && a - T[bi] <= 0.6)) continue;
        const K = N[bi].n[1], Bf = susFrame(y, a - 0.050), Af = susFrame(y, a + 0.025); if (!Bf || !Af) continue;
        const rise = (k) => { const f = hzOf(k), la = susLevels(Af, f), lb = susLevels(Bf, f); return medianOf(la.map((v, q) => v - lb[q])); };
        const rk = rise(K); let second = -99;
        for (const q of keys) { const d = (((appKeys[q].midi - appKeys[K].midi + 6) % 12) + 12) % 12 - 6; if (Math.abs(d) < 0.3) continue; second = Math.max(second, rise(q)); }
        if (rk > 8 && rk - second >= 8) restrike5At.push([Math.round(a * 1000) / 1000, K, Math.round(rk * 10) / 10, Math.round(second * 10) / 10]);
      }
    }
    if (RESTRIKE7) {
      const keys = [...new Set(N.map((x) => x.n[1]))].sort(), hzOf = (k) => 440 * 2 ** ((appKeys[k].midi + off - 69) / 12);
      const taken = [...T, ...restrike3At.map((x) => x[0]), ...restrike5At.map((x) => x[0])];
      for (const a of rsAttacks(y)) {
        if (Math.min(...taken.map((q) => Math.abs(q - a))) <= 0.060) continue;
        let bi = -1; for (let k = 0; k < T.length; k++) if (T[k] < a) bi = k;
        if (bi < 0 || !(a - T[bi] >= 0.075 && a - T[bi] <= 0.6)) continue;
        const K = N[bi].n[1], m = appKeys[K].midi; let f = 440 * 2 ** ((m + off - 69) / 12); while (f < 90) f *= 2;
        const bk = rsBreak(y, a, f, T[bi]); let up = 0; for (const d of [-0.010, -0.005, 0, 0.005, 0.010, 0.015]) up = Math.max(up, rsUpper(y, a + d, f));
        if (!(bk > 12 || (bk > 8 && up >= 0.34))) continue;
        const nb = main.filter((q) => Math.abs(q - a) > 0.05 && Math.abs(q - a) <= 3).map(peak20).sort((u, v) => u - v);
        if (nb.length && peak20(a) < nb[nb.length >> 1] - 5) continue;
        const Bf = susFrame(y, a - 0.050), Af = susFrame(y, a + 0.025); if (!Bf || !Af) continue;
        const rise = (k) => { const fk = hzOf(k), la = susLevels(Af, fk), lb = susLevels(Bf, fk); return medianOf(la.map((v, q) => v - lb[q])); };
        let oth = -99; for (const q of keys) { const d = (((appKeys[q].midi - m + 6) % 12) + 12) % 12 - 6; if (Math.abs(d) < 0.3) continue; oth = Math.max(oth, rise(q)); }
        const own = rise(K);
        if (oth < 3 && own >= -6) { restrike7At.push([Math.round(a * 1000) / 1000, K, Math.round(bk * 10) / 10, Math.round(own * 10) / 10, Math.round(oth * 10) / 10]); taken.push(a); }
      }
    }
  }
  const miss2At = [], softNameAt = [], softDropped = [];
  const kgKeys = [...new Set(notes.map((n) => n[1]).filter((k) => appKeys[k]))];
  const keyGated = (t, key) => {   // KEY_GATE: true when the note should stay heard-only
    if (!KEY_GATE) return false;
    const Bf = susFrame(y, t - 0.050), Af = susFrame(y, t + 0.025); if (!Bf || !Af) return false;
    const hi = HIGH_KEYS && appKeys[key].midi >= 60;   // HIGH_KEYS: a high note's own rise from its partials 2-5, the bar 13 dB
    const rise = (k, p25 = false) => { const f = 440 * 2 ** ((appKeys[k].midi + off - 69) / 12), la = susLevels(Af, f), lb = susLevels(Bf, f); const d = la.map((v, q) => v - lb[q]); return medianOf(p25 && d.length >= 5 ? d.slice(1, 5) : d); };
    const pcd2 = (a, b) => Math.abs((((appKeys[a].midi - appKeys[b].midi + 6) % 12) + 12) % 12 - 6);
    const own = rise(key, hi); let best = -Infinity; for (const k of kgKeys) if (pcd2(k, key) > 0.3) best = Math.max(best, rise(k));
    return best - own >= (hi ? HK_GATE : 9) || own < -3;
  };
  let keyGatedN = 0;
  let miss2Echo = 0, miss2Open = 0;
  progress(0.84, 'Checking each note again');
  if (MISS2 && notes.length) {
    const st = Math.round((first + rebase) * 1000) / 1000, Tn = notes.filter((n) => appKeys[n[1]]).map((n) => st + n[0]);
    const SK = [...new Set(km.map((m) => keyOf(m)).filter(Boolean))], hzOf = (k) => 440 * 2 ** ((appKeys[k].midi + off - 69) / 12);
    const pcd = (a, b) => Math.abs((((appKeys[a].midi - appKeys[b].midi + 6) % 12) + 12) % 12 - 6);
    const mainT = notes.filter((n) => appKeys[n[1]] && !(n.length > 3 && n[3] === 'g')).map((n) => st + n[0]);
    const mmid = notes.filter((n) => appKeys[n[1]] && !(n.length > 3 && n[3] === 'g')).map((n) => appKeys[n[1]].midi), lo10 = mmid.length ? percentile(mmid, 10) : 0;
    const pk20 = (t0) => { let b = -200; for (let d = 0; d < 0.1 - 1e-9; d += 0.005) { const i0 = Math.round((t0 + d) * SR), i1 = i0 + Math.floor(0.02 * SR); let e = 0, c = 0; for (let i = Math.max(0, i0); i < Math.min(y.length, i1); i++) { e += y[i] * y[i]; c++; } if (c) b = Math.max(b, 10 * Math.log10(e / c + 1e-14)); } return b; };
    // FIND: stroke attacks and every single detector's peaks, merged within 30 ms
    const cand = [...strokeAttacks(y), ...(LAST_LISTS || []).flat(), ...(PICK_SHADOW2 && LAST_SHADOW ? LAST_SHADOW.flat() : [])].sort((u, v) => u - v), C = [];
    for (const t of cand) if (!C.length || t - C[C.length - 1] > 0.030) C.push(t);
    for (const t of C) {
      if (Tn.some((q) => Math.abs(q - t) <= 0.045)) continue;
      // NAME: the sustain rise's best scale key, 8 dB clear; else pyin on the scale
      let key = null; const Bf = susFrame(y, t - 0.050), Af = susFrame(y, t + 0.025);
      if (Bf && Af) {
        const R = SK.map((k) => { const f = hzOf(k), la = susLevels(Af, f), lb = susLevels(Bf, f); return [medianOf(la.map((v, q) => v - lb[q])), k]; }).filter((x) => Number.isFinite(x[0])).sort((u, v) => v[0] - u[0]);
        if (R.length) { const [r0, k0] = R[0], second = Math.max(-99, ...R.filter(([, k]) => pcd(k, k0) >= 0.3).map(([r]) => r)); if (r0 > 8 && r0 - second >= 8) key = k0; }
      }
      if (!key) { const f = A.pyinF0(t + 0.02, 0.14); if (Number.isFinite(f) && f > 0) { const m = hz2m(f) - off; let bd = 0.5; for (const k of SK) { const d = Math.abs(appKeys[k].midi - m); if (d <= bd) { bd = d; key = k; } } } }
      if (!key) continue;
      if (MISS2_ECHO && notes.some((n) => appKeys[n[1]] && t - (st + n[0]) > 0 && t - (st + n[0]) <= 0.6 && Math.abs(appKeys[n[1]].midi - appKeys[key].midi) < 0.3)) { miss2Echo++; continue; }
      if (MISS2_OPEN && OPEN_MIDI.some((o) => Math.abs(appKeys[key].midi - o) < 0.3) && notes.some((n) => appKeys[n[1]] && t - (st + n[0]) > 0 && t - (st + n[0]) <= OPEN_RING && Math.abs(appKeys[n[1]].midi - appKeys[key].midi) < 0.3)) { miss2Open++; continue; }
      // GATE: no written note (nor an add of its own) of its pitch class within 0.12 s; not under the tune; not the ringing note's
      // neighbour; as loud as a stroke
      const dbl = (k, q) => (k === key && Math.abs(q - t) <= 0.12) || (pcd(k, key) < 0.3 && Math.abs(q - t) <= 0.075);
      if (notes.some((n) => appKeys[n[1]] && dbl(n[1], st + n[0]))) continue;
      if (notes.some((n) => appKeys[n[1]] && n.length > 3 && n[3] === 'g' && pcd(n[1], key) < 0.3 && Math.abs(st + n[0] - t) <= 0.15)) continue;   // form 5
      if (notes.some((n) => appKeys[n[1]] && Math.abs(st + n[0] - t) <= 0.060 && pcd(n[1], key) <= 2.0)) continue;   // form 4: the same stroke under a neighbour's name
      if (miss2At.some(([q, k]) => dbl(k, q) || (pcd(k, key) < 0.3 && Math.abs(q - t) <= 0.15))) continue;   // form 6
      if (appKeys[key].midi < lo10 - 0.3) continue;
      { let li = -1; for (let i = 0; i < notes.length; i++) if (appKeys[notes[i][1]] && st + notes[i][0] < t) li = i; if (li >= 0 && t - (st + notes[li][0]) <= 3 && pcd(notes[li][1], key) <= 1.3) continue; }
      const nb = mainT.filter((q) => Math.abs(q - t) > 0.05 && Math.abs(q - t) <= 3).map(pk20).sort((u, v) => u - v);
      if (!nb.length || pk20(t) < nb[nb.length >> 1] - 5) continue;
      const hg = keyGated(t, key); if (hg) keyGatedN++;
      miss2At.push([Math.round(t * 1000) / 1000, key, hg]);
    }
    if (SOFT_NAME) {   // the candidates MISS2's namer left unnamed, named by the comb (see SOFT_NAME)
      const isG = (n) => n.length > 3 && n[3] === 'g', N = notes.filter((n) => appKeys[n[1]]).map((n) => [st + n[0], n[1], isG(n)]), made = miss2At.map((x) => x[0]);
      const cnt = {}; for (const [, k] of N) cnt[k] = (cnt[k] || 0) + 1;
      const scale = Object.keys(cnt).filter((k) => cnt[k] >= 2 && appKeys[k].midi + off >= 37.5 && appKeys[k].midi + off <= 80.5).sort(), scaleMidi = {};
      for (const k of scale) scaleMidi[k] = appKeys[k].midi + off;
      const SA = strokeAttacks(y), mid = (k) => appKeys[k].midi, ownP = {}, Ts = N.map((x) => x[0]).sort((u, v) => u - v);
      const cands = (SOFT_FINDER ? [...new Set([...C, ...SA])].sort((u, v) => u - v) : C).filter((t) => !Tn.some((q) => Math.abs(q - t) <= 0.045) && !made.some((q) => Math.abs(q - t) < 0.002));   // SOFT_FINDER (1)
      const saSet = new Set(SA), pkMemo = new Map(), pk = (q) => { if (!pkMemo.has(q)) pkMemo.set(q, pk20(q)); return pkMemo.get(q); };
      const loud = (t) => { const nb = mainT.filter((q) => Math.abs(q - t) > 0.05 && Math.abs(q - t) <= 3).map(pk).sort((u, v) => u - v); return nb.length && pk20(t) >= nb[nb.length >> 1] - (SOFT_FINDER && saSet.has(t) ? SF_LOUD : 5); };   // SOFT_FINDER (2): the lower bar only at a stroke attack
      if (cands.length) {
        // THE OWN KEY PITCHES (soft_gate spec 1): the comb at each written note's stroke attack (nearest within 30 ms)
        const got = {};
        for (const [t0, k] of N) {
          if (!(k in scaleMidi) || (got[k] && got[k].length >= 8)) continue;
          let a = t0, bd = 0.030; for (const q of SA) if (Math.abs(q - t0) <= bd) { bd = Math.abs(q - t0); a = q; }
          let prev = null; for (const u of Ts) if (u < a - 0.005) prev = u;
          const R = snRead(y, a, prev, {}); const c = R && R.free;
          if (c && c.score >= 8 && c.nfound >= 5 && Math.abs(c.midi - scaleMidi[k]) <= 0.6) (got[k] = got[k] || []).push(c.midi);   // (8 kept per key: enough for a median)
        }
        for (const k of scale) ownP[k] = got[k] && got[k].length >= 3 ? medianOf(got[k]) : scaleMidi[k];
      }
      for (const t of cands) {
        if (!loud(t)) continue;   // MISS2's loudness gate, asked first (it needs no name; the gates are all required, so the order changes nothing)
        let prev = null; for (const u of Ts) if (u < t - 0.020) prev = u;
        const R = snRead(y, t, prev, scaleMidi), c = R && R.free; if (!c) continue;
        // THE NAME: the own key within 0.25 half step, else the nearest key within 0.5
        let key = null, bd = 9; for (const k of scale) { const d = Math.abs(ownP[k] - c.midi); if (d < bd) { bd = d; key = k; } }
        if (!(bd <= 0.25)) { key = null; let b2 = 0.5; for (const [k, v] of Object.entries(appKeys)) { const m = v.midi + off; if (v.midi <= HI && m >= 37.5 && m <= 80.5 && Math.abs(m - c.midi) <= b2) { b2 = Math.abs(m - c.midi); key = k; } } }
        // THE GATE (soft_gate form 1)
        if (!key || c.nfound < 5 || c.lead < 3) continue;
        if (N.some(([u, k]) => u - t > 0 && u - t <= 0.12 && Math.abs(mid(k) - mid(key)) < 0.3)) continue;
        if (N.some(([u, k]) => t - u > 0 && t - u <= 0.6 && Math.abs(mid(k) - mid(key)) < 0.3)) continue;
        if (N.some(([u, k]) => t - u > 0 && t - u <= 0.6 && Math.abs(mid(k) + off - c.midi) < 0.95)) continue;
        if (c.score < 8 || c.step < 2) continue;
        // THE OCTAVE CHECK
        if (scale.some((k) => (Math.abs(mid(key) - mid(k) - 12) < 0.3 || Math.abs(mid(key) - mid(k) - 19) < 0.3) && (R.keys[k] ?? -99) >= 6)) continue;
        // MISS2's gates
        const dbl = (k, q) => (k === key && Math.abs(q - t) <= 0.12) || (pcd(k, key) < 0.3 && Math.abs(q - t) <= 0.075);
        if (N.some(([u, k]) => dbl(k, u))) continue;
        if (N.some(([u, k, g]) => g && pcd(k, key) < 0.3 && Math.abs(u - t) <= 0.15)) continue;
        if (N.some(([u, k]) => Math.abs(u - t) <= 0.060 && pcd(k, key) <= 2.0)) continue;
        if (softNameAt.some(([q, k]) => dbl(k, q) || (pcd(k, key) < 0.3 && Math.abs(q - t) <= 0.15))) continue;
        if (mid(key) < lo10 - 0.3) continue;
        { let li = null; for (const x of N) if (x[0] < t && (!li || (SOFT_FINDER ? x[0] >= li[0] : x[0] > li[0]))) li = x; if (li && t - li[0] <= 3 && pcd(li[1], key) <= 1.3) continue; }   // SOFT_FINDER (3): of two notes at the same time the LAST, as the proof (miss2_gate.py) reads it
        const hg = keyGated(t, key); if (hg) keyGatedN++;
        softNameAt.push([Math.round(t * 1000) / 1000, key, hg, Math.round(c.score * 10) / 10, Math.round(c.step * 10) / 10]);
      }
      // FORM B: a RESTRIKE3 / 5 / 7 add re-strikes the note written last before it; a SOFT_NAME note struck in between means
      // that string is no longer the one ringing: the re-strike is dropped (the take's 17.488 sol after the 17.394 la)
      if (softNameAt.length) for (const L of [restrike3At, restrike5At, restrike7At]) for (let i = L.length - 1; i >= 0; i--) {
        const a = L[i][0]; let base = null; for (const u of Ts) if (u < a - 0.074) base = u;
        if (base != null && softNameAt.some(([q]) => q > base && q < a)) { softDropped.push(L[i].slice(0, 2)); L.splice(i, 1); }
      }
      restrike3 = restrike3At.length;
    }
  }
  progress(0.995, 'Checking each note again');
  let pyinOwn = 0; const pyinOwnAt = [], demoteAfter = [];
  if (PYIN_OWN && notes.length) {
    const st = Math.round((first + rebase) * 1000) / 1000, isG = (n) => n.length > 3 && n[3] === 'g';
    const sameK = (a, b) => !!(a && b && appKeys[a] && appKeys[b] && Math.abs(appKeys[a].midi - appKeys[b].midi) <= 0.3), pcK = (a, b) => Math.abs((((appKeys[a].midi - appKeys[b].midi + 6) % 12) + 12) % 12 - 6) <= 0.3;
    const mm = notes.filter((n) => appKeys[n[1]] && !isG(n)).map((n) => appKeys[n[1]].midi), lo = mm.length ? percentile(mm, 10) : 0, orig = notes.map((n) => n.slice()), up = [];
    orig.forEach((n, i) => {
      if (!(appKeys[n[1]] && isG(n)) || i >= W.length) return; const w = W[i] || {};
      if (!sameK(w.pyin, n[1]) || (!PYIN_OWN_AGREE && sameK(w.sieve, n[1]))) return;
      const t = st + n[0]; if (appKeys[n[1]].midi < lo - 0.3) return;
      if (orig.some((x) => Math.abs(st + x[0] - t) <= 0.1 && appKeys[x[1]] && !isG(x) && pcK(x[1], n[1]))) return;
      const Bf = susFrame(y, t - 0.050), Af = susFrame(y, t + 0.025); if (!Bf || !Af) return;
      const f = 440 * 2 ** ((appKeys[n[1]].midi + off - 69) / 12), la = susLevels(Af, f), lb = susLevels(Bf, f);
      if (!(medianOf(la.map((v, q) => v - lb[q])) >= 5)) return;
      if (keyGated(t, n[1])) { keyGatedN++; demoteAfter.push({ t: n[0], key: n[1] }); }   // KEY_GATE form 3: promoted now, made heard-only after The Ear
      up.push(i);
    });
    for (const i of up) { notes[i] = notes[i].slice(0, 3); pyinOwn++; pyinOwnAt.push([Math.round((st + notes[i][0]) * 1000) / 1000, notes[i][1]]); }
  }
  let softGap = 0;
  if (softGapAt.length && notes.length) {   // SOFT_GAP: added last, listen-only, between the notes as they are
    const st = Math.round((first + rebase) * 1000) / 1000;
    // its level as strokeLevels reads every note: against the middle of the notes' own readings, held to -12..+8 dB
    const midL = median(notes.filter((n) => appKeys[n[1]]).map((n) => levelAfter(y, st + n[0], m2hz(appKeys[n[1]].midi + off))));
    for (const [c, m] of softGapAt) {
      const key = keyOf(m), t = Math.round((c - st) * 1000) / 1000; if (!key || t <= 0) continue;
      let i = notes.findIndex((n) => n[0] > t); if (i < 0) i = notes.length;
      if ((i > 0 && t - notes[i - 1][0] < SG_CLEAR) || (i < notes.length && notes[i][0] - t < SG_CLEAR)) continue;
      // form 3: where The Ear Pass has a candidate of its own (an ADD, or a MISS2 / SOFT_NAME / re-strike note) it decides;
      // a listen-only note there changed its verdicts (Conan: its FC3 adds at 19.957 and 22.755 s went in, one 7 ms from this)
      if (earAdd.some((e) => Math.abs(e.t - t) < SG_CLEAR) || [...restrike3At, ...restrike5At, ...restrike7At, ...miss2At, ...softNameAt].some((x) => Math.abs(x[0] - c) < SG_CLEAR)) continue;
      notes.splice(i, 0, [t, key, i > 0 ? notes[i - 1][2] : 1, 'g']); W.splice(i, 0, { sieve: null, pyin: null, rise: null }); levels.splice(i, 0, Math.round(10 * Math.max(-12, Math.min(8, levelAfter(y, c, m2hz(appKeys[key].midi + off)) - midL))) / 10); softGap++;
    }
  }
  const res = { switches: SWITCHES, softGap, softGapAt, pyinOwn, pyinOwnAt, restrike3, restrike3At, restrike5At, restrike7At, miss2At, softNameAt, softDropped, restrikeAfter: [...[...restrike3At, ...restrike5At, ...restrike7At].map(([a, key]) => ({ t: Math.round((a - Math.round((first + rebase) * 1000) / 1000) * 1000) / 1000, key })), ...miss2At.map(([a, key, hg]) => ({ t: Math.round((a - Math.round((first + rebase) * 1000) / 1000) * 1000) / 1000, key, win: 0.045, ...(hg ? { heard: true } : {}) })), ...softNameAt.map(([a, key, hg]) => ({ t: Math.round((a - Math.round((first + rebase) * 1000) / 1000) * 1000) / 1000, key, win: 0.045, same: 0.12, ...(hg ? { heard: true } : {}) }))], keyGated: keyGatedN, demoteAfter, melRenamed, melAfter, attack2, w2Renamed,   // the analyzer's switches, for the upload's log
    notes, levels, strokes: Array.from(ts, (t) => Math.round((t - first - rebase) * 1000) / 1000).filter((t) => t >= 0),   // STROKES_OUT (step 3, rhythm): every stroke's time, in the notes' clock; no note changes
    start: Math.round((first + rebase) * 1000) / 1000, offset: off, maqam: `${FAM_LABEL(win.fam)} on ${SOLFA[win.tonic]}`, shift, keyQuick: T.quick, keyWritten,
    maqamFamily: FAM_LABEL(win.fam), tonic: SOLFA[win.tonic], maqamOr: T.altName ? { family: FAM_LABEL(T.altName.fam), tonic: SOLFA[T.altName.tonic] } : null, fits: fits.slice(0, 4).map((f) => [`${f.fam} on ${SOLFA[f.tonic]}`, +f.cost.toFixed(3)]),
    nearKey: T.nearKey, fewNotes: T.few, homeSound,
    votes: names.map((n) => n.who), tremTrim: tremTrimmed, tremFlow, crepeFrames: ccache.size, picks: ts.length, merged, dropped: ts.length - D.length, droppedAt, noise, lifted, liftKept, octRunLow, miss2Echo, miss2Open, touches, lowAdded, added, addedFC3, earTrem: EAR_TREM, suggestions: [...earAdd.map((c) => ({ kind: 'ADD', ...c })), ...earRename.map((c) => ({ kind: 'RENAME', ...c })), ...(EAR_REMOVE ? notes.slice(1).filter((n) => n[3] === 'g').map((n) => ({ kind: 'REMOVE', t: n[0], key: n[1], source: 'LISTEN-ONLY' })) : [])].sort((a, b) => a.t - b.t), restruck, quiet, tremolo, byNeighbours, bassBalance: Math.round(bass * 10) / 10, confirmed, lowHeardOnly: low, witnesses: W, end: notes[notes.length - 1][0] + 1,
    seconds: (Date.now() - t0) / 1000,
    ...(T.keyWitness ? { keyWitness: T.keyWitness } : {}),   // KEY_WITNESS hook (Builder 4): the move, why, and the tuning in words (absent when off)
    ...(FAST_PICKS.ON ? { fastPicks: fastAdded.map((t) => Math.round(t * 1000) / 1000) } : {}),   // FAST_PICKS hook (Builder 11): the picks it added (absent when off)
  };
  if (TREM_MID.ON) tremMid(res, y, appKeys);   // TREM_MID hook (Builder 13, off): spans counted in the low band where the treble lists are blind
  const tremBefore = TREM_TRACE.ON ? (res.tremolo || []).map(slimSpan) : null, startBefore = res.start;   // TREM_TRACE (Builder 12, off): the spans before lastPass
  Object.assign(res, lastPass(res, appKeys, { dur: y.length / SR, y, scene: preScene, track }));
  if (tremBefore) res.tremTrace = { finders: tremBefore, startBefore, afterLast: (res.tremolo || []).map(slimSpan) };   // TREM_TRACE   // TWIN_DROP, RING_BLEED, EXTRA_NOTE_PRUNE, PRE_ATTACK_DROP, OUD_EVENT_GATE
  // NATIVE_ML_RESCUE (iOS CoreML only, 100% inert on web when neural == null): rescue genuinely missed notes inside
  // >= 0.30 s gaps using BasicPitch neural onsets + CREPE-full neural pitch, never repeating prev pitch or its +12 harmonic.
  let neuralRescued = 0;
  if (neural && neural.bp && neural.bp.o && neural.bp.o.length && neural.crepe && neural.crepe.t && res.notes.length >= 2) {
    const bp = neural.bp, cf = neural.crepe, st = res.start || 0;
    const scaleMidis = [...new Set(res.notes.map((n) => appKeys[n[1]]?.midi).filter((m) => m != null))];
    const curAbs = res.notes.map((n) => ({ t: st + n[0], midi: appKeys[n[1]]?.midi }));
    const tMin = curAbs[0].t, tMax = curAbs[curAbs.length - 1].t;
    const peaks = [];
    for (let i = 1; i + 1 < bp.o.length; i++) {
      const v = bp.o[i];
      if (v >= 0.40 && v >= bp.o[i - 1] && v >= bp.o[i + 1]) {
        const t = bp.t[i];
        if (t < tMin + 0.05 || t > tMax - 0.05) continue;
        if (peaks.length && t - peaks[peaks.length - 1].t < 0.09) {
          if (v > peaks[peaks.length - 1].v) peaks[peaks.length - 1] = { t, v };
        } else peaks.push({ t, v });
      }
    }
    const midL = median(res.notes.filter((n) => appKeys[n[1]]).map((n) => levelAfter(y, st + n[0], m2hz(appKeys[n[1]].midi + off))));
    const inserted = [];
    for (const pk of peaks) {
      let prev = null, next = null;
      for (const n of curAbs) { if (n.t <= pk.t) prev = n; else { next = n; break; } }
      if (!prev || !next || next.t - prev.t < 0.30 || pk.t - prev.t < 0.12 || next.t - pk.t < 0.09) continue;
      if (inserted.some((q) => Math.abs(q - pk.t) < 0.095)) continue;
      const wEnd = Math.min(next.t - 0.015, pk.t + 0.14);
      if (wEnd <= pk.t + 0.025) continue;
      const ps = [];
      for (let k = 0; k < cf.t.length; k++) {
        if (cf.t[k] >= pk.t + 0.02 && cf.t[k] <= wEnd && cf.m[k] != null && cf.c[k] >= 0.35) ps.push([cf.m[k], cf.c[k]]);
      }
      if (!ps.length) continue;
      ps.sort((a, b) => a[0] - b[0]);
      const tot = ps.reduce((s, p) => s + p[1], 0);
      if (tot / ps.length < 0.48) continue;
      let cw = 0, med = ps[0][0];
      for (const p of ps) { cw += p[1]; if (cw >= tot / 2) { med = p[0]; break; } }
      const mAdj = med - off;
      let bestM = null, bd = 1e9;
      for (const sm of scaleMidis) { const d = Math.abs(sm - mAdj); if (d < bd) { bd = d; bestM = sm; } }
      if (bestM == null || bd > 0.45) continue;
      if (Math.abs(bestM - prev.midi) < 0.7 || Math.abs((bestM - prev.midi) - 12) < 0.7) continue;
      if (Math.abs(bestM - next.midi) < 0.7 && next.t - pk.t < 0.16) continue;
      if ((clickDb(y, pk.t) ?? -99) < -2.0) continue;
      const kName = keyOf(bestM);
      if (!kName) continue;
      const relT = Math.round((pk.t - st) * 1000) / 1000;
      if (relT <= 0) continue;
      let idx = res.notes.findIndex((n) => n[0] > relT);
      if (idx < 0) idx = res.notes.length;
      const ln = idx > 0 ? res.notes[idx - 1][2] : 1;
      const lv = Math.round(10 * Math.max(-12, Math.min(8, levelAfter(y, pk.t, m2hz(bestM + off)) - midL))) / 10;
      res.notes.splice(idx, 0, [relT, kName, ln]);
      if (res.levels) res.levels.splice(idx, 0, lv);
      if (res.witnesses) res.witnesses.splice(idx, 0, { sieve: kName, pyin: kName, rise: null });
      inserted.push(pk.t);
      neuralRescued++;
    }
    res.neuralRescued = neuralRescued;
  }
  // NATIVE_ML_VETO (iOS CoreML only, 100% inert on web when neural == null): use BasicPitch neural onset curve +
  // CREPE-full pitch track to veto quiet/unconfirmed reverb-tail ghost notes where BasicPitch sees zero pluck (<0.05)
  // and 80-4000 Hz broadband energy is not rising (bj <= 0.0). Never touches notes inside tremolos or dual-witness plucks.
  let neuralVetoed = 0;
  if (neural && neural.bp && neural.bp.o && neural.bp.o.length && res.notes.length >= 2) {
    const bp = neural.bp, st = res.start || 0;
    const midK = (k) => (k && appKeys[k] ? appKeys[k].midi : null);
    const sameK = (a, b) => !!(a && b && midK(a) != null && midK(b) != null && Math.abs(midK(a) - midK(b)) <= 0.3);
    const inAnyT = (t) => (res.tremolo || []).some((sp) => t >= sp.t0 - 0.03 && t <= sp.t1 + 0.03);
    const bpPeak = (tAbs) => {
      let lo = 0, hi = bp.t.length;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (bp.t[mid] < tAbs - 0.045) lo = mid + 1; else hi = mid; }
      let mx = 0;
      for (let k = lo; k < bp.t.length && bp.t[k] <= tAbs + 0.045; k++) if (bp.o[k] > mx) mx = bp.o[k];
      return mx;
    };
    const keepN = res.notes.map((n, i) => {
      if (inAnyT(n[0])) return true;
      const tAbs = st + n[0], lv = res.levels ? (res.levels[i] ?? 0) : 0, w = res.witnesses ? (res.witnesses[i] || {}) : {};
      const agS = sameK(w.sieve, n[1]), agP = sameK(w.pyin, n[1]);
      if (agS && agP && n[3] !== 'g') return true;
      const bj = bandLevel(y, tAbs) - bandLevel(y, tAbs - 0.055);
      if (bj > 0.0) return true;
      const pk = bpPeak(tAbs);
      if (pk >= 0.05) return true;
      if ((n[3] === 'g' && lv <= -2.0 && !(agS && agP)) || (n[3] !== 'g' && lv <= -3.5 && !agP)) {
        neuralVetoed++;
        return false;
      }
      return true;
    });
    if (neuralVetoed && keepN.some(Boolean)) {
      res.notes = res.notes.filter((_, i) => keepN[i]);
      if (res.levels && res.levels.length === keepN.length) res.levels = res.levels.filter((_, i) => keepN[i]);
      if (res.witnesses && res.witnesses.length === keepN.length) res.witnesses = res.witnesses.filter((_, i) => keepN[i]);
    }
    res.neuralVetoed = neuralVetoed;
  }
  Object.assign(res, ornPass(res, appKeys, y));   // ORN_*: ornaments onto their main notes
  if (MAQAM_NAME.ON) applyMaqamName(res, track, appKeys);   // MAQAM_NAME (off): the maqam's name from measured pitch and where the tune rests; notes unchanged
  if (FAST_PICKS.ON && FAST_PICKS.SURE) res.fastPicksDropped = dropUnsureAdded(res, fastAdded);   // FAST_PICKS hook (Builder 11): only sure notes from added picks
  try {   // LONG_OPT (release 914): the caches are let go after EVERY step that may read them (the key witness and LATE_STROKES too); a later read rebuilds them
    const done = completeAnalysis(res, y, appKeys);
    // KEY_WITNESS on the final notes (4b). After a move, MAQAM_NAME names the MOVED notes again (the judge, 2026-12-18: the
    // namer had spoken in the old key, so the page showed the witness's name with the namer's sureness, and the private trial
    // the namer's unmoved name); the witness's name is the namer's prior, as the reader's is the first time
    if (KEY_WITNESS.ON) { const kw = keyWitnessLast(done, y, SR, appKeys, { win, shift, PREF, FAMILIES, USUAL_TONICS, FAM_LABEL }); if (kw.move && MAQAM_NAME.ON) applyMaqamName(done, track, appKeys); }
    if (LATE_STROKES.ON) lateStrokes(y, done, appKeys, { env, peaks, DETECTORS, FPS, rfft, strokeAttacks, scoreOudEvent });   // LATE_STROKES hook (Builder 12): missed fast strokes, written after The Ear
    if (UNSURE_WITNESS.ON) unsureWitness(y, done, appKeys, { rfft });   // UNSURE_WITNESS hook (Builder 16): heard-only notes a second witness confirms, made sure after The Ear
    if (UNSURE_KEEP.ON) unsureKeep(y, done, appKeys, { hfRise });   // UNSURE_KEEP hook: heard-only notes with a pick, pYIN's name and their own pitch, made sure after The Ear
    if (SHADE_RUN.ON) shadeRun(y, track, done, appKeys);   // SHADE_RUN hook: after UNSURE_KEEP, whose notes follow the shade
    return done;
  } finally { if (LONG_OPT.ON) releaseLongCaches(); }   // LONG_OPT: the level band and rsAttacks' list go
}

// TREM_TRACE (2026-12-19, Builder 12; diagnostics only, OFF): the tremolo spans the finders made before lastPass and those
// left after it, in res.tremTrace, so a lab tool can tell where each true span is lost; startBefore = res.start before lastPass
// (its moveOrigin may move it; the finders' times are in the old base). ON false: no field, nothing changes.
export const TREM_TRACE = { ON: false };
// TREM_EVIDENCE (2026-12-19, Builder 13; OFF): lastPass's strict tremolo rule (a drum or speech scene) wants 3-4 SURE notes of
// the span's note, so a real tremolo whose strokes are written heard-only is dropped (17 of the fast benchmark's 38 held true
// spans). With the switch on, a span the sure-note rule drops is kept when its own strokes are in the sound: OWN or more notes
// of its note written (sure or heard-only), PURITY of the span's notes; AND a stroke train on its pitch: the densest WIN s of
// the span holds MIN or more stroke attacks (strokeAttacks) whose harmonic comb at the span's pitch stands HSNR dB over its
// floor (oud-gate harmonicSnr: plucks 20-35, drum hits and speech 4-16; its voice line is 14) and that are not a drum hit
// (scoreOudEvent isDrum). MIN in WIN = 10 a second: the made set's tremolos are 10-20 a second, its repeated picks (not
// tremolos) 6-8; a drum grid or a sung line has no such train on one pitch.
// Measured (fast benchmark --after, ON vs 914): held spans found 2 -> 14 of 38, false 5 -> 9; dev 18 -> 19 of 27, false 7 -> 7;
// notes unchanged on both halves; certain real songs 213 of 244 sure, wrong 3, unchanged; tremolo exam 34 of 34. The 4 new false
// spans: 3 repeated picks at 8 a second under the voice (the attack list doubles them) and 1 real tremolo named a quarter tone
// off (miN as mi). ON false: the old rule exactly.
// TREM_MID (2026-12-19, Builder 13; OFF): every tremolo finder counts strokes from the TREBLE attack lists (strokeAttacks
// 4-10 kHz, trebleAttacks). Where a tremolo's pick clicks do not rise over the room noise there, the lists are blind (the
// fast benchmark's dev: la 16.50 s 0 of 7 strokes, sol 3.11 s 1 of 15, laHF 12.80 s 1-2 of 9) while its notes are still
// written, so no span is made. With the switch on, a run of RUN or more written notes of one pitch class (octave twins and
// one stray between them allowed, under 0.25 s apart) with no span on it, where the treble lists hold under TREB of the
// written count, has its strokes counted in the 80-1500 Hz band (TREM_SPAN's detrended loudness, 2 ms frames: a peak over
// +-14 ms that stands RISE dB over the lowest of the 30 ms before, GAP s apart); it becomes a span ('mid') only with RUN or
// more strokes at RATE or more a second (the made set's tremolos are 10-20 a second, its repeated picks 6-8).
// MEASURED, NOT PROMISING IN THIS FORM (dev, cached readings): the band's peaks are not strokes. The 3 blind tremolos are found
// (RISE 1.5-4.5) but so are 2 repeated-pick runs at 6-8 a second (sol 7.97 s, 17.83 s on song-bayati-re), counted at 14-17 a
// second: a pluck and its course partner / beating give two or three peaks; the true la at 12/s reads 18/s. At RISE 6: 2 true,
// 1 false. An autocorrelation rate of the same band reads the blind tremolos at 6-9 a second (every other stroke: weak up
// strokes) and the repeats at 8-12. Kept OFF for whoever develops it (a stroke counter that holds on dev's repeats). ON false: none.
export const TREM_MID = { ON: false, RUN: 5, TREB: 0.5, RISE: 1.5, GAP: 0.04, RATE: 10 };
function midStrokes(e, a, b, K = TREM_MID) {   // stroke times (s) in the detrended 80-1500 Hz loudness between a and b
  const out = [], i0 = Math.max(15, Math.floor(a / 0.002)), i1 = Math.min(e.length - 8, Math.ceil(b / 0.002));
  for (let i = i0; i <= i1; i++) {
    let mx = -Infinity; for (let k = i - 7; k <= i + 7; k++) mx = Math.max(mx, e[k]); if (e[i] !== mx) continue;
    let mn = Infinity; for (let k = i - 15; k < i; k++) mn = Math.min(mn, e[k]);
    if (e[i] - mn >= K.RISE && (!out.length || i * 0.002 - out[out.length - 1] >= K.GAP)) out.push(i * 0.002);
  }
  return out;
}
function tremMid(res, y, appKeys, K = TREM_MID) {
  const st = res.start || 0, mid = (k) => (k && appKeys[k] ? appKeys[k].midi : null), pcEq = (u, v) => { const d = (((u - v) % 12) + 12) % 12; return d < 0.3 || d > 11.7; };
  const N = res.notes.filter((n) => mid(n[1]) != null).map((n) => ({ t: st + n[0], m: mid(n[1]), k: n[1] })).sort((u, v) => u.t - v.t);
  const spans = (res.tremolo || []).map((sp) => [st + sp.t0, st + sp.t1]);
  let e = null, TA = null, SA = null; const add = [];
  for (let i = 0; i < N.length;) {
    let j = i; const own = [i];
    for (;;) {
      if (j + 1 < N.length && pcEq(N[j + 1].m, N[i].m) && N[j + 1].t - N[j].t < 0.25) { j++; own.push(j); }
      else if (j + 2 < N.length && pcEq(N[j + 2].m, N[i].m) && N[j + 2].t - N[j].t < 0.25) { j += 2; own.push(j); }
      else break;
    }
    const a = N[i].t, b = N[j].t;
    if (own.length >= K.RUN && !spans.some(([u, v]) => Math.min(b, v) - Math.max(a, u) > 0.3 * Math.max(0.05, b - a))) {
      if (!TA) { TA = trebleAttacks(y); SA = strokeAttacks(y); }
      const inn = (L) => L.filter((t) => t >= a - 0.03 && t <= b + 0.03).length;
      if (Math.max(inn(TA), inn(SA)) < K.TREB * own.length) {
        if (!e) e = tremoloSpans(y).e;
        const T = midStrokes(e, a - 0.03, b + 0.08, K), rate = T.length >= 2 ? (T.length - 1) / (T[T.length - 1] - T[0]) : 0;
        if (T.length >= K.RUN && rate >= K.RATE) {
          const cnt = {}; for (const q of own) cnt[N[q].k] = (cnt[N[q].k] || 0) + 1;
          const key = Object.keys(cnt).sort((u, v) => cnt[v] - cnt[u])[0], r3 = (x) => Math.round(x * 1000) / 1000;
          add.push({ t0: r3(T[0] - st), t1: r3(T[T.length - 1] + 1 / rate - st), midi: appKeys[key].midi, key, count: T.length, rate: Math.round(rate * 100) / 100, from: 'mid', times: T.map((t) => r3(t - st)) });
        }
      }
    }
    i = j + 1;
  }
  if (add.length) res.tremolo = [...(res.tremolo || []), ...add].sort((u, v) => u.t0 - v.t0);
  res.tremMid = add.length;
}
// ON since 2026-12-19 (build 915): Builder 13 (fix/trem 41d12d8): made-held spans found 2 -> 14 of 38 (false 5 -> 9), made-dev
// 18 -> 19 of 27 (false 7), notes identical on both halves, certain songs, اعبر and the tremolo exam unchanged; checked again
// by the 915 release on the fast benchmark with the merged reader. TREM_MID and TREM_TRACE stay off.
export const TREM_EVIDENCE = { ON: true, OWN: 4, PURITY: 0.75, WIN: 0.6, MIN: 6, HSNR: 14 };
function tremStrokesOk(sp, r, y, atkOf, mid, famPc) {
  const K = TREM_EVIDENCE, st = r.start || 0, off = r.offset || 0;
  const all = r.notes.filter((n) => n[0] >= sp.t0 - 0.03 && n[0] <= sp.t1 + 0.03 && mid(n[1]) != null), own = all.filter((n) => famPc(mid(n[1]), sp.midi));
  if (own.length < K.OWN || own.length < K.PURITY * all.length) return false;
  const f0 = m2hz(sp.midi + off), T = atkOf().filter((t) => t >= st + sp.t0 - 0.03 && t <= st + sp.t1 + 0.03).filter((t) => {
    const e = scoreOudEvent(y, t, f0, SR); return e.hsnr >= K.HSNR && !e.isDrum; });
  for (let i = 0; i < T.length; i++) { let j = i; while (j + 1 < T.length && T[j + 1] < T[i] + K.WIN) j++; if (j - i + 1 >= K.MIN) return true; }
  return false;
}
const slimSpan = (s) => ({ t0: s.t0, t1: s.t1, midi: s.midi, key: s.key, count: s.count, rate: s.rate, from: s.from, two: !!s.two, short: !!s.short });
export function completeAnalysis(res, y, appKeys) {
  alignReading(res);
  const rolls = alternatingRolls(y, res, appKeys, rfft);
  const doubled = doubledStrokes(y, res);   // after the rolls, so a dropped span opens nothing new; the notes stay as written
  if (doubled.length) { const out = new Set(doubled.map((d) => d.span)); res.tremolo = res.tremolo.filter((sp) => !out.has(sp)); res.tremDoubled = doubled.map(({ span, e }) => ({ t0: span.t0, t1: span.t1, key: span.key, rate: span.rate, count: span.count, ...e })); }
  if (rolls.length) res.tremolo = [...(res.tremolo || []), ...rolls].sort((a, b) => a.t0 - b.t0);
  if (TREM_PERIOD.ON) res.tremPeriod = { split: TREM_PERIOD.SPLIT ? periodSplit(res, appKeys) : 0, runs: TREM_PERIOD.RUNS ? periodSpans(res, y, appKeys).length : 0, named: TREM_PERIOD.NAME ? nameSpans(res, y, appKeys) : [] };   // TREM_PERIOD hook (Builder 15; ON since build 916, NAME on, TWO off): written runs whose stroke period reads fast
  res.oud = oudCheck(res);   // UP_NOT_OUD: read by the page before The Ear (js/my-songs.js notOud)
  return res;
}
// UP_NOT_OUD (2026-12-11, the upload critic F1: 10 s of pink noise became a 60-note "song" marked clear, and pure tones a
// 31-note one): is this solo oud? An oud string sounds its overtones, so where the readers hear a note they agree: the
// harmonic template, pyin and the sieve name the same note at most picks (median 85% on the exam's dev half), and pyin
// hears a pitch at nearly every pick (median 100%). Noise: 2% agree, a pitch at 15% of picks; pure tones (no overtones):
// 0% agree. Refused when, over 5 picks or more, all three agree at under ALL_MIN of them or pyin hears a pitch at under
// VOICED_MIN. Chosen on the dev half only, with room: its lowest are 13% and 61% (one of his phone takes). Not caught:
// a voice (it has overtones too; singing reads like a played tune), so the start screen says what works.
// OUD_CHECK.TWO (2026-12-18, Builder 10; OFF): a real oud under a hand drum and soft singing was refused (the owner's drum
// clip: agree 0.02). Measured: pyin is ONE pitch tracker, and there it follows the voice / the drum (its names sit at 46-53,
// at its 100 Hz floor and under every note the other two readers hear), while the harmonic template and the sieve name the
// same oud-range note at 36% of the picks. So when all three agree too rarely, the recording is still oud when the TWO
// harmonic readers agree on a note from the low la up (TWO_MIN of the picks; agreements under TWO_LOW are a drum's dum).
// Measured (Support/State/exam/clips/oudcheck-base.txt): noise 0.07, pure tones 0.10, a darbuka stem 0.06, a separated
// percussion track 0.20, a separated voice 0.07 stay refused; the drum clip 0.36. It can only accept a recording that the
// check refuses today (it acts only under ALL_MIN). false = as before.
// TWO ON since 2026-12-19 (build 913): Builder 10's run (fix/clips, stored votes): the owner's drum clip refused -> kept
// (0.36 against TWO_MIN 0.30); noise, pure tones, a darbuka stem, a separated voice and a percussion track still refused;
// the open exam's dev half and the hard card unchanged (it acts only on recordings refused today).
// OUD_CHECK.TALK (25 December 2026): somebody only talking became a "song" of about 60 sure notes. A speaking voice slides nearly all the time and its
// pitches fit no maqam: refused when both are so. 50 real uploads: slides at most 0.189, best fit at most 0.136; talk from 0.34 and 0.169. An oud
// with talk over it stays (0.161 and 0.091 at most). TALK: false = build 961.
export const OUD_CHECK = { ALL_MIN: 0.07, VOICED_MIN: 0.4, PICKS_MIN: 5, TWO: true, TWO_MIN: 0.3, TWO_LOW: 45, TALK: true, TALK_GLIDE: 0.26, TALK_FIT: 0.15 };
export function oudCheck(r) {
  const V = (r.votes || []).filter(Boolean), n = V.length;
  const all = V.filter((v) => v.template != null && v.template === v.pyin && v.pyin === v.sieve).length / Math.max(1, n);
  const voiced = V.filter((v) => v.pyin != null).length / Math.max(1, n);
  const two = V.filter((v) => v.template != null && v.template === v.sieve && v.template >= OUD_CHECK.TWO_LOW).length / Math.max(1, n);
  const fewAgree = all < OUD_CHECK.ALL_MIN && !(OUD_CHECK.TWO && two >= OUD_CHECK.TWO_MIN);
  const talk = OUD_CHECK.TALK && (r.scene?.metrics?.vocalGlide || 0) > OUD_CHECK.TALK_GLIDE && (r.fits?.[0]?.[1] || 0) > OUD_CHECK.TALK_FIT;
  const notOud = n >= OUD_CHECK.PICKS_MIN && (fewAgree || voiced < OUD_CHECK.VOICED_MIN || talk);
  return { picks: n, agree: Math.round(all * 100) / 100, voiced: Math.round(voiced * 100) / 100, ...(OUD_CHECK.TWO ? { two: Math.round(two * 100) / 100 } : {}), ...(talk ? { talk } : {}), notOud };
}
// For the exam's prints only (tools/lab/exam/prints.mjs): the analyzer's own measures, unchanged, reachable from a tool.
export const _debug = { midStrokes, tremoloSpans, rfft, WAudio, sieve, DETECTORS, FPS, SR, m2hz, clickDb, bassBalance, rise3, strokeAttacks, flowSpans, trebleAttacks, strokeKeys, bandLevel, shortSpans, strictStrokes };
// every switch and knob above, for the upload's log (js/my-songs.js, the owner's "all upload logs")
export const SWITCHES = { LONG_OPT, DOUBLED, TWIN_DROP, RING_BLEED, ECHO_DROP, REACH_STOP, OCT_TIE_LOW, P2_ON, P2_GAP, P2_LOUDER, P2_CLICK, P2_QUIET, F1_ON, F1_CLICK, OCT3_LIFT, OCT3_NEIGHBOURS, BASS_CUT, OCT4_BAR, RESTRIKE_ON, RS_WINDOW, RS_RING, EAR_RENAME, READER_RENAME, WITNESS_RENAME, W2_RENAME, W2_GUARD, W2_CAND, KEY_ON, KEY_SHARE, LOW_ON, LOW2_ON, V1R2_ON, V1R3_CLICK, FC3_ON, FC3_NEAR, FC3_BAR, EAR_ADD, EAR_POOL, POOL_SIEVE, POOL_V1R2, EAR_S1, S1_NEAR, EAR_REMOVE, MISS_ON, MISS_NEAR, MISS_GAP_LO, MISS_GAP_HI, MISS_SPAN, MISS_CLEAR, QUIET_ON, QUIET_DB, TREM_SPAN, TREM_STRENGTH, TREM_WINDOWS, TREM_RUNS, TREM_RUN_GAP, TREM_RUN_STRENGTH, TREM_SOS, TREM_SG, TREM_COUNT, TREM_RUNS3, TREM_STROKES, TREM_BEATFILL, TREM_MIN, ATTACK2, EAR_TREM, LEVEL_SOS, TREM_ONE, TREM_RECOUNT, TREM_GRID, TREM_SPLIT, A2_LOUD, MEL_RENAME, MEL_AFTER, RESTRIKE3, RESTRIKE5, PYIN_OWN, MISS2, KEY_GATE, PICK_SHADOW2, TREM_TRIM, RESTRIKE7, SOFT_NAME, SOFT_FINDER, SF_LOUD, TREM_FLOW, FLOW_GAP, FLOW_MIN, FLOW_PURE, FLOW_LONG, FLOW_HALF, FLOW_LEN, FLOW_REACH, FLOW_SHARE, FLOW_FALL, FLOW_UPS, FLOW_CLEAR, TREM_TOUCH, TREM_SHORT, SHORT_GAP, SHORT_MIN, SHORT_PURE, SHORT_LEN, LIFT_KEEP, LIFT_KEEP_GAP, OCT_RUN_LOW, PYIN_OWN_AGREE, SUBHARM_GUARD, FLOW_STRICT, MISS2_ECHO, MISS2_OPEN, OPEN_MIDI, OPEN_RING, TREM_ONSET, ONSET_HOP, ONSET_BACK, TREM_EVIDENCE, TREM_MID };
