// SONG_MOVE (2026-12-14, the owner: "you can't change it after you put the song in the app"): a song made from a recording
// can be moved 3 half steps down to 3 up from its ⋯ Song options, the move is saved (it survives a reload), and moving
// back gives the song exactly as read. Reads one short recording first (about 15-60 s).
//   PWMOD=<.../pw/node_modules/playwright> node tools/lab/ui-tests/song-move.cjs <short wav> <base url> [out dir]
const { chromium } = require(process.env.PWMOD);
const WAV = process.argv[2], BASE = process.argv[3] || 'http://127.0.0.1:8997/', OUT = process.argv[4] || '';
let fails = 0;
const check = (ok, name, info) => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${info !== undefined ? ' · ' + JSON.stringify(info) : ''}`); };
const recs = (p) => p.evaluate(() => new Promise((res) => { const q = indexedDB.open('oudcoach-mysongs', 1);
  q.onsuccess = () => { const t = q.result.transaction('songs').objectStore('songs').getAll(); t.onsuccess = () => res(t.result.map((r) => ({ id: r.id, hasBase: !!r.base,
    keys: r.song.versions[0].passes[0].notes.map((n) => n[1]), maqam: r.song.maqam, tuning: r.song.versions[0].tuning }))); }; q.onerror = () => res([]); }));
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(BASE + '#/upload'); await p.waitForTimeout(1500);
  await p.setInputFiles('#upFile', WAV);
  const t0 = Date.now();
  while (Date.now() - t0 < 180000) { await p.waitForTimeout(2000); if ((await recs(p)).length) break; }
  await p.waitForTimeout(1500);
  const r0 = (await recs(p))[0];
  check(!!r0, 'the recording was read and saved', r0 && { maqam: r0.maqam, n: r0.keys.length });
  if (!r0) { await b.close(); process.exit(1); }
  const openSheet = async () => {
    await p.evaluate((id) => { location.hash = '#/songs'; }, r0.id); await p.waitForTimeout(700);
    await p.evaluate(() => { location.hash = '#/song'; }); await p.waitForTimeout(900);
    await p.click('#svMoreBtn'); await p.waitForTimeout(900);
  };
  // the song page shows the last song opened; open the made song through its row on Songs
  await p.evaluate(() => { location.hash = '#/songs'; }); await p.waitForTimeout(900);
  const row = await p.$(`text=${(await p.evaluate(async () => { const q = await new Promise((res) => { const o = indexedDB.open('oudcoach-mysongs', 1); o.onsuccess = () => { const t = o.result.transaction('songs').objectStore('songs').getAll(); t.onsuccess = () => res(t.result); }; }); return q[0].song.title; }))}`);
  if (row) { await row.click(); await p.waitForTimeout(1000); }
  await p.click('#svMoreBtn'); await p.waitForTimeout(1200);
  const state = () => p.evaluate(() => { const r = document.querySelector('#svMove'); return r && { hidden: r.hidden, text: r.innerText.replace(/\s+/g, ' ').trim(),
    minus: r.querySelector('button:first-child')?.disabled, plus: r.querySelector('button:last-child')?.disabled, h: Math.round(r.getBoundingClientRect().height) }; });
  const s0 = await state();
  check(s0 && !s0.hidden && /As read/.test(s0.text), 'Song options shows Move the song, "As read"', s0);
  if (OUT) await p.screenshot({ path: OUT + '/song-move-sheet.png' });
  await p.click('#svMove button:last-child'); await p.waitForTimeout(1500);
  const s1 = await state(), r1 = (await recs(p))[0];
  check(s1 && /up/.test(s1.text), 'after +, the row says how far up', s1 && s1.text);
  check(r1.hasBase && r1.tuning.moved > 0 && r1.keys.join() !== r0.keys.join(), 'the saved song moved up and keeps its as-read base', { moved: r1.tuning.moved, maqam: r1.maqam });
  await p.reload(); await p.waitForTimeout(2500);
  const r1b = (await recs(p))[0];
  check(r1b.tuning.moved === r1.tuning.moved && r1b.keys.join() === r1.keys.join(), 'the move survives a reload', r1b.tuning.moved);
  await p.evaluate(() => { location.hash = '#/song'; }); await p.waitForTimeout(1200);
  await p.click('#svMoreBtn'); await p.waitForTimeout(1200);
  const s2 = await state();
  check(s2 && /up/.test(s2.text), 'after the reload, Song options still says it is moved', s2 && s2.text);
  // back down to as read
  for (let i = 0; i < 3; i++) { const st = await state(); if (/As read/.test(st.text)) break; await p.click('#svMove button:first-child'); await p.waitForTimeout(1500); }
  const s3 = await state(), r3 = (await recs(p))[0];
  check(/As read/.test(s3.text), 'moving back down reaches "As read"', s3.text);
  check(r3.keys.join() === r0.keys.join() && r3.maqam === r0.maqam && !r3.tuning.moved && Math.abs(r3.tuning.offset - r0.tuning.offset) < 1e-6,
    'as read again: the same notes, maqam and tuning as first read', { maqam: r3.maqam, tuning: r3.tuning });
  const svT = await p.evaluate(() => document.querySelector('#svScaleName')?.textContent || '');
  check(errs.length === 0, 'no page errors', errs.slice(0, 3));
  console.log('scale line now:', svT);
  await b.close();
  console.log(fails ? `${fails} FAIL` : 'ALL PASS');
  process.exit(fails ? 1 : 0);
})();
