// Runs js/upload-analyze.js off the main thread (My songs, js/my-songs.js), posting progress.
import { analyze } from './upload-analyze.js';
import { NOTES } from './notes.js';

self.onmessage = (e) => {
  const { y22, y32, y44 } = e.data;
  let last = 0;
  try {
    const r = analyze(y22, y32, y44, NOTES, (f, words) => {
      const now = Date.now();
      if (now - last > 150 || f >= 1) { last = now; self.postMessage({ type: 'progress', f, words }); }
    });
    delete r.witnesses; delete r.votes;
    self.postMessage({ type: 'done', result: r });
  } catch (err) {
    self.postMessage({ type: 'error', message: err.message || String(err) });
  }
};
