// The words the owner uses load their steps (tools/guard/agent_guard.py): the project's own words first, then agent-protocols.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const guard = fileURLToPath(new URL('../../guard/', import.meta.url));
const say = (prompt, file = 'codex_words.py') => {
  const r = spawnSync('python3', ['-B', guard + file], { input: JSON.stringify({ hook_event_name: 'UserPromptSubmit', session_id: `unit-test-words-${process.pid}`, prompt }), encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout).hookSpecificOutput?.additionalContext || '';
};

test('a new word loads its steps, a plain phrase names the likely word, an ordinary sentence loads no steps', () => {
  assert.match(say('ralph loop'), /One Atomic Task Per Pass/);
  assert.match(say('should i start a new chat'), /HE ONLY ASKS/);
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

// ---- The layers (docs/memory/core/word-map.md). New words will be added: these tests say when one is lost, doubled or without a "Not when".
const read = f => readFileSync(new URL('../../../' + f, import.meta.url), 'utf8');
const key = x => ` ${x.toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim()} `;
const map = read('docs/memory/core/word-map.md');
const rows = (head, n) => map.split(head)[1].split('\n## ')[0].split('\n').filter(l => l.startsWith('| ')).map(l => l.slice(1, -1).split('|').map(c => c.trim())).filter(r => r.length === n).slice(1);
const doors = rows('## 1. The front door', 5), inside = rows('## 2. Inside a door', 3), stuck = rows('## 3. When stuck', 2);
const heads = ['docs/memory/core/code-words.md', 'tools/guard/agent-protocols.md'].flatMap(f => read(f).split(/\n(?=##)/).filter(b => b.startsWith('### ') && /^Say: /m.test(b)).map(b => b.split('\n')[0].slice(4)));

test('every word has exactly one home, and every home has its steps', () => {
  const homes = [...doors.map(r => r[0]), ...inside.map(r => r[1]), ...stuck.map(r => r[0])];
  assert.equal(new Set(homes).size, homes.length, 'a word has two homes');
  for (const h of heads) assert.ok(homes.some(w => key(h).includes(key(w))), `no home in word-map.md: ${h}`);
  for (const w of homes) assert.ok(w === 'HARNESS' || heads.some(h => key(h).includes(key(w))), `no steps for ${w}`);
  for (const r of inside) assert.ok(doors.some(d => d[0] === r[0]), `${r[1]} is inside a door that does not exist: ${r[0]}`);
});
test('every door says when, when not, and what happens at night; the list stays short enough to choose from', () => {
  for (const [w, use, not, night, does] of doors) assert.ok(use.length > 8 && not.length > 8 && /^(yes|park)$/.test(night) && does.split(' ').length <= 10 && does.length > 10, w);
  assert.ok(doors.length <= 42, `${doors.length} doors: put a new word inside a door instead`);
  for (const file of ['agent_guard.py', 'codex_words.py']) assert.ok(say('please fix the thing and tell me '.repeat(60), file).length <= 9500);
});
test('he is told every word that runs, each with a plain explanation', () => {
  assert.match(say('the tuner is broken again'), /list EVERY word you really use, also the ways inside/);
  const show = spawnSync('python3', ['-B', guard + 'word_guess.py', 'show', 'RCA'], { encoding: 'utf8' }).stdout;
  assert.match(show, /Tell him: "I find the real reason it broke"/);
});
test('a question about a job does not start the job', () => {
  for (const q of ['So should I tell the worker right now to send me a handoff for a new fresh chat or no?', 'what does rollback mean?', 'do i need to publish it again?', 'should we do a hold point here or no']) {
    const t = say(q);
    assert.match(t, /HE ONLY ASKS/, q);
    assert.doesNotMatch(t, /=== CODE WORDS IN THIS MESSAGE/, q);
  }
  for (const q of ['write me a handoff for a new chat', 'can you give me a handover please', 'should i sleep now? whatever, write me a handoff', 'put a hold point here']) {
    const t = say(q);
    assert.doesNotMatch(t, /HE ONLY ASKS/, q);
    assert.match(t, /HANDOVER|HOLD POINT/, q);
  }
  assert.doesNotMatch(say('is it running or did it stop, what is left?'), /HE ONLY ASKS/);
});
test('only an ok or thanks: no list, and what runs goes on', () => {
  for (const m of ['ok thanks', 'yes', 'haha nice', 'perfect thank you so much']) assert.doesNotMatch(say(m), /RCA = |Likely/, m);
  assert.match(say('yes and push it'), /RCA = /);
});
test('several wishes give several words, in the order they were said', () => {
  const t = say('codex said the tuner is slow. put it back how it was, and when its fine push it to main, im going to sleep').split('HIS WORDS, TRANSLATED')[1];
  const at = ['CHECK THE CLAIMS', 'ROLLBACK', 'PUBLISH', 'NIGHT SHIFT'].map(w => t.indexOf('- ' + w));
  assert.ok(at.every((x, i) => x > 0 && (!i || x > at[i - 1])), t);
});
test('a word inside a door leads to the door; a "when stuck" word is never heard in normal talk', () => {
  assert.match(say('it used to work'), /- RCA, with BISECT/);
  assert.match(say('im scared it will forget'), /- HANDOVER, with FRESH CHAT CHECK/);
  for (const m of ['he gave me a warning about it', 'he should react to it', 'it says error', 'it found 3', 'he said ok']) assert.doesNotMatch(say(m), /HIS WORDS, TRANSLATED|CODE WORDS/, m);
  assert.match(say('use tree of thoughts'), /3 distinct candidate/);
});
test('the steps of a word come with one command, with when, when not and the ways inside', () => {
  const show = w => spawnSync('python3', ['-B', guard + 'word_guess.py', 'show', w], { encoding: 'utf8' }).stdout;
  assert.match(show('mic check'), /Not when an uploaded recording[^]*PROOF: `MIC CHECK/);
  assert.match(show('GAUNTLET LOOP'), /RATCHET: a number judges it/);
  assert.match(show('NEW FEATURE'), /At night: park it/);
  for (const [w] of doors) assert.ok(show(w).length > 300, w);
});
test('a full mailbox never pushes the words out of the first message', () => {
  const box = mkdtempSync(join(tmpdir(), 'mail-'));
  try {
    const code = `import sys, json, pathlib, io; sys.path.insert(0, ${JSON.stringify(guard)}); import agent_guard as g\nbox = pathlib.Path(${JSON.stringify(box)})\nfor i in range(40): (box / f'n{i:02}.md').write_text('note ' * 400)\ng.unread_messages = lambda agy: sorted(box.glob('*.md'))\ng.load_payload = lambda: {'hook_event_name': 'UserPromptSubmit', 'session_id': 'unit-mail', 'prompt': 'it still sounds wrong'}\ng.write_state = lambda *a: None\ng.read_state = lambda k: {'reads': []}\ng.main()`;
    const t = JSON.parse(spawnSync('python3', ['-B', '-c', code], { encoding: 'utf8' }).stdout).hookSpecificOutput.additionalContext;
    assert.ok(t.length <= 9800, String(t.length));
    assert.match(t, /RCA = [^]*40 new notes in the mailbox/);
  } finally { rmSync(box, { recursive: true, force: true }); }
});
test('the start text fits: over about 10,000 characters the app shows a chat only the first 2,000', () => {
  const r = spawnSync('python3', ['-B', guard + 'agent_guard.py'], { input: JSON.stringify({ hook_event_name: 'SessionStart', session_id: `unit-test-size-${process.pid}` }), encoding: 'utf8' });
  const t = JSON.parse(r.stdout).hookSpecificOutput.additionalContext;
  assert.ok(t.length <= 9500, String(t.length));
  assert.match(t, /HE SHOULD NEVER HAVE TO REPEAT THESE[^]*37\. [^]*START THESE YOURSELF[^]*DOOM LOOP/);
});
