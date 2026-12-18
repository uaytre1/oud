// Exercise the upload review after a committed save. Creates local
// synthetic data in a new context. No external requests or microphone.
const fs = require('node:fs'),
  path = require('node:path');
const assert = require('node:assert/strict');
const pw = require(process.env.PWMOD || 'playwright');
const root = fs.realpathSync(process.argv[3] || path.resolve(__dirname, '../../..'));
const engine = process.argv[2] || 'chromium';
async function check() {
  const browser = await pw[engine].launch({ headless: true });
  const timer = setTimeout(() => {
    console.error('Review check timed out');
    browser.close();
  }, 90000);
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2,
      offline: true,
      serviceWorkers: 'block',
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.stack || e.message));
    page.setDefaultTimeout(12000);
    await page.route('**/*', (r) => {
      const u = new URL(r.request().url());
      if (u.protocol === 'blob:' && u.origin === 'https://lesson.invalid') return r.continue();
      if (u.origin !== 'https://lesson.invalid' || r.request().method() !== 'GET') return r.abort();
      const f = path.resolve(
        root,
        '.' + (u.pathname === '/' ? '/index.html' : decodeURIComponent(u.pathname)),
      );
      if (
        !f.startsWith(root + path.sep) ||
        !fs.existsSync(f) ||
        !fs.realpathSync(f).startsWith(root + path.sep) ||
        !fs.statSync(f).isFile()
      )
        return r.abort();
      return r.fulfill({ path: f });
    });
    await page.addInitScript(() => {
      localStorage.setItem('oudcoach.introSeen', 'true');
      window.played = [];
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function (...args) {
        window.played.push({ audio: this, at: this.currentTime });
        return play.apply(this, args);
      };
    });
    await page.goto('https://lesson.invalid/?studio=inlay#/upload');
    await page.waitForSelector('.up-go');
    const regions = fs.existsSync(path.join(root, 'js/region-player.js'));
    for (const keep of [true, false]) {
      await page.evaluate(
        async ({ keep, regions }) => {
          const { mySongs, makeSong } = await import('/js/my-songs.js');
          const { mediaStore } = await import('/js/media.js');
          const id = keep ? 'test-with-clip' : 'test-without-clip';
          const made = new Date().toISOString();
          const r = {
            maqamFamily: 'Bayati',
            tonic: 're',
            maqamOr: { family: 'Nahawand', tonic: 'sol' },
            maqam: 'Bayati on re',
            notes: [
              [0, 'la', 1],
              [0.4, 'si', 1],
              [1.7, 'sol', 1],
              [3, 'fa', 2],
              [3.6, 'mi', 2],
              [4.25, 're', 2],
            ],
            start: 0.125,
            end: 5,
            offset: 0.45,
            levels: [0, -1, 0, 0, -3, 0],
            tremolo: [],
          };
          const song = makeSong(r, { id, name: 'Comparison example', duration: 6 });
          if (regions)
            song.earReview = {
              reason: 'regions',
              regions: { first: 1.7, answer: 4.25, start: r.start },
            };
          if (keep) {
            const sr = 16000,
              count = sr * 6,
              buf = new Uint8Array(44 + 2 * count),
              v = new DataView(buf.buffer);
            const put = (offset, s) => [...s].forEach((c, i) => (buf[offset + i] = c.charCodeAt(0)));
            put(0, 'RIFF');
            v.setUint32(4, 36 + 2 * count, true);
            put(8, 'WAVEfmt ');
            v.setUint32(16, 16, true);
            v.setUint16(20, 1, true);
            v.setUint16(22, 1, true);
            v.setUint32(24, sr, true);
            v.setUint32(28, 2 * sr, true);
            v.setUint16(32, 2, true);
            v.setUint16(34, 16, true);
            put(36, 'data');
            v.setUint32(40, 2 * count, true);
            for (let j = 0; j < count; j++)
              v.setInt16(
                44 + j * 2,
                700 * Math.sin((2 * Math.PI * j * (j < sr * 3 ? 196 : 147)) / sr),
                true,
              );
            if (
              !(await mediaStore.put(id + ':upload', new Blob([buf], { type: 'audio/wav' }), 'test.wav'))
            )
              throw new Error('synthetic save');
          } else song.versions[0].media = null;
          await mySongs.save({ id, song, at: Date.now(), log: { made } });
          sessionStorage.setItem(
            'oud.upload.inFlight.v1',
            JSON.stringify({ made, at: Date.now(), again: false, step: 'save' }),
          );
        },
        { keep, regions },
      );
      await page.reload();
      await page.locator('.up-ready').waitFor();
      await page.locator('.up-off').click();
      if (regions) {
        const cards = page.locator('.up-region');
        await cards.first().waitFor();
        assert.equal(await cards.count(), 2);
        if (keep) {
          await page.waitForFunction(() => document.querySelectorAll('.up-region:enabled').length === 2);
          await cards.first().click();
          await page.waitForFunction(
            () => window.played[0]?.audio?.currentTime > 0.52 && !window.played[0].audio.paused,
          );
          assert.equal(await cards.first().getAttribute('aria-pressed'), 'true');
          await cards.last().click();
          await page.waitForFunction(
            () =>
              window.played.length === 2 &&
              !window.played[1].audio.paused &&
              window.played[1].audio.currentTime > 3.04,
          );
          const starts = await page.evaluate(() => window.played.map((x) => x.at));
          assert.ok(
            Math.abs(starts[0] - 0.465) < 0.09 && Math.abs(starts[1] - 3.015) < 0.09,
            starts.join(' '),
          );
          await page.waitForFunction(() => !document.querySelector('.up-region[aria-pressed=true]'));
          assert.ok(await page.evaluate(() => window.played.at(-1).audio.paused));
          await cards.first().click();
        } else assert.equal(await page.locator('.up-region:disabled').count(), 2);
      }
      const next = page.locator('.up-nav .primary'),
        back = page.locator('.up-nav .second');
      await next.click();
      if (keep && regions)
        assert.ok(
          await page.evaluate(() =>
            window.played.every((r) => r.audio.paused && !r.audio.getAttribute('src')),
          ),
        );
      const checkPlayer = async () => {
        await page.waitForSelector('.up-pitch');
        await page.waitForFunction(
          () => document.querySelector('#comparePanel [data-source=oud]')?.disabled === false,
        );
        assert.equal(await page.locator('#comparePanel').count(), 1);
        assert.equal(await page.locator('#comparePanel [data-source=original]').isDisabled(), !keep);
      };
      await checkPlayer();
      for (const pitch of ['video', 'standard', 'video']) {
        const btn = page.locator('[data-pitch="' + pitch + '"]');
        await btn.click();
        await checkPlayer();
        assert.equal(await btn.getAttribute('aria-pressed'), 'true');
      }
      for (let k = 0; k < 2; k++) {
        await next.click();
        await back.click();
        await checkPlayer();
      }
      await page.reload();
      await page.waitForSelector('.up-go');
    }
    assert.deepEqual(errors, []);
    console.log(
      engine,
      'review passed. Tuning revisits with and without media. Phrase controls tested:',
      regions,
    );
  } finally {
    clearTimeout(timer);
    await browser.close();
  }
}
check().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
