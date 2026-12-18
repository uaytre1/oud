// KEY_LAST in the lab (js/key-witness.js keyWitnessLast): the key witness judged on a reading's FINAL notes, exactly as the
// reader's last hook runs it, from cached readings and the decoded sound only (no reading is made: cheap).
// usage: node tools/lab/exam/key_last.mjs <list.json> <scatter cache dir> [--sound raw|hp] [--pitch slow|fast] [--rule '{..}'] [--json out]
// list.json: [{id, audio, reading (a cached reading .json), true_x | true_rule}]: true_x is the move the reading's names need
// (+5: written 5 half steps too high); true_rule "standard": the oud plays at standard pitch (the right move makes
// offset + x round to 0); null: unknown. A reading already moved by the first-names hook (keyWitness.move, no form) is
// judged against the move left to make.
// --sound hp: the scatter on the sound high-passed at 110 Hz (the reader's yPy when it hears a drum).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { KEY_WITNESS, keyWitnessLast, lastEvidence, scatterOf, scatterFast } from '../../../js/key-witness.js';
import { NOTES } from '../../../js/notes.js';
import { PREF, FAMILIES, USUAL_TONICS, FAM_LABEL } from '../../../js/upload-analyze.js';
import { highPass4 } from '../../../js/oud-gate.js';

const SR = 22050, SOL = ['do', 'doS', 're', 'miB', 'mi', 'fa', 'faS', 'sol', 'laB', 'la', 'si', 'siN'];
const decode = (f) => { const b = execFileSync('ffmpeg', ['-v', 'error', '-nostdin', '-i', f, '-vn', '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 30 }); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const sha = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 12);
const [src, cdir, ...rest] = process.argv.slice(2), flag = (n) => { const i = rest.indexOf('--' + n); return i >= 0 ? rest[i + 1] : null; };
const sound = flag('sound') || 'raw', pitch = flag('pitch') || 'slow';
if (flag('rule')) Object.assign(KEY_WITNESS, JSON.parse(flag('rule')));
fs.mkdirSync(cdir, { recursive: true });
const j = JSON.parse(fs.readFileSync(src)), items = Array.isArray(j) ? j : j.items;
const famOf = (label) => (FAMILIES[label] ? label : 'Bayati');
let right = 0, falseMoves = 0, missed = 0, unknown = 0, ms = 0, nNotes = 0; const out = [];
for (const it of items) {
  let r; try { r = JSON.parse(fs.readFileSync(it.reading)); } catch (e) { console.log(`${it.id.slice(0, 34).padEnd(34)} no reading`); continue; }
  const pre = r.keyWitness && !r.keyWitness.form ? r.keyWitness.move || 0 : 0;
  const { notes } = lastEvidence(r, NOTES);
  const cf = path.join(cdir, `${sha(it.reading + '|' + fs.statSync(it.reading).size + (it.audio.endsWith('oud.wav') || it.audio.endsWith('tuned.wav') ? '|' + it.audio : ''))}-${sound}-${pitch}-${KEY_WITNESS.MIN_GAP}.json`);
  let c;
  if (fs.existsSync(cf)) c = new Map(JSON.parse(fs.readFileSync(cf)));
  else {
    let y = decode(it.audio); if (sound === 'hp') y = highPass4(y, SR, 110);
    const t0 = Date.now(); c = (pitch === 'fast' ? scatterFast : scatterOf)(y, SR, notes, r.offset); ms += Date.now() - t0; nNotes += notes.length;
    fs.writeFileSync(cf, JSON.stringify([...c]));
  }
  const [fam, ton] = String(r.maqam || 'Bayati on re').split(' on ');
  const H = { win: { fam: famOf(fam), tonic: Math.max(0, SOL.indexOf(ton)) }, PREF, FAMILIES, USUAL_TONICS, FAM_LABEL };
  const kw = keyWitnessLast(r, null, SR, NOTES, H, { dry: true, c });
  const tx0 = it.true_x !== undefined && it.true_x !== null ? it.true_x : it.true_rule ? 'standard' : null;
  const tx = tx0 === 'standard' ? -Math.round(r.offset) : tx0 == null ? null : tx0 - pre;
  const ok = tx == null ? '?' : kw.move === tx ? 'RIGHT' : kw.move !== 0 ? 'FALSE MOVE' : `no move (needed ${tx > 0 ? '+' : ''}${tx})`;
  if (tx == null) unknown++; else if (kw.move === tx) right++; else if (kw.move !== 0) falseMoves++; else missed++;
  const sg = (v) => (v == null ? 'none' : (v > 0 ? '+' : '') + v);
  console.log(`${it.id.slice(0, 34).padEnd(34)} read ${r.maqam} off ${r.offset.toFixed(2)}${pre ? ` (moved ${sg(pre)} before)` : ''} | true ${tx == null ? '?' : sg(tx)} | strings ${sg(kw.witness1)} | move ${sg(kw.move)} ${ok} (${kw.why})`);
  out.push({ id: it.id, move: kw.move, witness1: kw.witness1, why: kw.why, true_x: tx });
}
console.log(`right ${right} of ${right + falseMoves + missed} | FALSE MOVES ${falseMoves} | needed a move, none made ${missed} | no answer ${unknown} | sound ${sound} pitch ${pitch}${nNotes ? ` | ${(ms / nNotes).toFixed(2)} ms a note on ${nNotes} notes` : ''}`);
if (flag('json')) fs.writeFileSync(flag('json'), JSON.stringify(out, null, 1));
