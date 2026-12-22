// js/keep-data.js OLD_UPLOADS_SAFE: the one-time removal of old uploads never takes a new song, and does nothing when its
// flag cannot be saved.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OLD_UPLOADS_SAFE, madeBeforeCut, removeOldUploads } from '../../../js/keep-data.js';

const at = (t) => Date.parse(t);
const rec = (id, when, made = when && when.slice(0, 10)) => ({ id, ...(when ? { at: at(when) } : {}), song: { id, ...(made ? { made } : {}) } });
const mine = () => [
  rec('old', '2026-12-05T10:00:00Z'),
  rec('same-day-before', '2026-12-11T09:00:00Z'),
  rec('same-day-after', '2026-12-11T19:00:00Z'),
  rec('new', '2026-12-20T10:00:00Z'),
  rec('old-read-again', '2026-12-05T10:00:00Z', '2026-12-19'),
  rec('no-date', null, null),
  rec('day-only-old', null, '2026-12-03'),
  rec('day-only-cut-day', null, '2026-12-11'),
];
function world({ full = false, flag } = {}) {
  const removed = [], media = [], saved = [];
  return {
    removed, media, saved,
    store: { get: () => flag, set: (k, v) => { if (full) return false; saved.push([k, v]); flag = v; return true; } },
    songs: { all: async () => mine(), remove: async (id) => removed.push(id) },
    files: { remove: async (k) => media.push(k) },
  };
}

test('the switch is on (build 925, the owner said yes)', () => assert.equal(OLD_UPLOADS_SAFE.ON, true));
test('only a song surely older than the build that added the step is old', () => {
  assert.deepEqual(mine().filter((r) => madeBeforeCut(r)).map((r) => r.id), ['old', 'same-day-before', 'day-only-old']);
  assert.equal(madeBeforeCut(null), false);
});
test('the old ones go with their recordings, once; new songs stay', async () => {
  const w = world();
  assert.equal(await removeOldUploads(w.store, w.songs, w.files), 3);
  assert.deepEqual(w.removed, ['old', 'same-day-before', 'day-only-old']);
  assert.deepEqual(w.media, ['old:upload', 'same-day-before:upload', 'day-only-old:upload']);
  assert.equal(w.saved.at(-1)[1].n, 3);
  assert.equal(await removeOldUploads(w.store, w.songs, w.files), 0);
  assert.equal(w.removed.length, 3);
});
test('a flag that cannot be saved: nothing is removed', async () => {
  const w = world({ full: true });
  assert.equal(await removeOldUploads(w.store, w.songs, w.files), 0);
  assert.deepEqual([w.removed, w.media], [[], []]);
});
