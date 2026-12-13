// NOTE_NAME (2026-12-12, words critique W1 W2 W3 W10): ONE way to draw every Arabic note name, everywhere.
//   A name is an isolate held left to right, so its sign is always on its right:  <bdi class="n" dir="ltr">سي♭</bdi>
//   A run of Arabic (a list of names, or a name inside an Arabic phrase) is ONE right-to-left isolate, so a list keeps
//   its order in any sentence and reads right to left like the chips:  Practice <bdi class="nr" dir="rtl">سي♭ دو لا</bdi> first
// Before (build .79): only names WITH a sign were isolated (notes.js isoName), a plain name was a strong Arabic letter,
// so "Practice سي♭ دو لا first" drew as سي♭ لا دو (the first note last), and in prose the sign went to the left (♭½مي).
// Three ways in, one look:
//   1. automatic: tightSigns() (note-signs.js, started by app.js) runs fixNames() on every text the app shows, so
//      strings built anywhere (song "about" texts, path, how-to, toasts, results, tuner) need no change;
//   2. noteHTML(note) / notesHTML(list) for code that builds markup (the same output as 1, plus the octave mark);
//   3. arNotes(text) for places without HTML (canvas, SVG <text>, <option>, confirm()): the same isolates as
//      invisible Unicode marks (LRI U+2066 / RLI U+2067 ... PDI U+2069).
// One sign set: ♭ ♯ ♮ ½♭ ½♯. A "#" written after a name is drawn as ♯.

const LET = '\\u0621-\\u065F\\u066E-\\u06D3\\u06D5-\\u06FF\\u0750-\\u077F\\uFB50-\\uFDFF\\uFE70-\\uFEFF';   // Arabic letters (no digits, no ، ؛ ؟)
const NAME = '(?:صول|دو|ري|مي|فا|لا|سي)';
// one Arabic word: optional isolate mark, letters, an optional sign (a name's), optional closing mark
const WORD = `\\u2066?[${LET}]+(?:½?[♭♯♮#])?\\u2069?`;
// what may sit between two Arabic words of one run: anything that is not a letter, a digit or a line break
// (the same stretch the Unicode bidi rules would have joined into the Arabic run; digits stay outside, W5 / isoWord)
const GAP = '[^\\p{L}\\p{N}\\n\\u2066-\\u2069]+';
const RUN = new RegExp(`${WORD}(?:${GAP}${WORD})*`, 'gu');
const WORD_G = new RegExp(WORD, 'gu');
const IS_NOTE = new RegExp(`^\\u2066?${NAME}(½?[♭♯♮#])?\\u2069?$`, 'u');
const HAS_AR = new RegExp(`[${LET}]`, 'u');
const ISO = /[\u2066-\u2069]/g;
const PLAIN_ISO = new RegExp(`^\\u2066${NAME}\\u2069$`, 'u');

/** true for a note name with or without its sign (دو, سي♭, مي½♭, \u2066فا♯\u2069) */
export const isNoteName = (w) => IS_NOTE.test(w);
const clean = (w) => w.replace(ISO, '').replace(/#/g, '♯');

// split a run into its parts: [{ t: text, note: bool, word: bool }]
function partsOf(run) {
  const out = []; let last = 0;
  run.replace(WORD_G, (w, i) => {
    if (i > last) out.push({ t: run.slice(last, i) });
    out.push({ t: w, word: true, note: IS_NOTE.test(w) });
    last = i + w.length; return w;
  });
  if (last < run.length) out.push({ t: run.slice(last) });
  return out;
}

// the Arabic runs of a text: [{ i, end, single }] ; a "(" opened inside a run takes its ")" along (else it splits)
function runsOf(t) {
  const out = []; RUN.lastIndex = 0;
  for (let m = RUN.exec(t); m; m = RUN.exec(t)) {
    let i = m.index, end = i + m[0].length;
    const s = m[0], open = (s.match(/\(/g) || []).length, close = (s.match(/\)/g) || []).length;
    if (open > close && t[end] === ')') end += 1;
    if (close > open && i > 0 && t[i - 1] === '(') i -= 1;
    const parts = partsOf(t.slice(i, end)), words = parts.filter((p) => p.word);
    // a PLAIN name the app isolated itself (isoWord: "6 then 5" in Settings) asks for left-to-right order: kept
    const ltr = words.length > 1 && words.some((p) => PLAIN_ISO.test(p.t));
    out.push({ i, end, parts, ltr, single: words.length === 1 && words[0].note && parts.length === 1 });
  }
  return out;
}

// ---- 3. text with invisible isolate marks (canvas, SVG, <option>, confirm) ----
/** "Practice سي♭ دو لا first" -> the same text with each name in LRI..PDI and each Arabic run in RLI..PDI */
export function arNotes(text, { ltr = false } = {}) {
  if (!text || !HAS_AR.test(text)) return text;
  let out = '', last = 0;
  for (const r of runsOf(text)) {
    out += text.slice(last, r.i);
    const L = ltr || r.ltr;
    const one = (p) => (p.note ? '\u2066' + clean(p.t) + '\u2069' : p.word && L ? '\u2067' + p.t.replace(ISO, '') + '\u2069' : p.t.replace(ISO, ''));
    const body = r.parts.map(one).join('');
    out += r.single || L ? body : '\u2067' + body + '\u2069';
    last = r.end;
  }
  return out + text.slice(last);
}

// ---- 2. markup ----
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// A4 (fix round 2026-12-13, accessibility review): every Arabic isolate says lang="ar" (a screen reader reads it with an
// Arabic voice), and a sign has a spoken name ("½♭" read as "one half, flat" before): an English word, as the UI is English
export const SIGN_WORDS = { '½♭': 'half-flat', '½♯': 'half-sharp', '♭': 'flat', '♯': 'sharp', '♮': 'natural' };
const signAttrs = (m) => `class="nsign" role="img" aria-label="${SIGN_WORDS[m] || m}" lang="en"`;
const signHTML = (s) => esc(s).replace(/½?[♭♯♮]/g, (m) => `<span ${signAttrs(m)}>${m}</span>`);
/** the sign span's spoken name and language (note-signs.js draws signs too) */
export function markSign(sp, m) { sp.setAttribute('role', 'img'); sp.setAttribute('aria-label', SIGN_WORDS[m] || m); sp.lang = 'en'; return sp; }

/** قرار for a note of the low octave, جواب for the high one (the same notes the English names mark "(low)" / "(high)") */
export function octaveOf(note) {
  const en = (note && note.name) || '';
  return /\((low|lowest)\b/i.test(en) || (note && note.low) ? 'قرار' : /\(high\b/i.test(en) || (note && note.high) ? 'جواب' : '';
}

/** one note name as markup. note: a NOTES entry or an Arabic name. { oct: true } adds the small قرار / جواب tag */
export function noteHTML(note, { oct = false, cls = '' } = {}) {
  const ar = clean(typeof note === 'string' ? note : (note && note.ar) || '');
  const n = `<bdi class="n${cls ? ' ' + cls : ''}" dir="ltr" lang="ar">${signHTML(ar)}</bdi>`;
  const o = oct && typeof note === 'object' ? octaveOf(note) : '';
  return o ? `<bdi class="nr" dir="rtl" lang="ar">${n}<small class="oct">${o}</small></bdi>` : n;
}

/** a list of names in playing order, read right to left: one RTL isolate, names joined by " · " (or sep) */
export function notesHTML(list, { sep = ' · ', oct = false, mark = null } = {}) {
  const items = list.map((x, k) => { const h = noteHTML(x, { oct }); return mark && mark(x, k) ? `<mark class="hardn">${h}</mark>` : h; });
  return `<bdi class="nr" dir="rtl" lang="ar">${items.join(esc(sep))}</bdi>`;
}

// ---- 1. the automatic pass over the page ----
const SKIP = /^(TEXTAREA|SCRIPT|STYLE|OPTION|TITLE|INPUT|SELECT|CODE|PRE)$/;
const INLINE = /^(MARK|B|I|EM|STRONG|SPAN|BDI|SUB|SUP|SMALL|U|S)$/;
const HTMLNS = 'http://www.w3.org/1999/xhtml';
// an element marked dir="ltr" by the app (#setLowVal "6 then 5", #paceOrder) keeps its left-to-right order of names
function ltrHere(p) {
  const d = p.closest('[dir]');
  return !!d && d.getAttribute('dir') === 'ltr' && d !== document.documentElement && d !== document.body;
}
function mk(tag, cls, dir) { const e = document.createElement(tag); e.className = cls; e.dir = dir; e.lang = 'ar'; return e; }   // A4
function noteEl(t) {
  // the app's own isolate marks stay in the text (code reads textContent back: Settings copies "6 then 5" from one line to another)
  const b = mk('bdi', 'n', 'ltr'); const s = t.replace(/#/g, '♯'); let last = 0;
  s.replace(/½?[♭♯♮]/g, (m, i) => {
    if (i > last) b.append(s.slice(last, i));
    const sp = document.createElement('span'); sp.className = 'nsign'; sp.textContent = m; b.append(markSign(sp, m));
    last = i + m.length; return m;
  });
  if (last < s.length) b.append(s.slice(last));
  return b;
}

function fixText(node) {
  const t = node.nodeValue, p = node.parentElement;
  if (!t || !p || !HAS_AR.test(t) || SKIP.test(p.tagName) || p.namespaceURI !== HTMLNS || p.isContentEditable) return;
  if (p.closest('bdi.n, .nsign')) return;
  // inside a run already (made here, or wrapped round the app's own elements): only the names still need drawing
  const inRun = !!p.closest('bdi.nr'), runs = runsOf(t);
  if (!runs.length || (inRun && !runs.some((r) => r.parts.some((q) => q.note)))) return;
  const ltr = !inRun && ltrHere(p), frag = document.createDocumentFragment(); let last = 0;
  for (const r of runs) {
    if (r.i > last) frag.append(t.slice(last, r.i));
    const L = ltr || (r.ltr && !inRun);
    const into = r.single || L || inRun ? frag : frag.appendChild(mk('bdi', 'nr', 'rtl'));
    for (const q of r.parts) {
      if (q.note) into.append(noteEl(q.t));
      else if (q.word && L) { const w = mk('bdi', 'nr', 'rtl'); w.textContent = q.t.replace(ISO, ''); into.append(w); }
      else into.append(q.word ? q.t.replace(ISO, '') : q.t);
    }
    last = r.end;
  }
  if (last < t.length) frag.append(t.slice(last));
  node.replaceWith(frag);
}

// A run split over several inline elements: the song page preview (<mark>سي♭</mark> دو لا) and app.js arSpan(), which
// puts each Arabic WORD in its own <bdi class="ar"> (so "حب إيه" read إيه حب, and the ♭ of سي♭ sat outside its name).
// The sign is moved into its name; then each stretch of Arabic pieces with only spaces / · between them becomes ONE
// right-to-left isolate.
const SIGNS_AFTER = /^½?[♭♯♮#]/;
const ALL_AR = new RegExp(`^\\s*${WORD}(?:${GAP}${WORD})*\\s*$`, 'u');
const ONLY_GAP = new RegExp(`^(?:${GAP})?$`, 'u');
const COUNT = /^\s*[×x]\d+(?: tremolo)?\s*$/;
const kindOf = (k) => {
  if (k.nodeType === 3) return !k.nodeValue.includes('\n') && ONLY_GAP.test(k.nodeValue.replace(ISO, '')) ? 'G' : 'X';
  if (k.nodeType !== 1 || !INLINE.test(k.tagName)) return 'X';
  if (k.matches('bdi.n, bdi.nr')) return PLAIN_ISO.test(k.textContent) ? 'X' : 'A';   // isoWord: the app wants it left to right
  if (k.getAttribute('dir') === 'ltr') return 'X';
  const t = k.textContent.replace(ISO, '');
  return ALL_AR.test(t) ? 'A' : COUNT.test(t) ? 'G' : 'X';
};
export function fixList(e) {
  if (!e || e.nodeType !== 1 || e.namespaceURI !== HTMLNS || SKIP.test(e.tagName) || e.childNodes.length < 2) return;
  if (ltrHere(e) || e.matches('bdi.nr')) return;
  // 1. a sign left outside its name (arSpan): move it in
  for (const k of [...e.childNodes]) {
    const nx = k.nextSibling;
    if (k.nodeType !== 1 || !nx || nx.nodeType !== 3 || !SIGNS_AFTER.test(nx.nodeValue) || kindOf(k) !== 'A' || k.matches('bdi.n, bdi.nr')) continue;
    if (!IS_NOTE.test(k.textContent.replace(ISO, ''))) continue;
    const sg = nx.nodeValue.match(SIGNS_AFTER)[0];
    nx.nodeValue = nx.nodeValue.slice(sg.length); if (!nx.nodeValue) nx.remove();
    const last = k.lastChild; if (last && last.nodeType === 3) last.nodeValue += sg; else k.append(sg);
    fixNames(k);
  }
  // 2. runs of two or more Arabic pieces
  const kids = [...e.childNodes], kinds = kids.map(kindOf);
  for (let i = 0; i < kids.length; i++) {
    if (kinds[i] !== 'A') continue;
    let j = i, last = i, n = 1;
    while (j + 1 < kids.length && (kinds[j + 1] === 'G' || kinds[j + 1] === 'A')) { j++; if (kinds[j] === 'A') { last = j; n++; } }
    // only pieces written as one line of text, with a space or " · " between each two: never two boxes side by side
    // (a chip's name and its tag) or markup laid out over several source lines (no getComputedStyle: it forced a 70 ms
    // style pass in the lesson)
    let flows = true;
    for (let q = i + 1; q <= last && flows; q++) if (kinds[q] === 'A' && kinds[q - 1] !== 'G') flows = false;
    if (n >= 2 && flows && !(i === 0 && last === kids.length - 1 && e.matches('bdi'))) {
      const wrap = mk('bdi', 'nr', 'rtl'); kids[i].before(wrap);
      for (let q = i; q <= last; q++) wrap.append(kids[q]);
    }
    i = last;
  }
}

/** draw every note name under root the one way (idempotent; the sign pass in note-signs.js runs after it) */
export function fixNames(root) {
  if (!root) return;
  if (root.nodeType === 3) { const p = root.parentElement; fixText(root); fixList(p); return; }
  if (root.nodeType !== 1 || !HAS_AR.test(root.textContent || '')) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), found = [];
  for (let n = w.nextNode(); n; n = w.nextNode()) if (HAS_AR.test(n.nodeValue)) found.push(n);
  const around = new Set();
  for (const n of found) { const p = n.parentElement; if (p) { around.add(p); if (p.parentElement) around.add(p.parentElement); } }
  found.forEach(fixText);
  around.forEach(fixList);
}

