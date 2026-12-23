// The raw and tremolo reports must key the same reader. Keep this separate
// from score.mjs, which calls the tremolo report using top-level await.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
export const readerFiles = [
  'js/upload-analyze.js', 'js/notes.js', 'js/oud-gate.js',
  'js/align-reading.js', 'js/alternating-rolls.js', 'js/doubled-strokes.js',
  // the maqam namer and the key witness are imported by the reader and change its result (2026-12-18, the judge: without
  // them a switch flipped in either module silently reused the saved results of the reader before the flip)
  'js/maqam-name.js', 'js/key-witness.js',
  // LATE_STROKES (2026-12-19, Builder 12): imported by the reader with Builder 5's namer
  'js/late-strokes.js', 'js/repick.js', 'js/unsure-witness.js', 'js/unsure-keep.js', 'js/shade-run.js',
  'tools/lab/analyze_recording.mjs', 'media/crepe-tiny.bin',
];
export function analyzerHash() {
  const h = createHash('sha1');
  for (const path of readerFiles) h.update(readFileSync(new URL('../../../' + path, import.meta.url)));
  return h.digest('hex').slice(0, 10);
}
