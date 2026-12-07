// Guides, source selection, joins, persistence and Range playback through the service worker.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PWMOD || 'playwright');
const origin = 'http://localhost:' + (process.argv[2] || '8767');
(async () => {
  const b = await chromium.launch({args: ['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
  try {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, permissions: ['microphone'] });
    const p = await ctx.newPage(), errors = [];
    p.on('pageerror', error => errors.push(error.message));
    await p.addInitScript(() => localStorage.setItem('oudcoach.introSeen', 'true'));
    await p.goto(origin);
    await p.locator('#homePlanLink').click();
    await p.locator('#dailySong').selectOption('hob-min-tihib');
    assert.match(await p.locator('#dailyList').innerText(), /first four picks.*Hear the line.*Play it slowly.*Play your song in time/s);
    if (process.env.OUD_SHOTS) await p.screenshot({path: process.env.OUD_SHOTS + '/today.png'});
    await p.locator('#dailyStart').click();
    await p.locator('#mainBtn').click();
    await p.waitForFunction(() => window.__coach.practice.active);
    await p.evaluate(() => {
      const { practice, listener } = window.__coach;
      let t = listener.now();
      while (practice.active && practice.wi < practice.list.length) {
        const pitch = practice.list[practice.wi].midi;
        practice.waitNote({midi:pitch,t:t+=0.45,rise:25,lvl:15});
      }
    });
    await p.waitForURL('**/#/lesson/1/listen');
    await p.waitForFunction(() => document.querySelector('#realVideo').currentTime > 1);
    assert.match(await p.locator('#realVideo').getAttribute('src'), /hob-min-tihib-my-oud/);
    assert.match(await p.locator('#lsTitle').innerText(), /حب من تحب/);
    await p.waitForURL('**/#/lesson/1/slow');
    await p.waitForFunction(() => window.__coach.practice.active);
    await p.locator('#mainBtn').click();
    await p.locator('#lesson [data-back]').click();
    await p.waitForURL('**/#/daily');
    await p.locator('#dailyView').waitFor({state:'visible'});
    assert.match(await p.locator('#dailySub').innerText(), /2 of 4/);
    await p.reload();
    assert.match(await p.locator('#dailySub').innerText(), /2 of 4/);
    await p.goto(origin + '/#/song');
    await p.locator('#joinLines summary').click();
    await p.locator('#joinPair').selectOption('2');
    await p.locator('#joinGo').click();
    await p.waitForURL('**/#/lesson/join-2');
    await p.waitForFunction(() => document.querySelector('#lsTitle').textContent.includes('Join lines 2–3'));
    assert.match(await p.locator('#lsTitle').innerText(), /Join lines 2–3/);
    const times = await p.evaluate(async () => {
      const { notesForSection } = await import('/js/lesson-plan.js');
      const notes = window.__coach.pass().notes;
      return { actual: notesForSection(notes,'join-2').map(n => [n.line,n.t]),
        expected: notes.filter(n => n.line === 2 || n.line === 3).map(n => [n.line,n.t]) };
    });
    assert.deepEqual(times.actual, times.expected);
    assert.deepEqual([...new Set(times.actual.map(([line])=>line))], [2,3]);
    if (process.env.OUD_SHOTS) await p.screenshot({path: process.env.OUD_SHOTS + '/join.png'});
    await p.waitForFunction(() => navigator.serviceWorker.controller);
    await p.evaluate(() => localStorage.setItem('oudcoach.offlineTest','keep'));
    await ctx.setOffline(true);
    await p.reload({waitUntil:'domcontentloaded'});
    await p.waitForFunction(() => navigator.serviceWorker.controller && window.__coach);
    assert.equal(await p.evaluate(() => localStorage.getItem('oudcoach.offlineTest')), 'keep');
    const media = await p.evaluate(async () => {
      const read = async (url, header) => {
        const response = await fetch(url,{headers:{Range:header}});
        return [response.status, response.headers.get('Content-Range'), (await response.arrayBuffer()).byteLength];
      };
      return [
        await read('media/hob-eih-my-oud.m4a','bytes=0-19'),
        await read('media/hob-eih-player-4.m4a','bytes=-5'),
        await read('media/ahib-al-lail-my-oud.m4a','bytes=999999-'),
      ];
    });
    assert.equal(media[0][0], 206); assert.equal(media[0][2], 20);
    assert.equal(media[1][0], 206); assert.equal(media[1][2], 5);
    assert.equal(media[2][0], 416);
    await p.locator('#mainBtn').click();
    await p.waitForFunction(() => document.querySelector('#realVideo').currentTime > 1.3);
    await p.locator('#steps button[data-step="slow"]').click();
    await p.locator('#mainBtn').click();
    await p.waitForFunction(() => window.__coach.practice.active);
    assert.deepEqual(errors, []);
    console.log('PASS: guided novice flow, song choice, automatic handoff, retained progress, line timing, offline seek and mic.');
  } finally { await b.close(); }
})().catch(e => { console.error(e);process.exitCode=1; });
