// Download note sheet (2026-12-13): every built-in song, a made song with ornaments and a long made song, at 390x844.
// The song's ⋯ sheet -> "Download note sheet"; the PNG(s) are caught as downloads and checked:
//   decodes, width >= 1080, the title drawn, one row per line of the song (the song page's line ribs), lines in order and
//   none missing, every text inside the canvas and at least the module's minimum size, a long song split into numbered
//   pages (each page no taller than the phone-shaped cap), ASCII file names; the share path is taken on a touch phone that
//   can share files (navigator.share stubbed: the files it gets are PNGs).
// SHEET_SAVE (2026-12-13, audit 15 items 1-6): the tap closes Song options and opens the preview sheet (one picture per
//   page); its Save button calls navigator.share inside the click (stub: called between the click's capture and bubble
//   on window) with every page in one call. Measured on every page (canvas actualBoundingBox): each count / octave line
//   >= 4 px (logical) under its own name's ink and nearer its own name than a neighbour's, the touches line under it,
//   no two cells' labels touching, the header's lines never overlapping and inside the edges, each line's number in the
//   RIGHT margin beside its first note, Mi named مي♮ unless the maqam is Sikah, the legend only for marks on that page.
//   A stress made song: tremolos (plain and a flow with touches), all three ornaments, octave marks, a very long title.
// usage: PWMOD=<.../pw/node_modules/playwright> BASE=http://127.0.0.1:8996/ node tools/lab/ui-tests/note-sheet.cjs <out dir>
const fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PWMOD || 'playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8996/';
const OUT = process.argv[2];
if (!OUT) { console.log('usage: note-sheet.cjs <out dir>'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
setTimeout(() => { console.log('GUARD TIMEOUT'); process.exit(2); }, 300000);
let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`); if (!ok) fails++; };

const BUILT_IN = ['hob-eih', 'ahib-al-lail', 'hob-min-tihib', 'motashabiha', 'maqamat', 'drills', 'warmups'];
const G = { kind: 'grace', midi: 59, len: 0.07, way: 'same' }, M = { kind: 'mordent', midi: 62, len: 0.06, way: 'same' };
const T = { kind: 'trill', midi: 62, len: 0.5, way: 'pair', notes: 6, rate: 10 };
const made = (id, title, notes, more = {}, passMore = {}) => ({ id, title, titleEn: 'My song', artist: '', part: 'Whole recording', mine: true,
  maqam: 'Rast on Do', maqamSure: true, made: '2026-12-13', maqamRead: { family: 'rast', tonic: 'do', or: null }, ...more,
  versions: [{ id: 'upload', name: 'My oud notes', about: 'test', source: 'test', tuning: { offset: -0.3, shift: 0 },
    passes: [{ id: 'p1', title: 'Whole recording', end: notes[notes.length - 1][0] + 1, notes, ...passMore }] }] });
const ORN_SONG = made('my-orn', 'Song 2 · 13 Dec', [[0, 'la', 1], [1, 'do', 1, '', G], [2, 'sol', 1], [3, 'do', 1, '', M], [4, 'siN', 1],
  [5, 'do', 2, '', T], [6.5, 'sol', 2], [7.5, 'do', 2], [8, 'do', 2, 'r'], [8.5, 'do', 2, 'r'], [9, 'laL', 2], [10, 'faL', 2]]);
// a long made song: 60 lines of 6 notes (as long as a whole long recording)
const KEYS = ['re', 'mi', 'fa', 'sol', 'la', 'si', 'do', 'reH'];
const LONG = []; for (let l = 1; l <= 60; l++) for (let k = 0; k < 6; k++) LONG.push([(l - 1) * 7 + k, KEYS[(l + k) % KEYS.length], l]);
const LONG_SONG = made('my-long', 'أغنية طويلة', LONG);
// the stress song: a very long title, tremolos (a plain one, ×13 رش, and a flow that touches فا and صول), the three
// ornaments, high and low notes, two-sign names, a line long enough to wrap; maqam Kurd on Mi (natural Mi: مي♮)
const ST = [];
[['la', 0], ['siN', 0.4], ['do', 0.8, '', G], ['reH', 1.2], ['miNH', 1.6, '', M], ['si', 2.0], ['laL', 2.4], ['faL', 2.8]].forEach(([k, t, f, o]) => ST.push([t, k, 1, f || '', ...(o ? [o] : [])]));
for (let i = 0; i < 12; i++) ST.push([4 + i * 0.08, 'sol', 2]);   // the plain tremolo on صول
[['la', 5.5], ['fa', 5.9], ['la', 6.0], ['sol', 6.3], ['la', 6.4]].forEach(([k, t]) => ST.push([t, k, 2]));
ST.push([7.2, 'do', 2, '', T], [7.8, 'reH', 2], [8.2, 'miB', 2]);
const LONGLINE = ['re', 'miB', 'faS', 'sol', 'laB', 'si', 'doS', 'reH', 'miN', 'faS', 'sol', 'laB', 'si', 'doS', 'reH', 'miN'];
LONGLINE.forEach((k, i) => ST.push([9 + i * 0.3, k, 3]));
const FLOW_KEYS = ['la', 'la', 'la', 'la', 'fa', 'fa', 'la', 'la', 'la', 'sol', 'la', 'la'];
const STRESS = made('my-stress', 'A very long title for a song that someone typed on the phone without stopping once', ST,
  { titleEn: 'My song', artist: 'A player with a long name · Recorded at home', maqam: 'Kurd on miN', maqamRead: { family: 'Kurd', tonic: 'miN', or: null } },
  { tremolo: [{ t0: 4, t1: 4.88, midi: 55, rate: 12.5, count: 13, way: { mode: 'even' } },
    { t0: 5.5, t1: 6.6, midi: 57, rate: 10, from: 'flow', keys: FLOW_KEYS, times: FLOW_KEYS.map((_, i) => 5.5 + i * 0.1), way: { mode: 'flow' } }] });

// the layout, measured from the canvas's own text boxes (PNG px; S = 2 logical px each)
const S = 2;
function measure(songId, dbg) {
  let gapMin = Infinity, gapBad = 0, nearBad = 0, sideBad = 0, touchBad = 0, numBad = 0, numFar = 0, headBad = 0, edgeBad = 0;
  for (const pg of dbg.pages) {
    const T = pg.texts, by = (role) => T.filter((t) => t.role === role);
    const names = by('name'), cellName = Object.fromEntries(names.map((t) => [t.cell, t]));
    const inkOf = (cell) => { const ts = T.filter((t) => t.cell === cell && (t.role === 'name' || t.role === 'sign')); return { y1: Math.max(...ts.map((t) => t.y1)) }; };
    for (const u of by('under')) {
      const n = cellName[u.cell], gap = u.y0 - inkOf(u.cell).y1; gapMin = Math.min(gapMin, gap); if (gap < 4 * S) { gapBad++; if (gapBad < 3) console.log('   under too close:', n.text, u.text, gap.toFixed(1)); }
      const uc = (u.x0 + u.x1) / 2, own = Math.abs(uc - (n.x0 + n.x1) / 2);
      const other = names.filter((m) => m !== n && Math.abs(m.y0 - n.y0) < 20).map((m) => Math.abs(uc - (m.x0 + m.x1) / 2));
      if (other.some((d) => d <= own)) { nearBad++; if (nearBad < 3) console.log('   count nearer a neighbour:', n.text, u.text); }
    }
    for (const t of by('touch')) { const u = T.find((x) => x.cell === t.cell && x.role === 'under'); const above = u ? u.y1 : inkOf(t.cell).y1; if (t.y0 - above < 2 * S) touchBad++; }
    // no two labels of different cells touching (count, touches and names on one row)
    const lab = T.filter((t) => ['under', 'touch', 'name', 'sign', 'orn'].includes(t.role));
    for (let i = 0; i < lab.length; i++) for (let j = i + 1; j < lab.length; j++) {
      const a = lab[i], b = lab[j]; if (a.cell === b.cell) continue;
      if (a.x0 < b.x1 + 4 * S && b.x0 < a.x1 + 4 * S && a.y0 < b.y1 && b.y0 < a.y1) { sideBad++; if (sideBad < 3) console.log('   cells touch:', a.text, '|', b.text); }
    }
    // line numbers: right of every note of the line, near its first note
    for (const nm of by('num')) {
      const cells = T.filter((t) => t.line === nm.line && t.role && t.role !== 'num');
      if (!cells.length || cells.some((t) => t.x1 > nm.x0)) { numBad++; continue; }
      const first = T.find((t) => t.cell === nm.line + '.0' && t.role === 'name');
      const firstRight = Math.max(...T.filter((t) => t.cell === nm.line + '.0').map((t) => t.x1));
      if (!first || nm.x0 - firstRight > 40 * S) numFar++;
    }
    // the header: the texts above the first note row, none overlapping another, all inside the edges
    const top = Math.min(...names.map((t) => t.y0), pg.height), head = T.filter((t) => !t.role && t.y1 < top);
    for (let i = 0; i < head.length; i++) for (let j = i + 1; j < head.length; j++) {
      const a = head[i], b = head[j]; if (a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1) { headBad++; console.log('   header overlap:', a.text.slice(0, 30), '|', b.text.slice(0, 30)); }
    }
    for (const t of T) if (t.x0 < 20 * S || t.x1 > pg.width - 20 * S) { edgeBad++; if (edgeBad < 3) console.log('   at the edge:', t.text.slice(0, 40), t.x0.toFixed(0), t.x1.toFixed(0)); }
  }
  const nUnder = dbg.pages.reduce((n, pg) => n + pg.texts.filter((t) => t.role === 'under').length, 0);
  check(gapBad === 0, `${songId}: every count / octave line >= 4 px under its name's ink (${nUnder} labels, closest ${nUnder ? (gapMin / S).toFixed(1) : '-'} px)`);
  check(nearBad === 0, `${songId}: every count / octave line nearest its own note`);
  check(touchBad === 0, `${songId}: every touches line under its count line`);
  check(sideBad === 0, `${songId}: no two cells' texts within 4 px of each other`);
  check(numBad === 0 && numFar === 0, `${songId}: every line number in the right margin beside its first note (${numBad} not right of the notes, ${numFar} far)`);
  check(headBad === 0, `${songId}: the header's lines never overlap`);
  check(edgeBad === 0, `${songId}: every text at least 20 px inside the side edges`);
}

async function run(b, songId, testSong, opts = {}) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, acceptDownloads: true, hasTouch: !!opts.touch, isMobile: !!opts.touch });
  const seed = { introSeen: true, seenIntro: true, modeAsked: true, 'mig.main': 1, song: songId, ...(testSong ? { testSong } : {}) };
  await ctx.addInitScript((seed) => { for (const [k, v] of Object.entries(seed)) localStorage.setItem('oudcoach.' + k, JSON.stringify(v)); }, seed);
  if (opts.touch) await ctx.addInitScript(() => {
    window.__shared = null; let inClick = false, calls = 0;
    addEventListener('click', () => { inClick = true; }, true); addEventListener('click', () => { inClick = false; });
    navigator.canShare = (d) => !!(d && d.files && d.files.length);
    navigator.share = (d) => { calls++; const sync = inClick, files = d.files.map((f) => ({ name: f.name, type: f.type, size: f.size }));
      window.__shared = { calls, sync, files }; return Promise.resolve(); };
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
  await p.waitForTimeout(250);
  const opened = await p.evaluate(() => ({ more: document.querySelector('#svMore').hidden, prev: !document.querySelector('#nsPrev').hidden }));
  check(opened.more && opened.prev, `${songId}: the tap closes Song options (${opened.more}) and opens the preview sheet (${opened.prev})`);
  await p.waitForFunction(() => window.__noteSheet && !document.querySelector('#nsSave').disabled, null, { timeout: 20000 });
  const dbg = await p.evaluate(() => window.__noteSheet);
  const ms = Date.now() - t0;
  await p.waitForFunction(() => [...document.querySelectorAll('#nsPics img')].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 5000 }).catch(() => null);
  const pv = await p.evaluate(() => ({ imgs: [...document.querySelectorAll('#nsPics img')].map((i) => [i.naturalWidth, i.naturalHeight, Math.round(i.getBoundingClientRect().width)]),
    btn: (() => { const r = document.querySelector('#nsSave').getBoundingClientRect(); return { h: Math.round(r.height), label: document.querySelector('#nsSave').textContent }; })() }));
  check(pv.imgs.length === dbg.pages.length && pv.imgs.every((x, i) => x[0] === dbg.pages[i].width && x[1] === dbg.pages[i].height && x[2] > 300),
    `${songId}: the preview shows ${pv.imgs.length} picture(s) for ${dbg.pages.length} page(s), each fit to the sheet (${pv.imgs.map((x) => x[2] + ' px').join(', ')}), built in ${ms} ms`);
  check(pv.btn.h >= 44, `${songId}: one Save button "${pv.btn.label}", ${pv.btn.h} px high`);
  if (opts.touch) await p.tap('#nsSave'); else await p.click('#nsSave');
  if (opts.touch) {
    await p.waitForFunction(() => window.__shared, null, { timeout: 5000 }).catch(() => null);
    const sh = await p.evaluate(() => window.__shared);
    check(!!sh && sh.calls === 1 && sh.sync === true, `${songId} (touch): navigator.share called once, inside the click (sync ${sh && sh.sync}, calls ${sh && sh.calls})`);
    check(!!sh && sh.files.length === dbg.pages.length && sh.files.every((f) => f.type === 'image/png' && f.size > 10000 && /^[a-z0-9-]+\.png$/.test(f.name)), `${songId} (touch): the share sheet got ${sh ? sh.files.length : 0} PNG file(s) in one call ${sh ? sh.files.map((f) => f.name).join(', ') : ''}`);
    await p.waitForTimeout(300);
    check(downloads.length === 0, `${songId} (touch): nothing downloaded beside the share sheet`);
    check(await p.evaluate(() => document.querySelector('#nsPrev').hidden), `${songId} (touch): the preview closes after the share`);
  } else {
    for (let i = 0; i < 30 && downloads.length < dbg.pages.length; i++) await p.waitForTimeout(200);
    check(downloads.length === dbg.pages.length, `${songId}: ${downloads.length} PNG(s) downloaded for ${dbg.pages.length} page(s)`);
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
  measure(songId, dbg);
  // the content
  const texts = dbg.pages.flatMap((pg) => pg.texts);
  const joined = texts.filter((t) => !t.role).map((t) => t.text).join(' ');   // a long title may be broken into lines
  check(texts.some((t) => t.text.includes(title.trim())) || joined.includes(title.trim()), `${songId}: the title "${title.trim()}" is drawn`);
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
  { const pg = await b.newPage(); await pg.goto(BASE + 'version.json'); const mq = await pg.evaluate(async () => { const m = await import('/js/note-sheet.js');
      return ['Kurd on Mi', 'Nahawand on Mi', 'Sikah on Mi', 'Bayati on Re', 'Hijaz on Mi or Kurd on Mi'].map((x) => m.maqamArabic(x)); }).catch((e) => ['ERR ' + e]);
    await pg.close();
    check(mq[0] === 'كرد على مي♮' && mq[1] === 'نهاوند على مي♮' && mq[2] === 'سيكاه على مي½♭' && mq[3] === 'بياتي على ري' && mq[4] === 'حجاز على مي♮ أو كرد على مي♮', `Mi naming: ${mq.join(' | ')}`); }
  for (const id of BUILT_IN) await run(b, id);
  const o = await run(b, 'my-orn', ORN_SONG);
  check(o.pages.length === 1 && o.pages[0].texts.some((t) => t.text === '(mordent)') && o.pages[0].texts.some((t) => t.text === 'trill'), 'my-orn: one page, ornament marks and their legend drawn');
  check(o.pages[0].texts.some((t) => /cents low/.test(t.text)), 'my-orn: the recording\'s tuning is named');
  const L = await run(b, 'my-long', LONG_SONG);
  check(L.pages.length >= 2, `my-long: 60 lines split into ${L.pages.length} pages`);
  const st = await run(b, 'my-stress', STRESS);
  const stt = st.pages.flatMap((pg) => pg.texts);
  check(stt.some((t) => t.role === 'under' && /×13 رش/.test(t.text)) && stt.some((t) => t.role === 'touch' && /فا/.test(t.text) && /صول/.test(t.text)), 'my-stress: the plain tremolo ×13 رش and the flow\'s touches (+ فا صول) are drawn');
  check(stt.some((t) => t.text.includes('كرد على مي♮')) && !stt.some((t) => t.text.includes('مي½♭') && t.text.includes('كرد')), 'my-stress: Kurd on natural Mi is named كرد على مي♮');
  check(st.pages.every((pg) => pg.legend.join() === ['grace', 'mordent', 'trill'].filter((k) => pg.texts.some((t) => t.text === '(' + k + ')')).join()), `my-stress: the legend lists only the marks on its page (${st.pages.map((pg) => pg.legend.join('+') || '-').join(' / ')})`);
  console.log(`   my-stress rows: ${st.pages.flatMap((pg) => pg.rows).map((r) => r.notes.length + (r.wraps > 1 ? ' (wraps ' + r.wraps + ')' : '')).join(', ')}`);
  const tc = st.pages.flatMap((pg) => pg.rows.flatMap((r) => r.cells)).filter((c) => c.touch);
  check(tc.length > 0 && tc.every((c) => c.w <= Math.max(c.nameW, c.underW) + 30 * S), `my-stress: a touches line does not widen its cell much (cell ${tc.map((c) => (c.w / S).toFixed(0)).join(',')} px, name/count ${tc.map((c) => (Math.max(c.nameW, c.underW) / S).toFixed(0)).join(',')} px)`);
  await run(b, 'my-stress', STRESS, { touch: true });
  const hob = await run(b, 'hob-eih', null, { touch: true });
  check(hob.pages.length === 1, 'hob-eih: a normal song is one picture');
  await b.close();
  console.log(fails ? `${fails} FAILED` : 'ALL PASS');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('ERROR', e); process.exit(1); });
