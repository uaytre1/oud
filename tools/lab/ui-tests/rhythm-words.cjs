// RHYTHM_2 (js/rhythm.js): what the song page says of an upload's rhythm, switch off and on, at 390 and 320 px. The switch is turned only on the file's way
// into this browser. usage: PWMOD=<playwright> node tools/lab/ui-tests/rhythm-words.cjs <base url> [shots dir]
const { chromium } = require(process.env.PWMOD);
const [base = 'http://127.0.0.1:8931/', shots = ''] = process.argv.slice(2);
let fails = 0; const today = {}; const check = (ok, what) => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}`); };
const notes = [[0, 're', 1], [0.6, 'mi', 1], [1.2, 'fa', 1], [1.8, 'sol', 1], [2.4, 'la', 2], [3.0, 'sol', 2], [3.6, 'fa', 2], [4.2, 'mi', 3], [4.8, 're', 3]];
const old = { cycle: 1.06, perCycle: 6, agree: 0.9, name: 'naqqazi', words: 'نقازي', sure: true }, v2 = (name, risha, words = null, cycle = 0.74) => ({ v: 2, name, risha, words, cycle, cover: 0.9, sure: true, why: 'clear' });
const song = (id, rhythm2, maqam = 'Bayati on Re') => ({ id, at: 1, song: { id, title: 'Upload 1 · 22 Dec', titleEn: 'My song', artist: '', part: 'Whole recording', mine: true, maqam, maqamSure: true, made: '2026-12-22', rhythm: old, ...(rhythm2 ? { rhythm2 } : {}),
  versions: [{ id: 'upload', name: 'My oud notes', about: 'test', source: 'test', media: null, passes: [{ id: 'p1', title: 'Whole recording', end: 7, levels: null, notes }] }] } });
const CASES = [['my-arabi', v2('arabi', null, 'عربي'), /Rhythm: عربي \(usually down, down, down, up\)$/], ['my-three', v2(null, 'three'), /3 strokes a beat$/], ['my-four', v2(null, 'four'), /4 strokes a round: long, long, short, short$/, 'Bayati on Re or Kurd on Re'],
  ['my-even', v2(null, 'even', null, 0.194), /Even strokes, about 5 a second$/], ['my-quiet', { v: 2, name: null, sure: false }, /on ري$/], ['my-old', null, /on ري$/]];
(async () => {
  const b = await chromium.launch();
  for (const on of [false, true]) for (const [w, h] of [[390, 844], [320, 568]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, serviceWorkers: 'block' });
    await ctx.addInitScript(() => { for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true'); const q = new URLSearchParams(location.search).get('want'); if (q) localStorage.setItem('oudcoach.song', JSON.stringify(q)); });
    await ctx.route('**/js/rhythm.js*', async (r) => { let a; for (let k = 0; !a; k++) a = await r.fetch().catch((e) => { if (k > 4) throw e; }); r.fulfill({ response: a, body: (await a.text()).replace(/(RHYTHM_2 = \{\s*ON: )(true|false)/, '$1' + on) }); });
    const errs = [], open = async (id) => { const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(String(e))); p.on('requestfailed', (q) => { if (/\.js/.test(q.url())) console.log('not loaded:', q.url(), q.failure().errorText); }); await p.goto(base + (id ? '?want=' + id + '#/song' : '#/songs')); await p.waitForFunction((t) => document.querySelector(t ? '#svHeroT' : '#songsView').textContent.length > 3, id, { timeout: 40000 }); await p.waitForTimeout(400); return p; };
    let p = await open('');
    await p.evaluate((recs) => new Promise((res, rej) => { const r = indexedDB.open('oudcoach-mysongs', 1); r.onupgradeneeded = () => r.result.createObjectStore('songs', { keyPath: 'id' }); r.onerror = () => rej(r.error);
      r.onsuccess = () => { const t = r.result.transaction('songs', 'readwrite'); recs.forEach((x) => t.objectStore('songs').put(x)); t.oncomplete = () => { r.result.close(); res(); }; t.onerror = () => rej(t.error); }; }), CASES.map(([id, r, , m]) => song(id, r, m)));
    await p.close();
    for (const [id, , says] of CASES) {
      p = await open(id);
      const r = await p.evaluate(() => ({ text: document.querySelector('#svHeroMaq').innerText.trim(), go: Math.round(document.querySelector('#svContinue').getBoundingClientRect().bottom), over: document.documentElement.scrollWidth - innerWidth, title: document.querySelector('#svHeroT').textContent,
        order: (() => { const n = document.createTreeWalker(document.querySelector('#svHeroMaq'), NodeFilter.SHOW_TEXT), at = (w) => { n.currentNode = n.root; for (let t; (t = n.nextNode());) { const i = t.data.indexOf(w); if (i >= 0) { const g = document.createRange(); g.setStart(t, i); g.setEnd(t, i + w.length); return g.getBoundingClientRect(); } } return null; }, a = at('ري'), b = at('عربي'); return !!a && !!b && (b.top > a.top + 8 || a.right <= b.left + 1); })() }));
      check(/^Upload/.test(r.title) && (on ? says.test(r.text) && !/نقازي/.test(r.text) : /إيقاع نقازي$/.test(r.text)), `${w} ${id} ${on ? 'on' : 'off'}: "${r.text}"`);
      if (!on) today[w + id] = r.go;   /* on 320 px the button is under the fold in today's app too: the words may push it by one row of text, no more */
      check(r.over <= 0 && (w < 390 || r.go <= h) && r.go - today[w + id] <= 24, `${w} ${id}: nothing sticks out, gold button ends at ${r.go} of ${h} (off: ${today[w + id]})`);
      if (on && id === 'my-arabi') check(r.order, `${w} ${id}: the maqam's note stands before the rhythm's name on the line`);
      if (shots && on) await p.screenshot({ path: `${shots}/${w}-${id}.png` });
      await p.close();
    }
    check(!errs.length, `${w} no page errors ${errs.slice(0, 2).join(' | ')}`); await ctx.close();
  }
  await b.close(); console.log(fails ? `${fails} FAIL` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
