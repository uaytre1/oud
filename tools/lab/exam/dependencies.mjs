// The raw and tremolo reports must key the same reader. Keep this separate
// from score.mjs, which calls the tremolo report using top-level await.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
export const readerFiles = [
  'js/upload-analyze.js', 'js/notes.js', 'js/oud-gate.js',
  'js/align-reading.js', 'js/alternating-rolls.js', 'js/doubled-strokes.js',
  'tools/lab/analyze_recording.mjs', 'media/crepe-tiny.bin',
];
export function analyzerHash() {
  const h = createHash('sha1');
  for (const path of readerFiles) h.update(readFileSync(new URL('../../../' + path, import.meta.url)));
  return h.digest('hex').slice(0, 10);
}
