// Runs js/upload-analyze.js off the main thread (My songs, js/my-songs.js), posting progress.
import { analyze } from './upload-analyze.js';
import { NOTES } from './notes.js';

// CREPE tiny weights (media/crepe-tiny.bin): the fourth pitch voter; without them the vote has three voters
const weights = fetch(new URL('../media/crepe-tiny.bin', import.meta.url)).then((r) => (r.ok ? r.arrayBuffer() : null)).then((b) => (b ? new Float32Array(b) : null)).catch(() => null);
self.onmessage = async (e) => {
  const { y22, y32, y44, y16 } = e.data, crepe = await weights;
  let last = 0;
  try {
    const r = analyze(y22, y32, y44, NOTES, (f, words) => {
      const now = Date.now();
      if (now - last > 150 || f >= 1) { last = now; self.postMessage({ type: 'progress', f, words }); }
    }, { y16, crepe });
    r.crepe = !!crepe;
    delete r.witnesses; delete r.votes;
    self.postMessage({ type: 'done', result: r });
  } catch (err) {
    self.postMessage({ type: 'error', message: err.message || String(err) });
  }
};
