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

// Some WebKit sessions reject even a one-byte File in IndexedDB while
// ordinary binary records work. Prefer a single native Blob. On a confirmed
// representation error, copy one bounded chunk at a time and publish a
// manifest only once every chunk is committed. Existing string keys and
// records remain readable. Array keys form a separate, internal namespace.
const CHUNK = 1024 * 1024;
const PART = 'oudcoach.part.v1', STAGING = 'oudcoach.pending.v1';
const validToken = t => typeof t === 'string' && /^[0-9a-f]{32}$/.test(t);
const partRange = token => IDBKeyRange.bound([PART, token, 0], [PART, token, Number.MAX_SAFE_INTEGER]);
const temporaryKey = token => [STAGING, token];
const isBlobError = e => ['DataCloneError','NotSupportedError'].includes(e?.name) ||
  (e?.name === 'UnknownError' && /blob|file data/i.test(e.message || ''));

function discard(store,token) {
  if (!validToken(token)) return;
  store.delete(partRange(token));
  store.delete(temporaryKey(token));
}

// Replace the pointer and release its old pieces in a single transaction.
// If the new write fails, the old recording remains intact.
async function replaceMedia(key, row) {
  const db = await open();
  try {
    return await new Promise((resolve,reject)=>{
      const tx=db.transaction(STORE,'readwrite'), store=tx.objectStore(STORE);
      const previous=store.get(key);
      let original,needsParts=false;
      tx.oncomplete=()=>resolve(!needsParts);
      tx.onabort=()=>reject(original || tx.error || new Error('Media write interrupted'));
      tx.onerror=event=>{ original ??= event.target?.error; };
      previous.onsuccess=()=>{
        try {
          const old=previous.result;
          // A previous segmented record was written because this store
          // could not accept File objects. Do not queue deletion of the old
          // chunks before an unsupported Blob write. WebKit can stall that
          // transaction. Use the same binary path for this replacement.
          if (row?.blob && validToken(old?.token)) {
            needsParts=true;
            return;
          }
          if (old?.token && old.token!==row?.token) discard(store,old.token);
          if (!row) {store.delete(key);return}
          if (row.token) store.delete(temporaryKey(row.token));
          store.put(row);
        } catch(e) {
          original=e;
          tx.abort();
        }
      };
    });
  } finally { db.close(); }
}

async function storeParts(key,blob,name) {
  const token=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
  const started=Date.now();
  const pending=temporaryKey(token);
  // Only collect unfinished temporary writes, never published recordings.
  await run('readwrite',store=>{
    const stale=store.openCursor(IDBKeyRange.bound([STAGING,''],[STAGING,'z']));
    stale.onsuccess=()=>{
      const cursor=stale.result;
      if (!cursor) return;
      if (cursor.value?.at < started-86400000) discard(store,cursor.key[1]);
      cursor.continue();
    };
    return store.add({key:pending,at:started});
  });
  try {
    let count=0;
    for(let pos=0;pos<blob.size;pos+=CHUNK) {
      const part=await blob.slice(pos,pos+CHUNK).arrayBuffer();
      if (part.byteLength!==Math.min(CHUNK,blob.size-pos)) throw new Error('Short media read');
      const partKey=[PART,token,count++];
      await run('readwrite',store=>store.add({key:partKey,bytes:part}));
    }
    await replaceMedia(key,{key,token,at:started,name,type:blob.type||'',size:blob.size,count});
    return true;
  } catch(e) {
    try { await run('readwrite',store=>discard(store,token)); } catch { /* retry on a later upload */ }
    throw e;
  }
}

async function readMedia(key) {
  const row=await run('readonly',s=>s.get(key));
  if(!row?.token) return row || null;
  if(!validToken(row.token) || !Number.isSafeInteger(row.size) || row.size<=0 ||
      row.count!==Math.ceil(row.size/CHUNK))return null;
  const pieces=[];
  const db=await open();
  try{
    await new Promise((resolve,reject)=>{
      const t=db.transaction(STORE,'readonly'),s=t.objectStore(STORE);
      const q=s.openCursor(partRange(row.token));
      t.oncomplete=()=>resolve();
      t.onerror=t.onabort=()=>reject(t.error||new Error('Could not read the recording'));
      q.onsuccess=()=>{
        const c=q.result;
        if(!c)return;
        const data=c.value?.bytes;
        const left=row.size-pieces.length*CHUNK;
        if(c.key[2]!==pieces.length || !(data instanceof ArrayBuffer) || data.byteLength!==Math.min(CHUNK,left)) {
          t.abort();return;
        }
        pieces.push(new Blob([data]));
        c.continue();
      };
    });
  }finally{db.close()}
  if(pieces.length!==row.count)return null;
  const blob=new Blob(pieces,{type:row.type});
  return blob.size===row.size?{key:row.key,blob,name:row.name,at:row.at}:null;
}

export const mediaStore = {
  async get(key) { try { return await readMedia(key); } catch { return null; } },
  async put(key,blob,name) {
    if (typeof key!=='string'||!(blob instanceof Blob)||!blob.size)return false;
    try {
      if (await replaceMedia(key,{key,blob,name,at:Date.now()}))return true;
    } catch(e) {
      if (!isBlobError(e))return false;
    }
    try { return await storeParts(key,blob,name); } catch { return false; }
  },
  async remove(key) {
    if (typeof key!=='string')return;
    try { await replaceMedia(key,null); } catch { /* keep a usable record on failure */ }
  },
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
