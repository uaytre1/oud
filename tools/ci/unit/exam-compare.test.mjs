// The exam's scorer (tools/lab/exam/score.mjs compare): its own 10 regression cases, run as a unit test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

test('tools/lab/exam/compare_test.mjs passes', () => {
  const r = spawnSync(process.execPath, [fileURLToPath(new URL('../../lab/exam/compare_test.mjs', import.meta.url))], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /PASS: 10 cases/);
});
