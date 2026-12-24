// THE EAR in the page (2026-12-02; a port of tools/lab/proof/sound_rating.py; its standard is
// docs/memory/songs-and-audio/the-ear.md, E1-E6: it compares two versions of the SAME clip only). Three parts, each a similarity between the
// recording and the app's notes-alone render, scored against chance (the render shifted around in a circle):
//   rhythm   Pearson r of the onset-strength curves (as librosa's onset_strength: 128 mel bands of a 2048-point power
//            STFT, hop 256 at 22050 Hz, in dB with an 80 dB floor, the mean positive rise per frame), each through a
//            3-frame running maximum;
//   melody   the mean cosine of 24-bin (quarter-tone) chroma frames where the recording is within 40 dB of its loudest
//            (librosa's CQT chroma is replaced here by a 4096-point STFT folded into 24 classes: same notes, cheaper);
//   loudness Pearson r of the RMS curves in dB (frame 1024, hop 512).
// rating = their mean. THE EAR PASS, ADD (earAdd): candidate notes (the analyzer's `earAdd`) are kept one by one, in time
// order, only if the rating of the 2 s around each (chance shift 1 s) rises when it is added (E4). E3: the notes are
// played at the recording's own pitch (the tuning the app read, r.offset), so The Ear hears pitch on a recording tuned
// high or low.
import { SR, fft, rate as rateCore } from './ear-rate.js';
export { SR };
// WHOLE (was EAR_WHOLE, on since 2026-12-03, switch removed 2026-12-11; decisions.md): every render The Ear Pass rates
// holds all notes from the song's start to 1.2 s after the change, so each note gets the same take and ring as in the
// whole song (the 6 s window before it gave some notes other takes than the Mac's whole-song render).
const WHOLE_AFTER = 1.2;
import { safeOn, whenGone } from './safe.js';
import { setEarRender } from './plucks.js';   // SOUND_C2: The Ear's renders keep the sound it was measured on
// THE MAC'S EAR (was EAR_MAC, on since 2026-12-03, switch removed 2026-12-11; second builder's "THE EAR ON THE MAC,
// EXACTLY"): (1) E3 by rolling the
// RECORDING's chroma by -round(offset x 2) quarter-tone bins, the notes rendered at their written pitch (rendering them
// at midi + offset changed the player's sound itself: Player 1 at 5.29 s, loudness 65 -> 31); (2) each render placed
// so that its first ATTACK (the first 2 ms block at half the loudest of its first 0.4 s) sits on the first note's time,
// not its start 0.1 s (the plucks' attacks come 5-9 ms in; rhythm at 5.29 s 81 -> 89). Checked on the Mac's own renders:
// rhythm and loudness equal to 0.1; melody (FFT chroma for the Mac's constant-Q) within a few points.
// EAR_MARGIN (2026-12-03): The Ear Pass makes a change only if the 2 s rating rises by more than this. On Player 1 the
// rises under 1 were one wrong rename (34.51 fa -> mi, +0.7; the chart says fa) and one with no chart note (37.14, +0.2);
// every change the charts call right rose by 1.4 or more. Set on Players 1 and 2 only: the exam's wobble margin replaces it.
export const EAR_MARGIN = 1.0;
// HIGH_F5 (2026-12-12, the owner's upload orders item 6: js/notes.js names notes up to the high فا, midi 77): naming only,
// so The Ear's octave searches still stop at high لا (69), where the keys stopped when they were measured.
const EAR_TOP = 69.01;
// the rating (js/ear-rate.js): the recording's chroma rolled by its tuning
export function rate(o, c, shift = 1.0, offset = 0) { return rateCore(o, c, shift, offset); }
// EAR_WORKER (2026-12-11, code review F1: The Ear froze the page for up to 4.7 s at a time, 64 s in all, on a 60 s upload):
// every rating runs in js/ear-worker.js, the same code, so the results are identical; the renders stay on the page
// (OfflineAudioContext). A rating is started while the next render is made. Without a Worker, or if it fails, the
// page rates as before, after a pause that lets a tap through. The worker closes after 20 s without work.
export const EAR_WORKER = true;
let earW = null, earSeq = 0, earIdle = 0;
const earWait = new Map();
function earWorker() {
  if (earW === false || !EAR_WORKER || typeof Worker === 'undefined') return null;
  if (earW) return earW;
  try {
    earW = new Worker(new URL('./ear-worker.js', import.meta.url), { type: 'module' });
    const mine = earW, life = safeOn('EAR_LIFE') ? 'oud.ear.' + Date.now() + '.' + Math.random() : null; let unwatch = null;
    earW.onmessage = ({ data: m }) => {
      if (m.alive) { if (earW === mine) unwatch = whenGone(life, () => { if (earW === mine) mine.onerror(); }); return; }   // EAR_LIFE: it ended without a word: as when it breaks
      const q = earWait.get(m.id); if (!q) return;
      earWait.delete(m.id); if (m.error != null) q.here(); else q.res(m.r);
      clearTimeout(earIdle);
      if (!earWait.size) earIdle = setTimeout(() => { if (!earWait.size && earW) { unwatch?.(); earW.terminate(); earW = null; } }, 20000);
    };
    earW.onerror = (e) => {   // it could not start (or broke): the waiting ratings are made on the page
      if (e && e.preventDefault) e.preventDefault();
      unwatch?.(); const w = earW; earW = false; try { w.terminate(); } catch (_) {}
      const q = [...earWait.values()]; earWait.clear(); q.forEach((x) => x.here());
    };
    if (life) earW.postMessage({ life });
  } catch (_) { earW = false; }
  return earW || null;
}
// a pause that lets the page handle a tap (a MessageChannel message: not slowed down in a background tab as a timer is)
const earPause = () => new Promise((r) => { if (typeof MessageChannel === 'undefined') { setTimeout(r, 0); return; } const ch = new MessageChannel(); ch.port1.onmessage = () => { ch.port1.close(); r(); }; ch.port2.postMessage(0); });
let earPausedAt = 0;
const earBreathe = () => { const now = Date.now(); if (now - earPausedAt < 40) return null; earPausedAt = now; return earPause(); };   // at most every 40 ms of work
export function rateAsync(o, c, shift = 1.0, offset = 0) {
  return new Promise((res, rej) => {
    const here = () => earPause().then(() => { try { res(rate(o, c, shift, offset)); } catch (e) { rej(e); } });
    const w = earWorker();
    if (!w) { here(); return; }
    const id = ++earSeq; earWait.set(id, { res, here });
    clearTimeout(earIdle);
    try { w.postMessage({ id, o, c, shift, offset }); } catch (_) { earWait.delete(id); here(); }
  });
}
export const TREM_OWN = true, TREM_STRICT = true;
// TREM_PERSPAN (2026-12-06, the owner: tremolos played "smoothly, really smoothly"; measured on .83: on Player 1 and his take
// NO tremolo was played as a tremolo: 'own' was every span's default way even when it rated below as written, so every span
// carried a way, the whole clip fell 0.2 point, and TREM_STRICT sent ALL spans back at once): each span keeps a way only when
// its best way beats as written by PERSPAN_GAIN on its own window; the whole clip is only a guard: while it falls more than
// PERSPAN_GUARD below as written, the span that gained least goes back to as written.
export const TREM_PERSPAN = true, PERSPAN_GAIN = 2.0, PERSPAN_GUARD = 1.0;
// EAR_LISTEN (2026-12-05, the owner on the Arabic-text video: "it sounds wrong"; the lead's ruling on .90): The Ear's
// TREMOLO pass rated each way on a render unlike what Listen plays (every note at one strength, at standard pitch, its
// chroma rolled by the rounded tuning): on that video it judged the tremolo's strokes, once as loud as their notes
// (js/plucks.js FLOW_LEVEL), 0.1 under the written notes and dropped them, though as Listen plays they rate the same and
// leave no pause. Now earTrem and its whole-clip guard render what Listen plays: each note at its level (js/library.js
// buildPass's gains), heard-only notes marked (js/plucks.js OCT_DOUBLE acts), at the recording's own pitch (midi +
// offset), rated with no roll. The Ear Pass of adds and renames is unchanged.
export const EAR_LISTEN = true;
// OCT_JUDGE (2026-12-04, the second builder's melody octave judge: a bass struck under the tune looks like a low tune
// note, and the melody around it tells them apart): an OCTAVE rename (from and to 12 half steps apart) skips The Ear and
// is made only when the main notes just before and just after (not 'g', more than 30 ms from it) sit closer to the new
// name: |to - before| + |to - after| below |from - before| + |from - after| by more than 2 half steps. (Player 1 and 2:
// wrong accepted 0; the Arabic video's 1.509 s reH -> re, which The Ear left out by 0.1, made.)
export const OCT_JUDGE = true;
// EAR_DOUBLE (2026-12-04, the second builder's double veto: PASS): an ADD candidate with a main note (not 'g') of the same key
// already written within 0.07 s is not offered to The Ear (it would only write the same stroke twice).
export const EAR_DOUBLE = true;
// EAR_WITNESS_SYNC (2026-12-07, Antigravity): keep r.witnesses aligned with r.notes and r.levels on every Ear ADD/REMOVE.
export const EAR_WITNESS_SYNC = true;
// GHOST_PRUNE (2026-12-07, Antigravity): post-Ear precision cleanup on 'g' notes (runs AFTER The Ear Pass so Ear's own
// whole-clip decisions are untouched): (1) promotes Ear-rescued octave renames with strong energy jump + sustain rise;
// (2) drops mid-phrase pre-pick 'g' touches (<100 ms before a >=6 dB louder main note with falling broadband energy or
// both witnesses disagreeing by pitch class); (3) drops quiet falling 'g' ghosts (level <= -7 dB, broadband jump < -1 dB,
// own sustain rise < 0 dB); (4) drops 0 ms sub-harmonic '<41' LOW_ON 'g' twins; (5) drops isolated quiet harmonic outlier
// 'g' ghosts (level <= -9 dB and >= 14 st above both neighbouring main notes).
export const GHOST_PRUNE = true;
// MEL_G_RENAME (2026-12-07, Antigravity): post-Ear melody-fit rename on non-twin 'g' notes when sieve names a key >=41
// (>2.3 st away, not 12/24), pyin does not agree with the current name, the sieve key fits surrounding main notes >=6 st
// better, and rise >= 0 or pyin matches sieve's pitch class.
export const MEL_G_RENAME = true;
// W2_WIDE_RENAME (2026-12-07, Antigravity): post-Ear rename on non-twin 'g' notes when BOTH sieve and pyin agree on the
// same key >=41 with rise >= 5 (or current key < 41) and melody fit is at least as good.
export const W2_WIDE_RENAME = true;
// BOTH_AGREE_PROMOTE (2026-12-07, Antigravity): post-Ear promotion of non-twin 'g' notes (>=41) where BOTH sieve and pyin
// agree on the note and either (rise >= 5 & level >= -4) or (level >= -1.5 & broadband jump >= 3).
export const BOTH_AGREE_PROMOTE = true;
// RESTRIKE_OCT_FIT (2026-12-07, Antigravity): on bass-cut recordings (<= -12 dB), moves a post-Ear added main note
// (sieve/pyin null, midi 53..61) down 12 st when a main note of its lower octave sits within 0.15 s.
export const RESTRIKE_OCT_FIT = true;
// OCT_SPLIT_PROMOTE (2026-12-07, Antigravity): post-Ear promotion of loud non-twin 'g' notes (>=41) where sieve and pyin
// agree on pitch class 12 st apart (one matching the note, the other +/- 12 st), with level >= -2, broadband jump >= 3,
// (rise >= 3 or broadband jump >= 5), and no main note of the same pitch class within 0.10 s.
export const OCT_SPLIT_PROMOTE = true;
// SIEVE_HI_PROMOTE (2026-12-07, Antigravity): post-Ear promotion of loud non-twin 'g' notes (>=41) where sieve matches
// the note with strong rise >= 10 dB, level >= -2, broadband jump >= 3, and no same-pitch-class main note within 0.10 s.
export const SIEVE_HI_PROMOTE = true;
// LIFTED_CONFIRMED_PROMOTE (2026-12-07, Antigravity): fixes the OCT3_LIFT demotion paradox where a real stroke confirmed
// by BOTH sieve and pyin at its lower octave became 'g' solely because OCT3_LIFT moved it +12 st above both witnesses.
// Promotes non-twin 'g' notes with sieve==pyin==key-12, level >= -2, broadband jump >= 4, and no same-pc main within 0.10 s.
export const LIFTED_CONFIRMED_PROMOTE = true;
// PYIN_HI_PROMOTE (2026-12-07, Antigravity): post-Ear promotion of loud non-twin 'g' notes inside the song's melody range
// (41..p95+2) where pyin agrees with rise >= 7 dB, level >= -2, broadband jump >= 4, and no same-pc main within 0.10 s.
export const PYIN_HI_PROMOTE = true;
// POST_EAR_LEVELS (2026-12-07, Antigravity): recompute note loudness at each note's FINAL post-Ear pitch (after Ear
// renames/adds, MEL_AFTER, applyRestrikeAfter, and post-Ear 'g' renames) so renamed notes lose stale -9..-12 dB comb
// levels, restrikeAfter/earAdd notes lose blind previous-note level copies, and slightly detuned fretless notes whose
// narrow +-30c comb crashed below broadband loudness (comb30 < bb - 5 dB) are rescued via +-45c comb / broadband floor.
export const POST_EAR_LEVELS = true;
// VALLEY_RESTRIKE_PRUNE (2026-12-07, Antigravity): drops post-Ear restrikeAfter additions (no detector witnesses, not
// Ear-verified) that land in a deep silence valley (relBB <= -6 dB and broadband jump <= -5 dB).
export const VALLEY_RESTRIKE_PRUNE = true;
// SUBHARM_RESCUE (2026-12-07, Antigravity): rescues non-twin 'g' notes written below the oud's range (<41: doLL..miLL)
// when sieve names a valid oud pitch >=41 with strong rise (>=5 dB) or broadband jump (>=4 dB), choosing the octave
// closest to surrounding main notes.
export const SUBHARM_RESCUE = true;
// W2_OCT_RENAME (2026-12-07, Antigravity): extends W2_WIDE_RENAME when sieve and pyin agree on the same pitch class
// (same key or 12 st apart) with strong broadband jump (>=5 dB) or rise (>=5 dB), picking the octave best fitting the melody.
export const W2_OCT_RENAME = true;
// SUBHARM_PYIN_PROMOTE (2026-12-07, Antigravity): promotes non-twin 'g' notes (>=41) where sieve confirms the note and
// pyin only dissented to an impossible sub-oud octave (<41), with level >= -3.5 dB, broadband jump >= 4 dB, rise >= 2 dB.
export const SUBHARM_PYIN_PROMOTE = true;
// GAP_STROKE_PROMOTE (2026-12-07, Antigravity): inside real main-note gaps (>=0.45 s between surrounding main notes),
// promotes confirmed non-twin 'g' notes (>=41) on a ringing string (both witnesses agree, octave-split, or strong pyin).
export const GAP_STROKE_PROMOTE = true;
// RING_REPEAT_PROMOTE (2026-12-07, Antigravity): promotes loud non-twin 'g' strokes (>=41) confirmed by BOTH sieve and
// pyin on a still-ringing string (level >= -2.5 dB, rise >= 0 dB, broadband jump >= -1 dB, no same-pc main within 0.10 s).
export const RING_REPEAT_PROMOTE = true;
// OCT_SPLIT_LOUD (2026-12-07, Antigravity): extends OCT_SPLIT_PROMOTE to level >= -2.5 dB (and bj >= 2 when lv >= +1 &
// rise >= 3, plus very loud strong strokes lv >= +1 & bj >= 6 & rise >= 5 with nearest same-pc main >= 0.05 s away).
export const OCT_SPLIT_LOUD = true;
// WITNESS_LOUD_PROMOTE (2026-12-08, Antigravity): recovers remaining real in-range (41..p95+2) non-twin 'g' strokes
// hidden from Compare: (a) loud (>= 0 dB) both-agree or octave-split strokes on a ringing string (bj >= -1);
// (b) octave-matched sieve with massive rise (>= 12 dB, lv >= -2, bj >= 3); (c) sharp single-witness strokes
// (sieve or pyin match, lv >= -2.2, rise >= 4.5, bj >= 5); (d) very loud sharp own-rise strokes (lv >= -1.5, bj >= 6,
// rise >= 9 or verified own sustain rise >= 6 on KEY_GATE additions).
export const WITNESS_LOUD_PROMOTE = true;
// DEAD_RESTRIKE_PRUNE (2026-12-08, Antigravity): after POST_EAR_LEVELS measures the true level of restrikeAfter
// additions (sieve == null && pyin == null && !earAdded), drops any that measure <= -10 dB with falling energy (bj <= 0).
export const DEAD_RESTRIKE_PRUNE = true;
// TREM_STROKE_PROMOTE (2026-12-08, Antigravity): promotes confirmed non-twin 'g' strokes (>=41, lv >= -8 dB) sitting inside
// a detected tremolo span of the same pitch (exact witness match, or octave-witness match with rise >= 1.5 dB) so Compare
// does not drop boundary/interior tremolo strokes and leave 300-480 ms pauses before or inside tremolos.
export const TREM_STROKE_PROMOTE = true;
// OCT_MELODY_FIT (2026-12-08, Antigravity): post-Ear octave error correction (before POST_EAR_LEVELS so fixed octaves
// get their true loudness measured): (1) witness-confirmed octave fix when sieve or pyin names the exact +/-12 st octave
// and reduces melody jump >= 6 st while landing <= 7 st from both surrounding main notes (guarded against lifting bass
// notes on bass-cut clips from pyin alone); (2) isolated mid-register -12 drop (m >= 50, e.g. re -> reH) or high +12
// spike (m >= 64, e.g. faH -> fa, laH -> la) flanked within 0.45 s by melody notes >= 7 st away that lands <= 5 st
// from both neighbors (cutting jump >= 12 st).
export const OCT_MELODY_FIT = true;
// (EAR_PASS_LISTEN, off since 2026-12-08 and removed 2026-12-11: The Ear Pass renders every note at one strength; pre-Ear
// r.levels hold stale comb levels before POST_EAR_LEVELS runs, and turning it on dropped upload 196 -> 194.)
// EAR_REFINE (2026-12-08, Antigravity): fast post-Ear Ear-verified refinement pass using real POST_EAR_LEVELS gains,
// finger-lift, rawMidi, and Compare notes + bass twins:
// (1) promotes remaining non-twin 'g' notes when adding them raises The Ear's 2 s Compare rating by > 1.8 points,
//     with one targeted cascade pass for remaining 'g' notes within 1.0 s of a newly promoted note;
// (2) rescues non-octave witness-disagreeing low-level main notes (trying both direct witness keys and melody-fit octaves)
//     when rating (+1.2), melody (+2.5), and harmonic comb energy (dc >= 0) all confirm the new pitch (or a repeated-string
//     witness with comb >= +4 dB and melody >= +4.5), and prunes false earAdded notes whose removal raises rating > 4.0.
export const EAR_REFINE = true;
const REFINE_RENAME_MARGIN = 1.2, REFINE_MELODY_MARGIN = 2.5, REFINE_REMOVE_MARGIN = 4.0, REFINE_PROMOTE_MARGIN = 1.8;
const lift = () => 0;   // the notes rendered at their written pitch (THE MAC'S EAR)
function attackAt(x) {   // samples.py attack(): the render's first attack, in samples
  const f = Math.floor(0.002 * SR), n = Math.floor(Math.min(x.length, Math.floor(0.4 * SR)) / f), lv = new Float64Array(n);
  let m = 0; for (let b = 0; b < n; b++) { let v = 0; for (let k = 0; k < f; k++) v = Math.max(v, Math.abs(x[b * f + k])); lv[b] = v; m = Math.max(m, v); }
  for (let b = 0; b < n; b++) if (lv[b] >= 0.5 * m) return b * f;
  return 0;
}
// EAR_CLIP (2026-12-12, the owner's upload orders item 3: The Ear took 106 s of a 3 min upload; on Player 1, 73 of its 113 s
// were renders, 137 of them, 2201 s of sound, 16 s each on average, for 2-3 s rated): the same notes are rendered, but only
// the part a rating reads (js/plucks.js renderPlucks `win`, EAR_CLIP there: every note keeps its take, stroke and stops;
// the voices that still sound in the part are made, and the render stops at its end). The first attack, which places the
// render on the recording, is read from a 0.45 s render of the start (the same first 0.4 s), kept while the start's notes
// stay the same. cutRender returns exactly what the full render gave: c[i] = full[off + i], off = the part's start + the
// attack. A render callback that ignores the option gives the full render, which is then used as before.
export const EAR_CLIP = true;
export { cutRender };   // for the sample-by-sample check (tools/lab/ui-tests/ear-clip-same.cjs)
const headAt = new Map();
async function cutRender(render, list, lo, n, extra = []) {
  const c = new Float32Array(n), put = (x, off, sh) => { for (let i = 0; i < n; i++) { const j = off + i - sh; if (j >= 0 && j < x.length) c[i] = x[j]; } return c; };
  if (!EAR_CLIP) { const x = (await render(list, ...extra)).getChannelData(0); return put(x, Math.round((lo - list[0].t) * SR) + attackAt(x), 0); }
  const key = JSON.stringify([list.filter((q) => q.t < list[0].t + 1).map((q) => [q.t, q.dur, q.midi, q.string, q.gain, q.rawMidi, q.grace, q.finger]), extra]);
  let att = headAt.get(key);
  if (att == null) {
    const head = await render(list, ...extra, { win: { from: 0, to: 0.45 } }), x = head.getChannelData(0);
    if (head.clipShift == null) return put(x, Math.round((lo - list[0].t) * SR) + attackAt(x), 0);   // a full render: as before
    att = attackAt(x); if (headAt.size > 400) headAt.clear(); headAt.set(key, att);
  }
  const off = Math.round((lo - list[0].t) * SR) + att, b = await render(list, ...extra, { win: { from: off / SR - 0.01, to: (off + n) / SR + 0.01 } });
  return put(b.getChannelData(0), off, b.clipShift || 0);
}

// earAdd: r = the analysis (notes relative to r.start, levels, earAdd candidates); y = the recording at 22050 Hz;
// render(notes) = js/plucks.js renderPlucks at 22050 (notes {t, dur, midi, string, gain} in seconds of the recording).
// Returns the candidates kept, in time order. Every note plays at one strength (as the Mac tool's renders).
export async function earAdd(r, y, NOTES, render, onStep = () => {}) {
  const C = (r.earAdd || []).slice().sort((a, b) => a.t - b.t);
  if (!C.length) return [];
  let rows = r.notes.map((n) => ({ t: r.start + n[0], key: n[1] }));
  const objs = (list) => list.map((q, i) => ({ t: q.t, dur: Math.max(0.05, (i + 1 < list.length ? list[i + 1].t : q.t + 0.5) - q.t), midi: NOTES[q.key].midi + lift(r), string: NOTES[q.key].string, gain: 0.9 }));   // E3: at the recording's own pitch
  const windowOf = async (list, T) => {   // the render of the notes from 6 s before T to 1 s after (rings included), cut to T - 1 .. T + 1
    const sel = list.filter((q) => q.t <= T + WHOLE_AFTER), out = new Float32Array(2 * SR);
    if (!sel.length) return out;
    const buf = await render(objs(sel)), x = buf.getChannelData(0), off = Math.round((T - 1 - sel[0].t) * SR) + attackAt(x);   // the render's first attack on the first note (EAR_MAC)
    for (let i = 0; i < out.length; i++) { const j = off + i; if (j >= 0 && j < x.length) out[i] = x[j]; }
    return out;
  };
  const kept = [];
  for (let i = 0; i < C.length; i++) {
    onStep(i / C.length);
    const T = r.start + C[i].t, i0 = Math.round((T - 1) * SR), o = new Float32Array(2 * SR);
    for (let k = 0; k < o.length; k++) { const j = i0 + k; if (j >= 0 && j < y.length) o[k] = y[j]; }
    const withC = [...rows, { t: T, key: C[i].note[1] }].sort((a, b) => a.t - b.t);
    const pa = rateAsync(o, await windowOf(rows, T), 1.0, r.offset), cb = await windowOf(withC, T), a = (await pa).rating, b = (await rateAsync(o, cb, 1.0, r.offset)).rating;
    C[i].without = Math.round(a * 10) / 10; C[i].with = Math.round(b * 10) / 10;
    if (b > a) { kept.push(C[i]); rows = withC; }
  }
  onStep(1);
  return kept;
}

// THE EAR PASS, RENAME (earRename): candidate renames {t, from, to} (song time; the analyzer's `earRename`, RESTRIKE's
// moves) made one by one, in time order, only if the rating of the 2 s around each rises with the new name (E4).
// Changes r.notes in place; returns the renames made.
export async function earRename(r, y, NOTES, render, onStep = () => {}) {
  const C = (r.earRename || []).slice().sort((a, b) => a.t - b.t);
  if (!C.length) return [];
  let rows = r.notes.map((n) => ({ t: r.start + n[0], key: n[1] }));
  const objs = (list) => list.map((q, i) => ({ t: q.t, dur: Math.max(0.05, (i + 1 < list.length ? list[i + 1].t : q.t + 0.5) - q.t), midi: NOTES[q.key].midi + lift(r), string: NOTES[q.key].string, gain: 0.9 }));
  const windowOf = async (list, T) => {
    const sel = list.filter((q) => q.t <= T + WHOLE_AFTER), out = new Float32Array(2 * SR);
    if (!sel.length) return out;
    const buf = await render(objs(sel)), x = buf.getChannelData(0), off = Math.round((T - 1 - sel[0].t) * SR) + attackAt(x);
    for (let i = 0; i < out.length; i++) { const j = off + i; if (j >= 0 && j < x.length) out[i] = x[j]; }
    return out;
  };
  const made = [];
  for (let i = 0; i < C.length; i++) {
    onStep(i / C.length);
    const T = r.start + C[i].t, k = rows.findIndex((q) => Math.abs(q.t - T) < 0.002 && q.key === C[i].from);
    if (k < 0 || !NOTES[C[i].to]) continue;
    const i0 = Math.round((T - 1) * SR), o = new Float32Array(2 * SR);
    for (let q = 0; q < o.length; q++) { const j = i0 + q; if (j >= 0 && j < y.length) o[q] = y[j]; }
    const withC = rows.map((q, n) => (n === k ? { t: q.t, key: C[i].to } : q));
    const pa = rateAsync(o, await windowOf(rows, T), 1.0, r.offset), cb = await windowOf(withC, T), a = (await pa).rating, b = (await rateAsync(o, cb, 1.0, r.offset)).rating;
    C[i].without = Math.round(a * 10) / 10; C[i].with = Math.round(b * 10) / 10;
    if (b > a) { rows = withC; const n = r.notes.findIndex((m) => Math.abs(r.start + m[0] - T) < 0.002 && m[1] === C[i].from); if (n >= 0) r.notes[n][1] = C[i].to; C[i].made = true; made.push(C[i]); }
  }
  onStep(1);
  return made;
}

// THE EAR PASS, REMOVE (earRemove): candidate notes to take out {t, key} (song time; the analyzer's `earRemove`, its
// listen-only notes), taken out one by one, in time order, only if the rating of the 2 s around each rises without it
// (E4). Changes r.notes and r.levels in place; returns the notes taken out.
export async function earRemove(r, y, NOTES, render, onStep = () => {}) {
  const C = (r.earRemove || []).slice().sort((a, b) => a.t - b.t);
  if (!C.length) return [];
  let rows = r.notes.map((n) => ({ t: r.start + n[0], key: n[1] }));
  const objs = (list) => list.map((q, i) => ({ t: q.t, dur: Math.max(0.05, (i + 1 < list.length ? list[i + 1].t : q.t + 0.5) - q.t), midi: NOTES[q.key].midi + lift(r), string: NOTES[q.key].string, gain: 0.9 }));
  const windowOf = async (list, T) => {
    const sel = list.filter((q) => q.t <= T + WHOLE_AFTER), out = new Float32Array(2 * SR);
    if (!sel.length) return out;
    const buf = await render(objs(sel)), x = buf.getChannelData(0), off = Math.round((T - 1 - sel[0].t) * SR) + attackAt(x);
    for (let i = 0; i < out.length; i++) { const j = off + i; if (j >= 0 && j < x.length) out[i] = x[j]; }
    return out;
  };
  const gone = [];
  for (let i = 0; i < C.length; i++) {
    onStep(i / C.length);
    const T = r.start + C[i].t, k = rows.findIndex((q) => Math.abs(q.t - T) < 0.002 && q.key === C[i].key);
    if (k < 0) continue;
    const i0 = Math.round((T - 1) * SR), o = new Float32Array(2 * SR);
    for (let q = 0; q < o.length; q++) { const j = i0 + q; if (j >= 0 && j < y.length) o[q] = y[j]; }
    const without = rows.filter((_, n) => n !== k);
    const pa = rateAsync(o, await windowOf(rows, T), 1.0, r.offset), cb = await windowOf(without, T), a = (await pa).rating, b = (await rateAsync(o, cb, 1.0, r.offset)).rating;
    C[i].with = Math.round(a * 10) / 10; C[i].without = Math.round(b * 10) / 10;
    if (b > a) {
      rows = without; C[i].gone = true; gone.push(C[i]);
      const n = r.notes.findIndex((m) => Math.abs(r.start + m[0] - T) < 0.002 && m[1] === C[i].key);
      if (n >= 0) { r.notes.splice(n, 1); if (r.levels) r.levels.splice(n, 1); }
    }
  }
  onStep(1);
  return gone;
}

// THE EAR PASS over THE SUGGESTER's list (r.suggestions: {kind ADD | RENAME | REMOVE, t, ..., source}), in time order:
// each change judged against the notes as they stand, made only if The Ear's 2 s around it rise (E4). Changes r.notes
// (and r.levels) in place; marks each suggestion `made` and its two ratings; returns the changes made.
export async function earPass(r, y, NOTES, render, onStep = () => {}) {
  setEarRender(true); let made; try { made = await earPass0(r, y, NOTES, render, (f) => onStep(EAR_REFINE ? f * 0.65 : f)); } finally { setEarRender(false); }
  applyMelAfter(r, NOTES); applyRestrikeAfter(r, NOTES);
  if (GHOST_PRUNE && y && y.length) pruneAfterEar(r, y, NOTES, made);
  if (EAR_REFINE && y && y.length) {
    setEarRender(true);
    try { await earRefine0(r, y, NOTES, render, made, (f) => onStep(0.65 + f * 0.35)); }
    finally { setEarRender(false); }
  }
  mergeDoubles(r, NOTES);
  if (RESTRIKE_RESIDUAL && y && y.length) await residualRestrikes(r, y, NOTES);
  onStep(1);
  return made;
}
// RESTRIKE_RESIDUAL (2026-12-10, second builder; the owner's بسك تيجي حارتنا: a quick فا under a ringing open صول): the
// analyzer's re-strike finder (r.restrike3At, recording time) hears a fresh attack while a note rings and calls it that
// ringing note again, so nothing new is written. Here the attack's NEW energy is read on its own: the spectrum 10-60 ms
// after minus the 5-50 ms before (the ringing part cancels), scored on each note the recording uses (five harmonics).
// When it names another note with half or more of the score and that note is fretted (a pluck before the finger lands
// sounds the open string), that note was played: added. Measured: بسك 14.09 s فا (52 -> 53 right); nothing on the p1 /
// p2 / upload charts or the other clips. Rescuing the Ear's rejected adds the same way added a wrong note: not used;
// renaming written notes by it fixed one and broke one: not used. With SETTLED: بسك 17.95 s فا too (53 -> 54).
export const RESTRIKE_RESIDUAL = true;
export let RESIDUAL_RENAME = true;
function goertzelMag(y, i0, n, f) {
  const w = 2 * Math.PI * f / SR, c = 2 * Math.cos(w); let s1 = 0, s2 = 0;
  for (let i = 0; i < n; i++) { const h = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (n - 1)), s0 = (y[i0 + i] || 0) * h + c * s1 - s2; s2 = s1; s1 = s0; }
  return Math.sqrt(Math.max(0, s1 * s1 + s2 * s2 - c * s1 * s2));
}
// a, len: the window after the onset (start, length). LOW (the owner, 2026-12-10): a candidate under 160 Hz must show new energy at its f0 or
// 2f0 (a quarter of its strongest harmonic), else it is a phantom made of other notes' harmonics (low صول from ري's 2nd and
// دو's 3rd).
function residualShares(y, t, keys, NOTES, off, a = 0.01, len = 0.045) {
  const a0 = Math.round((t + a) * SR), b0 = Math.round((t - 0.05) * SR), n = Math.round(len * SR), out = {};
  if (b0 < 0 || a0 + n >= y.length) return null;
  let tot = 0;
  for (const k of keys) {
    const f0 = 440 * 2 ** ((NOTES[k].midi - 69 + off) / 12), hs = [];
    for (let h = 1; h <= 5; h++) {
      let best = 0;
      for (const d of [-0.008, 0, 0.008]) { const f = h * f0 * (1 + d); if (f >= SR / 2) continue; best = Math.max(best, goertzelMag(y, a0, n, f) - goertzelMag(y, b0, n, f)); }
      hs.push(Math.max(0, best));
    }
    let v = hs.reduce((z, x, i) => z + x / (i + 1), 0);
    if (f0 < 160 && Math.max(hs[0], hs[1]) < 0.25 * Math.max(...hs)) v = 0;
    out[k] = v; tot += v;
  }
  if (tot <= 0) return null;
  for (const k of keys) out[k] /= tot;
  return out;
}
async function residualRestrikes(r, y, NOTES) {   // async only to pause for the page between notes (EAR_WORKER); same results
  if (!Array.isArray(r.restrike3At)) r.restrike3At = [];
  const keys = [...new Set(r.notes.map((q) => q[1]).filter((k) => NOTES[k]))], st = r.start || 0, off = r.offset || 0;
  let added = 0;
  // RESIDUAL_RENAME (2026-12-11; developed from "renaming by the residual", which fixed بسك 10.26 s and broke 9.84 s): a
  // main note is renamed only when the new sound at its attack (10-55 ms) AND once settled (20-75 ms) both name the same
  // other fretted key with 0.2 or more of the share, and give the written key under 0.1 in both. Measured on six clips
  // (9 clips): one rename, بسك 7.45 s ري -> low دو (the chart's note: 54 -> 55 of 59 right); 0.5 renamed none
  r.residualRenamed = [];
  const base = (ar) => ar.replace(/[^\u0600-\u06ff]/g, '');
  // the rename may also name a whole-number neighbour (2 half steps or less) of a written key, not only the written keys:
  // بسك 7.45 s low دو was written ري, and دو is nowhere else in the song, so the reader could not name it
  const nb = Object.keys(NOTES).filter((k) => !NOTES[k].high && Number.isInteger(NOTES[k].midi) && !keys.includes(k) && keys.some((w) => Math.abs(NOTES[w].midi - NOTES[k].midi) <= 2 && NOTES[w].midi !== NOTES[k].midi))
    .filter((k, i, A) => A.findIndex((m) => NOTES[m].midi === NOTES[k].midi) === i)
    // not another form of a written letter (مي½♭ -> مي is the maqam's choice, not this reader's: بسك 18.8 s went wrong)
    .filter((k) => !keys.some((w) => base(NOTES[w].ar) === base(NOTES[k].ar))), keysR = [...keys, ...nb];
  if (RESIDUAL_RENAME) for (let i = 0; i < r.notes.length; i++) {
    const q = r.notes[i]; if (q[3] === 'g' || !NOTES[q[1]]) continue;
    if ((r.tremolo || []).some((s) => q[0] >= s.t0 - 0.05 && q[0] <= s.t1 + 0.05)) continue;
    { const p = earBreathe(); if (p) await p; }
    const a = residualShares(y, q[0] + st, keysR, NOTES, off), z = a && residualShares(y, q[0] + st, keysR, NOTES, off, 0.02, 0.055);
    if (!a || !z) continue;
    const ba = Object.keys(a).sort((p, w) => a[w] - a[p])[0], bz = Object.keys(z).sort((p, w) => z[w] - z[p])[0];
    // a neighbour key only (4 half steps or less): an octave, twelfth or fifth away shares the partials, and the phone's
    // cut bass hides a low note's fundamental (first form renamed 37 low لا / صول to their octave on p1, p2, upload)
    if (Math.abs(NOTES[ba].midi - NOTES[q[1]].midi) > 4) continue;
    // down only: every upward rename on 9 clips was wrong (بسك 10.17 صول -> لا, the chart has فا) or has no chart to check
    // (Arabic 35.47 and bass-cut 28.87 صول -> لا, Nahawand 5.53 دو -> ري high); the one downward rename was right
    if (NOTES[ba].midi > NOTES[q[1]].midi) continue;
    if (ba !== bz || ba === q[1] || NOTES[ba].finger === 0 || a[ba] < 0.2 || z[bz] < 0.2 || (a[q[1]] || 0) >= 0.1 || (z[q[1]] || 0) >= 0.1) continue;
    r.residualRenamed.push([q[0], q[1], ba]); q[1] = ba;
  }
  for (const x of r.restrike3At) {
    { const p = earBreathe(); if (p) await p; }
    const t = x[0] - st, k0 = x[1];
    if (t <= 0 || r.notes.some((q) => Math.abs(q[0] - t) < 0.06)) continue;
    let sh = residualShares(y, x[0], keys, NOTES, off); if (!sh) continue;
    let b = Object.keys(sh).sort((p, q) => sh[q] - sh[p])[0];
    // SETTLED (the owner, 2026-12-10): an open-string answer, or a near tie with one, is often the pick sounding the open
    // string before the finger lands: read again 20-75 ms after the onset (بسك 17.95 s: open ري at the attack, فا after)
    if (NOTES[b].finger === 0 || Object.keys(sh).some((m) => m !== b && NOTES[m].finger === 0 && sh[b] - sh[m] < 0.1)) {
      sh = residualShares(y, x[0], keys, NOTES, off, 0.02, 0.055); if (!sh) continue;
      b = Object.keys(sh).sort((p, q) => sh[q] - sh[p])[0];
    }
    if (b === k0 || sh[b] < 0.45 || NOTES[b].finger === 0) continue;
    let p = r.notes.findIndex((q) => q[0] > t); if (p < 0) p = r.notes.length;
    const line = (r.notes[Math.max(0, p - 1)] || [0, '', 1])[2];
    r.notes.splice(p, 0, [Math.round(t * 1000) / 1000, b, line]);
    if (Array.isArray(r.levels)) r.levels.splice(p, 0, 0);
    if (Array.isArray(r.witnesses)) r.witnesses.splice(Math.min(p, r.witnesses.length), 0, { sieve: null, pyin: null, rise: null, residual: +sh[b].toFixed(2) });
    added++;
  }
  r.residualAdded = added;
  return added;
}
// DOUBLE_MERGE (2026-12-10, second builder; the owner's upload of انتحل شخصيتك: one stroke written as two notes): a main
// note with the same key as the main note before it, under DOUBLE_MS after it and outside every tremolo span, is the same
// stroke read twice (its attack split): dropped. No hand re-picks one string that fast outside a tremolo (16 a second);
// measured: that video's doubles 52-58 ms apart, every real re-pick on the p1 / upload charts 69 ms or more.
export const DOUBLE_MERGE = true, DOUBLE_MS = 62, PRE_TOUCH = true, SYMPATHY_GUARD = true, LOW_HUM = true, EDGE_OVERTONE = true, BASS_CUT_PROMOTE = true, SPIKE_FOLD = true;
export function mergeDoubles(r, NOTES = null) {
  if (!DOUBLE_MERGE || !r || !Array.isArray(r.notes)) return 0;
  const spans = Array.isArray(r.tremolo) ? r.tremolo : [];
  // the LOUDER of the two is the stroke (the split is a quiet touch, then the attack): the quieter one goes
  const lv = (i) => (Array.isArray(r.levels) && r.levels[i] != null ? r.levels[i] : 0);
  const drop = (i) => { r.notes.splice(i, 1); if (Array.isArray(r.levels) && r.levels.length > i) r.levels.splice(i, 1); if (Array.isArray(r.witnesses) && r.witnesses.length > i) r.witnesses.splice(i, 1); };
  let li = -1, n = 0;
  for (let i = 0; i < r.notes.length; i++) {
    const x = r.notes[i];
    if (x[3] === 'g') continue;
    const last = li >= 0 ? r.notes[li] : null;
    if (last && x[1] === last[1] && x[0] - last[0] < DOUBLE_MS / 1000 && !spans.some((sp) => x[0] >= sp.t0 - 0.03 && x[0] <= sp.t1 + 0.03)) {
      n++;
      if (lv(i) > lv(li)) { drop(li); i--; li = i; } else { drop(i); i--; }
      continue;
    }
    li = i;
  }
  r.doublesMerged = n;
  // PRE_TOUCH (same day): a main note under 70 ms before a DIFFERENT main note 10 dB or more louder is the pick touching a
  // string on its way to the stroke (the video: 3 such, each 12-16 dB under the stroke). Measured: 0 such on the p1 / p2 /
  // upload charts and the bw, arabic, nahawand clips.
  if (PRE_TOUCH) {
    let t = 0;
    for (let i = 0; i < r.notes.length; i++) {
      if (r.notes[i][3] === 'g') continue;
      let j = i + 1; while (j < r.notes.length && r.notes[j][3] === 'g') j++;
      if (j >= r.notes.length) break;
      const a = r.notes[i], b = r.notes[j];
      if (b[1] !== a[1] && b[0] - a[0] < 0.07 && lv(j) - lv(i) >= 10) { drop(i); i--; t++; }
    }
    r.preTouches = t; n += t;
  }
  // SYMPATHY_GUARD (same day): only an OPEN string rings in sympathy, so a re-strike add (r.restrikeAfter) on an open string
  // whose pitch class sounded nowhere in the 3 s before is that ringing, not a stroke (the video: the open دو string at
  // 26.70 s, a note the song never plays). Measured: no other re-strike add on any chart or clip is of this kind.
  if (SYMPATHY_GUARD && NOTES && Array.isArray(r.restrikeAfter)) {
    let y = 0;
    const pc = (k) => (NOTES[k] ? ((NOTES[k].midi % 12) + 12) % 12 : null);
    for (const x of r.restrikeAfter) {
      if (!x.made || !NOTES[x.key] || NOTES[x.key].finger !== 0) continue;
      const i = r.notes.findIndex((q) => Math.abs(q[0] - x.t) < 0.002 && q[1] === x.key);
      if (i < 0) continue;
      const before = r.notes.slice(0, i).some((q) => x.t - q[0] <= 3 && pc(q[1]) != null && Math.abs(pc(q[1]) - pc(x.key)) < 0.3);
      if (!before) { drop(i); y++; }
    }
    r.sympathyDropped = y; n += y;
  }
  // LOW_HUM (same day): a main note under فا low (midi 41) with no attack (rise under 3 dB) that lies 5 or more half steps
  // under every other main note within 3 s is a hum or the tail of a sound the recording started in (the video's first
  // "note", a low دو at 0.19 s); measured: no such note on any other chart or clip.
  if (LOW_HUM && NOTES && Array.isArray(r.witnesses)) {
    let h = 0;
    for (let i = 0; i < r.notes.length; i++) {
      const x = r.notes[i], w = r.witnesses[i];
      if (x[3] === 'g' || !NOTES[x[1]] || NOTES[x[1]].midi >= 41 || !w || w.rise == null || w.rise >= 3) continue;
      const near = r.notes.filter((q, k) => k !== i && q[3] !== 'g' && NOTES[q[1]] && Math.abs(q[0] - x[0]) <= 3).map((q) => NOTES[q[1]].midi);
      if (near.length && Math.min(...near) - NOTES[x[1]].midi >= 5) {
        // its sieve may name the octave the melody is in (the video's first ري, read an octave low): that note, kept
        const sv = w.sieve && NOTES[w.sieve] ? NOTES[w.sieve].midi : null;
        if (sv != null && sv - NOTES[x[1]].midi >= 5 && near.some((m) => Math.abs(m - sv) <= 5)) { r.notes[i] = [x[0], w.sieve, ...x.slice(2)]; h++; continue; }
        drop(i); i--; h++;
      }
    }
    r.lowHums = h; n += h;
    // START_QUIET: a quiet note in the first 0.3 s that comes under 0.25 s before the first main note is the same start
    // read early (the video: a quiet low note at 0.00 before the first ري at 0.19); no other clip starts so
    const f = r.notes.findIndex((q) => q[3] !== 'g'), gone = [];
    for (let i = 0; i < f; i++) if (r.notes[i][3] === 'g' && r.notes[i][0] < 0.3 && r.notes[f][0] - r.notes[i][0] < 0.25) gone.push(i);
    for (const i of gone.reverse()) { drop(i); n++; }
  }
  // SPIKE_FOLD (same day, the owner's audit of a Conan video): a note between two neighbours of one same note K (each within
  // 0.35 s), lying 12, 19 or 24 half steps ABOVE K and not sounding with another note, is K's overtone heard for a moment
  // (17.18 s: reH inside a ري tremolo). Main: renamed K; quiet: dropped. Measured: none on the p1 / p2 / upload charts or
  // the arabic / nahawand / antahil clips; 4 on the bass-cut bw clip.
  if (SPIKE_FOLD && NOTES) {
    for (let i = 1; i < r.notes.length - 1; i++) {
      const a = r.notes[i - 1], x = r.notes[i], b = r.notes[i + 1];
      if (a[1] !== b[1] || x[1] === a[1] || !NOTES[a[1]] || !NOTES[x[1]] || x[0] - a[0] > 0.35 || b[0] - x[0] > 0.35) continue;
      if (r.notes.some((q) => q !== x && Math.abs(q[0] - x[0]) < 0.006)) continue;
      const dd = NOTES[x[1]].midi - NOTES[a[1]].midi;
      if (![12, 19, 24].some((k) => Math.abs(dd - k) < 0.3)) continue;
      if (x[3] === 'g') { drop(i); i--; } else r.notes[i] = [x[0], a[1], ...x.slice(2)];
      n++; r.spikesFolded = (r.spikesFolded || 0) + 1;
    }
  }
  // BASS_CUT_PROMOTE (same day): a phone that cuts the bass (bassBalance -15 dB or less) makes low notes measure quiet, so a
  // low note (under ري) that both witnesses name as written, no quieter than -10 dB, not a bass twin, with main notes within
  // 0.6 s on both sides, is a played note (the video's closing دو, -9.6 dB). Measured: no other note on any chart or clip.
  if (BASS_CUT_PROMOTE && NOTES && Array.isArray(r.witnesses) && (r.bassBalance ?? 0) <= -15) {
    const isMain = (q) => q[3] !== 'g';
    for (let i = 0; i < r.notes.length; i++) {
      const x = r.notes[i], w = r.witnesses[i];
      if (isMain(x) || !NOTES[x[1]] || NOTES[x[1]].midi >= 50 || !w || w.sieve !== x[1] || w.pyin !== x[1] || lv(i) < -10) continue;
      const mains = r.notes.filter((q, k) => k !== i && isMain(q));
      if (mains.some((q) => Math.abs(q[0] - x[0]) < 0.05)) continue;
      if (mains.some((q) => q[0] < x[0] && x[0] - q[0] <= 0.6) && mains.some((q) => q[0] > x[0] && q[0] - x[0] <= 0.6)) { r.notes[i] = x[4] ? [x[0], x[1], x[2], '', x[4]] : x.slice(0, 3); n++; r.bassCutPromoted = (r.bassCutPromoted || 0) + 1; }
    }
  }
  // EDGE_OVERTONE (same day): the first or last note has a neighbour on one side only, so the melody checks that need both
  // (OCT_MELODY_FIT) pass it by. When it lies 12 or more half steps from that neighbour and the pitch 12, 19 or 24 under it
  // lies within 3 of the neighbour, it is that lower note's overtone (the video's last note: reH for a low صول, the low
  // strings cut by the phone's microphone). Measured: no other first or last note on any chart or clip is of this kind.
  if (EDGE_OVERTONE && NOTES) {
    const mains = r.notes.map((q, i) => i).filter((i) => r.notes[i][3] !== 'g' && NOTES[r.notes[i][1]]);
    for (const [e, nb] of mains.length >= 2 ? [[mains[0], mains[1]], [mains[mains.length - 1], mains[mains.length - 2]]] : []) {
      const m = NOTES[r.notes[e][1]].midi, mb = NOTES[r.notes[nb][1]].midi;
      if (m - mb < 12) continue;
      const d = [12, 19, 24].find((x) => Math.abs(m - x - mb) <= 3); if (!d) continue;
      const used = new Set(r.notes.map((q) => q[1])), keys = Object.keys(NOTES).filter((k) => Math.abs(NOTES[k].midi - (m - d)) < 0.3);
      const k = keys.find((x) => used.has(x)) || keys[0];
      if (k) { r.notes[e] = [r.notes[e][0], k, ...r.notes[e].slice(2)]; r.edgeOvertones = (r.edgeOvertones || 0) + 1; n++; }
    }
    // TAIL_GHOST (same day, the owner's audit of بسك تيجي حارتنا): a QUIET note after the last main note, 12 / 19 / 24 above
    // it and -9 dB or quieter, is that note's overtone ringing out as the recording ends: dropped. Fires on none of the
    // charts or clips we hold; its case (20.19 s reH) is in the owner's clip.
    if (mains.length) {
      const last = r.notes[mains[mains.length - 1]], lm = NOTES[last[1]] ? NOTES[last[1]].midi : null;
      for (let i = r.notes.length - 1; i > mains[mains.length - 1]; i--) {
        const q = r.notes[i];
        if (lm == null || q[3] !== 'g' || !NOTES[q[1]] || lv(i) > -9) continue;
        if ([12, 19, 24].some((d) => Math.abs(NOTES[q[1]].midi - lm - d) < 0.3)) { drop(i); n++; r.tailGhosts = (r.tailGhosts || 0) + 1; }
      }
    }
  }
  return n;
}
function earBroadbandDb(y, t, a = 0.005, b = 0.060) {
  const i0 = Math.max(0, Math.round((t + a) * SR)), i1 = Math.min(y.length, Math.round((t + b) * SR)), L = i1 - i0;
  if (L < 16) return null;
  let n = 1; while (n < Math.max(L, 2048)) n <<= 1;
  const re = new Float64Array(n), im = new Float64Array(n);
  for (let i = 0; i < L; i++) re[i] = y[i0 + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (L - 1)));
  fft(re, im);
  const k0 = Math.ceil(80 * n / SR), k1 = Math.min(n >> 1, Math.floor(4000 * n / SR));
  let e = 0; for (let k = k0; k <= k1; k++) e += re[k] * re[k] + im[k] * im[k];
  return 10 * Math.log10(e / L + 1e-20);
}
function earBroadbandJump(y, t) {
  const after = earBroadbandDb(y, t, 0.005, 0.060), before = earBroadbandDb(y, t, -0.065, -0.010);
  return after == null || before == null ? 0 : after - before;
}
function earLevelMeasure(y, t, f0) {
  const i0 = Math.max(0, Math.round((t + 0.005) * SR)), i1 = Math.min(y.length, Math.round((t + 0.060) * SR)), L = i1 - i0;
  if (L < 32) return { c30: -100, c45: -100, bb: -100 };
  const N = 4096, re = new Float64Array(N), im = new Float64Array(N);
  for (let i = 0; i < L; i++) re[i] = y[i0 + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (L - 1)));
  fft(re, im);
  const df = SR / N;
  const comb = (cents) => {
    let p = 0;
    for (let k = 1; k * f0 <= 4000; k++) {
      const f = k * f0, lo = Math.max(1, Math.ceil(f * 2 ** (-cents / 1200) / df)), hi = Math.min(N >> 1, Math.floor(f * 2 ** (cents / 1200) / df));
      if (hi < lo) { const b = Math.min(N >> 1, Math.round(f / df)); p += re[b] * re[b] + im[b] * im[b]; }
      else for (let j = lo; j <= hi; j++) p += re[j] * re[j] + im[j] * im[j];
    }
    return 10 * Math.log10(p / L + 1e-20);
  };
  const k0 = Math.ceil(80 / df), k1 = Math.min(N >> 1, Math.floor(4000 / df));
  let bbe = 0; for (let j = k0; j <= k1; j++) bbe += re[j] * re[j] + im[j] * im[j];
  return { c30: comb(30), c45: comb(45), bb: 10 * Math.log10(bbe / L + 1e-20) };
}
function earOwnSustainRise(y, t, f0) {
  const frameDb = (t0) => {
    const i0 = Math.round(t0 * SR), L = Math.round(0.045 * SR);
    if (i0 < 0 || i0 + L > y.length) return null;
    const re = new Float64Array(8192), im = new Float64Array(8192);
    for (let i = 0; i < L; i++) re[i] = y[i0 + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (L - 1)));
    fft(re, im);
    const db = new Float64Array(4097);
    for (let k = 0; k <= 4096; k++) db[k] = 10 * Math.log10(re[k] * re[k] + im[k] * im[k] + 1e-20);
    return db;
  };
  const Bf = frameDb(t - 0.050), Af = frameDb(t + 0.025);
  if (!Bf || !Af) return 0;
  const df = SR / 8192, diffs = [];
  for (let h = 1; h <= 8; h++) {
    const fh = h * f0; if (fh > 5000) break;
    const lo = Math.max(1, Math.floor(fh * 2 ** (-0.3 / 12) / df)), hi = Math.min(4096, Math.ceil(fh * 2 ** (0.3 / 12) / df));
    let pa = -200, pb = -200;
    for (let k = lo; k <= hi; k++) { if (Af[k] > pa) pa = Af[k]; if (Bf[k] > pb) pb = Bf[k]; }
    diffs.push(pa - pb);
  }
  if (!diffs.length) return 0;
  diffs.sort((a, b) => a - b);
  const m = diffs.length >> 1;
  return diffs.length % 2 ? diffs[m] : (diffs[m - 1] + diffs[m]) / 2;
}
function pruneAfterEar(r, y, NOTES, made) {
  if (!r.notes || !r.notes.length) return;
  const st = r.start || 0, off = r.offset || 0, lvs = r.levels || [], W = Array.isArray(r.witnesses) ? r.witnesses : [];
  const pcOf = (m) => ((Math.round(m) % 12) + 12) % 12;
  const isG = (n) => n && n.length > 3 && n[3] === 'g';
  const sameKey = (a, b) => !!(a && b && NOTES[a] && NOTES[b] && Math.abs(NOTES[a].midi - NOTES[b].midi) <= 0.3);
  const neighMains = (idx) => {
    let pm = null, nm = null;
    for (let k = idx - 1; k >= 0; k--) { const x = r.notes[k]; if (!isG(x) && NOTES[x[1]]) { pm = NOTES[x[1]].midi; break; } }
    for (let k = idx + 1; k < r.notes.length; k++) { const x = r.notes[k]; if (!isG(x) && NOTES[x[1]]) { nm = NOTES[x[1]].midi; break; } }
    return [pm, nm];
  };
  const octKey = (a, b) => !!(a && b && NOTES[a] && NOTES[b] && Math.abs(Math.abs(NOTES[a].midi - NOTES[b].midi) - 12) <= 0.3);
  const bestOctaveKey = (key, pm, nm, maxMidi) => {
    if (!NOTES[key]) return key;
    const m0 = NOTES[key].midi;
    const cands = [key];
    for (const [k, v] of Object.entries(NOTES)) {
      if (v.midi >= 41 && v.midi <= maxMidi && v.midi <= EAR_TOP && Math.abs(Math.abs(v.midi - m0) - 12) <= 0.3) cands.push(k);
    }
    if (pm == null && nm == null) return cands.find((k) => NOTES[k].midi >= 41) || key;
    let best = cands[0], bc = Infinity;
    for (const k of cands) {
      const mk = NOTES[k].midi;
      if (mk < 41) continue;
      const c = (pm != null ? Math.abs(mk - pm) : 0) + (nm != null ? Math.abs(mk - nm) : 0);
      if (c < bc) { bc = c; best = k; }
    }
    return best;
  };
  const initMains = r.notes.filter((x) => !isG(x) && NOTES[x[1]]).map((x) => NOTES[x[1]].midi).sort((a, b) => a - b);
  const initP95 = initMains.length ? initMains[Math.min(initMains.length - 1, Math.floor(0.95 * initMains.length))] : 65;
  // Step A: Post-Ear 'g' renames FIRST (W2_WIDE_RENAME, W2_OCT_RENAME, SUBHARM_RESCUE, MEL_G_RENAME) so misnamed real strokes are rescued before level recompute and pruning
  let pruned = 0, promoted = 0, gRenamed = 0;
  if ((W2_WIDE_RENAME || W2_OCT_RENAME || SUBHARM_RESCUE || MEL_G_RENAME) && W.length === r.notes.length) {
    for (let i = 0; i < r.notes.length; i++) {
      const n = r.notes[i], w = W[i];
      if (!isG(n) || !w || !NOTES[n[1]]) continue;
      if (r.notes.some((x, j) => j !== i && Math.abs(x[0] - n[0]) <= 0.010)) continue;
      const m = NOTES[n[1]].midi, [pm, nm] = neighMains(i);
      if (SUBHARM_RESCUE && m < 41 && w.sieve && NOTES[w.sieve] && NOTES[w.sieve].midi >= 41) {
        const rs = w.rise ?? -99;
        if (rs >= 5 || earBroadbandJump(y, st + n[0]) >= 4) {
          const target = bestOctaveKey(w.sieve, pm, nm, initP95 + 2);
          if (target && NOTES[target] && NOTES[target].midi >= 41) { n[1] = target; gRenamed++; continue; }
        }
      }
      if ((W2_WIDE_RENAME || W2_OCT_RENAME) && w.sieve && w.pyin && NOTES[w.sieve] && NOTES[w.pyin]) {
        const bothSame = sameKey(w.sieve, w.pyin);
        const bothOct = W2_OCT_RENAME && octKey(w.sieve, w.pyin);
        if ((bothSame || bothOct) && !sameKey(w.sieve, n[1]) && !(bothOct && sameKey(w.pyin, n[1]))) {
          const baseKey = NOTES[w.sieve].midi >= 41 ? w.sieve : (NOTES[w.pyin].midi >= 41 ? w.pyin : null);
          if (baseKey) {
            const useBestOct = W2_OCT_RENAME && (bothOct || m - NOTES[baseKey].midi >= 14);
            const target = useBestOct ? bestOctaveKey(baseKey, pm, nm, initP95 + 2) : baseKey;
            const sm = NOTES[target].midi;
            const cOk = pm == null || nm == null || Math.abs(sm - pm) + Math.abs(sm - nm) <= Math.abs(m - pm) + Math.abs(m - nm);
            const strong = (w.rise != null && w.rise >= 5) || m < 41 || (W2_OCT_RENAME && earBroadbandJump(y, st + n[0]) >= 5);
            if (sm >= 41 && strong && cOk) {
              n[1] = target; gRenamed++; continue;
            }
          }
        }
      }
      if (MEL_G_RENAME && w.sieve && !sameKey(w.sieve, n[1]) && !sameKey(w.pyin, n[1]) && NOTES[w.sieve] && pm != null && nm != null) {
        const sm = NOTES[w.sieve].midi, d = Math.abs(sm - m);
        if (sm >= 41 && d > 2.3 && Math.abs(d - 12) > 0.3 && Math.abs(d - 24) > 0.3) {
          const cOld = Math.abs(m - pm) + Math.abs(m - nm), cNew = Math.abs(sm - pm) + Math.abs(sm - nm);
          const pyMatch = !!(w.pyin && NOTES[w.pyin] && pcOf(NOTES[w.pyin].midi) === pcOf(sm));
          if (cNew <= cOld - 6 && ((w.rise != null && w.rise >= 0) || pyMatch)) {
            n[1] = w.sieve; gRenamed++;
          }
        }
      }
    }
  }
  // Step B: Drop dead 'g' ghosts (on original levels) and VALLEY_RESTRIKE_PRUNE (deep silence valley restrikeAfter phantoms)
  const medOf = (arr) => { const a = arr.slice().sort((u, v) => u - v); return a.length ? a[a.length >> 1] : 0; };
  let relBB = null;
  if (VALLEY_RESTRIKE_PRUNE && r.notes.length) {
    const bbs = r.notes.map((n) => earBroadbandDb(y, st + n[0]) ?? -100);
    const mainBB = bbs.filter((_, i) => !isG(r.notes[i]));
    const mBB = medOf(mainBB.length ? mainBB : bbs);
    relBB = bbs.map((v) => v - mBB);
  }
  const drop = [];
  let valleyPruned = 0;
  for (let i = 0; i < r.notes.length; i++) {
    const n = r.notes[i];
    if (!NOTES[n[1]]) continue;
    const w = i < W.length && W[i] ? W[i] : {};
    if (VALLEY_RESTRIKE_PRUNE && relBB && w.sieve == null && w.pyin == null && !w.earAdded) {
      if (relBB[i] <= -6.0 && earBroadbandJump(y, st + n[0]) <= -5.0) { drop.push(i); valleyPruned++; continue; }
    }
    if (!isG(n)) continue;
    const m = NOTES[n[1]].midi, isTwin = r.notes.some((x, j) => j !== i && Math.abs(x[0] - n[0]) <= 0.010);
    if (isTwin && m < 41) { drop.push(i); continue; }
    const ta = st + n[0], lv = i < lvs.length && lvs[i] != null ? lvs[i] : 0;
    if (lv <= -9) {
      const [pm, nm] = neighMains(i);
      if (pm != null && nm != null && m - pm >= 14 && m - nm >= 14) { drop.push(i); continue; }
    }
    const nxt = i + 1 < r.notes.length ? r.notes[i + 1] : null;
    const nxtMain = nxt && !isG(nxt);
    const dt = nxt ? nxt[0] - n[0] : 99;
    const lvNxt = nxt && i + 1 < lvs.length && lvs[i + 1] != null ? lvs[i + 1] : null;
    const isPrepick = !isTwin && nxtMain && dt > 0 && dt <= 0.100 && lvNxt != null && lvNxt - lv >= 6;
    const isQuiet = !isTwin && lv <= -7;
    if (!isPrepick && !isQuiet) continue;
    const svPc = w.sieve && NOTES[w.sieve] ? pcOf(NOTES[w.sieve].midi) : -1;
    const pyPc = w.pyin && NOTES[w.pyin] ? pcOf(NOTES[w.pyin].midi) : -1;
    const bothDisagree = !!(w.sieve || w.pyin) && svPc !== pcOf(m) && pyPc !== pcOf(m);
    const bj = earBroadbandJump(y, ta);
    if (isPrepick && (bj < 0 || bothDisagree)) { drop.push(i); continue; }
    if (isQuiet && bj < -1) {
      const f0 = 440 * 2 ** ((m + off - 69) / 12);
      if (earOwnSustainRise(y, ta, f0) < 0) drop.push(i);
    }
  }
  for (let q = drop.length - 1; q >= 0; q--) {
    const i = drop[q];
    if (r.notes.length <= 1) break;
    r.notes.splice(i, 1);
    if (Array.isArray(r.levels) && r.levels.length > i) r.levels.splice(i, 1);
    if (Array.isArray(r.witnesses) && r.witnesses.length > i) r.witnesses.splice(i, 1);
    pruned++;
  }
  // Step B1.5: OCT_MELODY_FIT — fix witness-confirmed octave drops/spikes and isolated mid/high octave glitches BEFORE POST_EAR_LEVELS
  let octMelFixed = 0;
  if (OCT_MELODY_FIT && r.notes.length >= 3) {
    const keyOfMidi = (target) => {
      let best = null, bd = 0.35;
      for (const [k, v] of Object.entries(NOTES)) { if (v.midi > EAR_TOP) continue; const d = Math.abs(v.midi - target); if (d < bd) { bd = d; best = k; } }
      return best;
    };
    const bassCut0 = (r.bassBalance ?? 0) <= -12;
    const mains0 = [];
    for (let i = 0; i < r.notes.length; i++) if (!isG(r.notes[i]) && NOTES[r.notes[i][1]]) mains0.push(i);
    const curP95 = mains0.length ? mains0.map((i) => NOTES[r.notes[i][1]].midi).sort((a, b) => a - b)[Math.min(mains0.length - 1, Math.floor(0.95 * mains0.length))] : 65;
    for (let pos = 1; pos < mains0.length - 1; pos++) {
      const pi = mains0[pos - 1], i = mains0[pos], ni = mains0[pos + 1];
      const n = r.notes[i], m = NOTES[n[1]].midi, pm = NOTES[r.notes[pi][1]].midi, nm = NOTES[r.notes[ni][1]].midi;
      const w = i < W.length && W[i] ? W[i] : {}, lv = i < lvs.length && lvs[i] != null ? lvs[i] : 0;
      const oldC = Math.abs(m - pm) + Math.abs(m - nm);
      // (a) Witness-confirmed octave fix
      let fixed = null;
      for (const src of ['sieve', 'pyin']) {
        const ck = w[src];
        if (!ck || !NOTES[ck] || !octKey(ck, n[1])) continue;
        const cm = NOTES[ck].midi;
        if (cm < 41 || cm > curP95 + 2) continue;
        // Bass-cut guard: never trust pyin alone to lift a confirmed low bass note (m < 50)
        if (bassCut0 && src === 'pyin' && m < 50 && cm > m && sameKey(w.sieve, n[1]) && lv >= -3.5) continue;
        const newC = Math.abs(cm - pm) + Math.abs(cm - nm);
        if (newC <= oldC - 6 && Math.abs(cm - pm) <= 7 && Math.abs(cm - nm) <= 7) { fixed = ck; break; }
      }
      // (b) Isolated non-bass mid-register -12 drop (m >= 50, e.g. re -> reH; allows slow tempo <= 2.5 s when flanked by >= 58)
      //     or high +12 spike (m >= 64, e.g. faH/laH -> fa/la)
      const maxDt = m >= 50 && pm >= 58 && nm >= 58 ? 2.5 : 0.45;
      if (!fixed && (n[0] - r.notes[pi][0]) <= maxDt && (r.notes[ni][0] - n[0]) <= maxDt) {
        if (m >= 50 && m <= pm - 7 && m <= nm - 7) {
          const ck = keyOfMidi(m + 12);
          if (ck && NOTES[ck].midi <= 72 && Math.abs(NOTES[ck].midi - pm) <= 5 && Math.abs(NOTES[ck].midi - nm) <= 5) fixed = ck;
        } else if (m >= 64 && m >= pm + 7 && m >= nm + 7) {
          const ck = keyOfMidi(m - 12);
          if (ck && NOTES[ck].midi >= 41 && Math.abs(NOTES[ck].midi - pm) <= 5 && Math.abs(NOTES[ck].midi - nm) <= 5) fixed = ck;
        }
      }
      if (fixed && fixed !== n[1]) { n[1] = fixed; octMelFixed++; }
    }
    // Also fix witness-confirmed octave errors on non-twin 'g' notes (e.g. dev faH -> fa, sol -> solL, laL -> la, re -> reH)
    for (let i = 0; i < r.notes.length; i++) {
      const n = r.notes[i]; if (!isG(n) || !NOTES[n[1]] || i >= W.length || !W[i]) continue;
      if (r.notes.some((x, j) => j !== i && Math.abs(x[0] - n[0]) <= 0.010)) continue;
      const w = W[i], m = NOTES[n[1]].midi, [pm, nm] = neighMains(i);
      if (pm == null || nm == null) continue;
      const oldC = Math.abs(m - pm) + Math.abs(m - nm);
      if (w.sieve && w.pyin && sameKey(w.sieve, w.pyin) && octKey(w.sieve, n[1]) && NOTES[w.sieve].midi >= 41) {
        const cm = NOTES[w.sieve].midi;
        if (Math.abs(cm - pm) + Math.abs(cm - nm) <= oldC - 4) { n[1] = w.sieve; octMelFixed++; continue; }
      }
      if (m >= 50 && w.sieve && NOTES[w.sieve] && octKey(w.sieve, n[1]) && NOTES[w.sieve].midi > m && NOTES[w.sieve].midi <= curP95 + 2) {
        const cm = NOTES[w.sieve].midi;
        if (Math.abs(cm - pm) <= 5 && Math.abs(cm - nm) <= 5 && Math.abs(cm - pm) + Math.abs(cm - nm) <= oldC - 8) { n[1] = w.sieve; octMelFixed++; }
      }
    }
    r.octMelFixed = octMelFixed;
  }
  // Step B2: POST_EAR_LEVELS — recompute loudness at final post-Ear pitch AFTER ghost pruning, BEFORE Step C promotions
  if (POST_EAR_LEVELS && Array.isArray(r.levels) && r.levels.length === r.notes.length) {
    const ms = r.notes.map((n) => {
      const m = NOTES[n[1]] ? NOTES[n[1]].midi : 60;
      return earLevelMeasure(y, st + n[0], 440 * 2 ** ((m + off - 69) / 12));
    });
    const mC30 = medOf(ms.map((x) => x.c30)), mC45 = medOf(ms.map((x) => x.c45));
    const mainBB = ms.filter((_, i) => !isG(r.notes[i])).map((x) => x.bb);
    const mBB = medOf(mainBB.length ? mainBB : ms.map((x) => x.bb));
    let lvFixed = 0;
    for (let i = 0; i < r.notes.length; i++) {
      const c30 = ms[i].c30 - mC30, c45 = ms[i].c45 - mC45, bb = ms[i].bb - mBB;
      const w = i < W.length ? W[i] : null;
      const isAdded = !w || (w.sieve == null && w.pyin == null);
      const oldLv = r.levels[i] ?? 0;
      let v = oldLv;
      if (isAdded) {
        v = Math.min(c30, bb + 2);
        if (v < bb - 5) v = Math.max(v, Math.min(c45, bb));
      } else if (c30 > oldLv + 2.5 || oldLv < bb - 5) {
        v = c30 < bb - 5 ? Math.max(c30, c45, bb - 2) : c30;
      }
      v = Math.round(10 * Math.max(-12, Math.min(8, v))) / 10;
      if (v !== oldLv) { r.levels[i] = v; lvFixed++; }
    }
    r.levelsRescued = lvFixed;
    if (DEAD_RESTRIKE_PRUNE) {
      let deadPruned = 0;
      for (let i = r.notes.length - 1; i >= 0; i--) {
        if (r.notes.length <= 1) break;
        const w = i < W.length && W[i] ? W[i] : {};
        if (w.sieve == null && w.pyin == null && !w.earAdded && (r.levels[i] ?? 0) <= -8.0 && earBroadbandJump(y, st + r.notes[i][0]) <= 0.2) {
          r.notes.splice(i, 1); r.levels.splice(i, 1);
          if (Array.isArray(r.witnesses) && r.witnesses.length > i) r.witnesses.splice(i, 1);
          deadPruned++; pruned++;
        }
      }
      r.deadRestrikePruned = deadPruned;
    }
  }
  // Step C: RESTRIKE_OCT_FIT + Promote Ear octave-renamed, BOTH_AGREE_PROMOTE, OCT_SPLIT_PROMOTE, SIEVE_HI_PROMOTE, SUBHARM_PYIN_PROMOTE, GAP_STROKE_PROMOTE
  const octRenamedT = new Set((made || []).filter((c) => (c.kind === 'RENAME' && c.judge === 'octave') || (c.kind === 'RENAME' && c.source === 'RESTRIKE')).map((c) => Math.round(c.t * 1000)));
  const bassCut = (r.bassBalance ?? 0) <= -12;
  let restrikeOctFixed = 0;
  if (RESTRIKE_OCT_FIT && bassCut) {
    for (let i = 0; i < r.notes.length; i++) {
      const n = r.notes[i], w = i < W.length ? W[i] : null;
      if (isG(n) || !NOTES[n[1]] || (w && (w.sieve != null || w.pyin != null))) continue;
      const m = NOTES[n[1]].midi;
      if (!(m >= 53 && m < 62)) continue;
      const nearLo = r.notes.find((x, j) => j !== i && !isG(x) && NOTES[x[1]] && Math.abs(NOTES[x[1]].midi - (m - 12)) <= 0.3 && Math.abs(x[0] - n[0]) <= 0.15);
      if (nearLo) { n[1] = nearLo[1]; restrikeOctFixed++; }
    }
  }
  const promoteIdx = (i) => {
    const n = r.notes[i];
    let p = i - 1; while (p >= 0 && isG(r.notes[p])) p--;
    r.notes[i] = p >= 0 && r.notes[p][1] === n[1] ? [n[0], n[1], n[2], 'r'] : [n[0], n[1], n[2]];
    promoted++;
  };
  const mainSpanAt = (idx) => {
    let pt = null, nt = null;
    for (let k = idx - 1; k >= 0; k--) { if (!isG(r.notes[k])) { pt = r.notes[k][0]; break; } }
    for (let k = idx + 1; k < r.notes.length; k++) { if (!isG(r.notes[k])) { nt = r.notes[k][0]; break; } }
    return pt != null && nt != null ? nt - pt : 0;
  };
  const mainMidis = r.notes.filter((x) => !isG(x) && NOTES[x[1]]).map((x) => NOTES[x[1]].midi).sort((a, b) => a - b);
  const p95 = mainMidis.length ? mainMidis[Math.min(mainMidis.length - 1, Math.floor(0.95 * mainMidis.length))] : 65;
  for (let i = 0; i < r.notes.length; i++) {
    const n = r.notes[i];
    if (!isG(n) || !NOTES[n[1]] || NOTES[n[1]].midi < 41) continue;
    const ta = st + n[0];
    if (octRenamedT.has(Math.round(n[0] * 1000))) {
      const f0 = 440 * 2 ** ((NOTES[n[1]].midi + off - 69) / 12);
      if (earBroadbandJump(y, ta) >= 4 && earOwnSustainRise(y, ta, f0) >= 4) { promoteIdx(i); continue; }
    }
    if (i >= W.length || !W[i]) continue;
    if (r.notes.some((x, j) => j !== i && Math.abs(x[0] - n[0]) <= 0.010)) continue;
    const w = W[i], lv = i < lvs.length && lvs[i] != null ? lvs[i] : 0, rs = w.rise ?? -99;
    const m = NOTES[n[1]].midi;
    const samePcNear = r.notes.some((x, j) => j !== i && !isG(x) && NOTES[x[1]] && pcOf(NOTES[x[1]].midi) === pcOf(m) && Math.abs(x[0] - n[0]) <= 0.10);
    if (BOTH_AGREE_PROMOTE && sameKey(w.sieve, n[1]) && sameKey(w.pyin, n[1])) {
      const bj = earBroadbandJump(y, ta);
      if ((rs >= 5 && lv >= -4) || (lv >= -1.5 && bj >= 3) || (RING_REPEAT_PROMOTE && !samePcNear && lv >= -2.5 && rs >= 0 && bj >= -1)) { promoteIdx(i); continue; }
    }
    if (SUBHARM_PYIN_PROMOTE && !samePcNear && (sameKey(w.sieve, n[1]) || octKey(w.sieve, n[1])) && w.pyin && NOTES[w.pyin] && NOTES[w.pyin].midi < 41) {
      if (lv >= -3.5 && rs >= 2 && earBroadbandJump(y, ta) >= 4) { promoteIdx(i); continue; }
    }
    if (OCT_SPLIT_LOUD && lv >= -2.5) {
      const isOctSplit = (sameKey(w.sieve, n[1]) && octKey(w.pyin, n[1])) || (sameKey(w.pyin, n[1]) && octKey(w.sieve, n[1]));
      if (isOctSplit) {
        const bj = earBroadbandJump(y, ta);
        const close50 = r.notes.some((x, j) => j !== i && !isG(x) && NOTES[x[1]] && pcOf(NOTES[x[1]].midi) === pcOf(m) && Math.abs(x[0] - n[0]) < 0.05);
        if ((!samePcNear && ((bj >= 3 && (rs >= 3 || (lv >= -2 && bj >= 5))) || (lv >= 1 && bj >= 2 && rs >= 3))) || (!close50 && lv >= 1 && bj >= 6 && rs >= 5)) { promoteIdx(i); continue; }
      }
    }
    if ((OCT_SPLIT_PROMOTE || SIEVE_HI_PROMOTE || LIFTED_CONFIRMED_PROMOTE || PYIN_HI_PROMOTE) && lv >= -2 && !samePcNear) {
      if (LIFTED_CONFIRMED_PROMOTE && w.sieve && w.pyin && sameKey(w.sieve, w.pyin) && NOTES[w.sieve] && Math.abs((m - NOTES[w.sieve].midi) - 12) <= 0.3) {
        if (earBroadbandJump(y, ta) >= 4) { promoteIdx(i); continue; }
      }
      const isOctSplit = OCT_SPLIT_PROMOTE && ((sameKey(w.sieve, n[1]) && octKey(w.pyin, n[1])) || (sameKey(w.pyin, n[1]) && octKey(w.sieve, n[1])));
      if (isOctSplit) {
        const bj = earBroadbandJump(y, ta);
        if (bj >= 3 && (rs >= 3 || bj >= 5)) { promoteIdx(i); continue; }
      }
      if (SIEVE_HI_PROMOTE && sameKey(w.sieve, n[1]) && rs >= 10 && earBroadbandJump(y, ta) >= 3) { promoteIdx(i); continue; }
      if (PYIN_HI_PROMOTE && m <= p95 + 2 && sameKey(w.pyin, n[1]) && !sameKey(w.sieve, n[1]) && rs >= 7 && earBroadbandJump(y, ta) >= 4) { promoteIdx(i); continue; }
    }
    if (GAP_STROKE_PROMOTE && !samePcNear && mainSpanAt(i) >= 0.45) {
      const bj = earBroadbandJump(y, ta);
      const bothAgree = sameKey(w.sieve, n[1]) && sameKey(w.pyin, n[1]);
      const isOctSplit = (sameKey(w.sieve, n[1]) && octKey(w.pyin, n[1])) || (sameKey(w.pyin, n[1]) && octKey(w.sieve, n[1]));
      if ((bothAgree && lv >= -4.5 && bj >= 1.5) || (isOctSplit && lv >= -3.5 && bj >= 1.2 && rs >= 1.5) || (sameKey(w.pyin, n[1]) && m <= p95 + 2 && rs >= 6 && lv >= -4.5 && bj >= 1.5)) {
        promoteIdx(i); continue;
      }
    }
    if (WITNESS_LOUD_PROMOTE && m <= p95 + 2) {
      const bj = earBroadbandJump(y, ta);
      const close55 = r.notes.some((x, j) => j !== i && !isG(x) && NOTES[x[1]] && pcOf(NOTES[x[1]].midi) === pcOf(m) && Math.abs(x[0] - n[0]) <= 0.055);
      if (!close55 && bj <= 40 && rs <= 50) {
        const bothAgree = sameKey(w.sieve, n[1]) && sameKey(w.pyin, n[1]);
        const isOctSplit = (sameKey(w.sieve, n[1]) && octKey(w.pyin, n[1])) || (sameKey(w.pyin, n[1]) && octKey(w.sieve, n[1]));
        if ((bothAgree || isOctSplit) && ((lv >= 0 && bj >= -1) || (lv >= -2.2 && rs >= 3 && bj >= 0))) { promoteIdx(i); continue; }
        if (octKey(w.sieve, n[1]) && lv >= -2 && rs >= 12 && bj >= 3) { promoteIdx(i); continue; }
        if ((sameKey(w.sieve, n[1]) || sameKey(w.pyin, n[1])) && ((lv >= -2.2 && rs >= 4.5 && bj >= 4.5) || (!samePcNear && lv >= -2.5 && rs >= 5 && bj >= 0.5) || (lv >= -4 && rs >= 4 && bj >= 7))) { promoteIdx(i); continue; }
        if (!samePcNear && lv >= -1.5 && bj >= 6 && rs >= 9) { promoteIdx(i); continue; }
      }
    }
    if (TREM_STROKE_PROMOTE && lv >= -8 && m <= p95 + 2 && Array.isArray(r.tremolo) && r.tremolo.length) {
      const inTrem = r.tremolo.some((sp) => n[0] >= sp.t0 - 0.03 && n[0] <= sp.t1 + 0.03 && Math.abs(m - sp.midi) < 0.3);
      if (inTrem) {
        const exactW = sameKey(w.sieve, n[1]) || sameKey(w.pyin, n[1]);
        const octW = (octKey(w.sieve, n[1]) || octKey(w.pyin, n[1])) && rs >= 1.5;
        if (exactW || octW) { promoteIdx(i); continue; }
      }
    }
  }
  r.ghostPruned = pruned; r.valleyPruned = valleyPruned; r.earOctPromoted = promoted; r.gRenamed = gRenamed; r.restrikeOctFixed = restrikeOctFixed;
}

// EAR_ROWS_FAST (outside review, speed chat round 5; analyst lab 2026-12-18): buildPlayRows found each low listen-only
// note's bass twin by scanning every note (O(N^2) a call, on the page). Here the main notes are sorted by time once a call
// and searched. Lab: the same set as isBassTwinIdx on 9 real readings and on 4x-long copies, before and after promotions
// and demotions (35,000 checks, 0 different); 4.5-minute copy of ayni: 5.9 -> 0.4 ms a call. Computed once a call, so a
// note earRefine0 promotes or demotes between calls is seen as before.
// ON since 2026-12-19 (build 915): checked again by the 915 release (the same twin set in 57,690 checks on 9 readings and
// their 4x copies; one page upload with OFF and ON gives the same saved song and reading, SHA-256).
export const EAR_ROWS_FAST = { ON: true };
export function bassTwinSet(r, NOTES, isG) {
  const mains = [];
  r.notes.forEach((x, j) => { if (!isG(x) && NOTES[x[1]]) mains.push(j); });
  mains.sort((a, b) => r.notes[a][0] - r.notes[b][0] || a - b);
  const out = new Set();
  r.notes.forEach((n, idx) => {
    if (!isG(n) || !NOTES[n[1]]) return;
    const m = NOTES[n[1]].midi; if (!(m >= 41 && m < 50)) return;
    const t = n[0]; let lo = 0, hi = mains.length;
    while (lo < hi) { const q = (lo + hi) >> 1; if (r.notes[mains[q]][0] < t - 0.006) lo = q + 1; else hi = q; }
    for (let q = lo; q < mains.length && r.notes[mains[q]][0] <= t + 0.006; q++) { const j = mains[q], x = r.notes[j]; if (j !== idx && Math.abs(x[0] - t) <= 0.005 && Math.abs(NOTES[x[1]].midi - m - 12) <= 0.3) { out.add(idx); break; } }
  });
  return out;
}
async function earRefine0(r, y, NOTES, render, made, onStep = () => {}) {
  if (!r.notes || !r.notes.length) return;
  const st = r.start || 0, off = r.offset || 0;
  if (!Array.isArray(r.levels) || r.levels.length !== r.notes.length) return;
  const W = Array.isArray(r.witnesses) ? r.witnesses : [];
  const isG = (n) => n && n.length > 3 && n[3] === 'g';
  const pcOf = (m) => ((Math.round(m) % 12) + 12) % 12;
  const sameKey = (a, b) => !!(a && b && NOTES[a] && NOTES[b] && Math.abs(NOTES[a].midi - NOTES[b].midi) <= 0.3);
  const medOf = (arr) => { const a = arr.slice().sort((u, v) => u - v); return a.length ? a[a.length >> 1] : 0; };
  // Compute recording level baselines once (matching POST_EAR_LEVELS) for candidate loudness estimation
  const ms0 = r.notes.map((n) => earLevelMeasure(y, st + n[0], 440 * 2 ** (((NOTES[n[1]] ? NOTES[n[1]].midi : 60) + off - 69) / 12)));
  const mC30 = medOf(ms0.map((x) => x.c30)), mC45 = medOf(ms0.map((x) => x.c45));
  const mainBB0 = ms0.filter((_, i) => !isG(r.notes[i])).map((x) => x.bb);
  const mBB = medOf(mainBB0.length ? mainBB0 : ms0.map((x) => x.bb));
  const estLevel = (tSong, key, isAdded = false) => {
    const m = NOTES[key] ? NOTES[key].midi : 60;
    const x = earLevelMeasure(y, st + tSong, 440 * 2 ** ((m + off - 69) / 12));
    const c30 = x.c30 - mC30, c45 = x.c45 - mC45, bb = x.bb - mBB;
    let v = isAdded ? Math.min(c30, bb + 2) : (c30 < bb - 5 ? Math.max(c30, c45, bb - 2) : c30);
    if (isAdded && v < bb - 5) v = Math.max(v, Math.min(c45, bb));
    return Math.round(10 * Math.max(-12, Math.min(8, v))) / 10;
  };
  const neighMains = (idx) => {
    let pm = null, nm = null, pk = null, nk = null;
    for (let k = idx - 1; k >= 0; k--) { const x = r.notes[k]; if (!isG(x) && NOTES[x[1]]) { pm = NOTES[x[1]].midi; pk = x[1]; break; } }
    for (let k = idx + 1; k < r.notes.length; k++) { const x = r.notes[k]; if (!isG(x) && NOTES[x[1]]) { nm = NOTES[x[1]].midi; nk = x[1]; break; } }
    return [pm, nm, pk, nk];
  };
  const bestOctaveKey = (key, pm, nm, maxMidi) => {
    if (!NOTES[key]) return null;
    const m0 = NOTES[key].midi, cands = [key];
    for (const [k, v] of Object.entries(NOTES)) {
      if (v.midi >= 41 && v.midi <= maxMidi && v.midi <= EAR_TOP && Math.abs(Math.abs(v.midi - m0) - 12) <= 0.3) cands.push(k);
    }
    let best = null, bc = Infinity;
    for (const k of cands) {
      const mk = NOTES[k].midi; if (mk < 41) continue;
      const c = (pm != null ? Math.abs(mk - pm) : 0) + (nm != null ? Math.abs(mk - nm) : 0);
      if (c < bc) { bc = c; best = k; }
    }
    return best;
  };
  const isBassTwinIdx = (idx) => {
    const n = r.notes[idx];
    if (!isG(n) || !NOTES[n[1]]) return false;
    const m = NOTES[n[1]].midi;
    if (!(m >= 41 && m < 50)) return false;
    return r.notes.some((x, j) => j !== idx && !isG(x) && NOTES[x[1]] && Math.abs(x[0] - n[0]) <= 0.005 && Math.abs(NOTES[x[1]].midi - m - 12) <= 0.3);
  };
  // Build Compare playable rows (main notes + genuine 0 ms LOW_ON bass twins) with real measured gains
  const buildPlayRows = (overrides = {}) => {
    const raw = [], tw = EAR_ROWS_FAST.ON ? bassTwinSet(r, NOTES, isG) : null;
    for (let i = 0; i < r.notes.length; i++) {
      if (overrides.removeIdx === i) continue;
      const n = r.notes[i];
      const include = !isG(n) || (tw ? tw.has(i) : isBassTwinIdx(i)) || overrides.promoteIdx === i;
      if (!include) continue;
      const key = overrides.renameIdx === i ? overrides.renameKey : n[1];
      if (!NOTES[key]) continue;
      const lv = overrides.renameIdx === i && overrides.renameLv != null ? overrides.renameLv : (r.levels[i] ?? 0);
      raw.push({ t: st + n[0], key, lv, grace: isG(n) && overrides.promoteIdx !== i });
    }
    if (overrides.addObj) raw.push(overrides.addObj);
    raw.sort((a, b) => a.t - b.t);
    const gs = raw.map((q) => 0.9 * 10 ** (Math.max(-12, Math.min(8, q.lv)) / 20));
    const sc = 0.9 / Math.sqrt(gs.reduce((u, x) => u + x * x, 0) / (gs.length || 1));
    return raw.map((q, i) => ({
      t: q.t, dur: Math.max(0.05, (i + 1 < raw.length ? raw[i + 1].t : q.t + 0.5) - q.t),
      midi: NOTES[q.key].midi + off, rawMidi: NOTES[q.key].midi, string: NOTES[q.key].string,
      finger: NOTES[q.key].finger, gain: gs[i] * sc, ...(q.grace ? { grace: true } : {}),
    }));
  };
  const lowOf = (T) => Math.max(0, T - 1), lenOf = (T) => Math.round((T + 1 - lowOf(T)) * SR);
  const scoreWin = async (objs, T) => {
    const lo = lowOf(T), L = lenOf(T);
    const sel = objs.filter((q) => q.t >= lo - 2.5 && q.t <= T + 1.2);
    const c = sel.length ? await cutRender(render, sel, lo, L) : new Float32Array(L);   // EAR_CLIP
    const o = new Float32Array(L), i0 = Math.round(lo * SR);
    for (let i = 0; i < L; i++) { const j = i0 + i; if (j >= 0 && j < y.length) o[i] = y[j]; }
    return rateAsync(o, c, 1.0, 0);
  };
  const mainMidis = r.notes.filter((x) => !isG(x) && NOTES[x[1]]).map((x) => NOTES[x[1]].midi).sort((a, b) => a - b);
  const p95 = mainMidis.length ? mainMidis[Math.min(mainMidis.length - 1, Math.floor(0.95 * mainMidis.length))] : 65;

  // Gather tasks across R2 ('g' promotions, run FIRST with 1 cascade pass) and R1 (non-octave pitch rescues + false earAdded prune)
  const earRenamedT = new Set((made || []).filter((c) => c.kind === 'RENAME' && c.made).map((c) => Math.round(c.t * 1000)));
  const r2Idxs = [];
  for (let i = 0; i < r.notes.length; i++) {
    const n = r.notes[i]; if (!isG(n) || !NOTES[n[1]]) continue;
    const m = NOTES[n[1]].midi; if (m < 41 || m > p95 + 2) continue;
    if (r.notes.some((x, j) => j !== i && Math.abs(x[0] - n[0]) <= 0.010)) continue;
    const w = i < W.length && W[i] ? W[i] : {};
    const wHit = sameKey(w.sieve, n[1]) || sameKey(w.pyin, n[1]);
    const earRen = earRenamedT.has(Math.round(n[0] * 1000));
    const lv = r.levels[i] ?? 0; if (lv < (wHit ? -7.5 : -6.5)) continue;
    if (r.notes.some((x, j) => j !== i && !isG(x) && NOTES[x[1]] && pcOf(NOTES[x[1]].midi) === pcOf(m) && Math.abs(x[0] - n[0]) <= 0.055)) continue;
    if ((w.rise ?? 0) > 50 || earBroadbandJump(y, st + n[0]) > 40) continue;
    // Do not reject Ear-renamed notes on stale pre-rename w.rise
    if (!earRen && w.rise != null && w.rise < -4.5) continue;
    r2Idxs.push(i);
  }
  const r1Idxs = [];
  for (let i = 0; i < r.notes.length; i++) {
    const n = r.notes[i]; if (isG(n) || !NOTES[n[1]]) continue;
    const w = i < W.length && W[i] ? W[i] : {}, lv = r.levels[i] ?? 0, m = NOTES[n[1]].midi;
    const svM = w.sieve && NOTES[w.sieve] ? NOTES[w.sieve].midi : null;
    const pyM = w.pyin && NOTES[w.pyin] ? NOTES[w.pyin].midi : null;
    const svOk = svM != null && pcOf(svM) === pcOf(m), pyOk = pyM != null && pcOf(pyM) === pcOf(m);
    const svDis = svM != null && svM >= 41 && !svOk, pyDis = pyM != null && pyM >= 41 && !pyOk;
    const weakEarAdd = !!w.earAdded && lv <= -3.0;
    const bothDis = !svOk && !pyOk && (svDis || pyDis) && lv <= 1.0;
    const weakDis = (svDis || pyDis) && lv <= -2.5 && (w.rise ?? 0) <= 6;
    if (weakEarAdd || bothDis || weakDis) r1Idxs.push(i);
  }

  const totalSteps = Math.max(1, r2Idxs.length + r1Idxs.length);
  let doneSteps = 0, refRenames = 0, refRemoves = 0, refPromotes = 0;
  const promotedTimes = [];

  // Pass R2: Ear-verified promotion of remaining non-twin 'g' notes (+ 1 targeted cascade pass for neighbors within 1.0 s)
  const tryPromote = async (i) => {
    if (i >= r.notes.length || !isG(r.notes[i])) return false;
    const n = r.notes[i], T = st + n[0];
    const withoutRes = await scoreWin(buildPlayRows(), T);
    const withRes = await scoreWin(buildPlayRows({ promoteIdx: i }), T);
    const dR = withRes.rating - withoutRes.rating, dRh = withRes.rhythm - withoutRes.rhythm, dM = withRes.melody - withoutRes.melody;
    const w = i < W.length && W[i] ? W[i] : {};
    const svHit = sameKey(w.sieve, n[1]), pyHit = sameKey(w.pyin, n[1]);
    const earRen = earRenamedT.has(Math.round(n[0] * 1000));
    const witProm = (svHit || pyHit) && (earRen || (w.rise ?? 0) >= -3.5) && ((dR >= 1.0 && dRh >= 0.5) || (svHit && pyHit && dR >= 1.0 && dM >= 1.0));
    if (dR > REFINE_PROMOTE_MARGIN || witProm) {
      let p = i - 1; while (p >= 0 && isG(r.notes[p])) p--;
      r.notes[i] = p >= 0 && r.notes[p][1] === n[1] ? [n[0], n[1], n[2], 'r'] : [n[0], n[1], n[2]];
      refPromotes++;
      promotedTimes.push(n[0]);
      return true;
    }
    return false;
  };
  for (const i of r2Idxs) { onStep(doneSteps++ / totalSteps); await tryPromote(i); }
  if (promotedTimes.length) {
    for (const i of r2Idxs) {
      if (i >= r.notes.length || !isG(r.notes[i])) continue;
      const t0 = r.notes[i][0];
      if (promotedTimes.some((pt) => Math.abs(pt - t0) <= 1.0)) await tryPromote(i);
    }
  }

  // Pass R1: Ear-verified comb-guarded non-octave pitch rescue on witness-disagreeing main notes + false earAdded prune
  const followHint = new Map();
  for (const i of r1Idxs) {
    onStep(Math.min(0.99, doneSteps++ / totalSteps));
    if (i >= r.notes.length) continue;
    const n = r.notes[i]; if (isG(n) || !NOTES[n[1]]) continue;
    const w = i < W.length && W[i] ? W[i] : {}, lv = r.levels[i] ?? 0, m = NOTES[n[1]].midi;
    const [pm, nm, pk] = neighMains(i);
    const candSet = new Set();
    const addCand = (k) => {
      if (!k || !NOTES[k] || NOTES[k].midi < 41 || sameKey(k, n[1])) return;
      // Never allow pure +/-12 octave moves here (chroma is octave-invariant; OCT_MELODY_FIT handles octaves)
      if (Math.abs(Math.abs(NOTES[k].midi - m) - 12) <= 0.3) return;
      candSet.add(k);
    };
    if (w.sieve && NOTES[w.sieve] && NOTES[w.sieve].midi >= 41) { addCand(w.sieve); addCand(bestOctaveKey(w.sieve, pm, nm, p95 + 2)); }
    if (w.pyin && NOTES[w.pyin] && NOTES[w.pyin].midi >= 41) { addCand(w.pyin); addCand(bestOctaveKey(w.pyin, pm, nm, p95 + 2)); }
    if (followHint.has(i)) addCand(followHint.get(i));
    const cands = [...candSet];
    const tryRemove = !!w.earAdded && lv <= -3.0;
    if (!cands.length && !tryRemove) continue;
    const T = st + n[0];
    const base = await scoreWin(buildPlayRows(), T);
    const cFrom = earLevelMeasure(y, T, 440 * 2 ** ((m + off - 69) / 12)).c30;
    let prevMainT = -99;
    for (let k = i - 1; k >= 0; k--) { if (!isG(r.notes[k])) { prevMainT = r.notes[k][0]; break; } }
    let bestScore = -Infinity, bestKey = null, bestRating = base.rating, doRemove = false;
    for (const ck of cands) {
      const cTo = earLevelMeasure(y, T, 440 * 2 ** ((NOTES[ck].midi + off - 69) / 12)).c30;
      const dc = cTo - cFrom;
      if (dc < 0) continue;   // candidate pitch must be at least as strong in the recording's own comb spectrum
      const v = await scoreWin(buildPlayRows({ renameIdx: i, renameKey: ck }), T);
      const dR = v.rating - base.rating, dM = v.melody - base.melody;
      const stdWin = dR > REFINE_RENAME_MARGIN && dM > REFINE_MELODY_MARGIN;
      const lowLvWin = lv <= -6.0 && dc >= 2.0 && dR > 0.7 && dM > 1.5;
      const repeatWin = pk && sameKey(ck, pk) && (n[0] - prevMainT) <= 0.25 && dc >= 4.0 && dM >= 4.5 && dR >= -1.0;
      const hintWin = followHint.get(i) === ck && dc >= 0 && dM >= 1.5 && dR >= -0.5;
      if (stdWin || lowLvWin || repeatWin || hintWin) {
        const sc = dR + 0.5 * dM;
        if (sc > bestScore) { bestScore = sc; bestKey = ck; bestRating = v.rating; doRemove = false; }
      }
    }
    if (tryRemove) {
      const v = await scoreWin(buildPlayRows({ removeIdx: i }), T);
      if (v.rating > base.rating + REFINE_REMOVE_MARGIN && v.rating - base.rating > bestScore) { bestScore = v.rating - base.rating; bestKey = null; bestRating = v.rating; doRemove = true; }
    }
    if (doRemove && r.notes.length > 1) {
      r.notes[i] = n[4] ? [n[0], n[1], n[2], 'g', n[4]] : [n[0], n[1], n[2], 'g'];
      refRemoves++;
    } else if (bestKey) {
      const oldKey = n[1];
      r.notes[i][1] = bestKey;
      r.levels[i] = estLevel(n[0], bestKey, w.sieve == null && w.pyin == null);
      refRenames++;
      if (made) made.push({ kind: 'RENAME', source: 'EAR_REFINE', t: n[0], from: oldKey, to: bestKey, before: Math.round(base.rating * 10) / 10, after: Math.round(bestRating * 10) / 10, made: true });
      if (i + 1 < r.notes.length && !isG(r.notes[i + 1]) && r.notes[i + 1][1] === oldKey && r.notes[i + 1][0] - n[0] <= 0.25) {
        const wNxt = i + 1 < W.length && W[i + 1] ? W[i + 1] : {};
        if (wNxt.sieve == null && wNxt.pyin == null) {
          followHint.set(i + 1, bestKey);
          if (!r1Idxs.includes(i + 1)) r1Idxs.push(i + 1);
        }
      }
    }
  }
  r.earRefine = { renames: refRenames, demotes: refRemoves, promotes: refPromotes, adds: 0 };
  onStep(1);
}
// MEL_AFTER (js/upload-analyze.js): the melody judge's renames, made after The Ear on notes it left with the same name
// (also called by js/my-songs.js when The Ear Pass does not run or fails; a rename is made once)
// RESTRIKE3 (js/upload-analyze.js): its re-strikes, found on the analyzer's own notes, written after The Ear Pass; skipped
// where a note now lies within 60 ms (The Ear may have added the same stroke); also called by js/my-songs.js
// last: the call at the very end of a reading (js/my-songs.js finishReading). Only that one makes UNSURE_KEEP's notes sure (p.gap):
// made inside earPass they changed what GHOST_PRUNE and EAR_REFINE decided about their neighbours (5 sure notes of two songs became unsure)
export function applyRestrikeAfter(r, NOTES, last = false) {
  for (const d of r.demoteAfter || []) {   // KEY_GATE form 3: a promoted note left heard-only, after The Ear (if still main and the same key)
    if (d.made) continue; const n = r.notes.find((q) => Math.abs(q[0] - d.t) < 0.002 && q[1] === d.key && !(q.length > 3 && q[3] === 'g'));
    if (n) { n[3] = 'g'; d.made = true; }
  }
  for (const p of r.promoteAfter || []) {   // UNSURE_WITNESS (js/unsure-witness.js, off): a heard-only note its second witness confirms is made sure ('r' after a sure note of its key)
    if (p.made || (p.gap && !last)) continue; const k = r.notes.findIndex((q) => Math.abs(q[0] - p.t) < 0.002 && q[1] === p.key && q.length > 3 && q[3] === 'g');
    if (k < 0) continue; const sure = (q) => !(q.length > 3 && q[3] === 'g'); let j = k - 1; while (j >= 0 && !sure(r.notes[j])) j--;
    if (p.gap && r.notes.some((q) => sure(q) && Math.abs(q[0] - p.t) < p.gap)) continue;   // UNSURE_KEEP (js/unsure-keep.js): The Ear has put a sure note there
    if (j >= 0 && r.notes[j][1] === p.key) r.notes[k][3] = 'r'; else r.notes[k].length = 3; p.made = true;
    if (p.gap) { let z = k + 1; while (z < r.notes.length && !sure(r.notes[z])) z++; const n = r.notes[z]; if (n && !n[4]) { if (n[1] === p.key) n[3] = 'r'; else if (n[3] === 'r') n.length = 3; } }   // and the sure note after it: struck again, or no longer
  }
  for (const m of r.restrikeAfter || []) {
    if (m.made || !NOTES[m.key] || r.notes.some((q) => Math.abs(q[0] - m.t) <= (m.win ?? 0.060))) continue;   // MISS2's adds carry win 0.045
    if (m.same && r.notes.some((q) => q[1] === m.key && Math.abs(q[0] - m.t) <= m.same)) continue;   // SOFT_NAME: not where The Ear put the same key within 0.12 s
    const pos = r.notes.findIndex((q) => q[0] > m.t), k = pos < 0 ? r.notes.length : pos, prev = r.notes[k - 1];
    // KEY_GATE: a gated MISS2 note is written heard-only. LEVELS_FIX (.78): the level is inserted with the note again (in .77
    // a comment on this line swallowed it, so every note after an add played with its neighbour's loudness)
    r.notes.splice(k, 0, [m.t, m.key, prev ? prev[2] : 1, m.heard ? 'g' : 'r']); if (Array.isArray(r.levels)) r.levels.splice(k, 0, k > 0 ? r.levels[k - 1] : 0);
    if (Array.isArray(r.witnesses) && r.witnesses.length >= k) r.witnesses.splice(k, 0, { sieve: null, pyin: null, rise: null }); m.made = true;
  }
}
// last: the call at the very end of a reading; only that one makes SHADE_RUN's renames (m.last), so The Ear Pass judges the notes as before
export function applyMelAfter(r, NOTES, last = false) {
  for (const m of r.melAfter || []) {
    if (m.made || (m.last && !last)) continue;
    const n = r.notes.find((q) => Math.abs(q[0] - m.t) < 0.002 && q[1] === m.from);
    if (n && NOTES[m.to]) { n[1] = m.to; m.made = true; }
  }
}
async function earPass0(r, y, NOTES, render, onStep) {
  const C = (r.suggestions || []).slice().sort((a, b) => a.t - b.t);
  if (!C.length) return [];
  const up = lift(r), rOff = r.offset;
  const objs = (list) => list.map((q, i) => ({ t: q.t, dur: Math.max(0.05, (i + 1 < list.length ? list[i + 1].t : q.t + 0.5) - q.t), midi: NOTES[q.key].midi + up, string: NOTES[q.key].string, gain: 0.9 }));
  // the window: T - 1 .. T + 1 s, cut at the recording's start as the Mac's (before, a change in its first second
  // was rated on a window padded with silence: Player 2 at 0.17 s)
  const lowOf = (T) => Math.max(0, T - 1), lenOf = (T) => Math.round((T + 1 - lowOf(T)) * SR);
  const windowOf = async (list, T) => {
    const sel = list.filter((q) => q.t <= T + WHOLE_AFTER);
    if (!sel.length) return new Float32Array(lenOf(T));
    return cutRender(render, objs(sel), lowOf(T), lenOf(T));   // EAR_CLIP
  };
  const made = [];
  for (let i = 0; i < C.length; i++) {
    onStep(i / C.length);
    const c = C[i], T = r.start + c.t;
    if (!Number.isFinite(T) || T < 0 || c.t < 0) { c.judge = 'before passage'; continue; }
    const rows = r.notes.map((n, idx) => ({ t: r.start + n[0], key: n[1], lv: r.levels && r.levels[idx] != null ? r.levels[idx] : 0, grace: n[3] === 'g' }));
    const at = (key) => r.notes.findIndex((n) => Math.abs(r.start + n[0] - T) < 0.002 && n[1] === key);
    let after = null, k = -1;
    if (EAR_DOUBLE && c.kind === 'ADD' && r.notes.some((n) => n[3] !== 'g' && n[1] === c.note[1] && Math.abs(n[0] - c.t) <= 0.07)) { c.judge = 'double'; continue; }   // a note already written there
    if (c.kind === 'ADD' && y && y.length) {
      const bjA = earBroadbandJump(y, T);
      if (bjA <= -2.5) { c.judge = 'decayPlunge'; continue; }
      if (bjA <= -1.2 && r.notes.some((n) => n[3] !== 'g' && n[0] > c.t && n[0] - c.t <= 0.08)) { c.judge = 'preDecayAdd'; continue; }
      if (c.source === 'S1' && bjA <= 0 && NOTES[c.note[1]] && r.notes.some((n) => n[3] !== 'g' && NOTES[n[1]] && Math.abs((NOTES[c.note[1]].midi - NOTES[n[1]].midi) - 12) <= 0.3 && Math.abs(n[0] - c.t) <= 0.07)) { c.judge = 'octEcho'; continue; }
    }
    if (c.kind === 'ADD' && NOTES[c.note[1]]) after = [...rows, { t: T, key: c.note[1], lv: c.level ?? 0, grace: c.note[3] === 'g' }].sort((a, b) => a.t - b.t);
    else if (c.kind === 'RENAME' && NOTES[c.to] && (k = at(c.from)) >= 0) after = rows.map((q, n) => (n === k ? { ...q, key: c.to } : q));
    else if (c.kind === 'REMOVE' && (k = at(c.key)) >= 0) after = rows.filter((_, n) => n !== k);
    if (!after) continue;
    if (OCT_JUDGE && c.kind === 'RENAME' && Math.abs(Math.abs(NOTES[c.to].midi - NOTES[c.from].midi) - 12) < 0.3) {
      const main = r.notes.filter((n) => n[3] !== 'g' && Math.abs(r.start + n[0] - T) > 0.03 && NOTES[n[1]]);
      const pre = main.filter((n) => r.start + n[0] < T).pop(), post = main.find((n) => r.start + n[0] > T);
      const cost = (k) => (pre ? Math.abs(NOTES[k].midi - NOTES[pre[1]].midi) : 0) + (post ? Math.abs(NOTES[k].midi - NOTES[post[1]].midi) : 0);
      c.judge = 'octave'; c.costFrom = cost(c.from); c.costTo = cost(c.to);
      if (pre && post && c.costTo < c.costFrom - 2) { r.notes[k][1] = c.to; c.made = true; made.push(c); }
      continue;
    }
    const i0 = Math.round(lowOf(T) * SR), o = new Float32Array(lenOf(T));
    for (let q = 0; q < o.length; q++) { const j = i0 + q; if (j >= 0 && j < y.length) o[q] = y[j]; }
    const pa = rateAsync(o, await windowOf(rows, T), 1.0, rOff), cb = await windowOf(after, T), a = (await pa).rating, b = (await rateAsync(o, cb, 1.0, rOff)).rating;
    c.before = Math.round(a * 10) / 10; c.after = Math.round(b * 10) / 10;
    if (!(b > a + EAR_MARGIN)) continue;
    if (c.kind === 'ADD') {
      let p = r.notes.findIndex((n) => n[0] > c.t);
      if (p < 0) p = r.notes.length;
      r.notes.splice(p, 0, [c.t, ...c.note.slice(1)]);
      if (r.levels) r.levels.splice(p, 0, c.level);
      if (EAR_WITNESS_SYNC && Array.isArray(r.witnesses)) r.witnesses.splice(Math.min(p, r.witnesses.length), 0, { sieve: null, pyin: null, rise: null, earAdded: true });
    }
    else if (c.kind === 'RENAME') r.notes[k][1] = c.to;
    else { r.notes.splice(k, 1); if (r.levels) r.levels.splice(k, 1); if (EAR_WITNESS_SYNC && Array.isArray(r.witnesses) && r.witnesses.length > k) r.witnesses.splice(k, 1); }
    c.made = true; made.push(c);
  }
  onStep(1);
  return made;
}

// THE EAR, TREMOLO (earTrem, switch EAR_TREM in js/upload-analyze.js): for each tremolo span (r.tremolo, song time) the
// ways of playing it are rendered over the 3 s around it (at least the span and 0.25 s each side) and rated against the
// recording; the span keeps the way The Ear rates highest (sp.way), or none (as written) when nothing beats as written.
// Ways: the counted strokes at their own times or the even grid at the measured rate, each with or without the
// recording's own loudness per stroke, and with or without the first written stroke kept as written (8 ways). Spans are
// judged in time order with the ways already chosen for earlier spans in place (as The Ear Pass judges its changes).
export async function earTrem(r, y, NOTES, render, onStep = () => {}) {
  setEarRender(true); try { return await earTrem0(r, y, NOTES, render, onStep); } finally { setEarRender(false); }
}
async function earTrem0(r, y, NOTES, render, onStep) {
  const S = r.tremolo || []; let changed = 0;
  if (!S.length) return 0;
  const rows = r.notes.map((n) => ({ t: r.start + n[0], key: n[1], grace: n[3] === 'g' }));
  // EAR_LISTEN: each note's gain as js/library.js buildPass plays it (its level held in -12..+8 dB, the whole set scaled to a
  // power mean of 0.9), the recording's own pitch, rated with no chroma roll
  const up = EAR_LISTEN ? r.offset || 0 : lift(r), rOff = EAR_LISTEN ? 0 : r.offset;
  let gainOf = () => 0.9;
  if (EAR_LISTEN && r.levels && r.levels.length === r.notes.length) {
    const g = r.levels.map((v) => 0.9 * 10 ** (Math.max(-12, Math.min(8, v ?? 0)) / 20)), k = 0.9 / Math.sqrt(g.reduce((u, x) => u + x * x, 0) / (g.length || 1));
    gainOf = (i) => g[i] * k;
  }
  rows.forEach((q, i) => { q.gain = gainOf(i); });
  const objs = (list) => list.map((q, i) => ({ t: q.t, dur: Math.max(0.05, (i + 1 < list.length ? list[i + 1].t : q.t + 0.5) - q.t), midi: NOTES[q.key].midi + up, rawMidi: NOTES[q.key].midi, string: NOTES[q.key].string, gain: EAR_LISTEN ? q.gain : 0.9, ...(EAR_LISTEN && q.grace ? { grace: true } : {}), ...(EAR_LISTEN ? { finger: NOTES[q.key].finger } : {}) }));
  const abs = (sp, way) => ({ ...sp, way, t0: sp.t0 + r.start, t1: sp.t1 + r.start, midi: sp.midi + up,
    start: sp.start != null ? sp.start + r.start : undefined, times: sp.times ? sp.times.map((t) => t + r.start) : undefined,
    midis: sp.midis ? sp.midis.map((m) => m + up) : undefined, rawMidis: sp.midis ? sp.midis.slice() : undefined });
  // TREM_OWN (2026-12-03, the owner's recipe; js/plucks.js mode 'own'): each stroke at its own time, tremolo style, at the
  // recording's loudness: the DEFAULT way of every span, in place of "as written"; the 8 other ways (and 'own' at one
  // strength) replace it only when The Ear rates them higher. Every way's rating is kept on the span (sp.ratings).
  const OWN = { mode: 'own', gains: true, keepFirst: false };
  const WAYS = TREM_OWN ? [{ mode: 'own', gains: false, keepFirst: false }] : [];
  for (const mode of ['times', 'grid']) for (const gains of [false, true]) for (const keepFirst of [false, true]) WAYS.push({ mode, gains, keepFirst });
  // TREM_FLOW (js/upload-analyze.js): a span from 'flow' (the recording's own strokes, a key per stroke) is tried only
  // by the way 'flow' (js/plucks.js), with and without the strokes' loudness; the other ways play one key and are not
  // tried on it. It is kept by the same rule as every span (TREM_PERSPAN).
  const FLOW_WAYS = [{ mode: 'flow', gains: true, keepFirst: false }, { mode: 'flow', gains: false, keepFirst: false }];
  const nameOf = (w) => (w ? `${w.mode}${w.gains ? '+loudness' : ''}${w.keepFirst ? '+first' : ''}` : 'as written');
  for (let i = 0; i < S.length; i++) {
    onStep(i / S.length);
    const sp = S[i]; delete sp.way;
    const T0 = r.start + sp.t0, T1 = r.start + sp.t1, mid = (T0 + T1) / 2, a = Math.min(mid - 1.5, T0 - 0.25), b = Math.max(mid + 1.5, T1 + 0.25);
    if (!rows.some((q) => q.t >= T0 - 0.03 && q.t <= T1 + 0.03 && Math.abs(NOTES[q.key].midi - sp.midi) < 0.3)) continue;
    const n = Math.round((b - a) * SR), o = new Float32Array(n), i0 = Math.round(a * SR);
    for (let q = 0; q < n; q++) { const j = i0 + q; if (j >= 0 && j < y.length) o[q] = y[j]; }
    const sel = rows.filter((q) => q.t >= a - 6 && q.t <= b);
    if (!sel.length) continue;
    const win = async (way) => {
      const ctx = S.slice(0, i).filter((q) => q.way).map((q) => abs(q, q.way));   // the ways already chosen for earlier spans stay in
      const c = await cutRender(render, objs(sel), a, n, [way ? [...ctx, abs(sp, way)] : ctx]);   // EAR_CLIP
      return (await rateAsync(o, c, (b - a) / 2, rOff)).rating;
    };
    const r1 = (v) => Math.round(v * 10) / 10, aw = await win(null);
    sp.asWritten = r1(aw); sp.ratings = { 'as written': r1(aw) };
    let best = aw, bestWay = null;
    const isFlow = sp.from === 'flow' && sp.midis && sp.times;
    if (TREM_OWN && !isFlow) { best = await win(OWN); bestWay = OWN; sp.ratings[nameOf(OWN)] = r1(best); }
    for (const way of isFlow ? FLOW_WAYS : WAYS) {
      if ((way.mode === 'times' || way.mode === 'own') && !(sp.times && sp.times.length)) continue;
      const v = await win(way); sp.ratings[nameOf(way)] = r1(v); if (v > best) { best = v; bestWay = way; }
    }
    if (bestWay && (!TREM_PERSPAN || best >= aw + PERSPAN_GAIN)) { sp.way = bestWay; sp.wayRating = r1(best); changed++; }
  }
  // E5: the whole clip must not fall. Rated with every chosen way against none; while it falls, the way that gained least
  // goes back to as written.
  const all = objs(rows);
  const whole = async (spans) => {
    const x = (await render(all, spans)).getChannelData(0), off = Math.round((0 - all[0].t) * SR) + attackAt(x), c = new Float32Array(y.length);
    for (let q = 0; q < c.length; q++) { const j = off + q; if (j >= 0 && j < x.length) c[q] = x[j]; }
    return (await rateAsync(y, c, 2.5, rOff)).rating;
  };
  if (all.length && TREM_PERSPAN) {   // the whole clip as a guard only (TREM_PERSPAN)
    const live = () => S.filter((q) => q.way).map((q) => abs(q, q.way)), none = await whole(null);
    const chosen = S.filter((q) => q.way).sort((u, v) => (u.wayRating - u.asWritten) - (v.wayRating - v.asWritten));
    let now = chosen.length ? await whole(live()) : none;
    while (chosen.length && now < none - PERSPAN_GUARD) { const q = chosen.shift(); delete q.way; delete q.wayRating; changed--; now = await whole(live()); }
    r.tremWhole = { asWritten: Math.round(none * 10) / 10, chosen: Math.round(now * 10) / 10, kept: S.some((q) => q.way), perSpan: true };
  } else if (all.length && TREM_OWN) {   // E5 against the default: the other ways may not make the clip fall below every span played 'own'
    const own = nameOf(OWN), live = () => S.filter((q) => q.way).map((q) => abs(q, q.way));
    const base = await whole(S.filter((q) => q.times && q.times.length).map((q) => abs(q, OWN))), none = await whole(null);
    const back = (q) => { if (q.times && q.times.length) { q.way = OWN; q.wayRating = q.ratings[own]; } else { delete q.way; delete q.wayRating; } };
    const gainOf = (q) => q.wayRating - (q.times && q.times.length ? q.ratings[own] : q.asWritten);
    const chosen = S.filter((q) => q.way && nameOf(q.way) !== own).sort((u, v) => gainOf(u) - gainOf(v));
    let now = await whole(live());
    while (chosen.length && now < base) { back(chosen.shift()); now = await whole(live()); }
    // TREM_STRICT (2026-12-04, the owner's logs: the black and white video's whole clip fell, 65.2 as written, 64.4
    // chosen): the chosen ways stay only if the whole clip rates NOT BELOW as written (renders repeat exactly since
    // .54); else every span plays as written
    const kept = !(TREM_STRICT && now < none);
    if (!kept) S.forEach((q) => { delete q.way; delete q.wayRating; });
    r.tremWhole = { asWritten: Math.round(none * 10) / 10, own: Math.round(base * 10) / 10, chosen: Math.round(now * 10) / 10, kept };
  } else if (changed && all.length) {
    const base = await whole(null);
    let chosen = S.filter((q) => q.way).sort((u, v) => (u.wayRating - u.asWritten) - (v.wayRating - v.asWritten));
    while (chosen.length && (await whole(chosen.map((q) => abs(q, q.way)))) < base) { const q = chosen.shift(); delete q.way; changed--; }
    r.tremWhole = Math.round(base * 10) / 10;
  }
  onStep(1);
  return changed;
}
// The Ear's switches, for the upload's log (js/my-songs.js)
export const SWITCHES = { EAR_WORKER, EAR_MARGIN, TREM_OWN, TREM_STRICT, OCT_JUDGE, EAR_DOUBLE, EAR_WITNESS_SYNC, GHOST_PRUNE, MEL_G_RENAME, W2_WIDE_RENAME, BOTH_AGREE_PROMOTE, RESTRIKE_OCT_FIT, OCT_SPLIT_PROMOTE, SIEVE_HI_PROMOTE, LIFTED_CONFIRMED_PROMOTE, PYIN_HI_PROMOTE, POST_EAR_LEVELS, VALLEY_RESTRIKE_PRUNE, SUBHARM_RESCUE, W2_OCT_RENAME, SUBHARM_PYIN_PROMOTE, GAP_STROKE_PROMOTE, RING_REPEAT_PROMOTE, OCT_SPLIT_LOUD, WITNESS_LOUD_PROMOTE, DEAD_RESTRIKE_PRUNE, TREM_STROKE_PROMOTE, OCT_MELODY_FIT, EAR_REFINE, TREM_PERSPAN, EAR_LISTEN, DOUBLE_MERGE, PRE_TOUCH, SYMPATHY_GUARD, LOW_HUM, EDGE_OVERTONE, BASS_CUT_PROMOTE, SPIKE_FOLD, RESTRIKE_RESIDUAL, RESIDUAL_RENAME };
