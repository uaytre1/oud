// Count to eight (#/eight, js/risha-ladder*.js) in a real page: every maqam, the open strings and every eight-note start that fits, with
// 1, 2, 3, 4 and 8 strokes: the strokes, the counts, the lit note, string and finger against the list; what fits on the screen; leaving,
// coming back, going to another app; the screen staying on; no microphone asked for; the switch off.
// usage: PWMOD=<playwright> [ENGINES=chromium,webkit] [SIZES=375x667,390x844,820x1180] [PORT=8932] node tools/lab/ui-tests/count-eight.cjs [shots dir]
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), pw = require(process.env.PWMOD || 'playwright');
const ROOT = path.join(__dirname, '../../..'), SHOTS = process.argv[2], TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
let off = false, fails = 0, n = 0;
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(ROOT, u.endsWith('/') ? u + 'index.html' : u);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  let b = fs.readFileSync(f); if (off && u.endsWith('/risha-ladder.js')) b = Buffer.from(String(b).replace('ON: true', 'ON: false'));
  const m = /bytes=(\d*)-(\d*)/.exec(q.headers.range || ''), h = { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Accept-Ranges': 'bytes' };
  if (m) { const a = +m[1] || 0, z = m[2] ? +m[2] : b.length - 1; r.writeHead(206, { ...h, 'Content-Range': `bytes ${a}-${z}/${b.length}` }); r.end(b.subarray(a, z + 1)); } else { r.writeHead(200, h); r.end(b); } });
const check = (name, ok, note = '') => { n++; if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${note ? ' · ' + note : ''}`); };
const OUDS = { 'app as installed': {}, 'five strings': { courses: 5, s5: 1 }, 'دو دو': { courses: 6, s5: 1, s6: 3 } };
(async () => {
  await new Promise((ok) => srv.listen(+process.env.PORT || 0, '127.0.0.1', ok)); const base = `http://127.0.0.1:${srv.address().port}/`;
  for (const eng of (process.env.ENGINES || 'chromium,webkit').split(',')) {
    const browser = await pw[eng].launch(eng === 'chromium' ? { args: ['--autoplay-policy=no-user-gesture-required'] } : {}), bad = [];
    const open = async (size, oud = {}, hash = '#/eight') => {
      const ctx = await browser.newContext({ viewport: size, deviceScaleFactor: 2, serviceWorkers: 'block' });
      await ctx.addInitScript((o) => { for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true'); if (!localStorage.eightTest) { localStorage.eightTest = 1; for (const k in o) localStorage.setItem('oudcoach.' + k, JSON.stringify(o[k])); }
        window.micAsked = 0; if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = () => { window.micAsked++; return Promise.reject(new Error('no microphone')); }; }, oud);
      const p = await ctx.newPage(); p.on('pageerror', (e) => bad.push('page error: ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') bad.push('console: ' + m.text()); });
      await p.goto(base + hash); await p.waitForFunction(() => window.__oudStarted === true); await p.waitForTimeout(300); return { ctx, p };
    };
    for (const wh of (process.env.SIZES || '375x667,390x844,820x1180').split(',')) {
      const [width, height] = wh.split('x').map(Number), tag = `${eng} ${wh}`;
      for (const [oud, set] of Object.entries(OUDS)) {
        if (oud !== 'دو دو' && wh !== '375x667') continue;
        const { ctx, p } = await open({ width, height }, set);
        const r = await p.evaluate(async () => {
          const L = window.__coach.ladder, v = document.querySelector('#eightView'), q = (s) => v.querySelector(s), bad = [], K = [1, 2, 3, 4, 8]; let routes = 0, strokes = 0, rounds = 0;
          const plain = (t) => t.replace(/[\u2066-\u2069\s]/g, '');
          const box = (e) => e.getBoundingClientRect(), foot = () => box(q('.actions .primary'));
          const see = (name) => {
            const g = foot(); if (g.top < 0 || g.bottom > innerHeight + 0.5) bad.push(name + ': the button is not on the screen');
            if (document.documentElement.scrollHeight > innerHeight + 1) bad.push(`${name}: the page scrolls ${document.documentElement.scrollHeight - innerHeight}`);
            if (document.documentElement.scrollWidth > innerWidth) bad.push(name + ': wider than the screen');
            for (const e of v.querySelectorAll('.chip, .chip .ar, .chip .sf, .big-note, .ei-now b, .ei-h, .pace-pick b, .pace-pick small, .actions .btn, .seg button, .neck')) { if (!e.getClientRects().length) continue; const b = box(e);
              if (b.left < -0.5 || b.right > innerWidth + 0.5) bad.push(`${name}: cut at the side: ${e.className || e.tagName}`); if (!e.closest('.actions') && b.bottom > g.top + 1) bad.push(`${name}: under the button: ${e.className || e.tagName}`);
              const c = e.closest('.chip'); if (c && c !== e) { const o = box(c), w = document.createRange(); w.selectNodeContents(e); const t = w.getBoundingClientRect(); if (t.width > o.width + 0.5) bad.push(`${name}: ${e.textContent} is wider than its box (${t.width.toFixed(0)} in ${o.width.toFixed(0)})`); } }
          };
          const walk = (name, k) => {
            const r = L.route(), n = r.out.length, P = L.practice, real = P.look, one = r.out.length * k + r.home.length, list = P.state.list; rounds++;
            if (P.state.size !== one) bad.push(`${name} x${k}: ${P.state.size} strokes, not ${one}`);
            P.state.playing = true; let i = 0; P.look = () => ({ i, event: list[i], playing: true });
            for (; i < one; i++) {
              const out = i < n * k, c = out ? Math.floor(i / k) : i - n * k, s = (out ? r.out : r.home)[c], hit = out ? i % k + 1 : 1; L.show(); strokes++;
              const now = [...v.querySelectorAll('.chip.now')], row = q(`[data-way=${out ? 'out' : 'home'}]`), first = row.querySelector('.chip'), last = row.querySelector('.chip:last-child');
              const want = `${s.finger ? 'finger ' + s.finger : 'open'}`, say = `${name} x${k} stroke ${i + 1}`;
              if (now.length !== 1 || now[0] !== row.querySelectorAll('.chip')[c]) bad.push(say + ': the wrong note is lit');
              if (plain(q('.big-note').textContent) !== plain(s.ar)) bad.push(say + ': the wrong name');
              if (q('.ei-now b').textContent !== `String ${s.string} · ${want}`) bad.push(say + ': the wrong place ' + q('.ei-now b').textContent);
              if (row.querySelector('i').textContent !== `${c + 1} of ${n}`) bad.push(say + ': the wrong count');
              if (v.querySelectorAll('.ei-pips i').length !== (out ? k : 1) || v.querySelectorAll('.ei-pips .on').length !== hit) bad.push(say + ': the wrong stroke');
              if (list[i].midi !== s.midi) bad.push(say + ': the wrong pitch');
              if (box(first).left < box(last).left) bad.push(say + ': the first note is not at the right');
            }
            i = 0; P.look = real; P.state.playing = false; L.stop();
          };
          const each = (name) => { routes++; for (const k of K) { v.querySelector(`.ei-strokes [data-v="${k}"]`).click(); walk(name, k); see(`${name} x${k}`); } };
          const opts = () => [...q('select').options].filter((x) => !x.disabled).map((x) => x.value), take = (x) => { q('select').value = x; q('select').dispatchEvent(new Event('change')); };
          const first = { title: q('.pace-pick b').textContent, on: q('.ei-strokes .on').textContent, out: q('[data-way=out] .chip').textContent, home: q('[data-way=home] .chip').textContent };
          for (const d of ['scale', 'open', 'eight']) { q(`.ei-fold [data-v=${d}]`).click(); if (d === 'open') { each(d); continue; } for (const x of opts()) { take(x); each(d + ' ' + x); } }
          const strings = (q('.ei-fold [data-v=open]').click(), L.route().out.map((s) => `${s.string}:${s.midi}`).join(' '));
          return { first, bad, routes, rounds, strokes, strings };
        });
        const want = { 'app as installed': '6:41 5:43 4:45 3:50 2:55 1:60', 'five strings': '5:41 4:45 3:50 2:55 1:60', 'دو دو': '6:36 5:41 4:45 3:50 2:55 1:60' }[oud];
        check(`${tag}, ${oud}: ${r.routes} routes, ${r.rounds} rounds, ${r.strokes} strokes: lit note, name, string, finger, count, stroke, fit`, !r.bad.length, r.bad.slice(0, 4).join(' | '));
        check(`${tag}, ${oud}: only the strings of this oud`, r.strings === want, r.strings);
        check(`${tag}, ${oud}: opens on Bayati on ري, 3 strokes; out starts on ري string 3 open, back on the high ري`, /^Bayati on/.test(r.first.title) && r.first.on === '3' && /ري.*S3\s*open/.test(r.first.out) && /ري.*S1\s*F1/.test(r.first.home), JSON.stringify(r.first));
        await ctx.close();
      }
      const { ctx, p } = await open({ width, height }, OUDS['دو دو'], '#/practice'), at = () => p.evaluate(() => { const s = window.__coach.ladder.practice; return { i: s.look().i, playing: s.state.playing, go: document.querySelector('#eightView .primary').textContent.trim() }; });
      await p.click('#goEight'); await p.waitForTimeout(400); if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `${eng}-${wh}-open.png`) });
      await p.click('#eightView .primary'); await p.waitForFunction(() => window.__coach.ladder.practice.look().i >= 1, null, { timeout: 20000 });
      const a = await at(); if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `${eng}-${wh}-play.png`) });
      check(`${tag}: one tap starts it, the screen is kept on, no microphone`, a.playing && /Stop/.test(a.go) && await p.evaluate(() => window.__coach.awake.state.want && !window.micAsked), JSON.stringify(a));
      await p.click('#eightView .actions .second >> nth=1'); await p.click('#eightView .ei-strokes [data-v="4"]'); await p.waitForFunction(() => window.__coach.ladder.practice.look().i >= 0, null, { timeout: 20000 });
      check(`${tag}: another speed and another number of strokes while it plays`, await p.evaluate(() => { const s = window.__coach.ladder.practice.state; return s.playing && s.pace === 90 && s.size === 40; }));
      await p.click('#eightView [data-back]'); await p.waitForTimeout(400);
      check(`${tag}: Back stops it and shows Practice`, await p.evaluate(() => location.hash === '#/practice' && !window.__coach.ladder.playing && !window.__coach.awake.state.want));
      await p.click('#goEight'); await p.waitForTimeout(300); await p.click('#eightView .primary'); await p.waitForFunction(() => window.__coach.ladder.practice.look().i >= 1, null, { timeout: 20000 });
      check(`${tag}: coming back keeps his choice and plays from the first note`, await p.evaluate(() => window.__coach.ladder.practice.state.size === 40 && window.__coach.ladder.practice.state.pace === 90));
      await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); const h = await at();
      check(`${tag}: another app in front stops it; the button says Start`, !h.playing && /Start/.test(h.go) && h.i === -1, JSON.stringify(h));
      await p.evaluate(() => { delete document.visibilityState; document.dispatchEvent(new Event('visibilitychange')); });
      await p.reload(); await p.waitForFunction(() => window.__oudStarted === true); await p.waitForTimeout(300);
      check(`${tag}: the address opens it cold with his choice kept; Back goes to Practice`, await p.evaluate(() => !document.querySelector('#eightView').hidden && window.__coach.ladder.practice.state.size === 40 && window.__coach.ladder.practice.state.pace === 90) && (await p.click('#eightView [data-back]'), await p.waitForTimeout(400), await p.evaluate(() => location.hash)) === '#/practice');
      await ctx.close();
    }
    off = true; const { ctx, p } = await open({ width: 375, height: 667 }); off = false;
    check(`${eng}: switched off: no tile, no screen, the address opens Today`, await p.evaluate(() => !document.querySelector('#goEight, #eightView') && !document.querySelector('#home').hidden && window.__coach.ladder === null)); await ctx.close();
    check(`${eng}: no page errors`, !bad.length, bad.slice(0, 3).join(' | ')); await browser.close();
  }
  console.log(`${n - fails}/${n}`); srv.close(); process.exit(fails ? 1 : 0);
})();
