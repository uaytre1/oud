// The moving things of a lesson: the finger dot on the neck and the run-up of an In time round (24 December, the owner: "The animation of the
// moving dot isn't smooth and it isn't nice, isn't clean", "when it starts again, it just goes too fast into the melody").
// DOT_GLIDE: one finger dot lives through all the notes and glides from place to place on one eased path, the same in Listen, Slowly and In
//   time. Before, Slowly and In time drew the neck anew with the dot somewhere else (60 to 160 px in one frame), and in Listen a second dot
//   came and went at open strings. It is its own small layer over the neck, moved by transform only, so it stays even while the app listens.
//   The In time lane is drawn on an even clock too. false: as in build 943.
// RUN_UP: a new round of the In time loop first leaves the lane empty for a moment, then the first note comes in from beyond the edge and
//   travels the whole lane to the line. false: one second, as in build 943.
export const MOTION = { DOT_GLIDE: true, RUN_UP: true };

/** the dot is at its place this long before the sound */
export const LAND = 0.03;
/** seconds for a calm glide over `dist` (units of the drawn neck, 340 wide): 0.2 for a neighbour, never over 0.42 */
export const glideTime = (dist) => Math.min(0.42, 0.18 + dist / 600);
/** when the dot leaves and how long it travels, in real seconds after the note before: it rests on that note first (so fast notes stay
 *  readable) and lands LAND before the next one. Under 0.05 s of travel it is simply there. */
export function glidePlan(gap, dist) {
  const land = Math.min(LAND, gap * 0.2), dur = Math.min(glideTime(dist), 0.66 * gap);
  return dur < 0.05 ? { leave: gap - land, dur: 0 } : { leave: gap - land - dur, dur };
}
/** In time shows the next place soon after a note: 0.12 s of the song, sooner between quick notes so that the dot can still travel */
export const nextAfter = (gap) => Math.min(0.12, 0.2 * Math.max(0, gap));

// The run-up, in seconds. A beginner needs a breath, a look at the first place and a beat to join: 3.5 to 4.2 s from the end of the last note.
// The end of a round takes 0.8 s of that already. Always whole beats, so the beat lines pass the line in time and lead into the first note.
export const RUN_MIN = 2.9, RUN_WORD = 3, RUN_MAX = 4.2;
/** beat = seconds of one beat at this speed; word = a line such as "Slower: 50%" is on the stage and is read first */
export function runUp(beat, word = false) {
  const want = word ? RUN_WORD : RUN_MIN; let n = Math.max(1, Math.ceil(want / beat - 0.25));
  if (n > 1 && n * beat > RUN_MAX && (n - 1) * beat >= 2) n--;
  return { beats: n, seconds: n * beat };
}

/** The audio clock moves in steps (a phone reads it every few to 20 ms); this one runs evenly with the frames and stays on it. Drawing only. */
export function evenClock() {
  let v = null, last = 0;
  return (real, frameMs) => {
    const dt = (frameMs - last) / 1000; last = frameMs;
    if (v == null || dt < 0 || dt > 0.25) return (v = real);
    v += dt; const off = real - v;
    v = Math.abs(off) > 0.06 ? real : v + off * 0.08;
    return v;
  };
}

const EASE = 'cubic-bezier(.37, 0, .63, 1)';   // a sine: it sets off and lands softly, its middle is the calmest an eased path can be
const DISC = 60;   // the layer's box in units of the drawn neck
/** The dot. host = the .neck element; place(n) = { x, y, open } on a neck W x H, or null; still = Reduce Motion. */
export function createDot({ host, W, H, place, still }) {
  let el = null, over = null, live = null, at = null, to = null, from = null, run = null, faces = [], liveT = 0, seen = null, blank = false;
  const css = (p) => `translate(${((p.x - DISC / 2) / DISC * 100).toFixed(3)}%, ${((p.y - DISC / 2) / DISC * 100).toFixed(3)}%)`;
  const box = (cls, inner) => { const d = document.createElement('div'); d.className = cls; d.style.width = `${DISC / W * 100}%`; d.setAttribute('aria-hidden', 'true');
    d.innerHTML = `<svg viewBox="${-DISC / 2} ${-DISC / 2} ${DISC} ${DISC}">${inner}</svg>`; return d; };
  const stopFaces = () => { for (const a of faces) a.cancel(); faces = []; };
  const now = () => { if (!run || run.playState === 'finished' || !from) return to; const k = run.effect.getComputedTiming().progress; return k == null ? to : { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k }; };
  const api = {
    get moving() { return !!(run && run.playState === 'running'); },
    /** the neck drawn for a note: the wood and strings below, the dot kept */
    draw(svg) {
      if (!el || el.parentNode !== host) {
        el = box('nd', '<defs><radialGradient id="ndg"><stop offset="0" stop-color="#f2b24c" stop-opacity=".55"/><stop offset="1" stop-color="#f2b24c" stop-opacity="0"/></radialGradient></defs>' +
          '<circle class="ring" r="11"/><text class="fo" y="4.5">0</text><g class="fdot"><circle r="26" fill="url(#ndg)"/><circle class="target" r="17"/><circle class="dot" r="13"/><text class="fn" y="5"></text><text class="fn was" y="5"></text></g>');
        live = box('nd nl', '<g id="liveDot" class="live" style="display:none"><circle r="10"/></g>');
        host.replaceChildren(el, live); to = at = null; el.style.visibility = 'hidden';
      }
      const old = host.querySelector(':scope > svg'); if (old) old.remove();
      if (over) over.innerHTML = '';
      host.insertAdjacentHTML('afterbegin', svg); api.hideLive();
    },
    /** the sheet above the dot, for the ring that shows where his finger was after a miss; empty again at the next note */
    over() {
      if (!over || over.parentNode !== host) { host.insertAdjacentHTML('beforeend', `<svg class="over" viewBox="0 0 ${W} ${H}" aria-hidden="true"></svg>`); over = host.lastElementChild; }
      return over;
    },
    /** to a note's place: glides by the distance, in at most `sec` seconds; 0 = it is there at once */
    go(n, sec = Infinity) {
      const p = place(n); if (!el) return;
      if (!p) { blank = true; el.style.visibility = 'hidden'; return; }   // hidden, its place kept: the loop draws an empty card and the first note in one go
      const f = p.open ? 0 : n.finger;
      if (to && !blank && Math.abs(to.x - p.x) < 0.05 && to.y === p.y && to.f === f) return;   // the same place: it stays still
      blank = false; const a = to && now(), was = to && to.f, dist = a ? Math.hypot(p.x - a.x, p.y - a.y) : 0;
      sec = Math.min(sec, glideTime(dist));
      if (run) run.cancel(); run = null; stopFaces();
      from = a; to = { x: p.x, y: p.y, f };
      const disc = el.querySelector('.fdot'), [num, past] = el.querySelectorAll('.fn'), ring = [...el.querySelectorAll('.ring, .fo')];
      el.style.visibility = ''; el.style.transform = css(to); disc.style.opacity = f ? '1' : '0'; for (const r of ring) r.style.opacity = f ? '0' : '1';
      if (f) num.textContent = f; past.textContent = ''; past.style.opacity = '0';
      if (!a || still || sec < 0.03) return;
      const o = { duration: sec * 1000, fill: 'backwards' }, part = (e, frames) => faces.push(e.animate(frames, o));
      run = el.animate([{ transform: css(a) }, { transform: css(to) }], { ...o, easing: EASE });
      if (!!was !== !!f) {   // the finger lifts to, or comes from, the open string's ring: the disc lies over the ring and fades at the nut
        part(disc, f ? [{ opacity: 0 }, { opacity: 1, offset: 0.4 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }]);
        if (f) for (const r of ring) part(r, [{ opacity: 1 }, { opacity: 1, offset: 0.35 }, { opacity: 0, offset: 0.4 }, { opacity: 0 }]);
      } else if (f && was !== f) {   // another finger: one number fades into the other on the way
        past.textContent = was; part(past, [{ opacity: 1 }, { opacity: 1, offset: 0.3 }, { opacity: 0, offset: 0.6 }, { opacity: 0 }]); part(num, [{ opacity: 0 }, { opacity: 0, offset: 0.35 }, { opacity: 1, offset: 0.65 }, { opacity: 1 }]);
      }
      if (document.timeline) for (const x of [run, ...faces]) x.startTime = document.timeline.currentTime;   // from this frame on, not from the next one
    },
    /** the pitch heard in Slowly: x, y on the neck; it follows evenly instead of 20 small steps a second */
    live(p, ok) {
      if (!live || api.moving) return api.hideLive();   // one thing moves at a time
      const g = live.querySelector('.live'), fresh = g.style.display === 'none' || !seen || Math.hypot(p.x - seen.x, p.y - seen.y) > 40;
      live.classList.toggle('follow', !fresh && !still); live.style.transform = css(p); seen = p;
      g.style.display = ''; g.classList.toggle('ok', ok); clearTimeout(liveT); liveT = setTimeout(api.hideLive, 600);
    },
    hideLive() { clearTimeout(liveT); seen = null; if (live) live.querySelector('.live').style.display = 'none'; },
  };
  return api;
}
