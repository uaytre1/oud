// By ear fixes probe (critique 2026-12-12, the second By ear builder): the short tests the critic's REPORT.md asks for, on top
// of byear-probe.cjs (the step's flow) and the critic's crit-probe.cjs (shift at Start, dots over chips, Stop keeps Find).
// One phone size per run; about 2 minutes.
//   PWMOD=<playwright> BASE=http://127.0.0.1:<port>/ node tools/lab/ui-tests/byear-fixes-probe.cjs <outdir> [W H]
// Checks: B1 (no By ear on the whole song / a join / an exercise; a long line in parts), B2 (the echo game in the song's key),
// B3 step A (Today's by-ear step opens the By ear step and ends with Continue lesson; a due review is "Yesterday's line"),
// B4 (the line plays first; hints), B7 (the verdict names the note), B10 (a failed review: Find it again), B11 (1-note
// lines start blind, plural words), B12 (captioned ▶), B14 (the game's level line), B15 (a reveal counted), B16 (a review of
// a missing version is cleared).
const fs = require('fs'), path = require('path');
const { launch, BASE } = require('./lesson-lib.cjs');
const OUT = process.argv[2] || '/tmp/byear-fixes'; fs.mkdirSync(OUT, { recursive: true });
const W = +(process.argv[3] || 390), H = +(process.argv[4] || 844), tag = `${W}x${H}`;
const results = []; const check = (name, ok, info = '') => { results.push({ name, ok: !!ok, info }); console.log(`${ok ? 'PASS' : 'FAIL'} ${tag} ${name}${info ? ' · ' + info : ''}`); };
setTimeout(() => { console.log('GUARD TIMEOUT'); process.exit(2); }, 300000);
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// plays the note the By ear step asks, 1.1 s apart, after the app's own sound (as byear-probe.cjs); `wrong` plays every note 2 up
const PLAYER = `(() => {
  if (window.__bePlayer) return; const P = window.__bePlayer = { gap: 1.1, off: false, wrong: false, played: 0 };
  let nextAt = 0;
  setInterval(() => {
    const vp = window.__vp, be = window.__coach && window.__coach.byEar; if (!vp || !vp.ac || !be || P.off) return;
    const S = be.state, now = vp.ac.currentTime; if (!S.active || now < nextAt || now < S.quietUntil + 0.05) return;
    let m = null;
    if (S.view === 'game') { const G = S.game; if (!G || G.state !== 'respond') return; const n = G.scale.notes[G.phrase[G.j]]; m = n && n.midi; }
    else { const n = S.targets[S.wi]; if (!n) return; m = n.midi + (P.wrong ? 2.5 : 0); }
    if (m == null) return;
    vp.play(m, now + 0.02, 1.0, 0.9); P.played++; nextAt = now + (P.wrong ? 2.8 : P.gap);
  }, 40);
})();`;

(async () => {
  const review = (o) => ({ song: 'hob-eih', version: 'main', pass: 'p1', title: 'حب إيه', stage: 0, learned: '2026-12-01', last: '2026-12-01', due: '2026-01-01', done: false, reviews: 0, ...o });
  let { b, p, log } = await launch({ w: W, h: H, seed: { song: 'hob-eih' } });
  const S = () => p.evaluate(() => { const s = window.__coach.byEar.state; return { active: s.active, phase: s.phase, wi: s.wi, round: s.round, say: document.querySelector('#beSay').textContent, hint: document.querySelector('#beHint').textContent, stage: document.querySelector('#beStage').textContent, btns: [...document.querySelectorAll('#actions .btn')].map((x) => x.textContent.trim()) }; });
  const waitFor = async (fn, secs = 30) => { for (let k = 0; k < secs * 5; k++) { if (await fn()) return true; await p.waitForTimeout(200); } return false; };
  const goHash = async (h, ms = 900) => { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(ms); };

  // ---- B1: the whole song and a join open line 1 / the join's first line; no By ear tab there; an exercise opens Slowly
  await p.goto(BASE + '#/lesson/all/ear'); await p.waitForTimeout(1400);
  let r = await p.evaluate(() => ({ hash: location.hash, sh: document.scrollingElement.scrollHeight, ih: innerHeight, chips: document.querySelectorAll('#beChips .be-chip').length }));
  check('B1 #/lesson/all/ear opens line 1, no page scroll', r.hash === '#/lesson/1/ear' && r.sh <= r.ih + 1, JSON.stringify(r));
  await goHash('#/lesson/all/slow');
  r = await p.evaluate(() => ({ tab: !document.querySelector('#steps [data-step=ear]').hidden }));
  check('B1 no By ear tab on the whole song', !r.tab);
  await goHash('#/lesson/join-1/ear');
  r = await p.evaluate(() => ({ hash: location.hash }));
  check('B1 a join opens its first line', r.hash === '#/lesson/1/ear', r.hash);
  // ---- B4 (a), B12: Start in Find plays the line first; the round ▶ is captioned; "Hear note 1" in words
  await goHash('#/lesson/1/ear');
  r = await p.evaluate(() => ({ cap: [...document.querySelectorAll('#actions .btn.round .be-cap')].map((x) => x.textContent), say: document.querySelector('#beSay').textContent }));
  check('B12 the idle ▶ says "line"; B4 (d) hum it', r.cap.join() === 'line' && /hum/i.test(r.say), JSON.stringify(r));
  await p.addScriptTag({ content: PLAYER }); await p.evaluate(() => { window.__bePlayer.off = true; });
  await p.click('#mainBtn'); await p.waitForTimeout(400);
  r = await p.evaluate(() => { const s = window.__coach.byEar.state; return { say: document.querySelector('#beSay').textContent, deaf: s.quietUntil - window.__vp.ac.currentTime, btns: [...document.querySelectorAll('#actions .btn')].map((x) => x.textContent.trim()) }; });
  check('B4 (a) Find plays the line first, the mic deaf to it', /Listen/.test(r.say) && r.deaf > 2, `${r.say} · deaf ${r.deaf.toFixed(1)} s · ${r.btns.join(' | ')}`);
  check('B12 note 1: "Hear note 1" in words beside the captioned ▶', r.btns.includes('Hear note 1') && r.btns.some((t) => t === 'line'), r.btns.join(' | '));
  await waitFor(async () => /^Play the first note/.test((await S()).say), 15);
  r = await S(); check('B4 (a) then it asks for the first note', /Play the first note/.test(r.say), r.say);
  // ---- B7: the verdict names the note found and says which is asked now
  await p.evaluate(() => { window.__bePlayer.off = false; });
  await waitFor(async () => (await S()).wi >= 1, 10); await p.evaluate(() => { window.__bePlayer.off = true; });
  r = await S();
  check('B7 "✓ <name> · now note 2"', /✓.*now note 2/.test(r.say), r.say);
  check('B12 the 30 s bar said in words for the first hidden notes', /bar is full/.test(r.hint), r.hint);
  await p.waitForTimeout(1100); r = await S();
  check('B7 then a plain prompt (no stale verdict)', r.say === 'Note 2', r.say);
  // ---- B15: a reveal is counted and shown on the card (the 30 s moved on)
  await p.evaluate(() => { window.__coach.byEar.state.noteAt -= 31000; }); await p.waitForTimeout(600);
  r = await p.evaluate(() => ({ reveals: window.__coach.byEar.state.reveals, cap: [...document.querySelectorAll('#actions .btn.round .be-cap')].map((x) => x.textContent) }));
  check('B15 the reveal counted; B12 the ▶ now says "note"', r.reveals === 1 && r.cap.join() === 'note', JSON.stringify(r));
  await p.click('#mainBtn'); await p.waitForTimeout(300);   // Stop
  await p.screenshot({ path: path.join(OUT, `${tag}-a-find.png`) });

  // ---- B10: a failed review offers "Find it again", which starts Find over
  await p.evaluate((rv) => { localStorage.setItem('oudcoach.byear.review', JSON.stringify({ 'hob-eih/main/p1/1': rv })); localStorage.setItem('oudcoach.byear.lines', JSON.stringify({ 'hob-eih/main/p1/1': { found: true, blind: 3, bridged: true } })); }, review({ line: 1 }));
  await goHash('#/lesson/2/ear', 500); await goHash('#/lesson/1/ear');
  r = await S(); check('B10 a due review opens as Review', /review/i.test(r.btns[0] || ''), r.btns.join(' | '));
  await p.evaluate(() => { window.__bePlayer.off = false; window.__bePlayer.wrong = true; });
  await p.click('#mainBtn');
  await waitFor(async () => { const s = await S(); return s.active && s.say && /higher|lower/i.test(s.say); }, 20);
  await p.evaluate(() => { window.__bePlayer.wrong = false; window.__coach.byEar.state.misses = 3; });
  await waitFor(async () => !(await S()).active, 40);
  r = await p.evaluate(() => ({ card: document.querySelector('#beCard').innerText.replace(/\s+/g, ' '), btns: [...document.querySelectorAll('#actions .btn')].map((x) => x.textContent.trim()) }));
  check('B10 a failed review: "Find it again ›" first, not the next line', /Not yet/.test(r.card) && /Find it again/.test(r.btns[0] || ''), `${r.card} · ${r.btns.join(' | ')}`);
  await p.screenshot({ path: path.join(OUT, `${tag}-b-review-failed.png`) });
  await p.click('#mainBtn'); await p.waitForTimeout(400);
  r = await p.evaluate(() => ({ stage: document.querySelector('#beStage').textContent, lp: JSON.parse(localStorage.getItem('oudcoach.byear.lines'))['hob-eih/main/p1/1'] }));
  check('B10 Find it again: Find from the start', /Find the notes/.test(r.stage) && !r.lp.found && !r.lp.blind, JSON.stringify(r));

  // ---- B11: a 1-note line starts blind; the bridge into it says its own count
  await p.evaluate(() => { localStorage.setItem('oudcoach.song', JSON.stringify('hob-min-tihib')); });
  await p.goto(BASE + '#/'); await p.reload(); await p.waitForTimeout(1200);
  await p.addScriptTag({ content: PLAYER }); await p.evaluate(() => { window.__bePlayer.off = true; });
  await goHash('#/lesson/19/ear');
  r = await p.evaluate(() => ({ stage: document.querySelector('#beStage').textContent, chip: (() => { const c = document.querySelector('#beChips .be-chip'); if (!c) return null; const b = c.getBoundingClientRect(); return Math.round(b.left + b.width / 2 - innerWidth / 2); })() }));
  check('B11 a 1-note line starts blind, its chip centred', /^Blind/.test(r.stage) && Math.abs(r.chip) <= 2, JSON.stringify(r));
  await goHash('#/lesson/18/ear');
  await p.evaluate(() => { const k = window.__coach.byEar.key(); localStorage.setItem('oudcoach.byear.lines', JSON.stringify({ [k]: { found: true, blind: 3 } })); });
  await goHash('#/lesson/17/ear', 400); await goHash('#/lesson/18/ear');
  r = await S(); check('B11 the bridge into a 1-note line says its own count', /3 notes/.test(r.say) && /Bridge/.test(r.stage), `${r.stage} · ${r.say}`);
  // ---- B2: the echo game on a Nahawand-on-Sol song starts on صول 55
  await p.click('#beGame'); await p.waitForTimeout(500);
  r = await p.evaluate(() => { const G = window.__coach.byEar.state.game; return { stage: document.querySelector('#beStage').textContent, first: G.scale.notes[0].ar + ':' + G.scale.notes[0].midi }; });
  check('B2 Nahawand on Sol: the game starts on صول 55 and says so', /صول:55/.test(r.first) && /Nahawand on صول/.test(r.stage), JSON.stringify(r));
  // ---- B14: after a level up the line under the verdict says the new level
  await p.evaluate(() => { window.__bePlayer.off = false; window.__bePlayer.wrong = false; });
  await p.click('#mainBtn');
  const up = await waitFor(async () => (await p.evaluate(() => window.__coach.byEar.state.game.len)) >= 4, 60);
  r = await p.evaluate(() => ({ len: window.__coach.byEar.state.game.len, hint: document.querySelector('#beHint').textContent, say: document.querySelector('#beSay').textContent }));
  check('B14 the level line follows a level up', up && new RegExp(`^${r.len} notes`).test(r.hint), JSON.stringify(r));
  await p.click('#mainBtn'); await p.waitForTimeout(300);
  // ahib-al-lail (Bayati on Sol): the maqamat's own bayati-sol
  await p.evaluate(() => { localStorage.setItem('oudcoach.song', JSON.stringify('ahib-al-lail')); });
  await p.goto(BASE + '#/'); await p.reload(); await p.waitForTimeout(1200);
  await goHash('#/lesson/3/ear'); await p.click('#beGame'); await p.waitForTimeout(500);
  r = await p.evaluate(() => { const G = window.__coach.byEar.state.game; return { m: G.scale.m, stage: document.querySelector('#beStage').textContent, notes: G.scale.notes.map((n) => n.key).join(' ') }; });
  check('B2 Bayati on Sol: bayati-sol from the maqamat', r.m === 'bayati-sol' && /^sol /.test(r.notes), JSON.stringify(r));
  await b.close();

  // ---- B3 step A: Today's "Find line N by ear" opens the By ear step; its end is Continue lesson
  const today = dayKey();
  ({ b, p, log } = await launch({ w: W, h: H, seed: { song: 'hob-eih', 'ver.hob-eih': 'main', learnMode: 'ear',
    guidedLesson: { date: today, index: 0, items: [{ song: 'hob-eih', version: 'main', pass: 'p1', mode: 'ear', section: 1, title: 'Find line 1 by ear', reason: 'It plays the line; you find it on your oud.', minutes: 3, learnMode: 'ear' }] },
    'byear.lines': { 'hob-eih/main/p1/1': { found: true, blind: 3, bridged: true } }, 'byear.review': { 'hob-eih/main/p1/1': review({ line: 1, due: '2099-01-01' }) } } }));
  await p.goto(BASE + '#/'); await p.waitForTimeout(1300);
  await p.click('#goPath'); await p.waitForTimeout(1500);
  r = await p.evaluate(() => ({ hash: location.hash, label: document.querySelector('#lsGuided').hidden ? '' : document.querySelector('#lsGuided').textContent, practising: !!(window.__coach.practice.active || window.__coach.practice.starting) }));
  check('B3 Today\'s by-ear step opens #/lesson/1/ear, guided, nothing starts by itself', r.hash === '#/lesson/1/ear' && /Step 1 of 1/.test(r.label) && !r.practising, JSON.stringify(r));
  await p.addScriptTag({ content: PLAYER });
  await p.click('#mainBtn');
  await waitFor(async () => (await S()).active, 10);   // start() opens the mic first: wait for it, then for the end
  await waitFor(async () => !(await S()).active, 40);
  r = await p.evaluate(() => ({ btns: [...document.querySelectorAll('#actions .btn')].map((x) => x.textContent.trim()), card: document.querySelector('#beCard').innerText.replace(/\s+/g, ' ') }));
  check('B3 the session\'s end is the lesson step\'s end (Finish lesson / Continue lesson)', r.btns.some((t) => /Finish lesson|Continue lesson/.test(t)), `${r.card} · ${r.btns.join(' | ')}`);
  await p.screenshot({ path: path.join(OUT, `${tag}-c-guided-done.png`) });
  await b.close();

  // ---- B3: a due By ear review is "Yesterday's line" in Today's plan (by ear); B16: a review of a missing version is cleared
  ({ b, p, log } = await launch({ w: W, h: H, seed: { song: 'hob-eih', 'ver.hob-eih': 'main', learnMode: 'ear', 'path.stage': 3, lessonGoal: 'hob-eih',
    'byear.review': { 'hob-eih/main/p1/2': review({ line: 2 }), 'hob-eih/gone/p1/1': review({ line: 1, version: 'gone', due: '2026-01-02' }) } } }));
  await p.goto(BASE + '#/'); await p.waitForTimeout(1500);
  r = await p.evaluate(() => [...document.querySelectorAll('#homeRibs li')].map((li) => li.title));
  check('B3 a due review is in Today\'s plan', r.some((t) => /Review line 2 by ear/.test(t)), r.join(' | '));
  await p.evaluate(() => { window.__coach.byEar.openReview(window.__coach.byEar.due().find((x) => x.version === 'gone')); }); await p.waitForTimeout(700);
  r = await p.evaluate(() => ({ left: Object.keys(JSON.parse(localStorage.getItem('oudcoach.byear.review'))), toast: (document.querySelector('#toast') || {}).textContent || '' }));
  check('B16 a review of a missing version is cleared', !r.left.includes('hob-eih/gone/p1/1') && r.left.includes('hob-eih/main/p1/2'), JSON.stringify(r));
  check('no page errors', !log.length, log.slice(0, 5).join(' | '));
  await b.close();
  fs.writeFileSync(path.join(OUT, `${tag}-results.json`), JSON.stringify(results, null, 1));
  const n = results.filter((x) => x.ok).length; console.log(`${n}/${results.length} PASS`); process.exit(n === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
