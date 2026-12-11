// Tuner builder (round 2, 2026-12-12): the tuner's own engine (js/tuner.js analyzeFrame + StringTracker, 60 analyses a
// second through the app's filter chain) before / after a change. Ports the critics' benches (tuner_bench.mjs,
// tuner_bank.mjs, measure.mjs) into one short run:
//   synth  exact synthetic plucks, strings 1-6 at 0 / +7 / -15 cents: first reading, settled time, |error|
//   bank   his real open-string plucks (strings 1-4), from f32 copies of the pluck bank (private, never in git)
//   talk   30 s of talking / knocks with no oud: seconds with a live string shown (listening.md F7)
//   wav    the tuner critic's made WAVs (t1 ... t10): first reading, settled value
// usage: node tuner-engine.mjs <app dir> [--bank <dir with bank-s1..4.f32 + talk.f32 knock.f32>] [--wavs <dir>]
// Private audio stays outside the repo; this script only reads it.
import fs from 'node:fs'; import path from 'node:path';
const a = process.argv.slice(2), opt = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : null; };
const APP = a[0];
const { analyzeFrame, StringTracker, frameSize } = await import(path.resolve(APP, 'js/tuner.js'));
const sr = 48000, N = frameSize(sr), PHASE = +(process.env.PHASE || 0);   // PHASE (s): shifts the analysis frames, as the screen's frames fall anywhere
const q = (v, p) => { const s = [...v].sort((u, w) => u - w); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5);
function biquad(x, type, fc, rate = sr) {
  const w = 2 * Math.PI * fc / rate, c = Math.cos(w), s = Math.sin(w) / (2 * 0.7071), a0 = 1 + s;
  const b = type === 'lp' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : [(1 + c) / 2, -(1 + c), (1 + c) / 2];
  const a1 = -2 * c / a0, a2 = (1 - s) / a0, b0 = b[0] / a0, b1 = b[1] / a0, b2 = b[2] / a0, y = new Float32Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; }
  return y;
}
const chain = (x, rate = sr) => biquad(biquad(biquad(x, 'hp', 45, rate), 'lp', 1000, rate), 'lp', 1000, rate);
function pluck(midi, cents, secs) {
  const f0 = 440 * 2 ** ((midi + cents / 100 - 69) / 12), L = Math.round(secs * sr), x = new Float32Array(L);
  const ph = Array.from({ length: 25 }, () => rnd() * 6.28);
  for (let i = 0; i < L; i++) {
    const t = i / sr; let v = 0;
    for (let k = 1; k <= 24; k++) {
      const fk = k * f0 * Math.sqrt(1 + 0.00005 * k * k); if (fk > 5000) break;
      const cut = fk >= 150 ? 1 : (fk / 150) ** 2;
      v += cut * Math.sin(2 * Math.PI * fk * t + ph[k]) / k * Math.exp(-t * (0.9 + 0.25 * k));
    }
    x[i] = 0.3 * v * (1 - Math.exp(-t * 3000));
  }
  return x;
}
const mk = (arr) => arr.map(([n, midi]) => ({ n, midi, ar: '', name: '' }));
const DEF = mk([[1, 60], [2, 55], [3, 50], [4, 45], [5, 43], [6, 41]]), DOFA = mk([[1, 60], [2, 55], [3, 50], [4, 45], [5, 41], [6, 36]]);
const pad = (x, pre = 0.3, post = 0.2) => { const y = new Float32Array(Math.round((pre + post) * sr) + x.length); y.set(x, Math.round(pre * sr)); return y; };
function run(y, strings, want, t0 = 0.3) {
  const tr = new StringTracker(strings); let first = null, settledAt = null, settled = null, wrong = 0, liveT = 0, voice = 0;
  for (let t = PHASE; t < y.length / sr - 0.01; t += 1 / 60) {
    const end = Math.round(t * sr); if (end < N) continue;
    tr.push(analyzeFrame(y.subarray(end - N, end), sr), t); tr.tick(t); const v = tr.view; if (tr.voiceAt != null && tr.voiceAt === tr.onsetT) voice = 1;
    if (v.mode === 'live' && v.string) { liveT += 1 / 60; if (want && v.string.n !== want.n) wrong++; else if (first == null) first = t - t0; }
    if (want && v.settled != null && v.string && v.string.n === want.n) { settledAt ??= t - t0; settled = v.settled; }
  }
  return { first: first == null ? null : +first.toFixed(2), settledAt: settledAt == null ? null : +settledAt.toFixed(2),
    err: settled == null || !want ? null : +(settled - want.cents).toFixed(1), wrong, liveS: +liveT.toFixed(1), voice };
}
const summary = (name, R) => {
  const ok = R.filter((r) => r.err != null), fr = R.filter((r) => r.first != null);
  console.log(`== ${name}: settled ${ok.length}/${R.length}; first reading median ${q(fr.map((r) => r.first), 0.5)} s max ${Math.max(...fr.map((r) => r.first))};` +
    ` settled at median ${q(ok.map((r) => r.settledAt), 0.5)} s max ${Math.max(...ok.map((r) => r.settledAt))}; |err| median ${q(ok.map((r) => Math.abs(r.err)), 0.5)} max ${Math.max(...ok.map((r) => Math.abs(r.err)))} c; wrong-string frames ${R.reduce((s, r) => s + r.wrong, 0)}; plucks taken for a voice ${R.reduce((s, r) => s + (r.voice || 0), 0)}`);
};
// synth
{
  const R = [];
  for (const S of [DOFA]) for (const s of S) for (const cents of [0, 7, -15]) R.push(run(chain(pad(pluck(s.midi, cents, 3))), S, { n: s.n, cents }));
  summary('synth (strings 1-6, 0/+7/-15 c)', R);
}
const BANK = opt('--bank');
if (BANK) {
  const B = JSON.parse(fs.readFileSync(path.join(APP, 'media/plucks/plucks.json'))), rate = B.rate, open = { 1: 60, 2: 55, 3: 50, 4: 45 }, R = [], vals = [];
  for (const s of B.samples) {
    if (open[s.course] !== s.pitch) continue;
    const b = fs.readFileSync(path.join(BANK, `bank-s${s.course}.f32`)), all = new Float32Array(b.buffer, b.byteOffset, b.length / 4);
    const k = sr / rate, o = Math.round(s.offset * k), L = Math.round(s.frames * k), pre = Math.round(0.3 * sr);
    const x = new Float32Array(pre + L + Math.round(0.2 * sr)); x.set(all.subarray(o, o + L), pre);
    const r = run(chain(x), DEF, { n: s.course, cents: 0 }); R.push(r); vals.push(`s${s.course}:${r.err}`);
  }
  summary('bank (his real plucks, strings 1-4; err = settled value)', R);
  console.log('   settled values', vals.join(' '));
  for (const f of ['talk', 'talk_room_quiet', 'knock']) {
    const p = path.join(BANK, f + '.f32'); if (!fs.existsSync(p)) continue;
    const b = fs.readFileSync(p), x = new Float32Array(b.buffer, b.byteOffset, b.length / 4);
    const r = run(chain(x), DEF, null);
    console.log(`== ${f} (${(x.length / sr).toFixed(0)} s, no oud): a live string shown ${r.liveS} s`);
  }
}
const WAVS = opt('--wavs');
if (WAVS) {
  for (const f of fs.readdirSync(WAVS).filter((n) => /^t\d+.*\.wav$/.test(n)).sort()) {
    const b = fs.readFileSync(path.join(WAVS, f)); let p = 12, rate = 48000, data = null;
    while (p < b.length) { const id = b.toString('ascii', p, p + 4), n = b.readUInt32LE(p + 4); if (id === 'fmt ') rate = b.readUInt32LE(p + 12); if (id === 'data') { data = b.subarray(p + 8, p + 8 + n); break; } p += 8 + n + (n & 1); }
    if (rate !== sr) { console.log(f, 'rate', rate, 'skipped'); continue; }
    const x = new Float32Array(data.length / 2); for (let i = 0; i < x.length; i++) x[i] = data.readInt16LE(2 * i) / 32768;
    const tr = new StringTracker(DEF), y = chain(x); let first = null, setT = null, live = 0; const sets = [];
    let lastOn = -1;
    for (let t = 0; t < y.length / sr - 0.01; t += 1 / 60) {
      const end = Math.round(t * sr); if (end < N) continue;
      tr.push(analyzeFrame(y.subarray(end - N, end), sr), t); tr.tick(t); const v = tr.view;
      if (v.mode === 'live' && v.string) { live++; first ??= t; }
      if (v.settled != null) { setT ??= t; if (tr.onsetT !== lastOn) { lastOn = tr.onsetT; sets.push([v.string ? v.string.n : 0, 0]); } sets[sets.length - 1][1] = +v.settled.toFixed(1); }
    }
    console.log(`   ${f}: first live ${first && first.toFixed(2)} s, first settled ${setT && setT.toFixed(2)} s, live ${(live / 60).toFixed(1)} s, settled per pluck ${sets.map((s) => `s${s[0]}:${s[1]}`).join(' ')}`);
  }
}
