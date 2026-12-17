import { melodyRoles } from './melody.js';
import { NOTES } from './notes.js';

const ms = (x) => Math.round(1000 * x) / 1000;
const median = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1];
const isRoll = (a, b) => a?.tremSeg && a.tremSeg === b?.tremSeg;

// Use only measured notes from the selected line. A practice loop is short
// enough to hear as one idea, and is never cut inside a confirmed roll.
export function studyPhrases(notes, maqam = null) {
  const rows = notes
    .filter((n) => n && Number.isFinite(n.t) && NOTES[n.key])
    .slice()
    .sort((a, b) => a.t - b.t);
  if (!rows.length) return [];
  const end = rows.at(-1).t + Math.min(1.25, Math.max(0.32, rows.at(-1).dur || 0.4));
  const encoded = rows.map((n) => [n.t, n.key, n.line, n.grace ? 'g' : n.rep ? 'r' : '', n.orn]);
  const pass = {
    end,
    notes: encoded,
    levels: rows.map((n) => 20 * Math.log10(Math.max(0.003, n.gain ?? 0.9) / 0.9)),
  };
  const { roles, pace, breath } = melodyRoles(pass, maqam);
  const parts = [];
  let start = 0;
  function add(stop) {
    const slice = rows.slice(start, stop);
    const full = slice.map((n, k) => ({ ...n, role: roles[start + k] }));
    if (!full.length) return;
    const all = full.filter((n) => !n.grace);
    const firm = all.length ? all : full;
    const first = full[0].t;
    const limit = Math.min(end, rows[stop]?.t ?? end);
    // Equal time / equal pitch rows represent a single teaching target.
    const visible = firm.filter((n, i) => !i || (!isRoll(firm[i - 1], n) && n.t - firm[i - 1].t > 0.015));
    const essential = visible.filter((n, i) => {
      if (i === 0 || i === visible.length - 1 || n.role.role === 'anchor' || n.role.role === 'pulse')
        return true;
      const before = visible[i - 1],
        after = visible[i + 1];
      if (n.role.role === 'repeat') return false;
      if (before.key === after.key && after.t - before.t < 0.26) return false;
      return (
        after.t - n.t >= Math.min(0.2, 0.76 * pace) || (n.midi - before.midi) * (after.midi - n.midi) < 0
      );
    });
    // One outline stroke per gesture. Preserve room for its sustain; strip
    // ornament playback only in this derived stream, never in the source.
    const outline = essential.map(({ orn, tremSeg, grace, ...n }, i) => ({
      ...n,
      grace: false,
      dur: ms((essential[i + 1]?.t ?? limit) - n.t),
    }));
    const pivot = Math.min(visible.length - 1, Math.max(1, Math.ceil(visible.length * 0.55)));
    const gap = visible.length >= 3 ? visible[pivot].t : null;
    const cut = visible.findIndex((x) => x.t === gap);
    const question = gap == null ? [] : full.filter((n) => n.t < gap - 0.001);
    const duration = ms(Math.max(limit - first, full.at(-1).t - first + 0.12));
    const notesAt = visible.map((n, i) => ({
      ...n,
      answer: cut >= 0 && i >= cut,
      original: n.t,
      essential: essential.includes(n),
      x: (n.t - first) / duration,
    }));
    parts.push({
      first,
      end: ms(first + duration),
      duration,
      full,
      outline,
      question,
      gap,
      visible: notesAt,
      pace,
      count: parts.length + 1,
      line: firm[0].line,
    });
    start = stop;
  }
  let attacks = 0;
  for (let i = 0; i < rows.length - 1; i++) {
    const a = rows[i],
      b = rows[i + 1],
      gap = b.t - a.t;
    if (!a.grace && !isRoll(a, rows[i - 1])) attacks++;
    if (gap < 0.012 || isRoll(a, b)) continue;
    const line = a.line != null && b.line !== a.line;
    const breathHere = attacks >= 4 && gap >= breath && !a.grace;
    const long = attacks >= 9 && (gap >= pace || attacks >= 12);
    const bounds = rows[i].t - rows[start].t >= 7;
    const remainder = rows.length - i - 1;
    if ((line && attacks >= 2) || ((breathHere || long || bounds) && remainder >= 3)) {
      add(i + 1);
      attacks = 0;
    }
  }
  add(rows.length);
  return parts;
}

// Timing comes from the audio clock. The listener can switch versions
// mid-note without returning to the beginning of the phrase.
export function phrasePosition(phrase, elapsed, speed) {
  const t = Math.max(0, elapsed) * speed;
  const cycle = Math.max(0.01, phrase.duration + Math.min(0.8, Math.max(0.32, phrase.pace * 1.4)));
  const lap = Math.floor(t / cycle + 1e-10);
  const phase = Math.max(0, t - lap * cycle);
  const at = phrase.first + phase;
  let cur = 0;
  for (let i = 1; i < phrase.visible.length; i++) if (phrase.visible[i].t <= at + 0.00001) cur = i;
  return { at, lap, cycle, phase, cur, tail: phase >= phrase.duration };
}

// Compare a take only at the speed and on the line on which it was played.
// A constant offset fits the attack sequence. Avoid a false match based on
// one familiar note in a long take with repeated pitches.
export function matchTake(take, selection, phrase, speed) {
  if (
    !(take?.audio || take?.audioSize > 0) ||
    take.mode !== 'along' ||
    !Array.isArray(take.heard) ||
    take.songId !== selection.songId ||
    take.versionId !== selection.versionId ||
    take.passId !== selection.passId ||
    String(take.part) !== String(selection.line) ||
    Math.abs(take.speed - speed) > 0.001 ||
    !Number.isFinite(take.speed)
  )
    return null;
  const expected = phrase.visible;
  const played = take.heard.filter(
    (n) => Number.isFinite(n.midi) && Number.isFinite(n.t) && n.t >= 0 && !n.slid,
  );
  if (expected.length < 3 || played.length < 3 || played.length > 1500) return null;
  const close = (n, p) => Math.abs(n.midi - p.midi) < 0.45;
  const offsets = new Map();
  for (const n of expected)
    for (const p of played)
      if (close(n, p)) {
        const off = p.t - (n.t - phrase.first) / speed;
        if (off >= -0.015) {
          const bin = Math.round(off / 0.045);
          if (!offsets.has(bin)) offsets.set(bin, []);
          offsets.get(bin).push(off);
        }
      }
  const candidates = [...offsets.values()].sort((a, b) => b.length - a.length).slice(0, 14);
  let best = null,
    other = null;
  for (const cluster of candidates) {
    let off = median(cluster);
    const used = new Set(),
      errors = [],
      keys = new Set();
    for (const n of expected) {
      let ix = -1,
        dist = 0.095;
      for (let j = 0; j < played.length; j++) {
        if (used.has(j) || !close(n, played[j])) continue;
        const d = Math.abs(played[j].t - (n.t - phrase.first) / speed - off);
        if (d < dist) {
          dist = d;
          ix = j;
        }
      }
      if (ix >= 0) {
        used.add(ix);
        keys.add(n.key);
        errors.push(played[ix].t - (n.t - phrase.first) / speed);
      }
    }
    if (errors.length < Math.max(3, Math.ceil(expected.length * 0.68)) || keys.size < 2) continue;
    off = median(errors);
    const mad = median(errors.map((v) => Math.abs(v - off)));
    if (mad > 0.048 || off < -0.015) continue;
    const pick = { start: Math.max(0, off), matched: errors.length, spread: mad };
    if (!best || pick.matched > best.matched || (pick.matched === best.matched && mad < best.spread)) {
      if (best && Math.abs(best.start - off) > 0.16) other = best;
      best = pick;
    } else if (Math.abs(best.start - off) > 0.16 && (!other || pick.matched > other.matched)) other = pick;
  }
  if (other && best && other.matched >= best.matched && other.spread <= best.spread + 0.015) return null;
  return best;
}

export function lineSpans(phrase, spans) {
  return (spans || []).filter((s) => s.way && s.t0 >= phrase.first - 0.02 && s.t1 <= phrase.end + 0.02);
}
