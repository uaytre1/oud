// UP_CUT check (2026-12-11, upload worker): upload a long recording and measure the browser's memory while it is read.
// The page's files are served from <app dir> by the browser itself (so an older copy can be measured the same way). The
// memory is the resident size (RSS) of every Chromium process of this test added up, every 0.3 s; the peak is printed.
// Stops when the reading has passed the decode (the bar shows "Step 1 of" or later) or after <seconds>, since the cut is
// about decoding; the reading itself works on 5 minutes at most either way.
// usage: PWMOD=<playwright> node tools/lab/ui-tests/upload-memory.cjs <app dir> <file> [seconds=120] [--max-mb 400]
// Exit 1 when the peak is over --max-mb (default 400) or the page fails.
const fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
const { chromium } = require(process.env.PWMOD);
const args = process.argv.slice(2), maxMb = args.includes('--max-mb') ? +args[args.indexOf('--max-mb') + 1] : 400;
const [dir, file, secs = '120'] = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--max-mb');
const TYPES = { '.js': 'text/javascript', '.json': 'application/json', '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.m4a': 'audio/mp4', '.wav': 'audio/wav', '.bin': 'application/octet-stream', '.webmanifest': 'application/manifest+json' };
const tree = (pid) => { const out = execFileSync('ps', ['-axo', 'pid=,ppid=,rss=']).toString().trim().split('\n').map((l) => l.trim().split(/\s+/).map(Number));
  const kids = new Set([pid]); let grew = true; while (grew) { grew = false; for (const [p, pp] of out) if (kids.has(pp) && !kids.has(p)) { kids.add(p); grew = true; } }
  return out.filter(([p]) => kids.has(p) && p !== pid).reduce((a, [, , rss]) => a + rss, 0) / 1024; };
(async () => {
  const b = await chromium.launch(), pid = process.pid;   // every process under this test (Chromium's), not the test itself
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
  await ctx.route('http://app.local/**', (route) => {
    const u = new URL(route.request().url()); let f = path.join(dir, decodeURIComponent(u.pathname)); if (u.pathname === '/') f = path.join(dir, 'index.html');
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: '' });
    return route.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  const p = await ctx.newPage(), errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.addInitScript(() => { for (const k of ['oudcoach.introSeen', 'oudcoach.seenIntro', 'oudcoach.modeAsked']) localStorage.setItem(k, 'true'); });
  await p.goto('http://app.local/#/upload');
  await p.locator('#upBody .btn.primary').waitFor({ timeout: 30000 });
  const base = tree(pid); let peak = base; const t0 = Date.now();
  await p.setInputFiles('#upFile', file);
  let state = 'work', text = '';
  while ((Date.now() - t0) / 1000 < +secs) {
    peak = Math.max(peak, tree(pid));
    const s = await p.evaluate(() => ({ step: document.querySelector('#upBody .up-step')?.textContent || '', err: document.querySelector('#upBody .up-error')?.textContent || '', done: !!document.querySelector('#upBody .up-done') })).catch(() => ({ step: '', err: 'page closed', done: false }));
    text = s.step; if (s.err) { state = 'error: ' + s.err; break; } if (s.done) { state = 'done'; break; }
    if (/Step [2-9] of|Saving/.test(s.step)) { state = 'past decoding'; break; }
    await new Promise((r) => setTimeout(r, 300));
  }
  const out = { file: path.basename(file), mb: +(fs.statSync(file).size / 1e6).toFixed(1), state, step: text, seconds: +((Date.now() - t0) / 1000).toFixed(1), baseMb: Math.round(base), peakMb: Math.round(peak), errors };
  console.log(JSON.stringify(out));
  await b.close();
  process.exit(errors.length || peak > maxMb || /^error/.test(state) ? 1 : 0);
})();
