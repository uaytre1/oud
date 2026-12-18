// The key witness as the APP runs it (js/key-witness.js, KEY_WITNESS), on any list of recordings, without a full reading.
// It repeats analyze()'s steps up to readTuning (scene, drum high-pass, picks, the two pyin tracks) and then calls
// applyKeyWitness on that reading, exactly as the hook does. What the rule needs (the picks named in today's scale, the
// pitch scatter per name, the offset) is cached per recording in <cache dir>, so a change of the rule's numbers is
// re-judged in a second (--rule '{"MARGIN":0.2}').
// usage: node tools/lab/exam/key_witness.mjs <list.json> <cache dir> [--rule '{...}'] [--only id,id] [--json out.json]
//   list.json: [{id, audio, true_x | true_rule: "standard"}]  (true_x: the move the reader's names need; "standard": the
//   oud plays at standard pitch, so the right move makes offset + x round to 0; null: unknown, printed only)
//   or the hard card: <exam dir>/hard (reads hard.json; the answers are TRUE_X below, as in key_witness.py)
// Heavy (two pyin tracks a recording): run it under the machine lock.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { envelopes, noteStarts, pyin, readTuning, FAMILIES, USUAL_TONICS, FAM_LABEL, OUD_EVENT_GATE } from '../../../js/upload-analyze.js';
import { classifyScene, highPass4 } from '../../../js/oud-gate.js';
import { NOTES } from '../../../js/notes.js';
import { KEY_WITNESS, scatterOf, decide, words, applyKeyWitness } from '../../../js/key-witness.js';

// the hard card's answers (key_witness.py TRUE_X, with where each comes from there)
const TRUE_X = { 'tihib-whole': 0, abor: 5, 'mohtar-r3': 0, 'mohtar-r1': 0, 'mohtar-r2': 0, 'mohtar-r4': 0, shakwai: 5, rah: 0, ayni: null, intahal: -2, 'intahal-t': 0 };
const SR = 22050, LO = 36, HI = 69;
const scaleKeys = (pcs) => { const k = []; for (const pc of pcs) for (let o = 1; o <= 6; o++) { const m = 12 * (o + 1) + pc; if (m >= LO && m <= HI) k.push([`p${pc}_${o}`.replace('.', 'h'), m]); } return k; };
const H = { scaleKeys, FAMILIES, USUAL_TONICS, FAM_LABEL };
const decode = (f, rate) => { const b = execFileSync('ffmpeg', ['-v', 'error', '-nostdin', '-i', f, '-vn', '-ac', '1', '-ar', String(rate), '-f', 'f32le', '-'], { maxBuffer: 1 << 30 }); return new Float32Array(b.buffer, b.byteOffset, b.length / 4); };

const args = process.argv.slice(2), flag = (n) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : null; };
const [src, cdir] = args;
if (flag('rule')) Object.assign(KEY_WITNESS, JSON.parse(flag('rule')));
const only = flag('only') ? flag('only').split(',') : null;
fs.mkdirSync(cdir, { recursive: true });
let items;
if (fs.statSync(src).isDirectory()) items = JSON.parse(fs.readFileSync(path.join(src, 'hard.json'))).map((it) => ({ id: it.id, audio: path.join(src, 'audio', it.audio), true_x: TRUE_X[it.id] ?? null }));
else { const j = JSON.parse(fs.readFileSync(src)); items = (Array.isArray(j) ? j : j.items).map((it) => ({ ...it, true_x: it.true_x !== undefined ? it.true_x : it.true_rule ? 'standard' : null })); }
if (only) items = items.filter((it) => only.includes(it.id));

// analyze()'s own first steps (js/upload-analyze.js analyze, up to readTuning), then the evidence the rule reads
function evidence(audio) {
  const st = fs.statSync(audio), key = crypto.createHash('sha1').update(`${audio}|${st.size}|${Math.round(st.mtimeMs)}|${KEY_WITNESS.MIN_GAP}`).digest('hex').slice(0, 12);
  const cf = path.join(cdir, key + '.json');
  if (fs.existsSync(cf)) return JSON.parse(fs.readFileSync(cf));
  const y = decode(audio, SR), y44 = decode(audio, 44100);
  const preScene = OUD_EVENT_GATE ? classifyScene(y, SR) : null, cut = !!(preScene && preScene.drums && preScene.metrics.dumRate >= 0.30);
  const yPy = cut ? highPass4(y, SR, 110) : y, y44Py = cut ? highPass4(y44, 44100, 110) : y44;
  const ts = noteStarts(envelopes(y).env, 0, y.length / SR);
  const py = pyin(yPy, { fmin: cut ? 100 : 60, fmax: 900, sr: SR, frame: 2048, hop: 256 });
  const track = { t: Array.from(py.f0, (_, i) => i * 256 / SR), m: Array.from(py.f0, (f) => (f > 0 ? 69 + 12 * Math.log2(f / 440) : NaN)), c: py.vprob };
  const pm = pyin(y44Py, { fmin: cut ? 100 : 65, fmax: 900, sr: 44100, frame: 2048, hop: 256 });
  const T = readTuning(ts, track, pm, NOTES);
  const notes = [];   // the same naming as applyKeyWitness
  ts.forEach((t, i) => { const m = T.wp.m[i]; if (m == null || isNaN(m)) return; let b = T.km[0]; for (const k of T.km) if (Math.abs(m - T.off - k) < Math.abs(m - T.off - b)) b = k; if (Math.abs(m - T.off - b) <= 0.3) notes.push([t, b]); });
  const c = [...scatterOf(y, SR, notes, T.off)];
  // the full hook once, to prove the lab and the app agree (the cached decision is recomputed below from c)
  const T2 = applyKeyWitness({ ...T }, y, SR, ts, H);
  const e = { off: T.off, shift: T.shift, win: T.win, picks: ts.length, notes, c, hook: T2.keyWitness, hookWin: T2.win, hookOff: T2.off, drums: cut };
  fs.writeFileSync(cf, JSON.stringify(e));
  return e;
}

const out = []; let right = 0, wrong = 0, falseMoves = 0, unknown = 0, missed = 0;
for (const it of items) {
  let e; try { e = evidence(it.audio); } catch (err) { console.log(`${it.id.padEnd(34)} FAILED ${String(err.message).split('\n')[0]}`); continue; }
  const d = decide(new Map(e.c), e.notes.map((n) => n[1]), e.off);
  const tx = it.true_x === 'standard' ? -Math.round(e.off) : it.true_x;
  const ok = tx == null ? '?' : d.move === tx ? 'RIGHT' : d.move !== 0 ? 'FALSE MOVE' : 'no move (needed ' + (tx > 0 ? '+' : '') + tx + ')';
  if (tx == null) unknown++; else if (d.move === tx) right++; else { wrong++; if (d.move !== 0) falseMoves++; else missed++; }
  const names = new Set(e.notes.map((n) => n[1])).size;
  console.log(`${it.id.slice(0, 34).padEnd(34)} read ${FAM_LABEL(e.win.fam)} on ${['do', 'doS', 're', 'miB', 'mi', 'fa', 'faS', 'sol', 'laB', 'la', 'si', 'siN'][e.win.tonic]} off ${e.off.toFixed(2)} | ${names} names | true ${tx == null ? '?' : (tx > 0 ? '+' : '') + tx} | open strings ${d.x1 == null ? 'none' : (d.x1 > 0 ? '+' : '') + d.x1} | move ${(d.move > 0 ? '+' : '') + d.move} ${ok} (${d.why}) | ${words(e.off, d.move)}`);
  out.push({ id: it.id, move: d.move, witness1: d.x1, why: d.why, true_x: tx, words: words(e.off, d.move), hook: e.hook });
}
console.log(`right ${right} of ${right + wrong} | FALSE MOVES ${falseMoves} | needed a move, none made ${missed} | no answer ${unknown} | rule ${JSON.stringify(KEY_WITNESS)}`);
if (flag('json')) fs.writeFileSync(flag('json'), JSON.stringify(out, null, 1));
