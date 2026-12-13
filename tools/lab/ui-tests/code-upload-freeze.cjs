// The upload through the real file input: main-thread long tasks while it reads (EAR_WORKER: none over 1 s), and the
// saved song (notes of every pass, tremolo ways, The Ear's ratings) written to <out.json> to compare two builds.
// usage: PWMOD=<playwright> node tools/lab/ui-tests/code-upload-freeze.cjs <base url> <wav> <out.json>   (a private wav: never in git)
// exit 1 when the upload does not finish or a long task is over 1 s
const { chromium } = require(process.env.PWMOD || 'playwright');
const fs = require('fs');
const [BASE, wav, out] = process.argv.slice(2);
(async () => {
  const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, permissions: ['microphone'], serviceWorkers: 'block' });
  await ctx.addInitScript(() => {
    for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true');
    localStorage.setItem('oudcoach.oldUploadsGone', JSON.stringify({ n: 0, at: 1 }));
    window.__long = [];
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true }); } catch (_) {}
  });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto(BASE + '#/upload', { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  await page.evaluate(() => { window.__long = []; window.__T0 = performance.now(); });
  const t0 = Date.now();
  // tap responsiveness: every 2 s measure how long a no-op evaluate takes to come back (main thread busy = slow)
  const lags = [];
  await page.setInputFiles('#upFile', wav);
  let done = false;
  while (Date.now() - t0 < 540000) {
    await page.waitForTimeout(2000);
    const a = Date.now(); const txt = await page.evaluate(() => document.body.innerText); lags.push(Date.now() - a);
    if (/Practice line 1 ›|Open song and practice/.test(txt)) { done = true; break; }
    if (/could not be|stopped|too big/i.test(txt)) { console.log('error text'); break; }
  }
  const r = await page.evaluate(async () => {
    const recs = await new Promise((res) => { const q = indexedDB.open('oudcoach-mysongs', 1); q.onsuccess = () => { const t = q.result.transaction('songs').objectStore('songs').getAll(); t.onsuccess = () => res(t.result); }; q.onerror = () => res([]); });
    const rec = recs[0] || {};
    const reading = rec.log && rec.log.reading;
    return { T0: window.__T0, steps: rec.log && rec.log.steps, errors: rec.log && rec.log.errors, long: window.__long,
      notes: rec.song && rec.song.versions[0].passes.map((p) => p.notes),
      tremolo: reading && (reading.tremolo || []).map((s) => ({ t0: s.t0, way: s.way || null, ratings: s.ratings })),
      suggestions: reading && (reading.suggestions || []).map((c) => [c.kind, c.t, c.before, c.after, !!c.made]),
      earRefine: reading && reading.earRefine, tremWhole: reading && reading.tremWhole, levels: reading && reading.levels };
  });
  const L = r.long.filter((x) => x[0] >= r.T0).map((x) => x[1]);
  const res = { done, seconds: Math.round((Date.now() - t0) / 1000), longTasks: L.length, longTaskSec: +(L.reduce((a, b) => a + b, 0) / 1000).toFixed(1),
    worstLongMs: Math.max(0, ...L), over1s: L.filter((x) => x > 1000).length, over300: L.filter((x) => x >= 300).length,
    worstEvalLagMs: Math.max(...lags), steps: r.steps, errors: r.errors, errs,
    longTimeline: r.long.filter((x) => x[1] >= 300).map((x) => [+((x[0] - r.T0) / 1000).toFixed(1), x[1]]) };
  console.log(JSON.stringify(res));
  fs.writeFileSync(out, JSON.stringify({ ...res, notes: r.notes, tremolo: r.tremolo, suggestions: r.suggestions, earRefine: r.earRefine, tremWhole: r.tremWhole, levels: r.levels }));
  await browser.close();
  process.exit(done && res.over1s === 0 ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
