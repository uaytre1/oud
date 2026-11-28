// Only the static app and bundled audio are cached. Saved takes and progress keep their existing browser storage.
let registration;

export function registerOffline(status) {
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
  if (!registration) {
    status('Preparing offline practice…');
    registration = navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })
      .then(async reg => {
        await navigator.serviceWorker.ready;
        status('Offline practice ready on this device.');
        return reg;
      })
      .catch(() => {
        registration = null;
        status('Open online once to prepare offline practice.');
        return null;
      });
  }
}

export async function activateUpdate() {
  if (!navigator.serviceWorker?.controller || !registration) return false;
  const reg = await registration;
  if (!reg) return false;
  try {
    if (!reg.waiting) await reg.update();
    const installing = reg.installing;
    if (!reg.waiting && installing) {
      await Promise.race([new Promise(resolve => {
        installing.addEventListener('statechange', () => {
          if (['installed', 'redundant'].includes(installing.state)) resolve();
        });
      }), new Promise(resolve => setTimeout(resolve, 8000))]);
    }
    if (!reg.waiting) return false;
    const switched = new Promise(resolve => {
      navigator.serviceWorker.addEventListener('controllerchange', () => resolve(true), { once: true });
    });
    reg.waiting.postMessage('activate-update');
    return await Promise.race([switched, new Promise(resolve => setTimeout(() => resolve(false), 6000))]);
  } catch (_) { return false; }
}
