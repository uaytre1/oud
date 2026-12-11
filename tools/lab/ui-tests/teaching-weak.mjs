// WEAK_PLUCK measured (teaching builder, 2026-12-12, listening critique fixes 1 and 2) on lesson-replay.cjs output (every
// onset the lesson's Listener reports, strong and weak, with why / hold). For each recording the weak notes are passed
// judged by the Listener's own verdict (js/audio.js WEAK_PLUCKED, n.plucked), as the lesson uses it.
//  - his takes + answer key (every note Slowly confirmed): notes In time can use before (strong only) and after (strong +
//    weak that pass); weak-only right notes kept by the rule;
//  - clips with a truth file ({lead_in, notes:[{t, midi}]}; none = nothing should be heard): weak notes left, and for
//    note clips the truth notes heard strong or as a passing weak note.
// usage: node teaching-weak.mjs takes <replay dir> <answer_key.json>  |  node teaching-weak.mjs clips <replay dir> <clip dir>
import fs from 'fs';
import path from 'path';
import { NOTES } from '../../../js/notes.js';
const [kind, rep, ref] = process.argv.slice(2);
const pc = (a, b) => { const d = ((a - b) % 12 + 12) % 12; return Math.min(d, 12 - d); };
function passWeak(ev) {   // the Listener's own verdict (js/audio.js WEAK_PLUCKED): plucked false = not counted
  for (const e of ev) e.pass = !e.weak || e.plucked !== false;
  return ev;
}
const load = (f) => passWeak(JSON.parse(fs.readFileSync(f, 'utf8')).ev);
if (kind === 'takes') {
  const key = JSON.parse(fs.readFileSync(ref, 'utf8'));
  let n = 0, strong = 0, weakOnly = 0, weakKept = 0, missedW = [];
  for (const [id, notes] of Object.entries(key)) {
    const f = path.join(rep, id + '.json'); if (!fs.existsSync(f)) continue;
    const ev = load(f);
    for (const k of notes) {
      const m = NOTES[k.key] && NOTES[k.key].midi; if (m == null) continue; n++;
      const at = (w) => ev.some((e) => !!e.weak === w && !e.legato && Math.abs(e.t - k.t) <= 0.15 && pc(e.midi, m) < 0.7);
      if (at(false)) { strong++; continue; }
      if (at(true)) {
        weakOnly++;
        if (ev.some((e) => e.weak && e.pass && Math.abs(e.t - k.t) <= 0.15 && pc(e.midi, m) < 0.7)) weakKept++;
        else missedW.push(`${id}@${k.t}`);
      }
    }
  }
  console.log(`his takes: ${n} confirmed notes; heard as a pick (In time before): ${strong}; only as a weak note: ${weakOnly}, kept by WEAK_PLUCKED ${weakKept}`);
  console.log(`In time can use: ${strong} -> ${strong + weakKept}${missedW.length ? `; weak-only dropped: ${missedW.join(', ')}` : ''}`);
} else {
  for (const f of fs.readdirSync(rep).filter((x) => x.endsWith('.json'))) {
    const ev = load(path.join(rep, f));
    const tf = path.join(ref, f); const truth = fs.existsSync(tf) ? JSON.parse(fs.readFileSync(tf, 'utf8')) : {};
    const W = ev.filter((e) => e.weak), S = ev.filter((e) => !e.weak && !e.legato && e.midi != null);
    const by = (w) => Object.entries(W.reduce((a, e) => { a[e.why || '?'] = (a[e.why || '?'] || 0) + (w(e) ? 1 : 0); return a; }, {})).map(([k, v]) => `${k} ${v}`).join(', ');
    let line = `${f}: strong ${S.length}; weak ${W.length} (${by(() => true)}) -> passing ${W.filter((e) => e.pass).length} (${by((e) => e.pass)})`;
    const T = truth.notes || [];
    if (T.length) {
      // best offset between the replay clock and the clip (as listen2.cjs): the one that matches most strong notes
      let best = { off: 0, hit: -1 };
      for (let off = -0.5; off <= 1.5; off += 0.01) {
        const hit = T.filter((x) => S.some((e) => Math.abs(e.t - (truth.lead_in || 0) - off - x.t) <= 0.12 && pc(e.midi, x.midi) < 0.7)).length;
        if (hit > best.hit) best = { off, hit };
      }
      const near = (e, x) => Math.abs(e.t - (truth.lead_in || 0) - best.off - x.t) <= 0.12 && pc(e.midi, x.midi) < 0.7;
      const sH = T.filter((x) => S.some((e) => near(e, x))).length, wH = T.filter((x) => !S.some((e) => near(e, x)) && W.some((e) => e.pass && near(e, x))).length;
      line += `; truth ${T.length}: strong ${sH}, + weak passing ${wH} = ${sH + wH}`;
    }
    console.log(line);
  }
}
