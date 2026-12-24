// The night page (tools/guard/agent_guard.py): it comes back after the chat was shortened, and the night's chat is not let go while goals are open.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdtempSync, writeFileSync, rmSync, readFileSync, existsSync, utimesSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const guard = fileURLToPath(new URL('../../guard/agent_guard.py', import.meta.url));
const owner = '/tmp/oud-agent-guard/night-owner';
const A = 'unit-night-a', B = 'unit-night-b';

test('the night page', () => {
  const dir = mkdtempSync(join(tmpdir(), 'night-')), page = join(dir, 'TONIGHT.md'), before = existsSync(owner) ? readFileSync(owner) : null;
  const hook = (id, ev, more = {}) => {
    const r = spawnSync('python3', ['-B', guard], { input: JSON.stringify({ hook_event_name: ev, session_id: id, ...more }), encoding: 'utf8', env: { ...process.env, OUD_TONIGHT: page } });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout;
  };
  const write = (status, goals, extra = '', t = 1) => { writeFileSync(page, `Status: ${status}\n${extra}\n${goals}\n`); utimesSync(page, 1000 + t, 1000 + t); };
  const held = id => /The night is not finished/.test(hook(id, 'Stop'));
  try {
    write('ON', '- [x] first job\n- [ ] second job');
    hook(A, 'PreToolUse', { tool_name: 'Write', tool_input: { file_path: page } });
    // after the chat was shortened the whole page is back; another chat only hears that a night is on
    assert.match(hook(A, 'SessionStart', { source: 'compact' }), /YOU ARE RUNNING THE NIGHT[^]*second job/);
    assert.match(hook(B, 'SessionStart'), /ANOTHER CHAT/);
    assert.match(hook(A, 'UserPromptSubmit', { prompt: 'Night check' }), /Next: second job/);
    assert.doesNotMatch(hook(B, 'UserPromptSubmit', { prompt: 'hello' }), /THE NIGHT IS ON/);
    // held while a goal is open, never more than 3 times without a change, other chats never
    assert.deepEqual([held(A), held(A), held(A), held(A)], [true, true, true, false]);
    assert.equal(held(B), false);
    write('ON', '- [ ] third job', '', 2);
    assert.equal(held(A), true);
    // let go: waiting for something, nothing open, switched off, only ready, no page
    write('ON', '- [ ] third job', 'Waiting: the exam, wake-up at 03:11', 3); assert.equal(held(A), false);
    write('ON', '- [x] third job\n- [!] needs him', '', 4); assert.equal(held(A), false);
    write('OFF', '- [ ] third job', '', 5); assert.equal(held(A), false);
    write('READY', '- [ ] third job', '', 6); assert.equal(held(A), false);
    rmSync(page); assert.equal(held(A), false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
    before === null ? rmSync(owner, { force: true }) : writeFileSync(owner, before);
    for (const id of [A, B]) rmSync(`/tmp/oud-agent-guard/${id}.json`, { force: true });
  }
});

test('each start brings the rules he should never have to repeat, without the counts', () => {
  const r = spawnSync('python3', ['-B', guard], { input: JSON.stringify({ hook_event_name: 'SessionStart', session_id: B, source: 'compact' }), encoding: 'utf8', env: { ...process.env, OUD_TONIGHT: '/nowhere' } });
  rmSync(`/tmp/oud-agent-guard/${B}.json`, { force: true });
  const t = JSON.parse(r.stdout).hookSpecificOutput.additionalContext;
  assert.match(t, /1\. Keep going until the work is finished or they say stop\./);
  assert.match(t, /START THESE YOURSELF/);
  assert.doesNotMatch(t, /\(61\)|part of 1/);
});
