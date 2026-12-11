// SIGN_TIGHT (2026-12-11, the owner's roadmap #3: "سي♭" was in the right order since build .1, only the spacing was
// off): no font of the app has ♭ ♯ ♮, so the phone draws them from a fallback font whose glyph is a whole em wide
// (80 px at 80 px), a wide gap beside the letters. Inside text drawn in the app's Arabic fonts each sign is wrapped in
// <span class="nsign">, which style.css pulls in. The text itself is unchanged (copy, search and textContent still read
// سي♭); names set later (textContent / innerHTML) are wrapped as they appear.
const SIGN = /[♭♯♮]/, ARABIC = /^\s*"?(Noto Naskh Arabic|Amiri)/;   // text drawn in the app's Arabic fonts (.ar, the big note, chips)

function wrapText(node) {
  const t = node.nodeValue, p = node.parentElement;
  if (!t || !SIGN.test(t) || !p || p.classList.contains('nsign') || !ARABIC.test(getComputedStyle(p).fontFamily)) return;
  const frag = document.createDocumentFragment(); let last = 0;
  t.replace(/[♭♯♮]/g, (m, i) => {
    if (i > last) frag.append(t.slice(last, i));
    const s = document.createElement('span'); s.className = 'nsign'; s.textContent = m; frag.append(s);
    last = i + 1; return m;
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

export function tightSigns(root = document.body) {
  wrapIn(root);
  new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'characterData') wrapText(m.target);
      else m.addedNodes.forEach(wrapIn);
    }
  }).observe(root, { childList: true, subtree: true, characterData: true });
}
