// The exam's "as saved" column (UP_SAVED_EXAM, 2026-12-11; the upload critic F2: the exam scored the analyzer alone, while
// the page then runs The Ear Pass, the melody renames and The Ear's tremolos, which write most of the final notes, so a
// change to js/ear.js or js/plucks.js could not move the card). For every exam recording of a half, the analyzer's
// result (score.mjs's cache, made the same way) goes through js/my-songs.js finishReading, the very function the page
// runs before it saves a song, in headless Chromium (The Ear renders with OfflineAudioContext and his pluck bank). The
// app's files are served from this copy by the browser itself (no server). Results are cached per version of every file
// that decides the saved notes: js/upload-analyze.js, notes.js, my-songs.js, ear.js, plucks.js, audio.js.
// Printed per part: RIGHT for the analyzer and as saved; as saved, sure notes only; WRONG AMONG SURE (sure notes written
// with another name, or added on a made recording, out of all sure notes paired or added: what Slowly holds him to);
// and the notes to practise.
// TREM_EXAM_PRINT (tremolo builder, 2026-12-12; tremolo critic round 2, fix 10): also printed per part, the TREMOLO-KIND notes
// (a true note with a true note of the same pitch under 150 ms before or after it: a repeat or a tremolo stroke) right for the
// analyzer and as saved, against all other notes; with --trem <trem-exam dir> the 34-case tremolo exam (trem.mjs) under the card.
// usage: node tools/lab/exam/saved.mjs <exam dir> [dev] [--jobs 2] [--limit 540] [--only id,id] [--trem <trem-exam dir>]
//   [--tag t] (Support/Tools/pw/node/bin/node; PWMOD = Playwright; ffmpeg on PATH). dev only while fixing, as score.mjs says.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { examItems, analyseAll, pairNotes, compare } from './score.mjs';
import { tremCard } from './trem.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)), REPO = path.join(HERE, '..', '..', '..');
import { readerFiles } from './dependencies.mjs';
// A change to the actual rating, waveform or trained reader must miss the
// saved cache even if the call site did not move.
const banks = ['media/plucks', 'media/plucks/ear'].flatMap((dir) => {
  const index = dir + '/plucks.json';
  const meta = JSON.parse(fs.readFileSync(path.join(REPO, index), 'utf8'));
  return [index, ...new Set(meta.samples.map(s => dir + '/' + s.file))];
});
const FILES = [...readerFiles, 'js/my-songs.js', 'js/ear.js', 'js/ear-rate.js',
  'js/ear-worker.js', 'js/plucks.js', 'js/risha.js', 'js/audio.js', ...banks];
// of js/my-songs.js only its "after the reading" section counts (finishReading and what it calls): its screen text does not
// change a saved note
// (2026-12-12: the markers are found whatever their dash count; the first marker had two dashes fewer than the file's, so
// the whole file was hashed and every screen change ran the as-saved card again)
const part = (f) => { if (f !== 'js/my-songs.js') return fs.readFileSync(path.join(REPO, f)); const t = fs.readFileSync(path.join(REPO, f), 'utf8'); const a = t.search(/\/\/ -+ after the reading/), b = t.search(/\/\/ -+ the song\n/); return a >= 0 && b > a ? t.slice(a, b) : t; };
export const savedHash = () => { const h = crypto.createHash('sha1'); for (const f of FILES) h.update(part(f)); return 's' + h.digest('hex').slice(0, 10); };
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.html': 'text/html', '.css': 'text/css', '.m4a': 'audio/mp4', '.wav': 'audio/wav', '.bin': 'application/octet-stream' };

// one recording's saved notes: { notes, start, seconds, errors }
async function finishOne(page, r, y22) {
  await page.route('**/__exam/y22', (route) => route.fulfill({ status: 200, body: Buffer.from(y22.buffer, y22.byteOffset, y22.byteLength), contentType: 'application/octet-stream' }));
  try {
    return await page.evaluate(async (r) => {
      const [{ finishReading }, { NOTES }] = await Promise.all([import('/js/my-songs.js'), import('/js/notes.js')]);
      const y = new Float32Array(await (await fetch('/__exam/y22')).arrayBuffer()), errors = [], t0 = performance.now();
      await finishReading(r, y, NOTES, { errors });
      return { notes: r.notes, start: r.start, seconds: +((performance.now() - t0) / 1000).toFixed(1), errors, earMade: r.earMade ?? null };
    }, r);
  } finally { await page.unroute('**/__exam/y22'); }
}

async function main() {
  const args = process.argv.slice(2), flag = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
  const dir = args[0], which = args[1] === 'sealed' ? 'sealed' : 'dev', jobs = +flag('jobs', 2), limit = +flag('limit', 540), only = flag('only', '');
  const t0 = Date.now();
  let use = examItems(dir, which); if (only) use = use.filter((x) => only.split(',').includes(x.id));
  const result = await analyseAll(dir, use.map((x) => x.audio), jobs);
  // --tag t: a fresh run in its own cache (cache/<hash>-t), to compare with a RE-RUN base (The Ear is not repeatable to
  // one note: docs/memory/songs-and-audio/upload-in-app.md, "the as-saved card is not repeatable")
  const H = savedHash() + (flag('tag', '') ? '-' + flag('tag', '') : ''), cdir = path.join(dir, 'cache', H); fs.mkdirSync(cdir, { recursive: true });
  const ckey = (a) => { const st = fs.statSync(a); return path.join(cdir, crypto.createHash('sha1').update(`${a}|${st.size}|${Math.round(st.mtimeMs)}`).digest('hex').slice(0, 12) + '.json'); };
  const todo = [...new Set(use.map((x) => x.audio))].filter((a) => !fs.existsSync(ckey(a)) && !result(a).error);
  if (todo.length) {
    const { chromium } = createRequire(import.meta.url)(process.env.PWMOD || 'playwright');
    const browser = await chromium.launch();
    const pages = await Promise.all(Array.from({ length: Math.min(jobs, todo.length) }, async () => {
      const p = await browser.newPage();
      await p.route('http://exam.local/**', (route) => {   // this copy's files, served by the browser itself
        const u = new URL(route.request().url()), f = path.join(REPO, decodeURIComponent(u.pathname));
        if (u.pathname === '/' || u.pathname === '/__exam.html') return route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>exam</title>' });
        if (!f.startsWith(REPO) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: '' });
        return route.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
      });
      await p.goto('http://exam.local/__exam.html');
      return p;
    }));
    let k = 0, done = 0;
    await Promise.all(pages.map(async (p) => {
      while (k < todo.length && (Date.now() - t0) / 1000 < limit) {
        const a = todo[k++], r = result(a);
        const y22 = new Float32Array(new Uint8Array(execFileSync('ffmpeg', ['-v', 'error', '-nostdin', '-i', a, '-vn', '-ac', '1', '-ar', '22050', '-f', 'f32le', '-'], { maxBuffer: 1 << 30 })).buffer);
        try { fs.writeFileSync(ckey(a), JSON.stringify(await finishOne(p, r, y22))); } catch (e) { process.stderr.write(`\nFAILED as saved ${a}: ${e.message.split('\n')[0]}\n`); }
        process.stderr.write(`\r as saved ${++done}/${todo.length}   `);
      }
    }));
    await browser.close(); process.stderr.write('\n');
  }
  // the card
  const T = {}, add = (kind, f, n = 1) => { (T[kind] ||= {})[f] = (T[kind][f] || 0) + n; };
  let missing = 0;
  for (const x of use) {
    const r = result(x.audio); if (r.error) continue;
    const sf = ckey(x.audio); if (!fs.existsSync(sf)) { missing++; continue; }
    const s = JSON.parse(fs.readFileSync(sf)), midi = r.midi, made = x.kind === 'made' || !!x.complete;
    const want = x.notes.map((n) => ({ t: n.t, midi: n.midi ?? midi[n.key], open: !!n.open }));
    const conv = (notes, start) => notes.filter((n) => n[1] && midi[n[1]] != null).map((n) => ({ t: start + n[0], midi: midi[n[1]], sure: n[3] !== 'g' }));
    const shiftOf = (got) => (x.nokey ? compare(want, got, { added: true, bass: x.bass || [] }).shift : 0);   // the chromatic drill: its best key, as score.mjs
    for (const [col, notes, start] of [['cli', r.notes, r.start], ['saved', s.notes, s.start]]) {
      let got = conv(notes, start); const sh = shiftOf(got); if (sh) got = got.map((g) => ({ ...g, midi: g.midi + sh }));
      const c = compare(want, got, { added: made, bass: x.bass || [] });
      add(x.kind, col + 'Notes', c.notes); add(x.kind, col + 'Right', c.right); add(x.kind, col + 'Missed', c.missed); add(x.kind, col + 'Added', c.added);
      add(x.kind, col + 'Main', got.filter((g) => g.sure).length);
      // wrong among sure: every sure written note paired to a true note (wrong if another name), and on made recordings
      // every sure added note (wrong: nobody played it)
      const { of, left } = pairNotes(want, got, x.bass || []);
      // TREM_EXAM_PRINT: right among tremolo-kind true notes (same pitch as a true neighbour under 150 ms) and among the rest
      const ord = want.map((w, i) => i).sort((a, b) => want[a].t - want[b].t);
      ord.forEach((i, k) => {
        const w = want[i]; if (w.open) return;
        const p = k ? want[ord[k - 1]] : null, q = k < ord.length - 1 ? want[ord[k + 1]] : null;
        const tk = (p && Math.abs(p.midi - w.midi) < 0.3 && w.t - p.t < 0.15) || (q && Math.abs(q.midi - w.midi) < 0.3 && q.t - w.t < 0.15);
        const g = of.get(i), ok = !!g && Math.abs(g.midi - w.midi) <= 0.3;
        add(x.kind, col + (tk ? 'TremN' : 'OtherN')); if (ok) add(x.kind, col + (tk ? 'TremRight' : 'OtherRight'));
      });
      want.forEach((w, i) => { if (w.open || !of.has(i)) return; const g = of.get(i); if (!g.sure) return; add(x.kind, col + 'SureN'); if (Math.abs(g.midi - w.midi) > 0.3) { add(x.kind, col + 'SureWrong'); if (col === 'saved') (T[x.kind].wrongAt ||= []).push(`${x.id.slice(0, 30)}@${g.t.toFixed(2)}`); } });
      if (made) left.filter((g) => g.sure).forEach(() => { add(x.kind, col + 'SureN'); add(x.kind, col + 'SureWrong'); });
      if (col === 'saved') { const cs = compare(want, got.filter((g) => g.sure), { added: made, bass: x.bass || [] }); add(x.kind, 'sureRight', cs.right); }
    }
    add(x.kind, 'recs'); add(x.kind, 'seconds', s.seconds || 0); if (s.errors && s.errors.length) add(x.kind, 'earErrors');
  }
  const p = (a, b) => (b ? (100 * a / b).toFixed(1) + '%' : '-');
  console.log(`\nEXAM AS SAVED (${which})  saved ${H} (analyzer + notes + my-songs + ear + plucks + audio)${missing ? `  NOT YET RUN: ${missing} recordings (run again)` : ''}`);
  for (const [kind, c] of Object.entries(T)) {
    console.log(`${kind.padEnd(6)} ${String(c.recs).padStart(3)} recordings ${String(c.cliNotes).padStart(5)} notes | RIGHT analyzer ${p(c.cliRight, c.cliNotes)} -> as saved ${p(c.savedRight, c.savedNotes)} (sure notes only ${p(c.sureRight, c.savedNotes)}) | missed ${p(c.cliMissed, c.cliNotes)} -> ${p(c.savedMissed, c.savedNotes)}` +
      (kind === 'made' || kind === 'n-made' ? ` | added ${c.cliAdded || 0} -> ${c.savedAdded || 0}` : '') +
      `\n${''.padEnd(6)} TREMOLO-KIND notes RIGHT analyzer ${c.cliTremRight || 0}/${c.cliTremN || 0} = ${p(c.cliTremRight || 0, c.cliTremN)} -> as saved ${c.savedTremRight || 0}/${c.savedTremN || 0} = ${p(c.savedTremRight || 0, c.savedTremN)} | other notes ${p(c.cliOtherRight || 0, c.cliOtherN)} -> ${p(c.savedOtherRight || 0, c.savedOtherN)}` +
      `\n${''.padEnd(6)} WRONG AMONG SURE analyzer ${c.cliSureWrong || 0}/${c.cliSureN || 0} = ${p(c.cliSureWrong || 0, c.cliSureN)} -> as saved ${c.savedSureWrong || 0}/${c.savedSureN || 0} = ${p(c.savedSureWrong || 0, c.savedSureN)} | to practise ${c.cliMain} -> ${c.savedMain} | Ear ${(c.seconds || 0).toFixed(0)} s${c.earErrors ? ` | Ear errors on ${c.earErrors}` : ''}`);
  }
  if (flag('trem', '')) console.log(tremCard(flag('trem', ''), which));
  if (args.includes('--where')) for (const [kind, c] of Object.entries(T)) console.log(kind, 'wrong sure notes:', (c.wrongAt || []).join(' '));
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
