// MAQAM_SURE and MAQAM_FIRST (2026-12-24, Claude; SURE on since build 948, FIRST off; the owner: "no wrong maqam", a wrong name is worse than an honest
// "unsure"): a second, independent decider for the maqam's NAME beside js/maqam-name.js. No note is ever changed here.
// Why (measured on 54 songs written out by a teacher who states maqam and home himself): when the namer was sure and wrong,
// another maqam with nearly the SAME notes and another home stood beside it (Ajam on fa, Rast on fa or Nahawand on sol inside
// a Bayati on re): the home was wrong, not the notes. The other kind: a tuning error of a quarter of a half step moves the
// second or third step into the neighbour family.
// The second decider is a PROFILE: how often each degree of a maqam is played, ends a phrase and ends the piece (learned on
// those songs), how common the maqam and its home are there, and how well the pitches fit after the recording's own small
// tuning error (on home, 4th and 5th) is taken out. It gives every name a chance.
// MAQAM_SURE: "sure" only when both deciders give the same name and the family's own steps are measured (isSure). Where the
//   namer is sure, the second decider confirms it (KEEP). Where the namer is not sure, much more is asked (GAIN), and a
//   Bayati must come to rest on its home: a part of a Rast that rests on its second note reads as a Bayati with a high
//   chance. Rast, Sikah and Huzam are never sure: they share their notes. Not sure: a second name is always given.
// MAQAM_FIRST: a clip that does not rest on the namer's home and has SHORT notes or more takes the profile's name first.
// Known limits: a clip that stays on another maqam or home for its whole length is still named wrong; a Bayati whose second
// step is played a quarter of a half step low is a Kurd by its notes. The profile was always learned without the song it
// judged; the limits were chosen on these songs (left-out songs still gave a few new wrong names, most from one Rast song).
export const MAQAM_SURE = { ON: true, DEL: 0.3,
  KEEP: { Bayati: 0.85, Kurd: 0.7, Hijaz: 0.5, Ajam: 0.4, Saba: 0.5, Nahawand: 0.85 },   // the chance that keeps the namer's "sure"
  GAIN: { P: 0.85, P0: 0.7, NOTES: 60, ENDS: 4, HOME: 0.2 } };   // P0: the chance without how common; HOME: share of phrase ends on the home
export const MAQAM_FIRST = { ON: false, SHORT: 40 };
const SCALE = { Bayati: [0, 1.5, 3, 5, 7, 8, 10], Kurd: [0, 1, 3, 5, 7, 8, 10], Nahawand: [0, 2, 3, 5, 7, 8, 11], NahawandNat: [0, 2, 3, 5, 7, 8, 10], Ajam: [0, 2, 4, 5, 7, 9, 11],
  Rast: [0, 2, 3.5, 5, 7, 9, 10.5], Hijaz: [0, 1, 4, 5, 7, 8, 10], Saba: [0, 1.5, 3, 4, 7, 8, 10], Sikah: [0, 1.5, 3.5, 5.5, 7, 8.5, 10.5], Huzam: [0, 1.5, 3.5, 4.5, 7.5, 8.5, 10.5] };
// log shares per degree: H played, E phrase ends, L last note; pri: how common (few songs are pulled towards all songs)
const PROFILE = {
  Bayati: { H: [-1.732, -1.903, -1.651, -1.815, -2.029, -2.387, -2.345], E: [-1.229, -2.136, -1.8, -1.903, -2.148, -2.567, -2.507], L: [-0.222, -2.219, -4.114, -4.319, -4.695, -6.457, -2.995], pri: -0.725 },
  Kurd: { H: [-1.52, -1.895, -1.782, -1.986, -2.354, -2.209, -2.118], E: [-0.954, -2.367, -2.397, -2.089, -2.308, -2.652, -1.992], L: [-0.3, -2.608, -5.316, -2.452, -2.674, -5.04, -3.965], pri: -2.438 },
  Nahawand: { H: [-1.698, -1.939, -1.746, -1.772, -1.99, -2.333, -2.354], E: [-1.11, -2.009, -2.065, -2.114, -2.024, -2.594, -2.501], L: [-0.644, -1.483, -5.183, -1.582, -4.907, -4.907, -3.831], pri: -2.639 },
  NahawandNat: { H: [-1.698, -1.939, -1.746, -1.772, -1.99, -2.333, -2.354], E: [-1.11, -2.009, -2.065, -2.114, -2.024, -2.594, -2.501], L: [-0.644, -1.483, -5.183, -1.582, -4.907, -4.907, -3.831], pri: -2.639 },
  Ajam: { H: [-1.582, -1.98, -1.881, -1.929, -1.823, -2.345, -2.29], E: [-1.042, -2.233, -2.102, -2.09, -2.044, -2.602, -2.403], L: [-0.18, -2.69, -4.846, -3.274, -4.57, -4.57, -3.495], pri: -3.227 },
  Rast: { H: [-1.677, -1.71, -1.694, -1.887, -1.958, -2.515, -2.59], E: [-1.042, -1.723, -2.054, -2.449, -1.952, -2.9, -2.862], L: [-0.142, -2.831, -5.539, -3.125, -5.263, -5.263, -4.188], pri: -2.128 },
  Hijaz: { H: [-1.734, -2.019, -1.893, -1.598, -2.024, -2.232, -2.32], E: [-1.185, -2.297, -1.999, -1.657, -2.164, -2.653, -2.499], L: [-0.197, -2.321, -5.029, -3.456, -4.752, -4.752, -3.677], pri: -2.890 },
  Saba: { H: [-1.689, -1.864, -1.725, -1.841, -2.046, -2.331, -2.334], E: [-1.152, -2.06, -1.961, -2.031, -2.121, -2.554, -2.443], L: [-0.321, -2.18, -4.336, -2.763, -4.059, -4.059, -2.984], pri: -4.836 },
  Sikah: { H: [-1.722, -1.649, -1.694, -1.969, -2.26, -2.265, -2.329], E: [-1.365, -1.786, -1.917, -2.29, -2.259, -2.027, -2.383], L: [-0.832, -2.69, -4.846, -3.274, -4.57, -1.83, -1.272], pri: -3.227 },
  Huzam: { H: [-1.635, -1.602, -1.773, -2.042, -2.285, -2.187, -2.41], E: [-1.011, -2.047, -1.969, -2.319, -2.371, -2.471, -2.394], L: [-0.23, -2.467, -4.623, -3.051, -4.347, -4.347, -3.272], pri: -3.738 },
};
// how common each home is, from do in quarter tones
const HOME = [-2.05, -4.883, -4.883, -4.883, -0.913, -4.883, -4.883, -4.883, -4.883, -4.883, -3.784, -4.883, -4.883, -4.883, -2.05, -4.883, -4.883, -4.883, -2.05, -4.883, -4.883, -2.937, -4.883, -4.883];
const W = [0.929, 0.804, 0.577, 0.146, 0.699, 0.613];   // weights: fit, played, phrase ends, last note, how common, home
const HALF = new Set(['Sikah', 'Huzam']);   // a half-flat home: named second, never first
const pc = (x) => ((x % 12) + 12) % 12, shown = (f) => (f === 'NahawandNat' ? 'Nahawand' : f);
const mid = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; };
const CAND = Object.keys(SCALE).flatMap((f) => Array.from({ length: 12 }, (_, k) => ({ f, h: HALF.has(f) ? k + 0.5 : k })));

export function prepare(notes) {   // [{ t, midi, fine, opt }] -> [{ p, dur, end }]; end: a pause after it, a long note, or the last
  const N = notes.filter((n) => !n.opt && Number.isFinite(n.midi)).sort((a, b) => a.t - b.t);
  const M = N.map((n, i) => ({ dur: Math.min(i + 1 < N.length ? N[i + 1].t - n.t : 1, 2), p: Number.isFinite(n.fine) && Math.abs(n.fine - n.midi) < 0.8 ? n.fine : n.midi }));
  const usual = mid(M.map((n) => n.dur)) || 0.3;
  M.forEach((n, i) => { n.end = i === M.length - 1 || n.dur >= 0.45 || n.dur >= 2.2 * usual; });
  return M;
}
function measure(N) {   // per candidate name: misfit, degree counts, phrase-end counts, last degree
  return CAND.map((c) => {
    const S = SCALE[c.f], x = N.map((n) => pc(n.p - c.h)), an = [];
    for (const v of x) for (const q of [0, 5, 7]) if (S.includes(q)) { const e = v - q > 6 ? v - q - 12 : v - q; if (Math.abs(e) <= 0.4) an.push(e); }
    const del = an.length >= 4 ? Math.max(-0.35, Math.min(0.35, mid(an))) : 0, H = [0, 0, 0, 0, 0, 0, 0], E = [0, 0, 0, 0, 0, 0, 0];
    let cost = 0, last = 0;
    x.forEach((v, i) => {
      let b = 9, k = 0;
      for (let j = 0; j < 7; j++) { let e = Math.abs(v - del - S[j]); if (e > 6) e = 12 - e; if (e < b) { b = e; k = j; } }
      cost += Math.min(b, 0.6) ** 2; H[k]++; if (N[i].end) E[k]++; last = k;
    });
    return { c, del, cost: cost / N.length, H, E, last };
  });
}
// the chance of every name, best first: [{ f, h, p, del }]; common = false leaves out how common maqam and home are
function chances(N, R, common = true) {
  const n = Math.min(N.length, 60) / 10, dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
  const s = R.map((r) => { const q = PROFILE[r.c.f], ne = r.E.reduce((a, b) => a + b, 0) || 1;
    return -W[0] * r.cost * 40 * n + W[1] * dot(r.H, q.H) / N.length * n + W[2] * dot(r.E, q.E) / ne * Math.min(ne, 8) + W[3] * q.L[r.last] + (common ? W[4] * q.pri + W[5] * HOME[2 * r.c.h] : 0); });
  const top = Math.max(...s), e = s.map((v) => Math.exp(v - top)), sum = e.reduce((a, b) => a + b, 0), by = new Map();
  R.forEach((r, i) => { const f = shown(r.c.f), k = `${f} ${r.c.h}`, z = by.get(k), p = e[i] / sum; if (z) { z.p += p; if (r.cost < z.cost) { z.cost = r.cost; z.del = r.del; } } else by.set(k, { f, h: r.c.h, p, cost: r.cost, del: r.del }); });
  return [...by.values()].sort((a, b) => b.p - a.p);
}
// the signs of a name taken from the notes: its steps above the home's own pitch, its phrase ends
function signs(N, z) {
  const x = N.map((n) => pc(n.p - z.del - z.h)), off = mid(x.map((v) => (v > 6 ? v - 12 : v)).filter((v) => Math.abs(v) < 0.4)) || 0;
  const step = (a, b) => { const v = x.filter((d) => d > a && d < b); return [v.length, v.length ? mid(v) - off : null]; }, home = (v) => v < 0.45 || v > 11.55;
  const E = x.filter((_, i) => N[i].end), share = (g) => E.filter(g).length / E.length;
  return { s2: step(0.6, 2.4), s3: step(2.6, 4.4), eH: share(home), eD: share((v) => Math.abs(v - 10) < 0.45), nE: E.length };
}
// the family's own steps, measured (half steps above the home). gain: stricter, a step bent by a quarter of a half step
// (Kurd 1.25, Bayati 1.25) must not pass where the namer itself was not sure
function stepsAre(f, g, gain) {
  const [n2, s2] = g.s2, [n3, s3] = g.s3;
  if (f === 'Kurd') return n2 >= 3 && s2 <= (gain ? 1 : 1.08);
  if (f === 'Bayati') return n2 >= 3 && (gain ? s2 >= 1.36 && s2 <= 1.6 && g.eD <= g.eH / 2 : s2 >= 1.22 && s2 <= 1.7 && g.eD <= g.eH);   // eD: Rast's home, a whole step below, has the same notes and must not end phrases more
  if (f === 'Saba') return n2 >= 3 && s2 >= 1.15 && s2 <= 1.7;
  if (f === 'Hijaz') return n3 >= 2 && s3 >= 3.7;
  if (f === 'Ajam') return n3 >= 2 && s3 >= 3.75;
  if (f === 'Nahawand') return !gain && n3 >= 2 && s3 <= 3.25;
  return false;
}
function isSure(N, z, p0, g, live, rests) {
  const S = MAQAM_SURE, G = S.GAIN; if (Math.abs(z.del) > S.DEL || !(z.f in S.KEEP) || !stepsAre(z.f, g, !live)) return false;
  if (live) return z.p >= S.KEEP[z.f];
  return N.length >= G.NOTES && g.nE >= G.ENDS && z.p >= G.P && p0 >= G.P0 && g.eH >= G.HOME && (rests || z.f !== 'Bayati');
}
// m: the namer's answer { fam, tonic, or, sure, rests, why ... }; notes as it got them; nameOf(home) -> the tonic's name.
// Returns m itself when both switches are off or the clip is too short, else a copy with fam, tonic, label, sure, or, why.
export function judgeMaqam(m, notes, nameOf) {
  if (!m || (!MAQAM_SURE.ON && !MAQAM_FIRST.ON)) return m;
  const N = prepare(notes); if (N.length < 12) return m;
  const R = measure(N), Q = chances(N, R), plain = Q.filter((z) => !HALF.has(z.f)), same = (z, fam, tonic) => z.f === fam && nameOf(z.h) === tonic;
  const mk = (z) => ({ fam: z.f, tonic: nameOf(z.h), label: `${z.f} on ${nameOf(z.h)}` }), best = plain[0], agree = same(best, m.fam, m.tonic);
  const move = MAQAM_FIRST.ON && !agree && !m.rests && N.length >= MAQAM_FIRST.SHORT;
  const first = move ? mk(best) : { fam: m.fam, tonic: m.tonic, label: m.label };
  let sure = move ? false : m.sure;
  if (MAQAM_SURE.ON) { const p0 = chances(N, R, false).find((z) => z.f === best.f && z.h === best.h).p; sure = agree && Q[0] === best && isSure(N, best, p0, signs(N, best), m.sure, m.rests); }
  let or = null;
  if (!sure) or = move ? { fam: m.fam, tonic: m.tonic, label: m.label } : !agree ? mk(best) : mk(Q.find((z) => z !== best));
  if (!sure && !MAQAM_SURE.ON && !move) or = m.or;   // MAQAM_FIRST alone leaves every other answer as it was
  return { ...m, ...first, sure, or, judge: { p: +best.p.toFixed(3), agree, moved: move }, why: `${m.why}; profile: ${mk(best).label} (chance ${best.p.toFixed(2)})${agree ? ', the same name' : ''}` };
}
