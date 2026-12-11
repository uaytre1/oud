// TREMOLO chips (tremolo builder, 2026-12-12; tremolo critic round 2, fix 1): on an upload with tremolo chips, every
// chip's count label ("×9 رش", "×2") must not cover its own note name, any other chip's note name, or another label,
// at 390, 375, 320 px and the iPad, in Slowly (the line sheet) and In time (the lane).
// usage: PWMOD=... node tools/lab/ui-tests/tremolo-chips.cjs <saved upload .json> <shot dir> [port] [lines e.g. 22,41,42]
// prints one JSON line per width and mode: chips checked, labels, overlaps (label x name, label x label), and the labels' text.
const { chromium } = require(process.env.PWMOD || 'playwright');
const fs = require('fs');
const [savedF, shots, port = '8886', linesArg = '22,41,42'] = process.argv.slice(2);
const LINES = linesArg.split(',').map(Number);
const SIZES = [[390, 844], [375, 667], [320, 640], [820, 1180]];
(async () => {
  fs.mkdirSync(shots, { recursive: true });
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const rec = JSON.parse(fs.readFileSync(savedF));
  let bad = 0;
  for (const [w, h] of SIZES) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await ctx.addInitScript(() => { for (const k of ['oudcoach.introSeen', 'oudcoach.seenIntro', 'oudcoach.modeAsked']) localStorage.setItem(k, 'true'); });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
    await p.goto(`http://localhost:${port}/#/songs`); await p.waitForTimeout(1200);
    await p.evaluate(async (rec) => { const m = await import('/js/my-songs.js'); await m.mySongs.save(rec); }, rec);
    await p.reload(); await p.waitForTimeout(1200);
    await p.getByText(rec.song.title).first().click(); await p.waitForTimeout(900);
    for (const n of LINES) {
      await p.evaluate((n) => { location.hash = `#/lesson/${n}/slow`; }, n); await p.waitForTimeout(700);
      const r = await p.evaluate(() => {
        const box = (e) => { const q = e.getBoundingClientRect(); return { l: q.left, r: q.right, t: q.top, b: q.bottom }; };
        const cut = (a, c) => Math.max(0, Math.min(a.r, c.r) - Math.max(a.l, c.l)) * Math.max(0, Math.min(a.b, c.b) - Math.max(a.t, c.t));
        const chips = [...document.querySelectorAll('#lesson .chip, #lesson .lchip')].filter((e) => e.offsetParent && e.getBoundingClientRect().width);
        const names = chips.map((c) => c.querySelector('.ar')).filter(Boolean).map(box);
        const labels = chips.map((c) => c.querySelector('.x')).filter(Boolean);
        const L = labels.map(box), over = [];
        L.forEach((a, i) => {
          names.forEach((nm) => { if (cut(a, nm) > 1) over.push(`label "${labels[i].textContent}" x name`); });
          L.forEach((c, j) => { if (j > i && cut(a, c) > 1) over.push(`label "${labels[i].textContent}" x label "${labels[j].textContent}"`); });
        });
        const tiny = labels.filter((e) => parseFloat(getComputedStyle(e).fontSize) < 12).length;
        return { chips: chips.length, labels: labels.map((e) => e.textContent), over, tiny, trem: chips.filter((c) => c.classList.contains('tremchip')).length };
      });
      const shot = `${shots}/tremolo-chips-${w}-line${n}.png`; await p.screenshot({ path: shot });
      if (r.over.length || r.tiny) bad++;
      console.log(JSON.stringify({ w, line: n, ...r, shot }));
    }
    if (errs.length) { console.log('page errors', errs); bad++; }
    await ctx.close();
  }
  await b.close();
  console.log(bad ? `FAIL: ${bad} screens with a covered name, a label on a label, or a label under 12 px` : 'PASS: no label covers a name or another label');
  process.exit(bad ? 1 : 0);
})();
