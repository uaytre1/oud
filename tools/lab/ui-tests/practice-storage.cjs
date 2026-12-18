// Test recordings only. Runs in a new private browser with the network blocked.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pw = require(process.env.PWMOD || 'playwright');
const root = path.resolve(__dirname, '../../..');

async function run(engine) {
  const browser = await pw[engine].launch({ headless: true });
  const timer = setTimeout(() => { console.error('Practice storage timed out'); browser.close(); }, 60000);
  try {
    const page = await browser.newPage({ serviceWorkers: 'block', offline: true });
    await page.route('**/*', r => {
      const u = new URL(r.request().url());
      if (u.origin !== 'https://practice.invalid') return r.abort();
      if (u.pathname === '/') return r.fulfill({ body: '<!doctype html><title>Offline test</title>', contentType: 'text/html' });
      if (!['/js/takes.js', '/js/errlog.js', '/js/keep-data.js'].includes(u.pathname)) return r.abort();
      return r.fulfill({ body: fs.readFileSync(path.join(root, u.pathname)), contentType: 'text/javascript' });
    });
    await page.goto('https://practice.invalid/');
    const save = await page.evaluate(async () => {
      const { takes } = await import('/js/takes.js');
      const { saveTake } = await import('/js/keep-data.js');
      const store = IDBObjectStore.prototype, put = store.put;
      const empty = await takes.save({ id: 'old', at: 1, audio: null });
      const original = new Uint8Array(660686);
      for (let i = 0; i < original.length; i++) original[i] = i % 251;
      const audio = new Blob([original], { type: 'audio/mp4' });
      const native = await takes.save({ id: 'native', at: 3, audio });
      let quota = false, packed = 0, failFallback = false;
      store.put = function (row, ...args) {
        if (quota) throw new DOMException('Full', 'QuotaExceededError');
        if (row.audio) throw new DOMException('Blob/File data unavailable', 'UnknownError');
        if (row.audioPack && ++packed && failFallback) throw new DOMException('Full', 'QuotaExceededError');
        return put.call(this, row, ...args);
      };
      const base = { id: 'replacement', at: 2, audio, part: 'all', mode: 'along', score: { notes: 86 } };
      const ok = await takes.save(base);
      failFallback = true;
      const failed = await takes.save({ ...base, at: 4, audio: new Blob(['different']) });
      failFallback = false;
      const oversized = await takes.save({ id: 'too-big', audio: new Blob([new ArrayBuffer(12 * 1024 * 1024 + 1)]) });
      quota = true;
      const messages = [];
      const full = await saveTake({ id: 'full', audio }, m => messages.push(m));
      store.put = put;
      return { empty, native, ok, failed, oversized, full, warns: messages.length, packed };
    });
    assert.deepEqual(save, { empty: true, native: true, ok: true, failed: false, oversized: false, full: false, warns: 1, packed: 2 });
    await page.reload();
    const check = await page.evaluate(async () => {
      const { takes } = await import('/js/takes.js');
      const list = await takes.list(), reports = await takes.list({ reportsOnly: true });
      let exact = true;
      for (const record of [list[0], list[1], await takes.get('replacement')]) {
        const bytes = new Uint8Array(await record.audio.arrayBuffer());
        exact &&= record.audio.type === 'audio/mp4' && bytes.length === 660686 && bytes.every((v, i) => v === i % 251);
      }
      const safe = reports.every(r => !('audio' in r || 'audioPack' in r)) && list.every(t => !('audioPack' in t));
      const sizes = reports.map(r => r.audioSize);
      const replace = await takes.save({ id: 'replacement', at: 5, audio: new Blob(['second'], { type: 'audio/webm' }) });
      const second = await (await takes.get('replacement')).audio.text();
      await takes.remove('native');
      const removed = await takes.get('native');
      await takes.clear();
      return { ids: list.map(t => t.id), exact, safe, sizes, replace, second, removed, remaining: (await takes.list()).length };
    });
    assert.deepEqual(check, { ids: ['native', 'replacement', 'old'], exact: true, safe: true, sizes: [660686, 660686, 0],
      replace: true, second: 'second', removed: null, remaining: 0 });
    console.log(engine, 'practice take bytes, metadata, failed replacement, quota warning, size limit and cleanup passed');
  } finally { clearTimeout(timer); await browser.close(); }
}
run(process.argv[2] || 'chromium').catch(e => { console.error(e); process.exitCode = 1; });
