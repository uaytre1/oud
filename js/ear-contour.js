// EAR_STUDY, the pitch line of Call and response (ChatGPT's reference-step work, brought in by Claude on 2026-12-24): one
// dot over each note, higher in sound = higher on the line, the first note on the right as everywhere. Tap a dot to hear the
// step into it, or let the app ask "up or down?". Which way, how far and whether he played it right are three separate
// things: this file never judges the microphone.
import { contourSVG, scaleSteps, hintNotes } from './by-ear-core.js';
import { maqamOf } from './learn-mode.js';
import scales from './songs/maqamat.js';
import { NOTES, maybeMaqam } from './notes.js';

const TONIC = /\bon (Do|Re|Mi|Fa|Sol|La|Si)(?![a-zA-Z♭♯#])/;
/** the step from one pitch to the next: { name: 'Up' | 'Down' | 'Same', distance: '1 step' | '½ tone' ... } */
export function movement(from, to, song) {
  const delta = to - from, amount = Math.abs(delta);
  if (amount < 0.05) return { name: 'Same', distance: 'Repeat' };
  const name = delta > 0 ? 'Up' : 'Down', family = maqamOf(song), sure = family && song.maqamSure !== false && !maybeMaqam(song);
  const tonic = TONIC.exec(song?.maqam || '')?.[1];
  const v = sure && tonic && scales.versions.find((s) => s.id.split('-')[0] === family && NOTES[s.lines[0][0]]?.name.split(' ')[0] === tonic);
  // the maqam's own way up or down; on a home note no scale is written for (Kurd on لا), its scale moved there
  const path = v ? (delta > 0 ? v.lines.slice(0, 2) : v.lines.slice(2)).flat().map((k) => NOTES[k].midi)
    : sure ? hintNotes(song, scales, family, NOTES).map((n) => n.midi) : [];
  const steps = path.length ? Math.abs(scaleSteps(path, from, to, 0.08) ?? 0) : 0;
  if (steps) return { name, distance: steps + (steps === 1 ? ' step' : ' steps') };
  const tones = Math.round(amount * 2) / 4;   // no scale to count in: tones, to the quarter tone
  const distance = tones === 0.25 ? '¼ tone' : tones === 0.5 ? '½ tone' : tones === 0.75 ? '¾ tone' : tones === 1 ? '1 tone' : tones > 0 ? tones + ' tones' : 'Slightly';
  return { name, distance: Math.abs(2 * tones - amount) > 0.04 ? '≈ ' + distance : distance };
}

/** beads: the row the line stands over; sound(list, onNote, done): plays notes; prefs(): { graph, far } */
export function makeContour({ beads, store, sound, hush, prefs }) {
  const line = document.createElement('div'); line.className = 'hs-line'; line.hidden = true; beads.before(line);
  const box = document.createElement('div'); box.className = 'hs-box'; box.hidden = true;
  box.innerHTML = '<p class="hs-help" aria-live="polite"></p><div class="hs-pick" hidden><button type="button" class="btn second">Up</button><button type="button" class="btn second">Same</button><button type="button" class="btn second">Down</button></div><button type="button" class="ex-link hs-test">Up or down? Test my ear</button>';
  beads.after(box);
  const help = box.querySelector('.hs-help'), pick = box.querySelector('.hs-pick'), test = box.querySelector('.hs-test');
  let phrase = [], song = null, id = null, idle = true, selected = null, pair = 1, asking = false, marks = [], now = -1;

  function paint() {
    if (line.hidden || !line.clientWidth || phrase.length < 2) return;
    const box0 = line.getBoundingClientRect(), xs = [...beads.children].map((c) => { const r = c.getBoundingClientRect(); return r.left + r.width / 2 - box0.left; });
    if (xs.length !== phrase.length) return;
    const holder = document.createElement('div');
    holder.innerHTML = contourSVG(phrase.map((n) => n.midi), phrase.map((_, i) => (i === now ? 'now' : marks[i] === 'ok' ? 'ok' : i === selected ? 'shown' : '')), { w: line.clientWidth, h: line.clientHeight, rtl: true, xs, label: 'The shape of the phrase' });
    line.querySelector('svg')?.remove(); line.prepend(holder.firstElementChild);
    line.querySelectorAll('button').forEach((b, i) => { b.style.left = xs[i] + 'px'; });
  }
  const watch = new ResizeObserver(paint); watch.observe(line); watch.observe(beads);
  const lit = (i) => { now = i; paint(); beads.querySelectorAll('.ec-bead').forEach((b, k) => b.classList.toggle('playing', k === i)); };
  const play = (a, b, done) => sound(phrase.slice(a, b), (i) => lit(i < 0 ? -1 : a + i), done);
  const words = (i) => { const m = movement(phrase[i - 1].midi, phrase[i].midi, song); return m.name === 'Same' ? 'The same note again' : m.name + (prefs().far ? ' · ' + m.distance : ''); };

  function draw(text) {
    const P = prefs();
    box.hidden = !idle || phrase.length < 2; line.hidden = asking || !P.graph || phrase.length < 2;
    beads.classList.toggle('hs-linked', !line.hidden);
    pick.hidden = !asking; test.textContent = asking ? 'Hear the two notes again' : 'Up or down? Test my ear';
    help.textContent = text ?? (asking ? 'Where does the second note go?' : selected != null && !line.hidden ? words(selected) : P.graph ? 'Tap a dot to hear that step.' : '');
    line.replaceChildren(...phrase.map((_, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.disabled = !idle;
      b.setAttribute('aria-label', i ? `Hear notes ${i} and ${i + 1}` : 'Hear the first note');
      b.onclick = () => { selected = i || null; draw(i ? undefined : 'The first note.'); play(Math.max(0, i - 1), i + 1); };
      return b;
    }));
    paint();
  }
  test.onclick = () => {
    if (!idle || phrase.length < 2) return;
    if (!asking) {   // the pair he missed most, first
      const seen = store.get('earTrial.progress.' + id, {}), at = (i) => Number(seen[i]) || 0;
      pair = phrase.slice(1).map((_, i) => i + 1).sort((a, b) => at(a) - at(b))[0]; asking = true; draw();
    }
    play(pair - 1, pair + 1);
  };
  [...pick.children].forEach((b) => { b.onclick = () => {
    if (!asking) return;
    const m = movement(phrase[pair - 1].midi, phrase[pair].midi, song), ok = b.textContent === m.name, seen = store.get('earTrial.progress.' + id, {});
    seen[pair] = Math.max(-4, Math.min(4, (Number(seen[pair]) || 0) + (ok ? 1 : -1))); store.set('earTrial.progress.' + id, seen);
    asking = false; selected = pair; draw((ok ? '✓ Right. ' : 'Not this time. ') + words(pair) + '.'); play(pair - 1, pair + 1);
  }; });
  return {
    hear() { play(0, phrase.length); },
    /** P: the phrase; st: { song, key, idle, marks } */
    update(P, st) {
      if (st.key !== id) { selected = null; asking = false; }
      if (!st.idle) asking = false;
      phrase = P; song = st.song; id = st.key; idle = st.idle; marks = st.marks || []; now = -1; draw();
    },
    redraw: () => draw(),
    close() { asking = false; now = -1; line.hidden = box.hidden = true; beads.classList.remove('hs-linked'); hush(); },
  };
}
