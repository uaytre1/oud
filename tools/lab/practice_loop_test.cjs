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
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (when, offset, duration) {
        if (duration && this.buffer?.duration > 16) {
          testSpoken.push({ offset, duration, state: this.context.state });
        }
        return start.call(this, when, offset, duration);
      };
    });
    await page.goto('http://localhost:' + (process.argv[2] || '8765') + '/#/lesson/1/slow');
    await page.click('#mainBtn');
    await page.waitForFunction(() => __coach.practice.active);
    await page.waitForFunction(() => testSpoken.length);
    const first = await page.evaluate(async () => {
      const { noteCue } = await import('./js/note-cues.js');
      return [testSpoken[0], noteCue(__coach.practice.list[0].name)];
    });
    assert.deepEqual([first[0].offset, first[0].duration], first[1]);
    assert.equal(first[0].state, 'running', 'The first cue is played through the running audio context.');
    await page.evaluate(() => { window.firstTrack = __coach.listener.stream.getAudioTracks()[0]; });
    const repeats = await page.evaluate(() => {
      const practice = __coach.practice;
      const group = practice.list.findIndex(g => g.count > 1 && g.notes.some((n, k) => k && n.t - g.notes[k - 1].t >= 0.15));
      practice.wi = group;
      practice.left = 2;
      const midi = practice.list[group].midi;
      practice.waitNote({ t: 3, midi, rise: 20, lvl: 8 });
      practice.waitNote({ t: 3.28, midi, rise: 7, lvl: 0.1 });
      practice.waitNote({ t: 3.34, midi, rise: 3, lvl: 0.6, weak: true });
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
    // LOOP_GUIDE (since 2026-12-06): a clean Slowly take moves on to In time by itself after a 2 s countdown (a take with
    // mistakes restarts Slowly at once); either way the next take must start on the same mic track (2026-12-11 update:
    // this line waited 1 s for Slowly to restart and timed out on every build since LOOP_GUIDE)
    await page.waitForFunction(() => __coach.practice.active && (__coach.practice.mode === 'along' || __coach.practice.wi === 0) && !document.querySelector('#againIn'), null, { timeout: 4000 });
    const restart = await page.evaluate(() => ({
      sameTrack: firstTrack === __coach.listener.stream.getAudioTracks()[0],
      calls: testMicCalls, countdown: !!document.querySelector('#againIn'),
    }));
    assert.equal(restart.sameTrack, true);
    assert.equal(restart.calls, 1);
    assert.equal(restart.countdown, false);
    await page.evaluate(() => firstTrack.dispatchEvent(new Event('ended')));
    await page.waitForFunction(() => __coach.practice.active && testMicCalls === 2 &&
      document.querySelector('#msg').textContent.includes('Microphone reconnected'));
    assert.equal(await page.evaluate(() => __coach.listener.stream.getAudioTracks()[0] === firstTrack), false);
    await page.evaluate(() => __coach.listener.stream.getAudioTracks()[0].dispatchEvent(new Event('ended')));
    await page.waitForFunction(() => !__coach.practice.active && document.querySelector('#msg').textContent.includes('Tap Start'));
    await page.click('#mainBtn');
    await page.waitForFunction(() => __coach.practice.active);
    assert.equal(await page.evaluate(() => testMicCalls), 3, 'A second interruption offers manual reconnect.');
    await page.click('#mainBtn');
    assert.equal(await page.evaluate(() => __coach.listener.running), false, 'Stop releases the microphone.');
    await page.goto('http://localhost:' + (process.argv[2] || '8765') + '/#/lesson/1/time');
    await page.click('#mainBtn');
    await page.waitForFunction(() => __coach.practice.active);
    assert.ok(await page.evaluate(() => __coach.practice.alongStart - __coach.listener.now() > 1),
      'The first timed round has a count-in.');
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
    assert.ok(await page.evaluate(() => __coach.practice.alongStart - __coach.listener.now() < 0.25),
      'The next loop has no three-beat count-in.');
    assert.equal(await page.evaluate(() => testMicCalls), timed.calls);
    assert.ok(await page.evaluate(() => !document.querySelector('#againIn')));
    const display = await page.evaluate(() => {
      const frame = (t, midi) => __coach.listener.onFrame({ t, f0: 440 * 2 ** ((midi - 69) / 12), conf: .99, db: -20 });
      const label = () => document.querySelector('#hear').textContent;
      for (let i = 0; i <= 14; i++) frame(10 + i * .03, i % 2 ? 60 : 55);
      const unstable = label();
      for (let i = 0; i <= 9; i++) frame(11 + i * .03, 55);
      const held = label();
      for (let i = 0; i <= 14; i++) frame(12 + i * .03, i % 2 ? 60 : 55);
      const stillHeld = label();
      for (let i = 0; i <= 9; i++) frame(13 + i * .03, 60);
      return [unstable, held, stillHeld, label()];
    });
    assert.deepEqual(display, ['—', 'صول', 'صول', 'دو']);
    await page.click('#mainBtn');
    await page.goto('http://localhost:' + (process.argv[2] || '8765') + '/#/songs');
    await page.locator('.song-card').filter({ hasText: 'Ahib Al-Lail' }).click();
    await page.locator('#svTitle').waitFor();
    // LINE_SPLIT (2026-12-06): the old line 4 (9 groups) is now two lines; the decoration at 8.233 s is in the first
    // of the lines from 4 on whose Slowly list holds the melody note at 8.399 s
    for (const l of [4, 5, 6, 7]) {
      await page.goto('http://localhost:' + (process.argv[2] || '8765') + `/#/lesson/${l}/slow`);
      await page.locator('#mainBtn').click();
      await page.waitForFunction(() => __coach.practice.active);
      if (await page.evaluate(() => __coach.practice.list.some((group) => group.t === 8.399))) break;
      await page.click('#mainBtn');
    }
    const decoration = await page.evaluate(() => {
      const p = __coach.practice;
      const target = p.list.findIndex(group => group.t === 8.399);
      p.wi = target; p.left = 1;
      p.waitNote({ t: 10.233, midi: 58, rise: 20, lvl: 12 });
      const afterDecoration = [p.wi, p.errors];
      p.waitNote({ t: 10.399, midi: p.list[target].midi, rise: 20, lvl: 12 });
      return { target, afterDecoration, afterMelody: p.wi };
    });
    assert.deepEqual(decoration.afterDecoration, [decoration.target, 0]);
    assert.equal(decoration.afterMelody, decoration.target + 1);
    await page.click('#mainBtn');
    assert.deepEqual(errors, []);
    console.log('PASS: spoken cue, stable note display, optional decoration, ringing guard, same-track loops, automatic and manual reconnect.');

  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
