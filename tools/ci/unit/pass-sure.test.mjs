// PASS_SURE (2026-12-25): a fast note is passed over only when the pick clearly is the note after it (js/analyze.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { passFits, pitchMatch, setScale, PASS_SURE } from '../../../js/analyze.js';
test('سي♮ for the quick ري is not the سي♭ after it', () => { setScale([58, 60, 62].map((midi) => ({ midi }))); try { assert.equal(PASS_SURE, true); assert.equal(pitchMatch(58.99, { midi: 58 }), 'ok'); assert.equal(passFits(58.99, { midi: 58 }), false); } finally { setScale([]); } });
test('the next note itself, a little off, or an octave lower on the microphone, still passes', () => { for (const m of [58, 58.4, 57.5, 46]) assert.equal(passFits(m, { midi: 58 }), true); assert.equal(passFits(62, { midi: 58 }), false); });
test('AGAIN_SURE: سي♮ is not the سي♭ before it plucked again', async () => { const { againFits, AGAIN_SURE } = await import('../../../js/analyze.js'); setScale([58, 60, 62].map((midi) => ({ midi }))); try { assert.equal(AGAIN_SURE, true); assert.equal(againFits(58.99, { midi: 58 }), false); assert.equal(againFits(58.3, { midi: 58 }), true); assert.equal(againFits(46, { midi: 58 }), true); assert.equal(againFits(57.2, { midi: 58 }, 57.25), true); assert.equal(againFits(58.99, { midi: 58 }, 58.02), false); } finally { setScale([]); } });
