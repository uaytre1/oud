// RHYTHM (step 3, the owner's order 68: "rhythm should be detected"): the إيقاع of an uploaded recording, read from every
// stroke's time (the reading's `strokes`, STROKES_OUT). The lead, 2026-12-19. Measured first (the team folder's
// Support/State/exam/rhythm/FINDINGS.md): the cycle right on 3 of 3 steady recordings; named right on 3 of 4, the fourth
// "not sure", none wrong.
// The cycle: in 8 s windows, the period in 0.55-2.6 s whose phase-folded strokes are most uneven, the median over windows.
// The name: strokes per cycle N (within 0.4 of a whole number, else not sure): 4 عربي, 3 عربي (the basic form), 5 مقسوم,
// 6 with even gaps نقازي (3 a beat), 6 uneven the five-stroke risha.
export const RHYTHM = { ON: true, WIN: 8, NEAR: 0.4, EVEN: 0.45, MIN_STROKES: 24, AGREE: 0.06, AGREE_SHARE: 0.6 };   // AGREE: a name is sure only when at least AGREE_SHARE of the windows find the same cycle (within 6 %)

const fold = (ts, P, slots = 24) => {
  const h = new Array(slots).fill(0);
  for (const t of ts) h[Math.floor(((t / P) % 1) * slots) % slots]++;
  return h;
};
const uneven = (ts, P, slots = 24) => {
  const h = fold(ts, P, slots), n = ts.length || 1, e = n / slots;
  return Math.sqrt(h.reduce((s, x) => s + (x - e) ** 2, 0) / slots) / e / Math.sqrt(slots - 1);
};
const median = (a) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[b.length >> 1] : null; };

export function readRhythm(strokes, opt = RHYTHM) {
  const T = (strokes || []).filter((t) => Number.isFinite(t)).sort((a, b) => a - b);
  if (!opt.ON || T.length < opt.MIN_STROKES) return null;
  const best = [];
  for (let a = T[0]; a + opt.WIN <= T[T.length - 1] + 0.01; a += opt.WIN / 2) {
    const W = T.filter((t) => t >= a && t < a + opt.WIN).map((t) => t - a);
    if (W.length < 8) continue;
    let top = -1, at = null;
    for (let ms = 550; ms <= 2600; ms += 5) { const c = uneven(W, ms / 1000); if (c > top) { top = c; at = ms / 1000; } }
    best.push(at);
  }
  const P = median(best);
  if (!P) return null;
  const agree = best.filter((x) => Math.abs(x - P) <= opt.AGREE * P).length / best.length;   // the cycle must hold across the recording
  const per = T.length / ((T[T.length - 1] - T[0]) / P), N = Math.round(per), near = Math.abs(per - N) <= opt.NEAR && agree >= opt.AGREE_SHARE;
  const ioi = []; for (let i = 1; i < T.length; i++) { const g = T[i] - T[i - 1]; if (g >= 0.03 && g <= P) ioi.push(g); }
  const mean = ioi.reduce((s, g) => s + g, 0) / (ioi.length || 1);
  const cv = ioi.length ? Math.sqrt(ioi.reduce((s, g) => s + (g - mean) ** 2, 0) / ioi.length) / mean : 0;
  let name = null, words = null;
  if (near && N === 4) { name = 'arabi'; words = 'عربي'; }
  else if (near && N === 3) { name = 'arabi'; words = 'عربي'; }
  else if (near && N === 5) { name = 'maqsum'; words = 'مقسوم'; }
  else if (near && N === 6 && cv < opt.EVEN) { name = 'naqqazi'; words = 'نقازي'; }
  else if (near && N === 6) { name = 'five'; words = 'الريشة الخماسية'; }
  return { cycle: +P.toFixed(3), perCycle: +per.toFixed(2), agree: +agree.toFixed(2), name, words, sure: !!name };
}
