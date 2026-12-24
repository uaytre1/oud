// The critics' standard: every area has ten measures with limits, no hint reaches a critic, no point counts without evidence (owner, 2026-12-25).
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const tool = fileURLToPath(new URL('../../guard/critic.py', import.meta.url));
const run = (...a) => spawnSync('python3', ['-B', tool, ...a], { encoding: 'utf8' });
const names = run('areas').stdout.trim().split('\n').map(l => l.split(':')[0]);
const brief = (area, give) => run('brief', area, '--app', 'http://localhost:8765/', '--out', '/x/a.json', '--give', give);

test('eight areas, each with ten measures; the critic is not told what gives a point', () => {
  assert.equal(names.length, 8);
  for (const n of names) {
    const r = brief(n, 'pictures in /x/new/pictures');
    assert.equal(r.status, 0, n + r.stderr);
    for (let i = 1; i <= 10; i++) assert.match(r.stdout, new RegExp(`\\n${i}\\. \\S`), `${n} ${i}`);
    assert.doesNotMatch(r.stdout, /9\.5|goal|full point/i, n);   // the critic never learns what is hoped for
  }
});
test('a hint is refused, and so is a critic without material', () => {
  for (const h of ['we fixed the text', 'last time it was 6', 'the goal is 9.5', 'it is much better now', 'please be generous', 'the new version']) assert.notEqual(brief('SCREENS', h).status, 0, h);
  assert.notEqual(run('brief', 'SCREENS', '--app', 'x', '--out', 'y').status, 0);
});
test('values become points: evenly between the limits, evidence, the cap, what was not measured, the lower critic', () => {
  const dir = mkdtempSync(join(tmpdir(), 'critic-'));
  const file = (name, values, more = {}) => { const f = join(dir, name); writeFileSync(f, JSON.stringify({ area: 'TUNER', answers: values.map((v, i) => ({ n: i + 1, value: v, seen: 'counted 40 of 44 plucks', where: 'clip 3, second 12' })), cap: false, ...more })); return f; };
  const top = [100, 0, 3, 0.3, 97, 100, 0, 100, 3, 4];
  try {
    const a = file('a', top), b = file('b', [100, 0, 9, ...top.slice(3)]), c = file('c', [85, 2, 15, ...top.slice(3)]);
    assert.match(run('score', a).stdout, /10\.0 of 10[^]*One critic is not enough/);
    assert.match(run('score', a, b).stdout, /TUNER: 9\.5 of 10[^]*Reached, by two critics[^]*0\.5: Reading against the clip/);   // 9 cents lies half way between 3 and 15
    assert.match(run('score', a, c).stdout, /TUNER: 7\.0 of 10[^]*third fresh critic/);
    assert.match(run('score', a, c, b).stdout, /TUNER: 9\.5 of 10/);
    assert.match(run('score', file('d', top, { cap: true })).stdout, /TUNER: 4\.0 of 10[^]*CAP/);
    assert.match(run('score', file('e', [...top.slice(0, 9), null])).stdout, /TUNER: 9\.0 of 10[^]*not measured/);
    assert.notEqual(run('score', file('f', top, { answers: top.map((v, i) => ({ n: i + 1, value: v, seen: 'fine', where: 'all' })) })).status, 0);
    assert.notEqual(run('score', file('g', [...top.slice(0, 9), 'good'])).status, 0);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
