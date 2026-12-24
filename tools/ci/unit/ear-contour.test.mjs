import test from 'node:test';
import assert from 'node:assert/strict';
import { movement } from '../../../js/ear-contour.js';
import { setRefHz, refHz, midiToHz, hzToMidi } from '../../../js/audio.js';
test('Reference pitch changes both synthesis and the listener', () => {
  try {
    for (const hz of [380,390,391,392,415,440,460]) {
      setRefHz(hz);
      assert.equal(refHz(), hz);
      assert.equal(midiToHz(69), hz);
      assert.equal(hzToMidi(hz), 69);
      for (const m of [36,41,50,51.3,58,62]) assert.ok(Math.abs(hzToMidi(midiToHz(m))-m)<1e-6);
    }
  } finally {setRefHz(440);}
});
test('Show direction and scale distance separately', () => {
  const s = { maqam:'Bayati on Re' };
  assert.equal(movement(50,51.3,s).distance,'1 step');
  assert.equal(movement(55,50,s).distance,'3 steps');
  assert.equal(movement(53,53,s).name,'Same');
  assert.equal(movement(50,50.5,s).distance,'¼ tone');
  assert.equal(movement(58,60,s).name,'Up');
  assert.equal(movement(60,57,s).name,'Down');
  assert.equal(movement(60,57,s).distance,'2 steps');
  assert.equal(movement(60,57,{ ...s, maqamSure:false }).distance,'1.5 tones');
});

test('Graph follows the lesson right to left and preserves pitch intervals', async () => {
  const { contourPoints, contourSVG } = await import('../../../js/by-ear-core.js');
  const m = [50, 51.5, 51.5, 50.5, 53];
  const p = contourPoints(m, 300, 56, 8, true);
  assert.ok(p.slice(1).every((pt, i) => pt.x < p[i].x));
  assert.equal(p[1].y, p[2].y);
  assert.equal(p[0].y - p[1].y, 15);
  assert.equal(p[3].y - p[2].y, 10);
  const svg = contourSVG(m);
  assert.equal(svg.match(/<circle/g).length, m.length);
  assert.equal(svg.match(/<path/g).length, 1);
});
