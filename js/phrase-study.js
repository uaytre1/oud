import { studyPhrases, phrasePosition, lineSpans, matchTake } from './phrase-model.js';
import { renderPlucks, ornamentNotes, tremoloNotes, loadPlucks, plucksReady } from './plucks.js';
import { audioCtx } from './audio.js';
import { takes } from './takes.js';
import { sfOn, sfHTML, sfText } from './notes.js';

const two = (n) => String(n).padStart(2, '0');
const svgNS = 'http://www.w3.org/2000/svg';
function svg(name, attrs) {
  const e = document.createElementNS(svgNS, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
}

// Three synchronized versions use the same recording clock. Pre-render one
// short phrase, then crossfade gains instead of restarting on each tap.
export function createPhraseStudy({ $, selected, neckSVG, where, busy }) {
  let state = null,
    turn = 0,
    raf = 0,
    channels = {},
    context = null,
    zero = 0,
    cycle = 0,
    last = -1;
  let active = false,
    preparing = false,
    generation = 0;
  const modes = { full: 'Full', line: 'Melody', gap: 'Your turn', take: 'My take' };
  const why = {
    full: 'Hear the whole phrase, including the extra touches.',
    line: 'Hear the outline. The gold points mark the notes that stay.',
    gap: 'First listen. On the next pass, play the ending in the gap.',
    take: 'Your saved take, matched to this phrase by its attacks.',
  };
  const phrase = () => state.parts[state.ix];
  const say = (t) => {
    const e = $('#psStatus');
    if (e.textContent !== t) e.textContent = t;
  };
  function stop() {
    generation++;
    active = preparing = false;
    cancelAnimationFrame(raf);
    for (const { src, gain } of Object.values(channels)) {
      try {
        src.stop();
      } catch {
        /* already ended */
      }
      src.disconnect();
      gain.disconnect();
    }
    channels = {};
    last = -1;
    $('#psPlay').textContent = 'Play loop';
    $('#psPlay').disabled = false;
    $('#psStage').classList.remove('running');
    $('#psPosition').textContent = '';
  }
  function close() {
    stop();
    state = null;
    turn++;
  }
  function draw() {
    if (!state) return;
    const p = phrase();
    const e = $('#psFlow');
    e.replaceChildren();
    const min = Math.min(...p.visible.map((n) => n.midi)),
      max = Math.max(...p.visible.map((n) => n.midi));
    const mid = (max + min) / 2,
      scale = Math.min(10, 55 / Math.max(1, max - min));
    const x = (n) => 13 + n.x * 298,
      y = (n) => 48 - (n.midi - mid) * scale;
    const points = p.visible.map((n) => x(n).toFixed(2) + ',' + y(n).toFixed(2)).join(' ');
    e.append(svg('path', { d: 'M13 48H311', class: 'ps-datum' }));
    if (p.gap != null && state.mode === 'gap') {
      const start = x(p.visible.find((n) => n.answer));
      e.append(
        svg('rect', { x: start - 6, y: 4, width: 323 - start, height: 88, rx: 9, class: 'ps-answer' }),
      );
    }
    e.append(svg('polyline', { points, class: 'ps-arc' }));
    p.visible.forEach((n, i) => {
      e.append(
        svg('circle', {
          cx: x(n),
          cy: y(n),
          r: n.essential ? 4 : 3,
          'data-i': i,
          class: 'ps-point' + (n.essential ? ' core' : ''),
        }),
      );
    });
    e.append(svg('circle', { cx: x(p.visible[0]), cy: y(p.visible[0]), r: 7, id: 'psHere' }));
    e.setAttribute('aria-label', p.visible.map((n) => n.ar).join(' · '));
    $('#psTitle').textContent = state.choice.title;
    $('#psCount').textContent = 'Phrase ' + (state.ix + 1) + ' of ' + state.parts.length;
    $('#psBack').disabled = state.ix === 0;
    $('#psForward').disabled = state.ix >= state.parts.length - 1;
    $('#psGap').hidden = p.gap == null;
    $('#psSelect').value = String(state.speed);
    $('#psTake').hidden = !state.take;
    if ((!state.take && state.mode === 'take') || (p.gap == null && state.mode === 'gap'))
      state.mode = 'full';
    for (const b of $('#psModes').querySelectorAll('button')) {
      b.setAttribute('aria-pressed', String(b.dataset.mode === state.mode));
    }
    say(why[state.mode]);
    last = -1;
    showAt(0, false);
  }
  function showAt(i, answer) {
    if (!state || last === i) return;
    const n = phrase().visible[i];
    const here = $('#psHere'),
      pt = $('#psFlow circle[data-i="' + i + '"]');
    if (!n || !pt) return;
    last = i;
    here.setAttribute('cx', pt.getAttribute('cx'));
    here.setAttribute('cy', pt.getAttribute('cy'));
    $('#psName').textContent = n.ar;
    if (sfOn()) $('#psWhere').innerHTML = sfHTML(n, 'sf-big'); else $('#psWhere').textContent = where(n);   // SF_ALL
    $('#psNeck').innerHTML = neckSVG(n);
    $('#psStage').classList.toggle('answering', answer);
    const next = phrase().visible[i + 1];
    $('#psNext').textContent = next ? 'Next  ' + next.ar + '  ·  ' + (sfOn() ? sfText(next) : where(next)) : 'End of the phrase';
  }
  function volume(mode, at) {
    for (const [key, channel] of Object.entries(channels)) {
      const g = channel.gain.gain;
      if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(at);
      else {
        const v = g.value;
        g.cancelScheduledValues(at);
        g.setValueAtTime(v, at);
      }
      g.linearRampToValueAtTime(key === mode ? 1 : 0, at + 0.018);
    }
  }
  function tick() {
    if (!active || !state) return;
    const p = phrase(),
      pos = phrasePosition(p, Math.max(0, context.currentTime - zero), state.speed);
    const hand = state.mode === 'gap' && pos.lap % 2 === 1;
    const answer = hand && !pos.tail && pos.at >= p.gap;
    let idx = pos.cur;
    if (state.mode === 'line') while (idx > 0 && !p.visible[idx].essential) idx--;
    showAt(idx, answer);
    $('#psStage').classList.toggle('answering', answer);
    const label =
      state.mode === 'gap'
        ? pos.tail
          ? hand
            ? 'Listen next'
            : 'Get ready'
          : answer
            ? 'Play the ending'
            : hand
              ? 'Join in soon'
              : 'Listen'
        : 'Loop ' + two(pos.lap + 1);
    if ($('#psPosition').textContent !== label) $('#psPosition').textContent = label;
    raf = requestAnimationFrame(tick);
  }
  async function findTake(ticket) {
    const p = phrase(),
      { speed, choice } = state;
    const matchable = await takes.list({ reportsOnly: true });
    if (!state || ticket !== turn) return;
    for (const t of matchable) {
      if (!t.audioSize || t.audioSize > 12 * 1024 * 1024 || (t.durationSec || 0) > 90) continue;
      if (!matchTake(t, choice, p, speed)) continue;
      const saved = await takes.get(t.id);
      if (!state || ticket !== turn) return;
      if (!saved?.audio || saved.audio.size !== t.audioSize || (saved.durationSec || 0) > 90) continue;
      const fit = matchTake(saved, choice, p, speed);
      if (!fit) continue;
      state.take = { audio: saved.audio, fit };
      if (!active && !preparing) {
        state.layers = null;
        $('#psTake').hidden = false;
      }
      break;
    }
  }
  function change(part, speed) {
    if (!state) return;
    stop();
    turn++;
    state.ix = part;
    state.speed = speed;
    state.take = null;
    state.layers = null;
    draw();
    findTake(turn).catch(() => {});
  }
  // Rebuild a short buffer for each layer. End all layers on the same
  // sample. Only the loop boundary fades, never the measured attacks.
  function aligned(input, srcStart, seconds, fade) {
    const sr = context.sampleRate,
      frames = Math.round(cycle * sr);
    const b = context.createBuffer(1, frames, sr),
      y = b.getChannelData(0);
    const begin = Math.round(srcStart * sr),
      end = Math.min(frames, Math.round(seconds * sr));
    for (let k = 0; k < input.numberOfChannels; k++) {
      const raw = input.getChannelData(k);
      for (let i = 0; i < end; i++) {
        if (i + begin >= 0 && i + begin < raw.length) y[i] += raw[i + begin] / input.numberOfChannels;
      }
    }
    const ramp = Math.min(end, Math.max(2, Math.round(fade * sr)));
    if (ramp >= 2) for (let i = 1; i <= ramp; i++) y[end - i] *= (i - 1) / (ramp - 1);   // site review R4 F3: a 1-sample layer gave 0/0
    else if (end === 1) y[0] = 0;
    return b;
  }
  function alternating(guide, leave) {
    const both = context.createBuffer(1, guide.length * 2, context.sampleRate);
    both.copyToChannel(guide.getChannelData(0), 0);
    both.copyToChannel(leave.getChannelData(0), 0, guide.length);
    return both;
  }
  async function prepare(ticket) {
    const p = phrase(),
      speed = state.speed,
      choice = state.choice;
    if (p.duration > 13 || p.full.length > 200) throw new Error('Choose a shorter line for this loop.');
    await loadPlucks();
    if (ticket !== generation) return null;
    if (!plucksReady()) throw new Error('The oud sound is unavailable. Reopen the lesson and try again.');
    const sr = context.sampleRate;
    cycle = Math.round((phrasePosition(p, 0, speed).cycle / speed) * sr) / sr;
    const make = async (notes, spans) => {
      const events = ornamentNotes(tremoloNotes(notes, spans), notes).filter((n) => n.t >= p.first - 0.025);
      if (!events.length) throw new Error('This phrase has no playable notes.');
      const b = await renderPlucks(events, speed, { sr, startAt: p.first });
      return aligned(b, 0.1, cycle, 0.072);
    };
    const full = await make(p.full, lineSpans(p, choice.spans));
    if (ticket !== generation) return null;
    const line = await make(p.outline, []);
    const out = { full, line };
    if (ticket !== generation) return null;
    if (p.gap != null) {
      // Copy the exact guide into the question. Leave silence for its
      // answer on alternate passes, even when the original string rings.
      const ask = aligned(full, 0, (p.gap - p.first) / speed, 0.037);
      out.gap = alternating(full, ask);
    }
    if (state.take) {
      try {
        const t = state.take;
        const decoded = await context.decodeAudioData(await t.audio.arrayBuffer());
        if (ticket !== generation) return null;
        if (decoded.duration < t.fit.start + p.duration / speed - 0.25) throw new Error('Short take');
        out.take = aligned(decoded, t.fit.start, cycle, 0.06);
      } catch {
        if (ticket !== generation) return null;
        state.take = null;
        $('#psTake').hidden = true;
        if (state.mode === 'take') {
          state.mode = 'full';
          draw();
          say('That take could not be lined up. Playing the reference.');
        }
      }
    }
    return out;
  }
  async function play() {
    if (active || preparing) {
      stop();
      if (state) {
        if (state.take && !state.layers?.take) state.layers = null;
        draw();
        $('#psStage').classList.remove('answering');
      }
      return;
    }
    if (!state) return;
    if (busy()) {
      say('Finish the upload before using the practice loop.');
      return;
    }
    const ticket = ++generation;
    preparing = true;
    $('#psPlay').textContent = 'Cancel';
    say('Preparing the two versions…');
    try {
      context = audioCtx();
      if (context.state !== 'running') await context.resume();
      if (ticket !== generation) return;
      const layers = state.layers || (await prepare(ticket));
      if (!layers || ticket !== generation) return;
      state.layers = layers;
      if (!layers[state.mode]) state.mode = 'full';
      for (const [type, buf] of Object.entries(layers)) {
        const src = context.createBufferSource(),
          gain = context.createGain();
        src.buffer = buf;
        src.loop = true;
        gain.gain.value = state.mode === type ? 1 : 0;
        src.connect(gain).connect(context.destination);
        channels[type] = { src, gain };
      }
      zero = context.currentTime + 0.055;
      for (const c of Object.values(channels)) c.src.start(zero);
      active = true;
      preparing = false;
      $('#psPlay').textContent = 'Stop';
      $('#psStage').classList.add('running');
      say(why[state.mode]);
      last = -1;
      tick();
    } catch (e) {
      if (ticket === generation) {
        stop();
        say(e.message || 'Could not start playback. Tap Play loop to try again.');
      }
    }
  }
  function render() {
    close();
    const choice = selected(),
      parts = studyPhrases(choice.notes, choice.maqam);
    $('#psEmpty').hidden = !!parts.length;
    $('#psStage').hidden = !parts.length;
    if (!parts.length) return;
    state = { choice, parts, ix: 0, mode: 'full', speed: 0.75 };
    change(0, 0.75);
  }
  $('#psPlay').addEventListener('click', play);
  $('#psSelect').addEventListener('change', (e) => {
    if (state) change(state.ix, Number(e.target.value));
  });
  $('#psForward').addEventListener('click', () => {
    if (state && state.ix + 1 < state.parts.length) change(state.ix + 1, state.speed);
  });
  $('#psBack').addEventListener('click', () => {
    if (state && state.ix > 0) change(state.ix - 1, state.speed);
  });
  $('#psModes').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-mode]');
    if (!b || !state) return;
    if (active && !channels[b.dataset.mode]) {
      say('Stop and start again to include this take.');
      return;
    }
    state.mode = b.dataset.mode;
    draw();
    if (active) {
      volume(state.mode, context.currentTime);
      last = -1;
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state && (active || preparing)) {
      stop();
      draw();
    }
  });
  return { render, close };
}
