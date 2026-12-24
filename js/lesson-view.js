// LESSON_VIEW (ChatGPT's lesson-lab study of 2026-12-23, "a switch for two designs I can use in the app"; brought in by
// Claude on 2026-12-24): how Listen and Slowly show the line, chosen in Settings.
//   standard  the note, its line and the neck, as before (the default; nothing of this file is on the page);
//   focus     the note's name over one very big S2 · F1, for a player who does not know the names yet;
//   moves     the notes to come as a list, one hand move per row: S2 · F1, the stroke, the name.
// The study was a screen of its own with its own player; here it is only another face of the lesson, so the tabs, the speed,
// the loop, the microphone and the marks are the lesson's own. The list is drawn from the line's chips (#strip) and follows
// their marks, so it can never say something else than the standard view. In time and By ear keep their own stage.
export const LESSON_VIEW = false;   // off in build 947: a look the owner has not seen yet; its own build later
export const VIEWS = { standard: ['Standard', 'The note, its line and the neck'], focus: ['Focus', 'String and finger, very big'], moves: ['Moves', 'The next notes as a list'] };
/** a note's place in two short parts: ['S2', 'F1'], ['S3', 'open'], ['S1', 'high'] */
export const placeParts = (n) => (n && n.string ? [`S${n.string}`, n.under || n.tooLow ? 'low' : n.high ? 'high' : n.finger ? `F${n.finger}` : 'open'] : null);
/** the same from a chip's own label "S2·F1 ?" */
export function readPlace(text) { const m = /S(\d)\s*·\s*(F\d|open|high|low)/.exec(text || ''); return m ? [`S${m[1]}`, m[2]] : null; }
/** how many rows the list shows on a screen this high: at least three, at most seven, never more than the line has */
export const rowsFor = (height, count) => Math.max(1, Math.min(count, Math.max(3, Math.min(7, Math.floor((height - 520) / 48)))));

export function createLessonView({ $, store }) {
  const lesson = $('#lesson'), strip = $('#strip');
  const pair = document.createElement('div'); pair.className = 'lv-pair'; pair.hidden = true; $('#bigWhere').after(pair);
  const list = document.createElement('div'); list.className = 'lv-list'; list.hidden = true; list.setAttribute('role', 'group'); list.setAttribute('aria-label', 'The line’s moves'); strip.before(list);
  let view = 'standard';
  const chosen = () => { const v = store.get('lessonView', 'standard'); return Object.hasOwn(VIEWS, v) ? v : 'standard'; };
  const big = (part) => (/^[SF]\d$/.test(part) ? `<span class="lv-l">${part[0]}</span><b>${part[1]}</b>` : `<span class="lv-w">${part}</span>`);
  const MARKS = ['now', 'ok', 'bad', 'miss', 'close', 'mem'];

  function build() {
    const chips = [...strip.querySelectorAll('.chip')];
    list.style.setProperty('--rows', String(rowsFor(innerHeight, chips.length)));
    list.replaceChildren(...chips.map((c) => {
      const at = readPlace(c.querySelector('.sf')?.textContent), row = document.createElement('button'), x = c.querySelector('.x'), rs = c.querySelector('.rs'), name = c.querySelector('.ar');
      row.type = 'button'; row.className = 'lv-row' + (c.classList.contains('grace') ? ' grace' : '');
      row.innerHTML = `<span class="lv-at">${at ? big(at[0]) + '<i>·</i>' + big(at[1]) : ''}</span><span class="lv-rs"></span><span class="lv-name ar"></span>`;
      row.querySelector('.lv-rs').textContent = `${x ? x.textContent + ' ' : ''}${rs ? rs.textContent.replace(/(↓↑){2,}…?/, '↓↑…') : ''}`; row.querySelector('.lv-name').innerHTML = name ? name.innerHTML : '';
      row.setAttribute('aria-label', c.getAttribute('aria-label') || '');
      row.onclick = () => c.click();   // the chip's own tap: hear it, see it on the neck
      return row;
    }));
    marks(false);
  }
  function marks(glide = true) {
    const chips = [...strip.querySelectorAll('.chip')], rows = [...list.children]; let at = -1;
    if (rows.length !== chips.length) { build(); return; }
    chips.forEach((c, i) => { for (const m of MARKS) rows[i].classList.toggle(m, c.classList.contains(m)); if (c.classList.contains('now')) { at = i; rows[i].setAttribute('aria-current', 'step'); } else rows[i].removeAttribute('aria-current'); });
    if (at < 0) { if (!glide) list.scrollTop = 0; return; }
    // the note now stays the second row, so what comes next is always in sight
    const row = rows[at], top = Math.max(0, row.offsetTop - list.offsetTop - row.offsetHeight - 4);
    if (Math.abs(list.scrollTop - top) > 2) list.scrollTo({ top, behavior: glide && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' });
  }
  const watch = new MutationObserver((ms) => { if (view !== 'moves') return; if (ms.some((m) => m.type === 'childList')) build(); else marks(); });
  return {
    chosen,
    /** the lesson is drawn again: can = Listen or Slowly with the names on show */
    apply(can) {
      const next = can ? chosen() : 'standard';
      view = next; if (next === 'standard') delete lesson.dataset.view; else lesson.dataset.view = next;
      pair.hidden = next !== 'focus'; list.hidden = next !== 'moves'; watch.disconnect();
      if (next === 'moves') { build(); watch.observe(strip, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] }); }
    },
    /** the big note changed */
    now(n, extra = '') {
      const p = placeParts(n);
      pair.innerHTML = p ? `<span class="lv-half">${big(p[0])}</span><i>·</i><span class="lv-half">${big(p[1])}</span>${extra || n.unsure ? `<small>${(n.unsure ? 'Unsure ' : '') + extra.replace(/^ · /, '')}</small>` : ''}` : '';
      if (p) pair.setAttribute('aria-label', `String ${n.string}, ${n.finger && !n.high ? 'finger ' + n.finger : p[1]}`);
    },
    /** Settings: the row's three buttons */
    settings(row, onPick) {
      const seg = row.querySelector('.seg'), sub = row.querySelector('small');
      const draw = () => { const v = chosen(); [...seg.children].forEach((b) => { b.classList.toggle('on', b.dataset.view === v); b.setAttribute('aria-pressed', String(b.dataset.view === v)); }); sub.textContent = VIEWS[v][1]; };
      if (!seg.children.length) for (const [id, [name]] of Object.entries(VIEWS)) { const b = document.createElement('button'); b.type = 'button'; b.dataset.view = id; b.textContent = name; b.onclick = () => { store.set('lessonView', id); draw(); onPick && onPick(id); }; seg.append(b); }
      row.hidden = false; draw();
    },
  };
}
