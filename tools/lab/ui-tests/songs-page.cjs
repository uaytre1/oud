// Songs builder (round 2, 2026-12-12): every feature of the song page and the Songs list is still reachable after the
// redesign, and the player works. Built-in recordings are m4a, which Playwright's Chromium cannot decode, so playing,
// scrubbing, the A-B loop, speed and "Hear it slower" are checked on a seeded upload with a WAV (as tools/lab/song_page_test.cjs).
// usage: PWMOD=<playwright> node tools/lab/ui-tests/songs-page.cjs [base-url] [shots-dir]
const pw = require(process.env.PWMOD); const fs = require('fs');
const [base = 'http://127.0.0.1:8882/', out = ''] = process.argv.slice(2);
if (out) fs.mkdirSync(out, { recursive: true });
const up = (id, title, media) => ({ id, title, titleEn: '', artist: '', part: 'Whole recording', mine: true, maqam: 'Bayati on Re', made: '2026-12-02',
  versions: [{ id: 'upload', name: 'My oud notes', about: 'test', source: 'test', media: media ? { file: id, duration: 10, starts: { p1: 0.5 } } : null,
    passes: [{ id: 'p1', title: 'Whole recording', end: 7, levels: null, notes: [[0, 're', 1], [0.6, 'mi', 1], [1.2, 'fa', 1], [1.8, 'sol', 1], [2.4, 'la', 1],
      [3.0, 'sol', 2], [3.6, 'fa', 2], [4.2, 'mi', 2], [4.8, 're', 2], [5.6, 'mi', 3], [6.2, 'fa', 3], [6.8, 're', 3]] }] }] });
const RECS = [{ id: 'my-rec', at: 2, song: up('my-rec', 'Upload 2 · 2 Dec', true) }, { id: 'my-none', at: 1, song: up('my-none', 'Upload 1 · 29 Nov', false) }];
let fails = 0; const ok = (n, c, i = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${i ? ' · ' + i : ''}`); };
(async () => {
  const b = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); const errs = [];
  for (const [w, h] of [[390, 844], [375, 667]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: false });
    await c.addInitScript(() => { for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true'); if (!localStorage.getItem('oudcoach.song')) localStorage.setItem('oudcoach.song', '"hob-eih"'); });
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(String(e))); p.on('dialog', (d) => d.dismiss());
    const shot = (n) => out && p.screenshot({ path: `${out}/${w}x${h}-${n}.png` });
    const sel = (q) => p.evaluate((q) => { const e = document.querySelector(q); return e && !e.hidden && !e.closest('[hidden]') && e.getBoundingClientRect().height > 0; }, q);
    await p.goto(base + '#/song'); await p.waitForTimeout(1000);
    const pass = await p.evaluate(() => JSON.parse(localStorage.getItem('oudcoach.pass.hob-eih')));
    // 1. the first screen
    const s1 = await p.evaluate(() => { const g = document.querySelector('#svContinue').getBoundingClientRect(); return { cap: document.querySelector('#svPlayT').textContent, ribs: document.querySelectorAll('#path .sg-rib').length,
      sel: document.querySelector('#path .sg-rib.sel')?.textContent, btn: document.querySelector('#svContinue').textContent, bottom: Math.round(g.bottom), meta: document.querySelector('#svHeroMaq').textContent }; });
    ok(`${w}: hero, player, 5 ribs, line 1 chosen, "Practice line 1" above the fold`, s1.cap === 'The real recording' && s1.ribs === 5 && /^1/.test(s1.sel) && s1.btn === 'Practice line 1' && s1.bottom <= h && /Bayati/.test(s1.meta), JSON.stringify(s1));
    await shot('song');
    // 2. a rib shows its line in the card; the card's button opens it
    await p.click('#path .sg-rib:nth-child(3)'); await p.waitForTimeout(250);
    const s2 = await p.evaluate(() => [document.querySelector('#svNextT').textContent, document.querySelector('#svNextK').textContent, document.querySelector('#svContinue').textContent, document.querySelector('#svNextNotes').textContent.trim().length, location.hash, document.querySelector('#svHearSlow').getAttribute('aria-label')]);
    ok(`${w}: a rib shows its line in the card`, s2[0] === 'Line 3' && /still to learn/.test(s2[1]) && s2[2] === 'Practice line 3' && s2[3] > 0 && s2[4] === '#/song' && /line 3 slower/.test(s2[5]), JSON.stringify(s2));
    await p.click('#svContinue'); await p.waitForTimeout(600);
    ok(`${w}: its button opens that line`, await p.evaluate(() => /^#\/lesson\/3/.test(location.hash)), await p.evaluate(() => location.hash));
    await p.goto(base + '#/song'); await p.waitForTimeout(700);
    // 3. the ⋯ sheet: versions (with Real player), the recording and lesson settings, the scale, Watch with notes
    await p.click('#svMoreBtn'); await p.waitForTimeout(250);
    const m = await p.evaluate(() => ({ open: !document.querySelector('#svMore').hidden, chips: document.querySelectorAll('#svMore .vchip').length, real: !!document.querySelector('#svMore .vchip.real-ver'),
      on: document.querySelector('#svMore .vchip.on')?.textContent, watch: !document.querySelector('#svWatch').hidden, scale: !document.querySelector('#svScale').hidden, rec: !!document.querySelector('#svRecRow') }));
    ok(`${w}: ⋯ opens the song's options: versions + Real player, recording, scale, watch with notes`, m.open && m.chips >= 2 && m.real && m.on && m.watch && m.scale && m.rec, JSON.stringify(m));
    await p.click('#svScale > summary'); await p.waitForTimeout(250);
    ok(`${w}: the scale opens its maqam card`, await sel('#maqamCard .mc-neck'));
    await shot('more');
    await p.click('#svRecRow'); await p.waitForTimeout(300);
    ok(`${w}: "Recording and lesson settings" opens the settings sheet (main notes only, repeat, recording)`, await p.evaluate(() => !document.querySelector('#settings').hidden && document.querySelector('#svMore').hidden && !!document.querySelector('#mainOnly') && document.querySelector('#recBox').textContent.length > 5));
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    await p.click('#svVerRow'); await p.waitForTimeout(200);
    ok(`${w}: the Version row on the page opens the same sheet`, await p.evaluate(() => !document.querySelector('#svMore').hidden && /Main|Player/.test(document.querySelector('#svVerVal').textContent)));
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    ok(`${w}: Escape closes it`, await p.evaluate(() => document.querySelector('#svMore').hidden));
    ok(`${w}: Call and response and the whole song yourself are on the page`, await sel('#svEcho') && await sel('#svWhole'));
    await p.click('#svWhole'); await p.waitForTimeout(500);
    ok(`${w}: "Play the whole intro yourself" opens the whole part`, await p.evaluate(() => location.hash.startsWith('#/lesson/all')));
    // 4. joins: lines 1 and 2 learned -> a + between them, chosen first
    await p.evaluate((pass) => localStorage.setItem('oudcoach.prog', JSON.stringify({ [`hob-eih/${pass}/1`]: { time: { pass: true, speed: 1 } }, [`hob-eih/${pass}/2`]: { time: { pass: true, speed: 0.8 } } })), pass);
    await p.goto(base + '#/song'); await p.reload(); await p.waitForTimeout(900);
    const j = await p.evaluate(() => ({ order: [...document.querySelectorAll('#path > button')].map((x) => x.textContent).join(' '), t: document.querySelector('#svNextT').textContent, btn: document.querySelector('#svContinue').textContent, cnt: document.querySelector('#svProgTxt').textContent }));
    ok(`${w}: a join sits between two learned lines and is chosen`, /^1✓ \+ 2✓ 3 4 5$/.test(j.order) && j.t === 'Lines 1 + 2' && j.btn === 'Practice the join' && j.cnt === '2 of 5 learned', JSON.stringify(j));
    await shot('join');
    // 5. a long song: the ribs scroll, a far rib can be chosen
    await p.evaluate(() => { localStorage.setItem('oudcoach.song', '"hob-min-tihib"'); localStorage.removeItem('oudcoach.prog'); });
    await p.goto(base + '#/song'); await p.reload(); await p.waitForTimeout(900);
    const L = await p.evaluate(() => { const s = document.querySelector('#path'); return { n: s.querySelectorAll('.sg-rib').length, scroll: s.scrollWidth > s.clientWidth, H: document.documentElement.scrollHeight }; });
    await p.locator('#path .sg-rib >> nth=11').scrollIntoViewIfNeeded(); await p.locator('#path .sg-rib >> nth=11').click(); await p.waitForTimeout(300);
    const L2 = await p.evaluate(() => [document.querySelector('#svNextT').textContent, document.querySelector('#svLinesLabel').textContent]);
    ok(`${w}: 19 lines scroll in one strip; line 12 can be chosen`, L.n === 19 && L.scroll && L2[0] === 'Line 12' && L2[1] === 'Line 12 of 19', JSON.stringify([L, L2]));
    await shot('long');
    // 6. an exercise (the maqamat): its choices on the page, a rib opens its lesson
    await p.evaluate(() => localStorage.setItem('oudcoach.song', '"maqamat"'));
    await p.goto(base + '#/song'); await p.reload(); await p.waitForTimeout(900);
    const ex = await p.evaluate(() => ({ onPage: !!document.querySelector('#svExVer #verChips'), chips: document.querySelectorAll('#svExVer .vchip').length, verRow: document.querySelector('#svVerRow').hidden, card: document.querySelector('#svNext').hidden, player: document.querySelector('#svPlayer').hidden }));
    ok(`${w}: an exercise shows its choices on the page (no card, no player, no Version row)`, ex.onPage && ex.chips >= 4 && ex.verRow && ex.card && ex.player, JSON.stringify(ex));
    await shot('exercise');
    await p.click('#path .sg-rib:nth-child(1)'); await p.waitForTimeout(500);
    ok(`${w}: an exercise rib opens its lesson`, await p.evaluate(() => /^#\/lesson\/1/.test(location.hash)));
    // 7. uploads (seeded) with a recording: play, scrub, loop, speed, slower, leave
    await p.evaluate(async (recs) => {
      const open = (name, store, key) => new Promise((res, rej) => { const r = indexedDB.open(name, 1); r.onupgradeneeded = () => r.result.createObjectStore(store, { keyPath: key }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
      const put = (db, store, xs) => new Promise((res, rej) => { const t = db.transaction(store, 'readwrite'); xs.forEach((x) => t.objectStore(store).put(x)); t.oncomplete = res; t.onerror = rej; });
      const db = await open('oudcoach-mysongs', 'songs', 'id'); await put(db, 'songs', recs); db.close();
      const sr = 22050, n = sr * 10, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf), s = (o, t) => [...t].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
      s(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
      v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n * 2, true);
      for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.round(6000 * Math.sin(2 * Math.PI * 293.66 * i / sr)), true);
      const md = await open('oudcoach-media', 'files', 'key'); await put(md, 'files', [{ key: 'my-rec:upload', blob: new Blob([buf], { type: 'audio/wav' }), name: 'recording.wav', at: Date.now() }]); md.close();
    }, RECS);
    await p.evaluate(() => localStorage.setItem('oudcoach.song', '"my-rec"')); await p.goto(base + '?u=1#/song'); await p.waitForTimeout(1300);
    const u0 = await p.evaluate(() => { const g = document.querySelector('#svContinue').getBoundingClientRect(); return { cap: document.querySelector('#svPlayT').textContent, time: document.querySelector('#svPlayTime').textContent, check: !document.querySelector('#svCheck').hidden, bottom: Math.round(g.bottom), latin: document.querySelector('#svHeroT').classList.contains('latin') }; });
    ok(`${w}: an upload: its recording in the player, Compare the sound as a fold, "Practice line 1" above the fold`, u0.cap === 'Your recording' && /^0:0\d$/.test(u0.time) && u0.check && u0.bottom <= h && u0.latin, JSON.stringify(u0));
    await shot('upload');
    await p.click('#svPlay'); await p.waitForTimeout(1300);
    const u1 = await p.evaluate(() => { const a = document.querySelector('#svAudio'); return [document.querySelector('#svPlayer').classList.contains('playing'), !a.paused, +a.currentTime.toFixed(2), parseFloat(document.querySelector('#svPlayBar').style.width)]; });
    ok(`${w}: play plays it here, the bar moving`, u1[0] && u1[1] && u1[2] > 0.6 && u1[3] > 0, JSON.stringify(u1));
    const bar = await p.locator('#svSeek').boundingBox();
    await p.mouse.click(bar.x + bar.width * 0.5, bar.y + bar.height / 2); await p.waitForTimeout(250);
    const sk = await p.evaluate(() => +document.querySelector('#svAudio').currentTime.toFixed(2));
    ok(`${w}: a tap on the bar moves to that point (middle of the part: 0.5 + 8.5/2 s)`, sk > 4.2 && sk < 5.6, String(sk));
    await p.mouse.click(bar.x + bar.width * 0.1, bar.y + bar.height / 2); await p.waitForTimeout(200);
    await p.click('#svLoop'); await p.waitForTimeout(1500); await p.click('#svLoop'); await p.waitForTimeout(300);
    const lp0 = await p.evaluate(() => ({ t: +document.querySelector('#svAudio').currentTime.toFixed(2), title: document.querySelector('#svPlayT').textContent, tag: document.querySelector('#svLoopTag').textContent, marks: !document.querySelector('#svMarkAt').hidden && !document.querySelector('#svMarkBt').hidden, pressed: document.querySelector('#svLoop').getAttribute('aria-pressed') }));
    // over 4 s (a loop waits 1 s at its end, LOOP_GAP): it plays again and never leaves the stretch
    const lp1 = []; for (let k = 0; k < 16; k++) { await p.waitForTimeout(250); lp1.push(await p.evaluate(() => { const a = document.querySelector('#svAudio'); return [!a.paused, +a.currentTime.toFixed(2)]; })); }
    const lo = Math.min(...lp1.map(([, t]) => t)), inside = lp1.every(([, t]) => t <= lo + 2.2) && lo >= lp0.t - 1.2, back = lp1.findIndex(([, t], k) => k && t < lp1[k - 1][1] - 0.5), replayed = back > 0 && lp1.slice(back).some(([pl]) => pl);
    ok(`${w}: the loop button: first tap marks A, second B, the stretch loops`, lp0.title === 'Loop' && lp0.tag === 'A–B' && lp0.marks && lp0.pressed === 'true' && inside && replayed, JSON.stringify([lp0, lp1.map((x) => x.join(':')).join(' ')]));
    await shot('upload-loop');
    await p.click('#svSpeed'); const r1 = await p.evaluate(() => document.querySelector('#svAudio').playbackRate); await p.click('#svSpeed');
    const r2 = await p.evaluate(() => [document.querySelector('#svAudio').playbackRate, document.querySelector('#svSpeed').textContent, document.querySelector('#svPlayS').textContent]);
    ok(`${w}: speed 75%, then 60%, the loop keeps its stretch`, r1 === 0.75 && r2[0] === 0.6 && r2[1] === '60%' && /^0:0\d–0:0\d$/.test(r2[2]), JSON.stringify([r1, r2]));
    await p.click('#svLoop'); await p.waitForTimeout(200);
    ok(`${w}: a third tap ends the loop`, await p.evaluate(() => document.querySelector('#svPlayT').textContent === 'Your recording' && document.querySelector('#svLoopTag').textContent === '' && document.querySelector('#svMarkAt').hidden));
    await p.click('#svSpeed'); await p.waitForTimeout(100);
    await p.click('#svHearSlow'); await p.waitForTimeout(900);
    const sl = await p.evaluate(() => { const a = document.querySelector('#svAudio'); return { playing: !a.paused, rate: a.playbackRate, t: +a.currentTime.toFixed(2), title: document.querySelector('#svPlayT').textContent }; });
    ok(`${w}: "Hear it slower" plays line 1 at 60%, pitch kept`, sl.playing && sl.rate === 0.6 && sl.t >= 0.2 && sl.t < 1.5 && sl.title === 'Line 1', JSON.stringify(sl));
    await p.click('#svMoreBtn'); await p.waitForTimeout(200);
    ok(`${w}: an upload's ⋯ holds Rename, Read again and Remove`, await sel('#svRename') && await sel('#svAgain') && await sel('#svRemove'));
    await p.keyboard.press('Escape');
    await p.goBack(); await p.waitForTimeout(500);
    ok(`${w}: leaving the page stops it`, await p.evaluate(() => document.querySelector('#svAudio').paused));
    await p.evaluate(() => localStorage.setItem('oudcoach.song', '"my-none"')); await p.goto(base + '?u=2#/song'); await p.waitForTimeout(1200);
    const n1 = await p.evaluate(() => [document.querySelector('#svPlayT').textContent, document.querySelector('#svLoopRow').hidden]);
    await p.click('#svPlay'); await p.waitForTimeout(600);
    ok(`${w}: an upload without its recording: "Hear it played by the app" opens Listen`, n1[0] === 'Hear it played by the app' && n1[1] && await p.evaluate(() => location.hash === '#/lesson/all/listen'), JSON.stringify(n1));
    // 8. the Songs list: the Learning now card (the one gold button), rows, my songs apart
    await p.evaluate((pass) => { localStorage.setItem('oudcoach.prog', JSON.stringify({ [`hob-eih/${pass}/1`]: { time: { pass: true, speed: 1 } }, [`hob-eih/${pass}/2`]: { slow: 1, time: { pass: true, speed: 1 } } })); localStorage.setItem('oudcoach.lastSong', '"hob-eih"'); }, pass);
    await p.goto(base + '?u=3#/songs'); await p.waitForTimeout(1000);
    const sl0 = await p.evaluate(() => ({ now: document.querySelector('#songsNow .sl-go')?.textContent, rows: document.querySelectorAll('#homeSongs .sl-list:not(.sl-mine) .song-card').length, mine: document.querySelectorAll('#homeSongs .sl-mine .mine-row').length, del: document.querySelectorAll('#homeSongs .sl-del').length, make: !!document.querySelector('#homeSongs .sl-make'), exp: !!document.querySelector('#homeSongs .up-export-row'), ribs: document.querySelectorAll('#songsNow .sl-ribs i.d').length }));
    ok(`${w}: Songs: "Continue line 3" card, 4 songs, 2 uploads apart with delete, Make and Export rows`, sl0.now === 'Continue line 3' && sl0.rows === 4 && sl0.mine === 2 && sl0.del === 2 && sl0.make && sl0.exp && sl0.ribs === 2, JSON.stringify(sl0));
    await shot('songs');
    await p.click('#songsNow .sl-go'); await p.waitForTimeout(500);
    ok(`${w}: Continue opens line 3 in Slowly`, await p.evaluate(() => location.hash === '#/lesson/3/slow'), await p.evaluate(() => location.hash));
    await p.goto(base + '#/songs'); await p.waitForTimeout(600);
    await p.click('#homeSongs .sl-list .song-card >> nth=1'); await p.waitForTimeout(600);
    ok(`${w}: a row opens its song`, await p.evaluate(() => location.hash === '#/song'));
    await c.close();
  }
  await b.close();
  ok('no page errors', !errs.length, errs.join(' | ').slice(0, 300));
  console.log(fails ? `${fails} FAIL` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
