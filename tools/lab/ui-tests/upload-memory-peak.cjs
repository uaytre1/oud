// Where an upload's memory peaks, step by step (UP_MEMORY_PEAK, 2026-12-18, Builder 9; long uploads stop on the iPhone).
// One upload through the real file input, in a NEW browser process (a page reloaded in the same process keeps the old
// page's memory: that is how 841 MiB was once misread). Every 100 ms the renderer's physical footprint (what iOS counts;
// RSS too, as tools/lab/ui-tests/upload-phone-cost.cjs measured) by tools/lab/ui-tests/footprint-sampler.py; every 400 ms
// the JS heap and the ArrayBuffer backing stores of the page and of each worker (CDP Runtime.getHeapUsage), so what is
// alive at the peak can be told; the page's step marks (js/my-songs.js memMark: decoded, each resample, worker start, ...)
// and the worker's progress words; the page's long tasks (freezes). At the end the saved song and the reading
// (log.reading, its own timings left out) are written to <out>.reading.json with a SHA-256, so two runs (a switch off and
// on) can be compared byte for byte. Nothing in the app is changed.
// usage: PWMOD=<playwright> node tools/lab/ui-tests/upload-memory-peak.cjs <recording> <out.json> [--query 'k=v&k=v']
//   [--port 8794] [--cpu 1] [--limit 600] [--hash] (--hash: a checksum of every sound array posted to and from the reader's
//   worker, to prove the reader got the very same samples; it costs main-thread time, so freezes are not measured with it)
// (the recording is private: never in git). Exit 1 when the upload does not finish.
const { chromium } = require(process.env.PWMOD || 'playwright');
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto'), { spawn, execFileSync } = require('child_process');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const FLAGS = new Set(['--hash', '--probe-only', '--snapshot']);   // the options without a value
const [rec, out] = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--') && !FLAGS.has(args[i - 1])));
const PROBE_WORDS = opt('--probe-words', null) ? new RegExp(opt('--probe-words', null)) : null;   // --probe <s> counts from when the page says these words, not from the reader's start
const PROBE = opt('--probe', null), PROBE_ONLY = args.includes('--probe-only'), SNAPSHOT = args.includes('--snapshot');
const CPU = +opt('--cpu', 1), PORT = +opt('--port', 8794), LIMIT = +opt('--limit', 600) * 1000, HASH = args.includes('--hash');
const SW = Object.fromEntries((opt('--query', '') || '').split('&').filter(Boolean).map((kv) => kv.split('=')));
const ROOT = path.resolve(__dirname, '../../..');

(async () => {
  const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'up-mem-'));
  const errs = [], heaps = [], sessions = new Map(); let mid = 1000;
  const ctx = await chromium.launchPersistentContext(prof, { args: ['--autoplay-policy=no-user-gesture-required'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
  const bpid = execFileSync('pgrep', ['-f', '--', '--user-data-dir=' + prof], { encoding: 'utf8' }).trim().split('\n').map(Number).sort((a, b) => a - b)[0];
  const fpFile = out + '.footprint.tsv';
  const sampler = spawn('python3', [path.join(__dirname, 'footprint-sampler.py'), String(bpid), fpFile, '100'], { stdio: 'ignore' });
  await ctx.addInitScript(([sw, hash]) => {
    for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true');
    localStorage.setItem('oudcoach.oldUploadsGone', JSON.stringify({ n: 0, at: 1 }));
    for (const [k, v] of Object.entries(sw)) localStorage.setItem('oudcoach.' + k, v);
    window.__long = []; window.__wmsg = []; window.__marks = []; window.__sums = [];
    window.__upMark = (k) => window.__marks.push([Date.now(), k]);
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long.push([e.startTime + performance.timeOrigin, e.duration]); }).observe({ type: 'longtask', buffered: true }); } catch (_) {}
    // FNV-1a over the float bits: a checksum with no copy of the array (a copy would add to the memory measured)
    const sum = (a) => { const u = new Uint32Array(a.buffer, a.byteOffset, a.length); let h = 0x811c9dc5; for (let i = 0; i < u.length; i++) h = Math.imul(h ^ u[i], 16777619) >>> 0; return h.toString(16) + ':' + a.length; };
    const sums = (d, dir) => { if (!hash || !d || typeof d !== 'object' || !/upload-worker/.test(dir)) return; for (const [k, v] of Object.entries(d)) if (v instanceof Float32Array) window.__sums.push([dir, k, sum(v)]); };
    const W = window.Worker;
    window.Worker = class extends W {
      constructor(u, o) {
        super(u, o); const name = String(u).split('/').pop().split('?')[0]; this.__name = name;
        window.__wmsg.push([Date.now(), name, 'start']);
        this.addEventListener('message', (e) => { const d = e.data || {}; if (d.type !== 'progress') sums(d, 'from ' + name); window.__wmsg.push([Date.now(), name, d.type || '?', d.f ?? null, d.words ?? null]); });
      }
      postMessage(d, t) { if (d && typeof d === 'object') { sums(d, 'to ' + this.__name); window.__wmsg.push([Date.now(), 'page', 'post', Object.keys(d).join(',')]); } return super.postMessage(d, t); }
    };
  }, [SW, HASH]);
  const page = ctx.pages()[0] || await ctx.newPage();
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
  page.on('crash', () => errs.push('PAGE CRASHED'));
  const cdp = await ctx.newCDPSession(page);
  if (CPU > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  const pending = new Map();
  cdp.on('Target.attachedToTarget', (ev) => { sessions.set(ev.sessionId, (ev.targetInfo.url || '').split('/').pop()); });
  cdp.on('Target.detachedFromTarget', (ev) => { sessions.delete(ev.sessionId); });
  cdp.on('Target.receivedMessageFromTarget', (ev) => {
    try { const m = JSON.parse(ev.message); const p = pending.get(m.id); if (p) { pending.delete(m.id); p(m.result || (m.error ? { error: m.error } : null)); } } catch (_) {}
  });
  await cdp.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: false });
  const wsend = (sid, method, params = {}, wait = 300) => new Promise((res) => {
    const id = ++mid; pending.set(id, res); setTimeout(() => { if (pending.delete(id)) res(null); }, wait);
    cdp.send('Target.sendMessageToTarget', { sessionId: sid, message: JSON.stringify({ id, method, params }) }).catch((e) => { pending.delete(id); res({ error: e.message }); });
  });
  const workerHeap = (sid) => wsend(sid, 'Runtime.getHeapUsage');
  // --probe: what is alive. queryObjects runs a full garbage collection first, so the heap before and after it tells
  // garbage not yet collected from memory still held; then the big typed arrays and audio buffers, by length
  const LIST = `function () { return this.map((a) => [a.constructor.name, a.length ?? a.byteLength, (a.buffer ? a.buffer.byteLength : a.byteLength) || 0, a.numberOfChannels || 0]).filter((x) => x[2] > 1e6 || x[3]).sort((p, q) => q[2] - p[2]).slice(0, 40); }`;
  async function probeOne(send) {
    const before = await send('Runtime.getHeapUsage');
    const found = {};
    for (const proto of ['Float32Array', 'Float64Array', 'Int32Array', 'Uint8Array', 'Int16Array', 'ArrayBuffer', 'AudioBuffer']) {
      const e = await send('Runtime.evaluate', { expression: `typeof ${proto} === 'undefined' ? null : ${proto}.prototype` });
      if (!e || !e.result || !e.result.objectId) { found[proto] = 'no prototype: ' + JSON.stringify(e).slice(0, 200); continue; }
      const q = await send('Runtime.queryObjects', { prototypeObjectId: e.result.objectId });
      if (!q || !q.objects) { found[proto] = 'no query: ' + JSON.stringify(q).slice(0, 200); continue; }
      const l = await send('Runtime.callFunctionOn', { objectId: q.objects.objectId, functionDeclaration: LIST, returnByValue: true });
      found[proto] = l && l.result ? l.result.value : 'no list: ' + JSON.stringify(l).slice(0, 300);
    }
    const after = await send('Runtime.getHeapUsage');
    return { before: before && [MiB(before.usedSize), MiB(before.backingStorageSize)], after: after && [MiB(after.usedSize), MiB(after.backingStorageSize)], found };
  }
  // the page's biggest objects at the probe (a heap snapshot: ArrayBuffer stores included) and what holds each
  async function snapshotTop() {
    let chunks = []; const on = (e) => chunks.push(e.chunk);
    cdp.on('HeapProfiler.addHeapSnapshotChunk', on);
    await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false });
    cdp.off('HeapProfiler.addHeapSnapshotChunk', on);
    const snap = JSON.parse(chunks.join('')); chunks = null;
    const m = snap.snapshot.meta, NF = m.node_fields.length, EF = m.edge_fields.length, nodes = snap.nodes, edges = snap.edges, str = snap.strings;
    const nT = m.node_types[0], eT = m.edge_types[0], iType = m.node_fields.indexOf('type'), iName = m.node_fields.indexOf('name'), iSize = m.node_fields.indexOf('self_size'), iEc = m.node_fields.indexOf('edge_count');
    const iEType = m.edge_fields.indexOf('type'), iEName = m.edge_fields.indexOf('name_or_index'), iTo = m.edge_fields.indexOf('to_node');
    const N = nodes.length / NF, firstEdge = new Uint32Array(N + 1);
    for (let i = 0; i < N; i++) firstEdge[i + 1] = firstEdge[i] + nodes[i * NF + iEc];
    const ret = Array.from({ length: N }, () => []);
    for (let i = 0; i < N; i++) for (let e = firstEdge[i]; e < firstEdge[i + 1]; e++) { const et = eT[edges[e * EF + iEType]]; if (et === 'weak') continue; ret[edges[e * EF + iTo] / NF].push([i, et === 'element' || et === 'hidden' ? edges[e * EF + iEName] : str[edges[e * EF + iEName]]]); }
    const label = (i) => nT[nodes[i * NF + iType]] + ':' + String(str[nodes[i * NF + iName]]).slice(0, 50);
    const top = [];
    for (let i = 0; i < N; i++) { const sz = nodes[i * NF + iSize]; if (sz > 1e6) top.push([sz, i]); }
    top.sort((a, b) => b[0] - a[0]);
    return top.slice(0, 15).map(([sz, i]) => {
      const path = []; let cur = i; const seen = new Set([i]);
      for (let d = 0; d < 9; d++) { const r = ret[cur].find(([j]) => !seen.has(j)); if (!r) break; path.push(r[1] + ' <- ' + label(r[0])); seen.add(r[0]); cur = r[0]; }
      return { MiB: +(sz / 1048576).toFixed(1), node: label(i), heldBy: path };
    });
  }
  async function probe() {
    const outp = { snapshot: SNAPSHOT ? await snapshotTop().catch((e) => 'snapshot failed: ' + e.message) : null, page: await probeOne((m, p) => cdp.send(m, p).catch((e) => ({ error: e.message }))) };
    for (const [sid, name] of sessions) outp[name] = await probeOne((m, p) => wsend(sid, m, p, 20000));
    return outp;
  }
  const MiB = (v) => (v == null ? null : Math.round(v / 1048576));
  await page.goto(`http://127.0.0.1:${PORT}/#/upload`, { waitUntil: 'load' });
  await page.waitForTimeout(2500);
  let stop = false, paused = false;
  (async () => { while (!stop) {
    if (paused) { await new Promise((r) => setTimeout(r, 100)); continue; }
    const t = Date.now(), row = { t };
    try { const h = await Promise.race([cdp.send('Runtime.getHeapUsage'), new Promise((r) => setTimeout(() => r(null), 300))]); if (h) row.page = [MiB(h.usedSize), MiB(h.backingStorageSize)]; } catch (_) {}
    for (const [sid, name] of sessions) { const h = await workerHeap(sid); if (h) row[name] = [MiB(h.usedSize), MiB(h.backingStorageSize)]; }
    heaps.push(row);
    await new Promise((r) => setTimeout(r, Math.max(50, 400 - (Date.now() - t))));
  } })();
  const t0 = Date.now();
  await page.setInputFiles('#upFile', rec);
  let done = false, why = '', probed = null, readerAt = 0;
  while (Date.now() - t0 < LIMIT) {
    await page.waitForTimeout(2000);
    if (PROBE != null && !probed) {
      if (!readerAt) { try { if (PROBE_WORDS ? PROBE_WORDS.test(await page.evaluate(() => document.body.innerText)) : await page.evaluate(() => window.__wmsg.some((m) => m[1] === 'upload-worker.js' && m[2] === 'start'))) readerAt = Date.now(); } catch (_) {} }
      if (readerAt && Date.now() - readerAt >= +PROBE * 1000) { paused = true; await new Promise((r) => setTimeout(r, 500)); probed = { atSec: +((Date.now() - t0) / 1000).toFixed(1), ...(await probe()) }; console.log('PROBE', JSON.stringify(probed)); if (PROBE_ONLY) { why = 'probe only'; break; } paused = false; }
    }
    let txt = '';
    try { txt = await page.evaluate(() => document.body.innerText); } catch (e) { why = 'page gone: ' + e.message.slice(0, 100); break; }
    if (/Practice line 1 ›|Open song and practice/.test(txt)) { done = true; break; }
    if (/could not be|stopped|too big|too short/i.test(txt)) { why = 'error text: ' + (txt.match(/.*(could not be|stopped|too big|too short).*/i) || [''])[0].slice(0, 200); break; }
  }
  if (!done && !why) why = 'over the limit';
  const total = (Date.now() - t0) / 1000;
  stop = true;
  const r = await page.evaluate(async () => {
    const recs = await new Promise((res) => { const q = indexedDB.open('oudcoach-mysongs', 1); q.onsuccess = () => { const t = q.result.transaction('songs').objectStore('songs').getAll(); t.onsuccess = () => res(t.result); }; q.onerror = () => res([]); });
    const rec = recs.sort((a, b) => (b.at || 0) - (a.at || 0))[0] || {};
    return { long: window.__long, wmsg: window.__wmsg, marks: window.__marks, sums: window.__sums,
      log: rec.log ? { steps: rec.log.steps, errors: rec.log.errors, file: rec.log.file, made: rec.log.made, resumed: rec.log.resumed || null, notesRead: rec.log.notesRead, levelsRead: rec.log.levelsRead, reading: rec.log.reading } : null,
      song: rec.song || null };
  }).catch((e) => ({ fail: e.message }));
  await ctx.close(); srv.kill();
  await new Promise((res) => { sampler.on('exit', res); setTimeout(() => { try { sampler.kill(); } catch (_) {} res(); }, 3000); });
  fs.rmSync(prof, { recursive: true, force: true });
  if (r.fail) { console.log(JSON.stringify({ done: false, why: r.fail, errs })); process.exit(1); }
  // the result, its own timings left out (the reader's and The Ear's seconds; the song's id and date)
  const TIMES = new Set(['seconds', 'earSeconds']);
  const clean = (v) => JSON.parse(JSON.stringify(v, (k, x) => (TIMES.has(k) ? 0 : typeof x === 'number' && Number.isNaN(x) ? 'NaN' : x)));
  // the song's id (made from the upload's time) is in its id and its recording's name: left out
  const song = r.song ? JSON.parse(JSON.stringify({ ...r.song, id: null }).split(JSON.stringify(r.song.id)).join('null')) : null;
  const result = { song: clean(song), notesRead: r.log && r.log.notesRead, levelsRead: r.log && r.log.levelsRead, reading: r.log ? clean(r.log.reading) : null };
  const body = JSON.stringify(result), sha = crypto.createHash('sha256').update(body).digest('hex');
  fs.writeFileSync(out + '.reading.json', body);
  // footprint samples: epoch ms, renderer footprint, renderer RSS, pid, all
  const fp = fs.existsSync(fpFile) ? fs.readFileSync(fpFile, 'utf8').trim().split('\n').map((l) => l.split('\t').map(Number)) : [];
  // marks in time order: the page's (memMark), the upload log's steps, the worker's start / first progress word / done
  const T0 = r.log ? Date.parse(r.log.made) : t0;
  const marks = [...r.marks.map(([t, k]) => [t, 'page: ' + k])];
  let lastWords = null;
  for (const m of r.wmsg) {
    if (m[1] === 'page' && m[2] === 'post') marks.push([m[0], 'post to worker (' + m[3] + ')']);
    else if (m[2] === 'start') marks.push([m[0], m[1] + ' start']);
    else if (m[2] === 'progress') { if (m[4] && m[4] !== lastWords) { marks.push([m[0], 'reader: ' + m[4]]); lastWords = m[4]; } }
    else marks.push([m[0], m[1] + ' ' + m[2]]);
  }
  if (r.log) for (const [k, s] of Object.entries(r.log.steps)) marks.push([T0 + s * 1000, 'log: ' + k]);
  marks.sort((a, b) => a[0] - b[0]);
  const endT = fp.length ? fp[fp.length - 1][0] : Date.now();
  const windows = marks.map(([t, k], i) => ({ from: t, to: i + 1 < marks.length ? marks[i + 1][0] : endT, after: k }));
  windows.unshift({ from: t0 - 2000, to: marks.length ? marks[0][0] : endT, after: 'idle, file chosen' });
  const heapAt = (a, b) => { let best = null; for (const h of heaps) if (h.t >= a - 200 && h.t <= b + 200) { const s = Object.entries(h).filter(([k]) => k !== 't').reduce((z, [, v]) => z + (v[0] || 0) + (v[1] || 0), 0); if (!best || s > best.s) best = { s, h }; } return best ? Object.fromEntries(Object.entries(best.h).filter(([k]) => k !== 't')) : null; };
  const longIn = (a, b) => { const L = r.long.filter(([s]) => s >= a && s < b).map((x) => x[1]); return [L.length, Math.round(Math.max(0, ...L))]; };
  const table = windows.map((w) => {
    let pk = 0, pr = 0, pt = null; for (const s of fp) if (s[0] >= w.from && s[0] <= w.to && s[1] > pk) { pk = s[1]; pr = s[2]; pt = s[0]; }
    const [n, worst] = longIn(w.from, w.to);
    return { after: w.after, atSec: +((w.from - t0) / 1000).toFixed(1), sec: +((w.to - w.from) / 1000).toFixed(1), peakFootprintMiB: Math.round(pk), rssAtPeakMiB: Math.round(pr), heapsMiB: heapAt(pt || w.from, pt || w.to), longTasks: n, worstLongMs: worst };
  });
  const top = fp.reduce((b, s) => (s[1] > b[1] ? s : b), [0, 0, 0]);
  const atTop = table.find((w, i) => top[0] >= windows[i].from && top[0] <= windows[i].to);
  const res = { rec: path.basename(rec), query: SW, cpu: CPU, hash: HASH, done, why, totalSec: +total.toFixed(1), file: r.log && r.log.file,
    peakFootprintMiB: Math.round(top[1]), peakRssMiB: Math.round(Math.max(0, ...fp.map((s) => s[2]))), peakAtSec: +((top[0] - t0) / 1000).toFixed(1), peakAfter: atTop ? atTop.after : null,
    heapsAtPeak: heapAt(top[0], top[0]), longestFreezeMs: Math.round(Math.max(0, ...r.long.map((x) => x[1]))),
    resultSha256: sha, notes: r.song ? r.song.versions[0].passes.map((p) => p.notes.length) : null, maqam: r.song ? r.song.maqam : null,
    sums: r.sums, probed, errors: r.log && r.log.errors, errs, table };
  console.log(JSON.stringify(res, null, 1));
  fs.writeFileSync(out, JSON.stringify({ ...res, heaps }, null, 1));
  process.exit(done ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
