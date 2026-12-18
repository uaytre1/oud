// Read one isolated open string. All measures describe this recording only.
// A phone's position, room, choice of pick and recording gain matter.
import { analyzeFrame, frameSize } from './tuner.js';
import { fft } from './ear-rate.js';

const median = (xs) => xs.slice().sort((a, b) => a - b)[xs.length >> 1];
const dB = (x) => 10 * Math.log10(Math.max(1e-14, x));
const round = (x) => Math.round(x * 10) / 10;
const bad = (reason) => ({ ok: false, reason });
function spectralCenter(x, sr, start) {
  const n = 4096,
    re = new Float64Array(n),
    im = new Float64Array(n);
  for (let j = 0; j < n; j++) re[j] = (x[start + j] || 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * j) / n));
  fft(re, im);
  let power = 0,
    moment = 0;
  for (let k = 1; k < n / 2; k++) {
    const hz = (k * sr) / n;
    if (hz < 55 || hz > 8000) continue;
    const magnitude = Math.hypot(re[k], im[k]);
    power += magnitude;
    moment += magnitude * hz;
  }
  return Math.round(moment / Math.max(power, 1e-8));
}

export function pluckProfile(x, sr) {
  if (!x?.length || !Number.isFinite(sr) || sr < 16000 || sr > 192000 || x.length < sr * 0.5)
    return bad('Use one clear pluck with at least half a second of sound.');
  // Analyse at most six seconds. Frame width stays at 10 ms at any input rate.
  const hop = Math.round(sr * 0.01);
  const n = Math.min(Math.floor(x.length / hop), 600);
  const frame = [],
    edges = [];
  let clipped = 0,
    pk = 0;
  for (let k = 0; k < n; k++) {
    let energy = 0,
      edge = 0;
    for (let i = k * hop; i < (k + 1) * hop; i++) {
      if (!Number.isFinite(x[i])) return bad('Unreadable audio. Try another recording.');
      const a = Math.abs(x[i]);
      if (a >= 0.995) clipped++;
      if (a > pk) pk = a;
      energy += a * a;
      if (i > 1) edge += (x[i] - 2 * x[i - 1] + x[i - 2]) ** 2;
    }
    frame.push(dB(energy / hop));
    edges.push(dB(edge / hop));
  }
  if (pk < 0.003) return bad('Too quiet. Move closer and try again.');
  if (clipped > Math.max(8, sr * 0.001)) return bad('The recording clips. Move back from the microphone.');
  const peak = Math.max(...frame);
  const start = frame.findIndex((x) => x > peak - 17);
  const peakAt = frame.indexOf(peak);
  if (start < 0 || n - start < 38) return bad('Let the string ring longer after the pick.');
  if (peakAt - start > 18) return bad('Start in a quiet room and pick just once.');
  const base = frame.slice(0, Math.max(0, start - 4));
  if (base.length > 8 && peak - median(base) < 23)
    return bad('Too much sound before the pick. Try a quieter room.');
  // A second attack spoils the decay estimate. Never turn it into a low score.
  // Coupled strings can swell in level long after a pick. Require a new
  // high-frequency edge before treating that swell as a second contact.
  const attackEdge = Math.max(...edges.slice(start, start + 10));
  for (let i = peakAt + 18; i < n - 2; i++) {
    const prior = median(frame.slice(i - 6, i - 1));
    const later = median(frame.slice(i, i + 3));
    const edgeNow = Math.max(...edges.slice(i - 1, i + 3));
    const contact = edgeNow > attackEdge - 20 && edgeNow > median(edges.slice(i - 7, i - 1)) + 5;
    const burst = edgeNow > attackEdge - 9 && edgeNow > median(edges.slice(i - 7, i - 1)) + 11;
    if (later > peak - 13 && ((contact && later - prior > 10) || (burst && later - prior > 2.5)))
      return bad('I heard another attack. Try a single open string.');
  }
  const at = start * hop,
    last = Math.min(n * hop, at + Math.round(sr * 0.55));
  const low = new Float32Array(last - at);
  const k = 1 - Math.exp((-2 * Math.PI * 1400) / sr);
  let v = 0,
    w = 0;
  for (let i = 0; i < low.length; i++) {
    v += k * (x[at + i] - v);
    w += k * (v - w);
    low[i] = w;
  }
  const size = frameSize(sr),
    frequencies = [];
  for (let pos = Math.round(sr * 0.035); pos + size <= low.length; pos += hop * 2) {
    const f = analyzeFrame(low.subarray(pos, pos + size), sr);
    const top = f.cands.find((x) => x.k === 1);
    if (f.clarity > 0.76 && top && f.db > peak - 37) frequencies.push(top.f);
  }
  if (frequencies.length < 5) return bad('No steady pitch found. Pick an open string and let it ring.');
  const hz = median(frequencies);
  const deviation = frequencies.map((f) => Math.abs(1200 * Math.log2(f / hz)));
  if (median(deviation) > 35 || deviation.filter((c) => c < 50).length < frequencies.length * 0.67)
    return bad('Pitch changed during the sound. Keep one string ringing.');
  const side = frame.slice(start);
  const level = side.map((_, i) => median(side.slice(Math.max(0, i - 2), i + 3)));
  const top = Math.max(...level);
  const topAt = level.indexOf(top);
  const boundary = level.findIndex(
    (v, i) => i > topAt && i + 4 < level.length && Math.max(...level.slice(i, i + 5)) <= top - 20,
  );
  const sec = boundary < 0 ? level.length : boundary;
  const complete = boundary >= 0;
  // Do not imply a long decay when a foreground room noise floor never fell.
  if (!complete && top - median(level.slice(-14)) < 10)
    return bad('The note did not fade clearly. Let it ring in a quieter room.');
  const tone = spectralCenter(x, sr, Math.round(at + 0.016 * sr));
  const decay = level.slice(0, 250).map((v) => round(Math.max(-42, v - top)));
  return {
    ok: true,
    hz: round(hz),
    spread: round(median(deviation)),
    brightnessHz: tone,
    complete,
    seconds: Math.round(((sec * hop) / sr) * 100) / 100,
    attackMs: Math.round((((peakAt - start) * hop) / sr) * 1000),
    decay,
    offset: at / sr,
    peak: pk,
    level: peak,
  };
}

export function comparePlucks(a, b) {
  if (!a?.ok || !b?.ok) return null;
  const distance = Math.abs(1200 * Math.log2(a.hz / b.hz));
  if (distance > 50)
    return {
      matched: false,
      message: 'The pitches differ. Record the same open string on both instruments.',
    };
  const ring = Math.abs(b.seconds - a.seconds);
  const comments = [];
  if (a.complete && b.complete && ring >= 0.08)
    comments.push(
      (a.seconds > b.seconds ? 'A' : 'B') + ' took ' + ring.toFixed(2) + ' s longer to fade by 20 dB.',
    );
  if (Math.abs(a.brightnessHz - b.brightnessHz) > Math.max(a.brightnessHz, b.brightnessHz) * 0.1)
    comments.push((a.brightnessHz > b.brightnessHz ? 'A' : 'B') + ' had a brighter attack.');
  if (!a.complete || !b.complete)
    comments.push('A plus sign means the recording ended before the full drop.');
  if (!comments.length)
    comments.push('Both takes are close on these measures. Compare the attacks by ear.');
  return { matched: true, cents: round(distance), message: comments.join(' ') };
}
