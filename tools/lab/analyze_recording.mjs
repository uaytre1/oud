// Run the website's recording analyzer from the Mac tools without a browser.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyze } from '../../js/upload-analyze.js';
import { pestoModel } from '../../js/pesto.js';
import { NOTES } from '../../js/notes.js';

const floatPCM = bytes => new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4);

export function analyzeRecording(file, progress) {
  const decode = rate => floatPCM(execFileSync('ffmpeg', [
    '-v', 'error', '-nostdin', '-i', file, '-vn', '-ac', '1', '-ar', String(rate), '-f', 'f32le', '-'
  ], { maxBuffer: 1 << 30 }));
  const weights = name => floatPCM(fs.readFileSync(new URL('../../media/' + name, import.meta.url)));
  const crepe = weights('crepe-tiny.bin');
  const pesto = pestoModel(weights('pesto/cqt.bin'), weights('pesto/model.bin'));
  return analyze(decode(22050), decode(32000), decode(44100), NOTES, progress, { y16: decode(16000), crepe, pesto });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = process.argv[2];
  if (!file) throw new Error('Choose an audio or video file.');
  let last = '';
  const result = analyzeRecording(file, (_, step) => {
    if (step !== last) { console.error(step); last = step; }
  });
  console.log(JSON.stringify({ ...result, midi: Object.fromEntries(Object.entries(NOTES).map(([k, n]) => [k, n.midi])) }));
}
