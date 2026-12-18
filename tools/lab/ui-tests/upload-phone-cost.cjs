// What a long upload costs, stage by stage, with the CPU slowed as a stand-in for a phone (UP_PHONE_COST, 2026-12-18).
// The upload goes through the real file input; for every stage: its time, the renderer's peak memory (RSS of the page's
// process, which holds the page AND its workers), and the main thread's long tasks (the page blocked).
// The reader's own stages come from the worker's progress words. Nothing in the app is changed.
// usage: PWMOD=<playwright> node tools/lab/ui-tests/upload-phone-cost.cjs <recording> <out.json> [--cpu 4] [--port 8793]
//   [--query 'k=v&k=v'] (localStorage switches: oudcoach.<k> = <v>, set before the page loads)
//   [--interrupt <s>] reload the page <s> seconds after the reader has finished (as when the phone kills the page), then
//   choose the same file again (--fresh: close the browser and start a new one on the same profile instead of a reload); [--ref <earlier out.json>] says whether the saved notes are exactly the reference's
// (the recording is private: never in git). Exit 1 when the upload does not finish.
const { chromium } = require(process.env.PWMOD || 'playwright');
const fs = require('fs'), path = require('path'), { spawn, execFileSync } = require('child_process');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const [rec, out] = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')));
const INTERRUPT = opt('--interrupt', null), REF = opt('--ref', null), FRESH = args.includes('--fresh'), AGAIN = opt('--again', null);   // --again <s>: the second try is stopped too, <s> s after it began (reload); prints the message shown
const CPU = +opt('--cpu', 4), PORT = +opt('--port', 8793), LIMIT = +opt('--limit', 3600) * 1000;
const SW = Object.fromEntries((opt('--query', '') || '').split('&').filter(Boolean).map((kv) => kv.split('=')));
const ROOT = path.resolve(__dirname, '../../..');

function tree(roots) {   // RSS (MiB) of the browser's process tree, the renderers apart
  const rows = execFileSync('ps', ['-A', '-o', 'pid=,ppid=,rss=,args='], { encoding: 'utf8', maxBuffer: 1 << 24 }).split('\n')
    .map((l) => l.trim().match(/^(\d+)\s+(\d+)\s+(\d+)\s+(.*)$/)).filter(Boolean).map((m) => ({ pid: +m[1], ppid: +m[2], rss: +m[3] / 1024, cmd: m[4] }));
  const kids = new Set(roots); let grew = true;
  while (grew) { grew = false; for (const r of rows) if (!kids.has(r.pid) && kids.has(r.ppid)) { kids.add(r.pid); grew = true; } }
  let renderer = 0, all = 0;
  for (const r of rows) if (kids.has(r.pid)) { all += r.rss; if (/--type=renderer/.test(r.cmd)) renderer = Math.max(renderer, r.rss); }
  return { renderer, all };
}

(async () => {
  const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  // a profile folder of our own, so the browser's process (and so its renderers) can be found by its arguments
  const prof = fs.mkdtempSync(path.join(require('os').tmpdir(), 'up-cost-'));
  let ctx, page, cdp, bpid;
  const errs = [], wslow = []; let mid = 1000;
  const browser = { close: async () => { await ctx.close(); fs.rmSync(prof, { recursive: true, force: true }); } };
  async function openBrowser() {
  ctx = await chromium.launchPersistentContext(prof, { args: ['--autoplay-policy=no-user-gesture-required'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
  bpid = (() => { try { return execFileSync('pgrep', ['-f', '--', '--user-data-dir=' + prof], { encoding: 'utf8' }).trim().split('\n').map(Number); } catch (_) { return null; } })();
  await ctx.addInitScript((sw) => {
    for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true');
    localStorage.setItem('oudcoach.oldUploadsGone', JSON.stringify({ n: 0, at: 1 }));
    for (const [k, v] of Object.entries(sw)) localStorage.setItem('oudcoach.' + k, v);
    window.__long = []; window.__wmsg = [];
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long.push([e.startTime + performance.timeOrigin, e.duration]); }).observe({ type: 'longtask', buffered: true }); } catch (_) {}
    const W = window.Worker;
    window.Worker = class extends W {
      constructor(u, o) {
        super(u, o); const name = String(u).split('/').pop().split('?')[0];
        window.__wmsg.push([Date.now(), name, 'start']);
        this.addEventListener('message', (e) => { const d = e.data || {}; window.__wmsg.push([Date.now(), name, d.type || '?', d.f ?? null, d.words ?? null]); });
      }
    };
  }, SW);
  page = ctx.pages()[0] || await ctx.newPage();
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
  page.on('crash', () => errs.push('PAGE CRASHED'));
  // CPU slowed CPU times, for the page and for every worker it starts (each worker is its own target)
  cdp = await ctx.newCDPSession(page);
  await cdp.send('Performance.enable');
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  // workers: auto-attach on this session (not flattened), then the same order through Target.sendMessageToTarget
  cdp.on('Target.attachedToTarget', async (ev) => {
    const name = (ev.targetInfo.url || '').split('/').pop();
    try { await cdp.send('Target.sendMessageToTarget', { sessionId: ev.sessionId, message: JSON.stringify({ id: ++mid, method: 'Emulation.setCPUThrottlingRate', params: { rate: CPU } }) }); }
    catch (e) { wslow.push([name, 'not slowed: ' + e.message.slice(0, 120)]); }
  });
  cdp.on('Target.receivedMessageFromTarget', (ev) => {
    try { const m = JSON.parse(ev.message); if (m.id > 1000) wslow.push([ev.targetId || ev.sessionId, m.error ? 'error: ' + JSON.stringify(m.error).slice(0, 120) : 'slowed']); } catch (_) {}
  });
  await cdp.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: false });
    await page.goto(`http://127.0.0.1:${PORT}/#/upload`, { waitUntil: 'load' });
  }
  await openBrowser();

  await page.waitForTimeout(2000);
  const mem = []; let stopMem = false;
  (async () => { while (!stopMem) {
    if (bpid) { try { const v = tree(bpid); let heap = null; try { const m = await Promise.race([cdp.send('Performance.getMetrics'), new Promise((r) => setTimeout(() => r(null), 400))]); const h = m && m.metrics.find((x) => x.name === 'JSHeapUsedSize'); heap = h ? h.value / 1048576 : null; } catch (_) {} v.heap = heap; mem.push([Date.now(), v]); } catch (_) {} }
    await new Promise((r) => setTimeout(r, 500)); } })();
  let t0 = Date.now();
  await page.setInputFiles('#upFile', rec);
  let done = false, why = '', readerDone = 0, cut = null;
  while (Date.now() - t0 < LIMIT) {
    await page.waitForTimeout(3000);
    if (INTERRUPT != null && !cut) {
      if (!readerDone) { try { if (await page.evaluate(() => window.__wmsg.some((m) => m[1] === 'upload-worker.js' && m[2] === 'done'))) readerDone = Date.now(); } catch (_) {} }
      if (readerDone && Date.now() - readerDone >= +INTERRUPT * 1000) {
        const firstSec = (Date.now() - t0) / 1000;
        if (FRESH) { await ctx.close(); await new Promise((r) => setTimeout(r, 1500)); await openBrowser(); }   // a new browser process, as when the phone ends the page
        else await page.reload({ waitUntil: 'load' });
        await page.waitForTimeout(2500);
        const msg = await page.evaluate(() => document.body.innerText).catch(() => '');
        cut = { firstSec: +firstSec.toFixed(1), afterReader: +INTERRUPT, message: (msg.match(/The app restarted[^\n]*/) || [''])[0] };
        t0 = Date.now();
        await page.setInputFiles('#upFile', rec);
        continue;
      }
    }
    if (AGAIN != null && cut && !cut.again && Date.now() - t0 >= +AGAIN * 1000) {
      await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(3000);
      const msg = await page.evaluate(() => document.body.innerText).catch(() => '');
      cut.again = (msg.match(/The app restarted[^\n]*/) || ['(no message)'])[0]; why = 'stopped twice on purpose'; break;
    }
    let txt = '';
    try { txt = await page.evaluate(() => document.body.innerText); } catch (e) { why = 'page gone: ' + e.message.slice(0, 100); break; }
    if (/Practice line 1 ›|Open song and practice/.test(txt)) { done = true; break; }
    if (/could not be|stopped|too big|too short/i.test(txt)) { why = 'error text: ' + (txt.match(/.*(could not be|stopped|too big|too short).*/i) || [''])[0].slice(0, 200); break; }
  }
  const total = (Date.now() - t0) / 1000;
  stopMem = true;
  const r = await page.evaluate(async () => {
    const recs = await new Promise((res) => { const q = indexedDB.open('oudcoach-mysongs', 1); q.onsuccess = () => { const t = q.result.transaction('songs').objectStore('songs').getAll(); t.onsuccess = () => res(t.result); }; q.onerror = () => res([]); });
    const rec = recs.sort((a, b) => (b.at || 0) - (a.at || 0))[0] || {};
    return { long: window.__long, wmsg: window.__wmsg, log: rec.log ? { steps: rec.log.steps, errors: rec.log.errors, file: rec.log.file, made: rec.log.made, progress: rec.log.progress, resumed: rec.log.resumed || null } : null,
      notes: rec.song ? rec.song.versions[0].passes.map((p) => p.notes) : null, maqam: rec.song ? rec.song.maqam || null : null };
  }).catch((e) => ({ fail: e.message }));
  await browser.close(); srv.kill();
  if (r.fail) { console.log(JSON.stringify({ done: false, why: r.fail, errs })); process.exit(1); }
  // stage windows (epoch ms): main-thread stages from the upload log, the reader's from its worker's words
  const T0 = r.log ? Date.parse(r.log.made) : t0;
  const marks = r.log ? Object.entries(r.log.steps).sort((a, b) => a[1] - b[1]) : [];
  const stages = []; let prev = ['start', 0];
  for (const [k, s] of marks) { stages.push({ stage: prev[0] === 'start' ? 'until ' + k : k, from: T0 + prev[1] * 1000, to: T0 + s * 1000 }); prev = [k, s]; }
  // marks are "step finished at": rename each window by the mark that ends it
  for (let i = 0; i < stages.length; i++) stages[i].stage = marks[i][0];
  const reader = []; let cur = null;
  for (const m of r.wmsg.filter((m) => m[1] === 'upload-worker.js' && m[2] === 'progress')) {
    if (!cur || cur.words !== m[4]) { if (cur) cur.to = m[0]; cur = { words: m[4], from: m[0], to: m[0] }; reader.push(cur); } else cur.to = m[0];
  }
  const wEnd = r.wmsg.find((m) => m[1] === 'upload-worker.js' && (m[2] === 'done' || m[2] === 'error'));
  if (cur && wEnd) cur.to = wEnd[0];
  const peak = (a, b) => { let x = 0, y = 0, z = 0; for (const [t, v] of mem) if (t >= a && t <= b) { x = Math.max(x, v.renderer); y = Math.max(y, v.all); z = Math.max(z, v.heap || 0); } return [Math.round(x), Math.round(y), Math.round(z)]; };
  const longIn = (a, b) => { const L = r.long.filter(([s]) => s >= a && s < b).map((x) => x[1]); return [L.length, Math.round(Math.max(0, ...L))]; };
  const row = (name, a, b) => { const [rp, ap, hp] = peak(a, b); const [n, w] = longIn(a, b); return { stage: name, sec: +((b - a) / 1000).toFixed(1), peakRendererMiB: rp, peakAllMiB: ap, peakHeapMiB: hp, longTasks: n, worstLongMs: w }; };
  const table = stages.map((s) => row(s.stage, s.from, s.to));
  const readerTable = reader.map((s) => row('reader: ' + s.words, s.from, s.to));
  const res = { rec: path.basename(rec), cpu: CPU, done, why, totalSec: +total.toFixed(1), seconds: r.log && r.log.file && r.log.file.seconds,
    peakRendererMiB: Math.round(Math.max(0, ...mem.map((m) => m[1].renderer))), peakAllMiB: Math.round(Math.max(0, ...mem.map((m) => m[1].all))),
    workersSlowed: wslow, resumed: r.log && r.log.resumed, interrupted: cut,
    sameAsRef: REF ? (() => { const ref = JSON.parse(fs.readFileSync(REF, 'utf8')); return JSON.stringify(ref.notesAll) === JSON.stringify(r.notes) && JSON.stringify(ref.maqam) === JSON.stringify(r.maqam); })() : null,
    // where the bar stood when each stage began: [stage, bar %] (log.progress: [seconds, bar %, seconds left] every 2 s)
    barAt: r.log && r.log.progress ? stages.map((s) => { const sec = (s.from - T0) / 1000, p = r.log.progress.filter((q) => q[0] <= sec).pop(); return [s.stage, p ? p[1] : 0]; }) : null,
    bar50: r.log && r.log.progress ? (() => { const p = r.log.progress.find((q) => q[1] >= 50); if (!p) return null; const st = stages.find((s) => (s.to - T0) / 1000 >= p[0]); return [p[0], st ? st.stage : '?']; })() : null,
    table, readerTable, notes: r.notes ? r.notes.map((p) => p.length) : null, errors: r.log && r.log.errors, errs };
  console.log(JSON.stringify(res, null, 1));
  if (out) fs.writeFileSync(out, JSON.stringify({ ...res, mem: mem.map(([t, v]) => [t - t0, Math.round(v.renderer), Math.round(v.all), v.heap == null ? null : Math.round(v.heap)]), notesAll: r.notes, maqam: r.maqam }));
  process.exit(done ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
