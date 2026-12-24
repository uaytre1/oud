// COUNT TO EIGHT, the screen (#/eight; the exercise itself: js/risha-ladder.js, its switch RISHA_LADDER.ON). Built from the app's own
// parts: the trainer's exercise button and segments, the lesson's note chips, big note and neck, one brass button at the foot.
// Both halves are in view, each a line of its own read from right to left with ITS first note at the right (order 236: in Bayati
// both begin on ري). It plays and shows; it needs no microphone and judges nothing.
import { arNotes, noteHTML } from './note-name.js';
import { RISHA_LADDER, STROKES, openRoute, scales, scaleRoute, eightFrom, starts, thirdOut, round, withRest, pulse, createPractice } from './risha-ladder.js';

const FIRST = { drill: 'scale', scale: 'bayati', start: null, k: 3, pace: RISHA_LADDER.PACE, third: 0 };   // his exercise: Bayati on ري, three strokes
const COUNT_IN = 4, LONG = 2400;   // clicks before the first stroke, as in the trainer; strokes in one go (half an hour at 80), then it stops by itself
const each = (k) => (k === 1 ? '1 stroke each' : `${k} strokes each`);

// o: { el, store, strings(), notes, maqamat, where, sf, neckSVG, now(), lag(), play(list, t0), stop(), click(at, accent), ready(), back() }
export function mountRishaLadder(o) {
  const { el, store } = o, seg = (name, items) => `<div class="seg" role="group" aria-label="${name}">${items.map(([v, t]) => `<button type="button" data-v="${v}">${t}</button>`).join('')}</div>`;
  const leg = (way, t) => `<div class="ei-leg" data-way="${way}"><div class="ei-h"><b>${t}</b><span></span><i></i></div><div class="ei-row" role="list" aria-label="${t}"></div></div>`;
  const tile = el('button', 'px-tile ei-tile', '<span class="px-ic" aria-hidden="true"><svg class="dic" viewBox="0 0 32 32" aria-hidden="true"><circle class="f" cx="16" cy="9" r="6"/><circle cx="16" cy="9" r="6"/><circle class="f" cx="16" cy="22" r="7"/><circle cx="16" cy="22" r="7"/></svg></span><span><b>Count to eight</b><small></small></span>');
  tile.type = 'button'; tile.id = 'goEight'; tile.addEventListener('click', o.open);
  document.querySelector('#goRisha').before(tile);
  const scr = el('section', 'screen', `<header class="bar"><button class="icon-btn" data-back type="button" aria-label="Back">‹</button><div class="bar-title">Count to eight</div><span class="icon-btn"></span></header>
  <div class="wrap ec-wrap ei-wrap">
    <button class="pace-pick" type="button" aria-expanded="false"><span><b></b><small></small></span><i>Change ▾</i></button>
    <div class="ei-fold" hidden>${seg('Exercise', [['scale', 'Maqam'], ['open', 'Open strings'], ['eight', 'Eight notes']])}<select></select>
      <label class="pill-row"><input type="checkbox"><span><b>Finger 3 going out</b><small>The shop teacher’s way: finger 3 instead of 2, same note. Which notes he meant is a guess.</small></span></label></div>
    <div class="ei-strokes"><span class="seg-label">Strokes</span>${seg('Strokes on each note going out', STROKES.map((k) => [k, k]))}</div>
    ${leg('out', 'Out')}${leg('home', 'Back')}
    <div class="ei-now"><div class="big-note"></div><div><b></b><span class="ei-pips" aria-hidden="true"></span></div></div>
    <div class="neck"></div>
    <div class="actions"><button class="btn second" type="button" aria-label="Slower">−10</button><output></output><button class="btn second" type="button" aria-label="Faster">+10</button><button class="btn primary huge" type="button"></button></div>
  </div>`);
  scr.id = 'eightView'; scr.hidden = true; document.querySelector('#paceView').after(scr);
  const $ = (q) => scr.querySelector(q), [less, more] = scr.querySelectorAll('.actions .second'), go = $('.primary'), pick = $('.pace-pick'), fold = $('.ei-fold'), sel = $('select'), third = $('input');
  const st = { ...FIRST, ...store.get('eight', {}) }; if (!STROKES.includes(st.k)) st.k = FIRST.k;
  // the ticks between two rounds are fed a few seconds ahead, as the plucks are; Stop and a new pace silence both
  let feeding = 0;
  const sound = {
    play(list, t0) {
      const ticks = list.filter((e) => e.rest); let k = 0;
      const feed = () => { while (k < ticks.length && t0 + ticks[k].t < o.now() + 4) { o.click(t0 + ticks[k].t, ticks[k].rest === 1); k++; } feeding = k < ticks.length ? setTimeout(feed, 1000) : 0; };
      o.play(list.filter((e) => !e.rest), t0); feed();
    },
    stop() { clearTimeout(feeding); o.stop(); },
  };
  const P = createPractice({ now: o.now, sound, lead: () => 0.15 + COUNT_IN * pulse(P.state.pace) });
  let route, last = '', drawn = '', frame = 0, turn = 0;
  P.setPace(st.pace);

  const title = () => (st.drill === 'open' ? 'Open strings' : st.drill === 'eight' ? 'Eight notes' : scaleName(route));
  const scaleName = (r) => (/ on /.test(r.title) ? r.title : `${r.title.split(' ')[0]} on ${arNotes(r.out[0].ar)}`);
  const press = (box, v) => box.querySelectorAll('button').forEach((b) => { b.classList.toggle('on', b.dataset.v === String(v)); });
  function options(S) {
    const opt = (v, t, on, off) => { const p = new Option(t, v, false, on); p.disabled = !!off; return p; };
    sel.hidden = st.drill === 'open'; sel.setAttribute('aria-label', st.drill === 'eight' ? 'Start from' : 'Maqam');
    if (st.drill === 'scale') sel.replaceChildren(...scales(o.maqamat).map((x) => opt(x.id, scaleName(scaleRoute(o.maqamat, o.notes, x.id)), x.id === st.scale)));
    if (st.drill === 'eight') sel.replaceChildren(...starts(S).map((x) => opt(x.index, `Start: ${o.where(x.stop)} (${arNotes(x.stop.ar)})${x.ok ? '' : /^Only/.test(x.why) ? ' · too few notes left' : ' · not on this tuning'}`, x.index === st.start, !x.ok)));
  }
  function load() {
    const S = o.strings();
    if (st.drill === 'open') route = openRoute(S);
    else if (st.drill === 'eight') { const all = starts(S); if (!all[st.start]?.ok) st.start = (all.find((x) => x.ok) || all[0]).index; route = eightFrom(S, st.start); }
    else { route = scaleRoute(o.maqamat, o.notes, st.scale); if (!route.ok) route = scaleRoute(o.maqamat, o.notes, st.scale = FIRST.scale); }
    const two = (st.drill === 'eight' || st.scale === 'bayati' && st.drill === 'scale') && route.out.some((s) => s.finger === 2);   // he said it of Bayati and of his eight notes
    third.closest('label').hidden = !two; third.checked = !!st.third; if (two && st.third) route = thirdOut(route);
    const list = withRest(round(route, st.k)); P.load(list, { loop: true, loops: Math.max(1, Math.ceil(LONG / Math.max(1, list.length))) });
    options(S); press(fold.querySelector('.seg'), st.drill); press($('.ei-strokes'), st.k);
    const n = route.out.length; pick.querySelector('b').textContent = title(); pick.querySelector('small').textContent = `Count to ${n} going out, ${n} coming back`;
    tile.querySelector('small').textContent = `${title()} · ${each(st.k)}`;
    for (const way of ['out', 'home']) {
      const box = $(`[data-way=${way}]`); box.querySelector('span').textContent = each(way === 'out' ? st.k : 1);
      box.querySelector('.ei-row').replaceChildren(...route[way].map((s) => { const c = el('div', 'chip', `<span class="ar">${noteHTML(s.ar)}</span><span class="sf">${o.sf(s).split('·').join('<br>')}</span>`); c.setAttribute('role', 'listitem'); c.setAttribute('aria-label', `${s.ar}, ${o.where(s)}`); return c; }));
    }
    pace(); last = drawn = ''; show();
  }
  function pace() { const v = P.state.pace; $('output').innerHTML = `<b>${v}</b> BPM`; less.disabled = v <= RISHA_LADDER.PACE_MIN; more.disabled = v >= RISHA_LADDER.PACE_MAX; }
  // what is lit: the count (its chip, the big note, the neck) and the stroke of the count (the bars beside the note)
  function show() {
    const l = P.look(P.state.playing ? o.lag() : 0), rest = l.event?.rest || 0, e = rest ? P.state.list[0] : l.event || P.state.list[0]; if (!e) return l;   // while it ticks, the first note is shown already
    const ready = l.playing && l.i < 0 ? Math.min(COUNT_IN, Math.max(1, Math.ceil((P.state.t0 - o.now() + o.lag()) / pulse(P.state.pace)))) : 0;
    const key = `${l.i} ${l.playing} ${ready}`; if (key === last) return l; last = key;
    scr.classList.toggle('practising', l.playing); go.classList.toggle('stop', l.playing); go.textContent = l.playing ? '■ Stop' : '▶ Start';
    const place = `${e.leg} ${e.count} ${l.playing && !rest}`;
    if (place !== drawn) {
      drawn = place;
      for (const way of ['out', 'home']) {
        const box = $(`[data-way=${way}]`), on = way === e.leg;
        box.querySelector('i').textContent = on && l.playing && !rest ? `${e.count} of ${e.counts}` : '';
        [...box.querySelectorAll('.chip')].forEach((c, i) => { const now = on && i === e.count - 1; c.classList.toggle('now', now); if (now) c.setAttribute('aria-current', 'step'); else c.removeAttribute('aria-current'); });
      }
      const s = route[e.leg][e.count - 1];
      $('.big-note').innerHTML = noteHTML(s.ar); $('.ei-now b').textContent = o.where(s); $('.neck').innerHTML = o.neckSVG(s);
    }
    const pips = $('.ei-pips'); pips.dataset.ready = rest ? `Ready ${rest}` : ready ? `Ready ${COUNT_IN + 1 - ready}` : '';
    pips.replaceChildren(...Array.from({ length: ready || rest ? 0 : e.of }, (_, i) => el('i', l.playing && i < e.strike ? 'on' : '')));
    return l;
  }
  const tick = () => { frame = show().playing ? requestAnimationFrame(tick) : 0; };
  async function start() {
    const mine = ++turn; go.disabled = true;
    try { await o.ready(); } catch (_) { /* the simpler oud sound plays */ } finally { go.disabled = false; }
    if (mine !== turn || scr.hidden) return;   // he left, or tapped something else, while the sound was loading
    fold.hidden = true; pick.setAttribute('aria-expanded', 'false');
    P.play(); for (let i = 0; i < COUNT_IN; i++) o.click(P.state.t0 - (COUNT_IN - i) * pulse(P.state.pace), i === 0);
    if (!frame) tick();
  }
  // Stop goes back to the first note: he always begins on it
  function stop() { turn++; if (P.state.playing) P.pause(); P.toStart(); last = ''; show(); }
  const save = () => store.set('eight', { ...st, pace: P.state.pace });   // his choice, kept for the next time
  const change = (what) => { const was = P.state.playing; stop(); what(); load(); save(); if (was) start(); };
  function faster(d) { const wait = P.state.playing && P.look().i < 0; if (wait) stop(); P.setPace(P.state.pace + d); save(); pace(); if (wait) start(); }
  $('[data-back]').addEventListener('click', o.back);
  pick.addEventListener('click', () => { fold.hidden = !fold.hidden; pick.setAttribute('aria-expanded', String(!fold.hidden)); });
  fold.querySelector('.seg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) change(() => { st.drill = b.dataset.v; }); });
  $('.ei-strokes .seg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) change(() => { st.k = +b.dataset.v; }); });
  sel.addEventListener('change', () => change(() => { if (st.drill === 'eight') st.start = +sel.value; else st.scale = sel.value; }));
  third.addEventListener('change', () => change(() => { st.third = +third.checked; }));
  less.addEventListener('click', () => faster(-10)); more.addEventListener('click', () => faster(10));
  go.addEventListener('click', () => (P.state.playing ? stop() : start()));
  load();
  return { render: load, show, stop, practice: P, route: () => route, get playing() { return P.state.playing; } };
}
