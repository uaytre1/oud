// The night page (tools/guard/agent_guard.py): it comes back after the chat was shortened, and the night's chat is not let go while goals are open.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdtempSync, writeFileSync, rmSync, readFileSync, utimesSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const guard = fileURLToPath(new URL('../../guard/agent_guard.py', import.meta.url));
const A = `unit-night-a-${process.pid}`, B = `unit-night-b-${process.pid}`;   // two runs at once never share a state file

test('the night page', () => {
  const dir = mkdtempSync(join(tmpdir(), 'night-')), page = join(dir, 'TONIGHT.md'), owner = join(dir, 'night-owner');
  const hook = (id, ev, more = {}) => {
    const r = spawnSync('python3', ['-B', guard], { input: JSON.stringify({ hook_event_name: ev, session_id: id, ...more }), encoding: 'utf8', env: { ...process.env, OUD_TONIGHT: page } });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout;
  };
  const write = (status, goals, extra = '', t = 1) => { writeFileSync(page, `Status: ${status}\n${extra}\n${goals}\n`); utimesSync(page, 1000 + t, 1000 + t); };
  const held = id => /The night is not finished/.test(hook(id, 'Stop'));
  try {
    // ready: the owner's sentence starts it, a question about it does not; a shell command that switches it on counts too, reading does not
    write('READY', '- [ ] first job');
    assert.match(hook(A, 'UserPromptSubmit', { prompt: 'keep doing the overnight thing' }), /THE NIGHT PAGE IS READY/);
    assert.doesNotMatch(hook(A, 'UserPromptSubmit', { prompt: 'fix the play button' }), /THE NIGHT PAGE IS READY/);
    rmSync(owner, { force: true });
    writeFileSync(page, 'Status: ON\n- [ ] first job\n');
    hook(B, 'PostToolUse', { tool_name: 'Bash', tool_input: { command: 'cat TONIGHT.md 2>/dev/null; ls x 2>&1' } }); assert.equal(held(B), false);
    hook(B, 'PostToolUse', { tool_name: 'Bash', tool_input: { command: "sed -i '' 's/READY/ON/' TONIGHT.md" } }); assert.equal(held(B), true);
    // another chat never takes a running night by a shell command
    hook(A, 'PostToolUse', { tool_name: 'Bash', tool_input: { command: "sed -i '' 's/a/b/' TONIGHT.md" } }); assert.equal(held(A), false); assert.equal(held(B), true);
    assert.match(hook(B, 'UserPromptSubmit', { prompt: 'Night check' }), /choose its method yourself[^]*CHECK FIRST, BASELINE, its method, LOOP[^]*PARK IT/);
    // a long page: what is done goes, the newest line of "Where I am" stays; a finished list is not a stop
    hook(B, 'PreToolUse', { tool_name: 'Write', tool_input: { file_path: page } });
    write('ON', '- [x] old job ' + 'x'.repeat(3000) + '\n- [ ] next job\n\n## Where I am\n' + '- step\n'.repeat(400) + '- newest step');
    assert.match(hook(B, 'SessionStart', { source: 'compact' }), /next job[^]*newest step/);
    write('ON', '- [x] only job');
    assert.match(hook(B, 'UserPromptSubmit', { prompt: 'Night check' }), /not a stop[^]*REFINE ROUNDS/);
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

test('what runs is remembered from the chat itself: a line each message, the steps after the chat was shortened, a loop is not dropped', () => {
  const dir = mkdtempSync(join(tmpdir(), 'runs-')), chat = join(dir, 'chat.jsonl');
  const says = text => writeFileSync(chat, JSON.stringify({ type: 'assistant', message: { content: [{ type: 'text', text }] } }) + '\n' + JSON.stringify({ type: 'user', message: { content: 'ok' } }) + '\n');
  const hook = (ev, more = {}) => spawnSync('python3', ['-B', guard], { input: JSON.stringify({ hook_event_name: ev, session_id: A, transcript_path: chat, ...more }), encoding: 'utf8', env: { ...process.env, OUD_TONIGHT: '/nowhere' } }).stdout;
  try {
    says('Running: Gauntlet loop (going round until it is good)\n\nRound 1.');
    assert.match(hook('UserPromptSubmit', { prompt: 'ok' }), /STILL RUNNING FROM BEFORE: GAUNTLET LOOP/);
    assert.match(hook('SessionStart', { source: 'compact' }), /THIS CHAT WAS RUNNING[^]*after 3 rounds in a row without a gain/);
    assert.match(hook('Stop'), /GAUNTLET LOOP is still running/);
    assert.doesNotMatch(hook('Stop'), /still running/);   // asked once, then let go until his next message
    for (const t of ['Running: Gauntlet loop (done)', 'Running: nothing special']) { says(t); assert.doesNotMatch(hook('UserPromptSubmit', { prompt: 'ok' }), /STILL RUNNING/); }
  } finally { rmSync(dir, { recursive: true, force: true }); rmSync(`/tmp/oud-agent-guard/${A}.json`, { force: true }); }
});
test('the learned guesses: built from judged messages, taught a new one, silent without the private file', () => {
  const dir = mkdtempSync(join(tmpdir(), 'words-')), tool = fileURLToPath(new URL('../../guard/word_guess.py', import.meta.url));
  const run = (file, args, input) => spawnSync('python3', ['-B', file, ...args], { input, encoding: 'utf8', env: { ...process.env, OUD_WORDS: dir, OUD_TONIGHT: '/nowhere' } });
  const ask = prompt => run(guard, [], JSON.stringify({ hook_event_name: 'UserPromptSubmit', session_id: A, prompt })).stdout;
  try {
    assert.doesNotMatch(ask('the pegs are loose'), /Likely, from how he spoke/);
    writeFileSync(join(dir, 'judged.json'), JSON.stringify({ words: { RCA: 'something is broken', 'NIGHT SHIFT': 'they go to sleep' }, messages: [{ text: 'the pegs are loose again', words: { RCA: 'pegs are loose' } }, { text: 'off to dreamland', words: { 'NIGHT SHIFT': 'off to dreamland' } }] }));
    assert.equal(run(tool, ['build']).status, 0);
    assert.match(ask('the pegs are loose'), /can be wrong\): RCA, /);
    assert.match(run(tool, ['add', 'counting sheep now', 'NIGHT SHIFT']).stdout, /from 3 messages/);
    assert.match(ask('counting sheep'), /can be wrong\): NIGHT SHIFT, /);
    assert.notEqual(run(tool, ['add', 'x', 'NO SUCH WORD']).status, 0);
  } finally { rmSync(dir, { recursive: true, force: true }); rmSync(`/tmp/oud-agent-guard/${A}.json`, { force: true }); }
});
