// Builder 8b (2026-12-18): MADE melodies in the owner's eight maqams plus Huzam, for the maqam exam's "fresh-made" part.
// Why: the real exam is almost only Bayati and Kurd; no real Rast, Nahawand, Ajam, Saba or Sikah recording with a known
// maqam was found. These note lists are NOT real playing: a sayr-shaped random walk (rise from the home, wander, come
// down and rest on the home), measured-pitch noise, a tuning error. Scored apart, never claimed as real accuracy.
// The scales are the owner's video of the eight on the neck (Support/State/research/maqam-eight-on-the-neck-2026-12-18):
// Rast comes DOWN through si flat; Nahawand rises with si natural and falls with si flat; Sikah and Huzam rest on a
// half-flat home. Seeds fixed. usage: import { madeItems } (maqam_exam.mjs), or node maqam_made.mjs (prints a summary).
const UP = {
  Bayati: [0, 1.5, 3, 5, 7, 8, 10], Kurd: [0, 1, 3, 5, 7, 8, 10], Hijaz: [0, 1, 4, 5, 7, 8, 10], Saba: [0, 1.5, 3, 4, 7, 8, 10],
  Rast: [0, 2, 3.5, 5, 7, 9, 10.5], Nahawand: [0, 2, 3, 5, 7, 8, 11], Ajam: [0, 2, 4, 5, 7, 9, 11],
  Sikah: [0, 1.5, 3.5, 5.5, 7, 8.5, 10.5], Huzam: [0, 1.5, 3.5, 4.5, 7.5, 8.5, 10.5],
};
const DOWN = { ...UP, Rast: [0, 2, 3.5, 5, 7, 9, 10], Nahawand: [0, 2, 3, 5, 7, 8, 10] };
// the video's home (pitch class, do = 0) and two other usual homes
const HOMES = {
  Bayati: [2, 9, 7], Kurd: [2, 9, 7], Hijaz: [2, 9, 7], Saba: [2, 9, 7],
  Rast: [0, 7, 5], Nahawand: [0, 7, 2], Ajam: [0, 5, 10], Sikah: [3.5, 10.5, 8.5], Huzam: [3.5, 10.5, 8.5],
};
const SOLFA = ['do', 'doS', 're', 'miB', 'mi', 'fa', 'faS', 'sol', 'laB', 'la', 'si', 'siN'];
export const homeName = (h) => (h % 1 ? `${SOLFA[Math.ceil(h) % 12]}½b` : SOLFA[h]);
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function gauss(r) { return Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r()); }
// one melody: degrees (0 = home, 7 = octave) walked within [-3, 10]; phrases end on the home, the 3rd or the 5th; the last on the home
export function madeMelody(fam, home, seed, o = {}) {
  const r = rng(seed), base = 48 + home + (home >= 7 ? 0 : 12) - (o.low ? 12 : 0), tune = (r() - 0.5) * 0.3, noise = o.noise ?? 0.08;
  const pitch = (deg, dir) => { const S = dir < 0 ? DOWN[fam] : UP[fam], k = Math.floor(deg / 7), i = ((deg % 7) + 7) % 7; return base + 12 * k + S[i]; };
  const notes = []; let t = 0, deg = 0, prev = 0;
  const add = (d, dur) => { const dir = d - prev; prev = d; const p = pitch(d, dir); notes.push({ t: +t.toFixed(3), midi: p, fine: p + tune + noise * gauss(r), opt: false }); t += dur; };
  const phrases = o.phrases ?? 6;
  for (let ph = 0; ph < phrases; ph++) {
    const last = ph === phrases - 1, len = 6 + Math.floor(r() * 7);
    const goal = last ? 0 : [0, 2, 4, 0][Math.floor(r() * 4)];
    for (let k = 0; k < len; k++) {
      // rise early in the piece, come back down by its end
      const bias = ph < phrases / 2 ? 0.58 : 0.42, step = r() < 0.85 ? 1 : 2;
      deg += r() < bias ? step : -step; deg = Math.max(-3, Math.min(10, deg));
      add(deg, 0.15 + r() * 0.2);
    }
    // walk to the goal by step, then hold it
    while (deg !== goal) { deg += deg < goal ? 1 : -1; add(deg, 0.18 + r() * 0.15); }
    notes[notes.length - 1].fine = notes[notes.length - 1].fine; t += 0.6 + r() * 0.5;
  }
  return notes;
}
export function madeItems() {
  const out = [];
  for (const fam of Object.keys(UP)) HOMES[fam].forEach((h, hi) => {
    for (let s = 0; s < 2; s++) {
      const seed = 1000 * (Object.keys(UP).indexOf(fam) + 1) + 10 * hi + s;
      out.push({ id: `fmade__${fam}__${homeName(h)}__${s}`, src: 'fmade', group: `fmade-${fam}`, truth: { fam, home: homeName(h) }, notes: madeMelody(fam, h, seed), reader: null });
    }
  });
  return out;
}
if (process.argv[1] && process.argv[1].endsWith('maqam_made.mjs')) {
  const it = madeItems(); console.log(it.length, 'items'); for (const x of it.slice(0, 3)) console.log(x.id, x.notes.length, x.notes.slice(0, 4));
}
