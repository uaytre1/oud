// HOME_SOUND (js/upload-analyze.js homeFromSound): the home note heard in the sound, after the tuning offset.
import test from 'node:test';
import assert from 'node:assert/strict';
import { homeFromSound, HOME_SOUND } from '../../../js/upload-analyze.js';

const track = (segs) => {   // segs: [[seconds, midi]] played one after another, 10 ms frames
  const t = [], m = [], c = []; let at = 0;
  for (const [d, x] of segs) { for (let k = 0; k < Math.round(d / 0.01); k++) { t.push(at + k * 0.01); m.push(x); c.push(0.4); } at += d; }
  return { t: Float64Array.from(t), m, c };
};
const picks = (segs) => { const o = []; let at = 0; for (const [d] of segs) { o.push(at); at += d; } return o; };

test('the switch is off', () => assert.equal(HOME_SOUND.ON, false));

test('the note held longest and rested on is home, read after the tuning offset', () => {
  // la (57) held and rested on, si-flat and do passing; the oud sounds 1.26 above the names
  const segs = [[0.2, 59.26], [0.2, 61.26], [0.9, 58.26], [0.2, 59.26], [0.2, 61.26], [0.2, 59.26], [1.0, 58.26], [0.2, 54.26], [0.2, 56.26], [1.2, 58.26]];
  const h = homeFromSound(track(segs), picks(segs), 1.26);
  assert.equal(h.home, 9);
  assert.ok(h.margin >= HOME_SOUND.MARGIN);
});

test('too few picks give no home', () => {
  const segs = [[0.5, 57], [0.5, 60]];
  assert.equal(homeFromSound(track(segs), picks(segs), 0), null);
});
