// By ear step probe (the By ear builder, 2026-12-12): drives #/lesson/<line>/ear in a phone-size Chromium with the virtual
// player (lesson-vp.js) as the mic, playing what the By ear step asks (or a wrong note first), and checks:
//   find (higher / lower / right, the Hint steps, the 30 s reveal), blind x3 with a 1.2 s peek, the bridge, the spaced
//   review (Today's card -> review -> next date), the maqam echo game, and the layout at 320 x 568 (no page scroll).
// usage: PWMOD=<playwright> BASE=http://127.0.0.1:8941/ node tools/lab/ui-tests/byear-probe.cjs <outdir> [reveal]
//   reveal: also waits 31 s on one hidden note (the 30 s reveal)
const fs = require('fs'), path = require('path');
const { launch, BASE } = require('./lesson-lib.cjs');
const OUT = process.argv[2] || '/tmp/byear'; fs.mkdirSync(OUT, { recursive: true });
const REVEAL = process.argv.includes('reveal');
const results = []; const check = (name, ok, info = '') => { results.push({ name, ok: !!ok, info }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${info ? ' · ' + info : ''}`); };

// the By ear player: plays the note asked (line) or the phrase's next note (game) with the app's own oud, 1.1 s apart
const PLAYER = `(() => {
  if (window.__bePlayer) return; const P = window.__bePlayer = { gap: 1.1, wrongAt: new Set(), done: new Set(), off: false, played: [], lastAt: -9 };
  let nextAt = 0;
  setInterval(() => {
    const vp = window.__vp, be = window.__coach && window.__coach.byEar; if (!vp || !vp.ac || !be || P.off) return;
    const S = be.state, now = vp.ac.currentTime; if (!S.active || now < nextAt || now < S.quietUntil + 0.05) return;
    let m = null, tag = '', prev = null;
    if (S.view === 'game') { const G = S.game; if (!G || G.state !== 'respond') return; const n = G.scale.notes[G.phrase[G.j]]; m = n && n.midi; tag = 'g' + G.done + ':' + G.j; prev = G.j ? G.scale.notes[G.phrase[G.j - 1]].midi : null; }
    else { const n = S.targets[S.wi]; if (!n) return; m = n.midi; tag = S.phase + S.round + ':' + S.wi; prev = S.wi ? S.targets[S.wi - 1].midi : null; }
    if (m == null) return;
    // a wrong note comes after a longer pause (the synthesized picks 1.1 s apart trip the listener's knock gate; a weak note
    // is never a slip, so the wrong one must be heard as a pick)
    if (P.wrongAt.has(tag) && !P.done.has(tag)) { if (now < P.lastAt + 2.6) return; P.done.add(tag); m += prev != null && Math.abs(m + 2 - prev) < 0.6 ? -2 : 2; }   // never the note before (that is "again", not a slip)
    P.lastAt = now;
    vp.play(m, now + 0.02, 1.0, 0.9); P.played.push({ tag, m }); nextAt = now + P.gap;
  }, 40);
})();`;

(async () => {
  const { b, p, log } = await launch({ w: 390, h: 844, seed: { song: 'hob-eih' } });
  const st = () => p.evaluate(() => { const S = window.__coach.byEar.state; return { active: S.active, phase: S.phase, round: S.round, wi: S.wi, n: S.targets.length, view: S.view, misses: S.misses, peeks: S.peeks, say: document.querySelector('#beSay').textContent, stage: document.querySelector('#beStage').textContent }; });
  const waitFor = async (fn, secs = 30) => { for (let k = 0; k < secs * 5; k++) { if (await fn()) return true; await p.waitForTimeout(200); } return false; };
  await p.goto(BASE + '#/lesson/1/ear'); await p.waitForTimeout(1200);
  await p.addScriptTag({ content: PLAYER });
  // 1. the idle screen
  const idle = await p.evaluate(() => ({ tabs: [...document.querySelectorAll('#steps button')].map((x) => x.textContent.trim()), panel: !document.querySelector('#byEar').hidden,
    big: getComputedStyle(document.querySelector('#big')).display, chips: [...document.querySelectorAll('#beChips .be-chip')].map((c) => c.textContent.trim()),
    shape: !!document.querySelector('#beShape svg'), btn: document.querySelector('#mainBtn') && document.querySelector('#mainBtn').textContent.trim() }));
  check('fourth tab "By ear"', idle.tabs.some((t) => /By ear/.test(t)), idle.tabs.join(' | '));
  check('idle: panel shown, note card hidden', idle.panel && idle.big === 'none');
  check('idle: only the first note named', idle.chips.length > 2 && idle.chips[0] !== '?' && idle.chips.slice(1).every((c) => c === '?'), idle.chips.join(' '));
  check('idle: contour drawn, Start', idle.shape && /Start by ear/.test(idle.btn), idle.btn);
  await p.screenshot({ path: path.join(OUT, '01-idle-390.png') });
  // 2. find: a wrong note first on note 2 (higher / lower), then the right one
  await p.evaluate(() => { window.__bePlayer.wrongAt.add('find1:1'); window.__bePlayer.off = true; });
  await p.click('#mainBtn');
  await waitFor(async () => (await st()).active, 10);
  // the Hint steps on note 2 (before the player starts)
  await waitFor(async () => (await st()).wi >= 0, 2);
  await p.evaluate(() => { window.__bePlayer.off = false; });
  await waitFor(async () => (await st()).wi >= 1, 10);
  await p.evaluate(() => { window.__bePlayer.off = true; });
  const hints = [];
  for (let k = 0; k < 4; k++) { const lbl = await p.evaluate(() => document.querySelector('#beHintBtn') && document.querySelector('#beHintBtn').textContent.trim()); hints.push(lbl); await p.click('#beHintBtn'); await p.waitForTimeout(300); hints.push(await p.evaluate(() => document.querySelector('#beHint').textContent.trim() + (document.querySelector('#beNeck svg') ? ' [neck]' : ''))); }
    // critique B4: hear the step -> how far in the scale -> string -> finger (with the neck)
  check('Hint steps: hear the step -> how far -> string -> finger', /hear the step/i.test(hints[0]) && /how far/i.test(hints[2]) && /(up|down|same).*(in|again)/i.test(hints[3]) && /string/i.test(hints[4]) && /^String \d$/.test(hints[5]) && /finger/i.test(hints[6]) && /\[neck\]/.test(hints[7]), hints.join(' / '));
  await p.screenshot({ path: path.join(OUT, '02-find-hint-390.png') });
  await p.waitForTimeout(1600);   // the hint's sound is over (the mic is deaf to it)
  await p.evaluate(() => { window.__bePlayer.off = false; });
  let sawWrong = '';
  await waitFor(async () => { const s = await st(); if (/higher|lower/i.test(s.say)) sawWrong = s.say; return s.wi >= 2 || s.phase !== 'find'; }, 15);
  check('a wrong note: higher / lower, not right', /higher|lower/i.test(sawWrong), sawWrong);
  await p.screenshot({ path: path.join(OUT, '03-find-390.png') });
  const okBlind = await waitFor(async () => (await st()).phase === 'blind', 60);
  check('find -> blind by itself', okBlind, JSON.stringify(await st()));
  // 3. blind: a peek shows the names for about 1.2 s
  await p.evaluate(() => { window.__bePlayer.off = true; });
  await p.waitForTimeout(500);
  await p.click('#bePeek');
  await p.waitForTimeout(250);
  const during = await p.evaluate(() => [...document.querySelectorAll('#beChips .be-chip')].filter((c) => c.textContent.trim() !== '?').length);
  await p.screenshot({ path: path.join(OUT, '04-blind-peek-390.png') });
  await p.waitForTimeout(1300);
  const after = await p.evaluate(() => [...document.querySelectorAll('#beChips .be-chip')].filter((c) => c.textContent.trim() !== '?').length);
  const n1 = (await st()).n;
  check('peek: names shown, then hidden after 1.2 s', during === n1 && after < n1, `${during} -> ${after} of ${n1}`);
  await p.evaluate(() => { window.__bePlayer.off = false; });
  const okBridge = await waitFor(async () => { const s = await st(); return s.phase === 'bridge' || !s.active; }, 120);
  const sb = await st();
  check('blind x3 -> bridge', okBridge && sb.phase === 'bridge', JSON.stringify(sb));
  await p.screenshot({ path: path.join(OUT, '05-bridge-390.png') });
  await waitFor(async () => !(await st()).active, 30);
  const done = await p.evaluate(() => ({ card: document.querySelector('#beCard').innerText.replace(/\s+/g, ' ').trim(), rv: JSON.parse(localStorage.getItem('oudcoach.byear.review') || '{}'),
    btn: [...document.querySelectorAll('#actions .btn')].map((x) => x.textContent.trim()), tabOk: document.querySelector('#steps [data-step=ear]').classList.contains('ok') }));
  const item = Object.values(done.rv)[0] || {};
  const tomorrow = (() => { const d = new Date(); d.setDate(d.getDate() + 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })();
  check('learned: card, review tomorrow, tab ticked', /learned by ear/.test(done.card) && item.due === tomorrow && item.stage === 0 && done.tabOk, `${done.card} · due ${item.due} · ${done.btn.join(' | ')}`);
  await p.screenshot({ path: path.join(OUT, '06-learned-390.png') });
  // 4. the review: due today -> Today's card -> one blind round -> next date in 3 days
  await p.evaluate(() => { const k = 'oudcoach.byear.review', r = JSON.parse(localStorage.getItem(k)); for (const x of Object.values(r)) x.due = '2026-01-01'; localStorage.setItem(k, JSON.stringify(r)); });
  await p.evaluate(() => { location.hash = '#/'; });
  await p.waitForTimeout(900);
  const card = await p.evaluate(() => { const b = document.querySelector('#homeReview'); return { shown: !!b && !b.hidden, text: b ? b.innerText.replace(/\s+/g, ' ').trim() : '' }; });
  check('Today: review card shown when due', card.shown && /Review by ear/.test(card.text), card.text);
  await p.screenshot({ path: path.join(OUT, '07-today-review-390.png') });
  await p.click('#homeReview'); await p.waitForTimeout(900);
  const rs = await p.evaluate(() => ({ hash: location.hash, btn: document.querySelector('#mainBtn') && document.querySelector('#mainBtn').textContent.trim(), stage: document.querySelector('#beStage').textContent }));
  check('the card opens the line in Review', /ear$/.test(rs.hash) && /review/i.test(rs.btn), `${rs.hash} · ${rs.btn} · ${rs.stage}`);
  await p.addScriptTag({ content: PLAYER });
  await p.click('#mainBtn');
  await waitFor(async () => (await st()).active, 10);
  await waitFor(async () => !(await st()).active, 60);
  const rv2 = await p.evaluate(() => ({ card: document.querySelector('#beCard').innerText.replace(/\s+/g, ' ').trim(), rv: Object.values(JSON.parse(localStorage.getItem('oudcoach.byear.review'))) }));
  check('review passed -> stage 1, due in 3 days', rv2.rv[0].stage === 1 && /passed/i.test(rv2.card) && /3 days/.test(rv2.card), rv2.card);
  await p.screenshot({ path: path.join(OUT, '08-review-done-390.png') });
  // 5. the maqam echo game
  await p.click('#beGameBtn'); await p.waitForTimeout(500);
  const g0 = await p.evaluate(() => ({ stage: document.querySelector('#beStage').textContent, btn: document.querySelector('#mainBtn').textContent.trim(), beads: document.querySelectorAll('#beChips .be-chip').length }));
  check('game: maqam named, 3 beads, Start', /Call and response · Bayati/.test(g0.stage) && g0.beads === 3 && /Start the game/.test(g0.btn), `${g0.stage} · ${g0.beads} · ${g0.btn}`);
  await p.screenshot({ path: path.join(OUT, '09-game-idle-390.png') });
  await p.evaluate(() => { window.__bePlayer.wrongAt.add('g0:1'); });
  await p.click('#mainBtn');
  let gameWrong = '';
  const lv = await waitFor(async () => { const g = await p.evaluate(() => { const G = window.__coach.byEar.state.game; return { done: G.done, len: G.len, say: document.querySelector('#beSay').textContent }; }); if (/higher|lower/i.test(g.say)) gameWrong = g.say; return g.done >= 3; }, 60);
  const g1 = await p.evaluate(() => { const G = window.__coach.byEar.state.game; return { done: G.done, len: G.len, streak: G.streak, phrase: G.phrase.length, scale: G.scale.notes.map((n) => n.ar).join(' ') }; });
  check('game: phrases played back, a wrong note told, level goes up after 2 clean', lv && /higher|lower/i.test(gameWrong) && g1.len === 4, `${JSON.stringify(g1)} · ${gameWrong}`);
  await p.screenshot({ path: path.join(OUT, '10-game-390.png') });
  await p.click('#mainBtn');   // Stop
  // 6. 320 x 568: the idle and a running find screen, no page scroll
  await p.setViewportSize({ width: 320, height: 568 });
  await p.evaluate(() => { localStorage.removeItem('oudcoach.byear.lines'); location.hash = '#/lesson/2/ear'; });
  await p.waitForTimeout(900);
  const small = await p.evaluate(() => ({ sh: document.scrollingElement.scrollHeight, ih: innerHeight, foot: Math.round(document.querySelector('.lesson-foot').getBoundingClientRect().bottom),
    btns: [...document.querySelectorAll('#actions .btn')].map((x) => { const r = x.getBoundingClientRect(); return `${x.textContent.trim()}:${Math.round(r.width)}x${Math.round(r.height)}`; }) }));
  check('320x568 idle: no page scroll, foot on screen', small.sh <= small.ih + 1 && small.foot <= small.ih, JSON.stringify(small));
  await p.screenshot({ path: path.join(OUT, '11-idle-320.png') });
  await p.evaluate(() => { window.__bePlayer.off = true; });
  await p.click('#mainBtn'); await p.waitForTimeout(600);
  await p.evaluate(() => { window.__bePlayer.off = false; }); await waitFor(async () => (await st()).wi >= 1, 10);
  await p.evaluate(() => { window.__bePlayer.off = true; });
  await p.click('#beHintBtn'); await p.click('#beHintBtn'); await p.click('#beHintBtn'); await p.waitForTimeout(400);
  const small2 = await p.evaluate(() => ({ sh: document.scrollingElement.scrollHeight, ih: innerHeight, btns: [...document.querySelectorAll('#actions .btn')].map((x) => { const r = x.getBoundingClientRect(); return `${x.textContent.trim()}:${Math.round(r.width)}x${Math.round(r.height)}@${Math.round(r.right)}`; }) }));
  check('320x568 find with the neck: no page scroll, buttons >= 44 px, inside the screen', small2.sh <= small2.ih + 1 && small2.btns.every((s) => { const m = /:(\d+)x(\d+)@(\d+)/.exec(s); return +m[2] >= 44 && +m[3] <= 320; }), JSON.stringify(small2));
  await p.screenshot({ path: path.join(OUT, '12-find-neck-320.png') });
  // 7. the 30 s reveal (optional, 31 s)
  if (REVEAL) {
    await p.waitForTimeout(31000);
    const rev = await p.evaluate(() => ({ say: document.querySelector('#beSay').textContent, trust: !!document.querySelector('#beTrust'), named: document.querySelector('#beChips .be-chip.now') && document.querySelector('#beChips .be-chip.now').textContent.trim() }));
    check('after 30 s the note shows itself, "I played it" offered', /Here it is/.test(rev.say) && rev.trust && rev.named !== '?', JSON.stringify(rev));
    await p.screenshot({ path: path.join(OUT, '13-reveal-320.png') });
  }
  await p.click('#mainBtn');
  // 8. leaving the step: the other steps are as before
  await p.evaluate(() => { location.hash = '#/lesson/1/slow'; }); await p.waitForTimeout(700);
  const slow = await p.evaluate(() => ({ panel: getComputedStyle(document.querySelector('#byEar')).display, big: getComputedStyle(document.querySelector('#big')).display, btn: document.querySelector('#mainBtn').textContent.trim() }));
  check('Slowly unchanged after By ear', slow.panel === 'none' && slow.big !== 'none' && /Start/.test(slow.btn), JSON.stringify(slow));
  check('no page errors', !log.length, log.slice(0, 5).join(' | '));
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(results, null, 1));
  console.log(`${results.filter((r) => r.ok).length}/${results.length} PASS`);
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
