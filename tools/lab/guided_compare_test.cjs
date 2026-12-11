const assert = require('node:assert/strict');
const { chromium } = require(process.env.PWMOD || 'playwright');
const base = 'http://localhost:' + (process.argv[2] || '8801') + '/#/';
const shot = process.env.OUD_SHOTS;
const viewport = process.env.OUD_IPAD ? {width: 1180, height: 820} : {width: 402, height: 874};
(async () => {
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({viewport, isMobile: true, hasTouch: true});
    const page = await context.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await context.addInitScript(() => {
      window.micRequests = 0;
      navigator.mediaDevices.getUserMedia = async () => { window.micRequests++; throw Error('unexpected mic'); };
      const connect = AudioNode.prototype.connect;
      window.sampleMeters = [];
      AudioNode.prototype.connect = function(destination, ...args) {
        if (destination === this.context.destination) {
          const meter = this.context.createAnalyser();
          connect.call(this, meter);
          window.sampleMeters.push(meter);
        }
        return connect.call(this, destination, ...args);
      };
    });
    const snap = async name => {
      if (shot) { await page.evaluate(() => document.fonts.ready); await page.screenshot({path: shot + '/' + name + '.png'}); }
    };
    const answer = async value => {
      await page.locator('#welcomeChoices [data-answer="' + value + '"]').click();
      await page.locator('#welcomeNext').click();
    };
    await page.goto(base);
    await page.locator('#welcomeTitle').getByText('Do you have an oud with you?').waitFor();
    assert.equal(await page.locator('#intro').isVisible(), false);
    await snap('01-welcome');
    await answer('no');
    await page.locator('#welcomeBack').click();
    assert.equal(await page.locator('[data-answer=no]').getAttribute('aria-pressed'), 'true');
    await page.locator('#welcomeNext').click();
    await answer('little');
    await snap('02-learning-style');
    await answer('ear');
    await page.waitForURL('**/#/songs');
    await page.locator('#exploreCard').waitFor();
    assert.ok(await page.locator('#tabbar [data-tab=practice]').isVisible());
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('oudcoach.guidedLesson'))), null);
    await snap('03-explore');
    await page.locator('#exploreListen').click();
    assert.equal(new URL(page.url()).hash, '#/songs');
    await page.waitForFunction(() => window.sampleMeters.some(meter => {
      const waveform = new Float32Array(meter.fftSize);
      meter.getFloatTimeDomainData(waveform);
      return waveform.some(sample => Math.abs(sample) > .001);
    }));
    await page.getByRole('button', {name: 'Stop sample'}).click();
    assert.equal(await page.evaluate(() => window.micRequests), 0);
    assert.equal(await page.evaluate(() => localStorage.getItem('oudcoach.path.stage')), '1');
    await page.goto(base + 'upload');
    await page.getByText('Try a sound comparison').click();
    await page.getByRole('button', {name: 'Play generated oud'}).click();
    await page.waitForFunction(() => document.querySelector('#cmpGenerated').currentTime > .25);
    await snap('07-sample-comparison');
    assert.equal(new URL(page.url()).hash, '#/upload');
    // The player with an instrument starts their guided lesson straight from setup.
    await page.evaluate(() => { localStorage.removeItem('oudcoach.introSeen'); localStorage.removeItem('oudcoach.prog'); });
    await page.goto(base); await answer('yes'); await answer('6'); await answer('new'); await answer('notes');   /* WELCOME_STRINGS */
    await page.waitForURL('**/#/lesson/1/slow');
    await page.locator('#mainBtn').waitFor();
    await snap('04-playing');
    assert.match(await page.locator('#bigWhere').innerText(), /String/);
    assert.equal(await page.evaluate(() => window.micRequests), 0);
    await page.locator('#lesson [data-back]').click();
    await page.waitForURL('**/#/daily');
    await page.locator('#dailyView').waitFor();
    assert.match(await page.locator('#dailyStart').innerText(), /Continue/);
    // Save a synthetic recording with a 0.7 s lead and a matching chart.
    await page.evaluate(async () => {
      const { mediaStore } = await import('/js/media.js');
      const { mySongs, makeSong } = await import('/js/my-songs.js');
      const id = 'my-compare-test', r = { notes: [[.08,'sol',1,'g'],[.3,'do',1],[1.67,'sol',1,'g'],[2.05,'re',2],[3.4,'do',3]],
        start: .7, end: 4, maqamFamily: 'Bayati', tonic: 're', offset: 0, maqam: 'Bayati' };
      const song = makeSong(r, {id, name: 'Comparison test', duration: 6});
      const rate = 8000, frames = rate * 6, wav = new Uint8Array(44 + frames * 2);
      const dv = new DataView(wav.buffer);
      const bytes = (pos, label) => wav.set([...label].map(c => c.charCodeAt()), pos);
      bytes(0,'RIFF'); bytes(8,'WAVE'); bytes(12,'fmt '); bytes(36,'data');
      for (const [n,v] of [[4,wav.length-8],[16,16],[24,rate],[28,rate*2],[40,frames*2]]) dv.setUint32(n,v,true);
      for (const [n,v] of [[20,1],[22,1],[32,2],[34,16]]) dv.setUint16(n,v,true);
      for (let i=rate;i<frames;i++) dv.setInt16(44+i*2, Math.sin(i/rate*440*Math.PI*2)*4000, true);
      await mySongs.save({id, song, at: Date.now()});
      await mediaStore.put(id + ':upload', new Blob([wav],{type:'audio/wav'}), 'Comparison test.wav');
      localStorage.setItem('oudcoach.song', JSON.stringify(id));
      localStorage.setItem('oudcoach.prog', JSON.stringify({
        [id + '/p1/1']: {time:{pass:true}},
        [id + '/p1/2']: {time:{pass:true}}
      }));
    });
    await page.goto(base + 'song'); await page.reload();
    await page.getByText('Next · connect what you learned').waitFor();
    assert.match(await page.locator('#svNextT').innerText(), /Join lines 1/);
    await snap('05-join');
    await page.locator('#songCompareSlot #comparePanel').waitFor();
    await page.getByText('The recording you uploaded.').waitFor();
    const seek = value => page.locator('#cmpSeek').evaluate((el, v) => { el.value = v; el.dispatchEvent(new Event('input')); }, value);
    const time = id => page.locator(id).evaluate(el => el.currentTime);
    await seek(1.5); assert.ok(Math.abs(await time('#cmpOriginal') - 2.2) < .06);
    assert.equal(await page.locator('#cmpSeek').getAttribute('aria-valuetext'), '0:01.5');
    await page.locator('[data-source=oud]').click();
    await page.getByText('Uncertain pitches are skipped in this preview.').waitFor();
    await page.waitForFunction(() => document.querySelector('#cmpGenerated').readyState >= 2);
    assert.ok(Math.abs(await time('#cmpGenerated') - 1.5) < .25);
    assert.equal(new URL(page.url()).hash, '#/song');
    const attack = await page.locator('#cmpGenerated').evaluate(async el => {
      const wav = new DataView(await (await fetch(el.src)).arrayBuffer());
      for (let offset = 44; offset < wav.byteLength; offset += 2) {
        if (Math.abs(wav.getInt16(offset, true)) > 100) return (offset - 44) / 2 / wav.getUint32(24, true);
      }
      return -1;
    });
    assert.ok(Math.abs(attack - .3) < .05, 'The uncertain first pick at 0.08 should be silent and the confirmed pick should stay at 0.30');
    await page.waitForFunction(() => document.querySelector('#cmpGenerated').currentTime > 1.65);
    await page.locator('[data-source=original]').click();
    await page.waitForFunction(() => !document.querySelector('#cmpOriginal').paused);
    assert.ok(await time('#cmpOriginal') >= 2.35);
    await page.locator('[data-source=original]').click();
    await page.locator('#cmpReview summary').click();
    await page.getByRole('button', {name: 'Play from 0:01.7'}).click();
    await page.waitForFunction(() => !document.querySelector('#cmpOriginal').paused);
    assert.ok(Math.abs(await time('#cmpOriginal') - 2.29) < .18, 'The cue should play the actual pick, with only a short pre-roll');
    await snap('06-compare');
    await page.goto(base + 'songs');
    await page.locator('#songsView').waitFor();
    assert.equal(await page.locator('#cmpOriginal').getAttribute('src'), null);
    await page.waitForFunction(() => navigator.serviceWorker.controller);
    await context.setOffline(true);
    await page.goto(base + 'song');
    await page.reload();
    await page.locator('#songCompareSlot #comparePanel').waitFor();
    await page.getByText('The recording you uploaded.').waitFor();
    await page.locator('[data-source=oud]').click();
    await page.getByText('Uncertain pitches are skipped in this preview.').waitFor();
    await page.waitForFunction(() => document.querySelector('#cmpGenerated').currentTime > .4);
    assert.deepEqual(errors, []);
    console.log(`PASS ${viewport.width}×${viewport.height}: setup, no-mic demo, direct warm-up, line joins, matched playback and offline comparison.`);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
