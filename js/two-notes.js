// Listening examples taken from the built-in first-position exercises.
// Use one recorded attack for both versions of the changing note so that
// the sample choice cannot reveal the answer. Nothing is sent off-device.
import { NOTES, sfHTML } from './notes.js';
import { audioCtx, refShift } from './audio.js';

export const comparisons = [
  ['kurd', 'bayati', 3, 'Kurd', 'Bayati'],
  ['ajam', 'nahawand', 0, 'Ajam', 'Nahawand'],
  ['ajam', 'rast', 0, 'Ajam', 'Rast'],
  ['kurd', 'hijaz', 0, 'Kurd', 'Hijaz'],
  ['bayati', 'saba', 0, 'Bayati', 'Saba'],
];

export function contrastPair(scale, index) {
  const [a, b, row, x, y] = comparisons[index];
  const keys = [a, b].map((id) => scale.versions.find((v) => v.id === id)?.lines?.[row]?.slice());
  if (keys.some((r) => !r || r.length !== 4 || r.some((k) => !NOTES[k])))
    throw new Error('The scale examples need review.');
  const differing = keys[0]
    .map((k, i) => (Math.abs(NOTES[k].midi - NOTES[keys[1][i]].midi) > 0.001 ? i : -1))
    .filter((i) => i >= 0);
  if (differing.length !== 1 || differing[0] === 0)
    throw new Error('Choose two runs with a shared opening and one change.');
  const pivot = differing[0];
  const notes = keys.map((r) => r.map((k) => ({ ...NOTES[k], key: k })));
  const [m1, m2] = notes.map((r) => r[pivot].midi);
  return {
    keys,
    notes,
    pivot,
    names: [x, y],
    cents: Math.round(100 * (m2 - m1)),
    direction: row === 3 ? 'Down' : 'Up',
  };
}

export function pitchPlan(pair, which, only = false) {
  const rows = [];
  const gap = only ? 0.94 : 2.8;
  which.forEach((side, j) => {
    pair.notes[side].forEach((n, i) => {
      if (only && i !== pair.pivot) return;
      const t = 0.09 + gap * j + (only ? 0 : i * 0.6);
      rows.push({
        side,
        i,
        t,
        stop: t + (only || i === 3 ? 0.78 : 0.59),
        midi: n.midi,
        reference: pair.notes[0][i],
      });
    });
  });
  return rows;
}

let bank = null;
async function loadBank(ctx, notes) {
  bank ??= { data: new Map(), meta: null };
  if (!bank.meta) bank.meta = await fetch('media/plucks/plucks.json').then((r) => r.json());
  const { rate, samples } = bank.meta;
  const clips = new Map();
  for (const n of notes) {
    if (clips.has(n.key)) continue;
    const options = samples
      .filter((q) => q.course === n.string && q.stroke === 'down' && !q.made)
      .sort((a, b) => Math.abs(a.pitch - n.midi) - Math.abs(b.pitch - n.midi));
    const sample = options[0];
    if (!sample || Math.abs(n.midi - sample.pitch) > 2.5) throw new Error('No suitable recorded string.');
    if (!bank.data.has(sample.file)) {
      const data = await fetch('media/plucks/' + sample.file).then((r) => r.arrayBuffer());
      bank.data.set(sample.file, await ctx.decodeAudioData(data));
    }
    const whole = bank.data.get(sample.file);
    clips.set(n.key, {
      buffer: whole,
      offset: sample.offset / rate,
      end: (sample.offset + sample.frames) / rate,
      base: sample.pitch,
    });
  }
  return clips;
}

// All times come from one audio clock. A new tap cancels only this exercise.
export function scheduleContrast(ctx, plan, clips, start, shift = 0) {
  const playing = [];
  try {
    for (const x of plan) {
      const q = clips.get(x.reference.key);
      const when = start + x.t,
        end = start + x.stop;
      const rate = 2 ** ((x.midi + shift - q.base) / 12);
      if ((q.end - q.offset) / rate < end - when) throw new Error('Recorded note is too short.');
      const src = ctx.createBufferSource(),
        gain = ctx.createGain();
      src.buffer = q.buffer;
      src.playbackRate.value = rate;
      gain.gain.setValueAtTime(0, when);
      gain.gain.linearRampToValueAtTime(0.74, when + 0.002);
      gain.gain.setValueAtTime(0.74, end - 0.095);
      gain.gain.linearRampToValueAtTime(0, end);
      src.connect(gain).connect(ctx.destination);
      src.start(when, q.offset);
      src.stop(end + 0.005);
      playing.push({ src, gain });
    }
  } catch (e) {
    for (const { src } of playing) {
      try {
        src.stop();
      } catch {}
    }
    throw e;
  }
  return playing;
}

export function createContrast({ $, scale, where }) {
  const mode = $('#ctPair'),
    box = $('#ctCards');
  comparisons.forEach((row, i) => {
    const o = document.createElement('option');
    o.value = String(i);
    o.textContent = row[3] + '  /  ' + row[4];
    mode.append(o);
  });
  const letters = ['A', 'B'];
  let current,
    challenged = null,
    only = false,
    voices = [],
    generation = 0,
    raf = 0;
  let total = 0,
    correct = 0,
    playing = false;
  function silence() {
    generation++;
    cancelAnimationFrame(raf);
    for (const { src, gain } of voices) {
      try {
        src.stop();
      } catch {}
      src.disconnect();
      gain.disconnect();
    }
    voices = [];
    playing = false;
    for (const e of box.querySelectorAll('.speaking')) e.classList.remove('speaking');
    $('#ctPlay').textContent = challenged == null ? 'Listen to A and B' : 'Replay the question';
  }
  function draw() {
    box.replaceChildren();
    for (let i = 0; i < 2; i++) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'ct-row';
      card.dataset.pick = String(i);
      const title = document.createElement('strong');
      title.textContent = letters[i] + '  ·  ' + current.names[i];
      card.append(title);
      const line = document.createElement('span');
      line.className = 'ct-row-notes';
      line.dir = 'rtl';
      current.notes[i].forEach((n, j) => {
        const b = document.createElement('bdi');
        b.lang = 'ar';
        b.dir = 'ltr';
        if (j === current.pivot) b.className = 'ct-pivot';
        const said = challenged !== null && j === current.pivot ? '?' : n.ar, place = said === '?' ? '' : sfHTML(n);   // SF_ALL (js/notes.js): never beside the question
        if (place) b.innerHTML = '<span>' + said + '</span>' + place;
        else b.textContent = said;
        b.dataset.index = String(j);
        line.append(b);
      });
      card.append(line);
      card.setAttribute('aria-label', (challenged == null ? 'Listen to ' : 'Choose ') + current.names[i]);
      card.addEventListener('click', () => chosen(i));
      box.append(card);
    }
    const [a, b] = current.notes.map((z) => z[current.pivot]);
    const movement = b.midi > a.midi ? 'higher' : 'lower';
    const shared = a.string === b.string && a.finger === b.finger;
    $('#ctCompare').textContent =
      challenged !== null
        ? 'Which one did you hear?'
        : 'B is ' +
          Math.abs(current.cents) +
          ' cents ' +
          movement +
          ' at note ' +
          (current.pivot + 1) +
          '.';
    $('#ctHelp').textContent =
      challenged !== null
        ? 'Choose A or B. Replay as often as you like.'
        : shared
          ? where(a) + '. Move a little toward the ' + (b.midi > a.midi ? 'body.' : 'pegs.')
          : 'A · ' + where(a) + '     B · ' + where(b);
    $('#ctQuiz').textContent = challenged == null ? 'Try by ear' : 'Show the answer';
    $('#ctPlay').textContent = challenged == null ? 'Listen to A and B' : 'Replay the question';
    $('#ctBoth').setAttribute('aria-pressed', String(!only));
    $('#ctOne').setAttribute('aria-pressed', String(only));
    $('#ctResult').textContent = total ? correct + ' / ' + total + ' this session' : '';
    $('#ctResult').hidden = !total;
  }
  async function play(sides) {
    silence();
    const ticket = generation;
    $('#ctPlay').textContent = 'Stop';
    playing = true;
    try {
      const ctx = audioCtx();
      if (ctx.state !== 'running') await ctx.resume();
      if (ticket !== generation) return;
      const clips = await loadBank(ctx, current.notes[0]);
      if (ticket !== generation) return;
      const plan = pitchPlan(current, sides, only),
        zero = ctx.currentTime + 0.035;
      voices = scheduleContrast(ctx, plan, clips, zero, refShift());
      let old = -1;
      const tick = () => {
        if (ticket !== generation) return;
        const time = ctx.currentTime - zero;
        if (time >= plan.at(-1).stop + 0.015) {
          silence();
          return;
        }
        const ix = plan.findIndex((r) => time >= r.t && time < r.stop);
        if (old !== ix) {
          for (const e of box.querySelectorAll('.speaking')) e.classList.remove('speaking');
          old = ix;
          if (ix >= 0) {
            const r = plan[ix];
            // The blind condition highlights the same beat on BOTH rows.
            const q = challenged == null ? '[data-pick="' + r.side + '"] ' : '';
            for (const e of box.querySelectorAll(q + '[data-index="' + r.i + '"]'))
              e.classList.add('speaking');
          }
        }
        raf = requestAnimationFrame(tick);
      };
      tick();
    } catch (e) {
      if (ticket !== generation) return;
      silence();
      challenged = null;
      draw();
      $('#ctCompare').textContent = 'Could not load this exercise. Try another pair.';
    }
  }
  function reveal(i) {
    const answer = challenged;
    silence();
    challenged = null;
    if (i != null) {
      total++;
      if (i === answer) correct++;
    }
    draw();
    $('#ctCompare').textContent =
      (i == null ? 'Answer' : i === answer ? 'Right' : 'Listen again') +
      ' · ' +
      letters[answer] +
      ' · ' +
      current.names[answer];
    const n = current.notes[answer][current.pivot];
    $('#ctHelp').textContent = n.ar + '  ·  ' + where(n);
  }
  function chosen(i) {
    if (challenged !== null) reveal(i);
    else play([i]);
  }
  function render() {
    silence();
    challenged = null;
    current = contrastPair(scale, Number(mode.value));
    draw();
  }
  mode.addEventListener('change', render);
  $('#ctBoth').addEventListener('click', () => {
    silence();
    only = false;
    draw();
  });
  $('#ctOne').addEventListener('click', () => {
    silence();
    only = true;
    draw();
  });
  $('#ctPlay').addEventListener('click', () =>
    playing ? silence() : play(challenged == null ? [0, 1] : [challenged]),
  );
  $('#ctQuiz').addEventListener('click', () => {
    if (challenged !== null) {
      reveal(null);
      return;
    }
    silence();
    challenged = crypto.getRandomValues(new Uint8Array(1))[0] & 1;
    draw();
    play([challenged]);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && playing) silence();
  });
  return { render, close: silence };
}
