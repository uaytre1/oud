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

// ---- cards and pages for the video's card bar (owner, 2026-12-15, after the critique) ----
// CARDS: the app's groups, but two neighbouring groups of the same note (name, string, finger, octave) are ONE card with
// ×N, unless a phrase rest and a line end lie between them. PAGES: the card bar shows one page at a time; a page is 3, 4 or 5 cards and
// breaks where the music breaks: at a rest (a gap well above the usual gap), at the app's line ends, and so that a motif
// that repeats shows as the same page again. A page stays on screen at least 1.2 s; the last page has at least 3 cards.
// Chosen by dynamic programming over every split (the best total score), so the same song always gives the same pages.
const byGroup = [];
rows.forEach((r) => { (byGroup[r.group] ||= []).push(r); });
const gFirst = (g) => g[0].t_on, gLast = (g) => g[g.length - 1].t_on;
const gapsOn = byGroup.slice(1).map((g, k) => gFirst(g) - gLast(byGroup[k])).filter((x) => x > 0).sort((a, b) => a - b);
const MED = gapsOn.length ? gapsOn[gapsOn.length >> 1] : 0.3;
const REST = Math.max(0.45, 1.6 * MED); // a gap this long is a phrase rest
const same = (a, b) => a[0].name_ar === b[0].name_ar && a[0].string === b[0].string && a[0].finger === b[0].finger && a[0].octave === b[0].octave;
// a group of one note picked again is split where a phrase rest AND a line end lie inside it (the app may join the note that ends one
// phrase with the same note starting the next: «... ري دو | دو ري مي♭ صول»)
const split = [];
for (const g of byGroup) {
  let cur = [g[0]];
  for (let q = 1; q < g.length; q++) { if (g[q].t_on - g[q - 1].t_on >= REST && g[q].line !== g[q - 1].line) { split.push(cur); cur = []; } cur.push(g[q]); }
  split.push(cur);
}
const cards = [];
for (const g of split) {
  const last = cards[cards.length - 1];
  if (last && same(last, g) && !(gFirst(g) - gLast(last) >= REST && g[0].line !== last[last.length - 1].line)) last.push(...g); else cards.push([...g]);
}
const N = cards.length, END = rows[rows.length - 1].t_off;
const cFirst = (k) => cards[k][0].t_on, cLast = (k) => cards[k][cards[k].length - 1].t_on;
// how strongly the music breaks after card k (0 = none): the rest's length against the usual gap, plus a line end
const brk = (k) => {
  if (k >= N - 1) return 1.5;
  const g = (cFirst(k + 1) - cLast(k)) / MED;
  return Math.min(2, Math.max(0, (g - 1) / 1.5)) + (cards[k + 1][0].line !== cards[k][0].line ? 0.35 : 0);
};
const SIZE = { 3: -0.2, 4: 0, 5: -0.1 };
const names = (i, j) => cards.slice(i, j).map((c) => `${c[0].name_ar}/${c[0].string}`).join(' ');
const pageScore = (i, j) => {
  const s = j - i;
  let v = (SIZE[s] ?? (N < 3 ? 0 : -99)) + brk(j - 1);
  for (let k = i; k < j - 1; k++) v -= 0.8 * brk(k); // a rest inside a page splits a phrase across the swap
  for (let k = i; k < j - 1; k++) if (same(cards[k], cards[k + 1])) v -= 6; // never two identical cards side by side on one page
  const dur = (j < N ? cFirst(j) : END) - (i === 0 ? 0 : cFirst(i));
  if (dur < 1.2) v -= 12; // too short to read outweighs every other wish (2026-12-15: 03 and 05 had such pages)
  // the next page must be on screen 0.25 s before its first note, after this page's last card has sounded 0.08 s: a
  // break needs a gap of 0.33 s or more (critique round 2: two v01 cuts came only 0.1 s ahead)
  if (j < N && cFirst(j) - cLast(j - 1) < 0.33) v -= 1.2;
  // after a break with no gap, the video may carry the sounding card onto this page (one more card): keep it to 4
  if (i > 0 && cFirst(i) - cLast(i - 1) < 0.33 && s === 5) v -= 3;
  return v;
};
let pageStarts = [0];
if (N > 5) {
  const best = new Map(); // key `${j},${i}` -> { v, prev }: cards [0, j) split, the last page starting at i
  for (let j = 3; j <= N; j++) for (let i = Math.max(0, j - 5); i <= j - 3; i++) {
    const own = pageScore(i, j);
    if (i === 0) { best.set(`${j},0`, { v: own, prev: -1 }); continue; }
    let top = null;
    for (let p = Math.max(0, i - 5); p <= i - 3; p++) {
      const b = best.get(`${i},${p}`); if (!b) continue;
      const v = b.v + own + (names(p, i) === names(i, j) ? 0.6 : 0); // the same motif again: the same page again
      if (!top || v > top.v) top = { v, prev: p };
    }
    if (top) best.set(`${j},${i}`, top);
  }
  let end = N, start = null, top = -Infinity;
  for (let i = N - 5; i <= N - 3; i++) { const b = best.get(`${N},${i}`); if (b && b.v > top) { top = b.v; start = i; } }
  pageStarts = [];
  while (start != null && start >= 0) { pageStarts.unshift(start); const b = best.get(`${end},${start}`); end = start; start = b.prev >= 0 ? b.prev : (start === 0 ? null : null); if (b.prev < 0) break; }
  if (pageStarts[0] !== 0) pageStarts.unshift(0);
}
cards.forEach((c, k) => {
  const page = pageStarts.filter((s) => s <= k).length - 1, pEnd = page + 1 < pageStarts.length ? pageStarts[page + 1] : N;
  c.forEach((r, q) => Object.assign(r, { card: k, card_count: c.length, card_pick: q + 1, page, page_size: pEnd - pageStarts[page] }));
});

const lineList = [...new Set(notes.map((n) => n.line))];
const meta = { song: s.id, song_ar: s.ar || s.title || '', version: v.id, pass: p0.id, pass_title: p0.title, fps: FPS,
  lead_in_s: 0, first_note_song_time_s: t0, end_s: +((built.end - t0) / SPEED).toFixed(3), speed: SPEED, lines_after_split: lineList,
  scale_mm: SCALE_MM, source: 'js/library.js buildPass (as tools/plain/notes.mjs); risha + fast: js/app.js renderStrip; octave: js/note-name.js octaveOf',
  strings_default: STRINGS.map((x) => `${x.n}=${x.name}`).join(', ') };
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(`${out}/notes.json`, JSON.stringify({ ...meta, notes: rows }, null, 1));
const cols = ['i', 't_on', 't_off', 'frame_on', 'name_ar', 'name_latin', 'string', 'finger', 'fret_mm', 'risha', 'octave', 'repeat', 'group', 'group_count', 'card', 'card_count', 'page', 'page_size', 'fast', 'grace', 'line', 'midi'];
fs.writeFileSync(`${out}/notes.csv`, [cols.join(','), ...rows.map((r) => cols.map((c) => r[c]).join(','))].join('\n') + '\n');
fs.writeFileSync(`${out}/line.txt`, [`song: ${s.id} (${meta.song_ar})`, `version: ${v.id} (${v.name})`,
  `pass: ${p0.id} "${p0.title}", the whole pass, song time ${t0}-${built.end} s (${(built.end - t0).toFixed(2)} s)`,
  `written lines in this pass: ${[...new Set(p0.notes.map((n) => n[2]))].join(', ')}; the app's lines after LINE_SPLIT: ${lineList.join(', ')}`,
  `notes: ${rows.length} (${rows.filter((r) => r.grace).length} heard-only), groups (chips): ${groups.length}, cards: ${N}, pages: ${pageStarts.length}`,
  `pages (card bar): ${pageStarts.map((s0, b) => '[' + cards.slice(s0, pageStarts[b + 1] ?? N).map((c) => c[0].name_ar + (c.length > 1 ? '×' + c.length : '')).join(' ') + ']').join(' ')}`,
  'bars: this version has no bar numbers in the app data; times are seconds from the first note.', ''].join('\n'));
console.log(`${rows.length} notes, ${groups.length} chips, ${(built.end - t0).toFixed(2)} s, lines ${lineList.join(',')}`);
