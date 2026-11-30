// The owner's own oud plucks in the browser (owner, 2026-11-29: "my plucks the library that codex built is fine to upload
// to the website live"). Bank: the strict bank of 2026-11-30 (owner on the A/B: "the stricter plucks sound better"):
// 62 levelled plucks on strings 1-4 kept by tools/lab/oud/audit_plucks.py, one file per string (media/plucks/plucks-s1..s4.wav
// + plucks.json, split by tools/lab/oud/web_bank.py; checked: no voice, only isolated takes).
// A port of tools/lab/oud/render_import2.py, the smooth joins (owner, 2026-11-30: "the cuts sound kind of rough ... I want
// it to sound like actually someone playing"; on the samples, smooth joins sound like someone playing):
//  - each note: the bank pluck nearest in pitch (same string first, within 2.5 half steps), the takes of one position
//    used in turn, played at the note's exact pitch (playbackRate);
//  - the owner's ringing rule (docs/memory/songs-and-audio/oud-sound.md): a note rings with its own natural tail until
//    the SAME string is plucked again; other strings keep ringing to their natural end;
//  - the same note picked again is not cut: the old sound dips to 35% in 15 ms (the risha touching the string) and fades
//    out under the new pick in 250 ms (measured on his own fast picks, oud-sound.md F1/F2);
//  - another note on the same string: the old sound fades out in 30 ms from 5 ms before the new pick (the finger moved);
//  - a pick under 0.12 s after the last pick on its string starts 10 ms into the sample at 85% (no machine gun);
//  - every fade is a smooth curve (raised cosine), never a hard stop;
//  - notes more than 2 half steps under the bank (low فا, low صول) use the computer oud (js/audio.js oudInto), through
//    the same output stage, so the whole sound stays under 0.98.
// Not ported on purpose: render_import2.py --dyn (each note at the player's own level); the owner heard it as muted.
// Used for every song played note by note (made songs and any version without a My oud recording).
import { audioCtx, oudInto } from './audio.js';

// 2.0 matched the computer oud's loudness (RMS) on a made song (2026-11-29), but loud made songs then peaked at 1.8:
// hard clipping on the phone (2026-11-30). 1.5, with the soft limit below for the few peaks still over.
const GAIN = 1.5;
let bank = null, loading = null;

// One output stage per audio context: every pluck voice is summed into it, so a loud chord or a ringing pile-up is
// rounded off softly instead of clipping. Halved, then a curve built for inputs -2..+2 (the WaveShaper reads -1..1):
// the same as the input up to 0.7, then bending smoothly so nothing ever leaves above 0.98. The computer oud
// low notes join it too (oudInto).
const soft = (x) => Math.abs(x) <= 0.7 ? x : Math.sign(x) * (0.7 + 0.28 * Math.tanh((Math.abs(x) - 0.7) / 0.28));
let liveOut = null, liveOud = null;      // the live context's stage, and the computer oud going into it
function outStage(ctx) {
  const half = ctx.createGain(), shape = ctx.createWaveShaper(), n = 4097;
  half.gain.value = 0.5;
  shape.curve = Float32Array.from({ length: n }, (_, i) => soft(-2 + (4 * i) / (n - 1)));
  shape.oversample = '4x';              // the bend makes overtones; oversampling keeps them from folding back as noise
  half.connect(shape).connect(ctx.destination);
  return half;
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
      bank = { S, sr: buf.sampleRate, min: Math.min(...S.map((s) => s.pitch)), bufs: new Map() };
    } catch (_) { bank = null; }
    loading = null; return bank;
  })();
  return loading;
}
export const plucksReady = () => !!bank;

// the joins (render_import2.py): times in seconds as heard
const QUICK = 0.12, QUICK_GAIN = 0.85, QUICK_SKIP = 0.010, QUICK_IN = 48 / 24000;   // a quick re-pick, its 48-sample fade-in
const DIP = 0.35, DIP_T = 0.015, UNDER_T = 0.25;                                    // the same note again
const MOVE_T = 0.030, MOVE_EARLY = 0.005;                                          // another note on the string
const fall = (x) => 0.5 + 0.5 * Math.cos(Math.PI * Math.min(1, x));                // 1 -> 0 as x goes 0 -> 1, smooth
const repick = (u) => u < DIP_T ? 1 - (1 - DIP) * (1 - fall(u / DIP_T)) : DIP * fall((u - DIP_T) / UNDER_T);
const moved = (u) => fall(u / MOVE_T);
// a fade as one gain curve, a point every 0.5 ms (Web Audio joins the points with straight lines: within 0.1% of the curve)
function curve(f, dur, g) { const n = Math.round(dur / 0.0005) + 1; return Float32Array.from({ length: n }, (_, i) => g * f((i / (n - 1)) * dur)); }

// which pluck plays each note, and when and with what its string is plucked next and was plucked last
function plan(notes, speed, base) {
  const cnt = new Map(), next = new Map(), last = new Map(), out = new Array(notes.length);
  for (let i = notes.length - 1; i >= 0; i--) {
    const n = notes[i], t = (n.t - base) / speed, nx = next.get(n.string);
    out[i] = { n, t, choke: nx ? nx.t : null, same: !!nx && Math.abs(nx.midi - n.midi) < 0.3 }; next.set(n.string, { t, midi: n.midi });
  }
  for (const o of out) {
    const m = o.n.midi, lt = last.get(o.n.string);
    o.quick = lt != null && o.t - lt < QUICK; last.set(o.n.string, o.t);
    if (m < bank.min - 2) { o.synth = true; continue; }
    let best = null, bk = null;
    for (const s of bank.S) {
      const k = [Math.abs(s.pitch - m) > 2.5 ? 1 : 0, s.course !== o.n.string ? 1 : 0, Math.abs(s.pitch - m)];
      if (!bk || k[0] < bk[0] || (k[0] === bk[0] && (k[1] < bk[1] || (k[1] === bk[1] && k[2] < bk[2])))) { bk = k; best = s; }
    }
    const key = best.pitch + ':' + best.course, pool = bank.S.filter((s) => s.pitch === best.pitch && s.course === best.course), c = cnt.get(key) || 0;
    cnt.set(key, c + 1); o.s = pool[c % pool.length]; o.rate = 2 ** ((m - o.s.pitch) / 12);
  }
  return out;
}
function voice(ctx, dest, o, when) {
  let b = bank.bufs.get(o.s) && ctx === audioCtx() ? bank.bufs.get(o.s) : null;
  if (!b) { b = ctx.createBuffer(1, o.s.data.length, bank.sr); b.copyToChannel(o.s.data, 0); if (ctx === audioCtx()) bank.bufs.set(o.s, b); }
  const src = ctx.createBufferSource(), g = ctx.createGain(), G = GAIN * (o.n.gain ?? 0.9) / 0.9 * (o.quick ? QUICK_GAIN : 1);
  src.buffer = b; src.playbackRate.value = o.rate; src.connect(g).connect(dest);
  let free = when;                      // a fade may not start before the fade-in has ended (Web Audio events cannot overlap)
  if (o.quick) {                        // 10 ms as heard = 10 ms x the playback rate into the sample
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(G, when + QUICK_IN); free = when + QUICK_IN;
    src.start(when, QUICK_SKIP * o.rate);
  } else { g.gain.value = G; src.start(when); }
  if (o.choke != null) {
    const c = when + (o.choke - o.t), [f, dur, at] = o.same ? [repick, DIP_T + UNDER_T, c] : [moved, MOVE_T, c - MOVE_EARLY];
    const start = Math.max(at, free);
    g.gain.setValueCurveAtTime(curve(f, dur, G), start, dur);
    g.gain.setValueAtTime(0, start + dur);   // held at silence until the stop: older iPhone Safari let the gain jump back when a curve ended (a click)
    src.stop(start + dur + 0.005);
  }
  return src;
}
// play notes ({t, dur, midi, string}) from the time t0 of the audio clock; base = the time of the first note
export function playPlucks(notes, t0, base, speed = 1) {
  const ac = audioCtx();
  if (!liveOut || liveOut.context !== ac) { liveOut = outStage(ac); liveOud = oudInto(ac, liveOut); }
  for (const o of plan(notes, speed, base)) {
    const s = o.synth ? liveOud(o.n.midi, t0 + o.t, o.n.dur / speed, o.n.gain ?? 0.9) : voice(ac, liveOut, o, t0 + o.t);
    active.add(s); s.onended = () => active.delete(s);
  }
}
export function stopPlucks() { for (const s of active) { try { s.stop(); } catch (_) {} } active.clear(); }
// the same as an offline render (tests: tools/render_versions.js PLUCKS=on), like renderOffline (first note at 0.1 s);
// dry: true leaves out the output stage (tools/lab/oud/plucks_match.cjs compares the joins sample by sample)
export async function renderPlucks(notes, speed = 1, { dry = false } = {}) {
  await loadPlucks();
  const sr = audioCtx().sampleRate, base = notes[0].t, P = plan(notes, speed, base);
  const len = (notes[notes.length - 1].t - base) / speed + 4;
  const oc = new OfflineAudioContext(1, Math.ceil(len * sr), sr);
  const dest = dry ? oc.destination : outStage(oc), oud = oudInto(oc, dest);   // low notes: the computer oud, same stage
  for (const o of P) {
    if (o.synth) oud(o.n.midi, 0.1 + o.t, o.n.dur / speed, o.n.gain ?? 0.9);
    else voice(oc, dest, o, 0.1 + o.t);
  }
  return oc.startRendering();
}
