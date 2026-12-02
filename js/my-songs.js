// My songs: a song made on the phone from an uploaded recording (owner, 2026-11-29: "user uploads a file of oud
// playing, then it analyzes it and gets the plucks exactly good timing, and creates a computer generated out of the
// plucks library and it saves it in users songs"). The file is decoded with Web Audio, analysed in a Worker
// (js/upload-worker.js -> js/upload-analyze.js), and saved on the device only (IndexedDB): the song in
// 'oudcoach-mysongs', the recording in the media store (js/media.js), so Listen can play the original with the notes
// on top. Nothing leaves the phone. Listen plays the notes with his own plucks (js/plucks.js; computer oud as fallback).
import { mediaStore } from './media.js';
import { movieAudio } from './upload-movie-audio.js';

const DB = 'oudcoach-mysongs', STORE = 'songs', MAX_SECONDS = 300;
function open() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'id' });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function run(mode, fn) {
  const db = await open();
  try {
    return await new Promise((res, rej) => {
      const t = db.transaction(STORE, mode), req = fn(t.objectStore(STORE));
      t.oncomplete = () => res(req && req.result); t.onerror = t.onabort = () => rej(t.error);
    });
  } finally { db.close(); }
}
// Short plain names (owner 2026-12-02: "the recordings uploaded names aren't good, they come out very long from the
// iPhone ... just short naming"): a file's own name is kept only when it reads like words (24 characters or fewer, no
// long code-like run, not IMG_/VID_/RPReplay...); otherwise "Upload N · 2 Dec". Old uploads are renamed on load.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const fileLike = (t) => !t || t.length > 24 || /[A-Za-z0-9]{12,}/.test(t) || /^(img|vid|mov|rpreplay|screen ?recording|trim|copy of|v\d{4})/i.test(t.trim());
export const uploadName = (n, ms) => { const d = new Date(ms); return `Upload ${n} · ${d.getDate()} ${MONTHS[d.getMonth()]}`; };
const uploadNo = (t) => { const m = /^Upload (\d+) ·/.exec(t || ''); return m ? +m[1] : 0; };
// every saved upload with a file-like name gets a short one (saved back); returns the records, oldest first
export async function shortNames(recs) {
  const ok = recs.filter((r) => r && r.song && r.song.versions).sort((a, b) => (a.at || 0) - (b.at || 0) || (a.id < b.id ? -1 : 1));
  let n = Math.max(0, ...ok.map((r) => uploadNo(r.song.title)));
  for (const r of ok) {
    if (uploadNo(r.song.title) || !fileLike(r.song.title)) continue;
    r.song.title = uploadName(++n, r.at || Date.parse(r.song.made) || Date.now());
    try { await mySongs.save(r); } catch (_) {}
  }
  return ok;
}
export const mySongs = {
  // never block the app on storage: give up after 2 s
  async all() {
    try { return await Promise.race([run('readonly', (s) => s.getAll()), new Promise((r) => setTimeout(() => r([]), 2000))]) || []; } catch (_) { return []; }
  },
  async save(rec) { await run('readwrite', (s) => s.put(rec)); },
  async remove(id) { try { await run('readwrite', (s) => s.delete(id)); } catch (_) {} },
};

// ------------------------------------------------------------------ decoding
const OAC = () => window.OfflineAudioContext || window.webkitOfflineAudioContext;
async function decodeAudio(file) {
  const buf = await file.arrayBuffer(), C = OAC();
  const ctx = new C(1, 1, 44100);
  return new Promise((res, rej) => { const p = ctx.decodeAudioData(buf, res, rej); if (p && p.then) p.then(res, rej); });
}
export async function decodeRecording(file) {
  const movie = file.type.startsWith('video/') || /\.(mov|mp4|m4v)$/i.test(file.name || '');
  if (movie) {
    try { return await decodeAudio(await movieAudio(file)); } catch (_) {}
  }
  return decodeAudio(file);
}
// band-limited resampling (windowed sinc), used when the browser cannot render at that rate
function resampleJS(x, sIn, sOut) {
  const r = sOut / sIn, n = Math.floor(x.length * r), out = new Float32Array(n), fc = Math.min(1, r), half = 16;
  for (let i = 0; i < n; i++) {
    const c = i / r, a = Math.ceil(c - half / fc), b = Math.floor(c + half / fc); let s = 0;
    for (let j = Math.max(0, a); j <= Math.min(x.length - 1, b); j++) {
      const d = (j - c) * fc, w = 0.5 + 0.5 * Math.cos(Math.PI * d / half), sinc = d === 0 ? 1 : Math.sin(Math.PI * d) / (Math.PI * d);
      s += x[j] * fc * sinc * w;
    }
    out[i] = s;
  }
  return out;
}
async function resample(x, sIn, sOut) {
  if (sIn === sOut) return x;
  try {
    const C = OAC(), n = Math.ceil(x.length * sOut / sIn), c = new C(1, n, sOut), b = c.createBuffer(1, x.length, sIn);
    b.copyToChannel(x, 0); const s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start();
    return (await c.startRendering()).getChannelData(0).slice();
  } catch (_) { return resampleJS(x, sIn, sOut); }
}

// ------------------------------------------------------------------ the song
const TONIC = { do: 'Do', doS: 'Do♯', re: 'Re', miB: 'Mi♭', mi: 'Mi', fa: 'Fa', faS: 'Fa♯', sol: 'Sol', laB: 'La♭', la: 'La', si: 'Si♭', siN: 'Si' };
export function makeSong(r, { id, name, duration }) {
  const main = r.notes.filter((n) => n[3] !== 'g').length;
  return {
    id, title: name, titleEn: 'My song', artist: '', part: 'Whole recording', mine: true,
    maqam: `${r.maqamFamily} on ${TONIC[r.tonic] || r.tonic}`, made: new Date().toISOString().slice(0, 10),
    versions: [{
      id: 'upload', name: 'My oud notes',
      about: `Made on this phone: ${r.notes.length} picks, ${main} checked by Three Witnesses (asked in Slowly), the rest heard only.`,
      media: { file: id, duration: +duration.toFixed(3), starts: { p1: r.start } },
      source: `js/upload-analyze.js on the phone; maqam ${r.maqam}, tuning ${r.offset >= 0 ? '+' : ''}${r.offset.toFixed(2)}; ${main} of ${r.notes.length} notes confirmed.`,
      passes: [{ id: 'p1', title: 'Whole recording', end: +r.end.toFixed(3), notes: r.notes, levels: r.levels, unlabelledPicks: r.unlabelledPicks, tremolo: r.tremolo }],   // tremolo: spans for Listen (js/plucks.js TREM_PLAY)
    }],
  };
}

// ------------------------------------------------------------------ the screen (#/upload)
// One job at a time; it keeps going if he leaves the screen, and says when the song is ready.
export function createUpload({ $, el, go, toast, awake, onSaved, NOTES }) {
  let job = null;          // { state: 'work' | 'done' | 'error', f, words, name, song, error, cancelWorker, saving }
  const view = () => $('#uploadView');
  function cancelImport() {
    if (job?.state !== 'work' || job.saving) return;
    const cancelled = job;
    job = null;
    cancelled.cancelWorker?.();
    awake.off();
    render();
  }

  function render() {
    const box = $('#upBody'); if (!box) return; box.innerHTML = '';
    if (!job || job.state === 'error') {
      box.append(el('p', 'up-lead', 'Turn an oud recording into a song you can listen to and practise.'));
      box.append(el('p', 'muted small', 'Pick an audio or video file. The app checks the first 5 minutes on this device.'));
      if (job && job.state === 'error') box.append(el('p', 'up-error', job.error));
      const b = el('button', 'btn primary wide', 'Choose a recording'); b.type = 'button';
      b.addEventListener('click', () => $('#upFile').click()); box.append(b);
      return;
    }
    if (job.state === 'work') {
      box.append(el('div', 'up-name', `<bdi>${esc(job.name)}</bdi>`));
      box.append(el('div', 'up-pct', `${Math.round(job.f * 100)}%`));
      const bar = el('span', 'progress up-bar'); const i = el('i'); i.style.width = `${Math.round(job.f * 100)}%`; bar.append(i); box.append(bar);
      box.append(el('p', 'up-step', esc(job.words)));
      box.append(el('p', 'muted small', 'Keep this screen open.'));
      if (!job.saving) {
        const c = el('button', 'btn second wide', 'Cancel'); c.type = 'button';
        c.addEventListener('click', cancelImport); box.append(c);
      }
      return;
    }
    const s = job.song, v = s.versions[0], main = v.passes[0].notes.filter((n) => n[3] !== 'g').length;
    const unsure = v.passes[0].notes.filter((n) => n[3] === 'g' && NOTES[n[1]] && NOTES[n[1]].midi >= 41).length;   // what "All notes" adds (F2)
    const unlabelled = v.passes[0].unlabelledPicks?.length || 0;
    box.append(el('h1', 'up-name up-done', `<bdi>${esc(s.title)}</bdi>`));
    box.append(el('p', 'up-lead', `Maqam estimate: ${s.maqam} · ${main} notes to practise`));
    box.append(el('p', 'muted small', v.media
      ? `Saved in My songs.${unsure ? ` ${unsure} of ${v.passes[0].notes.length} notes are left out of practice (the app is not sure of them). To practise them too, tap “All ${v.passes[0].notes.length} notes” on the lesson screen.` : ''}`
      : 'Notes saved in My songs. This device could not save the original recording.'));
    if (unlabelled) box.append(el('p', 'muted small', `${unlabelled} ${unlabelled === 1 ? 'pick has' : 'picks have'} an unclear pitch.`));
    const open = mode => { const sg = job.song; job = null; onSaved(sg, mode); };
    if (v.media) {
      const review = el('button', 'btn primary wide', 'Check with your recording'); review.type = 'button';
      review.addEventListener('click', () => open('review')); box.append(review);
    }
    const o = el('button', `btn ${v.media ? 'second' : 'primary'} wide`, 'Open the song'); o.type = 'button';
    o.addEventListener('click', () => open('song')); box.append(o);
    const a = el('button', 'btn second wide', 'Make another'); a.type = 'button';
    a.addEventListener('click', () => { job = null; render(); }); box.append(a);
  }
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const setP = (f, words) => { if (!job) return; job.f = f; job.words = words; if (!view().hidden) { const p = $('#upBody .up-pct'), b = $('#upBody .up-bar i'), w = $('#upBody .up-step'); if (p) { p.textContent = `${Math.round(f * 100)}%`; b.style.width = `${Math.round(f * 100)}%`; w.textContent = words; } else render(); } };
  async function start(file) {
    if (job?.saving) return;
    cancelImport();
    const own = (file.name || '').replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').trim();
    let name = own;
    if (fileLike(own)) { const recs = await mySongs.all(); name = uploadName(Math.max(recs.length, ...recs.map((r) => uploadNo(r?.song?.title))) + 1, Date.now()); }
    const me = job = { state: 'work', f: 0, words: 'Opening the recording', name };
    awake.on(); render();
    try {
      let ab;
      try { ab = await decodeRecording(file); } catch (_) { throw new Error('The audio track could not be read. Try exporting the video as MP4 or its audio as M4A or WAV.'); }
      if (job !== me) return;
      const ch = ab.numberOfChannels, n = Math.min(ab.length, Math.round(MAX_SECONDS * ab.sampleRate));
      let x = new Float32Array(n);
      for (let c = 0; c < ch; c++) { const d = ab.getChannelData(c); for (let i = 0; i < n; i++) x[i] += d[i] / ch; }
      const duration = ab.length / ab.sampleRate;
      const rate = ab.sampleRate;
      ab = null;
      if (duration < 2) throw new Error('This recording is too short. Choose one of at least a few seconds.');
      setP(0.01, 'Opening the recording');
      const y44 = await resample(x, rate, 44100), y22 = await resample(x, rate, 22050), y32 = await resample(x, rate, 32000), y16 = await resample(x, rate, 16000);
      x = null;
      if (job !== me) return;
      const yEar = y22.slice();   // the recording for the page's ear (y22 goes to the worker)
      const r = await new Promise((res, rej) => {
        const w = new Worker(new URL('./upload-worker.js', import.meta.url), { type: 'module' });
        const stop = () => { w.terminate(); me.cancelWorker = null; };
        me.cancelWorker = () => { stop(); rej(new Error('Import cancelled.')); };
        w.onmessage = ({ data: m }) => {
          if (job !== me) return;
          if (m.type === 'progress') { setP(0.02 + 0.96 * m.f, m.words); return; }
          stop();
          if (m.type === 'done') res(m.result);
          else rej(new Error(m.message));
        };
        w.onerror = (e) => { stop(); rej(new Error(e.message || 'The analysis stopped.')); };
        w.postMessage({ y22, y32, y44, y16 }, [y22.buffer, y32.buffer, y44.buffer, y16.buffer]);
      });
      if (job !== me) return;
      // THE EAR PASS, ADD (EAR_ADD in js/upload-analyze.js): the missed fast notes the analyzer proposes are kept only where
      // THE EAR (js/ear.js; docs/memory/songs-and-audio/the-ear.md) rates the 2 s around each higher with it
      if (r.earAdd && r.earAdd.length) {
        const t0 = Date.now();
        setP(0.985, 'Checking each note by ear');
        try {
          const [{ earAdd }, { renderPlucks }] = await Promise.all([import('./ear.js'), import('./plucks.js')]);
          const kept = await earAdd(r, yEar, NOTES, (notes) => renderPlucks(notes, 1, { sr: 22050 }), (f) => setP(0.985 + 0.004 * f, 'Checking each note by ear'));
          for (const c of kept) {
            let k = r.notes.findIndex((n) => n[0] > c.t); if (k < 0) k = r.notes.length;
            r.notes.splice(k, 0, c.note); if (r.levels) r.levels.splice(k, 0, c.level);
          }
          r.earKept = kept.length; r.earSeconds = (Date.now() - t0) / 1000;
        } catch (_) { r.earKept = 0; }   // never block a song on the ear: the candidates are simply left out
        if (job !== me) return;
      }
      // THE EAR PASS, RENAME (EAR_RENAME): a proposed new name is made only where The Ear's 2 s around it rise
      if (r.earRename && r.earRename.length) {
        setP(0.989, 'Checking each note by ear');
        try {
          const [{ earRename }, { renderPlucks }] = await Promise.all([import('./ear.js'), import('./plucks.js')]);
          r.earRenamed = (await earRename(r, yEar, NOTES, (notes) => renderPlucks(notes, 1, { sr: 22050 }))).length;
        } catch (_) { r.earRenamed = 0; }   // never block a song on the ear: the notes stay as written
        if (job !== me) return;
      }
      if (!r.notes.some(n => n[3] !== 'g')) {
        throw new Error('No clear notes could be confirmed for practice. Try a short passage with clearly picked oud notes.');
      }
      const id = 'my-' + Date.now().toString(36), song = makeSong(r, { id, name, duration });
      me.saving = true;
      setP(0.99, 'Saving your song');
      if (!view().hidden) render();
      const recording = `${id}:upload`;
      const kept = await mediaStore.put(recording, file, file.name || name);
      if (!kept) song.versions[0].media = null;
      try {
        await mySongs.save({ id, song, at: Date.now() });
      } catch (error) {
        if (kept) await mediaStore.remove(recording);
        throw error;
      }
      me.saving = false;
      me.state = 'done'; me.song = song; awake.off();
      onSaved(song, false);
      if (view().hidden) toast(`Your song “${name}” is ready in Songs.`, 5000); else render();
    } catch (e) {
      if (job !== me) return;
      me.saving = false;
      me.state = 'error'; me.error = e.message || String(e); awake.off(); if (!view().hidden) render(); else toast(me.error, 5000);
    }
  }
  $('#upFile').addEventListener('change', (e) => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) start(f); });
  return { render, start, busy: () => !!job && job.state === 'work' };
}
