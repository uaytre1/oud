// UPLOAD_RESUME (2026-12-18, Builder 1; the summary's open item: long uploads stop at about 50 % on his iPhone).
// Measured on the Mac (tools/lab/ui-tests/upload-phone-cost.cjs): of a 5-minute recording's 493 s, the reader takes 355 s,
// and the bar stands at about 50 % when The Ear starts, after the reader. So when the page dies there, the slowest part
// is already done and is lost with it. With this switch on, each finished step's result is kept on the phone, and
// choosing the same recording again goes on from the last finished step instead of starting over.
// Accuracy: nothing is computed differently. A step's result is the very object the next step gets; it is reused only
// for the same sound (a fingerprint of the decoded samples, not the file's name or date), the same app build and the
// same options. Only one recording is kept, for a day; a finished, cancelled or different upload replaces or clears it.
// Off: the upload runs exactly as before. ON since 2026-12-18 (morning, 10): interrupted 60 s and 5 min uploads gave the very
// notes and maqam of the uninterrupted ones. Off in one step: set this false; or, on one device, localStorage
// 'oudcoach.uploadResume' = 'false' ('true' turns it on where the constant is false).
export const UPLOAD_RESUME = true;
export function resumeOn() {
  let v = null;
  try { v = globalThis.localStorage?.getItem('oudcoach.uploadResume') ?? null; } catch { v = null; }
  return v === 'true' ? true : v === 'false' ? false : UPLOAD_RESUME;
}
// the steps in order; a saved step means every step up to it is done
export const RESUME_STEPS = ['read', 'ear', 'trem'];
export const pastStep = (from, step) => !!from && RESUME_STEPS.indexOf(from) >= RESUME_STEPS.indexOf(step);

const DB = 'oudcoach-resume', STORE = 'steps', KEY = 'last', EXPIRES = 24 * 60 * 60 * 1000;
function open() {
  return new Promise((res, rej) => {
    const q = indexedDB.open(DB, 1);
    q.onupgradeneeded = () => q.result.createObjectStore(STORE);
    q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error);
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
// the sound itself (mono samples and their rate) plus what else changes a reading (build, options): null when the
// browser cannot hash (no secure context), and then nothing is kept
export async function fingerprint(x, rate, extra = '') {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle || !x || !x.length) return null;
  const h = new Uint8Array(await subtle.digest('SHA-256', x));
  return [...h].map((b) => b.toString(16).padStart(2, '0')).join('') + '|' + rate + '|' + x.length + '|' + extra;
}
export async function loadStep(fp, now = Date.now()) {
  if (!fp) return null;
  const x = await run('readonly', (s) => s.get(KEY));
  if (!x || x.fp !== fp || !RESUME_STEPS.includes(x.step) || !x.r || !(now - x.at >= 0 && now - x.at < EXPIRES)) return null;
  return x;
}
// read: what the log keeps of the reader's own notes (The Ear changes r's notes after it)
export async function saveStep(fp, step, r, read = null, now = Date.now()) {
  if (!fp || !RESUME_STEPS.includes(step)) return false;
  await run('readwrite', (s) => s.put({ fp, step, r, read, at: now, resumes: 0 }, KEY));
  return true;
}
// the kept step whatever its sound (for the restart message), and a count of the tries that went on from it: a second
// stop in the same place is then said plainly (a shorter recording is the way out, not the same advice again)
export async function peekStep(now = Date.now()) {
  const x = await run('readonly', (s) => s.get(KEY));
  return x && now - x.at >= 0 && now - x.at < EXPIRES ? { step: x.step, resumes: x.resumes || 0, build: String(x.fp || '').split('|')[3] ?? '' } : null;   // build: KEPT_TRUE (js/safe.js): another build's steps are never used
}
export async function markResumed(fp) {
  await run('readwrite', (s) => { const q = s.get(KEY); q.onsuccess = () => { const x = q.result; if (x && x.fp === fp) s.put({ ...x, resumes: (x.resumes || 0) + 1 }, KEY); }; return q; });
}
export async function clearSteps() { await run('readwrite', (s) => s.delete(KEY)); }
