// The "My takes" button on the Practice tab opens the takes sheet, on a phone, with many old and large saved takes
// (owner, 2026-12-02: "My takes button isn't working. I'm trying to press it."; the click handler had been lost in
// c8fdc8c). Also after a reload under the service worker. Run on loopback from the repo root:
//   PWMOD=<playwright module> node tools/lab/takes_button_test.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require(process.env.PWMOD || 'playwright');
const root = path.resolve(__dirname, '../..');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.m4a': 'audio/mp4', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png' };
(async () => {
  const server = http.createServer(async (req, res) => {
    const asset = new URL(req.url, 'http://localhost').pathname.replace(/^\/$/, '/index.html');
    const file = path.resolve(root, '.' + asset);
    if (!file.startsWith(root + path.sep)) { res.writeHead(404).end(); return; }
    try { const b = await fs.readFile(file); res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(b); }
    catch (_) { res.writeHead(404).end(); }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = 'http://localhost:' + server.address().port;
  let browser;
  try {
    browser = await chromium.launch();
    const ctx = await browser.newContext({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true });
    const p = await ctx.newPage(), errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.addInitScript(() => localStorage.setItem('oudcoach.introSeen', 'true'));
    await p.goto(url + '/#/practice');
    await p.waitForFunction(() => navigator.serviceWorker.controller);
    // 60 saved takes: lesson takes of every mode, Right hand takes, old ones missing fields, 6 with a 3 MB recording
    const n = await p.evaluate(async () => {
      const { takes } = await import('./js/takes.js');
      const now = Date.now(), modes = ['wait', 'along', 'free', 'step', 'time'];
      for (let i = 0; i < 60; i++) {
        const t = { id: 'test-' + i, at: now - i * 3600e3 * 7, song: 'حب إيه (Player 1)', partLabel: 'Line ' + (1 + i % 4),
          mode: modes[i % 5], score: { notes: 80, timing: 70 }, speed: 0.6 };
        if (i % 10 === 3) Object.assign(t, { kind: 'risha', mode: 'step', bpm: 60, score: { wrong: 1, strokes: 16 } });
        if (i % 10 === 7) { delete t.score; delete t.partLabel; delete t.speed; }          // an old take
        if (i % 10 === 5) t.audio = new Blob([new Uint8Array(3e6)], { type: 'audio/mp4' }); // a large recording
        await takes.save(t);
      }
      return (await takes.list()).length;
    });
    assert.equal(n, 60);
    for (const round of ['first load', 'after a reload under the service worker']) {
      if (round !== 'first load') { await p.reload(); await p.waitForFunction(() => navigator.serviceWorker.controller); }
      const btn = p.locator('#goTakes');
      await btn.scrollIntoViewIfNeeded();
      await btn.tap();
      await p.waitForFunction(() => !document.querySelector('#takesSheet').hidden, null, { timeout: 3000 })
        .catch(() => { throw new Error(`${round}: tapping My takes did not open the takes sheet`); });
      await p.waitForFunction(() => document.querySelectorAll('#history li.take').length === 30, null, { timeout: 5000 })
        .catch(async () => { throw new Error(`${round}: takes listed ${await p.locator('#history li.take').count()}, want 30`); });
      assert.equal(await p.locator('#history li.take .link', { hasText: 'Hear my take' }).count(), 3, `${round}: the 3 large recordings among the newest 30 have a play link`);
      assert.ok(await p.locator('#sendAll').isVisible(), `${round}: Send today's takes is shown`);
      await p.locator('#takesSheet [data-close]').tap();
      await p.waitForFunction(() => document.querySelector('#takesSheet').hidden, null, { timeout: 3000 });
    }
    assert.deepEqual(errors, []);
    console.log('PASS: My takes opens the sheet with 60 saved takes (old, large), on load and after a reload');
  } finally { if (browser) await browser.close(); server.close(); }
})().catch((e) => { console.error('FAIL:', e.message); process.exit(1); });
