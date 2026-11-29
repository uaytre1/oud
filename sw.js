const CACHE = 'oud-coach-2026-11-29.13';
const ASSETS = [
  "./",
  "index.html",
  "style.css",
  "tuner.css",
  "manifest.webmanifest",
  "icon.svg",
  "icon-180.png",
  "icon-512.png",
  "awake.mp4",
  "version.json",
  "js/analyze.js",
  "js/app.js",
  "js/audio.js",
  "js/awake.js",
  "js/coach.js",
  "js/detector-worklet.js",
  "js/howto.js",
  "js/icons.js",
  "js/lesson-plan.js",
  "js/library.js",
  "js/media.js",
  "js/my-songs.js",
  "js/notes.js",
  "js/note-cues.js",
  "js/offline.js",
  "js/pace.js",
  "js/pesto.js",
  "js/plucks.js",
  "js/path.js",
  "js/record-oud.js",
  "js/songs/ahib-al-lail.js",
  "js/songs/drills.js",
  "js/songs/first-tunes.js",
  "js/songs/hob-eih.js",
  "js/songs/hob-min-tihib.js",
  "js/songs/maqamat.js",
  "js/songs/warmups.js",
  "js/takes.js",
  "js/tuner.js",
  "js/upload-analyze.js",
  "js/upload-movie-audio.js",
  "js/upload-worker.js",
  "media/ahib-al-lail-my-oud.m4a",
  "media/ahib-al-lail-solo.m4a",
  "media/hob-eih-my-oud.m4a",
  "media/hob-eih-player-4.m4a",
  "media/hob-min-tihib-my-oud.m4a",
  "media/hob-min-tihib-player-1.m4a",
  "media/plucks/plucks.json",
  "media/plucks/plucks-s1.wav",
  "media/plucks/plucks-s2.wav",
  "media/plucks/plucks-s3.wav",
  "media/plucks/plucks-s4.wav",
  "media/crepe-tiny.bin",
  "media/pesto/cqt.bin",
  "media/pesto/model.bin",
  "media/pesto/NOTICE.txt",
  "media/pesto/COPYING.LESSER",
  "media/pesto/COPYING",
  "media/say-notes.wav",
  "fonts/fonts.css",
  "fonts/J7acnpd8CGxBHp2VkaY6zp5gGDAbnCA.woff2",
  "fonts/J7acnpd8CGxBHp2VkaY_zp5gGDAb.woff2",
  "fonts/J7acnpd8CGxBHp2VkaYxzp5gGDAbnCA.woff2",
  "fonts/RrQKbpV-9Dd1b1OAGA6M9PkyDuVBeN2DHV2mLXgzTrc.woff2",
  "fonts/RrQKbpV-9Dd1b1OAGA6M9PkyDuVBeN2GHV2mLXgz.woff2",
  "fonts/RrQKbpV-9Dd1b1OAGA6M9PkyDuVBeN2IHV2mLXgzTrc.woff2",
  "fonts/RrQKbpV-9Dd1b1OAGA6M9PkyDuVBeN36HV2mLXgzTrc.woff2",
  "fonts/RrQKbpV-9Dd1b1OAGA6M9PkyDuVBeN3oHV2mLXgzTrc.woff2",
  "fonts/k3kPo8UDI-1M0wlSV9XAw6lQkqWY8Q82sLySOxKsv4RnUPU.woff2",
  "fonts/k3kPo8UDI-1M0wlSV9XAw6lQkqWY8Q82sLyTOxKsv4RnUPU.woff2",
  "fonts/k3kPo8UDI-1M0wlSV9XAw6lQkqWY8Q82sLydOxKsv4Rn.woff2"
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(ASSETS.map(url => new Request(url, { cache: 'reload' })));
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const obsolete = (await caches.keys()).filter(key => key.startsWith('oud-coach-') && key !== CACHE);
    await Promise.all(obsolete.map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data === 'activate-update') event.waitUntil(self.skipWaiting());
});

async function mediaRange(response, header) {
  const buffer = await response.arrayBuffer();
  const length = buffer.byteLength, parts = /^bytes=(\d*)-(\d*)$/.exec(header);
  const invalid = () => new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + length } });
  if (!parts || (!parts[1] && !parts[2])) return invalid();
  const first = parts[1] ? Number(parts[1]) : Math.max(0, length - Number(parts[2]));
  const last = !parts[1] || !parts[2] ? length - 1 : Math.min(length - 1, Number(parts[2]));
  if (first >= length || last < first) return invalid();
  return new Response(buffer.slice(first, last + 1), {
    status: 206, headers: {
      'Accept-Ranges': 'bytes',
      'Content-Range': 'bytes ' + first + '-' + last + '/' + length,
      'Content-Length': String(last - first + 1),
      'Content-Type': response.headers.get('Content-Type') || 'application/octet-stream',
    },
  });
}

const scope = self.registration.scope;
self.addEventListener('fetch', event => {
  const request = event.request, url = new URL(request.url);
  if (request.method !== 'GET' || !url.href.startsWith(scope)) return;
  const asset = url.pathname.slice(new URL(scope).pathname.length);
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const base = scope + (asset === '' ? './' : asset);
    if (asset === 'version.json') {
      try { return await fetch(request, { cache: 'no-store' }); }
      catch (_) { return (await cache.match(base)) || Response.error(); }
    }
    const hit = await cache.match(base);
    if (!hit) return fetch(request);
    const range = request.headers.get('Range');
    return range ? mediaRange(hit, range) : hit;
  })());
});
