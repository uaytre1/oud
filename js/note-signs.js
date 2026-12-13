// SIGN_TIGHT (2026-12-11, the owner's roadmap #3: "سي♭" was in the right order since build .1, only the spacing was
// off): no font of the app has ♭ ♯ ♮, so the phone draws them from a fallback font whose glyph is a whole em wide
// (80 px at 80 px), a wide gap beside the letters. Inside text drawn in the app's Arabic fonts each sign is wrapped in
// <span class="nsign">, which style.css pulls in. The text itself is unchanged (copy, search and textContent still read
// سي♭); names set later (textContent / innerHTML) are wrapped as they appear.
// DESIGN_9 (2026-12-11 design critique, step 3): Latin text too ("Ajam on Si♭" drew a tiny system "b"), so the sign has one
// look everywhere; never inside SVG text, form fields or scripts, where a <span> does not belong.
import { fixNames, fixList, markSign } from './note-name.js';

const SIGN = /½?[♭♯♮]/, SKIP = /^(TEXTAREA|SCRIPT|STYLE|OPTION|TITLE|INPUT)$/;

function wrapText(node) {
  const t = node.nodeValue, p = node.parentElement;
  if (!t || !SIGN.test(t) || !p || p.classList.contains('nsign') || SKIP.test(p.tagName) || p.namespaceURI !== 'http://www.w3.org/1999/xhtml' || p.isContentEditable) return;
  const frag = document.createDocumentFragment(); let last = 0;
  t.replace(/½?[♭♯♮]/g, (m, i) => {
    if (i > last) frag.append(t.slice(last, i));
    const s = document.createElement('span'); s.className = 'nsign'; s.textContent = m; frag.append(markSign(s, m));
    last = i + m.length; return m;
  });
  if (last < t.length) frag.append(t.slice(last));
  node.replaceWith(frag);
}

function wrapIn(root) {
  if (root.nodeType === 3) { wrapText(root); return; }
  if (root.nodeType !== 1 || !SIGN.test(root.textContent || '')) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), found = [];
  for (let n = w.nextNode(); n; n = w.nextNode()) if (SIGN.test(n.nodeValue)) found.push(n);
  found.forEach(wrapText);
}

// NOTE_NAME (2026-12-12): before the signs, every Arabic note name and run is drawn the one way (js/note-name.js):
// names as left-to-right isolates (sign on the right), lists and Arabic phrases as one right-to-left isolate.
export function tightSigns(root = document.body) {
  fixNames(root); wrapIn(root);
  new MutationObserver((list) => {
    const targets = new Set();
    for (const m of list) {
      if (m.type === 'characterData') { if (m.target.isConnected) { const p = m.target.parentElement; fixNames(m.target); if (p) targets.add(p); } continue; }
      m.addedNodes.forEach((n) => { if (n.isConnected) fixNames(n); });
      fixList(m.target); targets.add(m.target);
    }
    targets.forEach((t) => { if (t.isConnected) wrapIn(t); });
  }).observe(root, { childList: true, subtree: true, characterData: true });
}
