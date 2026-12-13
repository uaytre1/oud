// Shell fix builder (2026-12-13 fix round; review V19): a CSS clean-up must not change how anything is drawn. Dumps the
// computed style of every element (and its ::before / ::after) on the tuner and Record my oud at 390x844 and 320x568
// into <out-dir>/styles.json; with a second dir, compares the two dumps (screenshots of the tuner are not stable: its
// meters move by themselves).
// usage: PWMOD=<playwright> node tools/lab/ui-tests/shellfix-same-shots.cjs <base-url> <out-dir> [compare-with-dir]
const { chromium } = require(process.env.PWMOD || 'playwright');
const fs = require('fs'), path = require('path');
const [BASE, OUT, CMP] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const DUMP = (sel) => {
  const out = {}, seen = new Map();
  for (const e of document.querySelectorAll(sel + ', ' + sel + ' *')) {
    const id = `${e.tagName}${e.id ? '#' + e.id : ''}.${String(e.className && (e.className.baseVal ?? e.className)).trim().replace(/\s+/g, '.')}`;
    const n = (seen.get(id) || 0) + 1; seen.set(id, n); const key = id + '@' + n;
    if (e.matches('.g-needle, .g-needle *')) continue;   // the needle follows the audio clock
    const one = (pe) => { const c = getComputedStyle(e, pe); const o = {}; for (let i = 0; i < c.length; i++) { const n = c[i]; if (!/transition|animation/.test(n)) o[n] = c.getPropertyValue(n); } return o; };
    out[key] = { el: one(null), before: one('::before'), after: one('::after') };
  }
  return out;
};
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const all = {};
  for (const [w, h] of [[390, 844], [320, 568]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    await ctx.grantPermissions(['microphone'], { origin: BASE.replace(/\/$/, '') });
    await ctx.addInitScript(() => { for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true'); });
    const p = await ctx.newPage();
    await p.goto(BASE + '#/record-oud'); await p.waitForTimeout(1500);
    all[`record-oud-${w}`] = await p.evaluate(DUMP, '#recordOudView');
    await p.goto(BASE + '#/tuner'); await p.waitForTimeout(1500);
    await p.evaluate(() => { if (window.__coach && window.__coach.tuner) window.__coach.tuner.stop(); });
    await p.waitForTimeout(300);
    all[`tuner-${w}`] = await p.evaluate(DUMP, '#tunerView');
    await ctx.close();
  }
  await b.close();
  fs.writeFileSync(path.join(OUT, 'styles.json'), JSON.stringify(all));
  if (CMP) {
    const old = JSON.parse(fs.readFileSync(path.join(CMP, 'styles.json'), 'utf8')); let bad = 0;
    for (const [scr, els] of Object.entries(all)) {
      const diffs = [];
      for (const [k, v] of Object.entries(els)) for (const part of ['el', 'before', 'after']) for (const [n, val] of Object.entries(v[part])) {
        if (!(old[scr] && old[scr][k])) continue;   // an element only one run drew (a toast, an icon swapped in late)
        const o = old[scr][k][part][n]; if (o !== val) diffs.push(`${k} ${part} ${n}: ${o} -> ${val}`);
      }
      console.log((diffs.length ? 'FAIL ' : 'PASS ') + `${scr}: ${Object.keys(els).length} elements, computed styles the same` + (diffs.length ? ' ' + JSON.stringify(diffs.slice(0, 8)) : ''));
      if (diffs.length) bad++;
    }
    process.exit(bad ? 1 : 0);
  }
})();
