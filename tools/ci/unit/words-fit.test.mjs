// agent_guard.py shows an agent at most 2600 characters of a word's steps. A longer section loses its last steps without a sign.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const root = new URL('../../../', import.meta.url);
test('every code word fits whole into what an agent is shown', () => {
  const guard = readFileSync(new URL('tools/guard/agent_guard.py', root), 'utf8');
  const limit = Number(guard.match(/s\[:(\d+)\] for _, s in hits/)[1]);
  const text = readFileSync(new URL('docs/memory/core/code-words.md', root), 'utf8');
  const parts = text.split(/\n(?=### )/).slice(1).map(x => x.split(/\n## /)[0].trim());
  assert.ok(parts.length > 15);
  for (const x of parts) assert.ok(x.length <= limit, `${x.split('\n')[0]} is ${x.length} long, shown are ${limit}`);
});
