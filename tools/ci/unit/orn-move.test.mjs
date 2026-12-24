// KEY_WITNESS.ORN_MIDI: when the key witness moves the names, an ornament's neighbour note (note[4].midi) moves with them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { KEY_WITNESS, keyWitnessLast } from '../../../js/key-witness.js';
import { NOTES } from '../../../js/notes.js';
import { PREF, FAMILIES, USUAL_TONICS, FAM_LABEL } from '../../../js/upload-analyze.js';
import { ornamentNotes } from '../../../js/plucks.js';

const keyAt = (m) => PREF.find((k) => NOTES[k] && Math.abs(NOTES[k].midi - m) <= 0.21);
const OPEN = new Set([50, 55, 60]), NAMES = [46, 48, 50, 51.5, 53, 55, 57, 58, 60, 62, 63];
// Bayati on re written 5 half steps too high; every open string is steady (0 cents), every pressed one is not (15 cents)
function reading() {
  const notes = [], sc = new Map(); let t = 0;
  for (let r = 0; r < 4; r++) for (const m of NAMES) { notes.push([+(t).toFixed(3), keyAt(m + 5), 1]); sc.set(NOTES[keyAt(m + 5)].midi, [4, OPEN.has(m) ? 0.5 : 15]); t += 0.3; }
  const at = notes.find((n) => n[1] === keyAt(58)); at[3] = ''; at[4] = { kind: 'grace', midi: 60, len: 0.06, way: 'own' };   // sounds 53 with its neighbour 55, two above
  return { sc, at, res: { notes, start: 0, offset: -5, shift: 0, maqam: 'x', tremolo: [], ornAt: [[at[0], at[1], 'grace', 'own', 60]] } };
}
const H = { win: { fam: 'Bayati', tonic: 7 }, shift: 0, PREF, FAMILIES, USUAL_TONICS, FAM_LABEL };
const move = (on) => { const was = KEY_WITNESS.ORN_MIDI; KEY_WITNESS.ORN_MIDI = on; try { const x = reading(); const kw = keyWitnessLast(x.res, null, 22050, NOTES, H, { c: x.sc }); assert.equal(kw.move, 5, kw.why); return x; } finally { KEY_WITNESS.ORN_MIDI = was; } };
const heard = (x) => ornamentNotes([{ t: 0, dur: 0.5, midi: NOTES[x.at[1]].midi, orn: x.at[4] }]).map((n) => n.midi);

test('off: as before, the note moves and its ornament stays in the old key', () => { const x = move(false); assert.equal(NOTES[x.at[1]].midi, 53); assert.equal(x.at[4].midi, 60); assert.ok(heard(x).includes(60)); });
test('on: the ornament moves with its note, in the list for the log too', () => { const x = move(true); assert.equal(NOTES[x.at[1]].midi, 53); assert.equal(x.at[4].midi, 55); assert.equal(x.res.ornAt[0][4], 55); assert.deepEqual([...new Set(heard(x))].sort(), [53, 55]); });
