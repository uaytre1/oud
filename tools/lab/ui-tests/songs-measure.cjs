// Songs builder (round 2, 2026-12-12): the Songs list and the song page, measured the same way before and after.
// For each state and phone size: page height in screens, where the one main action sits (is it above the fold?), how
// many boxed blocks and outlined pills are on the page, how many text styles (family + size + weight) and how many gold
// things. Writes <out>/measure.json and screenshots <out>/<state>-<w>x<h>.png.
// usage: PWMOD=<playwright> node tools/lab/ui-tests/songs-measure.cjs <base-url> <out-dir>
const { chromium } = require(process.env.PWMOD); const fs = require('fs');
const [base = 'http://127.0.0.1:8882/', out = 'songs-measure'] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const SIZES = [[390, 844], [375, 667], [320, 568], [820, 1180]];

// the page measured in the browser
function measure() {
  const scr = [...document.querySelectorAll('.screen')].find((s) => !s.hidden);
  const vh = innerHeight, H = document.documentElement.scrollHeight;
  const tab = document.querySelector('#tabbar'); const tabTop = tab && !tab.hidden && tab.getBoundingClientRect().height ? tab.getBoundingClientRect().top : vh;
  const vis = (e) => { const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false; const cs = getComputedStyle(e); return cs.visibility !== 'hidden' && cs.display !== 'none' && !e.closest('[hidden]') && !e.closest('.sheet'); };
  const rgb = (v) => { const d = document.createElement('i'); d.style.color = v; document.body.append(d); const c = getComputedStyle(d).color; d.remove(); return c; };
  const root = getComputedStyle(document.documentElement);
  const golds = ['--gold', '--gold-hi', '--gold-lo'].map((t) => rgb(root.getPropertyValue(t).trim())).filter(Boolean);
  const pageBg = getComputedStyle(document.body).backgroundColor;
  const all = [...scr.querySelectorAll('*')].filter(vis);
  const boxy = (e) => { const cs = getComputedStyle(e), r = e.getBoundingClientRect(); const rad = parseFloat(cs.borderTopLeftRadius) || 0;
    const border = parseFloat(cs.borderTopWidth) > 0 && parseFloat(cs.borderBottomWidth) > 0 && parseFloat(cs.borderLeftWidth) > 0 && cs.borderTopStyle !== 'none';
    const bg = cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== pageBg || /gradient/.test(cs.backgroundImage);
    return (border || bg) && rad >= 8 && r.width >= 60 && r.height >= 40 && r.width * r.height >= 6000; };
  const boxes = all.filter((e) => boxy(e) && !e.closest('#tabbar'));
  const topBoxes = boxes.filter((e) => !boxes.some((o) => o !== e && o.contains(e)));
  const pills = all.filter((e) => { const cs = getComputedStyle(e), r = e.getBoundingClientRect(); return e.tagName === 'BUTTON' && parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== 'none' && parseFloat(cs.borderTopLeftRadius) >= r.height / 2 - 1 && !/gradient/.test(cs.backgroundImage); });
  const fonts = new Set();
  for (const e of all) if ([...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) { const cs = getComputedStyle(e); fonts.add(cs.fontFamily.split(',')[0].replace(/"/g, '') + ' ' + cs.fontSize + '/' + cs.fontWeight); }
  const gold = all.filter((e) => { const cs = getComputedStyle(e); return golds.includes(cs.backgroundColor) || golds.some((g) => cs.backgroundImage.includes(g)); }).filter((e, i, a) => !a.some((o) => o !== e && o.contains(e)));
  const main = document.querySelector('#svContinue'); let ma = null;
  if (main && vis(main)) { const r = main.getBoundingClientRect(); ma = { txt: main.textContent.trim(), top: Math.round(r.top + scrollY), bottom: Math.round(r.bottom + scrollY), aboveFold: r.bottom + scrollY <= tabTop }; }
  const rows = [...document.querySelectorAll('#homeSongs .song-card')].filter(vis).map((e) => Math.round(e.getBoundingClientRect().height));
  const firstRow = document.querySelector('#homeSongs .song-card');
  return { screen: scr.id, H, vh, screens: +(H / vh).toFixed(2), usable: +(H / tabTop).toFixed(2), main: ma, boxes: topBoxes.length, allBoxes: boxes.length,
    pills: pills.length, textStyles: fonts.size, fontList: [...fonts], gold: gold.length, goldWhat: gold.map((e) => (e.id || e.className.toString().split(' ')[0])).join(','),
    rows, firstRowTop: firstRow && vis(firstRow) ? Math.round(firstRow.getBoundingClientRect().top + scrollY) : null, overflowX: document.documentElement.scrollWidth - innerWidth };
}

(async () => {
  const b = await chromium.launch();
  const results = [];
  for (const [w, h] of SIZES) {
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: w < 700, hasTouch: true });
    await c.addInitScript(() => { for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true'); });
    const p = await c.newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(base + '#/songs'); await p.waitForTimeout(900);
    // learn the part ids the app uses, so progress can be seeded
    const parts = {};
    for (const id of ['hob-eih', 'ahib-al-lail', 'hob-min-tihib']) {
      await p.evaluate((s) => { localStorage.setItem('oudcoach.song', JSON.stringify(s)); }, id);
      await p.goto(base + '#/song'); await p.reload(); await p.waitForTimeout(500);
      parts[id] = await p.evaluate((s) => JSON.parse(localStorage.getItem('oudcoach.pass.' + s)), id);
    }
    const seed = (prog, songId, last) => p.evaluate(([prog, songId, last]) => {
      localStorage.setItem('oudcoach.prog', JSON.stringify(prog)); localStorage.setItem('oudcoach.song', JSON.stringify(songId));
      if (last) localStorage.setItem('oudcoach.lastSong', JSON.stringify(last)); else localStorage.removeItem('oudcoach.lastSong');
    }, [prog, songId, last]);
    const learned = (id, lines) => Object.fromEntries(lines.map((l) => [`${id}/${parts[id]}/${l}`, { heard: 1, slow: 1, time: { pass: true, score: 90, speed: 1 } }]));
    const states = [
      ['song-fresh', {}, 'hob-eih', null, '#/song'],
      ['song-2learned', learned('hob-eih', [1, 2]), 'hob-eih', 'hob-eih', '#/song'],
      ['song-long', learned('hob-min-tihib', [1, 2, 3]), 'hob-min-tihib', null, '#/song'],
      ['song-ahib', {}, 'ahib-al-lail', null, '#/song'],
      ['song-exercise', {}, 'maqamat', null, '#/song'],
      ['songs-list', { ...learned('hob-eih', [1, 2]), ...learned('hob-min-tihib', [1]) }, 'hob-eih', 'hob-eih', '#/songs'],
    ];
    for (const [name, prog, sid, last, hash] of states) {
      await seed(prog, sid, last);
      await p.goto(base + hash); await p.reload(); await p.waitForTimeout(1100);
      const m = await p.evaluate(measure);
      const shot = `${out}/${name}-${w}x${h}.png`;
      await p.screenshot({ path: shot });
      if (w === 390) await p.screenshot({ path: `${out}/${name}-${w}x${h}-full.png`, fullPage: true });
      results.push({ name, size: `${w}x${h}`, ...m });
      console.log(`${name.padEnd(14)} ${w}x${h}  H ${m.H} = ${m.screens} screens (usable ${m.usable})  main ${m.main ? `"${m.main.txt}" ${m.main.top}-${m.main.bottom} fold:${m.main.aboveFold}` : '-'}  boxes ${m.boxes} (${m.allBoxes})  pills ${m.pills}  styles ${m.textStyles}  gold ${m.gold} [${m.goldWhat}]${m.rows.length ? '  rows ' + m.rows.join('/') + ' first@' + m.firstRowTop : ''}  overflowX ${m.overflowX}`);
    }
    if (errs.length) console.log('PAGE ERRORS', w, errs);
    await c.close();
  }
  fs.writeFileSync(`${out}/measure.json`, JSON.stringify(results, null, 1));
  await b.close();
})();
