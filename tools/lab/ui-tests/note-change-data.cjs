// NOTE_CHANGE (js/note-edit.js, off): what a person's data goes through. A made-up upload with planted faults
// (tools/lab/ui-tests/upload-lib.cjs) is kept and edited by the live build, opened by this one with the editor on, edited, reloaded
// in the middle of an edit, moved to another key and back, and opened by the live build again.
//   PWMOD=<.../pw/node_modules/playwright> LIVE=<folder of the live build> node tools/lab/ui-tests/note-change-data.cjs
// Without LIVE this build with its switch off stands in for the live one.
// What sounds is taken at the door of the player (js/plucks.js playPlucks and renderPlucks: every note handed to it); that the
// player sounds that pitch is measured in note-change.cjs.
const { serve, launch, started, seedSong, record, check, finish, PLANT, ROOT } = require('./upload-lib.cjs');
const LIVE = process.env.LIVE || ROOT, near = (a, b, d = 0.002) => Math.abs(a - b) <= d;
const tap = (f, x) => (f !== 'js/plucks.js' ? x : x
  .replace(/export function playPlucks\(notes, t0, base, speed = 1, spans = null\) \{/, (m) => m + ' (globalThis.__heard ||= []).push(notes.map((n) => [n.t, n.midi]));')
  .replace(/export async function renderPlucks\(notes, [^\n]*?= \{\}\) \{/, (m) => m + ' (globalThis.__heard ||= []).push(notes.map((n) => [n.t, n.midi]));'));
(async () => {
  const s = await serve(LIVE, tap), { b, p, errs } = await launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), say = (x) => JSON.stringify(x);
  const kept = () => p.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter((k) => /^oudcoach\.(removed|changed|prog)/.test(k)).sort().map((k) => [k, localStorage.getItem(k)])));
  const state = () => p.evaluate(() => { const f = (L) => L.map((n) => [n.i, n.t, n.key, n.midi, n.string, n.finger, n.line, n.dur, !!n.grace, !!n.rep, !!n.quick]); return { lesson: f(window.__coach.pass().notes), listen: f(window.__coach.soundNotes()) }; });
  const saved = async (id) => JSON.stringify((await record(p, id)).song), clean = () => errs.splice(0);
  const load = async (root, on) => { s.use(root); await p.evaluate((on) => localStorage.setItem('oudcoach.noteChange', String(on)), on); await p.reload(); await started(p); await p.waitForTimeout(400); };
  const openSong = async (id) => { await p.evaluate((id) => { for (const k of ['song', 'homeSong']) localStorage.setItem('oudcoach.' + k, JSON.stringify(id)); }, id); await p.goto(`${s.base}?song=${id}#/home`); await started(p); await p.waitForTimeout(500); };   // a fresh page: an entry of the history opens the song it was made with
  let asRead = null; const lineOf = (t) => { let l = 1; for (const n of asRead) if (n[1] <= t + 1e-6) l = n[6]; return l; };   // the lines of the song as read: his edits never move them
  const lesson = async (t, step = 'slow') => { const l = await lineOf(t); await p.evaluate(([l, step]) => { location.hash = '#/home'; setTimeout(() => { location.hash = `#/lesson/${l}/${step}`; }, 50); }, [l, step]); await p.waitForTimeout(450); return l; };
  const edit = async (t) => { await lesson(t); await p.evaluate(() => window.__coach.openNoteEdit()); await p.waitForTimeout(250); };
  const pick = (t) => p.click(`.nf-chip[data-t="${t}"]`), at = (S, t) => { const f = (L) => { const n = L.find((x) => near(x[1], t)); return n ? n[2] : null; }; return [f(S.lesson), f(S.listen)]; };
  // the lesson and Listen agree: each asked note sounds, same name, same line; what sounds more is a note the lesson leaves out
  const agree = (S) => { const L = new Map(S.listen.map((n) => [n[1], n])), bad = S.lesson.filter((n) => { const m = L.get(n[1]); return !m || m[2] !== n[2] || m[3] !== n[3] || m[6] !== n[6]; }); return bad.length ? bad.slice(0, 4) : null; };
  const lines = (S) => new Set(S.lesson.map((n) => n[6])).size;

  // ---- 1. the live build keeps a song, and he takes two notes out there
  await p.goto(s.base + '#/upload'); await started(p); await seedSong(p); await p.evaluate(() => localStorage.setItem('oudcoach.prog', JSON.stringify({ 'my-test/p1/9': { heard: 1, slow: 2, time: { score: 91, notes: 95, timing: 88, speed: 1, pass: true } }, 'my-test/p1/10': { heard: 1 } })));
  await load(LIVE, false); const build = await p.evaluate(async () => (await (await fetch('/version.json')).json()).build), song0 = await saved(), first = await state(); asRead = first.lesson;
  const plain = first.lesson.find((n) => n[1] > 12 && !n[8])[1]; await edit(PLANT.near); await p.click(`.ne-note[data-t="${PLANT.near}"]`); await p.click('#neDone'); await p.waitForTimeout(200); await edit(plain); await p.click(`.ne-note[data-t="${plain}"]`); await p.click('#neDone'); await p.waitForTimeout(200);
  const live = await state(), had = await kept(); check(at(live, PLANT.near)[0] === null && at(live, plain)[1] === null, `the live build (${build}) takes two notes out`);
  // ---- 2. this build, editor on: the same song
  await load(ROOT, true); let S = await state(); const w = (await kept());
  check(say(S) === say(live), 'opened with the editor on: every note, line, length and place as the live build showed it', { lesson: S.lesson.length, listen: S.listen.length }); check(say(w) === say(had) && await saved() === song0, 'its lists, his progress and the saved song unchanged');
  await edit(PLANT.near); check(await p.evaluate((t) => document.querySelector(`.nf-chip[data-t="${t}"]`).classList.contains('off'), PLANT.near), 'the editor shows the note he took out as left out'); await p.click('#neDone'); await p.waitForTimeout(150); check(say(await kept()) === say(had), 'opening and closing the editor writes nothing');
  // ---- 3. edits, and a reload in the middle of one
  await edit(PLANT.near); await pick(PLANT.near); await p.click('.nk-pill[data-key="la"]'); await p.click('#neDone'); await p.waitForTimeout(200);
  await edit(PLANT.octave); await pick(PLANT.octave); await p.click('#nfLow'); await p.waitForTimeout(60); await pick(PLANT.octave); await p.click('#nfTwo'); await p.waitForTimeout(40);   // the second note is there, its name not chosen yet
  await p.reload(); await started(p); await p.waitForTimeout(500); S = await state();
  check(!clean().length && await p.evaluate(() => { const x = document.querySelector('#noteEditSheet'); return x.hidden && !document.querySelector('#lesson').hidden; }), 'a reload in the middle of an edit: the lesson opens again'); check(say(at(S, PLANT.octave)) === '["si","si"]' && say(at(S, PLANT.near)) === '["la","la"]' && !agree(S), 'and every finished touch is kept', agree(S) || undefined);
  await edit(PLANT.extra); await pick(PLANT.extra); await p.click('#nfNone'); await p.click('#neDone'); await p.waitForTimeout(200); await edit(PLANT.unsureWrong); await pick(PLANT.unsureWrong); await p.click('.nk-pill[data-key="si"]'); await p.click('#neDone'); await p.waitForTimeout(250);
  const mine = await state(), my = await kept(); check(lines(mine) === lines(first) && !agree(mine), 'after five edits: the same number of lines, the lesson and Listen agree', agree(mine) || undefined); check((await p.evaluate(() => window.__coach.pass().notes.filter((n) => n.line === 9).length)) > 0 && my['oudcoach.prog'] === had['oudcoach.prog'], 'his progress stands');

  // ---- 4. shown = sounding, in every place that shows or plays the line
  const line = await lesson(PLANT.octave, 'listen'), shownLine = (await state()).listen.filter((n) => n[6] === line).map((n) => [n[1], n[3]]);
  const heard = async (act) => { await p.evaluate(() => { window.__heard = []; }); await act(); await p.waitForFunction(() => window.__heard.length, null, { timeout: 12000 }).catch(() => {}); return p.evaluate(() => window.__heard.at(-1) || []); };
  await p.evaluate(() => localStorage.setItem('oudcoach.useReal', 'false')); await p.reload(); await started(p); await p.waitForTimeout(500);
  const L = await heard(() => p.click('#actions button:has-text("Again"), #mainBtn:has-text("Listen")')); check(say(L) === say(shownLine), 'Listen: what is handed to the player is the line shown', { notes: L.length });
  const chips = await p.evaluate(() => [...document.querySelectorAll('#strip .chip .ar, #strip .chip bdi')].length); check(chips > 0, 'the lesson shows its notes', chips);
  await p.waitForTimeout(300); await edit(PLANT.octave); const E = await heard(() => p.click('.nf-play[data-src="oud"]')), off = await p.evaluate(async () => (await import('/js/library.js')).SONGS.find((x) => x.id === 'my-test').versions[0].tuning.offset);
  check(say(E.map(([t, m]) => [t, +(m - off).toFixed(3)])) === say(shownLine), 'the editor plays the same notes, at the recording’s pitch', { notes: E.length, pitch: off }); await p.click('#neDone'); await p.waitForTimeout(250);
  await p.evaluate(() => { location.hash = '#/song'; }); await p.waitForTimeout(900); await p.locator('#svCheck > summary').click(); await p.waitForTimeout(700);
  const C = await heard(() => p.click('#comparePanel [data-source="oud"]')), wantC = mine.listen.filter((n) => !n[8]).map((n) => [n[1], n[3]]); check(say(C) === say(wantC), 'the comparison plays the same notes', { notes: C.length }); await p.evaluate(() => document.querySelectorAll('audio').forEach((a) => a.pause()));
  const unsure = await p.locator('#cmpMoments .moment-act').count(); check(unsure === 2, 'one unsure note is still asked about there (Keep, Remove)', unsure); await p.locator('#cmpReview > summary').click(); await p.click('#cmpMoments .moment-act:has-text("Keep")'); await p.waitForTimeout(500); S = await state(); check(at(S, PLANT.unsureRight)[0] === 'la' && await saved() === song0, 'Keep there puts it into the lesson, and the saved song stays as read');
  await p.click('#svMoreBtn'); await p.waitForTimeout(300); await p.click('#svSheet'); await p.waitForFunction(() => window.__noteSheet && window.__noteSheet.pages.length, null, { timeout: 15000 }).catch(() => {});
  const sheet = await p.evaluate(async () => { const { groupsOf, linesOf } = await import('/js/library.js'), T = window.__noteSheet.pages.flatMap((g) => g.texts), bare = (x) => x.replace(/[♭♯½⁠‎‏⁦-⁩\s]/g, ''); const cells = {}; for (const t of T) if (t.role === 'name') (cells[t.line] ||= []).push(bare(t.text)); return { sheet: Object.values(cells).map((c) => c.join(' ')), app: linesOf(window.__coach.pass().notes).map((l) => groupsOf(l.filter((n) => !n.grace)).map((g) => bare(g.ar)).join(' ')) }; });
  check(sheet.sheet.length > 0 && say(sheet.sheet) === say(sheet.app), 'the note sheet writes the names of the lesson, line for line', { lines: sheet.sheet.length, first: say(sheet.sheet) === say(sheet.app) ? undefined : sheet.sheet.map((x, i) => [x, sheet.app[i]]).find(([a, z]) => a !== z) }); await p.evaluate(() => { document.querySelector('#nsPrev').hidden = true; });

  // ---- 5. "Move the song", there and back
  const before = await state(), listsBefore = await kept(); await p.evaluate(() => { location.hash = '#/home'; }); await p.waitForTimeout(200); await p.evaluate(() => { location.hash = '#/song'; }); await p.waitForTimeout(700);
  const go = async (nth) => { if (await p.evaluate(() => document.querySelector('#svMore').hidden)) await p.click('#svMoreBtn'); await p.waitForFunction(() => document.querySelector('#svMove button'), null, { timeout: 5000 }); await p.locator('#svMove button').nth(nth).click(); await p.waitForTimeout(900); };
  const up = await p.evaluate(() => false) || !(await (async () => { if (await p.evaluate(() => document.querySelector('#svMore').hidden)) await p.click('#svMoreBtn'); await p.waitForTimeout(500); return p.locator('#svMove button').last().isDisabled(); })());
  await go(up ? 1 : 0); S = await state(); const k = (await record(p)).song.versions[0].tuning.moved, wrong = S.lesson.filter((n, i) => !near(n[3], before.lesson[i][3] + k, 0.211) || n[1] !== before.lesson[i][1] || n[6] !== before.lesson[i][6]);
  check(k && S.lesson.length === before.lesson.length && !wrong.length && !agree(S), 'moved to another key: every note goes with it, the changed ones too', { moved: k, notes: S.lesson.length, wrong: wrong.slice(0, 3) });
  await p.reload(); await started(p); await p.waitForTimeout(400); check(say(await state()) === say(S), 'the same after a reload'); await p.evaluate(() => { location.hash = '#/song'; }); await p.waitForTimeout(700);
  await go(up ? 0 : 1); check(say(await state()) === say(before), 'moved back: every note as before the move'); const back = await kept(), diff = [...new Set([...Object.keys(back), ...Object.keys(listsBefore)])].filter((x) => back[x] !== listsBefore[x]); check(!diff.length, 'and his lists are what they were', diff.length ? diff : undefined); await p.evaluate(() => { document.querySelector('#svMore').hidden = true; });

  // ---- 6. a line of unsure notes only
  await p.evaluate(async () => { const { mySongs } = await import('/js/my-songs.js'), r = (await mySongs.all()).find((x) => x.id === 'my-test'), c = JSON.parse(JSON.stringify(r)); c.id = c.song.id = 'my-test-2'; delete c.base; const P = c.song.versions[0].passes[0], two = [...new Set(P.notes.map((n) => n[2]))][1]; for (const n of P.notes) if (n[2] === two) n[3] = 'g'; c.song.versions = c.song.versions.slice(0, 1); c.two = P.notes.filter((n) => n[2] === two).map((n) => n[0]); await mySongs.save(c); });
  await openSong('my-test-2'); const T = await p.evaluate(async () => (await (await import('/js/my-songs.js')).mySongs.one('my-test-2')).two), base2 = await state(), other = await saved('my-test-2'); asRead = base2.lesson; check(!agree(base2) && !base2.lesson.some((n) => T.some((t) => near(n[1], t))), 'a line of unsure notes: not asked, and the lines agree', { notes: T.length });
  await edit(T[0]); await pick(T[0]); await p.click('#nfAns'); await pick(T[1]); await p.click('.nk-pill >> nth=0'); await pick(T[2]); await p.click('#nfNone'); await p.click('#neDone'); await p.waitForTimeout(300); S = await state();
  const now = T.slice(0, 3).map((t) => at(S, t)); check(now[0][0] && now[0][0] === now[0][1] && now[1][0] && now[1][0] === now[1][1] && !now[2][0] && !now[2][1] && !agree(S) && lines(S) === lines(base2), 'one called right, one named, one out: the lesson and Listen agree, no line is added', { now, bad: agree(S) || undefined }); check(await saved('my-test-2') === other, 'that song too stays as read');

  // ---- 7. the way back: the live build again, and forward once more
  await openSong('my-test'); const last = await state(), lists = await kept(); clean();
  await load(LIVE, false); S = await state(); const gone = JSON.parse(lists['oudcoach.removed.my-test.upload.p1']).map((x) => x[0]), wantOld = first.lesson.filter((n) => !gone.some((t) => near(t, n[1]))).map((n) => [n[1], n[2], n[6]]);
  check(!clean().length && say(S.lesson.map((n) => [n[1], n[2], n[6]])) === say(wantOld), 'the live build again: the song as read, without the notes he took out', { out: gone.length }); check(await saved() === song0, 'the saved song is what it was at the start');
  await load(ROOT, false); check(say(await state()) === say(S), 'this build with the switch off shows exactly the same'); check(say(await kept()) === say(lists), 'and leaves his changes alone'); await load(ROOT, true); check(say(await state()) === say(last), 'switched on again: all his changes are there');
  check(!errs.length, 'no errors in the page', errs.length ? errs : undefined); await b.close(); s.close(); finish();
})().catch((e) => { console.log('FAIL the test stopped:', e.message.split('\n').slice(0, 5).join(' | ')); process.exit(1); });
