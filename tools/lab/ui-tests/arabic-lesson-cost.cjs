// The note-name pass (js/note-name.js) must not change what a lesson hears or judges, and must stay cheap while playing.
// Plays a WAV as the mic into Slowly (line 1 of حب إيه) and In time, and reports: the heard notes, the judged items, the
// time spent in MutationObserver callbacks (all of the app's observers; compare a build without the pass for its share).
// usage: PWMOD=<playwright> node tools/lab/ui-tests/arabic-lesson-cost.cjs <base-url> <wav> [seconds]
const { chromium } = require(process.env.PWMOD);
const [base, wav, secs0] = process.argv.slice(2);
const secs = +secs0 || 14;
(async () => {
  const out = {};
  for (const step of ['slow', 'time']) {
    const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream',
      `--use-file-for-fake-audio-capture=${wav}%noloop`, '--autoplay-policy=no-user-gesture-required'] });
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); await ctx.grantPermissions(['microphone']);
    await ctx.addInitScript(() => {
      const set = (k, x) => localStorage.setItem('oudcoach.' + k, JSON.stringify(x));
      set('song', 'hob-eih'); set('ver.hob-eih', 'player-4'); set('mig.main', 1); set('introSeen', true); set('mainOnly2', false);
      const MO = window.MutationObserver; window.__mo = { ms: 0, calls: 0, max: 0 };
      window.MutationObserver = class extends MO { constructor(cb) { super((l, o) => { const t = performance.now(); try { cb(l, o); } finally { const d = performance.now() - t; window.__mo.ms += d; window.__mo.calls++; window.__mo.max = Math.max(window.__mo.max, d); } }); } };
    });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(`${base}#/lesson/1/${step}`); await p.waitForTimeout(600);
    await p.evaluate(() => { window.__mo.ms = 0; window.__mo.calls = 0; window.__mo.max = 0; });
    await p.click('#mainBtn'); await p.waitForTimeout(secs * 1000);
    out[step] = await p.evaluate(() => {
      const c = window.__coach, r = c.lastResult;
      return { heard: c.notes.map((n) => `${n.t.toFixed(2)}:${n.midi.toFixed(1)}`).join(' '),
        judged: r ? r.items.map((it) => `${it.ref.ar.replace(/[⁦-⁩]/g, '')}=${it.status}`).join(' ') : (c.practice.waitMistakes || []).map((m) => m.expected + '<-' + m.heard).join(' '),
        wait: c.practice.list ? `${c.practice.wi}/${c.practice.list.length}` : null,
        observerMs: +window.__mo.ms.toFixed(1), calls: window.__mo.calls, maxMs: +window.__mo.max.toFixed(2) };
    });
    out[step].errors = errs.length;
    await b.close();
  }
  console.log(JSON.stringify(out, null, 1));
})();
