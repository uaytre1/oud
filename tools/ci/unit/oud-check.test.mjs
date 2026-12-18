// OUD_CHECK.TWO (2026-12-18): an oud whose pyin follows a voice or a drum is not refused when the two harmonic readers
// agree on oud-range notes; noise and pure tones stay refused; with the switch off nothing changes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { oudCheck, OUD_CHECK } from '../../../js/upload-analyze.js';

const votes = (spec) => spec.flatMap(([count, v]) => Array.from({ length: count }, () => ({ ...v })));
// the drum clip's shape: pyin low (the voice), template and sieve agree on high oud notes at 36 of 100 picks
const drumClip = { votes: votes([[36, { template: 67, sieve: 67, pyin: 50 }], [14, { template: 62, sieve: 38, pyin: 46 }], [50, { template: 58, sieve: 60 }]]) };
// noise: the readers scatter; pure tones: the sieve names something else
const noise = { votes: votes([[7, { template: 60, sieve: 60 }], [93, { template: 50, sieve: 62 }]]) };
const tones = { votes: votes([[10, { template: 57, sieve: 57, pyin: 52 }], [90, { template: 57, sieve: 45, pyin: 45 }]]) };
const drumStem = { votes: votes([[30, { template: 36, sieve: 36, pyin: 50 }], [70, { template: 40, sieve: 50, pyin: 46 }]]) };

test('on in the app (build 913)', () => assert.equal(OUD_CHECK.TWO, true));
test('off: as before', () => {
  const was = OUD_CHECK.TWO;
  OUD_CHECK.TWO = false;
  try {
    assert.equal(oudCheck(drumClip).notOud, true);
    assert.equal('two' in oudCheck(drumClip), false);
  } finally { OUD_CHECK.TWO = was; }
});
test('on: the drum clip is oud, noise / tones / a drum alone are not', () => {
  const was = OUD_CHECK.TWO;
  OUD_CHECK.TWO = true;
  try {
    assert.equal(oudCheck(drumClip).notOud, false);
    assert.equal(oudCheck(drumClip).two, 0.36);
    assert.equal(oudCheck(noise).notOud, true);
    assert.equal(oudCheck(tones).notOud, true);
    assert.equal(oudCheck(drumStem).notOud, true);   // agreements under the low la are a dum, not oud
  } finally { OUD_CHECK.TWO = was; }
});
