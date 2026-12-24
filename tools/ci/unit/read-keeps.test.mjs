// READ_KEEPS and MOVE_KEEPS (js/note-edit.js carryRead, js/my-songs.js saveMoved, answersOf): his Keep, Remove and new names stay with
// their strokes when a recording is read again and when the song is moved. The song is approved notes of this repo as an upload.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
const box = new Map(); let full = false;
globalThis.localStorage = { get length() { return box.size; }, key: (i) => [...box.keys()][i] ?? null, getItem: (k) => (box.has(k) ? box.get(k) : null), removeItem: (k) => box.delete(k),
  setItem: (k, v) => { if (full) throw new Error('QuotaExceededError'); box.set(k, String(v)); } };
const { addSong } = await import('../../../js/library.js');
const { NOTES } = await import('../../../js/notes.js');
const { makeSong, moveSong, moveMine, mySongs, saveMoved, answersOf } = await import('../../../js/my-songs.js');
const { PREF, SOLFA, HIGH_F5_KEYS = [] } = await import('../../../js/upload-analyze.js');
const E = await import('../../../js/note-edit.js');
const src = (await import('../../../js/songs/hob-min-tihib.js')).default.versions[0].passes[0], KIT = [NOTES, [...PREF, ...HIGH_F5_KEYS], SOLFA];

const KEEP = 10.182, DROP = 8.133, OUT = 8.348, NAME = 9.248;   // four strokes: unsure and right, unsure and wrong, not played, wrong name
const ID = 'my-read';
let db = null;
mySongs.all = async () => (db ? [structuredClone(db)] : []); mySongs.one = async () => structuredClone(db); mySongs.save = async (r) => { if (full) throw new Error('QuotaExceededError'); db = structuredClone(r); };
// a reading: the same strokes; late: ms every time is later; from: where the song begins in the recording; as: other names or flags
function reading({ late = 0, from = 0.4, offset = -3, as = {}, without = [] } = {}) {
  const notes = src.notes.filter((n) => n[3] !== 'g').slice(0, 60).map((n) => [n[0], n[1], n[2]]), at = (t) => notes.find((n) => Math.abs(n[0] - t) < 0.002);
  at(KEEP)[3] = 'g'; at(DROP)[3] = 'g';
  for (const [t, [k, g]] of Object.entries(as)) { const n = at(+t); n[1] = k; if (g) n[3] = g; else n.length = 3; }
  const kept = notes.filter((n) => !without.some((t) => Math.abs(n[0] - t) < 0.002)).map((n) => [+(n[0] + late / 1000 + 0.4 - from).toFixed(3), ...n.slice(1)]);
  return { notes: kept, levels: kept.map(() => 0), tremolo: [], unlabelledPicks: [], start: from, end: 40, offset, shift: 0, maqamFamily: 'Bayati', tonic: 're', maqamOr: null, maqam: 'Bayati on re' };
}
const record = (r) => { const song = makeSong(r, { id: ID, name: 'Song 1', duration: 60 }); return { id: ID, song, at: 1, log: { reading: r } }; };
const nameAt = (rec, t) => rec.log.reading.notes.find((n) => Math.abs(n[0] + rec.log.reading.start - 0.4 - t) < 0.06)[1];
// what he hears and sees: [time in the recording, pitch as heard, unsure?]
const heard = (rec) => { const v = rec.song.versions[0], r = E.editedRaw(rec.song, v, v.passes[0]); return r.notes.map((n) => [n[0] + v.media.starts.p1 - 0.4, NOTES[n[1]].midi + v.tuning.offset, n[3] === 'g']); };
const at = (rec, t) => heard(rec).filter((n) => Math.abs(n[0] - t) < 0.05).map(([, m, g]) => +(m + 3).toFixed(2) + (g ? '?' : ''))[0] ?? null;
const four = (rec) => [KEEP, DROP, OUT, NAME].map((t) => at(rec, t));
const midi = (k) => String(NOTES[k].midi), on = () => { box.set('oudcoach.readKeeps', 'true'); box.set('oudcoach.moveKeeps', 'true'); }, off = () => { box.set('oudcoach.readKeeps', 'false'); box.set('oudcoach.moveKeeps', 'false'); };
let was, want;
// his four choices on the first reading
function decide(rec) {
  const s = rec.song, p = s.versions[0].passes[0], n = (t) => p.notes.find((x) => Math.abs(x[0] - t) < 0.002);
  assert.ok(E.decideNote(s, 'upload', 'p1', n(KEEP)[0], true)); assert.ok(E.decideNote(s, 'upload', 'p1', n(DROP)[0], false));
  box.set(`oudcoach.removed.${ID}.upload.p1`, JSON.stringify([...E.removedOf(ID, 'upload', 'p1'), n(OUT).slice(0, 2)]));
  box.set(`oudcoach.changed.${ID}.upload.p1`, JSON.stringify([...E.changedOf(ID, 'upload', 'p1'), [n(NAME)[0], n(NAME)[1], 'do']]));
}
async function readAgain(r) {   // the save of a reading, as js/my-songs.js keepSong does it
  const old = db, next = record(r), back = E.readKeepsOn() ? E.carryRead(old, next.song, next.log, await answersOf(old, NOTES)) : E.moveEdits(ID, old.song, next.song);
  if (!back) return false; await mySongs.save(next); return true;
}
beforeEach(() => { box.clear(); full = false; db = was = record(reading()); decide(db); want = four(db); });

test('his four choices count on the first reading; both switches ship on', () => {
  assert.deepEqual(want, [midi(nameAt(was, KEEP)), null, null, midi('do')]);
  assert.deepEqual([E.READ_KEEPS, E.MOVE_KEEPS, E.readKeepsOn(), E.moveKeepsOn()], [true, true, true, true]);
});
test('off, as before: read again 6 ms later, and not one of them counts', async () => {
  off();
  await readAgain(reading({ late: 6 })); assert.ok(four(db).every((x, i) => x !== want[i]), four(db).join(' '));
});
test('on: every choice is there in the new reading, whatever its times and its beginning', async () => {
  on(); for (const r of [{}, { late: 6 }, { late: -40 }, { from: 0.21, late: 11 }, { from: 0.9 }]) {
    box.clear(); on(); db = record(reading()); decide(db); assert.ok(await readAgain(reading(r))); assert.deepEqual(four(db), want, JSON.stringify(r));
    assert.ok(await readAgain(reading({ late: 9 }))); assert.deepEqual(four(db), want, 'and once more');
  }
});
test('on: the new reading writes the song two half steps higher: the same sounds are kept', async () => {
  on(); const r = reading({ late: 5 }), up = moveSong({ versions: [{ tuning: { offset: -3 }, passes: [{ notes: r.notes }] }] }, 2, ...KIT);
  await readAgain({ ...r, notes: up.versions[0].passes[0].notes, offset: -5 }); assert.deepEqual(four(db), want);
});
test('on: a stroke he named keeps his name, also when the new reading calls it something else, or already that', async () => {
  for (const k of ['la', 'do']) { box.clear(); on(); db = record(reading()); decide(db); await readAgain(reading({ late: 4, as: { [NAME]: [k] } })); assert.equal(at(db, NAME), midi('do')); }
});
test('on: a stroke the new reading does not have waits, touches no other note, and counts again in the next one', async () => {
  on(); const gone = [KEEP, DROP, OUT, NAME], before = heard(record(reading({ without: gone })));
  await readAgain(reading({ without: gone })); assert.deepEqual(heard(db), before); assert.equal(E.removedOf(ID, 'upload', 'p1').length + E.changedOf(ID, 'upload', 'p1').length, 0);
  assert.deepEqual(four(db), four(record(reading({ without: gone })))); await moveMine({ id: ID }, 2, NOTES); await readAgain(reading({ late: 7 })); assert.deepEqual(four(db), want);
  E.forgetEdits(ID); assert.equal([...box.keys()].filter((k) => k.includes(ID)).length, 0, 'a removed song leaves nothing');
});
test('on: a removed note never takes away another name at that moment', async () => {
  on(); const other = 'siN'; await readAgain(reading({ late: 3, as: { [OUT]: [other] } })); assert.equal(at(db, OUT), midi(other));
});
test('on: what he says on the new reading counts more than what waited', async () => {
  on(); await readAgain(reading({ without: [NAME] })); await readAgain(reading({ without: [NAME], late: 2 })); const x = record(reading({ late: 2 }));
  db = x; const n = x.song.versions[0].passes[0].notes.find((y) => Math.abs(y[0] - NAME) < 0.005); box.set(`oudcoach.changed.${ID}.upload.p1`, JSON.stringify([[n[0], n[1], 'mi']]));
  await readAgain(reading({ late: 5 })); assert.equal(at(db, NAME), midi('mi'));
});
test('on: a moved song read again, also with one note that was several', async () => {
  on(); const n = db.song.versions[0].passes[0].notes.find((x) => Math.abs(x[0] - NAME) < 0.002), C = E.changedOf(ID, 'upload', 'p1').filter((x) => x[0] !== n[0]);
  box.set(`oudcoach.changed.${ID}.upload.p1`, JSON.stringify([...C, [n[0], n[1], 'do', [[+(n[0] + 0.05).toFixed(3), 're']]]]));
  assert.ok(await moveMine({ id: ID }, 2, NOTES)); await readAgain(reading({ late: 8 })); assert.deepEqual(four(db), want);
  const e = E.changedOf(ID, 'upload', 'p1').find((x) => x[3]); assert.deepEqual([e[2], e[3][0][1], +(e[3][0][0] - e[0]).toFixed(3)], ['do', 're', 0.05]);
});
test('on: a note taken out of Simple stays out of Simple', async () => {
  on(); const simple = (rec) => addSong(structuredClone(rec.song)).versions.find((v) => v.id === 'simple'), s = simple(db), n = s.passes[0].notes[6]; box.clear(); on(); box.set(`oudcoach.removed.${ID}.simple.p1`, JSON.stringify([[n[0], n[1]]]));
  await readAgain(reading({ late: 6, from: 0.3 })); const t = simple(db), R = E.removedOf(ID, 'simple', 'p1'); assert.equal(R.length, 1);
  const m = t.passes[0].notes.find((x) => x[0] === R[0][0] && x[1] === R[0][1]); assert.ok(m && m[1] === n[1] && Math.abs(m[0] - n[0]) < 0.12);
});
test('on: Keep and Remove answers written into the song by an older build go along too', async () => {
  on(); for (const k of [0, 2]) {
    box.clear(); on(); db = record(reading()); if (k) assert.ok(await moveMine({ id: ID }, k, NOTES)); const p = db.song.versions[0].passes[0], g = (t) => p.notes.find((n) => Math.abs(n[0] - t) < 0.002);
    p.notes = p.notes.filter((n) => n !== g(DROP)).map((n) => (n === g(KEEP) ? n.slice(0, 3) : n)); db.song.decided = 2;
    await readAgain(reading({ late: 6 })); assert.deepEqual(four(db).slice(0, 2), want.slice(0, 2));
  }
});
test('a full phone: the new reading is not laid on, and nothing he decided is touched', async () => {
  on(); const lists = [...box]; full = true; assert.equal(await readAgain(reading({ late: 6 })), false); full = false; assert.deepEqual([...box], lists); assert.deepEqual(four(db), want);
});
test('moved on the upload screen after the song page moved it and he took a note out there: off it comes back, on it stays out', async () => {
  for (const sw of [false, true]) {
    box.clear(); (sw ? on : off)(); db = record(reading()); decide(db); const base = structuredClone(db.song), T = src.notes.filter((n) => n[3] !== 'g')[20][0];
    await moveMine({ id: ID }, 2, NOTES); const n = db.song.versions[0].passes[0].notes.find((x) => x[0] === T); box.set(`oudcoach.removed.${ID}.upload.p1`, JSON.stringify([...E.removedOf(ID, 'upload', 'p1'), [n[0], n[1]]]));
    await saveMoved(moveSong(base, -1, ...KIT) || moveSong(base, -2, ...KIT), base, base); assert.equal(at(db, T) == null, sw); assert.deepEqual(four(db), want);
    if (sw) { await moveMine({ id: ID }, 0, NOTES); assert.deepEqual(db.song.versions[0].passes[0].notes, base.versions[0].passes[0].notes); assert.equal(at(db, T), null); }
  }
});
