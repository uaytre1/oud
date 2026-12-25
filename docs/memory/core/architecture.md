---
authority: reference
status: live
---
# Architecture

Static site, no build step, no server. Plain ES modules loaded by `index.html`. Deployed by
`.github/workflows/pages.yml` on every push to `main` (live within about a minute).

## Files
| File | Role |
|---|---|
| `index.html` | All screens as `<section class="screen">`: home, song, lesson, tuner; sheets for settings, takes, first-day card. A Content-Security-Policy meta (no inline script, review T10) |
| `js/boot.js` | The start guard (classic script before the module): the error screen instead of a blank page, "Please update" on an old browser; `js/app.js` calls `__oudBooted()` at its end |
| `style.css` | Theme tokens (dark default, light via prefers-color-scheme), layout, phone and iPad rules |
| `style-tuner.css` | Tuner styles (tuner.css merged in, 2026-12-12); the other `style-*.css` files are one screen each |
| `js/app.js` | Screens, routing, lesson steps, practice engine, settings, takes sheet. Sections marked `// ----` |
| `js/tuner.js` | Tuner logic (string detection, cents, needle). Behind `TUNE_NEW` (off): `PLUCK`, which string is new after the pick; `WHOLE` (`OudMemory`), which string of an oud that lies low as a whole; `LEAD`, Guide goes on by itself. Page trial: localStorage `oudcoach.tune` = `PLUCK,WHOLE,LEAD` |
| `js/audio.js` | Two separate parts: `Listener` (mic → picks + pitch → notes) and the oud sound (synth, `playNote`, `renderOffline`) |
| `js/detector-worklet.js` | AudioWorklet: pick (onset) detection with a "click" measure, YIN pitch frames |
| `js/analyze.js` | Judging a take: alignment, tempo, pitch rules (`pitchMatch`), timing, tips |
| `js/library.js` | Song list, builds passes, Simple version, `groupsOf` (repeated picks ×n), main-notes filter |
| `js/notes.js` | Note keys → Arabic name, string, finger, pitch; the 6 strings; quarter-tone names |
| `js/songs/hob-eih.js` | One file per song: versions → passes → notes `[time, key, line, flag]` |
| `js/note-sheet.js` | Download note sheet: a PNG of a song's notes (see "Note sheet" below) |
| `js/takes.js` | Saved takes (IndexedDB) and Send to Claude (share sheet) |
| `js/errlog.js` | The last 30 problems on this phone (message, file:line, route, build, time) in localStorage: uncaught errors after boot and `note(e, where)` in catches that would hide a loss; sent with takes, shown in Settings ("N problems today · Copy") |
| `js/media.js` | Real recordings the owner loads on his phone (IndexedDB, never uploaded) |
| `js/my-songs.js` | My songs: upload a recording → song saved on the phone (IndexedDB), the `#/upload` screen |
| `js/upload-analyze.js` | The analysis for My songs (picks, maqam, pitch, Three Witnesses); `docs/memory/songs-and-audio/upload-in-app.md` |
| `js/upload-worker.js` | Runs the analysis in a Worker with progress |
| `js/resample.js` | The upload's band-limited resampling (its 44.1 / 22.05 / 32 / 16 kHz copies), for the page and the reader's worker |
| `js/path.js` | Your path: 8 stages of steps (read, tune, pace, lesson, manual); ticks itself from app data; Daily practice opens each stage's next step. Why: `docs/memory/teaching-and-ui/path.md` |
| `js/songs/maqamat.js` | The 8 maqamat as scale exercises (`exercise`, `home`: shown on home; `versionLabel` 'Maqam'); flats and half-flats have their own keys in `js/notes.js` (miQ, miB, faS, solB, laB, siB, siQ, siN, siLB, miHQ) |
| `js/pace.js` | Right hand · risha in 3 steps: Watch (computer plays it slowly, boxes light up), Step by step (no metronome, waits for each stroke, checks the string), With the click (timed). Steady strokes and مقسوم, إيقاع عربي, رومبا; Bayati-scale option. Each box shows the string (S6 = قرار on low فا, S3 = ري) |
| `js/risha-ladder.js`, `js/risha-ladder-view.js`, `style-ladder.css` | Count to eight (`#/eight`, switch `RISHA_LADDER.ON`): the shop teacher's right-hand exercise. Eight counts out with 1, 2, 3, 4 or 8 strokes on each, eight back with one; any maqam, the open strings, eight notes. Plays and shows only: no microphone, judges nothing |
| `js/songs/warmups.js` | Left-hand warm-ups (open strings, fingers, Bayati scale), an `exercise` played through the lesson steps |
| `tools/transcribe/transcribe.py` | Finds the notes in a recording (vote of detectors); see its README |
| `tools/follow/follow.py` | Follows a known song in any oud video; overlay videos with the notes |
| `js/by-ear.js` | The lesson's By ear step (find, blind x3, bridge), its spaced review (Today's row) and the Maqam echo game; draws in `#byEar`, styles in `style-byear.css` |
| `js/by-ear-core.js` | By ear's pure parts (higher / lower / right, review days 1-3-7-14, contour, bridge, echo phrases); unit tests in `tools/ci/unit/by-ear.test.mjs` |
| `js/awake.js` | Keeps the screen on in lessons and the tuner (Wake Lock + silent video on iPhone) |
| `awake.mp4` | 1.5 KB silent black video used by `js/awake.js` |
| `tools/run_test.js` | Drives a lesson in headless Chromium with a WAV as the mic |

## Screens and routes (hash routes, so iOS swipe-back works)
- `#/` home: songs with progress, Tune, My takes.
- `#/song`: version chips, part tabs, the lines as a path (✓, stars, "next").
- `#/lesson/<line|all>/<listen|slow|time|ear>`: one line, four steps (By ear: `js/by-ear.js`). One main button at the bottom.
  By ear is for a numbered line of a song: `all` and a join open line 1 / the join's first line, an exercise opens Slowly
  (no By ear tab there). Today's by-ear song steps open it too (`guideStepOf`); a maqam scale's by-ear step stays in Slowly.
- Clean view for recording (CAPTURE, 2026-12-14, `js/app.js` capture, `style-lesson.css` "CAPTURE"): `?tiktok=1#/lesson/all/listen`
  (or "Clean view for recording" in Listen's ⋯ menu) puts `html.capture` on the page: only the song title, the playing
  note with its string and finger, the neck and the chips; TikTok's safe zones empty (12% top, 18% bottom, 14% right, never
  less than the insets); the stage is laid out for 360 x 600 and zoomed (`--cap-zoom`) to fill the rest. `&play=1` plays at
  once (automated capture); a tap starts the song, a tap while it plays shows Exit for 3 s. Test: `tools/lab/ui-tests/capture-mode.cjs`.
- `#/tuner`.
- `#/daily`: daily practice (tune, right hand, left hand, your song), a tick per item per day and a streak.
- `#/pace`: right hand · risha trainer.
- `#/eight`: count to eight (Practice, the wide tile over the hand exercises).
- `#/path`: your path (stages and steps).
- `#/settings`: the whole app's settings: strings (5/6, store `courses`), string 5 tuning (`s5`), repeat until right,
  main notes only, metronome click. Tuner and risha trainer show a link to it instead of their own selects.
- Progress lives in localStorage `oudcoach.prog`, per song / part / line.
  By ear keeps its own: `oudcoach.byear.lines` (found, blind rounds, bridge per line), `oudcoach.byear.review`
  (the spaced review: stage, due day) and `oudcoach.byear.game` (the echo game's level per maqam).

## Listening, in one paragraph
The worklet posts pitch frames (YIN, 70–700 Hz) and onsets (treble jump). For each onset it also measures
the pick "click" (treble rise against the 12–90 ms before). `Listener` turns an onset plus the median pitch
30–170 ms later into a note, and drops an onset with no click when it repeats the pitch that is still
ringing (details and numbers: `docs/memory/songs-and-audio/detection.md`). Slowly waits for the expected note; In time
matches notes live to the sliding chips and judges the take at the end with `analyzeTake`.

## Data model
- A song lists versions; a version lists passes; a pass lists notes `[time_s, key, line, flag]`.
  flag `g` = extra/decoration, `r` = same note picked again. "Main notes only" drops both.
- A version with real timing can have `media: { file, duration, starts: { passId: seconds } }` naming the
  recording the owner loads; files are matched by name, then by length (±0.6 s).

## Note sheet (a picture of a song's notes)
`js/note-sheet.js`, loaded on the first tap of "Download note sheet" in the song's ⋯ sheet (Song options; built-in songs,
exercises and My songs alike). The tap closes Song options and opens the preview sheet `#nsPrev` (js/app.js, song
section, SHEET_SAVE): `buildNoteSheet` draws the pages and makes the PNG files there, the preview shows them, and its one
brass "Save or share" button calls `saveFiles` on the READY files inside its own tap, nothing awaited first (iPhone
Safari refuses a share after an await): the share sheet with every page in one call on a touch phone that can share
files (iPhone: Save Image), else a download per page. It draws the chosen version's pass (as practised: main notes, his
removed notes gone) on a canvas at 2x, 1200 px wide: a header (title, who, maqam in English and Arabic, version, part,
a recording's tuning, A when not 440, page n of m; a long title or info line shrinks, then wraps, each line placed
below the last one's measured ink), one right-to-left row per line of the song (`linesOf` + `groupsOf`, the names
from `NOTES`, signs drawn as `.nsign` does), the line's number in the RIGHT margin beside its first note. Under a name:
×n / ×n رش (only ×n held left to right) and قرار / جواب, placed below the names' measured descenders (6 px clear),
and a tremolo's touched notes (+ فا لا) on a smaller line of their own; an upload's ornament marks, with a legend of
only the marks on that page. The maqam's home note: Mi is مي♮ except for Sikah (مي½♭); an upload's `maqamRead.tonic`
names it by its key. A quiet footer; colours are the style.css tokens read at draw time, fonts the self-hosted ones.
Lines are never cut; a song taller than 2.6 x the width becomes the fewest pages of about equal height. Files are
`<song id>-<version>[-<pass>]-notes[-page-n].png`.
`window.__noteSheet` lists every page's rows and texts for `tools/lab/ui-tests/note-sheet.cjs`.

## The upload's result (guided, 2026-12-14)
When a reading ends, `js/my-songs.js` createUpload draws Screen A "Your song is ready" (`#upBody.up-a`): two big play
buttons side by side ("Hear it on the oud" / "Hear your recording"), "Move the song" (`moveTo`, always from the song as
read, saved in 'oudcoach-mysongs'), one brass "Practice line 1 ›" and a quiet "Something's off". The play buttons
(`playPair`) drive the one comparison player (`#comparePanel`, js/song-compare.js) that app.js `onPreview` places in a
hidden host beside them: a tap presses that player's source button (so one playing stops the other) and a
MutationObserver on the host mirrors its state (playing = pearl ring, "Getting it ready…"). "Something's off" opens
Screen B (`#upBody.up-b`, `job.step` 1..n): the maqam (and the second when unsure), the tuning and "Play the notes at"
(only when the tuning was read away from standard), the counts, the name; Back / Next, the last step's main button
"Practice line 1 ›" and "Make another". The name is kept in `job.typed` and saved by `job.applyName`. Screen A reveals
once per song (tokens, none under Reduce Motion); a step comes in from 10 px. Test: `tools/lab/ui-tests/upload-guided.cjs`.

## Takes (what the owner sends)
Send to Claude shares two files named oud-take-DATE-TIME: a `.json` report and an `.m4a` recording (the
Claude app may zip them with a prompt.txt). JSON fields: song, version, passTitle, partLabel, mode
(`wait` = Slowly, `along` = In time), speed, score {notes, tuning, timing, tempo, latency}, tips, items
(each expected note: status ok/wrong/missed, cents, dt seconds, heard), heard (every detected note with
time and pitch), waitMistakes (Slowly), device, problems (the phone's error log, `js/errlog.js`; the all-takes zip
has it as problems.txt). Read the JSON, run the m4a through the detector if needed
(`docs/memory/teaching-and-ui/testing.md`, "Replaying a take"), and answer in plain words.

My takes → "Send today's / all takes (one file)" shares one zip (`shareAllTakes` in `js/takes.js`, stored, no
compression): summary.txt plus each take's .json and recording, oldest first. Read summary.txt first.

Right-hand (risha) takes are named oud-risha-DATE-TIME and have `kind: "risha"`: partLabel (the rhythm), mode
(`step` = Step by step, `time` = With the click), bpm, click, scale, score (step: strokes, wrong; time: onTime %,
missed, strings %, notes %, meanMs, sdMs, latencyMs), tips, strokes (step: every stroke heard, with want / where /
heard / ok, and `ignored` for an echo of the last stroke; time: every expected stroke with t from the first beat,
heard, offMs after the mic delay, status on time / early / late / missed / wrong string / wrong note), heard (time).
