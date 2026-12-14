// GUIDED (2026-12-14, the owner): after an upload, "Your song is ready" shows only two big play buttons (the app's oud /
// his recording, one playing stops the other), Move the song, "Practice line 1 ›" and a quiet "Something's off"; that walks
// the other settings one step at a time (Back / Next). One real short upload, then 390x844, 320x568 and 844x390, all with
// an iPhone's 59 px top inset. "+" must move the saved song, and the oud preview must then play the moved notes: the
// pitch classes of the oud render before and after are compared, and the best circular shift must equal the move.
//   PWMOD=<.../pw/node_modules/playwright> node tools/lab/ui-tests/upload-guided.cjs <short wav> <base url> [shots dir]
const { chromium } = require(process.env.PWMOD);
const WAV = process.argv[2], BASE = process.argv[3] || 'http://127.0.0.1:8995/', OUT = process.argv[4] || '';
const INS = { top: 59, bottom: 34, left: 0, right: 0 };
let fails = 0;
const check = (ok, name, info) => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${info !== undefined ? ' · ' + JSON.stringify(info) : ''}`); };
const recs = (p) => p.evaluate(() => new Promise((res) => { const q = indexedDB.open('oudcoach-mysongs', 1);
  q.onsuccess = () => { const t = q.result.transaction('songs').objectStore('songs').getAll(); t.onsuccess = () => res(t.result.map((r) => ({ id: r.id,
    keys: r.song.versions[0].passes[0].notes.map((n) => n[1]), maqam: r.song.maqam, tuning: r.song.versions[0].tuning }))); }; q.onerror = () => res([]); }));

// pitch-class profile (24 bins, quarter tones) of a 16-bit mono WAV, from FFT peaks between 70 and 1400 Hz
function profile(buf) {
  const sr = buf.readUInt32LE(24), n = (buf.length - 44) >> 1, x = new Float32Array(n);
  for (let i = 0; i < n; i++) x[i] = buf.readInt16LE(44 + 2 * i) / 32768;
  const N = 8192, hop = 4096, prof = new Float64Array(24), re = new Float64Array(N), im = new Float64Array(N);
  for (let s = 0; s + N <= n; s += hop) {
    for (let i = 0; i < N; i++) { re[i] = x[s + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / N)); im[i] = 0; }
    for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
    for (let len = 2; len <= N; len <<= 1) { const a = -2 * Math.PI / len; for (let i = 0; i < N; i += len) for (let k = 0; k < len / 2; k++) {
      const c = Math.cos(a * k), d = Math.sin(a * k), ur = re[i + k], ui = im[i + k], vr = re[i + k + len / 2] * c - im[i + k + len / 2] * d, vi = re[i + k + len / 2] * d + im[i + k + len / 2] * c;
      re[i + k] = ur + vr; im[i + k] = ui + vi; re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi; } }
    for (let k = Math.ceil(70 * N / sr); k < 1400 * N / sr; k++) { const m = Math.hypot(re[k], im[k]); const f = k * sr / N, q = Math.round(24 * Math.log2(f / 440)); prof[((q % 24) + 24) % 24] += m * m; }
  }
  return prof;
}
const bestShift = (a, b) => { let best = 0, bv = -Infinity; for (let s = 0; s < 24; s++) { let v = 0; for (let i = 0; i < 24; i++) v += a[i] * b[(i + s) % 24]; if (v > bv) { bv = v; best = s; } } return best; };

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  const c = await ctx.newCDPSession(p); await c.send('Emulation.setSafeAreaInsetsOverride', { insets: INS });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  // the oud preview's WAV (js/song-compare.js makes it a blob URL; the page's CSP does not let fetch read blob URLs)
  await p.addInitScript(() => { const o = URL.createObjectURL; URL.createObjectURL = function (x) { if (x && x.type === 'audio/wav') window.__lastWav = x; return o.call(URL, x); }; });
  await p.goto(BASE); await p.waitForFunction(() => window.__oudStarted === true, null, { timeout: 20000 }).catch(() => {});
  await p.evaluate(() => { localStorage.setItem('oud-intro-seen', '1'); location.hash = '#/upload'; }); await p.waitForTimeout(1200);
  await p.setInputFiles('#upFile', WAV);
  const t0 = Date.now();
  await p.locator('#upBody.up-a .up-practise').waitFor({ timeout: 240000 });
  console.log(`read in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  const anims = await p.evaluate(() => document.querySelector('#upBody').getAnimations({ subtree: true }).length);
  check(anims > 0, 'Screen A comes in with the one soft reveal', anims);
  await p.waitForTimeout(1500);   // the reveal ends; Move the song gets its choices

  // what Screen A shows: every visible control and block in #upBody
  const screenA = () => p.evaluate(() => {
    const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
    const own = (q) => [...document.querySelectorAll(q)].filter((e) => !e.closest('#comparePanel'));
    const ctrls = own('#upBody button, #upBody input, #upBody summary, #upBody a, #upBody [role=slider]').filter(vis).map((e) => e.className.split(' ')[0] + ':' + e.textContent.replace(/\s+/g, ' ').trim());
    return { ctrls, panel: vis(document.querySelector('#comparePanel')), facts: own('#upBody .up-facts').length > 0, input: own('#upBody input').length > 0, seg: own('#upBody .seg').length > 0 };
  });
  const a0 = await screenA();
  const want = ['up-pb:Hear it on the oud', 'up-pb:Hear your recording', 'up-mv:−', 'up-mv:+', 'btn:Practice line 1 ›', 'link:Something’s off'];
  const got = a0.ctrls.map((x) => x.replace(/(Hear it on the oud|Hear your recording).*/, '$1'));
  check(got.length === want.length && want.every((w) => got.includes(w)) && !a0.panel && !a0.facts && !a0.input && !a0.seg,
    'Screen A: the two play buttons, Move the song, Practice line 1 and Something’s off, nothing else', a0);
  const movePos = await p.evaluate(() => { const a = document.querySelector('.up-play').getBoundingClientRect(), m = document.querySelector('.up-move').getBoundingClientRect(), [o, r] = [...document.querySelectorAll('.up-pb')].map((e) => e.getBoundingClientRect());
    return { sideBySide: Math.abs(o.top - r.top) < 1 && o.right <= r.left, under: m.top >= a.bottom }; });
  check(movePos.sideBySide && movePos.under, 'the play buttons sit side by side, Move the song under them', movePos);
  if (OUT) await p.screenshot({ path: OUT + '/guided-A-390.png' });

  // layout at a size: no sideways overflow, nothing cut, the header below the status bar
  const layout = (tag) => p.evaluate(() => {
    const W = innerWidth, bad = [];
    for (const e of document.querySelectorAll('#upBody *')) {
      const r = e.getBoundingClientRect(); if (!r.width || !r.height || e.closest('#comparePanel')) continue;
      if (r.left < -0.5 || r.right > W + 0.5) bad.push('out:' + e.className + ':' + Math.round(r.left) + '-' + Math.round(r.right));
      if (/BUTTON|B|SMALL|H1|P/.test(e.tagName) && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible') bad.push('cut:' + e.tagName + '.' + e.className + ':' + e.textContent.slice(0, 20));
    }
    const hd = document.querySelector('#uploadView header .bar-title, #uploadView header button').getBoundingClientRect();
    return { W, sw: document.scrollingElement.scrollWidth, bad: bad.slice(0, 6), headTop: Math.round(hd.top) };
  }).then((r) => check(r.sw <= r.W && !r.bad.length && r.headTop >= INS.top, `${tag}: nothing cut or overflowing, header below the status bar`, r));
  await layout('390x844 Screen A');

  // each play button plays; the other stops
  const playing = () => p.evaluate(() => ({ oud: !document.querySelector('#cmpGenerated').paused, rec: !document.querySelector('#cmpOriginal').paused,
    on: [...document.querySelectorAll('.up-pb')].map((e) => e.dataset.src + ':' + e.classList.contains('on')).join(' ') }));
  const waitPlay = async (k) => { for (let i = 0; i < 40; i++) { const s = await playing(); if (s[k]) { await p.waitForTimeout(400); return playing(); } await p.waitForTimeout(250); } return playing(); };
  await p.click('.up-pb[data-src="oud"]');
  const s1 = await waitPlay('oud');
  check(s1.oud && !s1.rec && /oud:true/.test(s1.on) && /original:false/.test(s1.on), '"Hear it on the oud" plays the app’s oud (pearl ring on it)', s1);
  const wavOf = () => p.evaluate(async () => { const u = new Uint8Array(await window.__lastWav.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); });
  const before = Buffer.from(await wavOf(), 'base64');
  await p.click('.up-pb[data-src="original"]');
  const s2 = await waitPlay('rec');
  check(s2.rec && !s2.oud && /original:true/.test(s2.on) && /oud:false/.test(s2.on), '"Hear your recording" plays his file and stops the oud', s2);
  await p.click('.up-pb[data-src="original"]'); await p.waitForTimeout(400);
  const s3 = await playing();
  check(!s3.rec && !s3.oud, 'a second tap pauses it', s3);

  // + moves the saved song; the oud preview then plays the moved notes
  const r0 = (await recs(p))[0];
  await p.click('.up-mv:last-of-type'); await p.waitForTimeout(1800);
  const r1 = (await recs(p))[0], k = r1.tuning.moved || 0;
  const val = await p.evaluate(() => document.querySelector('.up-mv-val small').textContent);
  check(k > 0 && r1.keys.join() !== r0.keys.join() && /up/.test(val), '+ moves the saved song up (IndexedDB) and says so', { k, val, maqam: r1.maqam });
  await p.click('.up-pb[data-src="oud"]'); await waitPlay('oud'); await p.waitForTimeout(300);
  const after = Buffer.from(await wavOf(), 'base64');
  const sh = bestShift(profile(before), profile(after)), wantSh = (2 * k) % 24;
  check(before.length > 1000 && !before.equals(after) && sh === wantSh, 'the oud preview now plays the moved notes (pitch classes shifted by the move)', { shiftQuarterTones: sh, want: wantSh });
  await p.click('.up-pb[data-src="oud"]'); await p.waitForTimeout(300);
  // back to as read
  for (let i = 0; i < 3; i++) { if (/As read/.test(await p.evaluate(() => document.querySelector('.up-mv-val small').textContent))) break; await p.click('.up-mv:first-of-type'); await p.waitForTimeout(1500); }
  const r2 = (await recs(p))[0];
  check(r2.keys.join() === r0.keys.join() && !r2.tuning.moved, '− back to "As read" gives the song as read', r2.tuning);

  // Something's off walks every step, then Back all the way
  const stepInfo = () => p.evaluate(() => ({ a: !!document.querySelector('#upBody.up-a'), of: document.querySelector('.up-step-of')?.textContent || '', h: document.querySelector('.up-step-h')?.textContent || '',
    main: document.querySelector('#upBody .btn.primary')?.textContent || '', another: !!document.querySelector('.up-another') }));
  const walk = async (tag, shoot) => {
    await p.click('.up-off'); await p.waitForTimeout(400);
    const seen = []; let s = await stepInfo(); const n = +(/of (\d+)/.exec(s.of) || [])[1] || 0;
    for (let i = 1; i <= n; i++) {
      s = await stepInfo(); seen.push(s.h);
      await layout(`${tag} step ${i} (${s.h})`);
      if (shoot && OUT && s.h === 'The notes it found') await p.screenshot({ path: OUT + '/guided-B-390.png' });
      if (shoot && OUT && s.h === 'Name your song') await p.screenshot({ path: OUT + '/guided-B-name-390.png' });
      if (i < n) { check(s.main === 'Next ›' && s.of === `Step ${i} of ${n}`, `${tag} step ${i}: "${s.h}", Back and Next`, s); await p.click('#upBody .btn.primary'); await p.waitForTimeout(350); }
      else check(s.main === 'Practice line 1 ›' && s.another, `${tag} last step: "${s.h}", main button Practice line 1, Make another`, s);
    }
    check(n >= 3 && seen.includes('The maqam it heard') && seen.includes('The notes it found') && seen.includes('Name your song'), `${tag}: every step seen`, seen);
    for (let i = n; i >= 1; i--) { await p.click('.up-nav .btn.second'); await p.waitForTimeout(300); }
    const back = await stepInfo(); check(back.a, `${tag}: Back from step 1 returns to Screen A`, back);
  };
  await walk('390x844', true);

  for (const [w, h] of [[320, 568], [844, 390]]) {
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(600);
    await layout(`${w}x${h} Screen A`);
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(200);
    if (OUT) await p.screenshot({ path: `${OUT}/guided-A-${w}x${h}.png`, fullPage: false });
    await walk(`${w}x${h}`, false);
  }
  await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(400);

  // Reduce Motion: a step comes in without moving
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.click('.up-off'); await p.waitForTimeout(50);
  const rm = await p.evaluate(() => document.querySelector('#upBody').getAnimations({ subtree: true }).length);
  check(rm === 0, 'Reduce Motion: no step animation', rm);
  await p.click('.up-nav .btn.second'); await p.waitForTimeout(300);
  await p.emulateMedia({ reducedMotion: 'no-preference' });

  // Practice line 1 opens line 1
  await p.click('#upBody .up-practise'); await p.waitForTimeout(1500);
  const les = await p.evaluate(() => ({ hash: location.hash, shown: !document.querySelector('#lesson').hidden }));
  check(/#\/lesson\/1\/slow$/.test(les.hash) && les.shown, 'Practice line 1 opens line 1 (Slowly)', les);
  check(errs.length === 0, 'no page errors', errs.slice(0, 3));
  await b.close();
  console.log(fails ? `${fails} FAIL` : 'ALL PASS');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('ERROR', e.message); process.exit(2); });
