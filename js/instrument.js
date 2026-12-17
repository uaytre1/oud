import { pluckProfile, comparePlucks } from './compare-pluck.js';
import { audioCtx } from './audio.js';

const NS = 'http://www.w3.org/2000/svg';
const units = (v, s) => v + ' ' + s;
const hint = 'Pick the same open string once in each clip. Keep the phone in the same place.';

export function createInstrumentStudy({ $, toast }) {
  const clips = [null, null],
    states = [0, 0];
  let player = null,
    session = 0;
  const say = (t) => {
    $('#soundFinding').textContent = t;
  };
  function hush() {
    if (player) {
      player.onended = null;
      try {
        player.stop();
      } catch {
        /* ended */
      }
      player.disconnect();
      player = null;
    }
    for (const button of $('#plucks').querySelectorAll('button[data-play]'))
      button.setAttribute('aria-pressed', 'false');
  }
  function close() {
    hush();
    session++;
    states[0]++;
    states[1]++;
    clips.fill(null);
    for (const input of $('#plucks').querySelectorAll('input')) input.value = '';
    $('#pluckChart').replaceChildren();
    $('#pluckTable').replaceChildren();
    $('#tryTwo').disabled = false;
    $('#tryTwo').textContent = 'Hear two recorded picks';
  }
  function render() {
    close();
    say(hint);
    paint();
  }
  function paint() {
    const both = clips.every((x) => x);
    const chart = $('#pluckChart'),
      tab = $('#pluckTable');
    chart.replaceChildren();
    tab.replaceChildren();
    const length = 250;
    for (let j = 0; j < 4; j++) {
      const el = document.createElementNS(NS, 'path');
      const y = 10 + j * 31;
      el.setAttribute('d', 'M5 ' + y + 'H319');
      el.setAttribute('class', 'guide');
      chart.append(el);
    }
    clips.forEach((item, i) => {
      const key = i ? 'B' : 'A',
        e = $('#pluck' + key);
      e.querySelector('button[data-play]').disabled = !item;
      e.querySelector('[data-label]').textContent = item ? item.label : 'One pluck';
      e.querySelector('.sound-file').textContent = item ? 'Replace' : 'Choose';
      if (!item) return;
      const samples = item.profile.decay,
        line = document.createElementNS(NS, 'path');
      line.setAttribute(
        'd',
        samples
          .map(
            (v, j) =>
              (j ? 'L' : 'M') +
              (5 + (314 * j) / length).toFixed(1) +
              ' ' +
              (10 - 3.1 * Math.max(-33, v)).toFixed(1),
          )
          .join(' '),
      );
      line.setAttribute('class', 'curve-' + key);
      chart.append(line);
    });
    $('#soundGraph').hidden = !clips.some((x) => x);
    $('#soundExample').hidden = !clips.every((x) => x?.example);
    if (!clips.some(Boolean)) return;
    const result = both && comparePlucks(clips[0].profile, clips[1].profile);
    if (both) say(result.message);
    else if (clips.some((x) => x)) say('Now choose a matching pluck for ' + (clips[0] ? 'B.' : 'A.'));
    const specs = [
      ['Pitch', (p) => units(p.hz.toFixed(1), 'Hz')],
      ['Pitch movement', (p) => units(p.spread, '¢')],
      ['Time to fade 20 dB', (p) => units(p.seconds.toFixed(2) + (p.complete ? '' : '+'), 's')],
      ['Attack brightness', (p) => units(p.brightnessHz, 'Hz')],
    ];
    const row = (s, t, u, top = false) => {
      const r = document.createElement('tr');
      for (const [i, str] of [s, t, u].entries()) {
        const c = document.createElement(i === 0 || top ? 'th' : 'td');
        c.textContent = str;
        if (top || i === 0) c.scope = top ? 'col' : 'row';
        r.append(c);
      }
      tab.append(r);
    };
    row('Measurement', 'A', 'B', true);
    for (const [s, fn] of specs) row(s, ...clips.map((x) => (x ? fn(x.profile) : '—')));
  }
  function accept(i, data, sr, label, example = false) {
    const profile = pluckProfile(data, sr);
    if (!profile.ok) {
      say(profile.reason + (clips[i] ? ' The previous clip is still here.' : ''));
      return false;
    }
    const head = Math.max(0, Math.round((profile.offset - 0.07) * sr));
    clips[i] = {
      pcm: data.slice(head, Math.min(data.length, head + Math.round(sr * 4))),
      sr,
      label,
      profile,
      example,
    };
    paint();
    return true;
  }
  async function choose(i, f) {
    if (!f) return;
    const ticket = ++states[i];
    session++;
    hush();
    $('#tryTwo').disabled = false;
    $('#tryTwo').textContent = 'Hear two recorded picks';
    if (f.size > 12 * 1024 * 1024) {
      say('Use a short audio file under 12 MB.');
      return;
    }
    say('Measuring the attack and the tail…');
    try {
      const ctx = new OfflineAudioContext(1, 1, 44100);
      const sound = await ctx.decodeAudioData(await f.arrayBuffer());
      if (ticket !== states[i]) return;
      if (sound.duration > 12) {
        say('Choose a single pluck up to 12 seconds long.');
        return;
      }
      const x = new Float32Array(Math.min(Math.round(sound.sampleRate * 6), sound.length));
      for (let c = 0; c < sound.numberOfChannels; c++) {
        const ch = sound.getChannelData(c);
        for (let k = 0; k < x.length; k++) x[k] += ch[k] / sound.numberOfChannels;
      }
      accept(i, x, sound.sampleRate, 'Your clip ' + (i ? 'B' : 'A'));
    } catch {
      if (ticket === states[i]) say('Choose a readable M4A, WAV or MP3 recording.');
    }
  }
  async function sample() {
    hush();
    const id = ++session;
    states[0]++;
    states[1]++;
    $('#tryTwo').disabled = true;
    $('#tryTwo').textContent = 'Preparing the picks…';
    try {
      const a = audioCtx(),
        resumed = a.resume().catch(() => {});
      const [meta, data] = await Promise.all([
        fetch('media/plucks/plucks.json').then((r) => r.json()),
        fetch('media/plucks/plucks-s2.m4a').then((r) => r.arrayBuffer()),
      ]);
      const pair = meta.samples.filter(
        (s) => s.pitch === 55 && s.course === 2 && !s.made && s.file === 'plucks-s2.m4a',
      );
      const pick = [pair.find((s) => s.stroke === 'down'), pair.filter((s) => s.stroke === 'up').at(-1)];
      const ctx = new OfflineAudioContext(1, 1, 44100),
        sound = await ctx.decodeAudioData(data);
      await resumed;
      if (id !== session) return;
      const r = sound.sampleRate / meta.rate;
      for (const [i, p] of pick.entries()) {
        const x = sound
          .getChannelData(0)
          .slice(Math.round(p.offset * r), Math.round((p.offset + p.frames) * r));
        if (!accept(i, x, sound.sampleRate, i ? 'Upstroke' : 'Downstroke', true)) return;
      }
      play(0, true);
    } catch {
      if (id === session) say('The recorded examples could not open. Try two clips from your phone.');
    } finally {
      if (id === session) {
        $('#tryTwo').disabled = false;
        $('#tryTwo').textContent = 'Hear two recorded picks';
      }
    }
  }
  function play(i, follow = false) {
    const item = clips[i],
      button = $('#plucks button[data-play="' + i + '"]');
    if (!item) return;
    const was = button.getAttribute('aria-pressed') === 'true';
    hush();
    if (was && !follow) return;
    const ctx = audioCtx();
    ctx.resume().catch(() => {});
    const b = ctx.createBuffer(1, item.pcm.length, item.sr);
    b.copyToChannel(item.pcm, 0);
    const src = ctx.createBufferSource(),
      gain = ctx.createGain();
    // Same peak, bounded lift. Never silently normalize data used by the measurements.
    gain.gain.value = Math.min(8, 0.75 / Math.max(0.01, item.profile.peak));
    src.buffer = b;
    src.connect(gain).connect(ctx.destination);
    src.onended = () => {
      if (src !== player) return;
      player = null;
      src.disconnect();
      gain.disconnect();
      button.setAttribute('aria-pressed', 'false');
      if (follow) play(1);
    };
    player = src;
    button.setAttribute('aria-pressed', 'true');
    src.start();
  }
  for (const i of [0, 1]) {
    const e = $(i ? '#pluckB' : '#pluckA');
    e.querySelector('.sound-file').addEventListener('click', () => e.querySelector('input').click());
    e.querySelector('input').addEventListener('change', (ev) => {
      const f = ev.target.files[0];
      ev.target.value = '';
      choose(i, f);
    });
    e.querySelector('button[data-play]').addEventListener('click', () => play(i));
  }
  $('#tryTwo').addEventListener('click', sample);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && player) hush();
  });
  return { render, close };
}
