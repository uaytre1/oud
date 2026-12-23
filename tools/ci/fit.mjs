// Is this checkout fit to be published? One command, one PASS or FAIL per line, exit 1 when any line fails.
// It publishes nothing, writes only in a temporary folder of its own and needs no network.
// usage: node tools/ci/fit.mjs [--from <the live commit, default origin/main>] [--only <words of line names, by comma>] [--keep]
//   PWMOD   the playwright module (default: a team's Support/Tools/pw above the checkout, else `playwright`)
//   PRIVATE a text file OUTSIDE the repo, one private word per line (names, topics); the words are never printed
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const arg = (n, d) => { const i = process.argv.indexOf(n); return i < 0 ? d : process.argv[i + 1]; };
const FROM = arg('--from', 'origin/main'), ONLY = arg('--only', '').split(',').filter(Boolean), KEEP = process.argv.includes('--keep');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'oud-fit-')), SITE = path.join(TMP, 'site'), LIVE = path.join(TMP, 'live');
let PWMOD = process.env.PWMOD;
for (let d = ROOT; !PWMOD && d !== path.dirname(d); d = path.dirname(d)) { const p = path.join(d, 'Support/Tools/pw/node_modules/playwright'); if (fs.existsSync(p)) PWMOD = p; }
const env = { ...process.env, OUD_NODE: process.execPath, PATH: path.dirname(process.execPath) + path.delimiter + process.env.PATH, ...(PWMOD ? { PWMOD } : {}) };
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 29 });
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const t0 = Date.now(), results = [];
const run = (cmd, args, extra = {}, limit = 150) => new Promise((res) => {
  const p = spawn(cmd, args, { cwd: ROOT, env: { ...env, ...extra } }); let out = '';
  const stop = setTimeout(() => { out += `\nFAIL stopped after ${limit} s`; p.kill('SIGKILL'); }, limit * 1000);
  p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; });
  p.on('error', (e) => { out += '\nFAIL ' + e.message; }); p.on('close', (code) => { clearTimeout(stop); res({ code, out }); });
});
// what: returns the reasons it fails (none = PASS) and, when it likes, a note
async function line(name, what) {
  if (ONLY.length && !ONLY.some((w) => name.includes(w))) return;
  const t = Date.now(); let bad, note = '';
  try { const r = await what(); bad = r.bad || []; note = r.note || ''; } catch (e) { bad = [String(e.message || e).split('\n')[0]]; }
  results.push(!bad.length);
  console.log(`${bad.length ? 'FAIL' : 'PASS'}  ${name}${note ? ' · ' + note : ''} (${((Date.now() - t) / 1000).toFixed(1)} s)`);
  for (const b of bad.slice(0, 6)) console.log('        ' + b.slice(0, 220));
  if (bad.length > 6) console.log(`        and ${bad.length - 6} more`);
}
const tool = async (cmd, args, extra, bads = /FAIL|not ok|dead pointer|expected release|stale|must not be committed|Error:/) => {
  const r = await run(cmd, args, extra), lines = r.out.split('\n').map((x) => x.trim()).filter(Boolean);
  return { bad: r.code === 0 ? [] : [...new Set([...lines.filter((l) => bads.test(l) && !/^# fail/.test(l)), `exit ${r.code}: ${lines.at(-1) || 'no answer'}`])], lines };
};
const last = (r, re) => ({ ...r, note: r.lines.filter((l) => re.test(l)).at(-1) });

process.on('exit', () => { if (!KEEP) fs.rmSync(TMP, { recursive: true, force: true }); });
let live = null;
try { live = git('rev-parse', '--verify', FROM + '^{commit}').trim(); } catch { console.log(`FAIL  the live commit "${FROM}" is not here: give --from`); process.exit(1); }
const buildAt = (ref) => JSON.parse(git('show', `${ref}:version.json`)).build;
const mine = JSON.parse(read('version.json')).build;
console.log(`Fit to publish? build ${mine} (${git('rev-parse', '--short', 'HEAD').trim()}) over ${buildAt(live)} (${live.slice(0, 7)})\n`);

await line('everything is committed', async () => ({ bad: git('status', '--porcelain').split('\n').filter(Boolean) }));
await line('it contains what is live', async () => ({ bad: spawnSync('git', ['merge-base', '--is-ancestor', live, 'HEAD'], { cwd: ROOT }).status === 0 ? [] : [`${live.slice(0, 7)} is not in this branch: something live would be lost`] }));
await line('build number', async () => {
  const bad = [], seen = { 'version.json': mine, 'js/app.js BUILD': (/const BUILD = '([^']+)'/.exec(read('js/app.js')) || [])[1], 'sw.js CACHE': (/const CACHE = 'oud-coach-([^']+)'/.exec(read('sw.js')) || [])[1] };
  for (const [k, v] of Object.entries(seen)) if (v !== mine) bad.push(`${k} says ${v}, version.json says ${mine}`);
  const no = (b) => +(/^\d{4}-\d\d-\d\d\.(\d+)$/.exec(b) || [])[1], was = buildAt(live);
  if (!(no(mine) > no(was))) bad.push(`${mine} is not higher than the live ${was}: phones would not get it as a new version`);
  return { bad, note: mine };
});
await line('switches as listed', async () => tool(process.execPath, ['tools/ci/switches.mjs']).then((r) => last(r, /switches/)));
await line('nothing private', async () => {
  const words = [os.userInfo().username, os.hostname().split('.')[0]].filter((w) => w.length > 4);
  if (process.env.PRIVATE) words.push(...fs.readFileSync(process.env.PRIVATE, 'utf8').split('\n').map((x) => x.trim()).filter((x) => x && !x.startsWith('#')));
  const RULES = [['a home folder', /\/(?:Users|home)\/(?!runner\b|\[|<|\$|\.\.\.)[A-Za-z][\w.-]+/], ['a mail address', /[\w.+-]+@(?!users\.noreply\.github\.com|anthropic\.com|example\.)(?:[\w-]+\.)+(?:com|net|org|me|sa|io|edu)\b/],
    ['a key', /\b(?:gh[pousr]_\w{20,}|github_pat_\w{20,}|sk-[\w-]{20,}|AKIA[0-9A-Z]{16}|AIza[\w-]{30,}|xox[abprs]-[\w-]{10,})/], ['a private key', /BEGIN [A-Z ]*PRIVATE KEY/],
    ['a password or token', /\b(?:secret|passw(?:or)?d|api[_-]?key|access[_-]?token|auth[_-]?token)["']?\s*[:=]\s*["'][^"'\s]{8,}["']/i], ['a notification topic', /ntfy\.sh\/[\w-]{4,}/]];
  const bad = [], hit = (text, at) => {
    for (const [what, re] of RULES) if (re.test(text)) bad.push(`${what} in ${at}`);
    const low = text.toLowerCase(); words.forEach((w, i) => { if (low.includes(w.toLowerCase())) bad.push(`${i < 2 && !process.env.PRIVATE ? 'the name of this Mac or its user' : `private word ${i + 1}`} in ${at}`); });
  };
  // the repo is public: a line added and taken out again on the way is published too, so every commit is read
  const range = `${live}..HEAD`; let file = '', no = 0;
  for (const l of git('log', '-p', '--no-color', '-U0', '--format=%x01%h%x02%ae%x02%ce%x02%B%x03', range).split('\n')) {
    if (l.startsWith('+++ ')) { file = l.slice(6); continue; }
    if (l.startsWith('\x01')) file = 'the message of ' + l.slice(1).split('\x02')[0];
    if (l.startsWith('+') || file.startsWith('the message')) { no++; hit(l, file); }
  }
  for (const f of git('diff', '--name-only', live, 'HEAD').split('\n').filter(Boolean)) hit(f, 'the name of a file');
  const sound = git('log', '--format=', '--name-only', '--diff-filter=A', range).split('\n').filter((f) => /\.(wav|mp3|m4a|aac|flac|ogg|mp4|mov|webm|zip|f32|npy)$/i.test(f));
  const allowed = read('tools/check_docs.py');
  for (const f of new Set(sound)) if (!allowed.includes(`'${f}'`)) bad.push(`a recording or archive: ${f}`);
  return { bad: [...new Set(bad)], note: `${no} new lines of ${git('rev-list', '--count', range).trim()} commits read` };
});
const slow = [line('docs, media revs, recordings', async () => tool('python3', ['tools/check_docs.py']).then((r) => last(r, /^checked \d+ docs/))),
  line('every module parses, offline list whole', async () => tool(process.execPath, ['tools/ci/check_release.mjs']).then((r) => last(r, /^offline list/)))];
await Promise.all(slow);
await line('unit tests', async () => { const r = await tool(process.execPath, ['--test', 'tools/ci/unit/'], {}, /^\s*not ok/); return { ...r, note: r.lines.filter((l) => /^# (pass|fail) /.test(l)).map((l) => l.slice(2)).join(', ') }; });

let packed = false;
await line('the folder to publish', async () => {
  const r = await tool(process.execPath, ['tools/ci/build_site.mjs', SITE]); if (r.bad.length) return r;
  const sw = fs.readFileSync(path.join(SITE, 'sw.js'), 'utf8'), media = JSON.parse(/const MEDIA = (\{[\s\S]*?\});/.exec(sw)[1]), assets = JSON.parse(/const ASSETS = (\[[\s\S]*?\]);/.exec(sw)[1]), bad = [];
  const have = (u) => path.join(SITE, u);
  for (const u of assets) if (!fs.existsSync(have(u))) bad.push(`${u} is in the offline list and not in the folder`);
  for (const [u, rev] of Object.entries(media)) { const is = fs.existsSync(have(u)) ? crypto.createHash('sha1').update(fs.readFileSync(have(u))).digest('hex').slice(0, 10) : 'nothing'; if (is !== rev) bad.push(`${u}: the offline list says ${rev}, the file is ${is}`); }
  packed = !bad.length;
  return { bad, note: `${assets.length} files and ${Object.keys(media).length} media files, all there with the right hash` };
});
const node = (script, args, extra) => tool(process.execPath, [script, ...args], extra);
const needs = () => { if (!packed && !fs.existsSync(path.join(SITE, 'index.html'))) { const r = spawnSync(process.execPath, ['tools/ci/build_site.mjs', SITE], { cwd: ROOT }); if (!fs.existsSync(path.join(SITE, 'index.html'))) throw new Error('not tried: there is no folder to publish ' + r.stderr); } };
for (const [who, size] of [['phone', '390x844'], ['iPad', '820x1180']])
  await line(`opens at ${who} size, with and without a network`, async () => { needs(); return last(await node('tools/ci/smoke.cjs', [SITE], { SIZE: size }), /^smoke/); });
await line('update from the live build', async () => {
  needs(); fs.mkdirSync(LIVE);   // the live site is the whole branch as GitHub Pages serves it
  const tar = spawnSync('git', ['archive', live], { cwd: ROOT, maxBuffer: 1 << 29 }), x = spawnSync('tar', ['-x', '-C', LIVE], { input: tar.stdout }); if (tar.status || x.status) throw new Error('could not unpack the live build');
  return last(await node('tools/lab/update_from_live_test.cjs', [LIVE, SITE]), /^update/);
});
await line('the error screen shows instead of a blank page', async () => { needs(); return node('tools/lab/ui-tests/code-boot-error.cjs', [SITE]); });

const no = results.filter((x) => !x).length;
console.log(`\n${no ? `NOT FIT: ${no} of ${results.length} lines fail` : `FIT: all ${results.length} lines pass`} · ${((Date.now() - t0) / 1000).toFixed(0)} s`);
console.log('Not covered: Safari and a real iPhone, how it sounds, GitHub\'s own run.' + (process.env.PRIVATE ? '' : ' No private word list was given (PRIVATE=<file>).'));
process.exitCode = no ? 1 : 0;
