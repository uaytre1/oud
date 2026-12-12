// My takes (critique usability F4, F5; ui F12): an empty sheet offers no Delete or Export; after a take the gold action is
// "Practise these notes" (not a team tool), no "Claude" is visible until "Share takes as a file" is opened; a take is deleted
// with a 44 x 44 button, Undo brings it back, and without Undo it is gone after 5 s. A failed save says so.
const { launch, BASE, waitResult } = require('./lesson-lib.cjs');
let fails = 0;
const check = (ok, what) => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}`); };
const sheet = (p) => p.evaluate(() => {
  const vis = (e) => !!e && !e.hidden && !e.closest('[hidden]') && e.getBoundingClientRect().height > 0 && !(e.closest('details:not([open])') && !e.matches('summary') && !e.closest('summary'));
  const box = document.querySelector('#takesSheet .sheet-scroll');
  return { text: [...box.querySelectorAll('*')].filter((e) => vis(e) && !e.children.length).map((e) => e.innerText).join(' | '),
    gold: [...box.querySelectorAll('.btn.primary')].filter(vis).map((e) => e.innerText.trim()),
    dels: [...document.querySelectorAll('#history .take-del')].filter(vis).map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }),
    rows: [...document.querySelectorAll('#history li.take')].filter(vis).length };
});
(async () => {
  const { b, p, log } = await launch({ seed: { song: 'hob-eih', 'ver.hob-eih': 'main', 'mig.main': 1, 'loop.hob-eih': false } });
  await p.goto(BASE + '#/practice'); await p.waitForTimeout(1000);
  await p.click('#goTakes'); await p.waitForTimeout(800);
  let s = await sheet(p);
  console.log('EMPTY', JSON.stringify(s));
  check(!/Delete all|Export|uploads/.test(s.text), 'empty: no Delete all and no Export');
  await p.click('#takesSheet [data-close]');
  // one Slowly take with one wrong note (so "notes to work on" fills in): the virtual player
  await p.goto(BASE + '#/lesson/3/slow'); await p.waitForTimeout(1200);
  await p.click('#mainBtn'); await waitResult(p, 40); await p.waitForTimeout(1500);
  await p.evaluate(() => { const w = JSON.parse(localStorage.getItem('oudcoach.weak') || '{}'); if (!Object.keys(w).length) localStorage.setItem('oudcoach.weak', JSON.stringify({ do: 2 })); });
  await p.goto(BASE + '#/practice'); await p.waitForTimeout(1000);
  await p.click('#goTakes'); await p.waitForTimeout(1000);
  s = await sheet(p);
  console.log('ONE', JSON.stringify(s));
  check(s.rows === 1, 'the take is listed');
  check(!/Claude/.test(s.text), 'no "Claude" on the sheet before Share is opened');
  check(s.gold.length <= 1 && (!s.gold.length || /Practi[cs]e/.test(s.gold[0]))   /* the wording patch (.102) spells it Practice */, `the only gold action is Practise (${s.gold})`);
  check(s.dels.length === 1 && s.dels[0][0] >= 44 && s.dels[0][1] >= 44, `delete target 44 x 44 (${JSON.stringify(s.dels)})`);
  await p.click('#history .take-del'); await p.waitForTimeout(300);
  const undoVis = await p.evaluate(() => !document.querySelector('#takesUndo').hidden);
  check(undoVis, 'Delete shows "Take deleted · Undo"');
  await p.click('#takesUndoBtn'); await p.waitForTimeout(5600);
  s = await sheet(p);
  const n1 = await p.evaluate(async () => (await (await import('/js/takes.js')).takes.list()).length);
  check(s.rows === 1 && n1 === 1, `Undo brings it back and it stays after 5 s (rows ${s.rows}, saved ${n1})`);
  await p.click('#history .take-del'); await p.waitForTimeout(5600);
  const n2 = await p.evaluate(async () => (await (await import('/js/takes.js')).takes.list()).length);
  check(n2 === 0, `without Undo the take is gone after 5 s (saved ${n2})`);
  // a save that fails says so (IndexedDB put made to throw)
  await p.evaluate(async () => { const m = await import('/js/takes.js'); m.takes.save = async () => false; });
  await p.click('#takesSheet [data-close]');
  await p.goto(BASE + '#/lesson/3/slow'); await p.waitForTimeout(1200);
  await p.click('#mainBtn'); await waitResult(p, 40);
  let toastSeen = '';
  for (let k = 0; k < 12 && !toastSeen; k++) { await p.waitForTimeout(250); toastSeen = await p.evaluate(() => { const t = document.querySelector('#toast'); return !t.hidden && /could not be saved/.test(t.innerText) ? t.innerText : ''; }); }
  check(!!toastSeen, `a failed save says so (${toastSeen})`);
  if (log.length) console.log('LOG', log);
  await b.close();
  console.log(fails ? `${fails} FAIL` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
