// NOTE_CHANGE (js/note-edit.js openNoteChange, off): a wrong note of an uploaded song is put right in two taps. In a phone-size
// browser, on a made-up upload with five known faults (tools/lab/ui-tests/upload-lib.cjs).
//   PWMOD=<.../pw/node_modules/playwright> node tools/lab/ui-tests/note-change.cjs
// Checked: off is build 927's sheet; two taps for each fault; what sounds is what is shown (the place in the recording, and the
// pitch of the app's oud measured from its own sound); the lesson, Listen and a reload keep the change; undo to as read; a
// line's last note; a full phone; the smallest and largest phones, landscape and a tablet.
const { serve, launch, started, seedSong, record, layout, check, finish, insets, PLANT } = require('./upload-lib.cjs');
const LINE = 10, near = (a, b, d) => a != null && b != null && Math.abs(a - b) <= d;

// the pitch (midi) of a stretch of sound: autocorrelation over one steady part
function pitchOf(x, sr) {
  let best = 0, tau = 0; const n = Math.min(4096, x.length >> 1), r = (k) => { let s = 0, a = 0, b = 0; for (let i = 0; i < n; i++) { s += x[i] * x[i + k]; a += x[i] ** 2; b += x[i + k] ** 2; } return s / Math.sqrt(a * b + 1e-12); };
  const R = []; for (let k = Math.floor(sr / 900); k <= Math.ceil(sr / 60); k++) { R[k] = r(k); if (R[k] > best) best = R[k]; }
  for (let k = Math.floor(sr / 900) + 1; k < Math.ceil(sr / 60); k++) if (R[k] > 0.92 * best && R[k] >= R[k - 1] && R[k] >= R[k + 1]) { tau = k; break; }
  if (!tau) return null; const d = R[tau - 1] - 2 * R[tau] + R[tau + 1], p = tau + (d ? (R[tau - 1] - R[tau + 1]) / (2 * d) : 0); return 69 + 12 * Math.log2(sr / p / 440);
}
(async () => {
  const s = await serve(), { b, p, errs, cdp } = await launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  // what sounds: every play() of a recording with its place and speed, and the app's own sound as samples
  await p.addInitScript(() => {
    window.__plays = []; window.__pcm = []; const play = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.__plays.push({ t: this.currentTime, rate: this.playbackRate }); return play.call(this); };
    const connect = AudioNode.prototype.connect, taps = new WeakMap();
    AudioNode.prototype.connect = function (to, ...rest) {
      if (to instanceof AudioDestinationNode && this.context instanceof AudioContext) { const c = this.context; if (!taps.has(c)) { const t = c.createScriptProcessor(1024, 1, 1); t.onaudioprocess = (e) => { if (window.__rec) window.__pcm.push(new Float32Array(e.inputBuffer.getChannelData(0))); }; taps.set(c, t); connect.call(t, c.destination); } if (this !== taps.get(c)) connect.call(this, taps.get(c)); }
      return connect.call(this, to, ...rest);
    };
  });
  await p.goto(s.base + '#/upload'); await started(p); await seedSong(p);
  const open = async (line = LINE) => { await p.evaluate((l) => { location.hash = '#/home'; setTimeout(() => { location.hash = `#/lesson/${l}/slow`; }, 50); }, line); await p.waitForTimeout(350); await p.evaluate(() => window.__coach.openNoteEdit()); };
  const kept = () => p.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter((k) => /^oudcoach\.(removed|changed)\./.test(k)).map((k) => [k.replace('oudcoach.', ''), JSON.parse(localStorage.getItem(k))])));
  const noteAt = (t) => p.evaluate((t) => { const at = (L) => { const n = L.find((x) => Math.abs(x.t - t) < 0.002); return n ? n.key : null; }; return { lesson: at(window.__coach.pass().notes), listen: at(window.__coach.soundNotes()) }; }, t);

  // ---- off (the way back on one phone; on for everyone since build 931)
  await p.evaluate(() => localStorage.setItem('oudcoach.noteChange', 'false')); await p.reload(); await started(p); await open();
  check(await p.evaluate(() => !document.querySelector('.nf-box') && !document.querySelector('#noteEditSheet').hidden), 'off: the sheet of build 927 opens');
  // ---- on, as every phone has it: nothing stored
  await p.evaluate(() => localStorage.removeItem('oudcoach.noteChange')); await p.reload(); await started(p);
  const before = JSON.stringify((await record(p)).song);
  await open(); await p.waitForFunction(() => document.querySelector('.nf-w svg'), null, { timeout: 8000 });
  const goTo = async (t) => {   // to the line that holds the note at t, by the editor's own arrows; returns its cell
    for (let k = 0; k < 40; k++) {
      const st = await p.evaluate(async (t) => { const { buildPass, SONGS } = await import('/js/library.js'), { forPractice } = await import('/js/quiet-repeats.js');
        const raw = SONGS.find((x) => x.id === 'my-test').versions[0].passes[0], shown = buildPass(forPractice(raw), true), starts = [...new Set(shown.notes.map((n) => n.line))].sort((a, b) => a - b).map((l) => shown.notes.find((n) => n.line === l).t), at = +document.querySelector('.nf-title').firstChild.textContent.replace(/\D/g, '');
        let want = 0; while (want + 1 < starts.length && t >= starts[want + 1] - 1e-6) want++; return { want: want + 1, at }; }, t);
      if (st.at === st.want) return `.nf-chip[data-t="${t}"]`;
      await p.click(st.at < st.want ? '.nf-go >> nth=1' : '.nf-go >> nth=0');
    }
    throw new Error('no line for ' + t);
  };
  const start = await p.evaluate(async () => (await import('/js/library.js')).SONGS.find((x) => x.id === 'my-test').versions[0].media.starts.p1), offset = -3;
  const midi = await p.evaluate(async () => { const { NOTES } = await import('/js/notes.js'); return Object.fromEntries(Object.entries(NOTES).map(([k, n]) => [k, n.midi])); });
  const sound = async (act) => {   // what sounds after this act: the recording's place, then the app's oud
    await p.evaluate(() => { window.__plays.length = 0; window.__pcm.length = 0; window.__rec = true; }); await act(); await p.waitForFunction(() => { let n = 0; for (const a of window.__pcm) for (let i = 0; i < a.length; i += 64) if (Math.abs(a[i]) > 2e-3) n++; return n > 260; }, null, { timeout: 9000 }).catch(() => {});   // about 0.35 s of sound
    return p.evaluate(async () => { window.__rec = false; const sr = (await import('/js/audio.js')).audioCtx().sampleRate; const L = window.__pcm.splice(0), x = []; for (const a of L) for (let i = 0; i < a.length; i++) x.push(a[i]); let top = 0; for (const v of x) top = Math.max(top, Math.abs(v)); let i = x.findIndex((v) => Math.abs(v) > 0.2 * top); return { plays: window.__plays.slice(), sr, x: top > 1e-4 ? x.slice(i + 3000, i + 3000 + 10000) : [] }; });
  };
  const chip = (i) => `.nf-chip >> nth=${i}`, pill = (k) => p.click(`.nk-pill[data-key="${k}"]`);

  // one tap on a note: the recording at that note, then the app's note at the recording's pitch
  let i = await goTo(PLANT.near); const heard = await sound(() => p.click(i));
  check(heard.plays.length === 1 && near(heard.plays[0].t, start + PLANT.near - 0.03, 0.03), 'a tap plays the recording at that note', { at: heard.plays[0] && +heard.plays[0].t.toFixed(3), wanted: +(start + PLANT.near).toFixed(3), rate: heard.plays[0] && +heard.plays[0].rate.toFixed(2) });
  const pitch = pitchOf(heard.x, heard.sr); check(near(pitch, midi.sol + offset, 0.4), 'then the app plays the note it shows, at the recording’s pitch', { measured: pitch && +pitch.toFixed(2), shown: midi.sol + offset });

  // the five faults, two taps each
  const after = await sound(() => pill('la')); check(after.plays.length === 0 && after.x.length > 0, 'after the choice the line plays again with the app’s notes');
  let n = await noteAt(PLANT.near); check(n.lesson === 'sol', 'the lesson itself changes when the editor is closed (it is still open)', n);
  i = await goTo(PLANT.octave); await p.click(i); await p.click('#nfLow');
  i = await goTo(PLANT.extra); await p.click(i); await p.click('#nfNone');
  i = await goTo(PLANT.unsureRight); check(await p.evaluate((i) => document.querySelector(i).classList.contains('unsure'), i), 'an unsure note stands in its place, marked'); await p.click(i); await p.click('#nfAns');
  i = await goTo(PLANT.unsureWrong); await p.click(i); await pill('si');
  const K = await kept(), C = K['changed.my-test.upload.p1'] || [], R = K['removed.my-test.upload.p1'] || [];
  const has = (t, to) => C.some((c) => near(c[0], t, 0.002) && c[2] === to);
  check(has(PLANT.near, 'la') && has(PLANT.octave, 'si') && has(PLANT.unsureRight, 'la') && has(PLANT.unsureWrong, 'si') && R.length === 1 && near(R[0][0], PLANT.extra, 0.002), 'two taps put each of the five faults right', { changed: C.length, removed: R.length });
  check(JSON.stringify((await record(p)).song) === before, 'the saved song is not touched');
  await p.click('#neDone'); await p.waitForTimeout(350);
  const look = async () => ({ near: await noteAt(PLANT.near), octave: await noteAt(PLANT.octave), extra: await noteAt(PLANT.extra), right: await noteAt(PLANT.unsureRight), wrong: await noteAt(PLANT.unsureWrong) });
  const want = JSON.stringify({ near: { lesson: 'la', listen: 'la' }, octave: { lesson: 'si', listen: 'si' }, extra: { lesson: null, listen: null }, right: { lesson: 'la', listen: 'la' }, wrong: { lesson: 'si', listen: 'si' } });
  let now = JSON.stringify(await look()); check(now === want, 'the lesson and Listen have the right notes', now === want ? undefined : now);
  await p.reload(); await started(p); now = JSON.stringify(await look()); check(now === want, 'the same after a reload', now === want ? undefined : now);
  check((await p.evaluate(() => { localStorage.setItem('oudcoach.noteChange', 'false'); return true; })) && (await p.reload(), await started(p), (await noteAt(PLANT.octave)).lesson === 'siBH' && (await noteAt(PLANT.extra)).lesson === null), 'without the switch the song opens; the note taken out stays out, as in build 927');
  await p.evaluate(() => localStorage.setItem('oudcoach.noteChange', 'true')); await p.reload(); await started(p);

  // undo, as read, two notes, any place, the last note
  await open(); i = await goTo(PLANT.near); await p.click(i); check(await p.evaluate(() => /صول/.test(document.querySelector('#nfBack').innerText)), 'the name as read stands beside the new one'); await p.click('#nfBack'); check(!(await kept())['changed.my-test.upload.p1'].some((c) => near(c[0], PLANT.near, 0.002)), '"Put back" brings the note as read');
  await p.click('#neUndo'); check((await kept())['changed.my-test.upload.p1'].some((c) => near(c[0], PLANT.near, 0.002) && c[2] === 'la'), 'Undo undoes that too');
  const cells = await p.locator('.nf-chip').count(); await p.click('#nfTwo'); check(await p.locator('.nf-chip').count() === cells + 1, 'two notes: a second one stands beside the first'); await pill('sol');
  const and = (await kept())['changed.my-test.upload.p1'].find((c) => near(c[0], PLANT.near, 0.002)); check(and[2] === 'la' && and[3] && and[3].length === 1 && and[3][0][1] === 'sol', 'the second note has its own name', and); await p.click('#nfNone'); check(await p.locator('.nf-chip').count() === cells, 'and can go again');
  // any place: string 5, the third half step from the nut; and an open string at the strings' names
  const spot = async (fx, string) => { const r = await p.locator('.nk-scroll').boundingBox(); await p.mouse.click(r.x + fx, r.y + 5 + (6 - string + 0.5) * ((r.height - 10) / 6)); };
  const W = (await p.locator('.nk-scroll').boundingBox()).width, x3 = 64 + ((W - 72) * (1 - 2 ** (-3 / 12))) / (1 - 2 ** (-5 / 12)); await spot(x3, 5); let c = (await kept())['changed.my-test.upload.p1'].find((q) => near(q[0], PLANT.near, 0.002)); check(near(midi[c[2]], 43 + 3, 0.3), 'a tap on any place of a string takes the sound there', { key: c[2], midi: midi[c[2]] });
  await spot(30, 4); c = (await kept())['changed.my-test.upload.p1'].find((q) => near(q[0], PLANT.near, 0.002)); check(near(midi[c[2]], 45, 0.1), 'a tap on a string’s name takes the open string', { key: c[2] });
  await goTo(8.5); const count = await p.locator('.nf-chip').count(); for (let k = 0; k < count; k++) { await p.click(chip(k)); if (!(await p.locator('#nfNone').isDisabled())) await p.click('#nfNone'); }
  const say = await p.locator('.nf-say').innerText(); check(/at least one note/.test(say) && await p.locator('.nf-chip:not(.off)').count() >= 1, 'a line keeps its last note, and says so', say);
  await p.click('.nf-go >> nth=1'); await p.click('#neAll'); check(/Really/.test(await p.locator('#neAll').innerText()), 'all back as read: asked twice'); await p.click('#neAll'); check(Object.keys(await kept()).length === 0, 'then nothing is left of the changes'); await p.click('#neUndo'); check(Object.keys(await kept()).length > 0, 'and Undo brings them back');
  await p.click('.nf-go >> nth=0'); await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (/^oudcoach\.(removed|changed)\./.test(k)) localStorage.removeItem(k); }); await p.click('#neDone');

  // a full phone: nothing changes, and it says so
  await open(); i = await goTo(PLANT.octave); await p.click(i); await p.evaluate(() => { window.__set = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; }); await p.click('#nfLow');
  check(/no room left/.test(await p.locator('.nf-say').innerText()) && Object.keys(await kept()).length === 0, 'a full phone: nothing is changed, one plain line says it'); await p.evaluate(() => { Storage.prototype.setItem = window.__set; });

  // the check of the unsure notes, one after the other
  await p.click('.nf-go >> nth=0'); await p.click('#nfAns'); check(/2 to check/.test(await p.locator('.nf-title').innerText()), 'the unsure notes: two to check'); await p.click('#nfAns'); check(/1 to check/.test(await p.locator('.nf-title').innerText()), 'Yes goes to the next one'); await p.click('#nfAns'); check(/No unsure notes left/.test(await p.locator('.nf-say').innerText()), 'after the last one it says so');
  await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (/^oudcoach\.(removed|changed)\./.test(k)) localStorage.removeItem(k); }); await p.click('#neDone');

  // every size
  for (const [w, h] of [[320, 568], [375, 553], [375, 667], [390, 844], [430, 932], [844, 390], [820, 1180]]) {
    await p.setViewportSize({ width: w, height: h }); await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: insets(w, h) }).catch(() => {});
    const bad = []; for (const line of [LINE, LINE + 1]) { await open(line); for (const st of ['line', 'one', 'two']) { if (st === 'one') await p.click(chip(1)); if (st === 'two' && !(await p.locator('#nfTwo').isDisabled())) await p.click('#nfTwo'); await p.waitForTimeout(120); const l = await layout(p, '#noteEditSheet'), over = await p.evaluate(() => { const r = document.querySelector('.nf-box'); return r.scrollHeight - r.clientHeight; }); if (l.bad.length || l.small.length || l.sideways > 0 || over > 0) bad.push({ line, st, bad: l.bad, small: l.small, over }); } await p.click('#neUndo').catch(() => {}); await p.click('#neDone'); }
    check(!bad.length, `${w} x ${h}: nothing cut, nothing to scroll, targets of 44 px`, bad.length ? bad : undefined);
  }
  check(!errs.length, 'no errors in the page', errs.length ? errs : undefined);
  await b.close(); s.close(); finish();
})().catch((e) => { console.log('FAIL the test stopped:', e.message.split('\n').slice(0, 4).join(' | ')); process.exit(1); });
