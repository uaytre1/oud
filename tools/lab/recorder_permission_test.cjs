const assert = require('node:assert/strict');
const { chromium } = require(process.env.PWMOD || 'playwright');
const port = process.argv[2] || '8765';
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.addInitScript(() => {
      localStorage.setItem('oudcoach.introSeen', 'true');
      window.requests = 0;
      navigator.mediaDevices.getUserMedia = async () => {
        window.requests++;
        const ctx = new AudioContext();
        window.testDestination = ctx.createMediaStreamDestination();
        const stream = window.testDestination.stream;
        window.requestTrack = stream.getAudioTracks()[0];
        await new Promise(resolve => { window.allowMic = resolve; });
        return stream;
      };
    });
    await page.goto('http://localhost:' + port + '/#/record-oud');
    await page.locator('#roTuneStart').click();
    await page.waitForFunction(() => !!window.allowMic);
    await page.locator('#roTuneStart').click();
    await page.locator('#recordOudView [data-back]').click();
    await page.locator('#home').waitFor();
    await page.evaluate(() => window.allowMic());
    await page.waitForFunction(() => window.requestTrack.readyState === 'ended', null, {timeout: 3000});
    assert.equal(await page.evaluate(() => window.requests), 1);
    await page.goto('http://localhost:' + port + '/#/record-oud');
    await page.evaluate(() => { navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('Denied', 'NotAllowedError'); }; });
    await page.locator('#roTuneStart').click();
    await page.waitForFunction(() => /allow microphone/i.test(document.querySelector('#roTuneHint').textContent));
    console.log('PASS: one permission request, late microphone stopped on Home, visible denial and retry guidance.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

