// FINGERS_WHOLE check (teaching builder, 2026-12-12, critique teaching.md fix 3): no quarter-tone note in any lesson step of
// the path before the first بياتي stage (stage index 2). Prints each step with its quarter-tone notes; exit 1 if any.
// usage: node tools/lab/ui-tests/teaching-quarter.mjs
import { STAGES } from '../../../js/path.js';
import { SONGS, buildPass } from '../../../js/library.js';
import { isQuarter } from '../../../js/analyze.js';
let bad = 0;
STAGES.slice(0, 2).forEach((st, si) => {
  for (const s of st.steps) {
    if (s.kind !== 'lesson') continue;
    const song = SONGS.find((x) => x.id === s.song); if (!song) { console.log(`stage ${si + 1} ${s.id}: song ${s.song} not found`); continue; }
    const v = s.ver ? song.versions.find((x) => x.id === s.ver) : song.versions[0];
    const notes = (v.passes || []).flatMap((p0) => buildPass(p0).notes);
    const q = [...new Set(notes.filter((n) => isQuarter(n)).map((n) => n.ar))];
    if (q.length) bad++;
    console.log(`stage ${si + 1} ${s.id} (${s.song}/${s.ver || '-'}): ${notes.length} notes, quarter tones: ${q.length ? q.join(' ') : 'none'}`);
  }
});
console.log(bad ? `${bad} step(s) ask for a quarter tone before stage 3` : 'PASS: no quarter tone before stage 3');
process.exit(bad ? 1 : 0);
