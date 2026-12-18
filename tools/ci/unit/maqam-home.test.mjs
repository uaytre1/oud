import test from 'node:test';
import assert from 'node:assert/strict';
import { MAQAM_HOME, readMaqam } from '../../../js/maqam-home.js';

// a made tune: phrases of 0.25 s notes, each ending held 0.8 s
const tune = (phrases) => { const out = []; let t = 0; for (const p of phrases) { p.forEach((m, i) => { out.push({ t, midi: m }); t += i === p.length - 1 ? 0.8 : 0.25; }); } return out; };
test('off in the app', () => assert.equal(MAQAM_HOME.ON, false));
test('a Bayati tune that rests on ري is Bayati on re, a whole piece', () => {
  const m = readMaqam(tune([[50, 51.5, 53, 55, 53, 51.5, 50], [55, 57, 55, 53, 51.5, 53], [53, 51.5, 50]]));
  assert.equal(m.label, 'Bayati on re'); assert.equal(m.sure, 'whole');
});
test('one phrase that comes to rest only once: only a part, never a full name', () => {
  const m = readMaqam(tune([[55, 57, 58, 60, 58, 57, 55]]));
  assert.equal(m.sure, 'part'); assert.match(m.label, /^part: Nahawand group on sol/);
});
