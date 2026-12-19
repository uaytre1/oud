// UNSURE RULES (2026-12-19, Builder 16): candidate second witnesses judged ALONE on unsure_study.mjs rows: per rule, the
// heard-only notes it would make sure, right / wrong / extra, by the reading's own reason (whyHeard) and by scene.
// usage: node tools/lab/exam/unsure_rules.mjs <rows.json> [--why "sieve ok"] [--detail rule]
import fs from 'node:fs';
const args = process.argv.slice(2), flag = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const rows = JSON.parse(fs.readFileSync(args[0])).filter((r) => r.heard);
const SC = { 'fast-mid-noise-low': false, 'fast-high-drum-voice': false, 'song-ajam-voice': false };   // r.scene.speech || r.scene.noisy of the 915 readings (printed by unsure_study --scene)
for (const r of rows) r.sc = r.rsc != null ? r.rsc : SC[r.piece] !== false;
const fold = (d) => ((d + 6) % 12 + 12) % 12 - 6, near = (a, b, tol = 0.5) => a != null && b != null && Math.abs(a - b) <= tol;
const cls = (a, b, tol = 0.5) => a != null && b != null && Math.abs(fold(a - b)) <= tol;
const sieveOk = (r) => r.why === 'sieve ok';
// MARGIN (pitch bins finer than a half step, as Basic Pitch's 3 bins a semitone): the measured pitch is nearer the written note
// than any other note the reading writes (its own keys), so a quarter-tone neighbour (mi / miN, la / laHF) is not confirmed
const margin = (r, p) => p != null && Math.abs(p - r.m) <= 0.5 && (r.own || []).every((o) => Math.abs(o - r.m) < 0.05 || Math.abs(p - r.m) < Math.abs(p - o));
const trust = (r, b = 0.4) => r.sureShare >= b;
export const RULES = {
  sieve: (r) => sieveOk(r),
  // W1: the note's own new sound (Diff-ACF) names its class AND pYIN on the raw sound names it in its octave
  dacfPyin: (r) => cls(r.nm.dacf, r.m) && near(r.nm.praw, r.m),
  dacfCls: (r) => cls(r.nm.dacf, r.m),
  prawAbs: (r) => near(r.nm.praw, r.m),
  // W2: the harmonics of the written pitch rise at the stroke, more than a half step either side
  harmRise3: (r) => r.hr.m >= 3 && r.hr.m >= r.hr.dn && r.hr.m >= r.hr.up,
  harmRise6: (r) => r.hr.m >= 6 && r.hr.m >= r.hr.dn && r.hr.m >= r.hr.up,
  // W3: the pitch settles on the written note before the next stroke (second half of the window)
  settle: (r) => near(r.yin.b, r.m),
  settleCls: (r) => cls(r.yin.b, r.m),
  yinAny: (r) => near(r.yin.a, r.m) || near(r.yin.b, r.m),
  // voice tests (vetoes): oud-gate isVoice; a glide
  notVoice: (r) => !r.ev.voice,
  click: (r) => r.ev.hi >= 1.5,
  noGlide: (r) => r.yin.glide == null || Math.abs(r.yin.glide) < 8,
};
const combos = {
  'sieve+dacfPyin': (r) => sieveOk(r) && RULES.dacfPyin(r),
  'sieve+dacfCls': (r) => sieveOk(r) && RULES.dacfCls(r),
  'sieve+prawAbs': (r) => sieveOk(r) && RULES.prawAbs(r),
  'sieve+harm3': (r) => sieveOk(r) && RULES.harmRise3(r),
  'sieve+harm6': (r) => sieveOk(r) && RULES.harmRise6(r),
  'sieve+settle': (r) => sieveOk(r) && RULES.settle(r),
  'sieve+settleCls': (r) => sieveOk(r) && RULES.settleCls(r),
  'sieve+yinAny': (r) => sieveOk(r) && RULES.yinAny(r),
  'sieve+click': (r) => sieveOk(r) && RULES.click(r),
  'sieve+notVoice': (r) => sieveOk(r) && RULES.notVoice(r),
  'sieve+dacfCls+settle': (r) => sieveOk(r) && RULES.dacfCls(r) && RULES.settle(r),
  'sieve+dacfPyin+settleCls': (r) => sieveOk(r) && RULES.dacfPyin(r) && RULES.settleCls(r),
  'sieve+harm3+settle': (r) => sieveOk(r) && RULES.harmRise3(r) && RULES.settle(r),
  'sieve+(dacfPyin|settle)': (r) => sieveOk(r) && (RULES.dacfPyin(r) || RULES.settle(r)),
  'sieve+(dacfCls|settle)+notVoice': (r) => sieveOk(r) && (RULES.dacfCls(r) || RULES.settle(r)) && RULES.notVoice(r),
  'F1 sieve+prawAbs': (r) => sieveOk(r) && RULES.prawAbs(r),
  'F2 sieve+(dacfCls|settle)+notVoice': (r) => sieveOk(r) && (RULES.dacfCls(r) || RULES.settle(r)) && RULES.notVoice(r),
  'F3 sieve+prawAbs+yinAny': (r) => sieveOk(r) && RULES.prawAbs(r) && RULES.yinAny(r),
  'F4 sieve+prawAbs+notVoice+noGlide': (r) => sieveOk(r) && RULES.prawAbs(r) && RULES.notVoice(r) && RULES.noGlide(r),
  'F5 sieve+praw margin': (r) => sieveOk(r) && margin(r, r.nm.praw),
  'F6 sieve+praw margin+(dacfCls|settle)': (r) => sieveOk(r) && margin(r, r.nm.praw) && (RULES.dacfCls(r) || RULES.settle(r)),
  'F7 F5+trust0.4': (r) => sieveOk(r) && margin(r, r.nm.praw) && trust(r),
  'F8 F6+trust0.4': (r) => sieveOk(r) && margin(r, r.nm.praw) && (RULES.dacfCls(r) || RULES.settle(r)) && trust(r),
  'F9 sieve+praw margin+settle margin': (r) => sieveOk(r) && margin(r, r.nm.praw) && (r.yin.b == null || margin(r, r.yin.b)),
  'F10 F9+trust0.4': (r) => sieveOk(r) && margin(r, r.nm.praw) && (r.yin.b == null || margin(r, r.yin.b)) && trust(r),
  'F11 sieve+praw margin+dacfCls+trust': (r) => sieveOk(r) && margin(r, r.nm.praw) && RULES.dacfCls(r) && trust(r),
  'F12 F11 + dacf margin': (r) => sieveOk(r) && margin(r, r.nm.praw) && RULES.dacfCls(r) && margin(r, r.m + fold(r.nm.dacf - r.m)) && trust(r),
  'F13 F11 or (F10 and click)': (r) => sieveOk(r) && margin(r, r.nm.praw) && trust(r) && (RULES.dacfCls(r) || ((r.yin.b == null || margin(r, r.yin.b)) && r.ev.hi >= 1.5)),
  // SCENE: the reader's own scene test (js/oud-gate.js classifyScene) says neither voice nor heavy noise
  'G1 F5 + scene': (r) => sieveOk(r) && margin(r, r.nm.praw) && r.sc,
  'G2 F11(no trust) + scene': (r) => sieveOk(r) && margin(r, r.nm.praw) && RULES.dacfCls(r) && r.sc,
  'G3 F13(no trust) + scene': (r) => sieveOk(r) && margin(r, r.nm.praw) && r.sc && (RULES.dacfCls(r) || ((r.yin.b == null || margin(r, r.yin.b)) && r.ev.hi >= 1.5)),
  'G4 F9 + scene': (r) => sieveOk(r) && margin(r, r.nm.praw) && (r.yin.b == null || margin(r, r.yin.b)) && r.sc,
  'other+dacfPyin+settle': (r) => r.why === 'sieve other' && RULES.dacfPyin(r) && RULES.settle(r),
  'other+prawAbs+settle': (r) => r.why === 'sieve other' && RULES.prawAbs(r) && RULES.settle(r),
};
const tab = (name, f) => {
  const c = { right: 0, wrong: 0, extra: 0 }, sc = {};
  for (const r of rows) if (f(r)) { c[r.lab]++; const k = r.scene + (r.low ? ' low' : ''); (sc[k] ||= { right: 0, wrong: 0, extra: 0 })[r.lab]++; }
  console.log(`${name.padEnd(34)} right ${String(c.right).padStart(4)} | wrong ${String(c.wrong).padStart(3)} | extra ${String(c.extra).padStart(3)}   ` + Object.entries(sc).map(([k, v]) => `${k}: ${v.right}/${v.wrong}/${v.extra}`).join('  '));
};
const T = { right: 0, wrong: 0, extra: 0 }; for (const r of rows) T[r.lab]++;
console.log(`heard-only notes: right ${T.right}, wrong ${T.wrong}, extra ${T.extra}   (scene: right/wrong/extra)`);
for (const [k, f] of Object.entries(RULES)) tab('ALONE ' + k, f);
for (const [k, f] of Object.entries(combos)) tab(k, f);
const det = flag('detail'); if (det) { const f = combos[det] || RULES[det]; for (const r of rows) if (f(r) && r.lab !== 'right') console.log(JSON.stringify(r)); }
