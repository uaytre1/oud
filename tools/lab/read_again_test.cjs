// READ_AGAIN: an old upload (here: an upload whose log is removed, as before build .51) is read again by today's app
// from its saved recording: the song keeps its id and name, its notes are replaced, it gets a log (readAgain). Screenshots
// at 375x667. usage: PWMOD=<playwright> node tools/lab/read_again_test.cjs <port of a server on the app dir> <source.wav> <shots dir>
const fs = require('node:fs/promises'), path = require('node:path'), pw = require(process.env.PWMOD || 'playwright');
const [port, wav, shots] = process.argv.slice(2), origin = 'http://localhost:' + port;
let fails = 0; const check = (ok, what) => { console.log((ok ? 'ok   ' : 'FAIL ') + what); if (!ok) fails++; };
(async () => {
  await fs.mkdir(shots, { recursive: true });
  const b = await pw.chromium.launch(), ctx = await b.newContext({ viewport: { width: 375, height: 667 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
  await ctx.addInitScript(() => { localStorage.setItem('oudcoach.introSeen', 'true'); localStorage.setItem('oudcoach.seenIntro', 'true'); });
  const p = await ctx.newPage(), errors = []; p.on('pageerror', (e) => errors.push(String(e))); p.on('dialog', (d) => d.accept());
  const shot = async (n) => { await p.waitForTimeout(500); await p.screenshot({ path: path.join(shots, n + '.png') }); };
  await p.goto(origin + '/#/upload'); await p.locator('#upBody .btn.primary').waitFor();
  await p.setInputFiles('#upFile', wav); await p.locator('#upBody .up-done').waitFor({ timeout: 900000 });
  const before = await p.evaluate(async () => {   // make it an old upload: no log, notes cut to 20
    const { mySongs } = await import('./js/my-songs.js'), all = await mySongs.all(), r = all[all.length - 1];
    delete r.log; r.song.title = 'Old upload'; const ps = r.song.versions[0].passes[0]; ps.notes = ps.notes.slice(0, 20); if (ps.levels) ps.levels = ps.levels.slice(0, 20); delete ps.tremolo; r.at = 1700000000000; await mySongs.save(r);
    return { id: r.id, n: 20 };
  });
  await p.goto(origin + '/#/songs'); await p.reload(); await p.waitForTimeout(900);
  const x = await p.$('.sheet:not([hidden]) [data-close], #intro:not([hidden]) button'); if (x) await x.click().catch(() => {});
  await p.locator('#homeSongs .mine-row .song-card').first().click(); await p.waitForURL('**/#/song');
  const again = p.locator('#svAgain'); await again.scrollIntoViewIfNeeded();
  check(await again.isVisible(), 'the song screen of an upload shows "Read again with the newest app"');
  await shot('song-read-again-button');
  await again.click(); await p.waitForURL('**/#/upload'); await p.locator('#upBody .up-pct').waitFor(); await p.waitForTimeout(1500); await shot('reading-again');
  await p.locator('#upBody .up-done').waitFor({ timeout: 900000 }); await shot('read-again-done');
  const after = await p.evaluate(async () => { const { mySongs } = await import('./js/my-songs.js'); return await mySongs.all(); });
  const r = after.find((q) => q.id === before.id);
  check(after.length === 1 && r, `one song, the same id (${after.length} saved)`);
  check(r && r.song.title === 'Old upload' && r.at === 1700000000000, 'its name and date kept');
  check(r && r.song.versions[0].passes[0].notes.length > before.n, `its notes replaced (${before.n} -> ${r && r.song.versions[0].passes[0].notes.length})`);
  check(r && r.log && r.log.readAgain && r.log.readAgain.from === 'before upload logs' && r.log.reading, 'it has a log now, marked read again');
  check(r && r.song.versions[0].media, 'its recording kept');
  check(!errors.length, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
  await b.close(); console.log(fails ? `FAIL: ${fails}` : 'PASS: an old upload is read again by today\'s app and gets a log.'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
