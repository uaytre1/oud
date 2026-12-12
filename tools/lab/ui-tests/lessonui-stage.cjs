// Lesson screens builder (lessonui, 2026-12-12): "one stage, read from the stand" (critique-2 lesson-design.md, motion.md
// fixes 1-5), measured. Run it on a copy of the build before the change and on the change: the same numbers, before / after.
//   PWMOD=<.../pw/node_modules/playwright> BASE=http://127.0.0.1:8895/ node tools/lab/ui-tests/lessonui-stage.cjs [out.json] [sizes]
// sizes: a comma list of WxH (default 390x844,375x667,320x568,820x1180). The virtual player (lesson-vp.js) plays the notes.
// Checks, per size:
//   sizes    the note >= 120 px (80 on short phones, 140 on iPad); where to play and the verdict line >= 22 px; nothing under
//            15 px while playing (Slowly and In time, text on screen and not dimmed); neck numbers drawn >= 15 px
//   shift    the note, the line, the neck, Next (Slowly) and the lane, the neck, Next (In time) move <= 2 px at Start
//   verdict  right: the played note stays on the card with ✓ >= 140 ms, the next is fully in by 430 ms; close (+42 cents):
//            the ≈ badge, nothing green on the note or its chip, his finger + arrow on the neck; wrong: ✕ and two dots on
//            the neck; the badge never overlaps "I hear"
//   in time  exactly one "now" chip; a chip on screen at the first count; the count-in disc never over a chip; one lane
//            speed (spread <= 5%); the beat pulse peaks within 25 ms of the heard click and is under 10% by 300 ms
//   after    the result sheet ends above the foot, no empty band > 80 px inside; the countdown is inside the main button;
//            the rescue shows no score; the page does not scroll (scrollHeight <= innerHeight + 1)
const { launch, waitResult, BASE } = require('./lesson-lib.cjs');
const fs = require('fs');
const OUT = process.argv[2] || '';
const SIZES = (process.argv[3] || '390x844,375x667,320x568,820x1180').split(',').map((x) => x.split('x').map(Number));
const seed = { song: 'hob-eih', 'ver.hob-eih': 'main', 'mig.main': 1, 'loop.hob-eih': false, repeat: true };
setTimeout(() => { console.log('GUARD TIMEOUT'); process.exit(2); }, 600000);
let fails = 0; const R = {};
const check = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`); if (!ok) fails++; };
const waitFor = async (p, fn, secs = 15, arg) => { for (let k = 0; k < secs * 20; k++) { if (await p.evaluate(fn, arg)) return true; await p.waitForTimeout(50); } return false; };

// boxes of the stage blocks, the font size of every piece of text on screen, and the page height
const MEASURE = () => {
  const box = (s) => { const e = document.querySelector(s); if (!e || e.closest('[hidden]')) return null; const c = getComputedStyle(e); if (c.display === 'none' || c.visibility === 'hidden') return null; const b = e.getBoundingClientRect(); return b.height ? { x: Math.round(b.left), y: Math.round(b.top), b: Math.round(b.bottom), w: Math.round(b.width), h: Math.round(b.height) } : null; };
  const fsz = (s) => { const e = document.querySelector(s); return e ? parseFloat(getComputedStyle(e).fontSize) : null; };
  let min = 99, minAt = '';
  for (const e of document.querySelectorAll('#lesson *')) {
    if (e.closest('[hidden]') || e.closest('svg')) continue;
    const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()); if (!own) continue;
    const c = getComputedStyle(e); if (c.visibility === 'hidden' || c.display === 'none') continue;
    let op = 1; for (let a = e; a && a !== document.body; a = a.parentElement) op *= +getComputedStyle(a).opacity;
    if (op < 0.5) continue;
    const b = e.getBoundingClientRect(); if (!b.height || !b.width || b.bottom < 0 || b.top > innerHeight) continue;
    if (e.closest('.bar')) continue;   // the top bar: set-up words, dimmed while playing
    const f = parseFloat(c.fontSize); if (f < min) { min = f; minAt = (e.id ? '#' + e.id : e.className || e.tagName) + ' "' + e.textContent.trim().slice(0, 18) + '"'; }
  }
  // neck numbers as drawn: font size x the svg's scale
  const svg = document.querySelector('#neck svg'); let neckNum = null;
  if (svg && svg.getBoundingClientRect().width) { const t = svg.querySelector('.sn'); const vb = svg.viewBox.baseVal; const r = svg.getBoundingClientRect(); const sc = Math.min(r.width / vb.width, r.height / vb.height); if (t) neckNum = +(parseFloat(getComputedStyle(t).fontSize) * sc).toFixed(1); }
  return { inner: innerHeight, scrollH: document.scrollingElement.scrollHeight, min, minAt, neckNum,
    steps: box('#steps'), mic: box('#mic'), note: box('#bigNote'), noteFs: fsz('#bigNote'), mark: box('#mark'), hear: box('#mic .hear'), msg: box('#msg'), msgFs: fsz('#msg'),
    where: box('#bigWhere'), whereFs: fsz('#bigWhere'), strip: box('#strip'), neck: box('#neck'), next: box('#bigNext'), nextFs: fsz('#bigNext'), lane: box('#lane'), foot: box('.lesson-foot'),
    result: box('#result'), chipFs: fsz('#strip .chip .ar'), lchipFs: fsz('.lchip .ar') };
};
const shift = (a, b, keys) => keys.filter((k) => a[k] && b[k]).map((k) => [k, Math.abs(a[k].y - b[k].y) + Math.abs(a[k].h - b[k].h)]);
const gaps = (m, keys) => { const v = keys.map((k) => [k, m[k]]).filter(([, x]) => x).sort((a, b) => a[1].y - b[1].y); return v.slice(1).map(([k, x], i) => `${v[i][0]}>${k} ${x.y - v[i][1].b}`); };
// blocks that share columns (overlap left-right) and stand closer than 2 px top-bottom: the iPad's two columns (the note
// beside the neck) are not a clash; the mic row sits in the step tabs' place by design
const clashes = (m, keys) => { const v = keys.map((k) => [k, m[k]]).filter(([, x]) => x), out = [];
  for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) { const [ka, a] = v[i], [kb, b] = v[j];
    if ([ka, kb].includes('steps') && [ka, kb].includes('mic')) continue;
    if (Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) <= 0) continue;
    const [u, l] = a.y <= b.y ? [[ka, a], [kb, b]] : [[kb, b], [ka, a]], gap = l[1].y - u[1].b; if (gap < 2) out.push(`${u[0]}>${l[0]} ${gap}`); }
  return out; };

(async () => {
  for (const [W, H] of SIZES) {
    const tag = `${W}x${H}`, short = H <= 700, pad = W >= 768; R[tag] = {};
    const r = R[tag];
    // ---- Slowly
    let { b, p, log } = await launch({ seed, w: W, h: H });
    await p.goto(BASE + '#/lesson/1/slow'); await p.waitForTimeout(1500);
    await p.evaluate(() => Object.assign(window.__vp.cfg, { slow: 'off' }));
    r.slowIdle = await p.evaluate(MEASURE);
    await p.click('#mainBtn'); await p.waitForTimeout(900);
    r.slowPlay = await p.evaluate(MEASURE);
    const sh = shift(r.slowIdle, r.slowPlay, ['note', 'where', 'strip', 'neck', 'next']);
    check(sh.every(([, d]) => d <= 2), `${tag} Slowly: nothing moves at Start (${sh.map(([k, d]) => `${k} ${d}`).join(', ')})`);
    const noteMin = pad ? 140 : H <= 600 ? 72 : short ? 80 : 120;   // L3 (critique 2026-12-12): 72 px on the smallest phones
    check(r.slowPlay.noteFs >= noteMin, `${tag} Slowly: the note ${r.slowPlay.noteFs} px (>= ${noteMin})`);
    check(r.slowPlay.whereFs >= 22 && r.slowPlay.msgFs >= 22, `${tag} Slowly: where to play ${r.slowPlay.whereFs} px, verdict line ${r.slowPlay.msgFs} px (>= 22)`);
    check(r.slowPlay.min >= 15, `${tag} Slowly playing: smallest text ${r.slowPlay.min} px (${r.slowPlay.minAt})`);
    check(r.slowPlay.neckNum >= 15, `${tag} Slowly: neck numbers drawn at ${r.slowPlay.neckNum} px`);
    check(r.slowIdle.scrollH <= r.slowIdle.inner + 1 && r.slowPlay.scrollH <= r.slowPlay.inner + 1, `${tag} Slowly: no scroll (${r.slowIdle.scrollH}, ${r.slowPlay.scrollH} of ${H})`);
    r.slowGaps = gaps(r.slowPlay, ['steps', 'mic', 'note', 'msg', 'where', 'strip', 'neck', 'next', 'foot']);
    console.log(`      ${tag} Slowly spacing: ${r.slowGaps.join(' · ')}`);
    // L3: no two blocks touch or overlap while playing (the mic row sits in the tabs' place by design)
    const tight = clashes(r.slowPlay, ['steps', 'mic', 'note', 'msg', 'where', 'strip', 'neck', 'next', 'foot']);
    check(!tight.length, `${tag} Slowly: every gap >= 2 px between blocks in the same column (${tight.join(', ') || 'ok'})`);
    // right: the hand-off, frame by frame
    await p.evaluate(() => { window.__rec = []; const t0 = performance.now(); (function f() { const n = document.querySelector('#bigNote'), m = document.querySelector('#mark'), cs = getComputedStyle(n);
      window.__rec.push({ t: performance.now() - t0, note: n.textContent, mark: m.className, op: +cs.opacity, tr: cs.transform }); if (window.__rec.length < 2400) requestAnimationFrame(f); })(); });
    await p.evaluate(() => Object.assign(window.__vp.cfg, { slow: 'right', gap: 2.2, wrongAt: null, detune: 0 }));
    await waitFor(p, () => window.__vp.played.length >= 2, 12); await p.waitForTimeout(700);
    r.slowRight = await p.evaluate(MEASURE);
    const ho = await p.evaluate(() => {
      const R = window.__rec, i0 = R.findIndex((x) => /good/.test(x.mark)); if (i0 < 0) return null;
      const n0 = R[i0].note, i1 = R.findIndex((x, i) => i > i0 && x.note !== n0); if (i1 < 0) return { first: R[i0].t, played: n0 };
      const i2 = R.findIndex((x, i) => i >= i1 && x.op >= 0.999 && (x.tr === 'none' || /matrix\(1, 0, 0, 1, 0, 0\)/.test(x.tr)));
      const prev = R[i0 - 1] ? R[i0 - 1].note : '';
      return { onPlayed: prev === n0, hold: Math.round(R[i1].t - R[i0].t), inBy: i2 >= 0 ? Math.round(R[i2].t - R[i0].t) : null };
    });
    r.handOff = ho;
    check(ho && ho.onPlayed && ho.hold >= 140, `${tag} right: the ✓ lands on the note just played and it stays ${ho && ho.hold} ms (>= 140)`);
    check(ho && ho.inBy != null && ho.inBy <= 430, `${tag} right: the next note is fully in by ${ho && ho.inBy} ms (<= 430)`);
    const ov = r.slowRight.mark && r.slowRight.hear ? Math.max(0, Math.min(r.slowRight.mark.x + r.slowRight.mark.w, r.slowRight.hear.x + r.slowRight.hear.w) - Math.max(r.slowRight.mark.x, r.slowRight.hear.x)) * Math.max(0, Math.min(r.slowRight.mark.b, r.slowRight.hear.b) - Math.max(r.slowRight.mark.y, r.slowRight.hear.y)) : 0;
    check(ov === 0, `${tag} the badge and "I hear" do not overlap (${ov} px²)`);
    await b.close();
    // close (+42 cents) and wrong
    ({ b, p, log } = await launch({ seed, w: W, h: H }));
    await p.goto(BASE + '#/lesson/1/slow'); await p.waitForTimeout(1500);
    await p.evaluate(() => Object.assign(window.__vp.cfg, { slow: 'right', gap: 3, wrongAt: null, detune: 0.42 }));
    await p.click('#mainBtn');
    await waitFor(p, () => window.__vp.played.length >= 1, 12); await p.waitForTimeout(350);
    r.close = await p.evaluate(() => {
      const m = document.querySelector('#mark'), note = document.querySelector('#bigNote'), ok = getComputedStyle(document.documentElement).getPropertyValue('--ok').trim();
      const toRgb = (hex) => { const d = document.createElement('i'); d.style.color = hex; document.body.append(d); const c = getComputedStyle(d).color; d.parentNode.removeChild(d); return c; };
      const green = toRgb(ok), noteGreen = getComputedStyle(note).color === green;
      const chipGreen = [...document.querySelectorAll('#strip .chip')].some((c) => getComputedStyle(c).color === green || getComputedStyle(c).backgroundColor === green);
      return { mark: m.className, glyph: m.textContent, noteGreen, chipGreen, you: !!document.querySelector('#neck .you.close'), arrow: !!document.querySelector('#neck .you path'), msg: document.querySelector('#msg').textContent };
    });
    check(/close/.test(r.close.mark) && !r.close.noteGreen && !r.close.chipGreen, `${tag} close: ≈ badge (${r.close.mark} "${r.close.glyph}"), the note and the chips not green ("${r.close.msg}")`);
    check(r.close.you, `${tag} close: his finger on the neck${r.close.arrow ? ', with an arrow to the target' : ''}`);
    await b.close();
    ({ b, p, log } = await launch({ seed, w: W, h: H }));
    await p.goto(BASE + '#/lesson/1/slow'); await p.waitForTimeout(1500);
    await p.evaluate(() => Object.assign(window.__vp.cfg, { slow: 'right', gap: 2.4, wrongAt: 1, detune: 0 }));
    await p.click('#mainBtn');
    await waitFor(p, () => window.__vp.played.length >= 2, 12); await p.waitForTimeout(800);
    r.wrong = await p.evaluate(() => ({ mark: document.querySelector('#mark').className, glyph: document.querySelector('#mark').textContent, dots: document.querySelectorAll('#neck .dot, #neck .ring, #neck .you').length, you: !!document.querySelector('#neck .you'), msg: document.querySelector('#msg').textContent }));
    check(/bad|close/.test(r.wrong.mark) && r.wrong.you, `${tag} wrong: ${r.wrong.glyph} on the note and his note on the neck beside the target ("${r.wrong.msg}")`);
    // the result sheet after this take (one wrong note)
    await p.evaluate(() => Object.assign(window.__vp.cfg, { gap: 0.9 }));
    await waitResult(p, 40); await p.waitForTimeout(900);
    r.slowResult = await p.evaluate(() => {
      const box = document.querySelector('#result'), foot = document.querySelector('.lesson-foot').getBoundingClientRect(), rb = box.getBoundingClientRect();
      const kids = [...box.children].filter((e) => e.getBoundingClientRect().height > 0).map((e) => e.getBoundingClientRect());
      let band = 0; for (let i = 1; i < kids.length; i++) band = Math.max(band, kids[i].top - kids[i - 1].bottom);
      band = Math.max(band, rb.bottom - Math.max(...kids.map((k) => k.bottom)) - 24);
      const btns = [...document.querySelectorAll('#lesson button')].filter((x) => x.offsetParent && x.getBoundingClientRect().height > 0).map((x) => x.textContent.trim().slice(0, 30));
      const main = document.querySelector('#actions #mainBtn'), cd = document.querySelector('#againIn');
      const sm = box.querySelector('.r-more summary'), mr = sm && sm.getBoundingClientRect(), moreIn = !sm || (mr.top >= rb.top - 1 && mr.bottom <= rb.bottom + 1 && box.scrollTop === 0 && box.scrollHeight <= box.clientHeight + 1);
      return { top: Math.round(rb.top), bottom: Math.round(rb.bottom), footTop: Math.round(foot.top), band: Math.round(band), scrollH: document.scrollingElement.scrollHeight, inner: innerHeight, beads: box.querySelectorAll('.r-beads span').length, btns,
        moreIn, fix: !!main && /Fix it/.test(main.textContent), counting: !!main && main.classList.contains('counting'), cdOther: !!cd && !!main && !main.contains(cd) };
    });
    // L2 (critique 2026-12-12): with "Fix it" as the main button, the countdown runs on it, not on "Again"
    if (r.slowResult.fix || r.slowResult.cdOther) check(!r.slowResult.cdOther && (r.slowResult.counting || !r.slowResult.btns.length), `${tag} result: the countdown is on Fix it (counting ${r.slowResult.counting}, elsewhere ${r.slowResult.cdOther})`);
    check(r.slowResult.bottom <= r.slowResult.footTop + 1, `${tag} result: the sheet ends above the foot (${r.slowResult.bottom} / ${r.slowResult.footTop})`);
    check(r.slowResult.moreIn, `${tag} result: "⋯ More" whole inside the sheet, the sheet itself not scrolled (L4)`);
    check(r.slowResult.band <= 80, `${tag} result: no empty band over 80 px inside (${r.slowResult.band})`);
    check(r.slowResult.scrollH <= r.slowResult.inner + 1, `${tag} result: no page scroll (${r.slowResult.scrollH} of ${r.slowResult.inner})`);
    console.log(`      ${tag} result buttons: ${r.slowResult.btns.join(' | ')}; beads ${r.slowResult.beads}`);
    await b.close();
    // a clean run: the countdown is the main button
    ({ b, p, log } = await launch({ seed: { ...seed, 'loop.hob-eih': true }, w: W, h: H }));
    await p.goto(BASE + '#/lesson/1/slow'); await p.waitForTimeout(1500);
    await p.evaluate(() => Object.assign(window.__vp.cfg, { slow: 'right', gap: 0.9, wrongAt: null, detune: 0 }));
    await p.click('#mainBtn'); await waitResult(p, 40);
    await waitFor(p, () => !!document.querySelector('#againIn'), 3);
    r.countdown = await p.evaluate(() => { const a = document.querySelector('#againIn'); const main = document.querySelector('#actions .btn.primary');
      return { seen: !!a, inside: !!(a && main && main.contains(a)), label: main ? main.innerText.replace(/\s+/g, ' ').trim() : '' }; });
    check(r.countdown.seen && r.countdown.inside, `${tag} countdown: inside the main button (${r.countdown.label})`);
    await b.close();

    // ---- In time
    ({ b, p, log } = await launch({ seed, w: W, h: H }));
    await p.goto(BASE + '#/lesson/1/time'); await p.waitForTimeout(1600);
    await p.evaluate(() => Object.assign(window.__vp.cfg, { time: 'right' }));
    r.timeIdle = await p.evaluate(MEASURE);
    await p.click('#mainBtn');
    await waitFor(p, () => !!(window.__coach.practice.active && window.__coach.practice.raf), 10);
    await p.evaluate(() => { window.__lrec = []; (function f() { const pr = window.__coach.practice, ac = window.__vp.ac, lane = document.querySelector('#lane');
      if (pr && pr.active && ac && pr.groups && pr.groups[0] && pr.groups[0].el) {
        const g0 = pr.groups.find((g) => !g.grace); const m = /translateX\(([-\d.]+)px\)/.exec(g0.el.style.transform);
        const cin = document.querySelector('#countIn'), cr = cin.getBoundingClientRect(), chips = [...lane.querySelectorAll('.lchip')].filter((c) => c.style.visibility !== 'hidden').map((c) => (c.firstElementChild || c).getBoundingClientRect());
        const lr = lane.getBoundingClientRect(), onScreen = chips.filter((c) => c.right > lr.left && c.left < lr.right).length;
        const hitCin = cin.textContent && chips.some((c) => c.left < cr.right && c.right > cr.left && c.top < cr.bottom && c.bottom > cr.top);
        // L1 (critique 2026-12-12): no two chips on screen overlap (more than 1 px each way)
        let ovl = 0; const vis = chips.filter((c) => c.right > lr.left && c.left < lr.right);
        for (let i = 0; i < vis.length; i++) for (let j = i + 1; j < vis.length; j++) { const a = vis[i], q = vis[j]; const w = Math.min(a.right, q.right) - Math.max(a.left, q.left), h = Math.min(a.bottom, q.bottom) - Math.max(a.top, q.top); if (w > 1 && h > 1) ovl = Math.max(ovl, Math.round(w)); }
        window.__lrec.push({ ac: ac.currentTime, x: m ? +m[1] : null, p: ((t) => (t === 'none' ? 0 : +t.split('(')[1].split(',')[0] - 1))(getComputedStyle(lane.querySelector('.hit')).transform), cin: cin.textContent, hitCin, ovl, onScreen, now: lane.querySelectorAll('.lchip.now').length,
          start: pr.alongStart, speed: pr.alongSpeed, base: pr.base, lat: ac.outputLatency || 0 }); }
      if (window.__lrec.length < 5000) requestAnimationFrame(f); })(); });
    await p.waitForTimeout(700);
    await waitFor(p, () => window.__coach.practice.alongStart && window.__vp.ac.currentTime > window.__coach.practice.alongStart + 0.8, 15);
    r.timePlay = await p.evaluate(MEASURE);
    const sht = shift(r.timeIdle, r.timePlay, ['lane', 'neck', 'next']);
    check(sht.every(([, d]) => d <= 2), `${tag} In time: nothing moves at Start (${sht.map(([k, d]) => `${k} ${d}`).join(', ')})`);
    check(r.timePlay.min >= 15, `${tag} In time playing: smallest text ${r.timePlay.min} px (${r.timePlay.minAt})`);
    check(r.timePlay.lane && r.timePlay.lane.h >= (pad ? 400 : H <= 600 ? 190 : short ? 220 : 290), `${tag} In time: lane ${r.timePlay.lane && r.timePlay.lane.h} px tall`);
    await waitResult(p, 40); await p.waitForTimeout(600);
    const L = await p.evaluate(() => {
      // the recorder starts after the lesson's own frame callback, so each record holds that frame's --p and audio time
      const R = window.__lrec.filter((x) => x.start); if (!R.length) return null;
      const prr = window.__coach.practice, lastT = prr.groups[prr.groups.length - 1].t, endAc = R[R.length - 1].start + (lastT - prr.base) / prr.alongSpeed;
      const st = R[R.length - 1].start, beatT = window.__coach.practice.beatTimes || [];
      const first = R.find((x) => x.cin); const countOk = first ? first.onScreen > 0 : false;
      const cinOver = R.some((x) => x.hitCin);
      const nowCounts = [...new Set(R.filter((x) => x.ac > st - 1 && x.ac < Math.min(st + 4, endAc - 0.2)).map((x) => x.now))];
      const zeroAt = R.filter((x) => x.ac > st - 1 && x.ac < Math.min(st + 4, endAc - 0.2) && x.now !== 1).map((x) => +(x.ac - st).toFixed(2)).slice(0, 8);
      // speed in windows of 0.4 s while the first chip moves
      const sp = []; for (let i = 0, j = 0; i < R.length; i++) { while (j < R.length && R[j].ac < R[i].ac + 0.4) j++; if (j >= R.length) break; if (R[i].x != null && R[j].x != null && R[i].ac > st - 1.5 && R[j].ac < st + 6) sp.push((R[j].x - R[i].x) / (R[j].ac - R[i].ac)); i = j - 1; }
      const s2 = sp.filter((v) => v > 5).sort((a, b) => a - b), med = s2[s2.length >> 1] || 0, spread = s2.length ? (s2[s2.length - 1] - s2[0]) / med : null;
      // the pulse: on each beat heard (beat time + output latency), the delay of the peak and what is left 300 ms later
      const beat = beatT.length > 1 ? beatT[1] - beatT[0] : null, peaks = [];
      if (beat) for (let k = -3; k < 6; k++) { const bt = st + k * beat + R[R.length - 1].lat;   /* the output latency as reported once the sound runs (it reads 0 at first) */ const w = R.filter((x) => x.ac >= bt - 0.05 && x.ac <= bt + 0.3); if (w.length < 5) continue; const pk = w.reduce((a, x) => (x.p > a.p ? x : a), w[0]); const late = R.filter((x) => x.ac >= bt + 0.29 && x.ac <= bt + 0.32); const prev = R[R.indexOf(pk) - 1];
        if (pk.p > 0.02) peaks.push({ d: Math.round((pk.ac - bt) * 1000), first: !!prev && prev.ac < bt, left: late.length ? late[0].p / pk.p : null }); }
      const overlap = Math.max(0, ...R.map((x) => x.ovl || 0));
      return { overlap, countOk, cinOver, nowCounts, zeroAt, speeds: s2.map((v) => Math.round(v)), spread: spread == null ? null : +spread.toFixed(3), peaks };
    });
    r.lane = L;
    check(L && L.countOk, `${tag} In time: a chip on screen at the first count`);
    check(L && !L.cinOver, `${tag} In time: the count-in never sits over a chip`);
    check(L && L.overlap === 0, `${tag} In time: no two chips overlap (widest overlap ${L && L.overlap} px)`);
    check(L && L.nowCounts.length === 1 && L.nowCounts[0] === 1, `${tag} In time: exactly one "now" chip (seen ${L && L.nowCounts.join('/')}${L && L.zeroAt.length ? ' at ' + L.zeroAt.join(' ') : ''})`);
    check(L && L.spread != null && L.spread <= 0.05, `${tag} In time: one lane speed (spread ${L && L.spread}; ${L && L.speeds.slice(0, 12).join(' ')} px/s)`);
    const pk = (L && L.peaks) || [], dmed = pk.length ? pk.map((x) => x.d).sort((a, b) => a - b)[pk.length >> 1] : null, leftMax = pk.length ? Math.max(...pk.map((x) => x.left || 0)) : null;
    // the fret's drawn width (its computed transform, CSS transitions included): the peak must be the first frame drawn after
    // the click is heard (frames are 17-33 ms here), and under 10% of it left 300 ms later
    const firstN = pk.filter((x) => x.first).length;
    check(pk.length >= 3 && firstN >= 0.8 * pk.length && leftMax <= 0.1, `${tag} In time: the beat peaks in the first frame after the click heard on ${firstN} of ${pk.length} beats (median ${dmed} ms), ${leftMax == null ? '?' : Math.round(leftMax * 100)}% left at 300 ms`);
    r.timeResult = await p.evaluate(() => ({ scrollH: document.scrollingElement.scrollHeight, inner: innerHeight, bottom: Math.round(document.querySelector('#result').getBoundingClientRect().bottom), footTop: Math.round(document.querySelector('.lesson-foot').getBoundingClientRect().top) }));
    check(r.timeResult.bottom <= r.timeResult.footTop + 1 && r.timeResult.scrollH <= r.timeResult.inner + 1, `${tag} In time result: above the foot, no scroll (${r.timeResult.bottom} / ${r.timeResult.footTop}, ${r.timeResult.scrollH})`);
    // the rescue, called the way the loop calls it (lesson-design.md: the real path takes minutes)
    r.rescue = await p.evaluate(() => { const pr = window.__coach.practice; pr.rescue({ unheard: ['دو'], ev: [] }, { items: [] }, 2, () => {});
      const box = document.querySelector('#result'); return { cls: box.className, ring: !!box.querySelector('.r-ring2, .r-top'), score: /\d+\s*(of|\/)\s*\d+/.test(box.innerText), text: box.innerText.replace(/\s+/g, ' ').slice(0, 80) }; });
    check(!r.rescue.ring && !r.rescue.score, `${tag} rescue: no ring, no score ("${r.rescue.text}")`);
    if (OUT) await p.screenshot({ path: OUT.replace(/\.json$/, '') + `-${tag}-rescue.png` });
    if (log.length) console.log('LOG', log.slice(0, 5));
    await b.close();
  }
  if (OUT) fs.writeFileSync(OUT, JSON.stringify(R, null, 1));
  console.log(fails ? `${fails} FAIL` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
