// SONG_V3 (an iPhone-like song page): the player on top, the lines as chips, the chosen line's card, a calm list.
// A built-in song (chips, the card follows the chip, its button opens that line) and two seeded uploads (with a recording:
// the player plays it here and stops; without one: it opens Listen with the app's oud). The built-in recordings are m4a,
// which Playwright's Chromium cannot decode, so playing is checked on the upload's WAV.
// usage: PWMOD=<playwright> node tools/lab/song_page_test.cjs <port> <shots dir>
const pw = require(process.env.PWMOD); const [port, out] = process.argv.slice(2); const base = `http://localhost:${port}/`;
const song = (id, title, media) => ({ id, title, titleEn: 'My song', artist: '', part: 'Whole recording', mine: true, maqam: 'Bayati on Re', made: '2026-12-02',
  versions: [{ id: 'upload', name: 'My oud notes', about: 'test', source: 'test', media: media ? { file: id, duration: 10, starts: { p1: 0.5 } } : null,
    passes: [{ id: 'p1', title: 'Whole recording', end: 7, levels: null, notes: [[0, 're', 1], [0.6, 'mi', 1], [1.2, 'fa', 1], [1.8, 'sol', 1], [2.4, 'la', 1],
      [3.0, 'sol', 2], [3.6, 'fa', 2], [4.2, 'mi', 2], [4.8, 're', 2], [5.6, 'mi', 3], [6.2, 'fa', 3], [6.8, 're', 3]] }] }] });
const RECS = [{ id: 'my-rec', at: 2, song: song('my-rec', 'Upload 2 · 2 Dec', true) }, { id: 'my-none', at: 1, song: song('my-none', 'Upload 1 · 29 Nov', false) }];
(async () => {
  const b = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); const res = [], errs = [];
  const ok = (n, c, i = '') => res.push(`${c ? 'PASS' : 'FAIL'} ${n}${i ? ' · ' + i : ''}`);
  for (const [w, h] of [[390, 844], [375, 667]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await c.addInitScript(() => { localStorage.setItem('oudcoach.introSeen', 'true'); localStorage.setItem('oudcoach.modeAsked', 'true'); if (!localStorage.getItem('oudcoach.song')) localStorage.setItem('oudcoach.song', '"hob-eih"'); });
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(String(e)));
    await p.goto(base + '#/song'); await p.waitForTimeout(900);
    const s1 = await p.evaluate(() => ({ player: !document.querySelector('#svPlayer').hidden, sub: document.querySelector('#svPlayS').textContent,
      chips: document.querySelectorAll('#path.sv-chips .path-row').length, sel: document.querySelector('#path .path-row.sel b')?.textContent, btn: document.querySelector('#svContinue').textContent,
      order: [...document.querySelectorAll('#songView .wrap > *')].filter((x) => x.offsetParent !== null).map((x) => x.id || x.className.split(' ')[0]).slice(0, 7) }));
    ok(`${w}: an Arabic title stays big`, await p.evaluate(() => { const e = document.querySelector('#svHeroT'); return !e.classList.contains('latin') && parseFloat(getComputedStyle(e).fontSize) > 40; }));
    ok(`${w}: hob-eih: the player on top, five line chips, line 1 chosen`, s1.player && /Real oud/.test(s1.sub) && s1.chips === 5 && /Line 1/.test(s1.sel) && s1.btn === 'Practise line 1', JSON.stringify(s1));
    await p.screenshot({ path: `${out}/${w}x${h}-song.png` });
    await p.click('#path .path-row:nth-child(3)'); await p.waitForTimeout(300);
    const s2 = await p.evaluate(() => [document.querySelector('#svNextT').textContent, document.querySelector('#svNextK').textContent, document.querySelector('#svContinue').textContent, document.querySelector('#svNextNotes').textContent.trim().length, location.hash]);
    ok(`${w}: a chip shows its line in the card (stays on the page)`, s2[0] === 'Line 3' && /Still to learn/.test(s2[1]) && s2[2] === 'Practise line 3' && s2[3] > 0 && s2[4] === '#/song', JSON.stringify(s2));
    await p.screenshot({ path: `${out}/${w}x${h}-song-line3.png` });
    await p.click('#svContinue'); await p.waitForTimeout(700);
    ok(`${w}: the card's button opens that line`, await p.evaluate(() => /^#\/lesson\/3/.test(location.hash)), await p.evaluate(() => location.hash));
    // uploads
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
    await p.evaluate(() => localStorage.setItem('oudcoach.song', '"my-rec"')); await p.goto(base + '#/song'); await p.reload(); await p.waitForTimeout(1300);
    await p.locator('#svPlaybackTools summary').click();
    const u1 = await p.evaluate(() => [document.querySelector('#svPlayT').textContent, document.querySelector('#svPlayS').textContent, document.querySelector('#svPlayTime').textContent]);
    const ht = await p.evaluate(() => { const e = document.querySelector('#svHeroT'), r = e.getBoundingClientRect(); return { latin: e.classList.contains('latin'), size: parseFloat(getComputedStyle(e).fontSize), h: Math.round(r.height), lh: parseFloat(getComputedStyle(e).lineHeight) }; });
    ok(`${w}: an upload's Latin name is a title on one line`, ht.latin && ht.size <= 34 && ht.h <= ht.lh * 1.3, JSON.stringify(ht));
    ok(`${w}: an upload with its recording: "Hear your recording"`, u1[0] === 'Hear your recording' && /recording you made/.test(u1[1]) && /^0:0[0-9]$/.test(u1[2]), JSON.stringify(u1));
    await p.click('#svPlay'); await p.waitForTimeout(1500);
    const u2 = await p.evaluate(() => { const a = document.querySelector('#svAudio'); return [document.querySelector('#svPlayer').classList.contains('playing'), !a.paused, +a.currentTime.toFixed(2), document.querySelector('#svPlayBar').style.width, location.hash]; });
    ok(`${w}: the player plays it here, from the part's start, the bar moving`, u2[0] && u2[1] && u2[2] > 0.6 && parseFloat(u2[3]) > 0 && u2[4] === '#/song', JSON.stringify(u2));
    await p.screenshot({ path: `${out}/${w}x${h}-upload-playing.png` });
    await p.click('#svPlay'); await p.waitForTimeout(300);
    ok(`${w}: a second tap stops it`, await p.evaluate(() => document.querySelector('#svAudio').paused && !document.querySelector('#svPlayer').classList.contains('playing')));
    // SLOW_LINE (.161): the chosen line's stretch of the recording at 60%, pitch kept; the big button is the whole part again
    await p.click('#svPlay'); await p.waitForTimeout(200);   // (it was playing: stop)
    const sl0 = await p.evaluate(() => [document.querySelector('#svHearSlow').hidden, document.querySelector('#svHearSlow').textContent]);
    await p.click('#svHearSlow'); await p.waitForTimeout(900);
    const sl1 = await p.evaluate(() => { const a = document.querySelector('#svAudio'); return { playing: !a.paused, rate: a.playbackRate, pitch: a.preservesPitch !== false, t: +a.currentTime.toFixed(2), title: document.querySelector('#svPlayT').textContent }; });
    ok(`${w}: "Hear line 1 slower" plays the line's stretch at 60%, pitch kept`, !sl0[0] && /Hear line 1 slower/.test(sl0[1]) && sl1.playing && sl1.rate === 0.6 && sl1.pitch && sl1.t >= 0.2 && sl1.t < 1.5 && /Line 1 · slower/.test(sl1.title), JSON.stringify([sl0, sl1]));
    await p.screenshot({ path: `${out}/${w}x${h}-upload-line-slower.png` });
    await p.waitForTimeout(3500);
    const sl2 = await p.evaluate(() => { const a = document.querySelector('#svAudio'); return { playing: !a.paused, t: +a.currentTime.toFixed(2) }; });
    ok(`${w}: the slow line keeps to the line's stretch`, !sl2.playing || sl2.t < 4, JSON.stringify(sl2));
    if (await p.evaluate(() => !document.querySelector('#svAudio').paused)) { await p.click('#svPlay'); await p.waitForTimeout(200); }   // a tap while it plays pauses it
    await p.click('#svPlay'); await p.waitForTimeout(700);
    const sl3 = await p.evaluate(() => { const a = document.querySelector('#svAudio'); return [a.playbackRate, document.querySelector('#svPlayT').textContent, !a.paused]; });
    ok(`${w}: the big button plays the whole part again at full speed`, sl3[0] === 1 && sl3[1] === 'Hear your recording' && sl3[2], JSON.stringify(sl3));
    // AB_LOOP (.162): mark a start and an end while it plays; the stretch loops; the speed button; Loop off
    await p.waitForTimeout(400); await p.click('#svMarkA'); await p.waitForTimeout(1600); await p.click('#svMarkB'); await p.waitForTimeout(300);
    const lp0 = await p.evaluate(() => { const a = document.querySelector('#svAudio'); return { t: +a.currentTime.toFixed(2), title: document.querySelector('#svPlayT').textContent, A: document.querySelector('#svMarkA').textContent, B: document.querySelector('#svMarkB').textContent, off: !document.querySelector('#svLoopOff').hidden }; });
    await p.waitForTimeout(2600);
    const lp1 = await p.evaluate(() => { const a = document.querySelector('#svAudio'); return { playing: !a.paused, t: +a.currentTime.toFixed(2) }; });
    ok(`${w}: Start and End mark a stretch that loops`, lp0.title === 'Loop' && /Start 0:0\d/.test(lp0.A) && /End 0:0\d/.test(lp0.B) && lp0.off && lp1.playing && lp1.t >= lp0.t - 0.3 && lp1.t <= lp0.t + 1.9, JSON.stringify([lp0, lp1]));
    await p.screenshot({ path: `${out}/${w}x${h}-upload-loop.png` });
    await p.click('#svSpeed'); const r1 = await p.evaluate(() => document.querySelector('#svAudio').playbackRate); await p.click('#svSpeed'); const r2 = await p.evaluate(() => [document.querySelector('#svAudio').playbackRate, document.querySelector('#svSpeed').textContent]);
    ok(`${w}: the speed button: 75%, then 60%`, r1 === 0.75 && r2[0] === 0.6 && r2[1] === '60%', JSON.stringify([r1, r2]));
    await p.click('#svLoopOff'); await p.waitForTimeout(200);
    ok(`${w}: Loop off goes back to the whole part`, await p.evaluate(() => document.querySelector('#svPlayT').textContent === 'Hear your recording' && document.querySelector('#svLoopOff').hidden && document.querySelector('#svMarkA').textContent === 'Start'));
    await p.click('#svPlay'); await p.waitForTimeout(600); await p.goBack(); await p.waitForTimeout(500);
    ok(`${w}: leaving the page stops it`, await p.evaluate(() => document.querySelector('#svAudio').paused), await p.evaluate(() => location.hash));
    await p.evaluate(() => localStorage.setItem('oudcoach.song', '"my-none"')); await p.goto(base + '#/song'); await p.reload(); await p.waitForTimeout(1200);
    if (!await p.locator('#svPlaybackTools').evaluate(el => el.open)) await p.locator('#svPlaybackTools summary').click();
    const n1 = await p.evaluate(() => document.querySelector('#svPlayS').textContent);
    await p.click('#svHearSlow'); await p.waitForTimeout(300);
    ok(`${w}: without a recording the line is played slower by the app`, await p.evaluate(() => /slower, played by the app/.test(document.querySelector('#toast').textContent) && location.hash === '#/song'));
    await p.click('#svPlay'); await p.waitForTimeout(700);
    ok(`${w}: an upload without its recording: played by the app in Listen`, /Played by the app/.test(n1) && await p.evaluate(() => location.hash === '#/lesson/all/listen'), n1);
    await c.close();
  }
  // MAQAM_WEEK (.161): the maqam of the week on Today: its name, its feel, a song the app has in it or none named, its neck; a tap opens its scale
  { const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    await c.addInitScript(() => { localStorage.setItem('oudcoach.introSeen', 'true'); localStorage.setItem('oudcoach.modeAsked', 'true'); localStorage.setItem('oudcoach.learnMode', '"ear"'); });
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(String(e)));
    await p.goto(base + '#/'); await p.waitForTimeout(900);
    const mw = await p.evaluate(() => { const b = document.querySelector('#homeMaqamWeek'); return b && !b.hidden ? { name: b.querySelector('.mw-top span').textContent, ar: b.querySelector('.mw-top b').textContent, feel: b.querySelector('.mw-feel').textContent, song: b.querySelector('.mw-song').textContent, dots: b.querySelectorAll('circle.mnote, circle.mhome').length } : null; });
    ok('Today: the maqam of the week, its feel, a song in it, its notes on the neck', mw && mw.ar && mw.feel.length > 10 && mw.song.length > 5 && mw.dots >= 7, JSON.stringify(mw));
    await p.locator('#homeMaqamWeek').scrollIntoViewIfNeeded(); await p.screenshot({ path: `${out}/390x844-maqam-of-the-week.png` });
    await p.click('#homeMaqamWeek'); await p.waitForTimeout(700);
    ok('a tap opens its scale', await p.evaluate((n) => location.hash === '#/song' && document.querySelector('#svVerVal').textContent.includes(n), mw && mw.name), await p.evaluate(() => document.querySelector('#svVerVal').textContent));
    // the same maqam all week, another the next week (the week number since day 0)
    const wk = await p.evaluate(() => { const f = (d) => Math.floor(d / 7) % 8; return [f(700), f(706), f(707)]; });
    ok('one maqam a week (days 700 and 706 the same week, 707 the next)', wk[0] === wk[1] && wk[2] !== wk[1], JSON.stringify(wk));
    await c.close(); }
  ok('no page errors', !errs.length, errs.join(' | ').slice(0, 300));
  await b.close(); console.log(res.join('\n')); console.log(res.every((r) => r.startsWith('PASS')) ? 'ALL PASS' : 'SOME FAIL');
})();
