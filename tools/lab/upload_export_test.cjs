// UPLOAD LOGS AND EXPORT ALL (the owner, 2026-12-03): an upload made here keeps a log with every field the lead's marks
// list; "Export all uploads (one file)" gives one zip (summary.txt, per upload log.json, song.json, the recording);
// with no uploads the button says so; a 40 MB set exports without crashing. The share call is caught (headless Chromium
// has no share sheet): nothing is sent anywhere. Screenshots at 375x667.
// usage: PWMOD=<playwright> node tools/lab/upload_export_test.cjs <port of a server on the app dir> <source.wav> <shots dir>
const fs = require('node:fs/promises'), path = require('node:path'), zlib = require('node:zlib');
const pw = require(process.env.PWMOD || 'playwright');
const [port, wav, shots] = process.argv.slice(2), origin = 'http://localhost:' + port;
let fails = 0; const check = (ok, what) => { console.log((ok ? 'ok   ' : 'FAIL ') + what); if (!ok) fails++; };
function unzip(buf) {   // stored entries only (as js/takes.js zipBlob writes them)
  const out = {}; let i = 0;
  while (buf.readUInt32LE(i) === 0x04034b50) {
    const size = buf.readUInt32LE(i + 18), nl = buf.readUInt16LE(i + 26), xl = buf.readUInt16LE(i + 28), name = buf.slice(i + 30, i + 30 + nl).toString('utf8');
    out[name] = buf.slice(i + 30 + nl + xl, i + 30 + nl + xl + size); i += 30 + nl + xl + size;
  }
  return out;
}
const catchShare = () => {   // the zip handed to the share sheet, kept for the test
  window.__shared = null;
  navigator.canShare = () => true;
  navigator.share = async ({ files }) => { const f = files[0]; window.__shared = { name: f.name, size: f.size, b64: null }; const b = new Uint8Array(await f.arrayBuffer()); let s = ''; for (let k = 0; k < b.length; k += 32768) s += String.fromCharCode.apply(null, b.subarray(k, k + 32768)); window.__shared.b64 = btoa(s); };
};
(async () => {
  await fs.mkdir(shots, { recursive: true });
  const b = await pw.chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 375, height: 667 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
  await ctx.addInitScript(() => { localStorage.setItem('oudcoach.introSeen', 'true'); localStorage.setItem('oudcoach.seenIntro', 'true'); });
  await ctx.addInitScript(catchShare);
  const p = await ctx.newPage(), errors = [];
  p.on('pageerror', (e) => errors.push(String(e)));
  const shot = async (n) => { await p.waitForTimeout(500); await p.screenshot({ path: path.join(shots, n + '.png') }); };
  const sheet = async () => { const x = await p.$('.sheet:not([hidden]) [data-close], #intro:not([hidden]) button'); if (x) { await x.click().catch(() => {}); await p.waitForTimeout(200); } };

  // (1) no uploads: the button in My takes says so
  await p.goto(origin + '/#/'); await p.waitForTimeout(800); await sheet();
  await p.evaluate(() => { document.querySelector('#takesSheet').hidden = false; });
  await p.locator('#exportUploads').scrollIntoViewIfNeeded(); await shot('takes-sheet-button');
  await p.click('#exportUploads');
  const t0 = await p.waitForFunction(() => { const t = [...document.querySelectorAll('.toast, #toast')].map((e) => e.textContent).join(' '); return /No uploads yet/.test(t) ? t : null; }, null, { timeout: 5000 }).then((h) => h.jsonValue()).catch(() => '');
  check(/No uploads yet/.test(t0), 'with no uploads the button says so');
  await shot('takes-sheet-no-uploads');
  await p.evaluate(() => { document.querySelector('#takesSheet').hidden = true; });

  // (2) an upload, and its log
  await p.goto(origin + '/#/upload'); await p.locator('#upBody .btn.primary').waitFor();
  await p.setInputFiles('#upFile', wav);
  await p.locator('#upBody .up-done').waitFor({ timeout: 900000 });
  const rec = await p.evaluate(async () => {
    const { mySongs } = await import('./js/my-songs.js'); const all = await mySongs.all(); return all[all.length - 1];
  });
  const L = rec && rec.log, R = L && L.reading;
  check(!!L, 'the upload saved a log with its song');
  if (L) {
    check(/^2026-/.test(L.build), `build ${L.build}`);
    check(L.switches && L.switches.analyzer && 'EAR_POOL' in L.switches.analyzer && L.switches.ear && 'EAR_MARGIN' in L.switches.ear && L.switches.player && 'STD_RING' in L.switches.player,
      `switches: analyzer ${Object.keys(L.switches?.analyzer || {}).length}, ear ${Object.keys(L.switches?.ear || {}).length}, player ${Object.keys(L.switches?.player || {}).length}`);
    check(R && R.maqam && R.offset != null && 'bassBalance' in R && 'keyWritten' in R, `what was read: maqam ${R?.maqam}, tuning ${R?.offset}, key ${R?.keyWritten}, bass ${R?.bassBalance}`);
    check(R && R.notes.length && R.levels && R.levels.length === R.notes.length && R.votes && R.votes.length && R.witnesses && R.witnesses.length, `every note: ${R?.notes.length} notes, levels ${R?.levels?.length}, votes ${R?.votes?.length}, witnesses ${R?.witnesses?.length}`);
    check(L.notesRead && L.notesRead.length, `the notes before The Ear Pass (${L.notesRead?.length})`);
    const S = (R && R.suggestions) || [];
    check(S.every((c) => c.kind && c.source && 't' in c) && S.filter((c) => c.before != null).every((c) => c.after != null), `the Suggester's list: ${S.length}, rated ${S.filter((c) => c.before != null).length}, made ${S.filter((c) => c.made).length}`);
    const T = (R && R.tremolo) || [];
    check(T.length === 0 || T.every((s) => 'count' in s && s.ratings), `tremolo spans ${T.length}, with counts and The Ear's ratings; ways ${T.filter((s) => s.way).length}`);
    check(L.steps && L.steps.read > 0 && L.steps['saved recording'] > 0 && Array.isArray(L.errors), `step times ${JSON.stringify(L.steps)}; errors ${L.errors.length}`);
    check(L.file && L.file.size > 0 && L.file.seconds > 0, `file: ${L.file.name}, ${L.file.size} bytes, ${L.file.seconds} s`);
  }

  // (3) Export all uploads, from My songs
  await p.goto(origin + '/#/songs'); await p.reload(); await p.waitForTimeout(900); await sheet();
  const btn = p.locator('#homeSongs .up-export'); await btn.waitFor();
  await btn.scrollIntoViewIfNeeded(); await shot('my-songs-export-button');
  await btn.click(); await p.waitForTimeout(300); await shot('export-packing');
  const sh = await p.waitForFunction(() => window.__shared && window.__shared.b64 && window.__shared, null, { timeout: 60000 }).then((h) => h.jsonValue()).catch(() => null);
  check(!!sh, 'the zip went to the share sheet (caught here)' + (sh ? `: ${sh.name}, ${(sh.size / 1e6).toFixed(1)} MB` : ''));
  if (sh) {
    const z = unzip(Buffer.from(sh.b64, 'base64')), names = Object.keys(z);
    await fs.writeFile(path.join(shots, 'export-list.txt'), names.join('\n') + '\n\n' + (z['summary.txt'] || '').toString());
    const dirs = [...new Set(names.filter((n) => n.includes('/')).map((n) => n.split('/')[0]))];
    check(names.includes('summary.txt') && dirs.length === 1, `zip: summary.txt and ${dirs.length} upload folder (${dirs.join(', ')})`);
    const d = dirs[0], lg = z[`${d}/log.json`] && JSON.parse(z[`${d}/log.json`].toString());
    check(lg && lg.reading && lg.switches, 'its log.json opens and holds the log');
    check(!!z[`${d}/song.json`] && names.some((n) => n.startsWith(d + '/recording.')), 'its song.json and the recording');
    console.log(z['summary.txt'].toString().trim().split('\n').map((l) => '     | ' + l).join('\n'));
  }
  // (4) a 40 MB set: two more uploads with 20 MB recordings each
  const big = await p.evaluate(async () => {
    const { mySongs } = await import('./js/my-songs.js'), { mediaStore } = await import('./js/media.js'), all = await mySongs.all(), r0 = all[all.length - 1];
    for (const k of [1, 2]) {
      const id = r0.id + 'x' + k, song = JSON.parse(JSON.stringify(r0.song)); song.id = id; song.title = 'Big ' + k; song.versions[0].media.file = id;
      await mediaStore.put(`${id}:upload`, new Blob([new Uint8Array(20e6)], { type: 'audio/mp4' }), 'big.m4a');
      await mySongs.save({ id, song, at: Date.now() + k, log: r0.log });
    }
    window.__shared = null; const t = performance.now();
    const { exportUploads } = await import('./js/my-songs.js'), r = await exportUploads((key) => mediaStore.get(key));
    return { r, secs: (performance.now() - t) / 1000, size: window.__shared && window.__shared.size };
  });
  check(big.r === 'shared' && big.size > 40e6, `a ${(big.size / 1e6).toFixed(0)} MB set exported in ${big.secs.toFixed(1)} s without a crash`);
  check(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 2).join(' | ') : ''));
  await b.close();
  console.log(fails ? `FAIL: ${fails}` : 'PASS: every upload keeps its log; Export all uploads gives one zip with each log, song and recording.');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
