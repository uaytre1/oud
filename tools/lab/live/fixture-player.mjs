// A stand-in for the live ear (js/live-feedback.js): plays one recorded event list into a screen, so a screen can be built and
// tested without a microphone. Same calls, same events. The ids of the events are the ids the screen itself asked with.
//   const ear = fixtureEar(fixtures.takes.find((t) => t.name === 'wrong-note')); ear.on((e) => ...); ear.open(); ear.ask({ id, notes });
// run(ms) steps it by hand (tests); without run it uses the page's own timers at `speed`. ear.calls keeps what the screen told it.
export function fixtureEar(take, { speed = 1, auto = true } = {}) {
  const subs = new Set(), calls = [], ids = []; let i = 0, clock = 0, started = false, timer = null, last = 0;
  const theirs = [...new Set(take.events.map((e) => e.ask).filter(Boolean))];
  const send = () => { while (i < take.events.length && take.events[i].at <= clock + 1e-9) { const e = take.events[i++]; const k = theirs.indexOf(e.ask), out = { ...e, ask: k < 0 ? null : ids[k] ?? e.ask }; for (const f of [...subs]) f(out); } };
  const beat = () => { const t = performance.now(); clock += (t - last) / 1000 * speed; last = t; send(); timer = i < take.events.length ? setTimeout(beat, 16) : null; };
  return {
    calls, now: () => clock, done: () => i >= take.events.length,
    on(f) { subs.add(f); return () => subs.delete(f); },
    open() { calls.push(['open', clock]); if (!started) { started = true; last = typeof performance === 'undefined' ? 0 : performance.now(); if (auto) beat(); } },
    shut() { calls.push(['shut', clock]); clearTimeout(timer); timer = null; },
    ask(a) { calls.push(['ask', clock, a.id]); ids.push(a.id); }, unask() { calls.push(['unask', clock]); },
    playback(p) { calls.push(['playback', clock, p]); },
    run(ms) { clock += ms / 1000; send(); },
  };
}
