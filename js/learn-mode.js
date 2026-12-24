// TWO PATHS (the owner, 2026-12-06): "Many people want to learn Oud by hearing, سماعي, and some people want to learn it by
// notes ... The person at first chooses what he wants ... and then you adjust his today plan ... both of the persons need to
// know the maqams really well ... they should be able to train on them basically daily ... the basic maqams at first ...
// the person who want to hear it by listening, you ask him with real songs. So it's from this maqam ... you play him a
// recording ... and tell him to try to make the notes based on his hearing ... And the other player just learns it by
// memorizing the notes and playing them." (lead/OWNER-TWO-PATHS.md)
//
// The learner's choice is stored as 'learnMode' ('ear' or 'notes'; unset until he picks). Today's lesson keeps its steps
// (lesson-plan.js, the second builder's); this module adds the maqam of the day to both plans and, for 'ear', turns the
// song's steps into hear-then-find steps. The 'ear' step is the app's own By ear mode in Slowly (the line plays first,
// names hidden, a note shows itself after three tries).

import { maybeMaqam } from './notes.js';
// the 8 maqamat in the order beginner courses teach them (js/songs/maqamat.js); the first four are the basic ones
export const MAQAM_ORDER = ['ajam', 'nahawand', 'rast', 'bayati', 'kurd', 'hijaz', 'saba', 'sikah'];
export const MAQAM_NAME = { ajam: 'Ajam', nahawand: 'Nahawand', rast: 'Rast', bayati: 'Bayati', kurd: 'Kurd', hijaz: 'Hijaz', saba: 'Saba', sikah: 'Sikah' };
export const MAQAM_AR = { ajam: 'عجم', nahawand: 'نهاوند', rast: 'راست', bayati: 'بياتي', kurd: 'كرد', hijaz: 'حجاز', saba: 'صبا', sikah: 'سيكاه' };
const BASIC = 4;

// "Bayati on Re" -> 'bayati'; a song without a known maqam -> null
export function maqamOf(song) {
  const m = /^\s*([A-Za-z']+)/.exec(song?.maqam || '');
  const id = m && m[1].toLowerCase().replace(/[^a-z]/g, '');
  return id && MAQAM_ORDER.includes(id) ? id : null;
}

// the maqam of the day: the goal song's maqam until its scale is learned, then the basic maqams in turn until each is
// learned (a clean In time take of its first line), then all eight in turn, one a day
export function maqamOfDay({ song, learned, day }) {
  const own = maqamOf(song);
  if (own && !learned(own)) return own;
  const open = MAQAM_ORDER.slice(0, BASIC).filter((m) => !learned(m));
  const pool = open.length ? open : MAQAM_ORDER.filter((m) => !learned(m)).length ? MAQAM_ORDER.filter((m) => !learned(m)) : MAQAM_ORDER;
  return pool[day % pool.length];
}

export const dayNumber = (d = new Date()) => Math.floor((d - new Date(2026, 0, 1)) / 864e5);

// Today's steps for this learner. items: planLesson's steps (warm-up first, then the song's line steps).
export function planWithMode(items, { mode, song, learned, yesterday = null }) {
  if (!mode) return items;
  const mq = maqamOfDay({ song, learned, day: dayNumber() });
  const name = MAQAM_NAME[mq];
  const scale = { song: 'maqamat', version: mq, pass: mq };
  const own = maqamOf(song) === mq, maybe = maybeMaqam(song);   // MAYBE (js/notes.js): "may be in"
  const warm = items.filter((it) => it.song === 'warmups' || it.song === 'hardnotes' || it.version === 'hard');
  const songSteps = items.filter((it) => !warm.includes(it));
  const add = (src, m, section, title, reason, minutes) => ({ ...src, mode: m, section, title, reason, minutes, learnMode: mode });
  const maqamSteps = mode === 'ear'
    ? [add(scale, 'listen', 1, `Hear the maqam: ${name}`, own ? (maybe ? `${song.title} may be in ${name}. Listen to how it rises and how it feels.` : `${song.title} is in ${name}: every note of it comes from these.`) : 'Listen to how it rises and how it feels.', 1),
      add(scale, 'ear', 1, `Find ${name} by ear`, 'It plays the first four notes; find them on your oud.', 2)]
    : [add(scale, 'slow', 1, `Maqam of the day: ${name}`, own ? `${song.title} ${maybe ? 'may be' : 'is'} in ${name}: learn its notes first.` : 'Its first four notes, with string and finger.', 2)];
  // MAQAM_QUIZ: both paths end the maqam part with the ear quiz ("which maqam is this?")
  maqamSteps.push(add(scale, 'quiz', 1, `Know ${name} by ear`, 'Five short phrases: which maqam is it?', 2));
  // TOMORROW_MEMORY (the design: "yesterday's line comes back first, from memory"): before today's song steps, the line he
  // played clean on an earlier day; by notes only its first note shows, by ear he hears it once and plays it
  const todayLine = songSteps.find((it) => typeof it.section === 'number')?.section;
  const y = yesterday && songSteps.find((it) => it.song === yesterday.song && it.version === yesterday.version && it.pass === yesterday.pass)
    && yesterday.line !== todayLine ? yesterday : null;
  const fromMemory = y ? [add({ song: y.song, version: y.version, pass: y.pass }, mode === 'ear' ? 'ear' : 'slow', y.line, 'Yesterday’s line from memory',
    mode === 'ear' ? `Line ${y.line}: hear it once, then play it.` : `Line ${y.line}: only its first note shows. Peek if you must.`, 2)] : [];
  if (fromMemory[0]) fromMemory[0].memory = 'all';
  if (mode === 'notes') {
    // REMEMBER_IT as a step (the design 4.2: "the same line again with every other note hidden"): after the line's Slowly step
    const out = [];
    for (const it of songSteps) { out.push(it); if (it.mode === 'slow' && typeof it.section === 'number') out.push({ ...add(it, 'slow', it.section, `Remember line ${it.section}`, 'The same line, every other note hidden: play it from memory.', 2), memory: 'half' }); }
    return [...warm, ...maqamSteps, ...fromMemory, ...out];
  }
  // BY EAR: the song by hearing. Hear the line (the recording when the version has one), find it by ear, then play it
  // with the song; the note-by-note Slowly step becomes the by-ear step
  const line = songSteps.find((it) => typeof it.section === 'number')?.section || 1;
  const goal = songSteps[0] ? { song: songSteps[0].song, version: songSteps[0].version, pass: songSteps[0].pass } : null;
  if (!goal) return [...warm, ...maqamSteps];
  const tail = songSteps.filter((it) => it.mode === 'time');
  return [...warm, ...maqamSteps, ...fromMemory,
    add(goal, 'listen', line, `Hear line ${line}`, own || !maqamOf(song) ? 'The real recording. Listen two or three times; hum it if you can.' 
      : maybe ? `The real recording. It may be in ${MAQAM_NAME[maqamOf(song)]}. Listen two or three times; hum it if you can.` : `The real recording. It is in ${MAQAM_NAME[maqamOf(song)]}: all its notes come from that maqam.`, 1),
    add(goal, 'ear', line, `Find line ${line} by ear`, 'It plays the line; you find it on your oud. Help is below the notes.', 3),
    ...tail.map((it) => ({ ...it, learnMode: mode, title: it.title.replace('Play your song in time', 'Play it with the song') }))];
}

export const learnModeLabel = (mode) => (mode === 'ear' ? 'By ear · سماعي' : mode === 'notes' ? 'By notes' : 'Not chosen yet');
