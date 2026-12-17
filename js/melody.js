// Musical roles are independent of pitch confidence. A soft, settled note can
// matter more to a melody than a clearly measured, ornamental neighbour.
// All positions identify actual input events. No interpolation or re-tuning.
import { NOTES } from './notes.js';

const median = (a, fallback) => a.length ? a.sort((x, y) => x - y)[a.length >> 1] : fallback;
const pitch = key => NOTES[key]?.midi;
const pcDistance = (a, b) => Math.abs(((a - b + 60 + 6) % 12) - 6);
const near = (a, b) => a != null && b != null && Math.abs(a - b) <= 2.6;

// A recurrence needs the same four pitch classes in the same order and
// comparable proportions of time. Do not count sliding windows in one run,
// or use an ornament to "prove" its own importance.
function markReturns(tones) {
  const seen = new Map();
  for (let i = 0; i + 3 < tones.length; i++) {
    const part = tones.slice(i, i + 4);
    const keys = part.map(x => Math.round((x.midi % 12) * 10));
    if (new Set(keys).size < 3) continue;
    const gaps = part.slice(1).map((x, j) => x.t - part[j].t);
    if (gaps.some(d => d < 0.075 || d > 1.25)) continue;
    const length = part[3].t - part[0].t;
    const shape = gaps.map(gap => gap / length);
    const key = keys.join(',');
    const earlier = seen.get(key) || [];
    const other = earlier.find(a => i - a.i >= 4 &&
      shape.every((fraction, j) => Math.abs(fraction - a.shape[j]) <= 0.105));
    if (other) {
      for (let j = 0; j < 4; j++) {
        tones[i + j].returnAt ??= tones[other.i + j].t;
        tones[other.i + j].returnAt ??= tones[i + j].t;
      }
    }
    // Cap the comparison cost even on a whole exercise repeated many times.
    if (earlier.length < 12) earlier.push({ i, shape });
    seen.set(key, earlier);
  }
}

// Thin repeated strokes without inventing a beat. At each real pulse,
// prefer a clear accent to the unaccented stroke immediately before it.
// A two-note figure carries its own rhythm. A rapid pre-contact does not.
function repeatPulses(hits, end, pace) {
  const keep = new Set();
  if (hits.length < 2) return keep;
  const first = hits[0], second = hits[1];
  if (hits.length === 2) {
    const gap = second.t - first.t;
    const rhythmic = gap >= Math.min(.2, pace * .95) || end - second.t >= 1.5 * gap ||
      second.level > first.level + 3;
    if (gap >= .12 && end - second.t >= .105 && rhythmic &&
        second.level >= first.level - 8) keep.add(second.i);
    return keep;
  }
  const spacing = Math.max(.28, Math.min(.46, 1.45 * pace));
  let last = first;
  for (let k = 1; k < hits.length; k++) {
    const h = hits[k], next = hits[k + 1], prev = hits[k - 1];
    if (h.t - last.t < spacing || end - h.t < .115) continue;
    if (next && next.t - h.t < spacing && next.level > h.level + 3 && end - next.t >= .115) continue;
    if (end - h.t < spacing && h.level < prev.level - 4 && prev.t - last.t > .12) {
      // An isolated three-pick figure has a clear first and last attack.
      // Keep its outline unless the last strike brushes straight into a
      // different pitch or another strong attack is already imminent.
      if (hits.length > 3 || end - h.t < .13) continue;
    }
    keep.add(h.i); last = h;
  }
  return keep;
}

// Input is a single pass in song time. Named pitches come from the reader.
// A time gap is evidence of a possible phrase boundary, not proof of a rest.
export function melodyRoles(pass, maqam = null) {
  const rows = pass.notes.map(([t, key, line, flag, orn], i) => ({
    i, t, key, line, measured: flag !== 'g', midi: pitch(key),
    level: pass.levels?.[i] ?? 0, ornament: orn?.kind,
  })).filter(r => Number.isFinite(r.t) && Number.isFinite(r.midi))
    .sort((a, b) => a.t - b.t || a.i - b.i);
  const firm = rows.filter(r => r.measured);
  const gaps = firm.slice(1).map((r, i) => r.t - firm[i].t).filter(t => t >= .09 && t <= .85);
  const pace = median(gaps, .24);
  const breath = Math.max(.43, Math.min(.92, 2.15 * pace));
  const roles = pass.notes.map(() => ({ role: 'uncertain' }));
  const tones = [];
  for (const r of firm) {
    const t = tones.at(-1);
    if (t && t.key === r.key && r.t - t.last < breath) {
      t.hits.push(r); t.last = r.t;
    } else {
      tones.push({ ...r, last: r.t, hits: [r] });
    }
  }
  markReturns(tones);
  const tonic = maqam?.or ? null : pitch(maqam?.tonic);
  const cadence = new Map();
  for (const [i, t] of tones.entries()) {
    const after = tones[i + 1];
    t.length = Math.max(0, (after?.t ?? pass.end ?? t.last + pace) - t.t);
    t.ends = !after || after.t - t.last >= breath;
    if (t.ends) {
      const pc = t.midi % 12;
      cadence.set(pc, (cadence.get(pc) || 0) + 1);
    }
  }

  for (const [i, t] of tones.entries()) {
    const prev = tones[i - 1], after = tones[i + 1];
    const opening = !prev || prev.ends;
    const turn = prev && after && prev.key !== after.key &&
      (t.midi - prev.midi) * (after.midi - t.midi) < 0;
    const comesHome = tonic != null && pcDistance(t.midi, tonic) < .22;
    const approach = after && after.ends && near(t.midi, after.midi) &&
      ((tonic != null && pcDistance(after.midi, tonic) < .22) || cadence.get(after.midi % 12) >= 2);
    const recurring = t.returnAt != null;
    const microtone = Math.abs(t.midi - Math.round(t.midi)) >= .25;
    const long = t.length >= Math.max(.26, 1.45 * pace);
    const reasons = [];
    if (recurring) reasons.push('return');
    if (t.ends) reasons.push(comesHome ? 'home' : 'landing');
    if (approach && t.length >= .09) reasons.push('approach');
    if (turn && t.length >= .09) reasons.push('turn');
    if (microtone && t.length >= .12) reasons.push('inflection');
    if (long) reasons.push('held');
    if (opening && t.length >= .12) reasons.push('opening');
    // An accent or a real pitch turn is useful evidence. Do not protect the
    // middle of a quick X–Y–X flick just because it changes direction.
    if (t.ornament || (t.hits.length > 1 && t.length >= .19)) reasons.push('articulated');
    if (prev && after && t.length >= .09 && t.level >= 3 + Math.max(prev.level, after.level)) reasons.push('accent');
    const stable = reasons.length > 0;
    const landing = t.ends ? (comesHome ? 'home' : 'rest') : null;
    roles[t.i] = { role: stable ? 'anchor' : 'melody', reasons, landing, returnAt: t.returnAt };
    const pulses = repeatPulses(t.hits, after?.t ?? pass.end ?? t.last + pace, pace);
    for (const cur of t.hits.slice(1)) {
      const keep = pulses.has(cur.i);
      roles[cur.i] = { role: keep ? 'pulse' : 'repeat', reasons: keep ? [t.hits.length === 2 ? 'pair' : 'accent'] : [] };
    }
  }
  return { roles, pace, breath };
}

// Candidates that lost the playback comparison still exist in the reading.
// A rejected one must not silence later melody notes. Older charts without
// audition scores may still contain explicitly annotated tremolo spans.
export function supportsTremolo(span, key) {
  if (span.from === 'flow' || span.key2 || span.midis?.length || span.keys?.length) return false;
  if (span.key ? key !== span.key : !Number.isFinite(span.midi) || Math.abs(span.midi - pitch(key)) > .3) return false;
  return !!span.way || (span.ratings == null && span.asWritten == null);
}
