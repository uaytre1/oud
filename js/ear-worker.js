// THE EAR's rating off the page (EAR_WORKER in js/ear.js, 2026-12-11, code review F1): the same rate() as on the page
// (js/ear-rate.js), so every rating, and so every saved song, is exactly what the page would have computed.
import { rate } from './ear-rate.js';
import { hold } from './safe.js';

self.onmessage = ({ data: m }) => {
  if (m.life) { hold(m.life).then((ok) => { if (ok) self.postMessage({ alive: true }); }); return; }   // EAR_LIFE (js/safe.js)
  try { self.postMessage({ id: m.id, r: rate(m.o, m.c, m.shift, m.offset) }); }
  catch (e) { self.postMessage({ id: m.id, error: String(e && e.message || e) }); }
};
