// UNSURE_KEEP (2026-12-23, Claude; the owner: "find the problem exactly, what's ruining the upload feature accuracy").
// THE CAUSE, counted on 293 known notes (build 931): 31 of the reader's 60 mistakes are notes it heard, under the right name,
// and then wrote heard-only ('g', "unsure"), so the lesson leaves them out. This makes the ones sure whose evidence is as good
// as that of the notes the app already shows. It never adds, moves or renames a note.
// A heard-only note is kept as a sure one when ALL hold:
//   - its pitch is LOW or higher (low strings struck under a tune are really played, but are not the tune: 9 of 10 false ones);
//   - the reader's own pYIN names the written key (the sieve alone is no reason: right in 56 %, like the notes left out);
//   - the pitch measured straight from the sound sits within NEAR half steps of the written one (pitchOff);
//   - a pick of its own: the treble rises PICK dB within .016 s (hfRise);
//   - room: BEFORE s after the sure note before it (kept ones count) and AFTER s before the next, not inside a tremolo.
// Measured (team folder, exam/unsure-keep-2026-12-23): 29 recordings, judged by CREPE, which the rule never uses: 91 % of the
// kept notes agree on recordings 1-14 (search half) and 90 % of 163 on 15-29; the app's own sure notes 84 %, the notes left
// unsure 53 %. Known notes: two songs 233 -> 241 of 293, a printed page 112 -> 114 of 137, made clips +2, no right note lost.
// WRITE: into r.promoteAfter ({t, key, gap}), made after The Ear Pass by js/ear.js applyRestrikeAfter, which leaves a note
// unsure when a sure note then lies within `gap` s of it. ON false: analyze() does not call it, nothing changes.
export const UNSURE_KEEP = { ON: false, PICK: 6, BEFORE: 0.09, AFTER: 0.07, LOW: 48, NEAR: 0.35 };

const SR = 22050;
function level(y, a, n, f) {   // the strength of one frequency in y[a .. a+n), Hann window (a turning pointer: no sin or cos per sample)
  const cw = Math.cos(2 * Math.PI * f / SR), sw = Math.sin(2 * Math.PI * f / SR), ch = Math.cos(2 * Math.PI / n), sh = Math.sin(2 * Math.PI / n);
  let c = 1, s = 0, hc = 1, hs = 0, re = 0, im = 0;
  for (let i = 0; i < n; i++) { const v = (y[a + i] || 0) * (0.5 - 0.5 * hc); re += v * c; im -= v * s; let q = c * cw - s * sw; s = s * cw + c * sw; c = q; q = hc * ch - hs * sh; hs = hs * ch + hc * sh; hc = q; }
  return Math.hypot(re, im) / n;
}
// how far the pitch in t0..t1 sits from the sounding pitch m (half steps, -1..1): the comb of partials 1-6 that is strongest
export function pitchOff(y, t0, t1, m) {
  const w = Math.min(0.2, Math.max(0.06, t1 - t0)), n = Math.round(w * SR), a = Math.round(t0 * SR); let best = -1, at = 0;
  for (let i = -20; i <= 20; i++) { const d = i * 0.05; let v = 0; for (let h = 1; h <= 6; h++) v += level(y, a, n, 440 * 2 ** ((m + d - 69) / 12) * h) / Math.sqrt(h); if (v > best) { best = v; at = d; } }
  return at;
}
// y: the reader's 22050 Hz sound; res: the finished reading; appKeys: NOTES; A: { hfRise } from js/upload-analyze.js.
// Returns how many notes it lists in res.promoteAfter.
export function unsureKeep(y, res, appKeys, A, K = UNSURE_KEEP) {
  const N = res.notes || [], W = res.witnesses || [], list = res.promoteAfter = res.promoteAfter || []; if (N.length < 2 || W.length !== N.length) return 0;
  const st = res.start || 0, off = res.offset || 0, unsure = (n) => n.length > 3 && n[3] === 'g', trem = res.tremolo || []; let last = -9, made = 0;
  for (let i = 0; i < N.length; i++) {
    const n = N[i], t = n[0]; if (!unsure(n)) { last = t; continue; }
    const m = appKeys[n[1]] ? appKeys[n[1]].midi : null; if (m == null || m < K.LOW || n[4] || (W[i] || {}).pyin !== n[1] || t - last < K.BEFORE) continue;
    let j = i + 1; while (j < N.length && unsure(N[j])) j++;
    const room = j < N.length ? N[j][0] - t : 0.4; if (room < K.AFTER || trem.some((s) => t >= s.t0 - 0.03 && t <= s.t1 + 0.03)) continue;
    let pick = 0; for (const e of [-0.016, -0.008, 0, 0.008, 0.016]) pick = Math.max(pick, A.hfRise(y, st + t + e) ?? 0); if (pick < K.PICK) continue;
    if (Math.abs(pitchOff(y, st + t + 0.03, st + t + Math.max(0.1, Math.min(0.25, room) - 0.01), m + off)) > K.NEAR + 1e-9) continue;
    if (!list.some((p) => p.t === t && p.key === n[1])) list.push({ t, key: n[1], gap: K.AFTER }); last = t; made++;
  }
  return made;
}
