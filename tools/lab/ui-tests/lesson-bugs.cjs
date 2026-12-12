// Lesson bugs (critique bugs.md): B7 Back/Forward after changing song never opens the other song's line; B10 the mic error
// says what happened (blocked / busy / not found), not always "blocked".
const { launch, BASE } = require('./lesson-lib.cjs');
let fails = 0;
const check = (ok, what) => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}`); };
(async () => {
  // B7
  {
    const { b, p, log } = await launch({ vp: false, seed: { song: 'hob-eih', 'ver.hob-eih': 'main', 'mig.main': 1 } });
    await p.goto(BASE + '#/song'); await p.waitForTimeout(1000);
    await p.evaluate(() => { location.hash = '#/lesson/3/listen'; }); await p.waitForTimeout(900);
    const t1 = await p.textContent('#lsTitle');
    await p.evaluate(() => { location.hash = '#/songs'; }); await p.waitForTimeout(800);
    const other = p.locator('#songsView').getByText('أحب الليل').first();
    await other.click(); await p.waitForTimeout(900);
    // open line 1 of the other song through the app (go)
    const hash2 = await p.evaluate(() => location.hash);
    await p.goBack(); await p.waitForTimeout(600); await p.goBack(); await p.waitForTimeout(900);
    const back = { hash: await p.evaluate(() => location.hash), title: await p.textContent('#lsTitle') };
    console.log('B7', JSON.stringify({ t1, hash2, back }));
    check(back.hash === '#/lesson/3/listen' && back.title.trim() === t1.trim(), `Back x2 opens the same song's line (${t1} -> ${back.title})`);
    await p.goForward(); await p.waitForTimeout(600); await p.goForward(); await p.waitForTimeout(900);
    const fwd = await p.evaluate(() => ({ hash: location.hash, title: document.querySelector('#songView:not([hidden]) .bar-title, #svTitle')?.innerText || '' }));
    console.log('FWD', JSON.stringify(fwd));
    check(fwd.hash === '#/song' && /أحب الليل/.test(fwd.title), `Forward x2 shows the other song's page again (${fwd.title})`);
    if (log.length) console.log('LOG', log);
    await b.close();
  }
  // B10: getUserMedia made to fail in three ways
  for (const [name, want] of [['NotAllowedError', /blocked|mic is off/], ['NotReadableError', /busy/], ['NotFoundError', /No microphone/]]) {
    const { b, p } = await launch({ vp: false, seed: { song: 'hob-eih', 'ver.hob-eih': 'main', 'mig.main': 1 } });
    await p.addInitScript((n) => { navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('test', n); }; }, name);
    await p.goto(BASE + '#/lesson/1/slow'); await p.waitForTimeout(1200);
    await p.click('#mainBtn'); await p.waitForTimeout(1200);
    const msg = await p.evaluate(() => document.querySelector('#msg').innerText);
    check(want.test(msg), `B10 ${name}: "${msg.slice(0, 70)}"`);
    await b.close();
  }
  console.log(fails ? `${fails} FAIL` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
