// The tremolo shown as one group (TREM_GROUP and TREM_SHOW, js/library.js): a made song with tremolo spans, its song screen and
// its Slowly lesson, phone size, light and dark. Checks: only a span the app PLAYS as a tremolo (it has a way) is shown as one;
// each of its runs (a flow passage: one per note it holds) is one group, labelled "×N tremolo", N = the strokes played, all
// strokes counted once; a span played as written shows no tremolo; Slowly asks for min(3, N) picks, never "pick it N times".
// usage: PWMOD=<playwright> node tools/lab/trem_ui_test.cjs <made song .json (as js/my-songs.js saves it)> <screenshot dir>
const http = require('node:http'), fs = require('node:fs/promises'), path = require('node:path');
const pw = require(process.env.PWMOD || 'playwright'), root = path.resolve(__dirname, '../..');
const [songFile, shots] = process.argv.slice(2);
let fails = 0, tremLine = 1; const check = (ok, what) => { console.log((ok ? 'ok   ' : 'FAIL ') + what); if (!ok) fails++; };
(async () => {
  const song = JSON.parse(await fs.readFile(songFile, 'utf8')); await fs.mkdir(shots, { recursive: true });
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
  const server = http.createServer(async (req, res) => {
    const file = path.resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/$/, '/index.html'));
    try { const b = await fs.readFile(file); res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(b); } catch (_) { res.writeHead(404).end(); }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = `http://localhost:${server.address().port}/`, browser = await pw.chromium.launch();
  for (const scheme of ['light', 'dark']) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 664 }, deviceScaleFactor: 2, serviceWorkers: 'block', colorScheme: scheme });
    await ctx.addInitScript(() => { localStorage.setItem('oudcoach.introSeen', 'true'); localStorage.setItem('oudcoach.seenIntro', 'true'); });
    const page = await ctx.newPage(), errors = [];
    page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(url + '#/');
    await page.evaluate(async (s) => {
      const db = await new Promise((res, rej) => { const r = indexedDB.open('oudcoach-mysongs', 1); r.onupgradeneeded = () => r.result.createObjectStore('songs', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
      await new Promise((res, rej) => { const t = db.transaction('songs', 'readwrite'); t.objectStore('songs').put({ id: s.id, song: s }); t.oncomplete = res; t.onerror = rej; });
      db.close();
    }, song);
    if (scheme === 'light') {   // the groups, from the app's own code
      const g = await page.evaluate(async (s) => {
        const L = await import('./js/library.js'), pass = s.versions[0].passes[0], groups = L.groupsOf(L.buildPass(pass).notes.filter((n) => !n.grace));
        const played = (sp) => { const w = sp.way || {}; if ((w.mode === 'flow' || w.mode === 'times') && sp.times && sp.times.length) return sp.times.length; return null; };
        return { spans: pass.tremolo.length, trem: groups.filter((x) => x.tremSpan && x.count > 1).map((x) => ({ t: x.t, key: x.key, count: x.count, label: L.xLabel(x), span: x.tremSpan, line: x.line, seg: x.tremSeg && x.tremSeg.id, touch: L.touchLabel(x) })),
          perSpan: pass.tremolo.map((sp, k) => ({ way: !!sp.way, played: played(sp), shown: groups.filter((x) => x.tremSpan === k + 1).reduce((u, x) => u + x.count, 0), groups: groups.filter((x) => x.tremSpan === k + 1).length, segs: new Set(groups.filter((x) => x.tremSpan === k + 1).map((x) => x.tremSeg && x.tremSeg.id)).size })) };
      }, song);
      tremLine = g.trem.length ? g.trem.reduce((u, x) => (x.count > u.count ? x : u)).line : 1;
      console.log(`spans ${g.spans}; tremolo groups ${g.trem.length}: ` + g.trem.map((x) => `${x.t.toFixed(2)} ${x.key} ${x.label}${x.touch ? ' ' + x.touch : ''}`).join('; '));
      check(g.trem.length > 0 && g.trem.every((x) => x.label === (x.count > 2 ? `×${x.count} tremolo` : `×${x.count}`)), 'tremolo groups labelled "×N tremolo" from 3 strokes, "×2" for two');
      check(g.perSpan.every((p) => p.way || p.groups === 0), 'a span played as written shows no tremolo (' + g.perSpan.filter((p) => !p.way).length + ' such spans)');
      check(g.perSpan.every((p) => !p.way || p.groups === p.segs), 'each run of a played tremolo is one group (groups/runs per span: ' + g.perSpan.map((p) => p.groups + '/' + p.segs).join(',') + ')');
      check(g.perSpan.every((p) => !p.way || p.played == null || p.shown === p.played), 'every stroke played is counted once (shown/played: ' + g.perSpan.filter((p) => p.way).map((p) => p.shown + '/' + p.played).join(',') + ')');
    }
    await page.goto(url + '#/songs'); await page.reload(); await page.waitForTimeout(900);
    const x = await page.$('.sheet:not([hidden]) [data-close], #intro:not([hidden]) button'); if (x) await x.click().catch(() => {});
    const row = await page.$(`#homeSongs .mine-row`); if (row) { await row.click(); await page.waitForTimeout(900); }
    await page.screenshot({ path: path.join(shots, `song-${scheme}.png`) });
    const sub = await page.$$eval('sub', (a) => a.map((e) => e.textContent).filter((t) => /tremolo/.test(t)));
    check(sub.length > 0, `song screen shows the tremolo groups (${sub.length})`);
    await page.evaluate((l) => { location.hash = `#/lesson/${l}/slow`; }, tremLine); await page.waitForTimeout(1200);   // the line of the longest tremolo
    await page.screenshot({ path: path.join(shots, `slowly-${scheme}.png`) });
    const chips = await page.$$eval('.x', (a) => a.map((e) => e.textContent).filter((t) => /tremolo/.test(t)));
    const allX = await page.$$eval('.x', (a) => a.map((e) => e.textContent));
    check(!allX.includes('×2 tremolo'), `Slowly's strip: no "×2 tremolo" (${allX.slice(0, 6).join(', ')})`);
    const hint = await page.$eval('body', (b) => b.innerText);
    check(!/pick it ([4-9]|\d\d+) times/.test(hint), 'Slowly never asks to pick a tremolo more than 3 times');
    check(!errors.length, `no page errors (${scheme})` + (errors.length ? ': ' + errors.slice(0, 2).join(' | ') : ''));
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(fails ? `FAIL: ${fails}` : 'PASS: tremolo groups shown as one, labelled, on the song screen and in Slowly.');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
