// "Simple" and "professional" become exact changes, for Claude and Codex, without being asked (owner, 2026-12-25).
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
const at = p => fileURLToPath(new URL('../../../' + p, import.meta.url));
const page = readFileSync(at('docs/memory/teaching-and-ui/design-words.md'), 'utf8');
test('every design word hands out the design page, other words do not', () => {
  const show = w => spawnSync('python3', ['-B', at('tools/guard/word_guess.py'), 'show', w], { encoding: 'utf8' }).stdout;
  for (const w of ['REFERENCE HUNT', 'SHOTGUN UI', 'DIRECTIONAL VERBS', 'REFINE vs REDESIGN', 'UI AUDIT']) assert.match(show(w), /DESIGN: before anything else read docs\/memory\/teaching-and-ui\/design-words\.md/, w);
  for (const w of ['MIC CHECK', 'RCA', 'PUBLISH']) assert.doesNotMatch(show(w), /design-words/, w);
});
test('Codex gets it too when a design word is said', () => {
  const codex = prompt => spawnSync('python3', ['-B', at('tools/guard/codex_words.py')], { encoding: 'utf8', input: JSON.stringify({ prompt }) }).stdout;
  for (const m of ['please do a UI audit of the songs page', 'make the practice page look more professional and simple', 'the design is ugly, I want it minimal']) assert.match(codex(m), /design-words\.md/, m);
  for (const m of ['make it prettier', 'the screen is kind of empty', 'it feels cheap']) assert.match(codex(m), /in whatever words[^]*design-words\.md/, m);   // by meaning, no list of phrases
  assert.doesNotMatch(codex('ok thanks'), /design-words\.md/);
  assert.match(readFileSync(at('AGENTS.md'), 'utf8'), /design-words\.md/);
});
test('the words the owner uses are all in the page, each with a check', () => {
  const rows = page.split('## 2.')[0].split('## 1.')[1].split('\n').filter(l => /^\| (?!They say|---)/.test(l) && !l.startsWith('|---'));
  for (const l of rows) assert.equal(l.split('|').filter(c => c.trim()).length, 4, l);
  for (const w of ['simple', 'minimal', 'professional', 'plain', 'crowded', 'bold', 'weird', 'jumpy', 'flat', 'insane', 'smooth', 'slop', 'iPhone']) assert.ok(rows.some(l => l.split('|')[1].includes(w)), w);
});
