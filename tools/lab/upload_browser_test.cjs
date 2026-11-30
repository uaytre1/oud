// My songs in a real browser: upload a recording on #/upload, wait for the song, and check it against the Mac pipeline
// (tools/lab/import_pilot.py pilot.json in the same folder): 90%+ of the Mac's note starts within 60 ms. The maqam name
// is printed next to the Mac's but not asserted (2026-11-30.6): the phone now writes a recording in the usual key of its
// maqam, as if the oud were tuned down (pilot-song1: Bayati on صول -3.31 where the Mac says Bayati on مي).
// Also: the song is saved (survives a reload), its recording is kept for the Real player, no page errors, and
// phone-size screenshots (dark and light) of the upload screens, the song and the Songs tab.
// usage: [OUD_UPLOAD_OFFLINE=1] [OUD_SHOTS=<dir>] node tools/lab/upload_browser_test.cjs <port> <out dir> <pilot dir> [<pilot dir> ...]
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PWMOD || 'playwright');
const [port, out, ...dirs] = process.argv.slice(2), origin = 'http://localhost:' + port, shots = process.env.OUD_SHOTS;
fs.mkdirSync(out, { recursive: true });
(async () => {
  const { NOTES } = await import('../../js/notes.js');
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
        if (process.env.OUD_UPLOAD_OFFLINE === '1') {
          await p.waitForFunction(() => navigator.serviceWorker.controller);
          await ctx.setOffline(true);
          await p.reload();
          await p.locator('#upBody .btn.primary').waitFor();
        }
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
        await p.getByRole('button', { name: 'Open the song', exact: true }).click();
        await p.waitForURL('**/#/song');
        await p.locator('#svRemove').waitFor();
        await shot('my-song');
        if (process.env.OUD_UPLOAD_OFFLINE === '1') {
          await p.locator('#verChips .real-ver').click();
          await p.goto(origin + '/#/lesson/all/listen');
          await p.waitForFunction(() => !document.querySelector('#realStage').hidden);
          await p.locator('#mainBtn').click();
          await p.waitForFunction(() => {
            const media = document.querySelector('#realVideo');
            return media.src.startsWith('blob:') && !media.paused && media.currentTime > 0.75;
          });
        }
        await p.goto(origin + '/#/songs'); await p.reload();
        await p.locator('#homeSongs .up-entry').waitFor();
        const listed = await p.locator('#homeSongs').innerText();
        await shot('songs-tab');
        // compare with the Mac
        const P = JSON.parse(fs.readFileSync(path.join(dir, 'pilot.json'), 'utf8'));
        const mac = P.notes.map((n) => P.start + n[0]), web = ps.notes.map((n) => v.media.starts.p1 + n[0]);
        const hit = mac.filter((t) => web.some((u) => Math.abs(u - t) <= 0.06)).length;
        let samePitch = 0, overlap = 0;
        for (const [i, t] of mac.entries()) {
          let closest = -1, gap = 0.03;
          web.forEach((u, j) => { if (Math.abs(u - t) <= gap) { gap = Math.abs(u - t); closest = j; } });
          if (closest < 0) continue;
          overlap++;
          if (Math.abs(NOTES[ps.notes[closest][1]].midi - P.candidates[P.notes[i][1]]) <= 0.3) samePitch++;
        }
        const maq = (v.source.match(/maqam (.+?), tuning/) || [])[1];
        const r = { dir: dir.split('/').slice(-2).join('/'), scheme, seconds: Math.round(secs), maqam: maq, macMaqam: P.maqam,
          starts: `${hit}/${mac.length} = ${(100 * hit / mac.length).toFixed(1)}%`,
          pitch: `${samePitch}/${overlap} = ${(100 * samePitch / overlap).toFixed(1)}%`, notes: ps.notes.length, main: ps.notes.filter((n) => n[3] !== 'g').length,
          lines: ps.notes[ps.notes.length - 1][2], savedRecording: media, listedAfterReload: listed.includes(song.title), errors };
        summary.push(r); console.log(JSON.stringify(r));
        if (scheme === 'dark') fs.writeFileSync(path.join(out, `${song.id}-${k + 1}.json`), JSON.stringify(song));
        assert.ok(hit / mac.length >= 0.9, 'starts'); assert.ok(media); assert.ok(r.listedAfterReload); assert.deepEqual(errors, []);
        await ctx.close();
      }
    }
  } finally { await b.close(); fs.writeFileSync(path.join(out, 'summary.json'), JSON.stringify(summary, null, 1)); }
})().catch((e) => { console.error(e); process.exit(1); });
