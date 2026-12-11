// Tuner builder (round 2, 2026-12-12): plays a WAV into the tuner as the mic (Chromium's fake device) and records what the
// SCREEN shows every ~50 ms, then checks the tuner-design critique's marks. Port of the critic's drive.cjs / geom.cjs /
// guided.cjs / stats.py for the TUNER_CALM markup (no Start button: the tuner listens as soon as it opens).
// usage: PWMOD=<playwright> node tuner-calm.cjs <wav> <seconds> [--vp 390x844] [--lock N] [--oct] [--guided] [--lesson]
//          [--name x] [--url http://127.0.0.1:8889/] [--out dir] [--shots 2.5,4]
// Prints every change of the screen, then one SUMMARY line (JSON) with the measures.
// The WAVs are private test audio (the critic's work-tuner-design/audio), never in git.
const { chromium } = require(process.env.PWMOD); const fs = require('fs'); const path = require('path');
const a = process.argv.slice(2), opt = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : null; };
const wav = path.resolve(a[0]), secs = +a[1], [W, H] = (opt('--vp') || '390x844').split('x').map(Number);
const name = opt('--name') || path.basename(wav, '.wav'), base = opt('--url') || 'http://127.0.0.1:8889/', out = opt('--out') || require('os').tmpdir();
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream',
    `--use-file-for-fake-audio-capture=${wav}%noloop`, '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2 }); await ctx.grantPermissions(['microphone']);
  await ctx.addInitScript(() => { for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true'); localStorage.setItem('oudcoach.learnMode', '"notes"'); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  let T0;
  if (a.includes('--guided')) {
    await p.goto(base); await p.waitForTimeout(1500);
    await p.click('#goPath'); T0 = Date.now(); await p.waitForTimeout(300);
  } else if (a.includes('--lesson')) {
    // a lesson line, then "Tune string N" the way the lesson opens it (openTunerOn): the tuner, locked on N
    await p.goto(base + '#/lesson/2/slow'); await p.waitForTimeout(1500);
    await p.evaluate((n) => { location.hash = '#/tuner'; setTimeout(() => { window.__coach.tuner.tracker.lock(n); window.__coach.tuner.render(); }, 60); }, +(opt('--lock') || 3));
    T0 = Date.now();
  } else {
    await p.goto(base + '#/tuner'); T0 = Date.now();
  }
  if (opt('--lock') && !a.includes('--lesson')) { await p.waitForSelector('#tuStrings button[data-n]'); await p.click(`#tuStrings button[data-n="${opt('--lock')}"]`); }
  if (a.includes('--oct')) { await p.waitForTimeout(400); await p.click('#tuOct'); }
  const shots = (opt('--shots') || '').split(',').filter(Boolean).map(Number); const rows = [];
  const geom = () => p.evaluate(() => {
    const tab = document.querySelector('#tabbar'), tabTop = tab && !tab.hidden ? Math.round(tab.getBoundingClientRect().top) : innerHeight;
    const r = (s) => { const e = document.querySelector(s); if (!e) return null; const q = e.getBoundingClientRect(); return [Math.round(q.top), Math.round(q.bottom)]; };
    const pegs = [...document.querySelectorAll('#tunerView .tstr')].map((e) => e.getBoundingClientRect().bottom);
    const fs = (s) => { const e = document.querySelector(s); return e ? parseFloat(getComputedStyle(e).fontSize) : null; };
    return { screens: +(document.documentElement.scrollHeight / innerHeight).toFixed(2), pegsVisible: `${pegs.filter((y) => y <= tabTop).length}/${pegs.length}`,
      card: r('#tuCard'), btn: r('#tuStart'), word: r('#tuWord'), tabTop, font: { word: fs('#tuWord'), note: fs('#tuNote'), cents: fs('#tuCents') } };
  });
  const G = [];
  while (Date.now() - T0 < secs * 1000) {
    const t = (Date.now() - T0) / 1000;
    if (shots.length && t >= shots[0]) { const s = shots.shift(); await p.screenshot({ path: path.join(out, `${name}-${s}.png`) }); G.push({ t: s, ...(await geom()) }); }
    rows.push({ t: +t.toFixed(2), ...(await p.evaluate(() => {
      const q = (s) => document.querySelector(s), tx = (s) => (q(s) ? q(s).textContent.trim() : '');
      const nd = q('#tuGauge .g-needle'), m = nd && /rotate\(([-\d.]+)/.exec(nd.getAttribute('transform') || '');
      const btn = q('#tuStart');
      return { st: q('#tuCard').dataset.state, held: q('#tuCard').dataset.held, val: q('#tuCard').dataset.val, str: tx('#tuString'), note: tx('#tuNote'), word: tx('#tuWord'), cents: tx('#tuCents'), hint: tx('#tuHint'),
        deg: m ? +m[1] : 0, tuned: document.querySelectorAll('#tunerView .tstr.tuned').length, act: btn.classList.contains('tz-off') ? '' : btn.textContent.trim(),
        sheet: !q('#tuRefSheet').hidden, hash: location.hash };
    })) });
    await p.waitForTimeout(40);
  }
  G.push({ t: 'end', ...(await geom()) });
  await p.screenshot({ path: path.join(out, `${name}-end.png`) });
  fs.writeFileSync(path.join(out, `${name}.json`), JSON.stringify(rows));
  let last = '';
  for (const r of rows) { const k = `${r.st}${r.held === 'true' ? '(held)' : ''} | ${r.str} | ${r.note} | ${r.word} | ${r.cents} | ${r.hint} | ✓${r.tuned} | [${r.act}]${r.sheet ? ' SHEET' : ''} ${r.hash !== '#/tuner' ? r.hash : ''}`; if (k !== last) { console.log(String(r.t).padStart(6), k, ` val ${r.val} needle ${r.deg}`); last = k; } }
  // the critic's measures (stats.py): needle outside the green zone (12 degrees) while the card says in tune; needle vs value
  const c_of = (d) => { const x = Math.abs(d); return (x <= 40 ? x / 4 : 10 + (x - 40) / 0.75) * Math.sign(d); };
  const ok = rows.filter((r) => r.st === 'ok' && r.held !== 'true'), outG = ok.filter((r) => Math.abs(r.deg) > 12);
  const dis = rows.filter((r) => ['ok', 'near', 'far'].includes(r.st) && r.val !== '' && r.held !== 'true').map((r) => Math.abs(c_of(r.deg) - +r.val)).sort((x, y) => x - y);
  const flips = rows.slice(1).filter((r, i) => r.st !== rows[i].st).length;
  const S = { name, vp: `${W}x${H}`, okFrames: ok.length, needleOutsideGreenWhileOk: outG.length, pct: ok.length ? Math.round(100 * outG.length / ok.length) : 0,
    maxDegOk: Math.max(0, ...ok.map((r) => Math.abs(r.deg))), needleVsValueP90: dis.length ? +dis[Math.floor(0.9 * dis.length)].toFixed(1) : null, stateChanges: flips,
    redRows: rows.filter((r) => r.st === 'far').length, loosenRows: rows.filter((r) => /Loosen/.test(r.word)).length, bigCentsRows: rows.filter((r) => /[45]\d\d cents/.test(r.cents)).length,
    firstSheetT: (rows.find((r) => r.sheet) || {}).t ?? null, firstLiveT: (rows.find((r) => ['listen', 'ok', 'near', 'far', 'check'].includes(r.st)) || {}).t ?? null,
    endTuned: rows.length ? rows[rows.length - 1].tuned : 0, stopTuner: rows.filter((r) => /Stop tuner/.test(r.act)).length, geom: G, errors: errs };
  console.log('SUMMARY', JSON.stringify(S));
  await b.close();
})();
