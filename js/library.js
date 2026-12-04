// The song library. Add a song: put its file in js/songs/ and list it in SONGS.
import { NOTES } from './notes.js';
import hobEih from './songs/hob-eih.js';
import ahibAlLail from './songs/ahib-al-lail.js';
import hobMinTihib from './songs/hob-min-tihib.js';
import warmups from './songs/warmups.js';
import maqamat from './songs/maqamat.js';
import drills from './songs/drills.js';
import firstTunes from './songs/first-tunes.js';

export const SONGS = [hobEih, ahibAlLail, hobMinTihib, maqamat, drills, firstTunes, warmups];   // exercises: maqamat on home (home: true), warm-ups via Daily

// A simplified version for learning: the measured notes of one pass with the quick notes and
// repeated picks left out, at an even pace (last note of each line held twice as long).
function simplified(fromVersion) {
  const p = fromVersion.passes[0];
  const kept = p.notes.filter((n) => n[3] !== 'g');   // repeats are melody too
  const out = []; let t = 0;
  kept.forEach((n, k) => {
    out.push([+t.toFixed(3), n[1], n[2]]);
    const lastOfLine = k + 1 === kept.length || kept[k + 1][2] !== n[2];
    t += lastOfLine ? 1.4 : 0.7;
  });
  return {
    id: 'simple', name: 'Simple', about: `${fromVersion.name}'s notes without the extras, at an even pace.`,
    source: `Simplified from ${fromVersion.name}'s measured notes.`,
    passes: [{ id: 'p1', title: 'First time', end: +t.toFixed(3), notes: out }],
  };
}
// Versions written only as notes (from note sheets) get an even pace: 0.7 s per note,
// 'key:2' = a long note (twice as long), and the last note of each line is held a little longer.
// They are marked paced: timing is not judged unless the player turns it on.
const BEAT = 0.7;
function pacedPass(v, id = 'p1') {
  const notes = []; let t = 0;
  // 'key:beats' (default 1 beat = 0.7 s; 0.5 = half a beat); '-:beats' is a rest (silence, no note).
  // v.beat sets the beat length in seconds for that version (tunes written with real rhythm).
  const beat = v.beat || BEAT;
  v.lines.forEach((line, li) => line.forEach((tok, k) => {
    const [key, mult] = tok.split(':');
    const prev = k > 0 ? line[k - 1].split(':')[0] : null;
    if (key !== '-') notes.push(prev === key ? [+t.toFixed(3), key, li + 1, 'r'] : [+t.toFixed(3), key, li + 1]);   // same note again = ×n
    t += beat * (mult === undefined ? 1 : +mult) + (k === line.length - 1 ? beat : 0);
  }));
  return { id, title: 'Whole part', end: +t.toFixed(3), notes };
}
// حب إيه "Main" is now its own version in js/songs/hob-eih.js (one recording, Mirror standard, 2026-11-26).
// The old hand-edited Main (Player 4 with the hole closed) failed the gate and was removed.
function prepare(s) {
  // exercises: each version is its own exercise, so its pass id is the version id (progress is kept per pass)
  for (const v of s.versions) if (v.lines && !v.passes) v.passes = [pacedPass(v, s.exercise ? v.id : 'p1')];
  if (!s.exercise && !s.versions.some((v) => v.id === 'simple')) {
    const simple = simplified(s.versions[0]); simple.paced = true;
    s.versions.splice(1, 0, simple);
  }
  return s;
}
for (const s of SONGS) prepare(s);
// My songs (js/my-songs.js): a song made on the phone from a recording, prepared like the built-in ones
export function addSong(s) {
  prepare(s);
  const k = SONGS.findIndex((x) => x.id === s.id); if (k >= 0) SONGS[k] = s; else SONGS.push(s);
  clearBuilt(); return s;
}
export function removeSong(id) { const k = SONGS.findIndex((x) => x.id === id); if (k >= 0) SONGS.splice(k, 1); clearBuilt(); }

// Songs the owner asked for that still need a video to transcribe (shown in the song list).
export const WANTED = [
  { title: 'نساي', titleEn: 'Nassay', artist: 'Abadi Al Johar' },
  { title: 'سكة طويلة', titleEn: 'Sikka Tawila', artist: 'Abadi Al Johar' },
  { title: 'يوم كنتي', titleEn: 'Yom Kenti', artist: 'Khaled Abdulrahman' },
];

// Expand a pass into note objects the app uses. mainOnly drops decorations ('g') only;
// each kept note then lasts until the next kept note.
let built = new WeakMap(), builtMain = new WeakMap();
// when the oud's strings change (Settings), notes are placed again: forget built passes
export function clearBuilt() { built = new WeakMap(); builtMain = new WeakMap(); }
// A practice song made by the app (Your hard notes, 2026-11-27): prepared like the built-in ones, then listed in SONGS
// (replacing an older copy with the same id).
export function useSong(s) {
  for (const v of s.versions) if (v.lines) v.passes = [pacedPass(v, s.exercise ? v.id : 'p1')];
  const k = SONGS.findIndex((x) => x.id === s.id); if (k >= 0) SONGS[k] = s; else SONGS.push(s);
  clearBuilt(); return s;
}
export const TREM_GROUP = true;
export function buildPass(p0, mainOnly = false) {
  const cache = mainOnly ? builtMain : built;
  if (cache.has(p0)) return cache.get(p0);
  // "Main notes only" hides decorations ('g') but keeps repeated picks ('r'): repeats are the rhythm of the
  // song (فا ×4), and removing them made every song sound wrong and off-time (owner, 2026-11-22).
  // levels (made songs since 2026-12-01): each note's strength in dB, one per note, played as its gain; a song without
  // levels plays every note at one strength, as before
  const lv = p0.levels, keepNote = (n) => !mainOnly || n[3] !== 'g';
  const p = mainOnly ? { ...p0, notes: p0.notes.filter(keepNote), levels: lv && lv.filter((_, i) => keepNote(p0.notes[i])) } : p0;
  const list = p.notes.map(([t, key, line, flag], i) => {
    const next = i + 1 < p.notes.length ? p.notes[i + 1][0] : p.end;
    if (!NOTES[key]) throw new Error(`Unknown note key "${key}"`);
    const dur = +(next - t).toFixed(3);
    // quick: a real note, but so short that a phone mic may not catch it cleanly
    return { i, t, dur, key, line, grace: flag === 'g', rep: flag === 'r', quick: flag !== 'g' && dur < 0.16, ...NOTES[key],
      // held within -12..+8 dB here too (as js/upload-analyze.js writes them since .15): a song saved while .14 was live
      // can hold unbounded levels, and the player must stay safe whatever a saved song holds
      ...(p.levels && p.levels[i] != null ? { gain: +(0.9 * 10 ** (Math.max(-12, Math.min(8, p.levels[i])) / 20)).toFixed(4) } : {}) };
  });
  // the song as loud as with one strength (lead, 2026-12-01): with levels, every gain is scaled so that their power mean is
  // the one strength (0.9) every note had before; the steps between notes stay as measured
  if (p.levels) {
    const g = list.map((n) => n.gain ?? 0.9), k = 0.9 / Math.sqrt(g.reduce((s, x) => s + x * x, 0) / (g.length || 1));
    list.forEach((n, i) => { n.gain = +(g[i] * k).toFixed(4); });
  }
  // TREM_GROUP (2026-12-03, the owner: a tremolo shown as one group "xN tremolo"): a note inside a made song's tremolo
  // span (p.tremolo, song time, the span's own note) carries the span's number, so groupsOf keeps the span's strokes in
  // one group however close they are. A span from 'flow' (TREM_FLOW, js/upload-analyze.js: a passage that moves between
  // notes, its strokes each with their own key) marks no note: its written notes are shown and practised as written.
  if (TREM_GROUP && p.tremolo && p.tremolo.length) {
    p.tremolo.forEach((sp, k) => list.forEach((n) => { if (sp.from !== 'flow' && n.t >= sp.t0 - 0.03 && n.t <= sp.t1 + 0.03 && Math.abs(n.midi - sp.midi) < 0.3) n.tremSpan = k + 1; }));
  }
  const out = { id: p.id, title: p.title, end: p.end, notes: list, mainOnly };
  cache.set(p0, out);
  return out;
}

export function linesOf(notes) {
  const out = [];
  for (const n of notes) (out[n.line - 1] ||= []).push(n);
  return out.filter(Boolean);
}

// Group a note with the repeated picks that follow it: فا فا فا فا -> one group of 4; a tremolo's strokes -> one group
// (TREM_GROUP), shown as "×N tremolo" (xLabel).
export const xLabel = (g) => `×${g.count}${g.tremSpan && g.count > 2 ? ' tremolo' : ''}`;   // two strokes are just "×2" (lead, 2026-12-03)
export function groupsOf(notes) {
  const g = [];
  for (const n of notes) {
    const last = g[g.length - 1];
    if (last && last.key === n.key && (n.rep || (n.tremSpan && last.tremSpan === n.tremSpan))) { last.notes.push(n); last.count++; last.dur += n.dur; }
    else g.push({ ...n, notes: [n], count: 1 });
  }
  return g;
}
