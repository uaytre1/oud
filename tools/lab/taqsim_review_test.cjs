// TAQSIM_REVIEW (.163, the owner: "after you play you can review what you played, it's written and maybe saved in the
// songs"): in the Taqsim playground, notes he plays are kept; on Stop they are written out by phrase (inside the maqam
// green, outside red), heard back, and saved as a song in My songs that opens and practises like any song. The notes are
// fed to the coach straight (window.__coach), so no microphone is needed.
// usage: PWMOD=<playwright> node tools/lab/taqsim_review_test.cjs <port> <shots dir>
const pw = require(process.env.PWMOD); const [port, out] = process.argv.slice(2); const base = `http://localhost:${port}/`;
(async () => {
  const b = await pw.chromium.launch(); const res = [], errs = [];
  const ok = (n, c, i = '') => res.push(`${c ? 'PASS' : 'FAIL'} ${n}${i ? ' · ' + i : ''}`);
  for (const [w, h] of [[390, 844], [375, 667]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await c.addInitScript(() => { if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s', 1);
      for (const [k, v] of Object.entries({ introSeen: true, modeAsked: true, 'taqsim.maqam': 'bayati', 'drone.taqsim': false })) localStorage.setItem('oudcoach.' + k, JSON.stringify(v)); });
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(String(e)));
    await p.goto(base + '#/taqsim'); await p.waitForTimeout(800);
    ok(`${w}: no review before playing`, await p.evaluate(() => document.querySelector('#tqReview').hidden));
    // Bayati on Re: re mi-half-flat fa sol (inside), a pause, fa mi re, then one note outside (do sharp), re
    const played = await p.evaluate(() => {
      const q = __coach.coach.taqsim; q.on = true; q.rec = []; q.trail = [];
      const seq = [[0, 50], [0.6, 51.5], [1.2, 53], [1.8, 55], [4.0, 53], [4.6, 51.5], [5.2, 50], [6.0, 49], [6.6, 50]];
      for (const [t, m] of seq) q.heard({ t, midi: m });
      q.on = true; q.gen++; q.on = false;   // stop as the Stop button does, without the microphone
      q.render(); q.review();
      return { rec: q.rec.length };
    });
    const rv = await p.evaluate(() => ({ shown: !document.querySelector('#tqReview').hidden, stats: document.querySelector('#tqRevStats').textContent,
      lines: [...document.querySelectorAll('#tqRevNotes .tq-line')].map((l) => [...l.querySelectorAll('.wr-chip')].map((x) => (x.classList.contains('tq-in') ? '+' : '-') + x.querySelector('.ar').textContent)) }));
    ok(`${w}: on Stop his notes are written out by phrase, inside and outside marked`, rv.shown && played.rec === 9 && rv.lines.length === 2 && rv.lines[0].length === 4 && rv.lines[1].some((x) => x.startsWith('-')) && /9 notes in 2 phrases · \d+% inside Bayati/.test(rv.stats), JSON.stringify(rv));
    await p.locator('#tqReview').scrollIntoViewIfNeeded(); await p.screenshot({ path: `${out}/${w}x${h}-taqsim-review.png` });
    // the bottom button never covers the card's buttons, wherever the page is scrolled
    const cover = await p.evaluate(async () => { const hit = []; const g = document.querySelector('#tqGo'), se = document.scrollingElement;
      for (let y = 0; y <= se.scrollHeight; y += 40) { se.scrollTop = y; await new Promise((r) => requestAnimationFrame(r));
        const a = g.getBoundingClientRect(); for (const id of ['#tqRevPlay', '#tqRevSave']) { const b = document.querySelector(id).getBoundingClientRect();
          if (a.bottom > b.top && a.top < b.bottom && a.right > b.left && a.left < b.right && b.top < innerHeight && b.bottom > 0) hit.push(id + '@' + y); } }
      return hit; });
    ok(`${w}: "Play again" never covers Hear it back or Save`, !cover.length, cover.join(' '));
    await p.click('#tqRevPlay'); await p.waitForTimeout(300);
    await p.click('#tqRevSave'); await p.waitForTimeout(800);
    const sv = await p.evaluate(() => [document.querySelector('#tqRevSave').textContent, document.querySelector('#toast').textContent]);
    ok(`${w}: Save as a song puts it in My songs`, /Saved in My songs/.test(sv[0]) && /Taqsim Bayati/.test(sv[1]), JSON.stringify(sv));
    await p.goto(base + '#/songs'); await p.reload(); await p.waitForTimeout(1000);
    const card = await p.evaluate(() => [...document.querySelectorAll('#homeSongs .song-card')].map((x) => x.textContent.replace(/\s+/g, ' ').trim()).find((t) => /Taqsim Bayati/.test(t)) || '');
    ok(`${w}: after a reload it is in Songs`, !!card, card);
    await p.screenshot({ path: `${out}/${w}x${h}-songs-with-taqsim.png` });
    await p.evaluate(() => { const b = [...document.querySelectorAll('#homeSongs .song-card')].find((x) => /Taqsim Bayati/.test(x.textContent)); b.click(); });
    await p.waitForTimeout(800);
    const sp = await p.evaluate(() => [location.hash, document.querySelectorAll('#path .path-row').length, document.querySelector('#svPlayS').textContent]);
    ok(`${w}: it opens as a song with its phrases as lines, played by the app`, sp[0] === '#/song' && sp[1] === 2 && /Played by the app/.test(sp[2]), JSON.stringify(sp));
    await p.screenshot({ path: `${out}/${w}x${h}-taqsim-song.png` });
    await p.click('#svContinue'); await p.waitForTimeout(800);
    const ls = await p.evaluate(() => [location.hash, document.querySelectorAll('#strip .chip').length]);
    ok(`${w}: and practises like any song`, /^#\/lesson\/1/.test(ls[0]) && ls[1] >= 3, JSON.stringify(ls));
    await c.close();
  }
  ok('no page errors', !errs.length, errs.join(' | ').slice(0, 300));
  await b.close(); console.log(res.join('\n')); console.log(res.every((r) => r.startsWith('PASS')) ? 'ALL PASS' : 'SOME FAIL');
})();
