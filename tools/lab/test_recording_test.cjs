// Record my oud -> Test recording (build .23), with a fake microphone: every clip shows its string and finger like a
// guided step (words and the neck picture, no S3-style code); Hear it first plays without error; clips are recorded
// (Start, strokes counted on screen, Done, "Played it as asked?" Yes); clip 2 once with Again first; clip 8 skipped.
// The zip is opened: one WAV with sound per recorded clip with the plan's file name, one manifest.json whose test takes
// carry the asked keys, strings, stroke count and confirmed, and the skipped clip marked skipped with no file.
// With a screenshot folder: every screen (375x667, dark and light) and the existing guided step beside them.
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
const PEAKS = `import zipfile, json, sys, array
z = zipfile.ZipFile(sys.argv[1]); m = json.loads(z.read('manifest.json'))
def peak(n):
    b = z.read(n)[44:]; a = array.array('h'); a.frombytes(b[:len(b) // 2 * 2]); return max((abs(x) for x in a), default=0)
print(json.dumps({'names': z.namelist(), 'sizes': {i.filename: i.file_size for i in z.infolist()}, 'peaks': {n: peak(n) for n in z.namelist() if n.endswith('.wav')}, 'manifest': m}))`;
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
      if (shots) {   // the existing guided step, for comparison
        await p.click('#roModeSeg button[data-m="full"]'); await p.click('#roGoRecord');
        await p.waitForFunction(() => !document.querySelector('#roPhaseRecord').hidden); await p.waitForTimeout(400);
        await p.screenshot({ path: `${shots}/existing-step-${scheme}.png` });
        await p.click('#roBackTune'); await p.waitForFunction(() => !document.querySelector('#roPhaseTune').hidden);
      }
      await p.click('#roModeSeg button[data-m="test"]');
      assert.match(await p.locator('#roModeHint').innerText(), /10 short clips, about 2 minutes/);
      if (shots) await p.screenshot({ path: `${shots}/test-00-choose-${scheme}.png` });
      await p.click('#roGoRecord');
      await p.waitForFunction(() => !document.querySelector('#roPhaseTest').hidden);
      const strings = await p.evaluate(() => JSON.parse(localStorage.getItem('oudcoach.courses') || '6'));
      const plan = buildTestPlan(STRINGS.slice(0, strings === 5 ? 5 : 6).map((s) => ({ ...s })));
      assert.equal(plan.length, 10);
      const SKIP = 7;
      for (let k = 0; k < plan.length; k++) {
        const c = plan[k], nn = String(k + 1).padStart(2, '0');
        assert.equal(await p.locator('#roTestWhere').innerText(), c.where, `clip ${k + 1} says the string and finger in words`);
        const words = await p.evaluate(() => ['#roTestWhere', '#roTestNote', '#roTestStroke', '#roTestMsg'].map((q) => document.querySelector(q).innerText).join(' '));
        assert.ok(!/\bS\d/.test(words), `clip ${k + 1} words hold no S3-style code (the neck picture's string labels are the existing step's)`);
        assert.equal(await p.locator('#roTestNeck svg').count(), c.marks.length ? 1 : 0, `clip ${k + 1} neck picture`);
        assert.equal(await p.locator('#roTestHear').isVisible(), !!c.ex, `clip ${k + 1} Hear it first`);
        assert.ok(await p.locator('#roTestSkip').isVisible(), `clip ${k + 1} has Skip`);
        if (shots) await p.screenshot({ path: `${shots}/test-${nn}-${c.tag}-${scheme}.png` });
        if (k === SKIP) { await p.click('#roTestSkip'); continue; }
        if (k === 0) { await p.click('#roTestHear'); await p.waitForTimeout(600); }
        for (let again = k === 1 ? 2 : 1; again > 0; again--) {
          await p.click('#roTestMain');
          await p.waitForFunction(() => document.querySelector('#roTestMain').textContent.includes('Done'));
          await p.waitForTimeout(again === 2 ? 400 : 1500);
          if (c.strokes) assert.match(await p.locator('#roTestStroke').innerText(), new RegExp(`^Heard \\d+ of ${c.strokes}$`), `clip ${k + 1} counts strokes`);
          if (shots && k === 3 && again === 1) await p.screenshot({ path: `${shots}/test-${nn}-recording-${scheme}.png` });
          await p.click('#roTestMain');
          await p.waitForFunction(() => !document.querySelector('#roTestCheck').hidden);
          if (shots && k === 3) await p.screenshot({ path: `${shots}/test-${nn}-check-${scheme}.png` });
          if (again === 2) { await p.click('#roTestAgain'); await p.waitForFunction(() => document.querySelector('#roTestCheck').hidden); }
        }
        await p.click('#roTestYes');
      }
      await p.waitForFunction(() => !document.querySelector('#roTestExport').hidden);
      if (shots) await p.screenshot({ path: `${shots}/test-11-done-${scheme}.png` });
      const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#roTestExport')]);
      const zip = path.join(os.tmpdir(), `test-recording-${process.pid}-${scheme}.zip`);
      await dl.saveAs(zip);
      const listing = JSON.parse(execFileSync('python3', ['-c', PEAKS, zip]).toString());
      await fs.rm(zip);
      const tests = listing.manifest.takes.filter((t) => t.kind === 'test');
      assert.equal(tests.length, 10, 'one test entry per clip, the skipped one too');
      assert.equal(listing.names.filter((n) => n.startsWith('test_')).length, 9, 'one WAV per recorded clip (Again replaced, Skip has none)');
      plan.forEach((c, k) => {
        const t = tests.find((x) => x.tag === c.tag);
        assert.ok(t, `clip ${c.tag} in the manifest`);
        assert.deepEqual([t.keys, t.strings, t.strokes], [c.keys, c.strings, c.strokes], `clip ${c.tag} labels`);
        if (k === SKIP) { assert.equal(t.skipped, true); assert.equal(t.file, null); return; }
        assert.equal(t.file, c.file); assert.equal(t.skipped, false); assert.equal(t.confirmed, true, `clip ${c.tag} confirmed`);
        assert.ok(listing.sizes[c.file] > 44 + 32000 * 2 * 0.3, `clip ${c.file} is long enough`);
        assert.ok(listing.peaks[c.file] > 300, `clip ${c.file} holds sound from the microphone (peak ${listing.peaks[c.file]})`);
      });
      assert.deepEqual(errors, []);
      console.log(`${scheme}: 9 clips recorded and 1 skipped; zip holds ${listing.names.length} files (9 WAVs + manifest.json); labels, counts, skipped and confirmed match the plan`);
      await ctx.close();
    }
    console.log('PASS: Test recording shows each clip like a guided step, records, skips and exports them with their labels');
  } finally { if (browser) await browser.close(); server.close(); }
})().catch((e) => { console.error('FAIL:', e.message); process.exit(1); });
