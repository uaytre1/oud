// A tiny restart receipt. Web tabs are independent. The single native web view
// can also be recreated after a process exit and needs a durable receipt.
// Never keep audio, a filename, the chart, or a user-entered title here.
export const UPLOAD_RECEIPT = 'oud.upload.inFlight.v1';
const EXPIRES = 24 * 60 * 60 * 1000;
const steps = {
  open: 'opening the file',
  read: 'finding the notes',
  ear: 'checking the notes',
  trem: 'checking the tremolos',
  save: 'saving your song',
};

export function uploadReceipt(host, now = Date.now) {
  const stores = [];
  try { stores.push(host.sessionStorage); } catch { /* private browser */ }
  try {
    if (host.Capacitor?.isNativePlatform?.() || host.location?.protocol === 'capacitor:') {
      stores.push(host.localStorage);
    }
  } catch { /* native storage unavailable */ }
  const remove = (store) => { try { store.removeItem(UPLOAD_RECEIPT); } catch { /* storage disabled */ } };
  function take() {
    let latest = null;
    for (const store of stores) {
      try {
        const raw = store.getItem(UPLOAD_RECEIPT);
        if (!raw) continue;
        remove(store);
        const x = JSON.parse(raw);
        const age = now() - x.at;
        if (!Number.isSafeInteger(x.at) || age < 0 || age > EXPIRES ||
            typeof x.step !== 'string' || !Object.hasOwn(steps, x.step) ||
            typeof x.made !== 'string' || !Number.isFinite(Date.parse(x.made))) continue;
        if (!latest || latest.at < x.at) latest = { at: x.at, step: x.step, made: x.made, again: x.again === true };
      } catch { /* ignore unavailable or malformed storage */ }
    }
    return latest;
  }
  function mark(made, step, again = false) {
    if (!Object.hasOwn(steps, step)) return;
    const data = JSON.stringify({ made, at: now(), step, again });
    for (const store of stores) {
      try { store.setItem(UPLOAD_RECEIPT, data); } catch { /* the upload must still work */ }
    }
  }
  function clear(made) {
    for (const store of stores) {
      try {
        const raw = store.getItem(UPLOAD_RECEIPT);
        if (raw && JSON.parse(raw).made === made) remove(store);
      } catch { /* no receipt */ }
    }
  }
  return { mark, take, clear };
}

export function interruptedMessage(receipt) {
  const action = receipt.again ? 'Open your song and tap Read again.' : 'Choose the same file to try again.';
  const check = receipt.step === 'save' ? ' Check My songs first.' : '';
  return `The app restarted while ${steps[receipt.step]}.${check} ${action}`;
}

// Core ML returns a mono, little-endian 16-bit track. Reject any partial
// transfer before the worker sees it. The caller falls back to the original.
export async function readCleanedTrack(native, sessionId, count, expected, alive) {
  const invalid = () => new Error('Incomplete audio from the phone. Using the original recording.');
  if (!Number.isSafeInteger(count) || count <= 0 || count > 44100 * 300 ||
      !Number.isFinite(expected) || Math.abs(count - expected) > 1) throw invalid();
  const clean = new Float32Array(count);
  let pos = 0;
  while (pos < count) {
    if (!alive()) return null;
    const length = Math.min(131072, count - pos);
    const part = await native.readCleanedChunk({ sessionId, offset: pos, length });
    if (!alive()) return null;
    if (!part || !Number.isSafeInteger(part.count) || part.count < 1 || part.count > length ||
        typeof part.data !== 'string' || part.data.length > 4 * Math.ceil(part.count * 2 / 3)) throw invalid();
    const bin = atob(part.data);
    if (bin.length !== part.count * 2) throw invalid();
    for (let i = 0; i < part.count; i++) {
      const sample = bin.charCodeAt(2 * i) | (bin.charCodeAt(2 * i + 1) << 8);
      clean[pos++] = ((sample << 16) >> 16) / 32768;
    }
    if (part.done && pos !== count) throw invalid();
  }
  return clean;
}
