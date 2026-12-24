// DOZAN: does every place that listens (and plays) follow the tuning set in Settings? Made plucks at a true frequency go into
// the page's microphone; the page is opened at A = 440 and the tuning is changed in Settings with no reload. At every place right
// notes must be taken and notes a half step off must not. The plucks are made here from Hz, never with the app's own reference.
// usage: PWMOD=<playwright> node tools/lab/ui-tests/dozan-places.cjs [390,415,440] [slow,time,...] [site folder]   (JSON lines, then a table)
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PWMOD || 'playwright');
const HZ = (process.argv[2] || '390,415,432,440,446').split(',').map(Number), ONLY = process.argv[3] && process.argv[3] !== 'all' ? process.argv[3].split(',') : null;
const ROOT = path.resolve(process.argv[4] || path.join(__dirname, '../../..'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.m4a': 'audio/mp4', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const serve = () => new Promise((r) => { const s = http.createServer((q, a) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html';
  fs.readFile(f, (e, b) => { if (e || !f.startsWith(ROOT)) { a.writeHead(404); return a.end(); } a.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); a.end(b); }); }); s.listen(0, '127.0.0.1', () => r(s)); });

const inPage = () => {   // the made oud: a microphone the test plays into, and an ear on what the app plays
  const T = window.__t = { hz: 440, ac: null, k: 0 };
  const Own = window.AudioContext; let mic = null;
  T.ready = async () => { const A = await import('./js/audio.js'); T.A = A; T.N = (await import('./js/notes.js')).NOTES; T.ac = A.audioCtx(); mic ||= T.ac.createMediaStreamDestination(); return T; };
  navigator.mediaDevices.getUserMedia = async () => { await T.ready(); return mic.stream.clone(); };
  const cache = new Map();
  T.buf = (f) => { const key = f.toFixed(2); if (cache.has(key)) return cache.get(key); const sr = T.ac.sampleRate, n = Math.round(1.1 * sr), b = T.ac.createBuffer(1, n, sr), d = b.getChannelData(0); let s = 7;
    for (const cents of [-1, 1]) { const g = f * 2 ** (cents / 1200); for (let h = 1; h <= 12 && h * g < 7000; h++) { const a = 0.16 / h ** 1.1, w = 2 * Math.PI * h * g / sr, q = (1.6 + 0.55 * h) / sr; for (let i = 0; i < n; i++) d[i] += a * Math.exp(-q * i) * Math.sin(w * i + h); } }
    for (let i = 0; i < 0.006 * sr; i++) { s = (s * 16807) % 2147483647; d[i] += 0.5 * (s / 1073741824 - 1) * (1 - i / (0.006 * sr)); }
    for (let i = 0; i < 0.03 * sr; i++) d[n - 1 - i] *= i / (0.03 * sr); cache.set(key, b); return b; };
  let last = null;
  T.pluck = (m, when = 0, exact = false) => { const off = exact ? 0 : [0, 7, -9, 4, -6, 10][T.k++ % 6] / 100, f = T.hz * 2 ** ((m + off - 69) / 12), t = Math.max(T.ac.currentTime + 0.02, when), src = T.ac.createBufferSource(), g = T.ac.createGain();
    src.buffer = T.buf(f); if (last && last.t < t) last.g.gain.setTargetAtTime(0, t - 0.01, 0.012); src.connect(g).connect(mic); src.start(t); last = { g, t }; return t; };
  T.off = (m, w) => T.pluck(m + 1.1 * Math.sign(w), 0, true);   /* a wrong note: a half step and a little off. (Slowly takes a note less than one half step off when the song has no nearer note: an older rule, js/analyze.js pitchMatch.) */
  T.wait = (ms) => new Promise((r) => setTimeout(r, ms));
  T.until = async (f, ms = 8000) => { const e = performance.now() + ms; while (performance.now() < e) { const v = f(); if (v) return v; await T.wait(40); } return null; };
};

const PLACES = {
  // Slowly: before every asked note a wrong one (a half step off), then the right one
  slow: async (p, id = 'shakwai', line = 1) => p.evaluate(async () => {
    const T = window.__t, c = window.__coach, o = { right: 0, rightOf: 0, wrong: 0, wrongOf: 0, lost: [] }; await T.ready();
    document.querySelector('#mainBtn').click(); const pr = c.practice; if (!await T.until(() => pr.active && pr.list)) return { ...o, bad: 'not started' };
    await T.wait(500);
    for (let k = 0; k < 7 && pr.active && pr.wi < pr.list.length; k++) {
      const wi = pr.wi, n = pr.list[wi], w = k % 2 ? -1 : 1;
      if (k < 6) { o.wrongOf++; T.off(n.midi, w); await T.wait(850); if (pr.wi !== wi) { o.wrong++; o.lost.push(`took ${w > 0 ? '+' : ''}${w} for ${n.key || n.ar}`); continue; } }
      o.rightOf++; for (let q = 0; q < 6 && pr.active && pr.wi === wi; q++) { const left = pr.left, at = T.pluck(n.midi); await T.until(() => pr.wi !== wi || pr.left !== left, 900); if (pr.wi === wi && pr.left === left) break; await T.wait(Math.max(0, 420 - 1000 * (T.ac.currentTime - at))); }
      if (pr.wi !== wi || !pr.active) o.right++; else { o.lost.push(`lost ${n.key || n.ar}`); break; }
      await T.wait(300);
    }
    if (pr.active) pr.stop(false, true); return o;
  }),
  // In time: every third main note a half step off
  time: async (p) => p.evaluate(async () => {
    const T = window.__t, c = window.__coach, o = { right: 0, rightOf: 0, wrong: 0, wrongOf: 0, lost: [] }; await T.ready(); const pr = c.practice; delete c.lastResult;
    document.querySelector('#mainBtn').click(); if (!await T.until(() => pr.active && pr.alongStart != null)) return { ...o, bad: 'not started' };
    const off = new Set(), all = pr.groups.flatMap((g) => g.notes || [g]).filter((n) => !n.grace);
    all.forEach((n, k) => { const bad = k % 3 === 2; if (bad) off.add(n.i); T.pluck(n.midi + (bad ? (k % 2 ? -1.1 : 1.1) : 0), pr.alongStart + (n.t - pr.base) / pr.alongSpeed); });
    await T.until(() => c.lastResult, 40000); const res = c.lastResult; if (!res) return { ...o, bad: 'no result' };
    for (const it of res.items) { if (it.ref.grace) continue; const took = it.status === 'ok' && it.grade !== 'far'; if (off.has(it.ref.i)) { o.wrongOf++; if (took) { o.wrong++; o.lost.push(`took ${it.ref.key} ${it.cents}`); } } else { o.rightOf++; if (took) o.right++; else o.lost.push(`${it.ref.key} ${it.status} ${it.cents ?? ''}`); } }
    return o;
  }),
  ear: async (p) => p.evaluate(async () => {
    const T = window.__t, c = window.__coach, o = { right: 0, rightOf: 0, wrong: 0, wrongOf: 0, lost: [] }; await T.ready(); const S = c.byEar.state;
    document.querySelector('#mainBtn').click(); if (!await T.until(() => S.active && S.targets.length)) return { ...o, bad: 'not started' };
    for (let k = 0; k < 6 && S.active && S.phase === 'find'; k++) { await T.until(() => T.ac.currentTime > S.quietUntil + 0.1, 30000); const wi = S.wi, n = S.targets[wi], w = k % 2 ? -1 : 1; if (!n) break;
      o.wrongOf++; T.off(n.midi, w); await T.wait(850); if (S.wi !== wi) { o.wrong++; continue; }
      o.rightOf++; T.pluck(n.midi); await T.until(() => S.wi !== wi, 1200); if (S.wi !== wi) o.right++; else { o.lost.push(`lost ${n.key}`); break; } await T.wait(350); }
    c.byEar.stop(); return o;
  }),
  // Call and response (its own page): the phrase is called, he answers right; before the first note one a half step off
  echo: async (p) => p.evaluate(async () => {
    const T = window.__t, c = window.__coach, e = c.coach.echo, o = { right: 0, rightOf: 0, wrong: 0, wrongOf: 0, lost: [] }; await T.ready();
    document.querySelector('#ecGo').click(); if (!await T.until(() => e.state === 'respond', 20000)) return { ...o, bad: 'no turn ' + e.state };
    await T.wait(600); const P = e.P();
    for (let j = 0; j < P.length; j++) { o.wrongOf++; T.off(P[j].midi, j % 2 ? -1 : 1); await T.wait(750); if (e.marks[j] === 'ok') { o.wrong++; continue; } if (e.j !== j) { o.lost.push(`moved on at ${j}`); o.wrongOf--; e.j = j; e.marks.length = j; }
      o.rightOf++; T.pluck(P[j].midi); await T.until(() => e.marks[j] === 'ok', 900); if (e.marks[j] === 'ok') o.right++; else o.lost.push(`lost ${P[j].key}`); }
    e.stop(true); return o;
  }),
  // Write what I play: every pluck must be written with its own name
  write: async (p) => p.evaluate(async () => {
    const T = window.__t, w = window.__coach.coach.write, o = { right: 0, rightOf: 0, wrong: 0, wrongOf: 0, lost: [] }; await T.ready(); document.querySelector('#wrGo').click(); await T.until(() => w.on); await T.wait(500);
    for (const m of [60, 58, 57, 56, 55, 53, 51.3, 50, 48, 46, 45, 43]) { const n0 = w.notes.length; o.rightOf++; T.pluck(m); await T.until(() => w.notes.length > n0, 800); const x = w.notes[w.notes.length - 1]; await T.wait(250);
      if (w.notes.length === n0 || !x) { o.lost.push(`nothing for ${m}`); continue; } o.wrongOf++; if (x.key && Math.abs(T.N[x.key].midi - m) < 0.01) o.right++; else { o.wrong++; o.lost.push(`${m} written ${x.key} (${x.midi.toFixed(2)})`); } }
    w.stop(true); return o;
  }),
  taqsim: async (p) => p.evaluate(async () => {
    const T = window.__t, q = window.__coach.coach.taqsim, o = { right: 0, rightOf: 0, wrong: 0, wrongOf: 0, lost: [] }; await T.ready(); if (q.sw && q.sw.on()) document.querySelector('#tqDrone').click();
    document.querySelector('#tqGo').click(); await T.until(() => q.on); await T.wait(500); const sc = [...new Set(q.scale().map((n) => n.midi))].filter((m) => m >= 48).slice(0, 7), pc = (a, b) => Math.abs((((a - b) % 12) + 18) % 12 - 6);
    const outs = sc.flatMap((m) => [m + 0.5, m + 1, m - 1]).filter((m) => m <= 62 && sc.every((x) => pc(x, m) > 0.45)).slice(0, 5);
    for (const [m, want] of [...sc.map((m) => [m, true]), ...outs.map((m) => [m, false])]) { const n0 = q.trail.length; T.pluck(m); await T.until(() => q.trail.length > n0, 800); const x = q.trail[q.trail.length - 1], got = q.trail.length > n0; await T.wait(250);
      if (want) { o.rightOf++; if (got && x.in) o.right++; else o.lost.push(`${m} ${got ? 'said outside' : 'not heard'}`); } else { o.wrongOf++; if (got && x.in) { o.wrong++; o.lost.push(`${m} said inside`); } } }
    q.stop(true); return o;
  }),
  tone: async (p) => p.evaluate(async () => {
    const T = window.__t, q = window.__coach.coach.tone, o = { right: 0, rightOf: 0, wrong: 0, wrongOf: 0, lost: [] }; await T.ready(); const { nameOf } = await import('./js/notes.js');
    document.querySelector('#toGo').click(); await T.until(() => q.on); await T.wait(500); q.hist.length = 0;
    for (const m of [60, 57, 53]) { const n0 = q.hist.length; T.pluck(m); await T.until(() => q.hist.length > n0, 2600); o.rightOf++; o.wrongOf++; const x = q.hist[0]; if (x && q.hist.length > n0 && x.ar === nameOf(m).ar) o.right++; else { if (q.hist.length > n0) o.wrong++; o.lost.push(`${m} read ${x && x.ar}`); } }
    q.stop(true); return o;
  }),
  // The risha trainer, step by step, across the strings of the oud that is set
  trainer: async (p) => p.evaluate(async () => {
    const T = window.__t, o = { right: 0, rightOf: 0, wrong: 0, wrongOf: 0, lost: [] }; await T.ready(); document.querySelector('#pacePats button[data-pat="walk1"]').click();
    document.querySelector('#paceModes button[data-mode="step"]').click(); document.querySelector('#paceGo').click(); const at = () => parseInt(document.querySelector('#paceCount').textContent, 10);
    if (!await T.until(() => at() > 0)) return { ...o, bad: 'not started' }; await T.wait(500); const S = await T.strings();
    for (let k = 0; k < 10; k++) { const i = at(), sm = /string (\d)/.exec(document.querySelector('#paceMsg').textContent + ' ' + document.querySelector('#paceNote').textContent), s = S.find((x) => x.n === +(sm || [])[1]); if (!s) { o.lost.push('no string asked: ' + document.querySelector('#paceMsg').textContent); break; }
      if (k % 2 === 0) { o.wrongOf++; T.off(s.midi, k % 4 ? 1 : -1); await T.wait(700); if (at() !== i) { o.wrong++; continue; } }
      o.rightOf++; T.pluck(s.midi); await T.until(() => at() !== i, 900); if (at() !== i) o.right++; else { o.lost.push(`string ${s.n} (${s.midi}): ${document.querySelector('#paceMsg').textContent}`); } await T.wait(120); }
    document.querySelector('#paceGo').click(); return o;
  }),
  // The tuner: each open string reads 0 when it is at the set tuning, and a half step off is not in tune
  tuner: async (p) => p.evaluate(async () => {
    const T = window.__t, tu = window.__coach.tuner, o = { right: 0, rightOf: 0, wrong: 0, wrongOf: 0, lost: [] }; await T.ready(); await T.until(() => tu.active, 4000); await T.wait(400); const S = await T.strings();
    for (const s of S) for (const [d, want] of [[0, true], [0.45, false]]) { T.k = 0; T.pluck(s.midi + d); await T.wait(900); const v = tu.tracker.view, ok = !!(v.string && v.string.n === s.n && v.settled != null && Math.abs(v.settled) <= 10);
      if (want) { o.rightOf++; if (ok) o.right++; else o.lost.push(`string ${s.n}: ${v.string && v.string.n} ${v.settled}`); } else { o.wrongOf++; if (ok) o.wrong++; } await T.wait(300); }
    return o;
  }),
  // What the app plays: its pitch in cents from the set tuning (right = within 6 cents)
  plays: async (p) => p.evaluate(async () => {
    const T = window.__t, o = { right: 0, rightOf: 0, wrong: 0, wrongOf: 0, lost: [] }; await T.ready(); const P = await import('./js/plucks.js'), { analyzeFrame } = await import('./js/tuner.js'); await P.loadPlucks();
    const read = (b, m) => { const d = b.getChannelData(0), sr = b.sampleRate, want = T.hz * 2 ** ((m - 69) / 12); const f = analyzeFrame(d.slice(Math.round(0.35 * sr), Math.round(0.35 * sr) + 8192), sr); const c = f.cands.map((x) => 1200 * Math.log2(x.f / want)).sort((a, b) => Math.abs(a) - Math.abs(b))[0]; return c; };
    for (const m of [60, 57, 53, 50, 45]) { const n = [{ t: 0, dur: 1, midi: m, string: 3 }]; for (const [w, f] of [['plucks', () => P.renderPlucks(n, 1, { sr: 48000 })], ['computer', () => T.A.renderOffline(n)]]) { o.rightOf++; o.wrongOf++; const c = read(await f(), m); if (Math.abs(c) <= 8) o.right++; else { o.wrong++; o.lost.push(`${w} ${m}: ${c && c.toFixed(1)} cents`); } } }
    const d = window.__coach.coach.drone; d.start(2); const f = d.nodes.oscs[0].frequency.value; d.stop(true); o.rightOf++; o.wrongOf++; if (Math.abs(1200 * Math.log2(f / (T.hz * 2 ** ((50 - 69) / 12)))) < 1) o.right++; else { o.wrong++; o.lost.push('drone ' + f); }
    return o;
  }),
};
const AT = { slow: ['shakwai', '#/lesson/1/slow'], time: ['shakwai', '#/lesson/1/time'], ear: ['shakwai', '#/lesson/1/ear'],
  echo: ['shakwai', '#/echo'], write: ['shakwai', '#/write'], taqsim: ['shakwai', '#/taqsim'], tone: ['shakwai', '#/tone'], trainer: ['shakwai', '#/pace'], tuner: ['shakwai', '#/tuner'], plays: ['shakwai', '#/'],
  warmup: ['warmups', '#/lesson/1/slow'], maqam: ['maqamat', '#/lesson/1/slow'] };

module.exports = { inPage, serve };
if (require.main === module) (async () => {
  const srv = await serve(), base = `http://127.0.0.1:${srv.address().port}/`, b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
  const table = {}, errs = [];
  const run = async (hz) => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), p = await c.newPage(); p.on('pageerror', (e) => errs.push(`${hz}: ${e.message}`)); await p.addInitScript(inPage);
    await p.addInitScript((s) => { if (!localStorage.length) { for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true'); localStorage.setItem('oudcoach.song', '"shakwai"'); localStorage.setItem('oudcoach.tab', '"home"'); if (s) { localStorage.setItem('oudcoach.s5', '1'); localStorage.setItem('oudcoach.s6', '3'); } } }, process.env.SET === 'dodo');
    const open = async () => { await p.goto(`${base}?o=${Math.random()}`); await p.waitForFunction(() => window.__oudStarted === true); await p.waitForTimeout(500);
    await p.evaluate((hz) => { const T = window.__t; T.hz = hz; T.strings = async () => { const N = await import('./js/notes.js'), g = (k) => JSON.parse(localStorage.getItem('oudcoach.' + k) || '0'); const s = N.STRINGS.map((x) => ({ ...x })); Object.assign(s[4], N.STRING5_OPTIONS[g('s5')]); Object.assign(s[5], N.STRING6_OPTIONS[g('s6')]); return s; }; }, hz); };
    await open();
    await p.evaluate(async (hz) => { const T = window.__t; location.hash = '#/settings'; await T.wait(300); const r = document.querySelector('#setRef'); if (![...r.options].some((o) => o.value === String(hz))) r.append(new Option(hz, hz)); r.value = String(hz); r.dispatchEvent(new Event('change', { bubbles: true })); }, hz);
    for (const k of Object.keys(AT)) { if (ONLY && !ONLY.includes(k)) continue; const [id, hash] = AT[k];
      try {
        if (id !== 'shakwai') { await p.evaluate((id) => localStorage.setItem('oudcoach.song', JSON.stringify(id)), id); await open(p); }   // an exercise: the page is opened again, the tuning comes from the phone's store
        await p.evaluate(async ([id, hash]) => { location.hash = '#/practice'; await window.__t.wait(250); location.hash = hash; await window.__t.wait(600); }, [id, hash]);
        const r = await (PLACES[k] || PLACES.slow)(p); (table[k] ||= {})[hz] = r; if (r.bad || r.lost.length) console.log(JSON.stringify({ hz, place: k, ...r }));
      } catch (e) { (table[k] ||= {})[hz] = { right: 0, rightOf: 0, wrong: 0, wrongOf: 0, bad: e.message.slice(0, 200) }; console.log(hz, k, e.message.slice(0, 300)); }
    }
    await c.close();
  };
  const each = +(process.env.EACH || 2), Q = [...HZ]; await Promise.all(Array.from({ length: each }, async () => { while (Q.length) await run(Q.shift()); }));
  console.log('| place | ' + HZ.map((h) => `A = ${h}`).join(' | ') + ' |\n|---|' + HZ.map(() => '---|').join(''));
  for (const k of Object.keys(AT)) if (table[k]) console.log(`| ${k} | ` + HZ.map((h) => { const r = table[k][h]; return r.bad ? r.bad.slice(0, 40) : `${r.right}/${r.rightOf} right, ${r.wrongOf - r.wrong}/${r.wrongOf} refused`; }).join(' | ') + ' |');
  console.log('page errors', errs.length, [...new Set(errs)].slice(0, 5)); await b.close(); srv.close();
})();
