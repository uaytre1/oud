// Playwright test of the Mirror review page's audition choices (tools/lab/spot_review.py --choices).
// usage: PWMOD=<playwright> node tools/lab/spot_choices_test.cjs <review .html built with --choices>
// Checks: one row per extra pick with 3 note buttons; a note button plays its own clip; Pick / No note are kept after a
// reload; Save downloads a candidate JSON with exactly the chosen notes. Exits 1 on any failure.
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PWMOD || 'playwright');
const file = path.resolve(process.argv[2]);
let failed = 0;
const check = (ok, what) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${what}`); if (!ok) failed++; };
(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ acceptDownloads: true, viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('file://' + file);
  await page.evaluate(() => localStorage.clear()); await page.reload();
  const n = await page.evaluate(() => D.choices.length);
  const rows = page.locator('#choices .choice');
  check(n > 0 && await page.locator('#chooseSec').isVisible(), `choices section shown (${n} extra picks)`);
  check(await rows.count() === n, 'one row per extra pick');
  check(await rows.first().locator('[data-a=hear]').count() === 3, 'first row has 3 note buttons');
  // a note button plays that choice's clip (not the player track)
  await rows.nth(0).locator('[data-a=hear]').nth(1).click(); await page.waitForTimeout(600);
  const st = await page.evaluate(() => { const k = D.choices[0].choices[1].clip; return { clip: !audio[k].paused && audio[k].currentTime > 0, player: !audio.Player.paused }; });
  check(st.clip && !st.player, 'note button plays its own clip');
  await rows.nth(0).locator('[data-a=real]').click(); await page.waitForTimeout(400);
  check(await page.evaluate(() => !audio.Player.paused), 'Real plays the player');
  await page.click('#stop');
  // choose: row 0 -> 2nd note, row 1 -> 1st note, row 2 -> No note
  await rows.nth(0).locator('[data-a=pick]').nth(1).click();
  if (n > 1) await rows.nth(1).locator('[data-a=pick]').nth(0).click();
  if (n > 2) await rows.nth(2).locator('[data-a=none]').click();
  await page.reload();
  check(await page.locator('#choices .choice button.on').count() === Math.min(n, 3), 'choices kept after reload');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#saveChoices')]);
  const out = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
  const want = await page.evaluate(() => [[D.choices[0].t, D.choices[0].choices[1].key], D.choices[1] && [D.choices[1].t, D.choices[1].choices[0].key]].filter(Boolean));
  check(out.add.length === want.length && out.add.every((a, i) => a[0] === want[i][0] && a[1] === want[i][1]), `saved candidate JSON adds the chosen notes (${JSON.stringify(out.add)})`);
  check(out.notANote.length === (n > 2 ? 1 : 0) && out.notChosen === n - Math.min(n, 3), 'saved JSON lists "no note" and the unchosen count');
  check(dl.suggestedFilename().endsWith('-choices.json') && /not in the song/.test(out.owner), `file name ${dl.suggestedFilename()}, marked not in the song`);
  check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close(); process.exitCode = failed ? 1 : 0;
})().catch((e) => { console.error(e); process.exitCode = 1; });
