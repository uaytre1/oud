// Two short, named excerpts from the user's stored original. A local URL
// lives only as long as this upload step. Never substitute generated audio.
export function regionPlayer(tiles, samples, getRecording) {
  let audio = null,
    active = null,
    url = null,
    closed = false,
    frame = 0,
    generation = 0;
  const status = document.createElement('span');
  status.className = 'up-region-message';
  status.setAttribute('role', 'status');
  tiles.after(status);
  const controls = samples.map(({ title, home, time, part, lead, tail }) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'up-fact up-region';
    b.setAttribute('aria-pressed', 'false');
    b.disabled = true;
    const where = document.createElement('small'),
      name = document.createElement('b'),
      tone = document.createElement('bdi'),
      play = document.createElement('span');
    tone.lang = 'ar';
    where.textContent = part;
    name.textContent = title;
    tone.textContent = home;
    play.className = 'up-region-play';
    play.textContent = time.toFixed(2) + ' s';
    b.append(where, name, tone, play);
    tiles.append(b);
    const before = Number.isFinite(lead) && lead >= 0.45 && lead <= 2.25 ? lead : 1.36;
    const after = Number.isFinite(tail) && tail >= 0.17 && tail <= 0.48 ? tail : 0.48;
    return { b, play, time, title, part, before, after };
  });
  function update() {
    for (const item of controls) {
      const selected = active === item;
      const stamp = item.time.toFixed(2) + ' s';
      item.b.setAttribute('aria-pressed', String(selected));
      item.play.textContent = selected ? '■  Stop' : (item.b.disabled ? '' : '▶  ') + stamp;
      item.b.setAttribute(
        'aria-label',
        (selected ? 'Stop ' : item.b.disabled ? '' : 'Play ') +
          item.part.toLowerCase() +
          ' phrase, ' +
          item.title +
          ' at ' +
          stamp,
      );
    }
  }
  function stop() {
    generation++;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    active = null;
    if (audio && !audio.paused) audio.pause();
    update();
  }
  function unavailable(message) {
    if (closed) return;
    stop();
    controls.forEach(({ b }) => (b.disabled = true));
    update();
    status.textContent = message;
  }
  function close() {
    if (closed) return;
    closed = true;
    stop();
    window.removeEventListener('hashchange', close);
    window.removeEventListener('pagehide', close);
    document.removeEventListener('visibilitychange', hide);
    if (audio) {
      audio.onloadedmetadata = audio.ontimeupdate = audio.onended = audio.onerror = null;
      audio.removeAttribute('src');
      audio.load();
      audio = null;
    }
    if (url) {
      URL.revokeObjectURL(url);
      url = null;
    }
  }
  function hide() {
    if (document.hidden) stop();
  }
  function checkPosition() {
    if (!active || closed || !audio) return;
    if (!tiles.isConnected) {
      close();
      return;
    }
    if (!audio.seeking && audio.currentTime >= active.time + active.after) stop();
  }
  function tick() {
    checkPosition();
    if (active && !closed) frame = requestAnimationFrame(tick);
  }
  async function toggle(item) {
    const playing = active === item;
    stop();
    if (playing || closed || !audio || item.b.disabled) return;
    const token = generation;
    active = item;
    status.textContent = '';
    update();
    try {
      audio.currentTime = Math.max(0, item.time - item.before);
      await audio.play();
      if (token === generation && !closed) tick();
    } catch {
      if (token !== generation || closed) return;
      stop();
      status.textContent = 'Could not start that excerpt. Tap the phrase to try again.';
    }
  }
  for (const item of controls) item.b.onclick = () => toggle(item);
  update();
  window.addEventListener('hashchange', close);
  window.addEventListener('pagehide', close);
  document.addEventListener('visibilitychange', hide);
  if (getRecording)
    Promise.resolve()
      .then(getRecording)
      .then((record) => {
        if (closed) return;
        if (!tiles.isConnected) { close(); return; }   // site review R2 F4: a list redrawn before the recording came drops its listeners
        if (!record?.blob?.size) {
          unavailable('The original recording is not saved here.');
          return;
        }
        url = URL.createObjectURL(record.blob);
        audio = new Audio();
        audio.preload = 'metadata';
        audio.onloadedmetadata = () => {
          if (closed) return;
          for (const item of controls)
            item.b.disabled =
              !Number.isFinite(item.time) || item.time < 0 || item.time >= audio.duration;
          update();
        };
        audio.onended = stop;
        audio.ontimeupdate = checkPosition;
        audio.onerror = () => unavailable('This browser could not play the original recording.');
        audio.src = url;
      })
      .catch(() => unavailable('The original recording could not be opened.'));
  return close;
}
