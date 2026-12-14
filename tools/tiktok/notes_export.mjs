// TikTok lesson layer: the notes of one pass, exactly as Listen plays them, with what the lesson screen shows for each.
// usage: node tools/tiktok/notes_export.mjs <song-id> <version-id> <pass-id> <outdir> [fps=30] [speed=1]
// speed < 1 is a slow lesson version: every time is divided by it (0.75 = 75 % speed), as Listen's speed control does
// Writes notes.json, notes.csv and line.txt. Nothing is guessed: times, names, strings and fingers come from
// js/library.js buildPass (the same data `node tools/plain/notes.mjs <song>` prints); the risha arrows and the FAST
// brackets follow js/app.js renderStrip (copied rule for rule below, with its comments' names); the octave tag is
// js/note-name.js octaveOf. The app is not changed.
import fs from 'node:fs';
const [song, ver, pass, out, fpsArg, speedArg, maxArg] = process.argv.slice(2);
const SPEED = +(speedArg || 1), MAX_S = +(maxArg || 0); // MAX_S > 0: only the notes that start within MAX_S s (a long pass cut at a note)
if (!out) { console.error('usage: notes_export.mjs <song> <version> <pass> <outdir> [fps]'); process.exit(1); }
const FPS = +(fpsArg || 30), SCALE_MM = 600;   // an oud's string length nut to bridge, about 600 mm (580-620 on most ouds)
const L = await import(new URL('../../js/library.js', import.meta.url));
// MYSONG=<song.json>: a song made from a video (the app's own format, as js/my-songs.js saves it and "Export my songs" exports it)
if (process.env.MYSONG) L.addSong(JSON.parse(fs.readFileSync(process.env.MYSONG, 'utf8')));
const { STRINGS } = await import(new URL('../../js/notes.js', import.meta.url));
const { octaveOf } = await import(new URL('../../js/note-name.js', import.meta.url));
const s = L.SONGS.find((x) => x.id === song), v = s.versions.find((x) => x.id === ver), p0 = v.passes.find((x) => x.id === pass);
const built0 = L.buildPass(p0), t00 = built0.notes[0].t;
const keep = MAX_S > 0 ? built0.notes.filter((n) => (n.t - t00) / SPEED < MAX_S) : built0.notes;
const built = keep === built0.notes ? built0 : { ...built0, notes: keep, end: keep[keep.length - 1].t + keep[keep.length - 1].dur };
const notes = built.notes, groups = L.groupsOf(notes);
const clean = (ar) => ar.replace(/[⁦-⁩]/g, '');

// js/app.js renderStrip: FAST_RELATIVE and the risha rule (a note with time before it is ↓; a note under 0.25 s after the
// one before takes the other stroke; a repeated pick goes ↓↑↓↑ and leaves the hand on ↑)
const tEnd = (g) => g.notes[g.notes.length - 1].t;
const gapAt = (k) => (k > 0 && groups[k].line === groups[k - 1].line ? groups[k].t - tEnd(groups[k - 1]) : null);
const gaps = groups.map((_, k) => gapAt(k)).filter((x) => x != null && x > 0).sort((a, b) => a - b);
const cut = gaps.length ? Math.min(0.25, 0.65 * gaps[gaps.length >> 1]) : 0.25;
const fast0 = (k) => (gapAt(k) != null && gapAt(k) < cut) || (k + 1 < groups.length && gapAt(k + 1) != null && gapAt(k + 1) < cut);
const busy = new Set();
for (const ln of new Set(groups.map((g) => g.line))) {
  const ks = groups.map((g, k) => k).filter((k) => groups[k].line === ln && !groups[k].grace);
  if (ks.length >= 4 && ks.filter(fast0).length > 0.75 * ks.length) busy.add(ln);
}
const fastAt = (k) => fast0(k) && !busy.has(groups[k].line);
let prevT = -9, prevStroke = 'up';
const rows = [], t0 = notes[0].t;
groups.forEach((g, k) => {
  const stroke = g.t - prevT < 0.25 ? (prevStroke === 'down' ? 'up' : 'down') : 'down';
  g.notes.forEach((n, j) => {
    const semis = n.midi - STRINGS[n.string - 1].midi;
    const ton = +((n.t - t0) / SPEED).toFixed(3), toff = +((n.t + n.dur - t0) / SPEED).toFixed(3);
    rows.push({ i: n.i, t_on: ton, t_off: toff, frame_on: Math.round(ton * FPS), name_ar: clean(n.ar), name_latin: n.key,
      name_en: n.name, midi: n.midi, string: n.string, finger: n.finger,
      fret_mm: n.finger ? +(SCALE_MM * (1 - 2 ** (-semis / 12))).toFixed(1) : 0,
      risha: g.count > 1 ? (j % 2 ? 'up' : 'down') : stroke, octave: octaveOf(n),
      repeat: j + 1, group: k, group_count: g.count, fast: !!(fastAt(k) && !g.grace), grace: !!n.grace, line: n.line });
  });
  prevStroke = g.count > 1 ? 'up' : stroke; prevT = tEnd(g);
});

const lineList = [...new Set(notes.map((n) => n.line))];
const meta = { song: s.id, song_ar: s.ar || s.title || '', version: v.id, pass: p0.id, pass_title: p0.title, fps: FPS,
  lead_in_s: 0, first_note_song_time_s: t0, end_s: +((built.end - t0) / SPEED).toFixed(3), speed: SPEED, lines_after_split: lineList,
  scale_mm: SCALE_MM, source: 'js/library.js buildPass (as tools/plain/notes.mjs); risha + fast: js/app.js renderStrip; octave: js/note-name.js octaveOf',
  strings_default: STRINGS.map((x) => `${x.n}=${x.name}`).join(', ') };
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(`${out}/notes.json`, JSON.stringify({ ...meta, notes: rows }, null, 1));
const cols = ['i', 't_on', 't_off', 'frame_on', 'name_ar', 'name_latin', 'string', 'finger', 'fret_mm', 'risha', 'octave', 'repeat', 'group', 'group_count', 'fast', 'grace', 'line', 'midi'];
fs.writeFileSync(`${out}/notes.csv`, [cols.join(','), ...rows.map((r) => cols.map((c) => r[c]).join(','))].join('\n') + '\n');
fs.writeFileSync(`${out}/line.txt`, [`song: ${s.id} (${meta.song_ar})`, `version: ${v.id} (${v.name})`,
  `pass: ${p0.id} "${p0.title}", the whole pass, song time ${t0}-${built.end} s (${(built.end - t0).toFixed(2)} s)`,
  `written lines in this pass: ${[...new Set(p0.notes.map((n) => n[2]))].join(', ')}; the app's lines after LINE_SPLIT: ${lineList.join(', ')}`,
  `notes: ${rows.length} (${rows.filter((r) => r.grace).length} heard-only), groups (chips): ${groups.length}`,
  'bars: this version has no bar numbers in the app data; times are seconds from the first note.', ''].join('\n'));
console.log(`${rows.length} notes, ${groups.length} chips, ${(built.end - t0).toFixed(2)} s, lines ${lineList.join(',')}`);
