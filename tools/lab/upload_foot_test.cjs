// FOOT_TWO + TITLE_FIX (.147, the owner's iPhone, live .146): an UPLOADED song in Listen, stopped part way, broke the foot
// row's words letter by letter ("Con / tinu / e") because of a third button, and the title read "Whole whole recording ·
// Uploa...". This seeds two uploads (one with its recording in the media store, one without), at iPhone sizes, and checks:
// at most two buttons + the ⋯ menu in the row, no word broken across lines, "Hear detected notes" in the ⋯ menu, the
// title says the song's name once, whole and not cut.
// usage: PWMOD=<playwright> node tools/lab/upload_foot_test.cjs <port> <shots dir>
const pw = require(process.env.PWMOD); const [port, out] = process.argv.slice(2); const base = `http://localhost:${port}/`;
const song = (id, title, media) => ({ id, title, titleEn: 'My song', artist: '', part: 'Whole recording', mine: true, maqam: 'Bayati on Re', made: '2026-12-02',
  versions: [{ id: 'upload', name: 'My oud notes', about: 'test', source: 'test', media: media ? { file: id, duration: 10, starts: { p1: 0 } } : null,
    passes: [{ id: 'p1', title: 'Whole recording', end: 9, levels: null, notes: [[0, 're', 1], [0.6, 'mi', 1], [1.2, 'fa', 1], [1.8, 'sol', 1], [2.4, 'la', 1],
      [3.0, 'sol', 2], [3.6, 'fa', 2], [4.2, 'mi', 2], [4.8, 're', 2], [5.6, 'mi', 3], [6.2, 'fa', 3], [6.8, 're', 3]] }] }] });
const RECS = [{ id: 'my-rec', at: Date.UTC(2026, 11, 2, 9), song: song('my-rec', 'Upload 2 · 2 Dec', true) }, { id: 'my-none', at: Date.UTC(2026, 11, 1, 9), song: song('my-none', 'Upload 1 · 29 Nov', false) }];
(async () => {
  const b = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); const res = [], errs = [];
  const ok = (n, c, i = '') => res.push(`${c ? 'PASS' : 'FAIL'} ${n}${i ? ' · ' + i : ''}`);
  for (const [w, h] of [[375, 667], [390, 844], [402, 874], [430, 932]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await c.addInitScript(() => { localStorage.setItem('oudcoach.introSeen', 'true'); localStorage.setItem('oudcoach.modeAsked', 'true'); });
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(String(e)));
    await p.goto(base + '#/'); await p.waitForTimeout(500);
    await p.evaluate(async (recs) => {
      const open = (name, store, key) => new Promise((res, rej) => { const r = indexedDB.open(name, 1); r.onupgradeneeded = () => r.result.createObjectStore(store, { keyPath: key }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
      const put = (db, store, xs) => new Promise((res, rej) => { const t = db.transaction(store, 'readwrite'); xs.forEach((x) => t.objectStore(store).put(x)); t.oncomplete = res; t.onerror = rej; });
      const db = await open('oudcoach-mysongs', 'songs', 'id'); await put(db, 'songs', recs); db.close();
      // a 10 s tone as the upload's recording (WAV, 22050 Hz mono)
      const sr = 22050, n = sr * 10, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf), s = (o, t) => [...t].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
      s(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
      v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n * 2, true);
      for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.round(6000 * Math.sin(2 * Math.PI * 293.66 * i / sr)), true);
      const md = await open('oudcoach-media', 'files', 'key'); await put(md, 'files', [{ key: 'my-rec:upload', blob: new Blob([buf], { type: 'audio/wav' }), name: 'recording.wav', at: Date.now() }]); md.close();
    }, RECS);
    for (const id of ['my-rec', 'my-none']) {
      await p.evaluate((i) => localStorage.setItem('oudcoach.song', JSON.stringify(i)), id);
      await p.goto(base + '#/lesson/all/listen'); await p.reload(); await p.waitForTimeout(1500);
      const t = await p.evaluate(() => { const e = document.querySelector('#lsTitle'); return { text: e.textContent.replace(/\s+/g, ' ').trim(), cut: e.scrollWidth > e.clientWidth + 1 }; });
      const name = id === 'my-rec' ? 'Upload 2 · 2 Dec' : 'Upload 1 · 29 Nov';
      ok(`${w}x${h} ${id}: the title is the song's name once, whole, not cut`, !/whole whole/i.test(t.text) && t.text.includes(name) && !t.cut, JSON.stringify(t));
      // Listen, then stop part way (the owner's case)
      await p.click('#mainBtn'); await p.waitForTimeout(1800); await p.click('#mainBtn'); await p.waitForTimeout(600);
      const row = await p.evaluate(() => {
        const acts = document.querySelector('#lesson .lesson-foot .actions') || document.querySelector('#lesson .actions');
        const vis = (x) => x.offsetParent !== null && x.getBoundingClientRect().width > 0;
        const btns = [...acts.querySelectorAll(':scope > .btn, :scope > button')].filter(vis);
        const broken = [];
        for (const bt of btns) {
          const walker = document.createTreeWalker(bt, NodeFilter.SHOW_TEXT);
          for (let tn = walker.nextNode(); tn; tn = walker.nextNode()) {
            const re = /\S+/g; let m;
            while ((m = re.exec(tn.data))) { const r = document.createRange(); r.setStart(tn, m.index); r.setEnd(tn, m.index + m[0].length);
              const tops = new Set([...r.getClientRects()].filter((q) => q.width > 0).map((q) => Math.round(q.top))); if (tops.size > 1) broken.push(m[0]); }
          }
        }
        const rb = document.querySelector('#realBtn');
        return { labels: btns.map((x) => x.textContent.trim()), broken, real: rb && !rb.hidden ? (rb.closest('#lessonOptions') ? 'in the ⋯ menu' : 'in the row') : 'hidden', real_t: rb ? rb.textContent : '',
          menu: (() => { const d = document.querySelector('#lessonOptions'); return !!d && d.offsetParent !== null; })(), hash: location.hash };
      });
      ok(`${w}x${h} ${id}: stopped part way: two buttons + ⋯, no word broken`, row.labels.length <= 2 && row.menu && !row.broken.length && (id !== 'my-rec' || row.labels.some((l) => /Continue/.test(l))), JSON.stringify(row));
      if (id === 'my-rec') ok(`${w}x${h} ${id}: the recording switch is in the ⋯ menu`, row.real === 'in the ⋯ menu', row.real + ' ' + row.real_t);
      await p.screenshot({ path: `${out}/${w}x${h}-${id}-listen-stopped.png` });
    }
    await c.close();
  }
  ok('no page errors', !errs.length, errs.join(' | ').slice(0, 300));
  await b.close(); console.log(res.join('\n')); console.log(res.every((r) => r.startsWith('PASS')) ? 'ALL PASS' : 'SOME FAIL');
})();
