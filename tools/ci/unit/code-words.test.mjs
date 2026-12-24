// The words the owner uses load their steps (tools/guard/agent_guard.py): the project's own words first, then agent-protocols.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const guard = fileURLToPath(new URL('../../guard/', import.meta.url));
const say = (prompt, file = 'codex_words.py') => {
  const r = spawnSync('python3', ['-B', guard + file], { input: JSON.stringify({ hook_event_name: 'UserPromptSubmit', session_id: 'unit-test-words', prompt }), encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout).hookSpecificOutput?.additionalContext || '';
};

test('a new word loads its steps, a plain phrase names the likely word, an ordinary sentence loads nothing', () => {
  assert.match(say('ralph loop'), /One Atomic Task Per Pass/);
  assert.match(say('should i start a new chat'), /FRESH CHAT CHECK/);
  assert.equal(say('the song sounds good today, thank you'), '');
});
test('a word that both files have is loaded once, in our own version', () => {
  const t = say('hold point');
  assert.equal(t.split('### HOLD POINT').length, 2);
});
test('the night word is ours: it parks what waits for the owner and adds no new files', () => {
  const t = say('night shift');
  assert.match(t, /The `\/overnight` routine/);
  assert.doesNotMatch(t, /BLOCKED\.md/);
});
test('Claude gets the same words as Codex', () => {
  assert.match(say('error analysis', 'agent_guard.py'), /Group the causes and count them/);
});
