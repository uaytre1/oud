// Which switches are on: every NAME = { KEY: true|false } and NAME = true|false (capitals) in js/, read from the text.
// tools/ci/switches.json is the list as it was agreed; tools/ci/fit.mjs compares. A switch that changes, comes or goes
// must be changed in that list too, so nothing is turned on by a joining without somebody seeing it.
// usage: node tools/ci/switches.mjs            what differs from the list (exit 1)
//        node tools/ci/switches.mjs --write    write the list from the code (then read `git diff tools/ci/switches.json`)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), LIST = path.join(ROOT, 'tools/ci/switches.json');

// the text from the brace at `at` to its closing brace, comments and strings blanked
function block(text, at) {
  let out = '', depth = 0;
  for (let i = at; i < text.length; i++) {
    const c = text[i], two = text.slice(i, i + 2);
    if (two === '//') { i = text.indexOf('\n', i); if (i < 0) break; out += '\n'; continue; }
    if (two === '/*') { i = text.indexOf('*/', i) + 1; out += ' '; continue; }
    if (c === "'" || c === '"' || c === '`') { for (i++; i < text.length && text[i] !== c; i++) if (text[i] === '\\') i++; out += "''"; continue; }
    out += c;
    if (c === '{') depth++; else if (c === '}' && --depth === 0) break;
  }
  return out;
}
export function readSwitches(text) {
  const found = {};
  for (const m of text.matchAll(/^\s*(?:export )?(?:const|let|var) ([A-Z][A-Z0-9_]{2,}) = \{/gm)) {
    const names = []; let key = null;   // the object's own brace gives its name
    for (const t of block(text, m.index + m[0].length - 1).matchAll(/([A-Za-z_$][\w$]*)\s*:|\b(true|false)\b|([{}])|,/g)) {
      if (t[1]) key = t[1];
      else if (t[2]) { if (key) found[[...names, key].join('.')] = t[2] === 'true'; key = null; }
      else if (t[3] === '{') names.push(names.length ? key || '' : m[1]); else if (t[3] === '}') names.pop(); else key = null;
    }
  }
  for (const m of text.matchAll(/^\s*(?:export )?(?:const|let|var) (?!.*= \{).*$/gm)) for (const n of m[0].replace(/\/\/.*$/, '').matchAll(/\b([A-Z][A-Z0-9_]{2,}) = (true|false)\b/g)) found[n[1]] = n[2] === 'true';
  return found;
}
export function allSwitches(root = ROOT) {
  const out = {};
  for (const f of fs.readdirSync(path.join(root, 'js')).filter((x) => x.endsWith('.js')).sort()) for (const [k, v] of Object.entries(readSwitches(fs.readFileSync(path.join(root, 'js', f), 'utf8')))) out[`${f} ${k}`] = v;
  return out;
}
export function difference(now, list) {
  const say = (v) => (v === undefined ? 'absent' : v ? 'on' : 'off');
  return [...new Set([...Object.keys(list), ...Object.keys(now)])].sort().filter((k) => now[k] !== list[k]).map((k) => `${k}: the code says ${say(now[k])}, the list says ${say(list[k])}`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  const now = allSwitches();
  if (process.argv.includes('--write')) { fs.writeFileSync(LIST, JSON.stringify(now, null, 1) + '\n'); console.log(`${Object.keys(now).length} switches written, ${Object.values(now).filter(Boolean).length} on`); }
  else { const d = difference(now, JSON.parse(fs.readFileSync(LIST, 'utf8'))); for (const x of d) console.error('FAIL ' + x); console.log(d.length ? `${d.length} differ from the list` : `${Object.keys(now).length} switches as listed`); process.exit(d.length ? 1 : 0); }
}
