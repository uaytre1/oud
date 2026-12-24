// REPEAT_FLAG (2026-12-24, Claude, reading the code): 'r' on a note means "the same note struck again" (the ×N chip; practice by
// ear and the count of a take leave such a note out, js/coach.js, js/analyze.js). Every step that writes a note sets it from the
// sure note before it, but steps after that rename, add and drop notes without setting it again. Measured on 50 saved readings of
// build 937: of 2,767 sure notes marked 'r', 555 came after ANOTHER note, and 674 real repeats had no mark.
// ON: at the very end of a reading each mark is set again from the finished notes. No note is added, moved, renamed or dropped;
// heard-only notes and notes that carry an ornament keep their field. ON false: the marks stay as the steps left them.
export const REPEAT_FLAG = { ON: false };
export function markRepeats(notes) {
  let last = null; const out = { set: 0, cleared: 0 };
  for (const n of notes || []) {
    if (n[3] === 'g') continue;
    const same = last != null && last === n[1]; last = n[1];
    if (n[4]) { if (n[3] === 'r' && !same) { n[3] = ''; out.cleared++; } continue; }
    if (same && n[3] !== 'r') { n[3] = 'r'; out.set++; }
    else if (!same && n[3] === 'r') { n.length = 3; out.cleared++; }
  }
  return out;
}
