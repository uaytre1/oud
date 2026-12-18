// A repeated pitch can still be audible between two real attacks. Only
// propose leaving a stroke out of required practice when both surrounding
// attacks are much stronger. Original notes and playback remain untouched.
import { NOTES } from './notes.js';
const SR = 22050;
const db = (x) => 10 * Math.log10(Math.max(1e-15, x));
const median = (v) => v.slice().sort((a, b) => a - b)[v.length >> 1] ?? 0;

// 2.54 ms blocks of the first and second difference. A real risha contact
// has a sharp change in the top end, even under an earlier ringing string.
function contact(y, t) {
  const power = [],
    high = [];
  const start = Math.round(t * SR),
    skip = 56;
  for (let block = -24; block <= 11; block++) {
    let a = 0,
      b = 0;
    for (let j = start + block * skip; j < start + (block + 1) * skip; j++) {
      const v = y[j] || 0,
        z = y[j - 1] || 0,
        q = y[j - 2] || 0;
      a += (v - z) ** 2;
      b += (v - 2 * z + q) ** 2;
    }
    power.push(db(a / skip));
    high.push(db(b / skip));
  }
  function edge(a) {
    let top = -Infinity;
    for (let j = 17; j < 34; j++)
      top = Math.max(top, median(a.slice(j, j + 3)) - median(a.slice(j - 7, j - 1)));
    return top;
  }
  return { peak: Math.max(...high.slice(19, 34)), edge: edge(high), rise: edge(power) };
}

export function quietRepeats(r, y) {
  const played = r.notes.map((n, i) => ({ n, i, t: n[0] })).filter((x) => x.n[3] !== 'g');
  const confirmed = (r.tremolo || []).filter((s) => s.way);
  const out = [];
  const measure = (x) => (x.contact ??= contact(y, (r.start || 0) + x.t));
  for (let i = 1; i + 1 < played.length; i++) {
    const now = played[i],
      prev = played[i - 1],
      next = played[i + 1];
    if (now.n[3] !== 'r' || now.n[4] || now.n[1] !== prev.n[1] || now.n[2] !== prev.n[2]) continue;
    if (
      next.t - now.t > 0.10001 ||
      next.t - now.t < 0.02 ||
      now.t - prev.t < 0.055 ||
      now.t - prev.t > 0.32
    )
      continue;
    if ((r.witnesses?.[now.i]?.rise ?? -Infinity) >= 3) continue;
    if (confirmed.some((s) => now.t >= s.t0 - 0.03 && now.t <= s.t1 + 0.03)) continue;
    const c = measure(now),
      a = measure(prev),
      b = measure(next);
    if (c.edge >= 4.5 || c.rise >= 4 || a.peak - c.peak < 9 || b.peak - c.peak < 9 || b.edge < 6)
      continue;
    const local = played.slice(Math.max(0, i - 6), i + 7).map((x) => measure(x).peak);
    if (median(local) - c.peak < 7) continue;
    out.push({
      index: now.i,
      t: now.t,
      key: now.n[1],
      untilNext: Math.round((next.t - now.t) * 1000),
      difference: Math.round(Math.min(a.peak, b.peak) - c.peak),
    });
  }
  return out;
}

// The complete arrangement is the source of truth. Derive a separate view
// and never modify a chart in place. All notes remains available.
const views = new WeakMap();
export function forPractice(raw) {
  if (!raw?.optionalRepeats?.length && !raw?.practiceTuning?.length) return raw;
  if (views.has(raw)) return views.get(raw);
  const optional = new Map((raw.optionalRepeats || []).map((x) => [x.index, x]));
  const choices = new Map((raw.practiceTuning || []).map((x) => [x.index, x]));
  const pass = {
    ...raw,
    notes: raw.notes.map((n, i) => {
      const entry = optional.get(i);
      if (entry && entry.key === n[1] && entry.t === n[0] && n[3] === 'r' && !n[4])
        return [...n.slice(0, 3), 'g', ...n.slice(4)];
      const x = choices.get(i);
      if (!x || x.key !== n[1] || x.t !== n[0] || n[3] === 'g' || n[4]) return n;
      const a = NOTES[n[1]],
        b = NOTES[x.to];
      if (
        !a ||
        !b ||
        !Number.isFinite(b.midi) ||
        b.string !== a.string ||
        !(b.midi > a.midi && b.midi - a.midi <= 0.51)
      )
        return n;
      return [n[0], x.to, ...n.slice(2)];
    }),
  };
  views.set(raw, pass);
  return pass;
}
