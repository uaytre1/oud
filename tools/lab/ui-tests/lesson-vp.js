// Virtual player: replaces the phone mic with a stream the test controls, and "plays the oud" into it with the app's
// own oud sound, following what the lesson asks (Slowly: the next expected note; In time: every note at its time).
// Injected with addInitScript. Config: window.__vp.cfg (set from the test).
(() => {
  const vp = window.__vp = { cfg: { slow: 'right', time: 'right', gap: 1.1, wrongAt: null, tone: null, lateBy: 0 }, played: [], dest: null };
  let ready = null;
  async function setup() {
    const A = await import('/js/audio.js'); const N = await import('/js/notes.js');
    const ac = A.audioCtx(); const dest = ac.createMediaStreamDestination();
    const gain = ac.createGain(); gain.gain.value = 1; gain.connect(dest);
    const play = A.oudInto(ac, gain);
    vp.dest = dest; vp.ac = ac; vp.play = play; vp.NOTES = N.NOTES;
    return dest;
  }
  const md = navigator.mediaDevices;
  md.getUserMedia = async () => { if (!ready) ready = setup(); const d = await ready; return d.stream.clone(); };
  const midiOf = (g) => g.midi ?? vp.NOTES?.[g.key]?.midi;
  let nextAt = 0, lastStart = null, wrongDone = new Set(), lastTone = 0, lastWi = -1, sameWi = 0;
  setInterval(() => {
    const c = window.__coach; if (!c || !vp.ac) return;
    const pr = c.practice, ac = vp.ac, now = ac.currentTime;
    if (vp.cfg.tone != null && now - lastTone > 1.6) { lastTone = now; vp.play(vp.cfg.tone, now + 0.02, 1.5, 0.9); }
    if (!pr || !pr.active) { lastStart = null; return; }
    if (pr.mode === 'wait' && vp.cfg.slow !== 'off') {
      const list = pr.list; if (!list || pr.wi >= list.length || now < nextAt) return;
      const g = list[pr.wi]; let m = midiOf(g); if (m == null) return;
      const key = `${pr.wi}`;
      if (vp.cfg.wrongAt != null && pr.wi === vp.cfg.wrongAt && !wrongDone.has(key)) { wrongDone.add(key); m += 2; }
      vp.play(m + (vp.cfg.detune || 0), now + 0.02, 1.0, 0.9); vp.played.push({ t: +now.toFixed(2), m, wi: pr.wi, mode: 'wait' });
      nextAt = now + vp.cfg.gap;
    }
    if (pr.mode === 'along' && vp.cfg.time !== 'off' && pr.alongStart != null && pr.alongStart !== lastStart) {
      lastStart = pr.alongStart;
      for (const g of pr.groups || []) for (const n of g.notes || [g]) {
        if (n.grace) continue;
        const m = n.midi ?? vp.NOTES[n.key]?.midi; if (m == null) continue;
        const when = pr.alongStart + (n.t - pr.base) / pr.alongSpeed + 0.01 + vp.cfg.lateBy;
        if (when > now) { vp.play(m, when, vp.cfg.alongDur || Math.min(1, n.dur || 0.5) / pr.alongSpeed, 0.9); vp.played.push({ t: +when.toFixed(2), m, mode: 'along' }); }
      }
    }
  }, 40);
})();
