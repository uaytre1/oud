// The learning path (PATH_IN_TODAY, .158, the owner: "Daily and your path I agree": one place says what to do next).
// Today's "Also today" row is the path's next step and opens it (the guide, the tuner, the exercise); the path screen keeps
// the map (stage, steps, other stages) and points to Today; ticking a step on the map moves Today's row on; browsing
// another stage and making it current works and is saved.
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
      const row = p.locator('#goCoursePath'), title = p.locator('#homePathT');
      assert.equal(await title.textContent(), 'How to sit and hold');
      assert.match(await p.locator('#homePathSub').textContent(), /^Stage 1 of 8/);
      await row.scrollIntoViewIfNeeded();
      const frame = await row.boundingBox();
      assert.ok(frame.height >= 44);
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), viewport.width);
      if (output) { await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: output + '/' + name + '-today.png' }); }

      await row.click();                                       // the guide opens over Today and counts as read
      await p.locator('#howtoSheet').waitFor({ state: 'visible' });
      await p.locator('#howtoSheet [data-close]').first().click();
      assert.equal(await title.textContent(), 'Tune your oud');
      await row.click();
      await p.waitForURL('**/#/tuner');
      await p.locator('#tunerView [data-back]').click();
      await p.waitForURL((u) => u.hash === '' || u.hash === '#/');
      assert.equal(await title.textContent(), 'Open strings');
      await row.click();
      await p.waitForURL('**/#/lesson/all/slow');

      // the map: the stage, "Next, on Today", one button back to Today
      await p.goto(base + '#/path');
      const suggestion = p.locator('.path-next-step strong');
      assert.equal(await suggestion.textContent(), 'Open strings');
      assert.equal(await p.locator('.path-next-step small').textContent(), 'Next, on Today');
      assert.equal(await p.locator('.path-recommendation .primary').count(), 0);
      if (output) await p.screenshot({ path: output + '/' + name + '-path.png' });
      await p.locator('#pathSteps summary').click();
      await p.getByRole('button', { name: 'Mark complete: Open strings', exact: true }).click();
      assert.equal(await suggestion.textContent(), 'Risha: 1 per beat');
      await p.getByRole('button', { name: 'Undo completion for Open strings', exact: true }).click();
      assert.equal(await suggestion.textContent(), 'Open strings');
      await p.locator('.path-recommendation .btn').click();
      await p.waitForURL((u) => u.hash === '' || u.hash === '#/');
      assert.equal(await title.textContent(), 'Open strings');

      // browsing another stage and making it current
      await p.goto(base + '#/path');
      await p.locator('#pathStages summary').click();
      await p.locator('#pathStageList button').nth(1).click();
      assert.match(await p.locator('.path-recommendation h1').textContent(), /first maqam/);
      assert.equal(await p.evaluate(() => localStorage.getItem('oudcoach.path.stage')), null);
      await p.locator('.path-recommendation .primary').click();
      assert.equal(await suggestion.textContent(), 'Fingers 1 and 2');
      await p.goto(base + '#/'); await p.reload();
      assert.equal(await title.textContent(), 'Fingers 1 and 2');
      assert.deepEqual(errors, []);
      await p.close();
    }
    console.log('PASS: the path\'s next step on Today (guide, tuner, exercise), the map pointing to Today, ticks, browsing stages, on phone and iPad.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
