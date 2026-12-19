// FAST_PICKS (2026-12-19, Builder 11, OFF): strokes in a fast passage that the pick finder passes over.
// Measured on the fast benchmark (made-dev, live 913, finger-wobble sets; tools/lab/exam/lost.mjs): of 348 missed true strokes,
// 156 have NO onset detector peak and 130 only ONE (the 2-of-3 rule turns them away); 267 of those 286 come under 90 ms after
// the stroke before (16-20 strokes a second). Each detector's bar is the mean of the 99 ms before a peak, so the stroke just
// played lifts it over the next one (docs/memory/songs-and-audio/upload-analyzer-map.md step 1, the known cause).
// The fix: a second look with every detector's threshold (delta) scaled by K, the same 2-of-3 agreement within 30 ms, kept
// only where the playing is already fast (the new pick lies within DENSE s after a pick of the first look) and at least GAP s
// from every pick. Measured on made-dev before any code (K 0.5, DENSE 0.15): 93 true missed strokes against 22 elsewhere and
// 7 on strokes already written. The new picks go through every later step (naming, witnesses, drops) like any pick.
// ON false: analyze() does not call it, every reading is exactly as before.
export const FAST_PICKS = { ON: false, K: 0.5, DENSE: 0.15, GAP: 0.035, TOL: 0.03, SURE: true };
// SURE (form 2, same night): on made-dev the first form added 123 picks: 65 right notes (21 sure, 44 heard-only), 18 wrong
// (16 heard-only), 8 extra (all heard-only); missed 348 -> 280 but wrong heard-only 38 -> 52 and extra heard-only 7 -> 13. The
// owner and the lead: extra and wrong notes must not rise. So with SURE a note that comes from an added pick and ends
// heard-only is not written (its pick stays a pick for every other step); only sure ones stay. SURE false = the first form.
// JUDGED (same night, fast benchmark on 913): form 2 on made-dev right 634 -> 648, missed 348 -> 340, wrong and extra not up;
// on the HELD half right 370 -> 365, missed 462 -> 470, wrong sure 76 -> 79, extra 39 -> 41; real wrong sure 3 -> 5; tremolo
// exam 34 -> 33. FAILED: stays off. The added picks re-cut the picks around them (naming windows, merges, tremolo spans).
// Next form: add the strokes LAST, on the finished notes, each named from its own new sound (Support/State/exam/strokes/ledger.md).

// env: the reader's envelopes; ts: the first look's picks (s, sorted); peaks(e, delta): the reader's peak picker;
// det: the reader's DETECTORS [[name, delta, latency]]; fps: frames a second. Returns the picks to add (s, sorted).
export function fastPicks(env, ts, peaks, det, fps, t1 = Infinity, o = FAST_PICKS) {
  const lists = det.map(([k, d, lat]) => peaks(env[k], d * o.K).map((i) => i / fps - lat).filter((t) => t >= 0 && t <= t1));
  const all = []; lists.forEach((L, i) => L.forEach((t) => all.push([t, i]))); all.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const used = new Array(all.length).fill(false), cand = [];
  for (let a = 0; a < all.length; a++) {
    if (used[a]) continue;
    const cl = [all[a]]; used[a] = true;
    for (let b = a + 1; b < all.length && all[b][0] - all[a][0] <= o.TOL; b++) if (!used[b] && !cl.some((c) => c[1] === all[b][1])) { cl.push(all[b]); used[b] = true; }
    if (new Set(cl.map((c) => c[1])).size >= 2) { const p = cl.filter((c) => c[1] === 0).map((c) => c[0]); cand.push(p.length ? p[0] : cl[0][0]); }
  }
  const out = [];
  for (const t of cand) {
    if (ts.some((q) => Math.abs(q - t) < o.GAP) || out.some((q) => Math.abs(q - t) < o.GAP)) continue;
    if (!ts.some((q) => t - q > 0 && t - q <= o.DENSE)) continue;
    out.push(t);
  }
  return out.sort((p, q) => p - q);
}

// SURE: the finished reading's heard-only notes that sit on an added pick (within 12 ms) are taken out, with the lists that
// stay aligned with the notes (levels, witnesses). Returns how many.
export function dropUnsureAdded(res, added) {
  if (!added.length || !res.notes) return 0;
  const st = res.start || 0, out = res.notes.map((n) => n[3] === 'g' && added.some((a) => Math.abs(st + n[0] - a) <= 0.012));
  const n = out.filter(Boolean).length; if (!n) return 0;
  for (const k of ['notes', 'levels', 'witnesses']) if (Array.isArray(res[k]) && res[k].length === out.length) res[k] = res[k].filter((_, i) => !out[i]);
  return n;
}
