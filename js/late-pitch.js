// Private research. A second read after an attack may separate a real low
// string from a higher note over a ringing neighbour. No file names or chart
// information are used. Never generalize this check to pitch-only readings.
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const SR = 22050;
function tone(y, left, right, hz) {
  const n = Math.round((right - left) * SR),
    start = Math.round(left * SR);
  if (n < 120 || start < 0 || start + n >= y.length) return -120;
  let best = 0;
  for (const offset of [-21, -10.5, 0, 10.5, 21]) {
    const w = (2 * Math.PI * hz * 2 ** (offset / 1200)) / SR;
    const cos = Math.cos(w),
      sin = Math.sin(w);
    let re = 0,
      im = 0,
      a = 1,
      b = 0;
    for (let i = 0; i < n; i++) {
      const v = y[start + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n));
      re += v * a;
      im += v * b;
      const x = a * cos - b * sin;
      b = b * cos + a * sin;
      a = x;
    }
    best = Math.max(best, (Math.hypot(re, im) * 4) / n);
  }
  return 20 * Math.log10(Math.max(1e-6, best));
}
export function lateReview(y, r, keys, track, diagnostics = null) {
  if (!y?.length || !Number.isFinite(r?.offset) || !track?.t || !track.c || !track.m || !r.notes) return [];
  const rows = r.notes
    .map((n, i) => ({ n, t: n[0], key: n[1], i, m: keys[n[1]]?.midi }))
    .filter((q) => q.n[3] !== 'g' && Number.isFinite(q.m));
  const out = [];
  let j = 0;
  for (let i = 1; i + 1 < rows.length; i++) {
    const q = rows[i],
      next = rows[i + 1],
      prev = rows[i - 1];
    const target = q.m + 12,
      dt = next.t - q.t;
    if (q.m < 41 || q.m > 52 || q.n[3] === 'r' || q.n[4] || dt < 0.14 || dt > 0.58 || q.t - prev.t < 0.09)
      continue;
    if (Math.abs(next.m - target) > 2.6 || Math.abs(prev.m - q.m) < 2.6 || prev.m < q.m) continue;
    // A simultaneous bass and melody must keep both voices.
    if (r.notes.some((n, k) => k !== q.i && Math.abs(n[0] - q.t) < 0.06)) continue;
    if (
      r.tremolo?.some(
        (s) =>
          q.t >= s.t0 - 0.04 &&
          q.t <= s.t1 + 0.04 &&
          (s.way || s.two || Math.abs((s.midi - q.m) % 12) < 0.35),
      )
    )
      continue;
    const candidates = Object.keys(keys).filter((k) => Math.abs(keys[k].midi - target) < 0.05);
    if (!candidates.length) continue;
    const preferred = candidates.find((k) => keys[k].string === keys[next.key]?.string) || candidates[0];
    const t = q.t + r.start,
      off = r.offset || 0;
    const a = t + Math.max(0.078, Math.min(0.13, 0.45 * dt)),
      b = t + Math.min(0.255, dt - 0.018);
    while (j < track.t.length && track.t[j] < a) j++;
    let good = 0,
      best = 0,
      opposite = 0,
      conf = 0,
      lo = 0;
    for (let k = j; k < track.t.length && track.t[k] <= b; k++) {
      const m = track.m[k];
      if (!Number.isFinite(m) || track.c[k] < 0.49) {
        good = 0;
        continue;
      }
      if (Math.abs(m - off - target) < 0.46) {
        good++;
        best = Math.max(good, best);
        conf += track.c[k];
      } else {
        good = 0;
        opposite++;
        if (Math.abs(m - off - q.m) < 0.5) lo++;
      }
    }
    // Use the established 5 dB measured rise only as a final check.
    // A ringing string, an accepted roll, or changing pitch alone never
    // constitutes an octave correction.
    if (!diagnostics && (best < 3 || lo > 0 || conf < 1.68)) continue;
    const f = hz(q.m + off),
      end = t + Math.min(0.14, dt - 0.008);
    const original = tone(y, t + 0.024, end, f),
      upper = tone(y, t + 0.024, end, 2 * f);
    const before = tone(y, t - 0.13, t - 0.024, 2 * f),
      lowBefore = tone(y, t - 0.13, t - 0.024, f);
    const highRise = upper - before,
      lowRise = original - lowBefore,
      diff = upper - original;
    const found = {
      index: q.i,
      t: q.t,
      from: q.key,
      to: preferred,
      best,
      opposite,
      conf,
      lo,
      diff,
      highRise,
      lowRise,
    };
    if (diagnostics) diagnostics.push(found);
    if (best < 3 || lo > 0 || conf < 1.68 || opposite > best || diff < 14 || highRise < 5 || lowRise > 5)
      continue;
    out.push(found);
  }
  return out;
}

// Use this only on a newly constructed practice copy. Its original saved
// reading and the recording remain available for comparison in the log.
export function applyReviewedOctaves(notes, findings) {
  const index = new Map(findings.map((x) => [x.index, x]));
  return notes.map((n, i) => {
    const x = index.get(i);
    return x && n[0] === x.t && n[1] === x.from ? [n[0], x.to, ...n.slice(2)] : n;
  });
}
