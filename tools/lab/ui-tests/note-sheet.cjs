// Download note sheet (2026-12-13): every built-in song, a made song with ornaments and a long made song, at 390x844.
// The song's ⋯ sheet -> "Download note sheet"; the PNG(s) are caught as downloads and checked:
//   decodes, width >= 1080, the title drawn, one row per line of the song (the song page's line ribs), lines in order and
//   none missing, every text inside the canvas and at least the module's minimum size, a long song split into numbered
//   pages (each page no taller than the phone-shaped cap), ASCII file names; the share path is taken on a touch phone that
//   can share files (navigator.share stubbed: the files it gets are PNGs).
// usage: PWMOD=<.../pw/node_modules/playwright> BASE=http://127.0.0.1:8994/ node tools/lab/ui-tests/note-sheet.cjs <out dir>
const fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PWMOD || 'playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8994/';
const OUT = process.argv[2];
if (!OUT) { console.log('usage: note-sheet.cjs <out dir>'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
setTimeout(() => { console.log('GUARD TIMEOUT'); process.exit(2); }, 240000);
let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`); if (!ok) fails++; };

const BUILT_IN = ['hob-eih', 'ahib-al-lail', 'hob-min-tihib', 'motashabiha', 'maqamat', 'drills', 'warmups'];
const G = { kind: 'grace', midi: 59, len: 0.07, way: 'same' }, M = { kind: 'mordent', midi: 62, len: 0.06, way: 'same' };
const T = { kind: 'trill', midi: 62, len: 0.5, way: 'pair', notes: 6, rate: 10 };
const made = (id, title, notes) => ({ id, title, titleEn: 'My song', artist: '', part: 'Whole recording', mine: true,
  maqam: 'Rast on Do', maqamSure: true, made: '2026-12-13', maqamRead: { family: 'rast', tonic: 'do', or: null },
  versions: [{ id: 'upload', name: 'My oud notes', about: 'test', source: 'test', tuning: { offset: -0.3, shift: 0 },
    passes: [{ id: 'p1', title: 'Whole recording', end: notes[notes.length - 1][0] + 1, notes }] }] });
const ORN_SONG = made('my-orn', 'Song 2 · 13 Dec', [[0, 'la', 1], [1, 'do', 1, '', G], [2, 'sol', 1], [3, 'do', 1, '', M], [4, 'siN', 1],
  [5, 'do', 2, '', T], [6.5, 'sol', 2], [7.5, 'do', 2], [8, 'do', 2, 'r'], [8.5, 'do', 2, 'r'], [9, 'laL', 2], [10, 'faL', 2]]);
// a long made song: 60 lines of 6 notes (as long as a whole long recording)
const KEYS = ['re', 'mi', 'fa', 'sol', 'la', 'si', 'do', 'reH'];
const LONG = []; for (let l = 1; l <= 60; l++) for (let k = 0; k < 6; k++) LONG.push([(l - 1) * 7 + k, KEYS[(l + k) % KEYS.length], l]);
const LONG_SONG = made('my-long', 'أغنية طويلة', LONG);

async function run(b, songId, testSong, opts = {}) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, acceptDownloads: true, hasTouch: !!opts.touch, isMobile: !!opts.touch });
  const seed = { introSeen: true, seenIntro: true, modeAsked: true, 'mig.main': 1, song: songId, ...(testSong ? { testSong } : {}) };
  await ctx.addInitScript((seed) => { for (const [k, v] of Object.entries(seed)) localStorage.setItem('oudcoach.' + k, JSON.stringify(v)); }, seed);
  if (opts.touch) await ctx.addInitScript(() => {
    window.__shared = null;
    navigator.canShare = (d) => !!(d && d.files && d.files.length);
    navigator.share = async (d) => { window.__shared = await Promise.all(d.files.map(async (f) => ({ name: f.name, type: f.type, size: f.size }))); };
  });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const downloads = []; p.on('download', (d) => downloads.push(d));
  await p.goto(BASE + '#/song'); await p.waitForTimeout(1200);
  const ribs = await p.$$eval('#path .sg-rib', (x) => x.length);
  const title = await p.evaluate(() => document.querySelector('#svTitle').textContent);   // the song's own title (an exercise's hero shows its tile name)
  await p.click('#svMoreBtn'); await p.waitForTimeout(400);
  const row = await p.$('#svSheet'); const box = row && await row.boundingBox();
  check(!!box && box.height >= 44, `${songId}: the row is in the song options sheet, ${box ? Math.round(box.height) : 0} px high`);
  if (opts.touch) await p.tap('#svSheet'); else await p.click('#svSheet');
  const t0 = Date.now();
  await p.waitForFunction(() => window.__noteSheet && !document.querySelector('#svSheet').dataset.busy, null, { timeout: 20000 });
  const dbg = await p.evaluate(() => window.__noteSheet);
  const ms = Date.now() - t0;
  if (opts.touch) {
    const sh = await p.evaluate(() => window.__shared);
    check(!!sh && sh.length === dbg.pages.length && sh.every((f) => f.type === 'image/png' && f.size > 10000 && /^[a-z0-9-]+\.png$/.test(f.name)), `${songId} (touch): the share sheet got ${sh ? sh.length : 0} PNG file(s) ${sh ? sh.map((f) => f.name).join(', ') : ''}`);
    check(downloads.length === 0, `${songId} (touch): nothing downloaded beside the share sheet`);
  } else {
    for (let i = 0; i < 30 && downloads.length < dbg.pages.length; i++) await p.waitForTimeout(200);
    check(downloads.length === dbg.pages.length, `${songId}: ${downloads.length} PNG(s) downloaded for ${dbg.pages.length} page(s) (${ms} ms)`);
    for (const [i, d] of downloads.entries()) {
      const name = d.suggestedFilename(), file = path.join(OUT, name); await d.saveAs(file);
      const buf = fs.readFileSync(file);
      const isPng = buf.slice(1, 4).toString() === 'PNG', w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
      const blank = await ctx.newPage();   // about:blank: no app CSP in the way of a data: URL
      const dec = await blank.evaluate(async (b64) => { try { const bm = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob()); return [bm.width, bm.height]; } catch (e) { return null; } }, buf.toString('base64'));
      await blank.close();
      check(isPng && dec && dec[0] === w && dec[1] === h, `${name}: a PNG that decodes, ${w}x${h}`);
      check(w >= 1080, `${name}: width ${w} >= 1080`);
      check(/^[a-z0-9-]+\.png$/.test(name) && name.startsWith(songId), `${name}: ASCII name starting with the song's id`);
      check(dbg.pages[i] && dbg.pages[i].width === w && dbg.pages[i].height === h, `${name}: the drawn page is the saved one`);
    }
  }
  // the content
  const texts = dbg.pages.flatMap((pg) => pg.texts);
  check(texts.some((t) => t.text === title.trim()) || texts.some((t) => t.text.includes(title.trim())), `${songId}: the title "${title.trim()}" is drawn`);
  const rows = dbg.pages.flatMap((pg) => pg.rows);
  const order = rows.map((r) => r.line).join(',') === Array.from({ length: ribs }, (_, k) => k + 1).join(',');
  check(rows.length === ribs && order && rows.every((r) => r.notes.length > 0), `${songId}: ${rows.length} note rows drawn for the song's ${ribs} lines, in order, none empty`);
  let outside = 0, small = 0;
  for (const pg of dbg.pages) for (const t of pg.texts) {
    if (t.x0 < -0.5 || t.y0 < -0.5 || t.x1 > pg.width + 0.5 || t.y1 > pg.height + 0.5) { outside++; if (outside < 4) console.log('   outside:', JSON.stringify(t)); }
    if (t.size < dbg.minTextPx) small++;
  }
  check(outside === 0, `${songId}: no text outside the canvas (${texts.length} texts)`);
  check(small === 0, `${songId}: every text at least ${dbg.minTextPx} px`);
  const maxH = Math.max(...dbg.pages.map((pg) => pg.height)), w0 = dbg.pages[0].width;
  check(maxH <= w0 * 2.6 + 2, `${songId}: every page at most 2.6 x its width (tallest ${maxH})`);
  if (dbg.pages.length > 1) check(dbg.pages.every((pg, i) => pg.texts.some((t) => t.text.includes(`Page ${i + 1} of ${dbg.pages.length}`))), `${songId}: ${dbg.pages.length} pages, each numbered "Page n of ${dbg.pages.length}"`);
  check(errs.length === 0, `${songId}: no page errors${errs.length ? ': ' + errs.slice(0, 2).join(' | ') : ''}`);
  await ctx.close();
  return dbg;
}

(async () => {
  const b = await chromium.launch();
  for (const id of BUILT_IN) await run(b, id);
  const o = await run(b, 'my-orn', ORN_SONG);
  check(o.pages.length === 1 && o.pages[0].texts.some((t) => t.text === '(mordent)') && o.pages[0].texts.some((t) => t.text === 'trill'), 'my-orn: one page, ornament marks and their legend drawn');
  check(o.pages[0].texts.some((t) => /cents low/.test(t.text)), 'my-orn: the recording\'s tuning is named');
  const L = await run(b, 'my-long', LONG_SONG);
  check(L.pages.length >= 2, `my-long: 60 lines split into ${L.pages.length} pages`);
  const hob = await run(b, 'hob-eih', null, { touch: true });
  check(hob.pages.length === 1, 'hob-eih: a normal song is one picture');
  await b.close();
  console.log(fails ? `${fails} FAILED` : 'ALL PASS');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('ERROR', e); process.exit(1); });
