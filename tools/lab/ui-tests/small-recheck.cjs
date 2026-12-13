// small builder (2026-12-13): measures RC12-RC15 of recheck-13-6. Chromium, virtual player.
//   PWMOD=... BASE=http://127.0.0.1:8995/ node tools/lab/ui-tests/small-recheck.cjs [outDir] [sizes]
// RC12 In time result: chips with no verdict mark; RC13 song page .sg-k cut; RC14 Settings segment and hairline insets;
// RC15 Slowly at rest: the Pass line against the instruction (size / weight / colour).
const { launch, waitResult, BASE } = require('./lesson-lib.cjs');
const OUT = process.argv[2] || '';
const SIZES = (process.argv[3] || '320x568,390x844').split(',').map((x) => x.split('x').map(Number));
const SEED = { song: 'hob-eih', 'ver.hob-eih': 'main', 'mig.main': 1, 'loop.hob-eih': false, prog: { 'hob-eih/p1/3': { heard: 1 } } };
setTimeout(() => { console.log('GUARD TIMEOUT'); process.exit(2); }, 300000);
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
(async () => {
  for (const [w, h] of SIZES) {
    const tag = `${w}x${h}`;
    const { b, p, log } = await launch({ w, h, seed: SEED });
    const shot = (nm) => (OUT ? p.screenshot({ path: `${OUT}/${tag}-${nm}.png` }) : null);
    // RC13
    await p.goto(BASE + '#/song'); await p.waitForTimeout(1300); await shot('song');
    const k = await p.evaluate(() => { const e = document.querySelector('#songView .sg-k'); const r = e.getBoundingClientRect(); return { cut: e.scrollWidth > e.clientWidth + 1, text: e.innerText, h: Math.round(r.height) }; });
    ok(!k.cut, `${tag} RC13 song .sg-k not cut ("${k.text}", ${k.h} px high)`);
    // RC14
    await p.goto(BASE + '#/settings'); await p.waitForTimeout(1300); await shot('settings');
    const s = await p.evaluate(() => {
      const seg = document.querySelector('#setLearn'), row = seg.closest('.srow'), grp = row.closest('.sc-rows');
      const gr = grp.getBoundingClientRect(), sr = seg.getBoundingClientRect();
      const ins = (g) => [...g.querySelectorAll('.srow')].filter((e) => e.getBoundingClientRect().height > 0).map((e) => {
        const c = getComputedStyle(e), a = getComputedStyle(e, '::after'), bb = parseFloat(c.borderBottomWidth);
        const gl = g.getBoundingClientRect(), r = e.getBoundingClientRect();
        if (bb > 0) return { l: Math.round(r.left - gl.left), r: Math.round(gl.right - r.right), how: 'border' };
        if (a.content !== 'none' && parseFloat(a.height) > 0) return { l: Math.round(r.left - gl.left + parseFloat(a.left || 0)), r: Math.round(gl.right - r.right + parseFloat(a.right || 0)), how: 'after' };
        return null; }).filter(Boolean);
      const groups = [...document.querySelectorAll('#settings .sc-rows, .sc-rows')].filter((g) => g.getBoundingClientRect().height > 0);
      return { segRightGap: Math.round(gr.right - sr.right), segRight: Math.round(sr.right), cardRight: Math.round(gr.right), lines: groups.map((g) => ins(g)) };
    });
    ok(s.segRightGap >= 14, `${tag} RC14 By notes segment ${s.segRightGap} px from the card edge (right ${s.segRight} of ${s.cardRight})`);
    const insets = new Set(s.lines.flat().map((x) => x.l + '/' + x.r));
    ok(insets.size <= 1, `${tag} RC14 row hairline insets (left/right) in every group: ${JSON.stringify(s.lines.map((g) => [...new Set(g.map((x) => x.l + '/' + x.r + x.how))]))}`);
    // RC15
    await p.goto(BASE + '#/lesson/2/slow'); await p.waitForTimeout(1500); await shot('slow-rest');
    const r = await p.evaluate(() => {
      const all = [...document.querySelectorAll('#lesson *')].filter((e) => e.getBoundingClientRect().height > 0 && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
      const find = (re) => all.find((e) => re.test(e.innerText));
      const st = (e) => { if (!e) return null; const c = getComputedStyle(e); return { sel: e.id || e.className, fs: c.fontSize, fw: c.fontWeight, col: c.color, t: e.innerText.trim().slice(0, 30) }; };
      return { pass: st(find(/^Pass:/)), instr: st(find(/^String \d/)) };
    });
    console.log(`   ${tag} RC15 pass=${JSON.stringify(r.pass)} instr=${JSON.stringify(r.instr)}`);
    ok(r.pass && r.instr && parseFloat(r.pass.fs) < parseFloat(r.instr.fs) && r.pass.col !== r.instr.col, `${tag} RC15 Pass line is a quieter caption (${r.pass && r.pass.fs}/${r.pass && r.pass.fw} vs ${r.instr && r.instr.fs}/${r.instr && r.instr.fw})`);
    // RC12
    await p.goto(BASE + '#/lesson/1/time'); await p.waitForTimeout(1200);
    await p.click('#mainBtn');
    if (await waitResult(p, 45)) {
      await p.waitForTimeout(600); await shot('time-result');
      const c = await p.evaluate(() => {
        const box = document.querySelector('#result');
        const beads = [...box.querySelectorAll('.r-beads > span')].filter((e) => e.getBoundingClientRect().height > 0);
        const m = box.innerText.match(/(\d+) of (\d+) right/);
        return { of: m ? +m[2] : -1, n: beads.length, noMark: beads.filter((e) => !e.querySelector('.bx-x, .bx-ok') && !e.classList.contains('miss')).map((e) => e.className + ' ' + e.innerText.trim()), cls: beads.map((e) => e.className).join(',') };
      });
      ok(c.noMark.length === 0, `${tag} RC12 every result chip has a verdict mark or is a dashed not-heard (unmarked: ${JSON.stringify(c.noMark)}; ${c.cls})`);
      ok(c.n === c.of, `${tag} RC12 chips ${c.n} = the count's "of" ${c.of}`);
    } else ok(false, `${tag} RC12 no In time result`);
    if (log.length) console.log('LOG', log.slice(0, 4));
    await b.close();
  }
  console.log(`DONE ${pass} PASS ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
})();
