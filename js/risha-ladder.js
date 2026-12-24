// COUNT TO EIGHT (orders 219 to 221, 236 and 253, December 2026; a teacher at an oud shop showed it to the owner): one familiar way
// across the strings, and only the number of strokes changes. He counts to eight going out and to eight coming back. Going out EVERY
// count, the eighth too, gets the strokes he chose; coming back every count gets one, the first of them on the note where he turned.
// Three strokes on eight notes: 24 out and 8 back. Three ways: a maqam of the app, the open strings, eight notes from a chosen start.
// This file has no screen and no sound: routes, rounds, times and the practice clock (tools/ci/unit/risha-ladder.test.mjs).
// Practice only: nothing here listens, grades, or says which way the risha moves. The screen: js/risha-ladder-view.js.
export const RISHA_LADDER = {
  ON: true,           // off: no tile in Practice, no screen, #/eight opens Today as any unknown address does
  PACE: 80, PACE_MIN: 30, PACE_MAX: 160,   // strokes a minute; the same in every round (more strokes = a longer round, never a faster one)
                      // 160: measured 23 December on every route: up to here no stroke is lost or more than 4 dB quieter than its note usually is; at 180 and up the ring covers some picks
  EIGHT: 8,
  REST: 3,            // ticks between the end of the way home and the next round, at the same pace (the owner, 24 December: "it should tick 3 times rather than start automatically"); 0 = straight on, as in build 945
  STEP: { 0: 0, 1: 2, 2: 3, 3: 3, 4: 5 },  // half steps over the open string in the free route, by the app's finger rule (js/notes.js): three half steps = finger 2. The shop teacher takes finger 3 or 2 for the SAME note, so both are 3
};
export const ROUNDS = [1, 2, 3, 4];
export const STROKES = [...ROUNDS, 8];   // what the screen offers (his teacher named no highest)
const NAMES = ['دو', 'دو♯', 'ري', 'مي♭', 'مي♮', 'فا', 'فا♯', 'صول', 'لا♭', 'لا', 'سي♭', 'سي♮'];
export const nameAt = (midi) => NAMES[((Math.round(midi) % 12) + 12) % 12];

// ---------------------------------------------------------------- the routes
// Strings as the hand meets them: from the thick one on top to the floor. الشرارة (number 0) lies below string 1.
export const topToFloor = (strings) => [...strings].sort((a, b) => b.n - a.n);
const stop = (string, finger, midi, ar, more = {}) => ({ string, finger, midi, ar, unsure: false, ...more });
// A route has its way out and its way home, each a list of notes in the order they are played. Home starts on the note where out ended.
const back = (id, title, out, more = {}) => ({ id, title, ok: true, why: '', out, home: [...out].reverse(), ...more });
const closed = (id, why) => ({ id, ok: false, why, out: [], home: [] });

export function openRoute(strings) { return back('open', 'Open strings', topToFloor(strings).map((s) => stop(s.n, 0, s.midi, s.ar))); }
// Eight counts on open strings in his own order: string numbers, a string may come again. No order is suggested: his teacher gave none.
export function openEight(strings, numbers) {
  const got = numbers.filter((n) => n != null);
  if (numbers.length !== RISHA_LADDER.EIGHT || got.length !== RISHA_LADDER.EIGHT) return closed('open8', `${got.length} of ${RISHA_LADDER.EIGHT} strings chosen.`);
  const S = numbers.map((n) => strings.find((s) => s.n === n)), no = S.findIndex((s) => !s);
  return no >= 0 ? closed('open8', `This oud has no string ${numbers[no]}.`) : back('open8', 'Open strings, my order', S.map((s) => stop(s.n, 0, s.midi, s.ar)));
}

// A scale of the app (js/songs/maqamat.js): the first two lines are the way out, the other two the way home AS WRITTEN. Home is never
// made by turning the way out around: Nahawand and Rast come home on سي♭.
// The fingers are the app's own (js/notes.js).
export const scales = (maqamat) => maqamat.versions.map((v) => ({ id: v.id, name: v.name }));
export function scaleRoute(maqamat, notes, id = 'bayati') {
  const v = maqamat.versions.find((x) => x.id === id); if (!v) return closed(id, 'There is no such scale.');
  const of = (k) => { const n = notes[k]; return stop(n.string, n.finger, n.midi, n.ar, { key: k }); };
  return { id, title: v.name, maqam: v.name, ok: true, why: '', out: [...v.lines[0], ...v.lines[1]].map(of), home: [...v.lines[2], ...v.lines[3]].map(of) };
}

// The free route over the whole oud, as in his example: the thick sixth string open only, then open and two fingers on each string.
export function wholeOud(strings) {
  const S = topToFloor(strings), six = S.some((s) => s.n >= 6), o = [];
  for (const s of S) for (const f of six && s.n >= 6 ? [0] : [0, 1, 2]) o.push(stop(s.n, f, s.midi + RISHA_LADDER.STEP[f], f ? nameAt(s.midi + RISHA_LADDER.STEP[f]) : s.ar));
  return o;
}
export const placeName = (s) => `string ${s.string} ${s.finger ? 'finger ' + s.finger : 'open'}`;
// Every note must sound higher than the one before; where it does not, that start is closed and says why. Nothing is moved to make it fit.
export function whyNot(stops) {
  if (stops.length !== RISHA_LADDER.EIGHT) return `Only ${stops.length} notes from here to the last string; the drill needs ${RISHA_LADDER.EIGHT}.`;
  for (let i = 1; i < stops.length; i++) {
    const a = stops[i - 1], b = stops[i], d = b.midi - a.midi;
    if (d < 0.2) return `On your oud ${placeName(b)} sounds ${d > -0.2 ? 'the same as' : 'lower than'} ${placeName(a)}, so the notes would not keep rising.`;
  }
  return '';
}
export function starts(strings) {
  const all = wholeOud(strings);
  return all.map((s, i) => { const eight = all.slice(i, i + RISHA_LADDER.EIGHT), why = whyNot(eight); return { index: i, stop: s, ok: !why, why }; });
}
export function eightFrom(strings, index) {
  const all = wholeOud(strings), eight = all.slice(index, index + RISHA_LADDER.EIGHT), why = index >= 0 && index < all.length ? whyNot(eight) : 'There is no such place on this oud.';
  return why ? closed('eight', why) : back('eight', 'Eight notes', eight);
}
// Eight places given one by one ([{ string, finger }]); the strings must be on this oud.
export function eightPlaces(strings, places) {
  if (places.length !== RISHA_LADDER.EIGHT) return closed('eight', `${places.length} places given; the drill needs ${RISHA_LADDER.EIGHT}.`);
  const o = [];
  for (const p of places) {
    const s = strings.find((x) => x.n === p.string);
    if (!s) return closed('eight', `This oud has no string ${p.string}.`);
    if (RISHA_LADDER.STEP[p.finger] == null) return closed('eight', `There is no finger ${p.finger}.`);
    const m = s.midi + RISHA_LADDER.STEP[p.finger]; o.push(stop(s.n, p.finger, m, p.finger ? nameAt(m) : s.ar));
  }
  const why = whyNot(o); return why ? closed('eight', why) : back('eight', 'Eight notes', o);
}
// The shop teacher's way, only when chosen: finger 3 instead of 2 going out, finger 2 coming back, the same note. Which notes he meant
// is not confirmed, so all that the app gives to finger 2 are taken and marked unsure. The pitch never moves.
export const thirdOut = (route) => ({ ...route, out: route.out.map((s) => (s.finger === 2 ? { ...s, finger: 3, unsure: true } : s)) });

// ---------------------------------------------------------------- the rounds
// One list of strokes for the sound, the lit note and the two counters: count of the way (1 to 8) and stroke of the count (1 to k).
// at = the place on the board, counted from where he starts; home count 1 is the same place as the last count out.
export function round(route, k) {
  const o = [], n = route.out.length;
  const put = (leg, s, i, times) => { for (let j = 1; j <= times; j++) o.push({ round: k, leg, count: i + 1, counts: n, at: leg === 'out' ? i : n - 1 - i, strike: j, of: times, string: s.string, midi: s.midi, ar: s.ar, finger: s.finger }); };
  route.out.forEach((s, i) => put('out', s, i, k));
  route.home.forEach((s, i) => put('home', s, i, 1));
  if (o.length) { o[0].first = true; o[o.length - 1].last = true; }
  return o;
}
// One round, then its ticks: { rest: 1, 2, 3 } take a stroke's time each and are clicked, not plucked
export const withRest = (events, ticks = RISHA_LADDER.REST) => (events.length ? [...events, ...Array.from({ length: ticks }, (_, i) => ({ rest: i + 1, rests: ticks }))] : events);
export const rounds = (route, list = ROUNDS) => list.flatMap((k) => round(route, k)).map((e, i) => ({ ...e, i }));
export const pulse = (pace) => 60 / Math.max(RISHA_LADDER.PACE_MIN, Math.min(RISHA_LADDER.PACE_MAX, pace));
export const timed = (events, pace) => events.map((e, i) => ({ ...e, t: i * pulse(pace), dur: pulse(pace) }));

// ---------------------------------------------------------------- the practice clock
// now(): seconds on the audio clock. sound.play(list, t0): list = [{ t, dur, midi, string }] with t from 0; sound.stop().
// Pause keeps the place to the stroke: going on starts with the first stroke that has not sounded, also in the middle of a group.
// lead(): seconds before the first stroke (a count-in). look(lag): lag = how much later than the clock the sound is heard.
export function createPractice({ now, sound, lead = () => 0.12, loops = 24 }) {
  const P = { list: [], pace: RISHA_LADDER.PACE, loop: false, playing: false, next: 0, t0: 0, from: 0, size: 0 };
  const due = (j) => P.t0 + (j - P.from) * pulse(P.pace);
  const passed = (lag = 0) => { if (!P.playing) return P.next; return Math.max(P.from, Math.min(P.list.length, P.from + Math.floor((now() - lag - P.t0) / pulse(P.pace) + 1e-6) + 1)); };   // how many strokes have begun
  const send = (at) => { P.from = P.next; P.t0 = at; P.playing = true; sound.play(timed(P.list.slice(P.next), P.pace), at); };
  const api = {
    state: P,
    load(events, { loop = false } = {}) { api.pause(); P.size = events.length; P.loop = loop; P.list = loop ? Array.from({ length: loops }, () => events).flat() : events; P.next = 0; },
    play() { if (P.playing || !P.list.length) return; if (P.next >= P.list.length) { P.next = 0; } send(now() + lead()); },
    pause() { if (!P.playing) return; P.next = passed(); P.playing = false; sound.stop(); },
    toStart() { const was = P.playing; api.pause(); P.next = 0; if (was) api.play(); },
    // a new pace takes over at the next stroke, which keeps its moment; strokes are neither lost nor played twice
    setPace(v) {
      const p = Math.max(RISHA_LADDER.PACE_MIN, Math.min(RISHA_LADDER.PACE_MAX, v)); if (p === P.pace) return;
      if (!P.playing) { P.pace = p; return; }
      const n = passed(), at = Math.max(now() + 0.02, due(n)); sound.stop(); P.next = n; P.pace = p; if (n < P.list.length) send(at); else P.playing = false;
    },
    // the stroke sounding now (-1 before the first); ended = the last one has rung for its own length
    look(lag = 0) {
      const n = passed(lag), i = n - 1, ended = P.playing && now() - lag >= due(P.list.length);
      if (ended) { P.playing = false; P.next = P.list.length; }
      return { i, event: i >= 0 ? P.list[i] : null, coming: P.list[Math.min(n, P.list.length - 1)] || null, pass: P.size && i >= 0 ? Math.floor(i / P.size) : 0, ended, playing: P.playing };
    },
  };
  return api;
}
