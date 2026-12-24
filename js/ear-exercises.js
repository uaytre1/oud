// EAR_STUDY: the by-ear exercises on the Call and response screen (ChatGPT's reference-step work of 2026-12-23, brought into
// the app by Claude on 2026-12-24; the owner: "the first note should be given", "there should be settings of what the person
// wants"). Four tabs on one screen, each also a tile in Practice:
//   phrase  Play it back: the call and response of before, with the first note given and the pitch line over the notes;
//   ending  Find the قفلة: two endings, one comes home to the maqam's first note;
//   change  Spot the change: the phrase twice, one note moved the second time; he taps the note that changed;
//   finish  Finish the melody: the phrase, then again without its last note or two; he plays them, the app listens.
// The answer always shows the note's name with its string and finger, and he can play it for the app afterwards. The hints
// (first note, maqam, pitch line, how far) are kept per exercise on this phone. The two endings are study phrases in the
// song's maqam, not the song's own ending. EAR_STUDY = false: the screen of build 939, no tiles, no links.
import { noteHTML, NOTES, maqamSaid, maybeMaqam } from './notes.js';
import { contourSVG, judgePitch, verdictWords, hintNotes } from './by-ear-core.js';
import { maqamOf } from './learn-mode.js';
import { loadPlucks, plucksReady, playPlucks, stopPlucks } from './plucks.js';
import { micWhy } from './audio.js';
import { makeContour } from './ear-contour.js';
import scales from './songs/maqamat.js';

export const EAR_STUDY = true;
export const EXERCISES = { phrase: ['Play it back', 'Call and response'], ending: ['Ending', 'Find the قفلة'], change: ['Change', 'Spot the change'], finish: ['Finish', 'Finish the melody'] };
const HINTS = { first: 'Give me the first note', maqam: 'Show the maqam', graph: 'Show the pitch line', far: 'Say how far each step is' };
const KEY = 'earStudio.v3.', PATTERNS = [[2, 3, 2, 1], [3, 4, 3, 2, 1], [1, 3, 2, 1], [4, 2, 3, 2, 1], [3, 1, 2, 1], [2, 4, 3, 1]];
const asScale = (v) => v.notes || v.lines.slice(0, 2).flat().map((k) => NOTES[k]);

// ---- the pure parts (tools/ci/unit/ear-exercises.test.mjs)
export function studyScale(song) {
  if (!song?.maqam || song.maqamSure === false || maybeMaqam(song)) return null;
  const family = maqamOf(song), tonic = /\bon (Do|Re|Mi|Fa|Sol|La|Si)(?![a-zA-Z♭♯#])/.exec(song.maqam)?.[1];
  return scales.versions.find((v) => v.id.split('-')[0] === family && asScale(v)[0].name.split(' ')[0] === tonic) || null;
}
/** the scale to practise in, on the song's own home note also where no exercise is written for it (Kurd on لا); null when unsure */
export function studyNotes(song) {
  const v = studyScale(song); if (v) return v;
  if (!song?.maqam || song.maqamSure === false || maybeMaqam(song) || !maqamOf(song)) return null;
  const notes = hintNotes(song, scales, maqamOf(song), NOTES).filter((n) => !n.tooLow);
  return notes.length >= 5 ? { id: 'moved', notes } : null;
}
// two landings after the same phrase: `original` comes home, the other stops two or three notes above it
export function cadence(scale, index, answer) {
  const notes = asScale(scale), prefix = PATTERNS[index % PATTERNS.length].map((i) => notes[i]), home = notes[0], open = notes[index % 2 ? 3 : 2];
  const original = [...prefix, home], alternative = [...prefix, open];
  return { home, original, answer, options: answer === 0 ? [original, alternative] : [alternative, original] };
}
// the note of that pitch as this oud plays it (its own string and finger), or null
const placed = (midi) => { const all = Object.values(NOTES).filter((n) => Math.abs(n.midi - midi) < 0.06 && !n.tooLow); return all.find((n) => n.finger < 4) || all[0] || null; };
export function changedNote(phrase, scale, index, lower) {
  if (index <= 0 || index >= phrase.length) throw Error('Keep the starting pitch');
  const a = phrase[index].midi;
  const pool = scale ? asScale(scale).flatMap((n) => [-12, 0, 12].map((o) => placed(n.midi + o))).filter(Boolean) : Object.values(NOTES);
  const valid = pool.filter((n) => n.midi >= 36 && n.midi <= 69 && !n.tooLow && Math.abs(n.midi - a) >= 0.8 && Math.abs(n.midi - a) <= 4)
    .sort((n, m) => Math.abs(n.midi - a) - Math.abs(m.midi - a));
  const to = valid.find((n) => (lower ? n.midi < a : n.midi > a)) || valid[0];
  if (!to) return null;
  const { t, dur } = phrase[index];
  return { original: phrase, answer: index, to, options: [phrase, phrase.map((n, i) => (i === index ? { ...to, t, dur } : n))] };
}
/** where a note is played, short: "S2 · F1", "S3 · open"; past the fourth finger "S1 · high" */
export const placeShort = (n) => (!n || !n.string ? '' : `S${n.string} · ${n.under || n.tooLow ? 'low' : n.high ? 'high' : n.finger ? 'F' + n.finger : 'open'}`);
/** phrases worth an ear exercise: three notes or more, not all the same */
export const studyPhrases = (all) => all.filter((p) => p.length >= 3 && p.some((n) => Math.abs(n.midi - p[0].midi) > 0.4));

// what he plays against the notes asked, one by one, from note `from` on. He may play the phrase from its start: those known
// notes are neither right nor wrong. ask(midi, weak) -> { verdict: 'right' | 'wrong' | 'known' | 'again' | 'none', ... }
export function follow(seq, from = 0) {
  let i = from, lead = 0, wrong = false; const ok = [];
  return {
    get at() { return i; }, get done() { return i >= seq.length; }, ok,
    ask(midi, weak = false) {
      const want = seq[i]; if (!want) return { verdict: 'none' };
      const is = (k) => judgePitch(midi, seq[k].midi).verdict === 'right';
      if (i === from && lead < from && is(lead) && (lead > 0 || !is(i))) { lead++; return { verdict: 'known' }; }
      const j = judgePitch(midi, want.midi);
      if (j.verdict === 'right') { ok[i] = true; i++; wrong = false; return { verdict: 'right', octave: j.octave, at: i - 1 }; }
      if (i > 0 && !wrong && is(i - 1) && (i > from || lead === from)) return { verdict: 'again' };   // the last note, picked again
      if (weak) return { verdict: 'none' };   // a soft sound is never a slip
      wrong = true; return { verdict: 'wrong', words: verdictWords(j), close: j.close };
    },
  };
}

/** which sounds count while he plays. The listener calls a sharp pick close after another one a knock (js/audio.js). As in the By
 *  ear step such a pick counts while he is playing, and here it also keeps him playing: he tries again and again, and with a
 *  second and a half between tries every pick after the first came as a knock, so the right note was never taken. Knocks
 *  with no real pick before them never count; the caller takes a weak sound only as the note asked, never as a slip. */
export function playingGate(gap = 3) {
  let last = -Infinity;
  return {
    pick(t) { last = t; },
    weak(n) { if (n.plucked !== false) return true; if (n.why !== 'knock' || n.t - last >= gap) return false; last = n.t; return true; },
  };
}

// ---- the screen
export function installEarStudy({ $, store, listener, audioCtx, playNote, stopAll, go, neckSVG }) {
  const view = $('#echoView'), wrap = view.querySelector('.ec-wrap'), top = view.querySelector('.ec-top'), sheet = $('#exSheet');
  const make = (tag, cls, html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; if (tag === 'button') e.type = 'button'; return e; };
  const tabs = make('div', 'ex-tabs'); tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', 'Exercise');
  for (const [id, [name]] of Object.entries(EXERCISES)) { const b = make('button', '', name); b.dataset.ex = id; b.onclick = () => { if (id !== mode) go('#/echo/' + id, true); }; tabs.append(b); }
  top.before(tabs);
  const given = make('div', 'ex-given'); top.after(given);
  const panel = make('section', 'ex-panel'); panel.hidden = true; wrap.append(panel);
  const hintsBtn = make('button', 'ex-hints', 'Hints'); hintsBtn.setAttribute('aria-haspopup', 'dialog'); view.querySelector('.bar > :last-child').replaceWith(hintsBtn);
  const again = $('#ecAgain'), againWas = again.innerHTML;

  let mode = 'phrase', on = false, song = null, list = [], R = null, gen = 0, micGen = 0, mic = false, quiet = 0, lastWrong = 0, gate = playingGate(), tapped = -1e4, timers = [];
  const prefs = () => ({ first: true, maqam: true, graph: true, far: true, missing: 1, ...store.get(KEY + mode, {}) });

  // ---- sound: the app's oud (real plucks when they are loaded). onNote(i) as each note sounds, -1 at the end
  function hush() { gen++; timers.forEach(clearTimeout); timers = []; stopAll(); stopPlucks(); view.querySelectorAll('.playing').forEach((e) => e.classList.remove('playing')); }
  const later = (fn, ms) => { const g = gen; timers.push(setTimeout(() => { if (g === gen) fn(); }, ms)); };
  function timed(seq) {   // the song's own rhythm, slower; study phrases even, the last note longer
    let t = 0;
    return seq.map((n, i) => { const nx = seq[i + 1], gap = nx && Number.isFinite(nx.t - n.t) && nx.t > n.t ? Math.min(1.1, Math.max(0.42, (nx.t - n.t) / 0.7)) : 0.62; const o = { ...n, t, dur: nx ? gap * 0.95 : 1.1 }; t += gap; return o; });
  }
  function sound(seq, onNote = () => {}, done = () => {}) {
    hush(); if (!seq.length) return;
    const g = gen, ac = audioCtx(), notes = timed(seq);
    ac.resume().then(() => {
      if (g !== gen) return;
      const t0 = ac.currentTime + 0.12, end = t0 + notes.at(-1).t + 1.1;
      quiet = end + 0.3;
      if (plucksReady() && store.get('myOudPlayback', true)) playPlucks(notes, t0, 0, 1); else { notes.forEach((n) => playNote(n.midi, t0 + n.t, Math.min(1.3, n.dur))); loadPlucks(); }
      let was = -2;
      const tick = () => {
        if (g !== gen) return;
        const t = ac.currentTime - t0, i = ac.currentTime >= end ? -1 : notes.filter((n) => n.t <= t).length - 1;
        if (i !== was) onNote(was = i);
        if (ac.currentTime >= end) done(); else timers[0] = setTimeout(tick, 30);
      };
      tick();
    }).catch(() => say('Tap again to hear it.', 'warn'));
  }
  const contour = makeContour({ beads: $('#ecBeads'), store, sound, hush, prefs });

  // ---- the microphone, for the notes he plays back
  async function openMic() {
    if (mic === true) return true;
    const m = ++micGen; mic = 'starting';
    try { const open = await listener.start(); if (m !== micGen) return false; if (!open) { mic = false; return false; } }
    catch (e) { if (m === micGen) { mic = false; say(micWhy(e, 'Start'), 'warn'); } return false; }
    mic = true; listener.onFrame = null;
    gate = playingGate(); listener.onNote = (n) => { gate.pick(n.t); heard(n, false); };
    listener.onWeak = (n) => { if (gate.weak(n)) heard(n, true); };
    listener.onLost = () => { closeMic(); draw(); say('Microphone disconnected. Tap Start again.', 'warn'); };
    return true;
  }
  function closeMic() { micGen++; if (mic) { listener.onNote = listener.onWeak = listener.onLost = null; listener.stop(); } mic = false; if (R) R.asking = false; }
  function heard(n, weak) {
    if (!R || !R.asking || n.legato || n.t < quiet) return;
    const a = R.track.ask(n.midi, weak);
    if (a.verdict === 'right') {
      R.misses = 0; R.known.add(a.at); quiet = n.t + 0.12;
      if (R.track.done) { played(); return; }
      draw(); say(a.octave ? 'Right note, other octave' : '✓ Right. Go on.', 'ok');
    } else if (a.verdict === 'known') say('That is how it starts. Now the end.', '');
    else if (a.verdict === 'wrong') {
      if (performance.now() - lastWrong > 250) R.misses++; lastWrong = performance.now();
      const w = R.seq[R.track.at];
      if (R.misses >= 5 && !R.known.has(R.track.at)) { R.known.add(R.track.at); draw(); say('Here it is. Play it.', 'warn'); return; }
      say(a.words, a.close ? 'warn' : 'bad'); if (R.misses >= 3 && mode === 'finish') tip(w.tooLow ? 'Hint: below your lowest string.' : `Hint: it is on string ${w.string}.`);
    }
  }
  function ask(from) { R.track = follow(R.seq, from); R.asking = true; R.misses = 0; draw(); }
  function played() {
    R.asking = false; R.done = true; R.good = true;
    if (mode === 'finish') { draw(); say('✓ You finished it.', 'ok'); later(() => { next(); start(); }, 3600); return; }   // his hands are busy: the next one comes by itself
    closeMic(); draw(); say('✓ You played it.', 'ok');
  }

  // ---- a round
  const slotOf = (tag, i) => (tag === 'end' ? R.seq.length - R.cut + i : i);
  function light(tag) { return (i) => { panel.querySelectorAll('.ex-note').forEach((e, k) => e.classList.toggle('playing', i >= 0 && k === slotOf(tag, i))); panel.querySelectorAll('.bc-dot').forEach((e, k) => e.classList.toggle('now', i >= 0 && k === slotOf(tag, i))); }; }
  const deck = () => studyPhrases(list);
  const place = () => { const n = deck().length; return n ? store.get(`echo.x.${song.id}.${mode}`, 0) % n : 0; };
  function round() {
    hush(); closeMic();
    const scale = studyNotes(song), P = deck()[place()];
    R = { seq: [], known: new Set(), heard: new Set(), done: false, chosen: null, misses: 0, cut: 0 };
    if (mode === 'ending') {
      const c = cadence(scale || scales.versions.find((v) => v.id === 'bayati'), place0(), Math.random() < 0.5 ? 0 : 1);
      Object.assign(R, c, { seq: c.original, label: scale ? maqamSaid(song) : 'An example: Bayati on ري' });
    } else if (P) {
      R.seq = P; R.label = maqamSaid(song);
      if (mode === 'change') { const c = changedNote(P, scale, 1 + Math.floor(Math.random() * (P.length - 1)), Math.random() < 0.5); if (c) Object.assign(R, c); else R = null; }
      else R.cut = Math.min(P.length - 1, prefs().missing === 2 ? 2 : 1);
    } else R = null;
    if (R && prefs().first) R.known.add(0);
  }
  const place0 = () => store.get('echo.x.ending', 0);
  function next() {
    if (mode === 'ending') store.set('echo.x.ending', place0() + 1); else store.set(`echo.x.${song.id}.${mode}`, place() + 1);
    const m = mic; if (m === true) { hush(); R = null; const keep = micGen; mic = false; round(); mic = true; micGen = keep; } else round();
    draw();
  }
  function hearAB(both, i) {
    say(both ? 'Listen to A…' : `Listen to ${i ? 'B' : 'A'}…`, '');
    const done = () => { R.heard.add(i); if (both && i === 0) { draw(); later(() => { say('Now B…', ''); hearAB(false, 1); }, 700); return; } draw(); };
    sound(R.options[i], (k) => { light('all')(k); panel.querySelectorAll('.ex-ab button').forEach((b, x) => b.classList.toggle('playing', k >= 0 && x === i)); }, done);
  }
  function choose(i) {
    if (R.done || R.heard.size < 2) return;
    hush(); R.chosen = i; R.done = true; R.good = i === R.answer; R.seq.forEach((_, k) => R.known.add(k)); R.pick = mode === 'change' ? R.answer : R.seq.length - 1; draw();
  }
  async function start() {   // finish: the whole phrase, then with a gap, then his turn; all from one tap
    hush(); const r = R, g = gen; R.busy = true; R.self = false; draw(); say('Listen to the whole phrase…', '');
    const ok = await openMic(); if (g !== gen || r !== R || !on) return;
    if (!ok) R.self = true;
    sound(R.seq, light('all'), () => later(() => { say(R.cut === 2 ? 'Now without the last two notes…' : 'Now without the last note…', ''); gapThenAsk(); }, 500));
  }
  function gapThenAsk() {
    const from = R.seq.length - R.cut; R.busy = true; R.asking = false;
    sound(R.seq.slice(0, from), light('gap'), () => { R.busy = false; if (R.self) { draw(); say('Play the ending, then tap Show me.', ''); return; } ask(from); say(R.cut === 2 ? 'Your turn: play the last two notes.' : 'Your turn: play the last note.', ''); });
  }
  function show() {
    const from = R.seq.length - R.cut; for (let i = from; i < R.seq.length; i++) R.known.add(i);
    R.asking = false; if (R.self) R.done = true; draw();
    sound(R.seq.slice(from), light('end'), () => { if (R.self) { say('Compare it with what you played.', ''); return; } ask(from); say('Now you play it.', ''); });
  }
  async function playIt() { hush(); const r = R, g = gen; say('One moment…', ''); if (!(await openMic()) || g !== gen || r !== R || !on) return; quiet = audioCtx().currentTime + 0.4; ask(0); say('Play it, note by note.', ''); }
  const startTap = () => { tapped = performance.now(); start(); };   // Stop comes up under the same finger: the second tap of a double tap is not a Stop
  function stopHere() { if (performance.now() - tapped < 500) return; hush(); closeMic(); R.busy = false; if (!R.done) { for (const k of [...R.known]) if (k >= R.seq.length - R.cut) R.known.delete(k); } R.track = null; R.self = false; draw(); if (!R.done) say('Stopped. Tap Start to go on.', ''); }

  // ---- drawing
  function say(text, cls = '') { const s = panel.querySelector('.ex-say'); if (!s || panel.hidden) return; s.className = 'ex-say ' + cls; const t = make('span'); t.textContent = text; s.replaceChildren(t); if (cls !== 'bad' && cls !== 'warn') tip(''); }
  function tip(text) { const t = panel.querySelector('.ex-tip'); if (t) t.textContent = text; }
  function giveRow(box, first, label) {
    box.replaceChildren(); const p = prefs();
    if (p.first && first) { const b = make('button', 'ex-first', `First note <b>${noteHTML(first)}</b> ${sf(first)}`); b.setAttribute('aria-label', `Hear the first note, ${first.ar}`); b.disabled = !!(mic || (R && R.busy)); b.onclick = () => sound([first]); box.append(b); }
    if (p.maqam && label) box.append(make('bdi', 'ex-maqam', label));
    box.hidden = !box.children.length;
  }
  const sf = (n) => (store.get('sfAll', true) ? `<small>${placeShort(n)}</small>` : '');   // S1 · F1 beside a name: the switch in Settings
  const beadHTML = (n, shown) => (shown ? noteHTML(n) + sf(n) : '?');
  const TITLE = { ending: 'Which ending comes home?', change: 'Which note changed?', finish: 'Play how it ends' };
  function actions(items) { const box = make('div', 'actions'); items.forEach(([label, fn, primary, off]) => { const b = make('button', 'btn ' + (primary ? 'primary huge' : 'second'), label); b.disabled = !!off; b.onclick = fn; box.append(b); }); return box; }
  function draw() {
    if (!on || mode === 'phrase') return;
    panel.replaceChildren();
    if (!R) { panel.append(make('p', 'ex-say', 'This song has no phrase long enough for this. Pick another song.'), actions([['Songs ›', () => go('#/songs'), true]])); return; }
    const live = mic === true || R.busy, head = make('div', 'ex-given');
    if (mode !== 'ending') panel.append(make('div', 'ec-top', `<bdi class="ar">${song.title}</bdi><span>Phrase ${place() + 1} of ${deck().length}</span>`));   // the endings are made up, not the song's
    giveRow(head, R.seq[0], R.label); panel.append(head);
    panel.append(make('h2', '', TITLE[mode]));
    const score = make('div', 'ex-score'); score.style.setProperty('--n', String(R.seq.length));
    const row = make('div', 'ex-notes'), ready = mode === 'change' && R.heard.size === 2 && !R.done;
    R.seq.forEach((n, i) => {
      const shown = R.known.has(i), can = ready && i > 0, e = make(can || R.done ? 'button' : 'span', 'ex-note', beadHTML(n, shown));
      if (R.track && R.track.ok[i]) e.classList.add('ok');
      if (R.asking && R.track.at === i) e.classList.add('now');
      if (mode === 'finish' && i >= R.seq.length - R.cut && !shown) e.classList.add('gap');
      if (R.done && R.chosen != null && i === (mode === 'change' ? R.answer : R.seq.length - 1)) e.classList.add('answer');
      if (can) { e.classList.add('can'); e.setAttribute('aria-label', `Note ${i + 1} changed`); e.onclick = () => choose(i); }
      else if (R.done) { e.setAttribute('aria-label', `${n.ar}, ${placeShort(n)}`); e.setAttribute('aria-pressed', String(R.pick === i)); e.onclick = () => { R.pick = i; draw(); if (!mic) sound([n]); }; }
      row.append(e);
    });
    if (R.done && prefs().graph) { const w = R.seq.length * 64; score.append(make('div', 'ex-line', contourSVG(R.seq.map((n) => n.midi), R.seq.map((_, i) => (R.track && R.track.ok[i] ? 'ok' : 'shown')), { w, h: 56, xs: R.seq.map((_, i) => w - 32 - i * 64) }))); }
    score.append(row); panel.append(score);
    if (mode !== 'finish') {
      const ab = make('div', 'ex-ab');
      ['A', 'B'].forEach((tag, i) => {
        const col = make('div', 'ex-side'), b = make('button', '', `<b>${tag}</b><small>${mode === 'change' ? (i ? 'One note moved' : 'The phrase') : i ? 'Second ending' : 'First ending'}</small>`);
        b.setAttribute('aria-label', `Hear ${tag}`); b.disabled = live; if (R.heard.has(i)) b.classList.add('heard'); if (R.done && mode === 'ending' && i === R.answer) b.classList.add('right');
        b.onclick = () => hearAB(false, i); col.append(b);
        if (mode === 'ending' && !R.done) { const c = make('button', 'btn second ex-this', `${tag} comes home`); c.disabled = R.heard.size < 2; c.onclick = () => choose(i); col.append(c); }
        ab.append(col);
      });
      panel.append(ab);
    }
    const said = make('p', 'ex-say'); said.setAttribute('role', 'status'); panel.append(said, make('p', 'ex-tip'));
    // the neck keeps its place: the note given at rest, nothing while he looks for one, the answer once it is shown
    const seen = R.asking ? (R.known.has(R.track.at) ? R.seq[R.track.at] : null) : R.done ? R.seq[R.pick ?? R.seq.length - 1] : prefs().first && !live ? R.seq[0] : null;
    panel.append(make('div', 'neck ex-neck' + (seen ? '' : ' blank'), neckSVG(seen || R.seq[0])));
    const H = '▶ Hear A, then B', all = R.heard.size === 2;
    if (mode === 'finish') {
      if (R.done) panel.append(live ? actions([['■ Stop', stopHere, true]]) : actions([['Next ›', () => { next(); startTap(); }, true], ['↻ Again', () => { R.done = false; R.known = new Set(prefs().first ? [0] : []); R.track = null; start(); }]]));
      else if (live || R.self) panel.append(actions([['■ Stop', stopHere, true], ...(R.asking || (R.self && !R.busy) ? [['Show me', show], ['↻ Again', gapThenAsk]] : [])]));
      else panel.append(actions([['▶ Start', startTap, true], ['Skip ›', next]]));
    } else if (R.asking) panel.append(actions([['■ Stop', stopHere, true]]));
    else if (R.done) panel.append(actions([['Next ›', next, true], ['🎤 Play it', playIt]]));
    else panel.append(actions(all ? [['↻ Hear both again', () => hearAB(true, 0)], ['Skip ›', next]] : [[H, () => hearAB(true, 0), true], ['Skip ›', next]]));
    // the words under the notes
    if (R.done && R.chosen != null && !R.asking) {
      const a = R.seq[R.answer], from = mode === 'change' ? `${a.ar} became ${R.to.ar}${store.get('sfAll', true) ? ` (${placeShort(R.to)})` : ''}.` : `${R.answer ? 'B' : 'A'} comes home to ${R.home.ar}: the قفلة.`;
      say(`${R.good ? '✓ Right.' : 'Not this time.'} ${from}`, R.good ? 'ok' : 'warn');
    } else if (!R.busy && !R.asking && !R.done) say(mode === 'finish' ? 'Hear it, then play the missing note' + (R.cut === 2 ? 's.' : '.') : all ? (mode === 'change' ? 'Tap the note that changed.' : 'Which one rests on the home note?') : mode === 'change' ? 'Same phrase twice. One note moves in B.' : 'The قفلة is the ending that rests on the home note.');
  }

  // ---- the hints sheet
  function openHints() {
    hush(); if (mic) stopHere();
    const p = prefs(), box = sheet.querySelector('.sc-rows'); box.replaceChildren(); $('#exSheetTitle').textContent = `Hints · ${EXERCISES[mode][0]}`;
    for (const [id, name] of Object.entries(HINTS)) {
      if (id === 'far' && mode !== 'phrase') continue;
      const l = make('label', 'srow', `<span class="b"><b>${name}</b>${id === 'graph' && mode !== 'phrase' ? '<small>After your answer</small>' : ''}</span>`), c = make('input', 'switch'); c.type = 'checkbox'; c.checked = p[id];
      c.onchange = () => { store.set(KEY + mode, { ...prefs(), [id]: c.checked }); changed(false); }; l.append(c); box.append(l);
    }
    if (mode === 'finish') {
      const r = make('div', 'srow', '<span class="b"><b>Notes to play</b></span>'), s = make('div', 'seg');
      [1, 2].forEach((n) => { const b = make('button', prefs().missing === n ? 'on' : '', n === 1 ? 'One' : 'Two'); b.setAttribute('aria-pressed', String(prefs().missing === n)); b.onclick = () => { store.set(KEY + mode, { ...prefs(), missing: n }); [...s.children].forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); }); changed(true); }; s.append(b); });
      r.append(s); box.append(r);
    }
    sheet.hidden = false;
  }
  function changed(anew) {
    if (mode === 'phrase') { api.redraw(); return; }
    if (anew) round(); else if (R && !R.done) { if (prefs().first) R.known.add(0); else R.known.delete(0); }
    draw();
  }
  hintsBtn.onclick = openHints;

  const api = {
    redraw() {},   // set by the phrase screen
    first: () => on && mode === 'phrase' && prefs().first,
    active: () => on && mode === 'phrase',
    bead: (n) => noteHTML(n) + sf(n),
    /** the screen opens (or its tab changed): exercise from the address, song and phrases from the app */
    open(ctx, phrases) {
      const want = location.hash.split('/')[2]; song = ctx.song; list = phrases; on = !song.singleNotes;   // Notes by ear keeps its own plain screen
      mode = on && Object.hasOwn(EXERCISES, want) ? want : 'phrase';
      view.classList.toggle('ex-on', on); view.classList.toggle('ex-panelled', on && mode !== 'phrase');
      tabs.hidden = hintsBtn.hidden = !on; panel.hidden = !on || mode === 'phrase'; given.hidden = true;
      tabs.querySelectorAll('button').forEach((b) => { const me = b.dataset.ex === mode; b.classList.toggle('on', me); b.setAttribute('aria-pressed', String(me)); });
      if (on) view.querySelector('.bar-title').innerHTML = EXERCISES[mode][1].replace('قفلة', '<bdi class="ar">قفلة</bdi>');
      if (!on) { contour.close(); again.innerHTML = againWas; }
      if (on && mode !== 'phrase') { contour.close(); round(); draw(); }
    },
    /** the phrase tab: called by Call and response each time it draws */
    phrase(P, state, marks) {
      if (!api.active()) return;
      const idle = state === 'idle';
      giveRow(given, P.length > 1 ? P[0] : null, maqamSaid(song)); given.querySelector('.ex-first')?.toggleAttribute('disabled', !idle);
      contour.update(P, { song, idle, marks, key: [song.id, P[0]?.t, P.map((n) => n.midi).join('_')].join('.') });
      again.disabled = false; again.textContent = idle ? '▶ Hear it' : '↻ Again';
    },
    hear() { contour.hear(); },
    hush,
    stop() { hush(); closeMic(); if (R) R.busy = false; if (sheet) sheet.hidden = true; },
    leave() { on = false; R = null; },
    get state() { return { mode, on, R, mic }; },   // read by the page tests
  };
  return api;
}
