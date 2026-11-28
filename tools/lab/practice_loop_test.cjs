// Browser regression for iPad practice lifecycle, speech activation, and ringing without a new attack.
// Usage: PWMOD=/path/to/playwright node tools/lab/practice_loop_test.cjs [port]
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PWMOD || 'playwright');

async function main() {
  const browser = await chromium.launch({
    args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
  });
  try {
    const context = await browser.newContext({ viewport: { width: 820, height: 1180 }, permissions: ['microphone'] });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
      for (const [key, value] of Object.entries({
        song: 'hob-eih', 'ver.hob-eih': 'main', introSeen: true, 'mig.main': 1,
        'loop.hob-eih': true, sayNotes: true,
      })) localStorage.setItem('oudcoach.' + key, JSON.stringify(value));
      window.testMicCalls = 0;
      window.testSpoken = [];
      const open = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      navigator.mediaDevices.getUserMedia = constraints => {
        testMicCalls++;
        return open(constraints);
      };
      speechSynthesis.getVoices = () => [];
      speechSynthesis.speak = utterance => {
        testSpoken.push({ text: utterance.text, micCalls: testMicCalls });
        setTimeout(() => { utterance.onstart?.(); utterance.onend?.(); }, 25);
      };
      speechSynthesis.cancel = () => {};
    });
    await page.goto('http://localhost:' + (process.argv[2] || '8765') + '/#/lesson/1/slow');
    await page.click('#mainBtn');
    await page.waitForFunction(() => __coach.practice.active);
    const first = await page.evaluate(() => testSpoken[0]);
    assert.ok(first.text.trim());
    assert.equal(first.micCalls, 0, 'The first audible utterance must precede requesting microphone access.');
    await page.evaluate(() => { window.firstTrack = __coach.listener.stream.getAudioTracks()[0]; });
    const repeats = await page.evaluate(() => {
      const practice = __coach.practice;
      const group = practice.list.findIndex(g => g.count > 1 && g.notes.some((n, k) => k && n.t - g.notes[k - 1].t >= 0.15));
      practice.wi = group;
      practice.left = 2;
      const midi = practice.list[group].midi;
      practice.waitNote({ t: 3, midi, rise: 20, lvl: 8 });
      practice.waitNote({ t: 3.28, midi, rise: 7, lvl: 0.1 });
      const afterRing = practice.wi;
      practice.waitNote({ t: 3.42, midi, rise: 7, lvl: 2.3 });
      return { group, afterRing, afterPick: practice.wi };
    });
    assert.equal(repeats.afterRing, repeats.group, 'A weak swelling tail must not advance.');
    assert.equal(repeats.afterPick, repeats.group + 1, 'An actual soft repeat must still advance.');
    await page.evaluate(() => {
      const practice = __coach.practice;
      practice.wi = practice.list.length - 1;
      practice.left = 1;
      practice.waitNote({ t: 6, midi: practice.list.at(-1).midi, rise: 20, lvl: 10 });
    });
    await page.waitForFunction(() => __coach.practice.active && __coach.practice.wi === 0, null, { timeout: 1000 });
    const restart = await page.evaluate(() => ({
      sameTrack: firstTrack === __coach.listener.stream.getAudioTracks()[0],
      calls: testMicCalls, countdown: !!document.querySelector('#againIn'), cues: testSpoken.length,
    }));
    assert.equal(restart.sameTrack, true);
    assert.equal(restart.calls, 1);
    assert.equal(restart.countdown, false);
    assert.ok(restart.cues >= 3);
    await page.evaluate(() => firstTrack.dispatchEvent(new Event('ended')));
    await page.waitForFunction(() => document.querySelector('#msg').textContent.includes('Tap Start'));
    await page.click('#mainBtn');
    await page.waitForFunction(() => __coach.practice.active);
    assert.equal(await page.evaluate(() => testMicCalls), 2, 'User can reconnect after an actual track error.');
    await page.click('#mainBtn');
    assert.equal(await page.evaluate(() => __coach.listener.running), false, 'Stop releases the microphone.');
    await page.goto('http://localhost:' + (process.argv[2] || '8765') + '/#/lesson/1/time');
    await page.click('#mainBtn');
    await page.waitForFunction(() => __coach.practice.active);
    const timed = await page.evaluate(async () => {
      const { practice, listener, pass } = __coach;
      const track = listener.stream.getAudioTracks()[0];
      const speed = practice.alongSpeed;
      practice.played = pass().notes.filter(n => n.line === 1)
        .map(n => ({ t: practice.alongStart + (n.t - practice.base) / speed, midi: n.midi, conf: 1 }));
      await practice.stop();
      return { sameTrack: listener.stream?.getAudioTracks()[0] === track, speed, calls: testMicCalls };
    });
    await page.waitForFunction(() => __coach.practice.active);
    assert.equal(timed.sameTrack, true, 'In time also keeps the track between loops.');
    assert.equal(await page.evaluate(() => testMicCalls), timed.calls);
    assert.ok(await page.evaluate(() => !document.querySelector('#againIn')));
    await page.click('#mainBtn');
    assert.deepEqual(errors, []);
    console.log('PASS: speech on Start, ringing and real repeat, instant Slowly and In time loops, one track, reconnect, and Stop.');
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
