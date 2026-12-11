// Settings (SETTINGS_CLEAN, 2026-12-06): the rows show their values, "Low strings" opens the tuning choices, a preset
// changes the value shown, 5 strings shows one low string, and each switch saves. usage: PWMOD=<playwright> node tools/lab/settings_test.cjs <port> <shots dir>
const pw = require(process.env.PWMOD); const [port, out] = process.argv.slice(2); const base = `http://localhost:${port}/`;
(async () => { const b = await pw.chromium.launch(), errs = [], res = [];
  const ok = (n, c, i = '') => res.push(`${c ? 'PASS' : 'FAIL'} ${n}${i ? ' · ' + i : ''}`);
  for (const [w, h] of [[390, 844], [375, 667]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await ctx.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('oudcoach.introSeen', 'true'); sessionStorage.setItem('seeded', '1'); } });
    const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(String(e)));
    await p.goto(base + '#/settings'); await p.waitForTimeout(800);
    const v0 = await p.textContent('#setLowVal'); ok(`${w}: Low strings shows its notes`, / · /.test(v0), v0);
    await p.click('#setLow summary'); await p.waitForTimeout(300);
    ok(`${w}: Low strings opens the presets`, await p.isVisible('#s6Presets .pchip'));
    await p.screenshot({ path: `${out}/${w}x${h}-settings-low-open.png`, fullPage: true });
    const chips = p.locator('#s6Presets .pchip'); await chips.nth(1).click(); await p.waitForTimeout(300);
    const v1 = await p.textContent('#setLowVal'), want = await chips.nth(1).locator('b').textContent();
    const bare = (x) => (x || '').replace(/[\u2066-\u2069]/g, '');   // NAMES_EXPLICIT isolates note names in the value, not in the chip
    ok(`${w}: a preset changes the value`, bare(v1) === bare(want), `${v1} / ${want}`);
    await p.click('#setCourses button[data-c="5"]'); await p.waitForTimeout(300);
    const t5 = await p.evaluate(() => [document.querySelector('#setLowT').textContent, document.querySelector('#setLowVal').textContent, document.querySelector('#s6Row').hidden]);
    ok(`${w}: 5 strings: one lowest string`, t5[0] === 'Lowest string' && !/·/.test(t5[1]) && t5[2], JSON.stringify(t5));
    await p.screenshot({ path: `${out}/${w}x${h}-settings-5-strings.png`, fullPage: true });
    await p.click('#setCourses button[data-c="6"]');
    for (const [id, key] of [['setRepeat', 'repeat'], ['setMain', 'mainOnly2'], ['setClick', null]]) {
      const before = await p.isChecked('#' + id); await p.click(`label:has(#${id})`); await p.waitForTimeout(150);
      const after = await p.isChecked('#' + id);
      const saved = key ? await p.evaluate((k) => localStorage.getItem('oudcoach.' + k), key) : 'n/a';
      ok(`${w}: ${id} switch flips and saves`, after === !before && (key ? saved === String(after) : true), `${before} -> ${after}, saved ${saved}`);
    }
    if (await p.$('#setAdvanced')) { await p.click('#setAdvanced summary'); await p.waitForTimeout(200); }   // ONE_SETTINGS (2026-12-12): team tools fold under Advanced
    await p.click('#setRecordOud'); await p.waitForTimeout(300); ok(`${w}: Record my oud row opens it`, await p.evaluate(() => location.hash === '#/record-oud'));
    await ctx.close();
  }
  ok('no page errors', !errs.length, errs.join(' | ').slice(0, 300));
  await b.close(); console.log(res.join('\n')); console.log(res.every((r) => r.startsWith('PASS')) ? 'ALL PASS' : 'SOME FAIL'); })();
