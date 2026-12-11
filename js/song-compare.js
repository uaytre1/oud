import { loadPlucks, plucksReady, renderPlucks } from './plucks.js';
import { renderOffline } from './audio.js';

// The renderer plays its first note at 0.1 s. Align it to the note's measured time in the song.
function alignedWav(buffer, first, seconds) {
  const sr = buffer.sampleRate;
  const source = buffer.getChannelData(0), offset = Math.round((first - 0.1) * sr);
  const length = Math.ceil(seconds * sr);
  const bytes = new ArrayBuffer(44 + 2 * length), view = new DataView(bytes);
  for (const [at, label] of [[0, 'RIFF'], [8, 'WAVE'], [12, 'fmt '], [36, 'data']]) {
    for (let i = 0; i < label.length; i++) view.setUint8(at + i, label.charCodeAt(i));
  }
  for (const [at, value] of [[4, bytes.byteLength - 8], [16, 16], [24, sr], [28, sr * 2], [40, length * 2]]) view.setUint32(at, value, true);
  for (const [at, value] of [[20, 1], [22, 1], [32, 2], [34, 16]]) view.setUint16(at, value, true);
  for (let i = Math.max(0, offset); i < Math.min(length, offset + source.length); i++) {
    view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, source[i - offset])) * 32767, true);
  }
  return new Blob([bytes], {type: 'audio/wav'});
}

export function createComparison(view, stopOtherPlayback) {
  const get = selector => view.querySelector(selector);
  const original = get('#cmpOriginal'), generated = get('#cmpGenerated');
  const seek = get('#cmpSeek'), status = get('#cmpStatus');
  const buttons = [...view.querySelectorAll('[data-source]')];
  let session = null;
  const clock = value => Math.floor(value / 60) + ':' + String(Math.floor(value % 60)).padStart(2, '0');
  const momentLabel = t => {
    const tenths = Math.round(t * 10);
    return clock(tenths / 10) + '.' + tenths % 10;
  };
  function position(job) {
    return Math.min(job.seconds, Math.max(0, job.audio.currentTime - job.offset));
  }
  function update(job, time = position(job)) {
    seek.value = time;
    get('#cmpTime').textContent = momentLabel(time) + ' / ' + momentLabel(job.seconds);
    seek.setAttribute('aria-valuetext', momentLabel(time));
    for (const button of buttons) {
      const selected = button.dataset.source === job.mode && !!job.audio.getAttribute('src');
      const playing = selected && !job.audio.paused;
      const name = button.dataset.source === 'original' ? 'original recording' : 'generated oud';
      button.querySelector('.cmp-glyph').textContent = playing ? 'Ⅱ' : '▶';
      button.setAttribute('aria-pressed', String(selected));
      button.setAttribute('aria-label', (playing ? 'Pause ' : 'Play ') + name);
    }
  }
  function jump(job, t) {
    const time = Math.max(0, Math.min(job.seconds, t));
    job.audio.currentTime = job.offset + time;
    update(job, time);
  }
  function pause() { original.pause(); generated.pause(); }
  function close() {
    pause();
    if (session?.url) URL.revokeObjectURL(session.url);
    if (session?.src?.startsWith('blob:')) URL.revokeObjectURL(session.src);
    session = null;
    for (const audio of [original, generated]) {
      audio.removeAttribute('src');
      audio.load();
    }
  }
  async function resume(job) {
    if (document.hidden) return;
    stopOtherPlayback();
    try { await job.audio.play(); } catch (_) {
      if (session === job) status.textContent = 'Tap the audio source again to play.';
    }
    if (session === job) update(job);
  }
  async function select(source, cue = null) {
    const job = session;
    if (!job || job.switching) return;
    if (job.mode === source) {
      if (cue !== null) jump(job, cue);
      else if (!job.audio.paused) { pause(); return; }
      else if (position(job) >= job.seconds || job.audio.currentTime < job.offset) jump(job, 0);
      await resume(job);
      return;
    }
    const time = cue ?? position(job);
    pause();
    job.switching = true;
    for (const b of buttons) b.disabled = true;
    seek.disabled = true;
    try {
      if (source === 'oud' && !job.url) {
        status.textContent = 'Preparing the oud playback…';
        await loadPlucks();
        if (session !== job) return;
        const sampled = plucksReady();
        const buffer = sampled
          ? await renderPlucks(job.notes, 1, {spans: job.spans, sr: 32000, startAt: 0})
          : await renderOffline(job.notes);
        if (session !== job) return;
        job.url = URL.createObjectURL(alignedWav(buffer, sampled ? 0 : job.notes[0].t, job.seconds));
        generated.src = job.url;
      }
      job.mode = source;
      job.audio = source === 'oud' ? generated : original;
      job.offset = source === 'oud' ? 0 : job.start;
      jump(job, time >= job.seconds ? 0 : time);
      status.textContent = source === 'oud'
        ? job.omitted ? 'Uncertain pitches are skipped in this preview.' : 'Played from the detected notes.'
        : job.originalLabel;
      await resume(job);
    } catch (_) {
      if (session === job) status.textContent = 'The oud playback couldn’t load. You can try again.';
    } finally {
      if (session === job) {
        job.switching = false;
        for (const b of buttons) b.disabled = b.dataset.source === 'original' ? !job.src : !job.notes.length;
        seek.disabled = !job.src && !job.url;
      }
    }
  }
  for (const audio of [original, generated]) {
    audio.addEventListener('timeupdate', () => {
      const job = session;
      if (!job || audio !== job.audio || job.switching) return;
      if (position(job) >= job.seconds && !audio.paused) audio.pause();
      update(job);
    });
    audio.addEventListener('pause', () => { if (session?.audio === audio) update(session); });
    audio.addEventListener('ended', () => { if (session?.audio === audio) update(session); });
    audio.addEventListener('error', () => {
      if (session?.audio === audio && audio.getAttribute('src')) status.textContent = 'This recording could not be played on this device.';
    });
  }
  buttons.forEach(b => b.addEventListener('click', () => select(b.dataset.source)));
  seek.oninput = () => { if (session && !session.switching) jump(session, Number(seek.value)); };
  function open({ src, start, seconds, notes, spans, uncertain, omitted = 0, originalLabel = 'The recording you uploaded.', named = [], decide = null }) {
    close();
    seek.max = seconds;
    const job = session = { src, start, seconds, notes, spans, omitted, originalLabel, audio: original, offset: start, mode: 'original' };
    if (src) original.src = src;
    status.textContent = src ? originalLabel : 'The original isn’t saved on this device.';
    for (const b of buttons) {
      b.disabled = b.dataset.source === 'original' ? !src : !notes.length;
    }
    seek.disabled = !src;
    update(job, 0);
    const list = get('#cmpMoments'), section = get('#cmpReview');
    list.replaceChildren();
    const passages = uncertain.filter(t => Number.isFinite(t) && t >= 0 && t < seconds).sort((a, b) => a - b);
    const moments = [];
    for (const pick of passages) {
      if (!moments.length || pick - moments.at(-1) > .25) moments.push(pick);
    }
    section.hidden = !moments.length;
    for (const t of moments) {
      const button = document.createElement('button');
      button.className = 'mc-link'; button.type = 'button';
      button.textContent = momentLabel(t);
      button.setAttribute('aria-label', 'Play from ' + momentLabel(t));
      button.disabled = !src && !notes.length;
      button.onclick = () => {
        if (session === job) select(job.src ? job.mode : 'oud', Math.max(0, t - .08));
      };
      // MOMENT_DECIDE: a named uncertain pick can be kept as a real note or removed (uploads only)
      const own = decide ? named.find(n => Math.abs(n.t - t) < 0.0005) : null;
      if (!own) { list.append(button); continue; }
      const row = document.createElement('div'); row.className = 'moment-row';
      const label = document.createElement('span'); label.className = 'moment-note ar'; label.textContent = own.label;
      const mk = (word, keep) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'mc-link moment-act'; b.textContent = word;
        b.setAttribute('aria-label', `${word} the ${own.label} at ${momentLabel(t)}`);
        b.onclick = async () => { row.querySelectorAll('button').forEach(x => { x.disabled = true; }); if (!(await decide(own.t, keep))) row.querySelectorAll('button').forEach(x => { x.disabled = false; }); };
        return b; };
      row.append(button, label, mk('Keep', true), mk('Remove', false));
      list.append(row);
    }
  }
  return { open, close, pause };
}
