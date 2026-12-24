import { refinePlucks, shapeAttack } from './risha.js';
// The owner's own oud plucks in the browser (owner, 2026-11-29: "my plucks the library that codex built is fine to upload
// to the website live"). Bank: the strict bank of 2026-11-30 (owner on the A/B: "the stricter plucks sound better"):
// 62 levelled plucks on strings 1-4 kept by tools/lab/oud/audit_plucks.py, one file per string (media/plucks/plucks-s1..s4.m4a since .61, AAC 96 kb/s
// + plucks.json, split by tools/lab/oud/web_bank.py; checked: no voice, only isolated takes).
// A port of tools/lab/oud/render_import2.py, the smooth joins (owner, 2026-11-30: "the cuts sound kind of rough ... I want
// it to sound like actually someone playing"; on the samples, smooth joins sound like someone playing):
//  - each note: the bank pluck nearest in pitch (same string first, within 2.5 half steps), the takes of one position
//    used in turn, played at the note's exact pitch (playbackRate);
//  - the owner's ringing rule (docs/memory/songs-and-audio/oud-sound.md): a note rings with its own natural tail until
//    the SAME string is plucked again; other strings keep ringing to their natural end;
//  - a course is two strings ("pairs", build 2026-11-30.12; owner: "the same string has two strings ... they hit upper
//    then hit downwards ... if the first one got hit again the sound stops and plays the note"; on the renders: "the
//    pairs are perfect"). Strings 1-5 are pairs, string 6 is one string. The same note struck again within 0.3 s on a
//    course takes the other stroke of the bank (down, up, down, up), otherwise a down stroke. A stroke stops only the
//    string it hits (its old sound fades in 15 ms from the pick: EARLY 0 since 2026-12-12); the other string of the pair rings on;
//    another note on the course fades both strings in 140 ms, so notes ring under each other ("ring 2"); on string 6
//    every stroke stops the one before. How many strokes and how fast always comes from the notes;
//  - a pick under 0.12 s after the last pick on its course starts 10 ms into the sample at 85% (no machine gun);
//  - every fade is a smooth curve (raised cosine), never a hard stop;
//  - notes more than 2 half steps under the bank (low فا, low صول) use the computer oud (js/audio.js oudInto), through
//    the same output stage, so the whole sound stays under 0.98.
//  - "ring 2" (owner, 2026-11-30, choosing between three renders of the same notes: "ring 2 sounds much smoother ... two
//    sounds best"): the six open strings answer every note, the recipe of tools/lab/oud/ring.py in Web Audio nodes (below);
//    no room, no levelling (the levelling of ring 3 added "static noise behind it, slight but annoying").
// renderPlucks(..., { dry: true }) is the sound before ring 2: one string per course, the same note again dips to 35% in
// 15 ms and fades in 250 ms, another note fades in 30 ms, no open strings (render_import2.py --dry).
// Not ported on purpose: render_import2.py --dyn (each note at the player's own level); the owner heard it as muted.
// Used for every song played note by note (made songs and any version without a My oud recording).
import { audioCtx, oudInto, refHz, refShift } from './audio.js';

// 2.0 matched the computer oud's loudness (RMS) on a made song (2026-11-29), but loud made songs then peaked at 1.8:
// hard clipping on the phone (2026-11-30). 1.5, with the soft limit below for the few peaks still over.
const GAIN = 1.5;
// SOUND_V3 (2026-12-11, a report on the playback, "V3 Studio Oud"; the owner chooses by ear: OFF until he does): each pluck
// from its measured attack (timing the same at every pitch shift), notes overlap as on a real oud (no damping BEFORE the
// next note: the old one fades just after the new attack), a sustain lift, softer up-strokes, a slight vibrato on long
// fingered notes, a 5-band wooden-bowl EQ, a short procedural room, and the open-string ring 5 dB lower. Against the owner's
// 2026-11-30 choice ("ring 2": no room, which then added static) and FAST_DAMP / FINGER_LIFT: so only behind this switch.
export let SOUND_V3 = false; export const setSoundV3 = (v) => { SOUND_V3 = !!v; liveOut = null; };
// OUD_NATURAL (2026-12-13, Antigravity — owner: "what you sent me sounds like piano, listen to actual oud playing"):
// Acoustic oud realism for what the user hears (100% bypassed when EAR_RENDER is true so The Ear stays identical):
//   1. Wooden-bowl body EQ (118 Hz Helmholtz warmth, 240 Hz spruce top, 780 Hz de-piano scoop, 2.95 kHz risha presence)
//      + short intimate wood-room early reflections (220 ms, 14% wet, zero hiss) so stitched notes share one real oud body.
//   2. Natural note joining (replaces -20 dB FAST_DAMP piano-damper chop with gentle -5.5 dB post-attack settle on other
//      fingered strings and 85 ms post-attack crossfade on same-string steps).
//   3. Per-voice lute physics: dynamic HF brightness decay (crisp risha attack -> warm woody tail), +6c pluck-tension settle,
//      subtle ±11c fretless finger-land micro-glide on same-string fretted steps (always lands at 0.0c within 42 ms),
//      down/up risha timbre contrast, and gentle phrase-arch dynamics when a song has no measured levels.
export let OUD_NATURAL = true; export const setOudNatural = (v) => { OUD_NATURAL = !!v; liveOut = null; };
export const V3 = { hfTo: 1000, hfT: 0.08, ringOff: false, hf: true, pat: true, overlap: true, lift: false, up: true, vib: false, eq: true, room: false, ring: true };   /* room and vibrato off: measured against the real recording they made more pauses (6% -> 2% without) and he heard V3 as weird */   // its parts, each measurable alone
let bank = null, loading = null;
export const MADE_PLUCKS = true;   // played notes only: a quiet ('g') note keeps the computer oud (its low twins matched it better)
const lowest = (n) => (MADE_PLUCKS && !EAR_RENDER && (OUD_NATURAL || !(n && n.grace)) ? bank.minAll : bank.min);

// One output stage per audio context: every pluck voice is summed into it, so a loud chord or a ringing pile-up is
// rounded off softly instead of clipping. Halved, then a curve built for inputs -2..+2 (the WaveShaper reads -1..1):
// the same as the input up to 0.7, then bending smoothly so nothing ever leaves above 0.98. The computer oud
// low notes join it too (oudInto).
const soft = (x) => Math.abs(x) <= 0.7 ? x : Math.sign(x) * (0.7 + 0.28 * Math.tanh((Math.abs(x) - 0.7) / 0.28));
let liveOut = null, liveIn = null, liveOud = null, liveRef = 0;   // the live context's stage, the ring in front of it, the computer oud, and the refHz baked into liveIn
function outStage(ctx) {
  const half = ctx.createGain(), shape = ctx.createWaveShaper(), n = 4097;
  half.gain.value = 0.5;
  shape.curve = Float32Array.from({ length: n }, (_, i) => soft(-2 + (4 * i) / (n - 1)));
  shape.oversample = '4x';              // the bend makes overtones; oversampling keeps them from folding back as noise
  half.connect(shape).connect(ctx.destination);
  return half;
}

// Ring 2, the open strings (tools/lab/oud/ring.py has the recipe and the same numbers): for each open course of a standard
// oud one feedback comb fed by the dry mix (delay one period in whole samples; loop taps 0.65 and 0.35 times the feedback
// gain for a 60 dB fall in 1.6 s); only what the combs add, band-passed 90-3500 Hz (2nd-order Butterworth high-pass, then
// low-pass), added WET under the dry sound, the whole brought back to the dry loudness (MAKEUP). Built once per audio context.
// Not DelayNode loops: Chromium adds one render quantum (128 samples) to every feedback loop (measured 2026-11-30: echoes
// every 311 samples instead of 183 for the high دو, which then fell in 2.2 s instead of 1.6 s, and flat), and other
// browsers may not. The combs are linear, so the same thing is one ConvolverNode whose impulse response is computed here
// from the very same difference equation (2.4 s long: the slowest string is 90 dB down by then). The combs are computed at
// 24 kHz, the rate of the bank and of the sample he chose: a whole-sample period and a one-sample loop tap are not the
// same strings at 48 kHz. The response is then resampled to the context's rate (windowed sinc, scaled by 24000 / rate so
// the sum keeps its level). Exact in every browser.
// The app plays every note at its own keys, so the tuning offset ring.py reads from the notes is always 0 here.
const OPEN = [36, 41, 45, 50, 55, 60], T60 = 1.6, TAPS = [0.65, 0.35], IR_SECS = 2.4, RING_SR = 24000;
// SOUND_C2 (2026-12-06, the owner on the sound pairs: "Yea c is better"; the second builder's version C2): the open strings
// answer 6 dB more (WET x 2), and the answering combs are fed only by each note's STROKE (its first 0.6 s, then a 0.3 s
// fade), not by the tails' own noise, so the answer comes without a hiss. For the owner's listening only: The Ear's renders
// keep the sound it was measured on (js/ear.js sets setEarRender while it renders). Its makeup is 0.8 dB lower: the louder
// answer made Player 1's notes 0.8 dB louder (RMS), the peaks unchanged.
const SOUND_C2 = true;
let EAR_RENDER = false; export const setEarRender = (v) => { EAR_RENDER = !!v; };
const WET0 = 10 ** (-14 / 20) / 20.1, MAKEUP = 0.92;
let WET = WET0;     // ring.py: measured on 46 note sets (site songs and made songs)
function stringsIR(rate, earOff = false) {
  const sr = RING_SR, N = Math.round(IR_SECS * sr), h = new Float64Array(N), a4 = earOff ? 440 : refHz();
  for (const m of OPEN) {
    const D = Math.round(sr / (a4 * 2 ** ((m - 69) / 12))), g = 10 ** (-3 * D / (sr * T60)), c0 = g * TAPS[0], c1 = g * TAPS[1];
    const y = new Float64Array(N); y[0] = 1;            // an impulse through y[n] = x[n] + c0 y[n-D] + c1 y[n-D-1]
    for (let n = D; n < N; n++) y[n] += c0 * y[n - D] + (n > D ? c1 * y[n - D - 1] : 0);
    for (let n = 1; n < N; n++) h[n] += y[n];           // only what the string adds (output minus input: y[0] is the input)
  }
  for (const [fc, high] of [[90, true], [3500, false]]) {   // the band-pass, as ring.biquads
    const k = Math.tan(Math.PI * fc / sr), q = 1 / (1 + Math.SQRT2 * k + k * k);
    const [b0, b1, b2] = high ? [q, -2 * q, q] : [k * k * q, 2 * k * k * q, k * k * q], a1 = 2 * (k * k - 1) * q, a2 = (1 - Math.SQRT2 * k + k * k) * q;
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let n = 0; n < N; n++) { const x = h[n], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; h[n] = y; }
  }
  const M = Math.round(IR_SECS * rate), d = new Float32Array(M);
  // h at time n / rate (= sample n * sr / rate): Lanczos, 16 lobes, cut at the lower Nyquist. The fraction repeats
  // (2 phases for 48 kHz, 147 for 44.1 kHz), so each phase's weights are computed once.
  const A = 16, fc = Math.min(1, rate / sr), W = Math.ceil(A / fc), step = sr / rate, phases = new Map();
  const sinc = (x) => (Math.abs(x) < 1e-12 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x));
  for (let n = 0; n < M; n++) {
    const i = Math.floor((n * sr) / rate), rem = (n * sr) % rate;     // whole and fractional part, in integers
    let w = phases.get(rem);
    if (!w) { w = Float64Array.from({ length: 2 * W + 1 }, (_, j) => { const x = (rem / rate + W - j) * fc; return Math.abs(x) < A ? fc * sinc(x) * sinc(x / A) : 0; }); phases.set(rem, w); }
    let v = 0; for (let j = 0; j <= 2 * W; j++) { const k = i - W + j; if (k >= 0 && k < N) v += h[k] * w[j]; }
    d[n] = v * step * WET;
  }
  return d;
}
// The comparison pass always uses 440 Hz. Its impulse response depends only
// on rate and wet gain. Keep at most one such buffer, and never a live graph.
let comparisonIR = null;
function ringStage(ctx, dest) {
  // The Ear renders only offline: the live player's ring stage (built once per audio context) always gets C2, even when
  // it is first built while The Ear is rendering (.81; in .80 it then kept the old sound until a reload)
  const earOff = EAR_RENDER && typeof OfflineAudioContext !== 'undefined' && ctx instanceof OfflineAudioContext;
  const c2 = SOUND_C2 && !earOff; WET = (c2 ? 2 * WET0 : WET0) * (SOUND_V3 && V3.ringOff ? 0 : SOUND_V3 && V3.ring ? 10 ** (-5 / 20) : (OUD_NATURAL && !earOff ? 1.08 : 1));   // OUD_NATURAL v4: clean subtle open-string bed, zero wash
  const input = ctx.createGain(), out = ctx.createGain(), conv = ctx.createConvolver();
  let b = earOff && comparisonIR?.sampleRate === ctx.sampleRate && comparisonIR.wet === WET
    ? comparisonIR.buffer : null;
  if (!b) {
    const h = stringsIR(ctx.sampleRate, earOff);
    b = ctx.createBuffer(1, h.length, ctx.sampleRate);
    b.copyToChannel(h, 0);
    if (earOff) comparisonIR = { sampleRate: ctx.sampleRate, wet: WET, buffer: b };
  }
  conv.normalize = false; conv.buffer = b;                         // normalize off before the buffer, or it rescales it
  out.gain.value = c2 ? MAKEUP * 10 ** (-0.8 / 20) : MAKEUP;   // SOUND_C2: 0.8 dB less makeup, as loud as before (measured on Player 1's notes)
  input.connect(out); input.connect(conv).connect(out); out.connect(dest);
  if (earOff) {
    // A closed offline context can keep the convolver's native partitions
    // alive until a later collection. Detach only after the render resolves.
    input.releaseComparison = () => {
      input.disconnect(); conv.disconnect(); out.disconnect();
      try { conv.buffer = null; } catch { /* older WebKit */ }
    };
  }
  if (c2) { input.dry = out; input.ringIn = conv; input.disconnect(); input.connect(out); }   // SOUND_C2: voices feed the combs through their own stroke gate
  return input;
}
// SOUND_V3 output: a 5-band wooden-bowl EQ (fitted on a real oud recording's spectrum), then a short procedural room
// (early reflections 10-56 ms and a 0.18 s tail, 110-3400 Hz, 28% wet), into the soft limit. Computed, nothing downloaded.
function v3Stage(ctx, dest) {
  const bands = [['peaking', 115, 3.5, 0.85], ['peaking', 340, -4.0, 1.1], ['peaking', 1150, -1.5, 1.4], ['peaking', 3000, 1.5, 1.0], ['lowpass', 5800, 0, 0.707]];
  const input = ctx.createGain(); let node = input;
  for (const [type, f, gain, q] of V3.eq ? bands : []) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (type === 'peaking') b.gain.value = gain; node.connect(b); node = b; }
  const sr = ctx.sampleRate, n = Math.round(0.65 * sr), ir = new Float32Array(n);
  let seed = 12345; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 2;
  [[0.010, 0.55], [0.019, 0.42], [0.027, 0.36], [0.038, 0.3], [0.056, 0.24]].forEach(([t, a]) => { ir[Math.round(t * sr)] += a; });
  for (let i = Math.round(0.012 * sr); i < n; i++) ir[i] += 0.18 * rnd() * Math.exp(-(i / sr - 0.012) / 0.18);
  let e = 0; for (const v of ir) e += v * v; const k = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) ir[i] *= k;
  const conv = ctx.createConvolver(), buf = ctx.createBuffer(1, n, sr); buf.copyToChannel(ir, 0); conv.normalize = false; conv.buffer = buf;
  const hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(), wet = ctx.createGain(), dry = ctx.createGain();
  hp.type = 'highpass'; hp.frequency.value = 110; lp.type = 'lowpass'; lp.frequency.value = 3400; wet.gain.value = V3.room ? 0.28 * 1.27 : 0; dry.gain.value = 0.86 * 1.27;   /* +2.1 dB: as loud as the old sound (measured on motashabiha's notes) */
  node.connect(dry).connect(dest); node.connect(conv).connect(hp).connect(lp).connect(wet).connect(dest);
  return input;
}
// MIX_TONE (2026-12-19, build 917; the owner: "I think Astra made a refined string 3 finger 2. Sound. Why aren't you using it?",
// standing order 57): the tone of the refined bank, the 'mix' he chose on 2026-12-16 ("a mix between them": number 1 had
// electric sounds, number 2 was too soft and dampened; Support/State/marketing/pluck-fixes/2026-12-16-fa/README.txt in the
// team folder). Two changes in what he hears only: the sustain leveler at 1.5:1 instead of 2.2:1 (it lifted the hiss between
// notes 2-4 dB), and the treble band 3.3 kHz -0.4 dB (Q 0.8) instead of 3.4 kHz +2.2 dB (Q 0.85). The bank itself
// (media/plucks/plucks-s1..s4.m4a: every take's steady hiss removed in 7 wide layers, the فا of string 3 finger 2 from his
// cleaner take, shaped) is replaced in place. The Ear never uses this stage (EAR_RENDER) nor this bank (media/plucks/ear/).
// ON false: the 916 tone.
export const MIX_TONE = { ON: true };
function oudNaturalStage(ctx, dest) {
  // OUD_NATURAL v4 (clean, intimate, zero-echo real oud — tuned against real close-mic solo oud recordings):
  // Deep woody belly (112 Hz), spruce warmth (215 Hz), clean hollow-wood scoop (620 Hz), crisp risha detail (3.4 kHz).
  const bands = [
    ['highpass', 58, 0, 0.707],
    ['peaking', 112, 3.2, 0.72],
    ['peaking', 215, 1.4, 0.90],
    ['peaking', 620, -2.8, 0.85],
    MIX_TONE.ON ? ['peaking', 3300, -0.4, 0.8] : ['peaking', 3400, 2.2, 0.85],   // MIX_TONE (917)
  ];
  const input = ctx.createGain(); let node = input;
  for (const [type, f, gain, q] of bands) {
    const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q;
    if (type === 'peaking') b.gain.value = gain;
    node.connect(b); node = b;
  }
  // Transparent slow-attack acoustic sustain leveler (28 ms attack lets crisp risha pluck pass untouched;
  // 280 ms release + 18 dB soft knee smoothly lifts string sustain between notes with zero pumping and zero echo).
  if (ctx.createDynamicsCompressor) {
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -22; comp.knee.value = 18; comp.ratio.value = MIX_TONE.ON ? 1.5 : 2.2;   // MIX_TONE (917)
    comp.attack.value = 0.028; comp.release.value = 0.28;
    const mk = ctx.createGain(); mk.gain.value = 1.18;
    node.connect(comp).connect(mk); node = mk;
  }
  // Tight 65 ms wooden-body cavity resonance ONLY (no hall/room echo! 7% wet, 130-2800 Hz):
  // adds authentic close-mic wooden body cohesion while keeping every pluck 100% clean and dry-intimate.
  const sr = ctx.sampleRate, n = Math.round(0.075 * sr), ir = new Float32Array(n);
  let seed = 24681; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 2;
  [[0.0022, 0.40], [0.0055, 0.34], [0.010, 0.28], [0.016, 0.22], [0.024, 0.15], [0.035, 0.09]].forEach(([t, a]) => {
    const idx = Math.round(t * sr); if (idx < n) ir[idx] += a;
  });
  let lp1 = 0;
  for (let i = Math.round(0.006 * sr); i < n; i++) {
    const dt = i / sr - 0.006;
    const w = rnd() * Math.exp(-dt / 0.018);
    lp1 += 0.30 * (w - lp1);
    ir[i] += 0.16 * lp1;
  }
  let e = 0; for (const v of ir) e += v * v; const k = 1 / Math.sqrt(e || 1); for (let i = 0; i < n; i++) ir[i] *= k;
  const conv = ctx.createConvolver(), buf = ctx.createBuffer(1, n, sr); buf.copyToChannel(ir, 0); conv.normalize = false; conv.buffer = buf;
  const hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(), wet = ctx.createGain(), dry = ctx.createGain();
  hp.type = 'highpass'; hp.frequency.value = 130; lp.type = 'lowpass'; lp.frequency.value = 2800;
  dry.gain.value = 0.94; wet.gain.value = 0.07;
  node.connect(dry).connect(dest);
  node.connect(conv).connect(hp).connect(lp).connect(wet).connect(dest);
  return input;
}
// the live context's output: the ring, then the soft limit; built once per audio context
function live() {
  const ac = audioCtx(), hz = refHz();
  if (!liveOut || liveOut.context !== ac) { liveOut = outStage(ac); liveRef = 0; }
  if (liveRef !== hz || !liveIn) {
    liveRef = hz;
    const stage = SOUND_V3 ? v3Stage(ac, liveOut) : OUD_NATURAL ? oudNaturalStage(ac, liveOut) : liveOut;
    liveIn = ringStage(ac, stage);
    liveOud = oudInto(ac, liveIn);
  }
  return ac;
}
const active = new Set();
export function loadPlucks() {
  if (bank || loading) return loading;
  loading = (async () => {
    try {
      const meta = await fetch('media/plucks/plucks.json').then((r) => r.json()), ac = audioCtx(), bufs = {};
      for (const f of [...new Set(meta.samples.map((s) => s.file))]) {
        const data = await fetch('media/plucks/' + f).then((r) => r.arrayBuffer());
        bufs[f] = await new Promise((res, rej) => { const p = ac.decodeAudioData(data, res, rej); if (p && p.then) p.then(res, rej); });
      }
      const buf = Object.values(bufs)[0], r = buf.sampleRate / meta.rate;
      const S = meta.samples.map((s) => ({ ...s, data: bufs[s.file].getChannelData(0).subarray(Math.round(s.offset * r), Math.round((s.offset + s.frames) * r)) }));
      // SOUND_V3 PAT + OUD_NATURAL take health & body-RMS matching:
      // detect choked/dead takes (d100 < -10 dB, e.g. c2 m=55 down which dropped -14 dB in 100 ms) and equalize sustained body level
      const bodyRmsList = [];
      for (const x of S) {
        const sr0 = buf.sampleRate, n45 = Math.min(x.data.length, Math.round(0.045 * sr0)); let pk = 0;
        for (let i = 0; i < n45; i++) pk = Math.max(pk, Math.abs(x.data[i]));
        let a = 0; while (a < n45 && Math.abs(x.data[a]) < 0.22 * pk) a++; x.attackSec = a / sr0;
        const rmsSeg = (t0, t1) => {
          const i0 = Math.max(0, Math.round(t0 * sr0)), i1 = Math.min(x.data.length, Math.round(t1 * sr0));
          let e = 0; for (let i = i0; i < i1; i++) e += x.data[i] * x.data[i];
          return Math.sqrt(e / Math.max(1, i1 - i0));
        };
        const r0 = rmsSeg(0, 0.04), r1 = rmsSeg(0.08, 0.14), rb = rmsSeg(0.04, 0.24);
        x.choked = 20 * Math.log10((r1 + 1e-6) / (r0 + 1e-6)) < -10.5;
        x.bodyRms = rb;
        if (!x.choked && rb > 1e-4) bodyRmsList.push(rb);
      }
      bodyRmsList.sort((u, v) => u - v);
      const medBody = bodyRmsList.length ? bodyRmsList[bodyRmsList.length >> 1] : 0.1;
      for (const x of S) {
        const g = x.bodyRms > 1e-4 ? medBody / x.bodyRms : 1;
        x.bodyGain = Math.max(0.82, Math.min(1.25, g));
      }
      // MADE_PLUCKS (2026-12-10): takes marked made (built from his real plucks for pitches he has not recorded: low فا, his
      // string 5) play in what he hears; The Ear renders with his real takes only (min, nearest), so no written note changes
      bank = { S, sr: buf.sampleRate, min: Math.min(...S.filter((s) => !s.made).map((s) => s.pitch)), minAll: Math.min(...S.map((s) => s.pitch)), bufs: new Map() };
      lost.delete('bank'); live();        // the ring's impulse response is computed now, not when Listen is pressed
    } catch (_) { bank = null; lost.add('bank'); }
    loading = null; return bank;
  })();
  return loading;
}
export const plucksReady = () => !!bank;
const lost = new Set();   // UNHEARD_SAID (js/safe.js): a sound The Ear rates with was asked for and did not load
export const earSoundLost = () => lost.size > 0;
// EAR_BANK (2026-12-12): The Ear judges an upload by rendering its notes and comparing them with the recording; its numbers
// were measured on the bank before REVOICE, and the re-voiced bank moved 2 of Player 1's 203 saved notes (the saved-song
// exam, build-sound.md). So The Ear renders with that earlier bank, media/plucks/ear/ (the .79 files, unchanged), loaded only
// when an upload is read; without it (offline, or not deployed) it uses the main bank.
let earBank = null, earLoading = null;
function loadEarBank() {
  if (earBank) return Promise.resolve(earBank); if (earLoading) return earLoading;
  earLoading = (async () => {
    try {
      const meta = await fetch('media/plucks/ear/plucks.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }), ac = audioCtx(), bufs = {};
      for (const f of [...new Set(meta.samples.map((s) => s.file))]) {
        const data = await fetch('media/plucks/ear/' + f).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
        bufs[f] = await new Promise((res, rej) => { const p = ac.decodeAudioData(data, res, rej); if (p && p.then) p.then(res, rej); });
      }
      const r = Object.values(bufs)[0].sampleRate / meta.rate;
      const S = meta.samples.map((s) => ({ ...s, data: bufs[s.file].getChannelData(0).subarray(Math.round(s.offset * r), Math.round((s.offset + s.frames) * r)) }));
      earBank = { S, sr: Object.values(bufs)[0].sampleRate, min: Math.min(...S.filter((s) => !s.made).map((s) => s.pitch)), minAll: Math.min(...S.map((s) => s.pitch)), bufs: new Map() }; lost.delete('ear');
    } catch (_) { earBank = null; lost.add('ear'); }
    earLoading = null; return earBank;
  })();
  return earLoading;
}

// the joins (render_import2.py): times in seconds as heard
const QUICK = 0.12, QUICK_GAIN = 0.85, QUICK_SKIP = 0.010, QUICK_IN = 48 / 24000;   // a quick re-pick, its 48-sample fade-in
const DIP = 0.35, DIP_T = 0.015, UNDER_T = 0.25, MOVE_DRY = 0.030, EARLY_DRY = 0.005;   // dry: the same note again, another note
const PAIR_AGAIN = 0.3, HIT_T = 0.035, MOVE_T = 0.140, EARLY = 0;   // EARLY 0.004 -> 0 (REVOICE, 2026-12-12): a cut starts AT the new pick, never before it (no hole before an attack)
// (COURSE_MOVE, off since 2026-12-06, removed 2026-12-11: another note on the course fades the old one over MOVE_T.)
// UPLOAD_BEST (2026-12-06): off: the hearing agent preferred the old sound at second 4, and it cost Player 1 a right note through The Ear                // pairs: the other stroke within 0.3 s; the fades
// THE RING RULE (was the switch STD_RING, on since 2026-12-02, removed 2026-12-11; the owner: "if a string is hit, it keeps ringing until the same string is hit again. If it isn't
// hit again, then it keeps ringing until it ends. And tremolo, it plays up and down, up and down ... and they keep
// ringing too"): the written standard, docs/memory/songs-and-audio/oud-sound.md ("Fast picks and ringing" F1-F3 and the
// "Ringing rule"). (1) The same note picked again: a stroke cuts the last sound of its OWN direction (down after down, up
// after up) in 15 ms and leaves the last sound of the other direction ringing (the owner on .36: "If he hit up twice then
// it cuts instantly ... up down up, the third up should stop the first one ringing"); .36 dipped every earlier sound by
// 9 dB instead, and until .35 a repeat with the same stroke cut it in 35 ms. (2) down and up alternated under 0.3 s; F3: only under 0.18 s, otherwise down. (3) a pick under 0.12 s after the
// last one on its string started 10 ms into the take at 85%; F1: every take keeps its own attack. (4) the computer oud's
// low notes were released at their written length; the ringing rule: a note rings until the SAME string is struck again
// (its course damps it there) or ends by itself. Another note on the same string still fades the old one in 140 ms
// (ring 2); other strings ring to their natural end.
// (TAKE_BY_TIME was never turned on; removed 2026-12-11.)
// TREM_SMOOTH (2026-12-06, the owner: tremolos played "smoothly, really smoothly"; measured on Player 1 and his take: in
// FAST tremolo spans the app's render dipped deeper between strokes than the real oud (his sol at 10.16 s: 14.9 dB against
// 7.8), because a stroke cut the last sound of its own direction in 15 ms): inside a tremolo, when that sound began less
// than 0.3 s before, it fades over 60 ms instead, so the string keeps sounding across the stroke. Tremolo strokes only.
const TREM_SMOOTH = true, CUT_TREM = 0.060, TREM_FAST = 0.3;
// TREM_DAMP (2026-12-05, the owner on the Arabic-text video's tremolo by .87: "its bad"; "it needs to flow smoothly ...
// apply them so they sound actually good"). Measured against the recording: in its two-string tremolo (22.7-24.4 s) the
// real level swings 9.9 dB in every 60 ms (each stroke pulses), the app's render 3.7 dB: a smooth wash, because a
// tremolo stroke left the earlier sounds of its course ringing (TREM_SMOOTH's 60 ms fade; the other direction on). On a
// real oud the risha meets the string before it plucks it. So between two TREMOLO strokes of one note on one course the
// new stroke cuts the earlier sound of its own direction in 15 ms (CUT_T; TREM_SMOOTH no longer for them) and dips the
// last sound of the other direction DAMP_DB over the DAMP_T before it, which then rings on under the new stroke. Plain
// notes are untouched. The Ear's rating of 21.5-27 s against the recording 46.6 -> 51.8; the swing 3.7 -> 6.0 dB (12 dB: closer to the real treble than 20).
// TREM_RING_SOFT (2026-12-05, the owner on the honest .92 Arabic pair: "fast tremelos sound bad ... it doenst sound smooth",
// and OWNER-ON-TREMOLOS.md: "if a string is hit, it keeps ringing until the same string is hit again ... smoothly, really smoothly"):
// TREM_DAMP's 12 dB / 10 ms pre-stroke dip + 10 ms skip was set when TREM_FLOW still held extra 30-40 ms pre-contact strokes;
// once FLOW_STRICT (.103) plays only the player's real ~12/s strokes, 12 dB pinches the ringing course between strokes.
// With TREM_RING_SOFT = true: 6 dB over 15 ms and 8 ms skip, so the other string rings smoothly under each stroke without
// washing out the pulse. TREM_RING_SOFT = false: identical to .103 (5b8eb70).
const TREM_RING_SOFT = true;
const TREM_DAMP = true, DAMP_DB = TREM_RING_SOFT ? 6 : 12, DAMP_T = TREM_RING_SOFT ? 0.015 : 0.010;
// FLOW_LEVEL (2026-12-05, the owner on the Arabic-text video's tremolo: "its bad"): the strokes of a 'flow' span carry their
// loudness relative to the passage's FIRST stroke, and were scaled by its first written note's gain: on that video the
// passage played 8-11 dB under its own written notes (rendered as Listen plays, the recording's level against the render's,
// 23-26 s; 1-4 dB elsewhere). Now the strokes are, on average (power mean), as loud as the passage's own written notes,
// each keeping its measured step. The Ear's rating of the clip (as Listen plays, at the recording's pitch) 64.3 -> 68.2.
const FLOW_LEVEL = true;
// OCT_DOUBLE (2026-12-05, the owner: "it got confused at second 2 thinking its diffrent notes he just plucked hard"): a
// heard-only note ('g', n.grace) within 50 ms of a main note of the same pitch class is the same stroke heard an octave or
// two away (the Arabic video at 13.39 s: re, and reLL played by the low synthetic voice); it is not played. The notes and
// what is shown and practised are unchanged. Rated as Listen plays: 12.5-14 s 35.7 -> 51.5.
const OCT_DOUBLE = true;
// FINGER_LIFT (2026-12-05, the owner on the Arabic-text video: "notes from 0-7 sound incorrect too"): measured, a note
// followed by the next note on ANOTHER string is 9-20 dB down in the recordings 100-250 ms later (the finger lifts or moves)
// and only 0-10 dB down in the app's render, which let every other string ring to its natural end: the old note sounded
// over the new one (fa over si, sol over fa). Now, when a note (not a tremolo stroke) starts on one course, a FINGERED
// note (finger 1-4) still sounding on another course dips LIFT_DB over the LIFT_T before it and rings on under it; open
// strings keep ringing (the ringing rule above). Rated as Listen plays: Arabic 11-27 s 69.6 -> 70.2, Player 1 70.3 -> 72.4,
// the take 75.1 -> 76.7.
// LIFT_T 0.060 -> 0.025 (2026-12-08, Antigravity): 60 ms pre-dip pinched the tail of a fingered note into an audible
// micro-pause before the next note (especially entering a sustained/tremolo note); 25 ms keeps cross-course damping
// crisp while eliminating pre-note silent dips (10/10 benchmark clips equal or higher, mean 68.20 -> 68.25).
// LIFT_AT (2026-12-12, the sound critique F3: the 25 ms pre-dip opened 11-18 dB holes before 12 attacks of Player 1, seven of
// them si->do, si->reH, fa->sol): the dip now starts AT the new attack (the new note covers it) and is 6 dB, not 12. Measured
// on the three real charts (tools/lab/oud/sound_exam.py): holes 6+ dB deeper than the player 15/4/8/5 -> 4/3/2/3 at 6 dB (12 dB
// at the attack: 4/3/1/3), and the old note's drop 100-250 ms after the next one -12.5/-15.1/-13.9/-14.7 dB against the
// players' -10.6/-7.9/-13.0/-11.2 (12 dB: -15.9/-16.2/-13.9/-14.6): still at least as deep as the players', the reason it exists.
const FINGER_LIFT = true, LIFT_DB = 6, LIFT_T = 0.025, LIFT_AT = 0;
// EAR_OLD_JOINS (2026-12-12): The Ear's renders keep the joins and the computer oud it was measured on (EARLY 4 ms, the 12 dB
// pre-dip, the computer oud's own room): see build-sound.md for the saved-song exam with and without.
const EAR_OLD_JOINS = true, EAR_BANK = true;
// TREM_SOFT (2026-12-05, the owner on the Arabic-text video's fast tremolo: "imagine a human hand moving fast and smoothly not
// stopping"): this file's own fast-repeat rule (oud-sound.md: "start the sample 10-20 ms in (softer attack) ... so a run does
// not sound like a machine gun") was off since the ringing rule (STD_RING). Now a tremolo stroke that repeats the same note
// on the same course within QUICK (0.12 s) starts SOFT_SKIP into its take, at the take's own level. Rated as Listen plays at
// the video's pitch: the clip 70.2 -> 70.7, the passage 21.5-27 s 55.0 -> 56.6.
const TREM_SOFT = true, SOFT_SKIP = TREM_RING_SOFT ? 0.008 : 0.010;
// TREM_WRIST (2026-12-05, the owner on the Arabic clip: "you can build something that fixes it maybe the way of applying it
// and make it sound good"; his tremolo standard: "even and measured strokes ... imagine a human hand moving fast and smoothly
// not stopping"): even after FLOW_STRICT (.103) and TREM_RING_SOFT (.106), frame-level flow strokes still carry 36 ms / 150 ms
// detector gap jitter, single-frame loudness spikes, right-hand resets on finger shifts (do -> si -> la), and a 2 ms attack step.
// With TREM_WRIST = true: (1) relax flow stroke times toward the local wrist midpoint within +-WRIST_SHIFT (12 ms, endpoints
// fixed, keeping every stroke inside the player's timing window), (2) smooth stroke gains with a subtle down/up wrist lilt
// re-normalized by FLOW_LEVEL, (3) keep down/up alternation continuous across note shifts inside a tremolo, and (4) glide
// o.soft tremolo strokes in over WRIST_IN (5 ms). TREM_WRIST = false: identical to .106 (9e070c7).
const TREM_WRIST = true, WRIST_SHIFT = 0.012, WRIST_PASS = 8, WRIST_IN = 0.005;
// TREM_ONSET (2026-12-06, the owner's target: the fast tremolo's closeness 54 -> 70; The Ear's rhythm part is a per-onset
// timing test: a copy of the recording moved 10 ms already loses 14 points): js/upload-analyze.js puts each flow stroke on
// the recording's own onset (span.onset), and the player must play it THERE: (1) a TREM_SOFT re-stroke starts SOFT_SKIP
// into its take, so its attack sounded SOFT_SKIP early; it now starts SOFT_SKIP later on the clock (the same skip, the same
// fade-in); (2) TREM_WRIST's 12 ms nudge toward an even beat is not applied to a span whose strokes are on the recording's
// onsets (its gain smoothing and lilt stay). Measured on the Arabic video 21.5-27 s: 54.9 -> 57.1 with the snap; the three
// parts apart 54.4-55.9. TREM_ONSET = false: identical to .109 (913fdf2).
const TREM_ONSET = true;
// TREM_JOIN (2026-12-08, Antigravity): clean tremolo joins without introducing synthetic pauses or premature damping:
// (1) power-mean loudness matching (FLOW_LEVEL) for 'times'/'grid'/'own' too (instead of scaling all strokes by first.gain);
// (2) skip synthetic tremolo strokes colliding within 35 ms of another kept non-span note on the same course;
// (3) center the o.soft fade-in around when + SOFT_SKIP so re-strokes do not lag +5 ms behind onset;
// (4) check rawMidi (un-offset midi) for bank.min - 2 so negative r.offset in earTrem never flips solL (43) into synth.
// (Removed midpoint hole-filling, 3-point gain smoothing on non-flow spans, and keepFirst trem:true after ablation showed
// they inserted strokes into real pauses and prematurely damped stroke #1, crashing ahib tremolo[0] 67.4 -> 59.7.)
const TREM_JOIN = true;
// BASS_TWIN_PLAY (2026-12-08, Antigravity): keep genuine 0 ms LOW_ON bass twins (faL..doL, midi 41..49.9, 12 st below
// a main note) so bass-under-melody songs keep their deep bass foundation in Listen & Compare, while OCT_DOUBLE still
// drops sub-oud (< 41) synthetic ghosts and non-simultaneous (> 5 ms) octave echoes.
const BASS_TWIN_PLAY = true;
function dropDoubles(notes) {
  if (!OCT_DOUBLE) return notes;
  const pc = (m) => (((Math.round(m * 2) / 2) % 12) + 12) % 12, main = notes.filter((n) => !n.grace);
  return notes.filter((n) => !(n.grace && main.some((m) => {
    if (Math.abs(m.t - n.t) > 0.05 || pc(m.midi) !== pc(n.midi)) return false;
    if (BASS_TWIN_PLAY && n.midi >= 41 && n.midi < 50 && Math.abs(m.t - n.t) <= 0.005 && Math.abs(m.midi - n.midi - 12) <= 0.3) return false;
    return true;
  })));
}
export let FAST_DAMP = true, FAST_T = 0.30; const FAST_DT = 0.10, FAST_FLOOR = -20;
export const setFastDamp = (on, t) => { FAST_DAMP = on; if (t) FAST_T = t; };
// VARY (2026-12-12, the sound critique F7: "no real player repeats a sound exactly"): in what he hears, each pick is up to
// +-1 dB and +-3 cents off its take, the same every time the song plays (from its time and pitch). The Ear renders without it.
const VARY = true, VARY_DB = 1, VARY_CENTS = 3;
const ALT_GAP = 0.18, DIP_TO = 10 ** (-9 / 20), DIP_IN = 0.015, LOW_RING = 4, CUT_T = 0.015;
// TREM_PLAY with EAR_TREM (2026-12-03, the owner: "maybe a system for tremolos ... it just needs to be in smoothly, really
// smoothly and better"; "it should also be generous about trying them. It should try to sound accurate too"): a tremolo
// span {t0, t1, midi, rate, count, start, times, gains} is played another way ONLY by the way The Ear chose for it on the
// upload (sp.way, js/ear.js earTrem): mode 'times' (the counted strokes at their own times) or 'grid' (evenly at the
// measured rate), gains (each stroke at the recording's own loudness), keepFirst (the first written stroke kept as
// written). Inside every way the Ring rule holds (a stroke cuts the last stroke of its own direction; they alternate).
// A span without a way plays as written. TREM_PLAY = false: every span as written.
// Mode 'own' (TREM_OWN, 2026-12-03, the owner's recipe: "detect each note and judge if it's a tremolo and play it at the
// same rate, exactly note by note timing, but tremolo style"): every stroke at ITS OWN time, the written notes in the span
// plus the counted strokes no written note stands on (within 40 ms), strictly down, up, down, up whatever the gap (each
// cutting the last stroke of its own direction, the other ringing on), with gains each at the recording's loudness for
// that stroke. Nothing is moved onto a grid.
// Mode 'flow' (TREM_FLOW in js/upload-analyze.js, 2026-12-06, the owner: "it needs to flow smoothly no weird pauses, imagine a
// human hand moving fast and smoothly not stopping"): a span from 'flow' carries the recording's OWN strokes (times), each
// with its own key (midis, strings) and loudness (gains): a tremolo that moves between notes. Every stroke is played at its
// own time on its own key; the written notes of the passage's pitch classes inside it are replaced by the strokes, notes of
// any other class stay as written. The Ring rule holds as in every way.
const TREM_PLAY = true;
export function tremoloNotes(notes, spans) {
  if (!TREM_PLAY || !spans || !spans.length) return notes;
  let out = notes.slice();
  for (const sp of spans) {
    const w = sp.way; if (!w) continue;
    if (w.mode === 'flow') {
      if (!(sp.times && sp.midis && sp.midis.length === sp.times.length)) continue;
      const pc = (m) => (((Math.round(m * 2) / 2) % 12) + 12) % 12, pcs = new Set(sp.midis.map(pc));
      const inF = (n) => n.t >= sp.t0 - 0.03 && n.t <= sp.t1 + 0.03 && pcs.has(pc(n.midi)), mineF = out.filter(inF);
      if (!mineF.length) continue;
      const pm = (v) => Math.sqrt(v.reduce((u, x) => u + x * x, 0) / Math.max(1, v.length));   // FLOW_LEVEL
      let T = sp.times, G = w.gains && sp.gains && sp.gains.length === sp.times.length ? sp.gains : null;
      if (TREM_WRIST) {
        T = sp.times.slice(); const N = T.length;
        if (N >= 4 && !(TREM_ONSET && sp.onset)) {   // TREM_ONSET: strokes on the recording's onsets keep their times
          const raw = T.slice();
          for (let pass = 0; pass < WRIST_PASS; pass++) for (let i = 1; i < N - 1; i++) {
            const next = T[i] + 0.65 * (0.5 * (T[i - 1] + T[i + 1]) - T[i]);
            T[i] = Math.max(raw[i] - WRIST_SHIFT, Math.min(raw[i] + WRIST_SHIFT, next));
          }
        }
        const rawG = G || new Array(N).fill(1);
        G = rawG.map((v, i) => (0.60 * v + 0.20 * (rawG[Math.max(0, i - 1)] + rawG[Math.min(N - 1, i + 1)])) * (i % 2 === 0 ? 1.03 : 0.94));
      }
      const g0 = !FLOW_LEVEL ? mineF[0].gain ?? 0.9 : G && G.length ? pm(mineF.map((n) => n.gain ?? 0.9)) / Math.max(1e-3, pm(G)) : pm(mineF.map((n) => n.gain ?? 0.9));
      out = out.filter((n) => !inF(n));
      T.forEach((t, i) => { const m = sp.midis[i], tpl = mineF.find((n) => Math.abs(n.midi - m) < 0.3) || mineF[0];
        out.push({ ...tpl, t, midi: m, ...(sp.rawMidis ? { rawMidi: sp.rawMidis[i] } : {}), string: sp.strings && sp.strings[i] != null ? sp.strings[i] : tpl.string, dur: 1 / (sp.rate || 12), gain: G && G[i] != null ? g0 * G[i] : g0, trem: true }); });
      continue;
    }
    const inSpan = (n) => n.t >= sp.t0 - 0.03 && n.t <= sp.t1 + 0.03 && Math.abs(n.midi - sp.midi) < 0.3;
    const mine = out.filter(inSpan), first = mine[0]; if (!first) continue;
    const k = Math.max(1, sp.count || Math.floor((sp.t1 - sp.t0) * sp.rate + 0.5) + 1), t0 = sp.start ?? sp.t0;
    const times = w.mode === 'times' && sp.times && sp.times.length ? sp.times : Array.from({ length: k }, (_, i) => t0 + i / sp.rate);
    const G = w.gains && sp.gains && sp.gains.length === (w.mode === 'own' ? (sp.times || []).length : times.length) ? sp.gains : null;
    const pm = (v) => Math.sqrt(v.reduce((u, x) => u + x * x, 0) / Math.max(1, v.length));
    const gBase = TREM_JOIN && FLOW_LEVEL ? (G && G.length ? pm(mine.map((n) => n.gain ?? 0.9)) / Math.max(1e-3, pm(G)) : pm(mine.map((n) => n.gain ?? 0.9))) : (first.gain ?? 0.9);
    const gain = (i) => (G && G[i] != null ? gBase * G[i] : gBase);
    out = out.filter((n) => !inSpan(n));
    const clashSame = (t) => TREM_JOIN && out.some((n) => n.string === first.string && Math.abs(n.t - t) < 0.035);
    if (w.mode === 'own') {
      const T = sp.times || [], at = (t) => T.findIndex((u) => Math.abs(u - t) < 0.04);
      mine.forEach((n) => { const i = at(n.t); out.push({ ...n, gain: i >= 0 && G && G[i] != null ? gain(i) : n.gain, trem: true }); });
      T.forEach((t, i) => { if (!mine.some((n) => Math.abs(n.t - t) < 0.04) && !clashSame(t)) out.push({ ...first, t, dur: 1 / (sp.rate || 8), gain: gain(i), trem: true }); });
      continue;
    }
    if (w.keepFirst) out.push(first);
    times.forEach((t, i) => { if (!(w.keepFirst && Math.abs(t - first.t) < 0.04) && !clashSame(t)) out.push({ ...first, t, dur: 1 / sp.rate, gain: gain(i), trem: true }); });
  }
  return out.sort((a, b) => a.t - b.t);
}
// ORN_PLAY (2026-12-13, ornaments phase 4; the teachers: a grace "steals its time from the big note" and is "taken with
// the same risha"; a mordent is main, neighbour, main, fast; a trill alternates the two, one stroke per pair, one per note,
// or with رش): an upload's main note may carry its ornament (n.orn = {kind, midi, len, way, notes, rate}, js/library.js).
// What he hears plays it WITH the main note, as more notes through the same plan and voices (nothing about how a pluck
// sounds changes): grace 'same' = the neighbour on the stroke, the main pitch len later in the same stroke; grace 'own' =
// the neighbour picked len before the main pick; mordent = main, neighbour len later, main again len after that; trill =
// main and neighbour alternating at its rate for len (a pair trill picks each main and slurs each neighbour; 'each' picks
// every note; 'rash' = the tremolo strokes inside the trill alternate the two pitches), ending on the main note. A note in
// the same stroke (no pick of its own) is played SOFT: plan's existing soft entry (TREM_SOFT: SOFT_SKIP into its take, a
// WRIST_IN fade-in) at QUICK_GAIN, the existing quick level: the nearest the player has to a slur; a true same-stroke sound
// would need a new voice path (the owner's ear). Only playPlucks adds them: renderPlucks (The Ear, song-compare) is unchanged,
// and a note list with no ornament comes back as the very same array. ORN_PLAY = false: as before.
export const ORN_PLAY = true;
const ORN_RATE = 10, ORN_MIN = 0.02;   // a trill with no measured rate: 10 notes a second (the reader's trills: 6-16)
export function ornamentNotes(notes, src = notes) {
  if (!ORN_PLAY || !src.some((n) => n && n.orn)) return notes;
  const rash = src.filter((n) => n.orn && !n.trem && n.orn.kind === 'trill' && n.orn.way === 'rash')
    .map((n) => ({ t0: n.t, t1: n.t + Math.max(0.05, +n.orn.len || 0), midi: n.midi, nb: n.orn.midi, rate: n.orn.rate || ORN_RATE }));
  const inRash = (n) => rash.find((w) => Math.abs(n.midi - w.midi) < 0.3 && n.t >= w.t0 - 0.02 && n.t < w.t1);
  const out = [];
  for (const n of notes) {
    const { orn: o, ...base } = n;
    if (n.trem) {   // a tremolo stroke: inside a rash trill every other stroke (by the trill's rate) takes the neighbour
      const w = inRash(n);
      out.push(w && Math.floor((n.t - w.t0) * w.rate + 1e-6) % 2 === 1 ? { ...base, midi: w.nb, rawMidi: null } : o ? base : n);
      continue;
    }
    if (!o) { out.push(n); continue; }
    const dur = n.dur > 0 ? n.dur : 0.5, soft = (x) => ({ ...x, ornSoft: true, gain: (n.gain ?? 0.9) * QUICK_GAIN });
    const at = (t, midi, d, same) => { const x = { ...base, t: +t.toFixed(4), midi, dur: +Math.max(ORN_MIN, d).toFixed(4), ornOf: n.i ?? true }; return same ? soft(x) : x; };
    if (o.kind === 'grace') {
      if (o.way === 'own') { const len = Math.min(0.15, Math.max(0.03, +o.len || 0.06)); out.push(at(n.t - len, o.midi, len, false), base); }
      else { const len = Math.min(0.9 * dur, Math.max(0.03, +o.len || 0.06)); out.push(at(n.t, o.midi, len, false), at(n.t + len, n.midi, dur - len, true)); }
    } else if (o.kind === 'mordent') {
      const len = Math.min(0.3 * dur, Math.max(0.025, +o.len || 0.06)), same = o.way !== 'own';
      out.push({ ...base, dur: len }, at(n.t + len, o.midi, len, same), at(n.t + 2 * len, n.midi, dur - 2 * len, same));
    } else if (o.kind === 'trill') {
      if (o.way === 'rash' && notes.some((m) => m.trem && Math.abs(m.midi - n.midi) < 0.3 && m.t >= n.t - 0.02 && m.t < n.t + (+o.len || 0))) { out.push(base); continue; }   // its strokes are the trill
      const len = Math.min(0.95 * dur, Math.max(0.05, +o.len || 0.3)), rate = Math.max(4, Math.min(20, +o.rate || ((o.notes || 0) > 1 ? (o.notes - 1) / len : ORN_RATE)));
      let k = Math.max(2, Math.min(o.notes || Infinity, Math.floor(len * rate + 1e-6) + 1, 40)); if (k % 2 === 0 && n.t + k / rate < n.t + dur - ORN_MIN) k++;   // end on the main note
      for (let i = 0; i < k; i++) {
        const t = n.t + i / rate, last = i === k - 1;
        out.push(i === 0 ? { ...base, dur: 1 / rate } : at(t, i % 2 ? o.midi : n.midi, last ? n.t + dur - t : 1 / rate, o.way === 'pair' && i % 2 === 1));
      }
    } else out.push(base);
  }
  return out.sort((a, b) => a.t - b.t);
}
const fall = (x) => 0.5 + 0.5 * Math.cos(Math.PI * Math.min(1, x));                // 1 -> 0 as x goes 0 -> 1, smooth
const repick = (u) => u < DIP_T ? 1 - (1 - DIP) * (1 - fall(u / DIP_T)) : DIP * fall((u - DIP_T) / UNDER_T);
// a fade as one gain curve, a point every 0.5 ms (Web Audio joins the points with straight lines: within 0.1% of the curve)
function curve(f, dur, g) { const n = Math.round(dur / 0.0005) + 1; return Float32Array.from({ length: n }, (_, i) => g * f((i / (n - 1)) * dur)); }

// the bank pluck for a note: nearest in pitch, same course first, within 2.5 half steps; then all takes of that position
function nearest(m, course) {
  // a real take within 2.5 half steps always wins; a made take (MADE_PLUCKS) only fills what no real take reaches
  const pick = (ok) => {
    let best = null, bk = null;
    for (const s of bank.S) {
      if (!ok(s)) continue;
      const k = [Math.abs(s.pitch - m) > 2.5 ? 1 : 0, s.course !== course ? 1 : 0, Math.abs(s.pitch - m)];
      if (!bk || k[0] < bk[0] || (k[0] === bk[0] && (k[1] < bk[1] || (k[1] === bk[1] && k[2] < bk[2])))) { bk = k; best = s; }
    }
    return best && { best, far: bk[0] };
  };
  let r = pick((s) => !s.made && !(OUD_NATURAL && !EAR_RENDER && s.choked));
  if (!r) r = pick((s) => !s.made);
  if (r && r.far && MADE_PLUCKS && !EAR_RENDER) { const md = pick(() => true); if (md && !md.far) r = md; }
  const b = r.best;
  return bank.S.filter((s) => s.pitch === b.pitch && s.course === b.course && !!s.made === !!b.made && !(OUD_NATURAL && !EAR_RENDER && s.choked));
}
// pairs (render_import2.py): which pluck and stroke plays each note, and when each string's old sound stops ([from, fade])
// A local listening choice only. The fixed comparison bank, dry export and
// older video sound remain independent of this practice option.
let rishaEnabled = false;
export const setRisha = on => { rishaEnabled = !!on; };
function plan(notes, speed, base) {
  const ej = EAR_RENDER && EAR_OLD_JOINS, early = ej ? 0.004 : EARLY, liftAt = ej ? -LIFT_T : LIFT_AT, liftDb = ej ? 12 : LIFT_DB;   // EAR_OLD_JOINS
  const nat = OUD_NATURAL && !EAR_RENDER && !SOUND_V3;
  const hasLevels = notes.some((n) => n.gain != null && Math.abs(n.gain - 0.9) > 0.015);
  const cnt = new Map(), last = new Map(), lastPick = new Map(), out = [], ring = new Map();   // ring: course -> its sounds of the note now held
  let lastAny = null;
  for (let ni = 0; ni < notes.length; ni++) {
    const n = notes[ni];
    const t = (n.t - base) / speed, m = n.midi, c = n.string, o = { n, t, stops: [], stroke: 'down' };
    const prevO = out.length ? out[out.length - 1] : null;
    const gapPrev = prevO ? t - prevO.t : 9;
    const nextT = ni + 1 < notes.length ? (notes[ni + 1].t - base) / speed : t + 0.6;
    const durNext = nextT - t;
    let stroke = 'down';
    if ((TREM_JOIN && n.rawMidi != null ? n.rawMidi : m) < lowest(n) - 2) o.synth = true;
    else {
      const pool = nearest(m, c), lp = lastPick.get(c);
      const fastAlt = nat && lastAny && t - lastAny.t < 0.24 && (lp && t - lp.t < 0.28 || gapPrev < 0.21);
      if (c !== 6 && lp && ((TREM_WRIST && n.trem && lp.trem && t - lp.t < 0.22) || (Math.abs(lp.m - m) < 0.3 && (n.trem || t - lp.t < (nat ? 0.26 : ALT_GAP))))) stroke = lp.stroke === 'down' ? 'up' : 'down';   // a tremolo always alternates
      else if (c !== 6 && fastAlt) stroke = lastAny.stroke === 'down' ? 'up' : 'down';
      let sub = pool.filter((s) => s.stroke === stroke);
      // MORE_TAKES (2026-12-12, the sound critique F7: 25 takes for 203 notes, every si an up stroke): in what he hears, a
      // position with fewer than 2 takes of this stroke borrows that stroke from its neighbours on the same course, at most
      // 1 half step away (the bank's own rule allows 2.5). The Ear keeps the takes it was measured on.
      if (!EAR_RENDER && sub.length < 2) sub = sub.concat(bank.S.filter((s) => !s.made && s.course === pool[0].course && s.stroke === stroke && s.pitch !== pool[0].pitch && Math.abs(s.pitch - m) <= 1.05));
      const use = sub.length ? sub : pool;
      const key = pool[0].pitch + ':' + pool[0].course + ':' + stroke;
      { const k = cnt.get(key) || 0; cnt.set(key, k + 1); o.s = use[k % use.length]; }   // the takes in turn (TAKE_BY_TIME, never on, removed)
      o.rate = 2 ** ((m + (EAR_RENDER ? 0 : refShift()) - o.s.pitch) / 12);
      if (VARY && !EAR_RENDER) { const u = (k) => { const x = Math.sin(t * 12.9898 + m * 78.233 + k * 37.719) * 43758.5453; return 2 * (x - Math.floor(x)) - 1; };
        o.rate *= 2 ** (VARY_CENTS * u(1) / 1200); o.vary = 10 ** (VARY_DB * u(2) / 20); }   // VARY: no two uses of a take alike
      // OUD_NATURAL: gentle musical phrasing dynamics when a song has no measured levels (no artificial pitch-bend wobble)
      if (nat && !n.trem && !hasLevels) {
        let phDb = 0;
        if (gapPrev >= 0.40) phDb += 0.8;        // warm phrase opening
        if (durNext >= 0.42) phDb += 0.7;        // expressive held beat
        else if (durNext < 0.19 && gapPrev < 0.22) phDb -= 0.9;   // light passing note
        o.phraseGain = 10 ** (Math.max(-1.2, Math.min(1.2, phDb)) / 20);
      }
    }
    lastPick.set(c, { m, t, stroke, trem: !!n.trem }); lastAny = { t, stroke, c, m }; o.stroke = stroke;
    const both = [last.get(c + ':down'), last.get(c + ':up')], newest = Math.max(-1, ...both.filter((i) => i != null));
    o.quick = false;   // the ring rule: every take keeps its own attack (F1)
    o.soft = (TREM_SOFT && n.trem && newest >= 0 && out[newest].n.trem && Math.abs(out[newest].n.midi - m) < 0.3 && t - out[newest].t < QUICK) || (ORN_PLAY && n.ornSoft === true);   // TREM_SOFT; ORN_PLAY: an ornament's note in the same stroke (only ornamentNotes sets ornSoft)
    o.rapid = gapPrev < 0.17;
    if (nat && !n.trem) {   // OUD_NATURAL v4: clean continuous oud ring (-3 dB gentle settle on other fingered courses, zero chop)
      for (const [c2, h2] of ring) if (c2 !== c) for (const i of h2) if (!out[i].settled && !out[i].n.trem && out[i].n.finger) {
        out[i].stops.push([t + 0.035, 0.20, 10 ** (-3.0 / 20)]); out[i].settled = true;
      }
    } else if (SOUND_V3 && V3.overlap) {   // V3: other courses' fingered notes settle 2.75 dB over 150 ms from 22 ms AFTER this attack
      for (const [c2, h2] of ring) if (c2 !== c) for (const i of h2) if (!out[i].settled && !out[i].n.trem && out[i].n.finger) { out[i].stops.push([t + 0.022, 0.15, 10 ** (-2.75 / 20)]); out[i].settled = true; }
    }
    if (FINGER_LIFT && !nat && !(SOUND_V3 && V3.overlap) && !n.trem) {   // FINGER_LIFT: a fingered note on another course dips as the finger moves
      for (const [c2, h2] of ring) if (c2 !== c) for (const i of h2) if (!out[i].lifted && !out[i].n.trem && out[i].n.finger) { out[i].stops.push([t + liftAt, LIFT_T, 10 ** (-liftDb / 20)]); out[i].lifted = true; }
    }
    // FAST_DAMP (2026-12-10, the owner: "make it depend if fast"): in fast playing the hand damps the string just played when
    // the next note comes on another string; in slow playing strings ring on (the ring rule). A note on another course picked
    // under FAST_T before this one (not a tremolo stroke) fades to FAST_FLOOR over FAST_DT.
    if (FAST_DAMP && !nat && !(SOUND_V3 && V3.overlap) && !EAR_RENDER && !n.trem) {   // what he hears only: The Ear judges notes on the sound it was measured on
      for (const [c2, h2] of ring) if (c2 !== c) for (const i of h2) if (!out[i].damped && !out[i].n.trem && t - out[i].t < FAST_T) { out[i].stops.push([t - EARLY, FAST_DT, 10 ** (FAST_FLOOR / 20)]); out[i].damped = true; }
    }
    const held = ring.get(c) || [];
    if (held.length && Math.abs(out[held[0]].n.midi - m) < 0.3) {
      // the same note again (owner on .36, 2026-12-02: "playing the same note again should cut the one before to silence,
      // depends if he hit up or down. If he hit up twice then it cuts instantly"; "if it's a tremolo ... up down up, the
      // third up should stop the first one ringing, cut it"): a stroke CUTS the last sound of its own direction in about
      // 15 ms and leaves the last sound of the other direction ringing: never more than the last down and the last up
      const keep = [];
      const damp = TREM_DAMP && n.trem;   // TREM_DAMP: a tremolo stroke damps its course (both strokes tremolo strokes)
      held.forEach((i) => {
        const both = damp && out[i].n.trem;
        if (out[i].stroke === stroke) out[i].stops.push(nat && !n.trem ? [t + 0.010, 0.065] : SOUND_V3 && V3.overlap && !n.trem ? [t + (o.rapid ? 0.012 : 0.005), 0.048] : [t - early, !both && TREM_SMOOTH && n.trem && out[i].n.trem && t - out[i].t < TREM_FAST ? CUT_TREM : CUT_T]);
        else { if (both) out[i].stops.push([t - DAMP_T, DAMP_T, 10 ** (-DAMP_DB / 20)]); keep.push(i); }
      });
      keep.push(out.length); ring.set(c, keep);
    }
    else { held.forEach((i) => out[i].stops.push(nat ? [t + 0.012, 0.135] : SOUND_V3 && V3.overlap ? [t + (o.rapid ? 0.012 : 0.005), 0.068] : [t - early, MOVE_T])); ring.set(c, [out.length]); }
    out.push(o); last.set(c + ':' + stroke, out.length - 1);
  }
  return nat && rishaEnabled ? refinePlucks(out,bank,refShift()) : out;
}
// dry, the joins before ring 2: when each note's string is plucked next and was plucked last
function planDry(notes, speed, base) {
  const cnt = new Map(), next = new Map(), last = new Map(), out = new Array(notes.length);
  for (let i = notes.length - 1; i >= 0; i--) {
    const n = notes[i], t = (n.t - base) / speed, nx = next.get(n.string);
    out[i] = { n, t, choke: nx ? nx.t : null, same: !!nx && Math.abs(nx.midi - n.midi) < 0.3 }; next.set(n.string, { t, midi: n.midi });
  }
  for (const o of out) {
    const m = o.n.midi, lt = last.get(o.n.string);
    o.quick = lt != null && o.t - lt < QUICK; last.set(o.n.string, o.t);
    if (m < lowest(o.n) - 2) { o.synth = true; continue; }
    const pool = nearest(m, o.n.string), key = pool[0].pitch + ':' + pool[0].course, c = cnt.get(key) || 0;
    cnt.set(key, c + 1); o.s = pool[c % pool.length]; o.rate = 2 ** ((m + (EAR_RENDER ? 0 : refShift()) - o.s.pitch) / 12);
  }
  return out;
}
function voice(ctx, dest, o, when) {
  // Each bank holds a bounded set of immutable takes. A Web Audio buffer can
  // feed many one-shot sources, including those in different offline renders.
  // Never cache a source, gain node or context. They belong to one render.
  let b = bank.bufs.get(o.s);
  if (!b) {
    b = ctx.createBuffer(1, o.s.data.length, bank.sr);
    b.copyToChannel(o.s.data, 0);
    bank.bufs.set(o.s, b);
  }
  const nat = OUD_NATURAL && !EAR_RENDER && !SOUND_V3;
  const src = ctx.createBufferSource(), g = ctx.createGain();
  const upGain = (SOUND_V3 && V3.up && o.stroke === 'up') ? 0.86 : (nat && o.stroke === 'up' && !o.n.trem) ? 0.85 : 1;
  const bodyG = nat && o.s && o.s.bodyGain ? o.s.bodyGain : 1;
  const G = GAIN * (o.n.gain ?? 0.9) / 0.9 * (o.vary || 1) * (o.phraseGain || 1) * bodyG * (o.quick ? QUICK_GAIN : 1) * upGain;
  src.buffer = b; src.playbackRate.value = o.rate;
  if (nat && !o.quick && !o.soft && !o.n.trem && src.detune) {
    // Subtle nylon-string pluck tension settle (+3.5c -> 0c in 22 ms: organic lute attack, zero pitch wobble)
    src.detune.setValueAtTime(3.5, when);
    src.detune.linearRampToValueAtTime(0, when + 0.022);
  }
  if (SOUND_V3 && !o.quick && !o.soft) {   // V3: shaping between the source and its gain
    const lift = ctx.createGain(), n = 400, L = new Float32Array(n);   // sustain lift over 2 s
    for (let i = 0; i < n; i++) { const u = (i / (n - 1)) * 2; L[i] = (1 + 0.8 * (1 - Math.exp(-u / 0.1)) * Math.exp(-u / 1.15)) / 1.45; }
    if (V3.lift) lift.gain.setValueCurveAtTime(L, when, 2); else lift.gain.value = 1 / 1.45;
    let head = lift;
    if (V3.up && o.stroke === 'up') {   // up-strokes: 38% through a 3.1 kHz low-pass
      const lp = ctx.createBiquadFilter(), dry = ctx.createGain(), wet = ctx.createGain(), sum = ctx.createGain();
      lp.type = 'lowpass'; lp.frequency.value = 3100; dry.gain.value = 0.62; wet.gain.value = 0.38;
      lift.connect(dry).connect(sum); lift.connect(lp).connect(wet).connect(sum); head = sum;
    }
    src.connect(lift); src.v3 = head;
    if (V3.vib && o.n.finger && (o.n.dur || 0) >= 0.34 && src.detune) {   // vibrato: 5.1 Hz, 5.5 cents, from 150 to 330 ms
      const lfo = ctx.createOscillator(), dep = ctx.createGain(); lfo.frequency.value = 5.1;
      dep.gain.setValueAtTime(0, when); dep.gain.setValueAtTime(0, when + 0.15); dep.gain.linearRampToValueAtTime(5.5, when + 0.33);
      lfo.connect(dep).connect(src.detune); lfo.start(when); lfo.stop(when + Math.min(6, (o.n.dur || 1) + 1.5));
    }
  }
  let head = o.risha ? shapeAttack(ctx, src, o, when) : src.v3 || src;
  if (nat && ctx.createBiquadFilter) {   // OUD_NATURAL v4: crisp, clean, singing oud upper harmonics (zero dullness!)
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.5;
    const fStart = o.stroke === 'up' ? 9000 : 13000, fEnd = o.stroke === 'up' ? 4000 : 5200;
    lp.frequency.setValueAtTime(fStart, when);
    lp.frequency.exponentialRampToValueAtTime(fEnd, when + 0.55);
    head.connect(lp); head = lp;
  } else if (SOUND_V3 && V3.hf && ctx.createBiquadFilter) {   // HF_DECAY: the string's brightness falls after the pick (real: the sound before the
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.5;    // next note sits 5.2 dB under its pick in 2-7 kHz; the render 1.0 dB)
    lp.frequency.setValueAtTime(9000, when); lp.frequency.exponentialRampToValueAtTime(V3.hfTo, when + V3.hfT);
    head.connect(lp); head = lp;
  }
  if (dest.ringIn) {   // SOUND_C2: the sound straight on; into the combs only the stroke (0.6 s, then a 0.3 s fade)
    head.connect(g); g.connect(dest.dry); const gate = ctx.createGain(); g.connect(gate).connect(dest.ringIn);
    gate.gain.setValueAtTime(1, when); gate.gain.setValueAtTime(1, when + 0.6); gate.gain.linearRampToValueAtTime(0, when + 0.9);
  } else head.connect(g).connect(dest);
  let free = when;                      // a fade may not start before the fade-in has ended (Web Audio events cannot overlap)
  if (o.quick) {                        // 10 ms as heard = 10 ms x the playback rate into the sample
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(G, when + QUICK_IN); free = when + QUICK_IN;
    src.start(when, Math.max(0, QUICK_SKIP * o.rate - (o.s.cut || 0)));   // REVOICE: as the soft skip below
  } else if (o.soft) { const tin = TREM_WRIST ? WRIST_IN : QUICK_IN, w0 = TREM_ONSET ? (TREM_JOIN ? when + SOFT_SKIP - tin * 0.5 : when + SOFT_SKIP) : when; g.gain.setValueAtTime(0, w0); g.gain.linearRampToValueAtTime(G, w0 + tin); free = w0 + tin;
    const into = SOFT_SKIP * o.rate - (o.s.cut || 0);   // REVOICE: the bank's takes start 1.5 ms before their attack ("cut" s were taken off), so the skip lands where it did
    if (into >= 0) src.start(w0, into); else src.start(w0 - into / o.rate, 0); }   // TREM_SOFT / TREM_WRIST: into the take, smooth fade-in; TREM_ONSET / TREM_JOIN: centered on time
  else if (SOUND_V3 && V3.pat && o.s && o.s.attackSec != null) {   // V3 PAT: start 1.5 ms (heard) before the slice's attack, 1.5 ms fade-in
    const off = Math.max(0, o.s.attackSec - 0.0015 * o.rate), g0 = o.rapid ? 0.45 * G : 0;
    g.gain.setValueAtTime(g0, when); g.gain.linearRampToValueAtTime(G, when + (o.rapid ? 0.004 : 0.0015)); free = when + (o.rapid ? 0.004 : 0.0015);
    src.start(when, off);
  }
  else { g.gain.value = G; src.start(when); }
  if (o.stops && o.stops.length) {      // pairs: every stop that reaches this string, multiplied, as one curve to silence
    // (STD_RING: a stop with a floor is a dip: down to the floor, then the take's own tail goes on under the new pick)
    const S = o.stops.map(([at, d, fl = 0]) => [when + (at - o.t), d, fl]), start = Math.max(free, Math.min(...S.map((x) => x[0])));
    const cut = S.filter((x) => x[2] === 0);
    const end = Math.max(start + 0.001, cut.length ? Math.min(...cut.map(([a, d]) => a + d)) : Math.max(...S.map(([a, d]) => a + d)));
    const f = (u) => S.reduce((v, [a, d, fl]) => v * (start + u < a ? 1 : fl + (1 - fl) * fall((start + u - a) / d)), 1);
    // CURVE_END (2026-12-05): the event after the curve is set at start + dur, the very sum Web Audio takes as the curve's end
    // (at `end` itself, start + (end - start) can round one step past it and the browser throws "overlaps": Listen stopped)
    const dur = end - start;
    g.gain.setValueCurveAtTime(curve(f, dur, G), start, dur);
    if (cut.length) { g.gain.setValueAtTime(0, start + dur); src.stop(start + dur + 0.005); }
    else g.gain.setValueAtTime(G * f(dur), start + dur);
  } else if (o.choke != null) {
    const c = when + (o.choke - o.t), [f, dur, at] = o.same ? [repick, DIP_T + UNDER_T, c] : [(u) => fall(u / MOVE_DRY), MOVE_DRY, c - EARLY_DRY];
    const start = Math.max(at, free);
    g.gain.setValueCurveAtTime(curve(f, dur, G), start, dur);
    g.gain.setValueAtTime(0, start + dur);   // held at silence until the stop: older iPhone Safari let the gain jump back when a curve ended (a click)
    src.stop(start + dur + 0.005);
  }
  return src;
}
// play notes ({t, dur, midi, string}) from the time t0 of the audio clock; base = the time of the first note
// LOOKAHEAD (2026-12-11, code review F10: Listen built every voice of a pass at once, 158 ms for 215 notes at 4x CPU, and a
// 5-minute upload would block about 0.7 s and leave thousands of nodes waiting on the audio thread): the plan is made for
// the whole pass as before (so every note gets the same pluck, stroke and stops), but the voices are built only for the
// notes starting in the next LOOKAHEAD seconds, topped up every TICK. Each voice gets exactly the same arguments, so the
// sound is the same (tools/lab/ui-tests/code-listen-lookahead.cjs compares every scheduled event). A hidden page builds
// all that is left at once (timers there may run late).
const LOOKAHEAD = 3, TICK = 0.5;
const feeding = new Set();
export function playPlucks(notes, t0, base, speed = 1, spans = null) {
  const ac = live();
  notes = ornamentNotes(tremoloNotes(dropDoubles(notes), spans), notes);   // ORN_PLAY: what he hears only (renderPlucks has no ornaments)
  const P = plan(notes, speed, base), job = { timer: 0 };
  let k = 0;
  const feed = () => {
    const until = typeof document !== 'undefined' && document.hidden ? Infinity : ac.currentTime + LOOKAHEAD;
    while (k < P.length && t0 + P[k].t <= until) {
      const o = P[k++];
      const s = o.synth ? liveOud(o.n.midi, t0 + o.t, LOW_RING, o.n.gain ?? 0.9) : voice(ac, liveIn, o, t0 + o.t);
      active.add(s); s.onended = () => active.delete(s);
    }
    if (k < P.length) job.timer = setTimeout(feed, TICK * 1000); else feeding.delete(job);
  };
  feeding.add(job);
  feed();
}
export function stopPlucks() {
  for (const j of feeding) clearTimeout(j.timer);
  feeding.clear();
  for (const s of active) { try { s.stop(); } catch (_) {} } active.clear();
}
// the same as an offline render (tests: tools/render_versions.js PLUCKS=on), like renderOffline (first note at 0.1 s);
// dry: true = the sound before ring 2 (one string per course, no open strings), like render_import2.py --dry; limit: false leaves
// out the output stage (tools/lab/oud/plucks_match.cjs compares the browser with Python sample by sample)
// EAR_CLIP (2026-12-12, the owner's upload orders item 3: The Ear took 106 s of a 3 min upload, two thirds of it rendering;
// js/ear.js): win = { from, to } in seconds of the full render (its 0 is 0.1 s before the first note) asks only for that
// part. The plan still holds every note, so each keeps its take, stroke and stops; only the voices that still sound in
// the part are made (a voice that ended CLIP_PAD before it, its ring and stage tails included, adds nothing there), from
// the last 128-frame block before the first of them (so every voice keeps its place in the render's blocks), and the render
// ends where the part ends. The buffer says where it starts in the full render: clipShift (frames). The sound in the part is
// the same (js/ear.js EAR_CLIP: measured sample by sample against the full render).
const CLIP_PAD = IR_SECS + 0.65 + 0.1;   // the ring stage's comb response (2.4 s) and the V3 room (0.65 s) after a voice's end, and a margin
export async function renderPlucks(notes, speed = 1, { dry = false, limit = true, spans = null, sr: rate = null, startAt = null, win = null } = {}) {
  // EAR_BANK: exactly one await, as before, once both banks are in (The Ear reads EAR_RENDER after it, as it always did)
  await (EAR_RENDER && EAR_BANK && !earBank ? Promise.all([loadPlucks(), loadEarBank()]) : loadPlucks());
  const ear = EAR_RENDER && EAR_BANK ? earBank : null, main = bank;
  if (ear) bank = ear;
  try {
  notes = tremoloNotes(dropDoubles(notes), spans);
  const sr = rate || audioCtx().sampleRate, base = startAt ?? notes[0].t, P = (dry ? planDry : plan)(notes, speed, base);
  const len = (notes[notes.length - 1].t - base) / speed + 4;
  let frames = Math.ceil(len * sr), sh = 0, use = P;
  if (win) {   // EAR_CLIP
    const endOf = (o) => { if (o.synth) return LOW_RING + 1; const cut = (o.stops || []).filter((x) => !x[2]); return cut.length ? Math.min(...cut.map(([a, d]) => a + d)) - o.t + 0.01 : o.s.data.length / bank.sr / (o.rate || 1) + 0.01; };
    use = P.filter((o) => 0.1 + o.t < win.to && 0.1 + o.t + endOf(o) + CLIP_PAD > win.from);
    let first = win.from; for (const o of use) first = Math.min(first, 0.1 + o.t);
    sh = Math.max(0, Math.floor(first * sr / 128) * 128);
    frames = Math.max(128, Math.min(frames, Math.ceil(win.to * sr)) - sh);
  }
  const oc = new OfflineAudioContext(1, frames, sr), at = sh / sr;
  const out0 = limit ? outStage(oc) : oc.destination;
  const out = SOUND_V3 ? v3Stage(oc, out0) : (OUD_NATURAL && !EAR_RENDER) ? oudNaturalStage(oc, out0) : out0;
  const dest = dry ? out : ringStage(oc, out);
  // Most comparisons use recorded strings exclusively. The synthetic bass
  // path has its own room, filters and compressor. Build it only if audible.
  const oud = use.some(o => o.synth) ? oudInto(oc, dest, !(EAR_RENDER && EAR_OLD_JOINS)) : null;
  const sources = [];
  const release = () => {
    if (!dest.releaseComparison) return;
    dest.releaseComparison();
    for (const src of sources) {
      src.disconnect();
      try { src.buffer = null; } catch { /* already detached */ }
    }
    sources.length = 0;
  };
  try {
    for (const o of use) {
      if (o.synth) oud(o.n.midi - (EAR_RENDER ? refShift() : 0), 0.1 + o.t - at, LOW_RING, o.n.gain ?? 0.9);
      else {
        const src = voice(oc, dest, o, 0.1 + o.t - at);
        if (dest.releaseComparison) sources.push(src);
      }
    }
    return oc.startRendering().then(b => {
      if (win) b.clipShift = sh;
      return b;
    }).finally(release);
  } catch (err) {
    release();
    throw err;
  }
  } finally { bank = main; }   // every voice has copied its take by now (voice() is synchronous)
}
// the player's switches and knobs, for the upload's log (js/my-songs.js)
export const SWITCHES = { QUICK, QUICK_GAIN, QUICK_SKIP, QUICK_IN, DIP, DIP_T, UNDER_T, MOVE_DRY, EARLY_DRY, PAIR_AGAIN, HIT_T, MOVE_T, EARLY, ALT_GAP, DIP_TO, DIP_IN, LOW_RING, CUT_T, TREM_PLAY, SOUND_C2, TREM_SMOOTH, TREM_DAMP, TREM_RING_SOFT, DAMP_DB, DAMP_T, FLOW_LEVEL, OCT_DOUBLE, BASS_TWIN_PLAY, FINGER_LIFT, LIFT_DB, LIFT_T, TREM_SOFT, SOFT_SKIP, TREM_WRIST, WRIST_SHIFT, WRIST_PASS, WRIST_IN, TREM_ONSET, TREM_JOIN, OUD_NATURAL, MIX_TONE };
