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

test('a new word loads its steps, a plain phrase names the likely word, an ordinary sentence loads no steps', () => {
  assert.match(say('ralph loop'), /One Atomic Task Per Pass/);
  assert.match(say('should i start a new chat'), /FRESH CHAT CHECK/);
  assert.doesNotMatch(say('the song sounds good today, thank you'), /HIS WORDS, TRANSLATED|CODE WORDS IN THIS MESSAGE/);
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
test('every message of his asks for the line that shows what runs, with the list to choose from', () => {
  for (const file of ['codex_words.py', 'agent_guard.py']) {
    const t = say('it still sounds wrong', file);
    assert.match(t, /Running: nothing special/);
    assert.match(t, /RCA = something is broken/);
    assert.match(t, /NIGHT SHIFT = /);
  }
  assert.equal(say('<task-notification>done</task-notification>'), '');
});
test('"until it is perfect" runs the loop that always ends', () => {
  assert.match(say('keep looping until it gets it perfect'), /- GAUNTLET LOOP/);
  assert.match(say('gauntlet loop'), /after 3 rounds in a row without a gain/);
});
test('everyday words are heard, also for the words of agent-protocols.md', () => {
  for (const [said, word] of [['im gonna go to sleep now', /NIGHT SHIFT/], ['im scared it will forget', /FRESH CHAT CHECK/], ['it is still not fixed', /DOOM LOOP/],
    ['make the page look nicer', /REFERENCE HUNT/], ['imma sleep now', /NIGHT SHIFT/], ['i have an idea for the app', /NEW FEATURE/], ['did it stop', /PULSE CHECK/], ['ask me in detail', /INTERVIEW FIRST/], ['why isnt it moving', /RCA/], ['too much stuff on the page', /DIRECTIONAL VERBS/], ['are you sure', /PROOF OF WORK/]])
    assert.match(say(said).split('HIS WORDS, TRANSLATED')[1] || '', word, said);
});
test('"new feature" brings the steps: look if it exists, then ask in detail', () => {
  assert.match(say('I want to implement a new feature where I can play'), /does the app have it already[^]*one question at a time/);
});
test('Claude gets the same words as Codex', () => {
  assert.match(say('error analysis', 'agent_guard.py'), /Group the causes and count them/);
});
