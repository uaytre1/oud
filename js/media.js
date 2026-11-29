// Real recordings of a version, loaded by the owner from his own phone and kept only on the device
// (IndexedDB). Nothing here is uploaded. A known filename and the expected duration select an existing chart.

const DB = 'oudcoach-media', STORE = 'files';
function open() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'key' });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function run(mode, fn) {
  const db = await open();
  try {
    return await new Promise((res, rej) => {
      const t = db.transaction(STORE, mode);
      const req = fn(t.objectStore(STORE));
      t.oncomplete = () => res(req && req.result);
      t.onerror = t.onabort = () => rej(t.error || new Error('Storage transaction interrupted'));
    });
  } finally { db.close(); }
}

export const mediaStore = {
  async get(key) { try { return await run('readonly', (s) => s.get(key)); } catch (_) { return null; } },
  async put(key, blob, name) { try { await run('readwrite', (s) => s.put({ key, blob, name, at: Date.now() })); return true; } catch (_) { return false; } },
  async remove(key) { try { await run('readwrite', (s) => s.delete(key)); } catch (_) {} },
};

// Length of a media file in seconds.
export function durationOf(blob) {
  return new Promise((res) => {
    const v = document.createElement('video'); v.preload = 'metadata'; v.muted = true;
    const url = URL.createObjectURL(blob);
    const done = (d) => { URL.revokeObjectURL(url); res(d); };
    v.onloadedmetadata = () => done(isFinite(v.duration) ? v.duration : NaN);
    v.onerror = () => done(NaN);
    setTimeout(() => done(NaN), 8000);
    v.src = url;
  });
}

// A different performance can have the same length. Send unidentified files to transcription.
export function matchVersion(song, file, duration) {
  if (!Number.isFinite(duration)) return null;
  const base = (file.name || '').toLowerCase().replace(/\.[a-z0-9]+$/, '');
  return song.versions.find(v => v.media && base === v.media.file.toLowerCase() &&
    Math.abs(v.media.duration - duration) < 0.6) || null;
}
