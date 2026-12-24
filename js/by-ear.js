// BY_EAR (the By ear builder, 2026-12-12; the owner's request, build-byear-2026-12-12.md): the lesson's fourth step, beside
// Listen, Slowly and In time. Per line:
//   1. Find: every note is hidden but the first; each pick gets higher / lower / right (right within 0.45 half step of the
//      hidden note, js/by-ear-core.js judgePitch); a Hint steps sound -> string -> finger; a note shows itself after 30 s.
//   2. Blind, 3 times: the whole line hidden, a 1.2 s peek allowed.
//   3. Bridge: the last 2 notes of this line + the first 2 of the next, blind.
// The line's contour (its up / down shape, no names) is drawn over the notes. A line learned this way goes into a spaced
// review (1 -> 3 -> 7 -> 14 days, localStorage oudcoach.byear.review) shown as a card on Today, and the Maqam echo game
// (3-5 notes in the song's maqam, played back) is one tap away.
// Uses the lesson's own Listener (passed in), the note names as everywhere (tightSigns draws them), the app's own sound
// through js/plucks.js (its API only; the computer oud when his plucks are not loaded yet). Nothing here judges Slowly or In
// time: the lesson's practice engine is not touched.
import { loadPlucks, plucksReady, playPlucks, stopPlucks } from './plucks.js';
import { audioCtx, playNote, stopAll, micWhy } from './audio.js';
import { groupsOf, SONGS } from './library.js';
import { notesForSection } from './lesson-plan.js';
import { NOTES, sfOn, sfHTML } from './notes.js';
import { maqamOf, MAQAM_NAME, MAQAM_AR } from './learn-mode.js';
import { EAR_STUDY } from './ear-exercises.js';
import {
  judgePitch, verdictWords, REVEAL_S, PEEK_MS, BLIND_ROUNDS, HINTS, REVIEW_DAYS, contourSVG, bridgeOf, nextPhase,
  learnedItem, reviewed, isDue, dueList, reviewPassed, whenWords, makePhrase, nextLevel, scaleKeys, GAME_MIN, dayKeyOf, daysBetween,
  plural, partAt, tonicOf, transposeScale, scaleSteps, stepWords, gameNames,
} from './by-ear-core.js';

export function createByEar({ $, el, store, listener, neckSVG, where, whereHTML = where, setActions, go, toast, ctx, lineLabel, onLearned = () => {}, onFinish = () => false, onTab = () => {} }) {
  const today = () => dayKeyOf(new Date());
  const lesson = () => $('#lesson');
  const panel = () => $('#byEar');
  const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  const place = (n) => (sfOn() ? whereHTML(n) : esc(where(n)));   // SF_ALL (js/notes.js)

  // ---- stores
  const lines = () => store.get('byear.lines', {});
  const lineProg = (key) => lines()[key] || {};
  const setLine = (key, patch) => { const all = lines(); all[key] = { ...(all[key] || {}), ...patch }; store.set('byear.lines', all); };
  const reviews = () => store.get('byear.review', {});
  const setReview = (key, item) => { const all = reviews(); all[key] = item; store.set('byear.review', all); };

  // ---- the line now open
  function here() {
    const { song, version, pass, lineNo, lineCount, mainOnly = true } = ctx();
    const key = `${song.id}/${version.id}/${pass.id}/${lineNo}${mainOnly ? '' : '/every'}`;   // B16: "Main notes only" off is another line
    const groupsAt = (l) => groupsOf(notesForSection(pass.notes, l).filter((n) => !n.grace));
    const groups = groupsAt(lineNo);
    const num = /^\d+$/.test(String(lineNo)) ? +lineNo : null;
    const next = num && num < lineCount ? groupsAt(num + 1) : null;
    const bridge = next ? bridgeOf(groups, next) : [];
    return { song, version, pass, lineNo, num, lineCount, key, groups, bridge, notes: notesForSection(pass.notes, lineNo) };
  }

  // ---- sound: the app's own oud (his plucks through js/plucks.js when loaded, else the computer oud); returns the audio
  // time it ends, so the mic can stay deaf to it until then
  function sound(list, speed = 1) {
    if (!list.length) return audioCtx().currentTime;
    const ac = audioCtx(); ac.resume().catch(() => {});
    const t0 = ac.currentTime + 0.12, base = list[0].t;
    if (plucksReady() && store.get('myOudPlayback', true)) playPlucks(list, t0, base, speed);
    else { list.forEach((n) => playNote(n.midi, t0 + (n.t - base) / speed, Math.min(1.4, n.dur || 0.8) / speed)); loadPlucks(); }
    const last = list[list.length - 1];
    return t0 + (last.t - base) / speed + Math.min(1.2, last.dur || 0.8) / speed;
  }
  const one = (g, dur = 1.2) => [{ ...(g.notes ? g.notes[0] : g), t: 0, dur }];
  const asNotes = (gs, gap = 0.7) => gs.map((g, i) => ({ ...(g.notes ? g.notes[0] : g), t: i * gap, dur: gap * 0.95 }));

  // ---- state
  const S = {
    view: 'line', active: false, gen: 0, phase: null, round: 0, targets: [], wi: 0, ok: [], shown: new Set(), hint: 0,
    noteAt: 0, revealed: false, misses: 0, missHere: false, peeks: 0, hints: 0, quietUntil: 0, lastOk: null, wrongSince: false,
    timers: [], tick: 0, peekT: 0, result: null, game: null, gameKey: null, roundMisses: 0, roundPeeks: 0, lastPickT: -9,
    reveals: 0, meterAt: 0, hearUntil: 0,
  };
  const later = (fn, ms) => { const g = S.gen; S.timers.push(setTimeout(() => { if (g === S.gen) fn(); }, ms)); };
  const clearTimers = () => { S.timers.forEach(clearTimeout); S.timers = []; clearInterval(S.tick); S.tick = 0; clearTimeout(S.peekT); };

  // ---- the panel's parts (made once)
  function skeleton() {
    const p = panel();
    if (p.dataset.built) return p;
    p.innerHTML = `<div class="be-top"><span class="be-dot" aria-hidden="true"></span><span class="be-lvl" aria-hidden="true"><i id="beLvl"></i></span><p class="be-stage" id="beStage"></p></div>
      <div class="be-shape" id="beShape"></div>
      <div class="be-chips" id="beChips"></div>
      <div class="be-clock" id="beClock" hidden aria-hidden="true"><i id="beClockFill"></i></div>
      <p class="be-say" id="beSay" aria-live="polite"></p>
      <p class="be-hint" id="beHint"></p>
      <div class="neck be-neck" id="beNeck" hidden></div>
      <div class="be-card" id="beCard" hidden></div>
      <button class="be-link" id="beGame" type="button">Call and response: maqam ›</button>${EAR_STUDY ? '<button class="be-link be-more" id="beMore" type="button">More ear exercises ›</button>' : ''}`;
    p.dataset.built = '1';
    if (EAR_STUDY) $('#beMore').addEventListener('click', () => go('#/echo/ending'));
    $('#beGame').addEventListener('click', () => { if (S.view === 'game') { stop(true); S.view = 'line'; render(); } else openGame(); });
    return p;
  }
  function say(text, cls = '') { const b = $('#beSay'); b.textContent = text || ''; b.className = 'be-say ' + cls; }
  function hintLine(html) { $('#beHint').innerHTML = html || ''; }
  function neck(n) { $('#beNeck').innerHTML = n ? neckSVG(n) : ''; $('#beNeck').hidden = !n; }
  function stage(text) { $('#beStage').textContent = text; }
  function chips(list, state) {   // state(i) -> { cls, name } ; name null = hidden "?"
    const box = $('#beChips'); box.replaceChildren();
    // one row of equal cells (B6); the names get smaller as the cells get narrower (24 -> 20 -> 17 -> 15 px)
    panel().style.setProperty('--n', String(Math.max(1, list.length)));   /* the chips' row and the contour over it */
    const gap = parseFloat(getComputedStyle(box).columnGap) || 6;
    const cell = list.length ? (Math.min(box.parentElement.clientWidth || 358, list.length * 64) - gap * (list.length - 1)) / list.length : 64;
    box.dataset.fit = cell >= 52 ? '' : cell >= 42 ? 'm' : cell >= 34 ? 's' : 'xs';
    list.forEach((g, i) => {
      const s = state(i), c = el('span', 'be-chip ' + (s.cls || ''));
      c.innerHTML = s.name ? `<bdi class="ar">${esc(g.ar)}</bdi>${sfHTML(g, cell < 50 ? 'stack' : '')}` : '<span class="q" aria-hidden="true">?</span>';   /* SF_ALL: only with the name, never before the answer */
      c.setAttribute('aria-label', s.name ? g.ar + (sfOn() ? ', ' + where(g) : '') : 'hidden note');
      box.append(c);
    });
  }
  // B6: the contour's dots sit over the chips: drawn from the chips' measured centres, in a box as wide as the chips' row (one
  // row, never two: style-byear.css)
  function shape(list, states) {
    const box = $('#beShape'); if (list.length < 2) { box.innerHTML = ''; return; }
    const cs = [...$('#beChips').children], r = box.getBoundingClientRect();
    const xs = cs.length === list.length && r.width ? cs.map((c) => { const b = c.getBoundingClientRect(); return b.left + b.width / 2 - r.left; }) : null;
    box.innerHTML = contourSVG(list.map((g) => g.midi), states, xs ? { w: Math.round(r.width), h: Math.round(r.height) || 56, xs } : {});
  }
  function meter(f) {
    const now = performance.now(); if (now - S.meterAt < 60) return; S.meterAt = now;
    const v = Math.max(0, Math.min(1, (f.db + 70) / 45)), i = $('#beLvl'); if (i) i.style.width = `${Math.round(v * 100)}%`;
  }

  // ---- the line view
  function lineState(h = here()) {
    const due = reviews()[h.key];
    if (isDue(due, today())) return { phase: 'review' };
    const np = nextPhase(lineProg(h.key), h.bridge.length > 0, h.groups.length);
    return np.phase === 'learned' ? { phase: 'again' } : np;
  }
  function render() {
    skeleton();
    const p = panel(); p.hidden = false;
    if (S.view === 'game' && S.gameKey !== here().key) { stop(true); S.view = 'line'; }   // another line opened: its own view
    lesson().classList.toggle('be-game', S.view === 'game');
    if (S.view === 'game') { renderGame(); return; }
    if (S.active) return;
    const h = here(), st = lineState(h), rv = reviews()[h.key];
    S.phase = st.phase;
    $('#beCard').hidden = true; $('#beGame').hidden = false; $('#beGame').textContent = 'Call and response: maqam ›';
    $('#beClock').hidden = true; neck(null);
    const list = st.phase === 'bridge' ? h.bridge : h.groups;
    const upTo = st.phase === 'find' ? Math.min(lineProg(h.key).foundUpTo || 0, list.length - 1) : 0;   // B8: Find goes on where it stopped
    const idleSt = (i) => (st.phase !== 'find' ? '' : i < upTo ? 'ok' : i === 0 ? 'shown' : '');
    showList(list, upTo, idleSt, (i) => st.phase === 'find' && (i === 0 || i < upTo));
    const n0 = h.groups[0];
    if (st.phase === 'find') {
      stage(upTo ? `Find the notes · ${upTo} of ${h.groups.length} found` : `Find the notes · ${plural(h.groups.length, 'note')}`);
      say(upTo ? 'Go on from where you stopped.' : 'Hear it, hum it, then find it.');   // B4 (d): the voice first
      hintLine(n0 ? `First: <bdi class="ar">${esc(n0.ar)}</bdi> ${sfOn() ? "" : "· "}${place(n0)}` : '');
      neck(n0);
    } else if (st.phase === 'blind') {
      stage(`Blind · ${st.round} of ${BLIND_ROUNDS}`);
      say('The whole line, from memory.'); hintLine('Stuck? Peek shows the names for a moment.');
    } else if (st.phase === 'bridge') {
      stage(`Bridge · into line ${h.num + 1}`);
      say(`Join the two lines: ${plural(h.bridge.length, 'note')}.`); hintLine('The end of this line, the start of the next.');
    } else if (st.phase === 'review') {
      stage('Review · by ear');
      say('Play the line blind, once.'); hintLine(`Learned ${rv && rv.learned ? whenAgo(rv.learned) : ''}. One slip is fine.`);
    } else {
      const days = rv && rv.due ? daysBetween(today(), rv.due) : null;
      stage('Learned by ear ✓');
      say('Play it blind again, any time.');
      hintLine(rv && rv.done ? 'Reviewed for two weeks: yours for good.' : days != null ? `Review ${whenWords(days)}.` : '');
    }
    const startWords = { find: '🎤 Start by ear', blind: `🎤 Start blind · ${st.round} of ${BLIND_ROUNDS}`, bridge: '🎤 Start the bridge', review: '🎤 Start review', again: '🎤 Play it blind' }[st.phase];
    // RC11 (recheck 2026-12-13: "▷ line" on two lines in a circle read unclear beside Start): at rest the ▶ is the only one,
    // so it is the icon alone, named "Hear the line" for VoiceOver, as on Slowly; the captions stay while he plays (B12)
    acts([{ label: startWords, primary: true, fn: () => start(st), id: 'mainBtn' },
      { label: '▶ Hear the line', round: true, fn: hearLine }]);
  }
  // B12: the foot's round ▶ says what it plays under it ("line" / "note"), so two ▶ never look alike
  function acts(list) {
    setActions(list);
    list.forEach((a, i) => { if (!a.cap) return; const b = $('#actions').children[i]; if (b) { const c = el('span', 'be-cap', a.cap); c.setAttribute('aria-hidden', 'true'); b.append(c); b.classList.add('be-capped'); } });
  }
  function whenAgo(day) { const d = daysBetween(day, today()); return d <= 0 ? 'today' : d === 1 ? 'yesterday' : `${d} days ago`; }
  function hearLine() {
    const h = here(), list = S.phase === 'bridge' ? asNotes(h.bridge) : h.notes;
    const end = sound(list, 0.75); S.quietUntil = Math.max(S.quietUntil, end + 0.4);
    return end;
  }

  // ---- the mic
  async function openMic() {
    const g = ++S.gen;
    try { if (!(await listener.start()) || g !== S.gen) return false; }
    catch (e) {
      say(micWhy(e), 'bad'); return false;   // MIC_WHY: the lesson's words (review T4)
    }
    listener.onFrame = meter;
    S.lastPickT = -9;
    listener.onNote = (n) => { S.lastPickT = n.t; pick(n, false); };
    // a weak note counts only as the asked note, never as a slip (the lesson's WEAK_PLUCKED rule); a sharp pick that tripped
    // the knock gate counts while he is playing (a real pick in the last 3 s), as the lesson's REPEAT_KNOCK does
    listener.onWeak = (n) => {
      const playing = n.t - S.lastPickT < 3 || (S.lastOk && n.t - S.lastOk.t < 3);
      if (n.plucked === false && !(n.why === 'knock' && playing)) return;
      pick(n, true);
    };
    listener.onLost = () => { stop(); say('Microphone disconnected. Tap Start.', 'warn'); };
    S.active = true; lesson().classList.add('practising', 'be-on');
    return true;
  }
  function stop(silent = false) {
    const was = S.active;
    S.gen++; clearTimers(); S.active = false;
    if (was) { listener.onNote = null; listener.onWeak = null; listener.onFrame = null; listener.onLost = null; listener.stop(); stopAll(); stopPlucks(); }
    const L = lesson(); if (L) L.classList.remove('practising', 'be-on', 'be-peek');
    if (S.game) S.game.state = 'idle';
    if (!silent && L && !L.hidden && L.dataset.step === 'ear') render();   // also after the page was hidden mid-session (its Stop still works)
  }

  // ---- a session: find -> blind x3 -> bridge (or one review / one blind round)
  async function start(st) {
    S.result = null;
    if (!(await openMic())) return;
    S.misses = 0; S.peeks = 0; S.hints = 0; S.reveals = 0;
    begin(st.phase, st.round || 1);
  }
  function begin(phase, round = 1) {
    const h = here();
    S.phase = phase; S.round = round; S.wi = 0; S.ok = []; S.shown = new Set(); S.lastOk = null; S.wrongSince = false;
    S.targets = phase === 'bridge' ? h.bridge : h.groups;
    if (phase === 'find') {
      S.shown.add(0);
      const upTo = Math.min(lineProg(h.key).foundUpTo || 0, S.targets.length - 1);   // B8: Stop kept what was found
      for (let i = 0; i < upTo; i++) S.ok[i] = true;
      S.wi = upTo;
      if (upTo) S.lastOk = { t: -9, midi: S.targets[upTo - 1].midi };
    }
    S.missHere = false; S.roundMisses = 0; S.roundPeeks = 0;
    $('#beCard').hidden = true; $('#beGame').hidden = true;
    stepNote();
    S.quietUntil = Math.max(S.quietUntil, listener.now() + 0.2);
    const ask = phase === 'find' ? (S.wi ? `Now find note ${S.wi + 1}` : 'Play the first note') : phase === 'bridge' ? 'Into the next line' : 'From memory';
    if (phase === 'find') {
      // B4 (a): Find plays the whole line first (the mic deaf to it), then asks; the 30 s clock starts when it ends
      const end = hearLine(), ms = Math.max(0, (end - audioCtx().currentTime) * 1000) + 400;
      S.hearUntil = performance.now() + ms; S.noteAt = S.hearUntil;
      say(S.wi ? `Listen… then find note ${S.wi + 1}` : 'Listen… then play the first note');
      later(() => { if (S.phase === 'find' && !$('#beSay').classList.contains('bad') && !$('#beSay').classList.contains('warn')) say(ask); }, ms);
    } else say(ask);
    clearInterval(S.tick); S.tick = setInterval(clock, 250);
  }
  function stageWords() {
    const n = S.targets.length;
    return S.phase === 'find' ? `Find · note ${Math.min(S.wi + 1, n)} of ${n}`
      : S.phase === 'blind' ? `Blind · ${S.round} of ${BLIND_ROUNDS}` : S.phase === 'bridge' ? `Bridge · ${plural(n, 'note')}`
        : S.phase === 'review' ? 'Review · blind' : 'Blind · practice';
  }
  function draw() {
    stage(stageWords());
    const peek = lesson().classList.contains('be-peek');
    const st = (i) => (S.ok[i] ? 'ok' : i === S.wi ? 'now' : S.shown.has(i) ? 'shown' : '');
    showList(S.targets, S.wi, st, (i) => !!S.ok[i] || S.shown.has(i) || peek);
  }
  // the chips (one row) and the contour over them; a long line shows the part the asked note is in (B1)
  function showList(list, at, st, named) {
    const [a, b] = list.length ? partAt(list.length, Math.max(0, Math.min(at, list.length - 1))) : [0, 0], part = list.slice(a, b);
    chips(part, (i) => ({ cls: st(i + a), name: named(i + a) }));
    shape(part, part.map((_, i) => st(i + a)));
  }
  function stepNote() {
    S.hint = 0; S.noteAt = performance.now(); S.revealed = S.shown.has(S.wi) && S.phase === 'find' && S.wi > 0; S.missHere = false;
    hintLine(''); neck(null);
    const n = S.targets[S.wi];
    if (S.phase === 'find') {
      $('#beClock').hidden = S.wi === 0;
      if (S.wi === 0 && n) { hintLine(`<bdi class="ar">${esc(n.ar)}</bdi> ${sfOn() ? "" : "· "}${place(n)}`); neck(n); }
      else if (S.wi <= 2 && !S.revealed) hintLine('When the bar is full, the note shows');   // B12: the bar, said for the first two
    } else $('#beClock').hidden = true;
    draw(); buttons();
  }
  function buttons() {
    const stopB = { label: '■ Stop', primary: true, cls: 'stop', fn: () => stop(), id: 'mainBtn' };
    if (S.phase === 'find') {
      const n = S.targets[S.wi];
      // B12: the note's own button is words ("Hear note 1"); the round ▶ is captioned "line" or "note"
      if (S.wi === 0 && !S.revealed) acts([stopB, { label: 'Hear note 1', fn: () => hearNote(n), id: 'beNote', cls: 'be-one' }, { label: '▶ Hear the line', round: true, fn: hearLine, cap: 'line' }]);
      else if (S.revealed) acts([stopB, { label: 'I played it ›', fn: () => right(true), id: 'beTrust', cls: 'be-one' }, { label: '▶ Hear the note again', round: true, fn: () => hearNote(n), cap: 'note' }]);
      else acts([stopB, { label: hintLabel(), fn: hint, id: 'beHintBtn', cls: 'be-one' }, { label: '▶ Hear the line', round: true, fn: hearLine, cap: 'line' }]);
    } else acts([stopB, { label: 'Peek', fn: peek, id: 'bePeek', cls: 'be-one' }]);
  }
  // B4: the hints, in order: hear the step (the last found note, then this one) -> how many scale notes up or down -> the string
  // -> the finger and the neck; then "Hear the step" again. A step the scale cannot say (no maqam known) is left out.
  const HINT_LABEL = { sound: 'Hint: hear the step', scale: 'Hint: how far', string: 'Hint: string', finger: 'Hint: finger' };
  function hintSteps() { return HINTS.filter((k) => k !== 'scale' || stepHint() != null); }
  function hintLabel() { const st = hintSteps(); return S.hint < st.length ? HINT_LABEL[st[S.hint]] : 'Hear the step'; }
  function stepHint() {
    const n = S.targets[S.wi], prev = S.targets[S.wi - 1]; if (!n || !prev) return null;
    const sc = gameScale(); if (!sc.m) return null;
    const k = scaleSteps(sc.notes.map((x) => x.midi), prev.midi, n.midi);
    return k == null ? null : stepWords(k, sc.family);
  }
  function hearNote(n) { if (!n) return; const end = sound(one(n)); S.quietUntil = Math.max(S.quietUntil, end + 0.3); }
  function hearStep() {
    const n = S.targets[S.wi], prev = S.targets[S.wi - 1]; if (!n) return;
    const end = sound(prev ? asNotes([prev, n], 0.9) : one(n)); S.quietUntil = Math.max(S.quietUntil, end + 0.3);
  }
  function hint() {
    const n = S.targets[S.wi]; if (!n) return;
    const st = hintSteps(), k = st[S.hint];
    if (!k || k === 'sound') hearStep();
    if (k === 'scale') hintLine(esc(stepHint() || ''));
    if (k === 'string') hintLine(`${n.tooLow ? 'Lower than string' : 'String'} ${n.string}`);
    if (k === 'finger') { hintLine(place(n)); neck(n); }
    if (k) { S.hint++; S.hints++; }
    buttons();
  }
  function clock() {
    if (!S.active || S.phase !== 'find' || S.revealed || S.wi === 0) return;
    const f = Math.max(0, Math.min(1, (performance.now() - S.noteAt) / (REVEAL_S * 1000)));
    const fill = $('#beClockFill'); if (fill) fill.style.width = `${(f * 100).toFixed(1)}%`;
    if (f >= 1) reveal();
  }
  function reveal() {
    const n = S.targets[S.wi]; if (!n) return;
    S.revealed = true; S.shown.add(S.wi); $('#beClock').hidden = true; S.reveals++;   // B15: counted, like a peek
    hintLine(`<bdi class="ar">${esc(n.ar)}</bdi> ${sfOn() ? "" : "· "}${place(n)}`); neck(n);
    say('Here it is. Now play it.', 'warn'); draw(); buttons();
  }
  function peek() {
    if (!S.active) return;
    S.peeks++; S.roundPeeks++;
    lesson().classList.add('be-peek'); draw();
    clearTimeout(S.peekT);
    S.peekT = setTimeout(() => { lesson().classList.remove('be-peek'); if (S.active) draw(); }, PEEK_MS);
  }
  function pick(n, weak) {
    if (!S.active || n.t < S.quietUntil || n.legato) return;
    if (S.view === 'game') { gamePick(n, weak); return; }
    const want = S.targets[S.wi]; if (!want) return;
    const j = judgePitch(n.midi, want.midi);
    if (j.verdict === 'right') { right(false, j); return; }
    // the note just found, picked again (a check, or a repeat of it): not a slip
    if (S.lastOk && !S.wrongSince && n.t - S.lastOk.t < 4 && judgePitch(n.midi, S.lastOk.midi).verdict === 'right') return;
    if (weak) return;   // a soft sound is never a slip (the lesson's rule for weak notes)
    S.wrongSince = true;
    if (!S.missHere) { S.missHere = true; S.misses++; S.roundMisses++; }
    say(verdictWords(j), j.close ? 'warn' : 'bad');
    const c = $('#beChips .be-chip.now'); if (c) { c.classList.remove('nudge'); void c.offsetWidth; c.classList.add('nudge'); }
  }
  function right(trusted, j = null) {
    const n = S.targets[S.wi]; if (!n) return;
    S.ok[S.wi] = true; S.lastOk = { t: listener.now(), midi: n.midi }; S.wrongSince = false;
    S.wi++;
    if (S.phase === 'find' && S.wi < S.targets.length) setLine(here().key, { foundUpTo: S.wi });   // B8: kept if he stops
    if (S.wi >= S.targets.length) { say(trusted ? 'Counted ✓' : verdictWords(j || { verdict: 'right' }), 'good'); draw(); phaseDone(); return; }
    // B7: the verdict names the note it was about and says which note is asked now; then a plain prompt
    const oct = j && j.octave ? ' (other octave)' : '';
    say(`✓ ${trusted ? 'Counted' : n.ar}${oct} · now note ${S.wi + 1}`, 'good');
    if (!trusted) $('#beSay').innerHTML = `<span>✓ <bdi class="ar">${esc(n.ar)}</bdi>${oct} · now note ${S.wi + 1}</span>`;   /* the name isolated (bidi) */
    const wi = S.wi; later(() => { if (S.wi === wi && $('#beSay').classList.contains('good')) say(`Note ${wi + 1}`); }, 900);
    stepNote();
  }
  function phaseDone() {
    clearInterval(S.tick); S.tick = 0; $('#beClock').hidden = true;
    const h = here(), lp = lineProg(h.key);
    setActions([{ label: '■ Stop', primary: true, cls: 'stop', fn: () => stop(), id: 'mainBtn' }]);
    if (S.phase === 'find') {
      setLine(h.key, { found: true, foundOn: today(), foundUpTo: 0 });
      say('✓ All found. Now blind.', 'good');
      later(() => begin('blind', (lp.blind || 0) + 1), 1800); return;
    }
    if (S.phase === 'blind') {
      const n = (lp.blind || 0) + 1; setLine(h.key, { blind: n });
      const clean = !S.roundMisses && !S.roundPeeks;
      if (n < BLIND_ROUNDS) { say(`${clean ? '✓ Clean' : '✓ Done'} · again blind`, 'good'); later(() => begin('blind', n + 1), 1800); return; }
      if (h.bridge.length) { say('✓ Three times. Now the bridge.', 'good'); later(() => begin('bridge'), 1800); return; }
      learned(h); return;
    }
    if (S.phase === 'bridge') { setLine(h.key, { bridged: true }); learned(h); return; }
    if (S.phase === 'review') {
      const ok = reviewPassed({ misses: S.misses, peeks: S.peeks + S.reveals }), it = reviewed(reviews()[h.key], ok, today());
      setReview(h.key, it); finish({ kind: 'review', ok, item: it }); return;
    }
    finish({ kind: 'again', clean: !S.misses && !S.peeks });
  }
  function learned(h) {
    const old = reviews()[h.key];
    const it = old && !old.done ? old : learnedItem({ song: h.song.id, version: h.version.id, pass: h.pass.id, line: h.lineNo, title: h.song.title }, today());
    setReview(h.key, it);
    try { onLearned(h.lineNo); } catch (_) {}
    finish({ kind: 'learned', item: it });
  }
  // the end of a session: a calm card in the panel, the mic closed
  function finish(r) {
    const h = here();
    S.result = r; stop(true);
    try { onTab(); } catch (_) {}   // the tab's tick (app.js draws its own tabs, B16)
    lesson().classList.remove('practising', 'be-on');
    $('#beClock').hidden = true; neck(null); hintLine('');
    S.targets = h.groups; S.wi = h.groups.length; S.ok = S.targets.map(() => true); draw();   // the whole line, named
    const slips = `${S.misses ? plural(S.misses, 'slip') : 'no slips'}${S.peeks ? ` · ${plural(S.peeks, 'peek')}` : ''}${S.hints ? ` · ${plural(S.hints, 'hint')}` : ''}${S.reveals ? ` · ${S.reveals} shown` : ''}`;
    let head, sub, mark = '✓', cls = 'good';
    if (r.kind === 'learned') { head = `${lineLabel(h.lineNo)} learned by ear`; sub = `Review ${whenWords(REVIEW_DAYS[0])} · ${slips}`; }
    else if (r.kind === 'review') {
      head = r.ok ? 'Review passed' : 'Not yet: again soon';
      sub = r.item.done ? 'Two weeks of reviews: yours for good.' : `Next review ${whenWords(daysBetween(today(), r.item.due))} · ${slips}`;
      if (!r.ok) { mark = '↻'; cls = 'warn'; }
    } else { head = r.clean ? 'Clean, from memory' : 'Played from memory'; sub = slips; }
    const card = $('#beCard'); card.hidden = false; card.className = 'be-card ' + cls;
    card.innerHTML = `<span class="be-mark" aria-hidden="true">${mark}</span><div><b class="be-head">${esc(head)}</b><span class="be-sub">${esc(sub)}</span></div>`;
    say(''); stage(r.kind === 'review' ? 'Review · done' : 'By ear · done');
    $('#beGame').hidden = true;
    const due = dueList(reviews(), today()).filter((x) => x.key !== h.key);
    const nextLine = h.num && h.num < h.lineCount ? h.num + 1 : null;
    const out = [];
    // B10: a review that did not pass asks to find the line again (found, blind and bridge start over), not the next line
    if (r.kind === 'review' && !r.ok) out.push({ label: 'Find it again ›', primary: true, fn: () => { setLine(h.key, { found: false, blind: 0, bridged: false, foundUpTo: 0 }); S.result = null; render(); }, id: 'mainBtn' });
    else if (r.kind === 'review' && due.length) out.push({ label: `Next review ›`, primary: true, fn: () => openReview(due[0]), id: 'mainBtn' });
    else if (nextLine) out.push({ label: `Line ${nextLine} by ear ›`, primary: true, fn: () => go(`#/lesson/${nextLine}/ear`, true), id: 'mainBtn' });
    else out.push({ label: 'Again ›', primary: true, fn: () => { S.result = null; render(); }, id: 'mainBtn' });
    out.push({ label: 'Maqam game', fn: openGame, id: 'beGameBtn', cls: 'be-one' });
    acts(out);
    try { onFinish(r); } catch (_) {}   // Today's lesson: its own Continue lesson (app.js guideResult)
  }
  let openLine = () => {};
  function openReview(item) { stop(true); S.view = 'line'; openLine(item); }

  // ---- the maqam echo game: 3-5 notes in the song's maqam; he plays them back
  // B2: in the song's own key: "Nahawand on Sol" plays Nahawand from صول, not from دو. A maqamat version on that tonic when
  // there is one (bayati-sol), else the family's scale moved to the tonic (js/by-ear-core.js transposeScale)
  function gameScale() {
    const { song, version, pass } = ctx();
    const m = song.id === 'maqamat' ? version.id.split('-')[0] : maqamOf(song), tonic = song.id === 'maqamat' ? null : tonicOf(song.maqam);
    const maq = SONGS.find((s) => s.id === 'maqamat');
    const vOn = m && maq && tonic && maq.versions.find((x) => x.id === `${m}-${tonic.toLowerCase()}`);
    const v = song.id === 'maqamat' ? version : vOn || (m && maq && maq.versions.find((x) => x.id === m));
    const keys = scaleKeys(v);
    const moved = !vOn && !!tonic && keys.length && NOTES[keys[0]] && !NOTES[keys[0]].name.startsWith(tonic);
    const notes = (moved ? transposeScale(keys, NOTES, tonic) : keys.map((k) => ({ ...NOTES[k], key: k }))).filter((n) => n.midi != null);
    if (notes.length >= 5) {
      const home = notes[0].ar.replace(/[\u2066-\u2069]/g, '');
      return { ...gameNames(song, MAQAM_NAME[m] || v.name.split(' ')[0], home), m: vOn ? vOn.id : moved ? `${m}-${tonic.toLowerCase()}` : m, ar: `${MAQAM_AR[m] || ''} ${home}`.trim(), notes };
    }
    // no known maqam (an upload): the song's own notes, low to high
    const seen = new Map(); for (const n of pass.notes) if (!n.grace && !seen.has(n.key)) seen.set(n.key, n);
    const own = [...seen.values()].sort((a, b) => a.midi - b.midi).slice(0, 8);
    return { m: null, name: 'the song’s notes', ar: '', notes: own };
  }
  function newGame() {
    S.gameKey = here().key;
    const sc = gameScale(), best = store.get('byear.game', {})[sc.m || 'song'] || GAME_MIN;
    S.game = { state: 'idle', scale: sc, len: Math.max(GAME_MIN, Math.min(best, 5)), streak: 0, phrase: [], j: 0, tries: [], misses: 0, done: 0, rand: Math.random };
  }
  function openGame() { stop(true); S.view = 'game'; newGame(); render(); }
  function renderGame() {
    if (!S.game) newGame();   // B16: no openGame -> render -> renderGame re-entry
    const G = S.game;
    $('#beCard').hidden = true; $('#beClock').hidden = true; neck(null);
    $('#beGame').hidden = false; $('#beGame').textContent = '‹ Back to the line';
    stage(`Call and response · ${G.scale.name}`);   // U2 (fix round): one name for the phrase games   // B2: the tonic named (Nahawand on صول)
    gameDraw();
    if (G.state === 'idle') {
      say(G.done ? `${G.done} ${G.done === 1 ? 'phrase' : 'phrases'} played back` : `It plays ${G.len} notes. Play them back.`);
      hintLine(`${G.len} notes now · 2 clean in a row adds one`);
      setActions([{ label: '🎤 Start the game', primary: true, fn: startGame, id: 'mainBtn' }]);
    }
  }
  function gameDraw() {
    const G = S.game; if (!G) return;
    const list = G.phrase.length ? G.phrase.map((k) => G.scale.notes[k]) : Array.from({ length: G.len }, () => ({ ar: '', midi: 0 }));
    chips(list, (i) => ({ cls: i < G.j ? 'ok' : i === G.j && G.state === 'respond' ? 'now' : '', name: G.phrase.length && (i < G.j || (G.tries[i] || 0) >= 3 || G.state === 'shown') }));
    $('#beShape').innerHTML = '';
  }
  async function startGame() {
    if (!(await openMic())) return;
    S.view = 'game'; newPhrase();
  }
  function newPhrase() {
    const G = S.game; if (!G) return;
    G.phrase = makePhrase(G.scale.notes.length, G.len, G.rand); G.j = 0; G.tries = []; G.misses = 0;
    callPhrase();
  }
  function callPhrase() {
    const G = S.game; if (!G || !S.active) return;
    G.state = 'call'; G.j = 0; gameDraw(); say('Listen…'); hintLine(`${G.len} notes · ${G.streak} clean in a row`);
    setActions([{ label: '■ Stop', primary: true, cls: 'stop', fn: () => stop(), id: 'mainBtn' }, { label: '▶ Again', fn: callPhrase, id: 'beAgain', cls: 'be-one' }]);
    const end = sound(asNotes(G.phrase.map((k) => G.scale.notes[k]), 0.62));
    S.quietUntil = end + 0.35;
    const g = S.gen;
    later(() => { if (g !== S.gen || G.state !== 'call') return; G.state = 'respond'; gameDraw(); say('Your turn'); }, Math.max(0, (end - audioCtx().currentTime) * 1000) + 350);
  }
  function gamePick(n, weak) {
    const G = S.game; if (!G || G.state !== 'respond') return;
    const want = G.scale.notes[G.phrase[G.j]]; if (!want) return;
    const j = judgePitch(n.midi, want.midi);
    if (j.verdict === 'right') {
      G.j++; S.lastOk = { t: n.t, midi: want.midi }; say(j.octave ? '✓ (other octave)' : '✓', 'good'); gameDraw();
      if (G.j >= G.phrase.length) gameDone();
      return;
    }
    const prev = G.j > 0 ? G.scale.notes[G.phrase[G.j - 1]] : null;
    if (prev && judgePitch(n.midi, prev.midi).verdict === 'right') return;   // the last note again (ringing or a check)
    if (weak) return;
    G.tries[G.j] = (G.tries[G.j] || 0) + 1; G.misses++;
    say(verdictWords(j), j.close ? 'warn' : 'bad'); gameDraw();
  }
  function gameDone() {
    const G = S.game, clean = G.misses === 0;
    G.done++; G.state = 'done';
    const lv = nextLevel({ len: G.len, streak: G.streak }, clean, G.misses), up = lv.len > G.len;
    G.len = lv.len; G.streak = lv.streak;
    const all = store.get('byear.game', {}), k = G.scale.m || 'song'; if (G.len > (all[k] || 0)) { all[k] = G.len; store.set('byear.game', all); }
    say(up ? `✓ Got it · now ${G.len} notes` : clean ? '✓ Got it' : `✓ Done · ${plural(G.misses, 'slip')}`, 'good');
    hintLine(`${G.len} notes · ${G.streak} clean in a row`);   // B14: the line under it says the new level at once
    later(newPhrase, 1800);
  }

  // ---- Today's card: the lines learned by ear that are due
  function due() { return dueList(reviews(), today()); }

  return {
    render, stop: (silent = true) => stop(silent), due, openReview,
    setOpenLine(fn) { openLine = fn; },
    learned: (key) => { const it = reviews()[key]; return !!it; },
    drop: (key) => { const all = reviews(); if (all[key]) { delete all[key]; store.set('byear.review', all); } },   // B16: a review whose song or version is gone
    learnedHere: () => { const h = here(); return !!reviews()[h.key]; },
    key: () => here().key,   // tests (tools/lab/ui-tests/byear-fixes-probe.cjs)
    leave() { stop(true); S.view = 'line'; const p = panel(); if (p) p.hidden = true; const L = lesson(); if (L) L.classList.remove('be-game'); },
    get state() { return S; },
  };
}
