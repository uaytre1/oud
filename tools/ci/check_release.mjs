// Release gate, part 1 (no browser): every JS file parses, and every file the page can load is in the offline list.
// usage: node tools/ci/check_release.mjs        (exit 1 on any failure; runs in CI before every deploy)
//
// 1. Syntax: every js/**/*.js is parsed as an ES module (`node --input-type=module --check` on its text). Plain
//    `node --check file.js` is NOT enough: on Node 20 it passed a file with `const a = ;` (measured 2026-12-11).
//    sw.js is parsed as a classic script.
// 2. Offline list: from index.html, follow every <link href>, <script src>, CSS url(), static and dynamic import,
//    `new URL('./x', import.meta.url)`, `addModule(...)`, `new Worker(...)` and quoted fetch paths of local files.
//    Each file reached must exist and be in sw.js ASSETS or MEDIA; each ASSETS / MEDIA entry must exist.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');
const bad = [];

function walk(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p)); else if (e.name.endsWith('.js')) out.push(p);
  }
  return out;
}

// ---- 1. syntax
const jsFiles = walk(path.join(ROOT, 'js')).sort();
const parse = (file, type) => spawnSync(process.execPath, ['--input-type=' + type, '--check'], { input: fs.readFileSync(file), encoding: 'utf8' });
for (const f of jsFiles) {
  const r = parse(f, 'module');
  if (r.status !== 0) bad.push(`${rel(f)}: does not parse as a module\n${(r.stderr || '').split('\n').slice(0, 4).join('\n')}`);
}
{ const r = parse(path.join(ROOT, 'sw.js'), 'commonjs'); if (r.status !== 0) bad.push(`sw.js: does not parse\n${r.stderr.split('\n').slice(0, 4).join('\n')}`); }
console.log(`syntax: ${jsFiles.length} modules + sw.js checked`);

// ---- 2. offline list
const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
const assetsText = /const ASSETS = (\[[\s\S]*?\]);/.exec(sw), mediaText = /const MEDIA = (\{[\s\S]*?\});/.exec(sw);
if (!assetsText || !mediaText) { console.error('sw.js: ASSETS or MEDIA list not found'); process.exit(1); }
const ASSETS = JSON.parse(assetsText[1]), MEDIA = Object.keys(JSON.parse(mediaText[1]));
const listed = new Set([...ASSETS, ...MEDIA].map((u) => (u === './' ? 'index.html' : u)));
for (const u of listed) if (!fs.existsSync(path.join(ROOT, u))) bad.push(`sw.js lists ${u}, which does not exist`);

const isLocal = (u) => u && !/^(?:[a-z]+:|\/\/|#|data:|blob:)/i.test(u) && !u.includes('${');
const reached = new Map();   // file -> who pointed at it
function visit(file, from) {
  const r = rel(file);
  if (reached.has(r)) return;
  reached.set(r, from);
  if (!fs.existsSync(file)) { bad.push(`${from} points at ${r}, which does not exist`); return; }
  const text = fs.readFileSync(file, 'utf8'), dir = path.dirname(file), refs = [];
  if (file.endsWith('.html')) {
    for (const m of text.matchAll(/<(?:link|script|img|source)\b[^>]*?\b(?:href|src)=["']([^"']+)["']/gi)) refs.push([m[1], ROOT]);
    for (const m of text.matchAll(/\bimport\(\s*["']([^"']+)["']\s*\)/g)) refs.push([m[1], ROOT]);   // the inline start module (BOOT_ERROR)
  } else if (file.endsWith('.css')) {
    for (const m of text.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) refs.push([m[1], dir]);
  } else if (file.endsWith('.webmanifest')) {
    for (const i of JSON.parse(text).icons || []) refs.push([i.src, dir]);
  } else if (file.endsWith('.js')) {
    const code = text.replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of code.matchAll(/(?:^|[\s;])import\s+(?:[\w*{}\s,$]+\s+from\s+)?["']([^"']+)["']/gm)) refs.push([m[1], dir]);
    for (const m of code.matchAll(/\bexport\s+(?:\*|\{[^}]*\})\s+from\s+["']([^"']+)["']/g)) refs.push([m[1], dir]);
    for (const m of code.matchAll(/\bimport\(\s*["']([^"']+)["']\s*\)/g)) refs.push([m[1], dir]);
    for (const m of code.matchAll(/new URL\(\s*["']([^"']+)["']\s*,\s*import\.meta\.url\s*\)/g)) refs.push([m[1], dir]);
    // page-relative fetches written as plain strings (fetch('media/...')); the page is at the root
    for (const m of code.matchAll(/\bfetch\(\s*["']([^"'?]+\.[a-z0-9]+)["']/g)) refs.push([m[1], ROOT]);
  }
  for (const [u, base] of refs) if (isLocal(u)) visit(path.resolve(base, u.split(/[?#]/)[0]), r);
}
visit(path.join(ROOT, 'index.html'), 'start');
visit(path.join(ROOT, 'manifest.webmanifest'), 'index.html');
// files the code builds by name at run time (js/plucks.js: 'media/plucks/' + f from plucks.json)
const plucks = path.join(ROOT, 'media/plucks/plucks.json');
if (fs.existsSync(plucks)) {
  const files = new Set((JSON.parse(fs.readFileSync(plucks, 'utf8')).samples || []).map((s) => s.file).filter(Boolean));   // 'source' is the bank's old name only
  for (const f of files) visit(path.join(ROOT, 'media/plucks', f), 'media/plucks/plucks.json');
}
const missing = [...reached.keys()].filter((r) => !listed.has(r) && fs.existsSync(path.join(ROOT, r)));
for (const r of missing) bad.push(`${r} (loaded by ${reached.get(r)}) is not in sw.js ASSETS or MEDIA: it works online and breaks offline`);
const unreached = jsFiles.map(rel).filter((r) => !reached.has(r));
console.log(`offline list: ${reached.size} files reached from index.html, ${listed.size} listed in sw.js` + (unreached.length ? `; not loaded by the page: ${unreached.join(', ')}` : ''));

for (const b of bad) console.error('FAIL ' + b);
console.log(bad.length ? `release check: ${bad.length} problem(s)` : 'release check: OK');
process.exit(bad.length ? 1 : 0);
