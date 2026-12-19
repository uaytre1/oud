// The tuning page (2026-12-19, the owner: "more reactive ... it ignores the mic input, or when there's a pause it doesn't
// move ... very easy for them to use ... better than Piano Tuner"). Every animation frame is read (tune/pitch.js); the dot
// follows at once (a 50 ms glide, snapped on each new pluck); silence fades the last reading but the next pluck shows at
// once. After each pluck the page compares with the pluck before on the same string: closer / further (turn the other way).
// Pegs differ from oud to oud (research, 2026-12-19), so the picture lights the string and says to follow it to its peg.
import { detect, midiOf, nearestString } from './pitch.js';
import { EN, AR, NOTE_AR } from './text.js';

const $ = (id) => document.getElementById(id);
const store = { get: (k, d) => { try { const v = localStorage.getItem('oudTune.' + k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } },
  set: (k, v) => { try { localStorage.setItem('oudTune.' + k, JSON.stringify(v)); } catch (_) {} } };

// ---- words
let lang = new URLSearchParams(location.search).get('lang') || store.get('lang', 'ar');   // Arabic first: the page is for Saudi beginners
const HAS_AR = Object.keys(AR).length > 0;
if (!HAS_AR) lang = 'en';
const tr = (k, vars = {}) => String((lang === 'ar' && AR[k]) || EN[k][0]).replace(/\{(\w+)\}/g, (_, v) => vars[v] ?? '');
function applyLang() {
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = tr(el.dataset.t); });
  $('lang').textContent = lang === 'ar' ? 'English' : 'العربية';
  $('lang').hidden = !HAS_AR;
  document.title = tr('title'); renderPresets(); renderStrings(); drawOud(); paintRef();
}
$('lang').onclick = () => { lang = lang === 'ar' ? 'en' : 'ar'; store.set('lang', lang); applyLang(); };

// ---- strings: 1-4 the same on every oud; 5 and 6 differ (the app's TUNING_PRESETS_6; string 6 always below string 5)
const TOP = [{ n: 1, midi: 60, en: 'C' }, { n: 2, midi: 55, en: 'G' }, { n: 3, midi: 50, en: 'D' }, { n: 4, midi: 45, en: 'A' }];
const PRESETS = [
  { id: 'fa-do', s5: 41, s6: 36, en: 'Arabic' }, { id: 'sol-fa', s5: 43, s6: 41, en: 'Egyptian' },
  { id: 'fa-re', s5: 41, s6: 38, en: 'Bayati bass' }, { id: 'sol-re', s5: 43, s6: 38, en: 'Traditional' },
];
const LAT = { 36: 'C', 38: 'D', 40: 'E', 41: 'F', 43: 'G' };
let preset = PRESETS.find((p) => p.id === store.get('preset', 'fa-do')) || PRESETS[0];
let five = store.get('five', false);
const strings = () => [...TOP, { n: 5, midi: preset.s5, en: LAT[preset.s5] }, ...(five ? [] : [{ n: 6, midi: preset.s6, en: LAT[preset.s6] }])];
function renderPresets() {
  const pair = (p) => `<span>${tr('stringN', { n: 5 })}: ${NOTE_AR[p.s5]}</span>${five ? '' : `<span>${tr('stringN', { n: 6 })}: ${NOTE_AR[p.s6]}</span>`}`;
  $('presets').innerHTML = PRESETS.map((p) => `<button class="preset${p === preset ? ' on' : ''}" data-p="${p.id}"><b>${pair(p)}</b>${lang === 'ar' ? '' : `<span>${p.en}</span>`}</button>`).join('');
  $('five').checked = five;
}
$('presets').onclick = (e) => { const b = e.target.closest('[data-p]'); if (!b) return; preset = PRESETS.find((p) => p.id === b.dataset.p); store.set('preset', preset.id); done.clear(); renderPresets(); renderStrings(); drawOud(); };
$('five').onchange = () => { five = $('five').checked; store.set('five', five); done.clear(); renderPresets(); renderStrings(); drawOud(); };

// ---- state
const done = new Set();
let locked = null, cur = null, ref = store.get('ref', 440);
const st = { ring: [], slope: 0, moveShown: -9, disp: null, target: null, lastVoiced: -9, onsetT: -9, pluck: [], lastPluck: {}, goodSince: null, dbs: [], floor: -70, heardOnce: false, sw: null };
window.tuneState = st;   // read by the tests

function renderStrings() {
  const list = strings();
  $('strings').className = 'strings' + (five ? ' five' : '');
  $('strings').innerHTML = list.map((s) => `<button class="str${cur && cur.n === s.n ? ' now' : ''}${locked && locked.n === s.n ? ' locked' : ''}${done.has(s.n) ? ' ok' : ''}" data-n="${s.n}"><b>${NOTE_AR[s.midi]}</b><span>${tr('stringN', { n: s.n })}</span></button>`).join('');
  $('auto').classList.toggle('on', !locked);
  $('done').hidden = !(done.size && list.every((s) => done.has(s.n)));
  const s = locked || cur;
  $('hear').textContent = tr('hear', { note: s ? NOTE_AR[s.midi] : '' });
  $('hear').hidden = !s;
  $('follow').textContent = s ? tr('follow', { n: s.n }) : tr('pegTip');
}
$('strings').onclick = (e) => {
  const b = e.target.closest('[data-n]'); if (!b) return;
  const s = strings().find((x) => x.n === +b.dataset.n);
  locked = locked && locked.n === s.n ? null : s; cur = locked || cur; snapNext(); clearTrend(); renderStrings(); drawOud();
};
$('auto').onclick = () => { locked = null; renderStrings(); drawOud(); };

// ---- the oud picture: the neck as the player sees it looking down (as in the owner's videos): the head (pegbox) on the
// left, string 1 (the thinnest) at the bottom, string 6 at the top; the string to tune lit, a dashed line to the pegbox
function drawOud() {
  const list = strings(), s = locked || cur, N = list.length, y0 = 30, y1 = 122;
  const ys = (i) => y1 - (i * (y1 - y0)) / Math.max(1, N - 1);   // list[0] = string 1 at the bottom
  let g = `<defs><linearGradient id="w" y1="0" y2="1" x1="0" x2="0"><stop offset="0" stop-color="#5e3a1f"/><stop offset=".5" stop-color="#7a4a26"/><stop offset="1" stop-color="#5e3a1f"/></linearGradient></defs>`;
  g += `<path d="M8 22 L74 16 L74 136 L8 130 Z" fill="#4a2a14"/>`;                                   // the pegbox
  for (let k = 0; k < 6; k++) { const x = 16 + k * 10; g += `<rect x="${x}" y="4" width="6" height="16" rx="3" fill="#2e1a0c"/><rect x="${x + 3}" y="132" width="6" height="16" rx="3" fill="#2e1a0c"/>`; }
  g += `<rect x="74" y="16" width="7" height="120" rx="2" fill="#efe4cf"/>`;                            // the nut
  g += `<path d="M81 18 L352 12 L352 140 L81 134 Z" fill="url(#w)"/>`;                                // the neck
  list.forEach((q, i) => {
    const y = ys(i), on = s && s.n === q.n, w = 0.9 + (q.midi < 46 ? 1.1 : q.midi < 52 ? 0.6 : 0.2);
    for (const dy of q.n === 6 ? [0] : [-1.8, 1.8]) g += `<line x1="76" y1="${y + dy}" x2="352" y2="${y + dy}" stroke="${on ? '#ffd257' : '#e9dcc4'}" stroke-width="${on ? w + 1.2 : w}"${on ? ' filter="drop-shadow(0 0 3px #ffb300)"' : ''}/>`;
    if (on) g += `<path d="M74 ${y} L40 ${y}" stroke="#ffd257" stroke-width="3" stroke-dasharray="5 4"><animate attributeName="stroke-dashoffset" from="18" to="0" dur=".8s" repeatCount="indefinite"/></path><circle cx="34" cy="${y}" r="7" fill="none" stroke="#ffd257" stroke-width="3"/>`;
    g += `<circle cx="340" cy="${y}" r="9" fill="${on ? '#ffd257' : '#f3e7d2'}"/><text x="340" y="${y + 4.5}" font-size="13" font-weight="700" text-anchor="middle" fill="#2a1d12" font-family="sans-serif">${q.n}</text>`;
  });
  $('oud').innerHTML = g;
}

// ---- settings sheet (the gear): strings 5-6, 5 strings only, the reference pitch; the main screen stays simple
$('gear').onclick = () => { $('sheet').hidden = false; };
$('closeSheet').onclick = () => { $('sheet').hidden = true; };
$('sheet').onclick = (e) => { if (e.target === $('sheet')) $('sheet').hidden = true; };
// ---- reference pitch (any reference is normal: 440, 432, 400, 390 ... the owner's standing order 59)
const REFS = [440, 432, 400, 390];
function paintRef() {
  const hz = `<bdi dir="ltr">${ref} Hz</bdi>`;
  $('refTitle').innerHTML = tr('ref', { c: '@@' }).replace(/@@\s*Hz/, hz); $('ref').innerHTML = hz;
  $('refPresets').innerHTML = REFS.map((h) => `<button data-r="${h}" class="${h === ref ? 'on' : ''}">${h}</button>`).join('');
}
$('refPresets').onclick = (e) => { const b = e.target.closest('[data-r]'); if (!b) return; ref = +b.dataset.r; store.set('ref', ref); paintRef(); };
$('refDown').onclick = () => { ref = Math.max(380, ref - 1); store.set('ref', ref); paintRef(); };
$('refUp').onclick = () => { ref = Math.min(460, ref + 1); store.set('ref', ref); paintRef(); };

// ---- hear the note: a plucked tone (a few harmonics, decaying), so the person can also tune by ear
let ctx = null;
$('hear').onclick = () => {
  const s = locked || cur; if (!s || !ctx) return;
  const f = ref * 2 ** ((s.midi - 69) / 12), t = ctx.currentTime, out = ctx.createGain();
  out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(0.5, t + 0.01); out.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
  out.connect(ctx.destination); hearUntil = t + 2.3;
  [1, 0.5, 0.33, 0.2].forEach((a, h) => { const o = ctx.createOscillator(), gg = ctx.createGain(); o.frequency.value = f * (h + 1); gg.gain.value = a; o.connect(gg).connect(out); o.start(t); o.stop(t + 2.3); });
};
let hearUntil = 0;   // while the page itself plays, the mic is not read (it would hear its own tone)

// ---- listening
let an = null, buf = null, raf = 0;
$('start').onclick = async () => {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    await ctx.resume();
    const ms = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } });
    an = ctx.createAnalyser(); an.fftSize = 4096; an.smoothingTimeConstant = 0;
    ctx.createMediaStreamSource(ms).connect(an); buf = new Float32Array(an.fftSize);
    $('startView').hidden = true; $('tuneView').hidden = false; $('noMic').hidden = true;
    cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  } catch (e) { $('noMic').hidden = false; }
};

let snapPending = true;
function snapNext() { snapPending = true; st.disp = null; st.pluck = []; st.pluckDone = false; st.ring = []; }
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };

let lastT = 0;
function loop() {
  raf = requestAnimationFrame(loop);
  const t = ctx.currentTime, dt = Math.min(0.1, t - lastT); lastT = t;
  if (t < hearUntil) return;
  an.getFloatTimeDomainData(buf);
  const r = detect(buf, ctx.sampleRate);
  // the room's floor (slow down, quick up only while quiet) and a pluck = a quick 6 dB rise
  st.dbs.push([t, r.db]); while (st.dbs.length && t - st.dbs[0][0] > 0.12) st.dbs.shift();
  const before = st.dbs[0][1];
  if (r.db < st.floor + 6) st.floor += (r.db - st.floor) * Math.min(1, dt * 2); else st.floor += dt * 0.5;
  const sounding = r.hz > 0 && r.clarity > 0.8 && r.db > Math.max(-64, st.floor + 9);
  // a pluck: a quick 6 dB rise, or a sound starting after a quiet moment (a soft pluck, or the very first one)
  const onset = t - st.onsetT > 0.12 && ((r.db > before + 6 && r.db > -58) || (sounding && t - st.lastVoiced > 0.25));
  if (onset) { if (!st.pluckDone) finishPluck(); st.onsetT = t; snapNext(); }
  const voiced = sounding;
  if (voiced) {
    const midi = midiOf(r.hz, ref);
    let hit;
    if (locked) { const c = (midi - locked.midi) * 100, k = Math.round(c / 1200); hit = { s: locked, cents: c - k * 1200 }; }
    else {
      hit = nearestString(midi, strings());
      // stay on the string being tuned unless a new pluck says otherwise (no flicking between 4 and 5)
      if (hit && cur && hit.s.n !== cur.n && !snapPending) { const c = (midi - cur.midi) * 100; if (Math.abs(c) < 260) hit = { s: cur, cents: c }; }
    }
    if (hit) {
      if (!cur || hit.s.n !== cur.n) { cur = hit.s; clearTrend(); renderStrings(); drawOud(); }
      st.target = hit.cents; st.lastVoiced = t; st.heardOnce = true; st.far = false;
      if (snapPending || st.disp == null) { st.disp = hit.cents; snapPending = false; }
      else st.disp += (hit.cents - st.disp) * (1 - Math.exp(-dt / 0.05));
      if (t - st.onsetT > 0.1 && t - st.onsetT < 0.9) st.pluck.push(hit.cents);
      // MOVING: while a string rings, a peg being turned moves its note: shown live (which peg, and which way tightens)
      if (t - st.onsetT > 0.25) { st.ring.push([t, hit.cents]); while (st.ring.length && t - st.ring[0][0] > 0.4) st.ring.shift(); } else st.ring = [];
      st.slope = 0;
      if (st.ring.length >= 8 && st.ring.at(-1)[0] - st.ring[0][0] > 0.3) {
        const n = st.ring.length, mt = st.ring.reduce((a, x) => a + x[0], 0) / n, mc = st.ring.reduce((a, x) => a + x[1], 0) / n;
        let sxy = 0, sxx = 0; for (const [x, y] of st.ring) { sxy += (x - mt) * (y - mc); sxx += (x - mt) ** 2; }
        st.slope = sxx ? sxy / sxx : 0;   // cents a second; a ringing string alone drifts a few at most
      }
      if (Math.abs(st.slope) > 12) { st.moveShown = t; const k = st.slope > 0 ? 'up' : 'down'; $('trend').textContent = tr(k === 'up' ? 'movingUp' : 'movingDown'); $('trend').className = 'trend ' + k; }
      // the verdict 0.6 s after the pluck (enough readings to judge; waiting for the string to die took 2 s)
      if (!st.pluckDone && t - st.onsetT >= 0.6 && st.pluck.length >= 4) { finishPluck(); st.pluckDone = true; }
    } else { st.far = true; st.lastVoiced = t; }
  }
  paint(t);
}
function clearTrend() { $('trend').textContent = '\u00a0'; $('trend').className = 'trend'; }
function finishPluck() {
  if (!cur || st.pluck.length < 4) return;
  if (ctx && ctx.currentTime - st.moveShown < 1) { st.lastPluck[cur.n] = median(st.pluck); st.pluck = []; return; }
  const v = median(st.pluck), prev = st.lastPluck[cur.n];
  (st.trace ||= []).push([+ctx.currentTime.toFixed(2), cur.n, +v.toFixed(1), prev == null ? null : +prev.toFixed(1), st.pluck.length]);
  st.lastPluck[cur.n] = v; st.pluck = [];
  if (prev == null || Math.abs(prev) <= 5) { $('trend').textContent = ' '; $('trend').className = 'trend'; return; }
  const d = Math.abs(v) - Math.abs(prev), crossed = Math.sign(v) !== Math.sign(prev) && Math.abs(v) > 5;
  const k = crossed ? 'overshot' : d < -2 ? 'closer' : d > 2 ? 'further' : 'same';
  $('trend').textContent = tr(k); $('trend').className = 'trend ' + k;
}
function paint(t) {
  const silent = t - st.lastVoiced > 0.3, c = st.disp;
  if (silent && st.pluck.length >= 4 && !st.pluckDone) { finishPluck(); st.pluckDone = true; }
  document.body.classList.toggle('faded', silent && c != null);
  const say = $('say'), dot = $('dot');
  if (st.far && !silent) { say.textContent = tr('notOpen'); say.className = 'say far'; dot.classList.remove('on'); return; }
  if (c == null || !cur) { say.textContent = tr('pluck'); say.className = 'say'; dot.className = 'dot'; $('note').textContent = '–'; $('cents').innerHTML = '&nbsp;'; return; }
  const a = Math.abs(c), cls = a <= 5 ? 'good' : a <= 15 ? 'near' : 'far';
  $('note').textContent = NOTE_AR[cur.midi];
  $('note').style.color = silent ? '' : `var(--${cls === 'good' ? 'green' : cls === 'near' ? 'amber' : 'ink'})`;
  $('cents').textContent = tr('cents', { c: '\u2066' + (c > 0 ? '+' : c < 0 ? '-' : '') + Math.round(a) + '\u2069' });   // isolated left-to-right: the sign stays before the number in Arabic
  dot.className = 'dot on ' + cls;
  dot.style.left = 50 + Math.max(-50, Math.min(50, c)) + '%';   // the bar spans ±50 cents
  if (silent) { say.textContent = tr('pluckAgain'); say.className = 'say'; st.goodSince = null; return; }
  say.textContent = a <= 5 ? '✓ ' + tr('inTune') : c < 0 ? tr(a > 25 ? 'tightenMore' : 'tighten') : tr(a > 25 ? 'loosenMore' : 'loosen');
  say.className = 'say ' + cls;
  if (a <= 5) { st.goodSince ??= t; if (t - st.goodSince > 0.35 && !done.has(cur.n)) { done.add(cur.n); renderStrings(); } } else st.goodSince = null;
}

applyLang();
