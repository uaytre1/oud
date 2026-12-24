---
authority: reference
status: live
---
# Make a song from a recording, in the app (My songs, built 2026-11-29.5)

Owner: "user uploads a file of oud playing, then it analyzes it and gets the plucks exactly good timing, and creates a
computer generated out of the plucks library and it saves it in users songs"; "it should also detect what maqam it is";
"doesn't matter if there is a loading screen or takes a couple of mins"; "it needs to be accurate though and consistent".

## 2026-12-13 ornaments in lessons (phase 4, ornaments-ui builder; report: Support/State/review/2026-12-13-round/build-ornaments-ui.md)
`js/library.js` buildPass carries the fifth field as `note.orn` (ORN_CARRY). Lessons show it (ORN_MARK, `js/app.js`): a
sign in the chip's name line (grace = slashed note head, mordent = zigzag, trill = tr) and on the big card a pill with the
other note's name; VoiceOver says "with a grace note سي". Listen plays it (ORN_PLAY, `js/plucks.js` ornamentNotes in
playPlucks only; same-stroke notes use plan's soft entry at QUICK_GAIN: a true slur needs a new voice path, the owner's
ear). Slowly takes the main note with or without its ornament (ORN_SLOWLY), In time judges main notes only (ORN_ALONG live,
`js/analyze.js` ORN_JUDGE after the take). Test: `tools/lab/ui-tests/orn-lesson.cjs` and `tools/ci/unit/orn.test.mjs`.
Not done: song-compare's renders and "Check my take" do not know ornaments; "all notes" practice drops the field of an
unsure ('g') main note (`practisePass` keeps 3 fields).

## 2026-12-12 ornaments builder (phase 3 of the ornaments lab; per rule, kept or not, with numbers: Support/State/review/build-ornaments-2026-12-12.md)
Owner: the upload "is mostly decorations, and it can be learned from what is decoration and what is not". Before, every
doubtful note got 'g' (listen-only) and the researcher's made ornament exam showed 'g' almost never meant ornament.
- **Ornaments on their main notes (ornPass, `js/upload-analyze.js`, run last after lastPass)**: a main note may carry its
  ornament as its FIFTH field, `[t, key, line, flag, {kind, midi, len, way}]` (kind grace / mordent / trill; midi = the other
  pitch in the app's keys; way same / own / each / pair / rash); the ornament's notes are not written; 'g' means unsure only;
  `r.ornAt` lists them for the log. The Ear's ADD suggestions and re-strike adds inside an ornament are dropped. Five rules,
  each kept alone (commits "Upload ornaments 1/5" .. "5/5"): TRILL (written alternation), GRACE (an isolated 45-130 ms note
  a step before a note held 2.5x; own stroke if the main has a pick, hfRise >= 6 dB), SOUND (inside one stroke: neighbour
  then note = grace; note, neighbour, note = mordent; a note named after its grace is renamed), MORDENT (x y x written in
  300 ms), TRILL_SOUND (alternation heard across re-strikes: pair trills, rash). Measures ported from the lab and checked
  against it on video 5: hfRise (sig.py, within 0.1 dB), salience (two_note.py, 0.01 dB).
- Made ornament exam (dev; Support/State/research/ornament-videos-2026-12-12/lab; scorer score_orn2 there): written as main
  grace_same 48 -> 20%, grace_own 64 -> 4%, mordent_same 12 -> 4% (return 64 -> 28%), mordent_own 60 -> 8% (return 92 ->
  32%), trill_pair 15.8 -> 2.1% (main-again 64 -> 14%), trill_each 89.9 -> 6.7%; main notes with ornaments 95.3 -> 96.6
  (both copies), without 97.9 =, false ornaments on plain mains 0. Dev exam: right / added / missed note for note the same
  in every part. Video 5: grace demo ornaments 0 -> 3 of 4, trill notes written as main 20 -> 17.
- `js/my-songs.js`: makeSong keeps the fifth field (and counts `ornaments` on the pass); Move the song moves orn.midi with
  its note (unit test). Nothing shows or plays an ornament yet: lessons and playback are the next builder's (phase 4).
- Not reached (REPORT.md section 5 marks): main notes with ornaments 97.9 (96.6), named as their own ornament 0 (8),
  grace_same and the mordent returns written as main under 10% (20 / 28-32%), trill_pair main-again (14%), video 5's
  trills (17 > 4: its passage do is read as fa / doS, a naming error before any ornament rule), its G3 main (same error).

## 2026-12-24 An upload is never lost, never doubled, never silent (`js/safe.js`, order 245)
Every way of breaking an upload was tried in the real page (`tools/lab/ui-tests/upload-safe.cjs`; Chromium and WebKit on a
Mac, no real iPhone). Each fault found has one switch in `SAFE`; off = as before; on one device
`oudcoach.safe.<NAME>` = `false`. The reading itself is untouched.
| Switch | Before | Now |
|---|---|---|
| SAVE_AGAIN | storage refused the finished song: the browser's words, all gone (or 99 % for ever) | said, kept in memory, **Save again** |
| UNSAVED_KEPT | a finished song still waiting for **Save again** was replaced without a word when another file was chosen | saved first when there is room; still refused: he is asked, and Cancel keeps it |
| ONE_READING | a second file from a song page dropped the running reading, or was dropped itself, unsaid | refused in words, the first goes on |
| UPDATE_WAITS | "Tap to update" ended the reading | said, waits |
| UNSAVED_WAITS | "Tap to update" threw away a finished song still waiting for **Save again** | said, waits |
| UNSAVED_SAID | app closed or loaded again with such a song: gone, nothing said | said at the next start; another tab that still holds it is left alone |
| WORKER_LIFE, EAR_LIFE | a worker that ended left the bar standing for ever | a Web Lock it holds tells the page; reader: said, **Try again**; second listening: goes on on the page, same notes |
| PLAIN_WORDS | "Uncaught RangeError ...", "The analysis stopped." | plain words, **Try again** |
| RESTART_SAID | app closed and opened again: nothing said (session storage is empty then) | said once; another tab that still reads is left alone (lock) |
| KEPT_TRUE | "notes were kept" always | only when they are, and of this build |
| NO_ORPHAN | stopped between recording and song: the recording filled the phone, unseen | that one recording is taken away |
| SAME_FILE | same sound twice: read again, two equal songs | the song it made is shown (sound, build and options equal) |
| STORAGE_FIRST | no storage at all was found out after the reading | before it |
| UNHEARD_SAID | second listening not loaded (offline on a first visit): other notes, unsaid | saved and said |
| LATE_SONGS | storage slower than 2 s at the start: his songs missing till the next start | they come when it answers |
| TAKES_UNREAD | My takes unreadable: "No takes yet" | said |
| WRITE_ONCE, WRITE_TRUE, WRITE_DRAFT | Write what I play: Save twice = two; "Saved" though refused; a reload lost unsaved notes | one; the truth; notes are there again |

## What he decided stays with the stroke (READ_KEEPS, MOVE_KEEPS, 2026-12-24, both on since build 955)
Keep, Remove, a note taken out and a new name are lists beside the song (`js/note-edit.js`), by time and written name. "Read the notes
again" writes the strokes some ms later or earlier, so those lists named nothing any more: they were on the phone and did not count.
Measured on 36 pairs of real readings of the same recording, as read and moved 2 half steps up and down (100 cases): of 1,907 choices
whose stroke is in the new reading 698 were lost, with READ_KEEPS 3 (two strokes had become one), and none went to another note.
- **READ_KEEPS** (`carryRead`): each choice goes to the same stroke of the sound, within 60 ms and 0.3 half step of the pitch heard; a new
  name also to the only stroke of that moment. One without a stroke waits in `oudcoach.changed.<song>.upload.p1.read` for the next
  reading. Keep / Remove answers from before build 931, written into the song itself, go along. A phone with no room: the new reading is
  not saved, the song and the choices stay, "Save again" is offered.
- **MOVE_KEEPS** (`saveMoved`): a move on the song page kept everything already (NOTE_CHANGE); a move on the upload's own screen started from
  an old copy of the song. 40 chains of seven moves with choices between them: 97 of 990 lost, now 0.
- On one phone: localStorage `oudcoach.readKeeps`, `oudcoach.moveKeeps`. The unit test is `tools/ci/unit/read-keeps.test.mjs`. Not on an iPhone.

**Where the minutes go, and SAME_FAST (`js/same-fast.js`, `js/same-wasm.js`).** Over 50 uploads of build 937 (four at a time on a
Mac): the reader 70 %, the second listening 20 %, its tremolos 10 %, opening, resampling and saving together 0.2 %. Inside the reader
the CREPE voter, the FFT and the least squares were two thirds, in the second listening the FFT half. SAME_FAST does the same
operations in the same order, so every bit of every result is the same (`tools/ci/unit/same-fast.test.mjs`, and
`tools/lab/exam/same_reading.mjs SAME_FAST <recordings>` for whole readings), One at a time in Chromium
on a Mac, with every switch of this day on: a 22 s recording 26 -> 14 s, 50 s 36 -> 22 s, 115 s 186 -> 98 s (the clock is read every 2 s);
peak memory 325 -> 321, 361 -> 351, 489 -> 470 MiB. The largest single cost was CREPE while naming the notes (69 of 186 s on the longest).
The 18 test recordings with known notes give byte for byte the song, notes, levels and reading of build 937. The WebAssembly part runs only in the workers (the page's security rule allows none on the page, and stays as it is); without it
(iOS before 16.4, Lockdown Mode) the JavaScript part gives the same bits, less quickly. No iPhone was measured.

## 2026-12-12 second upload builder (the owner's upload orders, items 1-6; per item, kept or not, with numbers: Support/State/review/upload-orders-build-2026-12-12.md)
- **Keys up to the high فا (HIGH_F5, item 6, PARTLY: `js/notes.js`, `HIGH_F5_KEYS` in js/upload-analyze.js)**: one key for
  every quarter tone from لا½♯ (69.5) to فا (77), string 1 finger 4, named as nameOf names the pitch (unit test). Write what
  I play and Move the song name them now; the reading never writes them (not in PREF; SOFT_NAME's key search stops at 69)
  and The Ear's octave searches stop at 69 as before (EAR_TOP). (First built with the keys in PREF: the dev card was the
  same, but a soft name took the new doH on the made tremolo-prep drill, added 0 -> 1 as saved, twice in a row; fixed.) NOT kept: the reading's vote with candidates up to 77
  (scaleKeys for the names; the fit stayed at 69): 17 dev recordings got octave- or twelfth-UP names (Hijaz on do: every
  doS -> doSH), made 96.7 -> 96.6, noisy hiss 163 -> 161, echo 150 -> 149. With the keys only, the dev exam is note for note
  identical on 67 of 67 recordings and the tremolo exam 21 / 25. So the upload still writes nothing above لا: no dev truth
  note is up there to tell a better form (ledger: HIGH_F5 form 2, pyin and CREPE both reading the high pitch).
- **The Ear renders only the part it rates (EAR_CLIP, item 3, `js/ear.js` cutRender, `js/plucks.js` renderPlucks `win`)**:
  measured on Player 1 (40 s): The Ear made 137 renders, 2201 s of sound (16 s each: every note from the song's start, plus
  a 4 s tail) for 2-3 s rated each; renders were 73 of its 113 s. Now the plan still holds every note (each keeps its
  take, stroke and stops) but only the voices still sounding in the rated part are made (a voice that ended 3.15 s before
  it, the ring stage's 2.4 s comb response and the V3 room included, adds nothing), from the last 128-frame block before
  the first of them, and the render ends at the part's end; the first attack is read from a 0.45 s render of the start.
  Checked by `tools/lab/ui-tests/ear-clip-same.cjs` (old ear.js against new, same reading): every earPass window equal to
  3.6e-7 (-129 dB under its peak), and the reading after The Ear byte for byte identical on Player 1 (37124 bytes; 90.3
  -> 53.7 s on a busy Mac) and the made shalabiya v1 (25089 bytes; 19.8 -> 13.4 s). The bench (render calls timed):
  renders 137 -> 230 (93 are the 0.45 s starts), sound rendered 2201 -> 1299 s, render time 73 -> 42 s. The tremolo step
  gains little (its renders already started 6 s before the span; its whole-clip guard renders the whole song).
- **What was assumed, and Move the song (UP_ASSUMED / UP_MOVE, item 5, `js/my-songs.js` result screen)**: under the tiles
  one line says what the app assumed: "Assumed: Nahawand on صول, on an oud tuned 2 half steps lower than standard, so
  the notes are written 2 half steps up, in the usual key." (or "on an oud in standard tuning"). Below it a stepper,
  − Move the song +, 3 half steps down to 3 up. The whole half steps of a tuning cannot be heard (fix 2 below), so a move
  changes that choice: every note and tremolo span k half steps up to the key of its new pitch (PREF order; a quarter
  tone keeps its place, x.3 or x.5 as the keys have it, within 0.21), the maqam's home note with them (`maqamRead`, kept
  on the song), the tuning read k lower (offset - k, shift + k, `moved: k`), so Video's pitch still plays the recording's
  own pitch. Always made from the song as read; saved at once (the name he typed first); a move a note cannot make is
  skipped (a Bayati مي½♭ + 1 has no key, so + goes straight to 2 up). Tested in Chromium at 390 and 320 wide
  (scratchpad move-test.cjs, a motashabiha clip tuned 2 down: read Nahawand on صول -1.98; + to لا♭ -2.98, لا -3.98; -
  down to مي -3: offset +1.02, every saved note moved by k, the song list holds the moved song, no page error, no sideways
  overflow); unit test tools/ci/unit/my-songs.test.mjs. Not on his phone. Known: a tonic on the key mi is labelled
  "Mi" -> مي½♭ by maqamLabel (TONIC in my-songs.js, older than this change).
- **The per-bin floor on noisy recordings (CD_FLOOR, item 2, `js/upload-analyze.js` envelopes)**: on a NOISY recording the
  complex-domain detector reads each bin above its own floor (2 x the 25th percentile of |X[k]| over every 4th frame,
  phase kept). Noisy = median over 1-5 kHz bins of p25 / p95 over -15 dB AND the 2-8 kHz floor flat as hiss (geometric /
  arithmetic mean over 0.95); the result says it in `noise` ({m1, flat, floor}). Measured on every dev recording: made,
  real and takes all stay off (1-5 kHz at most -13.4 dB, on his take 125304, flatness 0.76 there; made hard copies up to
  -19.3 with flatness 1.00), the hiss copies are on (-11.6 / -12.1, 1.00), the quiet-set hiss-white and pink on, brown
  off. Dev exam: made 96.7 / real 92.1 / takes 76.4 unchanged, 65 of 67 recordings note for note identical (the other
  two are the hiss copies); noisy part: real hiss 146 -> 163 of 203, made hiss 108 = 108 of 111, echo / Opus / limiter
  unchanged (off); tremolo exam 21 / 25 of 34 =. Always on (tried first): real echo 150 -> 155, limiter 181 -> 183, but
  Opus 179 -> 177 and the made limiter copy added 0 -> 1, so it is on only for hiss.
- **Every resampling step down is the app's own windowed sinc (UP_RESAMPLE, item 1, `js/my-songs.js` resample)**:
  Chromium's OfflineAudioContext resamples a buffer with no low-pass (measured: a 12 kHz tone comes out of 44.1 -> 16 kHz
  at rms 0.279 of 0.354, folded to 4 kHz; resampleJS 0.00003). On the hiss copy of Player 1 (203 notes), the page's old
  path read 132 right, resampleJS 145 (ffmpeg, as the exam reads: 146); with CD_FLOOR 153 -> 163 (ffmpeg 163); the clean
  recording 187 both ways. resampleJS is now polyphase (taps once per phase; the same output to 1.5e-8): 300 s at three
  rates in 4.6 s on the Mac (the direct form took about 10x longer). The exam reads through ffmpeg, so its card is unchanged.
  Not timed on his phone.

## 2026-12-12 upload-accuracy builder (the owner's list of seven; per item, kept or not, with numbers: Support/State/review/upload-accuracy-2026-12-12.md)
- **The tuning on the result (UP_PITCH, item 7, `js/my-songs.js` result screen, `js/app.js` onPreview)**: the saved song keeps
  `versions[0].tuning = { offset, shift }`; the result says "The oud in this recording is 2.1 half steps lower than standard.
  The notes are written in the usual key (moved up 2 half steps)." (or "in standard tuning" under 0.15), and, when moved, a
  Standard pitch / Video's pitch switch plays the generated oud at the written pitch or at midi + offset (notes and tremolo
  spans alike). Tested in Chromium (motashabiha, offset -2.06: first note 195.7 Hz -> 172.9 Hz, -2.14 half steps, and back;
  Conan, +0.07: the line, no switch); not on his phone.
- **P2_PITCHED (item 3, rule P2)**: a pickup P2 would drop as the pick's touch is kept when pyin names its own pitch and
  that pitch differs from the next note. Dev exam unchanged (fires on none of the 13 dev touches); targets unchanged.
- **LOOP_TAIL (item 6, lastPass)**: the last written note, inside the recording's last 0.35 s, after a gap of 0.55 s or
  more, with the same key as the first note, is a looping video starting again: dropped (`loopTail` in the result). Dev
  exam unchanged (fires on no dev recording); on a made loop (motashabiha 0-6.2 s + 0.7 s quiet + its first 0.1 s) the
  repeated sol at 6.885 s is dropped, and kept by the build before.
- **HIGH_KEYS (item 2, two of its three parts)**: KEY_GATE reads a high note's (midi 60+) own rise from partials 2-5 with a
  13 dB bar (9 for the rest); a high maqam note finds its key within 0.38 (0.3). Dev exam and as saved unchanged (the
  keyOf tolerance fires on no dev recording). Left out: partials 2-5 weighing twice in the naming template (analyzer real
  92.1 -> 92.6, but as saved made 96.9 -> 96.8, real 96.6 -> 96.1). The 3oodmusic Motashabiha target (reH at 0:08) was not
  found on this machine, so it is unchecked.
- **OCT_CONTOUR (item 4, lastPass)**: a note that leaps 6.5 half steps or more from BOTH neighbours (each within 0.5 s,
  neither within 60 ms: not a twin), whose neighbours lie within 5 of each other, takes its octave / fifth / twelfth that
  fits them, when that key is written in the recording and its own sieve or pyin names it (`contourAt` in the result).
  Dev exam: made 96.5 -> 96.7% (strict 96.4 -> 96.6, octave 0.6 -> 0.5, added 2 = 2), real 92.1 =, takes 76.4 =; as
  saved made 96.9 -> 97.0, added 4 = 4, real 96.6 = (sure only 93.6 -> 94.1), takes 70.9 =; tremolo exam 21 / 25 =.
  Form 1 (no twin test) moved a low twin under re to re (shalabiya 54.219: written twice as saved, added 4 -> 5).
- **SOFT_GAP (item 1)**: a pick only ONE detector finds, in a gap of 0.35 s+ between the 2-of-3 picks (0.10 s from both),
  with a treble click of 4.5 dB+, pyin confidence 0.35+ and a pitch within 0.35 of a maqam note, is added LAST as a
  listen-only note named by that pitch, except where The Ear Pass has a candidate of its own (`softGapAt`). Dev exam and
  as saved unchanged (it fires on 4 take notes, no truth there: 124041 3.647 re, 124602 12.923 la, 125304 29.390 miN,
  192821 36.439 sol, each the key of the note before, 0.15-0.41 s after it). Form 1 (among the picks) cost takes 76.4 ->
  74.5; form 2 (beside an Ear candidate) made The Ear take two FC3 adds on Conan (19.957, 7 ms from it, and 22.755).
- **The as-saved card is not repeatable to one note** (The Ear): the same analyzer notes gave take 091617's 0.143 do
  kept once and dropped three times (takes missed 7.3 / 9.1%), the half-steps drill 22.419 / 25.118 sol main or not, and
  real "sure notes only" 93.1 once and 93.6 on a re-run. Compare a change with a re-run base, never one stored run.

## 2026-12-11 upload worker (after the upload critique of 2026-12-11, kept privately in Support/State/review)
- **Time left (UP_ETA2, `js/my-songs.js`)**: the bar and "About N minutes left" come from the work done, never a clock.
  The analyzer reports its share of the reading's TIME (stage marks timed on four files: picks 1%, pitch 3.5%, maqam
  8%, naming 17-45%, witnesses 45-52%, quick notes 53-74%, tremolos 74%, re-check 82-100%). The Ear Pass and the tremolos
  are estimated from what the reading found (suggestions and spans per second of recording) and then from their own
  progress. "Less than a minute" only when every step left has measured itself. Each upload's log keeps `progress`
  ([seconds, bar %, seconds said left] every 2 s) to check it on his phone. Steps show as "Step 2 of 3 · ...".
- **Refusals in plain words**: a file that is not sound ("could not be read as sound", no word about video); a video
  with no sound track ("This video has no sound", read from the movie's own track list); **not solo oud** (UP_NOT_OUD,
  `oudCheck` in the analyzer: all three readers agree at under 7% of the picks, or pyin hears a pitch at under 40%;
  dev half lowest 13% and 61%; noise 2% / 15%, pure tones 0%). The exam card prints "refused as not oud" per part
  (must be 0; 0 of 60 dev). A voice is not caught (it has overtones); the start screen says what works.
- **Cut before decoding (UP_CUT)**: MP4 / M4A / MOV keep only the sample-table chunks of the first 302 s (whole chunks,
  so up to ~370 s on an m4a with long chunks), WAV its data size; the song keeps the whole length. Measured in Chromium
  on a 60-minute m4a (42 MB): all Chromium processes 976 MB at the peak before (idle page 299), 701 after (idle 319).
- **Maqam (MAQAM_UNSURE)**: no rule found that names حب من تحب's lines Nahawand on Sol (they open on سي♭ and hold it
  most; opening, ending, most held and lowest note tried on the made dev half). When the same notes fit two maqams and
  the pick is not both the opening and the ending note, the label names both ("Ajam on Si♭ or Nahawand on Sol"; tile
  "maqam, not sure which"). Made dev: first name right 14/24, named 21/24; the real recording 0/2 (read Bayati on Re).
- **The exam measures the saved song**: `tools/lab/exam/saved.mjs` (README step 9) runs `finishReading` (the page's own
  Ear steps, now one exported function in `js/my-songs.js`) in headless Chromium; cache key: the analyzer, notes.js,
  ear.js, plucks.js, audio.js and finishReading's section. It prints WRONG AMONG SURE.
- Tests: `tools/lab/ui-tests/upload-run.cjs` (time left, tiles), `upload-errors.cjs`, `upload-cut.cjs`,
  `upload-memory.cjs`, `upload-start.cjs` (no empty gap over 140 pt at 390x844, 375x667, 320x568, 820x1180).

## READ THIS FIRST: what the analyzer is today (build 2026-11-30.10, Claude Fable; owner: "from now on you take on everything")
- **The analyzer is 29.8 again plus two fixes.** Everything from 29.9 to 30.1 below (PESTO, re-checks, recovered fast and
  repeated picks, unnamed picks, tuning limit, string-6 rule) was taken out of `js/upload-analyze.js`. Measured against
  the approved charts of the real recordings (368 notes, exact name): 29.8 80.4% right, 30.1 80.7%, so nine rounds of
  changes gained nothing, while changing 7-67 note names and dropping 1-6 picks per clip. The owner's ear on notes-alone
  samples (same computer oud, same clips): "original sounded better ... new sounds the worst on all, there is added or
  missed notes in them". The gate could not see it: it accepts an octave or a neighbour as right.
- **Fix 1, octave** (fable-method.md section 4 step 4): a name under ري (50) stays only if its fundamental or its 3rd
  harmonic rises 5 dB at the pick; else the low string was only still ringing and the note is an octave up.
- **Fix 2, the tuning: the usual key, the oud tuned down** (build 2026-11-30.6; replaces the half-step rule of 30.2).
  The whole half steps of a tuning cannot be heard (one maqam on T at d and on T-1 at d+1 are the same sounds), so they
  are chosen: the scale fit within +-0.6 gives the fraction; of the exact ties a reading already on a usual tonic of its
  family is kept; else the smallest k = +1, +2, +3 (the oud tuned DOWN; +2 / +3 only with 30 picks or more) that reaches a
  usual tonic; never up. Owner's video 2: Bayati on ري -0.91 (as before); video 1: Bayati on ري -2.01 (was Bayati on
  دو: its drone becomes ري, the tonic); pilot-song1: Bayati on صول -3.31 (was on مي); pilot-song2 Kurd on صول -0.47.
  Exam dev: made RIGHT 86.4% (was 75.8%), any key 86.4% (83.3%), tuning 37/38 (the chromatic drill, in no maqam, is
  left out), added 108 (98: one recording went from 0 to 108 right notes); real 81.8% / any key 81.8% (unchanged);
  takes 61.8% (49.1%) / any key 72.7% (69.1%). Seven tunings, four dev recordings: tuning right 15/18 in range, any key
  73.5% (67.6%). Since build 2026-11-30.7 the fit leaves Sikah out (it is Rast's key set moved by a quarter tone, so it
  only won with the wrong fraction): such a tune is called Rast for now; made RIGHT 87.5%, tuning 38/38 (open-strings
  v1 0 -> 28 of 38 right). Still wrong: a recording with several key sets within reach is left as heard.
- **Since build 2026-11-30.10** the picks named سي half-flat (58.3) and high مي half-flat (63.3) are kept (PREF had no
  key for them, so they were found and dropped; the result now lists any dropped pick in `droppedAt`). On the repaired
  exam (plucks used from their attack, brief 9): made RIGHT 94.0%, missed 0.3%, added 1, tuning 38/38; real 83.3%;
  takes 61.8% (any key 72.7%). Tried and rejected first: the open strings, a 5% tie group, an in-scale share (decisions.md).
- Kept from 30.1: the six extra keys in `js/notes.js` (video 1 is Bayati on دو and needs ري half-flat), movie audio
  extraction, the upload screen, required CREPE weights. Voters: pyin, harmonic template, sieve, CREPE tiny.
- Numbers: approved charts 85.1% right (octave errors 35 -> 18); clean exact key 321/337 (30.1 had 326: its "new attack"
  check fixed 4 notes of Four fingers, not ported yet); videos gate 95% / 92%; in Chromium both MP4s import (192 and
  263 notes), pilots 100 / 98.9 / 99.7% starts; Slowly on the song made from video 2: 71/71 x3.
- **Since build 2026-11-30.13, one stroke is never written twice** (the owner heard upload 4 "two notes fast, the first
  is wrong"): two neighbouring picks under 50 ms apart with the same name are one stroke; the weaker (lower complex onset
  peak) goes, and the same check runs again on the written names after the octave rule. Different names stay (a bass
  under a melody note). Six uploads: same-name pairs under 50 ms 25 -> 0; tremolo tests and made dev identical (no true
  stroke lost); dev exam 94.0 / 82.8 / 61.8 unchanged.
- **Since build 2026-11-30.14, Listen plays each stroke as strong as the player played it** (owner: Listen should sound
  like the player). The analyzer writes `levels` (one per note) by "5b" (second builder, chosen on exact truth): the note's
  own partials 5-60 ms after the pick against the clip's median note, written only where they rise 3 dB over the 20 ms
  before, else null = the middle strength. The saved song keeps them; `js/library.js` buildPass turns them into gains and
  scales the song so its loudness equals one strength. Against the notes' own voices (same reference both sides): twins
  97.1% within 3 dB (mean -0.07), tremolos 81.5% (+0.47); no note changes; a song without levels plays as before.
  Since .15 a level is held within -12..+8 dB (+8 = the 99th percentile of the twins' true levels, rounded up); the
  same check after the bound: unchanged (1 note hits each bound).
- **Since build 2026-11-30.19, every note gets its level** (fix (g), the critic's). A note whose own partials did not
  rise 3 dB (a light re-strike under a ringing note; 8% of notes on the uploads) got null and played at the middle, as
  loud as a main note; on the twins' choosing half those notes truly sit 5.8 dB under the middle (10th-90th -9.6..-0.3),
  and the same reading (partials after the pick against the middle) is within 3 dB of their truth for 84% (the class
  value -5.8 for all: 61%). Run once, over ALL notes (the earlier 97.1 / 81.5 counted only notes with a level): twins
  test half 94 -> 98% within 3 dB (mean +0.29 -> -0.03), tremolos 69 -> 75% (+1.09 -> +0.28). Kept by the lead ("the
  5b marks not down"; .18 itself reads 69 on the tremolos over all notes). No note added, removed or renamed.
- **Since build 2026-11-30.18, a note's name is read from the sound its pick ADDS** (the naming change N2; the owner's
  first fault: a note named from the ringing of the note before). In templateScores all of the 50 ms before is taken
  off (it was 30%) and the floor comes from the sound after the pick. Part I (his plucks planted in real recordings,
  264 on-scale plants) against .16: named right 53.4 -> 63.3%, named as the note before 9.8 -> 3.0%, other name or
  octave net -9, missed +1 plant (26.9 -> 27.3%: a pick N2 names 39.5, a scale pitch with no app key, is dropped).
  Dev exam: made 94.1, real 82.3 (one note of 203; the dispute tool backs N2's gained note and leans to its name on one
  of the two lost), takes 65.5.
- **How changes are judged from now on:** `tools/lab/exam/README.md` (exact names, added and missed counted, a sealed
  half). Not the gate, not "same as the Mac".
- Comparison data, samples and scripts (private): Support/State/review/2026-11-30-claude-compare/Findings.md.
- Still wrong (approved charts): 18 octave (bass and melody picked together), 15 other note, 22 missed.
- **First exam score (2026-11-30, dev half, build 30.2):** made 2,892 notes: 76.9% right, octave 2.0%, other note 11.7%,
  missed 9.4%, added 114 (3.9%), tuning read right in 47 of 52 recordings; real 154 notes: 83.8% right; his takes 55
  notes: 49.1% right (short clips: the key is read wrong, e.g. offsets of 1.0-1.5). **The first thing to fix is the
  key and tuning reading**: five made recordings scored 0 because a half-step-low oud was read as another maqam on a
  usual tonic (حب من تحب at -0.91 -> "Ajam on لا, +0.09"), where the half-step rule does not look. Not solved by a
  tuning limit: Player 4's and Player 1's source videos were 2.28 and 3.00 half steps low.
- **Video 2, seconds 5-13 (owner: "sounds wrong on second 7 to 11"):** the notes found follow the app's own حب إيه
  chart closely (سي دو لا صول ري · فا قرار · فا.. · صول فا صول لا · لا سي .. صول فا مي ري · فا قرار فا..), including
  both low فا. Readers split 2-2 on 6 of 16 picks there (6.73, 6.91, 7.25, 8.56, 8.76, 9.08: a low لا picked at 8.20
  rings under the next notes). 142 of 263 picks in the clip have a level jump under 3 dB. Sent for his ear: no hard
  cuts, each note at the player's own loudness, and a version without unsure picks that do not jump.

## How it works (all on the phone, nothing is uploaded)
- `#/upload` (Songs tab → "Make a song from a recording"): pick a video or audio file (first 5 minutes are used).
- `js/my-songs.js`: decodes with Web Audio at 44.1 kHz, resamples to 16 / 22.05 / 32 / 44.1 kHz, runs the analysis in a
  Worker (`js/upload-worker.js`) with a progress screen, saves the song in IndexedDB `oudcoach-mysongs` and the file in
  the media store (`<id>:upload`, js/media.js) so the Real player plays the original with the notes on top.
- `js/upload-analyze.js` = a port of `tools/lab/import_pilot.py` + `tools/transcribe/transcribe.py` +
  `tools/lab/import_to_song.py` + `tools/mirror2/name_v8.py` (song mode). Its pick detectors and pyin match librosa
  exactly (0 differences on test 1). Steps: picks (2 of 3 detectors) → maqam (8 families × 12 tonics, pyin at
  44.1 kHz, fmin 65) → tuning → pitch vote (pyin, onset harmonic template, CREPE tiny and PESTO, with the harmonic
  sieve to break ties) → Three Witnesses Rule A (sieve = pyin = key and a 5 dB rise). Rule A decides which notes
  Slowly asks for. Other notes are heard only. Notes below MIDI 41 are heard only. Lines split as in import_to_song.py.
- Sound (build 2026-11-29.7): his own plucks, `js/plucks.js` (port of `tools/lab/oud/render_import.py`; bank
  `media/plucks/`, 75 graded Record my oud takes on strings 1-4, owner: yes, put them live; voice check: none). Since
  build 2026-11-30.4: the strict bank (62 plucks) and the smooth joins of `tools/lab/oud/render_import2.py` (oud-sound.md, last section). Used in
  Listen for every version without a My oud file; notes under the bank (low فا) use the computer oud. Loudness matched
  to the computer oud (RMS). `PLUCKS_ON` in `js/app.js`; the My oud button turns it off.
  Slowly with a pluck RENDER as the fake mic: 74/100 x3 (computer oud 100/100): his ringing rule keeps other strings
  sounding, and the test's mic does not wait, so one miss cascades. Codex's live My oud files do the same in this test.
  Slowly listens to his real oud, not to the render, so this does not change practice.
- Each made song gets a "Computer oud" version (+ the usual Simple version) and a Remove button on the song screen.

## First browser release measurements (build 2026-11-29.5, Chromium on the Mac)
| Recording | Note starts within 60 ms of the Mac | Maqam (Mac = browser) | Notes / main | Time |
|---|---|---|---|---|
| حب من تحب 22 s | 113/113 = 100% | Ajam on fa | 113 / 52 | 17-45 s |
| Video 1 64 s | 278/281 = 98.9% | Bayati on mi | 278 / 121 | 54 s |
| Video 2 61 s | 342/343 = 99.7% | Ajam on miB | 342 / 21 | 34 s |
Pitch names agree with the Mac's 4-voter result on 91% / 85% / 73% of notes (Node run). Where pyin and the template
agree the Mac agreed every time; Video 2 is hard for both. Main notes (witness-checked) agree with the Mac's flag on
about 90% of shared notes. Same file twice gave the same song (deterministic).
Slowly on a made song (Video 1, main-notes render, `MYSONG=`): 100/100 three times.
Tests: `tools/lab/upload_compare.mjs` (Node, against pilot.json), `tools/lab/upload_browser_test.cjs` (upload in
Chromium, screenshots, persistence), `tools/run_test.js` / `tools/render_versions.js` with `MYSONG=<song.json>`.

## Not tested / open
- Not tried on his iPhone or iPad: Safari decoding of .mov from Photos, memory on a 5-minute file, speed (expect 2-3x
  slower than the Mac), the screen sleeping during analysis (Wake Lock is on while it works).
- Maqam fits are close on all three (top costs within 0.002): it matches the Mac, but a new recording may tie with a
  neighbour. Ideas: show the runner-up and let him switch; teach the detector the maqam variations (TODO).

## CREPE in the browser (build 2026-11-29.8; owner: "the note names its not getting them correctly")
Note names the same as the Mac's: 95.6% / 89.6% / 80.4% (was 91 / 85 / 73) in Chromium; timing and maqam unchanged
(99-100%, 3 of 3). Time on the Mac: 20 / 45 / 122 s (phone slower). Slowly on a made song 106/106 x3.
"Upload 1" (the Mac-made song of Video 1) was removed at the owner's request: made songs replace it.

## PESTO in the browser (build 2026-11-29.9)
- PESTO's `mir-1k_g7` model in js/pesto.js (removed in 2026-11-30.2) runs on-device alongside CREPE. The release uses one PESTO frame in the
  middle of the post-pick window where the vote is unsettled. The same pitch models are required online and offline,
  so a missing model returns an error instead of silently saving a chart from fewer voters.
- The PESTO vote counts as much as the other Mac pitch voters. Where this can change the result, the harmonic sieve
  gets a quarter vote to break ties. The equal-weight five-voter experiment hurt pitch agreement on the original
  22-second clip. The separate Three Witnesses rule still verifies the notes used in lessons.
- tools/lab/export_pesto.py (removed in 2026-11-30.2) built the shipped weights from pesto-pitch 2.0.1. The LGPL code, asset notices and
  license copies ship with the app. The files are cached by the service worker.
- The Mac pipeline is a parity reference. The independent acoustic gate can still flag low-confidence names in a
  generated chart. The original recording remains available in Real player for review.

| Recording | Note-name agreement with the Mac, .8 → .9 | Starts within 60 ms | Main notes | Chromium import |
|---|---|---|---|---|
| حب من تحب, 22 seconds | 95.6% → 97.3% (110/113) | 113/113 | 49 | 38 s |
| Video 1, 64 seconds | 89.6% → 94.6% (263/278) | 278/281 | 124 | 84 s |
| Video 2, 61 seconds | 80.4% → 90.6% (309/341) | 342/343 | 28 | 232 s |

The release's `tools/lab/upload_compare.mjs` run scored 97.3% / 94.7% / 91.0% on the same WAVs.
All three maqam guesses agreed with the Mac. Chromium saved all three recordings and kept the songs after reload.
Importing the 22-second clip online and offline gave identical note lists, timing, flags and maqam. Its saved original
also played through Real player offline. Blocking the PESTO weights showed the retry error and saved no partial chart.

The independent acoustic gate on the full Node benchmark charts scored 92% → 93%, 87% → 86%, and 90% → 92%.
The full drafts remain below the strict threshold for a curated song version. Among the practice notes the gate
recognized 49/49, 124/124 and 27/28. The app keeps unsure notes out of Slowly.

Testing used WAV inputs on desktop Chromium. Physical iPhone and iPad, videos straight from Photos, five-minute
files, and the sound of the generated drafts by ear remain unverified.

## Photos imports and noisy recordings (local, 2026-11-29)
- The importer now repacks the audio from regular QuickTime/MP4 video on-device before decoding. It preserves the
  audio track's edit list and saves the original movie for Real player. Native Web Audio remains a fallback.
  FFmpeg decoded identical samples from source and repack for AAC and PCM fixtures. Chromium completed a forced
  MOV rejection scenario through audio extraction and save, offline. A silent MOV showed the audio error.
  Physical iPhone Photos and the owner's rejected file remain unverified.
- Local Hybrid Demucs pilot: original, other, and other plus bass. Compared with the known chart for a 9 s oud
  render with added drums/bass, the full analyzer matched 25/31 notes from the mix and 30/31 from the other stem
  (note and onset within 60 ms). Extra/different notes fell from 13 to 2. The clean reference also scored 30/31.
  A high-pass and a harmonic filter each matched 25/31. These are controlled pilot results.
- Two archived clips were also tried. The percussion clip had 7 → 10 witness-confirmed notes and the vocals clip
  had 8 → 8. Their full charts lack independent labels. The model is a Mac experiment. The phone still uses the
  existing detector. Recheck with the owner's two clips and a clean control before enabling noise processing.

### Two owner uploads, 2026-11-29

Both submitted AAC MP4s (90.256 s and 43.931 s) decoded offline in Chromium and yielded identical decoded
audio sample hashes before and after the repack in FFmpeg. Direct testing from iPhone Photos remains open.

Full-length Hybrid Demucs runs took 23.3 and 14.3 s locally. The second upload matched the earlier percussion clip
byte for byte. Private before/after previews use the same 10 seconds with matched loudness. The app's full analyzer
was run on those excerpts (clip 1 at 70 s, clip 2 at 33 s) and on two controls that mixed a stem from each source
with a previously verified oud chart.

| Input | Original analysis | Analysis after separation |
|---|---|---|
| Singing stem over the 31-note control | 4/31 pitch-and-onset matches | 28/31 |
| Drum stem over the 31-note control | 28/31 pitch-and-onset matches | 30/31 |
| Clip 1, voice-heavy excerpt | 9 Three Witnesses confirmations | 4 |
| Clip 2, percussion-heavy excerpt | 9 Three Witnesses confirmations | 5 |

Control matches require pitch within half a semitone and onset within 60 ms. The counts for the two real excerpts
are evidence checks without an agreed oud reference. The gate against the original mixed audio also lost supported
picks after processing (36 → 29 and 38 → 17), and can count accompaniment. Keeping raw onset times or requiring raw
and processed onset agreement did not recover the missing confirmations. The candidate is a useful private listening
option. The app's live detector remains on its established path.

## Clean import accuracy and review (local, 2026-11-29)

The owner's wrong notes, missing notes and timing report came from a separate clean recording on an iPhone.
The importer in this change still analyzes the original audio. Three Witnesses now considers pitches that occur
only once, while leaving the pick being checked out of its tuning estimate. Every practice line starts with or
contains a confirmed note. If the recording yields no practice notes, the importer offers a retry before saving.
**Check with your recording** opens the complete draft over the original in Real player.

Three 11-second clean oud renders with known charts yielded 117/122 pitch-and-time matches, unchanged from the
current site, and 119/122 onset matches. Matching allowed half a semitone and 60 ms. Mean absolute onset differences
for the matched notes were 11.8, 3.9 and 5.0 ms. Correct notes available for practice increased from 70 to 72.
The owner listened to the opening of حب إيه and confirmed the clean input and updated practice render sounded
correct. The current site's practice render sounded wrong and skipped the دو at 1.875 s of the input. The updated
chart includes it at the same detected time as before. Use this excerpt to check that future changes retain the note.
Wider onset clustering did not recover picks. Adding artificial silence before a clip that started mid-note could
invent an attack, so the onset detector stays as it was.

For split pitch votes, the existing harmonic tiebreak stays when its pick has at least 5 dB of growth. An alternative
can win if it reaches 5 dB and grows at least 2 dB more than the original choice. Removing the tiebreak outright
scored higher against the Mac's names but lost acoustically supported practice notes on harder material.

| Prior benchmark | Note-name agreement with the Mac, current → local | Original-audio gate, full chart | Original-audio gate, practice |
|---|---|---|---|
| حب من تحب | 110/113 → 110/113 | 105/113 → 105/113 | 49/49 → 50/50 |
| Video 1 | 266/281 → 266/281 | 242/281 → 242/281 | 124/124 → 124/124 |
| Video 2 | 312/343 → 315/343 | 317/343 → 317/343 | 27/28 → 27/28 |

Phone-size Chromium testing of the same clean WAV gave identical timing, names, practice flags and maqam online
and offline. Cancel/retry, saved-song persistence, original playback and the offline Photos MOV fallback passed.
Guided offline practice and the update-preserves-storage test also passed locally.
The owner's clean file, a physical iPhone and performance on full five-minute files remain untested.

## Second check before saving (2026-11-29.10)

- The witness pass measures the original pitch and a challenger at the same attack. It changes a weak label only
  when the challenger has stronger acoustic growth and agrees with local pYIN or the first-pass template. It keeps
  the full Three Witnesses requirement for practice notes. The existing onset times stay fixed.
- A fast, missed complex-domain peak can enter the chart after a confirmed note if there is room for a new pick,
  local pYIN and the harmonics agree on a different pitch, and it grows at least 5 dB. Same-pitch peaks are left
  to the main detector. Audio stays on-device and the recheck uses the original waveform without noise processing.
- On the three original clean passages, pitch and timing matches rose from 117/122 to 119/122, timing matches
  from 119/122 to 120/122, and correct practice notes from 70 to 73. The owner-approved دو in حب إيه stayed in
  practice. The new matches are a renamed دو near 5.433 s and a recovered صول near 6.443 s in أحب الليل.
  Two later passages held at 87/99 pitch-and-time matches and 54 correct practice notes in both builds.
- The original-audio gate on the three older full charts scored 105/113, 244/281 and 317/343, up from 105/113,
  242/281 and 317/343. Practice matches were 50/50, 126/126 and 30/31, up from 49/49, 124/124 and 27/28.
  Agreement with the Mac's predicted names was 110/113, 261/281 and 308/343, down on the latter two. The Mac is
  a parity reference. The same-waveform checks and the known clean charts are the grounds for this change.
- The حب إيه and أحب الليل fixture charts matched exactly online and offline in Chromium. The Photos MOV fallback,
  original playback, the update prompt, saved storage and guided offline practice passed. The physical iPhone and
  the exact recording the owner reported remain unverified. Existing saved charts are kept as saved.

## Same-string repeats and private catalog drafts (2026-11-29.11)

The owner identified repeated picks on the same string as a problem. A note may still ring while the next pick
changes its attack, so a fresh pitch alone cannot identify the repeat. The new check starts with a quieter
complex-domain peak within a run of the same note. It requires a new high-frequency attack and a pYIN match to
that note. It preserves existing picks and keeps a 50 ms buffer on either side of a newly recovered repeat.

| Controlled source using the real pluck bank | Pitch and time within 40 ms, .10 → .11 | Extra picks, .10 → .11 |
|---|---|---|
| Steady repeats | 13/16 → 14/16 | 2 → 2 |
| Fast repeats | 16/23 → 20/23 | 0 → 0 |
| Sustained notes | 4/5 → 4/5 | 1 → 1 |
| Steady repeats with added room echo | 13/16 → 14/16 | 2 → 2 |

Three earlier clean song excerpts kept the same charts. One of three older recordings gained a repeat at
31.922 s, which passed the independent audio check. Its whole chart scored 245/282, up from 244/281, and its
practice notes reached 127/127. The other two charts remained identical.

On the website, the upload entry sits first in Songs. Completed imports show practice and listen-only notes,
lead with **Check with your recording**, and show the audio source switch beside the lesson controls.

On the Mac, open **Prepare-Oud-Catalog.command** in the lab tools and choose a file. It creates a private folder
under the team's Support review folder and opens **Review.html**. The draft uses the website analyzer. The independent
strict Mirror gate checks its pitches and onsets against a tuned copy of that same source. The page shows the
pass status and places to review. Switching tracks preserves the listening position. The generated draft and
recording stay private. Catalog decisions still follow the full song standard and the owner's listening approval.
The CLI entry is `tools/lab/prepare_catalog.py` with the recording path and a new private output folder.

## Verify uncertain pitches before cleanup (2026-11-29.12)

- A listen-only pick with conflicting harmonic and pYIN checks gets one more test near its attack. The existing
  label stays if its fundamental or octave rises, and close repeats remain protected. With weak support for the
  existing label, a strongly rising harmonic alternative can replace it in Listen. Otherwise the pick's time is
  saved without a label. The website reports such picks and the Mac draft lists their review times.
- In Chromium on the owner's instrumental opening, the independent acoustic check found 45 right-time supported
  pitches and 11 unsupported labels before, and 46 supported pitches and 9 unsupported labels after. The new دو
  at 6.014 s stays listen-only and the 2.131 s attack is unnamed. All original attack times were accounted for.
  The same check on the direct Mac run backed 47/54 labels (was 46/56), where another pick stayed unnamed.
- Eight short clean or repeat controls kept the same note lists and timestamps. On the curated 41-second solo,
  one listen-only label at 24.529 s became unnamed. The curated chart has no note within 60 ms there.
- The owner's next phase is an upload-only noise and singing check. Quiet input must yield the same samples and
  chart as the bypass. High-noise and singing cases need separate evidence and better measured results before use.

## Pitches outside the guessed maqam and fast pairs (2026-11-29.13)

- Keep the estimated maqam as a guide. A nearby measured pitch outside its scale can take the label if local pYIN,
  new harmonics and attack energy support it. If CREPE and PESTO agree on an upper octave and the lower octave
  has no comparable new attack, the upper pitch can appear in Listen. It stays out of Slowly in that case.
- If a pick 35–50 ms after a named note seems to repeat it, check the first pitch from the audio between the
  two starts. Allow a split when the later pitch passes the existing fast-pick checks and the short earlier
  window has a distinct, stronger harmonic match and its own attack. Keep the earlier note in Listen only.
- On a 28-pick known phrase, pitch and timing matches within 40 ms improved from 22 to 25 in WAV and in a 96 kbps
  MP3. Practice matches improved from 17 to 19. The recovered labels were فا♯, لا♭ and مي half-flat.
- On the clean حب إيه fixture, matches within 60 ms improved from 32/33 to 33/33. It now separates لا at 6.298 s
  from سي♭ at 6.339 s. The other clean passages, repeat and echo controls, curated solo, and the latest instrumental
  opening charts kept their prior notes. The original waveform remains the analysis input.
- Chromium produced identical charts online and offline on the maqam and fast-pair cases at phone and tablet
  sizes. The exact recording import on a physical iPhone still needs checking.

## Owner-take validation and first playback (local candidate 2026-11-29.14)

- An unconfirmed fast pair gets an earlier pitch window that ends before the second attack. The candidate can
  separate the pair when the new harmonics and pitch evidence agree. A strong upper-octave candidate can appear
  in Listen if it also has its own transient. The known حب من تحب fixture rose from 53/55 to 55/55 matches at 60 ms.
- The regular re-pick pass still has first choice. A second pass checks very short impulses during an established
  same-pitch run. Its additions are for Listen. The Mac matched 29/30 independently detected starts in a real
  single-string take, up from 28/30. Chromium matched 29 and had one unmatched opening label.
- If the fit suggests more than 75 cents of tuning correction, compare it with well-voiced attacks that genuinely
  get louder. Leave near-silent precursor clicks unnamed if the string energy stays low until the much louder
  following attack. On three owner excerpts, the Mac matched 12/12 notes and retained no extra playable notes in
  the checked intervals, up from 8/12 with four extra unmatched labels and two incorrect labels at real attacks.
- On first generated Listen, wait for the selected oud samples to load. A Stop tap cancels pending playback.
  Control takes and the original recording remain available. Physical Safari, two longer finger drills with large
  tuning shifts, the remaining fast stroke and the full set of unlabeled practice takes are still open.

## Exact answer key from his own plucks (Claude, 2026-11-29)
Owner: test "against a song that u know for sure its notes ... my library of notes". Seven recordings rendered from
his strict pluck bank (`tools/lab/oud/render_import.py`) with KNOWN notes: حب إيه Main, أحب الليل Solo, حب من تحب
Player 1, and the warm-ups Bayati, Fingers, Four fingers, Open strings (337 notes). Scored by
`tools/lab/upload_takes_test.mjs` (in-app analyzer, tuning limited to +-0.75) and `tools/lab/upload_truth_mac.py`:
| | named right | found (60 ms) | extra |
|---|---|---|---|
| in-app (browser analyzer) | 321/337 = 95.3% | 97.6% | 4 of 330 |
| Mac (import_pilot.py) | 315/337 = 93.5% | 97.3% | 4 of 328 |
So the Mac is NOT ground truth; the in-app analyzer is slightly better. Weakest: Four fingers 16/20 (chromatic notes
outside the maqam: مي♮, فا#), حب إيه 38/43. Next: allow a measured note outside the scale when its pitch is clear.

## String 6 octave check (Claude, 2026-11-29, local, waits for the owner's ear)
Owner on two uploads: "it kept using wrong notes, thinking hes playing s6 over and over". Video 1 (46 s, Bayati on
دو): 25 of 175 notes were under لا قرار (45), 19 at the lowest دو (36): pyin reads an octave low where a phone barely
records the fundamental. Fix: a note under فا قرار (41) stays only if its own pitch rises 5 dB at the pick (the
witness rise); otherwise it is named an octave up. Video 1: under 41 went 25 -> 7. Exact answer key unchanged (95.3%);
pilots 99.1 / 97.9 / 98.3% of note starts, same maqam. Video 2 (63 s): the player is tuned about a half step off, so
TUNE_MAX gives "Bayati on دو#" with sharp names (فا#, مي♮, لا♭): correct pitches but unfamiliar names. Open question
for the owner: name a half-step-off player by the sounding pitch (now) or by the usual maqam (Bayati on ري)?

## Keep measured picks in their original scale (2026-11-30.1)

- Add the six missing app positions for C-sharp and the two quarter tones next to D. Keep the live tuning
  limit and each recording's estimated maqam and tuning. Unavailable keys had discarded 19 first-pass starts in
  the first video and 66 in the second. Both are down to one with the new positions.
- A supported pitch can replace the first name if the measured pitch is close to its app key and harmonics from
  the new attack support it. A separate check splits a rapid pair when the first pitch is measured before the
  second attack and the second note's upper pitch has a stronger new attack than its lower octave.
- Exact key: 326/337 (96.7%), up from 321/337, with all seven recordings at least as good, 329 starts found and
  four unmatched starts. Four fingers reached 20/20, up from 16/20. Hob Eih reached 39/43, up from 38/43.
- The independent waveform checks on the owner's two complete sources recognized 181/191 and 243/261 picks,
  up from 164/174 and 181/196. Clear missing attacks fell from 8 to 2 and from 22 to 1. Both outputs remain
  below the strict catalog gate and are listening drafts. The original decoded audio is kept for review.
- The 36 labeled takes matched 101/132 notes (76.5%), with 123 starts found. All three pilots kept the same maqam
  and start matches (99.1%, 97.9%, 98.3%). The first original MP4 imported online in Chromium, the second offline,
  and both played with the app's oud samples. Guided practice and Tap to update passed. Physical iPhone untested.

## Only maqams the app can name; tuning up to 1 half step (Claude, 2026-11-30, LOCAL, not pushed: owner's ear first)
Owner on video 2: "notes sounds wrong". Checked: his pluck bank is right (all 75 plucks within 0.3 of their label);
.15's tuning limit did not cause it (the build before gave the same). Cause: the player is about a half step down, so
it came out "Bayati on دو#", whose دو# and ري½# have no app key: those notes were dropped or replaced. Fix: the maqam
search skips scales with a note the app cannot name, and TUNE_MAX is 1.0. Video 2: Bayati on ري, offset -0.91, 262
notes (was 196). Exact answer key 95.3% (same), his takes 75.0% (same), found 93.2% (was 92.4%).

