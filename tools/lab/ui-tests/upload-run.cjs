// Upload one file through #/upload at 390 x 844 and check the screen as he sees it (2026-12-11, upload worker; from the
// upload critic's upload_run.cjs). Prints one JSON line: the end state, error words, the result tiles, and how honest the
// time left was (UP_ETA2): for every look after 10% progress, the time said against the time that was really left.
// usage: PWMOD=<playwright> node tools/lab/ui-tests/upload-run.cjs <file> [origin=http://127.0.0.1:8861] [--save out.json]
// Checks (exit 1 on a fail): no page error; a time-left look said "Less than a minute" only with 60 s or less left; the
// bar never stood still more than 10 s; after 10% progress the time said was within 30% (or 20 s) of the truth at least
// 80% of the looks; on a result screen the two count tiles add up to the "All N notes" number.
const fs = require('node:fs');
const { chromium } = require(process.env.PWMOD);
const args = process.argv.slice(2), save = args.includes('--save') ? args[args.indexOf('--save') + 1] : null;
const [file, origin = 'http://127.0.0.1:8861'] = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--save');
const said = (eta) => { if (/Less than a minute|half a minute/.test(eta)) return 30; if (/1½ minutes/.test(eta)) return 90; const m = /About (\d+) minutes? left/.exec(eta); return m ? 60 * +m[1] : null; };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: 'dark' });
  const p = await ctx.newPage(), errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.addInitScript(() => { for (const k of ['oudcoach.introSeen', 'oudcoach.seenIntro', 'oudcoach.modeAsked']) localStorage.setItem(k, 'true'); });
  await p.goto(origin + '/#/upload');
  await p.locator('#upBody .btn.primary').waitFor({ timeout: 30000 });
  const t0 = Date.now();
  await p.setInputFiles('#upFile', file);
  const looks = []; let state = 'work', error = '';
  while (true) {
    const s = await p.evaluate(() => ({ pct: parseInt(document.querySelector('#upBody .up-pct')?.textContent || '0'), step: document.querySelector('#upBody .up-step')?.textContent || '',
      eta: document.querySelector('#upBody .up-eta')?.textContent || '', done: !!document.querySelector('#upBody .up-done'), err: document.querySelector('#upBody .up-error')?.textContent || '' }));
    const t = (Date.now() - t0) / 1000;
    if (s.done) { state = 'done'; break; }
    if (s.err) { state = 'error'; error = s.err; break; }
    if (t > 590) { state = 'timeout'; break; }
    looks.push({ t: +t.toFixed(1), pct: s.pct, step: s.step, eta: s.eta });
    await p.waitForTimeout(500);
  }
  const total = (Date.now() - t0) / 1000, out = { file: file.split('/').pop(), state, seconds: +total.toFixed(1), error, errors };
  const fails = [];
  if (errors.length) fails.push('page errors');
  if (looks.length > 4) {
    let stall = 0, since = looks[0].t, last = -1;
    for (const l of looks) { if (l.pct !== last) { since = l.t; last = l.pct; } stall = Math.max(stall, l.t - since); }
    const judged = looks.filter((l) => l.pct >= 10 && said(l.eta) != null).map((l) => ({ ...l, left: total - l.t, said: said(l.eta) }));
    const ok = (l) => (l.said === 30 && /Less than/.test(l.eta) ? l.left <= 60 : Math.abs(l.said - l.left) <= Math.max(20, 0.3 * l.left)), good = judged.filter(ok).length;   // "Less than a minute" is right whenever a minute or less is left
    const lessWrong = judged.filter((l) => /Less than/.test(l.eta) && l.left > 60).length;
    out.eta = { looks: judged.length, within30: judged.length ? +(good / judged.length).toFixed(2) : null, lessThanMinuteWrong: lessWrong, longestStill: +stall.toFixed(1),
      wrong: judged.filter((l) => !ok(l)).map((l) => `${l.t}s ${l.pct}%: said ${l.said}, left ${Math.round(l.left)}`).filter((_, i, A) => i % Math.ceil(A.length / 8) === 0),
      steps: [...new Set(looks.map((l) => l.step))] };
    if (lessWrong) fails.push('"Less than a minute" with more left');
    if (stall > 10) fails.push('bar still over 10 s');
    if (judged.length >= 5 && good / judged.length < 0.8) fails.push('time left off by more than 30%');
  }
  if (state === 'done') {
    await p.waitForTimeout(800);
    const r = await p.evaluate(() => ({ tiles: [...document.querySelectorAll('#upBody .up-fact')].map((x) => x.innerText.replace(/\n/g, ' / ')), text: document.querySelector('#upBody')?.innerText || '' }));
    const saved = await p.evaluate(() => new Promise((res) => { const q = indexedDB.open('oudcoach-mysongs'); q.onsuccess = () => { const g = q.result.transaction('songs').objectStore('songs').getAll(); g.onsuccess = () => res(g.result.at(-1)); }; }));
    const ps = saved.song.versions[0].passes[0], main = ps.notes.filter((n) => n[3] !== 'g').length, all = /All (\d+) notes/.exec(r.text);
    const unsure = /(\d+) unsure left out/.exec(r.text);
    out.result = { title: saved.song.title, maqam: saved.song.maqam, notes: ps.notes.length, main, tiles: r.tiles, allN: all ? +all[1] : null, steps: saved.log && saved.log.steps };
    if (all && main + (unsure ? +unsure[1] : 0) !== +all[1]) fails.push('tiles do not add up');
    if (save) fs.writeFileSync(save, JSON.stringify({ ...saved, looks }));
  }
  out.fails = fails;
  console.log(JSON.stringify(out));
  await b.close();
  process.exit(fails.length ? 1 : 0);
})();
