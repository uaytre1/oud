// For each Slowly take (mode wait) in a folder: the expected note groups the app waited for, built with the app's own
// code (buildPass, groupsOf; decorations left out; needPicks as js/app.js). Takes of versions that no longer exist
// are listed as skipped. usage: node tools/mirror2/take_expected.mjs <unzipped takes folder> > expected.json
import fs from 'node:fs'; import path from 'node:path';
const L = await import(new URL('../../js/library.js', import.meta.url));
const dir = process.argv[2]; const out = {}; const skipped = [];
const needPicks = (g) => 1 + (g.notes || []).slice(1).filter((x, i) => x.t - g.notes[i].t >= 0.15).length;
for (const f of fs.readdirSync(dir).filter((f) => /^oud-take-.*\.json$/.test(f)).sort()) {
  const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); const id = f.replace(/\.json$/, '');
  if (j.mode !== 'wait') continue;
  const s = L.SONGS.find((x) => x.id === j.songId); const v = s && s.versions.find((x) => x.id === j.versionId);
  const p0 = v && (v.passes.find((x) => x.id === j.passId) || (v.passes.length === 1 ? v.passes[0] : null));   // exercises renamed their one pass
  if (!p0) { skipped.push(`${id} (${j.songId} / ${j.versionId} / ${j.passId})`); continue; }
  const pass = L.buildPass(p0, !!j.mainOnly); const line = j.part === 'all' ? 'all' : +j.part;
  const sec = (line === 'all' ? pass.notes : pass.notes.filter((n) => n.line === line)).filter((n) => !n.grace);
  // candidate keys = every key of the whole version (all passes and lines): what the app knows while he plays
  const keys = [...new Set(v.passes.flatMap((q) => L.buildPass(q, false).notes.map((n) => n.key)))];
  out[id] = { groups: L.groupsOf(sec).map((g) => ({ key: g.key, midi: g.midi, picks: needPicks(g) })), keys };
}
console.error(`expected lists: ${Object.keys(out).length}; skipped ${skipped.length}: ${skipped.join(', ')}`);
console.log(JSON.stringify(out));
