// The error screen (BOOT_ERROR in index.html) shows instead of a blank page, and never on a good start.
// Cases: a normal start; js/app.js with a syntax error; js/app.js missing (404); a deeper module that throws while
// loading; a browser without Array.prototype.at (old Safari); a start that is slow but works (the screen must go away).
// usage: PWMOD=<playwright> node tools/lab/ui-tests/code-boot-error.cjs [site dir, default: the repo] [--shots <dir>]
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const pw = require(process.env.PWMOD || 'playwright');
const args = process.argv.slice(2), shotsAt = args.indexOf('--shots'), SHOTS = shotsAt >= 0 ? args.splice(shotsAt, 2)[1] : null;
const ROOT = path.resolve(args[0] || path.join(__dirname, '../../..'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  let f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html';
  fs.readFile(f, (e, b) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(b); });
});

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await pw.chromium.launch();
  const fails = [];
  async function run(name, setup, expect) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
    await ctx.addInitScript(() => { for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true'); });
    const page = await ctx.newPage();
    if (setup) await setup(ctx, page);
    const t0 = Date.now();
    await page.goto(base, { waitUntil: 'load' }).catch(() => {});
    await page.waitForTimeout(expect.wait || 4500);
    const s = await page.evaluate(() => {
      const b = document.getElementById('bootError'), r = b.getBoundingClientRect(), btn = document.getElementById('bootErrorReload').getBoundingClientRect();
      return { shown: !b.hidden && r.height > 0, title: document.getElementById('bootErrorTitle').textContent, detail: document.getElementById('bootErrorDetail').textContent,
        screen: !!document.querySelector('section.screen:not([hidden]) h1, section.screen:not([hidden]) .btn') && !!window.__coach && typeof window.__coach.practice === 'object', btnH: Math.round(btn.height) };
    });
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `code-boot-error-${name.replace(/\W+/g, '-')}.png`) });
    const ok = s.shown === expect.shown && (expect.shown || s.screen) && (!expect.title || expect.title.test(s.title)) && (!expect.detail || expect.detail.test(s.detail)) && (!s.shown || s.btnH >= 44);
    console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: error screen ${s.shown ? 'shown' : 'hidden'}, app started ${s.screen ? 'yes' : 'no'}, "${s.title}" ${s.detail ? '· ' + s.detail.slice(0, 80) : ''} (${Date.now() - t0} ms)`);
    if (!ok) fails.push(name);
    await ctx.close();
  }
  const swap = (url, body, status = 200) => async (ctx) => ctx.route(url, (r) => r.fulfill({ status, contentType: 'text/javascript', body }));
  await run('normal start', null, { shown: false });
  await run('app.js syntax error', swap('**/js/app.js', 'import "./notes.js";\nconst broken = ;\n'), { shown: true, title: /could not start/, detail: /Details/ });
  await run('app.js missing (404)', swap('**/js/app.js', 'not found', 404), { shown: true, title: /could not start/ });
  await run('a module throws while loading', async (ctx) => ctx.route('**/js/takes.js', async (r) => {
    const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()) + '\nthrow new Error("planted boot failure");\n' });
  }), { shown: true, detail: /planted boot failure/ });
  await run('old browser (no Array.prototype.at)', async (ctx) => ctx.addInitScript(() => { delete Array.prototype.at; }), { shown: true, title: /update/i });
  await run('slow but working start (14 s)', async (ctx) => ctx.route('**/js/app.js', async (r) => { await new Promise((w) => setTimeout(w, 14000)); r.continue(); }),
    { shown: false, wait: 19000 });
  await browser.close(); server.close();
  console.log(fails.length ? `boot error: ${fails.length} FAILED` : 'boot error: all 6 cases OK');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
