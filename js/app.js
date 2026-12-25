import { createContrast } from './two-notes.js';
import { word, plainPage } from './words.js';   // PLAIN_WORDS
import { OUD_EAR, EAR_AUTO, OudEar } from './oud-ear.js';
import { forPractice } from './quiet-repeats.js';
import { createInstrumentStudy } from './instrument.js';
import { hintNotes } from './by-ear-core.js';
import { createPhraseStudy } from './phrase-study.js';
import { initStudy, woodPlate, doubleCourse, astraOn, ASTRA } from './study.js';
import { songSearch, songTerms } from './song-search.js';
import { STRINGS, STRING5_OPTIONS, STRING6_OPTIONS, TUNING_PRESETS_6, validS6Index, nameOf, NOTES, placeLow, isoWord, maqamLabel, SHOW, homePcOf, isHomePc, openMidi, maqamSaid, familySaid, maybeMaqam, sfOn, setSf, sfHTML, sfText } from './notes.js';
import { SONGS, EXAMPLE_SONG, WANTED, buildPass, linesOf, groupsOf, xLabel, touchLabel, clearBuilt, useSong, addSong, removeSong, LINE_SPLIT, linesLike, PHRASE_LINES, phraseMove, readMove, TICKS_FOLLOW, carryTicks, carryEar } from './library.js';
import { mySongs, createUpload, shortNames, exportUploads, renameMine, decideMoment, moveChoices, moveMine, heardNames } from './my-songs.js';
import { setRisha, loadPlucks, plucksReady, playPlucks, stopPlucks, ornamentNotes } from './plucks.js';
const PLUCKS_ON = true;    // his plucks in Listen (owner, 2026-11-29: yes, put them live); docs/memory/songs-and-audio/upload-in-app.md
import { Listener, audioCtx, playNote, stopAll, click, hzToMidi, refHz, setRefHz, micWhy } from './audio.js';
import { DOZAN, REF_MIN, REF_MAX, REF_NEAR, shiftOf, recordingShift, recordingFits, tuningHeard, stringLow, saysOtherwise, appOudSays } from './ref-tuning.js';
import { analyzeTake, setScale, nearestInScale, pitchMatch, passFits, againFits, AGAIN_SURE, ownLow, isQuarter, gradeOf, topFault, ornPitch, ornWindow } from './analyze.js';
import { takes, Recorder, shareTake, shareAllTakes, zipBlob } from './takes.js';
import { mediaStore, durationOf, matchVersion } from './media.js';
import { awake } from './awake.js';
import { createPace, PATTERNS as PACE_PATTERNS } from './pace.js';
import { rhythmSaid } from './rhythm.js';
import { RISHA_LADDER } from './risha-ladder.js';   // COUNT TO EIGHT (#/eight)
import { mountRishaLadder } from './risha-ladder-view.js';
import { createPath, STAGES } from './path.js';
import { createOudRecorder } from './record-oud.js';
import { HOWTO, HOWTO_FOR } from './howto.js';
import { startIcons } from './icons.js';
import { tightSigns } from './note-signs.js';
import { createCoach } from './coach.js';
import { EAR_STUDY } from './ear-exercises.js';
import { LESSON_VIEW, createLessonView } from './lesson-view.js';
import { joinedAfter, notesForSection, planLesson, practiceSpeeds, slowRunOk, nextSlowRun, slowPassed, timeClean, timePassed, timeStars, PASS, PASS_TEXT, SAME_FAULT_N, faultRun, CLEAN_TRUE, noteToWatch, ROUND_SAYS, settledRight, PASS_SEEN, passWords, softOnBeat, roundLine, heardPlay, openSpeed, lineEdgeOn, lineEdge } from './lesson-plan.js';
import { registerOffline, activateUpdate } from './offline.js';
import { loadNoteCues, noteCue } from './note-cues.js';
import { dropRemoved, openEditor, openNoteChange, noteChangeOn, editedRaw, editedPass, readKeepsOn } from './note-edit.js';
import { planWithMode, maqamOf, maqamOfDay, dayNumber, MAQAM_ORDER, MAQAM_NAME, MAQAM_AR } from './learn-mode.js';
import { weekStats, renderProgress } from './today-progress.js';
import { createComparison } from './song-compare.js';
import { updateWaits, safeOn } from './safe.js';
import { keepData, saveTake, OLD_UPLOADS_SAFE, removeOldUploads } from './keep-data.js';
import { note as noteErr, startErrlog, errSummary, errText } from './errlog.js';   // ERRLOG (review T3): the phone's last 30 problems
import { MOTION, LAND, glidePlan, nextAfter, runUp, evenClock, createDot } from './glide.js';
import { createByEar } from './by-ear.js';   // BY_EAR: the lesson's fourth step, Today's review card, the maqam echo game   // KEEP_DATA: storage kept; saveTake says when a take could not be saved
plainPage(document);   // PLAIN_WORDS: before the first screen is drawn

// Screens: home (songs) → song (its lines, a path) → lesson (one line: Listen → Slowly → In time).
// Settings (version, main notes, real recording) sit behind the gear; the tuner and saved takes on home.
// Rule for this file: every screen has ONE obvious next action.

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
// SAFE_NAMES (2026-12-11, the code review: an upload named <img onerror=...> ran script): text that is not ours (song titles,
// take labels) goes through escH before any innerHTML
const escH = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const store = {
  get(k, d) { try { const v = localStorage.getItem('oudcoach.' + k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } },
  // STORE_SAY (review T3): a full or private-mode localStorage used to drop his progress silently. Now the failure is
  // noted (js/errlog.js), set() returns false, and the first one in a session says so once.
  set(k, v) {
    try { localStorage.setItem('oudcoach.' + k, JSON.stringify(v)); return true; }
    catch (e) {
      noteErr(e, 'store.set ' + k);
      if (!store.warned) { store.warned = true; toast('This phone did not save your progress', 6000); }
      return false;
    }
  },
};
// DEBUG_CAP (review T13): the test hooks' lists keep the last 500 (250 dropped at a time), so an hour of practice does not
// grow them without end; the lab tests read only recent entries
class Last500 extends Array { push(...x) { super.push(...x); if (this.length > 500) this.splice(0, 250); return this.length; } }
const debug = (window.__coach = { notes: new Last500(), results: new Last500() });
tightSigns();   // SIGN_TIGHT: ♭ ♯ ♮ beside Arabic note names without the fallback font's wide gap
setRefHz(store.get('refHz', 440));   // REF_PITCH (js/audio.js): his oud's A, before anything listens or plays
let setTunerRefNow = () => {};
function setRef(hz) {
  store.set('refHz', +hz); setRefHz(+hz); setTunerRefNow(refHz());
  const r = document.querySelector('#setRef'), v = String(refHz());
  if (r) { if (![...r.options].some((o) => o.value === v)) r.append(new Option(`A = ${v} Hz`, v)); r.value = v; }
  syncRefStep(); showRef();
}
function syncRefStep() { document.querySelectorAll('button[data-ref-step]').forEach((b) => { b.disabled = +b.dataset.refStep < 0 ? refHz() <= REF_MIN : refHz() >= REF_MAX; }); }   // DOZAN.STEP
// DOZAN.SHOW: the lesson's bar says in which tuning the app listens, in every step and while he plays
function showRef() {
  if (!DOZAN.SHOW) return;
  const bar = document.querySelector('#lsTitle'); if (!bar) return;
  let t = bar.querySelector('.ls-ref'); if (refHz() === 440) { if (t) t.remove(); return; }   // the usual tuning needs no word (order 259: not crowded)
  if (!t) { t = document.createElement('small'); t.className = 'ls-ref'; bar.append(t); }
  t.innerHTML = `<span aria-hidden="true">A = ${refHz()}</span><span class="sr-only">, listening at A ${refHz()} hertz</span>`;
}
function toast(msg, ms = 3500) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toast.h); toast.h = setTimeout(() => (t.hidden = true), ms);
}
const where = (n) => (n.unsureOf ? `${n.unsureOf} unsure · ` : n.unsure ? 'Unsure · ' : '') + (n.under ? `Lower than string ${n.string}` : n.high ? `String ${n.string} · high up the neck` : n.finger ? `String ${n.string} · finger ${n.finger}` : `String ${n.string} · open`);   // high: past finger 4 (2026-12-10)
const sf = (n) => `S${n.string}·${n.under ? 'low' : n.high ? 'high' : n.finger ? 'F' + n.finger : 'open'}${n.unsure ? ' ?' : ''}`;   // short string/finger label on a chip
// SF_ALL (js/notes.js): the place of the note in play, big: "S2 · F1" (the words when it is off). whereSay: the same inside a sentence
const unsureSay = (n) => (n.unsureOf ? `${n.unsureOf} unsure · ` : n.unsure ? 'Unsure · ' : '');
const whereSay = (n) => (sfOn() ? unsureSay(n) + sfText(n) : where(n));
let sfLong = false;   // SF_WORDS
const whereHTML = (n, extra = '') => (sfOn() && !(sfLong && n.string) ? `${unsureSay(n) ? `<span class="sf-more">${unsureSay(n)}</span>` : ''}${sfHTML(n, 'sf-big')}${extra ? `<span class="sf-more">${extra}</span>` : ''}` : where(n) + extra);
setSf(store.get('sfAll', true)); document.documentElement.classList.toggle('hint-room', SHOW.HINT_ROOM); document.documentElement.classList.toggle('mark-dark', SHOW.MARK_DARK); document.documentElement.classList.toggle('side-neck', SHOW.SIDE_NECK); document.documentElement.classList.toggle('side-guided', SHOW.SIDE_GUIDED); document.documentElement.classList.toggle('refine', SHOW.REFINE);
const arSpan = (s) => s.replace(/([؀-ۿ]+)/g, '<bdi class="ar">$1</bdi>');
const pct = (v) => `${Math.round(v * 100)}%`;

// Each song opens on the version that sounds best (the owner liked Player 4 for Hob Eih).
const BEST = { 'hob-eih': 'main', 'ahib-al-lail': 'solo', 'hob-min-tihib': 'player-1' };
const STEP_HINT = {
  listen: 'Listen, or tap a note to hear it alone.',
  slow: 'Play the highlighted note when ready.',
  time: 'Play each note as it reaches the line.',   // NO_COLOUR_WORDS (critique item 5): the line is pearl; copy never names a colour
  ear: 'Find the hidden notes by ear.'   // BY_EAR
};
const STEPS = ['listen', 'slow', 'time', 'ear'];   // BY_EAR (js/by-ear.js): the fourth step
const NEVER_STUCK = true, STUCK_S = 7, STUCK_HEAR = true;   // Slowly: 'I played it' after 7 s with nothing right heard (see stepWait)
// WRONG_STRING (2026-12-06, the owner: "the live doesn't listen to you very well"): in his worst take 46 of 76 'wrong'
// notes were the asked note's place played on the next string (سي♮ asked on string 2, played on string 3: فا). The app
// heard right but said only "Heard فا", which reads as not hearing him; Slowly now names the string (scoring unchanged).
const WRONG_STRING = true;
const OPEN_STRING = Object.fromEntries(STRINGS.filter((x) => x.n <= 4).map((x) => [x.n, x.midi]));   // the four top strings, the same on every oud
const ONE_WRONG = true;     // Slowly: one red ✗ per note, then calm hints; a missed note counts once (see waitNote)
const ACCIDENTAL = true;   // Slowly: the neighbouring plain note played for a half-flat one is named (see waitBad)
const CLOSE_GENTLE = true;   // Slowly: a near miss is an amber 'a little higher / lower' with an arrow (see waitNote)
function wrongString(midi, n) {
  if (!WRONG_STRING || n.tooLow || !OPEN_STRING[n.string]) return 0;
  const place = n.midi - OPEN_STRING[n.string];
  for (const s of [n.string - 1, n.string + 1]) if (OPEN_STRING[s] && Math.abs(midi - OPEN_STRING[s] - place) < 0.8) return s;
  // WRONG_STRING_LOW (same day): a pitch more than half a step under the asked string's open note cannot be played on
  // that string: name the highest string that can play it (his worst take: 68 of 76 'wrong', against 46 by place alone)
  if (midi < OPEN_STRING[n.string] - 0.5) for (let s = n.string + 1; OPEN_STRING[s]; s++) if (OPEN_STRING[s] <= midi + 0.5) return s;
  return 0;
}
const TIME_SPEEDS = practiceSpeeds;
const fasterThan = (s) => TIME_SPEEDS.find((x) => x > s + 1e-6) || 1;
const slowerThan = (s) => [...TIME_SPEEDS].reverse().find((x) => x < s - 1e-6) || TIME_SPEEDS[0];

// ------------------------------------------------------------------ selection
let song, version, pass, lineNo = 1, step = 'listen';
let mainOnly = store.get('mainOnly2', true);
const selectableVersions = s => s.versions.filter(v => !s.hiddenVersions?.includes(v.id));
function pickVersion(s) {
  const id = store.get('ver.' + s.id), choices = selectableVersions(s);
  return choices.find(v => v.id === id) || choices.find(v => v.id === BEST[s.id]) || choices[0];
}
function setSong(s) { song = s; store.set('song', s.id); if (!s.exercise) store.set('homeSong', s.id); version = pickVersion(s); setPass(); }   // U6: the last SONG opened (not an exercise), for Today's row
function setVersion(v) { version = v; store.set('ver.' + song.id, v.id); setPass(); }
// Uploaded songs (owner, 2026-12-02, F2: "you can't get to play the decoration ... not in play slowly or in the timed"):
// in a song made from a recording, 'g' means only that the analyzer was not sure, not that the note is a decoration.
// With "Main notes only" off, every written note is practiced (Slowly asks it, In time judges it), except notes under
// فا قرار (midi 41), which the listener cannot hear. Built-in songs and the switch on are unchanged.
const allNotes = new WeakMap();
const practiseAll = (s) => Boolean(s && s.mine && !mainOnly);
const leftOut = (raw) => forPractice(raw).notes.filter((n) => n[3] === 'g' && NOTES[n[1]] && NOTES[n[1]].midi >= 41).length;
function practisePass(s, raw) {
  if (!practiseAll(s)) return buildPass(mainOnly && s.mine ? forPractice(raw) : raw, mainOnly);
  if (!allNotes.has(raw)) allNotes.set(raw, { ...raw, notes: raw.notes.map((n) => (n[3] === 'g' && NOTES[n[1]] && NOTES[n[1]].midi >= 41 ? (SHOW.UNSURE_SEEN ? [n[0], n[1], n[2], 'u'] : n.slice(0, 3)) : n)) });
  return buildPass(allNotes.get(raw), false);
}
function setPass(id = store.get('pass.' + song.id)) {
  const raw = version.passes.find((p) => p.id === id) || version.passes[0];
  pass = dropRemoved(song.id, version.id, raw.id, practisePass(song, raw)); store.set('pass.' + song.id, pass.id);   // his own edits, lines kept (NOTE_FIX)
  setScale(pass.notes);
}
const OLD_UPLOADS_GONE = true;
// one-time: phones that had Player 4 chosen move to the new Main version of حب إيه (2026-11-25)
if (!store.get('mig.main')) { if (store.get('ver.hob-eih') === 'player-4') { try { localStorage.removeItem('oudcoach.ver.hob-eih'); } catch (_) {} } store.set('mig.main', 1); }
// My songs (made on this phone from a recording, js/my-songs.js) are listed before the first screen
// OLD_UPLOADS_GONE (2026-12-11, the owner: "remove the old songs, they were created with the old app and they're not good
// anymore ... right now"): once, every upload made before this build goes, with its recording
if (OLD_UPLOADS_GONE && !store.get('oldUploadsGone')) {
  let n = 0;
  if (OLD_UPLOADS_SAFE.ON) n = await removeOldUploads(store, mySongs, mediaStore);   // OLD_UPLOADS_SAFE: js/keep-data.js
  else {
    const recs = await mySongs.all();
    for (const r of recs) { if (!r || !r.id) continue; await mySongs.remove(r.id); try { await mediaStore.remove(`${r.id}:upload`); } catch (_) {} n++; }
    store.set('oldUploadsGone', { n, at: Date.now() });
  }
  if (n) setTimeout(() => toast(`${n} old song${n === 1 ? ' was' : 's were'} removed. Make ${n === 1 ? 'it' : 'them'} again from the recording.`, 6000), 1500);
}
const lateSongs = async (recs) => { for (const r of await shortNames(recs)) { try { addSong(r.song); } catch (e) { noteErr(e, 'addSong upload ' + (r && r.id)); } } if (curScreen === 'songsView') renderSongs(); else if (curScreen === 'home') renderHome(); };   // LATE_SONGS (js/safe.js)
for (const r of await shortNames(await mySongs.all((recs) => setTimeout(() => lateSongs(recs).catch((e) => noteErr(e, 'late songs')), 0)))) { try { addSong(r.song); } catch (e) { noteErr(e, 'addSong upload ' + (r && r.id)); } }   // review T3: a saved upload that fails to load leaves a trace
if (store.get('introSeen')) keepData();   // KEEP_DATA: a returning player's songs, takes and progress are kept (no prompt in Safari or Chrome)
{ const t = store.get('testSong'); if (t && t.versions) addSong(t); }   // tests only: tools/run_test.js MYSONG=<song.json>
{ // SONG_SET: a remembered song that is no longer in the list stays remembered (the way back finds it) until another song is opened
  const was = store.get('song'), home = store.get('homeSong'), s = SONGS.find((x) => x.id === was);
  setSong(s || SONGS[0]);
  if (was && !s) { store.set('song', was); if (home) store.set('homeSong', home); }
}
const lineCount = () => linesOf(pass.notes).length;
const sectionNotes = () => notesForSection(pass.notes, lineNo);
// every pick of the version (extras and repeats too), for playback that sounds like the real player
function fullPassNotes() {
  const raw = version.passes.find(p => p.id === pass.id);
  const shown = practisePass(song, raw);   // SAME_LINES, LAST_NOTE: Listen plays the lines the lesson shows, and keeps the same note of an emptied one
  return dropRemoved(song.id, version.id, raw.id, linesLike(buildPass(raw), shown, raw), shown).notes;   // NOTE_FIX: a removed note is not played either
}
const soundNotes = () => notesForSection(fullPassNotes(), lineNo);
const lineLabel = (l = lineNo) => (joinedAfter(l) ? 'Join lines ' + joinedAfter(l) + '–' + (joinedAfter(l) + 1) : l === 'all' ? (/^whole /i.test(song.part) ? song.part : `Whole ${song.part.toLowerCase()}`) : `Line ${l}`);   // an upload's part is "Whole recording" already (.147)

// A heard pitch, named the way this song names it (so a right سي never shows as "سي♭").
function heardName(m) {
  const s = nearestInScale(m);
  if (s != null && Math.abs(m - s) < 0.35) {
    const n = pass.notes.find((x) => Math.abs((((x.midi - s) % 12) + 12) % 12) < 0.01);
    if (n) return `<bdi class="ar">${n.ar}</bdi>`;
  }
  return `<bdi class="ar">${nameOf(m).ar}</bdi>`;
}

// ------------------------------------------------------------------ progress (per song / part / line)
// time: {score, notes, timing, speed, pass}. A line is learned when a take was clean
// (notes ≥ 80% and on time ≥ 70%) at any speed; stars show the speed: ★ <80%, ★★ <100%, ★★★ full.
const prog = {
  all: store.get('prog', {}),
  key(l, s = song, p = pass) { if (joinedAfter(l) && s === song && p === pass) return [s.id, version.id, p.id, l].join('/'); return `${s.id}/${p.id}/${l}`; },
  get(l, s, p) { return this.all[this.key(l, s, p)] || {}; },
  set(l, patch) { this.all[this.key(l)] = { ...this.get(l), ...patch }; store.set('prog', this.all); },
  done(l, s, p) { const t = this.get(l, s, p).time; return !!(t && (t.pass ?? t.score >= 70)); },
  stars(l, s, p) { const t = this.get(l, s, p).time; return this.done(l, s, p) ? starsFor(t.speed) : 0; },
};
// LINE_SPLIT (js/library.js) renumbers the lines of a song whose lines were long: the progress saved under the old line
// numbers moves ONCE to the new ones (a line learned before = each of its pieces learned), read for the version each song
// is set to; every other key (the whole part, joins) stays as it was
if (LINE_SPLIT && !store.get('mig.lineSplit')) {
  const old = prog.all, out = { ...old };
  for (const s of SONGS) {
    const vid = store.get('ver.' + s.id) || BEST[s.id], v = (s.versions || []).find((x) => x.id === vid) || (s.versions || [])[0];
    for (const p0 of (v && v.passes) || []) {
      let map = null; try { map = buildPass(p0).lineMap; } catch (_) {}
      if (!map || Object.entries(map).every(([o, n]) => n.length === 1 && n[0] === +o)) continue;
      const pre = `${s.id}/${p0.id}/`;
      for (const k of Object.keys(old)) if (k.startsWith(pre) && /^\d+$/.test(k.slice(pre.length))) delete out[k];
      for (const [o, news] of Object.entries(map)) { const rec = old[pre + o]; if (rec) for (const nl of news) out[pre + nl] = rec; }
    }
  }
  prog.all = out; store.set('prog', out); store.set('mig.lineSplit', 1);
}
// PHRASE_LINES (js/library.js): the six songs of 24 December got other lines, so what was practised moves with the notes, once, and back
// when the switch is turned off. A new line stays finished only when every note of it stood in a finished line; a line practised in part is
// begun. Everything kept by line number moves: the ticks, By ear and its reviews, the last In time takes, From memory. "lines.kept" is the
// copy from before the move, for the way back.
// moves: [[song, version id, what phraseMove or readMove says]]; copy: keep and use the copy for the way back
function moveByLine(moves, copy = false) {
  const ids = new Set(moves.map(([s]) => s.id)), ours = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => ids.has(k.split('/')[0])));
  const mems = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('oudcoach.mem.') && ids.has(k.slice(13).split('|')[0])) mems[k.slice(13).split('|').join('/')] = store.get(k.slice(9), 0); } } catch (_) {}
  const now = { prog: prog.all, 'byear.lines': store.get('byear.lines', {}), 'byear.review': store.get('byear.review', {}), lessonEvidence: store.get('lessonEvidence', {}), mem: mems };
  const last = copy ? store.get('lines.kept', null) : null, next = {}, kept = {};
  for (const [name, all] of Object.entries(now)) {
    let out = all; const k = last && last[name];
    for (const [s, vid, m] of moves) try { if (name !== 'prog') out = carryEar(out, s, vid, m, k); else if (vid === pickVersion(s).id) out = carryTicks(out, s, m, k); } catch (e) { noteErr(e, 'lines.phrase ' + name + ' ' + s.id); }
    next[name] = out; kept[name] = { was: ours(all), gave: ours(out) };
  }
  if (copy && !store.set('lines.kept', kept)) try { localStorage.removeItem('oudcoach.lines.kept'); } catch (_) {}   // a full phone: the move matters more than the copy, and an older copy would be wrong
  {
    prog.all = next.prog;
    for (const name of Object.keys(now)) if (name !== 'mem') { if (name === 'prog' || Object.keys(now[name]).length || Object.keys(next[name]).length) store.set(name, next[name]); }
    const memKeyOf = (k) => 'mem.' + k.split('/').join('|');
    for (const k of Object.keys(mems)) if (!(k in next.mem)) try { localStorage.removeItem('oudcoach.' + memKeyOf(k)); } catch (_) {}
    for (const [k, v] of Object.entries(next.mem)) store.set(memKeyOf(k), v);
    for (const k of ['memLine', 'memPrev']) {   // the line for tomorrow's "from memory": the new line with most of its notes
      const a = store.get(k, null), m = a && moves.find(([s, v]) => s.id === a.song && v === a.version), l = m && m[2].into[a.line];
      if (l && l !== a.line) store.set(k, { ...a, line: l });
    }
    const g = store.get('guidedLesson'); if (g && (g.items || []).some((it) => ids.has(it.song) && it.section && it.section !== 'all')) store.set('guidedLesson', null);   // today's plan is made again with the new lines
  }
}
if (store.get('lines.phrase', false) !== PHRASE_LINES.ON) {
  const moves = []; for (const s of SONGS) for (const v of s.versions || []) try { const m = phraseMove(s, v.id); if (m) moves.push([s, v.id, m]); } catch (e) { noteErr(e, 'lines.phrase ' + s.id); }
  moveByLine(moves, true); store.set('lines.phrase', PHRASE_LINES.ON);
}
const starsFor = (speed) => (speed >= 1 ? 3 : speed >= 0.8 ? 2 : 1);
// How many picks Slowly asks for in a group of repeated notes (فا ×4). A repeat that comes less than 0.15 s after the
// pick before it is not asked for: the mic hears two picks that close as one, and a learner playing slowly cannot be
// judged on them (found on حب من تحب: ري ×2 at 0.09 s stalled Slowly). Listen still plays every pick.
// A tremolo group (TREM_GROUP, js/library.js) passes on 3 strokes, or all of them when it has fewer (the owner, 2026-12-03).
const needPicks = (g) => (g.tremSpan && g.count > 1 ? Math.min(3, g.count) : 1 + (g.notes || []).slice(1).filter((x, i) => x.t - g.notes[i].t >= 0.15).length);
const starStr = (k) => '★'.repeat(k) + '☆'.repeat(3 - k);
function nextLine() { for (let k = 1; k <= lineCount(); k++) if (!prog.done(k)) return k; return 'all'; }
// U6 (fix round 2026-12-13): a song's lines and its next line without making it the open song (Today's "Line N ›" row
// stays on his song while he browses a scale or a drill)
function songLines(s) {
  if (s === song) { let d = 0; const n = lineCount(); for (let k = 1; k <= n; k++) if (prog.done(k)) d++; return { n, d, next: nextLine(), slow: (k) => !!prog.get(k).slow }; }
  const v = pickVersion(s), id = store.get('pass.' + s.id), raw = v.passes.find((x) => x.id === id) || v.passes[0];
  const p = dropRemoved(s.id, v.id, raw.id, practisePass(s, raw)), n = linesOf(p.notes).length;
  let d = 0, next = 'all'; for (let k = n; k >= 1; k--) if (prog.done(k, s, p)) d++; else next = k;
  return { n, d, next, slow: (k) => !!prog.get(k, s, p).slow };
}
function suggestStep(l) { const g = prog.get(l); return !g.heard ? 'listen' : !g.slow ? 'slow' : 'time'; }

// ------------------------------------------------------------------ navigation (hash routes, so iOS swipe-back works)
let fromApp = false, fromLearningPath = false;
// MENUS_NAV (2026-12-12, the menus critique F1, F10, F12; menus builder): every history entry the app makes carries the
// in-app screens under it (history.state.nav.stack, newest last, each {h: hash, s: song id}). With it:
// - Back pops one step: a screen that asks to "replace itself with X" when X is already the entry under it goes back to
//   that entry instead (the lesson's Back to #/song made a second #/song entry: two taps to leave the song page);
// - the three tabs (Today, Songs, Practice) never pile up history: a tab tap from a tab replaces it;
// - a step that replaces itself never replaces a tab's own entry (Start today's lesson replaced Today with the tuner);
// - a cold link (nothing in the app under it) goes Back to its parent screen (song -> Songs, a Practice tool -> Practice).
// Tune and Settings are tools: pushed screens with Back, opened from any screen (data-tool="tuner" / "settings").
const TAB_ROOTS = ['#/', '#/songs', '#/practice'];
const navHash = (h = location.hash) => (!h || h === '#' || h === '#/' ? '#/' : h);
const navOf = (st = history.state) => (st && st.nav && Array.isArray(st.nav.stack) ? st.nav : null);
function stampNav(nav) { try { history.replaceState({ ...(history.state || {}), nav }, ''); } catch (_) {} }
const navEntry = (h) => ({ h, s: song ? song.id : null });
const sameEntry = (e, h) => e && e.h === h && (!/^#\/(song|lesson\/)/.test(h) || !song || !e.s || e.s === song.id);
function go(hash, replace = false) {
  fromApp = true;
  if (hash === '#/daily') hash = '#/';   // .81 (home builder): the lesson plan page is part of Today now
  const cur = navHash(), to = navHash(hash), stack = (navOf() || { stack: [] }).stack;
  // .80 hotfix kept (first-week F1: steps 2 and 3 of Today's lesson share #/lesson/1/slow): stamp the song before route()
  if (cur === to) { if (TAB_ROOTS.includes(to)) tabToTop = true; stampLesson(); route(); return; }   // a tab tapped again: its top
  const flow = replace && to === '#/tuner' && !!tuneGuideItem();   // MENUS_FLOW: the tuner opened AS today's step 1 (not Tune the tool)
  if (TAB_ROOTS.includes(cur) && TAB_ROOTS.includes(to)) replace = true;   // MENUS_NAV: tab to tab
  else if (replace && TAB_ROOTS.includes(cur) && curScreen && curScreen !== 'welcomeView') replace = false;   // keep the tab under a flow
  if (replace && sameEntry(stack.at(-1), to)) { history.back(); return; }   // MENUS_NAV (F1): that screen is right under this one
  const under = replace ? stack : [...stack, navEntry(cur)].slice(-40);
  if (replace) location.replace(location.pathname + location.search + hash);
  else location.hash = hash;
  stampNav(flow ? { stack: under, flow } : { stack: under });
  stampLesson();
}
// back to the nearest entry `hash` under this one (several steps at once), else replace this screen with it
function backTo(hash) {
  const to = navHash(hash), stack = (navOf() || { stack: [] }).stack;
  for (let i = stack.length - 1; i >= 0; i--) if (sameEntry(stack[i], to)) { fromApp = true; history.go(i - stack.length); return; }
  go(hash, true);
}
// MENUS_NAV (F12): where Back goes from a screen opened straight from a link
const tabHash = () => { const t = store.get('tab', 'home'); return t === 'songs' || t === 'practice' ? '#/' + t : '#/'; };
function parentOf(name) {
  if (name === 'songView') return song && song.exercise && !song.homeSong ? '#/practice' : '#/songs';
  if (name === 'lesson') return '#/song';
  if (name === 'uploadView') return '#/songs';
  if (['echoView', 'taqsimView', 'tremoloView', 'writeView', 'toneView', 'paceView', 'quizView', 'eightView'].includes(name)) return '#/practice';
  if (name === 'recordOudView') return '#/settings';
  return name === 'pathView' || name === 'dailyView' ? '#/' : tabHash();   // settings, tuner: the tab he was on
}
function goBack() {
  if (flowStep()) { endFlow(); return; }   // MENUS_FLOW: in today's guided lesson the corner button is ✕
  if (!$('#lesson').hidden) {
    // U5 (fix round 2026-12-13): a lesson opened from a tab (Today's "Line 1 ›") goes Back to that tab, not to a song page
    // he never saw; only a cold link falls back to the song page
    const top = (navOf() || { stack: [] }).stack.at(-1);
    if (top && TAB_ROOTS.includes(top.h)) { fromApp = true; history.back(); return; }
    backTo(fromLearningPath ? '#/path' : '#/song'); return;
  }
  if ((navOf() || { stack: [] }).stack.length) { fromApp = true; history.back(); return; }
  const to = parentOf(curScreen);
  go(navHash() === to ? '#/' : to, true);
}
// MENUS_FLOW (menus critique F9): today's guided lesson is a flow, not a tab. Its tuner, lesson and quiz steps show
// "Step N of M · <step>" in the bar and ✕ instead of ‹; ✕ ends the lesson (its place is kept: Today says Continue) and
// goes back to the screen it was started from (Today), never leaving an extra entry behind.
function flowStep() {
  const s = guideSession(), it = s && s.items[s.index];
  if (!it) return null;
  // F2 (review 2026-12-13): the risha step too (the trainer opened by Today's lesson, with its "Continue lesson ›" bar), so its
  // corner is ✕ and ends the lesson, as on every other step (‹ dropped him into a finished step outside the flow)
  const on = (curScreen === 'lesson' && currentGuideItem()) || (curScreen === 'tunerView' && it.mode === 'tune' && inTuneFlow()) || (curScreen === 'quizView' && it.mode === 'quiz' && quiz.guided)
    || (curScreen === 'paceView' && it.mode === 'pace');
  return on ? { n: s.index + 1, of: s.items.length, it } : null;
}
function inTuneFlow() { const n = navOf(); return !!(n && n.flow); }
function endFlow() { clearTimeout(guideTimer); backTo('#/'); }
const BAR_TITLES = new Map();
function renderFlowHead() {
  for (const b of $$('[data-back][data-flow]')) { b.textContent = '‹'; b.setAttribute('aria-label', 'Back'); delete b.dataset.flow; }
  for (const [t, txt] of BAR_TITLES) t.textContent = txt;
  BAR_TITLES.clear();
  const f = flowStep(), scr = curScreen && document.getElementById(curScreen);
  if (!f || !scr) return;
  const b = scr.querySelector('[data-back]');
  if (b) { b.textContent = '✕'; b.setAttribute('aria-label', 'End today’s lesson'); b.dataset.flow = '1'; b.style.visibility = ''; }
  const t = curScreen !== 'lesson' && scr.querySelector('.bar-title');   // the lesson says its step under the bar already
  if (t) { BAR_TITLES.set(t, t.textContent); t.textContent = `Step ${f.n} of ${f.of} · ${f.it.mode === 'tune' ? 'Tune' : f.it.mode === 'quiz' ? 'Maqam' : f.it.title}`; }
}
// tools on every screen: data-tool="tuner" | "settings" | "quiz" | "song-options" (the round Tune button, ⚙, a quiz tile)
function openQuiz(m) { quiz.start(m && MAQAM_NAME[m] ? m : maqamOfDay({ song: goalSong(), learned: maqamLearned, day: dayNumber() }), false); }
document.addEventListener('click', (e) => {
  const t = e.target.closest && e.target.closest('[data-tool]'); if (!t) return;
  const k = t.dataset.tool;
  if (k === 'tuner') go('#/tuner'); else if (k === 'settings') go('#/settings'); else if (k === 'quiz') openQuiz(t.dataset.maqam);
  else if (k === 'song-options') openSongOptions();
});
// scroll kept per screen (F10): a tab, or a screen gone back to, opens where it was left
const scrollMem = new Map();
let lastRoute = null, tabToTop = false;
// LESSON_SONG (bugs B7, 2026-12-11: Back twice after changing song opened "Line 3" of the other song): every lesson entry
// in the history keeps the song, version and part it was opened with (history.state); route() puts them back. The hash
// stays #/lesson/<line>/<step>, so old links still work.
function stampLesson() {
  if (!/^#\/(lesson\/|song$)/.test(location.hash) || !song) return;   // the song page too, so Forward shows the song it showed
  try { history.replaceState({ ...(history.state || {}), lessonOf: { song: song.id, version: version && version.id, pass: pass && pass.id } }, ''); } catch (_) {}
}
function restoreLessonSong() {
  const st = history.state && history.state.lessonOf; if (!st || !st.song) { stampLesson(); return; }
  if (song && st.song === song.id && (!st.version || version.id === st.version) && (!st.pass || pass.id === st.pass)) return;
  const s = SONGS.find((x) => x.id === st.song); if (!s) return;
  if (s !== song) setSong(s);
  const v = st.version && selectableVersions(s).find((x) => x.id === st.version); if (v && v !== version) setVersion(v);
  if (st.pass && pass.id !== st.pass) setPass(st.pass);
}
let guideTimer = 0, autoGuided = false, guideMiss = { i: -1, n: 0 };
// GUIDE_EXIT (first-week critique F2: a guided In time step retried 25 times in 8 minutes): three misses on one step move
// the lesson to the next step by itself (the step is marked helped); a tap on either button still wins
const GUIDE_EXIT = true;
let tunerAutoLock = null;
let curScreen = null; const AWAKE_SCREENS = ['phraseView', 'lesson', 'tunerView', 'paceView', 'recordOudView', 'echoView', 'taqsimView', 'tremoloView', 'writeView', 'toneView', 'eightView'];   // screens that keep the screen on   // TUNE_FROM_LESSON: the string a lesson locked the tuner on; unlocked when he leaves the tuner
let phraseStudy = null, instrumentStudy = null, contrast = null;
function stopEverything() { contrast?.close(); phraseStudy?.close(); instrumentStudy?.close(); if (typeof lessonListen !== 'undefined') clearInterval(lessonListen.hfTimer); clearInterval(tuneGuideTimer); if (tunerAutoLock && tunerImpl && location.hash !== '#/tuner') { tunerImpl.tracker.lock(null); tunerAutoLock = null; } clearTimeout(guideTimer); repeat.cancel(); player.stop(); real.stop(); stopTakeAudio(); practice.stop(true); tuner.stop(); if (typeof pace !== 'undefined') pace.stop(); if (typeof ladder !== 'undefined') ladder?.stop(); if (typeof oudRec !== 'undefined') oudRec.stop(); if (typeof coach !== 'undefined') coach.stop(); try { byEar.stop(true); } catch (_) {} }   // BY_EAR (try: byEar is made later in the file)
function route() {
  const leftY = window.scrollY;   // MENUS_NAV: read before the screens change (a shorter page clamps it)
  stopEverything(); focus = null;
  stopExploreSample();
  clearComparison();
  closeIntro();
  $$('.sheet').forEach((s) => { s.hidden = true; });
  const h = location.hash.replace(/^#\/?/, '').split('/');
  const name = { contrast: 'contrastView', instrument: 'instrumentView', phrase: 'phraseView', welcome: 'welcomeView', compare: 'songView', song: 'songView', songs: 'songsView', practice: 'practiceView', lesson: 'lesson', tuner: 'tunerView', daily: 'dailyView', pace: 'paceView', path: 'pathView', settings: 'settingsView', 'record-oud': 'recordOudView', echo: 'echoView', taqsim: 'taqsimView', tremolo: 'tremoloView', write: 'writeView', tone: 'toneView', upload: 'uploadView', quiz: 'quizView', eight: RISHA_LADDER.ON && 'eightView' }[h[0]] || 'home';
  if (name === 'home' && !store.get('introSeen')) { go('#/welcome', true); return; }
  if (h[0] === 'daily') { go('#/', true); return; }   // .81: #/daily is Today (an old link or a saved entry)
  if (name !== 'lesson') fromLearningPath = false;
  if (h[0] === 'song') restoreLessonSong();   // LESSON_SONG
  if (name === 'lesson') {
    restoreLessonSong();
    const join = joinedAfter(h[1]);
    lineNo = join && join < lineCount() ? 'join-' + join
      : h[1] === 'all' ? 'all' : Math.min(lineCount(), Math.max(1, +h[1] || 1));
    step = STEPS.includes(h[2]) ? h[2] : suggestStep(lineNo);
  }
  if (h[0] === 'quiz' && MAQAM_NAME[h[1]] && (quiz.m !== h[1] || quiz.guided)) { quiz.m = h[1]; quiz.guided = false; quiz.k = 0; quiz.right = 0; quiz.saved = false; quiz.next(); }   // #/quiz/<maqam>
  $$('.screen').forEach((s) => (s.hidden = s.id !== name));
  // MENUS_NAV: Tune is a tool now (a pushed screen with Back, no tab bar), so only the three places show the bar
  showTabs(name === 'tunerView' ? null : name);
  // MENUS_NAV: the scroll of the screen he leaves is kept; a new entry with nothing under it is a cold link
  const here = navHash(), key = here + (/^#\/(song|lesson\/)/.test(here) && song ? '@' + song.id : '');
  let nav = navOf();
  if (!nav) { nav = { stack: lastRoute ? [...lastRoute.stack, { h: lastRoute.h, s: lastRoute.s }].slice(-40) : [] }; stampNav(nav); }   // a link or a typed hash
  if (lastRoute) scrollMem.set(lastRoute.key, leftY);
  const wentBack = !!lastRoute && nav.stack.length < lastRoute.stack.length;
  const keepScroll = !tabToTop && scrollMem.has(key) && (TAB_ROOTS.includes(here) || wentBack || (lastRoute && lastRoute.key === key));
  lastRoute = { h: here, s: song ? song.id : null, key, stack: nav.stack }; tabToTop = false;
  curScreen = name;
  if ((() => { try { return upload.busy(); } catch (_) { return false; } })()) awake.on(); else if (AWAKE_SCREENS.includes(name)) awake.on(); else awake.off();   // screen stays on while playing
  window.scrollTo(0, 0);
  // his plucks ready before the first Listen; never while Slowly / In time start (decoding them made Slowly miss notes)
  if (PLUCKS_ON && (name === 'songView' || (name === 'lesson' && step === 'listen'))) loadPlucks();
  // TUNE_TICK (site review R1 F8): opening the tuner no longer ticks "Tune your oud"; a string heard in tune does (onTuned)
  if (name !== 'songView') { svGap++; const au = $('#svAudio'); if (au && !au.paused) au.pause(); $('#svPlayer')?.classList.remove('playing'); }   // SONG_V3
  ({ contrastView: () => contrast.render(), instrumentView: () => instrumentStudy.render(), phraseView: () => phraseStudy.render(), welcomeView: renderWelcome, home: renderHome, songsView: renderSongs, practiceView: renderPractice, echoView: () => coach.echo.render(), taqsimView: () => coach.taqsim.render(), tremoloView: () => coach.tremolo.render(), writeView: () => coach.write.render(), toneView: () => coach.tone.render(), uploadView: () => upload.render(), quizView: () => quiz.render(), eightView: () => ladder.render(), songView: renderSong, lesson: renderLesson, tunerView: () => tuner.render(), dailyView: renderDaily, paceView: () => pace.render(), pathView: () => path.render(), settingsView: renderSettings, recordOudView: () => oudRec.render() })[name]();
  renderOudLinks();
  renderTuneGuide();
  renderFlowHead();   // MENUS_FLOW
  screenHeading(name, here);   // A3
  if (keepScroll) { const y = scrollMem.get(key); window.scrollTo(0, y); requestAnimationFrame(() => { if (lastRoute && lastRoute.key === key) window.scrollTo(0, y); }); }
  if (name === 'lesson' && autoGuided && currentGuideItem()) {
    const expected = location.hash;
    if (step !== 'listen' && step !== 'ear') setTimeout(() => {   // BY_EAR_GUIDE: By ear starts with his tap
      if (location.hash === expected && currentGuideItem() && !practice.active && !practice.starting) practice.start(step === 'time' ? 'along' : 'wait');
    }, 150);
    else lessonListen.auto = expected;
  }
  autoGuided = false;
}
// A3 (fix round 2026-12-13, accessibility review: no <main>, no heading on 11 screens, the title always "Oud Coach", focus
// left on <body> after a new screen): the screen on show is the main landmark; it has exactly one level-1 heading (its own
// <h1>, else the song's title on the song page, else the bar's title); the page title names it; and a pushed screen (not a
// tab, not the first one) puts focus on that heading, so a screen reader starts there.
let headedOnce = false;
function screenHeading(name, here) {
  const scr = document.getElementById(name); if (!scr) return;
  $$('.screen[role="main"]').forEach((x) => { if (x !== scr) x.removeAttribute('role'); });
  scr.setAttribute('role', 'main');
  const shown = (e) => e && e.getClientRects().length && !e.closest('[hidden]');
  scr.querySelectorAll('[data-h1]').forEach((e) => { e.removeAttribute('role'); e.removeAttribute('aria-level'); delete e.dataset.h1; });
  let h = [...scr.querySelectorAll('h1')].find(shown);
  if (!h) {
    h = [name === 'songView' && $('#svHeroT'), scr.querySelector('.bar .bar-title')].find((e) => shown(e) && e.textContent.trim());
    if (h) { h.setAttribute('role', 'heading'); h.setAttribute('aria-level', '1'); h.dataset.h1 = '1'; }
  }
  const t = h ? h.textContent.replace(/\s+/g, ' ').trim() : '';
  document.title = name === 'home' ? 'Today · Oud Coach' : t ? `${t} · Oud Coach` : 'Oud Coach';
  if (h && headedOnce && !TAB_ROOTS.includes(here) && name !== 'welcomeView' && !OPEN_SHEETS.some((x) => !x.hidden)) {
    if (!h.hasAttribute('tabindex')) h.tabIndex = -1;
    h.focus({ preventScroll: true });
  }
  headedOnce = true;
}
// MOTION_VT (motion builder, 2026-12-12; MOTION_2, 2026-12-13): a push or Back lays the new screen over the old one, from
// 10 px in its direction (style.css "MOTION_2"), through the View Transitions API (Safari 18+, Chrome 111+). A tab switch, or
// a screen replacing itself, changes at once: the owner (2026-12-13) "every button you press, there is a bad animation"; the
// old cross-fade on every tab showed the dark page through both screens halfway (tools/lab/ui-tests/motion-dip.cjs). Only when
// nothing plays or listens (a take, its count-in, Listen, the mic carried between takes, the tuner, a song or recording
// playing, an upload reading), never for a guided step that starts a take by itself, never with Reduce Motion.
const MOTION_VT = true;
// PRESS_TOUCH (MOTION_2): iPhone Safari shows :active (the press tint, style.css) only when a touch listener is on the page
// (WebKit; web.dev "Add touch to your site"). One passive no-op listener, so it never delays a scroll.
document.addEventListener('touchstart', () => {}, { passive: true });
// SWIPE_BACK (MOTION_2): a Back with no tap just before it is the browser's own (the iPhone edge swipe, which already slides
// the page): it changes at once, so the page does not move twice.
let lastTapAt = -1e9;
document.addEventListener('click', () => { lastTapAt = performance.now(); }, true);
function soundBusy() {
  try {
    if (practice.active || practice.starting || practice.finishing || listener.running || player.playing) return true;
    if (real.el && !real.el.paused) return true;
    if (tunerImpl && tunerImpl.active) return true;
    if (ladder?.playing) return true;
    const sv = $('#svAudio'); if (sv && !sv.paused) return true;
    return !!upload.busy();
  } catch (_) { return true; }
}
function navKind() {
  if (!lastRoute) return null;
  const here = navHash(), nav = navOf();
  if (TAB_ROOTS.includes(here) && TAB_ROOTS.includes(lastRoute.h)) return 'tab';
  if (!nav || nav.stack.length === lastRoute.stack.length) return 'tab';
  return nav.stack.length < lastRoute.stack.length ? 'back' : 'push';
}
function onHashChange() {
  const calm = (() => { try { return !matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } })();
  const kind = MOTION_VT && typeof document.startViewTransition === 'function' && document.visibilityState === 'visible' && calm && !autoGuided && !soundBusy() ? navKind() : null;
  if (kind !== 'push' && kind !== 'back') { route(); return; }   // MOTION_2: a tab (or a screen replacing itself) is instant
  if (kind === 'back' && performance.now() - lastTapAt > 800) { route(); return; }   // SWIPE_BACK
  const root = document.documentElement, mine = (onHashChange.n = (onHashChange.n || 0) + 1);
  root.dataset.nav = kind;
  let vt;
  try { vt = document.startViewTransition(() => route()); } catch (_) { delete root.dataset.nav; route(); return; }
  vt.finished.catch(() => {}).then(() => { if (onHashChange.n === mine) delete root.dataset.nav; });
  vt.ready.catch(() => {});
}
window.addEventListener('hashchange', onHashChange);
// switching apps or locking the phone cancels a take instead of leaving the mic running (from Codex's review)
// LISTEN_BACK (review 2026-12-13 F4: after the phone locked during Listen the button still said "Stop" over silence): Listen
// playing when the app was hidden is drawn again on return, so the button says Continue / Listen
let interruptedLesson = false, interruptedListen = false;
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    comparison.pause();
    stopExploreSample();
    interruptedLesson = !$('#lesson').hidden && (practice.active || practice.starting || practice.finishing);
    const mb = $('#mainBtn');   // Listen's own Stop: playing, or the "Now slowly · 2" count
    interruptedListen = !$('#lesson').hidden && step === 'listen' && !!mb && mb.classList.contains('stop');
    if (interruptedListen) { lessonListen.stopped = true; lessonListen.handsFree = null; lessonListen.partAt = `${song.id}|${version.id}|${pass.id}|${lineNo}`; }
    stopEverything();
  } else if (interruptedLesson) {
    interruptedLesson = false;
    if (!$('#lesson').hidden) { renderLesson(); say('Tap Start to reconnect the microphone.', 'warn'); }
  } else if (interruptedListen) {
    interruptedListen = false;
    if (!$('#lesson').hidden && step === 'listen') renderLesson();
  }
});
$$('[data-back]').forEach((b) => b.addEventListener('click', goBack));   // MENUS_NAV: see goBack
// Home in one tap (owner 2026-12-02: "when I go into a song and keep going, I need to press the back button [many
// times]. A single button that gets me to home"): beside Back on every screen that is not a tab's first screen.
// HOME_BUTTON removed (the owner, 2026-12-06 evening: "remove the pencil and the home. There should be only 2 buttons up";
// the tab bar is home): bars keep back (and settings where there is one)
$$('[data-gear]').forEach((b) => b.addEventListener('click', openSettings));   // the song's own options (Song options sheet)
// SHEET_DIALOG (2026-12-11, ui F11: the lesson settings sheet kept focus on the gear behind it and Escape did nothing): every
// sheet (but the welcome intro, which has its own) is a modal dialog: on open, focus moves to its first control; Escape
// closes it; on close, focus goes back to the button that opened it.
// PRESSED (fix round 2026-12-13, accessibility review A5: eight groups of segments and chips drew "selected" with .on only,
// so a screen reader could not tell which speed, string count or mode was on): a button in a choice group (.seg, .vchips,
// .preset-chips, the risha trainer's modes) says aria-pressed, kept in step with its .on class wherever the code sets it
// (pace.js, coach.js, record-oud.js and the lesson's speed row set .on themselves). Buttons that open something
// (data-more, a "More versions" chip) and groups that already speak (aria-pressed / aria-current set) are left alone.
const PRESSED_GROUPS = '.seg, .vchips, .preset-chips, #paceModes';
function syncPressed(b) {
  if (!b || b.tagName !== 'BUTTON' || b.dataset.noPress !== undefined || b.classList.contains('more') || !b.parentElement || !b.parentElement.matches(PRESSED_GROUPS)) return;
  const on = b.classList.contains('on') || b.classList.contains('sel');
  if (on) b.dataset.ps = '1';
  else if (!b.dataset.ps && b.hasAttribute('aria-pressed')) return;   // a group whose own code sets aria-pressed
  if (b.getAttribute('aria-pressed') !== String(on)) b.setAttribute('aria-pressed', String(on));
}
new MutationObserver((ms) => {
  for (const m of ms) {
    if (m.type === 'attributes') syncPressed(m.target);
    else for (const n of m.addedNodes) if (n.nodeType === 1) { syncPressed(n); if (n.matches(PRESSED_GROUPS)) [...n.children].forEach(syncPressed); else n.querySelectorAll && n.querySelectorAll(':is(' + PRESSED_GROUPS + ') > button').forEach(syncPressed); }
  }
}).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
document.querySelectorAll(':is(' + PRESSED_GROUPS + ') > button').forEach(syncPressed);
// SHEET_INERT (below): the open sheets, the newest (on top) last
const INERTED = new Set(), OPEN_SHEETS = [];   // open sheets, the newest (on top) last
const topSheet = () => OPEN_SHEETS.filter((x) => !x.hidden).at(-1) || null;
$$('.sheet').forEach((sh) => {
  if (sh.id === 'intro') return;
  const boxEl = sh.querySelector('.sheet-box'); if (boxEl) { boxEl.setAttribute('aria-modal', 'true'); if (!boxEl.hasAttribute('tabindex')) boxEl.tabIndex = -1; }
  let opener = null;
  new MutationObserver(() => {
    const a = document.activeElement;
    const k = OPEN_SHEETS.indexOf(sh); if (k >= 0) OPEN_SHEETS.splice(k, 1); if (!sh.hidden) OPEN_SHEETS.push(sh);
    sheetInert();   // SHEET_INERT: before focus moves (on close the opener is focusable again)
    if (!sh.hidden) {
      if (sh.contains(a)) return;
      opener = a && a !== document.body ? a : null;
      const first = sh.querySelector('[data-close], button:not([hidden]), [href], input, select, summary');
      requestAnimationFrame(() => { if (!sh.hidden) (first || boxEl || sh).focus({ preventScroll: true }); });
    } else if (opener) { const o = opener; opener = null; if (document.body.contains(o) && !o.closest('[hidden]')) o.focus({ preventScroll: true }); }
  }).observe(sh, { attributes: true, attributeFilter: ['hidden'] });
});
// SHEET_INERT (fix round 2026-12-13, review A2: the sheets said aria-modal but Tab walked out into the page behind, 16-24 of
// 25 stops): while a sheet is open, everything beside it on its way up to <body> is inert (no focus, no taps, out of the
// accessibility tree). The ⋯ sheet sits inside the song screen, so its siblings go inert, not the screen. Live regions
// (the toast, the result's spoken line) stay out of it, so they still speak.
function sheetInert() {
  for (const e of INERTED) e.inert = false;
  INERTED.clear();
  const open = topSheet();
  if (!open) return;
  for (let n = open; n.parentElement && n !== document.body; n = n.parentElement)
    for (const s of n.parentElement.children) if (s !== n && !s.inert && !/^(SCRIPT|STYLE|LINK)$/.test(s.tagName) && !s.matches('[aria-live], [role=status], [role=alert]')) { s.inert = true; INERTED.add(s); }
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Tab') {   // SHEET_INERT: Tab and Shift-Tab go round the open sheet (not out to the browser)
    const sh = topSheet(); if (!sh) return;
    const f = [...sh.querySelectorAll('button, [href], input, select, textarea, summary, [tabindex]:not([tabindex="-1"])')].filter((x) => !x.disabled && x.getClientRects().length && !x.closest('[hidden], [inert], details:not([open]) > :not(summary)') && getComputedStyle(x).visibility !== 'hidden');
    if (!f.length) return;
    const a = document.activeElement, i = f.indexOf(a);
    if (e.shiftKey ? i <= 0 : i === f.length - 1 || i < 0 && !sh.contains(a)) { e.preventDefault(); (e.shiftKey ? f.at(-1) : f[0]).focus(); }
    return;
  }
  if (e.key !== 'Escape') return;
  const open = topSheet() || $$('.sheet').filter((x) => !x.hidden && x.id !== 'intro').pop();
  if (open) { e.preventDefault(); open.hidden = true; }
});
$$('.sheet').forEach((s) => s.addEventListener('click', (e) => { if (e.target === s || e.target.closest('[data-close]')) {
  if (s.id === 'intro') $('#introOk').click();
  else s.hidden = true;
} }));

// ---- removed notes (his own edits) (NOTE_EDIT, js/note-edit.js; second builder, 2026-12-06; the owner: "user needs to
// be able to remove notes he doesnt think theyre right"): a ✎ button on the lesson bar opens the line's notes; a tap takes
// a note out of the song on this phone (Listen, Slowly, In time and the lines skip it), a tap again or Undo brings it back.
// The design may move the button anywhere: openNoteEdit() is the whole entry.
function openNoteEdit() {
  const raw = version.passes.find((p) => p.id === pass.id) || version.passes[0];
  if (noteChangeOn()) {   // NOTE_CHANGE: change a wrong note, not only take it out
    stopEverything();   // the mic must not hear the recording he compares with
    openNoteChange({ song, version, raw, built: practisePass(song, raw), pass, line: lineNo, builtIn: builtInMedia, heard: song.mine ? () => heardNames(song.id) : null,
      onDone: (changed, left) => { if (changed) setPass(pass.id); if (changed || !left) route(); } });
    return;
  }
  // NOTE_FIX: the notes of the line the lesson shows: its time span in the unedited pass (LINE_SPLIT may have cut it)
  const L = linesOf(practisePass(song, raw).notes), cur = typeof lineNo === 'number' ? L[lineNo - 1] : null, nx = typeof lineNo === 'number' ? L[lineNo] : null;
  const from = cur ? cur[0].t : -Infinity, to = nx ? nx[0].t : Infinity;
  openEditor({ songId: song.id, verId: version.id, raw, line: typeof lineNo === 'number' ? lineNo : null, inLine: (n) => n[0] >= from - 1e-6 && n[0] < to - 1e-6,
    shown: practisePass(song, raw), title: typeof lineNo === 'number' ? `Line ${lineNo}` : 'All lines', onDone: () => { setPass(pass.id); route(); } });
}
// TWO_BUTTONS: the ✎ moves from the lesson bar into the ⋯ menu (same id, same openNoteEdit)
{ const row = $('#lessonOptions .lp-row');
  if (row) { const b = el('button', 'loop-btn', '✎ Edit notes'); b.type = 'button'; b.id = 'editNotesBtn'; b.hidden = !store.get('editNotes', true); b.setAttribute('aria-label', 'Edit notes'); b.addEventListener('click', () => { $('#lessonOptions').open = false; openNoteEdit(); }); row.append(b); } }
debug.openNoteEdit = openNoteEdit;

// first-day card: how strings and fingers are numbered, tune first
let introOpener = null;
function closeIntro(restoreFocus = false) {
  if ($('#intro').hidden) return;
  $('#intro').hidden = true;
  for (const node of $$('.screen, #tabbar')) node.inert = false;
  if (restoreFocus && introOpener?.getClientRects().length) introOpener.focus();
  introOpener = null;
}
function openIntro() {
  if ($('#intro').hidden) {
    introOpener = document.activeElement;
    $('#intro').hidden = false;
    for (const node of $$('.screen, #tabbar')) node.inert = true;
    $('#introTitle').focus({preventScroll: true});
  }
  for (const b of $$('#introCourses button')) {
    const selected = +b.dataset.c === courses();
    b.classList.toggle('on', selected);
    b.setAttribute('aria-pressed', String(selected));
  }
}
$$('#introCourses button').forEach(b => b.addEventListener('click', () => {
  store.set('courses', +b.dataset.c); setOpenLow(); tuner.render(); renderOudLinks(); openIntro();
  if (!$('#settingsView').hidden) renderSettings();
}));
$('#introOk').addEventListener('click', () => closeIntro(true));
$('#introTune').addEventListener('click', () => { closeIntro(); go('#/tuner'); });

$('#intro').addEventListener('keydown', e => {
  if (e.key === 'Escape') { e.preventDefault(); $('#introOk').click(); return; }
  if (e.key !== 'Tab') return;
  const controls = $$('#intro :is(button, summary)').filter(b => b.getClientRects().length);
  const edge = e.shiftKey ? controls[0] : controls.at(-1);
  if (document.activeElement === edge || (e.shiftKey && document.activeElement === $('#introTitle'))) {
    e.preventDefault(); (e.shiftKey ? controls.at(-1) : controls[0]).focus();
  }
});

// ------------------------------------------------------------------ HOME
// DESIGN_1222 (2026-12-22, order 161; guided by ChatGPT, built by Claude; on since build 926: the owner chose the new look, order 171). START: before any line is learned, Songs shows one
// song on top, "Start here", with the screen's one gold button. The song: the first of the library with the fewest lines.
// WELCOME: the first questions with the answers in thumb reach, and Continue only where a tap does not move on by itself (the last one).
// SONG: on a song's page the chosen line is the hero: a smaller title, its notes large, and the note that sounds in gold.
const DESIGN_1222 = { START: true, WELCOME: true, SONG: true };
// SONG: lights the line's notes by the song's own time; at() gives it in seconds, null = over
let glowRun = 0;
function glowNotes(at) {
  const run = ++glowRun, all = [...document.querySelectorAll('#svNextNotes .ng')];
  const step = () => {
    const t = run === glowRun && !$('#songView').hidden ? at() : null; let now = null;
    if (t != null) for (const e of all) if (+e.dataset.t <= t) now = e;
    if (run === glowRun || t != null) for (const e of all) e.classList.toggle('now', e === now && t < +e.dataset.e);
    if (t != null) requestAnimationFrame(step);
  };
  step();
}
const welcomeQuestions = [
  { title: 'Do you have an oud with you?', hint: 'You can hear a lesson even if you don’t have one nearby.',
    choices: [['yes', 'Yes, I’m ready to play'], ['no', 'No, I’m just exploring']] },
  // WELCOME_STRINGS (2026-12-11, TODO "no welcome asks 5 or 6 strings"): the welcome sets introSeen, so the intro's
  // 5/6 question was never reached by a new user; asked here when he has his oud (the tuner then offers the low tuning)
  { key: 'courses', when: (a) => a[0] !== 'no', title: 'How many strings does your oud have?', hint: 'Count each pair of strings as one; a single low string counts as one too.',
    choices: [['6', '6 strings', 'The most common oud today.'], ['5', '5 strings', 'An older or smaller oud.']] },
  { title: 'How much have you played?', hint: 'We’ll use this to choose where your path starts.',
    choices: [['new', 'I’m just starting'], ['little', 'I know a few notes'], ['yes', 'I can already play songs']] },
  { title: 'How do you want to learn?', hint: 'You can change this in Settings anytime.',
    choices: [['ear', 'By ear', 'Hear a phrase and find it on the oud.'], ['notes', 'By notes', 'Follow the note, string and finger.']] }
];
let welcomeStep = 0;
const welcomeAnswers = [];
function renderWelcome() {
  const question = welcomeQuestions[welcomeStep], choices = $('#welcomeChoices');
  const asked = welcomeQuestions.map((_, k) => k).filter((k) => !welcomeQuestions[k].when || welcomeQuestions[k].when(welcomeAnswers));
  $('#welcomeProgress').textContent = `${asked.indexOf(welcomeStep) + 1} of ${asked.length}`;
  $('#welcomeTitle').textContent = question.title;
  $('#welcomeHint').textContent = question.hint;
  $('#welcomeBack').disabled = welcomeStep === 0;
  $('#welcomeNext').disabled = !welcomeAnswers[welcomeStep];
  $('#welcomeNext').textContent = welcomeStep < asked[asked.length - 1] ? 'Continue'
    : welcomeAnswers[0] === 'no' ? 'Explore Oud Coach' : 'Start my lesson';
  if (DESIGN_1222.WELCOME) {
    const view = $('#welcomeView'), last = welcomeStep >= asked[asked.length - 1];
    view.classList.add('w1222'); view.classList.toggle('w-first', welcomeStep === 0); $('#welcomeNext').hidden = !last;
  }
  choices.replaceChildren();
  for (const [value, label, description] of question.choices) {
    const button = el('button', 'lm-opt');
    button.type = 'button'; button.dataset.answer = value;
    const name = el('b'); name.textContent = label; button.append(name);
    if (description) { const detail = el('small'); detail.textContent = description; button.append(detail); }
    const selected = value === welcomeAnswers[welcomeStep];
    button.classList.toggle('on', selected);
    button.setAttribute('aria-pressed', String(selected));
    button.onclick = () => {
      welcomeAnswers[welcomeStep] = value;
      { const asked2 = welcomeQuestions.map((_, k) => k).filter((k) => !welcomeQuestions[k].when || welcomeQuestions[k].when(welcomeAnswers));
        $('#welcomeProgress').textContent = `${asked2.indexOf(welcomeStep) + 1} of ${asked2.length}`; }   /* (review) the count follows the answer */
      for (const option of choices.children) {
        option.classList.toggle('on', option === button);
        option.setAttribute('aria-pressed', String(option === button));
      }
      $('#welcomeNext').disabled = false;
      // WELCOME_ONE_TAP (usability F13: two taps per question, 8 before the first lesson): a choice moves on by itself
      // (Back is there); the last question keeps its button ("Start my lesson")
      const asked3 = welcomeQuestions.map((_, k) => k).filter((k) => !welcomeQuestions[k].when || welcomeQuestions[k].when(welcomeAnswers));
      const at = welcomeStep;
      if (at < asked3[asked3.length - 1]) setTimeout(() => { if (welcomeStep === at && welcomeAnswers[at] === value && !$('#welcomeView').hidden) $('#welcomeNext').click(); }, 280);
    };
    choices.append(button);
  }
  $('#welcomeTitle').focus({preventScroll: true});
}
const welcomeOn = (k) => !welcomeQuestions[k].when || welcomeQuestions[k].when(welcomeAnswers);
$('#welcomeBack').onclick = () => { let k = welcomeStep - 1; while (k > 0 && !welcomeOn(k)) k--; if (k >= 0) { welcomeStep = k; renderWelcome(); } };
$('#welcomeNext').onclick = () => {
  if (!welcomeAnswers[welcomeStep]) return;
  let k = welcomeStep + 1; while (k < welcomeQuestions.length && !welcomeOn(k)) k++;
  if (k < welcomeQuestions.length) { welcomeStep = k; renderWelcome(); return; }
  const [oud, courses, played, mode] = welcomeAnswers;
  if (oud === 'yes' && courses) { store.set('courses', +courses); setOpenLow(); tuner.render(); renderOudLinks(); }   // WELCOME_STRINGS
  welcomeStep = 0; welcomeAnswers.length = 0;
  store.set('played', played);
  if (!Object.keys(prog.all).length) store.set('path.stage', {new: 0, little: 1, yes: 2}[played]);
  store.set('learnMode', mode); store.set('guidedLesson', null);
  store.set('introSeen', true); store.set('modeAsked', true);
  store.set('exploring', oud === 'no');
  if (oud === 'no') go('#/songs', true);
  else startGuidedLesson();
};

// REDESIGN_V2: a progress ring (done of all), drawn in brass; an empty ring draws its track only
function ringSVG(done, all, size = 56, w = 5) {
  const r = (size - w) / 2, c = 2 * Math.PI * r, f = all ? done / all : 0, h = size / 2;
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><circle cx="${h}" cy="${h}" r="${r}" class="rg-t" stroke-width="${w}"/>` +
    (f > 0 ? `<circle cx="${h}" cy="${h}" r="${r}" class="rg-f" stroke-width="${w}" stroke-dasharray="${(c * f).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${h} ${h})"/>` : '') +
    `</svg><b>${done}<small>/${all}</small></b>`;
}
// MAQAM_WEEK (the owner's pick 7: "a maqam of the week card: its feel in one line, a famous song in it, its notes on the
// neck"): one maqam a week in the basic order (week number since the app's day 0), its feel, the app's songs in it (no song
// is named that the app does not have: song data is measured, never guessed), its notes on the neck; a tap opens its scale
const MAQAM_FEEL = { ajam: 'Bright and joyful, close to a major scale.', nahawand: 'Tender and longing, close to a minor scale.',
  rast: 'Proud and balanced: many call it the mother of the maqamat.', bayati: 'Warm and earthy: the most loved sound in Arabic songs.',
  kurd: 'Soft and sad, with a gentle half step at the start.', hijaz: 'The desert sound: a wide step in the middle that pulls at you.',
  saba: 'Deep sorrow: the most moving of them all.', sikah: 'Floating: it rests on a three-quarter note.' };
// MAQAM_WEEK's card was removed from Today (2026-12-12, critique-2 menus F4 / design D1: "Maqam of the day: Bayati" and
// "Maqam of the week: Nahawand" on one screen); one maqam is named on Today, the one of today's plan (todayMaqam)
// DAY_LINE: today's small log, written by the first builder's hooks (a clean line in Slowly or In time, found by ear or
// from memory, the maqam quiz, Notes by ear phrases and hints); a new day starts it again
function dayLog(fn) {
  const t = dayKey(); let d = store.get('dayLog', null); if (!d || d.day !== t) d = { day: t, lines: {}, quiz: {}, ear: {}, hints: 0 };
  if (fn) { fn(d); store.set('dayLog', d); } return d;
}
function dayLine() {
  const d = dayLog(), parts = [], song1 = (id) => (SONGS.find((s) => s.id === id) || {}).title || '';
  const byKind = {}; for (const [k, how] of Object.entries(d.lines)) { const [sid, ln] = k.split('#'); (byKind[how + '#' + sid] = byKind[how + '#' + sid] || []).push(+ln); }
  const list = (a) => (a.length === 1 ? `line ${a[0]}` : `lines ${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
  for (const [k, ls] of Object.entries(byKind)) { const [how] = k.split('#'); ls.sort((x, y) => x - y);
    parts.push(how === 'ear' ? `found ${list(ls)} by ear` : how === 'memory' ? `played ${list(ls)} from memory` : how === 'time' ? `played ${list(ls)} in time` : `played ${list(ls)} clean`); }
  for (const [m, n] of Object.entries(d.ear)) parts.push(`${n} ${n === 1 ? 'phrase' : 'phrases'} of ${MAQAM_NAME[m] || m} by ear`);
  if (d.hints) parts.push(`${d.hints} ${d.hints === 1 ? 'hint' : 'hints'}`);
  for (const [m, s] of Object.entries(d.quiz)) parts.push(`${MAQAM_NAME[m] || m} quiz ${s} of 5`);
  return parts.length ? parts.join(' · ') : '';
}
// TODAY_ONE_SCREEN (2026-12-12, home builder; critique-2 menus F3-F6, design D1, teaching F2; the owner: "Today has too much
// scrolling ... Home may be confusing"): one lesson card (the step now, the steps as ribs, Start, the song it ends with,
// all steps in place), then Keep going: your song (a pill into its next line), the maqams, your path
const TODAY_ONE_SCREEN = true;
let homeStepsOpen = false;
function renderHome() {
  const target = goalSong();
  const g = guideSession();
  const items = g?.items || planForGoal(), index = Math.min(g?.index ?? 0, items.length);
  const current = items[index];
  const hrs = new Date().getHours();
  $('#homeWhen').textContent = `Day ${dayCount()} · ` + new Date().toLocaleDateString('en-GB', { weekday: 'long' }) + (hrs < 12 ? ' morning' : hrs < 18 ? ' afternoon' : ' evening');   // DAY_COUNT
  const back = !g && comeback(), ago = back ? lastPlayedAgo() : 0;   // WELCOME_BACK
  $('#home .home-title').textContent = back ? 'Welcome back' : 'Today';
  $('#homeFull').hidden = !back; $('#homeAllSteps').hidden = back;
  { const t = back ? `${ago - 1} days off. Your place is kept; a short lesson first.` : dayLine(), b = $('#homeDayLine'); b.hidden = !t; if (t) b.textContent = back ? t : (current ? 'So far today: ' : 'Today: ') + t + '.'; }   // DAY_LINE
  // the card: the step to do now
  const left = items.slice(index).reduce((m, it) => m + (it.minutes || 0), 0);
  $('#homeLessonMeta').textContent = current ? `Step ${index + 1} of ${items.length} · about ${left} min` : `All ${items.length} steps done`;
  $('#homeLessonNext').textContent = current ? current.title : 'Lesson complete';
  $('#homeLessonWhy').textContent = current ? (current.reason || '') : 'Come back tomorrow for the next steps.';
  const ribs = $('#homeRibs'); ribs.replaceChildren();
  ribs.setAttribute('aria-label', current ? `Step ${index + 1} of ${items.length}` : 'Every step done');
  items.forEach((it, k) => { const li = el('li', k < index || !current ? 'done' : k === index ? 'now' : ''); li.title = it.title; ribs.append(li); });
  $('#goPath').textContent = !current ? 'Play your song' : g && index ? 'Continue today’s lesson' : 'Start today’s lesson';
  $('#homeLesson').classList.toggle('finished', !current);
  // the song it ends with: the old lesson plan page's picker (TODAY_MERGED)
  const pick = $('#homeGoal'); pick.replaceChildren();
  for (const s2 of goalSongs()) { const op = el('option'); op.value = s2.id; op.textContent = s2.title; pick.append(op); }
  pick.value = target.id;
  $('#homeGoalLabel').hidden = !items.some((it) => it.song === target.id);
  // every step, in place
  const all = $('#homeAllSteps'); all.textContent = homeStepsOpen ? 'Hide the steps' : `All ${items.length} steps`;
  all.setAttribute('aria-expanded', String(homeStepsOpen));
  const list = $('#homeSteps'); list.hidden = !homeStepsOpen; list.replaceChildren();
  items.forEach((it, k) => {
    const state = k < index || !current ? 'done' : k === index ? 'now' : '';
    const li = el('li', state); if (state === 'now') li.setAttribute('aria-current', 'step');
    const mark = el('i', '', state === 'done' ? '✓' : String(k + 1)); mark.setAttribute('aria-hidden', 'true');
    const t = el('b'); t.textContent = it.title; const m = el('small'); m.textContent = it.minutes ? `${it.minutes} min` : '';
    li.append(mark, t, m); list.append(li);
  });
  // Keep going 1: the song he is in the middle of (the one open last; an exercise does not count), with a pill into its next line
  // U11 (fix round 2026-12-13): day one (nothing played, before stage 3 of the path) offers what today's lesson offers:
  // hear the song's line, not "Line 1 ›" into Slowly while the lesson card says he plays it from stage 3
  const learnedN = MAQAM_ORDER.filter(maqamLearned).length;
  const anyDone = learnedN > 0 || Object.values(prog.all).some((x) => x && (x.time || x.slow || x.heard));
  const st = Math.max(0, Math.min(STAGES.length - 1, store.get('path.stage', 0)));
  const early = !anyDone && st < 2;
  // U6 (fix round): the song is the last SONG he opened, even when a scale or a drill was opened after it
  const hs = !song.exercise ? song : SONGS.find((x) => x.id === store.get('homeSong') && !x.exercise) || SONGS.find((x) => x.id === store.get('lastSong') && !x.exercise);
  const mid = !!hs, s2 = hs || target;
  $('#homeSongName').textContent = s2.title;
  const go2 = $('#homeSongGo');
  if (mid) {
    const { n, d, next: nxt, slow } = songLines(s2);
    $('#homeSongSub').textContent = nxt === 'all' ? `Every line learned · ${n} of ${n}` : d ? `${d} of ${n} lines learned` : `${n} lines`;   // DAY_ONE: no zeros
    go2.hidden = nxt === 'all'; go2.textContent = early ? 'Hear it ›' : `Line ${nxt} ›`; go2.setAttribute('aria-label', early ? `Hear line 1 of ${s2.title}` : `Practice line ${nxt} of ${s2.title}`);
    go2.onclick = () => { if (s2 !== song) setSong(s2); go(early ? '#/lesson/1/listen' : `#/lesson/${nxt}/${slow(nxt) ? 'time' : 'slow'}`); };
  } else {
    $('#homeSongSub').textContent = 'Open the song and its lines';
    go2.hidden = true;
  }
  $('#homeSong').onclick = () => { if (s2 !== song) setSong(s2); go('#/song'); };
  // Keep going 2: the maqams, named once: today's maqam
  const m = todayMaqam();
  $('#homeMaqamT').innerHTML = early ? word('maqams') : `${word('maqams')} · <bdi class="ar">${MAQAM_AR[m]}</bdi> today`;   // U11: no "today" before his lesson has a maqam
  $('#homeMaqamS').textContent = early ? word('maqamsEarly') : `${learnedN ? `${learnedN} of ${MAQAM_ORDER.length} learned · ` : ''}hear it, play it, name it`;
  // DAY_ONE (2026-12-12, overall critique item 14: day one said "Keep going" over "0 of 8" counts): nothing learned yet ->
  // "Up next", and no zero counts
  $('#homeKeepLabel').textContent = anyDone ? 'Keep going' : 'Up next';
  // Keep going 3: the learning path (its page: the stage's steps and the other stages)
  $('#homePathT').textContent = `Your path · stage ${st + 1} of ${STAGES.length}`;
  $('#homePathSub').innerHTML = STAGES[st].title.replace(/([؀-ۿ][؀-ۿ\s]*[؀-ۿ]|[؀-ۿ])/g, '<bdi class="ar">$1</bdi>');
  renderReviewCard();   // BY_EAR
}
// BY_EAR: Today's review card: the lines learned by ear whose day has come (1, 3, 7, 14 days); a tap opens the first
function renderReviewCard() {
  const due = byEar.due(), b = $('#homeReview');
  b.hidden = !due.length; if (!due.length) return;
  const first = due[0], more = due.length - 1;
  $('#homeReviewT').textContent = 'Review by ear';
  $('#homeReviewS').innerHTML = `Line ${escH(first.line)} · <bdi class="ar">${escH(first.title)}</bdi>${more ? ` · ${more} more` : ''}`;
  $('#homeReviewN').textContent = String(due.length);
  b.setAttribute('aria-label', `Review by ear: ${due.length} ${due.length === 1 ? 'line is' : 'lines are'} due`);
  b.onclick = () => byEar.openReview(first);
}
// the maqam Today names: the one in today's plan, else the path stage's scale, else (first two stages) عجم, the first maqam
// of the path, else the maqam of the day (learn-mode.js)
function todayMaqam() {
  const g = guideSession(), items = g?.items || planForGoal();
  const inPlan = items.find((it) => it.song === 'maqamat' && MAQAM_ORDER.includes(it.version));
  if (inPlan) return inPlan.version;
  const st = path.stageMaqam && path.stageMaqam();
  if (st) return st;
  return store.get('path.stage', 0) < 2 ? 'ajam' : maqamOfDay({ song: goalSong(), learned: maqamLearned, day: dayNumber() });
}
// MAQAM_QUIZ / the learned rule (the lead's design: "learned when its scale was played clean on 2 different days AND the
// quiz is right 4 of 5 at least twice"): clean days are kept from the scale's lessons, quiz scores from the quiz
const maqamLearned = (m) => (store.get('maqamClean', {})[m] || []).length >= 2 && (store.get('maqamQuiz', {})[m] || []).filter((s) => s >= 4).length >= 2;
// NOTES_BY_EAR (the owner: "You play different notes on different maqams. You tell them this note is in this maqam, and then
// they play it back ... Even one notes ... Maybe one notes and full lines"): a practice per maqam on Call and response (the
// app plays, he plays it back, the drone on the home note): single notes first (the home note first), then two from the
// home note, three, then the jins up and down; marks.md has what it takes from sama'i teaching
function maqamEarSong(m) {
  const maq = SONGS.find((x) => x.id === 'maqamat'), v = maq && maq.versions.find((x) => x.id === m); if (!v) return null;
  const pal = [...v.lines[0], ...v.lines[1]].filter((k, i, a) => a.indexOf(k) === i);
  const groups = [[0], [2], [1], [3], [4], [7], [5], [6], [0, 1], [0, 2], [2, 1], [0, 3], [3, 4], [4, 2], [0, 1, 2], [2, 1, 0], [2, 3, 4], [4, 3, 2], [0, 1, 2, 3], [3, 2, 1, 0], [4, 5, 6, 7]];
  const tonic = ((NOTES[pal[0]] || {}).name || 'Re').split(' ')[0];
  return useSong({ id: 'ear-' + m, title: MAQAM_AR[m], titleEn: `${MAQAM_NAME[m]}: single notes`, artist: '', part: 'Single notes', maqam: `${MAQAM_NAME[m]} on ${tonic}`,
    exercise: true, singleNotes: true, versions: [{ id: 'ear', name: 'Single notes', paced: true, lines: groups.map((g) => g.map((i) => pal[i]).filter(Boolean)) }] });
}
function openPathPractice() {
  const m = todayMaqam();
  if (store.get('learnMode') === 'ear') { const s = maqamEarSong(m); if (s) { setSong(s); go('#/echo'); } return; }
  const maq = SONGS.find((x) => x.id === 'maqamat'); setSong(maq); const v = maq.versions.find((x) => x.id === m); if (v) setVersion(v); go('#/lesson/1/slow');
}
// PATH_PRACTICE: the practice that fits his path, shown on Today and at the top of Practice
const FOR_YOUR_SONG = true;   // FOR_YOUR_SONG: see below
let drillReturn = null;   // LINE_HARD: the song line a hard-notes drill was opened from
const LINE_HARD = true;   // LINE_HARD: the song page marks the next line's hard notes (renderSong)
// PATH_PRACTICE's cards (Today's "Also today" and the card on top of Practice) were removed on 2026-12-12 (critique-2 menus F6/F7:
// they repeated Today's lesson); the path's steps are in Today's lesson, the maqam in Keep going. Kept as a no-op for renderPractice.
function renderPathPractice() {}
// LEARN_MODE: picking a way to learn (Today's card and Settings); today's plan is made again for it
function setLearnMode(m) {
  if (store.get('learnMode') === m) return;
  store.set('learnMode', m); store.set('guidedLesson', null);
  // .152 (the lead saw it over the Your practice card): no toast when the choice is made in the welcome (the choice is
  // marked there, and the sheet closes onto Today); Settings still says it
  if ($('#intro').hidden) toast(m === 'ear' ? 'By ear: hear it, then find it' : 'By notes: each note with its string and finger');
  if (!$('#home').hidden) renderHome();
  if (!$('#settingsView').hidden) renderSettings();
}
$$('#setLearn button').forEach(b => b.addEventListener('click', () => setLearnMode(b.dataset.m)));
const lessonView = LESSON_VIEW ? createLessonView({ $, store }) : null;
if (lessonView) lessonView.settings($('#setViewRow'), () => { if (!$('#lesson').hidden && step !== 'ear') { stopEverything(); renderLesson(); } });
// ---- bottom bar (design D, 2026-11-27): Today · Songs · Practice · Tune, icon and label, on the four main screens
const TAB_OF = { home: 'home', songsView: 'songs', practiceView: 'practice', tunerView: 'tuner' };
function showTabs(name) {
  const tab = TAB_OF[name], bar = $('#tabbar');
  bar.hidden = !tab; document.body.classList.toggle('has-tabs', !!tab); document.body.classList.toggle('in-lesson', name === 'lesson');   // TOAST_TOP
  if (!tab) return;
  store.set('tab', tab);
  for (const button of $$('#tabbar button')) {
    const active = button.dataset.tab === tab;
    button.classList.toggle('on', active);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
}
$$('#tabbar button').forEach((b) => b.addEventListener('click', () => go(b.dataset.tab === 'home' ? '#/' : '#/' + b.dataset.tab)));
const TRASH_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/></svg>';
async function removeMine(s) {
  if (!confirm(`Remove “${s.title}” and its recording from this phone?`)) return false;
  const id = s.id, open = song && song.id === id;
  await mySongs.remove(id); await mediaStore.remove(`${id}:upload`); removeSong(id);
  if (open) setSong(SONGS[0]);
  return true;
}
let exploreSampleTimer = 0;
function stopExploreSample() {
  if (!exploreSampleTimer) return;
  clearTimeout(exploreSampleTimer);
  exploreSampleTimer = 0;
  stopAll(); stopPlucks();
  $('#exploreListen').textContent = 'Listen to a sample';
}
$('#exploreListen').onclick = () => {
  if (exploreSampleTimer) { stopExploreSample(); return; }
  const target = goalSong(), ver = pickVersion(target);
  const line = linesOf(editedPass(target, ver, ver.passes[0], buildPass(ver.passes[0])).notes)[0]?.filter(n => !n.grace);
  if (!line?.length) return;
  const notes = line.filter(n => n.t - line[0].t < 6);
  const ac = audioCtx();
  const from = ac.currentTime + 0.06, base = notes[0].t;
  ac.resume().catch(() => {});
  if (plucksReady()) playPlucks(notes, from, base);
  else for (const n of notes) playNote(n.midi, from + n.t - base, n.dur, n.gain ?? .9);
  $('#exploreListen').textContent = 'Stop sample';
  exploreSampleTimer = setTimeout(stopExploreSample, (notes.at(-1).t - base + 2) * 1000);
};
const CONTINUE_PILL = true;   // CONTINUE_PILL: see below
function renderSongs() {
  $('#exploreCard').hidden = !store.get('exploring', false);
  if (!$('#exploreCard').hidden) loadPlucks();
  const box = $('#homeSongs'); box.innerHTML = '';
  // SONGS_R2 (2026-12-12, second-round critiques): one "Learning now" card with the screen's one gold button (the song he
  // played last, if it is under way, else the first under way), then the library as calm rows whose progress shows as
  // bowl ribs (as on the song page), then his own songs apart. CONTINUE_PILL (2026-12-11): a song in progress is one tap
  // from its lesson, from the card
  const last = store.get('lastSong', null), list = SONGS.filter((x) => !x.exercise || x.homeSong);
  if (CONTINUE_PILL && last) list.sort((a, b) => (b.id === last && !b.mine) - (a.id === last && !a.mine));
  const ribs = (done, n) => { const r = el('span', 'sl-ribs'); r.setAttribute('aria-hidden', 'true'); for (let k = 1; k <= n; k++) r.append(el('i', done(k) ? 'd' : '')); return r; };
  const searchRows = astraOn('SEARCH') ? [] : null;   // ASTRA_FEATURES.SEARCH (build 920)
  const panel = el('div', 'sl-list'), minePanel = el('div', 'sl-list sl-mine');
  let hero = null;
  for (const s of list) {
    const v = pickVersion(s), p = practisePass(s, v.passes.find((x) => x.id === store.get('pass.' + s.id)) || v.passes[0]);
    const n = linesOf(p.notes).length, isDone = (k) => prog.done(k, s, p);
    let done = 0; for (let k = 1; k <= n; k++) if (isDone(k)) done++;
    let nextL = 1; while (nextL <= n && isDone(nextL)) nextL++;
    if (CONTINUE_PILL && !hero && done && done < n && !s.homeSong) hero = { s, n, done, nextL, isDone };
    const card = el('button', 'song-card sl-row' + (done && !s.homeSong ? ' going' : ''));
    card.type = 'button';
    const count = s.homeSong ? `${s.versions.length} tunes` : done ? `${done}/${n}` : `${n} lines`;
    card.innerHTML = '<span class="sl-txt"><span class="sl-t"></span><span class="sl-sub"></span></span><span class="sl-side"></span><i class="sl-chev" aria-hidden="true">›</i>';
    const t = card.querySelector('.sl-t'); t.textContent = s.title; t.classList.toggle('latin', !/[؀-ۿ]/.test(s.title)); if (!t.classList.contains('latin')) t.dir = 'rtl';
    card.querySelector('.sl-sub').textContent = [s.mine ? '' : s.titleEn, s.homeSong || s.mine ? '' : s.artist, s.maqam && !s.homeSong ? familySaid(s) : '', s.mine ? `${n} lines` : ''].filter(Boolean).join(' · ');
    const side = card.querySelector('.sl-side'); side.textContent = s.mine && !done ? '' : count; side.classList.toggle('on', done > 0 && !s.homeSong);
    if (done && !s.homeSong) card.querySelector('.sl-txt').append(ribs(isDone, n));
    card.setAttribute('aria-label', `${s.title}${s.titleEn ? ', ' + s.titleEn : ''}${s.homeSong ? '' : done ? `, ${done} of ${n} lines learned` : `, ${n} lines`}`);
    card.addEventListener('click', () => { setSong(s); go('#/song'); });
    if (s.mine) {   // delete straight from the list (owner 2026-12-02: "a way to delete them faster"): one confirm
      const row = el('div', 'mine-row sl-mrow'), del = el('button', 'icon-btn mine-del sl-del', TRASH_ICON);
      del.type = 'button'; del.setAttribute('aria-label', 'Remove ' + s.title);
      del.addEventListener('click', async () => { if (await removeMine(s)) renderSongs(); });
      row.dataset.mine = '1'; row.append(card, del); minePanel.append(row);
    } else panel.append(card);
    if (searchRows) searchRows.push({row:s.mine ? card.parentElement : card, key:songTerms(s), owned:!!s.mine});
  }
  if (DESIGN_1222.START && !hero) {
    const fresh = list.filter((s) => !s.mine && !s.homeSong).map((s) => { const v = pickVersion(s), p = practisePass(s, v.passes.find((x) => x.id === store.get('pass.' + s.id)) || v.passes[0]), n = linesOf(p.notes).length, isDone = (k) => prog.done(k, s, p); let done = 0; for (let k = 1; k <= n; k++) if (isDone(k)) done++; return { s, n, done, nextL: 1, isDone }; });
    if (fresh.length && fresh.every((x) => !x.done)) hero = fresh.reduce((a, b) => (b.n < a.n ? b : a));
  }
  if (hero) {
    const { s, n, done, nextL, isDone } = hero;
    const h = el('div', 'sl-now'); h.id = 'songsNow';
    h.innerHTML = `<span class="sl-label">${done ? `Learning now · ${done} of ${n} lines learned` : `Start here · ${n} short line${n === 1 ? '' : 's'}`}</span><b class="sl-now-t"></b>`;
    const ht = h.querySelector('.sl-now-t'); ht.textContent = s.title; ht.classList.toggle('latin', !/[؀-ۿ]/.test(s.title));
    h.append(ribs(isDone, n));
    const go2 = el('button', 'btn primary wide sc-continue sl-go', done ? `Continue line ${nextL}` : 'Practice line 1'); go2.type = 'button';
    if (s.mine) go2.dataset.mine = '1';
    go2.addEventListener('click', () => {
      setSong(s);
      const line = Array.from({ length: lineCount() }, (_, i) => i + 1).find((q) => !prog.done(q)) ?? nextL;
      go(`#/lesson/${line}/${prog.get(line).slow ? 'time' : 'slow'}`);
    });
    h.append(go2); box.append(h);
  }
  const mk = el('button', 'song-card sl-row up-row sl-make'); mk.type = 'button';   // DESIGN_9: "Make a song" is the last row of My songs
  mk.innerHTML = '<span class="sl-plus" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 6v12M6 12h12"/></svg></span><span class="sl-txt"><b>Make a song</b><span class="sl-sub">From an oud video or audio file</span></span><i class="sl-chev" aria-hidden="true">›</i>';   // MAKE_ONE_LINE (fit builder 2026-12-12): "Make a song from a recording" wrapped at 320 px (an 85 px row); the second line says from what
  mk.addEventListener('click', () => go('#/upload'));
  if (panel.children.length) box.append(el('div', 'sl-head', `<span>All songs</span><span>${panel.children.length}</span>`), panel);
  const hasMine = minePanel.children.length > 0;
  minePanel.append(mk);
  if (hasMine) {   // DESIGN_9: export is a quiet row at the end of My songs
    const ex = el('button', 'song-card sl-row up-export-row', '<span class="sl-txt"><b>Export my songs</b><span class="sl-sub">One file with every song you made</span></span><i class="sl-chev" aria-hidden="true">›</i>'); ex.type = 'button';
    ex.addEventListener('click', exportAllUploads);
    minePanel.append(ex);
  }
  box.append(el('div', 'sl-head', '<span>My songs</span>'), minePanel);
  if (searchRows) songSearch(box, searchRows, panel, minePanel, mk);
  const wl = $('#wantedList'); wl.innerHTML = '';
  WANTED.forEach((w) => wl.append(el('div', 'wanted', `<bdi class="ar">${w.title}</bdi> <span class="muted">${w.artist || ''}</span>`)));
}
$('#goTuner').addEventListener('click', () => go('#/tuner'));
$('#goPath').addEventListener('click', () => startGuidedLesson());   // a finished lesson opens the song (startGuidedLesson)
// TODAY_ONE_SCREEN: all steps open in place; the song picker sets the song the lesson ends with (was on #/daily)
$('#homeAllSteps').addEventListener('click', () => { homeStepsOpen = !homeStepsOpen; renderHome(); });
$('#homeGoal').addEventListener('change', (e) => { store.set('lessonGoal', e.target.value); store.set('guidedLesson', null); renderHome(); });
$('#homeMaqamRow').addEventListener('click', () => { const maq = SONGS.find((x) => x.id === 'maqamat'), v = maq && maq.versions.find((x) => x.id === todayMaqam()); if (!maq) return; setSong(maq); if (v) setVersion(v); go('#/song'); });
$('#homePath').addEventListener('click', () => go('#/path'));
$('#homeFull').addEventListener('click', () => { store.set('fullLesson', dayKey()); store.set('guidedLesson', null); renderHome(); });   // WELCOME_BACK
// KNOW_THE_MAQAM (critique-2 menus F8: the quiz had no door): the quiz on today's maqam, from Practice
$('#goQuiz').addEventListener('click', () => quiz.start(todayMaqam()));
function pathNext() { return path.nextInfo(); }   // the learning path's next step (module-level `path`)
// practice tiles: each part of the app has one place on the home screen
const openExercise = (id) => { setSong(SONGS.find((x) => x.id === id)); go('#/song'); };
$('#goRisha').addEventListener('click', () => go('#/pace'));
$('#goWarm').addEventListener('click', () => openExercise('warmups'));
$('#goMaqam').addEventListener('click', () => openExercise('maqamat'));
$('#goDrills').addEventListener('click', () => openExercise('drills'));
$('#goSettings').addEventListener('click', () => go('#/settings'));
// My takes (Practice tab). Its handler was lost in c8fdc8c (2026-11-28) and the button did nothing until .20
// (owner, 2026-12-02); tools/lab/takes_button_test.cjs guards it.
$('#goTakes').addEventListener('click', () => openTakes());
$('#goSettingsTop').addEventListener('click', () => go('#/settings'));

// ------------------------------------------------------------------ DAILY PRACTICE
// About 10 minutes: tune, right hand (steady picking), left hand (warm-ups), then your song. A tick per item per
// day; the streak counts days with at least 3 of the 4 (owner, 2026-11-23: "my daily practice").
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// a day counts as played when he played anything (a lesson take, a warm-up or the risha trainer; tuning alone does not)
const playedOn = (d) => { const x = store.get('day.' + dayKey(d), null); return !!(x && (x.song || x.left || x.right)); };
// WEEK_STREAK (2026-12-11; off since .19, the owner: streaks are "very side stuff") was deleted 2026-12-12 (critique item 15):
// the 7-day strip and its streak count were never shown. git history has them.
function markDay(item) { const k = 'day.' + dayKey(), d = store.get(k, {}); if (!d[item]) { d[item] = Date.now(); store.set(k, d); } }
const goalSongs = () => SONGS.filter(s => !s.exercise);
function goalSong() {
  return goalSongs().find(s => s.id === store.get('lessonGoal', store.get('lastSong'))) || goalSongs()[0];
}
function guideSession() {
  const session = store.get('guidedLesson');
  if (session?.date !== dayKey() || !Array.isArray(session.items)) return null;
  const goal = goalSong();
  return session.items.some(item => item.song === goal.id && goal.hiddenVersions?.includes(item.version)) ? null : session;
}
// FIRST_DAYS (2026-12-11, the usability critique: a 16-tap maqam quiz and a rhythm score in Slowly on the day he said "I'm
// just starting"): the first 3 days he plays (a take, a warm-up or the risha trainer) have no maqam ear quiz in Today's lesson
// and no rhythm score in Slowly.
const FIRST_DAYS = 3;
function daysPlayed() {
  let n = 0;
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!k || !k.startsWith('oudcoach.day.')) continue; const d = store.get(k.slice(9), null); if (d && (d.song || d.left || d.right)) n++; } } catch (_) {}
  return n;
}
const firstDays = () => daysPlayed() < FIRST_DAYS;
function planForGoal() {
  const target = goalSong(), ver = pickVersion(target);
  const part = practisePass(target, ver.passes.find(p => p.id === store.get('pass.' + target.id)) || ver.passes[0]);
  const hasPractised = Object.keys(prog.all).some(k => goalSongs().some(s => k.startsWith(s.id + '/')) && Number.isInteger(Number(k.split('/').at(-1))));
  const level = store.get('played');
  const warmVersion = level === 'yes' ? 'four-fingers'
    : hasPractised || level === 'little' ? 'fingers' : 'open-strings';
  const weak = coach.hard.build();
  const evidence = store.get('lessonEvidence', {});
  // LEARN_MODE (js/learn-mode.js, the first builder): the maqam of the day for both paths; by ear, hear-then-find steps
  let items = planWithMode(planLesson({ song: target.id, version: ver.id, pass: part.id, lines: linesOf(part.notes).length,
    get: i => ({ ...prog.get(i, target, part), recent: evidence[[target.id, ver.id, part.id, i].join('/')] }), hasPractised: warmVersion !== 'open-strings',
    warmup: { song: 'warmups', version: warmVersion, pass: warmVersion },
    hard: weak ? { song: weak.id, version: 'hard', pass: 'hard' } : null }),
    { mode: store.get('learnMode', null), song: target, learned: maqamLearned, yesterday: earDue(target) || memYesterday() });   // TOMORROW_MEMORY
  // BY_EAR_GUIDE (critique B3 step A): "Yesterday's line from memory" is a due By ear review first (one blind round there)
  const due = earDue(target);
  if (due) items = items.map((it) => (it.memory === 'all' && it.song === due.song && String(it.section) === String(due.line)
    ? { ...it, mode: 'ear', memory: undefined, title: `Review line ${due.line} by ear`, reason: 'Play it blind, once. One slip is fine.' } : it));
  if (TODAY_FROM_PATH) items = fromPath(items, { target, ver, part, hasPractised });
  if (firstDays()) items = items.filter((it) => it.mode !== 'quiz');   // FIRST_DAYS: no maqam ear quiz yet
  // TUNE_FIRST (2026-12-11, the usability critique F2: the first lesson never tuned; with every string 45 cents flat Slowly
  // said "No mistakes!"): every Today's lesson starts in the tuner; the step ticks itself when every string has read green
  // once, and "Continue lesson" moves on without it (owner's daily practice, 2026-11-23: tune, right hand, left hand, song)
  if (TODAY_FROM_PATH && comeback()) items = comebackPlan(items);   // WELCOME_BACK
  if (TUNE_FIRST) items = [...items.filter((it) => it.mode === 'read'), { song: 'tuner', version: '', pass: '', mode: 'tune', section: 0, title: 'Tune your oud', reason: 'Pluck each string until it shows ✓.', minutes: 1 }, ...items.filter((it) => it.mode !== 'read')];   // a reading step (hold the oud) comes before tuning
  return items;
}
// TODAY_FROM_PATH (2026-12-12, teaching critique F2: "Today's steps come from the current stage"; decision 2026-11-23 "Daily
// practice follows its current stage"): Today's lesson starts with the path's next two steps of the current stage (a lesson
// or the risha trainer); the plan's own warm-up gives way to them. One maqam: from stage 2 on, the plan's other maqam steps
// give way to the stage's scale; in the first two stages (hold, open strings, risha, عجم) there is no half-flat maqam step.
// The song is a short "Hear it" until stage 3 unless he has already practised it (welcome "I can already play songs" starts
// at stage 3).
const TODAY_FROM_PATH = true;
function pathItem(s) {
  if (s.kind === 'read') return { song: 'read', version: s.id, pass: '', mode: 'read', section: 0, title: s.t, reason: s.d || 'A short read with pictures.', minutes: 1, path: s.id };
  if (s.kind === 'pace') return { song: 'pace', version: s.pat, pass: '', mode: 'pace', section: 0, title: s.t, reason: s.d || `In time at ${s.bpm} BPM.`, minutes: 2, path: s.id };
  const tgt = SONGS.find((x) => x.id === s.song); if (!tgt) return null;
  const v = s.ver ? selectableVersions(tgt).find((x) => x.id === s.ver) : pickVersion(tgt); if (!v) return null;
  const part = practisePass(tgt, v.passes[0]), n = linesOf(part.notes).length;
  const ok = (l) => (s.need === 'time' ? prog.done(l, tgt, part) : (prog.get(l, tgt, part).slow || 0) >= 1 || prog.done(l, tgt, part));
  const line = Array.from({ length: n }, (_, i) => i + 1).find((l) => !ok(l)) || 1;
  return { song: tgt.id, version: v.id, pass: part.id, mode: s.need === 'time' ? 'time' : 'slow', section: line,
    title: s.t, reason: s.d || (s.need === 'time' ? 'Play it with the beat.' : 'The coach waits for every note.'), minutes: s.need === 'time' ? 3 : 2, path: s.id };
}
// WELCOME_BACK (first-week critique F5, fix 4: "day 6 after two days away is identical to day 3 plus the quiz"): after two or
// more days without playing, Today offers a short lesson (tune, the path's first step, his line Slowly; no quiz) with "The
// full lesson" a tap away; DAY_COUNT: the header says which day of his playing this is
function lastPlayedAgo(now = new Date()) {
  for (let k = 1; k <= 60; k++) { const d = new Date(now); d.setDate(d.getDate() - k); if (playedOn(d)) return k; }
  return null;
}
const comeback = () => { const k = lastPlayedAgo(); return k != null && k >= 3 && store.get('fullLesson') !== dayKey() && !playedOn(new Date()); };
function comebackPlan(items) {
  const first = items.find((it) => it.song !== goalSong().id && it.mode !== 'quiz' && it.mode !== 'read');
  const line = items.find((it) => it.song === goalSong().id && (it.mode === 'slow' || it.mode === 'ear' || it.mode === 'listen'));
  return [first, line].filter(Boolean).map((it) => ({ ...it, minutes: Math.min(it.minutes || 2, 3) }));
}
const dayCount = () => daysPlayed() + (playedOn(new Date()) ? 0 : 1);
function fromPath(items, { target, ver, part, hasPractised }) {
  const stage = Math.max(0, Math.min(STAGES.length - 1, store.get('path.stage', 0)));
  const steps = path.nextSteps(2).map(pathItem).filter(Boolean);
  const same = (a, b) => a.song === b.song && a.version === b.version && a.mode === b.mode && String(a.section) === String(b.section);
  let rest = items.filter((it) => (steps.length ? it.song !== 'warmups' : true) && !steps.some((p) => same(p, it)));
  const stageMaq = path.stageMaqam(), pathMaq = steps.find((it) => it.song === 'maqamat');
  if (stage < 2) rest = rest.filter((it) => it.song !== 'maqamat');
  else if (pathMaq || stageMaq) rest = rest.filter((it) => it.song !== 'maqamat' || (it.version === (pathMaq ? pathMaq.version : stageMaq) && !(pathMaq && it.mode !== 'quiz')));
  rest = rest.map((it) => (it.song === 'maqamat' && /^Maqam of the day: /.test(it.title) ? { ...it, title: it.title.replace(/^Maqam of the day: (.+)$/, '$1 scale, Slowly') } : it));
  if (stage < 2 && !hasPractised) {
    rest = rest.filter((it) => it.song !== target.id && !it.memory);
    rest.push({ song: target.id, version: ver.id, pass: part.id, mode: 'listen', section: 1, title: 'Listen · line 1', reason: `Hear line 1 of ${target.title}. You play it yourself from stage 3 of your path.`, minutes: 1 });
  }
  return [...steps, ...rest];
}
// ---- TUNE_FIRST: the guided tuning step (the tuner screen with a bar: strings in tune so far, Continue lesson)
const TUNE_FIRST = true;
let tuneGuideTimer = 0;
function tuneGuideItem() { const s = guideSession(), it = s && s.items[s.index]; return it && it.mode === 'tune' ? it : null; }
function advanceTune(done) {
  clearInterval(tuneGuideTimer); const s = guideSession(); if (!s || !tuneGuideItem()) return;
  store.set('guidedLesson', { ...s, index: s.index + 1, ...(done ? {} : { helped: [...(s.helped || []), s.index] }) });
  openGuideStep(true);
}
// TODAY_FROM_PATH: a risha-trainer step of Today's lesson: a bar on top of the trainer (the step, Continue lesson); the step
// counts as done when the path ticks it (85% on time at its speed), else it is marked as helped
function renderPaceGuide() {
  const s = guideSession(), it = s && s.items[s.index], on = curScreen === 'paceView' && it && it.mode === 'pace';
  let bar = $('#paceGuide');
  if (!on) { if (bar) bar.hidden = true; return; }
  if (!bar) {
    bar = el('div', 'step-guide', '<p class="sg-msg" role="status"></p><button class="btn second" type="button" id="paceGuideNext">Continue lesson ›</button>');
    bar.id = 'paceGuide'; $('#paceView .bar').after(bar);
    $('#paceGuideNext').addEventListener('click', () => {
      const s2 = guideSession(), it2 = s2 && s2.items[s2.index]; if (!it2 || it2.mode !== 'pace') return;
      store.set('guidedLesson', { ...s2, index: s2.index + 1, ...(path.stepDone(it2.path) ? {} : { helped: [...(s2.helped || []), s2.index] }) });
      openGuideStep(true);
    });
  }
  bar.hidden = false;
  $('#paceGuide .sg-msg').textContent = `Lesson step ${s.index + 1} of ${s.items.length} · ${it.title}`;
}
function renderTuneGuide() {
  renderPaceGuide();
  clearInterval(tuneGuideTimer);
  let bar = $('#tuneGuide');
  if (curScreen !== 'tunerView' || !tuneGuideItem()) { if (bar) bar.hidden = true; return; }
  if (!bar) {
    bar = el('div', 'tune-guide', '<p class="tg-msg" role="status"></p><button class="btn second" type="button" id="tuneGuideNext">Continue lesson ›</button>');
    bar.id = 'tuneGuide'; $('#tunerView').append(bar);
    $('#tuneGuideNext').addEventListener('click', () => advanceTune(false));
  }
  bar.hidden = false; $('#tuneGuideNext').textContent = 'Continue lesson ›';
  let doneAt = 0;
  const tick = () => {
    if (curScreen !== 'tunerView' || !tuneGuideItem()) { clearInterval(tuneGuideTimer); return; }
    const all = $$('#tunerView .tstr').length || courses(), done = $$('#tunerView .tstr.tuned').length;
    $('#tuneGuide .tg-msg').textContent = done >= all ? 'Every string in tune ✓' : `Lesson step 1 · ${done} of ${all} strings in tune`;
    if (done >= all && !doneAt) { doneAt = Date.now(); $('#tuneGuideNext').textContent = 'Next step ›'; setTimeout(() => { if (curScreen === 'tunerView' && tuneGuideItem()) advanceTune(true); }, 1500); }
  };
  tick(); tuneGuideTimer = setInterval(tick, 400);
}
// TODAY_MERGED (2026-12-12, critique-2 menus F5: "Today's lesson" was the Today tab, a card on Practice and the #/daily page):
// the lesson plan lives on Today (all steps in place, the song picker); #/daily, and every Back or Pause that went there,
// opens Today
function renderDailyCard() {}
function renderDaily() { go('#/', true); }
function startGuidedLesson() {
  if (store.get('exploring', false)) store.set('exploring', false);
  const session = guideSession();
  if (session && session.index >= session.items.length) { setSong(goalSong()); go('#/song'); return; }
  if (!session) store.set('guidedLesson', { date: dayKey(), items: planForGoal(), index: 0 });
  openGuideStep(false);
}
// BY_EAR_GUIDE (critique B3 step A, 2026-12-12: Today's "Find line N by ear" opened Slowly's old by-ear mode, a third by-ear
// system): a song line's by-ear step opens the By ear step (#/lesson/<n>/ear); a maqam scale's (an exercise) stays in Slowly
const guideStepOf = (item, s = SONGS.find((x) => x.id === item.song)) => (item.mode === 'ear' ? (s && !s.exercise ? 'ear' : 'slow') : item.mode);
function currentGuideItem() {
  const session = guideSession(), item = session?.items[session.index];
  if (!item || item.song !== song.id || item.version !== version.id || item.pass !== pass.id ||
      String(item.section) !== String(lineNo) || guideStepOf(item, song) !== step ||
      $('#lesson').hidden) return null;
  return item;
}
function openGuideStep(autoplay) {
  const session = guideSession(), item = session?.items[session.index];
  if (!item) { go('#/', true); return; }   // TODAY_MERGED
  if (item.mode === 'pace') { path.openStep(item.path); return; }
  // a reading step (How to sit and hold): its guide opens over Today and the lesson moves on to the next step
  // SIT_NEXT (2026-12-12, overall critique item 7: the first minute ended in a text-only sheet with a grey Done): opened from
  // Today's lesson, the guide ends with the main button to the next step ("I'm sitting right · Next: tune ›")
  const readStep = () => { howtoNext = () => openGuideStep(false); path.openStep(item.path); howtoNext = null; };
  if (item.mode === 'read') { store.set('guidedLesson', { ...session, index: session.index + 1 }); if (curScreen === 'home') { renderHome(); readStep(); } else { go('#/', true); setTimeout(readStep, 400); } return; }   // TODAY_FROM_PATH: the risha trainer (renderPaceGuide adds the bar)
  if (item.mode === 'quiz') { quiz.start(item.version, true); return; }   // MAQAM_QUIZ (TWO PATHS): the ear quiz is its own screen
  if (item.mode === 'tune') { go('#/tuner', true); return; }   // TUNE_FIRST: renderTuneGuide adds the step's bar
  const target = item.song === 'hardnotes' ? coach.hard.build() : SONGS.find(s => s.id === item.song);
  const chosen = target && selectableVersions(target).find(v => v.id === item.version);
  if (!chosen) {
    store.set('guidedLesson', { ...session, index: session.index + 1 });
    openGuideStep(autoplay); return;
  }
  setSong(target); setVersion(chosen); setPass(item.pass);
  // EAR_REAL (TWO PATHS, the first builder; the owner: by ear "you play him a recording"): a by-ear "Hear line" step plays the
  // song's real recording when the version has one; the other steps keep his own choice
  if (item.learnMode === 'ear' && item.mode === 'listen' && !target.exercise && chosen.media) { realMode = true; useRealInListen = true; }
  autoGuided = autoplay;
  go('#/lesson/' + item.section + '/' + guideStepOf(item, target), true);   // BY_EAR_GUIDE
}
function guideResult(clean, retry) {
  const item = currentGuideItem();
  if (!item || focus) return false;
  const session = guideSession();
  if (clean) {
    const index = session.index + 1;
    store.set('guidedLesson', { ...session, index });
    const next = () => { clearTimeout(guideTimer); openGuideStep(true); };
    setActions([{ label: session.items[index] ? 'Continue lesson ›' : 'Finish lesson ✓', primary: true, fn: next, id: 'mainBtn' },
      { label: 'Pause lesson', fn: () => go('#/', true) }]);
    if (session.items[index]) guideTimer = setTimeout(next, 1800);
  } else {
    const moveOn = () => { clearTimeout(guideTimer); const s2 = guideSession(); store.set('guidedLesson', { ...s2, index: s2.index + 1, helped: [...(s2.helped || []), s2.index] }); openGuideStep(true); };
    // LOOP_GUIDE: in a guided lesson a take that is not right yet starts again by itself (1.5 s); a tap on either button wins
    const again = () => { clearTimeout(guideTimer); retry(); };
    if (guideMiss.i !== session.index) guideMiss = { i: session.index, n: 0 };
    guideMiss.n++;
    guideTimer = setTimeout(GUIDE_EXIT && guideMiss.n >= 3 && session.items[session.index + 1] ? moveOn : again, 1500);
    setActions([{ label: String(step) === 'time' ? 'Try again slower' : 'Try this step again', primary: true, fn: again, id: 'mainBtn' },
      ...(NEVER_STUCK ? [{ label: session.items[session.index + 1] ? 'Next step ›' : 'Finish lesson ✓', fn: moveOn, id: 'nextStepBtn' }]
        : [{ label: 'Pause lesson', fn: () => go('#/', true) }])]);   // with Next step, Back (‹) is the pause: it returns to Today
  }
  return true;
}

// ---- MAQAM_QUIZ (TWO PATHS, the first builder): "Which maqam is this?" Five short phrases (the maqam's first four notes up
// and back), two choices (today's maqam and a basic one; three once two are learned); right / that was ... ; a score
const quiz = {
  m: null, guided: false, k: 0, right: 0, answer: null, choices: [],
  start(m, guided = false) { this.m = m; this.guided = guided; this.k = 0; this.right = 0; this.saved = false; this.next(); go('#/quiz'); },
  next() {
    const maq = SONGS.find((x) => x.id === 'maqamat'), others = MAQAM_ORDER.filter((x) => x !== this.m && maq.versions.some((v) => v.id === x));
    const known = others.filter(maqamLearned), pool = (known.length ? known : others.slice(0, 4));
    const day = dayNumber() + this.k;
    this.choices = [this.m, pool[day % pool.length]];
    if (known.length >= 2) this.choices.push(pool[(day + 1) % pool.length]);
    this.choices = [...new Set(this.choices)].sort(() => Math.random() - .5);
    this.answer = Math.random() < .6 ? this.m : this.choices.find((x) => x !== this.m);
    this.done = false;
  },
  phrase(m) {
    const v = SONGS.find((x) => x.id === 'maqamat').versions.find((x) => x.id === m), up = v.lines[0];
    return [...up, ...up.slice(0, -1).reverse()].map((k) => NOTES[k]).filter(Boolean);
  },
  play() {
    const ac = audioCtx(); ac.resume?.(); const t0 = ac.currentTime + .05;
    this.phrase(this.answer).forEach((n, i) => playNote(n.midi, t0 + i * .42, .7));
  },
  render() {
    if (!this.m) { this.m = todayMaqam(); this.k = 0; this.right = 0; this.next(); }
    const dots = $('#qzDots'); dots.replaceChildren();
    for (let i = 0; i < 5; i++) dots.append(el('i', i < this.k ? 'done' : i === this.k ? 'on' : ''));
    const end = this.k >= 5;
    $('#qzPlay').hidden = end;
    // after five: how far he is from "learned" (2 passed quizzes, the scale clean on 2 days)
    const passes = (store.get('maqamQuiz', {})[this.m] || []).filter((s) => s >= 4).length + (end && this.right >= 4 && !this.saved ? 1 : 0);
    const days = (store.get('maqamClean', {})[this.m] || []).length;
    $('#qzSub').textContent = end ? `To learn ${MAQAM_NAME[this.m]}: quiz passed ${Math.min(passes, 2)} of 2 · its scale clean on ${Math.min(days, 2)} of 2 days.`
      : 'Tap to hear it. Hear it again as often as you like.';
    $('#qzQ').textContent = end ? (this.right >= 4 ? `${this.right} of 5. You know ${MAQAM_NAME[this.m]} by ear.` : `${this.right} of 5. Hear ${MAQAM_NAME[this.m]} again tomorrow.`) : 'Which maqam is this?';
    const box = $('#qzChoices'); box.replaceChildren();
    if (!end) for (const c of this.choices) {
      const b = el('button', 'qz-choice', `<bdi class="ar">${MAQAM_AR[c]}</bdi><small>${MAQAM_NAME[c]}</small>`); b.type = 'button';
      b.addEventListener('click', () => this.pick(c, b)); box.append(b);
    }
    $('#qzFb').textContent = ''; $('#qzFb').className = 'qz-fb';
    const nb = $('#qzNext'); nb.hidden = !end;
    nb.textContent = end && this.guided && guideSession()?.items[guideSession().index + 1] ? 'Continue lesson ›' : end ? 'Done' : 'Next ›';
  },
  pick(c, b) {
    if (this.done) return; this.done = true;
    const ok = c === this.answer; if (ok) this.right++;
    $$('#qzChoices .qz-choice').forEach((x) => x.classList.add('off'));
    b.classList.remove('off'); b.classList.add(ok ? 'ok' : 'bad');
    const fb = $('#qzFb'); fb.className = 'qz-fb ' + (ok ? 'ok' : 'bad');
    fb.textContent = ok ? `Right: ${MAQAM_NAME[c]}.` : `That was ${MAQAM_NAME[this.answer]}. Listen to it once more.`;
    const nb = $('#qzNext'); nb.hidden = false; nb.textContent = this.k >= 4 ? 'See your score' : 'Next ›';
  },
};
$('#qzPlay').addEventListener('click', () => quiz.play());
$('#qzNext').addEventListener('click', () => {
  if (quiz.k < 5 && quiz.done) { quiz.k++; if (quiz.k < 5) quiz.next(); else { const q = store.get('maqamQuiz', {}); q[quiz.m] = [...(q[quiz.m] || []), quiz.right].slice(-10); store.set('maqamQuiz', q); quiz.saved = true; dayLog((d) => { d.quiz[quiz.m] = Math.max(d.quiz[quiz.m] || 0, quiz.right); });   /* DAY_LINE */ } quiz.render(); return; }
  if (quiz.k >= 5) {
    const s = guideSession(), item = s?.items[s.index];
    if (quiz.guided && item?.mode === 'quiz') { store.set('guidedLesson', { ...s, index: s.index + 1 }); quiz.m = null; openGuideStep(true); return; }
    quiz.m = null; if (fromApp && history.length > 1) history.back(); else go('#/', true);   // KNOW_THE_MAQAM: back where it was opened
  }
});

// ------------------------------------------------------------------ SONG: the path
const EX_TILE = { warmups: 'Left hand', drills: 'Drills', maqamat: 'The 8 maqamat' };   // U9: the Practice tiles' names
// The maqam card (owner, 2026-11-27; docs/memory/teaching-and-ui/oud-teaching.md): the song's maqam, its home note (tonic), and every
// note of this version on the neck at its real place, the home notes in brass. Teachers teach a maqam, then songs in it.
const SOLFA = { do: 0, re: 2, mi: 4, fa: 5, sol: 7, la: 9, si: 11 };
function renderMaqamCard() {
  const box = $('#maqamCard'), notes = editedPass(song, version, version.passes[0], practisePass(song, version.passes[0])).notes;
  const m = /\bon (Do|Re|Mi|Fa|Sol|La|Si)([♭♯#]?)(?![A-Za-z])/i.exec(song.exercise ? '' : song.maqam || '');
  const tonicPc = SHOW.HOME_MI ? (m ? homePcOf(song.maqam) : notes.length ? (Math.round(notes[0].midi * 2) / 2) % 12 : null)
    : m ? (SOLFA[m[1].toLowerCase()] + (m[2] === '♭' ? 11 : m[2] ? 1 : 0)) % 12 : notes.length ? Math.round(notes[0].midi) % 12 : null;
  const atHome = (n) => (SHOW.HOME_MI ? isHomePc(n.midi, tonicPc) : Math.round(n.midi) % 12 === tonicPc);
  const name = song.id === 'maqamat' ? version.name : maqamSaid(song);
  if (!notes.length || tonicPc == null || !name || /^\d|,/.test(name)) { box.hidden = true; return; }
  const seen = new Map();
  for (const n of notes) if (n.string && !n.under && !seen.has(n.string + ':' + n.midi)) seen.set(n.string + ':' + n.midi, n);
  let dots = '';
  for (const n of seen.values()) {
    const x = n.finger ? neckX(n.midi, n.string) : NECK.nut + 16, y = neckY(n.string), home = atHome(n);
    dots += `<circle class="${home ? 'mhome' : 'mnote'}" cx="${x.toFixed(1)}" cy="${y}" r="${home ? 8 : 6}"/>`;
  }
  const tonic = [...seen.values()].find(atHome);
  box.hidden = false;
  box.innerHTML = `<div class="mc-head"><b>${arSpan(name)}</b>${tonic ? `<span>home note <bdi class="ar">${tonic.ar}</bdi></span>` : ''}</div>` +
    `<div class="neck mc-neck">${neckSVG(null).replace('</svg>', dots + '</svg>')}</div>` +
    `<div class="mc-foot">${seen.size} notes of this ${song.exercise ? 'scale' : 'song'} on your oud · the big dot is the home note</div>`;
  // teachers teach a maqam, then songs in it: link the scale and the songs both ways
  const fam = (s) => (/^([A-Za-z]+)/.exec(s || '') || [])[1];
  const maq = SONGS.find((x) => x.id === 'maqamat');
  if (song.id === 'maqamat') {
    const songs = SONGS.filter((x) => !x.exercise && !maybeMaqam(x) && fam(x.maqam) && fam(x.maqam).toLowerCase() === version.id);
    if (songs.length) {
      const row = el('div', 'mc-links', '<span>Songs in this maqam</span>');
      songs.forEach((x) => { const b = el('button', 'mc-link', `<bdi class="ar">${escH(x.title)}</bdi> ›`); b.type = 'button'; b.addEventListener('click', () => { setSong(x); go('#/song'); }); row.append(b); });
      box.append(row);
    }
  } else if (maq && fam(song.maqam)) {
    const v = maq.versions.find((x) => x.id === fam(song.maqam).toLowerCase());
    if (v) {
      const b = el('button', 'mc-link', `Practice the ${fam(song.maqam)} scale ›`); b.type = 'button';
      b.addEventListener('click', () => { setSong(maq); setVersion(v); go('#/song'); });
      const row = el('div', 'mc-links'); row.append(b); box.append(row);
    }
  }
}
let pendingWatch = false;
let useRealInListen = store.get('useReal', true);
let realMode = store.get('realMode', false);
const OWN_TRACKS = {
  'hob-eih:main:p1': 'media/hob-eih-my-oud.m4a',
  'ahib-al-lail:solo:p1': 'media/ahib-al-lail-my-oud.m4a',
  'hob-min-tihib:player-1:p1': 'media/hob-min-tihib-my-oud.m4a',
};
const ownTrack = () => OWN_TRACKS[song.id + ':' + version.id + ':' + pass.id];
const computerComparison = () => !!ownTrack() && song.id !== 'ahib-al-lail';
function playbackMode() {
  if (realMode && useRealInListen && version.media) return 'player';
  if (ownTrack() && (!computerComparison() || store.get('myOudPlayback', true))) return 'oud';
  return useRealInListen && version.media && !ownTrack() ? 'player' : null;
}
// The players' recordings the notes were measured from, built into the site (owner, 2026-11-28: "upload the players
// audio files to the public site, that's the purpose of it"; to be removed before the site is shared). Tuned to
// standard pitch like the gate's copy, same length; files in media/. A copy he loads himself still wins.
const BUILT_IN_MEDIA = new Set(['hob-eih-player-4', 'ahib-al-lail-solo', 'hob-min-tihib-player-1', 'motashabiha']);   // Upload 1 removed 2026-11-29 (owner)
const builtInMedia = (v) => (v && v.media && BUILT_IN_MEDIA.has(v.media.file) ? `media/${v.media.file}.m4a` : null);
async function hasSavedMedia(s = song, v = version) {
  if (!v || !v.media) return false;
  if (builtInMedia(v)) return true;
  const r = (await mediaStore.get(`${s.id}:${v.id}`)) || (await mediaStore.get(`file:${v.media.file}`));
  return !!(r && r.blob);
}
function primaryMediaVer(s = song) {
  return !s.exercise ? (s.versions.find((v) => v.id === BEST[s.id] && v.media) || s.versions.find((v) => v.media)) : null;
}
function renderSong() {
  const title = el('bdi', /[؀-ۿ]/.test(song.title) ? 'ar' : ''); title.textContent = song.title;   // a Latin name (an upload) in the UI font
  $('#svTitle').replaceChildren(title);
  renderMaqamCard();
  // SONG_R2: the versions. A song's version is a choice made once, so it lives in the song's ⋯ sheet, with a Version row on
  // the page that opens it (2026-11-22: versions must stay findable on the song screen); a scale or drill shows its
  // choices on the page, because there they are the content (which maqam, which drill)
  const vc = $('#verChips'); vc.innerHTML = '';
  vc.classList.toggle('wrap', !!song.exercise);
  const vLabel = song.versionLabel || 'Version';
  $('#verLabel').textContent = vLabel; $('#svVerHead').textContent = vLabel;
  $('#svVerVal').textContent = version.name + (version.passes.length > 1 ? ' · ' + pass.title : '');
  { const vb = $('#svVer'), host = song.exercise ? $('#svExVer') : $('#svMore .sheet-scroll');
    if (vb.parentElement !== host) host.prepend(vb);
    $('#svVerRow').hidden = Boolean(song.exercise); $('#svVerHead').hidden = Boolean(song.exercise); }
  $('#verAbout').hidden = !song.exercise; $('#verAbout').innerHTML = song.exercise ? arSpan(version.about || '') : '';
  const mediaVer = primaryMediaVer(song);
  const realChipActive = !!(mediaVer && realMode && version.media);
  const rank = (v) => (v.id === BEST[song.id] ? 0 : v.id === 'original' ? 1 : 2);
  const choices = selectableVersions(song);
  const shown = choices.filter((v) => !v.more || v === version).sort((a, b) => rank(a) - rank(b));
  vc.classList.toggle('short-list', !song.exercise && shown.length <= 2);
  vc.classList.toggle('vchips', !!song.exercise); vc.classList.toggle('sg-vchips', !!song.exercise); vc.classList.toggle('ver-list', !song.exercise);
  if (!song.exercise) versionRows(vc, () => renderSong());   // U4 + V5: the same list as the lesson's sheet
  else {
  const makeRealChip = () => {
    const rb = el('button', 'vchip real-ver' + (realChipActive ? ' on' : ''), 'Recording');
    rb.type = 'button'; rb.setAttribute('aria-pressed', String(realChipActive));
    rb.addEventListener('click', async () => {
      if (!version.media) setVersion(mediaVer);
      realMode = true; useRealInListen = true;
      store.set('realMode', true); store.set('useReal', true);
      real.forget(); renderSong();
      if (await hasSavedMedia(song, version)) toast('Recording, with the notes on top', 4000);
      else { pendingWatch = false; toast(`Choose ${version.media.file} from your files or photos to practice with the real recording.`, 4500); $('#realFile').click(); }
    });
    return rb;
  };
  let addedReal = false;
  shown.forEach((v) => {
    const on = v === version && !realChipActive;
    const b = el('button', 'vchip' + (on ? ' on' : ''), `${escH(v.name)}${v.id === BEST[song.id] ? ' <i>★ best</i>' : v.id === 'original' ? ' <i>real song</i>' : ''}`);
    b.type = 'button'; b.setAttribute('aria-pressed', String(on));
    b.addEventListener('click', () => {
      realMode = false; useRealInListen = false;
      store.set('realMode', false); store.set('useReal', false);
      setVersion(v); real.forget(); renderSong();
      if (!song.exercise) toast(`${v.name}: ${v.about}`, 4500);
    });
    vc.append(b);
    if (mediaVer && !addedReal && v.id === BEST[song.id]) { vc.append(makeRealChip()); addedReal = true; }
  });
  if (mediaVer && !addedReal) vc.prepend(makeRealChip());
  const hidden = choices.filter((v) => v.more && v !== version).length;
  if (hidden) { const m = el('button', 'vchip more', `+${hidden} more`); m.type = 'button'; m.addEventListener('click', () => { $('#svMore').hidden = true; openSettings(); }); vc.append(m); }
  }
  const seg = $('#passSeg'); seg.innerHTML = '';
  seg.hidden = version.passes.length < 2;
  version.passes.forEach((p) => {
    const b = el('button', p.id === pass.id ? 'on' : '', escH(p.title)); b.type = 'button';
    b.addEventListener('click', () => { setPass(p.id); renderSong(); });
    seg.append(b);
  });
  const box = $('#path'); box.innerHTML = '';
  const nxt = nextLine(), start = $('#svContinue'), n = lineCount();
  const readyJoin = !song.exercise && linesOf(pass.notes).findIndex((_, i) =>
    i > 0 && i + 1 <= (nxt === 'all' ? n : nxt) &&
    prog.done(i) && prog.done(i + 1) && !prog.done('join-' + i));
  // SONG_V3: the line he tapped (this song and part only), else the join that is ready, else the next line
  const sel = svSel && svSel.k === `${song.id}|${version.id}|${pass.id}` && (svSel.l === 'all' || svSel.l <= n || (joinedAfter(svSel.l) && joinedAfter(svSel.l) < n))
    ? svSel.l : readyJoin > 0 ? 'join-' + readyJoin : nxt;
  const joining = joinedAfter(sel);
  start.hidden = Boolean(song.exercise);
  // an upload's part is already "Whole recording" (it read "Whole whole recording" until .32)
  const whole = /^whole /i.test(song.part) ? song.part : 'Whole ' + song.part.toLowerCase();
  start.textContent = joining ? 'Practice the join' : sel === 'all' ? 'Play the ' + whole.toLowerCase() : 'Practice line ' + sel;
  start.onclick = () => { svSel = null; if (TRAIN_AUTO && !currentGuideItem() && loopOn()) { lessonListen.handsFree = `${song.id}|${version.id}|${pass.id}|#/lesson/${sel}/listen`; go(`#/lesson/${sel}/listen`); } else go(`#/lesson/${sel}`); };   // TRAIN_AUTO
  // the card: which line, where he is with it, its notes, the one gold button
  $('#svNext').hidden = Boolean(song.exercise);
  let learned = 0; for (let k = 1; k <= n; k++) if (prog.done(k)) learned++;
  $('#svNextT').textContent = joining ? `Lines ${joining} + ${joining + 1}` : sel === 'all' ? whole : `Line ${sel}`;
  $('#svNextK').textContent = joining ? '· join them' : sel === 'all'
    ? (nxt === 'all' ? '· every line learned' : '· once you know the lines') : sel === nxt ? '· next to learn' : prog.done(sel) ? '· learned ✓' : '· still to learn';
  $('#svProgTxt').textContent = song.exercise ? '' : `${learned} of ${n} learned`;
  $('#svLinesLabel').textContent = n > 8 && typeof sel === 'number' ? `Line ${sel} of ${n}` : 'Lines';
  // SONG_R2 hero: the name, then who and the maqam on one quiet line (no pill: it is not a button)
  // U9 (fix round): an exercise page is titled as its Practice tile, its Arabic name under it; a maqam's home note in Arabic
  const heroT = (song.exercise && EX_TILE[song.id]) || song.title;
  $('#svHeroT').textContent = heroT; $('#svHeroT').classList.toggle('latin', !/[؀-ۿ]/.test(heroT));   // LATIN_TITLE (.164)
  $('#svHeroT').classList.toggle('long', heroT.length > 14); $('#svHeroT').classList.toggle('xlong', heroT.length > 24);   // R9
  $('#svHeroMaq').textContent = song.exercise && EX_TILE[song.id] ? [song.title, song.id === 'maqamat' ? song.artist : ''].filter(Boolean).join(' · ')
    : [song.titleEn && song.titleEn !== song.title ? song.titleEn : '', song.artist, song.exercise ? '' : maqamSaid(song), rhythmSaid(song)].filter(Boolean).join(' · ');   // RHYTHM, RHYTHM_2: an upload's rhythm when sure
  { const ln = sel === 'all' ? null : linesOf(pass.notes)[sel - 1];
    svLine = sel; { const sl = $('#svHearSlow'); sl.hidden = typeof sel !== 'number'; sl.setAttribute('aria-label', `Hear line ${sel} slower`); }   // SLOW_LINE
    const preview = $('#svNextNotes');
    preview.dir = joining ? 'ltr' : 'rtl'; preview.classList.toggle('join-help', !!joining);
    preview.textContent = joining ? 'The end of one line into the start of the next.' : ln ? groupsOf(ln.filter((x) => !x.grace)).map((g) => g.ar).join(' ') : sel === 'all' ? `All ${n} lines in one go.` : '';
    if (sel === 'all') preview.dir = 'ltr';
    // LINE_HARD (2026-12-11; Rocksmith's "loop the hard bit"): the notes of this line he often misses are marked, and one
    // link drills just them before the line
    let hl = $('#svHardLink'); if (!hl) { hl = el('button', 'sg-link sg-hard'); hl.id = 'svHardLink'; hl.type = 'button'; preview.after(hl); }
    const hard = LINE_HARD && !joining && ln && !song.exercise ? [...new Set(ln.filter((x) => !x.grace).map((x) => x.key))].filter((k) => coach.hard.score(k) >= 1) : [];
    $('#songView').classList.toggle('s1222', DESIGN_1222.SONG);
    if (hard.length) {
      preview.innerHTML = groupsOf(ln.filter((x) => !x.grace)).map((g) => (hard.includes(g.key) ? `<mark class="hardn">${g.ar}</mark>` : g.ar)).join(' ');
      hl.textContent = `Practice ${hard.map((k) => NOTES[k].ar).join(' ')} first ›`; hl.hidden = false;
      hl.onclick = () => { drillReturn = { song, version, pass: pass.id, line: sel }; coach.hard.open(hard); };
    } else hl.hidden = true;
    if (DESIGN_1222.SONG && ln) preview.innerHTML = groupsOf(ln.filter((x) => !x.grace)).map((g) => { const z = g.notes[g.notes.length - 1]; return `<span class="ng${hard.includes(g.key) ? ' hardn' : ''}" data-t="${g.notes[0].t}" data-e="${z.t + Math.max(0.12, z.dur || 0.3)}">${g.ar}${sfHTML(g)}</span>`; }).join(' '); }
  $('#svScale').hidden = $('#maqamCard').hidden; $('#svScaleName').textContent = song.id === 'maqamat' ? version.name : maqamSaid(song);
  // SONG_R2 ribs: one slim segment per line, like the ribs of the oud's bowl. Pearl = the line shown in the card, green =
  // learned (two tones, as a bowl's ribs alternate), a + between two learned lines = their join (JOIN_CHIPS)
  box.classList.toggle('long', n > 8);
  linesOf(pass.notes).forEach((line, k) => {
    const l = k + 1, done = prog.done(l);
    const rib = el('button', 'sg-rib' + (done ? ' done' : '') + (done && l % 2 === 0 ? ' alt' : '') + (l === nxt ? ' next' : '') + (l === sel ? ' sel' : ''), `<b>${l}</b>${done ? '<i aria-hidden="true">✓</i>' : ''}`);
    rib.type = 'button'; rib.setAttribute('role', 'listitem'); rib.setAttribute('aria-pressed', String(l === sel));
    rib.setAttribute('aria-label', `Line ${l}${done ? `, learned ${starStr(prog.stars(l))}` : ''}${l === nxt ? ', next to learn' : ''}`);
    // EXERCISE_ROW (2026-12-11): on an exercise there is no card, so a line opens its lesson at once (Listen first)
    rib.addEventListener('click', () => { if (song.exercise) { svSel = null; go(`#/lesson/${l}`); return; } svSel = { k: `${song.id}|${version.id}|${pass.id}`, l }; renderSong(); });
    box.append(rib);
    if (JOIN_CHIPS && !song.exercise && l < n && done && prog.done(l + 1)) {
      const j = 'join-' + l, jd = prog.done(j);
      const jb = el('button', 'sg-join' + (jd ? ' done' : '') + (sel === j ? ' sel' : ''), jd ? '✓' : '+'); jb.type = 'button';
      jb.setAttribute('role', 'listitem'); jb.setAttribute('aria-pressed', String(sel === j)); jb.setAttribute('aria-label', `Lines ${l} and ${l + 1} together${jd ? ', done' : ''}`);
      jb.addEventListener('click', () => { svSel = { k: `${song.id}|${version.id}|${pass.id}`, l: j }; renderSong(); });
      box.append(jb);
    }
  });
  // playing the whole part yourself (SONG_CLEAN: listening to it is the player; PLAYING it comes once the lines are learned)
  { const wr = $('#svWhole');
    $('#svWholeT').innerHTML = `Play the ${escH(whole.toLowerCase())} yourself${nxt === 'all' ? ' <em>next</em>' : ''}`;
    $('#svWholeS').textContent = `Once you know the lines · all ${n} in one go`;
    $('#svWholeV').textContent = prog.done('all') ? starStr(prog.stars('all')) : '';
    wr.onclick = () => go('#/lesson/all'); }
  const ag = $('#svAgain'); ag.hidden = !(READ_AGAIN && song.mine && song.versions[0].media);
  ag.onclick = async () => {
    if (!confirm(`Update the notes of “${song.title}”? Your recording${readKeepsOn() ? ' and your corrections stay' : ' stays'}.`)) return;
    if (upload.busy()) { toast('Another recording is being read. Try again when it is ready.', 4000); return; }
    if (await upload.readAgain(song.id)) go('#/upload'); else toast('The recording of this song is not on this phone.');
  };
  renderMoveRow();   // SONG_MOVE
  const rn = $('#svRename'); rn.hidden = !song.mine;   // UP_NAME
  rn.onclick = async () => { if (await renameMine(song)) { addSong(song); renderSong(); } };
  const rm = $('#svRemove'); rm.hidden = !song.mine;
  rm.onclick = async () => { if (await removeMine(song)) { $('#svMore').hidden = true; go('#/songs', true); } };
  renderWatchEntry(); renderSongPlayer();
  // FIRST_ACTION (usability F8): an upload's Compare card never pushes "Practice line 1" down: it is a fold under the card
  $('#svCheck').hidden = !song.mine;
  if (song.mine) placeComparison($('#songCompareSlot'), song, version, pass, fullPassNotes());
  const selectedLine = box.querySelector('.sel');
  if (selectedLine && box.scrollWidth > box.clientWidth) {
    const row = selectedLine.getBoundingClientRect(), strip = box.getBoundingClientRect();
    if (row.left < strip.left + 24 || row.right > strip.right - 24) box.scrollLeft += row.left - strip.left - (strip.width - row.width) / 2;
  }
}
// SONG_MOVE (2026-12-14, the owner): a song he made can be moved 3 half steps down to 3 up from its ⋯ Song options at any
// time, and set back to "As read" (js/my-songs.js moveMine: always from the song as read, so moves never add up)
async function renderMoveRow() {
  const row = $('#svMove'), me = song;
  if (!song.mine) { row.hidden = true; return; }
  let ch = null; try { ch = await moveChoices(song, NOTES); } catch (_) {}
  if (song !== me) return;
  if (!ch || ch.ok.length < 2) { row.hidden = true; return; }
  const k = ch.now, hs = (x) => `${Math.abs(x)} half step${Math.abs(x) === 1 ? '' : 's'}`;
  const next = (d) => { for (let j = k + d; Math.abs(j) <= 3; j += d) if (ch.ok.includes(j)) return j; return null; };
  const mv = (d, sign, words) => { const b = el('button', 'up-mv', sign), j = next(d); b.type = 'button'; b.setAttribute('aria-label', words); b.disabled = j == null;
    b.addEventListener('click', async () => { if (j == null || row.dataset.busy) return; row.dataset.busy = '1';
      try { const out = await moveMine(me, j, NOTES); if (!out) { toast('The song could not be moved. Try again.', 3500); return; }
        addSong(out); if (song === me) { setSong(out); renderSong(); } } catch (_) { toast('The song could not be moved. Try again.', 3500); }
      finally { delete row.dataset.busy; } }); return b; };
  const val = el('div', 'up-mv-val', `<b>Move the song</b><small>${k ? `${hs(k)} ${k > 0 ? 'up' : 'down'}` : 'As read'}</small>`); val.setAttribute('aria-live', 'polite');
  row.replaceChildren(mv(-1, '−', 'Move the song down'), val, mv(1, '+', 'Move the song up'));
  row.hidden = false;
}
// SONG_R2: the ⋯ sheet, the Version row that opens it, and the bar title that appears once the big title scrolls away
$('#svMoreBtn').addEventListener('click', () => { $('#svMore').hidden = false; });
$('#svVerRow').addEventListener('click', () => { $('#svMore').hidden = false; });
$('#svRecRow').addEventListener('click', () => { $('#svMore').hidden = true; openSettings(); });
// NOTE_SHEET (2026-12-13): "Download note sheet", a PNG of this version's lines (js/note-sheet.js, loaded on the first tap).
// SHEET_SAVE (2026-12-13, audit 15 item 1): the tap closes Song options and opens a preview sheet; the pictures are built
// there, and its one "Save or share" button calls navigator.share on the READY files inside its own tap (iPhone Safari
// refuses a share that comes after an await), all the pages in one call; a download where files cannot be shared.
let nsFiles = null, nsGen = 0, nsUrls = [];
const nsClear = () => { nsUrls.forEach((u) => URL.revokeObjectURL(u)); nsUrls = []; nsFiles = null; };
$('#svSheet').addEventListener('click', async () => {
  const gen = ++nsGen, pics = $('#nsPics'), save = $('#nsSave'), title = song.title;
  nsClear(); $('#svMore').hidden = true;
  pics.replaceChildren(el('p', 'ns-wait', 'Making the picture…')); pics.firstChild.setAttribute('role', 'status');
  save.disabled = true; save.textContent = 'Save or share'; $('#nsPrev').hidden = false;
  try {
    const { buildNoteSheet, saveFiles } = await import('./note-sheet.js');
    const { files } = await buildNoteSheet({ song, version, pass, refHz: refHz() });
    if (gen !== nsGen || $('#nsPrev').hidden) return;   // closed (or opened again) while it was being made
    nsFiles = { files, title, saveFiles };
    pics.replaceChildren(...files.map((f, i) => { const im = el('img', 'ns-pic'); const u = URL.createObjectURL(f); nsUrls.push(u);
      im.src = u; im.alt = files.length > 1 ? `Note sheet, page ${i + 1} of ${files.length}` : 'Note sheet'; return im; }));
    save.textContent = files.length > 1 ? `Save or share ${files.length} pages` : 'Save or share';
    save.disabled = false;
  } catch (e) { noteErr(e, 'note sheet'); if (gen === nsGen) pics.replaceChildren(el('p', 'ns-wait', 'The note sheet could not be made')); }
});
$('#nsSave').addEventListener('click', () => {   // nothing awaited before saveFiles: the share must start inside this tap
  if (!nsFiles) return;
  const { files, title, saveFiles } = nsFiles;
  saveFiles(files, title).then((r) => {
    if (r.how === 'cancel') return;
    $('#nsPrev').hidden = true;
    if (r.how === 'download') toast(r.files.length > 1 ? `Note sheet saved: ${r.files.length} pages` : 'Note sheet saved');
  }).catch((e) => { noteErr(e, 'note sheet'); toast('The note sheet could not be saved'); });
});
new MutationObserver(() => { if ($('#nsPrev').hidden) { nsGen++; nsClear(); } }).observe($('#nsPrev'), { attributes: true, attributeFilter: ['hidden'] });
if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { $('#songView .sg-bar').classList.toggle('scrolled', !e.isIntersecting && !$('#songView').hidden); }, { rootMargin: '-56px 0px 0px 0px' }).observe($('#svHeroT'));
const comparisonPanel = $('#comparePanel');
const comparison = createComparison(comparisonPanel, () => {
  stopExploreSample();
  svGap++; $('#svAudio').pause();
  $('#svPlayer').classList.remove('playing');
  $('#svPlay').setAttribute('aria-label', 'Play the song');
  stopAll();
});
let comparisonContext = null;
let svGap = 0;   // LOOP_GAP: bumped by anything that stops the song player, so a waiting loop restart never fires (bug review B1)
function clearComparison() {
  if (!comparisonContext) return;
  comparisonContext = null;
  comparison.close();
  comparisonPanel.hidden = true;
}
async function placeComparison(host, selected, ver, part, chart, excerpt = null) {
  if (comparisonContext?.host === host && comparisonContext.part === part) return;
  clearComparison();
  if (!chart.length) return;
  const request = comparisonContext = { host, part };
  const raw = editedRaw(selected, ver, ver.passes.find(p => p.id === part.id));   // NOTE_CHANGE: with his edits
  host.append(comparisonPanel);
  comparisonPanel.hidden = false;
  $('#cmpStatus').textContent = 'Opening your recording…';
  $('#cmpSeek').disabled = true;
  $$('#comparePanel [data-source]').forEach(b => { b.disabled = true; });
  let recorded = null;
  try {
    if (ver.media) recorded = (await mediaStore.get(`${selected.id}:${ver.id}`)) ||
      (await mediaStore.get(`file:${ver.media.file}`));
  } catch (_) {}
  if (comparisonContext !== request || !host.isConnected) return;
  const start = ver.media?.starts?.[raw.id] ?? 0;
  const seconds = Math.max(0.1, Math.min(excerpt ?? raw.end + 1.5, (ver.media?.duration ?? Infinity) - start));
  const uncertain = [...raw.notes.filter(n => n[3] === 'g').map(n => n[0]),
    ...(raw.unlabelledPicks || []).map(n => typeof n === 'number' ? n : n?.t)];
  const isBassTwin = (n, i) => n.grace && n.midi >= 41 && n.midi < 50 && chart.some((m, j) => j !== i && !m.grace && Math.abs(m.t - n.t) <= 0.005 && Math.abs(m.midi - n.midi - 12) <= 0.3);
  const toRec = DOZAN.PLAY_SET && ver.media ? recordingShift(ver) - shiftOf(refHz()) : 0;   /* DOZAN.PLAY_SET: the oud beside the recording plays at the recording's pitch, whatever tuning is set */
  const notes = (selected.mine ? chart.filter((n, i) => !n.grace || isBassTwin(n, i)) : chart).map((n) => (toRec ? { ...n, midi: n.midi + toRec } : n));
  comparison.open({ src: recorded?.blob ? URL.createObjectURL(recorded.blob) : builtInMedia(ver),
    start, seconds, notes, spans: raw.tremolo, uncertain, omitted: chart.length - notes.length,
    originalLabel: selected.mine ? undefined : 'The original performance.',
    // MOMENT_DECIDE: on his own uploads, each named uncertain pick gets Keep / Remove; the song is shown again after
    named: selected.mine ? raw.notes.filter(n => n[3] === 'g' && NOTES[n[1]]).map(n => ({ t: n[0], label: NOTES[n[1]].ar || n[1] })) : [],
    decide: selected.mine ? async (t, keep) => {
      if (!(await decideMoment(selected, ver.id, raw.id, t, keep))) { toast('That note could not be changed.', 3000); return false; }
      toast(keep ? 'Kept as a note.' : 'Removed.', 2000); const h = comparisonContext?.host; clearComparison(); addSong(selected); if (selected === song) setPass(raw.id);
      // B2 (bug review): on the upload's result the panel is drawn again there, from the saved song; on the song page renderSong does it
      if (h && h.isConnected && h.closest('#uploadView')) { const r0 = ver.passes.find((q) => q.id === raw.id), np = editedPass(selected, ver, r0, buildPass(r0), practisePass(selected, r0)); placeComparison(h, selected, ver, np, np.notes, excerpt); } else renderSong(); return true;
    } : null });
}
// SONG_V3: the song's own player: the real recording of the part (built in, or the one he loaded), else Listen with the app's oud
let svSel = null, svUrl = null, svLine = null;
async function songAudioSrc(v) {
  if (!v || !v.media) return null;
  const b = builtInMedia(v); if (b) return b;
  const r = (await mediaStore.get(`${song.id}:${v.id}`)) || (await mediaStore.get(`file:${v.media.file}`));
  if (!r || !r.blob) return null;
  if (svUrl) URL.revokeObjectURL(svUrl);
  return (svUrl = URL.createObjectURL(r.blob));
}
async function renderSongPlayer() {
  svGap++; const box = $('#svPlayer'), au = $('#svAudio'); au.pause(); box.classList.remove('playing');
  box.hidden = Boolean(song.exercise); if (box.hidden) return;
  const curS = song, curV = version, mv = version.media ? version : primaryMediaVer(song);
  const src = await songAudioSrc(mv);
  if ($('#songView').hidden || song !== curS || version !== curV) return;
  box.classList.toggle('no-rec', !src);
  const p0 = mv && (mv === version ? pass : mv.passes[0]), s0 = mv ? (mv.media.starts[p0.id] ?? 0) : 0;
  const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  // a stretch of the recording: the whole part at full speed, or a line slower (SLOW_LINE), or a loop (AB_LOOP)
  const whole = { from: s0, len: mv ? Math.min((p0.end || 30) + 1.5, (mv.media.duration || 1e9) - s0) : 0, rate: 1,
    t: src ? (song.mine ? 'Your recording' : 'Real recording') : 'Hear it played by the app', s: '' };
  let seg = whole;
  const seek = $('#svSeek');
  // A12 (fix round 2026-12-13): the seek bar says where it is in time ("0:42 of 2:10"), not a bare 0-100
  const seekText = (f) => seek.setAttribute('aria-valuetext', `${mmss((seg.loop ? whole.len : seg.len) * f / 100)} of ${mmss(seg.loop ? whole.len : seg.len)}`);
  const show = () => { $('#svPlayT').textContent = seg.t; $('#svPlayS').textContent = seg.s; $('#svPlayTime').textContent = src ? mmss(seg.len / seg.rate) : ''; $('#svPlayBar').style.width = '0%'; seek.setAttribute('aria-valuenow', '0'); seekText(0); };
  show();
  let gapWait = false;   // LOOP_GAP: true during the 1 s wait (Pause then stops it, bug review B4)
  const stop = () => { svGap++; gapWait = false; au.pause(); box.classList.remove('playing'); $('#svPlay').setAttribute('aria-label', 'Play the song'); };
  const paint = () => { const t = au.currentTime - seg.from, w0 = au.currentTime - whole.from;
    // a loop shows where it is in the whole part (its marks sit there); a stretch shows its own progress and time left
    const f = Math.max(0, Math.min(100, (100 * (seg.loop ? w0 / whole.len : t / seg.len))));
    $('#svPlayBar').style.width = `${f}%`; seek.setAttribute('aria-valuenow', String(Math.round(f))); seekText(f);
    $('#svPlayTime').textContent = seg.loop ? mmss(Math.max(0, w0)) : mmss(Math.max(0, (seg.len - t) / seg.rate)); return t; };
  au.ontimeupdate = () => { const t = paint();
    if (t >= seg.len) { if (seg.loop) { if (LOOP_GAP) { if (!au.paused) { const s1 = seg, tok = ++svGap; gapWait = true; au.pause(); au.currentTime = seg.from; setTimeout(() => { if (tok === svGap && gapWait && seg === s1 && seg.loop && au.paused && !$('#songView').hidden) { gapWait = false; au.play().catch(() => {}); } }, LOOP_GAP_S * 1000); } } else au.currentTime = seg.from; } else { stop(); au.currentTime = seg.from; } } };   // LOOP_GAP   // AB_LOOP: a loop starts again
  au.onended = stop;
  const load = async () => { if (au.getAttribute('src') !== src) { au.src = src; await new Promise((r) => { au.onloadedmetadata = r; au.load(); setTimeout(r, 1500); }); } };
  const play = async (from0) => {
    comparison.pause();
    await load();
    au.playbackRate = seg.rate; au.preservesPitch = true; au.webkitPreservesPitch = true;
    au.currentTime = from0 ?? (au.currentTime < seg.from || au.currentTime >= seg.from + seg.len ? seg.from : au.currentTime);
    try { await au.play(); box.classList.add('playing'); if (DESIGN_1222.SONG) glowNotes(() => (au.paused ? null : au.currentTime - s0)); $('#svPlay').setAttribute('aria-label', 'Pause'); } catch (_) { toast('Tap again to play.'); }
  };
  $('#svPlay').onclick = async () => {
    if (!src) { realMode = false; useRealInListen = false; store.set('realMode', false); store.set('useReal', false); if (SHOW.PLAY_PLAYS) audioCtx().resume().catch(() => {}); go('#/lesson/all/listen'); if (SHOW.PLAY_PLAYS) playWhenOpen(); return; }
    if (!au.paused || gapWait) { stop(); return; }   // B4: Pause during the loop's wait stops it
    if (seg !== whole && !seg.loop) { seg = whole; show(); drawMarks(); await play(seg.from); return; }   // the play button is the whole part again (a loop keeps looping)
    await play();
  };
  // SONG_R2 scrub: tap or drag the bar to move in the part (arrow keys too); a loop keeps its marks
  seek.onpointerdown = async (e) => {
    if (!src) return; e.preventDefault();
    const r = seek.getBoundingClientRect(), at = (x) => whole.from + whole.len * Math.max(0, Math.min(1, (x - r.left) / r.width));
    await load(); if (seg !== whole && !seg.loop) { seg = whole; show(); drawMarks(); au.playbackRate = whole.rate; }
    au.currentTime = at(e.clientX); paint();
    const move = (ev) => { au.currentTime = at(ev.clientX); paint(); };
    const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
    addEventListener('pointermove', move); addEventListener('pointerup', up);
  };
  seek.onkeydown = async (e) => {
    if (!src || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return; e.preventDefault();
    await load(); au.currentTime = Math.max(whole.from, Math.min(whole.from + whole.len, au.currentTime + (e.key === 'ArrowRight' ? 2 : -2))); paint();
  };
  // AB_LOOP (the owner's pick: "mark a start and an end on the real recording and loop that part, slowed if he wants"),
  // as one button: the first tap marks the start where it plays, the second the end (then that stretch loops), the
  // third ends the loop. The speed button: 100, 75, 60 % (pitch kept)
  let A = null, B = null, rate = 1;
  const studio = astraOn('SPEEDS');   // ASTRA_FEATURES.SPEEDS (build 920)
  const tempo = $('#svTempo');
  tempo.hidden = !studio;
  const buttons = Array.from(tempo.querySelectorAll('button'));
  const displayRate = () => {
    for (const b of buttons) b.setAttribute('aria-pressed', String(Number(b.dataset.rate) === seg.rate));
  };
  $('#svLoopRow').hidden = !src;
  const pos = (t) => `${Math.max(0, Math.min(100, (100 * (t - whole.from)) / whole.len))}%`;
  const loopBtn = $('#svLoop');
  const drawMarks = () => {
    const looping = !!(seg && seg.loop);
    $('#svLoopTag').textContent = looping ? 'A–B' : A != null ? 'A' : '';
    loopBtn.classList.toggle('on', looping || A != null); loopBtn.setAttribute('aria-pressed', String(looping));
    loopBtn.setAttribute('aria-label', looping ? `Looping ${mmss(A - whole.from)} to ${mmss(B - whole.from)}: tap to stop the loop` : A != null ? 'Loop: tap at its end' : 'Loop a part: tap at its start');
    $('#svMarkAt').hidden = A == null; $('#svMarkBt').hidden = B == null; if (A != null) $('#svMarkAt').style.left = pos(A); if (B != null) $('#svMarkBt').style.left = pos(B);
    $('#svSpeed').textContent = `${Math.round(rate * 100)}%`; $('#svSpeed').setAttribute('aria-label', `Speed ${Math.round(rate * 100)}%`);
    $('#svSpeed').classList.toggle('on', rate !== 1);
    displayRate();
  };
  const now = () => (au.currentTime >= whole.from && au.currentTime <= whole.from + whole.len ? au.currentTime : whole.from);
  const loopSeg = () => ({ from: A, len: B - A, rate, loop: true, t: 'Loop', s: `${mmss(A - whole.from)}–${mmss(B - whole.from)}` });
  loopBtn.onclick = async () => {
    if (seg.loop) { stop(); seg = whole; A = B = null; whole.rate = rate; show(); drawMarks(); return; }   // loop off: the whole part again
    if (A == null) { A = now(); B = null; drawMarks(); toast('Loop start marked. Tap again at its end.', 2600); return; }
    const t = now();
    if (t <= A + 0.3) { toast('Play on a little, then tap at the end.'); return; }
    B = t; stop(); seg = loopSeg(); show(); drawMarks(); await play(A);
  };
  const setRate = value => {
    if (![0.5, 0.6, 0.75, 1].includes(value)) return;
    rate = value;
    whole.rate = rate;
    seg.rate = rate;
    if (!seg.loop && seg !== whole) {
      seg.s = rate === 1 ? 'full speed' : 'slower, same pitch';
      $('#svPlayS').textContent = seg.s;
    }
    if (studio) listenSpeed = value;
    au.preservesPitch = true;
    au.webkitPreservesPitch = true;
    au.playbackRate = rate;
    if (src) paint();
    drawMarks();
  };
  for (const b of buttons) b.onclick = () => setRate(Number(b.dataset.rate));
  $('#svSpeed').onclick = () => setRate(rate === 1 ? 0.75 : rate === 0.75 ? 0.6 : 1);
  drawMarks();
  // SLOW_LINE: the chosen line at 60% with its pitch kept: the recording's own stretch when this version has the recording
  // (the line's first note minus 0.3 s to the next line's first note, as the real player cuts it), else the app's oud
  const sl = $('#svHearSlow'); if (!sl) return;
  sl.onclick = async () => {
    comparison.pause();
    const slower = studio ? (rate < 1 ? rate : 0.75) : 0.6;
    const L = svLine, line = typeof L === 'number' ? linesOf(pass.notes)[L - 1] : null; if (!line || !line.length) return;
    if (src && mv === version) {
      const last = line[line.length - 1], nxt = pass.notes[last.i + 1], a0 = s0 + line[0].t - 0.3, b0 = nxt ? s0 + nxt.t : s0 + pass.end + 0.1;
      stop(); A = B = null; seg = { from: Math.max(0, a0), len: b0 - Math.max(0, a0), rate: slower, t: `Line ${L}`, s: 'slower, same pitch' }; show(); drawMarks();
      await play(seg.from); return;
    }
    audioCtx().resume(); stopAll();
    const ac = audioCtx(), t0 = ac.currentTime + 0.1, base = line[0].t;
    line.filter((x) => !x.grace).forEach((x) => playNote(x.midi, t0 + (x.t - base) / slower, Math.min(1.6, Math.max(0.35, (x.dur || 0.5) / slower))));
    if (DESIGN_1222.SONG) { const end = line[line.length - 1].t + 1; glowNotes(() => { const t = base + (ac.currentTime - t0) * slower; return t > end ? null : t; }); }
    toast(`Line ${L}, slower, played by the app.`, 2500);
  };
}
/** PLAY_PLAYS: Listen of the whole song has opened by a play button: it starts by itself, as the button promised (once; not when he left or tapped first) */
function playWhenOpen(tries = 20) {
  const b = $('#mainBtn'); if (!/^#\/lesson\/all\/listen/.test(location.hash)) return;
  if (b && b.offsetParent && $('#lesson').dataset.step === 'listen' && /^Listen/.test(b.textContent.trim())) { b.click(); return; }
  if (tries > 0) setTimeout(() => playWhenOpen(tries - 1), 60);
}
async function renderWatchEntry() {
  const b = $('#svWatch'); if (!b) return;
  if (song.exercise) { b.hidden = true; return; }
  b.hidden = false;
  if (!version.media) {   // SONG_CLEAN: no recording for this version: the whole song played by the app, with its notes
    $('#svWatchSub').textContent = 'Hear it played, with its notes';
    b.onclick = () => { realMode = false; useRealInListen = false; store.set('realMode', false); store.set('useReal', false); go('#/lesson/all/listen'); };
    return;
  }
  const sub = $('#svWatchSub'), curS = song, curV = version;
  const ok = await hasSavedMedia(curS, curV);
  if (song !== curS || version !== curV) return;
  sub.textContent = ok
    ? `The real player, with its notes`
    : `Choose the recording to hear it with its notes`;
  b.onclick = () => {
    if (ok) { realMode = true; useRealInListen = true; store.set('realMode', true); store.set('useReal', true); go('#/lesson/all/listen'); }
    else { pendingWatch = true; toast(`Choose ${curV.media.file} from your files or photos.`, 4500); $('#realFile').click(); }
  };
}

// ------------------------------------------------------------------ LESSON
// ONE_FOOT (2026-12-12, lesson-design.md L7; lessonui): one bar in every step, [main][▶][⋯]: "Hear it" is a round ▶ beside
// the main button (round: true, its words kept as the label for VoiceOver), the speed is said in the main button's words
// R5 (review 2026-12-13: at 320 px "Next: play it slowly ›" + "Again" wrapped to two rows and the foot covered the neck): below
// 360 px the next step is named by its tab ("Slowly ›") and Listen's Again is the round ▶
const narrowFoot = () => { try { return matchMedia('(max-width: 359px)').matches; } catch (_) { return false; } };
function setActions(list) {
  const box = $('#actions'); box.innerHTML = '';
  list.forEach(({ label, fn, primary, id, cls, round }) => {
    const b = el('button', 'btn ' + (primary ? 'primary huge' : 'second') + (round ? ' round' : '') + (cls ? ' ' + cls : ''), round ? '▶' : label); b.type = 'button';
    if (round) b.setAttribute('aria-label', label.replace(/^▶\s*/, ''));
    if (id) b.id = id;
    b.addEventListener('click', () => { $('#lessonOptions').open = false; repeat.cancel(); fn(); }); box.append(b);
  });
}
// Repeat until right (owner, 2026-11-23): a take that isn't right yet starts again by itself after a short
// countdown, until it is. Any tap stops it; it can be switched off in ⚙︎.
// COUNT_IN_BUTTON (2026-12-12, lesson-design.md L4, motion.md fix 10; lessonui): the countdown is the main button itself: its
// words say what comes ("Now in time"), a fill runs across it for the 2 s (linear, on the clock), a tap on it starts at once,
// a tap anywhere else stops it (2026-11-23) and gives the button back as it was. No second band that does the same thing.
const COUNT_IN_BUTTON = true;
const repeat = {
  timer: 0,
  on() { return store.get('repeat', true); },
  cancel() {
    clearInterval(this.timer); clearTimeout(this.timer); this.timer = 0; const b = $('#againIn'); if (b) b.remove();
    if (this.any) { document.removeEventListener('pointerdown', this.any, true); this.any = null; }
    if (this.key) { document.removeEventListener('keydown', this.key, true); this.key = null; }   // A13
    const cb = this.btn; this.btn = null;
    if (cb) { cb.classList.remove('counting'); cb.innerHTML = this.html; cb.removeAttribute('aria-label'); }
  },
  start(fn, secs = 2, label = 'Again', force = false) {   // LOOP_GUIDE: 4 s felt long (owner)
    this.cancel(); if (!force && !this.on()) return;
    // the button that does the same thing counts down ("Again" -> the ↻ Again button); else the main button
    const word = (x) => x.replace(/^[^A-Za-z]+/, '').replace(/[›\s]+$/, '').toLowerCase();
    const same = $$('#actions .btn').find((x) => word(x.textContent) === word(label));
    const main = COUNT_IN_BUTTON && (same || $('#actions #mainBtn') || $('#actions .btn.primary'));
    if (main) {
      this.btn = main; this.html = main.innerHTML; main.classList.add('counting');
      main.innerHTML = `<span class="cd-fill" id="againIn"></span><span class="cd-l">${arSpan(label)}</span>`;   // BTN_ONE_LINE (critique item 11): the fill is the countdown; "starts by itself" made the button two lines (said in its aria-label)
      main.setAttribute('aria-label', `${label.replace(/<[^>]+>/g, '')}: starts in ${secs} seconds. Tap elsewhere to stay.`);
      const fill = main.querySelector('.cd-fill');
      if (fill.animate) fill.animate([{ width: '0%' }, { width: '100%' }], { duration: secs * 1000, easing: 'linear', fill: 'forwards' });
      const go = () => { this.cancel(); fn(); };
      // a tap ON the button starts now (its own click is eaten, so the old action does not run after it)
      this.any = (e) => {
        if (!this.btn) return;
        if (main.contains(e.target)) { e.preventDefault(); main.addEventListener('click', (c) => { c.stopImmediatePropagation(); c.preventDefault(); }, { capture: true, once: true }); go(); }
        else { this.cancel(); releaseCarriedMic(); }
      };
      document.addEventListener('pointerdown', this.any, true);
      // A13 (review 2026-12-13: the countdown stopped by touch only): Escape stays, Enter or Space on the button starts now
      this.key = (e) => {
        if (!this.btn) return;
        if (e.key === 'Escape') { e.preventDefault(); this.cancel(); releaseCarriedMic(); }
        else if ((e.key === 'Enter' || e.key === ' ') && document.activeElement === main) { e.preventDefault(); go(); }
      };
      document.addEventListener('keydown', this.key, true);
      if (document.activeElement === document.body || !document.activeElement) main.focus({ preventScroll: true });
      this.timer = setTimeout(go, secs * 1000);
      return;
    }
    let k = secs; const box = el('div', 'again-in'); box.id = 'againIn';
    box.addEventListener('click', () => { this.cancel(); releaseCarriedMic(); });
    const draw = () => (box.innerHTML = `${label} in <b>${k}</b>… <button class="link" type="button">Stop</button>`);
    // COUNTDOWN_BAR (2026-12-11, the UI review: "Now in time in 2... Stop" sat under the sticky button bar, its Stop covered;
    // the 2026-11-23 decision says any tap stops it): it shows at the top of the button bar, and any tap stops it
    draw(); if (COUNTDOWN_BAR) { $('#actions').prepend(box); this.any = () => { if (this.timer) { this.cancel(); releaseCarriedMic(); } }; document.addEventListener('pointerdown', this.any, true); } else $('#result').append(box);
    this.timer = setInterval(() => { k--; if (k <= 0) { this.cancel(); fn(); } else draw(); }, 1000);
  },
};
let focus = null;   // "Practice these notes": { ks: indices of the notes in the line, clean: clean rounds in a row }
function setStep(s) {
  step = s; fromApp = true; focus = null; lessonListen.handsFree = null;   // HANDS_FREE: a tab he taps ends it
  history.replaceState(history.state, '', `#/lesson/${lineNo}/${s}`);   // LESSON_SONG: keep the song with the entry
  stopEverything(); renderLesson();
}
$$('#steps button').forEach((b) => b.addEventListener('click', () => setStep(b.dataset.step)));
// RESULT_SHEET (lessonui): the result sits on the foot as one sheet; the foot's height is kept in --foot-h
if (window.ResizeObserver) { const f = $('#lesson .lesson-foot'); new ResizeObserver(() => $('#lesson').style.setProperty('--foot-h', `${Math.round(f.getBoundingClientRect().height)}px`)).observe(f); }

// BY_EAR_LINES (critique B1, 2026-12-12: #/lesson/all/ear hid 63 notes on a 1219 px page): By ear is for one numbered line of
// a song; the whole song or a join opens its first line's By ear, an exercise (scales, warm-ups) opens Slowly
const earLineOk = (l = lineNo) => /^\d+$/.test(String(l)) && !song.exercise;
function renderLesson() {
  if (step === 'ear' && !earLineOk()) {
    if (song.exercise) step = 'slow'; else lineNo = joinedAfter(lineNo) || 1;
    history.replaceState(history.state, '', `#/lesson/${lineNo}/${step}`);
  }
  if (step !== 'slow') { const ml = $('#memLine'); if (ml) ml.hidden = true; $('#lesson').classList.remove('memory', 'memnow'); }   // usability F13: "From memory" is Slowly's label only
  // TITLE_FIX (.147, the owner's phone read "Whole whole recording · Uploa..."): an upload's whole recording is named by the
  // song alone; a title with no Arabic in it uses the UI font, not the Arabic one
  const arTitle = /[\u0600-\u06ff]/.test(song.title), solo = song.mine && lineNo === 'all';
  const songName = el('span', solo ? '' : 'muted', `${solo ? '' : '· '}<bdi${arTitle ? ' class="ar"' : ''}></bdi>`);
  songName.querySelector('bdi').textContent = song.title;
  $('#lsTitle').replaceChildren(...(solo ? [songName] : [`${lineLabel()} `, songName]));
  const g = prog.get(lineNo);
  $$('#steps button').forEach((b) => {
    const s = b.dataset.step, ok = s === 'listen' ? g.heard : s === 'slow' ? g.slow : s === 'ear' ? byEar.learnedHere() : prog.done(lineNo);   // BY_EAR
    b.classList.toggle('on', s === step); b.classList.toggle('ok', !!ok);
    if (s === 'ear') b.hidden = !earLineOk();   // BY_EAR_LINES
    b.setAttribute('aria-pressed', String(s === step));
  });
  // the hint shows on the first few visits of each step only
  const seen = store.get('hint.' + step, 0);
  const guided = currentGuideItem();
  // GUIDED_HEAD (review 2026-12-13 U1: in Today's lesson the bar said "Line 1 · تمارين", a song title he could not map to
  // Today's "Open strings", and the step and its reason vanished as the take started): the bar says the step as Today does,
  // "Step 3 of 5 · Open strings" (the line under the bar that said it is not needed), and the reason stays while he plays
  const guideLabel = $('#lsGuided');
  guideLabel.hidden = true;
  if (guided) {
    const session = guideSession(), t = el('bdi', '', ''); t.textContent = guided.title;
    $('#lsTitle').replaceChildren(`Step ${session.index + 1} of ${session.items.length} · `, t);
  }
  showRef();   /* DOZAN.SHOW */
  $('#lesson').classList.toggle('guided', !!guided);
  // SING_NAMES (2026-12-11, Abu Rami's first lesson: he sings each name while he plucks, so the ear learns with the hand):
  // on warm-ups and scales, Slowly asks for it and the hint stays
  const sing = step === 'slow' && (song.id === 'warmups' || song.id === 'maqamat') && !earOn();
  $('#stepHint').textContent = guided?.reason || (joinedAfter(lineNo) ? 'Keep playing through the line change.' : sing ? 'Sing each note name out loud as you pluck it.' : STEP_HINT[step]);
  $('#stepHint').hidden = !guided && !joinedAfter(lineNo) && !sing && seen >= 3;
  store.set('hint.' + step, seen + 1);
  { const kn = store.get('sfKey', 0), on = sfOn() && (step === 'listen' || step === 'slow') && !earOn() && kn < 3; $('#sfKey').hidden = !on; sfLong = SHOW.SF_WORDS && on; if (on) store.set('sfKey', kn + 1); }   // SF_ALL: what S and F mean, the first three times
  $('#lesson').dataset.step = step;
  tuneWatch.hide();
  $('#lessonOptions').open = false;
  $('#lesson').classList.remove('showing-result', 'has-real');
  $('#result').hidden = true; say('');
  $('#mic').classList.add('idle'); $('#lane').hidden = step !== 'time'; $('#strip').hidden = step === 'time';
  $('#realStage').hidden = true; $('#big').hidden = false; $('#realBtn').hidden = true; $('#myOudBtn').hidden = true;
  showBig(null);
  renderSpeeds(); renderLoop(); renderAllNotes(); renderEar(); renderSay(); renderDroneBtn(); capture.render();
  lessonView?.apply((step === 'listen' || step === 'slow') && !earOn() && !capture.on);   // LESSON_VIEW: Focus or Moves, his choice in Settings
  if (step === 'listen') lessonListen();
  if (step === 'slow') lessonSlow();
  if (step === 'time') lessonTime();
  if (step === 'ear') byEar.render(); else byEar.leave();   // BY_EAR (js/by-ear.js): its own panel, the lesson's foot
  fitStage(); refitStage();   // RC1: once now, once more when any late content (fonts, a step's async render) has landed
}
// STAGE_FIT (review 2026-12-13 R2: with the home indicator a line with two FAST rows and the first-visit hint ended 14 px
// under the foot at 390 x 844): when the stage is taller than the screen, the least needed pieces give way, one at a time:
// first the neck as on short phones (280 px, no "pegs / body"), then the note one size smaller. Measured at rest (the hint keeps its place while he
// plays), so nothing moves at Start.
// V6: a line whose neck had to shrink keeps it smaller in every step, so the neck does not change size between tabs.
const fitLines = new Set();
function fitStage() {
  const L = $('#lesson'); if (L.hidden || step === 'ear') { L.classList.remove('fit-a', 'fit-b'); return; }
  const key = `${song.id}|${pass.id}|${lineNo}|${innerWidth}x${innerHeight}`;
  L.classList.remove('fit-a', 'fit-b');
  { const st = $('#strip'); st.style.maxHeight = ''; st.classList.remove('fit-scroll'); }
  if (capture.on) return;   // CAPTURE: its own fixed 9:16 layout, the sheet scrolls inside itself
  const over = () => document.scrollingElement.scrollHeight > innerHeight + 1;
  if (fitLines.has(key)) L.classList.add('fit-a');
  if (!over()) return;
  L.classList.add('fit-a'); fitLines.add(key); if (!over()) return;
  L.classList.add('fit-b');
  // WHOLE_FIT (2026-12-14, pre-filming fix 1a: the whole song's line sheet wrapped to 623 px at 390 x 844, so the page was
  // 1326 px tall and the neck sat at y 1154, under the screen; scrolled down to see it, the note name went under the header):
  // a sheet still too tall becomes its own scroll box (at least two rows), so the note, the sheet and the neck fit the
  // screen; centerChip keeps the playing row in view inside it
  if (!over()) return;
  const st = $('#strip'), h = st.getBoundingClientRect().height, extra = document.scrollingElement.scrollHeight - innerHeight;
  if (!st.hidden && h > 0 && getComputedStyle(st).flexWrap === 'wrap') { st.style.maxHeight = `${Math.max(96, Math.floor(h - extra - 2))}px`; st.classList.add('fit-scroll'); }
}
let refitT = 0;
function refitStage() { clearTimeout(refitT); refitT = setTimeout(() => { if (!$('#lesson').hidden && !$('#lesson').classList.contains('practising')) fitStage(); }, 120); }
addEventListener('resize', refitStage); if (document.fonts && document.fonts.ready) document.fonts.ready.then(refitStage);

// big note card + neck diagram. String 1 (thinnest) is drawn at the bottom and thinnest.
// Design D (2026-11-27): the neck as wood, to scale. A note n half steps above its open string sits at
// L·(1 − 2^(−n/12)) from the nut (L = 1100 px here, so finger 1 ≈ 120-170 px, finger 2 ≈ 225, finger 4 ≈ 326):
// the real proportions of an oud, checked against every note in notes.js (docs/memory/teaching-and-ui/quality.md).
const NECK = { W: 340, gap: 22, top: 18, nut: 50, L: 1100 };
const neckX = (midi, string) => NECK.nut + NECK.L * (1 - 2 ** (-(midi - openMidi(string)) / 12));
const neckY = (string) => NECK.top + (6 - string) * NECK.gap;
let neckSeq = 0;
function neckSVG(n, others = [], heard = null, bare = false) {   /* bare (DOT_GLIDE): without the finger dot and the ring, which live in their own layer */
  const { W, gap, nut } = NECK, H = NECK.top * 2 + gap * 5 + 18, bottom = NECK.top + gap * 5, most = SHOW.FIVE_NECK && courses() === 5 && !(n && !n.under && n.string === 6) ? 5 : 6, top = neckY(most);   /* FIVE_NECK: every string keeps its place, only string 6 is left out */
  const X = n ? neckX(n.midi, n.string) : nut;
  const gw = 'nkw' + (++neckSeq), gg = 'nkg' + neckSeq;   // NECK_WOOD: unique ids, so the wood paints on every neck
  // A9 (review 2026-12-13: its 9 <text> labels leaked into the accessibility tree as loose words): one image named by where
  // to play; with no note it is hidden
  let s = `<svg viewBox="0 0 ${W} ${H}" ${n ? `role="img" aria-label="Neck: ${where(n)}"` : 'aria-hidden="true"'}><g aria-hidden="true">` +
    `<defs><linearGradient id="${gw}" x1="0" x2="1"><stop offset="0" stop-color="#5a3519"/><stop offset=".78" stop-color="#6e4527"/><stop offset="1" stop-color="#b98a55"/></linearGradient>` +
    `<radialGradient id="${gg}"><stop offset="0" stop-color="#f2b24c" stop-opacity=".55"/><stop offset="1" stop-color="#f2b24c" stop-opacity="0"/></radialGradient></defs>` +
    `<rect class="pegbox" x="6" y="${top - 12}" width="${nut - 8}" height="${bottom - top + 24}" rx="7"/>` +
    `<rect x="${nut - 2}" y="${top - 9}" width="${W - nut}" height="${bottom - top + 18}" rx="3" fill="url(#${gw})"/>` +
    woodPlate({ W, nut, top, bottom }) +
    `<rect class="nut" x="${nut - 2}" y="${top - 9}" width="3" height="${bottom - top + 18}"/>` +
    `<text class="lbl" x="${nut + 16}" y="${H - 2}">pegs</text><text class="lbl" x="${W - 18}" y="${H - 2}">body</text>`;
  // MARKED_NECK (Abu Rami: a beginner marks the neck with lines; back half a line = half flat, a whole line = flat): one
  // line per half step above the open string; the line under the finger is lit, a half-flat lights the two it sits between
  if (store.get('neckLines', true)) {
    const semi = n && n.finger ? n.midi - openMidi(n.string) : null;
    for (let k = 1; k <= 6; k++) {
      const x = NECK.nut + NECK.L * (1 - 2 ** (-k / 12)); if (x > W - 4) break;
      const on = semi != null && Math.abs(semi - k) < 0.26, near = semi != null && !on && Math.abs(semi - k) < 0.76;
      s += `<line class="nline${on ? ' on' : near ? ' near' : ''}" x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${top - 9}" y2="${bottom + 9}"/>`;   // no numbers: strings and fingers are numbered already
    }
  }
  for (let k = 1; k <= most; k++) {
    const y = neckY(k), on = n && !n.under && n.string === k;
    s += doubleCourse(n, k, y, nut, W, courses());
    s += `<line class="${on ? 'str on' : 'str'}" style="stroke-width:${on ? 3.2 : 1.1 + (k - 1) * 0.35}" x1="${nut}" x2="${W}" y1="${y}" y2="${y}"/>` +
      `<text class="${on ? 'sn on' : 'sn'}" x="${(nut + 4) / 2}" y="${y + 4.5}">${k}</text>`;
  }
  if (n && !n.under) {   // PLACE_TRUE: a note this oud does not have is not drawn on a string
    const y = neckY(n.string);
    // the line's other notes on this string, dim, where they really are (owner: "it needs to be accurate")
    for (const o of others) s += `<circle class="omark" cx="${neckX(o.midi, n.string).toFixed(1)}" cy="${y}" r="3.6"/>`;
    if (bare) return s + '</g></svg>';
    if (n.finger) s += `<g class="fdot"><circle cx="${X.toFixed(1)}" cy="${y}" r="26" fill="url(#${gg})"/><circle class="target" cx="${X.toFixed(1)}" cy="${y}" r="17"/>` +
      `<circle class="dot" cx="${X.toFixed(1)}" cy="${y}" r="13"/><text class="fn" x="${X.toFixed(1)}" y="${y + 5}">${n.finger}</text></g>`;   // MUSIC_MOTION: one group, so the finger slides as one
    else s += `<circle class="ring" cx="${nut + 24}" cy="${y}" r="11"/><text class="fo" x="${nut + 24}" y="${y + 4.5}">0</text>`;   // V16 (review 2026-12-13): 8 px clear of the nut, so the heard dot there no longer covers half the ring
    // Replay: where the finger really landed (the pitch heard), when it is near the target
    if (heard && Math.abs(heard.midi - n.midi) <= 1.5) {
      const hx = Math.max(nut + 6, Math.min(W - 8, neckX(heard.midi, n.string)));
      s += `<circle class="heard ${heard.status}" cx="${hx.toFixed(1)}" cy="${y}" r="9"/>`;
    }
    // the live coach dot (moved by the listener while playing Slowly), hidden until a pitch is heard
    s += `<g id="liveDot" class="live" style="display:none"><circle r="10"/></g>`;
  }
  return s + '</g></svg>';
}
// the other notes of the current line that sit on this note's string (distinct pitches, fingered only)
function othersOnString(n) {
  if (!n || !n.string) return [];
  const seen = new Set([n.midi]), out = [];
  for (const m of sectionNotes()) if (m.string === n.string && m.finger && !seen.has(m.midi)) { seen.add(m.midi); out.push(m); }
  return out;
}
// HAND_OFF (2026-12-12, motion.md fix 1 / F1: the ✓ for the note just played landed on the NEXT note, in the same frame;
// lessonui): a right note stays on the card for HAND_HOLD ms, green, with its ✓ badge (cause before consequence), then the
// next note slides in from the left (the line reads right to left), in by about 380 ms. A close note (amber ≈) stays
// CLOSE_HOLD ms so the neck can show where his finger was. Only while practising; any other call draws at once.
const HAND_OFF = true, HAND_HOLD = 160, CLOSE_HOLD = 700;
function showBig(n, next, extra) {
  if (HAND_OFF && showBig.until > performance.now() && $('#lesson').classList.contains('practising')) {
    showBig.pend = [n, next, extra]; if (MOTION.DOT_GLIDE && holdBig.ms <= HAND_HOLD) lessonDot().go(n);   /* DOT_GLIDE: the finger leaves the moment the note was right */
    return;
  }
  clearTimeout(showBig.t); showBig.pend = null; showBig.until = 0;
  drawBig(n, next, extra);
}
function holdBig(ms) { holdBig.ms = ms; showBig.until = performance.now() + ms; clearTimeout(showBig.t); showBig.t = setTimeout(flushBig, ms); }
function flushBig() {
  clearTimeout(showBig.t); showBig.until = 0;
  const pend = showBig.pend; showBig.pend = null;
  $('#big').classList.remove('good'); const m = $('#mark'); m.className = 'mark'; m.textContent = '';
  if (!pend) return;
  drawBig(...pend);
  const note = $('#bigNote');
  if (!reduceMotion && note.animate) note.animate([{ transform: 'translateX(-8px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 180, easing: 'cubic-bezier(.2,.8,.2,1)' });
}
const lessonDot = () => lessonDot.it ||= createDot({ host: $('#neck'), W: NECK.W, H: NECK.top * 2 + NECK.gap * 5 + 18, place: (n) => musicMotion.pos(n), still: reduceMotion });   // DOT_GLIDE (js/glide.js)
function drawBig(n, next, extra) {
  lessonView?.now(n, extra || '');
  { const L = $('#lesson'), c = n && n.i != null && L.classList.contains('memory') ? $$('#strip .chip').find((x) => n.i >= +x.dataset.i && n.i <= +x.dataset.last) : null;
    L.classList.toggle('memnow', !!(c && c.classList.contains('mem') && !c.classList.contains('ok'))); }   // REMEMBER_IT
  $('#bigNote').textContent = n ? n.ar : '—'; $('#bigNote').parentElement.classList.toggle('tall', !!n && /[اأآل]/.test(n.ar));   // HINT_ROOM
  { const w = $('#bigWhere'); w.innerHTML = n ? whereHTML(n, extra || '') : '';   // SF_ALL: a screen reader still hears the words
    if (n && sfOn()) { w.setAttribute('role', 'img'); w.setAttribute('aria-label', where(n) + (extra || '')); } else { w.removeAttribute('role'); w.removeAttribute('aria-label'); } }
  if (MOTION.DOT_GLIDE) {
    const dot = lessonDot(), key = `${song.id}|${pass.id}|${lineNo}|${step}`, same = lessonDot.key === key; if (n) { lessonDot.key = key; lessonDot.n = n; }
    dot.draw(neckSVG(n, othersOnString(n), null, true)); dot.go(n, same && drawBig.sec != null ? drawBig.sec : (same ? Infinity : 0));   /* another line or tab: at once */
  } else $('#neck').innerHTML = neckSVG(n, othersOnString(n));
  // NEXT_CLEAR (the owner: "He should know where to play"): the next note with its string and finger, then the ones after it
  $('#bigNext').innerHTML = next?.length ? `<span class="nx1"><span class="next-lbl">Next</span> <bdi class="ar">${next[0].ar}</bdi> <small>${whereSay(next[0])}</small></span>` : '';
  { const bo = $('#bigOrn'); if (bo) { const m = ornMark(n, true); bo.innerHTML = m; bo.hidden = !m; } }   // ORN_MARK: the note's ornament beside it
}
// ORN_MARK (2026-12-13, ornaments phase 4): an upload's main note may carry its ornament (note.orn, js/library.js). Wherever
// a lesson shows the note (Listen and Slowly's line sheet, In time's lane, the big note card, the recording's HUD) a small
// mark rides on it: on a chip it is raised in the name's own line, on the side the line reads from (before the note, as a
// grace note is written; a chip with one is that much wider, nothing else moves), and on the big card it fills the empty
// column left of the note: grace = a small slashed note head; mordent = the short zigzag of the mordent sign; trill = "tr"
// (the card adds the trill's wave and the other note's name to each). The big card adds the neighbour's name to every kind. Each mark
// says it in words for VoiceOver ("with a grace note سي"). ORN_MARK = false: no marks.
const ORN_MARK = true;
// ORN_SLOWLY / ORN_ALONG (judging, same builder): Slowly takes the main note with or without its ornament (practice.waitNote,
// ornAfter); In time judges main notes only (practice.alongNote here, js/analyze.js ORN_JUDGE after the take). ORN_SLUR: a
// slide to the main pitch this soon after the grace's pick is the main note (a grace in the same stroke); ORN_AFTER: how long
// after a mordent's main note its neighbour and return count as the mordent (a trill: its length x 1.3 + 0.3, to 1.6 s).
// Built-in songs have no ornaments: every one of these checks is false for them.
const ORN_SLOWLY = true, ORN_ALONG = true, ORN_SLUR = 0.6, ORN_AFTER = 0.6;
const ornOf = (g) => (g && (g.orn || (g.notes && (g.notes.find((x) => x.orn) || {}).orn))) || null;
function ornAr(o) { const n = pass.notes.find((x) => Math.abs(x.midi - o.midi) < 0.01); return n ? n.ar : nameOf(o.midi).ar; }   // named as this song names it
const ORN_SAY = { grace: 'with a grace note', mordent: 'with a mordent to', trill: 'with a trill with' };
const ORN_SVG = {
  grace: '<svg class="orn-ic" viewBox="0 0 12 16" aria-hidden="true"><ellipse cx="4.2" cy="12.4" rx="3.2" ry="2.3" transform="rotate(-20 4.2 12.4)" fill="currentColor"/><path d="M7 12V1.5c1.6 1.2 3.6 2 4 4.2M2.5 9.5 10.5 4.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
  mordent: '<svg class="orn-ic orn-wide" viewBox="0 0 24 14" aria-hidden="true"><path d="M1.5 9.5 6 4l4.5 6L15 4l4.5 6L23 5M12.6 1v12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  trill: '<span class="orn-tr">tr</span><svg class="orn-ic orn-wave" viewBox="0 0 18 10" aria-hidden="true"><path d="M1 6c2-4 3-4 4 0s2 4 4 0 2-4 4 0 2 4 4 0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
};
function ornMark(g, big = false) {
  const o = ORN_MARK && ornOf(g); if (!o || !ORN_SAY[o.kind]) return '';
  const ar = ornAr(o), name = `<bdi class="orn-ar ar">${ar}</bdi>`;
  const inner = big ? `${ORN_SVG[o.kind]}${name}` : o.kind === 'trill' ? '<span class="orn-tr">tr</span>' : ORN_SVG[o.kind];   // a chip: the sign alone (narrow); the card names the other note
  return `<span class="orn orn-${o.kind}" role="img" aria-label="${ORN_SAY[o.kind]} ${ar}" title="${ORN_SAY[o.kind]} ${ar}">${inner}</span>`;
}
// feedback: Slowly puts a verdict badge on the note; In time only lights the line and the chip.
// Calm (owner, 2026-11-28, on his iPhone: the red "spams", the green overlay "doesn't look clean"): no full-screen
// flash and no shake any more. A wrong note ringing on is not shown again (see waitNote).
// VERDICT_BADGE (2026-12-12, lesson-design.md L2 and the lead: a right note lands as a BADGE on the note card; lessonui):
// three verdicts that differ by shape AND colour, on the note: ✓ filled green (right), ≈ amber ring (close: an accepted
// note 25 cents off or more, or a near miss under 1.6 half steps, CLOSE_GENTLE), ✕ filled red (another note). Close and
// wrong also show his finger on the neck beside the target (info = { midi, n }). The badge plucks in (motion.md rule 2).
function pop(cls, mode = 'full', info = null) {
  const b = $('#big'), m = $('#mark');
  if (mode === 'full') {
    if (showBig.pend) flushBig();   // a new verdict while the last one still holds: hand the last one off first
    clearTimeout(pop.h);
    const kind = cls === 'good' ? 'good' : cls === 'bad' ? 'bad' : 'close';
    b.classList.remove('good', 'bad');
    m.textContent = kind === 'good' ? '✓' : kind === 'bad' ? '✕' : '≈'; m.className = 'mark ' + kind; m.style.color = '';
    if (!reduceMotion && m.animate) m.animate([{ transform: 'scale(1.1)' }, { transform: 'none' }], { duration: 160, easing: 'cubic-bezier(.2,.8,.2,1)' });
    if (kind === 'good') {
      b.classList.add('good');
      const note = $('#bigNote'); if (!reduceMotion && note.animate) note.animate([{ transform: 'scale(1.08)' }, { transform: 'none' }], { duration: 160, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }
    if (info && info.midi != null && info.n && kind !== 'good') neckYou(info.midi, info.n, kind);
    if (kind === 'good' || (info && info.accepted)) holdBig(kind === 'good' ? HAND_HOLD : CLOSE_HOLD);
    else pop.h = setTimeout(() => { if (m.className === 'mark ' + kind) m.classList.add('fade'); }, 1400);   // the target stays: the mark fades
  } else {
    const l = $('#lane'); l.classList.remove('hitgood', 'hitbad'); void l.offsetWidth; l.classList.add(cls === 'good' ? 'hitgood' : 'hitbad');
  }
}
// his finger on the neck: where the pitch heard sits (on the target's string when it can be played there, else the nearest
// string that can), as a ring; a close note gets an arrow to the target (lesson-design.md L2, rule 3)
function neckYou(midi, n, kind) {
  const svg = MOTION.DOT_GLIDE ? lessonDot().over() : $('#neck svg'); if (!svg || !n || !n.string) return;
  for (const old of svg.querySelectorAll('.you')) old.parentNode.removeChild(old);
  const fits = (k) => STRINGS[k - 1] && midi >= openMidi(k) - 0.5 && neckX(midi, k) <= NECK.W - 6;
  let s = n.string;
  if (!fits(s)) { s = STRINGS.map((_, k) => k + 1).filter(fits).sort((a, b) => Math.abs(a - n.string) - Math.abs(b - n.string))[0]; if (!s) return; }
  const x = Math.max(NECK.nut + 10, neckX(midi, s)), y = neckY(s);
  const tx = n.finger ? neckX(n.midi, n.string) : NECK.nut + 16;
  let g = `<g class="you ${kind}"><circle cx="${x.toFixed(1)}" cy="${y}" r="15"/>`;
  if (kind === 'close' && s === n.string && Math.abs(tx - x) > 34) {
    const dir = Math.sign(tx - x), a = x + dir * 18, z = tx - dir * 20;
    g += `<path d="M${a.toFixed(1)} ${y}H${z.toFixed(1)}M${(z - dir * 6).toFixed(1)} ${y - 5}L${z.toFixed(1)} ${y}L${(z - dir * 6).toFixed(1)} ${y + 5}"/>`;
  }
  svg.insertAdjacentHTML('beforeend', g + '</g>');
}
function say(text, cls = '') {
  // MSG_ONE_LINE (lessonui; lesson-design.md L2 saw "Heardري· playدو"): the words sit in one span, so the line box (a flex
  // box, to centre it in its fixed slot) never splits them into items that drop the spaces between words and names
  // A8 (review 2026-12-13: VoiceOver read "check mark" before every note): a leading ✓ / ≈ / ✕ is drawn but said as a word
  const SAY_MARK = { '✓': 'Right:', '≈': 'Close:', '✕': 'Wrong:' };
  const mk = text && SAY_MARK[text[0]] && text[1] === ' ' ? text[0] : '';
  const body = mk ? `<span aria-hidden="true">${mk}</span><span class="sr-only">${SAY_MARK[mk]}</span> ${arSpan(text.slice(2))}` : text ? arSpan(text) : '';
  const m = $('#msg'), html = text ? `<span>${body}</span>` : '';
  if (text && text.length > 60) cls = `long ${cls}`.trim();   // SF_CLEAN (js/notes.js): a whole sentence is set smaller
  if (m.innerHTML === html && m.className === 'msg ' + cls) return;   // same words: do not redraw (no flicker)
  m.innerHTML = html; m.className = 'msg ' + cls;
}

function renderStrip(groups, opts = {}) {
  const strip = $('#strip'); strip.innerHTML = '';
  strip.setAttribute('role', 'group'); strip.setAttribute('aria-label', 'The line’s notes');   // A10
  let lastLine = null, prevT = -9, prevStroke = 'up', box = strip;
  // LINE_SHEET (2026-12-11, the owner: "faster notes really hard to spot and see the order"): notes under 0.25 s apart
  // sit together in one dashed FAST box
  const tEnd = (g) => g.notes[g.notes.length - 1].t;
  // FAST_RELATIVE (2026-12-11, an upload played at 0.18-0.24 s a note had nearly every row in a FAST box): fast is
  // fast for THIS song: under 0.65 x its usual gap between notes (at most 0.25 s), and a line that would be three
  // quarters FAST gets no box at all (the box is for the runs that stand out).
  const gapAt = (k) => (k > 0 && groups[k].line === groups[k - 1].line ? groups[k].t - tEnd(groups[k - 1]) : null);
  const gaps = groups.map((_, k) => gapAt(k)).filter((x) => x != null && x > 0).sort((a, b) => a - b);
  const cut = gaps.length ? Math.min(0.25, 0.65 * gaps[gaps.length >> 1]) : 0.25;
  const fast0 = (k) => (gapAt(k) != null && gapAt(k) < cut) || (k + 1 < groups.length && gapAt(k + 1) != null && gapAt(k + 1) < cut);
  const busy = new Set();
  for (const ln of new Set(groups.map((g) => g.line))) {
    const ks = groups.map((g, k) => k).filter((k) => groups[k].line === ln && !groups[k].grace);
    if (ks.length >= 4 && ks.filter(fast0).length > 0.75 * ks.length) busy.add(ln);
  }
  const fastAt = (k) => fast0(k) && !busy.has(groups[k].line);
  groups.forEach((g, k) => {
    if (lastLine != null && g.line !== lastLine) { box = strip; strip.append(el('span', 'br')); }
    lastLine = g.line;
    if (fastAt(k) && !g.grace) { if (box === strip) { box = el('span', 'grp'); strip.append(box); } }
    else box = strip;
    // risha, quiet (owner 2026-11-27: "shouldnt be too much"): a note with time before it is a down stroke (صد ↓);
    // a fast note (under 0.25 s after the one before) takes the other stroke; a note picked again and again ↓↑
    const stroke = g.t - prevT < 0.25 ? (prevStroke === 'down' ? 'up' : 'down') : 'down';
    // REP_ARROWS (2026-12-12, the tremolo builder: ×5 showed ↓↑ and ×9 ↓↑↓↑): a repeat shows one arrow per pick (up to 6);
    // a tremolo (رش) shows its strokes going on (↓↑↓↑…), not a count
    const alt = (k) => Array.from({ length: Math.min(6, k) }, (_, i) => (i % 2 ? '↑' : '↓')).join('') + (k > 6 ? '…' : '');
    const rs = g.tremSeg && g.count > 2 ? '↓↑↓↑…' : g.count > 1 ? alt(g.count) : stroke === 'down' ? '↓' : '↑';   // TREM_SHOW: a tremolo's strokes keep going
    prevStroke = g.count > 1 ? 'up' : stroke; prevT = g.notes[g.notes.length - 1].t;
    // every note shows its string and finger; tap it to see where it is (and hear it when not practicing)
    const c = el('button', 'chip' + (g.grace ? ' grace' : '') + (g.count > 1 ? ' multi' : '') + (g.tremSeg && g.count > 2 ? ' tremchip' : ''),
      `<span class="ar">${g.ar}${ornMark(g)}</span>${sfHTML(g) || `<span class="sf">${sf(g)}</span>`}${touchLabel(g) ? `<span class="tw">${touchLabel(g)}</span>` : ''}${g.count > 1 ? `<span class="x${g.tremSpan ? ' trem' : ''}">${xLabel(g)}</span>` : ''}` +
      `<i class="rs" aria-label="${rs === '↓' ? 'down stroke' : rs === '↑' ? 'up stroke' : 'down and up'}">${rs}${g.unsure ? ' ?' : ''}</i>`);
    c.type = 'button'; c.dataset.i = g.i; c.dataset.last = g.notes[g.notes.length - 1].i;
    c.title = `${g.name}: ${where(g)}`;
    // A10 (review 2026-12-13: chips were unlabelled buttons named "⁦سي♭⁩ ↓", with no place and no "now"): what VoiceOver says
    c.setAttribute('aria-label', `Note ${k + 1} of ${groups.length}: ${g.name}, ${where(g)}, ${rs === '↓' ? 'down stroke' : rs === '↑' ? 'up stroke' : `${g.count > 1 ? `${g.count} times, ` : ''}down and up`}`);
    c.addEventListener('click', () => {
      if (practice.active) { toast(`${g.ar}: ${whereSay(g)}`, 2500); return; }   // no sound while the mic listens
      audioCtx().resume(); playNote(g.midi, 0, 1.1); showBig(g);
    });
    box.append(c);
  });
  applyMemory();   // REMEMBER_IT
}
// REMEMBER_IT (TWO-PATHS-DESIGN, by notes: "remember it"; marks.md: memory grows by taking the support away step by step):
// in Slowly on the by-notes path each clean take of a line hides more of its notes (a quarter of them each time, the first
// note last), until he plays the line from memory. A note he plays right shows itself; "Show the notes" peeks for one take.
const memKey = () => `mem.${song.id}|${version.id}|${pass.id}|${lineNo}`;
const memOn = () => store.get('learnMode', null) === 'notes' && step === 'slow' && !song.exercise && /^\d+$/.test(String(lineNo)) && !earOn();
let memPeek = null;
function memOrder(n) { const odd = [], even = []; for (let i = n - 1; i >= 1; i--) (i % 2 ? odd : even).push(i); return [...odd, ...even, 0]; }
// TOMORROW_MEMORY: the line he last played clean (Slowly, a whole line), by day; the plan asks for one from an earlier day
// BY_EAR_GUIDE: the first By ear review due today for this song (js/by-ear.js), in the shape memYesterday gives
function earDue(target = goalSong()) {
  try { const it = byEar.due().find((x) => x.song === target.id && /^\d+$/.test(String(x.line))); return it ? { day: it.due, song: it.song, version: it.version, pass: it.pass, line: +it.line } : null; } catch (_) { return null; }
}
function memYesterday() {
  const t = dayKey(), a = store.get('memLine', null), b = store.get('memPrev', null);
  return a && a.day !== t ? a : b && b.day !== t ? b : null;
}
function memRecord() {
  const t = dayKey(), a = store.get('memLine', null);
  if (a && a.day !== t) store.set('memPrev', a);
  store.set('memLine', { day: t, song: song.id, version: version.id, pass: pass.id, line: lineNo });
}
// a plan step that asks for memory (Remember line N: every other note; Yesterday's line: all but the first)
const memStepLevel = (n) => { const it = currentGuideItem(); if (!it || !it.memory || step !== 'slow' || it.song !== song.id || String(it.section) !== String(lineNo)) return 0;
  return it.memory === 'all' ? Math.max(0, n - 1) : Math.ceil(n / 2); };
function applyMemory() {
  const chips = $$('#strip .chip'), stepLvl = earOn() ? 0 : memStepLevel(chips.length);
  const saved = Math.max(memOn() ? Math.min(chips.length, store.get(memKey(), 0)) : 0, stepLvl), peek = memPeek === memKey();
  const hide = new Set(memOrder(chips.length).slice(0, peek ? 0 : saved));
  chips.forEach((c, i) => c.classList.toggle('mem', hide.has(i)));
  $('#lesson').classList.toggle('memory', hide.size > 0);
  if (!hide.size) $('#lesson').classList.remove('memnow');
  const lab = $('#memLine'); if (!lab) return;
  lab.hidden = !saved;
  lab.querySelector('span').textContent = peek ? 'The notes are shown for this take.' : saved >= chips.length ? 'All from memory.' : `From memory: ${saved} of ${chips.length}`;
  const b = lab.querySelector('button'); b.textContent = peek ? 'Hide them' : 'Show the notes';
  b.onclick = () => { memPeek = peek ? null : memKey(); applyMemory(); };
}
function markStrip(i, cls) {
  const c = $$('#strip .chip').find((x) => i >= +x.dataset.i && i <= +x.dataset.last);
  if (c) { c.classList.remove('now', 'ok', 'bad', 'miss', 'close'); if (cls) c.classList.add(...cls.split(' ')); }
  for (const x of $$('#strip .chip')) { if (x.classList.contains('now')) x.setAttribute('aria-current', 'step'); else x.removeAttribute('aria-current'); }   // A10
  return c;
}
function setRealHud(n, next) {
  $('#realNote').innerHTML = n ? `<span class="rn-ar ar">${n.ar}</span>${ornMark(n)}<span class="rn-where">${whereSay(n)}</span>` : '';   // ORN_MARK
  $('#realNext').innerHTML = next && next.length ? `<span dir="rtl"><bdi class="next-lbl">Next ←</bdi> <span class="ar">${next.map((m) => m.ar + sfHTML(m)).join(' · ')}</span></span>` : '';
}
// Keep the current note just right of the middle of the note row, sliding smoothly (owner, 2026-11-28: "the notes need
// to go to the full left of the page for it to move ... move smoothly where the note playing is in the middle or a little
// to the right"). The row reads right to left, so the notes still to come stay in view on the left. scrollBy with the
// on-screen distance works the same in right-to-left rows on every browser.
// Calmer (owner, same day: "kind of aggressive with faster songs ... too fast to read"): the row stays still while the
// highlight walks along it; only when the playing note gets near the left (under 30% of the row) or is off to the right
// does the row glide once (450 ms, eased) to put it at 70%: one gentle shift every few notes instead of one per note.
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
function centerChip(c) {
  const strip = $('#strip'); if (!c || !strip) return;
  if (getComputedStyle(strip).flexWrap === 'wrap') {   // LINE_SHEET: rows; bring the playing row into view, gently
    const r = c.getBoundingClientRect(), s = strip.getBoundingClientRect();
    if (r.top < s.top + 4 || r.bottom > s.bottom - 4) strip.scrollTo({ top: strip.scrollTop + r.top - s.top - 8, behavior: reduceMotion ? 'auto' : 'smooth' });
    return;
  }
  const r = c.getBoundingClientRect(), s = strip.getBoundingClientRect();
  const at = (r.left + r.width / 2 - s.left) / s.width;
  if (at >= 0.3 && at <= 0.9) return;                      // still comfortably in view: do not move the row
  const delta = r.left + r.width / 2 - (s.left + s.width * 0.7);
  if (reduceMotion) { strip.scrollLeft += delta; return; }
  cancelAnimationFrame(centerChip.raf);
  const from = strip.scrollLeft, t0 = performance.now(), D = 450;
  const step = (now) => {
    const k = Math.min(1, (now - t0) / D), e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;   // ease in-out
    strip.scrollLeft = from + delta * e;
    if (k < 1) centerChip.raf = requestAnimationFrame(step);
  };
  centerChip.raf = requestAnimationFrame(step);
}
function showNow(n, notes) {
  if (MOTION.DOT_GLIDE && n && showNow.n === n && showNow.last && showNow.last.isConnected && showNow.last.classList.contains('now') && showNow.big === n.i) return;   // the same note: nothing to draw in this frame
  showNow.n = n;
  $$('#strip .chip.now').forEach((c) => { c.classList.remove('now'); c.removeAttribute('aria-current'); });
  if (!n) return;
  const c = markStrip(n.i, 'now');
  if (c && c !== showNow.last) { centerChip(c); showNow.last = c; }
  if (showNow.big !== n.i) {
    if (MOTION.DOT_GLIDE && showNow.big == null) drawBig.sec = 0;   /* the first note of a playing: the dot is on it already (musicMotion.lead), or is put there at once */
    showNow.big = n.i;
    const k = notes ? notes.indexOf(n) : -1;
    const nxt = k >= 0 ? groupsOf(notes.slice(k + 1).filter((m) => !m.grace)).slice(0, 3) : null;
    showBig(n, nxt); drawBig.sec = undefined;
    setRealHud(n, nxt);
  }
}

// speed choice: Listen 50/75/100 %, In time 60…100 %
let listenSpeed = store.get('listenSpeed', 0.75);
let timeSpeed = 0.6;
// Loop (owner, 2026-11-27: "maqam training should be able to train on loop"): after each take the next one starts by
// itself on the same microphone stream. In time increases speed after a clean round up to 100%.
// On by default for the 8 maqamat, with a switch on every lesson.
// LOOP_GUIDE (2026-12-11, the owner: "trying again takes 3 seconds, which I think it's annoying. It should be a loop";
// "it should speed up if you are in time, and then it should auto guide you"): Loop is on by default for every song
const LOOP_LEAD = true, LOOP_LEAD_S = 1.0, JOIN_CHIPS = true, COUNTDOWN_BAR = true, TIME_EXIT = true;
// LOOP_GAP (2026-12-11, the owner: "when it loops, the playback cursor doesn't give room for the player, it starts directly
// at the note"): Listen's loop and the song player's Start / End loop wait 1 s before they play again
const LOOP_GAP = true, LOOP_GAP_S = 1.0;
// SPLIT_REPEATS (the owner: "when there is a couple of the same note it says the note and a number above it, it shouldn't
// do that in timed, because these notes get grouped together where timing is different and it matters"): In time shows
// every repeated pick as its own chip; a tremolo run stays one chip
const SPLIT_REPEATS = true;
// TRAIN_AUTO (the owner: "most of the players just want to train ... holding an oud and a risha ... it should be auto hands
// free"): "Practice line" starts hands-free at once (it plays the line, then Slowly, In time, faster, the next line by
// themselves); a finger hint no longer stops the In time loop
const TRAIN_AUTO = true;
const loopOn = () => !currentGuideItem() && store.get('loop.' + song.id, true);
// Listen has its own loop (owner, 2026-11-28: "real player slow down is nice", loop a phrase): the line plays again and
// again, at the chosen speed, until Stop. Kept apart from the practice loop so one does not switch the other.
const listenLoopOn = () => !currentGuideItem() && store.get('loopListen', false);
function renderLoop() {
  const b = $('#loopBtn'); b.hidden = Boolean(currentGuideItem());
  const on = step === 'listen' ? listenLoopOn() : loopOn();
  b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
  b.innerHTML = `↻ Loop ${on ? 'on' : 'off'}`;
}
// All notes (F2): on an uploaded song that has notes left out of practice, one tap switches "Main notes only" off or on
// (the same setting as in Settings), so he can practice every written note.
function renderAllNotes() {
  const b = $('#allNotesBtn'), raw = version.passes.find((p) => p.id === pass.id) || version.passes[0], n = song.mine ? leftOut(raw) : 0;
  b.hidden = !n || Boolean(currentGuideItem());
  if (b.hidden) return;
  const on = !mainOnly;
  b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
  b.textContent = on ? `All ${raw.notes.length} notes: on` : `All ${raw.notes.length} notes: off`;
}
$('#allNotesBtn').addEventListener('click', () => {
  mainOnly = !mainOnly; store.set('mainOnly2', mainOnly); $('#mainOnly').checked = mainOnly;
  setPass(pass.id); route();
});
$('#loopBtn').addEventListener('click', () => {
  if (step === 'listen') store.set('loopListen', !listenLoopOn()); else store.set('loop.' + song.id, !loopOn());
  renderLoop();
});
// By ear (docs/memory/teaching-and-ui/oud-teaching.md: teachers have you listen, hum, then find the phrase on the oud): in Slowly the
// note names, the string and finger, and the neck's target are hidden while playing; each note shows itself (✓) once
// found; after 3 misses on one note it is revealed as a hint. Hear it first (the Hear it button plays the line).
const earOn = () => currentGuideItem() ? currentGuideItem().mode === 'ear' : store.get('byear', false);
function renderEar() {
  const b = $('#earBtn'); b.hidden = step !== 'slow' || Boolean(currentGuideItem()) || !earOn();   // BY_EAR: By ear is its own step now; the old Slowly switch shows only to switch it off
  b.classList.toggle('on', earOn()); b.setAttribute('aria-pressed', String(earOn()));
  b.textContent = `By ear: ${earOn() ? 'on' : 'off'}`;
  $('#lesson').classList.toggle('byear', earOn() && step === 'slow');
  // EAR_REAL: a by-ear Hear step: listen only, the answer hidden (he finds the notes in the next step)
  const earListen = step === 'listen' && currentGuideItem()?.learnMode === 'ear';
  $('#lesson').classList.toggle('earlisten', earListen);
  $('#earListen').hidden = !earListen;
  if (earListen) { $('#elTitle').textContent = song.title; $('#elMaq').textContent = maqamSaid(song); $('#elMaq').hidden = !song.maqam; }
  renderEarHint();
}
// EAR_HINT: the maqam's notes to try (tap one to hear it), the line slower, and "Show this note" (the same reveal as after
// three misses, when he asks); never the answer first
function renderEarHint() {
  const box = $('#earHint'), on = earOn() && step === 'slow';
  box.hidden = !on; if (!on) return;
  const mq = song.id === 'maqamat' ? version.id : maqamOf(song);
  const mv = mq && SONGS.find((s) => s.id === 'maqamat')?.versions.find((v) => v.id === mq);
  const own = mv && SHOW.HOME_SCALE && song.id !== 'maqamat' ? hintNotes(song, SONGS.find((s) => s.id === 'maqamat'), mq, NOTES) : null;
  const notes = own && own.length ? own : mv && !own ? [...new Set([...mv.lines[0], ...mv.lines[1]])].map((k) => NOTES[k]).filter(Boolean)
    : [...new Map(sectionNotes().map((n) => [n.midi, n])).values()].sort((x, y) => x.midi - y.midi);
  $('#earHintK').textContent = mq ? `${maybeMaqam(song) ? 'Possible' : 'From'} maqam ${MAQAM_NAME[mq]} ${MAQAM_AR[mq]}. Tap a note to hear it:` : 'Tap a note to hear it:';
  const row = $('#earHintNotes'); row.replaceChildren();
  for (const n of notes) {
    const b = el('button', 'eh-note', `<bdi class="ar">${n.ar}</bdi>${sfHTML(n)}`); b.type = 'button';
    b.addEventListener('click', () => { playNote(n.midi, 0, 1.2); practice.ignoreUntil = listener.now() + 1.6; });
    row.append(b);
  }
}
$('#earSlower').addEventListener('click', () => {
  const notes = sectionNotes(); if (!notes.length) return;
  practice.ignoreUntil = listener.now() + (notes[notes.length - 1].t - notes[0].t + 1.5) / 0.5 + 1;
  playPhrase(notes, 0.5);
});
$('#earShow').addEventListener('click', () => $('#lesson').classList.add('reveal'));
$('#earBtn').addEventListener('click', () => {
  store.set('byear', !earOn()); renderEar(); renderSay();
  if (earOn()) stopNoteSpeech();
  if (earOn()) toast('By ear: hear it, then find it', 4000);
});
// Spoken note names are part of the offline app. Ignore the speaker through the mic.
const sayOn = () => store.get('sayNotes', false);
function renderSay() {
  const b = $('#sayBtn'); b.hidden = step !== 'slow';
  b.classList.toggle('on', sayOn()); b.setAttribute('aria-pressed', String(sayOn()));
  b.textContent = `Say notes: ${sayOn() ? 'on' : 'off'}`;
  if (step === 'slow' && sayOn() && !earOn()) loadNoteCues(audioCtx()).catch(() => {});
}
$('#sayBtn').addEventListener('click', () => {
  store.set('sayNotes', !sayOn()); renderSay();
  if (sayOn()) {
    if (earOn()) { store.set('byear', false); renderEar(); }
    sayNote(practice.active ? practice.list[practice.wi] : waitGroups()[0]);
  } else stopNoteSpeech();
});
let currentSpeech = null;
function stopNoteSpeech() {
  const cue = currentSpeech;
  currentSpeech = null;
  if (!cue) return;
  clearTimeout(cue.timer);
  cue.source?.stop();
}
async function sayNote(n) {
  if (!sayOn() || earOn() || !n) return;
  const range = noteCue(n.name);
  if (!range) return;
  stopNoteSpeech();
  const ac = audioCtx(), cue = { source: null, timer: 0 };
  currentSpeech = cue;
  function finish() {
    if (currentSpeech !== cue) return;
    stopNoteSpeech();
    practice.speechUntil = listener.now() + 0.12;
  }
  function unavailable() {
    if (currentSpeech !== cue) return;
    finish();
    toast('Spoken notes unavailable. Reopen Oud Coach and try again.');
  }
  cue.timer = setTimeout(unavailable, 2300);
  try {
    const resumed = ac.state === 'running' ? Promise.resolve() : ac.resume();
    const [bank] = await Promise.all([loadNoteCues(ac), resumed]);
    if (currentSpeech !== cue) return;
    if (ac.state !== 'running') throw new Error('Audio is paused');
    const [start, duration] = range, source = ac.createBufferSource();
    source.buffer = bank;
    source.connect(ac.destination);
    source.onended = () => { source.disconnect(); finish(); };
    source.start(0, start, duration);
    cue.source = source;
    clearTimeout(cue.timer);
    cue.timer = setTimeout(finish, (duration + 0.25) * 1000);
  } catch (_) { unavailable(); }
}

const lessonOptions = $('#lessonOptions');
lessonOptions.addEventListener('keydown', e => {
  if (e.key === 'Escape' && lessonOptions.open) {
    lessonOptions.open = false;
    lessonOptions.querySelector('summary').focus();
  }
});
document.addEventListener('pointerdown', e => {
  if (lessonOptions.open && !lessonOptions.contains(e.target)) lessonOptions.open = false;
});

function waitGroups() {
  const groups = groupsOf(sectionNotes().filter(n => !n.grace));
  return focus ? groups.filter((_, k) => focus.ks.includes(k)) : groups;
}
function renderSpeeds() {
  const seg = $('#speedSeg'); seg.innerHTML = '';
  seg.hidden = step === 'slow';
  const opts = step === 'listen' ? (astraOn('SPEEDS') ? [0.5, 0.6, 0.75, 1] : [0.5, 0.75, 1]) : TIME_SPEEDS;
  const cur = step === 'listen' ? listenSpeed : timeSpeed;
  $('#lessonOptionsLabel').textContent = '';   // ONE_FOOT: the round button is always ⋯ More; the speed is in the main button's words
  seg.append(el('span', 'seg-label', 'Speed'));
  opts.forEach((v) => {
    const b = el('button', v === cur ? 'on' : '', pct(v)); b.type = 'button';
    b.addEventListener('click', () => {
      if (step === 'listen') { listenSpeed = v; store.set('listenSpeed', v); } else { timeSpeed = v; lessonTime.chosen = true; }
      stopEverything(); renderLesson();
    });
    seg.append(b);
  });
}

async function playPhrase(notes, speed, onEnd, sound = notes) {
  // DOZAN.PLAY_SET: where he answers with his own oud, a recording in another tuning would ask for one pitch and judge another
  const other = DOZAN.PLAY_SET && step !== 'listen' && !recordingFits(version, refHz()), mode = other ? null : playbackMode(), expected = location.hash, part = pass, selectedVersion = version;
  const isCurrent = () => location.hash === expected && pass === part && version === selectedVersion;
  if (mode && await real.load(mode)) {
    if (!isCurrent()) return;
    const chart = mode === 'player' ? fullPassNotes() : pass.notes;
    real.playNotes(mode === 'player' ? notesForSection(chart, lineNo) : notes, speed, played => {
      if (!played && mode === 'oud' && isCurrent()) player.play(notes, speed, onEnd, sound);
      else onEnd?.(played);
    }, chart);
  } else if (isCurrent()) {
    if (other) sayAppOud(playbackMode());
    player.play(notes, speed, onEnd, sound);
  }
}
/* once for each version and tuning: he turned the recording on, and the app's oud answers */
const appOudSaid = new Set();
async function sayAppOud(wanted) {
  const key = `${song.id}:${version.id}:${refHz()}`, line = appOudSays(version, refHz());
  if (!wanted || appOudSaid.has(key) || (wanted === 'player' && !(await hasSavedMedia()))) return;
  appOudSaid.add(key); toast(line, 5000);
}

// ---- step 1: listen
async function lessonListen() {
  const mode = playbackMode(), expected = location.hash, selected = pass;
  const available = await hasSavedMedia();
  if (mode) await real.load(mode);
  if (location.hash !== expected || pass !== selected || mode !== playbackMode() || step !== 'listen' || $('#lesson').hidden) return;
  const showReal = available && mode === 'player';
  const notes = showReal ? soundNotes() : sectionNotes();
  renderStrip(groupsOf(notes));
  const nxt0 = groupsOf(notes.slice(1).filter((m) => !m.grace)).slice(0, 3);
  showBig(notes[0], nxt0);
  setRealHud(notes[0], nxt0);
  const ownerSound = $('#myOudBtn');
  ownerSound.hidden = !computerComparison();
  ownerSound.textContent = mode === 'oud' ? 'My oud: on' : 'My oud: off';
  ownerSound.classList.toggle('on', mode === 'oud');
  ownerSound.setAttribute('aria-pressed', String(mode === 'oud'));
  ownerSound.onclick = () => {
    const on = playbackMode() !== 'oud';
    store.set('myOudPlayback', on);
    realMode = false; useRealInListen = false;
    store.set('realMode', false); store.set('useReal', false);
    stopEverything(); renderLesson();
  };
  $('#realStage').hidden = !showReal;
  $('#lesson').classList.toggle('has-real', showReal);
  $('#big').hidden = false;   // keep the wood neck visible in sync under the video
  const rb = $('#realBtn');
  const anchor = $('#earBtn');   // FOOT_TWO (.147, the owner's phone: the upload's extra button squeezed the row): always in the ⋯ menu
  if (rb.nextElementSibling !== anchor) anchor.before(rb);
  if (version.media && !song.exercise) {
    rb.hidden = false;
    rb.classList.toggle('on', showReal && !song.mine);
    rb.textContent = !available ? 'Load the recording' : song.mine
      ? (showReal ? 'Hear the notes' : 'Hear the recording')
      : (showReal ? 'Real recording: on' : 'Real recording: off');   // U9: one name for the audio
    rb.onclick = () => {
      if (!available) { pendingWatch = false; toast(`Choose ${version.media.file} from your files or photos.`, 4500); $('#realFile').click(); return; }
      useRealInListen = !showReal; realMode = useRealInListen;
      store.set('useReal', useRealInListen); store.set('realMode', realMode);
      stopEverything(); renderLesson();
    };
  } else rb.hidden = true;
  // AGAIN_RESTART (2026-12-06, the owner: "the player, when doing a song, it says again where it continues instead of playing
  // again. And you can't play again, make it to play again"): "Again" always plays the line from its start; when the real
  // player was stopped part way, "Continue" resumes there (his 12-03 wish), beside it, never in its place
  const again = () => { real.resume = null; listen(); };
  const idle = () => {
    const heard = prog.get(lineNo).heard, part = !!(real.resume && playbackMode() && lessonListen.partAt === `${song.id}|${version.id}|${pass.id}|${lineNo}`);
    setActions(part
      ? [{ label: '▶ Continue', primary: true, fn: listen, id: 'mainBtn' }, { label: '↺ From the start', fn: again }]
      : heard
        ? [{ label: narrowFoot() ? 'Slowly ›' : 'Next: play it slowly ›', primary: true, fn: () => setStep('slow'), id: 'mainBtn' }, { label: '▶ Again', fn: again, round: narrowFoot() }]
        : [{ label: `▶ Listen${listenSpeed < 1 ? ` · ${pct(listenSpeed)}` : ''}`, primary: true, fn: listen, id: 'mainBtn' }]);
  };
  const gen = lessonListen.gen = (lessonListen.gen || 0) + 1;
  const stillHere = () => gen === lessonListen.gen && !lessonListen.stopped && step === 'listen' && !$('#lesson').hidden;
  let playRequest = 0;
  const listen = async () => {
    clearTimeout(lessonListen.gapT);   // B6: Again during the loop's wait plays once, not twice
    const request = ++playRequest;
    lessonListen.stopped = false;
    setActions([{ label: '■ Stop', primary: true, cls: 'stop', fn: () => { playRequest++; lessonListen.stopped = true; lessonListen.handsFree = null; player.stop(); real.stop(); lessonListen.partAt = `${song.id}|${version.id}|${pass.id}|${lineNo}`; idle(); }, id: 'mainBtn' }]);
    const done = (played = true) => {
      if (!played) { lessonListen.handsFree = null; idle(); return; }   // HANDS_FREE: a playback that could not start ends it
      prog.set(lineNo, { heard: 1 }); $$('#steps button')[0].classList.add('ok');
      if (guideResult(true)) return;
      if (HANDS_FREE && lessonListen.handsFree === `${song.id}|${version.id}|${pass.id}|${location.hash}` && stillHere()) {   // HANDS_FREE: heard once, then Slowly by itself
        lessonListen.handsFree = null; let k = 2;
        clearInterval(lessonListen.hfTimer);   // (review) kept on lessonListen so stopEverything() cancels it
        const t = lessonListen.hfTimer = setInterval(() => { if (!stillHere()) { clearInterval(t); return; } if (--k <= 0) { clearInterval(t); setStep('slow'); practice.start('wait'); } else say(`Now slowly · ${k}`); }, 1000);
        say('Now slowly · 2'); setActions([{ label: '■ Stop', primary: true, cls: 'stop', fn: () => { clearInterval(t); say(''); idle(); }, id: 'mainBtn' }]);
        return;
      }
      if (listenLoopOn() && stillHere()) { if (LOOP_GAP) { idle(); clearTimeout(lessonListen.gapT); lessonListen.gapT = setTimeout(() => { if (listenLoopOn() && stillHere() && !lessonListen.stopped) listen(); }, LOOP_GAP_S * 1000); } else listen(); }   // LOOP_GAP
      else idle();
    };
    if (song.mine && !mode && PLUCKS_ON && store.get('myOudPlayback', true) && !plucksReady()) {
      // Unlock audio on the tap, and give the selected oud samples time to load.
      audioCtx().resume().catch(() => {});
      await loadPlucks();
      if (request !== playRequest || !stillHere() || location.hash !== expected || playbackMode()) return;
    }
    playPhrase(sectionNotes(), listenSpeed, done, soundNotes());
  };
  idle();
  capture.play = again; capture.render();
  if (capture.on && capture.autoplay) { capture.autoplay = false; listen(); }   // CAPTURE: &play=1 plays from the first frame
  fitStage();   // RC1 (recheck 2026-12-13): the strip and the note arrive after the awaits above, so fit again now
  const hfKey = `${song.id}|${version.id}|${pass.id}|${location.hash}`;
  if (lessonListen.handsFree && lessonListen.handsFree !== hfKey) lessonListen.handsFree = null;   // he went elsewhere
  if (HANDS_FREE && lessonListen.handsFree === hfKey && loopOn()) listen();   // HANDS_FREE: the next line plays by itself
  else if (lessonListen.auto === location.hash && currentGuideItem()) {
    lessonListen.auto = null;
    listen();
  }
}

// ---- step 2: slowly (the coach waits for each note)
function lessonSlow() {
  const list = groupsOf(sectionNotes().filter((n) => !n.grace));
  renderStrip(list, { quiet: true });
  showBig(list[0], list.slice(1, 4), TREM_RATE && isTremG(list[0]) ? ` · ×${tremNeed(list[0])} رش` : needPicks(list[0]) > 1 ? ` · ${needPicks(list[0])} plucks` : '');   // a tremolo asks for 3 picks, never its strokes (TREM_SHOW); TREM_RATE: its strokes; WHERE_ONE_LINE (2026-12-12, fit builder): "2 picks", not "pick it 2 times", which wrapped at 320 px and pushed Next under the bar; TREM_WHERE_SHORT (lead, 2026-12-13): "×4 رش" as the chip says, not "رش: 4 quick strokes" (411 px at 24 px, wrapped on every phone)
  if (PASS_HOLDS && !focus && !currentGuideItem()) say(PASS_TEXT.slowShort, 'rule');   // PASS_HOLDS: the rule before he starts; RC15: a muted line under the instruction
  setActions([{ label: '🎤 Start', primary: true, fn: () => practice.start('wait'), id: 'mainBtn' },
    { label: '▶ Hear it', round: true, fn: () => playPhrase(sectionNotes(), 0.75) }]);
}

// ---- step 3: in time (notes slide to the line)
function lessonTime() {
  const best = prog.get(lineNo).time;
  if (!lessonTime.chosen) timeSpeed = currentGuideItem()?.speed ?? openSpeed(best, fasterThan);   // SPEED_KEPT (js/lesson-plan.js)
  lessonTime.chosen = false;
  renderSpeeds();
  // IN_TIME_STAGE: the lane shows the chips Start will move, where they will be at the Start tap (three beats and the 0.3 s
  // lead before the first note), so nothing jumps; under it "First" + the note and its place, and the neck at that note
  const groups = groupsOf(sectionNotes(), { splitRepeats: SPLIT_REPEATS }), bt = songBeat(sectionNotes());
  if (MOTION.RUN_UP && lessonTime.round) {   /* the next round of the loop: the lane is already empty, as its run-up begins */
    const run = runUp(bt / timeSpeed, !!(loopSay.cue && loopSay.cue.until > performance.now())), from = groups[0].t - (run.seconds + 0.08) * timeSpeed;
    lane.build(groups, bt, run.beats); lane.fitRun(from); lane.update(from);
  } else { lane.build(groups, bt); lane.fitRest(groups[0].t - 3 * bt - 0.3 * timeSpeed); lane.update(groups[0].t - 3 * bt - 0.3 * timeSpeed); }
  const first = groups.find((g) => !g.grace);
  showBig(first, null);
  $('#bigWhere').textContent = 'Get ready';
  $('#bigNext').innerHTML = first ? `<span class="nx1"><span class="next-lbl">First</span> <bdi class="ar">${first.ar}</bdi> <small>${whereSay(first)}</small></span>` : '';
  $('#countIn').textContent = ''; $('#cinDots').classList.remove('on'); $('#lane').style.setProperty('--p', '0');
  if (PASS_HOLDS && !currentGuideItem()) say(PASS_TEXT.timeShort, 'rule');   // PASS_HOLDS: the rule before he starts; RC15: a muted line
  setActions([{ label: `🎤 Start${timeSpeed < 1 ? ` · ${pct(timeSpeed)}` : ''}`, primary: true, fn: () => practice.start('along'), id: 'mainBtn' },
    { label: '▶ Hear it', round: true, fn: () => playPhrase(sectionNotes(), timeSpeed, null, soundNotes()) }]);
}

// moving lane for "In time": future notes come from the left (Arabic order) to the line on the right
// ONE_SPEED (2026-12-12, motion.md F3 / fix 4: the lane ran 85-184 px/s on line 1 because close notes were pushed apart in
// space but not in time; lessonui): in a lane distance IS time, so each line has one speed: fast enough that the two
// closest notes sit a chip apart (LANE_MIN..LANE_MAX px per song second), and slow enough that the first chip is in the
// lane from the first click of the count-in. Notes still closer than a chip get narrow ("tight") chips, never more space.
// IN_TIME_STAGE (lesson-design.md L3): the chip coming to the fret is the one "now" (pearl, a little bigger); a chip within
// a beat of the fret warms to brass; beat lines ride with the notes; a hit plucks the chip (motion.md fix 5).
const PPS = 170, LANE_GAP = 86, LANE_MIN = 150, LANE_MAX = 340, HIT_AT = 0.74;
const lane = {
  groups: [], pps: PPS, beat: null, lines: [], shift: 0, shiftFrom: 0,
  build(groups, beatRef = null, leadBeats = 3) {
    const box = $('#lane'); this.shift = 0; this.shiftFor = 0;
    for (const c of box.querySelectorAll('.lchip')) box.removeChild(c);
    this.groups = groups; this.beat = beatRef;
    const W = box.clientWidth || 358, hit = W * HIT_AT;
    let need = LANE_MIN;
    for (let k = 1; k < groups.length; k++) {
      const dt = groups[k].t - groups[k - 1].t;
      if (dt > 0.02) need = Math.max(need, (groups[k].grace || groups[k - 1].grace ? 0.7 : 1) * LANE_GAP / dt);
    }
    let pps = Math.min(LANE_MAX, need);
    if (beatRef) pps = Math.max(110, Math.min(pps, (hit - 44) / (3 * beatRef + 0.3 * timeSpeed)));   // the count-in: the first chip whole in view at the Start tap
    this.pps = pps;
    const t0 = groups[0].t;
    // LANE_ROWS (critique L1, 2026-12-12: tight chips were at least 40 px wide however close, so close notes overlapped,
    // "صولري"): two neighbours whose chips (as drawn, the "now" one 12% bigger) would touch take turns above and below the
    // middle (row-a / row-b, 64 px tall), so a chip's room is the distance to the next chip in ITS row; the name gets
    // smaller only when even that is short (fit-m 24 px, fit-s 20 px)
    groups.forEach((g) => {
      g.state = null; g.cls = ''; g.L = (g.t - t0) * pps;
      g.el = el('div', 'lchip' + (g.grace ? ' grace' : '') + (g.tremSeg && g.count > 2 ? ' tremchip' : ''),
        `<div class="lc"><span class="ar">${g.ar}${ornMark(g)}</span>${sfHTML(g, '', g.unsure ? '<i>?</i>' : '') || `<span class="sf">${sf(g)}</span>`}</div>${g.count > 1 ? `<span class="x${g.tremSpan ? ' trem' : ''}">${xLabel(g)}</span>` : ''}`);   // ORN_MARK: in the name's line
      g.el.style.visibility = 'hidden';   // until update() places it (else, for a frame, every chip sat at the lane's left edge)
      box.append(g.el); g.nw = g.el.firstChild.offsetWidth || 72;
    });
    const gapPx = (a, b) => (groups[b].t - groups[a].t) * pps;
    const near = (a, b) => a >= 0 && b < groups.length && !groups[a].grace && !groups[b].grace && gapPx(a, b) < Math.max(LANE_GAP - 6, (groups[a].nw + groups[b].nw) / 2 * 1.12 + 4);
    let row = 0;
    groups.forEach((g, k) => {
      const tight = near(k - 1, k) || near(k, k + 1);
      if (tight) {
        row = near(k - 1, k) ? 1 - row : 0;
        const same = Math.min(near(k - 2, k - 1) && near(k - 1, k) ? gapPx(k - 2, k) : 1e9, near(k, k + 1) && near(k + 1, k + 2) ? gapPx(k, k + 2) : 1e9);
        const room = Math.max(30, Math.min(72, Math.round(same / 1.12 - 6)));
        g.el.classList.add('tight', row ? 'row-b' : 'row-a');
        // NAME_WHOLE (review 2026-12-13 R4: 330 of 1224 lane names were cut, "صول" in an 18 px box): the largest name size
        // that fits the room (28, 24, 20, then 17 px), and the box never narrower than the name it carries
        const ar = g.el.querySelector('.ar'); let fit = '', need = 0;
        // SF_ALL: the string and finger stand in one line where the chip has the room, else one above the other ("S2" over "F1")
        const lab = sfOn() ? g.el.querySelector('.sf') : null; let labW = lab ? lab.getBoundingClientRect().width : 0;
        if (lab && Math.ceil(labW) + 10 > room) { lab.classList.add('stack'); labW = lab.getBoundingClientRect().width; }
        for (const f of ['', 'fit-m', 'fit-s', 'fit-xs']) {
          if (fit) g.el.classList.remove(fit); if (f) g.el.classList.add(f); fit = f;
          need = Math.ceil(ar.getBoundingClientRect().width) + 12; if (need <= room) break;   // 4 + 4 padding, 2 + 2 border
        }
        g.el.firstChild.style.width = `${Math.max(room, need, lab ? Math.ceil(labW) + 6 : 0)}px`;
      }
      g.hw = (g.el.offsetWidth || 72) / 2;   // LANE_FIT
    });
    // beat lines, one per beat of the song, from three beats before the first note to the end
    const bx = $('#laneBeats'); bx.textContent = ''; this.lines = [];
    if (beatRef) {
      const tEnd = groups[groups.length - 1].t + beatRef;
      for (let t = t0 - leadBeats * beatRef; t <= tEnd + 1e-6 && this.lines.length < 400; t += beatRef) { const i = document.createElement('i'); bx.append(i); this.lines.push({ el: i, L: (t - t0) * pps }); }
    }
  },
  // where the strip is at song time nowRef: each chip reaches the line exactly at its own time
  offset(now) { return (now - this.groups[0].t) * this.pps; },
  // LANE_REST (2026-12-12, overall critique item 6: at rest the first chip was cut by the left edge, -25..47 px at 390, off
  // screen at 320): at rest the strip sits right by what the first chip needs to be whole (12 px in); from the Start tap that
  // shift eases out over the first count-in beat, so nothing jumps and every chip still reaches the line at its own time
  fitRest(nowRef) {
    this.shift = 0; const g = this.groups[0]; if (!g) return;
    const W = $('#lane').clientWidth || 340, left = W * HIT_AT - (g.L - this.offset(nowRef)) - (g.hw || 36);
    this.shift = Math.max(0, 12 - left); this.shiftFrom = nowRef;
  },
  // RUN_UP: the first note starts beyond the left edge; what the way at the song's speed lacks for that eases out over most of the run-up
  fitRun(nowRef) {
    this.shift = 0; const g = this.groups[0]; if (!g) return;
    const right = ($('#lane').clientWidth || 340) * HIT_AT - (g.L - this.offset(nowRef)) + (g.hw || 36);
    const way = this.pps * (g.t - nowRef);   /* on a wide screen it may start inside the lane rather than rush in: a third more than its way at most */
    this.shift = -Math.min(way * 0.35, Math.max(0, right + 30)); this.shiftFrom = nowRef; this.shiftFor = (g.t - nowRef) * 0.75;
  },
  update(nowRef) {
    const W = $('#lane').clientWidth || 340, off = this.offset(nowRef);
    const k = this.shift ? Math.min(1, Math.max(0, (nowRef - this.shiftFrom) / (this.shiftFor || this.beat || 0.5))) : 1, hit = W * HIT_AT + this.shift * (1 - k) ** 2;
    let due = null; for (const g of this.groups) if (!g.grace && !g.state && g.t > nowRef - 0.12) { due = g; break; }
    const soon = this.beat || 0.5;
    for (const g of this.groups) {
      const x = hit - (g.L - off);
      g.el.style.transform = `translateX(${(x - (g.hw || 36)).toFixed(1)}px)`;   // LANE_FIT: centred on its own width
      g.el.style.visibility = x < -100 || x > W + 100 ? 'hidden' : 'visible';
      const cls = g.state ? '' : g === due ? 'now' : !g.grace && g.t > nowRef && g.t - nowRef <= soon ? 'near' : '';
      if (cls !== g.cls) { if (g.cls) g.el.classList.remove(g.cls); if (cls) g.el.classList.add(cls); g.cls = cls; }
    }
    for (const l of this.lines) l.el.style.transform = `translateX(${(hit - (l.L - off)).toFixed(1)}px)`;
  },
  mark(g, state) {
    g.state = state; g.el.classList.remove('ok', 'bad', 'miss', 'close', 'up', 'down', 'now', 'near'); g.cls = '';
    if (state) g.el.classList.add(...state.split(' '));
    const lc = g.el.firstChild;
    if (state === 'ok' && !reduceMotion && lc && lc.animate) lc.animate([{ transform: 'scale(1.08)' }, { transform: 'none' }], { duration: 160, easing: 'cubic-bezier(.2,.8,.2,1)' });
  },
};

// ------------------------------------------------------------------ playback: computer sound
const player = {
  playing: false, raf: 0, endsAt: 0,
  // notes = what is shown (main notes when that setting is on); sound = what is played
  // (every pick of the version, so it sounds like the real player)
  play(notes, speed, onEnd, sound = notes) {
    this.stop(); real.stop();
    const ac = audioCtx(); ac.resume();
    const base = Math.min(notes[0].t, sound[0].t), t0 = ac.currentTime + 0.15;
    const lastEnd = (list) => { const l = list[list.length - 1]; return l.t + Math.min(1.2, l.dur); };
    const end = (Math.max(lastEnd(notes), lastEnd(sound)) - base) / speed;
    // his own plucks (js/plucks.js) when loaded and My oud is on; the computer oud otherwise
    if (PLUCKS_ON && plucksReady() && store.get('myOudPlayback', true)) playPlucks(sound, t0 + (sound[0].t - base) / speed, sound[0].t, speed, pass.tremolo);   // an upload's tremolo spans (TREM_PLAY)
    else { ornamentNotes(sound).forEach((n) => playNote(n.midi, t0 + (n.t - base) / speed, n.dur / speed)); if (PLUCKS_ON) loadPlucks(); }   // ORN_PLAY: an upload's ornaments with their main notes
    this.playing = true; showNow.big = null; this.endsAt = t0 + end + 0.3;
    this.clock = { ac, t0, base, speed, notes };   // MUSIC_MOTION / tests: a note's sound starts at t0 + (n.t - base) / speed on ac's clock
    if (!practice.active) musicMotion.lead(notes[0], 0.15 + (notes[0].t - base) / speed + heardLag(ac) - FRAME_LEAD);
    const tick = () => {
      if (!this.playing) return;
      // MUSIC_MOTION: the time HEARD (the audio clock less the output's delay), so what moves lands with the sound
      // and one frame ahead (FRAME_LEAD): what this frame draws is on the glass about one frame later
      const now = (ac.currentTime - heardLag(ac) + FRAME_LEAD - t0) * speed + base;
      let cur = null, ci = -1; for (let k = 0; k < notes.length; k++) if (notes[k].t <= now) { cur = notes[k]; ci = k; }
      if (cur && !practice.active) { showNow(cur, notes); musicMotion.frame(now, notes, ci, speed); }
      if (ac.currentTime - t0 > end + 0.2) { this.stop(); onEnd && onEnd(); return; }
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  },
  stop() {
    if (!this.playing) return;
    this.playing = false; cancelAnimationFrame(this.raf); stopAll(); stopPlucks(); musicMotion.reset(); if (!practice.active) showNow(null);
  },
};
// MUSIC_MOTION (2026-12-14, the owner: "alive where the music is, quiet everywhere else"; docs/memory/teaching-and-ui/quality.md,
// Motion standard): while a phrase plays, (1) the note now playing glows: a pearl glow rises at its onset and settles; (2) the
// plucked string shakes a few px, damped, from the finger to the body, dying away with the note; (3) the finger dot SLIDES
// from the last place to the next with the neck's own fret maths, arriving at the next onset (never a jump, never a dot left
// behind: the neck is redrawn at the onset with the dot where the slide ended); (4) the playing note's risha arrow strikes
// once. Every phase is computed from the player's clock in frame(), never a timer of its own. Reduce Motion: no shake, no
// slide, the glow is a plain colour (.lit). MUSIC_MOTION = false: none of it.
const MUSIC_MOTION = true;
const FRAME_LEAD = 1 / 60;
const heardLag = (ac) => Math.min(0.1, Math.max(0, ac.outputLatency || 0));
const musicMotion = {
  last: -1, gone: -1, led: false, onT: 0, line: null, vib: null, fd: null, ghost: null,
  css(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); },
  ms(name, d) { const v = parseFloat(this.css(name)); return Number.isFinite(v) ? v : d; },
  pos(n) { return n && n.string && !n.under ? (n.finger ? { x: neckX(n.midi, n.string), y: neckY(n.string) } : { x: NECK.nut + 24, y: neckY(n.string), open: true }) : null; },
  // the frame of one tick: now = the song time heard; ci = the index of the note sounding in notes
  frame(now, notes, ci, speed) {
    if (!MUSIC_MOTION || ci < 0) return;
    const n = notes[ci];
    if (ci !== this.last) { this.last = ci; this.led = false; this.onT = n.t; this.onset(n, Math.max(0, (now - n.t) / speed)); }
    if (reduceMotion) return;
    this.shake(n, (now - this.onT) / speed);
    if (MOTION.DOT_GLIDE) { this.glide(n, notes[ci + 1], ci, now, speed); return; }
    this.slide(n, notes[ci + 1], now, speed);
  },
  onset(n, late) {
    const note = $('#bigNote'); note.dataset.i = n.i;
    if (reduceMotion || !note.animate) note.classList.add('lit');
    else {
      const g0 = this.css('--pearl-glow'), g1 = this.css('--pearl-2');
      const a = note.animate([{ textShadow: `0 0 36px ${g0}` }, { textShadow: `0 0 18px ${g1}, 0 0 44px ${g0}`, offset: 0.1 }, { textShadow: `0 0 36px ${g0}` }],
        { duration: this.ms('--m-slow', 600), easing: 'ease-out', id: 'mm-glow' });
      a.currentTime = late * 1000;   // the first frame after the onset is already that far into the glow
    }
    // the plucked string: from the finger (or the nut) to the body, as a path that can bend
    const svg = $('#neck svg'); this.line = this.vib = this.fd = null; this.ghost = null;
    if (svg && n.string) {
      this.fd = svg.querySelector('.fdot');
      const line = svg.querySelector('line.str.on');
      if (line && !reduceMotion) {
        const p = this.pos(n), x1 = p.open ? NECK.nut : p.x;
        const vib = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        vib.setAttribute('class', 'str on vib'); vib.setAttribute('style', line.getAttribute('style'));
        vib.dataset.x1 = x1; vib.dataset.y = p.y;
        line.setAttribute('x2', x1.toFixed(1)); line.after(vib);
        this.line = line; this.vib = vib;
      }
    }
    // the risha arrow of the stroke now playing strikes once (the k-th pick of a chip takes the k-th arrow's direction)
    const c = $('#strip .chip.now'), rs = c && c.querySelector('.rs');
    if (rs && !reduceMotion && rs.animate) {
      const k = Math.max(0, n.i - +c.dataset.i), ch = (rs.textContent.replace(/…| \?/g, '')[k % Math.max(1, rs.textContent.replace(/…| \?/g, '').length)]) || '↓';
      const dy = ch === '↑' ? -3 : 3, hi = this.css('--text-hi');
      const a = rs.animate([{ transform: 'none' }, { transform: `translateY(${dy}px)`, color: hi, offset: 0.3 }, { transform: 'none' }],
        { duration: this.ms('--m-pluck', 160), easing: 'ease-out', id: 'mm-strike' });
      a.currentTime = Math.min(late * 1000, 40);
    }
  },
  // a damped vibration: A px at the pluck, cos at 11 Hz, falling away in a time set by the note (0.12-0.45 s)
  shake(n, el) {
    const v = this.vib; if (!v || !v.isConnected) return;
    const tau = Math.min(0.45, Math.max(0.12, (n.dur || 0.4) * 0.5)), env = Math.exp(-el / tau);
    const amp = env < 0.03 ? 0 : 2.4 * env * Math.cos(2 * Math.PI * 11 * el);
    const x1 = +v.dataset.x1, y = +v.dataset.y, x2 = NECK.W, xm = (x1 + x2) / 2;
    v.setAttribute('d', `M${x1.toFixed(1)} ${y}Q${xm.toFixed(1)} ${(y + 2 * amp).toFixed(2)} ${x2} ${y}`); v.dataset.amp = amp.toFixed(2);
  },
  // the finger leaves for the next place in the last part of the gap (at most 0.2 s, at most 45% of the gap) and lands on
  // the onset; to an open string it lifts (fades) on the way to the nut; from an open string a dot comes in from the nut
  slide(n, nx, now, speed) {
    const a = this.pos(n), b = this.pos(nx);
    if (!a || !b || (a.open && b.open)) return;
    const win = Math.min(0.45 * (nx.t - n.t), 0.2 * speed), from = nx.t - win;
    const k = win > 0 ? Math.min(1, Math.max(0, (now - from) / win)) : 0;
    const e = 0.5 * k + 0.5 * (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);   // half ease-in-out, half even: it sets off softly and lands as a finger does, still moving at the onset (an ease that stops early sat within 1 px 30 ms before the sound)
    if (!a.open) {
      if (!this.fd || !this.fd.isConnected) return;
      if (k <= 0) { if (this.fd.hasAttribute('transform')) { this.fd.removeAttribute('transform'); this.fd.style.opacity = ''; } return; }   // still at rest
      const dx = (b.x - a.x) * e, dy = (b.y - a.y) * e;
      this.fd.setAttribute('transform', `translate(${dx.toFixed(2)} ${dy.toFixed(2)})`);
      this.fd.style.opacity = b.open ? String(1 - e) : '';
      return;
    }
    // from an open string: one ghost dot (never two), from the nut to the next place
    if (k <= 0) return;
    const svg = $('#neck svg'); if (!svg) return;
    if (!this.ghost || !this.ghost.isConnected) {
      this.ghost = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      this.ghost.setAttribute('class', 'dot mm-ghost'); this.ghost.setAttribute('r', '13'); svg.querySelector('g').append(this.ghost);
    }
    this.ghost.setAttribute('cx', (a.x + (b.x - a.x) * e).toFixed(2)); this.ghost.setAttribute('cy', (a.y + (b.y - a.y) * e).toFixed(2));
    this.ghost.style.opacity = String(e);
  },
  // DOT_GLIDE: the lesson's one dot leaves so that it lands just before the next sound (js/glide.js glidePlan)
  glide(n, nx, ci, now, speed) {
    const a = this.pos(n), b = this.pos(nx); if (this.gone === ci || !a || !b) return;
    const gap = (nx.t - n.t) / speed, t = (now - n.t) / speed, plan = glidePlan(gap, Math.hypot(b.x - a.x, b.y - a.y));
    if (t < plan.leave) return;
    this.gone = ci; lessonDot().go(nx, plan.dur ? Math.min(plan.dur, Math.max(0, plan.leave + plan.dur - t)) : 0);
  },
  // DOT_GLIDE: a new playing (Start again, Listen's Loop) may begin far from where the last one ended: in the `sec` seconds before its first
  // sound the dot goes to the first place, so that the first note is never shown somewhere else
  lead(n, sec) {
    if (!MUSIC_MOTION || !MOTION.DOT_GLIDE || reduceMotion || !lessonDot.n) return;
    this.led = true; lessonDot().go(n, Math.max(0, sec));
  },
  reset() {
    if (MOTION.DOT_GLIDE && (this.led || (this.gone >= 0 && this.last === this.gone))) lessonDot().go(lessonDot.n);   /* stopped on the way: back to the note on the card */
    this.gone = -1; this.led = false;
    this.last = -1; const note = $('#bigNote'); if (note) { note.classList.remove('lit'); delete note.dataset.i; }
    if (this.vib) this.vib.remove(); if (this.line && this.line.isConnected) this.line.setAttribute('x2', NECK.W);
    if (this.fd) { this.fd.removeAttribute('transform'); this.fd.style.opacity = ''; }
    if (this.ghost) this.ghost.remove();
    this.vib = this.line = this.fd = this.ghost = null;
  },
};

// CAPTURE (2026-12-14, the owner's TikTok notes): a clean 9:16 view of the whole song for screen recording. Opened by
// ?tiktok=1 on #/lesson/all/listen (&play=1: it plays at once, for automated capture) or by "Clean view for recording" in
// Listen's ⋯ menu. Only the song's title (small, top), the playing note with its string and finger, the neck and the
// line's chips (risha arrows, ½♭, Fast boxes); no header, tab bar, buttons or hints. TikTok's safe zones are kept empty:
// 12% at the top, 18% at the bottom, 14% on the right (style-lesson.css "CAPTURE"), and never less than the phone's
// insets. A tap starts the song; while it plays a tap shows a small Exit for 3 s. The stage is laid out for a 360 x 600
// phone and zoomed to the space left (--cap-zoom), so 1080 x 1920 looks as a phone does.
const CAPTURE = true;
const capture = {
  on: false, autoplay: false, exitT: 0,
  init() {
    if (!CAPTURE) return;
    /* CAPTURE_HASH (2026-12-14): the options may also come after the hash (#/lesson/all/listen?tiktok=1&play=1): moved before it */
    if (location.hash.includes('?')) { const [h, qs] = location.hash.split('?'); const m = new URLSearchParams(location.search); new URLSearchParams(qs).forEach((v, k) => m.set(k, v)); history.replaceState(history.state, '', location.pathname + '?' + m + h); }
    const q = new URLSearchParams(location.search);
    if (q.get('tiktok') === '1') { this.on = true; this.autoplay = q.get('play') === '1'; if (!/^#\/lesson\/all\/listen/.test(location.hash)) location.replace(location.pathname + location.search + '#/lesson/all/listen'); }
    $('#captureBtn').addEventListener('click', () => { $('#lessonOptions').open = false; this.enter(); });
    $('#capExit').addEventListener('click', (e) => { e.stopPropagation(); this.exit(); });
    $('#lesson').addEventListener('click', (e) => {
      if (!this.on || e.target.closest('#capExit')) return;
      e.preventDefault(); e.stopPropagation();   // no chip, no button: a tap starts the song, or shows Exit while it plays
      if (!(player.playing || real.playing) && this.play) this.play();   // Listen's own "from the start" (lessonListen)
      this.showExit();
    }, true);
    addEventListener('resize', () => this.size());
  },
  enter() {
    this.on = true; history.replaceState(history.state, '', location.pathname + '?tiktok=1#/lesson/all/listen');
    if (location.hash === '#/lesson/all/listen' && !$('#lesson').hidden) { stopEverything(); renderLesson(); } else route();
  },
  exit() {
    this.on = false; clearTimeout(this.exitT);
    history.replaceState(history.state, '', location.pathname + location.hash);
    this.render(); fitStage();
  },
  showExit() { const x = $('#capExit'); x.hidden = false; clearTimeout(this.exitT); this.exitT = setTimeout(() => { x.hidden = true; }, 3000); },
  size() {
    if (!this.on) return;
    const k = Math.min((innerWidth * 0.8) / 360, (innerHeight * 0.7) / 600);
    document.documentElement.style.setProperty('--cap-zoom', String(Math.max(0.75, Math.round(k * 100) / 100)));
  },
  render() {
    const on = this.on && !$('#lesson').hidden && step === 'listen' && lineNo === 'all';
    document.documentElement.classList.toggle('capture', on);
    $('#captureBtn').hidden = step !== 'listen';
    const t = $('#capTitle'); t.hidden = !on;
    if (on) { t.textContent = song.title; t.classList.toggle('ar', /[؀-ۿ]/.test(song.title)); this.size(); }
    else $('#capExit').hidden = true;
  },
};
capture.init();
addEventListener('hashchange', () => setTimeout(() => capture.render(), 0));   // leaving the whole song's Listen drops the clean view's look

// ------------------------------------------------------------------ playback: the real recording, notes in sync
// REAL_ROOM (2026-12-06, the owner: "Watch real player ... everything is too cramped"): a recording with no picture (the
// built-in players are sound files) showed a black box a third of the screen high with the note squeezed over its foot;
// with no picture the box folds to the note and what comes next, on two lines
$('#realVideo').addEventListener('loadedmetadata', () => { $('#realStage').classList.toggle('audio-only', !$('#realVideo').videoWidth); });
const real = {
  el: $('#realVideo'), loaded: false, key: null, url: null, raf: 0,
  start() { return this.mode === 'oud' ? 1 : version.media?.starts[pass.id] ?? null; },
  async load(mode = 'player') {
    const recordingKey = song.id + ':' + version.id;
    const key = recordingKey + ':' + pass.id + ':' + mode;
    if (this.key === key) return this.loaded;
    this.key = key; this.mode = mode; this.loaded = false;
    this.el.onerror = null;
    if (this.url) { URL.revokeObjectURL(this.url); this.url = null; }
    if (mode === 'oud' && ownTrack()) {
      this.el.src = ownTrack(); this.loaded = true;
      this.el.onloadedmetadata = null;
      return true;
    }
    if (this.start() == null) { this.el.removeAttribute('src'); return false; }
    const rec = (await mediaStore.get(recordingKey)) || (version.media && version.media.file ? await mediaStore.get(`file:${version.media.file}`) : null);
    if (this.key !== key) return false;
    if (rec && rec.blob) {
      if (this.url) URL.revokeObjectURL(this.url);
      this.url = URL.createObjectURL(rec.blob); this.el.src = this.url; this.loaded = true;
      this.el.onloadedmetadata = () => { try { this.el.currentTime = Math.max(0, this.start() + sectionNotes()[0].t - 0.3); } catch (_) {} };
    } else if (builtInMedia(version)) {
      if (this.url) { URL.revokeObjectURL(this.url); this.url = null; }
      this.el.src = builtInMedia(version); this.loaded = true;
      this.el.onloadedmetadata = () => { try { this.el.currentTime = Math.max(0, this.start() + sectionNotes()[0].t - 0.3); } catch (_) {} };
      this.el.onerror = () => { if (this.key === key) { this.loaded = false; this.key = null; toast('The real recording needs the internet the first time.', 4000); } };
    } else this.el.removeAttribute('src');
    return this.loaded;
  },
  forget() { this.key = null; },
  playNotes(notes, speed, onEnd, chart = pass.notes) {
    player.stop(); this.stop();
    const s0 = this.start(), last = notes[notes.length - 1];
    const nxt = chart[last.i + 1];
    const edge = lineEdgeOn() ? lineEdge(notes, chart[notes[0].i - 1] || null, nxt || null, speed) : null;   // LINE_EDGE (js/lesson-plan.js)
    const a = s0 + (edge ? edge.a : notes[0].t - 0.3);
    const b = nxt ? s0 + (edge ? edge.b : nxt.t) : this.mode === 'oud' ? Infinity : s0 + pass.end + 0.1;
    const v = this.el;
    v.volume = 1;   // LINE_EDGE fades the end (a phone that does not let a page set the volume simply stops early)
    v.playbackRate = speed; v.preservesPitch = true; v.webkitPreservesPitch = true;
    // Stop then Play continues where it stopped (owner, 2026-12-03: "if you stop it and play again, it goes back at the
    // start. I want to be able to continue from wherever the user wants"): the same stretch resumes from the point it
    // was stopped at; another stretch (another line, a tapped note) starts at its own beginning; the end clears it
    const key = `${this.key}|${notes[0].t}|${last.t}`, from = this.resume && this.resume.key === key && this.resume.t > a && this.resume.t < b - 0.2 ? this.resume.t : a;
    this.resume = null; this.playing = key;
    try { v.currentTime = Math.max(0, from); } catch (_) {}
    showNow.big = null;
    const gen = this.gen = (this.gen || 0) + 1;
    const done = () => { if (gen !== this.gen) return; this.stop(); this.resume = null; if (onEnd) onEnd(true); };
    v.onended = done;                                  // the file can end before the line's last note fades
    // follow the video only once it really plays: on iPhone it starts a moment later, and the first
    // check saw it "paused" and stopped following, leaving Stop stuck (from Codex's review)
    const tick = () => {
      if (gen !== this.gen) return;
      if (v.paused) { done(); return; }
      const tt = v.currentTime - s0;
      let cur = null, ci = -1;
      for (let k = 0; k < notes.length; k++) {
        if (notes[k].t > tt) break;
        cur = notes[k]; ci = k;
      }
      if (cur) { showNow(cur, notes); musicMotion.frame(tt, notes, ci, v.playbackRate || 1); }   // MUSIC_MOTION on the video's clock
      else if (!musicMotion.led) musicMotion.lead(notes[0], (notes[0].t - tt) / (v.playbackRate || 1) - LAND);
      if (edge && nxt) {
        v.volume = Math.max(0, Math.min(1, (b - v.currentTime) / edge.down));
        const left = (b - v.currentTime) / speed;   // a frame can come 33 ms late: the last stretch goes by a timer
        if (left < 0.07 && !this.cutT) this.cutT = setTimeout(() => { this.cutT = 0; if (gen === this.gen) done(); }, Math.max(0, left * 1000));
      }
      if (v.currentTime >= b) { done(); return; }
      this.raf = requestAnimationFrame(tick);
    };
    v.play().then(() => { if (gen === this.gen) { cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(tick); } })
      .catch(() => { if (gen === this.gen) { this.stop(); toast('Tap Listen again to start the sound.'); onEnd?.(false); } });
  },
  stop() {
    if (this.playing && !this.el.paused) this.resume = { key: this.playing, t: this.el.currentTime };   // where it was stopped
    clearTimeout(this.cutT); this.cutT = 0;   // LINE_EDGE
    this.playing = null; this.gen = (this.gen || 0) + 1; this.el.onended = null; this.el.pause(); cancelAnimationFrame(this.raf); musicMotion.reset();
  },
};

// ------------------------------------------------------------------ the coach listening
const listener = new Listener();
// ------------------------------------------------------------------ DOZAN.ASK (js/ref-tuning.js tuningHeard, stringLow)
// Slowly names the string of every note, so an open string it asked for tells how his oud is tuned. When several agree on
// another tuning, one line asks; Yes sets it and starts the line again in it. "No" is kept until the tuning is changed or
// the app is opened again. It never changes the tuning by itself and never touches a verdict.
const tuneWatch = {
  picks: [], no: null, card: null, at: null, take: 0,
  clear() { this.picks = []; this.now = null; this.hide(); },   // the tuner was opened: what was heard before says nothing now
  asks() { return this.card && !this.card.hidden && this.now?.hz ? this.now : null; },
  heard(midi, want, took) {
    if (!DOZAN.ASK) return;
    if (this.at !== refHz()) { this.at = refHz(); this.picks = []; }
    const p = { midi, want, took: !!took, take: this.take }, open = tunerStrings();
    this.picks.push(p); if (this.picks.length > 60) this.picks.shift();
    if (this.now && this.card && !this.card.hidden && saysOtherwise(this.now, p, open)) { this.now = null; this.hide(); }
    if (this.no === refHz() || this.asks()) return;
    const all = tuningHeard(this.picks, open, refHz());
    if (all) this.show(all);
    else { const low = stringLow(this.picks, open); if (low && this.now?.low !== low.n) this.show({ low: low.n }); }
  },
  show(what) {
    this.now = what;
    if (!this.card) {
      this.card = el('div', 'tune-ask', '<p></p><div class="ta-acts"><button type="button" class="ta-yes"></button><button type="button" class="ta-no">No</button></div>');
      this.card.id = 'tuneAsk'; this.card.setAttribute('role', 'group'); this.card.hidden = true;
      this.card.querySelector('p').setAttribute('role', 'status');
      $('#lesson > .bar').after(this.card);
      this.card.querySelector('.ta-no').addEventListener('click', () => { this.no = refHz(); this.hide(); });
      this.card.querySelector('.ta-yes').addEventListener('click', () => this.yes());
    }
    this.card.hidden = false;
    this.card.querySelector('p').textContent = what.hz ? `Your oud sounds at A\u00a0=\u00a0${what.hz}. Listen in this tuning?` : `If that was string ${what.low}, it sounds low. Check it?`;
    this.card.querySelector('.ta-yes').textContent = what.hz ? 'Yes' : 'Tuner';
  },
  hide() { if (this.card) this.card.hidden = true; },
  async yes() {
    const w = this.now; this.hide(); this.now = null; if (!w) return;
    if (!w.hz) { this.no = refHz(); openTunerOn(w.low); return; }
    const playing = practice.active && practice.mode === 'wait';
    if (playing) await practice.stop(true, true);
    setRef(w.hz); toast(`The app listens at A = ${refHz()} now. Change it in Settings.`, 4000);
    if (playing && !$('#lesson').hidden && step === 'slow') { say(''); await practice.start('wait'); }
  },
};
debug.tuneWatch = tuneWatch;
debug.listener = listener;   // tests: replay a recording through the lesson's own Listener (tools/lab/ui-tests/lesson-wrongnote.cjs)
// ------------------------------------------------------------------ COACHING TOOLS (js/coach.js, 2026-11-27):
// Call and response, Drone, Your hard notes, Taqsim playground, Tremolo meter
// TAQSIM_REVIEW: a taqsim he played, saved into My songs like an upload (no recording: the app plays it; practiced like any song)
async function saveTaqsim({ maqam, notes }) {
  if (!notes || notes.length < 3) return false;
  const maq = SONGS.find((x) => x.id === 'maqamat'), v = maq && maq.versions.find((x) => x.id === maqam);
  const first = v && v.lines && v.lines[0] && v.lines[0][0], tonic = ((NOTES[first] || {}).name || '').split(' ')[0];
  const id = 'tq' + Date.now().toString(36), d = new Date(), name = MAQAM_NAME[maqam] || maqam;
  const song = { id, title: `Taqsim ${name} · ${d.getDate()} ${d.toLocaleDateString('en-GB', { month: 'short' })}`, titleEn: 'My taqsim', artist: '',
    part: 'Whole taqsim', mine: true, maqam: tonic ? `${name} on ${tonic}` : name, made: dayKey(),
    versions: [{ id: 'upload', name: 'My taqsim', about: `${notes.length} notes you played in the Taqsim playground.`, media: null,
      source: 'Played by you in the Taqsim playground: the notes as the app heard them.',
      passes: [{ id: 'p1', title: 'Whole taqsim', end: +(notes[notes.length - 1][0] + 1.4).toFixed(3), notes }] }] };
  try { await mySongs.save({ id, song, at: Date.now() }); addSong(song); toast(`Saved in My songs as “${song.title}”.`, 3500); return true; }
  catch (_) { toast('It could not be saved on this phone.'); return false; }
}
const coach = createCoach({ saveTaqsim, refHz, dayNote: (k, m) => dayLog((d) => { if (k === 'hint') d.hints++; else d.ear[m] = (d.ear[m] || 0) + 1; }), $, $$, el, store, listener, audioCtx, playNote, stopAll, nameOf, NOTES, SONGS, buildPass, useSong,
  neckSVG, neckX, neckY, NECK, go, toast, setSong, ctx: () => ({ song, version, pass, real, player }) });
// BY_EAR (js/by-ear.js, the By ear builder, 2026-12-12): the By ear step (find, blind x3, bridge), its spaced review and the
// maqam echo game. It reads the lesson's own Listener and draws in #byEar; app.js only hands it the lesson's parts.
const byEar = createByEar({ $, el, store, listener, neckSVG, where, whereHTML: (n) => whereHTML(n), setActions, go, toast, lineLabel,
  ctx: () => ({ song, version, pass, lineNo, lineCount: lineCount(), mainOnly }),
  onLearned: (l) => { if (/^\d+$/.test(String(l))) dayLog((d) => { d.lines[`${song.id}#${l}`] = 'ear'; }); },   // DAY_LINE: "found line 2 by ear"
  onFinish: () => guideResult(true, () => {}),
  onTab: () => { const t = $('#steps [data-step=ear]'); if (t) t.classList.toggle('ok', byEar.learnedHere()); } });   // the By ear tab's ✓ (critique B16)   // BY_EAR_GUIDE: a session's end is the step's end in Today's lesson (Continue lesson)
byEar.setOpenLine((it) => {   // a due review: open its song, version and part, then the line's By ear step
  // critique B16: a review whose song or version is gone is cleared (it stayed due on Today for ever)
  const s = SONGS.find((x) => x.id === it.song), v = s && selectableVersions(s).find((x) => x.id === it.version);
  if (!s || !v) { byEar.drop(it.key); toast(s ? 'That version is gone: its review is cleared.' : 'That song is not on this phone any more: its review is cleared.'); if (curScreen === 'home') renderHome(); return; }
  setSong(s); setVersion(v);
  if (it.pass && pass.id !== it.pass) setPass(it.pass);
  go(`#/lesson/${it.line}/ear`);
});
debug.byEar = byEar;
function renderPractice() {
  renderDailyCard(); renderPathPractice(); $('#hardLabel').textContent = coach.hard.label(); renderRishaTile();
  $('#goHard').setAttribute('aria-disabled', String(!coach.hard.list().length));   // TILE_LINE: dim until he has hard notes
}
// RISHA_RUNG (2026-12-11, a third design review: the risha ladder is a ladder only if he sees the rung): the Right hand
// tile shows his latest pattern's best clean speed and the next step (+5 BPM, the trainer's own speed ladder)
function renderRishaTile() {
  const sm = $('#goRisha small'); if (!sm) return; sm.dataset.def ??= sm.textContent;
  const h = store.get('pace.hist', []), pat = h[0] && h[0].pattern;
  const good = h.filter((r) => r.pattern === pat && r.score >= 85 && (r.strings == null || r.strings >= 80));
  if (!pat || !good.length) { sm.textContent = sm.dataset.def; return; }
  const best = Math.max(...good.map((r) => r.bpm)), name = (PACE_PATTERNS[pat] || {}).name || pat;
  sm.textContent = best >= 160 ? `${name}: clean at ${best} BPM, the top` : `${name}: clean at ${best} · next ${Math.min(160, best + 5)} BPM`;
}
// ---- My songs: make a song from a recording (js/my-songs.js, 2026-11-29)
// READ_AGAIN (2026-12-04): an upload's song screen offers "Read again with the newest app" (js/my-songs.js readAgain)
const READ_AGAIN = true;
const upload = createUpload({ $, el, go, toast,
  privateTrial: () => !!document.documentElement.dataset.preview,
  testOctaves: () => !!document.documentElement.dataset.preview && !!store.get('trialOctave',false),
  skipEnding: () => (ASTRA.END_CUE || !!document.documentElement.dataset.preview) && !!store.get('trialEndCue',true),   // END_CUE (build 921): for everyone
  reviewPlaying: () => !!document.documentElement.dataset.preview && !!store.get('trialPhraseReview',true),
  optionalPicks: () => !!document.documentElement.dataset.preview && !!store.get('trialRepeats',true),
  keepSolo: () => !!document.documentElement.dataset.preview && !!store.get('trialSplit',false), awake: { on: () => awake.on(), off: () => { if (!AWAKE_SCREENS.includes(curScreen)) awake.off(); } }, /* a reading that ends never turns the screen off in a lesson or the tuner */ NOTES, build: () => BUILD,
  onPreview: (host, s, { offset = 0 } = {}) => {   // UP_PITCH: offset (half steps) plays the notes at the video's own pitch
    if (!host) {
      if (comparisonContext?.host.closest('#uploadView')) clearComparison();
      return;
    }
    const example = !s;
    const target = s || EXAMPLE_SONG;
    const v = example ? target.versions.find(x => x.id === 'player-4') : target.versions[0];
    const r0 = example ? v.passes[0] : editedRaw(target, v, v.passes[0]), part = example ? buildPass(r0) : editedPass(target, v, v.passes[0], buildPass(v.passes[0]), practisePass(target, v.passes[0]));   // NOTE_CHANGE: with his edits, and the same last note of an emptied line as the lesson
    let notes = example ? part.notes.filter(n => n.t < 8) : part.notes, ver = r0 === v.passes[0] ? v : { ...v, passes: v.passes.map((q, k) => (k ? q : r0)) };
    if (offset) {   // notes and tremolo spans alike (plucks.js matches a span's strokes to its notes by pitch)
      notes = notes.map(n => ({ ...n, midi: n.midi + offset }));
      ver = { ...ver, passes: ver.passes.map(q => ({ ...q, tremolo: (q.tremolo || []).map(sp => ({ ...sp, ...(sp.midi != null ? { midi: sp.midi + offset } : {}), ...(sp.midi2 != null ? { midi2: sp.midi2 + offset } : {}), ...(Array.isArray(sp.midis) ? { midis: sp.midis.map(m => m + offset) } : {}) })) })) };
    }
    // buildPass keeps one part per pass, so placeComparison would keep the panel as it is: a new pitch places it again
    if (comparisonContext?.host === host && comparisonContext.offset !== offset) clearComparison();
    placeComparison(host, target, ver, part, notes, example ? 8 : null);
    if (comparisonContext?.host === host) comparisonContext.offset = offset;
  },
  onSaved: (s, open) => {
  const was = SONGS.find((x) => x.id === s.id);
  addSong(s);
  if (was && was !== s) { const moves = []; for (const v of s.versions) try { const m = readMove(was, s, v.id, practisePass); if (m) moves.push([s, v.id, m]); } catch (e) { noteErr(e, 'lines.read ' + s.id); } if (moves.length) moveByLine(moves); }   // TICKS_FOLLOW
  if (TICKS_FOLLOW.ON && was && was !== s && song === was && curScreen !== 'lesson' && !open) setSong(s);   // the song that was open: its page shows the new notes, not the old copy
  // F3 (fix round 2026-12-13): a reading that ends while he is on Songs or Today shows the song there at once (the toast said
  // "ready in Songs" over a list without it)
  if (!open) { if (curScreen === 'songsView') renderSongs(); else if (curScreen === 'home') renderHome(); }
  if (open) {
    setSong(s);
    realMode = useRealInListen = false;
    go(open === 'line' ? '#/lesson/1/slow' : '#/song');   // U12: "Practice line 1 ›" from Make a song
  }
} });
// ---- Coaching tools: the Practice tab's buttons (echo, hard notes, taqsim, tremolo, write, tone) and the lesson's drone
const songForEar = (ex) => { if (song.exercise) setSong(SONGS.find((x) => x.id === store.get('lastSong')) || SONGS[0]); go('#/echo' + (typeof ex === 'string' ? '/' + ex : '')); };
$('#goEcho').addEventListener('click', songForEar);
if (EAR_STUDY) $$('.px-tile[data-ex]').forEach((b) => { b.hidden = false; b.addEventListener('click', () => songForEar(b.dataset.ex)); });
$('#svEcho').addEventListener('click', () => go('#/echo'));
$('#goHard').addEventListener('click', () => { drillReturn = null; coach.hard.open(); });   // LINE_HARD: from Practice there is no line to return to
$('#goTaqsim').addEventListener('click', () => go('#/taqsim'));
$('#goTremolo').addEventListener('click', () => go('#/tremolo'));
$('#goWrite').addEventListener('click', () => go('#/write'));
$('#goTone').addEventListener('click', () => go('#/tone'));
// a Drone switch in Slowly and In time: the home note of this song or scale, soft, under the practice
function renderDroneBtn() {
  const b = $('#droneBtn'); b.hidden = step === 'listen' || step === 'ear';   // BY_EAR: no drone under the find-by-ear mic
  const sw = coach.droneSwitch(b, 'drone.lesson', () => coach.tonicPc(song, version));
  if (!b.hidden && sw.on()) coach.drone.start(coach.tonicPc(song, version)); else coach.drone.stop();
}
debug.listener = listener; debug.coach = coach;   // read by tools/lab/coach_test.cjs
// ------------------------------------------------------------------ LESSON ENGINE: switches and helpers (mic carry, tuner hand-offs, live meter)
const pitchOk = (midi, n) => !!pitchMatch(midi, n);
const PRE_PICK_WAIT = true, BAD_WAIT = 0.3;
const SHORT_FIX = true;
// BEAT_PULSE (2026-12-11, a design review: a beginner cannot hold the tempo in silence; Yousician's third colour): In
// time pulses the gold hit line on every beat (visual only: a click through the line made picks heard late) and a near
// miss is an amber chip with ↑/↓ instead of red. Scoring is unchanged. (A 2-click count-in on loop restarts was tried
// and dropped: loops keep only the first count-in, the owner's 2026-11-29 "it keeps changing too fast".)
const BEAT_PULSE = true;
// ALONG_FAIR (2026-12-11, a second design review: "red for a sound he did not make is the unfairness he complains about"):
// In time's live lane gets Slowly's protections: a red mark waits BAD_WAIT and is dropped when the right pick follows,
// and the note he just played right (ringing, or picked again within 0.5 s) marks nothing. Scoring is unchanged.
const ALONG_FAIR = true;
const COUNT_SUB = true;
// HANDS_FREE (2026-12-11, a second design review: three taps a line with the risha in his hand): with Loop on, a clean
// full-speed line moves to the next line (as before), which now plays once by itself and then starts Slowly after a
// 2 s "Now slowly" (Stop cancels). A guided lesson keeps its own flow.
const HANDS_FREE = true;
// BACK_TO_SONG (2026-12-11, a third design review: practice led him away from his song; Abu Rami: the scale and the
// risha serve the song): an exercise finished clean (In time, no line left) offers "Now your song · X ›", which opens
// his song's next line to learn (the same rule as the Songs list's Continue).
const BACK_TO_SONG = true;
function openSongNext(s) {
  setSong(s);
  const line = Array.from({ length: lineCount() }, (_, i) => i + 1).find((q) => !prog.done(q)) ?? 'all';
  go(`#/lesson/${line}/${line !== 'all' && prog.get(line).slow ? 'time' : 'slow'}`);
}   // COUNT_SUB: soft half-beat ticks in a slow count-in (startAlong)
// MIC_CARRY (2026-12-11, found by tools/lab/practice_loop_test.cjs, which had timed out since LOOP_GUIDE): after a good
// Slowly take the 2 s "Now in time" countdown closed the mic at once and In time opened a new one (a second
// getUserMedia: on iPad a gap, a new audio route, maybe a prompt). The mic now stays open through the countdown and
// the step change; Stop on the countdown closes it.
const MIC_CARRY = true;
// the mic kept open for the countdown is closed when the countdown ends any other way than the next take (Stop, Replay)
function releaseCarriedMic() { if (MIC_CARRY && !practice.active && !practice.starting && listener.running) { listener.stop(); $('#mic').classList.add('idle'); $('#lesson').classList.remove('practising'); } }
// TUNE_FROM_LESSON (2026-12-11, a design review: on an oud out of tune every fretted note reads wrong too, and he cannot
// tell his finger from his string): after a Slowly take, the open strings he played right are read again; when one sits
// TUNE_OFF cents or more off on average (2+ picks of it), the result offers "String N is X¢ low · Tune it ›", which
// opens the tuner on that string.
const TUNE_FROM_LESSON = true, TUNE_OFF = 15;
function openTunerOn(n) {
  go('#/tuner'); tunerAutoLock = n; let k = 0;
  const lockIt = () => { if (location.hash !== '#/tuner') return; if (tunerImpl) { tunerImpl.setAny(false); tunerImpl.tracker.lock(n); tunerImpl.render(); } else if (k++ < 40) setTimeout(lockIt, 50); };
  setTimeout(lockIt, 60);
}
function openStringDrift(okTimes) {
  const by = new Map();
  for (const o of okTimes || []) { if (!o.n || o.n.finger || o.n.under || o.octave || o.wobbly || o.midi == null) continue; const a = by.get(o.n.string) || []; a.push(100 * (o.midi - o.n.midi)); by.set(o.n.string, a); }
  let worst = null;
  for (const [string, a] of by) { if (a.length < 2) continue; const s = [...a].sort((x, y) => x - y), k = s.length >> 1, m = s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; if (Math.abs(m) >= TUNE_OFF && (!worst || Math.abs(m) > Math.abs(worst.cents))) worst = { string, cents: Math.round(m) }; }
  return worst;
}   // SHORT_FIX: wrong-note advice in 6 words or fewer (waitNote)   // see waitNote
// FINGER_CHECK (2026-12-11, with the tuner's Any note): after a Slowly take with the strings in tune, the fingered note
// he played right but furthest off on average (FINGER_OFF cents or more over 2+ picks) gets "Check <note> in the tuner ›",
// which opens the tuner on Any note, where he can slide the finger until it is green.
const FINGER_CHECK = true, FINGER_OFF = 25;
// TEACHING round 2 (2026-12-12, critique teaching.md and tremolo.md; each flag's comment is where it acts):
// HONEST_CARD the result card counts right / close / off / wrong from the notes' cents (finishWait, finishAlong);
// FIX_FIRST a weak take makes "Fix it: <notes>" the main button (drillOn); WARM_PICKS picks before the first note in the
// first 3 s are tuning checks, not mistakes (waitNote); PASS_HOLDS two good Slowly runs in a row / In time at 80% speed
// (js/lesson-plan.js PASS); SAME_FAULT the same first fault 3 takes in a row stops the loop (finishAlong);
// TREM_RATE Slowly judges a tremolo by its rate (tremStroke); BEAT_ON a soft beat through In time below 80% (startAlong)
const HONEST_CARD = true, FIX_FIRST = true, WARM_PICKS = true, WARM_PICK_S = 4, PASS_HOLDS = true, SAME_FAULT = true;
const TREM_RATE = true, BEAT_ON = true, BEAT_BELOW = 0.8, BEAT_LVL = 1;
const WEAK_PLUCKED_ON = true, WEAK_ALONG = true;   // see listener.onWeak in practice.start
const beatOn = () => BEAT_ON && store.get('beat', true);
const isTremG = (g) => !!(g && g.tremSpan && g.count > 1);
const tremGoal = () => (store.get('path.stage', 0) >= 3 ? 8 : 4);   // strokes a second: 4 up to the first tremolo stage (weeks 3-7), then 8
const tremNeed = (g) => Math.min(4, g.count || 4);   // a setting key ('beat') so a switch can turn it off
// WEAK_WRONG_ON (off: no rule passed the measurement, js/analyze.js weakWrong) deleted 2026-12-12 with its branch (critique item 15)
function fingerDrift(okTimes) {
  const by = new Map();
  for (const o of okTimes || []) { if (!o.n || !o.n.finger || o.octave || o.wobbly || o.midi == null) continue; const a = by.get(o.n.key) || { n: o.n, c: [] }; a.c.push(100 * (o.midi - o.n.midi)); by.set(o.n.key, a); }
  let worst = null;
  for (const { n, c } of by.values()) { if (c.length < 2) continue; const s = [...c].sort((x, y) => x - y), k = s.length >> 1, m = s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; if (Math.abs(m) >= FINGER_OFF && (!worst || Math.abs(m) > Math.abs(worst.cents))) worst = { n, cents: Math.round(m) }; }
  return worst;
}
function openTunerAny() {
  go('#/tuner'); let k = 0;
  const setIt = () => { if (location.hash !== '#/tuner') return; if (tunerImpl) tunerImpl.setAny(true); else if (k++ < 40) setTimeout(setIt, 50); };
  setTimeout(setIt, 60);
}
let heardCandidate = null, heardAt = -Infinity, heardShown = '', meterTimer = 0;
function resetMicLabel() {
  heardCandidate = null; heardAt = -Infinity; heardShown = '';
  $('#hear').textContent = '—';
  $('#mic').classList.remove('hearing');
  clearTimeout(meterTimer);
}
function micMeter(f) {
  const v = Math.max(0, Math.min(1, (f.db + 70) / 45));
  $('#lvl').style.width = `${Math.round(v * 100)}%`;
  if (f.f0 > 0 && f.conf > 0.8 && f.db > -55 && !currentSpeech && f.t >= Math.max(practice.speechUntil, practice.ignoreUntil)) {
    const note = heardName(hzToMidi(f.f0));
    if (heardCandidate?.note !== note || f.t - heardCandidate.last > 0.09)
      heardCandidate = { note, start: f.t };
    heardCandidate.last = f.t;
    if (f.t - heardCandidate.start >= 0.18) {
      if (heardShown !== note && f.t - heardAt >= 0.45) {
        $('#hear').innerHTML = note; heardShown = note; heardAt = f.t;
      }
      if (heardShown === note) {
        $('#mic').classList.add('hearing');
        clearTimeout(meterTimer);
        meterTimer = setTimeout(() => $('#mic').classList.remove('hearing'), 750);
      }
    }
  }
  coachDot(f);
}
// The neck as live coach (owner, 2026-11-27: "really nice"): in Slowly the dot follows the pitch heard along the
// string of the note asked for, at its real place (neckX), green within a quarter tone. Only near the target (1.5 half
// steps), so a different note never puts it somewhere misleading. Display only: judging the note is unchanged.
function coachDot(f) {
  const g = $('#liveDot'); if (!g) return;
  const now = performance.now(); if (now - (coachDot.at || 0) < 50) return; coachDot.at = now;   // 20 updates a second is enough for the eye; leaves the listener room
  const n = practice.active && practice.mode === 'wait' && practice.list ? practice.list[practice.wi] : null;
  if (!n || !n.string || !(f.f0 > 0 && f.conf > 0.8 && f.db > -55)) return;
  const d = hzToMidi(f.f0) - n.midi;
  if (Math.abs(d) > 1.5) { g.style.display = 'none'; return; }
  if (MOTION.DOT_GLIDE) { lessonDot().live({ x: Math.max(NECK.nut + 6, Math.min(NECK.W - 8, neckX(n.midi + d, n.string))), y: neckY(n.string) }, Math.abs(d) < 0.25); return; }
  const x = Math.max(NECK.nut + 6, Math.min(NECK.W - 8, neckX(n.midi + d, n.string)));
  g.setAttribute('transform', `translate(${x.toFixed(1)},${neckY(n.string)})`);
  g.style.display = ''; g.classList.toggle('ok', Math.abs(d) < 0.25);
  clearTimeout(coachDot.h); coachDot.h = setTimeout(() => (g.style.display = 'none'), 600);
}
// the song's own beat for the count-in: the typical gap between main notes
// SHORT_LOOP (2026-12-11, the usability critique F10: "A little slower: 40% · Phrase: 2 skipped: sing it with Hear it, then
// play", 17 words, stayed over the next result): a loop message is 6 words at most, shows while the next take begins and
// goes when a result opens (showResult hides it). Not spoken: the mic is open during the take and would hear the voice.
// LOOP_CUE (2026-12-12, lesson-design.md L3: the loop's word was a 15 px toast over the header; lessonui): in the lesson it is
// the stage's message line (24 px, under the lane), kept across the restart for 3 s; elsewhere a toast as before
function loopSay(text) {
  if (curScreen !== 'lesson') { toast(text, 3000); return; }
  const c = loopSay.cue = { text, until: performance.now() + 3000 };
  say(text, 'warn'); clearTimeout(loopSay.t); if (ROUND_SAYS) { const m = $('#msg'); m.classList.toggle('long', m.scrollWidth > m.clientWidth); }
  loopSay.t = setTimeout(() => { if (loopSay.cue === c && $('#msg').textContent === text) say(''); }, 3000);
}
function songBeat(notes) {
  const main = notes.filter((n) => !n.grace && !n.rep);
  const gaps = main.slice(1).map((n, k) => n.t - main[k].t).filter((g) => g > 0.12).sort((a, b) => a - b);
  const g = gaps.length ? gaps[gaps.length >> 1] : 0.5;
  return Math.max(0.4, Math.min(0.9, g < 0.3 ? g * 2 : g));
}

// ---- LESSON ENGINE (practice): start, hear, judge and finish a take (Slowly and In time)
const practice = {
  mode: null, active: false, starting: false, finishing: false, gen: 0,
  async start(mode, { reconnecting = false, loopRestart = false } = {}) {
    if (this.active) { this.stop(false, true); return; }
    if (this.starting || this.finishing) return;
    player.stop(); real.stop(); stopTakeAudio();   // TAKE_AUDIO: never his old take into the mic
    this.speechUntil = 0;
    const speakFirst = mode === 'wait' && sayOn() && !earOn();
    // Resume audio on the Start tap so the first spoken note can play on Safari.
    if (speakFirst) {
      sayNote(waitGroups()[0]);
    }
    this.mode = mode;
    $('#result').hidden = true; $('#lesson').classList.remove('showing-result');
    // gen guards against leaving the screen while the permission prompt is open (from Codex's review)
    const gen = ++this.gen; this.starting = true;
    const previousStream = listener.stream;
    listener.ear = OUD_EAR && mode === 'wait' && (EAR_AUTO || store.get('noisyRoom', false)) ? (this.ear ||= new OudEar()).button(store.get('noisyRoom', false)) : null;   // OUD_EAR: only Slowly waits for a note
    try { if (!(await listener.start()) || gen !== this.gen) return; }
    catch (e) {
      if (gen === this.gen) stopNoteSpeech();
      // MIC_WHY (bugs B10, 2026-12-11: every failure said "blocked"): blocked, busy (a call or another app), no mic, or the
      // page not on https, each in its own words: micWhy (js/audio.js), the same sentences as the tuner, By ear and Record my oud
      if (gen === this.gen) say(micWhy(e, 'Start'), 'bad');
      return;
    } finally { if (gen === this.gen) this.starting = false; }
    this.active = true; this.played = []; this.heardAll = []; this.waitMistakes = []; this.ignoreUntil = 0;
    if (listener.stream !== previousStream) resetMicLabel();
    if (listener.stream !== previousStream || mode !== 'wait') this.lastOk = null;
    this.lastBad = null; this.fastPassed = 0; this.passKs = new Set();
    this.startedAt = Date.now(); this.audioT0 = listener.now();
    this.recorder = new Recorder(listener.stream); this.recorder.start();
    $('#mic').classList.remove('idle'); $('#lesson').classList.add('practising');
    listener.onLost = async () => {
      const stopped = this.gen + 1;
      await this.stop(true, true);
      if (stopped !== this.gen || $('#lesson').hidden || document.hidden) return;
      if (!reconnecting) {
        this.stopButton();
        say('Reconnecting microphone…', 'warn');
        await this.start(mode, { reconnecting: true });
        if (this.gen !== stopped + 1 || $('#lesson').hidden) return;
        if (this.active) { say('Microphone reconnected. Start this line again.', 'good'); return; }
      }
      if (mode === 'wait') lessonSlow(); else { lessonTime.chosen = true; lessonTime(); }
      say('Microphone disconnected. Tap Start to reconnect.', 'warn');
    };
    listener.onFrame = micMeter;
    listener.onNote = (n) => {
      if (n.t < this.ignoreUntil || currentSpeech || n.t < this.speechUntil) return;
      const wantM = mode === 'wait' && this.list && this.list[this.wi] ? this.list[this.wi].midi : null;
      if (coach.drone.fake(n, wantM)) return;        // the drone heard through the phone's speaker (js/coach.js)
      // BEAT_ON: the tick heard through the phone's speaker can re-trigger a ringing string (teaching-beat.cjs: 2 extra لا in
      // 3 takes, level jump -0.2 and 0.1 dB; the virtual player's real picks 2-109 dB): an onset just after a tick with no
      // level jump is the tick, not a pick
      if (mode === 'along' && this.beatTimes && this.beatTimes.length && n.lvl != null && n.lvl < BEAT_LVL && this.beatTimes.some((t) => n.t - t > -0.03 && n.t - t < 0.15)) return;
      debug.notes.push(n); this.played.push(n); this.heardAll.push(n);
      const at = mode === 'wait' && this.list ? this.list[this.wi] : null, wi = this.wi, left = this.left;
      if (mode === 'wait') this.waitNote(n); else this.alongNote(n);
      if (at && !n.legato) tuneWatch.heard(n.midi, at, this.lastOk?.n === at && this.lastOk.t === n.t || this.wi !== wi || this.left !== left);   /* DOZAN.ASK */
    };
    // weak onsets (small level jump, soft click): Slowly may use one as the expected note, never as a mistake
    // WEAK_PLUCKED (js/audio.js, 2026-12-12, the listening critique F1/F2: knocks ticked 5 of 8 notes and talk 6-7 of 8 in
    // Slowly through weak notes; In time used no weak note at all, real soft picks included): only a weak note the Listener
    // calls a plucked string counts (never a knock, a voice only when its pitch holds, never the strings answering a knock).
    // WEAK_ALONG: In time takes such a note too, only at the lane note inside its window, never a red mark; not on a beat tick
    // (BEAT_ON) and not the note just played still ringing.
    listener.onWeak = (n) => {
      // REPEAT_KNOCK: the one exception, in Slowly: while he is playing the line (a right note in the last 3 s), the asked
      // note with a sharp attack that tripped the knock gate counts (the virtual player's synthesized picks: rise 54, level
      // jump 32; KNOCK_CLICK found 2 such real notes in about 600). Knocks with no oud played never tick.
      const tgt = mode === 'wait' && this.list ? this.list[this.wi] : null;
      const repeatKnock = n.why === 'knock' && tgt && this.lastOk && n.t - this.lastOk.t < 3 && pitchMatch(n.midi, tgt);
      if (WEAK_PLUCKED_ON && n.plucked === false && !repeatKnock) return;
      if (!this.active || currentSpeech || n.t < Math.max(this.ignoreUntil, this.speechUntil)) return;
      const wantM = mode === 'wait' && this.list && this.list[this.wi] ? this.list[this.wi].midi : null;
      if (coach.drone.fake(n, wantM)) return;
      if (mode === 'wait') { this.heardAll.push(n); this.waitNote(n); return; }
      if (!WEAK_ALONG || (this.beatTimes && this.beatTimes.some((t) => n.t - t > -0.03 && n.t - t < 0.15) && !softOnBeat(n, this.played))) return;   // BEAT_SOFT
      const last = this.played.length ? this.played[this.played.length - 1] : null;
      if (last && n.t - last.t > 0.45 && n.t - last.t < 1.5 && Math.abs(last.midi - n.midi) < 0.6) return;
      if (this.alongNote(n)) { debug.notes.push(n); this.played.push(n); this.played.sort((a, b) => a.t - b.t); this.heardAll.push(n); }   // a voice-checked weak note comes 0.13 s late: keep time order
    };
    if (mode === 'wait') this.startWait(speakFirst); else this.startAlong(loopRestart);
  },
  // cancelled = the player pressed Stop: nothing is scored or saved
  async stop(silent = false, cancelled = false) {
    const gen = ++this.gen;
    stopNoteSpeech();
    if (!this.active) {
      this.finishing = false;
      this.starting = false;
      if (!(MIC_CARRY && this.carryMic)) listener.stop();
      if (!silent && cancelled && !$('#lesson').hidden) {
        if (this.mode === 'wait') lessonSlow(); else { lessonTime.chosen = true; lessonTime(); }
      }
      return;
    }
    this.active = false; this.finishing = !silent && !cancelled;
    cancelAnimationFrame(this.raf); stopAll();
    if (this.pulseOn) { this.pulseOn = false; $('#lane').classList.remove('beat'); }   // BEAT_PULSE: never left wide after Stop
    $('#lane').style.setProperty('--p', '0'); $('#countIn').textContent = ''; $('#cinDots').classList.remove('on');
    listener.onNote = null; listener.onFrame = null; listener.onWeak = null; listener.onLost = null; listener.ask([]);
    const rec = this.recorder; this.recorder = null;
    const audioPromise = rec?.stop();
    const keepMic = this.finishing && (loopOn() || !!focus);
    if (!this.finishing) listener.stop();
    if (!keepMic) { $('#mic').classList.add('idle'); $('#lesson').classList.remove('practising'); }
    const audio = this.finishing && audioPromise ? await audioPromise : null;
    if (gen !== this.gen) return;                     // the player left or pressed Stop while saving
    this.finishing = false;
    if (!keepMic && listener.running) listener.stop();
    if (silent) return;
    if (cancelled) {
      if (this.mode === 'wait') lessonSlow(); else { lessonTime.chosen = true; lessonTime(); }
      say('Stopped. Tap Start to go again.');
      return;
    }
    if (this.mode === 'wait') this.finishWait(audio);
    else this.finishAlong(audio);
    if (keepMic && !this.starting && !this.active && !(MIC_CARRY && repeat.timer)) {
      listener.stop();
      $('#mic').classList.add('idle'); $('#lesson').classList.remove('practising');
    }
  },
  stopButton(extra = []) {
    setActions([{ label: '■ Stop', primary: true, cls: 'stop', fn: () => this.stop(false, true), id: 'mainBtn' }, ...extra]);
  },

  // ---- slowly: wait for each note
  startWait(spokeFirst = false) {
    tuneWatch.take++;
    this.list = waitGroups();
    this.decorations = new Map();
    const written = soundNotes();
    for (let i = 0, pos = 0; i < this.list.length; i++) {
      const group = this.list[i], previous = this.list[i - 1]?.notes.at(-1);
      const optional = [];
      while (pos < written.length && written[pos].t < group.t) {
        const note = written[pos++];
        if (note.grace && (!previous || note.t > previous.t)) optional.push(note.midi);
      }
      if (optional.length) this.decorations.set(group.t, optional);
    }
    this.wi = 0; this.grades = new Map(); this.trem = null; this.ornPick = null; this.ornHeard = 0; this.stuckHeard = -1; this.trustShown = -1; this.errors = 0; this.skipped = 0; this.trusted = 0; this.okTimes = []; this.missesAll = 0; this.skipKs = []; this.left = needPicks(this.list[0]); this.complete = false; this.missHere = 0; this.saidWi = spokeFirst ? 0 : -1;
    renderStrip(this.list, { quiet: true });
    this.stepWait();
    this.stopButton();
    if (earOn() && !focus) {
      // By ear (owner, 2026-11-28: "I didn't hear it"): the line is played first, then he finds it on the oud. The mic
      // ignores the playback (ignoreUntil), and the target is drawn again when it ends (the playback moved the display).
      const notes = sectionNotes(), gen = this.gen, est = (notes[notes.length - 1].t - notes[0].t + 1.2) / 0.75;
      this.ignoreUntil = listener.now() + est * 1.5 + 3;
      say('Listen…');
      playPhrase(notes, 0.75, () => {
        if (!this.active || gen !== this.gen) return;
        this.ignoreUntil = listener.now() + 0.5; this.stepWait(); say('Your turn: find it');
      });
    } else say('');   // the owner, 2026-12-06: "why does it say play the big note? ... It shouldn't say this"
  },
  stepWait() {
    const n = this.list[this.wi];
    listener.ask(n ? [n.midi] : [], (m) => pitchMatch(m, n));   // OUD_EAR
    // NEVER_STUCK (2026-12-06, the owner: "it forces user to do it all right when live notes arent perfect, and he cant go
    // to next step"): when nothing right is heard for STUCK_S seconds on one note, he can say he played it (it counts as
    // played, kept in the take as 'trusted') or hear it; the 3-wrong-notes Skip stays as it was.
    if (NEVER_STUCK) {
      clearTimeout(this.stuckT); const gen = this.gen, wi = this.wi, left = this.left;
      const fire = () => {
        if (!this.active || this.mode !== 'wait' || gen !== this.gen || this.wi !== wi || this.left !== left || this.complete) return;
        // STUCK_HEAR: he picked in the last 1.5 s (finding the note): wait, do not play over him and go deaf
        if (STUCK_HEAR && this.lastPickAt != null && listener.now() - this.lastPickAt < 1.5) { this.stuckT = setTimeout(fire, 1500); return; }
        this.trustShown = wi;
        // STUCK_HEAR (2026-12-11, a design review + Abu Rami's ear-first method: hear it, then find it): stuck on a note,
        // he hears it once by itself (the mic ignores the app's own sound meanwhile), with the hands still on the oud
        // TREM_KEEP (2026-12-12, the tremolo critique F2 / fix 2: one right stroke of a tremolo, then "Listen: ري · now find it"
        // played ري to him): a note he has started (strokes or picks heard) says keep going and plays nothing; the name is
        // isolated so the space after "Listen:" stays (bidi)
        const started = (TREM_RATE && isTremG(n) && this.trem && this.trem.wi === wi && this.trem.t.length) || this.left < needPicks(n);
        if (STUCK_HEAR && started) say(`Keep going: ${isTremG(n) ? '↓↑↓↑' : '↓↑'} on ${n.ar.startsWith('\u2066') ? n.ar : isoWord(n.ar)} · ${isTremG(n) && TREM_RATE ? Math.max(1, tremNeed(n) - this.trem.t.length) : this.left} more`);
        else if (STUCK_HEAR && this.stuckHeard !== wi) { this.stuckHeard = wi; playNote(n.midi, 0, 1.2); this.ignoreUntil = listener.now() + 1.6; say(`Listen: ${n.ar.startsWith('\u2066') ? n.ar : isoWord(n.ar)} · now find it`); }
        else say('Played it? Tap “I played it ›”');
        this.stopButton([
          { label: 'I played it ›', fn: () => { this.trusted = (this.trusted || 0) + 1; this.advance(); say('Counted ✓'); }, id: 'trustBtn' },
          { label: '▶ Hear it', fn: () => { playNote(n.midi, 0, 1.2); this.ignoreUntil = listener.now() + 1.6; } },
          ...(this.missHere >= 3 ? [{ label: 'Skip ›', fn: () => { this.skipped = (this.skipped || 0) + 1; (this.skipKs ||= []).push(this.wi); this.left = 1; this.advance(); say('Skipped note'); } }] : []),
        ]);
      };
      this.stuckT = setTimeout(fire, STUCK_S * 1000);
    }
    this.list.forEach((m, k) => markStrip(m.i, k < this.wi ? this.passKs && this.passKs.has(k) ? null : (this.grades && this.grades.get(k) && this.grades.get(k) !== 'right' ? 'ok close' : 'ok') : k === this.wi ? 'now' : null));
    const c = markStrip(n.i, 'now'); if (c) centerChip(c);
    showBig(n, this.list.slice(this.wi + 1, this.wi + 4),
      TREM_RATE && isTremG(n) ? ` · ×${tremNeed(n)} رش` : needPicks(n) > 1 ? (this.left === needPicks(n) ? ` · ${needPicks(n)} plucks` : ` · ${this.left} more`) : '');
    if (this.active && this.saidWi !== this.wi) { this.saidWi = this.wi; sayNote(n); }
  },
  advance() {
    this.missHere = 0; this.againHere = 0; $('#neck').classList.remove('pulse'); $('#lesson').classList.remove('reveal');
    if (--this.left > 0) { this.stepWait(); return; }
    this.wi++;
    if (this.wi >= this.list.length) { this.complete = true; this.stop(); return; }
    this.left = needPicks(this.list[this.wi]);
    this.stepWait(); this.stopButton();
  },
  // ORN_SLOWLY: right after a main note with a mordent or a trill, its two pitches (the neighbour, the main again) are the
  // ornament going on, for ORN_AFTER s (a mordent) or the trill's length and a little more, whatever note is asked next
  ornAfter(p) {
    const pv = this.lastOk, o = pv && pv.n && ornOf(pv.n); if (!o || o.kind === 'grace' || pv.k !== this.wi - 1) return false;
    const span = o.kind === 'mordent' ? ORN_AFTER : Math.min(1.6, Math.max(ORN_AFTER, 1.3 * (+o.len || 0.3) + 0.3));
    if (p.t - pv.t <= 0.04 || p.t - pv.t > span) return false;
    const main = { midi: pv.n.midi, orn: o };
    if (ornPitch(p.midi, main) || pitchMatch(p.midi, main)) { this.ornHeard = (this.ornHeard || 0) + 1; return true; }
    return false;
  },
  waitNote(p) {
    this.lastPickAt = p.t;   // STUCK_HEAR: the stuck timer waits while he is picking
    const n = this.list[this.wi]; if (!n) return;
    // ORN_SLOWLY: a grace in the same stroke can be heard as its neighbour at the pick and the main note as a slide (no pick):
    // that slide, within ORN_SLUR s of the neighbour's pick, is the main note
    if (p.legato && this.badPend && settledRight(this.badPend, p, (m) => pitchMatch(m, n))) { clearTimeout(this.badTimer); this.badPend = null; return; }   // MIXED_TONE: no red mark, no tick, the lesson waits for the next pluck
    if (p.legato) { if (!(ORN_SLOWLY && this.ornPick && this.ornPick.wi === this.wi && p.t - this.ornPick.t < ORN_SLUR && ornOf(n) && pitchMatch(p.midi, n))) return; p = { ...p, legato: false, slur: true }; }
    if (ORN_SLOWLY && this.ornAfter(p)) return;
    // PRE_PICK_WAIT (2026-12-11, his Ajam take replayed: a false low reading 80 ms before the real pick, 43.8 then سي
    // 58.5, flashed "✗ Heard لا♭" and counted a mistake): a wrong verdict waits BAD_WAIT s; a new pick within 0.2 s of
    // it replaces it (the real pick behind a ghost). Right notes are still taken at once.
    if (this.badPend && p.t - this.badPend.t < 0.2) { clearTimeout(this.badTimer); this.badPend = null; }
    const previousPick = this.lastOk?.pick;
    if (previousPick && !(TREM_RATE && isTremG(n)) && p.t > previousPick.t + 0.05 && p.t < previousPick.t + 0.6 &&
        p.lvl != null && p.lvl < (p.weak && p.rise < 6 ? 1 : 0.3) &&
        p.rise != null && previousPick.rise > 0 && p.rise < 0.6 * previousPick.rise &&
        [0, 12, -12, 19.02, -19.02, 24, -24].some(delta => Math.abs(p.midi - previousPick.midi - delta) < 0.6)) return;
    if (p.weak) {
      // WEAK_WRONG (js/analyze.js): a weak onset is a wrong note only when it is clearly another note (1-3.5 half steps
      // off), not anything still ringing, and has a pick's click and jump; it then waits PRE_PICK_WAIT like any wrong note
      if (!pitchMatch(p.midi, n)) return;
      // a weak sound at a pitch that was just played is that note still ringing, not a new pick (owner: "the note
      // lingers and plays the next one by accident")
      // …unless it comes right after the last pick: that is a real soft repeat (فا فا فا); ringing swells up later
      const last = this.played.length ? this.played[this.played.length - 1].t : -9;
      if (pitchMatch(p.midi, n) && p.t - last > 0.45 && this.played.some((q) => p.t - q.t < 1.5 && Math.abs(q.midi - p.midi) < 0.6)) return;
    }
    // OCT_UP_HINT (js/audio.js): a string 1-2 note read an octave low while lower strings ring, whose first 90 ms held
    // the asked note: judged at that pitch, so its cents feed the advice and the tune / finger checks (as 'octave' it
    // already counted right, without its cents)
    if (p.up != null && !p.weak && pitchMatch(p.midi, n) !== 'ok' && pitchMatch(p.up, n) === 'ok') p = { ...p, midi: p.up };
    const d = p.midi - n.midi, how = this.list.every((x) => !x.finger) && ownLow(p, n, tunerStrings()) ? null : pitchMatch(p.midi, n);   // OWN_LOW: only where every note is an open string
    // WARM_PICKS (2026-12-12, teaching critique F5: his tuning check, open دو and صول at 1.35 and 2.89 s before the first ري at
    // 5.0 s, counted 2 of the 3 "wrong"): before the first note is found, a wrong pick of an OPEN string in the first
    // WARM_PICK_S seconds is a tuning check, not a mistake (4 s: the fake mic replay of that take hears them about 1 s later)
    if (WARM_PICKS && !how && this.wi === 0 && !(this.okTimes && this.okTimes.length) && p.t - this.audioT0 < WARM_PICK_S &&
        (DOZAN.LOW_SET ? tunerStrings() : STRINGS).some((o) => Math.abs(p.midi - o.midi) < 0.5)) { if (AGAIN_SURE && !p.weak) say(`Heard ${nameOf(p.midi).ar} · play ${n.ar}`, 'warn'); return; }   // AGAIN_SURE: said, not counted
    // A written decoration before this target can sound like a later melody pick.
    if (!how && this.decorations?.get(n.t)?.some(midi => Math.abs(midi - p.midi) < 0.4)) return;
    // ORN_SLOWLY: the asked note's ornament (its other pitch: a grace before it, a mordent or trill starting on it) is not a
    // wrong note and does not move on; the main note's pitch is what counts
    if (!how && ORN_SLOWLY && ornOf(n) && ornPitch(p.midi, { midi: n.midi, orn: ornOf(n) })) { this.ornPick = { t: p.t, wi: this.wi }; this.ornHeard = (this.ornHeard || 0) + 1; return; }
    // the note just played right, heard again within half a second: it is still ringing, not a mistake
    const prev = this.lastOk;
    if (!how && prev && p.t - prev.t < 0.5 && againFits(p.midi, prev.n, prev.pick && prev.pick.midi)) return;   // AGAIN_SURE
    // AGAIN_OK (2026-12-11, his Ajam take of 2026-12-02: 2 of its 4 "mistakes" were دو picked again before ري): a beginner
    // plucks the note he just got right again to check it. Picking the last right note again, with no wrong note since,
    // is never a mistake: a calm "again · now X" instead (twice per note; a third time counts, he may be stuck on it).
    if (!how && prev && !this.lastBad && p.t - prev.t < 8 && againFits(p.midi, prev.n, prev.pick && prev.pick.midi) && (this.againHere || 0) < 2) {
      this.againHere = (this.againHere || 0) + 1;
      say(`${prev.n.ar} again · now ${n.ar}${n.string ? ` (${n.tooLow ? 'lower than ' : ''}string ${n.string}${n.tooLow ? '' : n.finger ? `, finger ${n.finger}` : ', open'})` : ''}`, 'warn');
      return;
    }
    // Safety net: a FAST note (it comes less than 0.2 s after the pick before it in the song) that was not heard must
    // never stall the lesson. If this pick is the note after one or two fast notes, pass over them and carry on.
    // Normal notes are never passed over. (owner, 2026-11-26: "I'm scared this will ruin future songs")
    // Also an ORNAMENT: a note the next one follows within 0.1 s is one pick (حب إيه Main, لا 5.30 into سي 5.34): the
    // listener hears only the second, so it is passed over the same way (2026-11-27).
    if (!how && !p.weak) {
      const fast = (i) => {
        const g = this.list[i], pr = this.list[i - 1], nx = this.list[i + 1];
        return (!!(g && pr) && g.t - pr.notes[pr.notes.length - 1].t < 0.2) || (!!(g && nx) && nx.t - g.notes[g.notes.length - 1].t < 0.1);
      };
      for (let k = 1; k <= 2; k++) {
        const ahead = this.list[this.wi + k];
        if (!ahead || !fast(this.wi + k - 1)) break;
        if (passFits(p.midi, ahead)) {   // PASS_SURE
          for (let j = 0; j < k; j++) { this.fastPassed = (this.fastPassed || 0) + 1; if (PASS_SEEN) this.passKs.add(this.wi); this.left = 1; this.advance(); }
          return this.waitNote(p);
        }
      }
    }
    if (how && TREM_RATE && isTremG(n)) { this.tremStroke(p, n, how); return; }
    if (how) {
      this.lastOk = { t: p.t, n, pick: p, k: this.wi }; this.lastBad = null;   // a right note ends "the same mistake" (F3); k: ORN_SLOWLY
      if (this.left === needPicks(n)) this.okTimes.push({ t: p.t, k: this.wi, n, midi: p.midi, octave: how === 'octave', ...(p.spread > 0.4 ? { wobbly: true } : {}) });   // first pick of this group (pitch kept for "Check my take")
      const cents = how === 'octave' || p.spread > 0.4 ? 0 : Math.round(d * 100);
      const nm = n.ar.startsWith('\u2066') ? n.ar : isoWord(n.ar);   // BIDI: "✓ دو · check tuning" kept in order
      // VERDICT_BADGE (display only): the note's grade (js/analyze.js gradeOf: right within 25 cents) picks the badge, the
      // chip colour and the words; a close one shows his finger on the neck. Which note it is and its score are unchanged.
      const grade = gradeOf(cents);
      (this.grades ||= new Map()).set(this.wi, grade);
      if (grade === 'right') { pop('good'); say(`✓ ${nm}`, 'good'); }
      else {
        pop('close', 'full', { midi: p.midi, n, accepted: true });
        const way = cents > 0 ? 'high' : 'low', how2 = grade === 'far' ? 'Too' : 'A little';
        say(n.finger ? `${how2} ${way} · finger to ${cents > 0 ? 'pegs' : 'body'}` : `${how2} ${way}${n.tooLow ? '' : ' · check tuning'}`, 'warn');
      }
      this.advance();
    } else if (!PRE_PICK_WAIT) this.waitBad(p, n, d);   // a weak wrong note (WEAK_WRONG) waits like a strong one
    else {
      clearTimeout(this.badTimer);
      const gen = this.gen, wi = this.wi; this.badPend = p;
      this.badTimer = setTimeout(() => {
        if (this.badPend !== p) return;
        this.badPend = null;
        if (this.gen === gen && this.wi === wi && this.active) this.waitBad(p, n, d);
      }, BAD_WAIT * 1000);
    }
  },
  // TREM_RATE (2026-12-12, the tremolo critique F2 / fix 5: a tremolo passed on any 3 picks, even a second apart): a tremolo
  // (رش) passes on tremNeed strokes at its pitch in one run whose median gap is at most 1 / tremGoal (4 a second in the
  // first stages, 8 later); a gap over 2 / tremGoal starts the run again. The big note shows the strokes so far.
  tremStroke(p, n, how) {
    const goal = tremGoal(), need = tremNeed(n);
    if (!this.trem || this.trem.wi !== this.wi) this.trem = { wi: this.wi, t: [] };
    const run = this.trem.t, last = run[run.length - 1];
    if (last != null && p.t - last < 0.04) return;
    if (last != null && p.t - last > 2 / goal) run.length = 0;
    run.push(p.t);
    if (!this.lastOk || this.lastOk.n !== n) {
      this.lastOk = { t: p.t, n, pick: p }; this.lastBad = null;
      this.okTimes.push({ t: p.t, k: this.wi, n, midi: p.midi, octave: how === 'octave', ...(p.spread > 0.4 ? { wobbly: true } : {}) });
    }
    pop('good');
    const gaps = run.slice(1).map((t, i) => t - run[i]).slice(-(need - 1)).sort((a, b) => a - b);
    const med = gaps.length ? gaps[gaps.length >> 1] : Infinity;
    if (run.length >= need && med <= 1 / goal + 1e-3) {
      say(`✓ ${n.ar.startsWith('\u2066') ? n.ar : isoWord(n.ar)} · رش ${Math.round(1 / med)} a second`, 'good');
      this.trem = null; this.left = 1; this.advance(); return;
    }
    showBig(n, this.list.slice(this.wi + 1, this.wi + 4), ` · ${run.length} of ${need} strokes`);
    if (run.length >= need) say(`Faster: about ${goal} a second`, 'warn');
  },
  waitBad(p, n, d) {
    {
      // F3 (owner, 2026-12-02: "the ringing of the note before is making it trigger"): the same wrong pitch heard again
      // within 1.5 s of the last wrong trigger, with no right note between, is the same mistake still ringing (or picked
      // again): not counted, shown or said again. Counted on his takes: 20 of 23 ring triggers silenced, 0 of 30 right
      // plucks touched (a right note is never wrong; private print false-triggers.md).
      const again = this.lastBad && p.t - this.lastBad.t < 1.5 && Math.abs(p.midi - this.lastBad.midi) < 0.6;
      this.lastBad = { t: p.t, midi: p.midi };
      if (again) return;
      // ONE_WRONG (2026-12-06, the owner: "no repeated 'wrong' for the same note"): one red ✗ per asked note. Later misses
      // on it are calm amber lines; the 2nd shows where the note is (the neck lights), the 3rd adds Hear it / Skip. A missed
      // note counts once in the lesson's result; the take keeps every miss (missesAll) and its score as before.
      const first = !this.missHere;
      if (!ONE_WRONG || first) this.errors++;
      this.missHere++; this.missesAll = (this.missesAll || 0) + 1;
      const calm = ONE_WRONG && !first;
      const got = nameOf(p.midi).ar;
      // CLOSE_GENTLE (2026-12-06, the owner: "Now make the live lesson better": a gentle "a little higher / lower" when he
      // is close): a near miss (under 1.6 semitones) is an amber hint with an arrow, not a red ✗. It still counts.
      const close = CLOSE_GENTLE && Math.abs(d) < 1.6, way = d < 0 ? 'higher ↑' : 'lower ↓';
      if (close) pop(d < 0 ? 'up' : 'down', 'full', { midi: p.midi, n }); else if (!calm) pop('bad', 'full', { midi: p.midi, n });
      let fix;
      // SHORT_FIX (2026-12-11, a design review: he reads this at arm's length with the oud in his hands; the standard says
      // nothing longer than 6 words while playing): the same advice, fewer words.
      if (!SHORT_FIX) {
        if (close) fix = `A little ${way} · ${isQuarter(n) ? 'half-flat: ' : ''}${n.finger ? `finger toward the ${d < 0 ? 'body' : 'pegs'}` : `${n.ar} is string ${n.string} open`}`;
        else if (isQuarter(n) && Math.abs(d) < 1) fix = `✗ Half-flat: finger toward ${d > 0 ? 'pegs' : 'body'}`;
        else if (Math.abs(d) < 1.6 && n.finger) fix = `✗ Too ${d < 0 ? 'low' : 'high'}: finger toward ${d < 0 ? 'body' : 'pegs'}`;
        else if (wrongString(p.midi, n)) fix = `✗ That's string ${wrongString(p.midi, n)} · play ${n.ar} on string ${n.string}`;
        else fix = `✗ Heard ${got} · play ${n.ar}`;
      } else if (ACCIDENTAL && isQuarter(n) && n.finger && Math.abs(d) < 1 && Math.abs(p.midi - Math.round(p.midi)) < 0.2) {
        // ACCIDENTAL (2026-12-11, Abu Rami's first check, the spacing: Mi♭ or natural Mi where the maqam wants half-flat
        // Mi is the other maqam's note, not a finger a little off): it names the note he played and the half step's half
        fix = `${nameOf(Math.round(p.midi)).ar} · half-flat: ${store.get('neckLines', true) ? '½ line' : 'a bit'} to ${d < 0 ? 'body' : 'pegs'}`;
      } else if (close) fix = `A little ${way}${n.tooLow ? '' : ` · ${n.finger ? `finger to ${d < 0 ? 'body' : 'pegs'}` : `open string ${n.string}`}`}`;
      else if (isQuarter(n) && Math.abs(d) < 1) fix = `✗ Half-flat · finger to ${d > 0 ? 'pegs' : 'body'}`;
      else if (Math.abs(d) < 1.6 && n.finger) fix = `✗ Too ${d < 0 ? 'low' : 'high'} · finger to ${d < 0 ? 'body' : 'pegs'}`;
      else if (wrongString(p.midi, n)) fix = `✗ ${n.ar} is on string ${n.string}`;
      else fix = `✗ Heard ${got} · play ${n.ar}`;
      this.waitMistakes.push({ expected: n.ar, where: where(n), heard: got, semitones: +d.toFixed(2), fix, t: p.t, midi: p.midi, k: this.wi });
      say(calm ? fix.replace(/^✗ /, '') : fix, close || calm ? 'warn' : 'bad');
      if (first || !ONE_WRONG) bumpWeak(n.key);
      if (ONE_WRONG && this.missHere === 2) { $('#lesson').classList.add('reveal'); $('#neck').classList.add('pulse'); }   // where it is
      if (this.missHere === 3) {
        $('#lesson').classList.add('reveal');   // By ear: show the note as a hint after 3 misses
        if (!ONE_WRONG) say('Hear it or skip ›', 'bad');   // ONE_WRONG: the hint stays; the buttons below say it
        $('#neck').classList.add('pulse');
        this.stopButton([
          // NEVER_STUCK: once "I played it" was offered on this note it stays (a third miss used to take it away)
          ...(NEVER_STUCK && this.trustShown === this.wi ? [{ label: 'I played it ›', fn: () => { this.trusted = (this.trusted || 0) + 1; this.advance(); say('Counted ✓'); }, id: 'trustBtn' }] : []),
          { label: '▶ Hear it', fn: () => { playNote(n.midi, 0, 1.2); this.ignoreUntil = listener.now() + 1.6; } },
          { label: 'Skip ›', fn: () => { this.skipped = (this.skipped || 0) + 1; (this.skipKs ||= []).push(this.wi); this.left = 1; this.advance(); say('Skipped note'); } },
        ]);
      }
    }
  },
  finishWait(audio) {
    if (!this.complete) { lessonSlow(); return; }
    // "Practice these notes": loop the few notes until two clean rounds in a row; the line's progress is not touched
    if (focus) {
      const clean = !this.errors && !(this.skipped || 0), rv = buildReview(this);
      focus.clean = clean && !rv.off ? focus.clean + 1 : 0;
      const againFocus = () => { lessonSlow(); practice.start('wait'); };
      if (focus.clean >= 2) {
        focus = null;
        showResult({ stars: 3, head: 'Fixed ✓', sub: 'Those notes were clean twice in a row.', tip: 'Now play the whole line again.', take: { audio: null }, review: null });
        setActions([{ label: 'Play the whole line ›', primary: true, fn: () => { lessonSlow(); practice.start('wait'); }, id: 'mainBtn' }]);
        return;
      }
      showResult({ stars: 0, head: clean ? `Clean ${focus.clean} of 2` : 'Again, slowly', sub: `Practicing ${this.list.length} note${this.list.length === 1 ? '' : 's'}`, tip: rv.ev.find((e) => e.status !== 'ok')?.tip || '', take: { audio: null }, review: null });
      setActions([{ label: '■ Stop practicing these', fn: () => { focus = null; repeat.cancel(); lessonSlow(); }, id: 'mainBtn' }]);
      againFocus();
      return;
    }
    // a skipped note is not a learned note: no stars, no tick (from Codex's review)
    const errs = this.errors, n = this.list.length, skipped = this.skipped || 0, all = ONE_WRONG ? (this.missesAll || 0) : errs;
    const rv = buildReview(this), badKs = new Set([...this.waitMistakes.map((m) => m.k), ...(this.skipKs || [])]);
    // HONEST_CARD (2026-12-12, teaching critique F1/F5): a note the lesson accepted is graded by its cents: close (25-60)
    // and off (60 or more) are notes to fix, and an off one is a mistake for the pass mark; one count on the whole card
    const farKs = new Set(), closeKs = new Set();
    if (HONEST_CARD) for (const e of rv.ev) if (e.status !== 'wrong' && !badKs.has(e.k)) { if (e.grade === 'far') farKs.add(e.k); else if (e.grade === 'close') closeKs.add(e.k); }
    for (const k of farKs) closeKs.delete(k);
    const mistakes = badKs.size + farKs.size, weighted = mistakes + 0.5 * closeKs.size;
    const stars = skipped ? 0 : !HONEST_CARD ? (errs === 0 ? 3 : errs <= 2 ? 2 : 1) : weighted === 0 ? 3 : weighted <= 2 ? 2 : 1;
    // PASS_HOLDS (js/lesson-plan.js PASS): the line's Slowly tick needs two runs in a row with at most one mistake
    const runOk = slowRunOk({ mistakes: HONEST_CARD ? mistakes : errs, skipped });
    const runs = PASS_HOLDS ? nextSlowRun(prog.get(lineNo).slowRun, runOk) : (skipped ? 0 : 2);
    const passed = PASS_HOLDS ? slowPassed(runs) : !skipped;
    if (PASS_HOLDS) prog.set(lineNo, { slowRun: runs });
    if (passed) { prog.set(lineNo, { slow: Math.max(stars || 1, prog.get(lineNo).slow || 0) }); $$('#steps button')[1].classList.add('ok'); }
    const rh = rhythmAtOwnSpeed(this.okTimes);
    const picksAll = this.list.reduce((a, g) => a + needPicks(g), 0), byPicks = picksAll > n;
    const of = byPicks ? picksAll : n, units = (set) => [...set].reduce((a, k) => a + (byPicks && this.list[k] ? needPicks(this.list[k]) : 1), 0);
    const wrongU = units(badKs), farU = HONEST_CARD ? units(farKs) : 0, closeU = HONEST_CARD ? units(closeKs) : 0;
    const right = Math.max(0, of - wrongU - farU - closeU);
    const take = buildTake({ mode: 'wait', score: { notes: HONEST_CARD ? Math.round(100 * (right + 0.5 * closeU) / Math.max(1, of)) : Math.round(100 * (n - skipped) / (n + all)), rhythm: rh ? rh.score : null,
      ...(HONEST_CARD ? { right, close: closeU, far: farU, wrong: wrongU, of } : {}) }, audio,
      extra: { waitErrors: all, notesMissed: errs, skipped, trusted: this.trusted || 0, waitMistakes: this.waitMistakes, rhythm: rh, slowRun: runs, passed } });
    keepTake(take); markDay(song.exercise ? 'left' : 'song'); if (!song.exercise) store.set('lastSong', song.id);
    say('');
    // which notes went wrong, once each
    const byNote = new Map();
    for (const m of this.waitMistakes) { const o = byNote.get(m.expected) || { ...m, k: 0 }; o.k++; byNote.set(m.expected, o); }
    const list = [...byNote.values()].map((m) => `${m.expected}${m.k > 1 ? ` ×${m.k}` : ''}`).join(' · ');
    const first = [...byNote.values()][0];
    const tune = TUNE_FROM_LESSON && !skipped && !rv.whole ? openStringDrift(this.okTimes) : null;
    // ONE_STORY: the ring counts the notes (or picks, when a note is picked more than once) right of those asked; a note
    // with a miss or skipped is not right. Every note right but most of them out of tune (the whole oud 45 cents flat
    // ended "No mistakes!") says tune first. FIRST_DAYS: no rhythm score in Slowly; later it is a "Next time" line.
    const unit = of === 1 ? (byPicks ? 'pluck' : 'note') : byPicks ? 'plucks' : 'notes';   // U9 (review 2026-12-13): pluck for sound, pick means choose
    const offs = rv.ev.filter((e) => e.status === 'off' && e.cents != null), allOff = !badKs.size && !skipped && rv.ev.length >= 3 && offs.length * 2 >= rv.ev.length;
    const untuned = !badKs.size && !skipped && (tune || allOff), lowOud = (tune ? tune.cents : offs.reduce((a, e) => a + e.cents, 0)) < 0;
    const showRhythm = rh && !firstDays();
    const fixKs = [...new Set([...badKs, ...farKs, ...closeKs])].sort((a, b) => a - b), fixN = HONEST_CARD ? fixKs.length : errs;
    const fixNames = [...new Set(fixKs.map((k) => this.list[k] && this.list[k].ar).filter(Boolean))].slice(0, 3);
    // ONE_STORY: "right" in the ring's unit (picks when a note is picked more than once), the rest by note
    const nw = (k, w) => `${k}${byPicks ? ` note${k > 1 ? 's' : ''}` : ''} ${w}`;
    const counts = [`${right} of ${of} ${unit} right`, closeKs.size ? nw(closeKs.size, 'close') : '', farKs.size ? nw(farKs.size, 'off') : '', badKs.size ? nw(badKs.size, skipped ? 'wrong or skipped' : 'wrong') : ''].filter(Boolean).join(' · ');
    const worstOff = offs.slice().sort((a, b) => Math.abs(b.cents) - Math.abs(a.cents))[0];
    const clean = !skipped && !fixN && !untuned;
    const passed_ = clean ? [...this.passKs || []].sort((a, b) => a - b) : [], heardN = right - units(passed_), PW = passed_.length ? passWords(passed_.map((k) => this.list[k].ar), heardN, of, unit) : null;   // PASS_SEEN
    showResult({
      // ONE_LINE_CARD (review 2026-12-13 U8: "10/10 · Clean take · No mistakes! · All 10 picks right · Clean! Once more to
      // pass" said clean four ways; a flat oud showed "0/10", "Almost there" and "All 10 picks found" on one card): one
      // headline and one fact; a clean take's headline is the count (the ring and "Clean take" say the rest); the pass rule
      // says how many runs are left; an untuned take has no ring (nothing was wrong: the oud was)
      stars, head: skipped ? `${skipped} skipped` : untuned ? (rv.whole ? `Your whole oud is ${rv.whole}` : `Tune ${tune ? `string ${tune.string}` : 'your oud'} first`)
        : fixN ? (ONE_WRONG ? `${fixN} note${fixN > 1 ? 's' : ''} to fix` : `${errs} wrong`) : PW ? PW.head : `All ${of} ${unit} right`,
      sub: untuned ? `${of} ${unit} found · they sound ${lowOud ? 'low' : 'high'}`
        : HONEST_CARD ? (skipped || fixN ? counts : PW ? PW.sub : '')
          : skipped || errs ? `${right} of ${of} ${unit} right${errs ? ` · Tricky: ${list}` : ''}` : '',
      tip: skipped ? 'Play this line slowly again without skipping.' : untuned ? '' : errs ? first.fix.replace(/^✗ /, '')
        : fixN && worstOff ? (rv.whole ? '' : worstOff.tip) : currentGuideItem() ? '' : passed ? 'Now try it in time.' : PASS_HOLDS && (runOk || passed) ? '' : 'Once more to pass.', take, review: { ...rv, skipped },
      tune, count: untuned ? false : { right: PW ? heardN : right, of, unit, warn: false }, mood: untuned ? 'Out of tune' : PW ? 'Good take' : null, drill: !FIX_FIRST,
      beads: this.list.map((g, k) => ({ ar: g.ar + sfHTML(g), st: badKs.has(k) ? 'bad' : farKs.has(k) || closeKs.has(k) ? 'close' : PW && this.passKs.has(k) ? 'miss' : 'ok' })),
      rule: PASS_HOLDS && !currentGuideItem() && !untuned && (runOk || passed) ? `${PASS_TEXT.slow}${passed ? ' ✓' : ` · <span class="nw">${runs} of ${PASS.slowRuns}</span>`}` : '',
      next: showRhythm && rh.score < 80 && !skipped && !errs ? `${rh.tip} (rhythm ${rh.score}%)` : '',
    });
    const againSlow = () => { lessonSlow(); practice.start('wait'); };
    if (tune && !currentGuideItem()) {   // TUNE_FROM_LESSON: no auto-loop; tuning is the main action (a guided lesson goes on as before)
      setActions([{ label: `Tune string ${tune.string} ›`, primary: true, fn: () => openTunerOn(tune.string), id: 'mainBtn' }, { label: '↻ Again', fn: againSlow },
        ...(passed ? [{ label: 'In time ›', fn: () => setStep('time') }] : [])]);   // U8: the next step only once this one passed
      return;
    }
    if (untuned && !currentGuideItem()) {   // ONE_STORY: most notes off the same way, no one string to name: the tuner first
      setActions([{ label: 'Tune my oud ›', primary: true, fn: () => go('#/tuner'), id: 'mainBtn' }, { label: '↻ Again', fn: againSlow },
        ...(passed ? [{ label: 'In time ›', fn: () => setStep('time') }] : [])]);
      return;
    }
    if (guideResult(PASS_HOLDS ? runOk : !skipped && errs <= Math.max(1, Math.floor(n * 0.15)), againSlow)) return;
    const fd = FINGER_CHECK && !skipped ? fingerDrift(this.okTimes) : null;   // FINGER_CHECK: an extra button, the loop goes on
    const fingerBtn = fd ? [{ label: `Check ${fd.n.ar} in the tuner ›`, fn: openTunerAny, id: 'fingerBtn' }] : [];
    // FIX_FIRST (2026-12-12, teaching critique F5: 3/5 with a spacing error had "Next: play it in time" as the gold button):
    // a take that is not clean makes the drill the main action (the notes to fix, one each side, until two clean runs);
    // a clean run that has not passed yet asks for the second one; "Next" only when the line passed
    if (FIX_FIRST && !clean && fixKs.length) setActions([{ label: `Fix it: ${fixNames.join(' · ')} ›`, primary: true, fn: () => drillOn(fixKs), id: 'mainBtn' }, { label: '↻ Again', fn: againSlow }, ...fingerBtn]);
    else if (PASS_HOLDS && clean && !passed) setActions([{ label: `Once more · ${runs} of ${PASS.slowRuns} ›`, primary: true, fn: againSlow, id: 'mainBtn' }, { label: 'In time ›', fn: () => setStep('time') }, ...fingerBtn]);
    else setActions([{ label: narrowFoot() ? 'In time ›' : 'Next: play it in time ›', primary: true, fn: () => setStep('time'), id: 'mainBtn' }, { label: '↻ Again', fn: againSlow }, ...fingerBtn]);
    // LOOP_GUIDE: a take with mistakes starts again at once; a good take moves on to In time by itself (2 s, Stop cancels).
    // PASS_HOLDS: "good" = the line's Slowly pass (two runs in a row with at most one mistake); one good run asks for one more
    const good = PASS_HOLDS ? passed : !skipped && errs <= Math.max(1, Math.floor(n * 0.15));
    if (fd && !currentGuideItem()) return;   // FINGER_CHECK (review 2026-12-11): the loop would replace the button at once; he chooses
    if (loopOn() && good) repeat.start(() => { practice.carryMic = true; setStep('time'); practice.carryMic = false; lessonTime.chosen = true; renderLesson(); practice.start('along'); }, 2, 'Now in time', true);
    else if (loopOn() && PASS_HOLDS && runOk) repeat.start(againSlow, 2, `Once more · ${runs} of ${PASS.slowRuns}`, true);
    else if (loopOn()) againSlow();
    // L2 (critique 2026-12-12: the countdown ran on "Again" while the main button said "Fix it"): when Fix it is offered, the
    // countdown is on Fix it
    else if (FIX_FIRST && !clean && fixKs.length) repeat.start(() => drillOn(fixKs), 2, `Fix it: ${fixNames.join(' · ')}`);
    else if (errs || skipped) repeat.start(againSlow, 2);
  },
  // SAME_FAULT: the card that stops the loop (no timer: it waits for a tap)
  sameFault(f, speed, again, groups, kOf) {
    repeat.cancel();
    const head = $('#result .r-head'), tip = $('#result .r-tip'), sayBox = $('#resultSay');
    const nm = f.ar ? `<bdi class="ar">${f.ar}</bdi>` : '';
    const words = f.kind === 'timing' ? (f.dir === 'late' ? 'Late 3 times in a row' : 'Early 3 times in a row')
      : f.kind === 'spacing' ? `${nm} ${f.dir} 3 times in a row` : `${nm} missed 3 times in a row`;
    const todo = f.kind === 'timing' ? (f.dir === 'late' ? 'Slower, with the beat.' : 'You play faster than this: go up a step.')
      : f.kind === 'spacing' ? `Hear yours, then the right one. Then fix it alone.` : 'Play it alone a few times.';
    if (head) head.innerHTML = words;
    if (tip) tip.textContent = todo;
    if (sayBox) sayBox.textContent = `${words.replace(/<[^>]+>/g, '')}. ${todo}`;
    const k = f.it ? kOf(f.it.ref) : -1, acts = [];
    if (f.kind === 'timing') {
      const sp = f.dir === 'late' ? slowerThan(speed) : fasterThan(speed);
      if (sp !== speed) acts.push({ label: `${f.dir === 'late' ? 'Slower' : 'Faster'}: ${pct(sp)} ›`, primary: true, fn: again(sp), id: 'mainBtn' });
    } else if (k >= 0) {
      acts.push({ label: `Fix it: ${f.ar} ›`, primary: true, fn: () => drillOn([k]), id: 'mainBtn' });
      const his = f.it && f.it.played ? f.it.played.midi : null, want = f.it.ref.midi;
      if (his != null && f.kind === 'spacing') acts.push({ label: '▶ Yours · right', fn: () => { const t = audioCtx().currentTime; playNote(his, t + 0.05, 1.0); playNote(want, t + 1.35, 1.2); }, id: 'abBtn' });
    }
    acts.push({ label: '↻ Again', primary: !acts.length, fn: again(speed) });
    setActions(acts.slice(0, 3));
    if (!$('#actions .primary')) { const b = $('#actions button'); if (b) b.classList.add('primary'); }
  },
  // LOOP_RESCUE: the card at the end of a stuck loop (no timer: it waits for a tap)
  rescue(review, res, nl, toNext) {
    const miss = (review.unheard && review.unheard[0]) || review.ev.find((e) => e.status !== 'ok')?.n.ar || res.items.find((it) => !it.ref.grace && it.status !== 'ok')?.ref.ar;
    const groups = groupsOf(sectionNotes().filter((n) => !n.grace)), k = miss ? groups.findIndex((g) => g.ar === miss) : -1;
    // RESCUE_SCREEN (2026-12-12, lesson-design.md L4: the rescue kept the last take's ring, "9/10 · Almost there", over "I can't
    // hear دو here"; lessonui): its own calm screen, no ring, no score: the note, why, and the neck at that note
    const g = k >= 0 ? groups[k] : null, box = $('#result');
    box.className = 'result rescue'; box.hidden = false; $('#lesson').classList.add('showing-result');
    box.innerHTML = (g ? `<div class="rs-note" aria-hidden="true">${g.ar}</div>${sfHTML(g, 'sf-big')}` : '') +
      `<div class="r-head">${miss ? `I can't hear <bdi class="ar">${miss}</bdi> yet` : 'Let’s take a break here'}</div>` +
      `<p class="r-tip">${miss ? 'Three tries at the slowest speed. Play it alone first, or move on.' : 'Move on, or try it slowly again.'}</p>` +
      (g ? `<div class="neck">${neckSVG(g, [])}</div>` : '');
    const sayBox = $('#resultSay'); if (sayBox) sayBox.textContent = miss ? `I can't hear ${miss} here. Play it alone, or move on.` : 'Move on, or try it slowly.';
    setActions([
      // (2026-12-12: setStep clears focus, so the drill is set after it; before, "Practise X alone" played the whole line)
      ...(k >= 0 ? [{ label: `Practice ${miss} alone ›`, primary: true, fn: () => drillOn([k]), id: 'mainBtn' }] : []),
      { label: nl ? 'Move on ›' : 'Done ›', primary: k < 0, fn: () => (nl ? toNext() : go('#/song', true)), id: k < 0 ? 'mainBtn' : 'moveOnBtn' },
    ]);
  },
  // ---- in time: count-in at the song's beat, notes slide to the line, judged live and at the end
  startAlong(loopRestart) {
    const ac = audioCtx(), speed = timeSpeed, notes = sectionNotes(), groups = groupsOf(notes, { splitRepeats: SPLIT_REPEATS });
    const run = MOTION.RUN_UP && loopRestart ? runUp(songBeat(notes) / speed, !!(loopSay.cue && loopSay.cue.until > performance.now())) : null;   // RUN_UP (js/glide.js)
    lane.build(groups, songBeat(notes), run ? run.beats : 3); if (run) lane.fitRun(notes[0].t - (run.seconds + 0.08) * speed); else if (!loopRestart) lane.fitRest(notes[0].t - 3 * songBeat(notes) - 0.3 * speed);   // LANE_REST: the strip leaves from where it rested
    // a loop restart has no count-in (2026-11-29, the owner: "it keeps changing too fast"; kept 2026-12-11: the hit line
    // now pulses on every beat, so the beat is visible between loops)
    // LOOP_LEAD (2026-12-11, the owner: "it starts on the note ... it should be empty or one second before, the player moving
    // until it reaches the first note"; his takes: the first note of every restart was missed, so a 4-note line never got
    // past 75% and Loop never sped up): a restart gives the notes LOOP_LEAD s to slide to the line, still without clicks
    const beat = songBeat(notes) / speed, count = loopRestart ? 0 : 3, lead = run ? run.seconds : loopRestart && LOOP_LEAD ? LOOP_LEAD_S : 0;
    const t0 = ac.currentTime + (loopRestart ? 0.08 + lead : 0.3);
    // COUNT_SUB (2026-12-11, his takes at 40%: the first note 0.3-1.4 s late; a second design review): when a beat is
    // longer than 1 s the count-in also ticks softly between beats, so the pulse can be felt (same length, same numbers)
    const sub = COUNT_SUB && count && beat > 1 ? 2 : 1;   // half beats
    for (let k = 0; k < count; k++) { click(t0 + k * beat, k === 0); for (let j = 1; j < sub; j++) click(t0 + k * beat + (j * beat) / sub, false, true); }
    this.alongStart = t0 + count * beat; this.alongSpeed = speed; this.groups = groups; this.base = notes[0].t;
    const end = notes[notes.length - 1].t + Math.min(1, notes[notes.length - 1].dur);
    this.alongEnd = this.alongStart + (end - this.base) / speed;
    // BEAT_ON (2026-12-12, teaching critique F6: 40 of his 41 In time takes at 40-50% averaged 13.9% on time, 23 at 0%, with
    // a beat he could only see; one take at full speed: 100%): below BEAT_BELOW speed a soft tick sounds on every beat through
    // the take, not only in the count-in. The decision of 2026-12-11 rejected a click through the line because a click at a
    // pick made the pick heard late; tools/lab/ui-tests/teaching-beat.cjs measures that with the speaker heard by the mic.
    this.beatTimes = [];
    if (beatOn() && speed < BEAT_BELOW) for (let t = this.alongStart; t <= this.alongEnd + 1e-3; t += beat) { click(t, false, true); this.beatTimes.push(t); }
    this.stopButton();
    say('');
    if (loopSay.cue && loopSay.cue.until > performance.now()) { say(loopSay.cue.text, 'warn'); if (ROUND_SAYS) { const m = $('#msg'); m.classList.toggle('long', m.scrollWidth > m.clientWidth); } }   // LOOP_CUE: the loop's word stays on the stage
    this.dueI = null; this.pLast = null;
    const laneEl = $('#lane'), cin = $('#countIn'), dots = $('#cinDots'), dotEls = [...dots.children], even = evenClock(), main = groups.filter((g) => !g.grace);
    const tick = (frameMs) => {
      if (!this.active) return;
      const nowReal = ac.currentTime - this.alongStart, nowRef = nowReal * speed + this.base;
      lane.update(MOTION.DOT_GLIDE ? (even(ac.currentTime, frameMs) - this.alongStart) * speed + this.base : nowRef);
      // BEAT_PLUCK (2026-12-12, motion.md F2 / fix 2: the pulse peaked 83 ms after the click and stayed 250 ms): the fret is
      // set every frame from the audio clock, p = exp(-phase / 0.11 s), phase measured from when the click is heard
      // (outputLatency); peak on the beat, under 10% by 0.25 s. Count-in beats a little stronger. Reduce Motion: no growth.
      if (BEAT_PULSE) {
        const ph = nowReal - (ac.outputLatency || 0); let pv = 0;
        if (ph > -count * beat - 1e-3) { const phase = (((ph / beat) % 1) + 1) % 1 * beat; pv = Math.exp(-phase / 0.11) * (ph < 0 ? 1 : 0.8); }
        const pr = pv < 0.03 ? '0' : pv.toFixed(2); if (pr !== this.pLast) { this.pLast = pr; laneEl.style.setProperty('--p', pr); }
      }
      if (nowReal < 0) {
        // COUNT_ON_FRET (motion.md fix 3): nothing in the 0.3 s lead; then the number on a disc at the top of the fret, plucked
        // on its click, and one more dot filled under the fret per click (never over a chip)
        const k = count && nowReal >= -count * beat - 1e-3 ? Math.min(count, Math.ceil(-nowReal / beat - 1e-6)) : 0, txt = k ? String(k) : '';
        if (cin.textContent !== txt) {
          cin.textContent = txt;
          if (txt && !reduceMotion && cin.animate) cin.animate([{ transform: 'scale(1.1)' }, { transform: 'none' }], { duration: 160, easing: 'cubic-bezier(.2,.8,.2,1)' });
          dots.classList.toggle('on', !!k); dotEls.forEach((d, j) => d.classList.toggle('on', !!k && j < count - k + 1));
        }
      } else {
        if (cin.textContent) { cin.textContent = ''; dots.classList.remove('on'); }
        // the big card shows the note coming to the line next (or the one sounding right now)
        const due = MOTION.DOT_GLIDE ? main.find((g, k) => g.t > nowRef - nextAfter(main[k + 1] ? main[k + 1].t - g.t : 1)) : groups.find((g) => !g.grace && g.t > nowRef - 0.12);
        if (due && this.dueI !== due.i) {
          this.dueI = due.i;
          const k = groups.indexOf(due);
          drawBig.sec = Math.max(0, (due.t - nowRef) / speed - LAND);   /* DOT_GLIDE: the finger is there before its sound */
          showBig(due, groups.slice(k + 1).filter((g) => !g.grace).slice(0, 3), due.count > 1 ? ` · ${xLabel(due)}` : ''); drawBig.sec = undefined;
        }
        for (const g of groups) if (!g.grace && g.state !== 'ok' && nowRef - (g.t + g.dur) > 0.45 * speed + 0.15) { if (g.state !== 'miss' && g.state !== 'bad' && !String(g.state || '').startsWith('close')) lane.mark(g, 'miss'); }
      }
      if (ac.currentTime > this.alongEnd + 0.7) { this.stop(); return; }
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  },
  alongNote(p) {
    if (!this.groups) return;
    // ORN_ALONG: a slide (no pick) counts only as the main note of a grace in the same stroke (its pick read as the grace)
    const slur = (g) => { const o = ornOf(g); return !!(o && o.kind === 'grace' && o.way !== 'own'); };
    if (p.legato && !(ORN_ALONG && this.groups.some((g) => slur(g) && g.state !== 'ok' && pitchOk(p.midi, g)))) return;
    const nowRef = (p.t - this.alongStart) * this.alongSpeed + this.base;
    const win = 0.45 * this.alongSpeed + 0.12;
    let best = null, nearest = null;
    for (const g of this.groups) {
      const dt = nowRef < g.t ? g.t - nowRef : Math.max(0, nowRef - (g.t + g.dur));
      if (dt > win + 0.2) continue;
      if (!nearest || dt < nearest.dt) nearest = { g, dt };
      if (g.state !== 'ok' && dt <= win && pitchOk(p.midi, g) && (!p.legato || slur(g)) && (!best || dt < best.dt)) best = { g, dt };
    }
    if (p.legato && !best) return;
    if (p.weak && !best) return false;   // WEAK_PLUCK: a weak note only ever ticks the lane note it matches
    // ORN_ALONG: In time judges main notes only: inside a note's ornament (js/analyze.js ornWindow, a lane window either side)
    // its other pitch, and inside a mordent or trill its main pitch again, are the ornament: never red, never a tick
    if (!best && ORN_ALONG && this.groups.some((g) => {
      const o = ornOf(g); if (!o) return false;
      const on = (g.notes || [g]).find((x) => x.orn) || g, [a, b] = ornWindow({ t: on.t, orn: o });
      if (nowRef < a - win || nowRef > b + win) return false;
      return ornPitch(p.midi, { midi: g.midi, orn: o }) || (o.kind !== 'grace' && g.state === 'ok' && pitchOk(p.midi, g));
    })) { this.ornHeard = (this.ornHeard || 0) + 1; return; }
    if (best) { clearTimeout(best.g.badT); best.g.okAt = nowRef; lane.mark(best.g, 'ok'); pop('good', 'lane'); return true; }
    else if (ALONG_FAIR && this.groups.some((g) => g.state === 'ok' && g.okAt != null && nowRef - g.okAt < 0.5 * this.alongSpeed && pitchOk(p.midi, g))) return;   // the note he just played, still ringing or picked again
    else if (ALONG_FAIR && nearest && !nearest.g.grace && nearest.g.state !== 'ok') {
      // ALONG_FAIR: the red waits BAD_WAIT (0.3 s) and is dropped if the right pick comes (a ghost just before his pick)
      const g = nearest.g, d = g.midi != null ? p.midi - g.midi : null, gen = this.gen; clearTimeout(g.badT);
      g.badT = setTimeout(() => {
        if (gen !== this.gen || !this.active || g.state === 'ok') return;
        if (BEAT_PULSE && pitchOk(p.midi, g)) lane.mark(g, 'close');   // the right note, just off time
        else if (BEAT_PULSE && d != null && Math.abs(d) < 1.6) lane.mark(g, `close ${d < 0 ? 'up' : 'down'}`);
        else { lane.mark(g, 'bad'); pop('bad', 'lane'); }
      }, BAD_WAIT * 1000);
    }
    else if (nearest && !nearest.g.grace && nearest.g.state !== 'ok') {
      // BEAT_PULSE: a near miss (under 1.6 half steps, as in Slowly's CLOSE_GENTLE) is an amber chip with its arrow
      const d = nearest.g.midi != null ? p.midi - nearest.g.midi : null;
      if (BEAT_PULSE && pitchOk(p.midi, nearest.g)) lane.mark(nearest.g, 'close');   // the right note, just off time: amber, no pitch arrow
      else if (BEAT_PULSE && d != null && Math.abs(d) < 1.6) lane.mark(nearest.g, `close ${d < 0 ? 'up' : 'down'}`);
      else { lane.mark(nearest.g, 'bad'); pop('bad', 'lane'); }
    }
  },
  finishAlong(audio) {
    const ref = sectionNotes();
    const played = this.played.filter((p) => p.t > this.alongStart - 0.5 && p.t < this.alongEnd + 0.35);
    if (!played.length) {
      lessonTime.chosen = true; lessonTime.round = loopOn() && !(TIME_EXIT && (this.missRun || 0) >= 2); lessonTime(); lessonTime.round = false;
      this.missRun = (this.missRun || 0) + 1;   // TIME_EXIT: a take with nothing heard counts as missed too
      if (loopOn() && TIME_EXIT && this.missRun >= 3) { this.missRun = 0; repeat.start(() => { setStep('slow'); practice.start('wait'); }, 2, 'Back to Slowly', true); }
      else if (loopOn()) { if (ROUND_SAYS) loopSay('Nothing heard · move closer'); this.start('along', { loopRestart: true }); }
      else say('Nothing heard · move the phone closer', 'warn');
      return;
    }
    const res = analyzeTake(played, ref, { mode: 'along', start: this.alongStart, speed: this.alongSpeed, judgeTiming: true, scaleNotes: pass.notes });
    debug.results.push(res); debug.lastResult = res;
    res.items.forEach((it) => { if (!it.ref.grace && it.status !== 'ok') bumpWeak(it.ref.key); });
    const take = buildTake({ mode: 'along', speed: this.alongSpeed, score: res.score, res, audio });
    keepTake(take); markDay(song.exercise ? 'left' : 'song'); if (!song.exercise) store.set('lastSong', song.id);
    const s = res.score;
    // TEMPO_FOLLOW (js/analyze.js): he played faster than asked with his notes in time at his own tempo: the take counts
    // at the step at or below his speed, and the next one starts there (never slowed under what he really plays)
    const hisStep = s.hisSpeed ? [...TIME_SPEEDS].reverse().find((x) => x <= s.hisSpeed + 1e-6) || TIME_SPEEDS[0] : null;
    const speed = hisStep ? Math.max(this.alongSpeed, hisStep) : this.alongSpeed;
    const followed = !!(hisStep && speed > this.alongSpeed);
    if (followed) loopSay(`You played faster: now ${pct(speed)}`);
    const timing = s.timing == null ? 100 : s.timing;
    const clean = s.notes >= 80 && timing >= 70;
    if (!song.exercise && typeof lineNo === 'number') {
      const evidence = store.get('lessonEvidence', {});
      evidence[[song.id, version.id, pass.id, lineNo].join('/')] = { notes: s.notes, timing, speed };
      store.set('lessonEvidence', evidence);
    }
    const score = Math.round(0.6 * s.notes + 0.4 * timing);
    const prev = prog.get(lineNo).time;
    // PASS_HOLDS (2026-12-12, teaching critique F4: "learned" at 40% speed): a line is learned In time only by a clean take
    // at 80% speed or more (js/lesson-plan.js PASS); a clean take below that is practice. Stars: 60% ★, 80% ★★, full ★★★
    const passNow = PASS_HOLDS ? timePassed({ notes: s.notes, timing, speed }) : clean;
    const better = !prev || (passNow && !prev.pass) || (passNow === !!prev.pass && (speed > prev.speed || (speed === prev.speed && score > prev.score)));
    if (better) prog.set(lineNo, { time: { score, notes: s.notes, timing: s.timing, speed, pass: passNow } });
    if (passNow) $$('#steps button')[2].classList.add('ok');
    const stars = clean ? (PASS_HOLDS ? timeStars(speed) : starsFor(speed)) : 0;
    let head, tip;
    if (clean && s.notes >= 95 && timing >= 85) { head = speed < 1 ? `Clean at ${pct(speed)} speed!` : 'Clean at full speed!'; const all = s.notes === 100 && timing === 100 ? 'Every note right and on time.' : 'Almost every note right and on time.'; tip = speed < 1 ? `${all} Try it a bit faster.` : `${all} That line is yours.`; }
    else if (clean) { head = speed < 1 ? `Good at ${pct(speed)} speed` : 'Good at full speed'; tip = res.tips[0] ? res.tips[0].text : ''; }
    else { head = s.notes < 80 ? 'Some notes to fix' : 'Notes good, timing next'; tip = res.tips[0] ? res.tips[0].text : 'Try it a little slower.'; }
    const reviewA = buildReviewAlong(res, this);
    // TUNE_FROM_LESSON in time too: the open strings' cents from the review (the Spacing check then says tune first)
    const tuneA = TUNE_FROM_LESSON ? openStringDrift(reviewA.ev.filter((e) => e.cents != null && e.n).map((e) => ({ n: e.n, midi: e.n.midi + e.cents / 100 }))) : null;
    // ONE_STORY: the ring is the notes right of the notes asked (the same count as "Notes %"); "Clean take" only with none
    // missed or wrong (repeats included: "Clean take" sat over "Pick صول 2 times here")
    // HONEST_CARD: right = found and within 25 cents; close and off (60+) are counted apart, as in Slowly
    const counted = res.items.filter((it) => !it.ref.grace && !it.ref.rep), okN = counted.filter((it) => it.status === 'ok' && (!HONEST_CARD || it.grade === 'right')).length;
    const allOk = res.items.every((it) => it.ref.grace || (it.status === 'ok' && (!HONEST_CARD || it.grade === 'right')));
    const nOf = (f) => counted.filter(f).length, closeA = nOf((it) => it.grade === 'close'), farA = nOf((it) => it.grade === 'far');
    const wrongA = nOf((it) => it.status === 'wrong'), missA = nOf((it) => it.status === 'missed');
    const countsA = [`${okN} of ${counted.length} right`, closeA ? `${closeA} close` : '', farA ? `${farA} off` : '', wrongA ? `${wrongA} wrong` : '', missA ? `${missA} not heard` : ''].filter(Boolean).join(' · ');
    const groupsA = groupsOf(sectionNotes().filter((x) => !x.grace)), kOfA = (ref) => groupsA.findIndex((g) => g.notes.some((x) => x.i === ref.i));
    const fixKsA = [...new Set(counted.filter((it) => !(it.status === 'ok' && it.grade === 'right')).map((it) => kOfA(it.ref)).filter((k) => k >= 0))].sort((a, b) => a - b);
    const fixNamesA = [...new Set(fixKsA.map((k) => groupsA[k].ar))].slice(0, 3).join(' · ');
    if (clean && !allOk && /^Clean/.test(head)) head = head.replace(/^Clean/, 'Good');
    if (clean && allOk) head = head.replace(/^Clean at/, 'At').replace(/!$/, '');   // ONE_LINE_CARD (U8): "Clean take" says clean once
    // U8: the analysis says "Missed دو (string 1 open)." where the card says "not heard" and "String 1 · open": one way
    tip = String(tip || '').replace(/^Missed (.+?) \(string (\d)(?: open|, finger (\d))\)\.$/, (x, nm, st, f) => `${nm} not heard · String ${st} · ${f ? `finger ${f}` : 'open'}`).replace(/^Missed (.+?) \(lower than string (\d)\)\.$/, '$1 not heard · Lower than string $2');
    showResult({ stars, head, sub: HONEST_CARD && !allOk ? `${countsA} · on time ${s.timing == null ? '—' : s.timing + '%'}` : `${okN} of ${counted.length} note${counted.length === 1 ? '' : 's'} right · on time ${s.timing == null ? '—' : s.timing + '%'}`, tip, take, review: reviewA, tune: tuneA,
      count: { right: okN, of: counted.length, unit: counted.length === 1 ? 'note' : 'notes', warn: !!tuneA && okN >= counted.length }, mood: clean ? (allOk ? 'Clean take' : 'Good take') : null,
      drill: !FIX_FIRST, rule: PASS_HOLDS && !currentGuideItem() && clean ? `${PASS_TEXT.time}${passNow ? ' ✓' : ` · <span class="nw">${CLEAN_TRUE && !allOk ? 'good' : 'clean'} at ${pct(speed)}</span>`}` : '',
      beads: beadsAlong(groupsA, counted, kOfA) });
    // THREE_CHECKS in the loop: the result card goes by at once, so the first check to fix rides along as a short line
    const fix3 = reviewA.ev.length ? threeChecks(reviewA, tuneA).find((c) => !c.ok) : null;
    const fixLine = fix3 ? fix3.short || fix3.k : '';   // SHORT_LOOP: 6 words at most
    const watch = CLEAN_TRUE && clean && !allOk ? noteToWatch(res.items, res.extras, (m) => (m == null ? null : nameOf(m).ar)) : null;   // CLEAN_TRUE (js/lesson-plan.js)
    const acts = [];
    const joined = joinedAfter(lineNo);
    const nextJoin = typeof lineNo === 'number' && lineNo > 1 && prog.done(lineNo - 1) && !prog.done('join-' + (lineNo - 1))
      ? 'join-' + (lineNo - 1) : null;
    const endLine = joined ? joined + 1 : lineNo;
    const nl = nextJoin || (lineNo === 'all' ? null : endLine < lineCount() ? endLine + 1 : lineCount() > 1 ? 'all' : null);   // one line: no "whole" that repeats it
    const toNext = () => go(`#/lesson/${nl}/listen`, true);
    const again = (sp, loopRestart = false) => () => {
      timeSpeed = sp; lessonTime.chosen = true; lessonTime.round = loopRestart; renderLesson(); lessonTime.round = false; practice.start('along', { loopRestart });
    };
    if (guideResult(clean, again(slowerThan(speed)))) return;
    if (clean && nextJoin) acts.push({ label: lineLabel(nextJoin) + ' ›', primary: true, fn: toNext });
    else if (clean && speed < 1) acts.push({ label: `Faster: ${pct(fasterThan(speed))} ›`, primary: true, fn: again(fasterThan(speed)) });
    else if (clean && nl) acts.push({ label: `Next: ${lineLabel(nl)} ›`, primary: true, fn: toNext });
    else if (clean && BACK_TO_SONG && song.id === 'hardnotes' && drillReturn) { const r = drillReturn; acts.push({ label: `Back to ${escH(r.song.title)} · Line ${r.line} ›`, primary: true, fn: () => { drillReturn = null; setSong(r.song); setVersion(r.version); setPass(r.pass); go(`#/lesson/${r.line}/slow`); } }); }   // LINE_HARD: back to the line he came from
    else if (clean && BACK_TO_SONG && song.exercise && !song.homeSong && goalSong()) { const g = goalSong(); acts.push({ label: `Now your song · ${escH(g.title)} ›`, primary: true, fn: () => openSongNext(g) }); }
    else if (clean) acts.push({ label: 'Done ✓', primary: true, fn: () => go('#/song', true) });
    // FIX_FIRST: notes not right -> the drill on them is the main action ("Practice it slowly" took him to the whole line)
    else if (FIX_FIRST && s.notes < 80 && fixKsA.length) acts.push({ label: `Fix it: ${fixNamesA} ›`, primary: true, fn: () => drillOn(fixKsA) });
    else if (s.notes < 80) acts.push({ label: 'Practice it slowly ›', primary: true, fn: () => setStep('slow') });
    acts.push({ label: '↻ Again', primary: !acts.length, fn: again(speed) });
    if (!clean && speed > TIME_SPEEDS[0]) acts.push({ label: `Slower: ${pct(slowerThan(speed))}`, fn: again(slowerThan(speed)) });
    if (clean && !nextJoin && speed < 1 && nl) acts.push({ label: `${lineLabel(nl)} ›`, fn: toNext });
    // TUNE_FROM_LESSON in time: a string out of tune stops the loop and tuning is the main action, as in Slowly
    if (tuneA && !currentGuideItem()) { this.missRun = 0; setActions([{ label: `Tune string ${tuneA.string} ›`, primary: true, fn: () => openTunerOn(tuneA.string), id: 'mainBtn' }, { label: '↻ Again', fn: again(speed) }]); return; }
    const fdA = FINGER_CHECK ? fingerDrift(reviewA.ev.filter((e) => e.cents != null && e.n && e.status !== 'wrong').map((e) => ({ n: e.n, midi: e.n.midi + e.cents / 100 }))) : null;   // FINGER_CHECK in time
    setActions([...acts.slice(0, 2), ...(fdA ? [{ label: `Check ${fdA.n.ar} in the tuner ›`, fn: openTunerAny, id: 'fingerBtn' }] : [])]);
    $('#actions .primary').id = 'mainBtn';
    if (fdA && !currentGuideItem() && !(TRAIN_AUTO && loopOn())) { this.missRun = 0; return; }   // TRAIN_AUTO: with Loop on, the hint stays a button and the loop goes on   // FINGER_CHECK: as in Slowly, no auto-loop over the button
    // LOOP_GUIDE: clean -> a step faster at once; clean at full speed -> the next line by itself; two takes in a row
    // not clean -> a step slower (never stuck at a speed that is too fast)
    // SAME_FAULT (2026-12-12, teaching critique F7 / fix 8: line 4 looped 11 times at 40% with "سي♭ is too low" each time):
    // the same first fault (js/analyze.js topFault) on 3 takes in a row of one line stops the loop on a card that waits,
    // with the exercise that fixes it: a finger fault -> the drill on that note and "Yours / right" to hear the difference;
    // late -> slower; early -> faster (he plays at his own tempo). His 12 line-4 takes replayed: the stop comes at take 3.
    if (SAME_FAULT && loopOn() && !clean) {
      const f = topFault(res.items, 'along'), lk = `${song.id}|${version.id}|${pass.id}|${lineNo}`;
      if (this.faultLine !== lk) { this.faultLine = lk; this.faults = []; }
      this.faults.push(f ? f.key : null);
      if (f && faultRun(this.faults, f.key) >= SAME_FAULT_N) { this.faults = []; this.missRun = 0; this.sameFault(f, speed, again, groupsA, kOfA); return; }
    } else if (clean) this.faults = [];
    if (loopOn()) {
      this.missRun = clean ? 0 : (this.missRun || 0) + 1;
      if (clean && speed >= 1 && nl) { this.missRun = 0; repeat.start(() => { if (HANDS_FREE) lessonListen.handsFree = `${song.id}|${version.id}|${pass.id}|#/lesson/${nl}/listen`; toNext(); }, 2, watch ? `${watch} · ${lineLabel(nl)}` : `Full speed ✓ · ${lineLabel(nl)}`, true); }
      else if (BACK_TO_SONG && clean && speed >= 1 && !nl) { this.missRun = 0; }   // done: the last line clean at full speed ends the loop (Done / Now your song)
      // TIME_EXIT (2026-12-11, the usability review: a note the mic never hears kept hands-free In time looping at the slowest
      // speed for 20+ takes): three missed runs in a row at the slowest speed go back to Slowly by themselves (it waits for
      // each note); Stop cancels
      else if (TIME_EXIT && this.missRun >= 3 && speed <= TIME_SPEEDS[0]) {
        this.missRun = 0;
        // LOOP_RESCUE (2026-12-11, usability F1 "Fix": the second time the same line falls back from In time at the slowest
        // speed, the hands-free loop stops on a card that waits: "I can't hear دو here" with Practise it alone / Move on)
        const key = `${song.id}|${version.id}|${pass.id}|${lineNo}`;
        this.exitCount = this.exitKey === key ? (this.exitCount || 0) + 1 : 1; this.exitKey = key;
        if (this.exitCount >= 2) { this.exitCount = 0; this.rescue(reviewA, res, nl, toNext); return; }
        repeat.start(() => { setStep('slow'); practice.start('wait'); }, 2, 'Back to Slowly', true);
      }
      else if (this.missRun >= 2 && speed > TIME_SPEEDS[0]) { this.missRun = 0; loopSay(`Slower: ${pct(slowerThan(speed))}${fixLine ? ' · ' + fixLine.replace(/^Heard (.+) · play (.+)$/, '$1, not $2') : ''}`); again(slowerThan(speed), true)(); }
      else if (followed) { again(speed, true)(); }
      else { if (clean && speed < 1) loopSay(watch ? `${watch.replace(/^Heard (.+) · play (.+)$/, '$1, not $2')} · Faster: ${pct(fasterThan(speed))}` : roundLine(!CLEAN_TRUE || allOk, okN, counted.length, pct(fasterThan(speed)))); else if (fixLine) loopSay(fixLine); again(clean ? fasterThan(speed) : speed, true)(); }
    } else if (!clean && FIX_FIRST && s.notes < 80 && fixKsA.length) repeat.start(() => drillOn(fixKsA), 2, `Fix it: ${fixNamesA}`);   // L2: the countdown on Fix it
    else if (!clean) repeat.start(again(speed), 2);
  },
};

// Slowly waits for every note, so the player sets his own speed. His rhythm is still judged: each gap
// between two notes is compared with the song's gap after scaling the song to his overall speed
// (the median ratio). A gap from 0.6× to 1.6× of the scaled one counts as right (owner, 2026-11-23:
// "it should wait for me to play, then judge my timing").
function rhythmAtOwnSpeed(okTimes) {
  const pairs = [];
  for (let j = 1; j < (okTimes || []).length; j++) {
    const a = okTimes[j - 1], b = okTimes[j];
    if (b.k !== a.k + 1) continue;                     // a skipped note in between
    const want = b.n.t - a.n.t, got = b.t - a.t;
    if (want > 0.12 && got > 0.05) pairs.push({ a: a.n, b: b.n, r: got / want });
  }
  if (pairs.length < 3) return null;
  const rs = pairs.map((p) => p.r).sort((x, y) => x - y), tempo = rs[rs.length >> 1];
  let ok = 0, worst = null;
  for (const p of pairs) {
    const r = p.r / tempo; if (r > 0.6 && r < 1.6) ok++;
    if (!worst || Math.abs(Math.log(r)) > Math.abs(Math.log(worst.r))) worst = { ...p, r };
  }
  const tip = !worst || (worst.r > 0.6 && worst.r < 1.6) ? 'Your rhythm follows the song. Now try it in time.'
    : worst.r >= 1.6 ? `${worst.a.ar} to ${worst.b.ar} was slow. Practice that change.`
      : `Hold ${worst.a.ar} longer before ${worst.b.ar}.`;
  return { score: Math.round(100 * ok / pairs.length), speed: Math.max(1, Math.round(100 / tempo)), tip };
}

// ---- Check my take + Replay my take (owner, 2026-11-27: "use the mirror to see if your takes were correct", and
// "an actually impressive feature"). After a Slowly take, every note asked for is set against the pitch the lesson
// heard for it: in tune (within 25 cents), a bit off (25-75 cents: the lenient window let it pass) with which way to
// slide, or wrong. The Mirror idea (each note of the take against the version), on the app's own measurements.
function centsOff(midi, n, octave) { let d = midi - n.midi; if (octave) d -= 12 * Math.round(d / 12); return Math.round(d * 100); }
function slideTip(n, c) {
  if (n.tooLow) return c < 0 ? `A little low (${c} cents)` : `A little high (+${c} cents)`;   // LOW_SAID (js/notes.js): no string to tune for it
  if (!n.finger) return `String ${n.string} is ${c < 0 ? 'low' : 'high'}: tune it`;
  return c < 0 ? `A little low (${c} cents): slide toward the body` : `A little high (+${c} cents): slide toward the pegs`;
}
// FIX_FIRST: the drill on the notes to fix (indices into the line's groups), one each side, at most 6, in Slowly until two
// clean runs in a row ("Practice these notes"); from In time it switches to Slowly first (setStep clears focus)
function drillOn(ks) {
  repeat.cancel();
  const nG = groupsOf(sectionNotes().filter((x) => !x.grace)).length;
  const around = [...new Set(ks.flatMap((k) => [k - 1, k, k + 1]))].filter((k) => k >= 0 && k < nG).sort((a, b) => a - b).slice(0, 6);
  if (step !== 'slow') setStep('slow');
  focus = { ks: around, clean: 0 }; lessonSlow(); practice.start('wait');
}
function buildReview(pr) {
  const t0 = pr.audioT0 || 0, ev = [];
  for (const o of pr.okTimes || []) {
    if (o.midi == null) continue;
    const c = centsOff(o.midi, o.n, o.octave), st = Math.abs(c) <= 25 ? 'ok' : 'off';
    ev.push({ t: o.t - t0, k: o.k, n: o.n, midi: o.midi, cents: c, status: st, grade: gradeOf(c), tip: st === 'ok' ? 'In tune ✓' : slideTip(o.n, c) });
  }
  for (const m of pr.waitMistakes || []) {
    if (m.t == null) continue;
    const n = pr.list[m.k]; if (!n) continue;
    ev.push({ t: m.t - t0, k: m.k, n, midi: m.midi, cents: null, status: 'wrong', semis: m.semitones, tip: `Heard ${m.heard}: play ${n.ar}` });
  }
  ev.sort((a, b) => a.t - b.t);
  const count = (s) => ev.filter((e) => e.status === s).length;
  // DOZAN.ASK: "Your oud sounds at A = 425" stands above this card: then no advice for one string or finger beside it
  const said = tuneWatch.asks(), whole = said ? (said.cents < 0 ? 'low' : 'high') : '';
  if (whole) for (const e of ev) if (e.status === 'off') e.tip = `The whole oud sounds ${whole}, not one string`;
  return { ev, ok: count('ok'), off: count('off'), wrong: count('wrong'), whole };
}
// the same check for In time, from analyzeTake's items: pitch as in Slowly, plus "a bit late/early" past 0.12 s
function buildReviewAlong(res, pr) {
  const t0 = pr.audioT0 || 0, groups = groupsOf(sectionNotes().filter((n) => !n.grace)), ev = [];
  const kOf = (ref) => groups.findIndex((g) => g.notes.some((x) => x.i === ref.i));
  for (const it of res.items) {
    if (it.ref.grace || !it.played) continue;
    const n = it.ref, k = kOf(n);
    if (it.status === 'wrong') { ev.push({ t: it.played.t - t0, k, n, midi: it.played.midi, cents: null, status: 'wrong', semis: it.semis, tip: `Heard ${nameOf(it.played.midi).ar}: play ${n.ar}` }); continue; }
    const c = it.cents, st = c == null || Math.abs(c) <= 25 ? 'ok' : 'off';
    let tip = st === 'ok' ? 'In tune ✓' : slideTip(n, c);
    if (it.dt != null && Math.abs(it.dt) > 0.12) tip += it.dt > 0 ? ' · a bit late' : ' · a bit early';
    ev.push({ t: it.played.t - t0, k, n, midi: it.played.midi, cents: c, status: st, grade: it.grade || 'right', tip, dt: it.dt });
  }
  ev.sort((a, b) => a.t - b.t);
  const count = (s) => ev.filter((e) => e.status === s).length;
  const unplayed = res.items.filter((it) => !it.ref.grace && !it.played);
  return { ev, ok: count('ok'), off: count('off'), wrong: count('wrong'), skipped: unplayed.length, unheard: [...new Set(unplayed.map((it) => it.ref.ar))], timed: true };
}
// THREE_CHECKS (2026-12-11, Abu Rami's way of finding what sounds wrong, in his order): 1 the spacing of the fingers
// (المسافات: fingers too close give low notes, stretched too far give high ones; an open string off means tuning), 2 the
// timing (الزمن, In time only), 3 the phrase (الجملة: notes added, wrong or skipped; his fix is to know the tune by heart
// before playing, so sing it with Hear it first). One row each: a tick, or what to change.
function threeChecks(review, tune = null) {
  // ONE_STORY: a note already counted wrong (Phrase) is not counted again here when its later pick was found off
  const wrongKs = HONEST_CARD ? new Set(review.ev.filter((e) => e.status === 'wrong').map((e) => e.k)) : new Set();
  const off = review.ev.filter((e) => e.status === 'off' && e.cents != null && !wrongKs.has(e.k)), fing = off.filter((e) => e.n.finger), open = off.filter((e) => !e.n.finger && !e.n.tooLow);
  const low = fing.filter((e) => e.cents < 0), high = fing.filter((e) => e.cents > 0);
  const worst = (a) => a.slice().sort((x, y) => Math.abs(y.cents) - Math.abs(x.cents))[0];
  let sp;
  // TUNE_FROM_LESSON + Abu Rami's order (rule out the tuning first): with a string off, spacing is not judged on the fingers
  // SHORT_LOOP (2026-12-11): each check also has a short line (6 words at most) for the hands-free loop
  if (review.whole && off.length) sp = { ok: false, text: `The whole oud sounds ${review.whole}, not one string`, short: `The whole oud is ${review.whole}` };
  else if (tune) sp = { ok: false, text: `Tune string ${tune.string} first: it’s ${tune.cents < 0 ? 'low' : 'high'}`, short: `Tune string ${tune.string}` };
  else if (!fing.length && !open.length) sp = { ok: true, text: 'Fingers in the right places' };
  else if (open.length && open.length >= fing.length) sp = { ok: false, text: `Open string ${worst(open).n.string} sounds ${worst(open).cents < 0 ? 'low' : 'high'}: tune it`, short: `Tune string ${worst(open).n.string}` };
  else if (low.length >= high.length) sp = { ok: false, text: `${low.length} low, like <bdi class="ar">${worst(low).n.ar}</bdi>: fingers a little toward the body`, short: `${worst(low).n.ar} low · finger to body` };
  else sp = { ok: false, text: `${high.length} high, like <bdi class="ar">${worst(high).n.ar}</bdi>: fingers a little toward the pegs`, short: `${worst(high).n.ar} high · finger to pegs` };
  let tm = null;
  if (review.timed) {
    const d = review.ev.filter((e) => e.dt != null), late = d.filter((e) => e.dt > 0.12).length, early = d.filter((e) => e.dt < -0.12).length;
    tm = !late && !early ? { ok: true, text: 'On the beat' }
      : { ok: false, text: late >= early ? `${late} late: count along and start each note on the beat` : `${early} early: wait for the beat, don't rush`, short: late >= early ? 'Start on the beat' : "Don't rush the beat" };
  }
  // ONE_STORY (2026-12-12, teaching critique F5: "2 notes to fix" over "Phrase: 3 wrong"): a note counts once however
  // often it was missed (the replay keeps every miss); a wrong note within a half step and a half is a finger place
  // (Abu Rami's spacing), so its advice is the finger, not "sing it"
  const wrongAll = review.ev.filter((e) => e.status === 'wrong'), sk = review.skipped || 0;
  const wrong = HONEST_CARD ? wrongAll.filter((e, i) => wrongAll.findIndex((x) => x.k === e.k) === i) : wrongAll;
  const nearOnly = HONEST_CARD && wrong.length && wrong.every((e) => e.semis != null && Math.abs(e.semis) < 1.6 && e.n.finger);
  // NOT_HEARD (2026-12-11, the usability critique F1: In time said "2 skipped" for notes he played that the mic missed): in
  // In time a note with nothing heard is "not heard" and named; "skipped" stays for Slowly, where he tapped Skip
  // RTL_NAMES (2026-12-12, overall critique item 10: "(دو, صول)" broke across lines at 320 with the comma on the wrong side):
  // the names are one right-to-left group that never breaks, put first ("دو · صول not heard"); more than two: the count
  const shown = (review.unheard || []).slice(0, 2), names = shown.length ? `<bdi dir="rtl" class="ar nw">${shown.join(' · ')}</bdi>` : '';
  const unheard = review.timed && sk ? (!names ? `${sk} not heard` : sk <= shown.length ? `${names} not heard` : `${sk} not heard (${names} …)`) : '';
  const ph = !wrong.length && !sk ? { ok: true, text: 'Every note, in order' }
    : { ok: false, text: [wrong.length ? `${wrong.length} wrong` : '', unheard || (sk ? `${sk} skipped` : '')].filter(Boolean).join(', ') + (nearOnly && !sk ? `: a half step off, move finger ${wrong[0].n.finger} ${wrong[0].semis < 0 ? 'toward the body' : 'toward the pegs'}` : wrong.length || !review.timed ? ': hear it, sing it, then play it' : sk > 1 ? ': pluck them clearly' : ': pluck it clearly'),   // L5 (critique 2026-12-12)
      short: ROUND_SAYS && wrong.length ? heardPlay(wrong[0].midi == null ? null : nameOf(wrong[0].midi).ar, wrong[0].n.ar) : ROUND_SAYS && review.unheard && review.unheard[0] ? `${review.unheard[0]} not heard` : `Watch ${wrong.length ? wrong[0].n.ar : (review.unheard && review.unheard[0]) || 'every note'}` };
  return [{ k: 'Spacing', ar: 'المسافات', ...sp }, tm && { k: 'Timing', ar: 'الزمن', ...tm }, { k: 'Phrase', ar: 'الجملة', ...ph }].filter(Boolean);
}
function openReplay(review, blob) {
  repeat.cancel(); releaseCarriedMic();   // a Replay during the "Now in time" countdown (review 2026-12-11: the mic stayed open)
  const sheet = $('#replaySheet'), ev = review.ev; if (!ev.length) return;
  let i = 0, au = null;
  const row = $('#rpRow'); row.innerHTML = '';
  ev.forEach((e, k) => { const c = el('button', 'rp-chip ' + e.status, `<span class="ar">${e.n.ar}</span>${sfHTML(e.n)}`); c.type = 'button'; c.addEventListener('click', () => { pause(); show(k); }); row.append(c); });
  function show(k) {
    i = k; const e = ev[k];
    $('#rpNote').textContent = e.n.ar; $('#rpWhere').innerHTML = whereHTML(e.n);
    $('#rpNeck').innerHTML = neckSVG(e.n, othersOnString(e.n), e.status === 'wrong' ? null : { midi: e.n.midi + (e.cents || 0) / 100, status: e.status });
    const tip = $('#rpTip'); tip.textContent = e.tip; tip.className = 'rp-tip ' + e.status;
    $$('#rpRow .rp-chip').forEach((c, j) => c.classList.toggle('now', j === k));
    const cur = row.children[k]; if (cur) cur.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  function pause() { if (au) au.pause(); $('#rpPlay').textContent = '▶ Hear my take'; }
  $('#rpPlay').onclick = () => {
    if (!blob) return;
    if (au && !au.paused) { pause(); return; }
    au = au || new Audio(URL.createObjectURL(blob));
    au.ontimeupdate = () => { let k = 0; while (k + 1 < ev.length && ev[k + 1].t <= au.currentTime + 0.05) k++; if (k !== i) show(k); };
    au.onended = pause;
    if (au.ended || au.currentTime === 0) au.currentTime = Math.max(0, ev[i].t - 0.4);
    au.play(); $('#rpPlay').textContent = '■ Pause';
  };
  $('#rpPlay').hidden = !blob;
  $('#rpPrev').onclick = () => { pause(); show(Math.max(0, i - 1)); };
  $('#rpNext').onclick = () => { pause(); show(Math.min(ev.length - 1, i + 1)); };
  sheet.hidden = false; show(0);
  const obs = new MutationObserver(() => { if (sheet.hidden) { pause(); obs.disconnect(); } }); obs.observe(sheet, { attributes: true, attributeFilter: ['hidden'] });
}
// BEAD_COUNT (2026-12-12, overall critique item 3: "5 of 7 right" over 8 chips, 6 green): a chip is coloured only by the
// picks the count counts; a group of repeat picks alone (no counted pick) joins the chip before it of the same note as ×n,
// or else shows dim ('rep'), so the green chips are the notes right and green + amber + red is the count's "of"
// RC12 (recheck 13-6): a dim 'rep' chip had no verdict and no reason ("5 of 7 right" over 8 chips): it is left out of the strip
function beadsAlong(groups, counted, kOf) {
  const out = [];
  groups.forEach((g, k) => {
    const its = counted.filter((it) => kOf(it.ref) === k), prev = out[out.length - 1];
    if (!its.length && prev && prev.key === g.key && prev.st !== 'rep') { prev.n = (prev.n || 1) + (g.count || 1); return; }
    // V3 (review 2026-12-13): a note the mic did not hear is not a wrong note: 'miss' (dashed, muted), never the red of 'bad'
    out.push({ key: g.key, ar: g.ar, sf: sfHTML(g), n: its.length ? g.count || 1 : 0, st: !its.length ? 'rep' : its.some((it) => it.status === 'wrong') ? 'bad' : its.some((it) => it.status !== 'ok') ? 'miss' : its.some((it) => HONEST_CARD && it.grade && it.grade !== 'right') ? 'close' : 'ok' });
  });
  return out.filter((b) => b.st !== 'rep').map((b) => ({ ar: (b.n > 1 ? `${b.ar}<small class="bx">×${b.n}</small>` : b.ar) + b.sf, st: b.st }));
}
// RESULT_SHEET (2026-12-12, lesson-design.md L4; lessonui): the result is a sheet over the dimmed lesson (nothing under it
// moves): the ring and one sentence, the line as beads (wrong boxed red, close amber), the fix, the checks; "Replay my take"
// and the take's files are under ⋯ More; the main action is the foot's main button (FIX_FIRST: the drill on a weak take)
function showResult({ stars, head, sub, tip, take, review, tune = null, count = null, mood = null, next = '', drill = true, rule = '', beads = null }) {
  if (stars === 3 && step === 'slow' && !song.exercise && /^\d+$/.test(String(lineNo))) memRecord();   // TOMORROW_MEMORY
  if (stars === 3 && (step === 'slow' || step === 'time') && !song.exercise && /^\d+$/.test(String(lineNo))) {   // DAY_LINE
    const how = step === 'time' ? 'time' : earOn() ? 'ear' : $('#lesson').classList.contains('memory') ? 'memory' : 'clean';
    dayLog((d) => { const k = `${song.id}#${lineNo}`; const rank = { clean: 1, time: 2, memory: 3, ear: 4 }; if (!d.lines[k] || rank[how] > rank[d.lines[k]]) d.lines[k] = how; });
  }
  if (stars === 3 && memOn()) {   // REMEMBER_IT: a clean take of the line: a quarter more of its notes from memory next time
    const n = $$('#strip .chip').length, k = memKey(), was = store.get(k, 0);
    if (n && was < n) { const now = Math.min(n, was + Math.max(1, Math.ceil(n / 4))); store.set(k, now); memPeek = null;
      setTimeout(() => { const b = $('#result'); if (b && !b.hidden) b.append(el('p', 'r-mem', now >= n ? 'Next time: the whole line from memory.' : `Next time: ${now} of ${n} notes from memory.`)); }, 0); }
  }
  if (song?.id === 'maqamat' && stars === 3) {   // MAQAM_QUIZ: a clean scale take counts its day for the learned rule
    const c = store.get('maqamClean', {}), d = dayKey(), m = version.id; c[m] = [...new Set([...(c[m] || []), d])].slice(-10); store.set('maqamClean', c);
  }
  $('#lesson').classList.add('showing-result');
  const box = $('#result'); box.hidden = false; box.className = 'result';
  const tst = $('#toast'); if (tst && !tst.hidden && curScreen === 'lesson') tst.hidden = true;   // SHORT_LOOP: a loop message never sits on a result
  // ONE_STORY (2026-12-11, the usability and UI critiques: a full green "8/8" ring beside "Some notes to fix · Notes 71%",
  // "0/8" beside "No mistakes!"): the ring counts what the headline counts (count = { right, of, unit, warn }: notes or
  // picks right of those asked); "Clean take" only when nothing was missed, wrong or out of tune; the Spacing / Timing /
  // Phrase checks that passed share one line, the one to fix keeps its row; a tip about next time sits under "Next time".
  const ringN = count === false ? null : count || (review && review.ev.length ? { right: review.ok, of: review.ev.length, unit: 'notes' } : null);
  const all = !!ringN && ringN.right >= ringN.of && !ringN.warn;
  const clean = stars === 3 && (!ringN || all);
  if (!mood) mood = clean ? 'Clean take' : ringN && ringN.right >= ringN.of ? 'Almost there' : stars === 2 ? 'Almost there' : stars === 1 ? 'Good start' : review ? 'Not yet' : '';   // U8: not the name of Today's section
  const checks = review && review.ev.length ? threeChecks(review, tune) : [];
  const okChecks = checks.filter((c) => c.ok), fixChecks = checks.filter((c) => !c.ok);
  const fix = (sub ? `<div class="r-sub">${sub}</div>` : '') + (tip ? `<p class="r-tip">${arSpan(tip)}</p>` : '') +
    (checks.length ? '<div class="r-3">' + fixChecks.map((c) =>
      `<div class="r3 fix"><span class="r3k">${c.k} <bdi class="ar">${c.ar}</bdi></span><span class="r3v">${c.text}</span></div>`).join('') +
      (okChecks.length && !fixChecks.length ? `<p class="r3ok">${okChecks.map((c) => `<span>✓ ${c.k} <bdi class="ar">${c.ar}</bdi></span>`).join('')}</p>` : '') + '</div>' : '') +
    (next ? `<p class="r-later"><b>Next time</b> ${arSpan(next)}</p>` : '') +
    (rule ? `<p class="r-rule">${rule}</p>` : '');   // PASS_HOLDS: the pass rule is visible on the card
  const ringLabel = ringN ? `${ringN.right} of ${ringN.of} ${ringN.unit || 'notes'} right` : '';
  box.innerHTML = (clean && !ringN ? '<div class="r-ring" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>' : '') +
    // RESULT_V2 (the owner's pick): a score ring of the notes right, the kind word, the result
    `<div class="r-top">${count === false ? '' : ringN ? `<span class="ring r-ring2${all ? ' full' : ''}${ringN.warn ? ' warn' : ''}" role="img" aria-label="${ringLabel}">${ringSVG(ringN.right, ringN.of, 132, 8)}</span>` : `<div class="r-stars">${stars ? starStr(stars) : ''}</div>`}<div class="r-words">${mood ? `<div class="r-mood">${mood}</div>` : ''}<div class="r-head">${head}</div></div></div>` +
    (beads && beads.length > 1 ? `<div class="r-beads" aria-hidden="true">${beads.map((b) => `<span class="${b.st}">${b.ar}${b.st === 'bad' ? '<i class="bx-x">✕</i>' : b.st === 'ok' ? '<i class="bx-ok">✓</i>' : b.st === 'close' ? '<i class="bx-ok">≈</i>' : ''}</span>`).join('')}</div>` : '') +   // V3: ✕ on a wrong note; RC4: ✓ on a right one, ≈ on a close one
    (fix ? `<div class="r-fix">${fix}</div>` : '') +
    '<div class="r-acts"></div>' +
    '<details class="r-more"><summary>⋯ More</summary><div class="r-links">' + (review && review.ev.length ? '<button class="link r-replay" type="button">See my take on the neck</button>' : '') + '</div></details>';
  // RING_COUNT (motion.md fix 9, with the motion builder's ring fill and one-time brass bloom on a clean take): the card says
  // "clean" so the bloom shows; the ring's number counts up with the fill (600 ms, eased); Reduce Motion: the number at once
  box.classList.toggle('clean', clean);
  const rn = box.querySelector('.r-ring2 > b');
  if (rn && ringN && ringN.right > 0 && !reduceMotion) {
    const t0 = performance.now(), to = ringN.right, tail = rn.innerHTML.replace(/^\d+/, '');
    const tick = (now) => { const k = Math.min(1, (now - t0) / 600), e = 1 - (1 - k) ** 3; rn.innerHTML = `${Math.round(to * e)}${tail}`; if (k < 1 && rn.isConnected) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }
  // RESULT_SAY: VoiceOver hears one line (the live region is outside the card, so the whole card is not read again)
  const sayBox = $('#resultSay'); if (sayBox) { sayBox.textContent = ''; const plain = (x) => String(x || '').replace(/<[^>]+>/g, '').trim();
    setTimeout(() => { sayBox.textContent = [ringLabel, plain(mood), plain(head), plain(sub)].map((x) => x.replace(/[.!\s]+$/, '')).filter(Boolean).join('. ') + '.'; }, 60); }   // A8: no doubled stop after an exclamation
  const rb = box.querySelector('.r-replay'); if (rb) rb.addEventListener('click', () => openReplay(review, take.audio));
  // "Practice these notes" (Rocksmith-style loop of the hard bit): the notes that were off or wrong, one each side
  const bad = review ? [...new Set(review.ev.filter((e) => e.status !== 'ok').map((e) => e.k))] : [];
  if (bad.length && drill) {   // FIX_FIRST: when "Fix it" is the main button, this second copy of it is not shown
    const ks = [...new Set(bad.flatMap((k) => [k - 1, k, k + 1]))].filter((k) => k >= 0).sort((a, b) => a - b).slice(0, 6);
    const pb = el('button', 'btn second r-replay', `↻ Practice ${ks.length} note${ks.length === 1 ? '' : 's'}`); pb.type = 'button';
    pb.addEventListener('click', () => { repeat.cancel(); focus = { ks, clean: 0 }; lessonSlow(); practice.start('wait'); });
    box.querySelector('.r-acts').append(pb);
  }
  if (take && take.id) takeLinks(take, box.querySelector('.r-links')); else if (!rb) box.querySelector('.r-more').remove();
  if (review && take && take.id) coach.hard.record(review);   // Your hard notes learns from every real take
  window.scrollTo(0, 0);
}
// TAKE_AUDIO (review 2026-12-13 F1: "Hear my take" played on after Back, after closing My takes, and into the mic during the
// next take): one take plays at a time, from one place, and it stops on every screen change (stopEverything), when a take
// starts (practice.start) and when the sheet it was played from closes. A function, so stopEverything can call it at any time.
function stopTakeAudio() {
  const t = stopTakeAudio.cur; stopTakeAudio.cur = null; if (!t) return;
  try { t.au.pause(); } catch (_) {}
  t.btn.textContent = '▶ Hear my take';
}
for (const id of ['takesSheet', 'replaySheet']) {
  const sh = document.getElementById(id);
  if (sh) new MutationObserver(() => { const t = stopTakeAudio.cur; if (sh.hidden && t && sh.contains(t.btn)) stopTakeAudio(); }).observe(sh, { attributes: true, attributeFilter: ['hidden'] });
}
function takeLinks(take, box) {
  if (take.audio) {
    const play = el('button', 'link', '▶ Hear my take'); play.type = 'button';
    let au = null;
    play.addEventListener('click', () => {
      if (au && !au.paused) { stopTakeAudio(); return; }
      stopTakeAudio();
      au = au || new Audio(URL.createObjectURL(take.audio));
      au.onended = () => { if (stopTakeAudio.cur && stopTakeAudio.cur.au === au) stopTakeAudio(); };
      stopTakeAudio.cur = { au, btn: play };
      au.currentTime = 0; au.play(); play.textContent = '■ Stop';
    });
    box.append(play);
  }
  const send = el('button', 'link', '↗ Share this take'); send.type = 'button';   // TAKES_FOR_CUSTOMER: was "Send to Claude"
  send.addEventListener('click', async () => {
    const r = await shareTake(take);
    if (r === 'shared') toast('Sent ✓');
    else if (r === 'downloaded') toast('Saved to your files ✓');
  });
  box.append(send);
}

function buildTake({ mode, speed, score, res, audio, extra = {} }) {
  const t0 = practice.audioT0 || 0;
  return {
    id: String(Date.now()), at: Date.now(), app: 'oud-coach',
    song: `${song.title} (${song.titleEn}) — ${song.part}`, songId: song.id, version: version.name, versionId: version.id,
    passId: pass.id, passTitle: pass.title,
    part: String(lineNo), partLabel: lineLabel(), mode, speed,
    judgeTiming: mode === 'along', mainOnly, score, durationSec: Math.round((Date.now() - practice.startedAt) / 100) / 10,
    tips: res ? res.tips.slice(0, 6).map((t) => t.text) : [],
    items: res ? res.items.map((it) => ({
      line: it.ref.line, ar: it.ref.ar, name: it.ref.name, where: where(it.ref), grace: it.ref.grace,
      status: it.status, cents: it.cents, dt: it.dt != null ? +it.dt.toFixed(3) : null,
      heard: !it.played ? null : (it.status === 'ok' ? it.ref.ar : nameOf(it.played.midi).ar),
    })) : [],
    heard: practice.played.map((p) => ({ t: +(p.t - t0).toFixed(3), midi: +p.midi.toFixed(2), note: nameOf(p.midi).ar, slid: !!p.legato })),
    device: navigator.userAgent, audio: audio || null, ...extra,
  };
}

// ------------------------------------------------------------------ settings sheet
function tagOf(v) {
  if (v.id === BEST[song.id]) return '<span class="tag best">best</span>';
  if (v.id === 'original') return '<span class="tag real">real song</span>';
  return v.paced ? '<span class="tag notes">even pace</span>' : '<span class="tag measured">real timing</span>';
}
// ONE_SETTINGS (2026-12-12, menus critique F2; menus builder): this sheet is "Song options": only what belongs to the open
// song (its version and its real recording). Main notes only, Repeat until right and How to read the notes live on the one
// Settings page (they were here as well, with other words and other switches). The hidden #mainOnly stays only because the
// lesson's "All notes" button still sets it.
// U4 + V5 (fix round 2026-12-13: two sheets were both "Song options", one with six version chips, the other with cards and
// a fold): ONE version list, drawn here for both the song page's ⋯ sheet and the lesson's sheet: Main (its best), the real
// Recording, Simple, then "More versions"; a card each, the chosen one with the pearl ring, the tags muted.
function versionRows(list, after) {
  list.innerHTML = '';
  const mediaVer = primaryMediaVer(song);
  const realRowActive = !!(mediaVer && realMode && version.media);
  const row = (v) => {
    const on = v === version && !realRowActive;
    const b = el('button', 'ver-row' + (on ? ' on' : ''), `<b>${escH(v.name)}</b>${tagOf(v)}<small>${v.about || ''}</small>`);
    b.type = 'button'; b.setAttribute('aria-pressed', String(on));
    b.addEventListener('click', () => {
      realMode = false; useRealInListen = false;
      store.set('realMode', false); store.set('useReal', false);
      setVersion(v); real.forget(); after(); toast(`Version: ${v.name}`);
    });
    return b;
  };
  const choices = selectableVersions(song);
  // SONG_OPTIONS_TWO (2026-12-12, overall critique item 9: six versions of حب إيه, Main and Player 4 side by side): a song
  // shows Main (its best, or its first) and Simple; the others fold under "More versions" (an exercise or his own upload
  // keeps every version in view: there each one is a scale or a take of his)
  const first = (v) => v.id === BEST[song.id] || v === choices[0] || v.id === 'simple';
  const isMore = (v) => !!v.more || (!song.exercise && !song.mine && !first(v));
  choices.filter((v) => !isMore(v)).forEach((v) => {
    list.append(row(v));
    if (mediaVer && v.id === BEST[song.id]) {
      const rb = el('button', 'ver-row real-ver' + (realRowActive ? ' on' : ''), '<b>Recording</b><span class="tag real">real recording + notes</span><small>Play along with the real player; the notes and finger places show on top.</small>');
      rb.type = 'button'; rb.setAttribute('aria-pressed', String(realRowActive));
      rb.addEventListener('click', async () => {
        if (!version.media) setVersion(mediaVer);
        realMode = true; useRealInListen = true;
        store.set('realMode', true); store.set('useReal', true);
        real.forget(); after();
        if (await hasSavedMedia(song, version)) toast('Version: Recording');
        else { pendingWatch = false; toast(`Choose ${version.media.file} from your files or photos.`, 4500); $('#realFile').click(); }
      });
      list.append(rb);
    }
  });
  const more = choices.filter(isMore);
  if (more.length) {
    const d = el('details', 'more-vers'); d.open = more.includes(version);
    d.append(el('summary', '', `More versions (${more.length})`));
    more.forEach((v) => d.append(row(v))); list.append(d);
  }
}
function openSettings() {
  versionRows($('#versionList'), () => route());
  // U4: the lesson's sheet is "Version and recording" (an exercise has no recording: "Exercise options")
  const t = song.exercise ? 'Exercise options' : 'Version and recording';
  $('#settingsTitle').textContent = t; $('#settings .sheet-box').setAttribute('aria-label', t);
  $('#settingsRecLabel').hidden = $('#recBox').hidden = !!song.exercise;
  renderRecBox();
  $('#settings').hidden = false;
}
async function renderRecBox() {
  const box = $('#recBox'); box.innerHTML = '';
  if (!version.media) { box.append(el('p', 'muted small', `${version.name} ${version.paced ? 'has no recording. Choose a version marked “real timing”.' : 'keeps the real rhythm but has no recording of its own. Choose the version it was made from to hear the player.'}`)); return; }
  const rec = (await mediaStore.get(`${song.id}:${version.id}`)) || (await mediaStore.get(`file:${version.media.file}`));
  if (rec && rec.blob) {
    box.append(el('p', 'small', `✓ Loaded on this phone. Listen shows the real player with live notes for ${version.name}.`));
    const rm = el('button', 'btn ghost', 'Remove'); rm.type = 'button';
    rm.addEventListener('click', async () => { await mediaStore.remove(`${song.id}:${version.id}`); await mediaStore.remove(`file:${version.media.file}`); real.forget(); renderRecBox(); renderWatchEntry(); });
    box.append(rm);
  } else if (builtInMedia(version)) {
    box.append(el('p', 'small', `✓ Built in: the real player's recording the notes were measured from. Listen shows it with live notes.`));
    const ld = el('button', 'btn ghost', 'Use my own copy instead'); ld.type = 'button';
    ld.addEventListener('click', () => { pendingWatch = false; $('#realFile').click(); });
    box.append(ld);
  } else {
    box.append(el('p', 'muted small', `Watch the real player with live notes on top. Load <b>${version.media.file}</b> from your files once.`));
    const ld = el('button', 'btn', '📂 Load the recording'); ld.type = 'button';
    ld.addEventListener('click', () => { pendingWatch = false; $('#realFile').click(); });
    box.append(ld);
  }
}
const openSongOptions = openSettings;   // ONE_SETTINGS: the name it has now (data-tool="song-options" or [data-gear])
$('#realFile').addEventListener('change', async (e) => {
  const f = e.target.files && e.target.files[0]; e.target.value = '';
  if (!f) { pendingWatch = false; return; }
  const d = await durationOf(f);
  let targetSong = song, v = matchVersion(song, f, d);
  if (!v) {
    for (const s of SONGS) {
      if (s.exercise) continue;
      const mv = matchVersion(s, f, d);
      if (mv) { targetSong = s; v = mv; break; }
    }
  }
  if (!v) {
    pendingWatch = false;
    go('#/upload');
    upload.start(f);
    return;
  }
  const ok = await mediaStore.put(`${targetSong.id}:${v.id}`, f, f.name);
  if (v.media && v.media.file) await mediaStore.put(`file:${v.media.file}`, f, f.name);
  if (!ok) { pendingWatch = false; toast('Could not save the file on this phone (storage full or private mode).'); return; }
  if (targetSong !== song) setSong(targetSong);
  if (v !== version) setVersion(v);
  useRealInListen = true; realMode = true;
  store.set('useReal', true); store.set('realMode', true);
  real.forget();
  toast(`Saved for ${v.name} ✓ Live notes ready.`);
  if (pendingWatch) { pendingWatch = false; go('#/lesson/all/listen'); }
  else { route(); }
});

// ------------------------------------------------------------------ takes sheet
function bumpWeak(key) { const w = store.get('weak', {}); w[key] = (w[key] || 0) + 1; store.set('weak', w); }
// TAKE_SAVE (2026-12-11, the critiques: a take that could not be saved said nothing; takes grew without end): every take
// is saved through the code worker's saveTake (js/keep-data.js: a failed save shows a message; it keeps the newest 200
// takes plus each line's best). ONE cap, theirs. (Merged 2026-12-11: keep-data.js is imported at the top.)
async function keepTake(take) { return saveTake(take, toast); }
// TAKES_FOR_CUSTOMER (2026-12-11, the usability critique F4, F5): the gold action is "Practise these notes"; sharing files
// is folded under "Share takes as a file"; a take is deleted with a 44 px button and can be brought back for 5 s (Undo)
let takeUndo = null;
function commitTakeDelete() { if (!takeUndo) return; const u = takeUndo; takeUndo = null; clearTimeout(u.timer); $('#takesUndo').hidden = true; takes.remove(u.id); }
async function openTakes() {
  commitTakeDelete();
  $('#takesSheet').hidden = false;
  const w = store.get('weak', {});
  const box = $('#weak'); box.innerHTML = '';
  const top = Object.entries(w).filter(([k]) => NOTES[k]).sort((a, b) => b[1] - a[1]).slice(0, 5);
  if (!top.length) box.append(el('span', 'muted', 'Nothing yet. Practice a line and this fills in.'));
  top.forEach(([k, n]) => box.append(el('span', 'weak-chip', `<span class="ar">${NOTES[k].ar}</span>${sfHTML(NOTES[k])}<small>${sfOn() ? '' : where(NOTES[k]) + ' · '}${n}× not right</small>`)));
  const pr = $('#takesPractise'); pr.hidden = !top.length || !coach.hard.build();
  pr.onclick = () => { $('#takesSheet').hidden = true; drillReturn = null; coach.hard.open(); };
  const ul = $('#history'); ul.innerHTML = '';
  const list = await takes.list();
  $('#sendAll').hidden = $('#sendEvery').hidden = !list.length;
  $('#takesTeam').hidden = !list.length && !SONGS.some((x) => x.mine);
  $('#clearHist').hidden = !list.length;
  const unread = takes.unread && safeOn('TAKES_UNREAD');
  if (unread) ul.append(el('li', 'muted', 'Your takes could not be read just now. Close the app, open it again, and look here once more.'));
  else if (!list.length && top.length) ul.append(el('li', 'muted', 'No takes yet.'));
  // V15 (fix round): nothing at all yet: one muted line and one way on (two loose lines in two sizes, no action, before)
  const empty = !list.length && !top.length && !unread;
  $('#takesEmpty').hidden = !empty;
  for (const id of ['weakLabel', 'weak', 'historyLabel', 'history']) $('#' + id).hidden = empty;
  $('#takesStart').onclick = () => {
    $('#takesSheet').hidden = true;
    const s = SONGS.find((x) => x.id === store.get('homeSong') && !x.exercise) || SONGS.find((x) => x.id === store.get('lastSong') && !x.exercise) || SONGS.find((x) => !x.exercise);
    if (s !== song) setSong(s);
    const n = songLines(s).next; go(`#/lesson/${n === 'all' ? 1 : n}/slow`);
  };
  // TAKES_DAYS (2026-12-11, TODO "My takes is plain: no grouping by day, no best score"): a header per day (Today,
  // Yesterday, then the date) and "★ best" on the best take of each song part and way of playing (when it has 2+)
  const shown = list.slice(0, 30), modeOf = (t) => ({ wait: 'Slowly', along: 'In time', free: 'Free', step: 'Slowly', time: 'In time' }[t.mode] || t.mode);
  const keyOf = (t) => `${t.kind || ''}|${t.song}|${t.partLabel}|${modeOf(t)}`;
  const valOf = (t) => { const s = t.score || {}; return t.kind === 'risha' ? (t.mode === 'step' ? -(s.wrong || 0) : (s.onTime || 0) + (t.bpm || 0) / 1000) : t.mode === 'wait' ? (s.notes || 0) - (t.waitErrors || 0) / 1000 : (s.notes || 0) + (s.timing || 0) / 1000 + (t.speed || 0); };
  const best = new Map(), count = new Map();
  for (const t of shown) { const k = keyOf(t); count.set(k, (count.get(k) || 0) + 1); if (!best.has(k) || valOf(t) > valOf(best.get(k))) best.set(k, t); }
  const dayName = (ms) => { const d = new Date(ms), a = new Date(); a.setHours(0, 0, 0, 0); const diff = Math.round((a - new Date(d).setHours(0, 0, 0, 0)) / 864e5);
    return diff === 0 ? 'Today' : diff === 1 ? 'Yesterday' : d.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'short' }); };
  let lastDay = '';
  shown.forEach((t) => {
    const day = dayName(t.at); if (day !== lastDay) { lastDay = day; ul.append(el('li', 'take-day', day)); }
    const d = new Date(t.at), s = t.score || {};
    const sc = t.kind === 'risha' ? (t.mode === 'step' ? `${s.wrong || 0} wrong of ${s.strokes}` : `on time ${s.onTime}% · ${t.bpm} BPM`)
      : t.mode === 'wait' ? `${t.waitErrors || 0} wrong` : `notes ${s.notes}%` + (s.timing == null ? '' : ` · on time ${s.timing}%`) + (t.speed ? ` · ${pct(t.speed)} speed` : '');
    const li = el('li', 'take');
    const isBest = count.get(keyOf(t)) > 1 && best.get(keyOf(t)) === t;
    li.append(el('div', 'take-info', `<b>${escH((t.song || '').split(' (')[0]).replace(/([\u0600-\u06FF][\u0600-\u06FF\s]*[\u0600-\u06FF]|[\u0600-\u06FF])/g, '<bdi class="ar">$1</bdi>')} · ${escH(t.partLabel)} · ${modeOf(t)}${isBest ? ' <span class="take-best">★ best</span>' : ''}</b>` +
      `<span class="muted">${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · ${sc}</span>`));
    const act = el('div', 'take-act'); takeLinks(t, act);
    const del = el('button', 'take-del', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>');
    del.type = 'button'; del.setAttribute('aria-label', `Delete this take (${modeOf(t)}, ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`);
    del.addEventListener('click', () => {
      commitTakeDelete();
      li.hidden = true;
      const bar = $('#takesUndo'); bar.hidden = false;
      takeUndo = { id: t.id, li, timer: setTimeout(commitTakeDelete, 5000) };
      $('#takesUndoBtn').focus({ preventScroll: true });
    });
    act.append(del); li.append(act); ul.append(li);
  });
}
// all takes (today's, or every one on the phone) in one zip file
async function sendTakes(days) {
  const all = await takes.list(), list = days ? all.filter((t) => Date.now() - t.at < days * 24 * 3600e3) : all;
  if (!list.length) { toast(takes.unread && safeOn('TAKES_UNREAD') ? 'Your takes could not be read just now. Close the app and open it again.' : days ? 'No takes today yet.' : 'No takes yet.'); return; }
  toast(`Packing ${list.length} take${list.length > 1 ? 's' : ''}…`, 2000);
  const r = await shareAllTakes(list);
  if (r === 'shared') toast('Sent ✓');
  else if (r === 'downloaded') toast('Saved as one file ✓');
}
// every upload's log, song and recording in one zip (the owner: "an export all button with everything you need to make
// this better"); only through the share sheet when he taps it
async function exportAllUploads() {
  toast('Packing your uploads…', 2000);
  const r = await exportUploads((key) => mediaStore.get(key));
  if (r === 'none') toast('No uploads yet. Make a song from a recording first.');
  else if (r === 'shared') toast('Sent ✓');
  else if (r === 'downloaded') toast('Saved as one file ✓');
}
$('#exportUploads').addEventListener('click', exportAllUploads);
$('#sendAll').addEventListener('click', () => sendTakes(1));
$('#sendEvery').addEventListener('click', () => sendTakes(0));
$('#takesUndoBtn').addEventListener('click', () => { if (!takeUndo) return; const u = takeUndo; takeUndo = null; clearTimeout(u.timer); u.li.hidden = false; $('#takesUndo').hidden = true; toast('Take kept.', 1500); });
$('#clearHist').addEventListener('click', async () => { if (confirm('Delete all saved takes and recordings?')) { await takes.clear(); store.set('weak', {}); openTakes(); } });

// ------------------------------------------------------------------ TUNER
// The tuner lives in tuner.js (own mic analysis, string tracking, gauge). This only connects it.
// 5 or 6 strings (owner, 2026-11-24: "some people have a 5-string oud"): a 5-string oud has no string 6
const ensureDistinctLowStrings = () => {
  const s5i = store.get('s5', 0);
  if (store.get('courses', 6) !== 5) {
    const cur6 = store.get('s6', 0), ok6 = validS6Index(s5i, cur6);
    if (ok6 !== cur6) store.set('s6', ok6);
  }
};
const tunerStrings = () => {
  ensureDistinctLowStrings();
  const s = STRINGS.map((x) => ({ ...x }));
  Object.assign(s[4], STRING5_OPTIONS[store.get('s5', 0)] || STRING5_OPTIONS[0]);
  Object.assign(s[5], STRING6_OPTIONS[store.get('s6', 0)] || STRING6_OPTIONS[0]);
  return s.slice(0, store.get('courses', 6) === 5 ? 5 : 6);
};
// the listener needs the oud's own low strings: a low reading there is a real string, not an octave slip
// …and low notes (فا, صول) go on the right string of this oud; built songs are rebuilt
const setOpenLow = () => {
  ensureDistinctLowStrings();
  listener.openLow = tunerStrings().filter((x) => x.n >= 4).map((x) => x.midi);
  placeLow(tunerStrings()); clearBuilt(); if (song) setPass(pass && pass.id);
};
setOpenLow();
let tunerImpl = null;
// TUNER_CALM (2026-12-12, tuner-design critique T7): the tuner listens as soon as its screen opens (route() renders it);
// a render from Settings while another screen shows does not start the mic
const tuner = {
  start() { return tunerImpl && tunerImpl.listen(); },
  stop() { if (tunerImpl) tunerImpl.stop(); },
  render() { if (tunerImpl) { tunerImpl.render(); if (curScreen === 'tunerView' && location.hash === '#/tuner' && !tunerImpl.active) tunerImpl.listen(); } },
};
// the way back when a lesson opened the tuner ("Tune string N ›"): its brass button is "Back to line N", and it goes back by
// itself 2 s after string N turns green (fix 9). The lesson's address is read from the hashchange that opened the tuner.
let tunerReturn = null;
window.addEventListener('hashchange', (e) => {
  if (location.hash !== '#/tuner') { tunerReturn = null; return; }
  tuneWatch.clear();
  const old = (() => { try { return new URL(e.oldURL).hash; } catch (_) { return ''; } })(), m = /^#\/lesson\/([^/]+)/.exec(old);
  tunerReturn = m ? { hash: old, label: /^\d+$/.test(m[1]) ? `Back to line ${m[1]}` : 'Back to the lesson' } : null;
  if (tunerImpl) tunerImpl.render();
});
const tunerBack = () => tunerReturn && { label: tunerReturn.label, n: tunerAutoLock, fn: () => { const h = tunerReturn && tunerReturn.hash; tunerReturn = null; if (history.length > 1) history.back(); else go(h); } };
// U7 (fix round 2026-12-13): Tune as a tool, every string in tune: the brass button plays on, "Play line N ›" of his last song
// (Slowly until that line has passed Slowly, then In time), like the tuners that hand back to what you were about to play
let tunerAfterMemo = { at: -1e9, v: null };   // the tuner draws every frame: read the song once a second
const tunerAfter = () => {
  if (performance.now() - tunerAfterMemo.at < 1000) return tunerAfterMemo.v;
  tunerAfterMemo = { at: performance.now(), v: tunerAfterNow() };
  return tunerAfterMemo.v;
};
const tunerAfterNow = () => {
  const s = SONGS.find((x) => x.id === store.get('homeSong') && !x.exercise) || SONGS.find((x) => x.id === store.get('lastSong') && !x.exercise) || (!song.exercise ? song : null);
  if (!s) return null;
  const { next, slow } = songLines(s); if (next === 'all') return null;
  return { label: `Play line ${next} ›`, fn: () => { if (s !== song) setSong(s); go(`#/lesson/${next}/${slow(next) ? 'time' : 'slow'}`, true); } };
};
// Today's lesson tune step (TUNE_FIRST, DAILY PRACTICE section): the tuner's own buttons drive it (its bar is hidden in
// style-tuner.css): "Skip tuning ›" = Continue lesson (helped), "Next step ›" after 6 of 6 = done
const tunerGuide = { on: () => !!tuneGuideItem(), done: () => advanceTune(true), skip: () => advanceTune(false) };
// iOS starts audio only inside a tap: the tap that opens the tuner also wakes the audio clock
document.addEventListener('click', (e) => { if (e.target.closest('[data-tab="tuner"], #goTuner, #introTune, #mainBtn, #dailyStart, #tuStart')) { try { const ac = audioCtx(); if (ac.state !== 'running') ac.resume().catch(() => {}); } catch (_) {} } }, true);
import('./tuner.js').then(({ createTuner, setTunerRef }) => {
  setTunerRefNow = setTunerRef; setTunerRef(refHz());
  // ANY_NOTE: the notes of the song he is on (main notes of the version, every pass), low to high
  const songNotes = () => { const keys = new Set(); for (const p of (version && version.passes) || []) for (const n of p.notes || []) if (n[3] !== 'g' && NOTES[n[1]]) keys.add(n[1]);
    return { label: (song && song.exercise && version && version.name) || (song && song.title) || 'the song', notes: [...keys].map((k) => NOTES[k]).sort((a, b) => a.midi - b.midi) }; };
  tunerImpl = debug.tuner = createTuner({ audioCtx, strings: tunerStrings, onTuned: () => markDay('tune'), toast, songNotes, guide: tunerGuide, back: tunerBack, after: tunerAfter, string5: { sure: () => store.get('s5', null) != null, set: (k) => {   // LOW5_ASK
    store.set('s5', k); setOpenLow(); syncS6Select(); tuner.render(); renderOudLinks();
    toast(`String 5 is ${STRING5_OPTIONS[k].ar}. Change it in Settings any time.`, 4000);
  } }, playTone: (m, d) => { stopAll(); playNote(m, 0, d); }, refPitch: { get: refHz, set: setRef }, applyTuning: (t) => {
    store.set('s5', t.s5); store.set('s6', validS6Index(t.s5, t.s6));
    setOpenLow(); syncS6Select(); tuner.render(); renderOudLinks();
    toast(`Strings 5 and 6 set to ${t.ar}. Change it in Settings any time.`, 4000);
  } });
  tuner.render();   // the module loads after the first route: a tuner opened by the address starts listening now
});
$('#tuRef').addEventListener('click', () => go('#/settings'));
STRING5_OPTIONS.forEach((o, k) => $('#s5').append(new Option(`${o.ar} · ${o.name}`, k)));
STRING6_OPTIONS.forEach((o, k) => $('#s6').append(new Option(`${o.ar} · ${o.name}`, k)));
function syncS6Select() {
  const s5 = STRING5_OPTIONS[store.get('s5', 0)] || STRING5_OPTIONS[0];
  [...$('#s6').options].forEach((opt, k) => {
    const bad = STRING6_OPTIONS[k].midi >= s5.midi;
    opt.disabled = bad;
    opt.textContent = `${STRING6_OPTIONS[k].ar} · ${STRING6_OPTIONS[k].name}${bad ? ' (≥ S5)' : ''}`;
  });
  $('#s5').value = store.get('s5', 0);
  $('#s6').value = store.get('s6', 0);
}
syncS6Select();
$('#s5').addEventListener('change', (e) => {
  const s5i = +e.target.value, prev6 = store.get('s6', 0);
  store.set('s5', s5i);
  setOpenLow(); syncS6Select(); tuner.render(); renderSettings(); renderOudLinks();
  const now6 = store.get('s6', 0);
  if (courses() === 6 && now6 !== prev6) {
    toast(`String 5 = ${STRING5_OPTIONS[s5i].ar} · String 6 moved to ${STRING6_OPTIONS[now6].ar} (${STRING6_OPTIONS[now6].name})`);
  }
});
$('#s6').addEventListener('change', (e) => {
  const s5i = store.get('s5', 0), want6 = +e.target.value, ok6 = validS6Index(s5i, want6);
  store.set('s6', ok6);
  setOpenLow(); syncS6Select(); tuner.render(); renderSettings(); renderOudLinks();
});

// ------------------------------------------------------------------ SETTINGS (the whole app)
// One page for everything that isn't about one song (owner, 2026-11-24: "an option for 5 strings in the website
// settings"; "it will get too messy with all those features"). The song sheet (gear on a song) keeps the song's own
// things: its real recording and its versions.
const courses = () => (store.get('courses', 6) === 5 ? 5 : 6);
function oudLabel() {
  ensureDistinctLowStrings();
  const s5 = STRING5_OPTIONS[store.get('s5', 0)] || STRING5_OPTIONS[0], s6 = STRING6_OPTIONS[store.get('s6', 0)] || STRING6_OPTIONS[0];
  return `${courses()}-string oud · string 5 = ${isoWord(s5.ar)}${courses() === 6 ? ` · 6 = ${isoWord(s6.ar)}` : ''} · Settings ›`;
}
function renderOudLinks() { $$('[data-oud]').forEach((b) => { b.innerHTML = `<bdi>${oudLabel()}</bdi>`; }); }
$$('[data-oud]').forEach((b) => b.addEventListener('click', () => go('#/settings')));
function renderSettings() {
  ensureDistinctLowStrings();
  $$('#setCourses button').forEach((b) => b.classList.toggle('on', +b.dataset.c === courses()));
  syncS6Select();
  const is5 = courses() === 5;
  $('#s6Row').hidden = is5;
  $('#s6PresetsRow').hidden = is5;
  if (!is5) {
    const pbox = $('#s6Presets'); pbox.innerHTML = '';
    const cur5 = store.get('s5', 0), cur6 = store.get('s6', 0);
    TUNING_PRESETS_6.forEach((p) => {
      const on = cur5 === p.s5 && cur6 === p.s6;
      const b = el('button', 'pchip' + (on ? ' on' : ''), `<b dir="rtl">${p.ar}</b><small>${p.en}</small>`);
      b.type = 'button';
      b.addEventListener('click', () => {
        store.set('s5', p.s5); store.set('s6', p.s6);
        setOpenLow(); syncS6Select(); tuner.render(); renderSettings(); renderOudLinks();
        toast(`6-string tuning: ${p.ar} · ${p.en}`);
      });
      pbox.append(b);
    });
  }
  // SETTINGS_CLEAN: the low strings' row shows their notes (6 · 5); a 5-string oud has one low string
  { const s5 = STRING5_OPTIONS[store.get('s5', 0)] || STRING5_OPTIONS[0], s6 = STRING6_OPTIONS[store.get('s6', 0)] || STRING6_OPTIONS[0];
    $('#setLowT').textContent = is5 ? 'Lowest string' : 'Low strings';
    $('#setLowSub').textContent = is5 ? 'String 5' : 'Strings 6 and 5';
    $('#setLowVal').dir = 'ltr'; $('#setLowVal').textContent = is5 ? s5.ar : `${isoWord(s6.ar)} · ${isoWord(s5.ar)}`; }   // left to right, as the label reads: 6 then 5 (each name isolated, or the two join into one right-to-left run)
  { const lm = store.get('learnMode', null) || 'notes';   /* (review 2026-12-11) none chosen yet = the app shows notes: shown as By notes */
    document.querySelectorAll('#setLearn button').forEach((b) => { b.classList.toggle('on', b.dataset.m === lm); b.setAttribute('aria-pressed', String(b.dataset.m === lm)); }); }   // LEARN_MODE
  $('#s5Hint').textContent = is5 ? 'On a 5-string oud this is your lowest string: the قرار of the rhythms.' : 'The tuner and the exercises follow this.';
  $('#setLines').checked = store.get('neckLines', true); $('#setSf').checked = store.get('sfAll', true); $('#setSfRow').hidden = !SHOW.SF_ALL;
  const refEl = $('#setRef'), rv = String(refHz());
  if (![...refEl.options].some((o) => o.value === rv)) refEl.append(new Option(`A = ${rv} Hz`, rv));
  refEl.value = rv;   // REF_PITCH
  $('#setNoisyRow').hidden = !OUD_EAR; $('#setNoisy').checked = store.get('noisyRoom', false);   // OUD_EAR
  $('#setBeat').checked = store.get('beat', true); $('#setRepeat').checked = repeat.on(); $('#setMain').checked = mainOnly; $('#setClick').checked = store.get('pace.click', true);
  $('#setEditNotes').checked = store.get('editNotes', true);   // ONE_SETTINGS: Advanced
  $('#setVersion').textContent = `Version ${BUILD}`;   // a newer one shows "Tap to update" at the top by itself
  { const e = errSummary(); $('#setErrs').hidden = !e; if (e) $('#setErrsText').textContent = e.text; }   // ERRLOG (review T3)
  // T5 (fix round 2026-12-13): how much of the phone the app uses (songs, recordings, takes), so a full phone has a reason
  // and a place to free room (My takes); nothing is shown where the browser cannot say
  try {
    navigator.storage.estimate().then(({ usage }) => {
      if (!Number.isFinite(usage)) return;
      const mb = usage / 1e6, t = mb < 1 ? 'under 1 MB' : mb < 10 ? `${mb.toFixed(1)} MB` : `${Math.round(mb)} MB`;
      $('#setStorageText').textContent = `Oud Coach uses ${t} on this phone: songs, recordings and takes.`; $('#setStorage').hidden = false;
    }).catch((e) => noteErr(e, 'storage estimate'));
  } catch (_) { /* no StorageManager (old Safari): the line stays hidden */ }
}
$$('#setCourses button').forEach((b) => b.addEventListener('click', () => { store.set('courses', +b.dataset.c); setOpenLow(); tuner.render(); renderSettings(); toast(`Set for a ${b.dataset.c}-string oud.`); }));
$('#setRepeat').addEventListener('change', (e) => { store.set('repeat', e.target.checked); if (!e.target.checked) repeat.cancel(); });
$('#setBeat').addEventListener('change', (e) => store.set('beat', e.target.checked));   // BEAT_SWITCH
$('#setNoisy').addEventListener('change', (e) => store.set('noisyRoom', e.target.checked));   // OUD_EAR: heard at the next Start
$('#setMain').addEventListener('change', (e) => { mainOnly = e.target.checked; store.set('mainOnly2', mainOnly); $('#mainOnly').checked = mainOnly; if (song && pass) setPass(pass.id); });
$('#setClick').addEventListener('change', (e) => pace.preset({ click: e.target.checked }));
$('#setLines').addEventListener('change', (e) => store.set('neckLines', e.target.checked));   // MARKED_NECK
$('#setSf').addEventListener('change', (e) => { store.set('sfAll', e.target.checked); setSf(e.target.checked); });   // SF_ALL: every screen draws its notes when it opens, so it shows at once
// DOZAN.STEP (the owner, 23 December: his oud is not at a round number; ChatGPT's trial of 23 December, now in the normal
// Settings): every whole hertz from 380 to 460, − and + for one, the common ones on top of the list
if (DOZAN.STEP) {
  const select = $('#setRef'), label = select.closest('label'), row = el('div', 'srow ref-row ref-adjust'), bar = el('div', 'ref-controls');
  label.replaceWith(row); label.className = 'ref-caption'; label.htmlFor = 'setRef';
  const said = { 440: ' · standard', 392: ' · 1 tone low' }, group = (name, list) => { const g = document.createElement('optgroup'); g.label = name; for (const hz of list) g.append(new Option(`A = ${hz} Hz${said[hz] || ''}`, hz)); select.append(g); };
  group('Common', REF_NEAR);
  group('Every hertz', Array.from({ length: REF_MAX - REF_MIN + 1 }, (_, k) => REF_MAX - k).filter((hz) => !REF_NEAR.includes(hz)));
  const by = (k, sign, name) => { const b = el('button', '', sign); b.type = 'button'; b.dataset.refStep = k; b.setAttribute('aria-label', name); b.addEventListener('click', () => { setRef(Math.max(REF_MIN, Math.min(REF_MAX, refHz() + k))); toast(`Tuning set to A = ${refHz()} Hz ✓`, 1500); }); return b; };
  bar.append(by(-1, '−', 'Lower by 1 hertz'), select, by(1, '+', 'Higher by 1 hertz')); row.append(label, bar);
  select.setAttribute('aria-label', 'Tuning pitch in hertz');
  select.value = String(refHz()); syncRefStep();
} else [440, 435, 432, 430, 425, 420, 415, 410, 400, 392].forEach((hz) => $('#setRef').append(new Option(`A = ${hz} Hz${hz === 440 ? ' · standard' : hz === 392 ? ' · 1 tone low' : ''}`, hz)));   // REF_PITCH
{ const refEl = $('#setRef'), rv = String(refHz()); if (![...refEl.options].some((o) => o.value === rv)) refEl.append(new Option(`A = ${rv} Hz`, rv)); refEl.value = rv; }
$('#setRef').addEventListener('change', (e) => { setRef(+e.target.value); toast(`Tuning set to A = ${refHz()} Hz ✓`, 4000); });
// DOZAN.FOLLOW: the app open in two windows: a tuning or string set changed in one is followed in the other at once
if (DOZAN.FOLLOW) addEventListener('storage', (e) => {
  if (e.newValue == null) return;
  if (e.key === 'oudcoach.refHz' && store.get('refHz', 440) !== refHz()) { setRef(store.get('refHz', 440)); tuner.render(); }
  if (['oudcoach.s5', 'oudcoach.s6', 'oudcoach.courses'].includes(e.key)) { setOpenLow(); syncS6Select(); tuner.render(); }
});
$('#setIntro').addEventListener('click', openIntro);
$('#setHowto').addEventListener('click', () => openHowtoList());
// ONE_SETTINGS (menus critique F11): the team's tools in one folded "Advanced" group. "Your learning path" left Help: the
// path lives on Today (menus F6). Edit notes stays on by default: the owner asked for it (2026-12-06, "user needs to be
// able to remove notes he doesnt think theyre right"); off, the ✎ leaves the lesson's ⋯.
$('#setRecordOud').addEventListener('click', () => go('#/record-oud'));
$('#setSendTakes').addEventListener('click', () => sendTakes(0));
$('#setExportSongs').addEventListener('click', exportAllUploads);
$('#setEditNotes').addEventListener('change', (e) => { store.set('editNotes', e.target.checked); const b = $('#editNotesBtn'); if (b) b.hidden = !e.target.checked; });
// ERRLOG (review T3): "3 problems since Tue 9 Dec · Copy" puts the log on the clipboard, to paste to the team
$('#setStorageTakes').addEventListener('click', () => openTakes());   // T5: where room is freed
$('#setErrsCopy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(errText()); toast('Copied. Paste it in a message to the team.'); }
  catch (_) { toast('Could not copy here. Send a take instead: it carries the list.'); }
});

// ------------------------------------------------------------------ HOW-TO GUIDES
// Short sourced guides (js/howto.js), opened from a path step, the risha trainer or Settings → Help.
function howtoCard(k, brief = false) {
  const c = HOWTO[k]; if (!c) return '';
  const li = (a) => a.map((x) => `<li>${arSpan(x)}</li>`).join('');
  const more = (c.check && c.check.length ? `<div class="ht-box"><b>Check yourself</b><ul>${li(c.check)}</ul></div>` : '') +
    (c.mistakes && c.mistakes.length ? `<div class="ht-box bad"><b>Common mistakes</b><ul>${c.mistakes.map(([m, f]) => `<li>${arSpan(m)} → ${arSpan(f)}</li>`).join('')}</ul></div>` : '') +
    (c.src && c.src.length ? `<p class="ht-src">Sources: ${c.src.map((u, i) => `<a href="${u}" target="_blank" rel="noopener" aria-label="Source ${i + 1}">${i + 1}</a>`).join(' · ')}</p>` : '');
  // SIT_BRIEF (fix round, review U3): from Today's lesson only the steps show; the checks and mistakes fold away
  return `<section class="howto"><h3><span class="ht-t">${arSpan(c.t)}</span>${c.ar ? ` <bdi class="ar">${c.ar}</bdi>` : ''}</h3><ol>${li(c.steps)}</ol>` +
    (brief && more ? `<details class="ht-more"><summary>Check yourself and common mistakes</summary>${more}</details>` : more) + '</section>';
}
let howtoNext = null;   // SIT_NEXT: set while Today's lesson opens a reading step (openGuideStep)
function openHowto(keys, title) {
  const ks = (Array.isArray(keys) ? keys : [keys]).filter((k) => HOWTO[k]); if (!ks.length) return;
  const nx = howtoNext; howtoNext = null;
  $('#howtoTitle').textContent = title || HOWTO[ks[0]].t;
  // SIT_BRIEF (fix round 2026-12-13, review U3: the first open ended in a 379-word sheet whose only forward button was
  // 1980 px down): from Today's lesson the first guide shows its steps only, the other guides and the checks are folded
  // under them, and the button to the next step stays in view at the foot of the sheet.
  $('#howtoBody').innerHTML = nx ? howtoCard(ks[0], true) + (ks.length > 1 ? `<details class="ht-more"><summary>More: ${ks.slice(1).map((k) => arSpan(HOWTO[k].t.toLowerCase())).join(', ')}</summary>${ks.slice(1).map((k) => howtoCard(k)).join('')}</details>` : '') : ks.map((k) => howtoCard(k)).join('');
  $('#howtoBody').classList.toggle('single', ks.length === 1 || !!nx);   // one card: its title is already in the header
  if (!title) { const t1 = $('#howtoBody .howto .ht-t'); if (t1) t1.hidden = true; }   // SIT_NEXT: the first card's title is the header (it said it twice)
  const foot = $('#howtoFoot'); foot.innerHTML = ''; foot.hidden = !nx;
  if (nx) {   // SIT_NEXT: from Today's lesson, one main button to the next step
    const s = guideSession(), it = s?.items[s.index];
    const b = el('button', 'btn primary ht-next', `${ks[0] === 'hold' ? 'I’m sitting right' : 'Got it'} · Next: ${it && it.mode === 'tune' ? 'tune' : 'next step'} ›`); b.type = 'button';
    b.addEventListener('click', () => { $('#howtoSheet').hidden = true; nx(); });
    foot.append(b);
  }
  $('#howtoSheet').hidden = false; $('#howtoBody').scrollTop = 0;
}
function openHowtoList() {
  $('#howtoTitle').textContent = 'How-to guides';
  $('#howtoFoot').hidden = true; $('#howtoFoot').innerHTML = '';
  const body = $('#howtoBody'); body.innerHTML = ''; body.classList.remove('single');
  Object.entries(HOWTO).forEach(([k, c]) => {
    const b = el('button', 'ht-row', `<b>${arSpan(c.t)}</b>${c.ar ? `<small><bdi class="ar">${c.ar}</bdi></small>` : ''}<i>›</i>`); b.type = 'button';
    b.addEventListener('click', () => openHowto(k)); body.append(b);
  });
  $('#howtoSheet').hidden = false; body.scrollTop = 0;
}
$('#paceHowto').addEventListener('click', () => openHowto(HOWTO_FOR[store.get('pace.pat', 's1')] || ['strokes'], 'How to play this'));

// ------------------------------------------------------------------ updates
// Phones keep an old copy of the site (open tabs, home-screen icons). version.json is read fresh; when it names a
// newer build than this file, a banner offers to reload (owner, 2026-11-23: "I don't see the new features").
// Bump BUILD here and in version.json together on every release.
const BUILD = '2026-12-23.989';
const SAFE_START = true;   // off: a first screen that throws stops the start again (build 927)
async function checkUpdate() {
  try {
    const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
    const v = (await r.json()).build;
    if (v && v !== BUILD && !document.getElementById('updateBar')) {
      const b = el('button', 'update-bar', 'A new version of Oud Coach is ready · <b>Tap to update</b>'); b.id = 'updateBar'; b.type = 'button';
      // (owner, 2026-11-28: "press to update but it isn't going"): a plain reload got the same old scripts from the
      // phone's cache (GitHub Pages lets it keep them 10 minutes), so the banner came back. Now every file this page
      // loaded (and the page itself) is fetched again with cache: 'reload', which replaces the cached copy, then reload.
      b.addEventListener('click', async () => {
        const wait = updateWaits(upload.busy(), upload.unsaved()); if (wait) { toast(wait, 5000); return; }   // UPDATE_WAITS, UNSAVED_WAITS
        b.innerHTML = 'Updating…'; b.disabled = true;
        if (await activateUpdate()) { location.reload(); return; }
        if (navigator.serviceWorker?.controller) {
          b.innerHTML = 'Update downloading · <b>Tap to retry</b>'; b.disabled = false; return;
        }
        const files = new Set([location.pathname, ...performance.getEntriesByType('resource').map((e) => e.name)
          .filter((u) => u.startsWith(location.origin) && !/version\.json|\.m4a|\.mp4/.test(u)).map((u) => u.split('?')[0])]);
        const all = Promise.all([...files].map((u) => fetch(u, { cache: 'reload' }).catch(() => null)));
        await Promise.race([all, new Promise((r) => setTimeout(r, 8000))]);
        const u = new URL(location.href); u.searchParams.set('v', v); location.replace(u.toString());
      });
      document.body.append(b);
    }
  } catch (_) {}
}
registerOffline(message => { $('#offlineStatus').textContent = message; });
checkUpdate();
window.addEventListener('online', checkUpdate);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkUpdate(); });

// ------------------------------------------------------------------ boot (the screens' modules are made, the first route drawn)
const pace = createPace({ $, el, listener, store, toast, saveTake: (t) => keepTake(t), takeLinks, oud: () => tunerStrings(), onDone: (r) => { if (r.score >= 60) markDay('right'); } });
// COUNT TO EIGHT (js/risha-ladder.js): his plucks, or the computer oud when they cannot be loaded, fed a few seconds ahead
let ladderFeed = 0;
const ladder = RISHA_LADDER.ON ? mountRishaLadder({ el, store, strings: () => tunerStrings(), notes: NOTES, maqamat: SONGS.find((x) => x.id === 'maqamat'), where, sf, neckSVG: (n) => neckSVG(n), click,
  now: () => audioCtx().currentTime, lag: () => heardLag(audioCtx()), open: () => go('#/eight'), back: goBack,
  ready: async () => { stopAll(); await audioCtx().resume(); await loadPlucks(); },
  play: (list, t0) => {
    if (plucksReady()) { playPlucks(list, t0, 0); return; }
    let k = 0; const feed = () => { while (k < list.length && t0 + list[k].t < audioCtx().currentTime + 3) { const n = list[k++]; playNote(n.midi, t0 + n.t, n.dur * 1.6); } if (k < list.length) ladderFeed = setTimeout(feed, 500); }; feed();
  },
  stop: () => { clearTimeout(ladderFeed); stopPlucks(); stopAll(); } }) : null;
const path = createPath({ $, el, store, prog, pickVersion, go, toast, howto: (id) => HOWTO_FOR[id], openHowto,
  openPace: (o) => { pace.preset(o); go('#/pace'); },
  openLesson: (sid, vid, need) => {
    const target = SONGS.find(s => s.id === sid);
    setSong(target);
    const v = vid && selectableVersions(target).find(v => v.id === vid);
    if (v) setVersion(v);
    if (!v && target.exercise && !target.homeSong) { go('#/song'); return; }
    setPass(version.passes[0].id);
    const missing = Array.from({ length: lineCount() }, (_, i) => i + 1).find(line =>
      !prog.done(line) && (need === 'time' || !prog.get(line).slow));
    const line = target.exercise && !target.homeSong ? 'all' : missing ?? 'all';
    fromLearningPath = true;
    go(`#/lesson/${line}/${need === 'time' ? 'time' : 'slow'}`);
  } });
const oudRec = createOudRecorder({
  $, el, audioCtx, playNote, strings: tunerStrings,
  courses,
  setCourses: (c) => { store.set('courses', c === 5 ? 5 : 6); setOpenLow(); syncS6Select(); tuner.render(); renderSettings(); renderOudLinks(); },
  setString5Fa: () => { store.set('s5', 1); setOpenLow(); syncS6Select(); tuner.render(); renderOudLinks(); },
  setString5Midi: (m) => { const k = STRING5_OPTIONS.findIndex((o) => o.midi === m); if (k >= 0) { store.set('s5', k); setOpenLow(); syncS6Select(); tuner.render(); renderSettings(); renderOudLinks(); } },
  setString6Midi: (m) => { const k = STRING6_OPTIONS.findIndex((o) => o.midi === m); if (k >= 0) { store.set('s6', validS6Index(store.get('s5', 0), k)); setOpenLow(); syncS6Select(); tuner.render(); renderOudLinks(); } },
  toast, zipBlob,
});
initStudy();
// All controls in this study are private. Keep the live screen unchanged.
{
  const preview = !!document.documentElement.dataset.preview;
  instrumentStudy = createInstrumentStudy({ $, toast });
  contrast = createContrast({ $, scale:SONGS.find(x=>x.id==='maqamat'), where: whereSay });
  $('#psContrast').hidden = !astraOn('CONTRAST');   // ASTRA_FEATURES.CONTRAST (build 920)
  $('#psContrast').addEventListener('click', () => go('#/contrast'));
  $('#toCompare').hidden = !preview;
  $('#toCompare').addEventListener('click', () => go('#/instrument'));
  let allPhrases = false;
  const openPhrase = (all) => {
    allPhrases = all;
    $('#lessonOptions').open = false;
    go('#/phrase');
  };
  $('#psFromLesson').hidden = $('#psFromPractice').hidden = !astraOn('PHRASE_LOOP');   // ASTRA_FEATURES.PHRASE_LOOP (build 920)
  $('#psFromLesson').addEventListener('click', () => openPhrase(false));
  $('#psFromPractice').addEventListener('click', () => openPhrase(true));
  phraseStudy = createPhraseStudy({
    $, neckSVG, where, busy: () => upload.busy(),
    selected: () => ({
      title: song.title, songId: song.id, versionId: version.id, passId: pass.id,
      line: allPhrases ? 'all' : lineNo, notes: allPhrases ? fullPassNotes() : soundNotes(), spans: pass.tremolo, maqam: song.maqamRead,
    }),
  });
  $('#psGuard').hidden = !preview;
  const soundTrial = $('#psRisha');
  const splitTrial = $('#psSplit');
  const endTrial = $('#psEndCue');
  endTrial.checked = preview && store.get('trialEndCue',true);
  endTrial.addEventListener('change', () => store.set('trialEndCue',endTrial.checked));
  const phraseTrial = $('#psPhraseReview');
  phraseTrial.checked = preview && store.get('trialPhraseReview',true);
  phraseTrial.addEventListener('change', () => store.set('trialPhraseReview',phraseTrial.checked));
  const quietTrial = $('#psQuiet');
  quietTrial.checked = preview && store.get('trialRepeats',true);
  quietTrial.addEventListener('change', () => store.set('trialRepeats',quietTrial.checked));
  soundTrial.checked = preview && store.get('trialRisha',false);
  setRisha(ASTRA.EXPRESSIVE || soundTrial.checked);   // EXPRESSIVE (build 922): his pick, for everyone
  soundTrial.addEventListener('change', () => {
    store.set('trialRisha',soundTrial.checked);
    setRisha(ASTRA.EXPRESSIVE || soundTrial.checked);
  });
  splitTrial.checked = preview && store.get('trialSplit',false);
  splitTrial.addEventListener('change', () => store.set('trialSplit',splitTrial.checked));
  const octaves=$('#psOctave');
  const availability = () => {
    octaves.checked = preview && store.get('trialOctave',false);
    $('#octaveChoice').hidden = $('#splitChoice').hidden = !window.Capacitor?.Plugins?.OudNativeML;
  };
  availability();
  octaves.addEventListener('change', () => store.set('trialOctave',octaves.checked));
  listener.guardEnabled = preview && !!store.get('trialImpact',false);
  listener.guardSpeech = listener.guardEnabled && !!store.get('trialSpeech',false);
  const impact = $('#psImpact'), speech = $('#psSpeech');
  impact.checked = listener.guardEnabled;
  speech.checked = listener.guardSpeech;
  speech.disabled = !impact.checked;
  impact.addEventListener('change', () => {
    listener.guardEnabled = impact.checked;
    store.set('trialImpact',impact.checked);
    if (!impact.checked) {
      speech.checked = listener.guardSpeech = false;
      store.set('trialSpeech',false);
    }
    speech.disabled = !impact.checked;
  });
  speech.addEventListener('change', () => {
    listener.guardSpeech = impact.checked && speech.checked;
    store.set('trialSpeech',listener.guardSpeech);
  });
}
startIcons();   // one icon style for buttons (js/icons.js)
const restarted = upload.recover();
if (!restarted) upload.recoverClosed().then((yes) => { if (yes) { if (curScreen === 'uploadView') upload.render(); else go('#/upload', true); } }).catch((e) => noteErr(e, 'upload recovery'));   // RESTART_SAID (js/safe.js)
if (restarted) go('#/upload', true);
else if (!SAFE_START) route();
else { try { route(); } catch (e) { noteErr(e, 'first screen ' + location.hash); go('#/', true); } }   // SAFE_START (2026-12-22): a lesson that cannot be drawn never keeps the app from starting: Today opens instead
startErrlog(BUILD);   // ERRLOG (review T3): from here on every uncaught error is kept (index.html's guard shows the ones before)
// CTX_IDLE (review T7): the audio context is made 1 s after Today shows, when the phone is idle, so the first tuner or lesson
// does not freeze for it (327 ms at 4x CPU); it stays suspended until a tap resumes it (js/audio.js audioCtx)
setTimeout(() => {
  const make = () => { try { audioCtx({ idle: true }); } catch (e) { noteErr(e, 'audioCtx at idle'); } };
  if (window.requestIdleCallback) requestIdleCallback(make, { timeout: 2000 }); else make();
}, 1000);
debug.capture = capture; debug.ladder = ladder; debug.player = player; debug.musicMotion = musicMotion; debug.practice = practice; debug.pass = () => pass; debug.soundNotes = () => fullPassNotes(); debug.lane = lane; debug.awake = awake; debug.oudRec = oudRec;
window.__oudBooted?.();   // BOOT_ERROR (js/boot.js): the app has run to its end; the error screen stays away (was index.html's inline import, review T10)
