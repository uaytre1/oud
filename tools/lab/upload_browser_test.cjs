// My songs in a real browser: upload a recording on #/upload, wait for the song, and check it against the Mac pipeline
// (tools/lab/import_pilot.py pilot.json in the same folder): 90%+ of the Mac's note starts within 60 ms, same maqam.
// Also: the song is saved (survives a reload), its recording is kept for the Real player, no page errors, and
// phone-size screenshots (dark and light) of the upload screens, the song and the Songs tab.
// usage: [OUD_SHOTS=<dir>] node tools/lab/upload_browser_test.cjs <port> <out dir> <pilot dir> [<pilot dir> ...]
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PWMOD || 'playwright');
const [port, out, ...dirs] = process.argv.slice(2), origin = 'http://localhost:' + port, shots = process.env.OUD_SHOTS;
fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const summary = [];
  try {
    for (const [k, dir] of dirs.entries()) {
      for (const scheme of k === 0 && shots ? ['dark', 'light'] : ['dark']) {
        const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme: scheme });
        const p = await ctx.newPage(), errors = [];
        p.on('pageerror', (e) => errors.push(e.message));
        await p.addInitScript(() => localStorage.setItem('oudcoach.introSeen', 'true'));
        await p.goto(origin + '/#/upload');
        await p.locator('#upBody .btn.primary').waitFor();
        const shot = async (name) => { if (shots) await p.screenshot({ path: `${shots}/${name}-${scheme}.png` }); };
        await shot('upload-start');
        const t0 = Date.now();
        await p.setInputFiles('#upFile', path.join(dir, 'source.wav'));
        await p.locator('#upBody .up-pct').waitFor();
        await p.waitForFunction(() => parseInt(document.querySelector('#upBody .up-pct')?.textContent || '0') >= 40, null, { timeout: 600000 }).catch(() => {});
        await shot('upload-progress');
        await p.locator('#upBody .up-done').waitFor({ timeout: 900000 });
        const secs = (Date.now() - t0) / 1000;
        await shot('upload-done');
        const saved = await p.evaluate(() => new Promise((res) => { const r = indexedDB.open('oudcoach-mysongs', 1); r.onsuccess = () => { const q = r.result.transaction('songs').objectStore('songs').getAll(); q.onsuccess = () => res(q.result); }; }));
        const song = saved[saved.length - 1].song, v = song.versions[0], ps = v.passes[0];
        const media = await p.evaluate((id) => new Promise((res) => { const r = indexedDB.open('oudcoach-media', 1); r.onsuccess = () => { const q = r.result.transaction('files').objectStore('files').get(id + ':upload'); q.onsuccess = () => res(!!(q.result && q.result.blob)); }; }), song.id);
        await p.locator('#upBody .btn.primary').click();
        await p.waitForURL('**/#/song');
        await p.locator('#svRemove').waitFor();
        await shot('my-song');
        await p.goto(origin + '/#/songs'); await p.reload();
        await p.locator('#homeSongs .up-entry').waitFor();
        const listed = await p.locator('#homeSongs').innerText();
        await shot('songs-tab');
        // compare with the Mac
        const P = JSON.parse(fs.readFileSync(path.join(dir, 'pilot.json'), 'utf8'));
        const mac = P.notes.map((n) => P.start + n[0]), web = ps.notes.map((n) => v.media.starts.p1 + n[0]);
        const hit = mac.filter((t) => web.some((u) => Math.abs(u - t) <= 0.06)).length;
        const maq = (v.source.match(/maqam (.+?), tuning/) || [])[1];
        const r = { dir: dir.split('/').slice(-2).join('/'), scheme, seconds: Math.round(secs), maqam: maq, macMaqam: P.maqam,
          starts: `${hit}/${mac.length} = ${(100 * hit / mac.length).toFixed(1)}%`, notes: ps.notes.length, main: ps.notes.filter((n) => n[3] !== 'g').length,
          lines: ps.notes[ps.notes.length - 1][2], savedRecording: media, listedAfterReload: listed.includes(song.title), errors };
        summary.push(r); console.log(JSON.stringify(r));
        if (scheme === 'dark') fs.writeFileSync(path.join(out, `${song.id}-${k + 1}.json`), JSON.stringify(song));
        assert.ok(hit / mac.length >= 0.9, 'starts'); assert.equal(maq, P.maqam); assert.ok(media); assert.ok(r.listedAfterReload); assert.deepEqual(errors, []);
        await ctx.close();
      }
    }
  } finally { await b.close(); fs.writeFileSync(path.join(out, 'summary.json'), JSON.stringify(summary, null, 1)); }
})().catch((e) => { console.error(e); process.exit(1); });
