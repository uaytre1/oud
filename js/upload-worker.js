// Runs js/upload-analyze.js off the main thread (My songs, js/my-songs.js), posting progress.
import { analyze } from './upload-analyze.js';
import { pestoModel } from './pesto.js';
import { NOTES } from './notes.js';

// The service worker caches the same pitch models used online.
async function loadPitchWeights(file) {
  try {
    const response = await fetch(new URL('../media/' + file, import.meta.url));
    if (response.ok) return new Float32Array(await response.arrayBuffer());
  } catch (_) {}
  throw new Error('The pitch models could not load. Reconnect and reopen Oud Coach, then try the recording again.');
}

self.onmessage = async (e) => {
  const { y22, y32, y44, y16 } = e.data;
  let last = 0;
  try {
    const [crepe, cqt, pestoWeights] = await Promise.all(
      ['crepe-tiny.bin', 'pesto/cqt.bin', 'pesto/model.bin'].map(loadPitchWeights),
    );
    const pesto = pestoModel(cqt, pestoWeights);
    const r = analyze(y22, y32, y44, NOTES, (f, words) => {
      const now = Date.now();
      if (now - last > 150 || f >= 1) { last = now; self.postMessage({ type: 'progress', f, words }); }
    }, { y16, crepe, pesto });
    delete r.witnesses; delete r.votes;
    self.postMessage({ type: 'done', result: r });
  } catch (err) {
    self.postMessage({ type: 'error', message: err.message || String(err) });
  }
};
