// Release gate, part 2: copy ONLY the app's files into a folder for GitHub Pages (default _site/).
// The team's notes (STATE.md, DASHBOARD.md, TODO.md, docs/, tools/, .beads, .claude, ...) are not published.
// usage: node tools/ci/build_site.mjs [out dir]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.resolve(ROOT, process.argv[2] || '_site');
const FILES = ['index.html', 'manifest.webmanifest', 'sw.js', 'version.json', 'icon.svg', 'studio-oud.svg', 'studio-rose.svg', 'studio-neck.svg', 'icon-180.png', 'icon-512.png',
  'awake.mp4', 'LICENSE', '.nojekyll'];
// dash/: the live board the owner opens on the site (dash/index.html with its listening samples) stays published
const DIRS = { js: /\.js$/, fonts: /\.(css|woff2)$/, media: /./, dash: /./ };

fs.rmSync(OUT, { recursive: true, force: true });
let n = 0, bytes = 0;
const copy = (r) => {
  const to = path.join(OUT, r); fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(path.join(ROOT, r), to); n++; bytes += fs.statSync(to).size;
};
for (const f of fs.readdirSync(ROOT)) if (/\.css$/.test(f)) copy(f);
for (const f of FILES) if (fs.existsSync(path.join(ROOT, f))) copy(f);
const walk = (dir, keep) => {
  if (!fs.existsSync(path.join(ROOT, dir))) return;
  for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const r = dir + '/' + e.name;
    if (e.isDirectory()) walk(r, keep); else if (keep.test(e.name) && !/\.md$/i.test(e.name)) copy(r);
  }
};
for (const [d, keep] of Object.entries(DIRS)) walk(d, keep);
// Every file of the worker's offline list must be in the folder: one missing file and the worker never installs, so the
// app does not open offline and phones get no update (the three studio pictures were missing from 18 to 22 December 2026).
const sw = fs.readFileSync(path.join(OUT, 'sw.js'), 'utf8'), lists = [/const ASSETS = (\[[\s\S]*?\]);/, /const MEDIA = (\{[\s\S]*?\});/].map((re) => re.exec(sw));
if (lists.includes(null)) { console.error('sw.js: ASSETS or MEDIA list not found'); process.exit(1); }
const absent = [...JSON.parse(lists[0][1]), ...Object.keys(JSON.parse(lists[1][1]))].filter((u) => u !== './' && !fs.existsSync(path.join(OUT, u)));
for (const u of absent) console.error(`FAIL ${u} is in the offline list (sw.js) and is not copied to the site: add it to FILES or DIRS here`);
if (absent.length) process.exit(1);
for (const must of ['index.html', 'sw.js', 'version.json', 'js/app.js']) if (!fs.existsSync(path.join(OUT, must))) { console.error('site is missing ' + must); process.exit(1); }
console.log(`site: ${n} files, ${(bytes / 1e6).toFixed(1)} MB in ${path.relative(ROOT, OUT) || OUT}`);
