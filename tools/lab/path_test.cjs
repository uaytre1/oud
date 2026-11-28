// Usage: PWMOD=/path/to/playwright node tools/lab/path_test.cjs [port] [screenshot directory]
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PWMOD || 'playwright');
const base = 'http://localhost:' + (process.argv[2] || '8765') + '/';
const output = process.argv[3];

(async () => {
  const browser = await chromium.launch();
  try {
    for (const [name, viewport] of [
      ['short-phone', { width: 390, height: 664 }],
      ['small-phone', { width: 375, height: 667 }],
      ['ipad', { width: 820, height: 1180 }],
    ]) {
      const p = await browser.newPage({ viewport, reducedMotion: 'reduce' });
      const errors = [];
      p.on('pageerror', error => errors.push(error.message));
      await p.addInitScript(() => localStorage.setItem('oudcoach.introSeen', 'true'));
      await p.goto(base);
      await p.locator('#goCoursePath').click();

      const primary = p.locator('.path-recommendation .primary');
      const suggestion = p.locator('.path-next-step strong');
      assert.equal(await suggestion.textContent(), 'How to sit and hold');
      assert.equal(await p.locator('#pathSteps').getAttribute('open'), null);
      const frame = await primary.boundingBox();
      assert.ok(frame.height >= 44 && frame.y + frame.height < viewport.height);
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), viewport.width);
      if (output) {
        await p.evaluate(() => document.fonts.ready);
        await p.screenshot({ path: output + '/' + name + '.png' });
      }

      await primary.click();
      await p.locator('#howtoSheet').waitFor({ state: 'visible' });
      assert.equal(await suggestion.textContent(), 'Tune your oud');
      await p.locator('#howtoSheet [data-close]').first().click();
      await primary.click();
      await p.waitForURL('**/#/tuner');
      await p.locator('#tunerView [data-back]').click();
      await p.waitForURL('**/#/path');
      assert.equal(await suggestion.textContent(), 'Open strings');

      await primary.click();
      await p.waitForURL('**/#/lesson/all/slow');
      await p.locator('#lesson [data-back]').click();
      await p.waitForURL('**/#/path');
      assert.equal(await suggestion.textContent(), 'Open strings');

      await p.locator('#pathSteps summary').click();
      await p.getByRole('button', { name: 'Mark complete: Open strings', exact: true }).click();
      assert.equal(await suggestion.textContent(), 'Risha: 1 per beat');
      await p.getByRole('button', { name: 'Undo completion for Open strings', exact: true }).click();
      assert.equal(await suggestion.textContent(), 'Open strings');

      await p.locator('#pathStages summary').click();
      await p.locator('#pathStageList button').nth(1).click();
      assert.match(await p.locator('.path-recommendation h1').textContent(), /first maqam/);
      assert.equal(await p.evaluate(() => localStorage.getItem('oudcoach.path.stage')), null);
      await primary.click();
      assert.equal(await suggestion.textContent(), 'Fingers 1 and 2');
      await p.reload();
      assert.equal(await suggestion.textContent(), 'Fingers 1 and 2');
      assert.deepEqual(errors, []);
      await p.close();
    }
    console.log('PASS: one suggested step, reading guide, tuner, exercise, return, saved progress and browsing stages on phone and iPad.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
