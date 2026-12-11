// Replay recordings through the lesson's own Listener (the app page, fake mic = the file) and save every onset it reports,
// strong and weak, with t (s from the start), midi, rise, lvl. Used to measure a Slowly rule on the owner's takes before it
// ships (lesson-wrongnote.cjs reads the output). Private audio stays outside git: pass paths as arguments.
// usage: node lesson-replay.cjs <out dir> <jobs> <wav> [<wav> ...]   (WAV, mono; real time, so keep each batch under 10 min)
const fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PWMOD || 'playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8864/';
const [out, jobs0, ...files0] = process.argv.slice(2);
const files = files0.map((f) => path.resolve(f));   // Chrome reads the fake mic file only by an absolute path
const jobs = +jobs0 || 2;
const durOf = (f) => { const b = fs.readFileSync(f); const rate = b.readUInt32LE(28); let o = 12; while (o < b.length - 8) { const id = b.toString('ascii', o, o + 4), n = b.readUInt32LE(o + 4); if (id === 'data') return n / rate; o += 8 + n; } return 60; };
async function one(file) {
  const dst = path.join(out, path.basename(file).replace(/\.wav$/, '.json'));
  if (fs.existsSync(dst)) return;
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${file}%noloop`, '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.grantPermissions(['microphone'], { origin: BASE.replace(/\/$/, '') });
  await ctx.addInitScript(() => { for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true'); });
  const p = await ctx.newPage();
  await p.goto(BASE + '#/settings'); await p.waitForTimeout(800);
  const secs = durOf(file);
  const ev = await p.evaluate(async (secs) => {
    const L = window.__coach.listener, ev = [];
    let t0 = null;
    const rec = (weak) => (n) => ev.push({ t: +(n.t - t0).toFixed(3), midi: +n.midi.toFixed(2), weak, rise: n.rise == null ? null : +n.rise.toFixed(1), lvl: n.lvl == null ? null : +n.lvl.toFixed(1), legato: !!n.legato, up: n.up ?? null, why: n.why || null, hold: n.hold == null ? null : +n.hold.toFixed(2), plucked: n.plucked ?? null, low: !!n.low });
    let fr = 0; L.onFrame = () => { fr++; }; L.onNote = rec(false); L.onWeak = rec(true);
    await L.start(); t0 = L.now();
    await new Promise((r) => setTimeout(r, (secs + 1.5) * 1000));
    L.stop(); if (!fr) ev.push({ noFrames: true }); return ev;
  }, secs);
  fs.writeFileSync(dst, JSON.stringify({ file: path.basename(file), secs, ev }));
  console.log(path.basename(file), secs.toFixed(1), 's', ev.length, 'onsets', ev.filter((e) => e.weak).length, 'weak');
  await b.close();
}
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const q = [...files];
  await Promise.all(Array.from({ length: jobs }, async () => { while (q.length) await one(q.shift()); }));
})();
