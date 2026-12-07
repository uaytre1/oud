// usage: node tools/lab/upload_movie_test.cjs <port> <AAC QuickTime fixture> <silent MOV fixture>
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PWMOD || 'playwright');
const [port, movie, silent] = process.argv.slice(2);

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 402, height: 874 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
      localStorage.setItem('oudcoach.introSeen', 'true');
      const ctx = OfflineAudioContext.prototype;
      const decode = ctx.decodeAudioData;
      window.audioBrands = [];
      ctx.decodeAudioData = function (data, ...args) {
        const brand = String.fromCharCode(...new Uint8Array(data, 8, 4));
        window.audioBrands.push(brand);
        // Reproduce Web Audio rejecting the original movie while accepting an M4A.
        if (brand === 'qt  ') {
          const error = new DOMException('Movie container rejected', 'EncodingError');
          args[1]?.(error);
          return Promise.reject(error);
        }
        return decode.call(this, data, ...args);
      };
    });
    await page.goto(`http://127.0.0.1:${port}/#/upload`);
    await page.waitForFunction(() => navigator.serviceWorker.controller);
    await page.context().setOffline(true);
    await page.reload();
    await page.locator('#upFile').setInputFiles(movie);
    await page.locator('#upBody .up-done').waitFor({ timeout: 120000 });
    assert.deepEqual(await page.evaluate(() => window.audioBrands), ['M4A ']);
    const saved = await page.evaluate(() => new Promise((resolve, reject) => {
      const request = indexedDB.open('oudcoach-media');
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const query = request.result.transaction('files').objectStore('files').getAll();
        query.onsuccess = () => resolve(query.result.map(entry => entry.name));
        query.onerror = () => reject(query.error);
      };
    }));
    assert.equal(saved.length, 1);
    assert.match(saved[0], /\.mov$/i);
    await page.locator('#upBody #comparePanel [data-source=oud]').click();
    await page.waitForFunction(() => document.querySelector('#cmpGenerated').currentTime > .15);
    assert.equal(new URL(page.url()).hash, '#/upload');
    if (process.env.OUD_SHOTS) {
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: process.env.OUD_SHOTS + '/07-upload-result.png' });
    }
    await page.getByRole('button', { name: 'Make another' }).click();
    assert.equal(await page.locator('#upBody #comparePanel').count(), 0);
    await page.locator('#upFile').setInputFiles(silent);
    await page.getByText(/audio track could not be read/).waitFor();
    assert.deepEqual(errors, []);
    console.log('PASS: offline MOV import extracts AAC, plays generated oud inline, and reports a movie without audio.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
