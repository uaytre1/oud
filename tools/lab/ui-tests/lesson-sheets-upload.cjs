// (1) Lesson sheets are dialogs (critique ui F11): opening the lesson settings moves focus inside; Escape closes it and focus
// returns to the gear; the same for My takes. (2) Uploaded song (usability F8): after "Open song and practice", the gold
// "Practice line 1" ends above the first screen's bottom at 390 x 844 (<= 800) and 375 x 667 (<= 620).
// usage: node lesson-sheets-upload.cjs [<short oud wav to upload>]   (without a file only part 1 runs)
const { launch, BASE } = require('./lesson-lib.cjs');
const file = process.argv[2];
let fails = 0;
const check = (ok, what) => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}`); };
(async () => {
  {
    const { b, p } = await launch({ vp: false, seed: { song: 'hob-eih', 'ver.hob-eih': 'main', 'mig.main': 1 } });
    await p.goto(BASE + '#/lesson/1/slow'); await p.waitForTimeout(1000);
    await p.focus('#lesson [data-gear]'); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
    const inside = await p.evaluate(() => !document.querySelector('#settings').hidden && document.querySelector('#settings').contains(document.activeElement));
    check(inside, 'lesson settings: focus moves into the sheet');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    const back = await p.evaluate(() => ({ closed: document.querySelector('#settings').hidden, gear: document.activeElement === document.querySelector('#lesson [data-gear]') }));
    check(back.closed && back.gear, `Escape closes it and focus returns to the gear (${JSON.stringify(back)})`);
    await p.goto(BASE + '#/practice'); await p.waitForTimeout(900);
    await p.focus('#goTakes'); await p.keyboard.press('Enter'); await p.waitForTimeout(600);
    const tin = await p.evaluate(() => document.querySelector('#takesSheet').contains(document.activeElement));
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    const tback = await p.evaluate(() => document.querySelector('#takesSheet').hidden && document.activeElement === document.querySelector('#goTakes'));
    check(tin && tback, 'My takes: focus in, Escape out, focus back');
    await b.close();
  }
  if (file) for (const [w, h, max] of [[390, 844, 800], [375, 667, 620]]) {
    const { b, p, log } = await launch({ vp: false, w, h });
    p.on('dialog', (d) => d.accept());
    await p.goto(BASE + '#/upload'); await p.waitForTimeout(1000);
    const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('text=Choose a video or sound file')]);
    await fc.setFiles(file);
    await p.waitForSelector('text=Practice line 1 ›', { timeout: 300000 });
    await p.click('text=Practice line 1 ›'); await p.waitForTimeout(1500);   // U12 (fix round): it opens line 1; the song page is one Back away
    await p.evaluate(() => { location.hash = '#/song'; }); await p.waitForTimeout(1500);
    const r = await p.evaluate(() => { const e = document.querySelector('#svContinue'); const x = e.getBoundingClientRect(); return { text: e.innerText.trim(), hidden: e.hidden || !!e.closest('[hidden]'), bottom: Math.round(x.bottom), compare: Math.round(document.querySelector('#songCompareSlot').getBoundingClientRect().top) }; });
    console.log(`${w}x${h}`, JSON.stringify(r));
    check(!r.hidden && /Practice line/.test(r.text) && r.bottom <= max, `${w}x${h}: "${r.text}" ends at ${r.bottom} (<= ${max})`);
    if (log.length) console.log('LOG', log.slice(0, 5));
    await b.close();
  }
  console.log(fails ? `${fails} FAIL` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
