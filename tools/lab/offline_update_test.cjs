// Run on loopback. Publish a second test build and verify that updating keeps IndexedDB and localStorage.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require(process.env.PWMOD || 'playwright');
const root = path.resolve(__dirname, '../..');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.m4a': 'audio/mp4', '.mp4': 'video/mp4',
  '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png' };
(async () => {
  const current = JSON.parse(await fs.readFile(path.join(root, 'version.json'),'utf8')).build;
  let build = current;
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url,'http://localhost');
    const asset = url.pathname === '/' ? '/index.html' : url.pathname;
    const file = path.resolve(root, '.' + asset);
    if (!file.startsWith(root + path.sep)) { res.writeHead(404).end(); return; }
    try {
      let bytes = await fs.readFile(file);
      if (['/version.json','/sw.js','/js/app.js'].includes(asset)) {
        bytes = bytes.toString().replaceAll(current, build);
      }
      res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(bytes);
    } catch (_) { res.writeHead(404).end(); }
  });
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  let browser;
  try {
    browser = await chromium.launch();
    const p = await browser.newPage(), errors = [];
    p.on('pageerror', error => errors.push(error.message));
    await p.addInitScript(() => localStorage.setItem('oudcoach.introSeen','true'));
    await p.goto('http://localhost:' + server.address().port + '/#/settings');
    await p.waitForFunction(() => navigator.serviceWorker.controller);
    assert.match(await p.locator('#setVersion').innerText(), new RegExp(current.replaceAll('.','\\.')));
    const stored = await p.evaluate(async () => {
      const { takes } = await import('./js/takes.js');
      localStorage.setItem('oudcoach.updateProof','my song');
      return takes.save({ id:'offline-update-test', at:Date.now(), audio:new Blob(['test'],{type:'audio/mp4'}) });
    });
    assert.equal(stored,true);
    build = current + '-test-update';
    await p.evaluate(() => window.dispatchEvent(new Event('online')));
    await p.locator('#updateBar').click();
    await p.waitForFunction(version => document.querySelector('#setVersion').textContent.includes(version),build);
    const remaining = await p.evaluate(async () => {
      const { takes } = await import('./js/takes.js');
      const result = (await takes.list()).find(t => t.id === 'offline-update-test');
      return [localStorage.getItem('oudcoach.updateProof'), await result?.audio.text()];
    });
    assert.deepEqual(remaining,['my song','test']);
    assert.deepEqual(errors,[]);
    console.log('PASS: new offline build activates and keeps a saved audio take and local progress.');
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => { console.error(error); process.exitCode=1; });
