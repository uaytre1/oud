// PLAIN_WORDS (2026-12-25): special words get their meaning where a beginner first meets them (js/words.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PLAIN_WORDS, WORD_KEYS, word, plainPage } from '../../../js/words.js';
const html = readFileSync(new URL('../../../index.html', import.meta.url), 'utf8');
test('on in the app; every word has an old and a new text', () => { assert.equal(PLAIN_WORDS, true); for (const k of WORD_KEYS) { assert.ok(word(k, true) && word(k, false)); assert.notEqual(word(k, true), word(k, false), k); } });
test('the texts to replace still stand in index.html', () => { for (const k of ['rishaTile', 'maqamTile', 'taqsimTile', 'bayatiRow']) assert.ok(html.includes(`>${word(k, false)}<`), k); });
test('the page gets the new texts', () => { const e = { '#goRisha small': {}, '#goMaqam small': {}, '#goTaqsim small': {} }, row = { textContent: word('bayatiRow', false) }, other = { textContent: 'Hear again' };
  plainPage({ querySelector: (q) => e[q], querySelectorAll: () => [row, other] }); assert.equal(e['#goRisha small'].textContent, 'Risha = pick'); assert.equal(row.textContent, word('bayatiRow')); assert.equal(other.textContent, 'Hear again'); });
