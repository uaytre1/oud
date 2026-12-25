// Runs js/upload-analyze.js off the main thread (My songs, js/my-songs.js), posting progress.
import { analyze, crepeWeights } from './upload-analyze.js';
import { NOTES } from './notes.js';
import { resampleDown } from './resample.js';
import { RHYTHM_2, readRhythm2 } from './rhythm.js';
import { hold } from './safe.js';

// The service worker caches the same pitch model used online.
async function loadPitchWeights(file) {
  try {
    const response = await fetch(new URL('../media/' + file, import.meta.url));
    if (response.ok) return crepeWeights(await response.arrayBuffer());   // CREPE_F16: float16 on disk
  } catch (_) {}
  throw new Error('The pitch model could not load. Reconnect and reopen Oud Coach, then try the recording again.');
}

self.onmessage = async (e) => {
  let { y22, y32, y44, y16 } = e.data;
  const { neural = null } = e.data;
  if (e.data.life && await hold(e.data.life)) self.postMessage({ type: 'alive' });   // WORKER_LIFE (js/safe.js)
  // UP_RESAMPLE_WORKER (js/my-songs.js): the page sent the one mono sound; the copies are made here, as the page made them
  if (e.data.x) { const { x, rate } = e.data; y44 = resampleDown(x, rate, 44100); y22 = resampleDown(x, rate, 22050); y32 = resampleDown(x, rate, 32000); y16 = resampleDown(x, rate, 16000); }
  let last = 0;
  try {
    const crepe = neural && neural.skipCrepe ? null : await loadPitchWeights('crepe-tiny.bin');
    const r = analyze(y22, y32, y44, NOTES, (f, words) => {
      const now = Date.now();
      if (now - last > 150 || f >= 1) { last = now; self.postMessage({ type: 'progress', f, words }); }
    }, { y16, crepe, neural });
    /* RHYTHM_2: from the strokes and levels it already has; a fault here must never lose a reading */
    if (RHYTHM_2.ON && r.strokes) { try { r.rhythm2 = readRhythm2(r.strokes, { notes: r.notes, levels: r.levels }); } catch { r.rhythm2 = null; } }
    if (e.data.checkSpeech && !r.oud?.notOud) {
      try {
        const { speechOnly, speechEvidence } = await import('./speech-check.js');
        const evidence = speechEvidence(y22);
        r.clarityCheck = { speech: speechOnly(evidence), ...evidence };
      } catch {
        // A missing optional check must not lose an otherwise usable reading.
        r.clarityCheck = { unavailable:true };
      }
    }
    // the readers' votes and the witnesses go back too since build 2026-12-02.51: they are part of the upload's log
    // UP_EAR_BACK (js/my-songs.js): the 22.05 kHz copy goes back with the result, moved, not copied, for The Ear
    if (e.data.earBack === true) self.postMessage({ type: 'done', result: r, y22 }, [y22.buffer]);
    else self.postMessage({ type: 'done', result: r });
  } catch (err) {
    self.postMessage({ type: 'error', message: err.message || String(err), raw: err.name !== 'Error' });   // raw: the browser's words, not ours (PLAIN_WORDS)
  }
};
