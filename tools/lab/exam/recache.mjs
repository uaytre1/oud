// RECACHE (2026-12-19, Builder 16): copy another bench's cached readings into this bench's cache under THIS reader's hash,
// re-keyed for this bench's paths, when the reader changed only behind a switch that is OFF (so the readings are the same).
// Never writes into the source bench. usage: node tools/lab/exam/recache.mjs <from bench> <from tag> <from repo> <to bench>
//   (made pieces: <bench>/made/*.wav; certain real songs: <repo>/media/...; abor and the tremolo clip keep their own paths)
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), REPO = path.resolve(HERE, '../../..');
const [from, tag, fromRepo, to] = process.argv.slice(2);
const { analyzerHash } = await import(pathToFileURL(path.join(HERE, 'dependencies.mjs')).href);
const hash = analyzerHash(), key = (a) => { const st = fs.statSync(a); return crypto.createHash('sha1').update(`${a}|${st.size}|${Math.round(st.mtimeMs)}`).digest('hex').slice(0, 12) + '.json'; };
const src = path.join(from, 'cache', tag), dst = path.join(to, 'cache', hash); fs.mkdirSync(dst, { recursive: true });
const pairs = [];
for (const x of JSON.parse(fs.readFileSync(path.join(from, 'made', 'made.json')))) pairs.push([path.join(from, 'made', x.audio), path.join(to, 'made', x.audio)]);
const { sureItems } = await import(pathToFileURL(path.join(HERE, 'sure.mjs')).href);
for (const a of new Set(sureItems('tune').map((x) => x.audio))) pairs.push([a.replace(REPO, path.resolve(fromRepo)), a]);
let n = 0;
for (const [a, b] of pairs) { const f = path.join(src, key(a)); if (!fs.existsSync(f) || !fs.existsSync(b)) continue; fs.copyFileSync(f, path.join(dst, key(b))); n++; }
for (const f of fs.readdirSync(src)) { const g = path.join(dst, f); if (!fs.existsSync(g) && f.endsWith('.json')) { fs.copyFileSync(path.join(src, f), g); n++; } }   // same-path readings (abor, the tremolo clip)
console.log(`copied ${n} readings: ${src} -> ${dst}`);
