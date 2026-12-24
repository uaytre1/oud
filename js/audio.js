// Microphone, note tracking and the oud sound.
// REF_PITCH (2026-12-11; Abu Rami tunes with Pano Tuner set to A = 415-420 Hz, many Gulf players tune lower than 440):
// the oud's reference pitch. Every pitch the app hears (lessons, tuner) and plays (Hear it, the oud sound) is measured
// against it, so an oud tuned lower as a whole is heard in tune, and Hear it sounds at his oud's pitch.
import { analyzeFrame, frameSize } from './tuner.js';   // LOW_READ: the tuner's own analysis for strings under the worklet's floor
let REF = 440;
export const refHz = () => REF;
export const refShift = () => 12 * Math.log2(REF / 440);            // semitones from 440
export function setRefHz(hz) { REF = +hz >= 380 && +hz <= 460 ? +hz : 440; }
const hzToMidi = (f) => 69 + 12 * Math.log2(f / REF);
const midiToHz = (m) => REF * Math.pow(2, (m - 69) / 12);
export { hzToMidi, midiToHz };

let ctx = null;
// CTX_IDLE (review T7, 2026-12-13): making the context blocks the page (327 ms at 4x CPU in Chromium, most of it here), so
// the boot (js/app.js) makes it at idle after Today shows, with audioCtx({ idle: true }): no gesture is needed to create
// one, and one made that way is left suspended (no sound, no audio session) until a tap's resume() starts it, as every
// start path already does.
export function audioCtx(opt) {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    if (opt && opt.idle && ctx.state === 'running') ctx.suspend().catch(() => {});
  }
  return ctx;
}

// ---------------------------------------------------------------- listening
const CLICK_MIN = 10;
const NOISY_ROOM = true, NOISY_LVL = 15, NOISY_RISE = 3;   // see the weak gate in Listener._finishPending   // dB the treble must jump at a pick for it to count as a new note
// A real pick makes the level jump; false onsets (pitch flutter, a finger moving, the string swelling) do not.
// Measured on the owner's own clips, 2026-11-25: see docs/memory/songs-and-audio/detection.md.
const LEVEL_MIN = 5, LEVEL_MIN_MID = 4, LEVEL_MIN_FAST = 3, CLICK_STRONG = 13;
// LIVE_STEADY (2026-12-05, wish B8, the owner: "my sound, or even hitting in the table or in the oud make it sound"): a plucked
// string holds its pitch or jumps a whole note; a voice slides, and a knock dies at once. THE GLIDE: of the steady readings from
// 0.3 s before the pick to the end of its window, the share of frame-to-frame steps of 8-80 cents; 0.55 or more is a voice.
// A KNOCK: the level falls more than 15 dB from the first third to the last third of a full 30-170 ms window. Either one hands
// the note over as WEAK (a lesson takes it only when it is the note asked). Measured with tools/lab/proof/live_truth.py +
// live_count.cjs (the Mac's voices, made knocks, his bank plucks), his four Slowly takes and his upload take (live_feat2.py):
// talk notes 205 of 230 caught; his upload's chart notes 1 of 165, his accepted plucks 0 of 23, bank plucks 0 of 85 lost.
const LIVE_STEADY = true, STEADY_GLIDE = 0.55, STEADY_FALL = -15;
// true when the sound at a pick is a voice or a knock, not a plucked string (see LIVE_STEADY); frames = the Listener's
// THE GLIDE from t0 to t1: of the confident readings, the share of frame-to-frame steps of 8-80 cents (null under 3 steps)
function glide(t0, t1, frames) {
  const G = frames.filter((x) => x.t >= t0 && x.t <= t1 && x.f0 > 0 && x.conf > 0.55);
  let n = 0, g = 0;
  for (let k = 1; k < G.length; k++) {
    if (G[k].t - G[k - 1].t >= 0.03) continue;
    const d = Math.abs(1200 * Math.log2(G[k].f0 / G[k - 1].f0)); n++; if (d >= 8 && d <= 80) g++;
  }
  return n >= 3 ? g / n : null;
}
// LEGATO_GLIDE (2026-12-05, LIVE_STEADY form 3): a slide note (a new pitch with no pick, _legato) is not made when the same
// glide from 0.3 s before it is 0.55 or more: a voice glides; on his recordings no slide note at a chart note glides so much
// (his takes, his upload, Player 1: 0.19-0.57, none at a chart note), while 7 of the 14 talk notes .92 still made were slides.
const LEGATO_GLIDE = true;
// KNOCK_CLICK (2026-12-05, wish B8, LIVE_STEADY's next form: "hitting in the table or in the oud make it sound"): a knock on
// the table or the oud's body is all attack: a click rise of KNOCK_RISE dB or more AND a level jump of KNOCK_LVL..60 dB
// (an open string only answers 20+ dB under it). Made knocks (live_truth.py seed 5): 7 of the 15 notes live still made;
// of about 600 real notes (both players, his upload take, his Slowly takes, his plucks) only two first notes after silence.
// Such a pick is handed over as WEAK: a lesson still takes it when it is the note asked.
const KNOCK_CLICK = true, KNOCK_RISE = 50, KNOCK_LVL = 21;
// KNOCK_LEGATO (2026-12-05, KNOCK_CLICK's next form): after a knock the open strings answering come up as a new pitch with no
// pick, and the slide path (_legato) wrote them (5 of the 6 knock notes KNOCK_CLICK left, 4-13 s after the last real pick).
// A slide needs a string sounding from a real pick: every real slide note measured came 0.17-0.76 s after one. So a slide
// note is made only within LEGATO_PICK s after the last picked note.
const KNOCK_LEGATO = true, LEGATO_PICK = 1.5;
// WEAK_PLUCKED (2026-12-12, listening critic round 2, fix 1: with no oud played, 20 knocks ticked 5 of 8 Slowly notes and
// talking at his level 6-7 of 8, because every flagged sound still reached the lesson as a WEAK note). Every weak note now
// says why it is weak (`why`: level, knock, voice, soft) and whether it is a plucked string (`plucked`): never a knock; a voice
// only when its pitch HOLDS (HOLD_MIN of the readings 30-300 ms after the onset within HOLD_CENTS of their median; a voice
// glides, a string holds); never at the pitch (any octave) of a non-pick sound heard ECHO_FROM-ECHO_TO s before it with no
// pick between (the open strings answering a knock). A sound flagged because it dies at once (LIVE_STEADY's fall: a knock) is
// never a plucked string either. The lesson counts only weak notes that are plucked.
const WEAK_PLUCKED = true, HOLD_MIN = 0.8, HOLD_CENTS = 40, HOLD_TO = 0.3, ECHO_FROM = 0.05, ECHO_TO = 1.5;
function holdShare(t, frames) {
  const R = frames.filter((x) => x.t >= t + 0.03 && x.t <= t + HOLD_TO && x.f0 > 0 && x.conf > 0.55).map((x) => hzToMidi(x.f0));
  if (R.length < 3) return 0;
  const m = median(R);
  return R.filter((x) => Math.abs(x - m) * 100 <= HOLD_CENTS).length / R.length;
}
// LOW_READ (2026-12-12, listening critic round 2, fix 3, the owner's go through the lead: the worklet hears nothing under
// 70 Hz, so a low دو string (C2, 65 Hz) was never heard in a lesson). A pick with no pitch readings at all is read once more
// from an AnalyserNode with the tuner's own analysis (js/tuner.js analyzeFrame, from 55 Hz), and kept only when that reading
// is under the worklet's floor (LOW_READ_MAX Hz): every pick the worklet can read is decided exactly as before.
const LOW_READ = true, LOW_READ_MIN = 55, LOW_READ_MAX = 71, LOW_READ_D = 0.35;
function unsteady(t, frames) {
  const W0 = 0.03, W1 = 0.17, gl = glide(t - 0.3, t + W1, frames);
  if (gl != null && gl >= STEADY_GLIDE) return 'voice';   // WEAK_PLUCKED: a glide is a voice…
  const F = frames.filter((x) => x.t >= t + W0 && x.t <= t + W1);
  if (!F.length || F[F.length - 1].t < t + W1 - 0.02) return false;   // the window is not full (a pick came soon after)
  const mean = (a) => a.reduce((u, v) => u + v, 0) / a.length;
  const d0 = F.filter((x) => x.t <= t + W0 + (W1 - W0) / 3).map((x) => x.db), d1 = F.filter((x) => x.t >= t + W1 - (W1 - W0) / 3).map((x) => x.db);
  return d0.length && d1.length && mean(d1) - mean(d0) < STEADY_FALL ? 'fall' : false;   // …a sound that dies at once is a knock
}

// MIC_WHY (bugs B10 2026-12-11, review T4 2026-12-13): why the microphone did not start, in the same words on every
// screen (lesson, tuner, By ear, Record my oud). Before, the tuner said "blocked" for every failure, so during a phone
// call (NotReadableError) or with no mic it sent him to settings that were already right.
// micKind: https (page not secure) / blocked / busy (a call or another app) / none (no mic) / other.
export function micKind(e) {
  if (typeof window !== 'undefined' && window.isSecureContext === false) return 'https';
  const n = e && e.name;
  return n === 'NotAllowedError' || n === 'SecurityError' ? 'blocked'
    : n === 'NotReadableError' || n === 'AbortError' ? 'busy'
      : n === 'NotFoundError' || n === 'OverconstrainedError' ? 'none' : 'other';
}
// the whole sentence; btn = the button that tries again ("Start")
export function micWhy(e, btn = 'Start') {
  return {
    https: 'The microphone needs the https:// address of this site.',
    blocked: `The mic is off for this site. Tap aA → Website Settings → Microphone → Allow, then ${btn}.`,
    busy: `The microphone is busy (a call or another app). Close it, then tap ${btn}.`,
    none: `No microphone found. Connect one, then tap ${btn}.`,
    other: `The microphone could not start${e && e.message ? ` (${String(e.message).slice(0, 80)})` : ''}. Tap ${btn} to try again.`,
  }[micKind(e)];
}
// the same in three short lines for a screen with one-line rows (the tuner): a title, what to do, and a second hint
export function micHelp(e) {
  const kind = micKind(e);
  const [title, fix, hint] = {
    https: ['Needs the https site', 'Open the https:// address of this site', ''],
    blocked: ['Microphone blocked', 'Safari: aA › Website Settings › Microphone › Allow', 'Home Screen app: iPhone Settings › Safari › Microphone'],
    busy: ['Microphone busy', 'A call or another app is using it', 'Close it, then try again'],
    none: ['No microphone found', 'Connect a microphone, then try again', ''],
    other: ['Microphone did not start', e && e.message ? String(e.message).slice(0, 60) : 'Try again', ''],
  }[kind];
  return { kind, title, fix, hint, why: micWhy(e) };
}

// Optional live practice guard. The analyser supplies only a short high-frequency
// fingerprint. The listener keeps at most one in RAM and never logs raw samples.
// All calls use the existing onset window. Late deliveries skip waveform checks.
function liveAttack(x, sr, at) {
  const N = Math.round(.070 * sr), j = at - Math.round(.018 * sr);
  if (j < 3 || j + N > x.length) return null;
  const wave = new Float32Array(N), L = Math.round(.013 * sr);
  let energy = 0, high = 0, start = 0, past = 0;
  for (let i = 0; i < N; i++) {
    const k = j + i, v = x[k] - 2 * x[k - 1] + x[k - 2];
    wave[i] = v;
    energy += v * v;
    if (i >= L) energy -= wave[i - L] ** 2;
    if (i === L - 1) past = energy;
    if (i >= L && energy > high) { high = energy; start = i - L + 1; }
  }
  // A real pick usually has an isolated treble edge and a prompt body.
  // Protect that even when there is vibrato or a moving voice in the room.
  let edge = 0, tail = 0, front = 0, body = 0;
  const on = at - j;
  for (let i = 0; i < Math.round(.020 * sr); i++) {
    const a = on + i, b = a + Math.round(.031 * sr);
    edge += wave[a] ** 2; tail += wave[b] ** 2;
    front += x[j + a] ** 2; body += x[j + b] ** 2;
  }
  const picked = edge > 1.6 * tail && front > .25 * body;
  return { wave, sr, high, past, start, L, picked, front, body };
}

// A repeated pitch alone is no evidence of a delayed copy. Match the previous
// pick's sharpest 13 ms plus context to a much quieter copy, within ±18 ms of
// the new onset. Search on a sparse grid, confirm with all samples.
function liveEcho(a, b) {
  if (a.sr > 48000 || a.sr !== b.sr || a.high < 1e-12 || a.high < 4 * a.past || b.high < 1e-12 || b.high > .40 * a.high) return false;
  const L = a.L, d = Math.round(.018 * a.sr), x = a.wave, y = b.wave;
  const pad = Math.round(.006 * a.sr);
  const lo = Math.max(0, a.start - pad), hi = Math.min(x.length, a.start + L + pad);
  // Compare against a mildly darkened template. If the unfiltered attack
  // matches as well, the second sound may be a deliberate quiet replay.
  const dark = new Float32Array(x.length);
  const alpha = 1 - Math.exp(-2 * Math.PI * 5200 / a.sr);
  for (let i = 1; i < dark.length; i++) dark[i] = dark[i - 1] + alpha * (x[i] - dark[i - 1]);
  const correlation = (template, lag, hop, testLevel = false) => {
    let sum = 0, r0 = 0, r1 = 0, original = 0;
    const r = Math.max(lo, -lag), end = Math.min(hi, y.length - lag);
    for (let i = r; i < end; i += hop) {
      const v = template[i], w = y[i + lag]; sum += v * w; r0 += v * v; r1 += w * w;
      if (testLevel) original += x[i] * x[i];
    }
    if (testLevel && (r1 > .25 * original || r1 < .001 * original)) return 0;
    return sum / Math.sqrt(Math.max(1e-20, r0 * r1));
  };
  const first = Math.max(-d, -a.start), last = Math.min(d, y.length - a.start - L);
  let best = 0, shift = 0;
  for (let lag = first; lag <= last; lag++) {
    const score = correlation(dark, lag, 4);
    if (score > best) { best = score; shift = lag; }
  }
  if (best < .60) return false;
  const filtered = correlation(dark, shift, 1, true);
  if (filtered < .68) return false;
  const plain = Math.max(...[-1, 0, 1].map(d => correlation(x, shift + d, 1)));
  return filtered > plain + .012;
}

// A pluck can jump by a whole interval as another string rings. Distinguish
// that from repeated, continuous small pitch changes in speech. A newly
// stable pitch protects the player entering through an ongoing voice.
function liveMovement(t, frames, attack) {
  let low = Infinity, high = 0;
  let previous = null, steps = 0, moving = 0, still = 0, recent = 0, settled = 0;
  for (const f of frames) {
    if (f.t < t - .65 || f.t > t + .17 || !(f.f0 > 0 && f.conf > .55)) continue;
    if (previous && f.t - previous.t < .03) {
      const d = Math.abs(1200 * Math.log2(f.f0 / previous.f0));
      steps++;
      if (d >= 8 && d <= 80) moving++;
      if (d < 6) still++;
      if (previous.t >= t + .02) {
        recent++; if (d < 6) settled++;
        low = Math.min(low, f.f0); high = Math.max(high, f.f0);
      }
    }
    previous = f;
  }
  if (!attack || recent < 3 || settled >= .60 * recent) return false;
  const continuous = recent >= 8 && high / low < 2 ** (1.5 / 12);
  if (continuous && (attack.picked || attack.front > .5 * attack.body)) return false;
  return steps >= 20 && moving >= .45 * steps && still <= .35 * steps;
}

// A hollow tap can excite a stable low resonance. Detect a front-loaded,
// nearly monotone collapse over a full window, even if the late pitch holds.
function liveImpact(t, frames) {
  let peak = -Infinity, previous = null, rises = 0, endSum = 0, n = 0, last = -Infinity;
  for (const f of frames) {
    const age = f.t - t;
    if (age < -.008 || age > .17) continue;
    if (age <= .04) peak = Math.max(peak, f.db);
    if (age >= .04 && previous != null && f.db > previous + .8) rises++;
    previous = f.db;
    if (age >= .115) { endSum += f.db; n++; last = age; }
  }
  return last >= .15 && n >= 3 && rises <= 1 && peak - endSum / n >= 15;
}

// A sustained tone whose confidence disintegrates without a fresh attack
// can retrigger as a finger lifts. Never apply this to a fast repeat.
function liveRelease(t, midi, frames) {
  let before = 0, after = 0, fresh = 0;
  for (const f of frames) {
    const dt = f.t - t;
    if (dt >= -.12 && dt < 0 && f.conf > .8 && f.f0 > 0 && Math.abs(hzToMidi(f.f0) - midi) < .4) before++;
    if (dt >= .03 && dt <= .17) { after++; if (f.conf > .8 && f.f0 > 0) fresh++; }
  }
  return before >= 5 && after >= 5 && fresh === 0;
}
// For ongoing ringing, ask whether the same harmonic pattern continues
// across the putative pick, with no fresh energy. Use only recent mic data.
function liveContinuation(x, sr, at, hz) {
  const N = Math.round(.046 * sr), offset = Math.round(.008 * sr);
  if (at - N - offset < 0 || at + N + offset > x.length) return null;
  let before = 0, after = 0, cross = 0, total = 0, tail = 0;
  const w = 2 * Math.PI / N, ca = Math.cos(w), sa = Math.sin(w);
  for (let h = 1; h <= 4; h++) {
    const omega = h * 2 * Math.PI * hz / sr;
    const c = Math.cos(omega), s = Math.sin(omega);
    let a = 0, b = 0, p = 0, q = 0;
    let u = 1, v = 0, z = 1, l = 0;
    for (let j = 0; j < N; j++) {
      const d = x[at - N - offset + j], e = x[at + offset + j], k = 1 - z;
      a += d * k * u; b += d * k * v; p += e * k * u; q += e * k * v;
      if (h === 1) { total += d * d * k; tail += e * e * k; }
      const next = u * c - v * s; v = u * s + v * c; u = next;
      const r = z * ca - l * sa; l = z * sa + l * ca; z = r;
    }
    const diff = omega * (N + offset * 2);
    before += a * a + b * b; after += p * p + q * q;
    cross += (a * p + b * q) * Math.cos(diff) + (b * p - a * q) * Math.sin(diff);
  }
  if (!(before > 0 && after > 0 && total > 0 && tail > 0)) return null;
  return { similarity: cross / Math.sqrt(before * after), power: after / before,
    focus: 2 * before / (N * total), focus2: 2 * after / (N * tail) };
}

export class Listener {
  constructor() {
    this.guardEnabled = false;   // opt in before start(), independent of upload analysis
    this.guardSpeech = false;    // experimental, requires guardEnabled
    this.frames = [];            // recent pitch frames {t,f0,conf,db}
    this.onFrame = null;         // (frame) => void
    this.onNote = null;          // (note) => void   note = {t, midi, conf, legato}
    this.pending = null;         // note being collected after a pick
    this.lastNote = null;
    this.running = false;
    this.log = { onsets: [], frames: [] };   // kept small; read by the test harness
  }

  // Resolves true when listening, false when stop() was called while the mic was still starting
  // (e.g. the player left the screen during the permission prompt). Two quick starts share one stream.
  // (Mic lifecycle from Codex's review, 2026-11-22.)
  async start() {
    if (this.running && this.stream?.getAudioTracks().some(track => track.readyState === 'live')) {
      const ac = audioCtx();
      if (ac.state !== 'running' && !document.hidden) ac.resume().catch(() => {});
      this._wear();
      return true;
    }
    if (this.running) this.stop();
    if (this.starting) return this.starting;
    const generation = this.generation || 0;
    const task = (async () => {
      const ac = audioCtx();
      if (ac.state !== 'running') await ac.resume();
      if (!ac.audioWorklet || !navigator.mediaDevices?.getUserMedia)
        throw new Error('Microphone audio processing is unavailable. Open the https:// site in an updated Safari or Chrome.');
      await ac.audioWorklet.addModule(new URL('./detector-worklet.js', import.meta.url));
      if (generation !== (this.generation || 0)) return false;
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 },
      });
      if (generation !== (this.generation || 0)) { stream.getTracks().forEach((t) => t.stop()); return false; }
      this.stream = stream;
      try {
        this.src = ac.createMediaStreamSource(stream);
        this.node = new AudioWorkletNode(ac, 'oud-detector');
        this.sink = ac.createGain(); this.sink.gain.value = 0;   // keep the graph pulling, silently
        this.src.connect(this.node); this.node.connect(this.sink); this.sink.connect(ac.destination);
        if (LOW_READ) {   // LOW_READ: the tuner's filters and analysis on the same mic (see LOW_READ above)
          const mk = (type, f) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = 0; return b; };
          this.lowNodes = [mk('highpass', 45), mk('lowpass', 1000), mk('lowpass', 1000), ac.createAnalyser()];
          const an = this.lowNodes[3]; let size = 2048; while (size < frameSize(ac.sampleRate)) size *= 2;
          an.fftSize = Math.min(32768, size); an.smoothingTimeConstant = 0; this.lowBuf = new Float32Array(an.fftSize);
          this.src.connect(this.lowNodes[0]).connect(this.lowNodes[1]).connect(this.lowNodes[2]).connect(an).connect(this.sink);
        }
        this.lastAttack = null;
        if (this.guardEnabled && ac.createAnalyser) {
          try {
            const tap = ac.createAnalyser();
            tap.fftSize = Math.min(32768, 2 ** Math.ceil(Math.log2(ac.sampleRate * .30)));
            this.attackBuf = new Float32Array(tap.fftSize);
            this.attackNode = tap;
            this.src.connect(tap).connect(this.sink);
          } catch (_) {
            // This optional analyser must not prevent normal mic use.
            this.attackNode?.disconnect(); this.attackNode = null; this.attackBuf = null;
          }
        }
        this._wear();
        // every session starts clean: nothing "still ringing" from the last one
        this.frames = []; this.pending = null; this.lastNote = null; this.lastPickT = null; this.nonPick = []; this.holdWait = []; this.knockT = null;
        this.legRun = 0; this.legSum = 0; this.log = { onsets: [], frames: [] };
        this.node.port.onmessage = (e) => this._msg(e.data);
        this.running = true;
        const tracks = stream.getAudioTracks();
        const lost = () => {
          if (this.stream !== stream) return;
          this.stop();
          this.onLost?.();
        };
        const watchInterruption = () => {
          clearTimeout(this.interruptionTimer);
          if (tracks.every(track => track.muted) || ac.state !== 'running') {
            if (ac.state !== 'running' && !document.hidden) ac.resume().catch(() => {});
            this.interruptionTimer = setTimeout(() => {
              if (tracks.every(track => track.muted) || ac.state !== 'running') lost();
            }, 2500);
          }
        };
        for (const track of tracks) {
          track.addEventListener('ended', lost, { once: true });
          track.addEventListener('mute', watchInterruption);
          track.addEventListener('unmute', watchInterruption);
        }
        this.node.onprocessorerror = lost;
        ac.addEventListener('statechange', watchInterruption);
        watchInterruption();
        this.clearInterruptionWatch = () => {
          clearTimeout(this.interruptionTimer);
          ac.removeEventListener('statechange', watchInterruption);
          for (const track of tracks) {
            track.removeEventListener('ended', lost);
            track.removeEventListener('mute', watchInterruption);
            track.removeEventListener('unmute', watchInterruption);
          }
        };
        return true;
      } catch (e) { this.stop(); throw e; }
    })();
    this.starting = task;
    try { return await task; } finally { if (this.starting === task) this.starting = null; }
  }

  stop() {
    this.generation = (this.generation || 0) + 1;
    this.clearInterruptionWatch?.(); this.clearInterruptionWatch = null;
    this.starting = null; this.running = false;
    if (this.stream) this.stream.getTracks().forEach((t) => t.stop());
    if (this.node) { this.node.onprocessorerror = null; this.node.port.onmessage = null; this.node.port.close(); }
    for (const node of [this.src, this.node, this.sink, this.attackNode, this.earTap, ...(this.lowNodes || [])]) if (node) node.disconnect();
    this.earTap = null; this.earBuf = null; this.earHold = null; this.earSaid = null;
    this.attackBuf = null; this.attackNode = null; this.lastAttack = null;
    this.lowNodes = null; this.nonPick = []; this.holdWait = [];
    this.stream = null; this.node = null; this.src = null; this.sink = null;
    this.pending = null; this.lastNote = null; this.lastPickT = null; this.frames = [];
    this.legRun = 0; this.legSum = 0;
  }

  setSensitivity(s) { this.node && this.node.port.postMessage({ sensitivity: s }); }

  now() { return audioCtx().currentTime; }

  _msg(m) {
    if (!this.running) return;
    if (m.type === 'frame') {
      if (this.lastAttack && m.t - this.lastAttack.t > .8) this.lastAttack = null;
      if (this.log.frames.length < 4000) this.log.frames.push([+m.t.toFixed(3), +m.f0.toFixed(1), +m.conf.toFixed(2), +m.db.toFixed(1)]);
      this.frames.push(m); if (this.frames.length > 400) this.frames.shift();
      this.onFrame && this.onFrame(m);
      this._collect(m);
      this._legato(m);
      if (this.earTap) this._second();
      // WEAK_PLUCKED: a voice-flagged weak note waits until its hold window is full, then goes out with its hold
      while (this.holdWait && this.holdWait.length && m.t > this.holdWait[0].n.t + HOLD_TO) {
        const n = this.holdWait.shift().n; n.hold = +holdShare(n.t, this.frames).toFixed(2); n.plucked = !n.echo && !n.afterKnock && n.hold >= HOLD_MIN;
        if (!n.plucked) (this.nonPick ||= []).push({ t: n.t, midi: n.midi });
        this._outWeak(n);
      }
    } else if (m.type === 'click') {
      if (this.pending && Math.abs(this.pending.t - m.t) < 1e-6) this.pending.rise = m.rise;
      else if (this.lastNote && Math.abs(this.lastNote.t - m.t) < 1e-6) this.lastNote.rise = m.rise;
      if (this.earTap) this.ear.click(m.t, m.rise);
    } else if (m.type === 'onset') {
      if (this.log.onsets.length < 1000) this.log.onsets.push([+m.t.toFixed(3), +m.strength.toFixed(1), +m.db.toFixed(1)]);
      this.onOnset && this.onOnset(m);   // raw picks (the tremolo meter counts them); does not change note detection
      this._finishPending();
      this.pending = { t: m.t, strength: m.strength, f: [], rise: null };
      this.pendingAt = audioCtx().currentTime;
      // collect pitch frames from 30 ms to 170 ms after the pick
      this.pendingUntil = m.t + 0.17;
    }
  }

  _collect(fr) {
    const p = this.pending; if (!p) return;
    // right after a detected pick, a moderately confident reading is enough (phone mics are noisy)
    if (fr.t >= p.t + 0.03 && fr.t <= this.pendingUntil && fr.f0 > 0 && fr.conf > 0.55) { p.f.push(hzToMidi(fr.f0)); (p.ft ||= []).push(fr.t); }
    if (fr.t > this.pendingUntil) this._finishPending(true);
  }

  // LOW_READ: the pick's pitch from the tuner's analysis, only under the worklet's floor; null when none. Read only when the
  // pick's window has just ended (the analyser holds the newest samples, so a later call would read another sound)
  _lowRead(p) {
    const an = this.lowNodes && this.lowNodes[3]; if (!an) return null;
    const age = audioCtx().currentTime - p.t; if (!(age >= 0.12 && age <= 0.45)) return null;
    an.getFloatTimeDomainData(this.lowBuf);
    const fr = analyzeFrame(this.lowBuf, audioCtx().sampleRate);
    const c = fr.cands.filter((x) => x.f >= LOW_READ_MIN && x.f <= LOW_READ_MAX && x.d <= LOW_READ_D).sort((a, b) => a.d - b.d)[0];
    (this.log.lowRead ||= []).push([+p.t.toFixed(3), +age.toFixed(3), c ? +c.f.toFixed(1) : null, +fr.db.toFixed(1)]);
    return c ? hzToMidi(c.f) : null;
  }

  // WEAK_PLUCKED: every weak note goes out through here, with why it is weak and whether it is a plucked string
  _weak(p, midi, lvl, why) {
    const n = { t: p.t, midi, spread: 0, conf: Math.min(1, p.f.length / 6), legato: false, strength: p.strength, rise: p.rise, lvl, weak: true, why };
    if (WEAK_PLUCKED) {
      const near = (a, b) => [0, 12, -12, 24, -24].some((k) => Math.abs(a - b - k) < 0.7);
      this.nonPick = (this.nonPick || []).filter((q) => p.t - q.t <= ECHO_TO);
      n.echo = this.nonPick.some((q) => p.t - q.t >= ECHO_FROM && near(midi, q.midi));
      n.afterKnock = (why === 'level' || why === 'soft' || why === 'voice') && this.knockT != null && p.t - this.knockT <= ECHO_TO;
      if (why === 'voice') { (this.holdWait ||= []).push({ n }); return; }   // goes out once its hold is known (_msg)
      // after a knock, with no pick since, the weakest kinds (a small level jump, a soft click) are the strings it set ringing,
      // whatever their pitch; each one carries the knock on (the strings swell for seconds: KNOCK_LEGATO measured 4-13 s)
      n.plucked = why !== 'knock' && why !== 'fall' && !n.echo && !n.afterKnock;
      if (why === 'knock' || why === 'fall' || n.afterKnock) this.knockT = p.t;
      if (!n.plucked) this.nonPick.push({ t: p.t, midi });   // only a sound that is not a pick can be answered by the strings
    }
    this._outWeak(n);
  }

  _guard(p, midi, lvl) {
    let reason = null, attack = null, ongoing = null, speech = false;
    const prev = this.lastAttack;
    if (this.attackNode && this.attackBuf) {
      const ac = audioCtx(), at = this.attackBuf.length - Math.round((ac.currentTime - p.t) * ac.sampleRate);
      try { this.attackNode.getFloatTimeDomainData(this.attackBuf); }
      catch (_) { this.attackBuf = null; this.lastAttack = null; this.log.guardUnavailable = true; return false; }
      attack = liveAttack(this.attackBuf, ac.sampleRate, at);
      speech = this.guardSpeech && liveMovement(p.t, this.frames, attack);
      const weak = attack && !attack.picked && lvl != null && lvl <= 1 && p.rise != null && p.rise < CLICK_STRONG
        && this.lastPickT != null && p.t - this.lastPickT > .18 && p.t - this.lastPickT < 1.5;
      if (speech || weak) {
        const tone = liveContinuation(this.attackBuf, ac.sampleRate, at, midiToHz(midi));
        // Preserve a new harmonic attack (+6 dB) or an incomplete measurement.
        if (!tone || tone.power >= 4) speech = false;
        if (weak) ongoing = tone;
      }
      this.attackBuf.fill(0);
    }
    if (lvl >= 18 && p.rise >= 12 && liveImpact(p.t, this.frames)) reason = 'impact';
    else if (speech) reason = 'speech-motion';
    else if (prev && attack && p.t - prev.t >= .07 && p.t - prev.t <= .55) {
      const distance = Math.abs(midi - prev.midi), gap = p.t - prev.t;
      if ((distance < .6 || Math.abs(distance - 12) < .6) && liveEcho(prev.attack, attack)) reason = 'reflection';
      else if (gap > .42 && distance < .4 && lvl != null && lvl < 1 && attack.high < .01 * prev.attack.high && liveRelease(p.t, midi, this.frames)) reason = 'release';
    }
    if (!reason && ongoing && ongoing.similarity > .90 && ongoing.power < 1 && ongoing.focus > .60 && ongoing.focus2 > .5) reason = 'sustain';
    if (!reason) {
      this.lastAttack = attack && { t: p.t, midi, attack };
      return false;
    }
    const history = this.log.guarded ||= [];
    if (history.length < 500) history.push([+p.t.toFixed(3), +midi.toFixed(2), reason]);
    // Do not leave a tap free to start a legato event. Another picked note
    // starts a new run normally. No change to the raw onsets or pitch meter.
    this.legRun = 0; this.legSum = 0; this.lastPickT = null;
    return true;
  }

  _finishPending(windowEnd = false) {
    const p = this.pending; this.pending = null;
    if (!p) return;
    if (p.f.length < 2) {                             // a muted stroke or noise: no clear pitch…
      const low = LOW_READ && windowEnd ? this._lowRead(p) : null;   // …or a string under the worklet's floor (LOW_READ)
      if (low == null) return;
      p.f = [low, low, low]; p.ft = [p.t + 0.1, p.t + 0.12, p.t + 0.14]; p.low = true;
    }
    // Right after a pick the previous note is still ringing, so early readings can land between
    // the two notes. Use the later half of the window when it has enough readings.
    const late = p.f.filter((_, k) => p.ft[k] >= p.t + 0.09);
    const use = late.length >= 3 ? late : p.f;
    let midi = median(use);
    // How much louder the sound got at this onset: loudest frame just after minus quietest just before.
    let pre = Infinity, post = -Infinity;
    // "before" reaches back 0.2 s (an onset can be reported late), but never past the last accepted note:
    // after a real pick only its own decay counts, so a false onset there shows no jump.
    const from = Math.max(p.t - 0.2, this.lastNote ? this.lastNote.t + 0.03 : -1);
    for (let k = this.frames.length - 1; k >= 0 && this.frames[k].t > from; k--) {
      const f = this.frames[k];
      if (f.t < p.t - 0.004) pre = Math.min(pre, f.db); else if (f.t < p.t + 0.06) post = Math.max(post, f.db);
    }
    const lvl = pre < Infinity && post > -Infinity ? post - pre : null;
    if (this.guardEnabled && !p.low && this._guard(p, midi, lvl)) return;
    // fast repeats (tremolo) re-excite a string that is still loud, so their jump is smaller
    const gap = this.lastNote ? p.t - this.lastNote.t : 9;
    // …unless the pick click is strong: in a fast passage other strings still ring, so a real new note hardly
    // raises the level but has a clear click (app's own render of حب إيه: real notes at jump 0–3 had rise 13–27).
    if (lvl != null && lvl < (this.levelMin ?? (gap < 0.3 ? LEVEL_MIN_FAST : gap < 0.6 ? LEVEL_MIN_MID : LEVEL_MIN)) && p.rise != null && p.rise < CLICK_STRONG) {
      (this.log.skipped ||= []).push([+p.t.toFixed(3), +midi.toFixed(2), p.rise == null ? -1 : +p.rise.toFixed(1), +lvl.toFixed(1)]);
      // Not thrown away: handed over as a WEAK note. A lesson may count it when it is the expected note (so a soft
      // real pick never stalls Slowly) and must ignore it otherwise (so a false onset is never a wrong note).
      this._weak(p, midi, lvl, 'level');
      return;
    }
    if (KNOCK_CLICK && p.rise != null && p.rise >= KNOCK_RISE && lvl != null && lvl >= KNOCK_LVL && lvl <= 60) {   // a knock (see KNOCK_CLICK)
      (this.log.skipped ||= []).push([+p.t.toFixed(3), +midi.toFixed(2), +p.rise.toFixed(1), +lvl.toFixed(1), 'knock']);
      this._weak(p, midi, lvl, 'knock');
      return;
    }
    const unst = LIVE_STEADY && unsteady(p.t, this.frames);
    if (unst) {   // a voice or a knock, not a plucked string (see LIVE_STEADY)
      (this.log.skipped ||= []).push([+p.t.toFixed(3), +midi.toFixed(2), p.rise == null ? -1 : +p.rise.toFixed(1), lvl == null ? -1 : +lvl.toFixed(1), 'steady']);
      this._weak(p, midi, lvl, unst);   // 'voice' or 'fall' (WEAK_PLUCKED)
      return;
    }
    // Octave-down misreads: on the owner's oud (calibration take, 2026-11-24) fast strokes on string 3 (ري 49.9)
    // were read as 37.9 in the later frames while the first frames said 49.9. When the early readings sit an
    // octave above and none of them agrees with the later pitch, trust the early ones. (His low strings show the
    // opposite slip, an octave up, but always with some early readings at the true pitch, so they are not moved.)
    // Only below the low فا (where the misreads landed) and never onto one of the oud's own low strings
    // (`openLow`, set by the app from Settings): there a low reading is a real low string.
    if (midi < 40.5 && !(this.openLow || []).some((x) => Math.abs(x - midi) < 0.6)) {
      const early = p.f.filter((_, k) => p.ft[k] < p.t + 0.09);
      const up = early.filter((x) => Math.abs(x - midi - 12) < 0.6), all = p.f.filter((x) => Math.abs(x - midi - 12) < 0.6);
      const prevUp = this.lastNote && p.t - this.lastNote.t < 0.45 && Math.abs(this.lastNote.midi - midi - 12) < 0.6;
      if (up.length >= 2 && !early.some((x) => Math.abs(x - midi) < 0.6)) midi = median(up);
      else if (prevUp && all.length) midi = median(all);       // same string as the stroke just before (tremolo)
    }
    // No pick click and the same pitch (or an octave of it) as the note still ringing: the "onset"
    // was that note swelling (the two strings of a course beat) or a finger lifting, not a new pick.
    // On the owner's iPhone take real picks rose 14–50 dB, these 2–9 dB.
    const last = this.lastNote, d = last ? midi - last.midi : 99;
    const sameAsRinging = last && p.t - last.t < 4 && [0, 12, -12, 24, -24, 19.02, -19.02].some((k) => Math.abs(d - k) < 0.7);
    // Fast repeated picks (tremolo, ×4) come within ~0.4 s and can have a smaller click: keep those.
    const slow = !last || p.t - last.t > 0.42;
    // NOISY_ROOM (2026-12-11, a review of main: fan / AC noise hides the pick click, so clean plucks with a 15-36 dB level
    // jump were made WEAK): a jump of NOISY_LVL dB with at least a small click (NOISY_RISE) is a pick. The click floor
    // keeps out a hum switching on (fan alone: rise 1.6-2.0, level 18-28, at the hum's 100 Hz = 43.4). Made clips
    // (scratchpad livetruth): AC hiss at -12 / -8 dB found 11 -> 16 and 6 -> 11 of 24; fan alone, knocks, talking, ringing,
    // plucks and soft plucks no worse; his take 010306 gains the real صول at 24.48 s (rise 4.5, level 15.9).
    if (p.rise != null && slow && !(NOISY_ROOM && lvl != null && lvl >= NOISY_LVL && p.rise >= NOISY_RISE) && (p.rise < 6 || (p.rise < CLICK_MIN && sameAsRinging))) {
      (this.log.skipped ||= []).push([+p.t.toFixed(3), +midi.toFixed(2), +p.rise.toFixed(1)]);
      this._weak(p, midi, lvl, 'soft');   // a soft pick may still be the expected note
      return;
    }
    const sorted = [...use].sort((a, b) => a - b);
    const q = (x) => sorted[Math.min(sorted.length - 1, Math.floor(x * sorted.length))];
    const spread = q(0.75) - q(0.25);          // how steady the pitch was while measured
    const n = { t: p.t, midi, spread, conf: Math.min(1, p.f.length / 6), legato: false, strength: p.strength, rise: p.rise, lvl };
    // OCT_UP_HINT (2026-12-11, a review of main: strings 1-2 read an octave low while lower strings ring; the octave
    // check above works only below 40.5): when the first 90 ms held the pitch an octave higher (2+ readings, none at the
    // reading itself), the note carries it as `up`. Only a lesson that ASKS for that higher note uses it (waitNote).
    { const early = p.f.filter((_, k) => p.ft[k] < p.t + 0.09), up = early.filter((x) => Math.abs(x - midi - 12) < 0.6);
      if (up.length >= 2 && !early.some((x) => Math.abs(x - midi) < 0.6)) n.up = median(up); }
    if (p.low) n.low = true;   // LOW_READ
    this.lastNote = n;
    this.lastPickT = p.t;
    this.nonPick = []; this.knockT = null;   // WEAK_PLUCKED: a pick between ends the echo of an earlier non-pick sound
    this._out(n);
  }

  // OUD_EAR (js/oud-ear.js): a second tap on the raw sound for the ear in `this.ear`; taken off again when there is none, also while the
  // microphone runs on from one take to the next. Without an ear, and with a closed one, the microphone works as before
  _wear() {
    if (!this.ear) { if (this.earTap) { this.earTap.disconnect(); this.earTap = null; this.earBuf = this.earHold = this.earSaid = null; } return; }
    if (this.earTap || !this.src) return;
    try {
      const ac = audioCtx(), tap = ac.createAnalyser(); tap.fftSize = 32768; tap.smoothingTimeConstant = 0; this.src.connect(tap).connect(this.sink);
      this.earTap = tap; this.earBuf = new Float32Array(tap.fftSize); this.earAt = 0; this.earHold = []; this.earSaid = []; this.ear.reset(ac.sampleRate);
    } catch (_) { this.earTap?.disconnect(); this.earTap = null; }
  }
  // OUD_EAR (without `ear` a note goes straight out): the pitches the lesson waits for now
  // (what was told before a new question has answered the old one: the same pluck never answers twice)
  // match = the lesson's own test (is this pitch the asked note?), so that the ear never doubts what the lesson would tick for another reason
  ask(midis, match = null) { if (this.ear) { this.ear.tuned(REF); this.ear.ask(midis); this.earMatch = match; for (const q of this.earSaid || []) q.old = true; } }
  // While the ear is closed (any room that is not loud) every note goes straight out, as without it. Open: while a note is asked, a note at another
  // pitch (a mistake, if it is one) first gets a second opinion: is there an oud string of that pitch at all? In a loud room the asked note
  // gets it too. The first look is there by the time the note is known, so a clear pluck goes out at once
  _out(n) {
    if (this.earTap) {
      this.ear.note(n, 2); if (this._gone(n)) { this.onWeak && this.onWeak({ ...n, weak: true, why: 'gone', plucked: false }); return; }   // KNOCK_GONE
      if (this.ear.open && this.ear.want.length && (this.ear.strict() || !this._asked(n))) { this._hold(n); return; } this._told(n); this.ear.sure(n.midi, n.t);
    }
    this.onNote && this.onNote(n);
  }
  _gone(n) { if (!this.ear.open || !this.ear.want.length || !(n.rise >= 20)) return false; this.earTap.getFloatTimeDomainData(this.earBuf); return this.ear.gone(n, this.earBuf, audioCtx().currentTime); }   // a knock on the wood
  _hold(n, weak = false) { this.earHold.push(weak ? { ...n, held: 'weak' } : n); this.earAt = -1; this._second(); }
  // A weak note may answer too (it counts when it was plucked), so the asked one gets the same second opinion; in a loud room any other is noise
  _outWeak(n) {
    if (this.earTap) { this.ear.note(n, n.plucked === false ? .5 : 1); if ((n.plucked !== false || n.why === 'knock') && this._gone(n)) n = { ...n, plucked: false, why: 'gone' }; else if (n.plucked !== false && !this.ear.open) this._told(n); else if (n.plucked !== false) { if (this.ear.want.length && this._asked(n) && this.ear.strict()) { this._hold(n, true); return; } if (this.ear.want.length && this.ear.loud()) n = { ...n, plucked: false, why: 'noise' }; else this._told(n); } }
    this.onWeak && this.onWeak(n);
  }
  _asked(n) { return this.earMatch ? !!this.earMatch(n.midi) : this.ear.want.some((m) => [0, 12, -12].some((k) => Math.abs(n.midi - m - k) < 0.6)); }
  _told(n) { this.earSaid.push({ t: n.t, midi: n.midi }); if (this.earSaid.length > 24) this.earSaid.shift(); }
  _second() {
    const now = audioCtx().currentTime; if (now - this.earAt < 0.018) return; this.earAt = now;
    this.earTap.getFloatTimeDomainData(this.earBuf);
    const same = (a, b) => [0, 12, -12].some((k) => Math.abs(a - b - k) < 0.6), J = this.ear.judge, found = this.ear.hear(this.earBuf, now);
    for (const f of found) {
      if (f.p < J.no && this.ear.gone({ t: f.t, rise: this.ear.clicked(f.t) }, this.earBuf, now)) continue;   // KNOCK_GONE
      this.earHold = this.earHold.filter((n) => Math.abs(n.t - f.t) >= 0.1 || same(n.midi, f.midi));   // it read the noise, the string says otherwise
      const held = this.earHold.find((n) => Math.abs(n.t - f.t) < 0.12);
      if (held && !this.earSaid.some((q) => q.old && Math.abs(q.t - f.t) < 0.12)) { this.earHold = this.earHold.filter((n) => n !== held); this._told(held); if (f.p > J.no) this.ear.sure(held.midi, held.t); this.onNote && this.onNote({ ...held, ear: f.p }); continue; }
      if (this.earSaid.some((q) => Math.abs(q.t - f.t) < 0.12 && (q.old || same(q.midi, f.midi)))) continue;
      const n = { t: f.t, midi: f.midi, spread: 0.5, conf: 1 / (1 + Math.exp(-f.p)), legato: false, strength: null, rise: null, lvl: null, ear: f.p };   // spread: no advice on cents from this ear
      this._told(n); this.onNote && this.onNote(n);
    }
    if (!this.ear.open && this.earHold.length) { const H = this.earHold; this.earHold = []; for (const { held, ...m } of H) { this._told(m); if (held) this.onWeak && this.onWeak(m); else this.onNote && this.onNote(m); } }   // the room went quiet: nothing waits
    // what the detector read: at the asked pitch the ear's own bar decides, at any other pitch it must be surer (a mistake is told only
    // when it was one). While it is not sure yet, the note waits for the next look, at most about 0.4 s
    for (const n of [...this.earHold]) {
      const v = this.ear.vote(n.midi, n.t); if (!v && now - n.t < 0.7) continue;
      const want = this._asked(n), yes = v && v.p >= (want ? this.ear.bar() : J.no + (v.last ? 0 : J.early || 0)) - this.ear.ease();   /* a mistake told early must be surer still: the asked note may be on its way */ if (!yes && v && !v.last) continue;
      this.earHold = this.earHold.filter((q) => q !== n);
      const { held, ...m } = n; if (yes && (want || this.ear.mistake(n.t))) { this._told(n); if (want && v.p > J.no) this.ear.sure(n.midi, n.t); if (held) this.onWeak && this.onWeak({ ...m, ear: v.p }); else this.onNote && this.onNote({ ...m, ear: v.p }); }
      else this.onWeak && this.onWeak({ ...m, weak: true, why: 'noise', plucked: false, ear: v ? v.p : null });   // heard, but no oud string: never a mistake, never a tick
    }
  }

  // A new note without a new pick (a slide or hammer-on): pitch moves and stays.
  _legato(fr) {
    if (this.pending || !this.lastNote || !(fr.f0 > 0) || fr.conf < 0.7) { this.legRun = 0; return; }
    const m = hzToMidi(fr.f0);
    if (fr.t - this.lastNote.t < 0.12) return;
    if (KNOCK_LEGATO && !(this.lastPickT != null && fr.t - this.lastPickT <= LEGATO_PICK)) { this.legRun = 0; this.legSum = 0; return; }   // no real pick sounding (see KNOCK_LEGATO)
    if (this.legRun && Math.abs(m - this.legSum / this.legRun) > 0.5) { this.legRun = 0; this.legSum = 0; }
    if (Math.abs(m - this.lastNote.midi) > 0.7 && Math.abs(m - this.lastNote.midi) < 7.5) {
      this.legRun = (this.legRun || 0) + 1; this.legSum = (this.legSum || 0) + m;
      if (this.legRun === 1) this.legT = fr.t;
      if (this.legRun >= 4) {
        if (LEGATO_GLIDE && LIVE_STEADY && (glide(this.legT - 0.3, fr.t, this.frames) ?? 0) >= STEADY_GLIDE) {   // a voice gliding (LEGATO_GLIDE)
          (this.log.skipped ||= []).push([+this.legT.toFixed(3), +(this.legSum / this.legRun).toFixed(2), -1, -1, 'legato-glide']);
          this.legRun = 0; this.legSum = 0; return;
        }
        const n = { t: this.legT, midi: this.legSum / this.legRun, conf: 0.6, legato: true };
        this.lastNote = n; this.legRun = 0; this.legSum = 0;
        this.onNote && this.onNote(n);
      }
    } else { this.legRun = 0; this.legSum = 0; }
  }
}

export function median(a) { const s = [...a].sort((x, y) => x - y); const k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; }

// ---------------------------------------------------------------- oud sound
// Physical model of a plucked double course, tuned against real oud recordings: two Karplus–Strong
// strings about 2 cents apart, plucked by a risha near the bridge, register-dependent loss, then a
// wooden body (fitted resonances, warm top) and a light room. Settings: SYNTH and BODY below.
const SYNTH = {
  // per register: low (< 120 Hz), middle (< 200 Hz), high
  t60: [3.4, 3.0, 2.6],        // seconds for the fundamental to die away by 60 dB
  hfLoss: [0.2, 0.2, 0.2],     // extra loss of the upper harmonics in the string (0.25 = plain two-point average)
  tilt: [1.2, 1.5, 1.6],      // pluck spectrum falls as 1/k^tilt (before the pluck-position comb)
  soft: [3000, 3000, 3000],    // risha softness: the pluck's harmonics roll off above this (Hz)
  pick: [0.12, 0.11, 0.10],    // pluck position, fraction of the string from the bridge
  noise: [0.05, 0.06, 0.08],   // noisy part of the pluck
  click: [0.09, 0.035, 0.02],  // short bright "tick" of the risha on the string
  detune: 1.4,                 // cents each way between the two strings of a course
  lag: 0.0003,                 // seconds between the risha meeting the first and the second string
};
const OPEN = [60, 55, 50, 45, 43, 41];                    // open courses, thinnest first
const courseOf = (midi) => { const c = OPEN.findIndex((o) => midi >= o - 0.01); return c < 0 ? OPEN.length - 1 : c; };

const cache = new Map();
// SYNTH_SEED (2026-12-04, The Ear's E2: "the same notes render to the same sound"): the computer oud's noise (the
// pluck's breath, its click, the room) comes from a generator seeded by the note itself, not Math.random. Before, two
// renders of Player 1's notes differed by up to 0.085 (of a 0.98 peak) on its 6 low notes, so The Ear rated the same
// notes differently from run to run. SYNTH_SEED = false: Math.random, as before.
const SYNTH_SEED = true;
function noiseFrom(seed) {
  if (!SYNTH_SEED) return Math.random;
  let s = (Math.floor(Math.abs(seed)) % 2147483646) + 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
function renderString(sr, f, n, detuneCents, reg, pickPos) {
  const out = new Float32Array(n);
  const ff = f * Math.pow(2, detuneCents / 1200);
  const P = sr / ff;                         // loop period in samples (fractional)
  // loop delay = M (line) + 1 (three-point loss filter) + d (allpass), with d in [0.1, 1.1)
  const M = Math.floor(P - 1.1), d = P - 1 - M;
  const apc = (1 - d) / (1 + d);             // first-order allpass for the fractional part
  // excitation: one period of the string's motion right after the risha lets go. Harmonic k has
  // amplitude sin(k·pi·pos)/k^tilt (pluck position comb), softened above `soft` Hz, plus a little noise.
  const line = new Float32Array(M);
  const K = Math.min(48, Math.floor(0.45 * sr / ff)), soft = SYNTH.soft[reg], tilt = SYNTH.tilt[reg];
  for (let k = 1; k <= K; k++) {
    const a = Math.sin(k * Math.PI * pickPos) / Math.pow(k, tilt) / (1 + Math.pow(k * ff / soft, 2));
    const c = Math.cos(2 * Math.PI * k / P);
    let y1 = a, y2 = a * c;                  // cos recurrence: a·cos(w·i)
    for (let i = 0; i < M; i++) { line[i] += y1; const y = 2 * c * y1 - y2; y2 = y1; y1 = y; }
  }
  let pk = 0; for (let i = 0; i < M; i++) pk = Math.max(pk, Math.abs(line[i]));
  let lp = 0; const rand = noiseFrom(ff * 1000 + pickPos * 1e6 + (detuneCents + 50) * 7919);
  for (let i = 0; i < M; i++) { lp += 0.35 * (rand() * 2 - 1 - lp); line[i] = line[i] / pk + SYNTH.noise[reg] * lp; }
  const decay = Math.pow(0.001, 1 / (ff * SYNTH.t60[reg]));   // applied once per trip round the loop
  // loss filter: q*(x[n] + x[n-2]) + (1-2q)*x[n-1]; higher harmonics die away faster (q sets how much)
  const q = SYNTH.hfLoss[reg], q0 = 1 - 2 * q;
  let idx = 0, x1 = 0, x2 = 0, apIn = 0, apOut = 0;
  for (let i = 0; i < n; i++) {
    const x = line[idx];
    const y = (q * (x + x2) + q0 * x1) * decay; x2 = x1; x1 = x;
    const z = apc * y + apIn - apc * apOut; apIn = y; apOut = z;
    out[i] = x;
    line[idx] = z;
    idx = idx + 1 === M ? 0 : idx + 1;
  }
  return out;
}

export function oudBuffer(midi, dur = 2.4) {
  const ac = audioCtx(), sr = ac.sampleRate;
  const key = `${midi}|${dur}|${REF}`;
  if (cache.has(key)) return cache.get(key);
  const f = midiToHz(midi), reg = f < 120 ? 0 : f < 200 ? 1 : 2;
  const n = Math.floor(sr * dur), lag = Math.round(SYNTH.lag * sr);
  const a = renderString(sr, f, n, -SYNTH.detune, reg, SYNTH.pick[reg]);
  const b = renderString(sr, f, n - lag, +SYNTH.detune, reg, SYNTH.pick[reg] * 0.85);
  const buf = ac.createBuffer(1, n, sr), d = buf.getChannelData(0);
  const clickN = Math.floor(sr * 0.004);
  let peak = 0, hp = 0; const rc = noiseFrom(midi * 977 + 13);
  for (let i = 0; i < n; i++) {
    let v = 0.6 * a[i] + (i >= lag ? 0.4 * b[i - lag] : 0);
    if (i < clickN) { const r = rc() * 2 - 1; v += SYNTH.click[reg] * (r - hp) * (1 - i / clickN); hp = r; }
    d[i] = v; peak = Math.max(peak, Math.abs(v));
  }
  const fadeN = Math.floor(sr * 0.04);
  for (let i = 0; i < n; i++) {
    d[i] /= peak || 1;
    if (i > n - fadeN) d[i] *= (n - i) / fadeN;
  }
  cache.set(key, buf);
  return buf;
}

// The bowl and soundboard: filters fitted so the overall spectrum of whole performances matches the
// recordings (strong 150–250 Hz wood, a dip near 350 Hz, a warm top that falls away above ~1.5 kHz).
const BODY = [
  // [type, Hz, Q, gain dB]
  ['highpass', 140, 0.5, 0],     // with the next filter: the air resonance of the bowl near 127 Hz,
  ['peaking', 127, 3.0, 8.5],    //   and little below it (the lowest fundamentals come mostly from their 2nd harmonic)
  ['peaking', 378, 3.0, -3.5],
  ['peaking', 480, 2.0, 2.5],
  ['peaking', 1036, 3.0, -2.1],
  ['peaking', 1792, 1.3, 10.5],  // the oud's nasal "presence"
  ['lowpass', 7400, 0.5, 0],
];
const LEVEL = { pre: 0.3, out: 2.0 };
const ROOM = { seconds: 0.9, wet: 0.2 };                   // a small room, kept light
function roomIR(ac) {
  const sr = ac.sampleRate, n = Math.floor(sr * ROOM.seconds), ir = ac.createBuffer(1, n, sr), d = ir.getChannelData(0);
  let lp = 0; const rr = noiseFrom(4242);
  for (let i = 0; i < n; i++) {
    const t = i / sr, k = 0.6 * Math.exp(-t * 6);           // the tail gets darker as it dies
    lp += (0.15 + k) * (rr() * 2 - 1 - lp);
    d[i] = lp * Math.exp(-6.9 * t / ROOM.seconds) * Math.min(1, t / 0.008);
  }
  return ir;
}
// ONE_ROOM (2026-12-12, the sound critique F8 and F2: under his plucks the computer oud was a second instrument in a second
// room, with its own room, its own compressor, +10.5 dB at 1.8 kHz and no fundamental under 140 Hz). Where it plays the
// lowest notes for the plucks (oudInto), it now shares their stage: no room of its own, no compressor (the plucks' soft limit
// holds the peaks), the presence +4 dB, a high-pass at 55 Hz so a bass note keeps its fundamental, and STAGE_GAIN to sit at
// the plucks' level. Measured with tools/lab/oud/synth_vs_pluck.cjs (one note at 45, synth against his pluck, dB against the
// whole note, synth minus pluck): 1-3 kHz +6.8 -> +0.3, 60-1000 Hz within 2 dB, level -4.6 -> +0.2 dB. The computer sound alone
// (playNote, Settings -> Computer, renderOffline) is unchanged. oudInto(ctx, dest, false): the old chain (The Ear, EAR_OLD_JOINS).
const BODY_STAGE = BODY.map(([type, fr, q, gain]) => type === 'highpass' ? [type, 55, q, gain] : fr === 1792 ? [type, fr, q, 4] : [type, fr, q, gain]);
const STAGE_GAIN = 10 ** (4.6 / 20);
function buildBody(ac, dest = ac.destination, stage = false) {
  const inp = ac.createGain();
  let node = inp;
  if (stage) {   // ONE_ROOM: the plucks' stage, nothing of its own
    for (const [type, fr, q, gain] of BODY_STAGE) { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = fr; b.Q.value = q; b.gain.value = gain; node.connect(b); node = b; }
    const out = ac.createGain(); out.gain.value = LEVEL.pre * LEVEL.out * STAGE_GAIN; node.connect(out).connect(dest);
    return { inp, out, voices: new Map() };
  }
  for (const [type, fr, q, gain] of BODY) {
    const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = fr; b.Q.value = q; b.gain.value = gain;
    node.connect(b); node = b;
  }
  // the compressor only catches peaks when many notes ring together; single notes pass untouched,
  // so each pick keeps its natural sharp start and decay
  const pre = ac.createGain(); pre.gain.value = LEVEL.pre;
  const comp = ac.createDynamicsCompressor();
  comp.threshold.value = -8; comp.knee.value = 6; comp.ratio.value = 4; comp.attack.value = 0.002; comp.release.value = 0.15;
  const out = ac.createGain(); out.gain.value = LEVEL.out;
  node.connect(pre).connect(comp);
  if (ROOM.wet > 0) {
    const room = ac.createConvolver(); room.normalize = true; room.buffer = roomIR(ac);
    const wet = ac.createGain(); wet.gain.value = ROOM.wet;
    node.connect(room).connect(wet).connect(pre);
  }
  comp.connect(out).connect(dest);             // the room path joins before the compressor, so both reach dest
  return { inp, out, voices: new Map() };
}
let body = null;
function bodyChain() { return body || (body = buildBody(audioCtx())); }

// A real string rings on after its note until something stops it. Measured in the recordings: 0.3 s
// after the next pick the old note is only about 11 dB down. So open strings ring freely, a fretted
// note fades a little when the finger relaxes, and the next pick on the same course damps it.
const RELEASE = { fretted: 0.4, fretTau: 0.25, sameTau: 0.08 };
function schedule(ac, chain, midi, t0, dur, gain) {
  const src = ac.createBufferSource();
  src.buffer = oudBuffer(midi);
  const g = ac.createGain(), damp = ac.createGain();
  const c = courseOf(midi), open = Math.abs(midi - OPEN[c]) < 0.05;
  const hold = Math.max(0.15, dur);
  g.gain.setValueAtTime(gain, t0);
  if (!open) g.gain.setTargetAtTime(gain * RELEASE.fretted, t0 + hold, RELEASE.fretTau);
  const prev = chain.voices.get(c);
  if (prev && prev.t0 < t0) prev.damp.gain.setTargetAtTime(0, t0, RELEASE.sameTau);   // the risha stops the old note
  chain.voices.set(c, { t0, damp });
  src.connect(g).connect(damp).connect(chain.inp);
  src.start(t0);
  return src;
}

// Render notes [{t, dur, midi}] to an AudioBuffer (same sound as live playback).
export async function renderOffline(notes, speed = 1) {
  const sr = audioCtx().sampleRate, base = notes[0].t;
  const len = (notes[notes.length - 1].t - base) / speed + 2.5;
  const oc = new OfflineAudioContext(1, Math.ceil(len * sr), sr);
  const b = buildBody(oc);
  for (const n of notes) schedule(oc, b, n.midi, 0.1 + (n.t - base) / speed, n.dur / speed, n.gain ?? 0.9);
  return oc.startRendering();
}

// The computer oud into another output (js/plucks.js: low notes under the pluck bank share its soft limit).
export function oudInto(ctx, dest, stage = true) { const chain = buildBody(ctx, dest, stage); return (midi, when, dur, gain = 0.9) => schedule(ctx, chain, midi, when, dur, gain); }

const playing = new Set();
export function playNote(midi, when = 0, dur = 1.6, gain = 0.9) {
  const ac = audioCtx();
  const src = schedule(ac, bodyChain(), midi, when || ac.currentTime, dur, gain);
  playing.add(src); src.onended = () => playing.delete(src);
  return src;
}
// Stop every sound: oud notes and metronome clicks. Clicks of a whole run are scheduled ahead, so they must be
// cancelled here too (owner, 2026-11-24: "the clicks don't stop after I stop").
export function stopAll() {
  for (const s of playing) { try { s.stop(); } catch (_) {} } playing.clear(); if (body) body.voices.clear();
  stopClicks();
}
const clicks = new Set();
export function stopClicks() {
  for (const c of clicks) {
    try { c.g.disconnect(); } catch (_) {}            // silent at once, even where a second stop() throws (old Safari)
    try { c.o.stop(); } catch (_) {}
  }
  clicks.clear();
}
export const pendingClicks = () => clicks.size;     // for tests

export function click(when, accent = false, soft = false) {   // soft: a half-beat tick of a slow count-in (COUNT_SUB, js/app.js)
  const ac = audioCtx();
  const o = ac.createOscillator(), g = ac.createGain();
  o.frequency.value = accent ? 1800 : soft ? 1000 : 1200;
  g.gain.setValueAtTime(0.0001, when);
  g.gain.exponentialRampToValueAtTime(accent ? 0.5 : soft ? 0.14 : 0.3, when + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, when + 0.05);
  o.connect(g).connect(ac.destination); o.start(when); o.stop(when + 0.06);
  const c = { o, g }; clicks.add(c); o.onended = () => clicks.delete(c);
}
