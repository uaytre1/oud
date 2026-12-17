import test from 'node:test';
import assert from 'node:assert/strict';
import { readTuning } from '../../../js/upload-analyze.js';
import { NOTES } from '../../../js/notes.js';

// A made pitch track: each note held 0.3 s. cents = how far every pressed note sits from its place (open strings stay put).
function heard(keys, offset, cents = {}) {
  const ts = [], track = { t: [], m: [], c: [] }, pm = { f0: [], voiced: [], vprob: [] };
  keys.forEach((k, i) => {
    ts.push(i * 0.3);
    const m = NOTES[k].midi + offset + (cents[k] || 0) / 100;
    for (let j = 0; j < 25; j++) {
      track.t.push(i * 0.3 + j * 0.0116); track.m.push(m); track.c.push(0.9);
      pm.f0.push(440 * 2 ** ((m - 69) / 12)); pm.voiced.push(true); pm.vprob.push(0.9);
    }
  });
  return [ts, track, pm];
}
const phrase = ['si', 'reH', 'si', 'do', 'la', 'si', 'sol', 'si', 'si', 'la', 'la'];

test('a learner a little flat: the key holds and five notes never give a sure maqam', () => {
  for (const q of [10, 20, 30, 35, 45, 50]) {
    const r = readTuning(...heard([...phrase, ...phrase, ...phrase], -1.02, { la: -q, reH: -1.2 * q, si: -q / 2 }), NOTES);
    // from about 40 cents flat these notes really are the intervals of another maqam: the sound cannot tell, so only "unsure" is asked
    if (q <= 35) assert.ok(Math.abs(r.off + 1.02) < 0.45, `${q} cents: offset ${r.off}`);
    assert.equal(r.few, true, `${q} cents`);
  }
});
test('a whole scale really tuned two half steps down stays there', () => {
  const scale = ['re', 'miQ', 'fa', 'sol', 'la', 'si', 'do', 'reH'];
  const r = readTuning(...heard([...scale, ...scale.slice().reverse(), ...scale, ...scale.slice().reverse()], -2), NOTES);
  assert.ok(Math.abs(r.off + 2) < 0.2, `offset ${r.off}`);
  assert.equal(r.nearKey, false); assert.equal(r.few, false);
});
