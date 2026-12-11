// My songs: a song made on the phone from an uploaded recording (owner, 2026-11-29: "user uploads a file of oud
// playing, then it analyzes it and gets the plucks exactly good timing, and creates a computer generated out of the
// plucks library and it saves it in users songs"). The file is decoded with Web Audio, analysed in a Worker
// (js/upload-worker.js -> js/upload-analyze.js), and saved on the device only (IndexedDB): the song in
// 'oudcoach-mysongs', the recording in the media store (js/media.js), so Listen can play the original with the notes
// on top. Nothing leaves the phone. Listen plays the notes with his own plucks (js/plucks.js; computer oud as fallback).
import { mediaStore } from './media.js';
import { movieAudio } from './upload-movie-audio.js';
import { zipBlob, shareFile } from './takes.js';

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
    if (r.song.named || uploadNo(r.song.title) || !fileLike(r.song.title)) continue;   // named: he chose it (UP_NAME)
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
// UP_NAME (2026-12-11, a design review: an upload gets "Upload 3 · 11 Dec" and could not be named): he names it himself.
// Asks with the phone's own box; an empty answer or Cancel keeps the name. True when the name changed.
// UP_NAME_FRESH (owner 2026-12-11: "if he pressed the text he doesn't need to delete the generated name ... he types a
// name from the start"): the box starts empty; the present name is only said in the question.
export async function renameMine(song) {
  const t = (prompt(`New name for “${song.title}”`, '') || '').trim().slice(0, 40);
  if (!t || t === song.title) return false;
  await saveName(song, t, true);
  return true;
}
// MOMENT_DECIDE (2026-12-11, the lead's plan: Keep / Remove for "Moments to check"): an uncertain pick ('g') of an
// upload is made a real note (Keep: the flag goes) or taken out (Remove), in the song now shown and in the saved record.
// True when something changed.
export async function decideMoment(song, verId, passId, t, keep) {
  // a NEW pass object (js/library.js caches each built pass by its object) whose levels stay one per note
  const hit = (s) => { const v = s.versions.find((x) => x.id === verId), j = v ? v.passes.findIndex((q) => q.id === passId) : -1;
    const p = j >= 0 ? v.passes[j] : null, i = p ? p.notes.findIndex((n) => n[3] === 'g' && Math.abs(n[0] - t) < 0.0005) : -1;
    if (i < 0) return false;
    const notes = p.notes.slice(), levels = p.levels ? p.levels.slice() : p.levels;
    if (keep) notes[i] = notes[i].slice(0, 3); else { notes.splice(i, 1); if (levels) levels.splice(i, 1); }
    v.passes[j] = { ...p, notes, levels }; return true; };
  const rec = (await mySongs.all()).find((r) => r && r.id === song.id);
  if (!rec || !hit(rec.song)) return false;
  if (rec.song !== song) hit(song);
  rec.song.decided = (rec.song.decided || 0) + 1;
  try { await mySongs.save(rec); } catch (_) { return false; }
  return true;
}
export async function saveName(song, t, named) {
  t = String(t).replace(/[<>]/g, '').trim() || song.title;   // SAFE_NAMES: no markup in a name
  song.title = t; song.named = named;
  const rec = (await mySongs.all()).find((r) => r && r.id === song.id);
  if (rec) { rec.song.title = t; rec.song.named = named; try { await mySongs.save(rec); } catch (_) {} }
}

// ------------------------------------------------------------------ export all uploads (one zip, through the share sheet)
// Per upload a folder: log.json (js/my-songs.js UPLOAD LOG; uploads made before build 2026-12-02.51 have none), song.json
// (the notes as saved) and the recording if the phone kept it; plus summary.txt in plain words. Nothing is sent by itself.
// folder names in plain ASCII (2026-12-04: the Mac's command-line unzip refused "·"): "01 Upload 1 - 2 Dec"; a name with
// no Latin letters or digits (an Arabic title) becomes "upload"
const safe = (t) => String(t || 'upload').replace(/·/g, '-').normalize('NFKD').replace(/[^A-Za-z0-9 .-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40) || 'upload';
const extOf = (rec) => { const m = /\.([a-z0-9]{2,4})$/i.exec(rec.name || ''); return m ? m[1].toLowerCase() : ({ 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'audio/mpeg': 'mp3', 'audio/wav': 'wav', 'audio/x-wav': 'wav' }[rec.blob && rec.blob.type] || 'bin'); };
export function summaryLine(r, k) {
  const s = r.song, p = s.versions[0].passes[0], main = p.notes.filter((n) => n[3] !== 'g').length, L = r.log;
  const made = (kind) => (L && L.reading && L.reading.suggestions || []).filter((c) => c.kind === kind && c.made).length;
  const sp = p.tremolo || [];
  return [`${k}. ${s.title} (${new Date(r.at || Date.parse(s.made) || 0).toLocaleString()})`,
    `   ${p.notes.length} notes, ${main} to practice · ${s.maqam}`,
    L ? `   The Ear: ${made('ADD')} added, ${made('RENAME')} renamed, ${made('REMOVE')} removed (of ${(L.reading && L.reading.suggestions || []).length} suggested) · ${sp.length} tremolos, ${sp.filter((x) => x.way).length} played another way`
      : '   (made before upload logs: no log)',
    L ? `   build ${L.build} · ${L.file.seconds ?? '?'} s of recording · read in ${L.steps['saved recording'] ?? '?'} s${L.errors.length ? ' · problems: ' + L.errors.join('; ') : ''}` : '',
    `   recording ${s.versions[0].media ? 'included' : 'not kept on this phone'}`].filter(Boolean).join('\n');
}
export async function exportUploads(getRecording, onStep = () => {}) {
  const recs = (await mySongs.all()).filter((r) => r && r.song && r.song.versions).sort((a, b) => (a.at || 0) - (b.at || 0));
  if (!recs.length) return 'none';
  const enc = new TextEncoder(), entries = [], lines = [], used = new Set();
  for (let k = 0; k < recs.length; k++) {
    const r = recs[k]; onStep(k, recs.length);
    let dir = `${String(k + 1).padStart(2, '0')} ${safe(r.song.title)}`; while (used.has(dir)) dir += 'b'; used.add(dir);
    entries.push({ name: `${dir}/log.json`, data: enc.encode(JSON.stringify(r.log || { note: 'made before upload logs (build 2026-12-02.51)' }, null, 1)) });
    entries.push({ name: `${dir}/song.json`, data: enc.encode(JSON.stringify(r.song, null, 1)) });
    const media = r.song.versions[0].media ? await getRecording(`${r.id}:upload`) : null;
    if (media && media.blob) entries.push({ name: `${dir}/recording.${extOf(media)}`, data: new Uint8Array(await media.blob.arrayBuffer()) });
    lines.push(summaryLine(r, k + 1));
  }
  entries.unshift({ name: 'summary.txt', data: enc.encode(`Oud Coach uploads (${recs.length}), exported ${new Date().toLocaleString()}\n\n` + lines.join('\n\n') + '\n') });
  const d = new Date(), p = (n) => String(n).padStart(2, '0');
  const f = new File([zipBlob(entries)], `oud-uploads-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.zip`, { type: 'application/zip' });
  return shareFile(f, `Oud uploads (${recs.length})`);
}

// ------------------------------------------------------------------ decoding
const OAC = () => window.OfflineAudioContext || window.webkitOfflineAudioContext;
async function decodeAudio(file) {
  const buf = await file.arrayBuffer(), C = OAC();
  const ctx = new C(1, 1, 44100);
  return new Promise((res, rej) => { const p = ctx.decodeAudioData(buf, res, rej); if (p && p.then) p.then(res, rej); });
}
// UP_BIG (2026-12-11, a design review: a long 4K video is read whole into memory when its audio track can't be taken
// out alone, which can close the page on a phone): over BIG_FILE that is not tried; he is told what to do instead.
export const BIG_FILE = 300e6;
export async function decodeRecording(file) {
  const movie = file.type.startsWith('video/') || /\.(mov|mp4|m4v)$/i.test(file.name || '');
  if (movie) {
    try { return await decodeAudio(await movieAudio(file)); } catch (_) {}
  }
  if ((file.size || 0) > BIG_FILE) throw Object.assign(new Error(`This file is too big to read on a phone (${Math.round(file.size / 1e6)} MB). ${movie ? 'Trim the video to the part you want, or save its sound only' : 'Cut it to the part you want'}, then try again.`), { plain: true });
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
export function createUpload({ $, el, go, toast, awake, onSaved, onPreview, NOTES, build = () => '' }) {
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
    const box = $('#upBody'); if (!box) return;
    onPreview(null);
    box.innerHTML = '';
    if (!job || job.state === 'error') {
      // Keep the file picker and sample comparison within reach on the same screen.
      box.append(el('div', 'up-hero', '<span class="up-disc" aria-hidden="true"><svg class="dic up-ic" viewBox="0 0 32 32" aria-hidden="true"><path class="f" d="M8 3h11l6 6v17a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M8 3h11l6 6v17a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM19 3v6h6"/><path d="M10.5 18v3M13.5 15v9M16.5 17v5"/><circle class="g" cx="24" cy="24" r="6.5"/><path class="d" d="M24 27.2v-6.2M21.4 23.4 24 20.8l2.6 2.6"/></svg></span>'));
      box.append(el('h1', 'up-title', 'Make a song from a recording'));
      box.append(el('p', 'up-lead', 'Choose an oud video or audio file. The app finds the notes in the first five minutes on this device.'));
      if (job && job.state === 'error') box.append(el('p', 'up-error', job.error));
      const b = el('button', 'btn primary wide up-go', 'Choose a recording'); b.type = 'button';
      b.addEventListener('click', () => $('#upFile').click()); box.append(b);
      const demo = el('details', 'upload-demo');
      const slot = el('div');
      demo.append(el('summary', '', 'Try a sound comparison'), el('p', 'muted small', 'Hear the opening of <bdi lang="ar">حب إيه</bdi> in both versions.'), slot);
      demo.addEventListener('toggle', () => {
        if (demo.isConnected) onPreview(demo.open ? slot : null);
      });
      box.append(demo);
      return;
    }
    if (job.state === 'work') {
      box.append(el('div', 'up-spin', '<span class="up-disc" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 18V5.5l10-2v12.5"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/></svg></span>'));   // UPLOAD_LOOK: the rosette turns while it listens
      box.append(el('div', 'up-name', `<bdi>${esc(job.name)}</bdi>`));
      box.append(el('div', 'up-pct', `${Math.min(99, Math.round(job.f * 100))}%`));
      const bar = el('span', 'progress up-bar'); const i = el('i'); i.style.width = `${Math.round(job.f * 100)}%`; bar.append(i); box.append(bar);
      box.append(el('p', 'up-step', esc(job.words)));
      // UP_ETA (2026-12-11, a design review: only a percent and "keep this screen open"; a long file takes minutes): the
      // time left, from the time so far and the share done (shown once a tenth is done), and that he may switch screens
      box.append(el('p', 'muted small up-eta', etaText(job)));
      if (!job.saving) {
        const c = el('button', 'btn second wide', 'Cancel'); c.type = 'button';
        c.addEventListener('click', cancelImport); box.append(c);
      }
      return;
    }
    const s = job.song, v = s.versions[0], main = v.passes[0].notes.filter((n) => n[3] !== 'g').length;
    const unsure = v.passes[0].notes.filter((n) => n[3] === 'g' && NOTES[n[1]] && NOTES[n[1]].midi >= 41).length;   // what "All notes" adds (F2)
    const unlabelled = v.passes[0].unlabelledPicks?.length || 0;
    // UP_RESULT (2026-12-11, the owner: after reading it asks him to name it; the suggestion is kept when he types nothing,
    // and typing starts from an empty box): a plain "ready" line, the name box (visible label, the suggestion as a readable
    // grey hint, 16 px so iPhone does not zoom, Done key), then the facts as three tiles
    job.suggest ??= s.title;
    box.append(el('h1', 'up-ready up-done', '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M7.5 12.5l3 3 6-6.5"/></svg>Your song is ready'));
    const field = el('label', 'up-field'), inp = el('input', 'up-name-in');
    Object.assign(inp, { type: 'text', placeholder: job.suggest, maxLength: 40, autocomplete: 'off', value: job.typed || '' });
    inp.setAttribute('enterkeyhint', 'done'); inp.setAttribute('autocapitalize', 'words'); inp.setAttribute('dir', 'auto'); inp.setAttribute('aria-describedby', 'upNameHelp');
    const help = el('small', 'up-help', `Leave it empty to keep “<bdi>${esc(job.suggest)}</bdi>”.`); help.id = 'upNameHelp';
    field.append(el('span', 'up-flabel', 'Name your song'), inp, help); box.append(field);
    let nameTimer = 0;
    const mine = job, suggest = job.suggest;   /* (review) a timer from an earlier render never touches a later job */
    const applyName = async () => { clearTimeout(nameTimer); if (job !== mine) return; const typed = inp.value.trim().slice(0, 40), t = typed || suggest;
      if (t === s.title && !!typed === !!s.named) return; await saveName(s, t, !!typed); onSaved(s, false); };
    job.applyName = applyName;
    inp.addEventListener('input', () => { if (job) job.typed = inp.value; clearTimeout(nameTimer); nameTimer = setTimeout(applyName, 600); });
    inp.addEventListener('change', applyName);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } });
    if (job.cut) box.append(el('p', 'muted small', `Only the first ${MAX_SECONDS / 60} minutes of the recording were read.`));
    /* UP_SURE (2026-12-11, a design review: how sure the app is, in one plain line): now the third tile */
    { const all = main + unsure + unlabelled, share = all ? main / all : 1, word = share >= 0.85 ? 'Clear' : share >= 0.65 ? 'Mostly clear' : 'Hard to hear';
      const facts = el('div', 'up-facts'), tile = (b, sm, cls = '') => facts.append(el('div', 'up-fact ' + cls, `<b>${b}</b><small>${sm}</small>`));
      tile(esc(s.maqam), 'likely maqam'); tile(main, 'notes to practice');
      tile(word, unsure + unlabelled ? `${unsure + unlabelled} unsure left out` : 'every note sure', 'up-sure');
      box.append(facts); }
    const preview = el('div', 'upload-playback'); box.append(preview);
    onPreview(preview, s);
    box.append(el('p', 'muted small', v.media
      ? `Saved in My songs.${unsure ? ` Turn on “All ${v.passes[0].notes.length} notes” in lesson Options to practice the ${unsure} uncertain picks too.` : ''}`
      : 'Notes saved in My songs.'));
    if (unlabelled) box.append(el('p', 'muted small', `${unlabelled} ${unlabelled === 1 ? 'pick has' : 'picks have'} an unclear pitch.`));
    const open = async (mode) => { const sg = job.song; await job.applyName?.(); job = null; onSaved(sg, mode); };
    const o = el('button', 'btn primary wide', 'Open song and practice'); o.type = 'button';
    o.addEventListener('click', () => open('song')); box.append(o);
    const a = el('button', 'btn second wide', 'Make another'); a.type = 'button';
    a.addEventListener('click', async () => { await job.applyName?.(); job = null; render(); }); box.append(a);
  }
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // PROG_SMOOTH (2026-12-04, the owner: the bar "goes from 0 to 99%, and it gets stuck to 99% ... I want it to go smoothly
  // from 0 to 100%, so that people can know how fast it's loading"): ONE bar over every step, each with its share by the
  // time it usually takes (reading 3-45; then The Ear Pass and the tremolo choice share 45-96 by their usual times, only
  // the ones that run; saving 96-98; 100 only when saved), moving inside a step by its own progress, never back, and a
  // half-second clock that moves it 1 when it has stood 2.5 s (up to 98), the step named in plain words under it.
  const PROG_SMOOTH = true, PROG_EVEN = true;
  const STEP0 = { open: [0, 0.03, 'Opening the recording'], read: [0.03, 0.45, 'Listening to the pitch'], ear: [0.45, 0.68, 'Checking the notes by ear'],
    trem: [0.68, 0.96, 'Shaping the tremolos'], save: [0.96, 0.98, 'Saving'] };
  const STEP = {};   // this upload's shares (STEP0 copied at each start; a step may start lower, PROG_EVEN)
  const OLD = { open: [0.01, 0.01], read: [0.02, 0.98], ear: [0.985, 0.989], trem: [0.989, 0.989], save: [0.99, 0.99] };
  const plan = (ear, trem) => {   // the steps that will run share 45-96 by their usual times (the logs: ear pass 1, tremolos 1.3)
    const w = (ear ? 1 : 0) + (trem ? 1.3 : 0); if (!w) return;
    let a = 0.45; if (ear) { STEP.ear = [a, a + 0.51 / w, STEP.ear[2]]; a = STEP.ear[1]; } if (trem) STEP.trem = [a, 0.96, STEP.trem[2]];
  };
  const goP = (k, f, words) => {
    if (job && job.stepK !== k) {
      job.stepK = k; job.stepAt = Date.now();
      // PROG_EVEN (2026-12-04): a step starts from where the bar is, not from its planned share (a step that ended early made
      // the bar jump to the next share: 78 -> 96 at "Saving")
      if (PROG_EVEN && STEP[k] && (job.f || 0) < STEP[k][0] && (job.f || 0) < STEP[k][1]) STEP[k] = [job.f || 0, STEP[k][1], STEP[k][2]];
    }
    const [a, b] = PROG_SMOOTH ? STEP[k] : OLD[k], x = Math.max(0, Math.min(1, f || 0));
    setP(a + (b - a) * x, PROG_SMOOTH ? STEP[k][2] : words || STEP[k][2]);
  };
  const etaText = (j) => { const el0 = j.startAt ? (Date.now() - j.startAt) / 1000 : 0, left = j.f > 0.1 && el0 > 5 ? el0 * (1 - j.f) / j.f : null;
    return `${left != null ? (left < 60 ? 'Less than a minute left · ' : `About ${Math.round(left / 60)} min left · `) : ''}Keep the app open; you can use other screens meanwhile.`; };   // UP_ETA
  const setP = (f, words) => { if (!job) return; if (PROG_SMOOTH) { f = Math.max(job.f || 0, f);
    if (PROG_EVEN) { const now = Date.now(), dt = Math.max(0.05, (now - (job.setAt || now)) / 1000); job.setAt = now; f = Math.min(f, (job.f || 0) + 0.08 * dt); }   /* PROG_EVEN: at most 8 points a second, so never more than 5 between two looks */ if (Math.round(f * 100) !== Math.round((job.f || 0) * 100)) job.changed = Date.now(); } job.f = f; job.words = words; if (!view().hidden) { const p = $('#upBody .up-pct'), b = $('#upBody .up-bar i'), w = $('#upBody .up-step'); if (p) { p.textContent = `${Math.min(99, Math.round(f * 100))}%`; b.style.width = `${Math.round(f * 100)}%`; w.textContent = words; const e = $('#upBody .up-eta'); if (e) e.textContent = etaText(job); } else render(); } };
  // again: an upload already saved (READ_AGAIN, 2026-12-04, the lead: an old upload "gets the live fixes and a log"):
  // its saved recording is read by today's app; the song keeps its id, name and recording, its notes are replaced
  async function start(file, again = null) {
    if (job?.saving) return;
    cancelImport();
    const own = (file.name || '').replace(/[<>]/g, '').replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').trim();
    let name = again ? again.song.title : own;
    if (!again && fileLike(own)) { const recs = await mySongs.all(); name = uploadName(Math.max(recs.length, ...recs.map((r) => uploadNo(r?.song?.title))) + 1, Date.now()); }
    const me = job = { state: 'work', f: 0, words: 'Opening the recording', name, startAt: Date.now() };
    // UPLOAD LOG (2026-12-03, the owner: "all upload logs can get saved and then an export all button with everything you
    // need to make this better"): saved with the song; leaves the phone only through Export all uploads (exportUploads)
    const T0 = performance.now(), log = { build: build(), made: new Date().toISOString(), readAgain: again ? { from: (again.log && again.log.build) || 'before upload logs', first: again.at || null } : undefined, file: { name: file.name || '', type: file.type || '', size: file.size || 0 }, steps: {}, errors: [] };
    const step = (k) => { log.steps[k] = Math.round(performance.now() - T0) / 1000; };
    awake.on(); render();
    try {
      let ab;
      try { ab = await decodeRecording(file); } catch (e) { throw new Error(e && e.plain ? e.message : 'The audio track could not be read. Try exporting the video as MP4 or its audio as M4A or WAV.'); }
      if (job !== me) return;
      const ch = ab.numberOfChannels, n = Math.min(ab.length, Math.round(MAX_SECONDS * ab.sampleRate));
      let x = new Float32Array(n);
      for (let c = 0; c < ch; c++) { const d = ab.getChannelData(c); for (let i = 0; i < n; i++) x[i] += d[i] / ch; }
      const duration = ab.length / ab.sampleRate;
      me.seconds = duration; me.cut = duration > MAX_SECONDS + 1; /* only the first MAX_SECONDS are read: said on the result */ log.file.seconds = +duration.toFixed(3); log.file.rate = ab.sampleRate; log.file.channels = ch; step('decoded');
      const rate = ab.sampleRate;
      ab = null;
      if (duration < 2) throw new Error('This recording is too short. Choose one of at least a few seconds.');
      for (const k in STEP0) STEP[k] = STEP0[k].slice();
      goP('open', 0.5);
      if (PROG_SMOOTH) {   // the clock: never still more than 3 s, never past 98 before the song is saved
        me.changed = Date.now();
        me.tick = setInterval(() => {
          if (job !== me || me.state !== 'work') { clearInterval(me.tick); return; }
          // eased by the clock: each step moves toward its end by its usual time (about 1.3, 0.6 and 1 times the
          // recording's length for the reading, The Ear Pass and the tremolos), and 1 more after 1.5 s standing
          const k = me.stepK, E = { open: 2, read: 1.3, ear: 0.6, trem: 1, save: 1 }[k] * (k === 'open' || k === 'save' ? 1 : Math.max(4, me.seconds || 20));
          if (k && STEP[k]) { const [a, b] = STEP[k]; setP(a + (b - a) * Math.min(0.95, (Date.now() - me.stepAt) / 1000 / E), me.words); }
          if (Date.now() - (me.changed || 0) >= 1500 && me.f < 0.98) setP(Math.min(0.98, me.f + 0.01), me.words);
        }, 400);
      }
      const y44 = await resample(x, rate, 44100), y22 = await resample(x, rate, 22050), y32 = await resample(x, rate, 32000), y16 = await resample(x, rate, 16000);
      x = null;
      if (job !== me) return;
      const yEar = y22.slice();   // the recording for the page's ear (y22 goes to the worker)
      step('resampled');
      const r = await new Promise((res, rej) => {
        const w = new Worker(new URL('./upload-worker.js', import.meta.url), { type: 'module' });
        const stop = () => { w.terminate(); me.cancelWorker = null; };
        me.cancelWorker = () => { stop(); rej(new Error('Import cancelled.')); };
        w.onmessage = ({ data: m }) => {
          if (job !== me) return;
          if (m.type === 'progress') { goP('read', m.f, m.words); return; }
          stop();
          if (m.type === 'done') res(m.result);
          else rej(new Error(m.message));
        };
        w.onerror = (e) => { stop(); rej(new Error(e.message || 'The analysis stopped.')); };
        w.postMessage({ y22, y32, y44, y16 }, [y22.buffer, y32.buffer, y44.buffer, y16.buffer]);
      });
      if (job !== me) return;
      plan(!!(r.suggestions && r.suggestions.length), !!(r.earTrem && r.tremolo && r.tremolo.length));
      step('read'); log.notesRead = r.notes.map((n) => n.slice()); log.levelsRead = r.levels ? r.levels.slice() : null;
      // THE EAR PASS over THE SUGGESTER's list (js/upload-analyze.js `suggestions`): each proposed change (ADD, RENAME,
      // REMOVE) is made only where THE EAR (js/ear.js; docs/memory/songs-and-audio/the-ear.md) rates the 2 s around it higher
      if (r.suggestions && r.suggestions.length) {
        const t0 = Date.now();
        goP('ear', 0);
        try {
          const [{ earPass }, { renderPlucks }] = await Promise.all([import('./ear.js'), import('./plucks.js')]);
          const made = await earPass(r, yEar, NOTES, (notes) => renderPlucks(notes, 1, { sr: 22050 }), (f) => { if (job === me) goP('ear', f); });   // a cancelled reading never moves the new one's bar
          r.earMade = made.length; r.earSeconds = (Date.now() - t0) / 1000;
        } catch (e) { r.earMade = 0; log.errors.push('ear pass: ' + (e && e.message || e)); }   // never block a song on the ear: the notes stay as written
        step('ear pass');
        if (job !== me) return;
      }
      if ((r.melAfter && r.melAfter.length) || (r.restrikeAfter && r.restrikeAfter.length)) { try { const { applyMelAfter, applyRestrikeAfter, mergeDoubles } = await import('./ear.js'); applyMelAfter(r, NOTES); applyRestrikeAfter(r, NOTES); mergeDoubles(r, NOTES); } catch (e) { log.errors.push('melody renames / re-strikes: ' + (e && e.message || e)); } }   // MEL_AFTER, when The Ear Pass did not make them
      // THE EAR, TREMOLO (EAR_TREM): for each tremolo span, the way of playing it The Ear rates highest (saved on the span)
      if (r.earTrem && r.tremolo && r.tremolo.length) {
        goP('trem', 0);
        try {
          const [{ earTrem }, { renderPlucks }] = await Promise.all([import('./ear.js'), import('./plucks.js')]);
          r.earTremChanged = await earTrem(r, yEar, NOTES, (notes, spans) => renderPlucks(notes, 1, { sr: 22050, spans }), (f) => { if (job === me) goP('trem', f); });
        } catch (e) { r.tremolo.forEach((sp) => { delete sp.way; }); log.errors.push('ear tremolo: ' + (e && e.message || e)); }   // never block a song on the ear: as written
        step('ear tremolo');
        if (job !== me) return;
      }
      if (!r.notes.some(n => n[3] !== 'g')) {
        throw new Error('No clear notes could be confirmed for practice. Try a short passage with clearly picked oud notes.');
      }
      const id = again ? again.id : 'my-' + Date.now().toString(36), song = makeSong(r, { id, name, duration });
      if (again?.song?.named) song.named = true;   // (review) Read again keeps a name he chose
      me.saving = true;
      goP('save', 0);
      if (!view().hidden) render();
      const recording = `${id}:upload`;
      const kept = again ? !!(await mediaStore.get(recording)) : await mediaStore.put(recording, file, file.name || name);   // read again: the saved recording stays as it is
      if (!kept) song.versions[0].media = null;
      step('saved recording'); log.recordingKept = !!kept;
      try {
        const [E, P] = await Promise.all([import('./ear.js'), import('./plucks.js')]);
        log.switches = { analyzer: r.switches || null, ear: E.SWITCHES || null, player: P.SWITCHES || null };
      } catch (e) { log.errors.push('switches: ' + (e && e.message || e)); }
      log.reading = r;   // everything the analyzer read and decided: notes, levels, votes, witnesses, tremolo spans and ways, suggestions with The Ear's scores
      try {
        await mySongs.save({ id, song, at: again ? again.at || Date.now() : Date.now(), log });
      } catch (error) {
        if (kept && !again) await mediaStore.remove(recording);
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
  async function readAgain(id) {   // false when the phone has no recording for it
    const rec = (await mySongs.all()).find((x) => x && x.id === id), media = rec && await mediaStore.get(`${id}:upload`);
    if (!rec || !media || !media.blob) return false;
    start(new File([media.blob], media.name || 'recording', { type: media.blob.type || '' }), rec);
    return true;
  }
  return { render, start, readAgain, busy: () => !!job && job.state === 'work' };
}
