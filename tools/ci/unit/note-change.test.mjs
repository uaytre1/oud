// NOTE_CHANGE (js/note-edit.js, on since build 931): a wrong note of an uploaded song gets its right name, not only goes. The song here is a
// made-up upload: approved notes of this repo with a few faults put in. Off, every pass is what it was without the switch.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
const box = new Map(); let full = false;
globalThis.localStorage = { get length() { return box.size; }, key: (i) => [...box.keys()][i] ?? null, getItem: (k) => (box.has(k) ? box.get(k) : null), removeItem: (k) => box.delete(k),
  setItem: (k, v) => { if (full) throw new Error('QuotaExceededError'); box.set(k, String(v)); } };
const { SONGS, addSong, buildPass, linesOf, linesLike } = await import('../../../js/library.js');
const { NOTES } = await import('../../../js/notes.js');
const { makeSong, moveSong } = await import('../../../js/my-songs.js');
const { forPractice } = await import('../../../js/quiet-repeats.js');
const E = await import('../../../js/note-edit.js');
const src = (await import('../../../js/songs/hob-min-tihib.js')).default.versions[0].passes[0];

const AT = { octave: 9.248, near: 8.348, right: 10.182, wrong: 8.133 };
function made(id = 'made-up') {
  const notes = src.notes.filter((n) => n[3] !== 'g').map((n) => n.slice()), set = (t, key, flag) => { const i = notes.findIndex((n) => Math.abs(n[0] - t) < 0.002); assert.ok(i >= 0, 'a note at ' + t); notes[i] = flag ? [notes[i][0], key, notes[i][2], flag] : [notes[i][0], key, notes[i][2]]; };
  set(AT.octave, 'siBH'); set(AT.near, 'sol'); set(AT.right, 'la', 'g'); set(AT.wrong, 'do', 'g');
  const r = { notes, levels: notes.map((n, i) => ((i * 7) % 5) - 2), tremolo: [{ t0: 7.599, t1: 7.9, key: 'reH', midi: 62, rate: 12, count: 5, way: { mode: 'rate' } }], unlabelledPicks: [], start: 0.4, end: src.end, offset: -3, shift: 0, maqamFamily: 'Bayati', tonic: 're', maqamOr: null, maqam: 'Bayati on re' };
  return addSong(makeSong(r, { id, name: 'Song 1', duration: 60 }));
}
const on = () => box.set('oudcoach.noteChange', 'true');
const off = () => box.set('oudcoach.noteChange', 'false');   // the way back on one phone; the editor is on for everyone since build 931
const raw0 = (s) => s.versions[0].passes[0], lesson = (s) => buildPass(forPractice(raw0(s)), true);
const shownNow = (s) => E.dropRemoved(s.id, 'upload', 'p1', lesson(s));
const heardNow = (s) => { const r = raw0(s), shown = lesson(s); return E.dropRemoved(s.id, 'upload', 'p1', linesLike(buildPass(r), shown, r), shown); };
const change = (s, list, v = 'upload') => box.set(`oudcoach.changed.${s.id}.${v}.p1`, JSON.stringify(list));
const remove = (s, list, v = 'upload') => box.set(`oudcoach.removed.${s.id}.${v}.p1`, JSON.stringify(list));
const at = (p, t) => p.notes.find((n) => Math.abs(n.t - t) < 0.002);
const plain = (p) => JSON.parse(JSON.stringify(p));
beforeEach(() => { box.clear(); full = false; });

test('off: a stored new name is not looked at, a removed note counts as in build 927', () => {
  off(); const s = made(), shown = lesson(s); remove(s, [[9.55, 'none'], [AT.near, 'sol']]);
  const was = plain(shownNow(s)); change(s, [[AT.octave, 'siBH', 'si']]);
  assert.equal(E.noteChangeOn(), false);
  assert.deepEqual(plain(shownNow(s)), was);
  assert.equal(at(shownNow(s), AT.octave).key, 'siBH'); assert.equal(at(shownNow(s), AT.near), undefined);
  assert.equal(E.editedPass(s, s.versions[0], raw0(s), shown), shown); assert.equal(E.editedRaw(s, s.versions[0], raw0(s)), raw0(s));
});
test('on, nothing changed: the very same pass comes back', () => {
  const s = made(); on(); assert.equal(shownNow(s), lesson(s)); assert.equal(E.editedRaw(s, s.versions[0], raw0(s)), raw0(s));
});
test('a new name changes that note alone: its time, length and line stay, the saved song is not touched', () => {
  const s = made(), saved = JSON.stringify(s), before = lesson(s); on(); change(s, [[AT.octave, 'siBH', 'si']]);
  const a = shownNow(s), n = at(a, AT.octave), o = at(before, AT.octave);
  assert.deepEqual([n.key, n.midi, n.string, n.finger], ['si', NOTES.si.midi, NOTES.si.string, NOTES.si.finger]);
  assert.deepEqual([n.t, n.dur, n.line], [o.t, o.dur, o.line]);
  assert.equal(a.notes.length, before.notes.length);
  a.notes.forEach((x, i) => { if (x.t !== AT.octave) assert.deepEqual([x.key, x.t, x.dur, x.line], [before.notes[i].key, before.notes[i].t, before.notes[i].dur, before.notes[i].line]); });
  assert.equal(at(heardNow(s), AT.octave).key, 'si');                          // Listen follows
  assert.equal(E.editedRaw(s, s.versions[0], raw0(s)).notes.find((x) => x[0] === AT.octave)[1], 'si');   // the comparison follows
  assert.equal(JSON.stringify(s), saved);
  box.delete(`oudcoach.changed.${s.id}.upload.p1`); assert.equal(shownNow(s), before);   // as read again
});
test('what build 927 removed still counts, and "not a note" is written as 927 writes it', () => {
  const s = made(); on(); remove(s, [[AT.near, 'sol']]);
  assert.equal(at(shownNow(s), AT.near), undefined); assert.equal(at(heardNow(s), AT.near), undefined);
  box.set('oudcoach.noteChange', 'false'); assert.equal(at(shownNow(s), AT.near), undefined);
});
test('Simple is cut from the reading and follows its changes', () => {
  const s = made(), simple = s.versions.find((v) => v.id === 'simple'); assert.ok(simple, 'an upload has a Simple version');
  on(); const p = simple.passes[0], b0 = buildPass(p, true), of = b0.notes.map((n) => n.key);
  // every change of a note Simple has shows there too
  let tried = 0; const base = raw0(s).notes[0][0];
  for (const [t, key] of raw0(s).notes.filter((n) => n[3] !== 'g').slice(0, 40)) {
    const to = E.octaveFrom(raw0(s), key, 1) || E.octaveFrom(raw0(s), key, -1); if (!to) continue; change(s, [[t, key, to]]);
    const b = E.editedPass(s, simple, p, b0); if (b === b0) continue; tried++;
    assert.ok(b.notes.length === of.length || b.notes.length === of.length + 1);   // a repeat that is another note now is melody: Simple's own rule takes it in
    assert.equal(b.notes.filter((n) => n.key === to).length > of.filter((k) => k === to).length, true, `${key} at ${t}`);
  }
  assert.ok(tried >= 5, `${tried} notes of the reading found in Simple (from ${base})`);
});
test('a tremolo is one note: all its strokes and what is played take the new name', () => {
  const s = made(), r = raw0(s), b = buildPass(r), run = b.notes.filter((n) => n.tremSeg); assert.ok(run.length >= 3, 'the made-up song has a tremolo');
  on(); change(s, run.map((n) => [n.t, n.key, 'do'])); const a = heardNow(s), now = a.notes.filter((n) => n.tremSeg);
  assert.equal(now.length, run.length); assert.ok(now.every((n) => n.key === 'do' && n.tremSeg === now[0].tremSeg && n.tremSeg.key === 'do'));
  const sp = E.editedRaw(s, s.versions[0], r).tremolo[0]; assert.equal(sp.key || sp.keys[0], 'do'); assert.equal(sp.midi, NOTES.do.midi);
});
test('an unsure note he calls right joins the lesson, in the line Listen plays it in', () => {
  const s = made(); on(); assert.equal(at(shownNow(s), AT.right), undefined); const line = at(heardNow(s), AT.right).line;
  change(s, [[AT.right, 'la', 'la']]); const n = at(shownNow(s), AT.right);
  assert.equal(n.key, 'la'); assert.equal(n.line, line); assert.equal(linesOf(shownNow(s).notes).length, linesOf(lesson(s).notes).length);
  change(s, []); box.delete(`oudcoach.changed.${s.id}.upload.p1`);
  assert.equal(E.decideNote(s, 'upload', 'p1', AT.wrong, false), true); assert.equal(at(heardNow(s), AT.wrong), undefined);
  assert.equal(E.decideNote(s, 'upload', 'p1', AT.right, true), true); assert.equal(at(shownNow(s), AT.right).key, 'la');
});
test('two notes: the second stands after the first in the same line; without the switch the entry is harmless', () => {
  off(); const s = made(), before = lesson(s), o = at(before, AT.near), t2 = +(o.t + o.dur / 2).toFixed(3), i = before.notes.indexOf(o);
  change(s, [[AT.near, 'sol', 'la', [[t2, 'si']]]]); assert.equal(at(shownNow(s), AT.near).key, 'sol');
  on(); const a = shownNow(s), x = a.notes[i], y = a.notes[i + 1];
  assert.deepEqual([x.key, x.t, y.key, y.t, y.line], ['la', AT.near, 'si', t2, o.line]);
  assert.equal(a.notes.length, before.notes.length + 1); assert.ok(Math.abs(x.dur + y.dur - o.dur) < 0.002);
  assert.deepEqual(a.notes.map((n) => n.i), a.notes.map((_, k) => k));
  assert.equal(E.editedRaw(s, s.versions[0], raw0(s)).notes.length, raw0(s).notes.length + 1);
  assert.equal(E.editedRaw(s, s.versions[0], raw0(s)).levels.length, raw0(s).levels.length + 1);
});
test('a line keeps its last note, the same one in the lesson and in Listen', () => {
  const s = made(), L = linesOf(lesson(s).notes)[2]; on(); remove(s, L.map((n) => [n.t, n.key]));
  const left = (p) => p.notes.filter((n) => n.line === L[0].line && !n.grace).map((n) => n.t);
  assert.deepEqual(left(shownNow(s)), [L.at(-1).t]); assert.ok(left(heardNow(s)).includes(L.at(-1).t)); assert.equal(linesOf(shownNow(s).notes).length, linesOf(lesson(s).notes).length);
});
test('the comparison and the upload\'s result keep that same note: the lesson\'s pass is given to editedPass', () => {
  // "Main notes only" off: an unsure note is asked in the lesson too (js/app.js practisePass), so a line that still has one is not empty
  const s = made(), v = s.versions[0], r = raw0(s), shown = buildPass({ ...r, notes: r.notes.map((n) => (n[3] === 'g' ? n.slice(0, 3) : n)) }, false), full = buildPass(r); on(); let other = 0;
  for (const L of linesOf(shown.notes)) {
    const sure = L.filter((n) => r.notes.find((x) => x[0] === n.t)[3] !== 'g'); remove(s, sure.map((n) => [n.t, n.key]));
    const line = new Set(L.map((n) => n.t)), left = (p) => p.notes.filter((n) => line.has(n.t)).map((n) => n.t), now = left(E.dropRemoved(s.id, 'upload', 'p1', shown));
    assert.ok(now.length >= 1); assert.deepEqual(left(E.editedPass(s, v, r, full, shown)), now);
    if (left(E.editedPass(s, v, r, full)).join() !== now.join()) other++;
  }
  assert.ok(other > 0, 'without it another note is left');
});
test('moving the song takes the changes along', async () => {
  const s = made(), { PREF, SOLFA, HIGH_F5_KEYS = [] } = await import('../../../js/upload-analyze.js'); on();
  change(s, [[AT.octave, 'siBH', 'si', [[9.3, 'la']]]]); remove(s, [[AT.near, 'sol']]);
  const one = { ...s, versions: s.versions.slice(0, 1) }, up = [2, -2, 1, -1, 3, -3].map((k) => [k, moveSong(one, k, NOTES, [...PREF, ...HIGH_F5_KEYS], SOLFA)]).find((x) => x[1]); assert.ok(up, 'the song can move');
  const asWas = [...box], back = E.moveEdits(s.id, one, up[1]); assert.ok(back);
  const [[t, was, now, and]] = E.changedOf(s.id, 'upload', 'p1'), [[r0, rk]] = E.removedOf(s.id, 'upload', 'p1');
  assert.deepEqual([t, NOTES[was].midi, r0, NOTES[rk].midi], [AT.octave, NOTES.siBH.midi + up[0], AT.near, NOTES.sol.midi + up[0]]);
  assert.ok(Math.abs(NOTES[now].midi - NOTES.si.midi - up[0]) <= 0.21); assert.ok(Math.abs(NOTES[and[0][1]].midi - NOTES.la.midi - up[0]) <= 0.21);
  const there = new Map(box); back(); assert.deepEqual([...box].sort(), asWas.sort(), 'a song that could not be saved: everything back'); box.clear(); for (const [k, v] of there) box.set(k, v);
  assert.ok(E.moveEdits(s.id, up[1], one)); assert.deepEqual([...box].sort(), asWas.sort(), 'moved back: the lists are what they were, nothing beside them');
});
test('no edit is lost by a move, whatever the name: there and back, and by way of a third key', async () => {
  const s = made(), { PREF, SOLFA, HIGH_F5_KEYS = [] } = await import('../../../js/upload-analyze.js'), one = { ...s, versions: s.versions.slice(0, 1) }; on(); let waited = 0;
  const keys = [-3, -2, -1, 1, 2, 3].map((k) => moveSong(one, k, NOTES, [...PREF, ...HIGH_F5_KEYS], SOLFA)).filter(Boolean); assert.ok(keys.length >= 2);
  const lists = () => JSON.stringify([E.removedOf(s.id, 'upload', 'p1'), E.changedOf(s.id, 'upload', 'p1')]);
  for (const to of Object.keys(NOTES)) {
    change(s, [[AT.octave, 'siBH', to]]); remove(s, [[AT.near, 'sol']]); const was = lists();
    for (const m of keys) { E.moveEdits(s.id, one, m); if (!E.changedOf(s.id, 'upload', 'p1').length) waited++; assert.equal(E.removedOf(s.id, 'upload', 'p1').length, 1); E.moveEdits(s.id, m, one); assert.equal(lists(), was, to); }
    E.moveEdits(s.id, one, keys[0]); E.moveEdits(s.id, keys[0], keys[1]); E.moveEdits(s.id, keys[1], one); assert.equal(lists(), was, to + ' by a third key');
  }
  assert.ok(waited > 0, 'some names do not exist in another key: those are the ones that must wait');
  // while it waits he names that note himself: his newer word counts, the waiting one is dropped
  const none = Object.keys(NOTES).find((to) => { box.clear(); on(); change(s, [[AT.octave, 'siBH', to]]); E.moveEdits(s.id, one, keys[0]); return !E.changedOf(s.id, 'upload', 'p1').length; }), n = keys[0].versions[0].passes[0].notes.find((x) => x[0] === AT.octave);
  assert.ok(none); change(s, [[n[0], n[1], keys[0].versions[0].passes[0].notes[0][1]]]); E.moveEdits(s.id, keys[0], one); const C = E.changedOf(s.id, 'upload', 'p1'); assert.equal(C.length, 1); assert.notEqual(C[0][2], none);
});
test('an edit made in another key by an older build stays in its list, and counts again there', async () => {
  const s = made(), { PREF, SOLFA, HIGH_F5_KEYS = [] } = await import('../../../js/upload-analyze.js'), one = { ...s, versions: s.versions.slice(0, 1) }; on();
  const m = [2, -2, 1, -1].map((k) => moveSong(one, k, NOTES, [...PREF, ...HIGH_F5_KEYS], SOLFA)).find(Boolean); remove(s, [[AT.near, 'sol']]);   // build 929 moved the song and left the list as it was
  E.moveEdits(s.id, m, one); assert.deepEqual(E.removedOf(s.id, 'upload', 'p1'), [[AT.near, 'sol']]); assert.equal(at(shownNow(s), AT.near), undefined);
});
test('Keep and Remove answers an older build wrote into the song go with it when it moves', async () => {
  const s = made(), { PREF, SOLFA, HIGH_F5_KEYS = [] } = await import('../../../js/upload-analyze.js'), kit = [NOTES, [...PREF, ...HIGH_F5_KEYS], SOLFA], one = { ...s, versions: s.versions.slice(0, 1) }; on();
  const k = [2, -2, 1, -1].find((x) => moveSong(one, x, ...kit)), m = moveSong(one, k, ...kit), said = JSON.parse(JSON.stringify(m)), p = said.versions[0].passes[0];
  p.notes = p.notes.filter((n) => n[0] !== AT.wrong).map((n) => (n[0] === AT.right ? n.slice(0, 3) : n));   // as decideMoment does
  assert.ok(E.moveEdits(s.id, m, one, E.answersIn(m, said))); assert.equal(at(shownNow(s), AT.right).key, 'la'); assert.equal(at(heardNow(s), AT.wrong), undefined);
});
test('a full phone: a song that cannot take its edits along is not moved, and nothing is changed', async () => {
  const s = made(), { PREF, SOLFA, HIGH_F5_KEYS = [] } = await import('../../../js/upload-analyze.js'), one = { ...s, versions: s.versions.slice(0, 1) }, m = [2, -2, 1, -1].map((k) => moveSong(one, k, NOTES, [...PREF, ...HIGH_F5_KEYS], SOLFA)).find(Boolean);
  on(); change(s, [[AT.octave, 'siBH', 'si']]); const was = [...box]; full = true; assert.equal(E.moveEdits(s.id, one, m), null); full = false; assert.deepEqual([...box].sort(), was.sort());
});
test('a full phone: nothing is half kept', () => {
  const s = made(); on(); remove(s, [[AT.near, 'sol']]); change(s, [[AT.octave, 'siBH', 'si']]); const was = [...box];
  full = true; assert.equal(E.decideNote(s, 'upload', 'p1', AT.right, true), false); assert.deepEqual([...box], was);
});
test('a removed song leaves none of its lists behind, another song keeps its own', () => {
  const a = made('made-up'), b = made('made-up-2'); on(); change(a, [[AT.octave, 'siBH', 'si']]); remove(a, [[AT.near, 'sol']]); change(b, [[AT.octave, 'siBH', 'si']]);
  assert.deepEqual(Object.keys(E.editsKept('made-up')).length, 2); E.forgetEdits('made-up');
  assert.equal(E.editsKept('made-up'), null); assert.equal(E.changedOf('made-up-2', 'upload', 'p1').length, 1); SONGS.splice(SONGS.indexOf(b), 1);
});
test('unreadable lists are no lists', () => {
  const s = made(); on(); for (const bad of ['{', '5', '{"a":1}', '[1,null,["x"]]', '[[9.248,"siBH","nothing"]]']) { box.set(`oudcoach.changed.${s.id}.upload.p1`, bad); assert.equal(shownNow(s), lesson(s)); }
});
test('the names offered: the octaves and the neighbours, never the same pitch twice', () => {
  const s = made(), r = raw0(s), i = r.notes.findIndex((n) => n[0] === AT.octave), C = E.choicesFor(r, i, ['reH']);
  assert.equal(C.downOct, 'si'); assert.ok(C.down.slice(0, E.LIKELY).includes('reH'), 'what a listener of the reader heard is offered'); assert.ok(!E.choicesFor(r, i).down.slice(0, E.LIKELY).includes('reH'));
  const all = [...C.up, ...C.down].map((k) => NOTES[k].midi); assert.equal(new Set(all).size, all.length); assert.ok(!all.includes(NOTES.siBH.midi));
});
test('names on the neck stand a finger apart and move as little as needed', () => {
  const at0 = (xs) => E.spread(xs.map((x) => ({ x })), 46).map((p) => +p.at.toFixed(1));
  assert.deepEqual(at0([100, 200, 300]), [100, 200, 300]); assert.deepEqual(at0([100, 110]), [82, 128]); assert.deepEqual(at0([100, 110, 300]), [82, 128, 300]);
});
