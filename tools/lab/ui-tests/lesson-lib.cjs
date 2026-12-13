// Shared helpers for the lesson UI tests (lesson worker, 2026-12-11). Run with Playwright's Node:
//   PWMOD=<.../pw/node_modules/playwright> BASE=http://127.0.0.1:8864/ node tools/lab/ui-tests/lesson-<name>.cjs
// The virtual player (lesson-vp.js, from the usability critique) replaces the mic with a stream the test controls and plays
// what the lesson asks with the app's own oud sound (Slowly: the next note; In time: every note at its time).
const path = require('path');
const { chromium } = require(process.env.PWMOD || 'playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8864/';
const SILENT = process.env.SILENT_WAV || '';

async function launch({ fresh = false, seed = {}, vp = true, w = 390, h = 844 } = {}) {
  const args = ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'];
  if (SILENT) args.push(`--use-file-for-fake-audio-capture=${SILENT}%noloop`);
  const b = await chromium.launch({ args });
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  await ctx.grantPermissions(['microphone'], { origin: BASE.replace(/\/$/, '') });
  await ctx.addInitScript(({ fresh, seed }) => {
    if (sessionStorage.getItem('__seeded')) return; sessionStorage.setItem('__seeded', '1');
    if (!fresh) for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true');
    for (const [k, v] of Object.entries(seed)) localStorage.setItem('oudcoach.' + k, JSON.stringify(v));
  }, { fresh, seed });
  if (vp) await ctx.addInitScript({ path: path.join(__dirname, 'lesson-vp.js') });
  const p = await ctx.newPage();
  // R11 (review 2026-12-13): the phone's safe areas, as on the owner's kind of iPhone (the tests never set one, so they passed
  // while every lesson step scrolled by the home-indicator inset). INSETS=off for none. Portrait: 34 px at the bottom of a
  // Face-ID phone (h >= 800), 0 on an SE, 20 on an iPad; on its side: 47 left and right (the notch band) and 21 at the bottom.
  const ins = insetsFor(w, h);
  if (ins) { try { const c = await ctx.newCDPSession(p); await c.send('Emulation.setSafeAreaInsetsOverride', { insets: ins }); } catch (_) {} }
  const log = [];
  p.on('pageerror', (e) => log.push('PAGEERROR ' + e.message));
  p.on('console', (m) => { if (m.type() === 'error') log.push('CONSOLE ' + m.text()); });
  return { b, ctx, p, log };
}
function insetsFor(w, h) {
  if ((process.env.INSETS || 'on') === 'off') return null;
  if (w > h) return w >= 1000 ? { top: 0, left: 0, right: 0, bottom: 20 } : { top: 0, left: 47, right: 47, bottom: 21 };
  return { top: 0, left: 0, right: 0, bottom: w >= 700 ? 20 : h >= 800 ? 34 : 0 };
}
const vis = `(e) => !!e && !e.hidden && !e.closest('[hidden]') && e.getBoundingClientRect().height > 0`;
async function waitResult(p, secs = 40) {
  for (let k = 0; k < secs * 4; k++) { await p.waitForTimeout(250); if (await p.evaluate(() => !document.querySelector('#result').hidden && document.querySelector('#result').innerText.trim().length > 0)) return true; }
  return false;
}
// what the result card says, and where it sits against the button bar
async function readResult(p) {
  return p.evaluate(() => {
    const q = (s) => document.querySelector(s), box = q('#result'), foot = q('.lesson-foot');
    const txt = (s) => { const e = box.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; };
    const rb = box.getBoundingClientRect(), fb = foot.getBoundingClientRect();
    const ring = box.querySelector('.r-ring2');
    return { ring: ring ? (ring.getAttribute('aria-label') || ring.innerText.replace(/\s+/g, ' ').trim()) : '', ringFull: !!(ring && ring.classList.contains('full')),
      ringCls: ring ? ring.className : '', mood: txt('.r-mood'), head: txt('.r-head'), sub: txt('.r-sub'), tip: txt('.r-tip'), next: txt('.r-next'),
      checks: [...box.querySelectorAll('.r3')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()),
      resultBottom: Math.round(Math.max(...[...box.children].filter((e) => e.getBoundingClientRect().height > 0).map((e) => e.getBoundingClientRect().bottom)) + scrollY), footTop: Math.round(fb.top + scrollY), scrollH: document.scrollingElement.scrollHeight, inner: innerHeight,
      live: (q('#resultSay') && q('#resultSay').getAttribute('aria-live') && q('#resultSay').textContent) || box.getAttribute('aria-live') || '', focusIn: box.contains(document.activeElement), label: (document.activeElement && document.activeElement.innerText || '').replace(/\s+/g, ' ').slice(0, 80) };
  });
}
module.exports = { launch, waitResult, readResult, BASE, vis, insetsFor };
