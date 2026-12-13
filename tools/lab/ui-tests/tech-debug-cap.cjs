// Review T13 (2026-12-13): window.__coach.notes / results keep at most 500 entries (DEBUG_CAP, js/app.js top).
// usage: PWMOD=<playwright> node tools/lab/ui-tests/tech-debug-cap.cjs [base url, default http://127.0.0.1:8990/]
const pw = require(process.env.PWMOD || 'playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8990/';
(async () => {
  const b = await pw.chromium.launch(), ctx = await b.newContext({ serviceWorkers: 'block' }), p = await ctx.newPage();
  await p.goto(BASE); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => {
    const d = window.__coach; for (let i = 0; i < 2000; i++) { d.notes.push({ t: i }); d.results.push({ i }); }
    return { notes: d.notes.length, results: d.results.length, last: d.notes[d.notes.length - 1].t, mapOk: d.notes.map((x) => x.t).length === d.notes.length };
  });
  await b.close();
  console.log(`after 2000 pushes: notes ${r.notes}, results ${r.results}, last note t=${r.last}`);
  const ok = r.notes <= 500 && r.results <= 500 && r.last === 1999 && r.mapOk;
  console.log(ok ? 'PASS tech-debug-cap' : 'FAIL tech-debug-cap'); process.exit(ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
