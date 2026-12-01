// Record my oud -> Test recording, with a fake microphone: every clip is recorded (Start, Done, "Played it as asked?"
// Yes; clip 2 once with Again first), the zip is exported and opened: one WAV per clip with the plan's file name, one
// manifest.json whose test takes carry the asked keys, strings, stroke count and confirmed = true. Also phone-size
// screenshots (375x667, dark and light) of the first clip of each part, while recording, the check and the end.
// usage: PWMOD=<playwright module> node tools/lab/test_recording_test.cjs <fake-mic wav> [screenshot dir]
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require(process.env.PWMOD || 'playwright');
const root = path.resolve(__dirname, '../..');
const [wav, shots] = process.argv.slice(2);
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.wav': 'audio/wav', '.m4a': 'audio/mp4' };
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
  const { buildTestPlan } = await import(path.join(root, 'js/record-oud.js'));
  const { STRINGS } = await import(path.join(root, 'js/notes.js'));
  let browser;
  try {
    browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream',
      `--use-file-for-fake-audio-capture=${wav}`, '--autoplay-policy=no-user-gesture-required'] });
    for (const scheme of shots ? ['dark', 'light'] : ['dark']) {
      const ctx = await browser.newContext({ viewport: { width: 375, height: 667 }, colorScheme: scheme, acceptDownloads: true });
      await ctx.grantPermissions(['microphone']);
      await ctx.addInitScript(() => { localStorage.setItem('oudcoach.introSeen', 'true'); try { delete Navigator.prototype.share; delete Navigator.prototype.canShare; } catch (_) {} });
      const p = await ctx.newPage(), errors = [];
      p.on('pageerror', (e) => errors.push(e.message));
      await p.goto(url + '/#/record-oud');
      await p.click('#roModeSeg button[data-m="test"]');
      assert.match(await p.locator('#roModeHint').innerText(), /19 short clips, about 3 minutes/);
      if (shots) await p.screenshot({ path: `${shots}/test-start-${scheme}.png`, fullPage: true });
      await p.click('#roGoRecord');
      await p.waitForFunction(() => !document.querySelector('#roPhaseTest').hidden);
      // the same plan the page uses (strings as the page has them)
      const strings = await p.evaluate(() => JSON.parse(localStorage.getItem('oudcoach.courses') || '6'));
      const plan = buildTestPlan(STRINGS.slice(0, strings === 5 ? 5 : 6).map((s) => ({ ...s })));
      assert.equal(plan.length, 19);
      let lastPart = 0;
      for (let k = 0; k < plan.length; k++) {
        const c = plan[k];
        assert.equal(await p.locator('#roTestMain').innerText(), '● Start', `clip ${k + 1} starts ready`);
        assert.equal(await p.locator('#roTestTitle').innerText(), c.title);
        if (shots && c.part !== lastPart) await p.screenshot({ path: `${shots}/test-part${c.part}-${scheme}.png` });
        lastPart = c.part;
        for (let again = k === 1 ? 2 : 1; again > 0; again--) {
          await p.click('#roTestMain');
          await p.waitForFunction(() => document.querySelector('#roTestMain').textContent.includes('Done'));
          await p.waitForTimeout(again === 2 ? 400 : 900);
          if (shots && k === 3 && again === 1) await p.screenshot({ path: `${shots}/test-recording-${scheme}.png` });
          await p.click('#roTestMain');
          await p.waitForFunction(() => !document.querySelector('#roTestCheck').hidden);
          if (shots && k === 3) await p.screenshot({ path: `${shots}/test-check-${scheme}.png` });
          if (again === 2) { await p.click('#roTestAgain'); await p.waitForFunction(() => document.querySelector('#roTestCheck').hidden); }
        }
        await p.click('#roTestYes');
      }
      await p.waitForFunction(() => !document.querySelector('#roTestExport').hidden);
      if (shots) await p.screenshot({ path: `${shots}/test-done-${scheme}.png` });
      const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#roTestExport')]);
      const zip = path.join(os.tmpdir(), `test-recording-${process.pid}-${scheme}.zip`);
      await dl.saveAs(zip);
      const listing = JSON.parse(execFileSync('python3', ['-c', `import zipfile, json, sys
z = zipfile.ZipFile(sys.argv[1]); m = json.loads(z.read('manifest.json'))
import array
def peak(n):
    b = z.read(n)[44:]; a = array.array('h'); a.frombytes(b[:len(b) // 2 * 2]); return max((abs(x) for x in a), default=0)
print(json.dumps({'names': z.namelist(), 'sizes': {i.filename: i.file_size for i in z.infolist()}, 'peaks': {n: peak(n) for n in z.namelist() if n.endswith('.wav')}, 'manifest': m}))`, zip]).toString());
      await fs.rm(zip);
      const tests = listing.manifest.takes.filter((t) => t.kind === 'test');
      assert.equal(tests.length, 19, 'one test take per clip');
      assert.equal(listing.names.filter((n) => n.startsWith('test_')).length, 19, 'one WAV per clip in the zip (Again replaced, not added)');
      plan.forEach((c, k) => {
        const t = tests.find((x) => x.file === c.file);
        assert.ok(t, `clip ${c.file} in the manifest`);
        assert.ok(listing.sizes[c.file] > 44 + 32000 * 2 * 0.3, `clip ${c.file} is long enough`);
        assert.ok(listing.peaks[c.file] > 300, `clip ${c.file} holds sound from the microphone (peak ${listing.peaks[c.file]})`);
        assert.deepEqual([t.part, t.tag, t.keys, t.strings, t.strokes, t.confirmed], [c.part, c.tag, c.keys, c.strings, c.strokes, true], `clip ${c.file} labels`);
      });
      assert.deepEqual(errors, []);
      console.log(`${scheme}: 19 clips recorded, zip holds ${listing.names.length} files (19 WAVs + manifest.json), labels and counts match the plan`);
      await ctx.close();
    }
    console.log('PASS: Test recording records every clip and exports them with their labels');
  } finally { if (browser) await browser.close(); server.close(); }
})().catch((e) => { console.error('FAIL:', e.message); process.exit(1); });
