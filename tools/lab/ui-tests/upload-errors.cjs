// The upload's plain refusals (2026-12-11, upload worker; upload critic F1, F7): each file gets the right words.
// usage: PWMOD=<playwright> node tools/lab/ui-tests/upload-errors.cjs <dir with the critic's test files> [origin]
//   the dir holds bad-file.mp3 (a text file), no-audio.mp4 (a video with no sound track), short-1s.wav, silence-10s.wav,
//   noise-10s.wav (pink noise) and tones-10s.wav (pure sine tones): private test material, never in git.
const { execFileSync } = require('node:child_process'), path = require('node:path');
const [dir, origin = 'http://127.0.0.1:8861'] = process.argv.slice(2);
const want = {
  'bad-file.mp3': [/could not be read as sound/, /video/],          // [must match, must NOT match]
  'no-audio.mp4': [/This video has no sound/],
  'short-1s.wav': [/too short/],
  'silence-10s.wav': [/No oud picks found/],
  'noise-10s.wav': [/doesn't sound like solo oud/],
  'tones-10s.wav': [/doesn't sound like solo oud/],
};
let fails = 0;
for (const [f, [yes, no]] of Object.entries(want)) {
  let out;
  try { out = execFileSync(process.execPath, [path.join(__dirname, 'upload-run.cjs'), path.join(dir, f), origin]).toString(); } catch (e) { out = String(e.stdout || ''); }
  const r = JSON.parse(out.trim().split('\n').pop() || '{}'), ok = r.state === 'error' && yes.test(r.error) && !(no && no.test(r.error)) && !(r.errors || []).length;
  if (!ok) fails++;
  console.log(ok ? 'PASS' : 'FAIL', f.padEnd(16), `${r.seconds}s`, r.state, '|', r.error);
}
process.exit(fails ? 1 : 0);
