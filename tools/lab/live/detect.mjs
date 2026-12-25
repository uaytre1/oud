// The stock detector (js/detector-worklet.js, never changed) run in Node on a sound file: the same messages the phone's audio
// thread would post, with the moment each one leaves it. For tools/lab/live/replay.cjs (the lesson replay in virtual time).
// usage: node tools/lab/live/detect.mjs <out folder> <file> [<file> ...]   writes <name>.json (the messages and where the sound is;
// the replay decodes the sound itself again when it needs it, so no second copy of a recording fills the disk)
// FFMPEG = the ffmpeg to use (default: ffmpeg on the PATH). Private sound stays outside git.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const SR = 48000;
const here = path.dirname(fileURLToPath(import.meta.url));
let Detector = null;
globalThis.AudioWorkletProcessor = class { constructor() { this.port = { postMessage: () => {} }; } };
globalThis.registerProcessor = (_, C) => { Detector = C; };
globalThis.sampleRate = SR; globalThis.currentFrame = 0; globalThis.currentTime = 0;
await import(pathToFileURL(path.join(here, '../../../js/detector-worklet.js')).href);

export function decode(file) {
  const b = execFileSync(process.env.FFMPEG || 'ffmpeg', ['-nostdin', '-v', 'error', '-threads', '1', '-i', file, '-vn', '-ar', String(SR), '-ac', '1', '-f', 'f32le', 'pipe:1'], { maxBuffer: 2 ** 29 });
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length >> 2) * 4));
}
// [[at, type, t, ...], ...]: at = seconds of sound the audio thread had seen when it posted the message
export function detect(x) {
  const out = [], d = new Detector(), r = (v, n) => +v.toFixed(n);
  d.port.postMessage = (m) => {
    const at = r((currentFrame + 128) / SR, 5);
    out.push(m.type === 'frame' ? [at, 'f', r(m.t, 5), r(m.f0, 3), r(m.conf, 4), r(m.db, 2)] : m.type === 'onset' ? [at, 'o', m.t, r(m.strength, 2), r(m.db, 2)] : [at, 'c', m.t, r(m.rise, 2)]);
  };
  const zero = new Float32Array(128);
  for (let i = 0; i < x.length; i += 128) {
    let b = x.subarray(i, i + 128); if (b.length < 128) { const c = new Float32Array(128); c.set(b); b = c; }
    globalThis.currentFrame = i; globalThis.currentTime = i / SR;
    d.process([[b]], [[zero]], {});
  }
  return out;
}
export function save(dir, name, x, src, more = {}) {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, name + '.json'), JSON.stringify({ src, secs: +(x.length / SR).toFixed(3), ...more, msgs: detect(x) }));
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [dir, ...files] = process.argv.slice(2);
  for (const f of files) {
    const name = path.basename(f).replace(/\.[a-z0-9]+$/i, '');
    if (fs.existsSync(path.join(dir, name + '.json'))) continue;
    const t = performance.now(), x = decode(f); save(dir, name, x, path.resolve(f));
    console.log(name, (x.length / SR).toFixed(1) + ' s', Math.round(performance.now() - t) + ' ms');
  }
}
