// Lesson fix builder (review 2026-12-13 R4): In time lane, a close note's name must never be cut ("صول" in a 26 px box read
// as another word). For every line of the four songs, at phone and iPad sizes, the lane is built at rest and each chip's
// name is measured against its box; and two names in the same row must not overlap (the L1 rule: "صولري").
//   PWMOD=<.../pw/node_modules/playwright> BASE=http://127.0.0.1:8991/ node tools/lab/ui-tests/lessonfix-r4.cjs [sizes]
// Pass: 0 cut names, 0 same-row overlaps.
const { launch, BASE } = require('./lesson-lib.cjs');
const SIZES = (process.argv[2] || '390x844,320x568,375x667,820x1180').split(',').map((x) => x.split('x').map(Number));
const SONGS = ['hob-eih', 'ahib-al-lail', 'hob-min-tihib', 'motashabiha'];
setTimeout(() => { console.log('GUARD TIMEOUT'); process.exit(2); }, 300000);
(async () => {
  let cut = 0, over = 0, chips = 0, lines = 0;
  for (const [w, h] of SIZES) {
    const { b, p, log } = await launch({ w, h, vp: false, seed: { 'mig.main': 1 } });
    await p.goto(BASE + '#/'); await p.waitForTimeout(400);
    for (const sid of SONGS) {
      let lastTitle = '';
      for (let k = 1; k <= 14; k++) {
        await p.evaluate((s) => localStorage.setItem('oudcoach.song', JSON.stringify(s)), sid);
        await p.goto(BASE + `?s=${sid}-${k}#/lesson/${k}/time`); await p.waitForTimeout(700);
        const r = await p.evaluate(() => {
          const title = document.querySelector('#lsTitle').textContent;
          const out = { title, cut: [], over: [], n: 0 };
          const cs = [...document.querySelectorAll('#lane .lchip')];
          const rows = { 'row-a': [], 'row-b': [] };
          for (const c of cs) {
            const lc = c.firstElementChild, ar = lc.querySelector('.ar'); out.n++;
            const st = getComputedStyle(lc), inner = lc.clientWidth - parseFloat(st.paddingLeft) - parseFloat(st.paddingRight);
            if (ar.scrollWidth > inner + 1) out.cut.push(`${ar.textContent} ${ar.scrollWidth}>${Math.round(inner)}`);
            const m = /translateX\(([-\d.]+)px\)/.exec(c.style.transform); const x = m ? +m[1] : 0;
            // the name's own box, in the chip's frame (the chip rides the lane by translateX): names must not touch
            const ab = ar.getBoundingClientRect(), cb = c.getBoundingClientRect();
            for (const rw of ['row-a', 'row-b']) if (c.classList.contains(rw)) rows[rw].push({ x: x + (ab.left - cb.left), w: ab.width, t: ar.textContent });
          }
          for (const list of Object.values(rows)) { list.sort((a, b) => a.x - b.x); for (let i = 1; i < list.length; i++) { const a = list[i - 1], b = list[i]; const gap = b.x - (a.x + a.w); if (gap < 0) out.over.push(`${a.t}|${b.t} ${Math.round(gap)}`); } }
          return out;
        });
        if (r.title === lastTitle) break; lastTitle = r.title; lines++;
        chips += r.n; cut += r.cut.length; over += r.over.length;
        if (r.cut.length || r.over.length) console.log(`${w}x${h} ${sid} line ${k}: cut ${JSON.stringify(r.cut)} overlap ${JSON.stringify(r.over)}`);
      }
    }
    if (log.length) console.log('LOG', log.slice(0, 3));
    await b.close();
  }
  console.log(`${lines} lines, ${chips} chips: ${cut} cut names, ${over} same-row name overlaps`);
  console.log(cut || over ? 'FAIL' : 'ALL PASS'); process.exit(cut || over ? 1 : 0);
})();
