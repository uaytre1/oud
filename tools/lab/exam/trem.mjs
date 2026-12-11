// THE TREMOLO EXAM in the standard exam print (TREM_EXAM_PRINT, tremolo builder 2026-12-12; tremolo critic round 2, fix 10: a
// change to the reader showed its tremolo cost nowhere on the card). The 34 cases of the tremolo exam (Support/State/proof/
// trem-exam/<half>: clip.wav, truth.json, made by tools/lab/proof/trem_exam_make.py and trem_exam_score.py wav) read by the
// app's analyzer (tools/lab/analyze_recording.mjs, cached per analyzer version like score.mjs) and scored exactly as
// trem_exam_score.py score does: a TREMOLO is FOUND when a span of its note overlaps half its time or more, RIGHT when the
// span's count is within 1 (within 10 in 100 over 20 strokes) and its rate within 10 in 100; a NOT-TREMOLO case is clean when
// no span overlaps it; ONE NUMBER = right tremolos + clean not-tremolos, of 34. Printed twice: STRICT (the span's octave must
// be right) and OCTAVE-FREE (the right pitch class, the lead's split of 2026-12-04).
// usage: node tools/lab/exam/trem.mjs <trem-exam dir> [dev|sealed] [--lines]   (dev only while fixing; sealed to report)
// also: score.mjs and saved.mjs print it under the card with --trem <trem-exam dir>.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), REPO = path.join(HERE, '..', '..', '..');
// the analyzer's version, as score.mjs analyzerHash (not imported: score.mjs imports this file while it runs, and a cycle
// through its top-level await would never settle)
const analyzerHash = () => crypto.createHash('sha1').update(fs.readFileSync(path.join(REPO, 'js/upload-analyze.js'))).update(fs.readFileSync(path.join(REPO, 'js/notes.js'))).digest('hex').slice(0, 10);

export function readTremHalf(dir, half = 'dev') {
  const h = path.join(dir, half), clip = path.join(h, 'clip.wav'), st = fs.statSync(clip);
  const cdir = path.join(dir, 'cache', analyzerHash()); fs.mkdirSync(cdir, { recursive: true });
  const cf = path.join(cdir, crypto.createHash('sha1').update(`${clip}|${st.size}|${Math.round(st.mtimeMs)}`).digest('hex').slice(0, 12) + '.json');
  if (!fs.existsSync(cf)) {
    const t0 = Date.now(), r = spawnSync(process.execPath, [path.join(HERE, '..', 'analyze_recording.mjs'), clip], { maxBuffer: 1 << 28, encoding: 'utf8' });
    if (!r.stdout || !r.stdout.trim().startsWith('{')) throw new Error(`tremolo exam: the analyzer failed on ${clip}: ${(r.stderr || '').split('\n').filter((l) => /Error/.test(l))[0] || 'no output'}`);
    fs.writeFileSync(cf, r.stdout); process.stderr.write(` tremolo exam ${half} read in ${((Date.now() - t0) / 1000).toFixed(0)} s\n`);
  }
  return { reading: JSON.parse(fs.readFileSync(cf, 'utf8')), truth: JSON.parse(fs.readFileSync(path.join(h, 'truth.json'), 'utf8')).cases };
}

export function scoreTrem(T, r, octFree = false) {
  const same = (a, b) => (octFree ? Math.abs((((a - b + 6) % 12) + 12) % 12 - 6) < 0.3 : Math.abs(a - b) < 0.3);
  const st = r.start || 0;
  const S = (r.tremolo || []).map((sp) => ({ ...sp, a: sp.t0 + st, b: sp.t1 + st, used: false }));
  const n = { found: 0, missed: 0, countOk: 0, rateOk: 0, right: 0, falseNot: 0, cleanNot: 0 }, lines = [];
  const desc = (c) => `${c.count} strokes at ${(+c.rate).toFixed(1)}/s (${c.even ? 'even' : 'uneven'}, ${c.level >= 0 ? '+' : ''}${Math.round(c.level)} dB${c.melody ? ', melody' : ''}${c.noise ? ', noise' : ''})`;
  for (const c of T) {
    const a = c.t0, b = c.t1, ov = (s) => Math.max(0, Math.min(b, s.b) - Math.max(a, s.a));
    const tol = c.count > 20 ? Math.max(1, Math.round(0.1 * c.count)) : 1;
    if (c.kind === 'tremolo') {
      const hit = S.filter((s) => same(s.midi, c.midi) && ov(s) >= 0.5 * Math.max(b - a, 1e-3));
      if (!hit.length) { n.missed++; lines.push(`MISSED  ${c.key.padEnd(4)} ${desc(c)} ${a.toFixed(2)}-${b.toFixed(2)} s`); continue; }
      const s = hit.reduce((x, y) => (ov(y) > ov(x) ? y : x)); s.used = true; n.found++;
      const okC = s.count != null && Math.abs(s.count - c.count) <= tol, okR = s.rate != null && Math.abs(s.rate - c.rate) <= 0.1 * c.rate;
      n.countOk += okC; n.rateOk += okR; n.right += okC && okR;
      lines.push(`${okC && okR ? 'RIGHT ' : 'FOUND '}  ${c.key.padEnd(4)} ${desc(c)}: span ${s.count} at ${s.rate}/s${s.from ? ` (${s.from})` : ''}`);
    } else if (c.kind === 'two-string') {
      const hit = S.filter((s) => c.midis.some((m) => same(s.midi, m)) && ov(s) > 0), cov = hit.reduce((x, s) => x + ov(s), 0);
      hit.forEach((s) => { s.used = true; });
      if (cov < 0.5 * (b - a)) { n.missed++; lines.push(`MISSED  two-string ${c.key} (${c.interval}) ${c.count} strokes at ${c.rate}/s ${a.toFixed(2)}-${b.toFixed(2)} s`); continue; }
      n.found++; const cnt = hit.reduce((x, s) => x + (s.count || 0), 0), rt = b > a ? cnt / (b - a) : null;
      const okC = Math.abs(cnt - c.count) <= tol, okR = rt != null && Math.abs(rt - c.rate) <= 0.1 * c.rate;
      n.countOk += okC; n.rateOk += okR; n.right += okC && okR;
      lines.push(`${okC && okR ? 'RIGHT ' : 'FOUND '}  two-string ${c.key} (${c.interval}) ${c.count} at ${c.rate}/s: ${hit.length} span(s), ${cnt} strokes`);
    } else {
      const hit = S.filter((s) => ov(s) > 0); hit.forEach((s) => { s.used = true; });
      if (hit.length) { n.falseNot++; lines.push(`FALSE   ${c.kind} ${c.count} notes at ${c.rate}/s ${a.toFixed(2)}-${b.toFixed(2)} s: ${hit.length} span(s)`); } else n.cleanNot++;
    }
  }
  const trems = T.filter((c) => c.kind === 'tremolo' || c.kind === 'two-string').length, nots = T.length - trems;
  return { ...n, trems, nots, cases: T.length, stray: S.filter((s) => !s.used).length, one: n.right + n.cleanNot, lines };
}

export function tremCard(dir, half = 'dev', withLines = false) {
  const { reading, truth } = readTremHalf(dir, half), out = [];
  for (const [label, of] of [['STRICT', false], ['OCTAVE-FREE', true]]) {
    const s = scoreTrem(truth, reading, of);
    if (withLines && !of) out.push(...s.lines);
    out.push(`trem   ${label.padEnd(11)} ONE NUMBER ${s.one} of ${s.cases} | tremolos found ${s.found}/${s.trems}, right ${s.right} (count ${s.countOk}, rate ${s.rateOk}) | not-tremolos clean ${s.cleanNot}/${s.nots} | spans over no case ${s.stray}`);
  }
  return `\nTREMOLO EXAM (${half})  analyzer ${analyzerHash()}  (the owner's mark: 29 of 34)\n` + out.join('\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2);
  console.log(tremCard(a[0], a[1] === 'sealed' ? 'sealed' : 'dev', a.includes('--lines')));
}
