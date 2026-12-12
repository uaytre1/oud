// Arabic note names: one look everywhere (js/note-name.js, words critique W1 W2 W3). The bidi probe of words.md, run
// inside the app (so the app's own pass draws the strings), then a tour of every screen.
// usage: PWMOD=<playwright> node tools/lab/ui-tests/arabic-bidi.cjs [base-url] [shots-dir] [WxH,...]
// Checks: (1) 12 strings built the way the app builds them (textContent, arSpan markup, <mark> lists, dir=ltr labels):
// the visual left-to-right order of the Arabic words equals the expected one (lists right to left, single names in the
// sentence's order), every sign on the right of its name; (2) every screen: signs on the right, lists (2+ names in one
// run) right to left, names outside the one component ("loose", excluding <option>, <svg>, inputs) counted.
const { chromium } = require(process.env.PWMOD);
const fs = require('fs');
const base = process.argv[2] || 'http://127.0.0.1:8888/';
const shots = process.argv[3] || '';
const sizes = (process.argv[4] || '390x844').split(',').map((s) => s.split('x').map(Number));
const LIST = 'لا دو سي';
const CASES = [
  // [name, how, content, expected visual order left to right (letters only)]
  ['hard notes (song page, textContent)', 'text', 'Practice \u2066سي♭\u2069 دو لا first ›', LIST],
  ['tricky (result, textContent)', 'text', 'Tricky: \u2066سي♭\u2069 · دو · لا', LIST],
  ['Bayati about (prose)', 'text', 'On ري. Jins Bayati (ري مي½♭ فا صول) + Nahawand on صول.', 'ري صول فا مي ري صول'],
  ['Hijaz about (prose, #)', 'text', 'On ري. Jins Hijaz (ري مي♭ فا# صول: the wide step from مي♭ to فا#) + Nahawand on صول.', 'ري صول فا مي ري مي فا صول'],
  ['wrong note (lesson line)', 'text', '✗ Heard \u2066مي♭\u2069 · play \u2066مي½♭\u2069', 'مي مي'],
  ['say() through arSpan', 'html', 'Practice <bdi class="ar">سي</bdi>♭ <bdi class="ar">دو</bdi> <bdi class="ar">لا</bdi> first', LIST],
  ['preview with <mark>', 'html', '<mark class="hardn">\u2066سي♭\u2069</mark> دو لا', LIST],
  ['tuner profile (numbers)', 'text', '6-string oud · string 5 = \u2066صول\u2069 · 6 = \u2066فا\u2069 · Settings ›', 'صول فا'],
  ['Your oud line (isoWord: 6 then 5)', 'text', '6 strings \u00b7 low \u2066\u0641\u0627\u2069 \u00b7 \u2066\u0635\u0648\u0644\u2069', 'فا صول'],
  ['dir=ltr label (6 then 5)', 'ltr', '\u2066فا\u2069 · \u2066صول\u2069', 'فا صول'],
  ['Arabic phrase in English', 'text', 'Play مي نصف بيمول (السيكاه) now', 'السيكاه بيمول نصف مي'],
  ['how-to title (arSpan)', 'html', '<bdi class="ar">الصد</bdi> <bdi class="ar">والرد</bdi>', 'والرد الصد'],
  ['song title in English', 'text', 'For your song · حب إيه', 'إيه حب'],
];
const SCREENS = [
  ['home', '#/', 'hob-eih'], ['songs', '#/songs', 'hob-eih'], ['song', '#/song', 'hob-eih'],
  ['listen', '#/lesson/1/listen', 'hob-eih'], ['slow', '#/lesson/1/slow', 'hob-eih'], ['time', '#/lesson/1/time', 'hob-eih'],
  ['practice', '#/practice', 'hob-eih'], ['tuner', '#/tuner', 'hob-eih'], ['settings', '#/settings', 'hob-eih'],
  ['daily', '#/daily', 'hob-eih'], ['path', '#/path', 'hob-eih'], ['pace', '#/pace', 'hob-eih'], ['upload', '#/upload', 'hob-eih'],
  ['maqamat', '#/song', 'maqamat'], ['maqam-slow', '#/lesson/1/slow', 'maqamat'], ['drills', '#/song', 'drills'],
  ['echo', '#/echo', 'hob-eih'], ['taqsim', '#/taqsim', 'hob-eih'], ['tremolo', '#/tremolo', 'hob-eih'], ['write', '#/write', 'hob-eih'],
  ['tone', '#/tone', 'hob-eih'], ['quiz', '#/quiz', 'hob-eih'], ['record-oud', '#/record-oud', 'hob-eih'], ['ahib', '#/song', 'ahib-al-lail'],
];

// in the page: words (letters) with their x, signs with the name they follow
function measure(root) {
  const AR = /[ء-يٮ-ۓ]+/g, SG = /½|[♭♯♮#]/g, words = [], signs = [];
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let lastWord = null;
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const p = n.parentElement; if (!p || p.closest('svg, option, select, textarea, script, style')) continue;
    const t = n.nodeValue, toks = [];
    let m; AR.lastIndex = 0; while ((m = AR.exec(t))) toks.push({ i: m.index, s: m[0], k: 'w' });
    SG.lastIndex = 0; while ((m = SG.exec(t))) toks.push({ i: m.index, s: m[0], k: 's' });
    toks.sort((a, b) => a.i - b.i);
    for (const tk of toks) {
      const r = document.createRange(); r.setStart(n, tk.i); r.setEnd(n, tk.i + tk.s.length);
      const rc = [...r.getClientRects()].filter((x) => x.width > 0); if (!rc.length) continue;
      const box = { l: Math.min(...rc.map((x) => x.left)), r: Math.max(...rc.map((x) => x.right)), y: rc[0].top, b: rc[0].bottom };
      if (tk.k === 'w') { lastWord = { w: tk.s, ...box, node: n, el: p }; words.push(lastWord); }
      else if (lastWord && lastWord.r !== undefined) signs.push({ s: tk.s, name: lastWord.w, right: box.l >= lastWord.r - 1.5 && (Math.abs(box.y - lastWord.y) < 40 || (box.y < lastWord.b && box.b > lastWord.y)) });   // same line: tops within 40 px, or the sign inside the name's line box (the 120 px lesson note: a 34 px sign sits 92 px below the name's line-box top, 2026-12-12)
    }
  }
  return { words, signs };
}

(async () => {
  const b = await chromium.launch();
  const out = { base, cases: [], screens: {} };
  for (const [W, H] of sizes) {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
    await ctx.addInitScript(() => { for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true'); });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(base + '#/songs'); await p.waitForTimeout(1500);
    // (1) the probe cases, put in by the page's own DOM calls (the app's observer then draws them)
    const cases = await p.evaluate(async ([CASES, measureSrc]) => {
      const measure = eval('(' + measureSrc + ')');
      const box = document.createElement('div'); box.id = 'abProbe';
      box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:var(--bg);padding:10px;overflow:auto;font:600 17px/1.5 var(--ui);color:var(--text)';
      document.body.append(box);
      const els = CASES.map(([k, how, s]) => {
        const d = document.createElement('div'); d.style.cssText = 'margin:6px 0;border-bottom:1px solid var(--line);padding:4px 0';
        const lab = document.createElement('small'); lab.style.cssText = 'display:block;color:var(--muted);font-size:11px'; lab.textContent = k.replace(/[^\x20-\x7E]/g, ''); d.append(lab);
        const sp = document.createElement('span'); d.append(sp); box.append(d);
        if (how === 'html') sp.innerHTML = s; else if (how === 'ltr') { sp.dir = 'ltr'; sp.textContent = s; } else sp.textContent = s;
        return sp;
      });
      await new Promise((r) => setTimeout(r, 150));
      return els.map((sp, i) => {
        const { words, signs } = measure(sp);
        const vis = [...words].sort((a, b) => (Math.abs(a.y - b.y) > 8 ? a.y - b.y : a.l - b.l)).map((w) => w.w).join(' ');   // line by line, then left to right
        return { k: CASES[i][0], want: CASES[i][3], got: vis, ok: vis === CASES[i][3] && signs.every((s) => s.right), signs: signs.map((s) => `${s.name}${s.s}:${s.right ? 'R' : 'LEFT'}`).join(' ') };
      });
    }, [CASES, measure.toString()]);
    if (shots) await p.screenshot({ path: `${shots}/arabic-probe-${W}.png` });
    out.cases.push({ size: `${W}x${H}`, cases });
    // (2) every screen
    for (const [nm, hash, sid] of SCREENS) {
      await p.evaluate(([s]) => { localStorage.setItem('oudcoach.song', JSON.stringify(s)); location.hash = '#/x'; }, [sid]);
      await p.reload(); await p.waitForTimeout(900);
      await p.evaluate((h) => { location.hash = h; }, hash); await p.waitForTimeout(1100);
      const r = await p.evaluate((measureSrc) => {
        const measure = eval('(' + measureSrc + ')');
        const scr = [...document.querySelectorAll('.screen')].find((x) => !x.hidden && x.getClientRects().length) || document.body;
        const { words, signs } = measure(scr);
        const NAME = /^(صول|دو|ري|مي|فا|لا|سي)$/;
        // lists: a bdi.nr with 2+ names on one line must run right to left
        let lists = 0, badLists = 0;
        for (const nr of scr.querySelectorAll('bdi.nr')) {
          if (!nr.getClientRects().length) continue;
          const ns = words.filter((w) => nr.contains(w.node) && NAME.test(w.w));
          if (ns.length < 2) continue; lists++;
          for (let i = 1; i < ns.length; i++) if (Math.abs(ns[i].y - ns[i - 1].y) < 6 && ns[i].l > ns[i - 1].l) { badLists++; break; }
        }
        const visible = (w) => w.el.getClientRects().length && getComputedStyle(w.el).visibility !== 'hidden';
        const names = words.filter((w) => NAME.test(w.w) && visible(w));
        const loose = names.filter((w) => !w.el.closest('bdi.n'));
        return { names: names.length, loose: loose.length, looseEx: loose.slice(0, 4).map((w) => w.w + ' in ' + (w.el.id || w.el.className || w.el.tagName)),
          signs: signs.length, signsLeft: signs.filter((s) => !s.right).length, signsLeftEx: signs.filter((s) => !s.right).slice(0, 4).map((s) => s.name + s.s),
          lists, badLists };
      }, measure.toString());
      out.screens[`${nm}@${W}`] = r;
      if (shots && W === sizes[0][0] && ['maqamat', 'drills', 'tuner', 'song', 'path', 'settings'].includes(nm)) await p.screenshot({ path: `${shots}/arabic-${nm}-${W}.png` });
    }
    out.errors = (out.errors || []).concat(errs);
    await ctx.close();
  }
  await b.close();
  const caseFails = out.cases.flatMap((c) => c.cases.filter((x) => !x.ok).map((x) => `${c.size} ${x.k}: want "${x.want}" got "${x.got}" ${x.signs}`));
  const S = Object.values(out.screens);
  const tot = (k) => S.reduce((a, r) => a + r[k], 0);
  console.log(`probe cases: ${out.cases.reduce((a, c) => a + c.cases.filter((x) => x.ok).length, 0)} / ${out.cases.reduce((a, c) => a + c.cases.length, 0)} right`);
  caseFails.forEach((f) => console.log('  FAIL ' + f));
  console.log(`screens: ${S.length} · names ${tot('names')} · loose ${tot('loose')} · signs ${tot('signs')} · signs on the left ${tot('signsLeft')} · lists ${tot('lists')} · lists out of order ${tot('badLists')} · page errors ${out.errors.length}`);
  for (const [k, r] of Object.entries(out.screens)) if (r.signsLeft || r.badLists || r.loose) console.log(`  ${k}: loose ${r.loose} ${r.looseEx.join(', ')} · left ${r.signsLeft} ${r.signsLeftEx.join(' ')} · bad lists ${r.badLists}`);
  if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(out, null, 1));
  const ok = !caseFails.length && !tot('signsLeft') && !tot('badLists') && !out.errors.length;
  console.log(ok ? 'PASS' : 'FAIL'); process.exit(ok ? 0 : 1);
})();
