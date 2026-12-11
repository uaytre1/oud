// A patient beginner end to end (from the usability critique's drive.cjs): the virtual player plays whatever the lesson asks;
// the driver taps only when the screen has been still for STALL s with a button waiting (it then taps the gold button) and
// counts those forced taps. Scenarios:
//   day1   fresh phone: welcome (one tap per answer), Today's lesson from the tuner on (the player holds each open string)
//   song   one tap on "Practice line 1" of حب إيه, then the whole song hands-free
//   upload <wav>: make a song from a recording, "Open song and practice", "Practice line 1", hands-free
// usage: node lesson-drive.cjs <scenario> <secs> [wav]
const { launch, BASE } = require('./lesson-lib.cjs');
const [scen, secs0, wav] = process.argv.slice(2);
const SECS = +secs0 || 240, STALL = +(process.env.STALL || 6);
(async () => {
  const { b, p, log } = await launch({ fresh: scen === 'day1', seed: scen === 'day1' ? {} : { song: 'hob-eih', 'ver.hob-eih': 'main', 'mig.main': 1 } });
  p.on('dialog', (d) => d.accept());
  let taps = 0; const tapLog = [];
  const tap = async (sel, why) => { taps++; tapLog.push(why); await p.locator(sel).first().click({ timeout: 4000 }).catch((e) => tapLog.push('FAIL ' + e.message.split('\n')[0])); };
  if (scen === 'day1') {
    await p.goto(BASE); await p.waitForTimeout(900);
    for (const s of ['text=Yes, I’m ready to play', 'text=6 strings', 'text=I’m just starting', 'text=By notes', '#welcomeNext']) { await tap(s, 'welcome ' + s); await p.waitForTimeout(500); }
    await tap('#tuStart', 'Start tuner');
    const opens = await p.evaluate(() => window.__coach.tuner.tracker.strings.map((s) => s.midi));
    for (const m of opens) {
      const before = await p.evaluate(() => document.querySelector('#tuneGuide .tg-msg')?.innerText || '');
      await p.evaluate((x) => { window.__vp.cfg.tone = x; }, m);
      for (let k = 0; k < 32; k++) { await p.waitForTimeout(250); if ((await p.evaluate(() => document.querySelector('#tuneGuide .tg-msg')?.innerText || '')) !== before) break; }
      await p.evaluate(() => { window.__vp.cfg.tone = null; }); await p.waitForTimeout(1700);
    }
  } else if (scen === 'song') {
    await p.goto(BASE + '#/song'); await p.waitForTimeout(1200); await tap('#svContinue', 'Practice line 1');
  } else if (scen === 'upload') {
    await p.goto(BASE + '#/upload'); await p.waitForTimeout(1000);
    const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('text=Choose a recording')]); taps++; tapLog.push('Choose a recording');
    await fc.setFiles(wav);
    await p.waitForSelector('text=Open song and practice', { timeout: 300000 });
    await tap('text=Open song and practice', 'Open song and practice'); await p.waitForTimeout(1500);
    await tap('#svContinue', 'Practice line 1');
  }
  const seen = []; let last = '', still = 0; const t0 = Date.now();
  while (Date.now() - t0 < SECS * 1000) {
    await p.waitForTimeout(1000);
    const s = await p.evaluate(() => {
      const vis = (e) => e && !e.hidden && !e.closest('[hidden]') && e.getBoundingClientRect().height > 0;
      const main = [...document.querySelectorAll('#mainBtn, #qzNext, #tuneGuideNext, .btn.primary')].filter(vis)[0];
      const r = document.querySelector('#result');
      return { hash: location.hash, step: window.__coach.practice?.mode, active: !!window.__coach.practice?.active, speed: window.__coach.practice?.alongSpeed,
        main: main ? (main.id ? '#' + main.id : '') + '=' + main.innerText.trim() : '', head: vis(r) ? (r.querySelector('.r-head')?.innerText || '') : '',
        sig: location.hash + '|' + (document.querySelector('#actions')?.innerText || '') + '|' + (document.querySelector('#msg')?.innerText || '') + '|' + (document.querySelector('#countIn')?.innerText || '') + '|' + (document.querySelector('#tuneGuide .tg-msg')?.innerText || '') };
    });
    const key = `${s.hash} ${s.head}`; if (key !== last && (s.head || !seen.length || !seen[seen.length - 1].startsWith(s.hash))) { seen.push(`${((Date.now() - t0) / 1000).toFixed(0)}s ${key}${s.speed && s.hash.endsWith('/time') ? ' @' + Math.round(s.speed * 100) + '%' : ''}`); last = key; }
    if (s.sig === p.__lastSig && !s.active) still++; else still = 0; p.__lastSig = s.sig;
    if (still >= STALL && s.main) { await tap(s.main.split('=')[0] || `text=${s.main.split('=')[1]}`, `STALL ${still}s at ${((Date.now() - t0) / 1000).toFixed(0)}s: "${s.main.split('=')[1]}" on ${s.hash}`); still = 0; }
  }
  for (const x of seen) console.log('  ', x);
  console.log('TAPS', taps); for (const t of tapLog) console.log('   tap:', t);
  console.log('LINES REACHED', [...new Set(seen.map((x) => (/#\/lesson\/([^/ ]+)/.exec(x) || [])[1]).filter(Boolean))].join(' '));
  if (log.length) console.log('LOG', log.slice(0, 8));
  await b.close();
})();
