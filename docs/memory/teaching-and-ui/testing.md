---
authority: reference
status: live
---
# Testing

Every change is tested before it is shown to the owner. Say plainly what was and wasn't tested.

## How
- Serve the repo: `python3 -m http.server 8765`. Playwright and Chromium drive the page headless.
- Fake mic: launch Chromium with `--use-fake-ui-for-media-stream --use-fake-device-for-media-stream
  --use-file-for-fake-audio-capture=<wav>%noloop` and grant the microphone. The WAV must be 16-bit PCM
  with about 1 s of silence first and some silence after.
- `tools/run_test.js <wav> <line|all> <slow|time> <seconds>` opens a lesson step and prints what was heard,
  the result and the lane states. Env: SONG, VERSION, PASS, MAIN (on/off), SPEED (0.6–1, In time).
- `tools/render_versions.js <dir>` renders every version with the app's own oud sound (self-test input).
- `tools/tuner_test.js <wav>` and `tools/take_test.js <wav> <outdir>` test the tuner and saving/sending takes.
- In time needs the audio to start at the count-in: 0.3 s + 3 beats, beat = `songBeat` in `js/app.js`
  divided by the speed. Shift test WAVs with ffmpeg `adelay` to match.
- Timing tests are sensitive to CPU load: when several agents run Chromium at once, re-run before believing
  a timing failure.
- Look at the screens: screenshots at iPhone SE, iPhone 13 (light and dark) and iPad landscape.
- `tools/lab/shots.cjs <port> <wav> <outdir>` (env PWMOD = the playwright module): phone-size screenshots of every
  screen, including practising and the result with a fake mic. Since design D (2026-11-27) the app is dark only.
- `tools/lab/tuner_fix_test.cjs <port> <wav> <outdir>`: the tuner offers the right low tuning when string 6 is lower than
  the Settings say (his دو · فا oud), and after the tap strings 6 and 5 read. 4/4 PASS 2026-11-28.
- `tools/lab/write_test.cjs <port> <wav> <song> <version> <seconds> <outdir>`: Write what I play writes the song's notes
  in order, copies, saves and opens as a lesson. 7/7 PASS 2026-11-28 (حب إيه Main, 12 s: 30 of 33 notes).
- (Removed in .158 with the hidden "Test recording" mode, the owner's word: its test, test_recording_test.cjs, went with it.)
- `tools/lab/tap_everything_test.cjs <out.json> [route ...]` (env PWMOD; BROWSER=webkit needs Playwright's WebKit,
  not installed on the team Mac): every screen at 375x667, every visible button, link, switch and summary tapped once
  from a fresh state; lists ERROR (page or console error), NO CHANGE (no route, text, state, scroll, sound, speech,
  dialog, file chooser, download or microphone), CANNOT TAP. It finds the dead My takes button of .19. 2026-12-02 on
  .24: 196 taps, 0 errors, 21 listed and each explained (the tab or step already open, a select's picker, a default
  already chosen, controls behind the welcome sheet). STATES=1 (and UPLOAD=<audio>) taps the same way with a made song
  open, a lesson running, an upload done, and offline after install: 2026-12-02 on .24, 219 taps, 0 errors, 12
  listed, all the tab or step already open or a select's picker.
- Ports: other sessions leave servers on 8765, 8791, 8795, 8796, 8797 (IPv6, build .17); Chromium's "localhost" can
  reach them instead of yours. Check `curl localhost:<port>/version.json` before a test that takes a port.
- `tools/lab/ui-tests/count-eight.cjs [shots dir]` (env PWMOD, ENGINES, SIZES, PORT): count to eight, every route at 1, 2, 3, 4 and 8 strokes: what is lit, named and counted against the list, what fits, leaving and coming back, the switch off
- `tools/lab/ui-tests/byear-probe.cjs <outdir> [reveal]` (env PWMOD, BASE): the By ear step with the virtual player as the mic
  (find with a wrong note and the Hint steps, blind x3 with a peek, the bridge, Today's review card and a review, the maqam
  echo game, 320 x 568 with no page scroll, the 30 s reveal with `reveal`). 20/20 PASS 2026-12-12 (about 3 minutes). The
  virtual player's picks 1.1 s apart trip the knock gate; By ear counts such a pick as the asked note while he is playing
  (the lesson's REPEAT_KNOCK), so the probe plays its wrong notes after a 2.6 s pause.
- `tools/lab/ui-tests/byear-fixes-probe.cjs <outdir> [W H]` (env PWMOD, BASE): the By ear critique's fixes (2026-12-12 REPORT
  B1-B16): no By ear on the whole song / a join, the line played first in Find, the verdict naming the note, a reveal
  counted, a failed review's "Find it again", 1-note lines blind, the echo game in the song's key (Nahawand on صول,
  bayati-sol), the level line, Today's by-ear step opening the By ear step and ending with Finish / Continue lesson, a due
  review in Today's plan, a review of a missing version cleared. 24/24 at 390x844 and 320x568 2026-12-12 (about 2 minutes).
- `tools/lab/ui-tests/lessonui-stage.cjs` also checks (2026-12-12 critique L1-L4): no two In time chips overlap, every gap in
  Slowly >= 2 px (72 px note at 568 high), the countdown on Fix it when Fix it is the main button, "⋯ More" whole inside the
  result sheet.
- **The UI test suite on build .102 (2026-12-12, test-debt builder; serve with a Range server, env PWMOD, BASE for the
  lesson-lib tests; full notes in the private review folder, build-tests-2026-12-12.md):**
  PASS: `tools/ci/smoke.cjs`, `menus-nav.cjs <base> <out> after` 13/13, `home-flows.cjs` 25/25, `lesson-loop.cjs` 4/4,
  `lesson-bugs` 5/5, `lesson-dayone` 9/9, `lesson-result` 23/23, `lesson-takes` 9/9, `lesson-sheets-upload` (part 1) 3/3,
  `lessonui-stage` 120/120, `motion-system` 45/45, `design-system` 15/15, `design-signs`, `arabic-bidi`,
  `home-measure --check` 44/44, `songs-page` 55/55, `byear-fixes-probe` 24/24, `code-boot-error` 6/6, `code-keep-data` 6/6,
  `code-sw-safe` 10/10 (base HEAD), `upload-start` 4/4, `tremolo-ladder shots`, `sound-revoice`, `tuner-engine.mjs .` (synth
  18/18), `tuner-cold-shift.cjs` 6/6 (new: a cold #/tuner does not jump). Measure-only (no marks): `songs-measure`.
  FAIL, app findings (tests right): `lesson-short` 7 of 35 (at 320x568 the Slowly "where" line wraps on a repeated note,
  "pick it 2 times", and pushes "Next" 9 px under the Stop bar; In time's neck 5 px under the bar at 320x568; the Slowly
  stage 10 px taller than 390x844 on line 2; the page scrolls 1-10 px in each), `design-measure` 106/107 (320x568 "Make
  a song from a recording" row 85 px, its title wraps), `teaching-quarter.mjs` (the optional stage-2 drill `d-keep` has
  مي½♭ / سي½♭; the teaching builder asked the home builder to move it after `bay-s`).
  **Fixed on work7/fit (2026-12-12, fit builder):** `lesson-short` 96/96 at 375x667, 320x568, 390x844, 820x1180 (it now
  also checks that the page does not scroll: 14 FAIL on .103 with that check), `design-measure` 107/107,
  `teaching-quarter.mjs` PASS (d-keep after `bay-s`). Run lesson-short with `SIZES=`; in zsh `LINES` is the shell's own
  variable (the terminal height), so `LINES=1,2 node ...` runs only one line: leave it unset.
  One-off, not a gate any more: `code-listen-lookahead` (compares with 1e47512; the bank was re-voiced since).
  Not run (need private audio or files, or longer than 2 minutes): the upload tests with files, `code-ear-same`,
  `ear-clip-same`, `code-upload-freeze`, `design-song-upload`, `teaching-warm`, `teaching-noise`, `teaching-beat`,
  `tremolo-chips`, `tuner-calm`, `lesson-replay` and the replay `.mjs` tools, `lesson-drive`, `byear-probe` (3 min),
  the screenshot tools (`lessonui-shots`, `motion-shots`, `arabic-octave-demo`).
- `tools/lab/ui-tests/upload-safe.cjs <origin> <clip.wav> <tremolo clip> [names] [tries]` (2026-12-24, `js/safe.js`): breaks an
  upload on purpose in about 50 ways (closed, loaded again, frozen, offline, storage refused, worker killed, same file twice,
  an update tapped, ...), then My takes and Write what I play; `OFF=<switch>` brings a fault back, `ENGINE=webkit` works too.
- `tools/lab/tone_test.cjs <port> <wav> <expected,...> <seconds> <outdir>`: Clean tone check verdicts per note. 8/8
  2026-11-28 on his plucks (clean x4, muted). Buzz not proven (needs a real buzzing take).
- `tools/lab/say_test.cjs <port> <wav> <seconds> <outdir>`: Say notes says the names in order and the line still
  finishes (speech stubbed). 4/4 2026-11-28.
- **Mirror review page** (owner, 2026-11-28: "a better way for you guys to know what's going wrong ... compare over the
  actual recording"): `python tools/lab/spot_review.py <song> <version> <pass> <private folder>` (Codex's draft, finished
  by Claude; renders the version with the app's own sound via `tools/lab/spot_render.cjs`, run with the Playwright Node
  first in PATH). Writes a standalone HTML (recording + render embedded, so private: the review folder in Support/State)
  and a JSON: every attack of the player and of the app matched one-to-one (55 ms), "player only" picks with their pitch,
  "app only" picks, and tremolo notes the player picks 3+ times but the app once. In the page: timeline, A/B around any
  spot (60% speed option), "Mark this spot" with Copy as text for the team. Control 2026-11-28: حب إيه Main (owner:
  perfect) 26 of 38 player attacks matched, 12 player-only, 7 app-only, so the lists include detector noise: they show
  where to listen, the ear decides. أحب الليل Solo: 98/111, 13 / 12, tremolo 23; حب من تحب Player 1: 55/80, 25 / 20, 2.
- `tools/lab/real_test.cjs <port> <outdir>`: the built-in Real player (media/*.m4a) plays in Listen with notes on top,
  for each version that has one. Serve with a server that supports HTTP Range (python's http.server does not, so
  seeking fails and the test reads the wrong place; GitHub Pages does). 9/9 PASS 2026-11-28.
- `tools/lab/feature_test.cjs <port> <right.wav> <wrong.wav> <outdir>`: the design D features (Check my take, Replay,
  loop switch, maqam card) in a real page, PASS/FAIL per check plus screenshots.
- **Read the errors, not only "95/95"**: with mistakes, "Again in 4…" starts a second session by itself and the fake
  mic restarts; a test window longer than the song then reads that second session ("stopped at note 6", 2026-11-27).
  Keep the Simple window at 80 s.
- **Keep the machine quiet during a round**: a download during a test sent the load to 9.5 and one حب من تحب run to
  18/63 (2026-11-27); the rerun on a quiet machine was 63/63 three times.

## Replaying a take
Convert the owner's m4a to mono 44.1 kHz WAV with 1 s of silence in front, then play it into
`#/lesson/all/slow` and read `window.__coach.listener.log` (onsets, frames, skipped) and `window.__coach.notes`.
Compare with an offline analysis of the same audio (librosa pyin + onsets) to label real picks.

A free recording (not a lesson) can be fed straight to a fresh `Listener` from `js/audio.js` in a page (fake mic
= the WAV): collect `onNote` (t, midi, rise), `onFrame` and `log.skipped`. Spoken notes in the owner's memos:
faster-whisper (`small`, language en and ar) on 16 kHz mono; pass the samples as an array (the installed PyAV
rejects file paths).

## Test audio
Kept out of the repo (third-party or the owner's own playing). Claude's copies are in its session scratchpad;
regenerate synthetic inputs with `tools/render_versions.js` when they are missing.
Checking note data of tunes and drills: the app's own render beats on low courses and can add false wrong notes
(`docs/memory/songs-and-audio/detection.md`). Use a plain one-string pluck render where re-picking the same note stops the old
vibration first (`tools/plain/notes.mjs` piped into `tools/plain/render.py`).
`tools/run_test.js` now prints each heard note's click rise (`/r…`).

## Known results (dated; newest first)
| Date | Input | Result |
|---|---|---|
| 2026-11-22 | Simple versions of all 3 songs, Slowly, app's own sound | 18/18, 34/34, 43/43, no mistakes |
| 2026-11-22 | Hob Eih Player 4 render, In time 100% | notes 96%, on time 100%, ★★★ |
| 2026-11-22 | Hob Eih Player 4 line 1 at 60% | notes 100%, on time 86%, ★ |
| 2026-11-22 | Same take 0.3 s late | "Steady, but behind the beat", no stars |
| 2026-11-22 | مي played as natural Mi or Mi♭ in Slowly | rejected (stops at مي) |
| 2026-11-22 | Owner's iPhone take replayed (pick-click gate) | 77 → about 43 notes, false repeats gone |
| 2026-11-22 | New tuner, Re string −25 cents (sine) | String 3, −25¢, held 4 s after the sound stops |
| 2026-11-22 | New tuner, 6 strings clean / detuned / plucked / noisy / weak fundamental | right string every time, error ≤ 3.7¢, settles in 60–200 ms |
| 2026-11-22 | Stop halfway in In time | nothing saved, "Stopped" |
| 2026-11-21 | Real performances into their own versions (free play) | Player 1 100%, 2 94%, 3 90%, 4 93%, Lesson 82% |
| 2026-11-21 | Real-recording sync, sampled moments | 41/43, 63/63, 108/108, 74/78 |
Not tested by an agent: the owner's real iPhone mic in his room (he tests and sends takes).

## Fake-mic limits found 2026-12-11 (Claude)
- The app's own renders (`tools/render_versions.js`, computer oud or PLUCKS=on) are NOT heard as picks by the lesson
  listener (their attacks are smoothed by the joins, ring and limiter): 0 notes taken, on every build. Use his real
  recorded takes, his bank plucks placed in time (`media/plucks`), or synthetic plucks with a sharp attack.
- Synthetic plucks that ring 2.4 s at full level with 1.2 s between them make the next pick read as a slide (legato);
  his real bank plucks are heard at 0.8 and 1.2 s apart (Ajam 16/16). Use 2 s gaps for synthetic whole-song checks.
- In time absorbs up to 150 ms of steady lateness as phone delay (`score.latency`): a take 0.25 s late on every note
  still scores 100% on time. Test timing with uneven offsets, not a constant one.
- Loop is stored per song (`oudcoach.loop.<song id>`, on by default), not `oudcoach.loop`.
- Page tests that drive the judge directly (`practice.waitNote`, `practice.alongNote`, `practice.played` + `stop()`) are
  exact and fast; examples in the session tests of builds 2026-12-11.21-.35 (logs/latest.md).

## Listen on one line of a recording (LINE_EDGE, on since build 959)
- The app's own `real.playNotes` on a made clock, 60 and 30 frames a second, 4 speeds, every line and pair of lines of 50 real uploads and of
  the four older songs with a recording: the next line's first note began in 21,504 of 21,504 and 1,768 of 1,768 line ends, with LINE_EDGE in 0.
  The line keeps its last note at least 0.12 s, or, when the next line comes sooner than 0.15 s after it, all its time but the last 30 ms.
- Today's six songs play in the app's own sound: 331 lines, 0 with a foreign note, before and after. Unit test: `tools/ci/unit/line-edge.test.mjs`.
- On an iPhone a page cannot set the volume of a recording: it ends there without the fade. Not tried on one.
