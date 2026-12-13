// ERRLOG (review T3, 2026-12-13): the last 30 problems the app met on this phone, so a bug in the practice loop or in
// storage leaves a trace. Each entry: message, file:line, the screen (route hash), the build, the time. Kept in
// localStorage ('oudcoach.errlog'), and in memory when storage itself is what fails. Fed by window 'error' and
// 'unhandledrejection' after boot (startErrlog) and by note(e, where) in the catches that would otherwise hide a loss
// (progress not saved, My songs not read, the tuner's mic). Sent with every take (Send to Claude) and shown in Settings.
// No DOM, so the pure parts run in Node (tools/ci/unit/tech-errlog.test.mjs).
const KEY = 'oudcoach.errlog', MAX = 30;
let mem = null, build = '', started = false;
const ls = () => { try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch (_) { return null; } };

function load() {
  if (mem) return mem;
  try { const v = JSON.parse(ls()?.getItem(KEY) || '[]'); mem = Array.isArray(v) ? v : []; } catch (_) { mem = []; }
  return mem;
}
function save() { try { ls()?.setItem(KEY, JSON.stringify(mem)); } catch (_) { /* storage full: kept in memory for this session */ } }

// 'js/app.js:123' from a url and a line, or from the first frame of a stack that names one of our files
export function fileLine(url, line) {
  if (url) return String(url).replace(/^.*?\/((?:js\/)?[\w.-]+\.(?:m?js|html))(?:[?#].*)?$/, '$1') + (line ? ':' + line : '');
  return '';
}
function fromStack(stack) {
  const m = /((?:js\/)?[\w.-]+\.m?js)(?:\?[^:)\s]*)?:(\d+)(?::\d+)?/.exec(String(stack || ''));
  return m ? `${m[1]}:${m[2]}` : '';
}

export function setBuild(b) { build = String(b || ''); }

/** Keep one problem. e: an Error, a DOMException, a string or anything thrown; where: what the app was doing. */
export function note(e, where = '') {
  const L = load();
  const msg = e == null ? 'unknown' : typeof e === 'string' ? e : (e.name && e.name !== 'Error' ? e.name + ': ' : '') + (e.message || String(e));
  const entry = {
    t: Date.now(), msg: String(msg).slice(0, 300), where: String(where || '').slice(0, 80),
    at: (e && typeof e === 'object' && fromStack(e.stack)) || '',
    hash: typeof location !== 'undefined' ? location.hash : '', build,
  };
  L.push(entry);
  if (L.length > MAX) L.splice(0, L.length - MAX);
  save();
  return entry;
}

export const errors = () => load().slice();
export function clearErrors() { mem = []; save(); }

/** "3 problems since Tue 9 Dec" or "2 problems today" (null when there are none) */
export function errSummary(now = Date.now()) {
  const L = load(); if (!L.length) return null;
  const d = new Date(L[0].t), days = Math.round((now - L[0].t) / 864e5);
  const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const since = days < 1 && new Date(now).getDate() === d.getDate() ? 'today' : `${DAY[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}`;
  return { n: L.length, since, text: `${L.length} problem${L.length === 1 ? '' : 's'} ${since === 'today' ? 'today' : 'since ' + since}` };
}
/** the log as plain text (Copy in Settings) */
export function errText() {
  return errors().map((x) => `${new Date(x.t).toISOString()} ${x.build} ${x.hash || '#/'} ${x.where ? '[' + x.where + '] ' : ''}${x.msg}${x.at ? ' (' + x.at + ')' : ''}`).join('\n');
}

/** After boot: every uncaught error and rejected promise is kept. */
export function startErrlog(b) {
  if (b) setBuild(b);
  if (started || typeof window === 'undefined') return; started = true;
  window.addEventListener('error', (ev) => {
    const t = ev.target;
    if (t && t !== window && (t.src || t.href)) { const u = t.src || t.href; if (/\.(m?js|css)(\?|$)/.test(u)) note(`could not load ${fileLine(u)}`, 'load'); return; }
    const e = ev.error, n = note(e || ev.message, 'error');
    if (!n.at && ev.filename) { n.at = fileLine(ev.filename, ev.lineno); save(); }
  }, true);
  window.addEventListener('unhandledrejection', (ev) => note(ev.reason, 'promise'));
}
