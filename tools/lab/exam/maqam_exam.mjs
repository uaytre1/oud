// Builder 8's maqam exam (2026-12-18): js/maqam-name.js scored on every recording with a known maqam that already has a
// reading (or exact notes), split into a TUNE half and a HELD-OUT half chosen before anything was built (the split and
// the truths are private: Support/State/exam/maqam-name/b8/split-written-before-building.md). Truth is in the READER's
// frame (family + home as the reader names notes); weak truths count the family only. Nothing is read again.
// usage: node tools/lab/exam/maqam_exam.mjs <state dir> [--half tune|held|all] [--list] [--why] [--kinds]
//        [--set NAME.FIELD=value ...]   (a switch or a number of an exported config object of js/maqam-name.js)
//   <state dir> = Support/State/exam/maqam-name (its notes/, spell/, b8/hard/, b8/dev/ folders)
import fs from 'node:fs';
import path from 'node:path';
import * as NM from '../../../js/maqam-name.js';

const args = process.argv.slice(2), D = args[0];
const half = args.includes('--half') ? args[args.indexOf('--half') + 1] : 'all';
args.forEach((a, i) => {
  if (a !== '--set') return;
  const [k, v] = args[i + 1].split('='), [obj, field] = k.split('.');
  NM[obj][field] = v === 'true' ? true : v === 'false' ? false : +v;
});
const { nameMaqam, FAMS, SOLFA } = NM;
const norm = (f) => (f === 'NahawandNat' ? 'Nahawand' : f);
const readerOf = (lab) => { const m = /^(\w+) on (\w+)$/.exec(lab || ''); const t = m ? SOLFA.indexOf(m[2]) : -1; return m && t >= 0 ? { fam: m[1], tonic: t } : null; };
const T = (fam, home, o = {}) => ({ fam, home, ...o });
// the split (written before building): group -> half; every item names its group
const HALF = {
  'mohtar-r3': 'tune', 'mohtar-r1': 'tune', rah: 'tune', 'intahal-teacher': 'tune', 'tihib-whole': 'tune', abor: 'tune',
  'made-tihib-p1': 'tune', 'made-ajam-do': 'tune', 'made-mq-ajam': 'tune', 'made-mq-hijaz': 'tune',
  'mohtar-r2': 'held', 'mohtar-r4': 'held', 'intahal-player': 'held', shakwai: 'held', 'tihib-p1': 'held', mota: 'held',
  'ahib-solo': 'held', ayni: 'held', 'taqasim-bayat': 'held', nice: 'held', 'made-tihib-p2': 'held', 'made-tonos': 'held',
  'made-mq-nahawand': 'held', 'made-mq-saba': 'held', 'made-warm-bayati': 'held', 'made-doulab': 'held',
  // Builder 8b's FRESH set (written before any namer ran on it: b8b/fresh-set-written-before-running.md)
  'fresh-hijaz-teacher': 'fresh', 'fresh-kurd-teacher': 'fresh',
};
const FRESH = { 'fresh__hijaz-teacher': ['fresh-hijaz-teacher', T('Hijaz', null)], 'fresh__kurd-teacher': ['fresh-kurd-teacher', T('Kurd', null)] };
const VM = {   // video maker readings: group, truth
  'mohtar-r1': ['mohtar-r1', T('Kurd', 'la')], 'mohtar-r2': ['mohtar-r2', T('Kurd', 'la')], 'mohtar-r3': ['mohtar-r3', T('Kurd', 'la')], 'mohtar-r4': ['mohtar-r4', T('Kurd', 'la')],
  rah: ['rah', T('Bayati', 're')], 'intahal-teacher': ['intahal-teacher', T('Bayati', 're', { doubt: true })], 'intahal-player': ['intahal-player', T('Bayati', 'sol')],
  'tihib-whole': ['tihib-whole', T('Bayati', 're')], 'tihib-p1': ['tihib-p1', T('Bayati', 're')], abor: ['abor', T('Saba', 're')],
  'mota-bench': ['mota', T('Bayati', 're')], 'mota-job': ['mota', T('Bayati', 're')], 'ahib-solo': ['ahib-solo', T('Bayati', 'sol')],
  ayni: ['ayni', T('Bayati', null)], 'taqasim-bayat': ['taqasim-bayat', T('Bayati', null)], nice: ['nice', T('Bayati', null)],
};
const HARD = {   // the app reader's readings on the hard card (reader 551562dc46) with pYIN of the audio
  'hard__mohtar-r1': ['mohtar-r1', T('Kurd', 'la')], 'hard__mohtar-r2': ['mohtar-r2', T('Kurd', 'la')], 'hard__mohtar-r3': ['mohtar-r3', T('Kurd', 'la')], 'hard__mohtar-r4': ['mohtar-r4', T('Kurd', 'la')],
  hard__rah: ['rah', T('Bayati', 're')], 'hard__intahal-t': ['intahal-teacher', T('Bayati', 're', { doubt: true })], hard__intahal: ['intahal-player', T('Bayati', null, { homeAsReader: 'la-3' })],
  'hard__tihib-whole': ['tihib-whole', T('Bayati', 're')], hard__abor: ['abor', T('Saba', 're')], hard__shakwai: ['shakwai', T('Bayati', 'sol')], hard__ayni: ['ayni', T('Bayati', null)],
};
const MADE = (id) => {   // the exam's dev made items (and their noisy copies)
  if (/hob-min-tihib__player-1__p/.test(id)) return ['made-tihib-p1', T('Bayati', 're', { part: true })];
  if (/real__hob-min-tihib__player-1/.test(id)) return ['tihib-whole', T('Bayati', 're', { part: true })];
  if (/hob-min-tihib__player-2/.test(id)) return ['made-tihib-p2', T('Bayati', 're', { part: true })];
  if (/hob-min-tihib__tonos/.test(id)) return ['made-tonos', T('Bayati', 're', { part: true })];
  if (/drills__ajam-do/.test(id)) return ['made-ajam-do', T('Ajam', 'do')];
  if (/maqamat__ajam/.test(id)) return ['made-mq-ajam', T('Ajam', 'do')];
  if (/maqamat__hijaz/.test(id)) return ['made-mq-hijaz', T('Hijaz', 're')];
  if (/maqamat__nahawand/.test(id)) return ['made-mq-nahawand', T('Nahawand', 'do')];
  if (/maqamat__saba/.test(id)) return ['made-mq-saba', T('Saba', 're')];
  if (/warmups__bayati/.test(id)) return ['made-warm-bayati', T('Bayati', 're')];
  if (/doulab-bayati/.test(id)) return ['made-doulab', T('Bayati', null)];
  return null;
};
const EXACT = [   // the app's own song data, dev songs only: [song, version, group, truth]
  ['hob-min-tihib', 'player-1', 'made-tihib-p1'], ['hob-min-tihib', 'simple', 'made-tihib-p1'], ['hob-min-tihib', 'player-2', 'made-tihib-p2'],
  ['hob-min-tihib', 'tonos', 'made-tonos'], ['motashabiha', 'main', 'mota'], ['motashabiha', 'simple', 'mota'],
  ['drills', 'ajam-do', 'made-ajam-do', T('Ajam', 'do')], ['maqamat', 'ajam', 'made-mq-ajam', T('Ajam', 'do')], ['maqamat', 'hijaz', 'made-mq-hijaz', T('Hijaz', 're')],
  ['maqamat', 'nahawand', 'made-mq-nahawand', T('Nahawand', 'do')], ['maqamat', 'saba', 'made-mq-saba', T('Saba', 're')], ['warmups', 'bayati', 'made-warm-bayati', T('Bayati', 're')],
];

const items = [];
const load = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))) : []);
for (const d of load(path.join(D, 'notes'))) if (VM[d.id]) items.push({ id: 'vm__' + d.id, src: 'vm', group: VM[d.id][0], truth: VM[d.id][1], notes: d.notes, reader: d.reader });
for (const d of load(path.join(D, 'b8', 'hard'))) {
  if (!HARD[d.id]) continue;
  const [g, t] = HARD[d.id];
  // the posted انتحل player: the reader frame's home follows the reader's own key on this reading (truth family only)
  items.push({ id: d.id, src: 'app', group: g, truth: t, notes: d.notes, reader: d.reader });
}
for (const d of [...load(path.join(D, 'spell')), ...load(path.join(D, 'b8', 'dev'))]) {
  const m = MADE(d.id); if (!m) continue;
  items.push({ id: d.id, src: d.id.startsWith('noisy') ? 'noisy' : d.kind === 'real' ? 'real' : 'made', group: m[0], truth: m[1], notes: d.notes, reader: d.reader });
}
for (const d of load(path.join(D, 'b8b', 'fresh'))) {
  if (!FRESH[d.id]) continue;
  items.push({ id: d.id, src: 'real', group: FRESH[d.id][0], truth: FRESH[d.id][1], notes: d.notes, reader: d.reader });
}
if (args.includes('--made')) {   // Builder 8b's MADE melodies (maqam_made.mjs): scored as their own half 'fmade', never as real
  const { madeItems } = await import('./maqam_made.mjs');
  for (const x of madeItems()) { HALF[x.group] = 'fmade'; items.push(x); }
}
{
  const L = await import('../../../js/library.js');
  for (const [song, ver, g, t] of EXACT) {
    const s = L.SONGS.find((x) => x.id === song), v = s && s.versions.find((x) => x.id === ver); if (!v) continue;
    const p = L.buildPass(v.passes[0]);
    const notes = p.notes.filter((n) => Number.isFinite(n.midi)).map((n) => ({ t: n.t, midi: n.midi, fine: n.midi, opt: false }));
    items.push({ id: `exact__${song}__${ver}`, src: 'exact', group: g, truth: t || T('Bayati', 're'), notes, reader: null });
  }
}

// how two scales relate: the same seven notes (another home), or not
const pcs = (fam, tonic) => FAMS[fam].map((i) => (((tonic + i) * 2) % 24 + 24) % 24).sort((a, b) => a - b).join(',');
function kind(m, t) {
  if (t.doubt) return 'truth doubtful';
  const tt = SOLFA.indexOf(t.home), nt = SOLFA.indexOf(m.tonic);
  if (!t.home) return 'family wrong (home unknown)';
  if (nt < 0) return `a half-flat home named (${m.fam} on ${m.tonic})`;
  if (!FAMS[t.fam] || tt < 0) return `the truth (${t.fam} on ${t.home}) is not in the namer's table`;
  if (m.fam === t.fam && nt !== tt) return 'same family, other home (key?)';
  if (!FAMS[m.fam]) return 'other';
  if (nt === tt) return `right home, wrong family (${m.fam} for ${t.fam})`;
  const famsOf = (f) => (f === 'Nahawand' ? ['Nahawand', 'NahawandNat'] : [f]);
  const same = famsOf(m.fam).some((a) => famsOf(t.fam).some((b) => pcs(a, nt) === pcs(b, tt)));
  if (same) return 'same notes, wrong home';
  // the same notes once the quarter tone is read as a plain note (a half-flat second written plain), another home
  const plain = (fam, t, dir) => FAMS[fam].map((i) => (((Math.round(t + i + dir * 0.01 * (i % 1 ? 1 : 0)) % 12) + 12) % 12)).sort((a, b) => a - b).join(',');
  const q = famsOf(m.fam).some((a) => famsOf(t.fam).some((b) => [-1, 1].some((d) => plain(a, nt, d) === plain(b, tt, d) || plain(a, nt, -d) === plain(b, tt, d))));
  return q ? 'same notes but the quarter tone read plain, wrong home' : 'other';
}

if (args.includes('--dump')) {   // the items with their half, for tools/lab/exam/maqam_witness.mjs
  fs.writeFileSync(args[args.indexOf('--dump') + 1], JSON.stringify(items.filter((x) => HALF[x.group]).map((x) => ({ ...x, half: HALF[x.group] }))));
}
const S = {}, K = {};
for (const x of items) {
  const h = HALF[x.group]; if (!h) { console.log('NO HALF', x.id, x.group); continue; }
  if (half !== 'all' && h !== half) continue;
  const m = nameMaqam(x.notes, readerOf(x.reader));
  const ok = (f, t) => norm(f) === x.truth.fam && (!x.truth.home || t === x.truth.home);
  const right = !!(m && ok(m.fam, m.tonic)), among = right || !!(m && m.or && ok(m.or.fam, m.or.tonic));
  const rr = readerOf(x.reader), rRight = !!(rr && ok(rr.fam, SOLFA[rr.tonic]));
  const key = args.includes('--fam') ? `${h} ${x.truth.fam}` : `${h} ${x.src}`;
  const s = (S[key] ||= { n: 0, reader: 0, right: 0, sureRight: 0, sureWrong: 0, orRight: 0, wrongOr: 0, silent: 0, lost: 0 });
  s.n++; s.reader += rRight; s.right += right; if (m && m.sure && right) s.sureRight++; if (m && m.sure && !right) s.sureWrong++;
  if (!right && among) s.orRight++; if (m && !among) s.wrongOr++; if (!m) s.silent++; if (rRight && !right) s.lost++;
  if (rr && !rRight) { const k = 'reader: ' + kind({ fam: norm(rr.fam), tonic: SOLFA[rr.tonic] }, x.truth); (K[h] ||= {})[k] = ((K[h] || {})[k] || 0) + 1; }
  if (m && !right) { const k = kind(m, x.truth); (K[h] ||= {})[k] = ((K[h] || {})[k] || 0) + 1; x.kind = k; }
  if (args.includes('--list')) console.log(`${h.padEnd(4)} ${x.id.slice(0, 44).padEnd(44)} truth ${x.truth.fam} ${x.truth.home || '?'}${x.truth.doubt ? '(doubt)' : ''} | reader ${x.reader || '-'} | new ${m ? m.label + (m.or ? ' or ' + m.or.label : '') + (m.sure ? ' SURE' : '') : '-'} ${right ? (m.sure ? 'OK' : 'ok') : among ? 'or' : m && m.sure ? 'SURE-WRONG' : 'X'}${x.kind ? ' [' + x.kind + ']' : ''}`);
  if (args.includes('--why') && m) console.log(`      ${m.why} | ${JSON.stringify(m.cands)}`);
}
const tot = {};
for (const [k, s] of Object.entries(S).sort()) {
  console.log(`${k.padEnd(12)} n ${String(s.n).padStart(3)} | reader right ${s.reader} | namer right ${s.right} (sure ${s.sureRight}) | SURE AND WRONG ${s.sureWrong} | truth in "or" ${s.orRight} | wrong, truth not named ${s.wrongOr} | silent ${s.silent} | right by reader, not now ${s.lost}`);
  const h = k.split(' ')[0], t = (tot[h] ||= { n: 0, reader: 0, right: 0, sureRight: 0, sureWrong: 0, orRight: 0, wrongOr: 0, silent: 0, lost: 0 });
  for (const f of Object.keys(t)) t[f] += s[f];
}
for (const [h, s] of Object.entries(tot)) console.log(`HALF ${h}: n ${s.n} | reader right ${s.reader} | namer right ${s.right} (sure ${s.sureRight}) | SURE AND WRONG ${s.sureWrong} | truth in "or" ${s.orRight} | wrong, truth not named ${s.wrongOr} | silent ${s.silent} | lost ${s.lost}`);
if (args.includes('--kinds')) for (const [h, k] of Object.entries(K)) console.log(`KINDS ${h}: ${Object.entries(k).sort((a, b) => b[1] - a[1]).map(([a, b]) => `${a} ${b}`).join(' | ')}`);
