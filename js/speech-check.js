// Assess a clip as a whole. Short periods of stable pitch and clearly
// plucked notes are reasons to keep the music, even if there is also speech.
import { analyzeFrame, frameSize } from './tuner.js';

const SR = 22050,
  H = 256;
const mid = (a) => a.slice().sort((a, b) => a - b)[a.length >> 1] || 0;
const frac = (a, b) => Math.round((1000 * a) / Math.max(1, b)) / 1000;

export function speechEvidence(y) {
  const window = frameSize(SR);
  const pieces =
    y.length <= SR * 22
      ? [[0, y.length]]
      : [0, 0.5, 1].map((r) => {
          const start = Math.floor(r * (y.length - SR * 7));
          return [start, start + 7 * SR];
        });
  const frames = [];
  for (const [begin, end] of pieces) {
    const u = new Float32Array(end - begin);
    const gain = 1 - Math.exp((-2 * Math.PI * 1650) / SR);
    let a = 0,
      b = 0;
    for (let k = begin; k < end; k++) {
      a += gain * (y[k] - a);
      b += gain * (a - b);
      u[k - begin] = b;
    }
    for (let end = window; end <= u.length; end += H) {
      const f = analyzeFrame(u.subarray(end - window, end), SR);
      const pick = f.cands.find((p) => p.k === 1);
      const m = pick ? 69 + 12 * Math.log2(pick.f / 440) : null;
      frames.push({ m, conf: f.clarity, level: f.db, begin });
    }
  }
  const loud = frames.map((f) => f.level).sort((a, b) => a - b)[Math.floor(frames.length * 0.92)];
  const data = frames.map((f) => ({ ...f, voiced: f.m != null && f.conf > 0.78 && f.level > loud - 23 }));
  let active = 0,
    voiced = 0,
    moving = 0,
    quiet = 0,
    stable = 0,
    stableStrict = 0;
  const groups = [],
    dense = [];
  let g = null;
  data.forEach((f, i) => {
    if (f.level >= loud - 23) active++;
    else quiet++;
    if (!f.voiced) {
      g = null;
      return;
    }
    voiced++;
    if (!g || g.begin !== f.begin || Math.abs(g.ref - f.m) > 0.46) {
      g = { begin: f.begin, start: i, len: 0, ref: f.m, trail: [] };
      groups.push(g);
    }
    g.len++;
    g.trail.push(f.m);
    const prev = data[i - 4];
    if (prev?.voiced && Math.abs(f.m - prev.m) > 0.5) moving++;
    if (i < 6) return;
    const a = data.slice(i - 6, i + 1);
    if (a.some((v) => v.begin !== f.begin || !v.voiced)) return;
    const vals = a.map((x) => x.m);
    const width = Math.max(...vals) - Math.min(...vals);
    if (width < 0.45) {
      stable++;
      dense.push(mid(vals));
    }
    if (width < 0.24) stableStrict++;
  });
  const sustained = groups.filter((q) => q.len >= 10);
  const centers = [...new Set(dense.map((x) => Math.round(x * 2)))];
  const pp = sustained.map((q) => mid(q.trail));
  const unique = pp.filter((x, i) => !pp.slice(0, i).some((q) => Math.abs(q - x) < 0.5)).length;
  return {
    duration: Math.round((y.length / SR) * 1000) / 1000,
    voiced: frac(voiced, active),
    moving: frac(moving, voiced),
    stable: frac(stable, active),
    fine: frac(stableStrict, active),
    quiet: frac(quiet, frames.length),
    sustained: sustained.length,
    perSec: frac(sustained.length * SR, H * frames.length),
    centers: centers.length,
    unique,
    longest: Math.max(0, ...groups.map((x) => x.len)),
    active: Math.round(((active * H) / SR) * 100) / 100,
  };
}

// Keep mixed music when string-length tones are supported, or when a
// continuous backing masks speech gaps. This is a whole-recording check.
export function speechOnly(s) {
  if (!s || s.duration < 2.4 || s.active < 1.7) return false;
  // A very short spoken passage can be compressed to nearly constant
  // volume. Treat it only as an advisory if no pitch has even a brief hold.
  const noPlateau =
    s.duration > 2.5 &&
    s.active > 2 &&
    s.longest <= 9 &&
    s.stable <= 0.05 &&
    s.voiced < 0.48 &&
    s.fine < 0.03 &&
    s.moving >= 0.17;
  if (noPlateau) return true;
  return (
    s.voiced >= 0.28 &&
    s.voiced < 0.76 &&
    s.moving > 0.16 &&
    s.fine < 0.135 &&
    s.quiet >= 0.065 &&
    s.perSec < 1.7 &&
    s.longest < 32
  );
}
