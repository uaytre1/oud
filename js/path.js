// Your path: what to practise now and when to move on (owner, 2026-11-23: "I need someone to guide me, I don't
// have that, so I'm depending on you and this app"). The stages follow what Arabic oud courses teach a beginner,
// in their order (8 YouTube series, Gulf platforms Oudista and Osarh, izif, a Tunisian conservatory method, a
// Yarmouk University study): hold, tune, open-string risha; left hand; first maqam عجم on دو; one maqam at a time
// with a song; tremolo after the first scale; rhythms through the risha; taqsim last. Changed for this learner:
// بياتي comes second because his songs are بياتي (one course does the same with حب إيه). Every speed, score and
// time below is our own choice, not a teacher's. Research summary: docs/memory/teaching-and-ui/path.md.
import { SONGS, buildPass, linesOf, SONG_SET } from './library.js';


// kind: read (tips), tune, pace (risha trainer: pattern, bpm, 85% on time), lesson (song + version, slow|time),
// manual (he ticks it). optional steps don't hold the stage back.
const N = SONG_SET.NEW;
export const STAGES = [
  { title: 'Get ready to play', ar: 'المسك والدوزان والريشة', time: 'Week 1',
    why: 'Every course starts here: how to hold the oud and the risha, tune, then strike the open strings.',
    steps: [
      { id: 'hold', t: 'How to sit and hold', d: 'Read once, then check it every time you play.', kind: 'read' },
      { id: 'tune', t: 'Tune your oud', d: 'Check each string before you play.', kind: 'tune' },
      { id: 'open', t: 'Open strings', d: 'Warm-up, Slowly: find each string.', kind: 'lesson', song: 'warmups', ver: 'open-strings', need: 'slow' },
      { id: 'r1', t: 'Risha: 1 per beat', d: 'Watch, Slowly, then In time at 60 BPM.', kind: 'pace', pat: 's1', bpm: 60 },
      { id: 'r2', t: 'Risha: ↓↑ 2 per beat', d: 'Down-up (صد ورد), In time at 60 BPM.', kind: 'pace', pat: 's2', bpm: 60 },
      { id: 'walk1', t: 'صد on every string', d: '4 down strokes on each string, thickest to thinnest and back, 60 BPM.', kind: 'pace', pat: 'walk1', bpm: 60 },
      { id: 'd-open', t: 'Drill: open-string rhythm', d: 'From a university oud course (Obeidat 2015, ex. 1). Slowly.', kind: 'lesson', song: 'drills', ver: 'open-rhythm', need: 'slow', optional: true },
    ],
    watch: ['Move the forearm and wrist, not the shoulder.', 'Slow and even beats fast and messy.'],
    next: 'All ticked, and the oud stays still when your left hand lets go.' },
  { title: 'Left hand and your first maqam: عجم', ar: 'اليد اليسرى · مقام العجم', time: 'Weeks 2–3',
    why: 'Courses wake up the fingers next, then teach عجم on دو first: it has no quarter tones.',
    steps: [
      { id: 'fingers', t: 'Fingers 1 and 2', d: 'Warm-up, Slowly.', kind: 'lesson', song: 'warmups', ver: 'fingers', need: 'slow' },
      { id: 'four', t: 'Four fingers', d: 'Fingers 1-2-3-4 on strings 3 and 2. Keep each finger down.', kind: 'lesson', song: 'warmups', ver: 'four-fingers', need: 'slow' },
      { id: 'ajam-s', t: 'عجم scale, Slowly', kind: 'lesson', song: 'maqamat', ver: 'ajam', need: 'slow' },
      { id: 'ajam-t', t: 'عجم scale, In time', kind: 'lesson', song: 'maqamat', ver: 'ajam', need: 'time' },
      { id: 'r2b', t: 'Risha ↓↑ at 80 BPM', d: 'Raise the speed only after a clean run.', kind: 'pace', pat: 's2', bpm: 80 },
      { id: 'd-ff', t: 'Drill: first fingers', d: 'From the Tunisian conservatory method (ex. 4). Slowly.', kind: 'lesson', song: 'drills', ver: 'first-fingers', need: 'slow' },
    ],
    watch: ['Keep fingers close to the strings; don’t lift them high.', 'Press just enough for a clear note.'],
    next: 'عجم In time with no mistakes.' },
  { title: `بياتي with ${N ? 'دمعة حزن' : 'حب إيه'}, first tremolo`, ar: `البياتي و${N ? 'دمعة حزن' : 'حب إيه'} · الريشة المتصلة`, time: 'Weeks 3–7',
    why: 'Most of your songs are بياتي, so it comes second. Tremolo comes after the first scale in every course.',
    steps: [
      { id: 'bay-s', t: 'بياتي scale, Slowly', d: 'مي is half-flat: between مي♭ and مي. Listen first.', kind: 'lesson', song: 'maqamat', ver: 'bayati', need: 'slow' },
      // KEEP_AFTER_BAYATI (2026-12-12, fit builder; teaching builder's ask, teaching-quarter.mjs): this drill is راست on دو, with
      // half-flat مي and سي, so it comes after the first half-flat note (bay-s), not in stage 2 (no quarter tones there)
      { id: 'd-keep', t: 'Drill: keep the finger down', d: 'Obeidat 2015, ex. 5. Slowly. مي and سي are half-flat here.', kind: 'lesson', song: 'drills', ver: 'keep-finger', need: 'slow', optional: true },
      { id: 'bay-t', t: 'بياتي scale, In time', kind: 'lesson', song: 'maqamat', ver: 'bayati', need: 'time' },
      ...(N ? [{ id: 'dam-s', t: 'دمعة حزن, every line Slowly', d: 'بياتي on صول, mostly on strings 1 and 2.', kind: 'lesson', song: 'damat-huzn', need: 'slow' },
        { id: 'dam-t', t: 'دمعة حزن, In time', d: 'Line by line, then the whole song.', kind: 'lesson', song: 'damat-huzn', need: 'time' }]
        : [{ id: 'hob-s', t: 'حب إيه, every line Slowly', kind: 'lesson', song: 'hob-eih', need: 'slow' },
          { id: 'hob-t', t: 'حب إيه, In time', d: 'Line by line, then the whole intro.', kind: 'lesson', song: 'hob-eih', need: 'time' }]),
      { id: 'r3', t: 'Risha: ثلاثية, 3 per beat', d: '↓↑↓ in each beat, In time at 60 BPM. Abu Rami\'s step before tremolo.', kind: 'pace', pat: 's3', bpm: 60 },
      { id: 'trem', t: 'Tremolo start: 4 per beat', d: '↓↑↓↑ on one string, In time at 60 BPM.', kind: 'pace', pat: 's4', bpm: 60 },
      { id: 'd-trem', t: 'Drill: tremolo preparation', d: 'Obeidat 2015, ex. 3: alternate picking that builds to tremolo.', kind: 'lesson', song: 'drills', ver: 'tremolo-prep', need: 'slow' },
      { id: 'walk2', t: 'صد رد on every string', d: 'Down-up on each string, In time.', kind: 'pace', pat: 'walk2', bpm: 60 },
      // BAYATI_SOL (2026-12-11): Abu Rami's Gulf Bayati, the same jins from صول (optional: no song of his needs it yet)
      { id: 'bay-sol', t: 'بياتي on صول, Slowly', d: 'The Bayati of Gulf songs (Abu Rami). لا is half-flat; the top two notes go up string 1.', kind: 'lesson', song: 'maqamat', ver: 'bayati-sol', need: 'slow', optional: true },
    ],
    watch: ['Tremolo comes from a loose wrist, not a stiff arm.', 'If it gets messy, slow down.'],
    next: `${N ? 'دمعة حزن' : 'حب إيه'} In time, and 4 per beat even at 60.` },
  { title: `نهاوند and ${N ? 'two more songs' : 'your other two songs'}`, ar: `النهاوند · حب من تحب · ${N ? 'وحشتيني' : 'أحب الليل'}`, time: 'Weeks 6–10',
    why: N ? 'نهاوند is the second or third maqam in the courses. حب من تحب is بياتي, وحشتيني is كرد.' : 'نهاوند is the second or third maqam in the courses, and حب من تحب starts in it.',
    steps: [
      { id: 'nah-s', t: 'نهاوند scale, Slowly', kind: 'lesson', song: 'maqamat', ver: 'nahawand', need: 'slow' },
      { id: 'nah-t', t: 'نهاوند scale, In time', kind: 'lesson', song: 'maqamat', ver: 'nahawand', need: 'time' },
      ...(N ? [{ id: 'hmt-2', t: 'حب من تحب, In time', kind: 'lesson', song: 'hob-min-tihib-2', need: 'time' },
        { id: 'wahash', t: 'وحشتيني, In time', kind: 'lesson', song: 'wahashtini', need: 'time' }] : [{ id: 'hmt', t: 'حب من تحب, In time', kind: 'lesson', song: 'hob-min-tihib', need: 'time' },
      { id: 'ahib', t: 'أحب الليل والسهرة, In time', d: 'Long notes: hold them with tremolo.', kind: 'lesson', song: 'ahib-al-lail', need: 'time' }]),
      { id: 'trem80', t: 'Tremolo: 4 per beat at 80 BPM', kind: 'pace', pat: 's4', bpm: 80 },
    ],
    watch: ['Keep the tremolo going through long notes without tensing the arm (check in a mirror).'],
    next: 'Both songs In time.' },
  { title: 'Kurd, Hijaz, Rast', ar: 'الكرد · الحجاز · الراست', time: 'Months 3–4',
    why: 'One maqam a week. كرد and حجاز sit on ري like بياتي; راست brings the half-flat سي.',
    steps: [
      { id: 'kurd', t: 'كرد scale, In time', d: 'Like بياتي but مي♭.', kind: 'lesson', song: 'maqamat', ver: 'kurd', need: 'time' },
      { id: 'hijaz', t: 'حجاز scale, In time', d: 'The wide step from مي♭ to فا♯.', kind: 'lesson', song: 'maqamat', ver: 'hijaz', need: 'time' },
      { id: 'rast', t: 'راست scale, In time', kind: 'lesson', song: 'maqamat', ver: 'rast', need: 'time' },
      { id: 'd-rast', t: 'Drill: راست on دو', d: 'Obeidat 2015, ex. 2c. Slowly.', kind: 'lesson', song: 'drills', ver: 'rast-do', need: 'slow', optional: true },
      { id: 'd-little', t: 'Drill: little finger', d: 'Obeidat 2015, ex. 7. Slowly.', kind: 'lesson', song: 'drills', ver: 'little-finger', need: 'slow' },
    ],
    watch: ['Say each note’s name as you play it.'],
    next: 'All three In time.' },
  { title: 'Rhythms with the risha', ar: 'الإيقاعات بالريشة', time: 'Months 3–5',
    why: 'Gulf courses teach إيقاع عربي, then رومبا (they say most Gulf songs use these two). Egyptian songs start with مقسوم.',
    steps: [
      { id: 'arabi', t: 'إيقاع عربي', d: 'Watch, Slowly, then In time at 60.', kind: 'pace', pat: 'arabi', bpm: 60 },
      { id: 'rumba', t: 'رومبا', kind: 'pace', pat: 'rumba', bpm: 60 },
      { id: 'qj', t: 'قرار وجواب', d: 'Abu Rami: a bass stroke, then ↓↑↓ on string 3. It keeps the beat steady.', kind: 'pace', pat: 'qj', bpm: 60 },
      { id: 'arabiS', t: 'إيقاع عربي on the بياتي scale', d: 'Turn on "On the Bayati scale".', kind: 'pace', pat: 'arabi', bpm: 60, scale: true },
      { id: 'maqsum', t: 'مقسوم', d: 'For Egyptian songs.', kind: 'pace', pat: 'maqsum', bpm: 60 },
      { id: 'khaliji', t: 'خليجي', kind: 'pace', pat: 'khaliji', bpm: 60, optional: true },
    ],
    watch: ['Play قرار on the bass course shown for your tuning. Play the other strokes on string 3.', 'Count out loud.'],
    next: 'عربي and رومبا In time at 60.' },
  { title: 'Saba and Sikah: all 8 maqamat', ar: 'الصبا والسيكاه', time: 'Months 5–6',
    why: 'صبا and سيكاه come last in every course.',
    steps: [
      { id: 'saba', t: 'صبا scale, In time', d: 'صول♭ is finger 3 on string 3.', kind: 'lesson', song: 'maqamat', ver: 'saba', need: 'time' },
      { id: 'sikah', t: 'سيكاه scale, In time', d: 'Starts and ends on a half-flat.', kind: 'lesson', song: 'maqamat', ver: 'sikah', need: 'time' },
      { id: 'all8', t: 'All 8 maqamat In time', kind: 'all8' },
    ],
    watch: ['Listen first, then play: the half-flats are found by ear.'],
    next: 'All 8 In time.' },
  { title: 'First taqsim phrases', ar: 'أول جمل التقاسيم', time: 'From month 6',
    why: 'Taqsim is not in beginner courses; teachers start by copying short phrases in a maqam you know.',
    steps: [
      { id: 'phr1', t: 'Copy one short بياتي phrase', d: 'From a بياتي song you know or a recording: sing it, then play it.', kind: 'manual' },
      { id: 'phr2', t: 'Copy three phrases and join two', kind: 'manual' },
      { id: 'free', t: 'Play your copied phrases as a warm-up', d: 'In order, slowly. Free improvising comes later.', kind: 'manual' },
    ],
    watch: ['Play what you can sing.'],
    next: 'A teacher’s ear helps most here. Share a take.' },
];

export function createPath({ $, el, store, prog, pickVersion, openLesson, openPace, go, toast, howto, openHowto }) {
  const cur = () => Math.max(0, Math.min(STAGES.length - 1, store.get('path.stage', 0)));
  let view = null;
  const ticks = () => store.get('path.ticks', {});

  function lessonOk(s, need) {
    const song = SONGS.find((x) => x.id === s.song); if (!song) return false;
    const v = s.ver ? song.versions.find((x) => x.id === s.ver) : pickVersion(song);
    const p0 = v && v.passes[0]; if (!p0) return false;
    const ok = (l) => (need === 'slow' ? (prog.get(l, song, p0).slow || 0) >= 1 || prog.done(l, song, p0) : prog.done(l, song, p0));
    const n = linesOf(buildPass(p0).notes).length;
    return ok('all') || Array.from({ length: n }, (_, i) => i + 1).every(ok);
  }
  function paceOk(s) {
    return store.get('pace.hist', []).some((h) => h.pattern === s.pat && h.bpm >= s.bpm && h.score >= 85 &&
      (h.strings == null || h.strings >= 80) && (!s.scale || h.scale));
  }
  function tunedEver() {
    try { return Object.keys(localStorage).some((k) => k.startsWith('oudcoach.day.') && JSON.parse(localStorage.getItem(k) || '{}').tune); }
    catch (_) { return false; }
  }
  function done(s) {
    if (ticks()[s.id]) return true;
    if (s.kind === 'tune') return tunedEver();
    if (s.kind === 'pace') return paceOk(s);
    if (s.kind === 'lesson') return lessonOk(s, s.need);
    if (s.kind === 'all8') return SONGS.find((x) => x.id === 'maqamat').versions.every((v) => lessonOk({ song: 'maqamat', ver: v.id }, 'time'));
    return false;
  }
  function tick(s, on = true) { const t = ticks(); if (on) t[s.id] = Date.now(); else delete t[s.id]; store.set('path.ticks', t); }
  function open(s) {
    if (s.kind === 'tune') go('#/tuner');
    else if (s.kind === 'pace') {
      const tried = store.get('pace.hist', []).some((h) => h.pattern === s.pat);
      openPace({ pat: s.pat, scale: !!s.scale, mode: tried ? 'time' : 'watch', bpm: Math.min(s.bpm, Math.max(60, store.get('pace.bpm', 60))) });
    } else if (s.kind === 'lesson') openLesson(s.song, s.ver, s.need);
    else if (s.kind === 'all8') openLesson('maqamat', null, 'time');
  }
  const required = st => st.steps.filter(s => !s.optional);
  const stageDone = k => required(STAGES[k]).every(done);
  const ar = s => s.replace(/([؀-ۿ][؀-ۿ\s]*[؀-ۿ]|[؀-ۿ])/g, '<bdi class="ar">$1</bdi>');

  function launch(s) {
    if (s.kind === 'read') {
      const guide = howto(s.id);
      if (guide) openHowto(guide);
      if (!done(s)) { tick(s); render(); }
    } else if (s.kind === 'manual') {
      tick(s); render();
    } else open(s);
  }

  function render() {
    const current = cur();
    const shown = view ?? current;
    const stage = STAGES[shown];
    const items = required(stage);
    const completed = items.filter(done).length;
    const next = items.find(s => !done(s));
    const body = $('#pathBody');
    const detailsOpen = $('#pathSteps')?.open ?? false;
    body.replaceChildren();

    const card = el('section', 'path-recommendation');
    card.innerHTML = `<span class="path-stage-label">Stage ${shown + 1} of ${STAGES.length} · ${completed} of ${items.length} done</span>` +
      `<h1>${ar(stage.title)}</h1>`;
    const button = el('button', 'btn primary wide'); button.type = 'button';
    if (shown !== current) {
      card.append(el('p', '', ar(stage.why)));
      if (shown > current) {
        button.textContent = 'Make this my current stage';
        button.onclick = () => { store.set('path.stage', shown); view = null; render(); window.scrollTo(0, 0); };
      } else {
        button.textContent = 'Back to my current stage';
        button.onclick = () => { view = null; render(); window.scrollTo(0, 0); };
      }
    } else if (next) {
      const recommendation = el('div', 'path-next-step',
        `<small>Suggested next</small><strong>${ar(next.t)}</strong>${next.d ? `<p>${ar(next.d)}</p>` : ''}`);
      card.append(recommendation);
      // PATH_IN_TODAY: the next step is in Today's lesson (TODAY_FROM_PATH); here it starts straight away (critique-2 menus F6:
      // the page's only button was "Go to Today", a dead end back where he came from)
      recommendation.querySelector('small').textContent = 'Next · also in today’s lesson';
      button.className = 'btn primary wide'; button.textContent = 'Start this step';
      button.onclick = () => launch(next);
    } else if (current + 1 < STAGES.length) {
      card.append(el('p', '', `You’re ready for ${ar(STAGES[current + 1].title)}.`));
      button.textContent = 'Continue to the next stage';
      button.onclick = () => { store.set('path.stage', current + 1); view = null; render(); window.scrollTo(0, 0); };
    } else {
      card.append(el('p', '', 'You’ve completed the learning path. Return to Today for a fresh practice suggestion.'));
      button.textContent = 'Open Today';
      button.onclick = () => go('#/');   // TODAY_MERGED: the lesson plan page is Today now
    }
    card.append(button);
    body.append(card);

    const details = el('details', 'path-disclosure'); details.id = 'pathSteps'; details.open = detailsOpen;
    details.append(el('summary', '', 'All steps in this stage'),
      el('p', 'path-stage-label', `${stage.time} · ${ar(stage.why)}`));
    const list = el('div', 'ps-steps');
    stage.steps.forEach((s, i) => {
      const ok = done(s), isNext = shown === current && s === next;
      const row = el('div', 'ps-step' + (ok ? ' ok' : '') + (s.optional ? ' opt' : '') + (isNext ? ' next' : ''));
      const mark = el('button', 'ps-mark', ok ? '✓' : String(i + 1)); mark.type = 'button';
      const manual = Boolean(ticks()[s.id]);
      mark.setAttribute('aria-label', (manual ? 'Undo completion for ' : ok ? 'Completed ' : 'Mark complete: ') + s.t);
      mark.disabled = ok && !manual;
      // a tap on the number ticks the step by hand (for things the mic can't check); tap again to undo a hand tick
      mark.addEventListener('click', () => { const t = ticks(); if (t[s.id]) tick(s, false); else if (!ok) tick(s); render(); });
      // the whole rule paceOk() checks, so a tick is never a surprise (TODO C): strings count only where the trainer hears them
      const rule = ok ? '' : s.kind === 'pace' ? `Ticks itself at 85% on time${s.scale ? ' on the scale' : ''}, ${s.bpm} BPM or faster · strings 80% right`
        : s.kind === 'lesson' ? (s.need === 'slow' ? 'Ticks itself when Slowly is done' : 'Ticks itself when In time is passed')
          : s.kind === 'manual' ? 'Tap the number when you have done it' : '';
      const main = el('button', 'ps-main', `<b>${ar(s.t)}</b>${s.d ? `<small>${ar(s.d)}</small>` : ''}${rule ? `<small class="ps-rule">${rule}</small>` : ''}${s.optional ? '<small class="ps-optional">optional</small>' : ''}`);
      main.type = 'button';
      row.append(mark, main);
      const hk = howto(s.id);                     // a short sourced guide for this step (js/howto.js)
      if (s.kind === 'read') {
        // a reading step: the guide is the step, and opening it ticks it
        main.insertAdjacentHTML('beforeend', '<i class="ps-go">›</i>');
        main.addEventListener('click', () => launch(s));
      } else {
        if (hk && hk.length) { const h = el('button', 'ps-how', 'How'); h.type = 'button'; h.setAttribute('aria-label', 'How to do this'); h.addEventListener('click', () => openHowto(hk)); row.append(h); }
        if (s.kind === 'manual') main.addEventListener('click', () => toast('Tap the number on the left when you have done it.'));
        else { main.insertAdjacentHTML('beforeend', '<i class="ps-go">›</i>'); main.addEventListener('click', () => open(s)); }
      }
      list.append(row);
    });
    details.append(list,
      el('div', 'ps-watch', `<b>Watch for</b><ul>${stage.watch.map(x => `<li>${ar(x)}</li>`).join('')}</ul>`),
      el('p', 'ps-next', `<b>Ready to move on?</b> ${ar(stage.next)}`));
    body.append(details);

    const stages = $('#pathStages'), choices = $('#pathStageList');
    choices.replaceChildren();
    STAGES.forEach((item, i) => {
      const choice = el('button', 'path-stage-choice',
        `<span>${i + 1}. ${ar(item.title)}</span><small>${i === current ? 'Current' : stageDone(i) ? 'Done' : ''}</small>`);
      choice.type = 'button';
      choice.setAttribute('aria-pressed', String(i === shown));
      if (i === current) choice.setAttribute('aria-current', 'step');
      choice.onclick = () => { view = i; stages.open = false; render(); window.scrollTo(0, 0); };
      choices.append(choice);
    });
  }

  // PATH_IN_TODAY (the owner: "Daily and your path I agree"): Today shows the path's next step and opens it; this screen
  // keeps the map (the stage, its steps, the other stages) and points to Today
  function nextInfo() {
    const current = cur(), stage = STAGES[current], items = required(stage);
    return { n: current + 1, total: STAGES.length, title: stage.title, next: items.find((x) => !done(x)) || null, last: current + 1 >= STAGES.length };
  }
  function launchNext() {
    const i = nextInfo();
    if (i.next) launch(i.next);
    else if (!i.last) store.set('path.stage', cur() + 1);
    else go('#/path');
  }
  // TODAY_FROM_PATH (2026-12-12, teaching critique F2: "Today follows the path"): the next unfinished steps of the current
  // stage that Today's lesson can run (a lesson on a song or scale, or the risha trainer), in the stage's order; the stage's
  // maqam is the first scale step of the stage (the one not yet done first), so Today names one maqam, the stage's own
  // (first-week critique F4/fix 5: "How to sit and hold" is step 1 on day 1) a reading step comes with them and does not count
  function nextSteps(n = 2) {
    const stage = STAGES[cur()], out = []; let k = 0;
    for (const s of required(stage)) {
      if (done(s) || !['lesson', 'pace', 'read'].includes(s.kind)) continue;
      if (s.kind !== 'read') { if (k >= n) break; k++; }
      out.push(s);
    }
    return out;
  }
  function stageMaqam() {
    const scales = STAGES[cur()].steps.filter((s) => s.song === 'maqamat' && s.ver);
    return (scales.find((s) => !done(s)) || scales[0] || {}).ver || null;
  }
  const stepById = (id) => STAGES.flatMap((st) => st.steps).find((s) => s.id === id);
  return { nextInfo, launchNext, nextSteps, stageMaqam, openStep: (id) => { const s = stepById(id); if (s) launch(s); }, stepDone: (id) => { const s = stepById(id); return !!(s && done(s)); }, render: () => {
    view = null;
    $('#pathStages').open = false;
    const details = $('#pathSteps'); if (details) details.open = false;
    render();
  } };
}
