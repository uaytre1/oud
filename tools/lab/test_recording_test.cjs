// Record my oud -> Test recording (build .23): the test steps run on the SAME engine as Full and Quick, hands-free.
// A fake microphone plays his own bank plucks (media/plucks) in the order and at the pace of the plan: each step is
// shown on the guided card, heard, pitch-checked, saved and left by itself; one Start only (Start recording); the last
// step (knocks) is skipped with the existing Skip. The exported zip is opened: one WAV per played step with sound,
// one manifest.json whose test takes carry the asked keys, strings and stroke count, the checked pitch, and the
// skipped step marked skipped with no file. With a screenshot folder: every step's screen (375x667, dark and light),
// one while listening, the end, and the existing Full step beside them.
// usage: PWMOD=<playwright module> node tools/lab/test_recording_test.cjs [screenshot dir]
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require(process.env.PWMOD || 'playwright');
const root = path.resolve(__dirname, '../..');
const [shots] = process.argv.slice(2);
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.wav': 'audio/wav', '.m4a': 'audio/mp4' };
// the fake microphone: his bank plucks at the plan's times (a pitch the bank lacks is the nearest lower one resampled),
// a noise burst for "talk"; 1 s of silence first
const MIC = String.raw`import json, sys, wave, array, random
root, plan_f, out = sys.argv[1:4]; ev = json.load(open(plan_f)); meta = json.load(open(root + '/media/plucks/plucks.json'))
SR = 44100; files = {}
def load(f):
    if f not in files:
        w = wave.open(root + '/media/plucks/' + f); n = w.getnframes(); a = array.array('h'); a.frombytes(w.readframes(n)); files[f] = (a, w.getframerate(), w.getnchannels())
    return files[f]
def pluck(m):
    S = [s for s in meta['samples'] if s['stroke'] == 'down']; best = min(S, key=lambda s: (s['pitch'] > m + 0.01, abs(s['pitch'] - m)))
    a, sr, ch = load(best['file']); r = sr / meta['rate']; o, fr = int(best['offset'] * r), int(best['frames'] * r)
    x = [a[(o + i) * ch] / 32768.0 for i in range(min(fr, int(4 * sr)))]
    step = 2 ** ((m - best['pitch']) / 12) * sr / SR   # resample to the asked pitch at 44.1 kHz (lower = read slower)
    y, p = [], 0.0
    while int(p) + 1 < len(x): i = int(p); y.append(x[i] + (x[i + 1] - x[i]) * (p - i)); p += step
    pk = max(abs(v) for v in y) or 1; return [0.5 * v / pk for v in y]
T = max(e['t'] for e in ev) + 9; buf = [0.0] * int(T * SR); random.seed(1)
for e in ev:
    s = int(e['t'] * SR)
    y = pluck(e['midi']) if e.get('midi') else [0.25 * random.uniform(-1, 1) * (0.6 + 0.4 * abs(((i / SR) * 3) % 2 - 1)) for i in range(int(e['dur'] * SR))]
    for i, v in enumerate(y):
        if s + i < len(buf): buf[s + i] += v
w = wave.open(out, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
w.writeframes(array.array('h', [max(-32767, min(32767, int(v * 32767))) for v in buf]).tobytes()); w.close()`;
const ZIP = String.raw`import zipfile, json, sys, array
z = zipfile.ZipFile(sys.argv[1]); m = json.loads(z.read('manifest.json'))
def peak(n):
    b = z.read(n)[44:]; a = array.array('h'); a.frombytes(b[:len(b) // 2 * 2]); return max((abs(x) for x in a), default=0)
print(json.dumps({'names': z.namelist(), 'peaks': {n: peak(n) for n in z.namelist() if n.endswith('.wav')}, 'manifest': m}))`;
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
  const { STRINGS, STRING5_OPTIONS, STRING6_OPTIONS } = await import(path.join(root, 'js/notes.js'));
  const strings = STRINGS.map((s) => ({ ...s })); Object.assign(strings[4], STRING5_OPTIONS[0]); Object.assign(strings[5], STRING6_OPTIONS[0]);
  const plan = buildTestPlan(strings), SKIP = plan.length - 1;
  assert.equal(plan.length, 10);
  // the plan's sound, at the engine's pace: a step records for its own time after its first pluck, then 0.55 s rest
  const ev = []; let t = 1.5;
  plan.forEach((st, k) => {
    if (k === SKIP) return;
    if (st.kind === 'note') st.keys.forEach((key, j) => ev.push({ t: t + 1.3 * j, midi: st.keys.length > 1 && st.strings[j] !== st.strings[0] ? st.midi + 12 : st.midi }));
    else ev.push({ t, dur: 3 });
    t += st.dur + 1.7;
  });
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'testrec-')), mic = path.join(tmp, 'mic.wav');
  await fs.writeFile(path.join(tmp, 'ev.json'), JSON.stringify(ev));
  execFileSync('python3', ['-c', MIC, root, path.join(tmp, 'ev.json'), mic]);
  let browser;
  try {
    browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream',
      `--use-file-for-fake-audio-capture=${mic}%noloop`, '--autoplay-policy=no-user-gesture-required'] });
    for (const scheme of shots ? ['dark', 'light'] : ['dark']) {
      const ctx = await browser.newContext({ viewport: { width: 375, height: 667 }, colorScheme: scheme, acceptDownloads: true });
      await ctx.grantPermissions(['microphone']);
      await ctx.addInitScript(() => { localStorage.setItem('oudcoach.introSeen', 'true'); try { delete Navigator.prototype.share; delete Navigator.prototype.canShare; } catch (_) {} });
      const p = await ctx.newPage(), errors = [];
      p.on('pageerror', (e) => errors.push(e.message));
      await p.goto(url + '/#/record-oud');
      await p.waitForFunction(() => window.__coach && window.__coach.oudRec);
      assert.deepEqual((await p.evaluate(() => window.__coach.oudRec.getState().strings)).map((s) => s.midi), strings.map((s) => s.midi), 'the page has the strings the fake microphone was made for');
      await p.evaluate(() => { document.querySelector('#roModeSeg button[data-m="test"]').hidden = false; });   // hidden from the owner since .23
      await p.evaluate(() => { const d = document.querySelector('#roSetup'); if (d) d.open = true; });   // RECORD_CLEAN: the session sits in a fold
      await p.click('#roModeSeg button[data-m="test"]');
      assert.match(await p.locator('#roModeHint').innerText(), /10 steps, about 2 minutes/);
      if (shots) await p.screenshot({ path: `${shots}/test-00-choose-${scheme}.png`, fullPage: true });
      await p.click('#roGoRecord');   // the one Start: the microphone opens and the fake sound begins
      await p.waitForFunction(() => !document.querySelector('#roPhaseRecord').hidden);
      const msgs = [], t0 = Date.now(); await p.exposeFunction('__msg', (m) => msgs.push(((Date.now() - t0) / 1000).toFixed(1) + ' ' + m));
      await p.evaluate(() => new MutationObserver(() => window.__msg(document.querySelector('#roMsg').textContent)).observe(document.querySelector('#roMsg'), { childList: true, characterData: true, subtree: true }));
      await p.click('#roHear');        // Hear it first, his plucks (the fake microphone does not hear it)
      for (let k = 0; k < plan.length; k++) {
        await p.waitForFunction((k) => window.__coach.oudRec.getState().idx === k || window.__coach.oudRec.getState().phase === 'done', k, { timeout: 30000 })
          .catch(async () => { throw new Error(`step ${k + 1} (${plan[k].tag}) never started: the card says "${await p.locator('#roMsg').innerText()}" (${JSON.stringify(msgs)}; sound at ${ev.map((e) => e.t.toFixed(1)).join(' ')})`); });
        const st = plan[k], nn = String(k + 1).padStart(2, '0');
        assert.equal(await p.locator('#roWhere').innerText(), st.label, `step ${k + 1} says the string and finger in words`);
        assert.equal(await p.locator('#roStroke').innerText(), st.pill);
        assert.equal(await p.locator('#roNeck svg').count(), st.kind === 'note' ? 1 : 0, `step ${k + 1} neck picture`);
        if (shots) await p.screenshot({ path: `${shots}/test-${nn}-${st.tag.replace('test_', '')}-${scheme}.png` });
        if (k === 3 && shots) { await p.waitForFunction(() => /keep going/.test(document.querySelector('#roMsg').textContent), null, { timeout: 15000 }); await p.screenshot({ path: `${shots}/test-${nn}-listening-${scheme}.png` }); }
        if (k === SKIP) await p.click('#roSkip');
      }
      await p.waitForFunction(() => window.__coach.oudRec.getState().phase === 'done', null, { timeout: 30000 });
      if (shots) await p.screenshot({ path: `${shots}/test-11-done-${scheme}.png` });
      const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#roExportDone')]);
      const zip = path.join(tmp, `out-${scheme}.zip`); await dl.saveAs(zip);
      const z = JSON.parse(execFileSync('python3', ['-c', ZIP, zip]).toString());
      const tests = z.manifest.takes.filter((x) => x.test);
      assert.equal(tests.length, 10, 'one manifest entry per test step, the skipped one too');
      assert.equal(z.names.filter((n) => n.endsWith('.wav')).length, 9, 'one WAV per played step');
      plan.forEach((st, k) => {
        const x = tests.find((y) => y.tag === st.tag); assert.ok(x, `${st.tag} in the manifest`);
        assert.deepEqual([x.keys, x.strings, x.strokes], [st.keys, st.strings, st.strokes], `${st.tag} labels`);
        if (k === SKIP) { assert.equal(x.skipped, true); assert.equal(x.file, null); return; }
        assert.equal(x.skipped, false);
        assert.ok(z.peaks[x.file] > 300, `${st.tag} holds sound`);
        assert.ok(x.durationS >= st.dur, `${st.tag} recorded for its time (${x.durationS} s)`);
        if (st.kind === 'note') assert.ok(Math.abs(x.measuredMidi - st.midi) < 0.2, `${st.tag} pitch checked (${x.measuredMidi})`);
      });
      if (shots) {   // the existing Full step, for comparison (after the test: the fake sound is used up)
        await p.click('#roDoneTune'); await p.evaluate(() => { const d = document.querySelector('#roSetup'); if (d) d.open = true; }); await p.click('#roModeSeg button[data-m="full"]'); await p.click('#roGoRecord');
        await p.waitForFunction(() => !document.querySelector('#roPhaseRecord').hidden); await p.waitForTimeout(4000);   // the export toast gone
        await p.screenshot({ path: `${shots}/existing-full-step-${scheme}.png` });
      }
      assert.deepEqual(errors, []);
      console.log(`${scheme}: 9 steps heard, checked and saved by themselves, 1 skipped; zip ${z.names.length} files; labels and pitches match the plan`);
      await ctx.close();
    }
    console.log('PASS: Test recording runs hands-free on the Record my oud engine');
  } finally { if (browser) await browser.close(); server.close(); await fs.rm(tmp, { recursive: true, force: true }); }
})().catch((e) => { console.error('FAIL:', e.message); process.exit(1); });
