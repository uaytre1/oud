// The owner's own oud plucks in the browser (owner, 2026-11-29: "my plucks the library that codex built is fine to upload
// to the website live"). Bank: Codex's balanced, graded plucks from Record my oud (media/plucks/plucks-s1..s4.wav + plucks.json, one file per string,
// 75 plucks on strings 1-4, made by tools/lab/oud/balance_plucks.py; checked: no voice, only isolated takes).
// A port of tools/lab/oud/render_import.py:
//  - each note: the bank pluck nearest in pitch (same string first, within 2.5 half steps), the takes of one position
//    used in turn, played at the note's exact pitch (playbackRate);
//  - the owner's ringing rule (docs/memory/songs-and-audio/oud-sound.md): a note rings with its own natural tail until
//    the SAME string is plucked again, then it stops in 15 ms; other strings keep ringing;
//  - notes more than 2 half steps under the bank (low فا, low صول) use the computer oud (js/audio.js).
// Used for every song played note by note (made songs and any version without a My oud recording).
import { audioCtx, playNote, renderOffline } from './audio.js';

const GAIN = 2.0;           // same loudness (RMS) as the computer oud on a made song, measured 2026-11-29
let bank = null, loading = null;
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

// which pluck plays each note, and when its string is plucked again (render_import.py)
function plan(notes, speed, base) {
  const cnt = new Map(), next = new Map(), out = new Array(notes.length);
  for (let i = notes.length - 1; i >= 0; i--) {
    const n = notes[i], t = (n.t - base) / speed;
    out[i] = { n, t, choke: next.get(n.string) ?? null }; next.set(n.string, t);
  }
  for (const o of out) {
    const m = o.n.midi;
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
  const src = ctx.createBufferSource(), g = ctx.createGain();
  src.buffer = b; src.playbackRate.value = o.rate; g.gain.value = GAIN * (o.n.gain ?? 0.9) / 0.9;
  src.connect(g).connect(dest); src.start(when);
  if (o.choke != null) { const c = when + (o.choke - o.t); g.gain.setValueAtTime(g.gain.value, c); g.gain.linearRampToValueAtTime(0, c + 0.015); src.stop(c + 0.02); }
  return src;
}
// play notes ({t, dur, midi, string}) from the time t0 of the audio clock; base = the time of the first note
export function playPlucks(notes, t0, base, speed = 1) {
  const ac = audioCtx(), dest = ac.destination;
  for (const o of plan(notes, speed, base)) {
    if (o.synth) { playNote(o.n.midi, t0 + o.t, o.n.dur / speed); continue; }
    const s = voice(ac, dest, o, t0 + o.t); active.add(s); s.onended = () => active.delete(s);
  }
}
export function stopPlucks() { for (const s of active) { try { s.stop(); } catch (_) {} } active.clear(); }
// the same as an offline render (tests: tools/render_versions.js PLUCKS=on), like renderOffline (first note at 0.1 s)
export async function renderPlucks(notes, speed = 1) {
  await loadPlucks();
  const sr = audioCtx().sampleRate, base = notes[0].t, P = plan(notes, speed, base);
  const len = (notes[notes.length - 1].t - base) / speed + 4;
  const oc = new OfflineAudioContext(1, Math.ceil(len * sr), sr);
  for (const o of P) if (!o.synth) voice(oc, oc.destination, o, 0.1 + o.t);
  const out = await oc.startRendering(), syn = notes.filter((_, i) => P[i].synth);
  if (syn.length) {
    const s = await renderOffline(syn, speed), d = out.getChannelData(0), a = Math.round(((syn[0].t - base) / speed) * sr), x = s.getChannelData(0);
    for (let i = 0; i < x.length && a + i < d.length; i++) d[a + i] += x[i];
  }
  return out;
}
