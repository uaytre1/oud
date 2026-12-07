import { renderPlucks } from './plucks.js';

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

export function createComparison(view) {
  const get = selector => view.querySelector(selector);
  const original = get('#cmpOriginal'), generated = get('#cmpGenerated');
  const play = get('#cmpPlay'), seek = get('#cmpSeek'), status = get('#cmpStatus');
  const buttons = [...view.querySelectorAll('[data-source]')];
  let session = null;
  const clock = value => Math.floor(value / 60) + ':' + String(Math.floor(value % 60)).padStart(2, '0');
  function position(job) {
    return Math.min(job.seconds, Math.max(0, job.audio.currentTime - job.offset));
  }
  function update(job, time = position(job)) {
    seek.value = time;
    get('#cmpTime').textContent = clock(time) + ' / ' + clock(job.seconds);
    seek.setAttribute('aria-valuetext', clock(time));
    play.textContent = job.audio.paused ? 'Play' : 'Pause';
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
    try { await job.audio.play(); } catch (_) {
      if (session === job) status.textContent = 'Tap Play to hear this version.';
    }
    if (session === job) update(job);
  }
  async function select(source) {
    const job = session;
    if (!job || job.mode === source || job.switching) return;
    const time = position(job), playing = !job.audio.paused;
    pause();
    job.switching = true;
    for (const b of buttons) b.disabled = true;
    play.disabled = seek.disabled = true;
    try {
      if (source === 'oud' && !job.url) {
        status.textContent = 'Preparing the oud playback…';
        const buffer = await renderPlucks(job.notes, 1, {spans: job.spans, sr: 32000});
        if (session !== job) return;
        job.url = URL.createObjectURL(alignedWav(buffer, job.notes[0].t, job.seconds));
        generated.src = job.url;
      }
      job.mode = source;
      job.audio = source === 'oud' ? generated : original;
      job.offset = source === 'oud' ? 0 : job.start;
      jump(job, time);
      buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.source === source)));
      status.textContent = source === 'oud' ? 'Played from the detected notes.' : 'The recording you uploaded.';
      if (playing && time < job.seconds) await resume(job);
    } catch (_) {
      if (session === job) status.textContent = 'The oud playback couldn’t load. You can try again.';
    } finally {
      if (session === job) {
        job.switching = false;
        for (const b of buttons) b.disabled = b.dataset.source === 'original' && !job.src;
        play.disabled = seek.disabled = !job.src && !job.url;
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
  play.onclick = () => {
    const job = session;
    if (!job || job.switching) return;
    if (!job.audio.paused) { pause(); return; }
    if (position(job) >= job.seconds || job.audio.currentTime < job.offset) jump(job, 0);
    resume(job);
  };
  seek.oninput = () => { if (session && !session.switching) jump(session, Number(seek.value)); };
  function open({ title, src, start, seconds, notes, spans, uncertain }) {
    close();
    get('#cmpSong').textContent = title;
    seek.max = seconds;
    const job = session = { src, start, seconds, notes, spans, audio: original, offset: start, mode: 'original' };
    if (src) original.src = src;
    status.textContent = src ? 'The recording you uploaded.' : 'The original isn’t saved on this device.';
    for (const b of buttons) {
      b.setAttribute('aria-pressed', String(b.dataset.source === 'original' && !!src));
      b.disabled = b.dataset.source === 'original' && !src;
    }
    play.disabled = seek.disabled = !src;
    update(job, 0);
    const list = get('#cmpMoments'), section = get('#cmpReview');
    list.replaceChildren();
    const passages = uncertain.filter(t => Number.isFinite(t) && t >= 0 && t < seconds).sort((a, b) => a - b);
    const moments = [];
    for (const pick of passages) {
      const cue = Math.max(0, Math.floor(pick) - 1);
      if (!moments.length || cue - moments.at(-1) > 2) moments.push(cue);
    }
    section.hidden = !moments.length;
    for (const t of moments) {
      const button = document.createElement('button');
      button.className = 'mc-link'; button.type = 'button';
      button.textContent = clock(t);
      button.setAttribute('aria-label', 'Listen near ' + clock(t));
      button.onclick = () => { if (session === job && !job.switching && !play.disabled) jump(job, t); };
      list.append(button);
    }
    if (!src) select('oud');
  }
  return { open, close, pause };
}

