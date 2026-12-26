# Oud Coach — Live State (`STATE.md`)

> **Fresh chat? Read `docs/memory/core/handoff.md` and `docs/memory/core/tool-routine.md`** for the shared dashboard, task tracker and memory routine.

> Auto-injected at session start for Claude, Antigravity, and Codex (the top of this file). The summary comes first; every build's earlier state is kept below it. The full history is in `docs/memory/logs/latest.md`.

## Private Studio 2026-12-17.906 · tested locally

The public release did not change. The private 906 trial includes reversible end-cue handling and a listening comparison for two possible resting notes. Its paired 903 recovery project keeps the original reader. See [how to open the private previews](docs/memory/teaching-and-ui/studio-preview.md). The private build includes optional visual studies, Phrase loop, One note apart, Compare plucks, an opt-in live guard, upload review and sound C. Both Xcode copies are private, with independent identifiers and separate state. No test on a physical phone is claimed.

## Local candidate · 2026-12-17

Private investigation only. No change to the published build. Upload interruptions can return to the file picker or the matching committed result. Memory and recognition have separate comparisons. Check the private validation report before selecting a change for release.

## Owner questions parked (overnight 2026-12-12, Claude)
- Usage rule (owner, 2026-12-13): work until the weekly usage reaches 90% (owner, 2026-12-19; it was 80%, before that 70%), then release only what passes, note the state here, and end. Tests: short; medium (10 min max) only when needed; long only when he asks.
- SwiftF0 (ONNX, MIT) as a fourth pitch voter, lab only: needs a download from the internet. OK to download it?
- Speech transcripts of the 7 ornament videos: ANSWERED YES (owner, 2026-12-12): mlx-whisper + whisper-large-v3-turbo, language Arabic; each spoken note name is checked against the measured pitch before it becomes a label.
- More videos (2026-12-13, lead): a named mordent (Oud Soloist part two), the reversed risha slowly with down / up said, slides and vibrato without talking, and 20 down + 20 up plucks on one note would let these be labelled (research/technique-videos-2026-12-13/TECHNIQUES.md section F).
- By ear (critic, 2026-12-12): (1) your ±0.45 "right" window accepts Bayati's مي½♭ anywhere between مي♭ and مي; tighten to ±0.30 on quarter tones? (2) Fade the higher/lower help in Blind round 3 and in Review (research says less help sticks better)? (3) Fold the new echo game into the existing "Notes by ear" practice (with the drone) instead of a third by-ear game?

## 26 December 2026 (Claude): how the agents work, no app change
- The "Running:" line names as many ways of working as really contribute, no fixed number (`tools/guard/agent_guard.py`, `docs/memory/core/word-map.md`, commit 8466c3fc).
- Standing rules said more exactly: skills, styles and the "Running" words are only added; old rules may be replaced by better ones; "done" and "same as before" only after the check (`docs/memory/core/standing-rules.md`).
- Briefs for other agents: four places where a wish slips through (`docs/memory/core/prompt-standard.md`). Details in the log, 2026-12-26.

## 25 December 2026 (Claude): how the agents work, no app change
- On main, app still build 948: each reply starts with what runs; the night page is shown again after a chat was shortened and holds the night's chat while goals are open; the owner's repeated wishes load at every Claude start (`docs/memory/core/standing-rules.md`).
- A new feature starts with a look if it exists and questions in detail (NEW FEATURE); the words are in layers (`docs/memory/core/word-map.md`), several can run at once; right on 64 of 70 real unseen messages, none wrong.
- The words are learned from their judged messages; a loop, its steps and the usage plan come back after a chat was shortened.
- Tested with unit tests and made-up nights. Not tested: a real night, Codex (it needs the owner's `/hooks` yes once).
- Found by a fresh review, not fixed: "Tighten" on a right low فا with 5 strings; "Clean!" after a wrong note; a computer voice read as a song; Update the notes can lose corrections; under 12 confident notes 948's maqam check does not run, so a wrong "sure" is still possible there.
- A question about a job gets an answer and does not start the job (01:22).
- Build 949 (six songs in shorter lines) is not ready: moving saved progress to the new lines keeps only 182 of 335 lines practised alone, finished ones too; `lessonEvidence` is not moved at all. Everything is paused until the owner says go on; a full handoff for the next chat is written (private team folder).
- Way back: tag before-words-1225.
- Design guide for every agent, `docs/memory/teaching-and-ui/design-words.md`: the owner's words (simple, professional, not flat ...) as exact changes, a tool screen apart from a show page, signs of AI, movement. Scores out of 10: `docs/memory/teaching-and-ui/critic-standard.md` (SCREENS 6.4 and 6.6; seven areas untried). Keyword detection unchanged on 136 test messages.
- Everything that is not an app screen (logo, brand, website, post, video) goes to the general skill `design-kit` on the team's Mac, for Claude and Codex; the owner wants it for all projects. It is still being tried.
- Two new looks wait for the owner's choice, nothing built: Practice and Tuner (private pictures in the team folder).

## Live now: build 2026-12-23.990 (Claude, live since 25 December 2026, 16:45)
- Found by a fifth fresh reviewer; the same sounds again: such wrong orders in 3 > 0 of 1,864 plucks; what is left are 3 to 4 cents for at most 0.13 seconds on 2 plucks. Peg turned on a ringing string: "Tighten" over the note in 29 > 6 of 66 clips. Named right 276 > 281 of 400.
- Price: a string more than 160 cents low hears "Too low" and no order until its peg is tapped. `SAFE_TIGHTEN`, `SLOW_NOW` (js/tuner.js). Not on a real phone, no real peg.
- Way back: the restore tag before-990, or its switch off.

## Before that: build 2026-12-23.989 (Claude, live since 25 December 2026, 16:38)
- A fresh reviewer measured the screens: 6.1 of 10. The look stays the same. The label on the current card 15 to 19 > 22 px and more on normal phones; on a phone on its side it stays as it was, because the card is low there. Looked at on 390, 320 and 844 px, on two songs.
- `SHOW.REFINE` (js/notes.js, style-refine.css: every rule behind one class). Still open from the review: gaps and title sizes that differ from screen to screen. Not on a real phone.
- Way back: the restore tag before-989, or its switch off.

## Before that: build 2026-12-23.988 (Claude, live since 25 December 2026, 16:05)
- Found by a fresh reviewer. Sixteen plays again: the false red mark on the second دو of دمعة حزن in 4 of 6 plays > 0 of 6; every other mistake is shown as before. 54 real takes: the same 365 right notes, tick for tick; marked mistakes 299 > 297, both gone ones a mix that was heard as the asked note within 0.25 seconds.
- `MIXED_TONE` (js/lesson-plan.js `settledRight`, asked in js/app.js `waitNote`). As before: the note just played, plucked again for the next one, is called "again" and not a mistake, so such a line can end "Clean take". Not on a real phone.
- Way back: the restore tag before-988, or its switch off.

## Before that: build 2026-12-23.987 (Claude, live since 25 December 2026, 15:48)
- Found by two fresh reviewers. Sixteen plays again on three songs: the false "Clean take" (ري played for the quick دو) is now "4 of 5 notes heard"; the lesson, the count of runs and the saved score go on as before. Looked at on 390 px.
- `PASS_SEEN` (js/lesson-plan.js `passWords`, used in js/app.js). In the row the card has no tick; on the result card it is dashed, as notes not heard are in In time. Not on a real phone.
- Way back: the restore tag before-987, or its switch off.

## Before that: build 2026-12-23.986 (Claude, live since 25 December 2026, 15:34)
- Found by a fresh reviewer. The same players again on three songs: the first note صول of دمعة حزن, played softly on the beat, heard in 0 of 7 rounds > 8 of 8; every wrong note is still named; right rounds of the two other songs as before.
- `BEAT_SOFT` (js/lesson-plan.js `softOnBeat`, asked in js/app.js). A tone that rang in the last 3 seconds still does not count near a tick. Not on a real phone, where the tick comes from the speaker.
- Way back: the restore tag before-986, or its switch off.

## Before that: build 2026-12-23.985 (Claude, live since 25 December 2026, 13:19)
- Found by a fourth fresh reviewer (25 of 25 first plucks). The same sounds again, a quarter of the set: wrong names 2 > 0 on such first plucks; all others as before within chance (named right 234 to 237 of 330; soft plucks in noise vary from run to run). "Tighten" on a right string 1 of 1,334, for 0.03 seconds.
- Looked at on 390, 320 and 844 px: nothing cut, and no peg is lit while two strings are possible. `FIRST_BOTH` (js/tuner.js). Not on a real phone.
- Way back: the restore tag before-985, or its switch off.

## Before that: build 2026-12-23.984 (Claude, live since 25 December 2026, 13:14)
- Found by a fourth fresh reviewer, whose sounds were run again: "Tighten" on a right or too high string 9 > 0 of 1,334 plucks. The peg turned while the string rings: followed as fast as before (at most 0.15 s after the note). Named right 235 > 237 of 330.
- `CALM_DIP` (js/tuner.js). Not on a real phone, no real peg.
- Way back: the restore tag before-984, or its switch off.

## Before that: build 2026-12-23.983 (Claude, live since 25 December 2026, 12:49)
- Found by two fresh reviewers. Looked at in Listen and Slowly at 390 and 320 px, five and six strings: nothing cut. Who has already opened three lessons sees no change.
- `SHOW.SF_WORDS` (js/notes.js, `whereHTML` in js/app.js). Not on a real phone.
- Way back: the restore tag before-983, or its switch off.

## Before that: build 2026-12-23.982 (Claude, live since 25 December 2026, 12:44)
- Found by a fresh reviewer. Looked at in Listen, Slowly and Taqsim at 390 and 320 px; with six strings nothing changes.
- `SHOW.FIVE_NECK` (js/notes.js, drawn in js/app.js `neckSVG`). A note that is really played on string 6 still shows it. Not on a real phone.
- Way back: the restore tag before-982, or its switch off.

## Before that: build 2026-12-23.981 (Claude, live since 25 December 2026, 12:37)
- Found by a fresh reviewer; build 968 had been measured only in lessons opened by themselves, without the browser's address bar.
- Measured at 844x390, 667x375, 932x430, 568x320, 844x340 and 667x331, in Listen, Slowly and In time, alone and in Today's lesson: "Next" 16 px under the bar > 3 to 6 px above; low screens: string 1 up to 29 px under > 13 px above. Under 360 px of height the title bar is lower, and the reason and "Next" are left out.
- `SHOW.SIDE_GUIDED` (js/notes.js, style-lesson.css). Upright phones and iPads: not touched. Not on a real phone.
- Way back: the restore tag before-981, or its switch off.

## Before that: build 2026-12-23.980 (Claude, live since 25 December 2026, 11:40)
- All texts read at 390 and 320 px, none cut (a first form was cut in three places and was shortened).
- `PLAIN_WORDS` (js/words.js: old and new text side by side, one switch). Still without a meaning: cents, A 440, the names of the single maqamat. Not on a real phone.
- Way back: the restore tag before-980, or its switch off.

## Before that: build 2026-12-23.979 (Claude, live since 25 December 2026, 11:29)
- Found by a reviewer: 9 of 70 results gave no reason, all of them this line. It fits without a cut at 390, 320 and 844 px, also with "12 of 12 · Faster: 100%".
- `ROUND_COUNT` (js/lesson-plan.js, used in js/app.js). Nothing is judged differently. Not on a real phone.
- Way back: the restore tag before-979, or its switch off.

## Before that: build 2026-12-23.978 (Claude, live since 25 December 2026, 11:08)
- 64 real plucks in eight noises at five strengths (an unseen order, seed 13), off > on: right 63.8 > 79.1 % (95 % sure: 12 to 18 points more), mistakes shown wrongly 2,389 > 559, with talk alone 291 > 6. Built on 24 December.
- Only Slowly; In time, By ear and the tuner are as before. `OUD_EAR` (js/oud-ear.js, tapped in js/audio.js, row `setNoisyRow`). Changed test, old copy in `tools/old-tests/2026-12-25-978-oud-ear.test.mjs.txt`. Not on a real phone; it costs about a tenth of the Mac's time.
- 54 real, mostly quiet takes: switch off, tick for tick the build before (54 of 54). On: right notes 373 > 377, notes marked as mistakes 304 > 208; three takes lose one to three notes, so it is for noise, not for a quiet room. The row fits at 390 and 320 px, stays on after a reload, and the ear opens in Slowly.
- Way back: the restore tag before-978, or its switch off.

## Before that: build 2026-12-23.977 (Claude, live since 25 December 2026, 11:05)
- Found by a third reviewer; made again: "Tighten" at 330, 350, 380, 400 cents too high 6 of 6 plucks each > 0. The usual tuning, string after string, 150, 90 and 40 cents low: every word as in build 976. The first reviewer's sounds: "Tighten" to a right or too high string 0 of 375, wrong direction 0, named right 205.
- `FAR_HIGH` (js/tuner.js): only when the string named was in tune before and suddenly reads far low. A first form that looked at the wrong string failed and was not published. Not on a real phone.
- Way back: the restore tag before-977, or its switch off.

## Before that: build 2026-12-23.976 (Claude, live since 25 December 2026, 10:19)
- `CALM_OLD` (js/tuner.js): an earlier reading stands in only for a sound within 40 cents of it. Changed test, old copy: `tools/old-tests/2026-12-25-976-calm-name.test.mjs.txt`. Not on a real phone.
- The first reviewer's sounds: a name in talk 11 to 21 > 3 of 30 sentences, all noises 5 of 90, none for half a second; very soft plucks in noise answered 61 of 61 (53 to 55 with 973). "Tighten" to a right or too high string 0 of 567, wrong direction 0, named right 205 of 244.
- Way back: the restore tag before-976, or its switch off.

## Before that: build 2026-12-23.975 (Claude, live since 25 December 2026, 10:17)
- `AGAIN_SURE` (js/analyze.js `againFits`, asked in js/app.js `waitNote`). Not on a real phone.
- 18 plays of a reviewer: the two false "Clean take" are gone ("A little higher", "1 note to fix"), the 16 others end the same. 54 real takes: the same 365 right notes; 4 plucks more are said to be wrong, all 0.7 to 1.1 half steps off (a first form blamed 13 plucks of the very same place and was changed).
- Way back: the restore tag before-975, or its switch off.

## Before that: build 2026-12-23.974 (Claude, live since 25 December 2026, 10:15)
- `TURN_LIVE` (js/tuner.js). Not on a real phone, no real peg: real plucks whose pitch was moved by the computer.
- Eight real plucks turned through their note while ringing: "Tighten" stood up to 0.8 s too long, once until the end > at most 0.18 s, never left standing. Two reviewers' sounds with builds 973 to 975 together: "Tighten" to a right or too high string 0 of 567, wrong direction 0, named right 205 and 207 of 244 in two runs (today's app 206 and 207), largest reading error 6 to 7 > 3 to 4 cents.
- Way back: the restore tag before-974, or its switch off.

## Before that: build 2026-12-23.973 (Claude, live since 25 December 2026, 10:12)
- Whole oud 1, 2, 3 half steps low, strings named right of 144: 116, 89, 8 > 144, 136, 144; wrong direction 0, 15, 87 > 0, 4, 0. While other strings ring: right 151 > 201 of 216, ticks on a wrong string 49 > 0. Normal oud: questions 5.6 > 0 %. A real low, uneven oud (17 picks): strings 3 and 1 named right 0 > 100 and 99 %, wrong direction 760 readings > 0.
- Two reviewers' sounds: "Tighten" to a string that is right or too high 8 of 567 plucks > 0; named right 206 > 208 of 244; wrong direction 0; answer after 0.22 s as before. Not better: very soft plucks in noise get an answer 54 times instead of 60 of 61; on an oud where every string is a half step off another way it asks more (22 of 88, before 11); talk flashes a name more often (11 of 30, before 3; never half a second).
- `TUNE_NEW.PLUCK`, `TUNE_NEW.WHOLE`, `ASK_LESS` (js/tuner.js). Built on 24 December, joined with builds 963 to 965. All off = build 972, look for look. Not on a real phone.
- Way back: the restore tag before-973, or its switch off.

## Before that: build 2026-12-23.972 (Claude, live since 25 December 2026, 08:58)
- A line counts as learned as before (clean at 80 %). A round that was not clean opens at its own speed, as before. Tried in the real page: clean at 50 % > "Start · 60%", not clean > "Start · 50%". `SPEED_KEPT` (js/lesson-plan.js `openSpeed`). Not on a real phone.
- Way back: the restore tag before-972, or its switch off.

## Before that: build 2026-12-23.971 (Claude, live since 25 December 2026, 07:11)
- `PASS_SURE` (js/analyze.js `passFits`, asked in js/app.js `waitNote`). Not on a real phone.
- 54 real Slowly takes played through the lesson before and after: the same 365 right notes and 292 mistakes, tick for tick.
- Way back: the restore tag before-971, or its switch off.

## Before that: build 2026-12-23.970 (Claude, live since 25 December 2026, 07:08)
- The same words as in Slowly, shown for 3 s as before. `ROUND_SAYS` (js/lesson-plan.js `heardPlay`, `noteToWatch`; js/app.js `finishAlong`, `threeChecks`). Not on a real phone.
- The reviewer's made players (wrong note, stops half way, silent, all right) on three lines: each gets its own true sentence; before, "Watch X" or nothing. Longest line measured at 390, 320 and 844 px wide: nothing cut.
- Way back: the restore tag before-970, or its switch off.

## Before that: build 2026-12-23.969 (Claude, live since 25 December 2026, 07:06)
- Three songs in a browser at 390 px: first sound 0.14 to 0.42 s after the tap (before: none). `SHOW.PLAY_PLAYS` (js/notes.js; `playWhenOpen` in js/app.js). Songs with a recording were right already. Not on a real iPhone, which allows sound only after a tap: the sound is woken in that very tap.
- Way back: the restore tag before-969, or its switch off.

## Before that: build 2026-12-23.968 (Claude, live since 25 December 2026, 07:04)
- 844x390, 667x375 and 932x430, Slowly and In time: neck ends 3 to 6 px above the bar, nothing to scroll (before: 43 to 46 px under it on the smaller two). Upright phones and iPads: not touched. `SHOW.SIDE_NECK` (js/notes.js, style-lesson.css). Not on a real phone.
- Way back: the restore tag before-968, or its switch off.

## Before that: build 2026-12-23.967 (Claude, live since 25 December 2026, 07:02)
- Measured at 390x844, 320x568 and 844x390: nothing cut, the button stays on the screen. `HELP_WHOLE` (js/tuner.js, style-tuner.css). Not on a real iPhone.
- Way back: the restore tag before-967, or its switch off.

## Before that: build 2026-12-23.966 (Claude, live since 25 December 2026, 07:00)
- In songs nothing changes: in 54 real takes 12 of 237 right ticks came from such a reading, and one of them was loud and a rightly played note (a first form of this mend would have refused it: found by playing the takes before and after). The takes are now the same, tick for tick.
- `OWN_LOW` (js/analyze.js, asked in js/app.js `waitNote`). The same note an octave lower (string 5 صول for string 2) still counts. Not on a real phone.
- Way back: the restore tag before-966, or its switch off.

## Before that: build 2026-12-23.965 (Claude, live since 25 December 2026, 06:57)
- A string that is too weak to settle still gets its name after 0.35 s, a tapped string keeps it always. `CALM_NAME` (js/tuner.js). Not on a real phone.
- 90 made sounds (talk, claps, taps): a string's name shown 51 -> 16 times, for half a second or longer 23 -> 0. The 244 plucks: named right 206 (204 before), answer after 0.22 s as before; one very soft pluck in noise is no longer shown.
- Way back: the restore tag before-965, or its switch off.

## Before that: build 2026-12-23.964 (Claude, live since 25 December 2026, 06:55)
- Only from 50 cents too high on, and only when the string above has no tick yet. `LOOSEN_SURE` (js/tuner.js). Not on a real phone.
- The reviewer's 244 plucks: wrong direction 3 -> 0; of the 88 that were 100 cents off, an order for the wrong string 3 -> 0, asked 7 -> 10.
- Way back: the restore tag before-964, or its switch off.

## Before that: build 2026-12-23.963 (Claude, live since 25 December 2026, 06:45)
- 1 A right low دو on string 6, its peg tapped: the app asks "Low دو on string 6?" (it said "Tighten, 501 cents low"). 2 A string that has its tick and is then turned far too high sounds like the next one, low: the cents stay, the word is "Too low" and the hint names the other string. 3 The octave check names the string that is further from its own note. 4 A string exactly 300 cents too high is asked about.
- Found by a fresh reviewer who was told nothing, on made clips of real plucks through the app's own page. `TIGHTEN_SURE` (js/tuner.js). Not on a real phone, no real oud.
- 384 to 391 plucks that were right or too high: "Tighten" shown 11 times -> 0. All 244 plucks of the main set: named right 204 -> 205, answer after 0.22 s as before.
- Way back: the restore tag before-963, or its switch off.

## Before that: build 2026-12-23.962 (Claude, live since 25 December 2026, 06:27)
- `OUD_CHECK.TALK` (js/upload-analyze.js): the voice slides and its pitches fit no maqam; both signs were already worked out by the reader and are now read together.
- Twelve made voices in five languages: 11 are refused now, 0 before. The rule was fixed while six of them were still unread; of those six 5 are caught (one deep English voice is not: that stays as it was).
- Real playing: none of 290 saved recordings lies over the line, also not with a singer or with talk over the oud. The two nearest and a clean one were read again with this build and stay songs.
- Made voices only, no recorded person talking. `TALK: false` = as before.
- Way back: the restore tag before-962, or its switch off.

## Before that: build 2026-12-23.961 (Claude, live since 25 December 2026, 04:20)
- Before, a count of strokes was enough: on 1,152 made pieces of another rhythm or none it named one, sure and wrong, 440 times; now 0 of 792. The 42 labelled recordings: wrong and sure 2 -> 0, right 2 and 2. Eighteen lesson passages of a teacher who says the rhythm: 5 of 9 plain ones named (before 1 on the same strokes), wrong names 0.
- مقسوم is not named any more: only one real recording of it. A round with عربي's own gaps and loudness by chance is still called عربي (7 of 33 made ones).
- `RHYTHM_2` (js/rhythm.js, worked out in js/upload-worker.js, words in js/app.js). Only newly read or updated uploads. Off: the old words. Not on a real phone.
- Way back: the restore tag before-961, or its switch off.

## Before that: build 2026-12-23.960 (Claude, live since 25 December 2026, 02:47)
- Contrast of the mark against its ground 1.1 -> 16.3. In the song tried (45 lines) 17 lines begin with such a note. Nothing else on the screen changes.
- `SHOW.MARK_DARK` (js/notes.js; class `mark-dark` set in js/app.js; rule in style-study.css). Off = as before, tried both ways at 390 px in a browser. Not on a real phone.
- Way back: the restore tag before-960, or its switch off.

## Before that: build 2026-12-23.959 (Claude, live since 25 December 2026, 02:38)
- Cause: the end of the line was the next note itself, looked at once a frame, so its start was always heard; the beginning was fixed at 0.3 s before the first note.
- `LINE_EDGE` (js/lesson-plan.js `lineEdge`, js/app.js `real.playNotes`), built on 24 December and measured again on this build with the app's own player on a made clock, 50 uploads at four speeds: next line's note heard at 21,504 of 21,504 line ends -> 0; the note before heard at 15,280 of 21,472 beginnings -> 160.
- Price: the last note of a line rings about 0.2 s shorter (middle 0.37 -> 0.17 s), with a short fade. An iPhone page cannot fade a recording, it stops there. Not tried on a real phone.
- On one phone off: localStorage `oudcoach.lineEdge` = `false`.
- Way back: the restore tag before-959, or its switch off.

## Before that: build 2026-12-23.958 (Claude, live since 25 December 2026, 02:36)
- Cause: the key step renamed the notes and the tremolos, but not an ornament's neighbour, which is kept as a number and played by Listen.
- `KEY_WITNESS.ORN_MIDI` (js/key-witness.js `moveOrnPitches`). 2 of 50 saved recordings are moved, 3 ornaments in them: all 3 were 2 half steps off, now 0.
- Two unit tests from 24 December. Rare; not tested on a real phone.
- Way back: the restore tag before-958, or its switch off.

## Before that: build 2026-12-23.957 (Claude, live since 25 December 2026, 02:31)
- Cause: the mark was set early in the reading; later steps rename, add and drop notes and left it as it was.
- `REPEAT_FLAG` (js/repeat-flag.js): set again at the very end from the finished notes; the first note of a line never carries it, as in the built-in songs. On 50 saved readings: marks on a wrong note 555 -> 0, on the first note of a line 165 -> 0, the same note shown as two cards in a row 560 -> 21, lines 1417 -> 1311, no line over 8 cards.
- Why it matters: practice by ear and the count of a take leave a marked note out, so 555 real notes were not asked.
- No note is added, removed, renamed or moved. Songs already saved change only with "Update the notes". Not tested on a real phone.
- Way back: the restore tag before-957, or its switch off.

## Before that: build 2026-12-23.956 (Claude, live since 25 December 2026, 02:26)
- Cause: ticks are saved by line number, and only the built-in songs' own change of lines moved them.
- `TICKS_FOLLOW` (js/library.js `readMove`, js/app.js `moveByLine`, the mover of the built-in songs, now shared): old lines are found by the time in the recording. By ear, its reviews, the last In time takes and From memory go along.
- On 36 pairs of real readings with every second line learned: ticks on lines not wholly learned 205 of 431 -> 0 (all notes shown: 243 of 470 -> 0).
- The song page that was open now shows the new lines at once (before: the old ones until the song was opened again).
- Five new unit tests. In the real app: two lines learned, notes updated, looked at. Not tested on a real phone.
- Way back: the restore tag before-956, or its switch off.

## Before that: build 2026-12-23.955 (Claude, live since 25 December 2026, 02:18)
- Cause: each correction was looked up by the old note's exact time and name; a new reading writes both slightly differently, so the correction was still on the phone but no longer counted.
- `READ_KEEPS` and `MOVE_KEEPS` (js/note-edit.js `carryRead`, js/my-songs.js `saveMoved`): a correction goes to the same stroke, by its time in the recording and the pitch heard. On 100 pairs of real readings: lost 698 -> 3 of 1,971; on moves 97 -> 0 of 990; none went to another note.
- 64 of the 1,971 belong to a stroke the new reading does not have: they wait and count again if a later reading has it.
- The question before "Update the notes" now says that the corrections stay. In the real app a removed and a renamed note stayed (before: both came back).
- Test changed (it expected both switches off); the old one is in `tools/old-tests/`. Not tested on a real phone.
- Way back: the restore tag before-955, or its switch off.

## Before that: build 2026-12-23.954 (Claude, live since 25 December 2026, 02:15)
- Cause: under 12 sure notes the namer (js/maqam-name.js) gives no name; the song then kept the reader's first name, and "the namer said nothing" was stored as "sure".
- `SHOW.MAQAM_FEW` (js/notes.js `fewForMaqam`). Real app, four clips made of real plucks: 8 notes "Bayati" -> "Possible Bayati"; 9 notes "Kurd" -> "Possible Kurd"; 10 notes "Hijaz or Nahawand" the same; 24 notes "Bayati" the same.
- No note changes. The ear exercises no longer build a scale on such a guess.
- Four new unit tests. Not tested on a real phone.
- Way back: the restore tag before-954, or its switch off.

## Before that: build 2026-12-23.953 (Claude, live since 25 December 2026, 02:06)
- Cause: the loop used one mark for two things. 80 % of the notes is the mark to go on (settled, unchanged); the word "Clean!" was tied to the same mark, so the note was never named.
- `CLEAN_TRUE` (js/lesson-plan.js `noteToWatch`). A made player with one wrong note on a seven-note line: before "Clean! Faster: 70%", "Clean! Faster: 80%"; now "Watch ري" both times. All right: still "Clean!". Speeds, ticks and stars as before.
- A quick repeat the microphone may have missed is not named ("Good!"), unless another note sounded in its place.
- Tests: four new unit tests (old file in tools/old-tests), pictures at 390 px. Not tested on a real oud. A note that stays wrong round after round is still not repaired by itself: that is REPAIR_NOTE (claude/lesson-948), whose sound tests are open.
- Way back: the restore tag before-953, or its switch off.

## Before that: build 2026-12-23.952 (Claude, live since 25 December 2026, 01:58)
- Cause: the app takes صول for string 5 until somebody says otherwise (js/notes.js STRING5_OPTIONS); a right low فا was therefore "far too low".
- `LOW5_ASK` (js/tuner.js), real plucks moved to pitch, 160 sessions (صول فا مي ري on string 5, right or off, two pitches of A, four orders of plucking): "Tighten" to a string that is not too low 40, now 0; asked without need 0; wrong word after the answer 0. Six strings: 20,913 looks identical to 951; switched off: identical.
- Also mended: after a tuning is changed, the old reading against the old goal is not shown any more.
- The question uses the sheet the tuner already had, at 390 and 320 px without scrolling. Left as it is: on a 6-string oud a string 5 tuned to مي is read as string 6 فا, a half step low.
- Test changed: tuner.test.mjs has two new tests, the old file is in tools/old-tests. Not tested on a real phone or a real 5-string oud.
- Way back: the restore tag before-952, or its switch off.

## Before that: build 2026-12-23.951 (Claude, live since 25 December 2026, 01:54)
- Cause, measured: until a new pluck has settled, the screen kept the verdict of the pluck before; on a pluck that never settled it stayed up to 2.8 s. "Tighten" on a string that is already too high can snap it.
- `OLD_WORD` (js/tuner.js), on 840 real plucks moved to pitch: "Tighten" to a string that is too high 27, now 0. Names, questions and ticks the same; commands against the need 47, now 20; 216 normal plucks the same (10 asked, 0 wrong). Switched off: 20,913 looks identical to 950.
- Not tested on a real phone or a real oud tonight.
- Way back: the restore tag before-951, or its switch off.

## Before that: build 2026-12-23.950 (Claude, live since 25 December 2026, 01:50)
- The owner, order 260: "the moving dot isn't smooth ... when it loops again, it just goes too fast into the melody". Cause, measured: in Slowly and In time the neck was redrawn with the dot already at its new place (jumps up to 153 px in one frame); the run-up of a new round was a fixed second.
- `DOT_GLIDE` (js/glide.js): jumps in two rounds of In time 11, now 0; never no dot, never two dots (Listen showed two in 18 frames). `RUN_UP`: last note over to first note 1.8 s, now 3.6 to 4.2 s, in whole beats.
- The mark "no step over 12 px" is missed for quick notes on strings far apart (up to 36 px in a frame on the eased path). When a line starts again in Listen on very quick notes, the dot can be 4 to 6 px from its place at the first sound.
- Checks: joined with 949 and measured beside it: Listen, Slowly, In time at 50, 70 and 100 %, stop and start in the middle, wrong notes, silence, Reduce Motion, phone and iPad pictures; first-note judging the same; all release checks. Not tested on a real phone.
- Way back: the restore tag before-950, or its switch off.

## Before that: build 2026-12-23.949 (Claude, live since 25 December 2026, 01:44)
- `PHRASE_LINES`: lines end where the music rests or a turn comes back. Practice moves with the notes: a new line stays finished only when every note of it stood in a finished line; a line practised in part is shown as begun. Counted on each of the 335 old lines practised alone: all 335 keep something (before the mend 182); a line finished alone becomes "begun" on 153 of them, because its new line has notes that were never learned. All lines finished stays all lines finished.
- The way back: `lines.kept` holds a copy from before the move; with the switch off everything untouched is exactly as before, and newer practice goes on top. By ear, the last In time takes, From memory and today's plan move too; there only a line that is the same line keeps its place.
- `SONG_MEND`: دمعة حزن nine صول on the low open string; شكواي one name; أحبك ليه أنا مدري four strokes put in. The reading itself stays in the file, the mends stand beside it.
- The words "every note checked against its sound" are gone from the songs: they were not true.
- Checks: count, random there-and-back test, the real app opened with a 948 phone's progress, phone-size pictures, all release checks. Nobody has listened to the 14 corrections; not tested on a real phone.
- Way back: the restore tag before-949, or its switch off.

## Before that: build 2026-12-23.948 (Claude, live since 24 December 2026, 23:14)
- `MAQAM_SURE` on (js/maqam-judge.js, third form). Whole written songs with mistakes, 162: sure and wrong 9, now 2; sure and right 62, now 46. Short cuts, 2,190: sure and wrong 159, now 20; sure and right 162, now 106.
- The written stop line "sure and right not fewer than live" is NOT met. The lead's decision: the owner puts "no wrong maqam" first. The first name shown never changes, and no note changes (14 of 14 uploads in the real page, build 937).
- Rast, Sikah and Huzam are never called sure: they share their notes. A clip that stays on another home for its whole length can still be named wrong.
- Quarter-tone homes (Sikah on مي½♭) are written properly in the label and on the note sheet. No proof on new real songs yet; not tested on a real phone.
- Way back: the restore tag before-948, or its switch off.

## Before that: build 2026-12-23.947 (Claude, live since 24 December 2026, 23:09)
- `EAR_STUDY` (js/ear-exercises.js, js/ear-contour.js; ChatGPT's study of 23 December, built in by Claude): three exercises made from the songs in the app; the first note is given; hints can be turned off per exercise.
- `LESSON_VIEW` (Focus and Moves, a choice in Settings) is in the code and OFF: the owner has not seen it. Its own build later.
- Checks: independent check, all seven repeatable faults mended; joined app looked at on a 390 px screen; all release checks. Not tested on a real phone or with a real oud.
- Way back: the restore tag before-947, or its switch off.

## Before that: build 2026-12-23.946 (Claude, live since 24 December 2026, 22:58)
- The owner, order 261: "after the phrase ends, it should tick 3 times rather than start automatically". `RISHA_LADDER.REST` = 3 (0 = straight on, as in 945). The first note is shown during the ticks ("Ready 1, 2, 3").
- Checks: in the real page at 160 BPM the ticks and the next first stroke came one beat apart, three rounds; unit tests; all release checks. Not tested on a real phone.
- Way back: the restore tag before-946, or its switch off.

## Before that: build 2026-12-23.945 (Claude, live since 24 December 2026, 19:31)
- `DOZAN` (`js/ref-tuning.js`, seven switches): 1 Hz steps; Record my oud, the low-string check of Slowly, the app's oud beside a recording and a second window now follow the set tuning too (the lessons already did). When several open strings agree on another tuning, Slowly asks once in one line.
- Added by the lead: "A = 390" under the lesson's title only when the tuning is not 440.
- Checks: independent check, five faults, four mended, one is a limit; all release checks, 498 unit tests, public files the same. All sounds were made plucks; not tested with a real oud or phone.
- Limits: a song that starts on a fingered note never brings the question; the played لا is 16 cents high at A = 390, cause not known.
- Way back: the restore tag before-945, or its switch off.

## Before that: build 2026-12-23.944 (Claude, live since 24 December 2026, 19:27)
- `SAFE` mends: before another file is chosen the app tries to save the unsaved song again, and asks before giving it up; Tap to update waits; the next start says it if a song was lost by closing.
- Found by the independent check of 941, repeated 2 of 2 times, mended one commit each. All release checks pass, 477 unit tests, public files the same. Not tested on a really full phone.
- Still open, small: after a new build the same file chosen twice makes a second equal song.
- Way back: the restore tag before-944, or its switch off.

## Before that: build 2026-12-23.943 (Claude, live since 24 December 2026, 19:12)
- `SF_CLEAN`: the owner saw 942 on the phone and found it too crowded (order 259). In the lesson, string and finger stand once, in the quiet line under the note, as in ChatGPT's Focus view; the row of notes is names only again. The moving In time lane keeps its labels. A long help sentence (microphone off) is smaller.
- Checks: all release checks pass, 466 unit tests, public files the same, pictures compared with 942 at 390 px. Not checked by an independent agent, not tested by us on a real phone.
- Way back: the restore tag before-943, or `SF_CLEAN` off.

## Before that: build 2026-12-23.942 (Claude, live since 24 December 2026, 18:57)
- `SF_ALL` (`js/notes.js`, `style-sf.css`): string and finger (S1·F1, S1·open) under every note on the listening and playing screens; on by default, one switch in Settings. By ear and Call and response show it only together with the name.
- Checks: all release checks pass, 466 unit tests, update 941 to 942, public files the same. Builder: 699 moving chips and 120 song lines at phone size without overflow; the big note no longer covers the hint line. An independent check was still running at the release. Not tested on a real phone.
- Way back: the restore tag before-942, or `SF_ALL` off.
- Known in 941 (independent check, being mended): a finished song the phone refused to save is lost when another file is chosen, or when the update bar is tapped.

## Before that: build 2026-12-23.941 (Claude, live since 24 December 2026, 18:19)
- New in 941: **uploads are never lost, doubled or silent** (`SAFE`, 17 switches, js/safe.js) and **read faster with the same notes** (`SAME_FAST`). Measured by its builder on the Mac: a 115 s recording 186 s before, 98 s after; 18 of 18 recordings with known notes give the same bytes. Release checks and 460 unit tests pass, the update from 940 too. Not tested: a real phone; the independent check of this lane was still running at release.
- To go back: the SAFE switches one by one, SAME_FAST.ON false, or restore/before-941 (build 940).
- Next: lanes dozan, sf, sixsongs, byear, then the lesson repairs; the free tuner.

## Before it: build 2026-12-23.940 (Claude, live 24 December 2026, 18:00)
- New in 940: **the count to eight in Practice** (`RISHA_LADDER`, js/risha-ladder.js, #/eight): several strokes on every count out, one on every count back; note, string and finger shown. Tested: 70 of 70 page checks in Chromium and WebKit, 219 live strokes with 0 lost, release checks, 400 unit tests, the update from 939. Not tested: a real phone or oud; three maqams' sound. Known: Practice is a little longer on small phones.
- To go back: RISHA_LADDER.ON false or restore/before-940 (build 939).
- Next: S and F labels on every screen, the app listening in the set tuning, By ear exercises (lanes sf, dozan, byear); the free tuner.

## Before it: build 2026-12-23.939 (Claude, live 24 December 2026, 15:55)
- New in 939: **six songs the owner picked take the place of the four older ones** (`SONG_SET.NEW`, js/library.js): شكواي للي يفتهم, أحبك ليه أنا مدري, دمعة حزن, وحشتيني, حب من تحب, يا أهل العشق الحقيقي. Notes only, no recordings. Table and what was left out: `docs/memory/songs-and-audio/songs.md`.
- New in 938 (15:44): **names, strings and finger places agree on every screen; an unsure note shows "?", an unsure maqam says "Possible"** (`SHOW`, js/notes.js).
- Tested 939: every song opened in Listen, Slowly, In time and By ear at phone size, no page errors; a phone that remembered an old song; the release checks, 381 unit tests, the update from 938, public files compared.
- Known limits of 939: the six songs have not been through `tools/verify_version.py`. شكواي is written on ري here, on لا in its video. No real iPhone or iPad, no Safari.
- To go back: SONG_SET.NEW false or restore/before-939 (build 938); SHOW off or restore/before-938 (build 937). Both with tested backups.
- Next: the count-to-eight training (claude/training-1224) as 940.

## Before it: build 2026-12-23.937 (Claude, live 23 December 2026, 22:19)
- New in 937: **a tremolo on an uploaded song is one unbroken run** (js/trem-true.js, TREM_TRIM, on). The finder could glue the single notes before a tremolo, or a neighbour of another pitch, to its front. It is now cut at a hole (over 2.5 strokes) and where another sure note is picked; the longest piece stays, and only if its picks stand in the sound without such a hole. No note changes.
- Tested 937: eleven whole uploads through the page, 1,957 notes identical, three tremolos changed: one now starts where the printed sheet has it (30.18 s, sheet 30.14; before 29.38), two gone, their strokes were written neighbours. 63 tremolos with known strokes: none cut. 12 release checks, 369 unit tests, the update from 936, public files compared.
- Known limit of 937: the hole check would lose 6 of 29 really played tremolos under noise or drums (0 of 34 clean). It only looks at tremolos that were cut; those then show as written notes. The eleven songs were also used to build it, so it has not met an unseen set.
- NOT tested: a real iPhone or iPad.
- To go back: TREM_TRIM.ON false or restore/before-937 (build 936), with a tested backup.

## Before that: builds 2026-12-23.935 and .936 (live 21:52 and 21:58 to 22:19)
- New in 936: **the tuner keeps a fading string's name** (js/tuner.js, RING_UNDER, on). As an upper string fades, the lower ones hum an octave under it, and the tuner took that hum for a new string. A pluck clearly read as the upper note stays that note until the next pick, or a rise of 3 dB.
- New in 935 (21:52): **a tremolo on an uploaded song needs its picks in the sound** (js/trem-true.js, TREM_TRUE, on). A chip could say ×17 where five were played. The picks are counted; under 45 % the notes are shown as written, but only where the counter also hears the ordinary notes around. No note changes.
- Tested 936: a real recording of 8 plucks, string 2 named right 51 -> 100 % and 58 -> 95 % of its ringing; the bench of 1512 plucked pairs: right string 1399 -> 1404, another name shown for over .3 s 309 -> 272, no line worse; 144 quick plucks 96 = 96. Tested 935: 87 tremolos and quick runs with known strokes or by known players, none of the true ones lost; five whole uploads through the page, every note identical, three false tremolos gone. The final form of 935 has not met an unseen set.
- Both: 12 release checks, 364 and 365 unit tests, the update from the version before, public files compared.
- NOT tested: a real iPhone or iPad.
- To go back: RING_UNDER false or restore/before-936 (build 935); TREM_TRUE.ON false or restore/before-935 (build 934), each with a tested backup.

## Before that: build 2026-12-23.934 (live 21:26 to 21:52)
- New: **the tuner listens again when you come back to the app** (js/tuner.js, TUNER_RETURN, on). Leaving the app stops everything first, so the tuner forgot that it was listening: on return it stayed on "Starting…" with no microphone and no button. Also: two starts at once open one microphone, one that arrives paused is asked for again, events of an older one mean nothing.
- Tested with a stand-in microphone in Chromium and WebKit, 33 cases over tuner, lesson, countdown, By ear, tone tool and record-my-oud: 27 pass on 933, 33 on 934; the switch off brings the old fault back. The lost-microphone cases of 933 still pass. 12 release checks, 359 unit tests, the update from 933, public files compared.
- NOT tested: a real iPhone or iPad. What a phone itself does to a microphone in the background cannot be shown with a stand-in.
- To go back: TUNER_RETURN false, or restore/before-934 (build 933), with a tested backup.

## Before that: build 2026-12-23.933 (live 21:02 to 21:26)
- New: **the tuner opens a lost microphone again by itself** (js/tuner.js, MIC_BACK, on). A microphone paused for more than 2.5 s, ended, or silent (nothing at all) for 5 s after it was heard left the tuner deaf without a word. A short pause is waited for. A string chosen by its peg stays chosen.
- Tested with a stand-in microphone, switch off against on, Chromium and WebKit: off, deaf for good in all three; on, back after at most 3.2 / 0.8 / 5.8 s with one microphone open. 12 release checks, 359 unit tests, the update from 932, public files compared.
- NOT tested: a real iPhone or iPad. The lesson's own listener was read, not changed: it opens one microphone, closes it, and waits 2.5 s.
- To go back: MIC_BACK false, or restore/before-933 (build 932), with a tested backup.

## Before that: build 2026-12-23.932 (live 14:54 to 21:02)
- New: **a si or mi that changes its shade inside a song** (js/shade-run.js, SHADE_RUN, on). Before, an upload got one shade of si for the whole song. Now a run of two or more that all sound the other shade is written so there. Names only: no note moves, comes or goes.
- Tested: the app's own page, off against on: one real song 9 notes changed, 9 of 9 agree with a pitch reader the rule does not use; three other songs equal note for note; nothing changed on the saved readings of 29 more recordings. 13 release checks, 359 unit tests, the public files compared, the song uploaded again on the public page: equal to the tested result.
- NOT tested: a real iPhone, Safari, a second song that needs it. It lifts one kind of mistake in few songs, not the accuracy in general.
- Off in the same build: UNSURE_KEEP (js/unsure-keep.js), 3 of 4 checkable notes right, not enough proof.
- On the real page, two well-worn songs: 262 of 293 notes agree with our own library versions (never written 13, wrong name 9, unsure 9), 12 extra. That compares builds; it is NOT the accuracy: the library was made by us from the same recordings, and some "extra" notes look like real strokes it lacks.
- To go back: SHADE_RUN false, or restore/before-932 (build 931), with a tested backup. Songs already uploaded keep their old notes; upload again for the new ones.

## Before that: build 2026-12-23.931 (live 08:34 to 14:54)
- New: **the note editor for uploads** (js/note-edit.js, NOTE_CHANGE, on). A wrong note can get its right name or another octave, be split in two, be called right, or be taken out, with the recording beside the app's notes. The reading is never changed: the edits lie beside it, so "As read" and "Move the song" still have it.
- Tested: 346 unit tests, 35 screens at 4 sizes, 30 data checks between the live build and this one (edit, reload in the middle, move to another key and back, open with the old build again), update 930 to 931, the public site played after publishing. Five planted faults: 5 put right (930: 2).
- NOT tested: a real iPhone, Safari, an upload of a real person edited by a person. In the Xcode copy too (tag ios/web-2026-12-23.931), not on a phone.
- To go back: on one phone localStorage 'oudcoach.noteChange' = 'false'; for all, NOTE_CHANGE false; or restore/before-931 (a git tag; build 930), with a tested backup.

## Before that: build 2026-12-23.930 (live 08:18 to 08:34)
- 929 plus three repairs of cut or covered places, style only (CLIP_1223): the hamza over a song title (4.5 px were cut), the big note name in Listen that stood up to 16 px inside the row above it and hid the count of plucks, and "Skip tuning", cut once a string is heard.
- On phones only; tablets, a phone lying down and videos are as before. On screens of 600 px height or less only the note moves (14 px), nothing under it.
- Checked: room over the note at 375x553, 320x568, 390x664, 390x844 and 430x932, live beside new: 0 lines overlap, nothing slides behind the button that did not before; 13 of 13 release checks, 326 unit tests, the update from 929; the public files are the same as ours.
- Known: names with a flat sign were judged by picture, not measured. NOT tested: a real iPhone, Safari. In the Xcode copy too (tag ios/web-2026-12-23.930), not on a phone.
- To go back: restore/before-930 (a git tag; build 929), with a tested backup. No switch: it is style only.

## Earlier: build 2026-12-23.929 (live on 23 December from 04:46)
- 928 plus one safety repair of the tuner (SURE_STRING and TUNE_THIRD_CHECK in js/tuner.js): a string that is too HIGH is never told to tighten. When two strings fit the sound, the tuner asks "Which string is it?" and a tap on the peg answers.
- What was wrong, in 928 and before: a string more than about a half step too high was taken for its neighbour and heard "Tighten": 97 of 1,120 test plucks. Tapped by hand: never.
- Checked: 0 of 1,120 now (480 of them counted again on the release code); the right string on seven test sounds exactly as before; 13 of 13 release checks, 326 of 326 unit tests, the update from 928; the public files are the same as ours and the public site opens.
- What it costs: a question on 17 of 432 normal plucks (4 %), all on an oud with صول فا as strings 5 and 6.
- NOT tested: a real iPhone, a real microphone. In the Xcode copy too (tag ios/web-2026-12-23.929), not on a phone.
- To go back: restore/before-929 (a git tag; build 928), with a tested backup; or the two switches false.

## Earlier: build 2026-12-23.928 (live on 23 December from 00:50)
- 927 plus three repairs, each with its own switch: a line of a song keeps at least one note (LAST_NOTE in js/note-edit.js), Listen plays the line that is on the screen (SAME_LINES in js/library.js), and a first screen that breaks no longer keeps the app from starting (SAFE_START in js/app.js).
- What was wrong in 927: taking every note out of a line in Edit notes stopped the app from starting again; in a song with a line of unsure notes only, Listen played another line from there on.
- Checked: 13 of 13 release checks (`node tools/ci/fit.mjs`), 321 of 321 unit tests, the update from 927 with a saved song; the sound itself recorded, 927 wrong on lines 2 to 4, 928 right; the crash repeated in this Mac's own Safari engine and on the public site: 927 does not start, 928 does.
- NOT tested: a real iPhone or iPad, Listen's sound in Safari. Known: the notes of a wholly unsure line are now heard at the end of the line before it. Xcode NOT synced (on hold).
- To go back: restore/before-928 (a git tag; build 927), with a tested backup; or the three switches false. Every version and its way back: `docs/memory/logs/versions.md`.

## Earlier: build 2026-12-22.927 (live on 22 December from about 19:23)
- 926 plus Antigravity's tuner fix, made safer: an oud tuned a whole step low is offered as it is (A = 392 or 400 Hz, also in Settings) instead of a wrong string shown as right; two strings of a pair 13 to 35 cents apart get "Strings don't match", which stays until the pair rings clean for a second.
- Checked on 162 real plucks: no false warning on an untouched pluck; whole step low, wrong string shown green 17 -> 10 of 84; of pairs 20 to 25 cents apart about one in three is caught per pluck (a miss is what 926 did). Both switches (TUNE_HALF_CHECK, TUNE_PAIR_BEAT in js/tuner.js) off = 926 in every frame.
- 314 of 314 unit tests, docs, release and offline update checks, Chromium at three sizes with real plucks as the microphone, the public site opened.
- NOT tested: a real iPhone or iPad, the Safari engine. Known and older than this build: after a pluck of the high صول the tuner can jump to string 5 and tick it. Xcode NOT synced (on hold).
- To go back: restore/before-927 (a git tag; build 926), with a tested backup.

## Earlier: build 2026-12-22.926 (live on 22 December from about 07:45)
- 925 plus the new look the owner chose (DESIGN_1222 in js/app.js: WELCOME, START, SONG): the first screen with the answers low and no grey button, a Start here card on Songs until a line is learned, larger notes on a song page and the note that sounds turns gold.
- Checked: 307 of 307 unit tests, release check, docs check, the offline update test, the smoke test, the first questions tapped through to Today beside build 925 (the same steps), phone and iPad sizes, the public site opened on a phone size.
- NOT tested: a real iPhone or iPad, the Safari engine. Xcode NOT synced (on hold).
- To go back: restore/before-926 (a git tag; build 925), with a backup of every branch; or DESIGN_1222 all false.

## Earlier: build 2026-12-22.925 (live on 22 December from about 07:35)
- 924 plus OLD_UPLOADS_SAFE (js/keep-data.js), the owner's yes: the one-time cleanup of old uploads (build 2026-12-11.70) ran again on every start when its flag could not be saved (a full phone) and deleted new songs with their recordings. Now the flag is saved first, nothing is removed when that fails, and only songs surely older than that build go.
- Checked in a browser with a saved song, two starts each: full phone, new song: 924 GONE, 925 still there; an old song on a normal phone is still cleaned up. 307 of 307 unit tests, release check, docs check, the offline update test, the smoke test. The public site serves 925.
- For a few minutes before it, main held the same code with the switch off under the number 924 (a push that should have waited for a refused commit). No effect on phones.
- NOT tested: a real iPhone or iPad, the Safari engine. Xcode NOT synced (on hold).
- To go back: restore/before-925 (a git tag; build 924), with a backup of every branch; or OLD_UPLOADS_SAFE.ON = false.

## Earlier: build 2026-12-19.924 (live from 19 December, 20:53, to 22 December)
- 923 plus TUNE_QUICK (js/tuner.js): the tuner's verdict (in tune / tighten / loosen) comes after about 0.2 s instead of 0.4 s. Measured with a WAV as the mic: test plucks 0.39-0.41 -> 0.17-0.20 s; his own recorded plucks (an open-string drill): verdicts before the next pluck 15 -> 28 of 38, median error 4.1 -> 3.5 cents. The 3-cent green and the pair check are unchanged.
- Checked: 299 of 299 unit tests, release check, docs check, the offline update test, an update from the real 923 files, the upload review, the smoke test, a walk at 390 px. The public site serves 924.
- NOT tested: a real iPhone or iPad (the native fixes, the octave check and keep solo need one), the Safari engine.
- To go back: restore/before-924 (a git tag; build 923), with a backup of every branch; or TUNE_QUICK = false. Earlier: restore/before-923 to -908.

## Earlier: build 2026-12-19.923 (live on 19 December until 20:53)
- 922 plus RHYTHM (js/rhythm.js) and STROKES_OUT (the reading gives every stroke's time): an upload's إيقاع (عربي, مقسوم, نقازي, the five-stroke risha) read from the cycle of its strokes, saved with the song and shown on its page only when sure (the cycle must hold across the recording). Measured: دمعة حزن عربي, هبت رياح الصيف نقازي, the tremolo clip and a teacher's free playing not sure, a built near-even case not sure (never sure-and-wrong). The reading's notes are unchanged: the certain real songs 213 of 244, اعبر 141, identical.
- Checked: 299 of 299 unit tests, release check, docs check, the offline update test, an update from the real 922 files, a real-page upload of دمعة حزن (saved: إيقاع عربي, sure), the upload review, the smoke test, a walk at 390 px. The public site serves 923.
- NOT tested: a real iPhone or iPad (the native fixes, the octave check and keep solo need one), the Safari engine.
- To go back: restore/before-923 (a git tag; build 922), with a backup of every branch; or RHYTHM.ON = false. Earlier: restore/before-922 to -908.

## Earlier: build 2026-12-19.922 (live on 19 December until 17:25)
- 921 plus EXPRESSIVE (js/study.js ASTRA): Astra's expressive pluck sound (sound C: each pluck's attack and level vary, so repeats do not sound alike) for everyone. He heard A (today) against B on دمعة حزن: "astra is better apply it". Only what is played changes; The Ear renders without it, so the reading is unchanged (the certain real songs read the same).
- The iPhone project (Oud Team/iOS, private) also got Astra's native Swift fixes from its Studio 906 copies, never merged before: the Core ML models released between stages and on errors, a safer page-to-native bridge (format, 5-minute cap, chunk size, a stale session cleared after a reload), keepSolo (iOS commit 8433d5c); simulator build passed.
- Checked: 299 of 299 unit tests, release check, docs check, the offline update test, an update from the real 921 files, the upload review, the smoke test, a walk at 390 px. The public site serves 922.
- NOT tested: a real iPhone or iPad (the native fixes, the octave check and keep solo need one), the Safari engine.
- To go back: restore/before-922 (a git tag; build 921), with a backup of every branch; or ASTRA.EXPRESSIVE = false. Earlier: restore/before-921 to -908.

## Earlier: build 2026-12-19.921 (live on 19 December until 15:49)
- 920 plus SIMPLE_XN (js/library.js): Simple mode keeps a playable run of the same note (strokes 0.12-0.5 s apart) so the lesson shows it as one chip ×N; on the teacher's دمعة حزن it keeps 147 of 161 main notes (125 before; 6 never played), adds none. And END_CUE (js/study.js ASTRA): the TikTok end sound of an upload is skipped for everyone (Astra's trial): through the real page the دمعة حزن upload loses 2 false notes after the song's end, no real note lost; حب من تحب Player 1 unchanged.
- Checked: 299 of 299 unit tests, release check, docs check, the offline update test, an update from the real 920 files, the upload review, the smoke test, a walk at 390 px. The public site serves 920. Xcode copy synced and built.
- NOT tested: a real iPhone or iPad, the Safari engine.
- To go back: restore/before-921 (a git tag; build 920), with a backup of every branch; or a feature's ASTRA switch. Earlier: restore/before-920 to -908.

## Earlier: build 2026-12-19.920 (live on 19 December until 15:36)
- 919 plus ASTRA_FEATURES (js/study.js): four of Astra's Studio features for everyone, each its own switch: song search on Songs, speeds 50/60/75/100 on a song's real recording (0.6 also in lessons), Phrase loop (Practice and lessons), One note apart (Practice). Astra's other trials stay behind the preview link until measured (list: the team folder's HANDOVER/20).
- Checked: 299 of 299 unit tests, release check, docs check, the offline update test, an update from the real 919 files, the upload review, the smoke test, a walk at 390 px; the four features open without the link at 390 x 844, no error. The public site serves 920. Xcode copy synced and built.
- NOT tested: a real iPhone or iPad, the Safari engine.
- To go back: restore/before-920 (a git tag; build 919), with a backup of every branch; or a feature's ASTRA switch. Earlier: restore/before-919 to -908.

## Earlier: build 2026-12-19.919 (live on 19 December until 15:20)
- 918 plus LOOKS (js/study.js): Astra's two looks, Recital (dark, the default, his favourite) and Songbook (light), are a normal choice for everyone in Settings > Appearance (with Classic), saved on the device. They were in the app since build 908 but opened only by a preview link; that link alone still opens Astra's private trials (list: the team folder's HANDOVER/20).
- Checked: 299 of 299 unit tests, release check, docs check, the offline update test, an update from the real 918 files (it comes up in Recital, offline too), the upload review, the smoke test, a walk at 390 px; 8 screens x 3 looks at 390 x 844: no error, nothing too wide; Settings and the pace screen scroll in all three looks, Classic included (not new). The public site serves 919.
- NOT tested: a real iPhone or iPad, the Safari engine. Not finished (Astra's point 10): menus, Practice, Settings and the upload screen in the new looks, Astra's 19 style faults, the no-scroll rule on Settings and the pace screen.
- To go back: restore/before-919 (a git tag; build 918), with a backup of every branch. Or LOOKS.ON = false. Earlier: restore/before-918 to -908.

## Earlier: build 2026-12-19.918 (live on 19 December until 15:12)
- 917 plus (1) the key and the maqam on an oud tuned far down (Builder 17, fix/lowtune): KEY_WITNESS.TUNE_RANGE (the open strings only where an oud can be tuned, -3.6 to +1; steady measured against the recording's own pressed notes; a steady low course under the neck's reach counts as an open string), MAQAM_STEP (a Kurd name whose measured second step is 1.1 or more is Bayati, Kurd beside it, not sure below 1.4) and MAQAM_STEP_SPELL (in Bayati or Saba, a written plain second measured 1.1-1.75 above the home gets the half-flat name); (2) the cleaned pluck bank bank-v2 (Builder 18; every pluck clean, still his oud; the owner approved it).
- Measured: the teacher's دمعة حزن (an oud 3 half steps low) from "Kurd on mi, sure" to Bayati on sol (or Kurd, not sure), about 3 half steps low, his main notes by name 16 to 65 of 65; key witness hard card 9 to 10 of 10; maqam exam tune half 28 to 31 right; open exam dev maqam 25 to 26 of 38; made-held sure-right 265 to 301, wrong sure 78 to 42, tremolo spans 19 to 23 of 38; made-dev, the certain real songs, اعبر and the tremolo exam identical; no new sure-wrong maqam (judge: exam/lowtune/judge.md; the lead's run with all three: judge3). Plucks: 66 of 66 pass the buzz bars (44 before).
- Checked: 299 of 299 unit tests, release check, docs check, the offline update test, an update from the real 917 files (the new bank cached, the old revs gone), the upload review, the smoke test, a walk at 390 px; the public site serves 918.
- NOT tested: a real iPhone or iPad, the Safari engine; the page uploads of دمعة حزن and شكواي against the videos (the owner: later). Watch: انتحل (hard card) still sure-wrong (Nahawand on re now, truth Bayati on La); the 1.1 edge of MAQAM_STEP is untested on held-out data.
- To go back: restore/before-918 (a git tag; main at a3e22d3, build 917), with a backup of every branch restored once. Earlier: restore/before-917 to -908.

## Earlier: build 2026-12-19.917 (live on 19 December until 14:38)
- 916 plus the refined فا (the owner's order of 19 December): Astra's mix bank of 16 December in media/plucks (encoded like the live bank, plucks.json unchanged) and MIX_TONE ON in js/plucks.js (leveller ratio 1.5, peaking 3300 Hz -0.4 dB): the 192 Hz second tone on the rough فا takes is 10-12 dB lower; other strings -0.2 to -0.9 dB, 2-3 dB softer above 2 kHz, steady hiss about 15 dB lower. The Ear's bank (media/plucks/ear/) is unchanged: every benchmark reading identical with and without it.
- UNSURE_WITNESS (Builder 16) is merged but OFF: on the fast benchmark it made 101 / 35 / 4 right heard-only notes sure with missed, wrong and extra unchanged, but through the real page (The Ear Pass) حب من تحب Player 1 got one more sure-wrong note (sol at 11.45 s written low sol). Next: keep low-octave twins of a sure note unsure, and judge through the page.
- Checked: release check, docs check, 290 of 290 unit tests, the offline update test, an update from the real 916 files (the new bank cached, the old one gone), the upload review, the smoke test, a walk at 390 px; clip 2 and Player 1 notes identical to 916; the public site serves 917.
- NOT tested: a real iPhone or iPad, the Safari engine.
- To go back: restore/before-917 (a git tag; main at 0bd0132, build 916), with a backup of every branch restored once. Earlier: restore/before-916 to -908.

## Earlier: build 2026-12-19.916 (live on 19 December until 13:34)
- 915 plus TREM_PERIOD with NAME on (Builder 15, js/trem-period.js): a tremolo's stroke rate read from the whole passage (two treble bands, autocorrelation), so a quiet pick click or a course partner no longer hides or doubles it; runs of 3+ notes at 9.5-22 strokes a second become a span; the strict rule keeps a fast passage under a drum or voice; a rhythmic risha's regular groups are split; a span and its notes take the name of the span's own measured pitch when it beats the written one by 3 dB. Merged as ad78ba6 (release/916, fast-forward).
- Measured (fast benchmark, after-list): tremolo spans dev 19 to 21 of 27 (false 7 to 8), held 14 to 19 of 38 (false 9 to 8); held right and sure 256 to 265, heard-only right 132 to 142, WRONG 251 to 232, missed and extra unchanged; dev notes identical; certain real songs 213 of 244 unchanged; tremolo exam 34 of 34; the owner's clip 2: 43 to 52 spans, the 11.2-16.5 s train split into six risha groups; حب من تحب Player 1 identical OFF and ON.
- Checked: release check, docs check, 286 of 286 unit tests, the offline update test, an update from the real 915 files, the upload review test, the smoke test, a walk at 390 px; the public site serves 916.
- NOT tested: a real iPhone or iPad, the Safari engine. Open: NAME's one rename on clip 2 (doL to laL at 28.6 s) has no truth; split groups keep the parent train's start and gains list (playback did not fail).
- To go back: restore/before-916 (a git tag; main at 107656e, build 915), with a backup of every branch restored once. Earlier: restore/before-915 to -908.

## Earlier: build 2026-12-19.915 (live on 19 December until 10:54)
- 914 plus: TREM_EVIDENCE on (Builder 13, fix/trem: in drum or voice recordings a tremolo the strict rule would drop is kept when 4+ notes of its note are written and the sound has 6 stroke attacks in 0.6 s on its pitch, none on a drum hit); "Check tuning" in Record my oud works (it had failed since 26 November); proper microphone error words and a dropped mic caught in Coaching tools and Right hand; five small fixes (opening the tuner no longer ticks "Tune your oud"; the iPad lesson's mic error wraps; three more); WIT_LOO and EAR_ROWS_FAST on (speed, identical results). The five fixes come from an outside review checked by an analyst (patches applied cleanly). Merged as da6dd4d (release/915, fast-forward).
- Measured: tremolo spans found 18 to 19 of 27 (false 7) and 2 to 14 of 38 (false 5 to 9) on the fast benchmark; notes identical on both halves; certain real songs 213 of 244 unchanged; tremolo exam 34 of 34. WIT_LOO same reading on 3 recordings; EAR_ROWS_FAST a 3-minute page upload SHA-256 identical OFF and ON (206.5 to 192.4 s). Check tuning (Chromium, made plucks of string 4): 914 failed with an error; 915 reads "لا S4 · A2" and "✓ In tune".
- Checked: release check, docs check, 279 of 279 unit tests, the offline update test, an update from the real 914 files, the upload review test, the smoke test, a walk at 390 px over 9 screens, the owner's tremolo clip through the page; the public site serves 915.
- NOT tested: a real iPhone or iPad, the Safari engine; a mic that drops; the mute while the app plays; Check tuning with real plucks or on the other five strings.
- To go back: restore/before-915 (a git tag; main at 60189b3, build 914), with a backup of every branch restored once. Earlier: restore/before-914 to -908.

## Earlier: build 2026-12-19.914 (live on 19 December until 07:16)
- 913 plus five switches, all on. KEY_WITNESS.SPAN_MIDI: a LIVE BUG fixed: when the key witness moved the key it renamed each tremolo span but kept its old pitch number, which The Ear, the library and playback read. LATE_STROKES (js/late-strokes.js): missed fast strokes added after the reading, each named only when three readings of its own sound agree, with a drum-hit guard. LONG_OPT: the reader 5 to 10 % faster with identical results. UP_RESAMPLE_WORKER and UP_BANK_LATE (js/my-songs.js, js/resample.js): the copies of a long recording are made in the reader's worker and the pluck sounds load after the reading, so the page no longer freezes. Merged from fix/strokes, fix/memory and fix/speed on release/914 (fast-forward to d902685).
- Measured (fast benchmark with the after-list): first half sure-right 447 to 458, missed 326 to 315; held-out half 247 to 256, missed 439 to 430; wrong and extra notes unchanged on both halves; tremolo spans found 12 to 18 of 27 (false 13 to 7) and 0 to 2 of 38 (false 7 to 5); certain real songs 213 of 244 unchanged; tremolo exam 34 of 34; اعبر strokes 140 to 141. LONG_OPT: same reading on 3 recordings. A 3-minute upload through the page gives the same result byte for byte with the memory switches on (SHA-256 equal); its peak memory 539 to 515 MiB and its longest freeze 570 to 225 ms (Chromium on the Mac).
- Checked: release check, docs check, 279 of 279 unit tests, the offline update test, an update from the real 913 files, the upload review test, the smoke test, a walk at 390 px, the owner's tremolo clip through the page; the public site serves 914.
- NOT tested: a real iPhone or iPad, the Safari engine; the 5-minute upload was still being measured at release.
- Still short of the 90 % goal: most fast-run and tremolo strokes are still missed; tremolo spans on recordings with a drum or voice are removed by a strict rule (the next work).
- To go back: restore/before-914 (a git tag; main at 2f69436, build 913), with a backup of every branch restored once. Earlier: restore/before-913 to -908.

## Earlier: build 2026-12-19.913 (live on 19 December until 05:39)
- 912 plus two switches, both on. KEY_WITNESS.UP_PROOF (js/key-witness.js, Builder 11): when the reader's key check (KEY_ON in readTuning) tunes the oud UP, the move is undone unless the open strings agree (the tune's real high notes on strings 1 and 2 are missing from the key list that check uses, so a low-tuned oud looked in tune). OUD_CHECK.TWO (js/upload-analyze.js, Builder 10): a real oud under a hand drum and soft singing is no longer refused as "not oud" when two pitch readers agree on 30 % or more of picks. Merged from fix/lowkey and fix/clips a3c472b on release/913 (fast-forward to 3286887).
- Measured: the fast benchmark (made pieces from his real plucks, exact truth): first half right and sure 215 to 419, wrong but sure 220 to 16; held-out half 106 to 249, wrong but sure 214 to 71; missed and extra notes unchanged; low-tuned made pieces in the right key 0 to 3 of 4. Real recordings: 0 false moves (حب من تحب, شكواي, اعبر, محتار 3 and 4 identical); the certain real songs 209 of 244 identical; tremolo exam 34 of 34. The owner's hard drum clip, refused by 912, now makes a song (Ajam on si-flat or Kurd on re, not sure; oud 2.3 half steps low). Noise, pure tones, a drum alone, a voice alone and a percussion track are still refused.
- Checked: release check, docs check, 251 of 251 unit tests, the offline update test, an update from the real 912 files, the upload review test, the smoke test, a walk at 390 px; the public site serves 913.
- NOT tested: a real iPhone or iPad, the Safari engine; the full exam cards were not re-run for the release (the builders' runs were relied on).
- Still short of the 90 % goal: on made fast pieces most fast-run and tremolo strokes are MISSED (the next work).
- To go back: restore/before-913 (a git tag; main at e59e575, build 912), with a backup of every branch restored once. Earlier: restore/before-912, -911, -910, -909, -908.

## Earlier: build 2026-12-18.912 (live 18 December until 19 December 02:46)
- 19 December (night), docs only, no build: AGENTS.md no longer calls the حب إيه player-4 version perfect (owner: not a truth); AGENTS.md points every agent to the START HERE page in the team folder.
- 911 plus the key witness KEY_WITNESS, switched on (js/key-witness.js; FIRST stays off): on the reader's FINAL notes it finds the open strings by how steady their pitch is and the move that puts them on the open strings (guards: neck reach, no oud more than 3.6 half steps low, the tune's middle note not below ري); a move renames the finished reading, and the maqam namer then names the moved notes again (the judge's interplay fix), so the page and the namer agree. The tuning step shows the witness's own words after a move ("his oud sounds about 1 half step low; ... string 1 may be فا"). The lab's `tools/lab/exam/dependencies.mjs` now counts js/maqam-name.js and js/key-witness.js. Merged from judge/key-on-910 on release/912 (fast-forward to 609e1cb).
- Why: the owner: "no manual key": the app must find the key itself. Judged independently (OFF against ON, each recording in its own process): شكواي notes right 1 to 247 of 276, maqam Bayati on re (right key; before: Bayati on sol, sure, in the wrong key); اعبر Saba on la (right key), strokes 140 of 161 unchanged; حب من تحب, محتار 3 and 4 identical with no move; the open exam's dev half (72 readings) identical in every field; tremolo exam 34 of 34; 0 false moves. On 912 with MAQAM_REST the two moved recordings are named "not sure" (they do not end on their home with two phrase ends). The witness costs about 1.2 ms a note (0.6 s on a 3-minute recording).
- Checked: release check, docs check, 241 of 241 unit tests, the offline update test, an update from the real 911 files, the upload review test, the smoke test, a walk at 390 px, page uploads of شكواي (normal and private trial) and حب من تحب with no error; the maqam exam equals 911. The public site serves 912 with KEY_WITNESS on.
- NOT tested: a real iPhone or iPad, the Safari engine; the other six hard recordings end to end with the switch on; the saved-songs exam.
- To go back: restore/before-912 (a git tag; main at 134f262, build 911), with a backup of every branch restored once. Earlier: restore/before-911, -910, -909, -908.

## Earlier: build 2026-12-18.911 (live on 18 December 2026 until 23:17)
- 910 plus two maqam switches, both on: MAQAM_REST (a name the tune does not come to rest on is never shown as sure) and MAQAM_UPPER (a Nahawand name on a clip that plays almost nothing below its home is never sure, and Bayati a fourth below is named beside it). They only lower sureness or add a second name: no first name changed on any of the 130 exam items, on the real 16 or on the made 24; notes, levels and tuning identical. Merged from fix/maqam ee03491 on release/911 (fast-forward to b41e34c). MAQAM_JINS, MAQAM_DIR, MAQAM_SIKAH and MAQAM_SPELL stay off.
- Why: the lead measured live 910 on 54 made melodies of all eight maqams in the owner's video: "sure and wrong" 9 (mostly Sikah and Rast tunes). 911: 0. Real exam unchanged in what is right (tune half 28 of 39, held-out 25 of 36; "sure and wrong" 2 and 0; the 2 are copies of the teacher's انتحل, truth doubtful); fewer names shown as sure (held-out 12 to 8), and the truth is the second name on 8 held-out items (was 1).
- Checked: release check, docs check, 227 of 227 unit tests, the offline update test, an update from the real 910 files, the upload review test, the smoke test, a walk at 390 px; the page shows "first guess" and "or this one" in normal mode and in the private trial (screenshots: Support/State/release-911 in the team folder). The public site serves 911 with both switches on.
- NOT tested: a real iPhone or iPad, the Safari engine; no real Rast, Sikah, Nahawand, Ajam or Saba recording with a known maqam exists yet.
- To go back: restore/before-911 (a git tag; main at 3ff9ba5, build 910), with a backup of every branch restored once. Earlier: restore/before-910, restore/before-909, restore/before-908.

## Earlier: build 2026-12-18.910 (live on 18 December 2026 until 19:44)
- 909 plus the maqam namer MAQAM_NAME, switched on (js/maqam-name.js): the maqam is named from each note's measured pitch and from where the tune rests, among the maqams that fit; the reader's own name stays first unless clearly beaten; when two names stay close it shows "X or Y" and is not sure. Notes, levels and tuning are untouched (identical OFF against ON on three recordings, each read in a fresh process). MAQAM_SPELL stays off. Merged as a466492 (release branch release/910, fast-forward).
- Why: the owner, 18 December: "we need to find a maqam fix high priority". Measured: real recordings with a truth named right 9 of 16 by the reader alone, 12 of 16 with the namer; the hard card's maqam family 4 to 9 of 11; Builder 8's exam (75 items, split written first): tune half 19 to 28 right, held-out half 16 to 25, "sure and wrong" on the held-out half 0. The one "sure and wrong" left anywhere is the teacher's انتحل, whose measured second step (0.95 half steps) says كرد where its sheet says بياتي: truth doubtful.
- Also in 910: no repeated "X or X" label (two Nahawand scales under one name); a not-sure name stays not sure even with no second name (`makeSong` in js/my-songs.js takes the namer's own sureness); the private trial keeps the namer's name instead of overwriting it.
- Checked: release check, docs check, 214 of 214 unit tests, the offline update test, an update from the real 909 files (Tap to update, a saved take and a setting survive, it opens offline as 910 with js/maqam-name.js cached), the upload review test, the smoke test (16 screens online, 4 offline), a walk at 390 px with no error; the page shows the namer's name in normal mode and in the private trial (screenshots in the team folder, Support/State/release-910). The public site serves 910 (`version.json`, `sw.js`, `js/maqam-name.js` with ON true).
- NOT tested: a real iPhone or iPad, the Safari engine (Chromium only on this Mac).
- To go back: restore/before-910 (a git tag; main at 76209bb, build 909), with a backup of every branch restored once into an empty folder. Earlier: restore/before-909, restore/before-908.

## Earlier: build 2026-12-18.909 (live from 13:12 to 19:14 on 18 December 2026)
- 908 plus two switches, both on: UPLOAD_RESUME (each finished step of an upload is kept on the phone for the same sound, build and options; choosing the same recording again goes on from the last finished step; one recording, one day) and READ_MEMO (the reader 7 to 20 % faster; 11 of 11 readings exactly the same). Merged as 90a6a48.
- Checked by the lead: an interrupted 3-minute upload gave the very same 888 notes in 78 s instead of 295 s; a resumed upload in a new browser process peaks at 514 / 531 MiB against 571 / 529 normal (the 841 MiB once seen was the stopped page still held after a reload in the same process); the update from 908 keeps a saved take and a setting and opens offline; 197 of 197 unit tests; five screens at phone size with no error; the public site serves 909.
- Read by the old reader (2026-12-14.4) and by 908, the openings of three of the owner's recordings give exactly the same notes and maqam (168, 138 and 79 notes): between those builds the reading did not change on them.
- NOT tested: a real iPhone or iPad (whether a long upload now finishes there), the Safari engine, a real stop by the phone.
- To go back: restore/before-909 (a git tag; main at 5358b28, build 908), with a tested backup. Earlier: restore/before-908.
- The iPhone app's Xcode project (kept outside this repo, with its own git since 18 December) was synced to 909 after the owner's yes.

## Earlier: build 2026-12-18.908 (live from 08:32 to 13:12 on 18 December 2026)
- The newer app from the upload-memory branch (Codex's upload-memory work and build 906/907, plus near-key reading) merged to main as ca12a39 and checked at the public site: `version.json`, `sw.js` and `js/app.js` all say 908; four screens opened at phone size with no page error.
- Against live 2026-12-14.4 (dev half; table in the log entry "Release checks for 2026-12-18.908"): every open-exam card the same, tremolo exam 33 to 34 of 34, saved-songs exam the same or higher, Slowly and In time on حب إيه Player 4 the same. 193 of 193 unit tests. Update from the real .4 files: Tap to update shows, the tap loads 908, a saved take and a setting survive, it opens offline.
- Switches: NEAR_KEY on. OFF (tried, not good enough, kept for later): DOUBLED, MAQAM_HOME, HOME_SOUND (and HOME_SOUND.QUIET), REPICK. The key witness is a lab tool only.
- NOT tested: a real iPhone or iPad (mic, playback, home-screen install), the Safari engine (not installed on the test Mac), the sealed half of the exam, the Xcode copy.
- To go back: tag restore/before-908 (a git tag) (main at fb67e57, build 2026-12-14.4); a tested backup of every branch is in the team's State/backups folder (2026-12-18-before-908).

## Earlier: build 2026-12-14.4 (live until 18 December 2026; note added 2026-12-17, Claude, from the log's summary; nothing re-tested)
- Builds 2026-12-14.1 to .4 (Antigravity, 15 December): less echo and fewer extra notes in uploads, guards for the maqam and tremolos, a check by the iOS model. Reported by Antigravity: 111 of 111 unit tests, tremolo exam 33 of 34. The full exam cards for .4 have not been run.
- Known fault in .4: on متشابهة بالدور it lost 2 right notes (89 to 87 of 90) and 2 of 3 tremolos.
- Codex has newer app work on its own local branch named oud-upload-memory (build label 2026-12-17.907): partly uncommitted, not merged, not live. Do not edit it while Codex is working there. (Correction 2026-12-18, Claude: that work was committed, brought to build 2026-12-18.908 and is live now; see the section above.)

## Build 2026-12-13.28 (Claude, live: guided Your song is ready; music motion; clean 9:16 capture view ?tiktok=1&play=1 (also after the hash). Earlier: solid Stop icon, pencil icon; synced to the iOS app. Earlier: tab headers clear of the iPhone status bar; Move the song in Song options. .22-.25 Antigravity: upload extras, CoreML hook for the iOS app, Simple. .21 Claude: note sheet preview + Save or share for iPhone, cleaner layout; .19-.20 Antigravity: the pluck sound (OUD_NATURAL v4), upload start-thump and octave-tie fixes. Lead STOPPED at weekly 77-80% on 14 Dec: next = the parked list below, Antigravity's audit items 7-13 (private mailbox Handled/2026-12-13-audit-brief-build-15.md), RC10, js/notes.js maqamLabel names any Mi as مي½♭. .18 Claude: last recheck items RC12-RC15; .14-.17 Antigravity: upload and Simple and the pluck sound; .13 Claude: Download note sheet in Song options, a clean PNG per song, pages when long; Chromium only. .12 Antigravity: drum-backed upload fix. .11 Claude: recheck fixes RC1-RC9, RC11 on the lesson, By ear, tuner and risha trainer; Chromium only. Before it, .10 Antigravity: real-video audit fix — drops -11.5 dB start-of-file decoder clicks in START_QUIET_DROP and rebases cleanly to the first real pluck, 0/72 dev loss. Earlier .9 ORN_LEADIN + classifyLiveFrame; .8 recognizable Simple; .7 extra-note pass + oud-gate; .6 Claude deep review fixes)
Nothing since 2026-11-22 has been tried on the owner's iPhone except his takes. Each build's details: the log.

## What is live, by area
- **Lessons (Slowly / In time):** hands-free from Practice line (.70); In time shows each repeated pick as its own chip (.70); playback loops wait 1 s (.70); Loop restarts give 1 s for the notes to reach the line (.69); joins are chips between the lines (.69); short advice (6 words), amber near misses, one red ✗ per note, stuck note plays itself,
  "Tune string N" when an open string sits off, "Check X in the tuner" when a finger sits off, Mi♭/Mi♮ for half-flat
  مي named; Loop goes faster after a clean take; Abu Rami's three checks after a take.
- **Tuner:** green within 3 cents on the settled reading; each course string by string; octave check; A = 415-440;
  "Any note" (nearest note of the song, cents, string, finger); "Hear string N" plays the target.
- **Upload:** exam dev made RIGHT 96.5%, added 2, real 92.1% (.61, about 27% faster); asks for a name (empty box, suggestion as hint); Moments to check have Keep / Remove on his uploads (.68); how sure in tiles;
  time left; too-big file refused plainly. Analyzer changes are judged by the exam (`tools/lab/exam/README.md`).
- **Songs:** حب إيه Main = Player 4 (owner: "perfect"; ask before changing), أحب الليل, حب من تحب, first tunes,
  maqam scales (Bayati on صول too). Song data only by `docs/memory/songs-and-audio/song-standard.md`.
- **Sound:** his own plucks (`media/plucks/`, AAC since .61, strings 1-4 only; low strings are shifted copies).
- **Design:** welcome asks 5/6 strings; a11y pass done (44 pt targets, contrast > 4.5, Reduce Motion, link preview).

## Open
- Owner's iPhone: nothing new tested on it. Bead oud-5ar.
- Low صول pluck (CC0, Freesound 172682): needs the owner's Freesound sign-in to download.
- Tremolo exam 21/34 strict, 25/34 octave-free: the made exam's low strings lack a real low-string sound.
- Abu Rami's rhythm patterns 1-2: timing must be heard first (TODO).
- See `TODO.md` and `bd ready` for the rest.

## Earlier state, build by build (kept in full)

## Build 2026-12-11.57 (Claude, live: Reduce Motion; .56 review fixes; .55 Repeat line; .54 takes by day; .53 link preview; .52 Next line 15 px; .51 welcome asks strings; .50 bigger risha strokes; .49 tuner plays its note; .48 design tidy; .47 upload asks for a name; .46 review fixes; .45 bigger speed buttons; .44 finger check after In time; .43 Mi♭ for half-flat مي is named; .42 lesson offers a finger check in the tuner; .41 tuner reads any note of the song; .40 name an upload, too-big file says so; .39 upload says how sure; .38 fourth review fixes; .37 Read again checks first; .36 upload time left + awake; .35 Tune button after In time; .34 third review fixes; .33 song page marks hard notes; .32 risha rung on the tile; .31 Practice opens for your song; .30 exercise -> your song; .29 exercise lines open; .28 second review fixes; .27 tune first after In time; .26 tuner tunes each course string by string; .25 hands-free line change; .24 soft ticks in a slow count-in; .23 In time waits before red; .22 Slowly stuck/tune fixes, Bayati on صول; .21 review fixes; .20 Spacing says tune first; .19 week row off Home; .18 stuck note plays itself; .17 Songs Continue button; .16 In time beat pulse + amber near miss; .15 mic stays open from Slowly into In time; .14 tuner judged on the settled note + clearer lesson advice + upload fixes)
- **.14:** tuner green within 3 cents on the settled reading, amber "almost" to 10, zoomed needle; lesson advice in 6
  words, 22 px, no note jump; a flat open string after a Slowly take -> "Tune string N ›"; upload: low octave-slip twins
  and ringing open strings in fast runs dropped, a tremolo no longer reaches into a run (exam: right equal, added down).
- **.4-.9 on main:** line sheet B (whole line in small chips under the note, fast notes boxed), Abu Rami's three checks after a take (spacing, timing, phrase), octave check in the tuner, marked neck (half-step lines), ثلاثية and قرار وجواب risha steps, sing-the-names hint; .10 days in a row on Today; .11 tuning pitch A = 415/420 (tuner offers it, lessons follow) and Slowly no longer blames a false reading before a pick or a repeat of the last right note; .12 In time below full speed follows his own tempo (his takes: on time 0% at 40% because he played evenly at ~75%); .13 half-flat signs on every note (مي½♭, لا½♭) and the FAST box only for runs fast for that song. Short tests PASS; not on his iPhone. Left: TODO.md "Abu Rami's method" and Wait for me ignoring ringing.
## Build 2026-12-08.5 (Antigravity, Round 11 clean tremolo join + crisp 25 ms finger-lift + extended octave & witness-confirmed Ear promotion)
- **.5 Clean tremolo joins & 25 ms finger-lift (`js/plucks.js`) + extended `OCT_MELODY_FIT` & witness-confirmed `EAR_REFINE` promotion (`js/ear.js`)**: removes `TREM_JOIN` midpoint hole-filling, non-flow 3-point gain smoothing, and `keepFirst` `trem:true` (which inserted strokes into real pauses and prematurely damped stroke 1, crashing `ahib` tremolo 0 from 67.4 to 59.7 and causing an awkward pause entering the tremolo) while keeping power-mean `FLOW_LEVEL`, same-course collision guard, centered `o.soft`, and `rawMidi`; shortens `FINGER_LIFT` `LIFT_T` from 60 ms to 25 ms (10 of 10 benchmark clips equal or higher, eliminating pre-note silent dips); extends `OCT_MELODY_FIT` to slow-tempo `re -> reH` drops (`<= 2.5 s` when flanked by `>= 58`) and `'g'` sieve octave lifts (+3 more right notes on 40 blind `dev` made recordings, 0 regressions); and lets `EAR_REFINE` Pass R2 promote witness-confirmed `'g'` notes down to `-7.5 dB` (`dR >= 1.0`, `dRh >= 0.5` or both-agree `dM >= 1.0`, never rejecting Ear-renamed notes on stale pre-rename `rise`). Verified across 12 clips + blind `dev` exam + all release gates: `p1` Compare 191->193 of 207 (93.2%, add 5; Full 199 of 207, `skipG` 65.4->65.6; blind `dev` real `p2` Compare 92.4->94.6%), `p2` 103 of 105 Full & Compare (98.1%, `skipG` 50.8->51.0, `all` 58.5->58.9), `upload` 196 of 206 Full / 186 of 206 Compare (`skipG` 68.2->68.3, `all` 69.9->70.0), `ahib` tremolo 0 restored 59.7->67.4 (`earTrem` 4 of 9, `g` 15->14, `all` 71.3->71.4, sealed Compare 84.4% / Full 85.2%), `bw` `g` 22->21 (`all` 58.6, melody 64.9), `arabic` `g` 21->18 (`skipG` 79.2), `s2a` `g` 26->24, guards `hiss` 25 & `wobble` 62 exact hold. Not checked on physical iPhone yet.
## Build 2026-12-08.4 (Antigravity, Round 10 octave melody fit + comb-guarded Ear pitch rescue & cascade promotion)
- **.4 Post-Ear octave error correction (`OCT_MELODY_FIT`) + upgraded `EAR_REFINE` (`js/ear.js`)**: fixes witness-confirmed octave drops/spikes and isolated mid-register `-12` drops (`re -> reH`) / high `+12` spikes (`faH/laH -> fa/la`) before `POST_EAR_LEVELS` (cutting blind `dev` exam octave errors 15->9 / -40% and lifting `dev` made +6 right notes with 0 regressions across all 40 recordings); adds a 1.0 s cascade pass on `EAR_REFINE` promotion (recovering paired missing strokes like `ahib` 8.208 `sol` at +3.44 rating) and comb-guarded direct-witness pitch rescue (blocking negative-comb renames like `ahib` 33.634 while rescuing very weak `<= -6 dB` disagreeing notes like `ahib` 7.697 `siL -> solL`, `arabic` 51.925 `fa -> sol`, `s2a` 4.060 `siL -> si`, `s2b` 28.427 `faH -> fa`, `nahawand` 4 `re -> reH`). Verified across 12 clips + blind `dev` exam + all release gates: `p1` 199 of 207 Full / 191 of 207 Compare (92.3%, blind `dev` real `p1` 92.8% / `p2` 92.4%, 0 oct), `p2` 103 of 105 Full & Compare (98.1%), `upload` 196 of 206 Full / 186 of 206 Compare (`skipG` 68.0->68.2), `ahib` `skipG` 71.2->71.3 (`g` 16->15, 7-9s fixed), `arabic` 79.1->79.2 (`g` 23->21), `nahawand` `all` 49.2->50.2, `s2b` 66.7->67.0 (`all` 67.0->67.4), guards `hiss` 25 & `wobble` 62 exact hold. Not checked on physical iPhone yet.
## Build 2026-12-08.3 (Antigravity, Round 9 smooth tremolo joins + Ear-verified Compare promotion & tremolo stroke recovery)
- **.3 Smooth tremolo transitions (`TREM_JOIN` in `js/plucks.js`) + tremolo stroke recovery (`TREM_STROKE_PROMOTE`) + post-Ear Ear-verified refinement (`EAR_REFINE` in `js/ear.js`)**: eliminates entry/mid/exit tremolo pauses by extending power-mean loudness matching (`FLOW_LEVEL`), 3-point wrist gain smoothing, and missed-stroke hole filling (`1.75..2.75x` median gap) to `times`/`grid`/`own` spans, marking `keepFirst` with `trem: true` (preventing 60 ms pre-tremolo `FINGER_LIFT` dips), skipping `<35 ms` same-course synthetic stroke collisions, centering `o.soft` onset ramps, and passing un-offset `rawMidi` so negative `r.offset` in `earTrem` never flips `solL` into synth; promotes confirmed non-twin `'g'` strokes inside tremolo spans (`TREM_STROKE_PROMOTE`) and runs a fast post-Ear Ear-verified pass (`EAR_REFINE`) at true `POST_EAR_LEVELS` gains to promote remaining `'g'` notes (`+1.8`), prune false `earAdded` notes (`+4.0`), and rescue witness-disagreeing low-level notes (`melody +4.0, rating +1.5`). Clean sweep across all 10 musical clips (10 of 10 Compare improved, 0 regressions, 0 extra false adds): `p1` Compare 186->191 of 207 (92.3%, Full 199 of 207, `skipG` 64.4->65.4), `p2` Compare 102->103 of 105 (98.1%, Full 103 of 105, `skipG` 50.5->50.8), `upload` Compare 183->186 of 206 (90.3%, Full 196 of 206, `skipG` 67.6->68.0), sealed `ahib` Compare 101->103 of 122 (84.4%, missed 8->4, Full 104 of 122, `g` 25->16, `skipG` 70.3->71.2, `earTrem` `asWritten` 70.6->72.6), `bw` `g` 33->22 (`trueSkipG` 58.5, `R` 64.3->65.5, false pre-pick demoted), `arabic` 78.1->79.1 (`g` 37->23), `nahawand` 38.5->50.3 (+11.8), `s2a` 63.0->63.8, `s2b` 66.3->66.7, `s2c` 67.5->69.1 (+1.6), guards `hiss` 25 (7 main) & `wobble` 62 (55 main) exact hold. Not checked on physical iPhone yet.
## Build 2026-12-08.2 (Antigravity, Round 8 real bass twin playback + dead -12 dB restrike pruning)
- **.2 Real `LOW_ON` bass twin playback (`BASS_TWIN_PLAY` in `js/plucks.js` & `js/app.js`) + dead `-12 dB` restrike pruning (`DEAD_RESTRIKE_PRUNE` in `js/ear.js`)**: preserves genuine `0 ms` `faL..doL` bass twins (12 st under a main note) in Listen & Compare (restoring 31/33 real booming `solL`/`laL` bass hits on `Hob Min Tihib` p1/p2/upload and improving 6/6 tested clips in playback closeness while keeping Slowly untouched and still dropping `<faL` synth ghosts and `>5 ms` octave echoes), and prunes post-Ear `restrikeAfter` additions measuring `<= -10 dB` with falling energy (`bj <= 0`). Measured across 12 clips: all 3 truths & 2 guards exact hold, `bw` `skipG` 58.1->58.2 / `all` 58.1->58.5 (`16.5-22.5s` 55.7->56.4, `g` 34->33, 3 dead `-12 dB` notes pruned), `s2c` `all` 69.5->70.3 (+0.8), `s2a` `all` 65.5->65.6, `nahawand` 38.4->38.5. Not checked on physical iPhone yet.
## Build 2026-12-08.1 (Antigravity, Round 7 Compare main-note recovery verified on blind dev exam)
- **.1 Loud & sharp witness-confirmed Compare stroke recovery** (`WITNESS_LOUD_PROMOTE` in `js/ear.js`): recovers real 60-100 ms oud repeats and loud octave-matched/single-witness strokes (`41..p95+2`, guarded against post-silence thumps `bj<=40, rs<=50` and `<=55 ms` double-picks) that were previously hidden from Compare as `'g'`. Verified on the blind `dev` exam (`tools/lab/exam/score.mjs` + `cheats.mjs` 4/4 proofs) and all 12 benchmark clips: unseen real player `Hob Min Tihib p1` Compare 86.5->90.1% (+3.6%, Full 96.4%), `p1` Compare 87.9->89.9% (+2.0%, strict 85.8->87.7%, add 5), `upload` Compare 87.4->88.8% (+1.4%, strict 85.7->87.1%, add 4), `p2` 98.1% Full / 97.1% Compare, blind `dev` made clean/hard Compare +0.9..+1.8% (`zuruni v1` Full 94.3->96.2%), `nahawand` +0.8, `s2b` +0.5, `s2c` +0.2, `arabic` 78.1, `bw` 58.1 (`g` 35->34), guards `hiss` 25 (7 main) & `wobble` 62 (55 main) exact hold. Not checked on physical iPhone yet.
## Build 2026-12-07.8 (Antigravity, Round 6 ringing-string repeat & loud octave-split stroke recovery)
- **.8 Ringing-string repeat & loud octave-split stroke recovery** (`RING_REPEAT_PROMOTE`, `OCT_SPLIT_LOUD` in `js/ear.js`): promotes loud non-twin `'g'` strokes (`>= faL`) confirmed by both `sieve` and `pyin` on a still-ringing string (`lv >= -2.5`, `rise >= 0`, `bj >= -1`), and extends octave-split promotion to `lv >= -2.5` (`rs >= 3`) and loud strong strokes (`lv >= +1`, `bj >= 6`, `rs >= 5`, `>= 50 ms` from same-pc main). Measured across 12 clips: all 3 truths exact hold (`p1` 199/207 added 8, `p2` 103/105 98.1% added 2, `upload` 196/206 added 5), guards `hiss` 25 (7 main) & `wobble` 62 (55 main) exact hold, B&W clip `skipG` 57.9->58.1 (`L` 44.8->45.5, `g` 37->35, matches `all` 58.1), `arabic` 77.8->78.0 (`g` 41->38), unseen `s2a` 62.1->63.0 (+0.9, +8.5 since .4, `g` 33->31), all other clips hold. Not checked on physical iPhone yet.
## Build 2026-12-07.7 (Antigravity, Round 5 post-Ear loudness recomputation, valley restrike pruning & gap/sub-harmonic recovery)
- **.7 Post-Ear loudness recomputation, valley restrike pruning & gap/sub-harmonic recovery** (`POST_EAR_LEVELS`, `VALLEY_RESTRIKE_PRUNE`, `SUBHARM_RESCUE`, `W2_OCT_RENAME`, `SUBHARM_PYIN_PROMOTE`, `GAP_STROKE_PROMOTE` in `js/ear.js`): recomputes note loudness at each note's final post-Ear pitch (fixing stale `-9..-12 dB` renamed notes and blind previous-note level copies on `restrikeAfter` additions), drops deep-valley `restrikeAfter` phantoms (`relBB<=-6`, `bj<=-5`), rescues `<faL` sub-harmonic `'g'` notes, extends witness pitch-class rename with melody-fit octave selection, and promotes confirmed strokes where `pyin` dropped `<faL` or inside `>=0.45 s` main-note gaps. Measured across 12 clips: `p2` truth **103/105 (98.1%, +1 right, added 2)**, `p1` 199/207 (added 8, `all` 62.7->63.9), `upload` 196/206 (added 5, `skipG` 64.2->67.5 +3.3, `all` 66.5->69.8 +3.3), guards `hiss` 25 (7 main) & `wobble` 62 (55 main) exact hold, B&W phone clip `skipG` 54.2->57.9 (+3.7, `loudness` 38.4->44.8 +6.4, `16.5-22.5s` 49.7->55.7 +6.0, `37-41.5s` 54.4->59.4 +5.0, `harmGhosts` 0), unseen `s2a` `skipG` 59.6->62.1 (+2.5, `all` 62.7->65.5 +2.8), `arabic` 77.2->77.8 (`all` 71.4->72.5), `ahib` 69.8->70.3 (`all` 70.8->71.4), `nahawand` 33.2->37.6 (+4.4), `s2b` 65.3->65.9. Not checked on physical iPhone yet.
## Build 2026-12-07.6 (Antigravity, Round 4 lifted-confirmed & in-range pyin stroke recovery)
- **.6 Lifted-confirmed & in-range high-rise pyin stroke promotion** (`LIFTED_CONFIRMED_PROMOTE`, `PYIN_HI_PROMOTE` in `js/ear.js`): fixes the `OCT3_LIFT` demotion paradox where a stroke confirmed by both `sieve` and `pyin` at its lower octave stayed `'g'` solely because `OCT3_LIFT` raised it +12 st above both witnesses, and promotes loud in-range (`41..p95+2`) non-twin `'g'` strokes where `pyin` agrees with `rise>=7` and `broadbandJump>=4`. Measured across 12 clips: all 3 truths hold/improve (`p1` 199/207 added 8, `skipG` 64.0->64.6; `p2` 102/105, `skipG` 51.0->51.1; `upload` 196/206 added 5, `skipG` 64.0->64.2), guards `hiss` 25 (7 main) & `wobble` 62 (55 main) exact hold, `bw` `16.5-22.5s` 47.9->49.7 (+1.8), unseen `s2a` `skipG` 57.1->59.6 (+2.5, +5.1 since .4), `s2c` 67.2->67.3. Not checked on physical iPhone yet.
## Build 2026-12-07.5 (Antigravity, Round 3 octave-split & high-rise witness promotion)
- **.5 Octave-split witness promotion, high-rise sieve promotion & bass-cut added-note octave fit** (`RESTRIKE_OCT_FIT`, `OCT_SPLIT_PROMOTE`, `SIEVE_HI_PROMOTE` in `js/ear.js`): promotes loud non-twin `'g'` strokes where `sieve` and `pyin` agree on pitch class 12 st apart or `sieve` has >=10 dB rise + >=3 dB broadband jump (with no same-pitch-class main note within 0.10 s), and aligns bass-cut post-Ear added notes within 0.15 s of a lower-octave main note. Measured across 12 clips: all 3 truths exact hold (`p1` 199/207 added 8, `p2` 102/105, `upload` 196/206 added 5), guards `hiss` 25 (7 main) & `wobble` 62 (55 main) exact hold, `bw` `skipG` 53.6->54.4 (`37-41.5s` 52.9->58.9 +6.0), unseen solo phone video `s2a` `skipG` 54.5->57.1 (+2.6), `s2b` 65.2->65.3, `nahawand` 33.0->33.2. Not checked on physical iPhone yet.
## Build 2026-12-07.4 (Antigravity, post-Ear note naming & promotion round 2)
- **.4 Post-Ear note naming, witness-agreed promotion & sub-bass twin cleanup** (`MEL_G_RENAME`, `W2_WIDE_RENAME`, `BOTH_AGREE_PROMOTE`, `GHOST_PRUNE` v2 in `js/ear.js`): fixes misnamed `'g'` strokes via melody-fit (`>=6 st`) or `sieve==pyin` agreement, promotes loud non-twin `sieve==pyin` strokes (`>=3 dB` broadband jump or `rise>=5`), and drops `<faL` `0 ms` twins and disagreeing pre-pick `'g'` touches. Measured: `p1` 199/207 (`added` 9->8, charts-as-written 197/205), `p2` 102/105, `upload` 196/206 (`added` 6->5), guards `hiss` 25 (7 main) & `wobble` 62 (55 main) exact hold, unseen Bayati on Sol `skipG` 62.8->69.8 (+7.0), plus cleaner main lines across all 4 real phone videos. Not checked on physical iPhone yet.
## Build 2026-12-07.3 (Antigravity, upload accuracy fixes)
- **.3 Upload accuracy on bass-cut phone videos + post-Ear ghost cleanup** (`OCT_RUN_LOW`, `PYIN_OWN_AGREE`, `SUBHARM_GUARD` in `js/upload-analyze.js`; `EAR_WITNESS_SYNC`, `GHOST_PRUNE` in `js/ear.js`): fixes low-string +12 octave lifts, restores rescued low strokes as main notes, keeps witnesses aligned across Ear ADD/REMOVE, fixes `PYIN_OWN` agreeing-witness promotion, and prunes post-Ear pre-pick/quiet-falling/sub-harmonic/isolated-harmonic `'g'` ghosts. Measured: `p1` 198/207 (`added` 11->9), `p2` 102/105, `upload` 196/206 (`added` 7->6), guards `hiss` 25 (7 main) & `wobble` 62 (55 main) exact hold, real phone videos improved across 4 clips / 3 maqams. Not checked on physical iPhone yet.
## Current Build 2026-12-06.166 (first builder, branch claude/picks-2 on .165, not pushed)
- **.166 The sweep at his iPhone's size** (402x874, a built-in song and an upload, 20 screens): Settings' segmented buttons and menus now at the 44 px touch size; nothing else broken or cramped found (pictures of every screen kept). Also carries .165's BUILD line. Not on his phone yet.
## Build 2026-12-06.165 (live)
- **.165 The taqsim review's buttons are never covered**: while "What you played" shows, the bottom "Play again" button no longer floats over the page; it sits under the card. Not on his phone yet.
## Build 2026-12-06.164 (live)
- **.164 An upload's name on its song page** is a title on one line (34 px, the UI font), not the big Arabic-title size that wrapped it; Arabic titles stay big. The loop marks no longer show before they are set. Not on his phone yet.
## Build 2026-12-06.163 (live)
- **.163 Taqsim review** (the owner's pick): in the Taqsim playground, on Stop his notes are written out by phrase (inside the maqam green, outside red, the share inside); Hear it back plays them; Save as a song puts it in My songs, where it opens and practises like any song (lines = his phrases, played by the app). Not on his phone yet.
## Build 2026-12-06.162 (live)
- **.162 Loop a part of the recording** (the owner's pick): under the song page's player, Start and End mark a stretch while it plays; it then loops again and again; a speed button gives 100, 75 or 60% with the pitch kept; Loop off goes back to the whole part. Not on his phone yet.
## Build 2026-12-06.161 (live)
- **.161 Hear the line slower + the maqam of the week** (the owner's picks 6 and 7): the song page's line card has "Hear line N slower": the line's stretch of the recording at 60% with the pitch kept, in the page's own player (without a recording the app's oud plays it slower). Today has "Maqam of the week": its name, its feel in one line, the app's songs in it (none named that the app does not have), its notes on the neck; a tap opens its scale. Not on his phone yet.
## Build 2026-12-06.160 (live)
- **.160 one place for what to do next, and the old Test recording gone** (the owner's picks): Today's "Also today" row is the learning path's next step itself (a guide, the tuner, an exercise) and opens it; the path screen keeps the map and says "Next, on Today". The hidden Test recording mode's code is removed (it never made a recording: nothing to carry over; the Full plan's test phrases for the exam stay). Not on his phone yet.
## Build 2026-12-06.157 (live)
- **.157 Played before?** The welcome's second question (New / A little / Yes) starts his learning path at stage 1, 2 or 3. A learner who already has progress is not asked, so his stage is never reset. The welcome still fits 375x667. Not on his phone yet.
## Build 2026-12-06.156 (live)
- **.156 One design standard** (written in docs/memory/teaching-and-ui/quality.md, applied as the DESIGN_STANDARD block): tab titles 34 px, section labels 15 px gold, cards 20 px corners, inner tiles 16, buttons fully round and 54 px high, secondary lines 15 px. Measured before/after on ten screens. Not on his phone yet.
## Build 2026-12-06.155 (live)
- **.155 The day's line** under Today's title: "So far today: ..." while the lesson is open, "Today: ..." once finished (lines played clean, found by ear, from memory or in time; Notes by ear phrases and hints; the maqam quiz). A new day starts again. Not on his phone yet.
## Build 2026-12-06.154 (live)
- **.154 Tomorrow from memory**: a clean Slowly take records the line and the day; the next day Today's song part starts with "Yesterday's line from memory" (by notes only its first note shows; by ear he hears it once and plays it). By notes also gets "Remember line N" after its Slowly step (every other note hidden). Not on his phone yet.
## Build 2026-12-06.153 (live)
- **.153 Remember it** (by notes): in Slowly each clean take of a line hides a quarter more of its notes (the first note last) until he plays it from memory; a note played right shows itself; "Show the notes" peeks for one take; the result says how many next time. Rendering only. Not on his phone yet.
## Build 2026-12-06.152 (live)
- **.152 hints in steps** in Notes by ear and Call and response: after each miss one more hint about the first note not yet right (up or down from the home note or the note before it, then how far, then the string); the note itself after the fourth try. No toast over Today after the welcome choice. Not on his phone yet.
## Build 2026-12-06.151 (live)
- **.151 the song page and Today like an iPhone app**: the song page has its own player on top (the real recording of the part plays right there; an upload plays its own recording; without one it opens Listen with the app's oud), the lines as a strip of chips, the chosen line's card with its notes and Practise line N, then a calm list. Today: the current step big, the other steps one line each, "Your practice" right under the lesson. Not on his phone yet.
## Build 2026-12-06.147 (live)
- **.147 from the owner's iPhone**: an uploaded song in Listen, stopped part way, no longer breaks Continue / From the start letter by letter (Hear detected notes is in the ⋯ menu; words never break, the row wraps); the title is the upload's name alone (no "Whole whole recording", not cut); the main button is swatch B. Tested with seeded uploads at 375x667, 390x844, 402x874, 430x932.
## Build 2026-12-06.146 (live)
- **.146 Tuner on one screen**: the Start button inside the gauge card, the six strings as wood tiles (6 5 4 / 3 2 1), no scrolling at 390x844 and 375x667, idle and while listening. Markup and style only (tuner.css TUNER_ONE); js/tuner.js unchanged. Not on his phone yet.
## Build 2026-12-06.145 (live)
- **.145 Notes by ear**: his path's practice shown on Today (Keep going) and at the top of Practice. By ear: "Notes by ear · <maqam of the day>" on Call and response: the maqam named, the drone on the home note, ONE note first (the 8 notes), then two from the home note, three, the jins up and down (21 phrases). By notes: "Maqam notes" opens the maqam's scale in Slowly. Not heard on his phone yet.
## Build 2026-12-06.144 (live)
- **.144 (the choice as a welcome pop-up, no Home, the upload percent)**: the owner: "It should be like a pop-up that they
  choose. It's the first thing they see": the welcome sheet asks By ear / By notes first (and opens once for a learner
  with progress who never chose); no card on Today. No Home in any top bar (the tab bar is home). The upload's percent small
  in the rosette's centre.
## Build 2026-12-06.143 (live)
- **.143 (two buttons in the bar, TWO_BUTTONS)**: the owner: "remove the pencil and the home. There should be only 2
  buttons up": the lesson and a song's page keep back and settings only; "Edit notes" moves into the lesson's ⋯ menu
  (same id, same openNoteEdit); other deeper screens keep back + home (two buttons).
## Build 2026-12-06.142 (live)
- **.142 (TWO PATHS 5: the maqam ear quiz and the learned rule, MAQAM_QUIZ)**: both plans end the maqam part with "Know
  <maqam> by ear": five short phrases, "Which maqam is this?" (two choices, three once two are learned), right / that
  was ...; the score, and how far he is from learned. A maqam is learned when its scale was clean on 2 days and the quiz
  passed (4 of 5) twice (the lead's design); Your maqams and the maqam of the day use it.
## Build 2026-12-06.141 (live)
- **.141 (the main button, swatch C)**: the owner: "C Okay, I like C now": the main button the warmer cream (#efd298 to
  #dfb46a) with dark text.
## Build 2026-12-06.140 (live)
- **.140 (TWO PATHS 4: by ear, hear the real recording, EAR_REAL)**: a by-ear "Hear line" step plays the song's real
  recording (the player) and shows only the song, its maqam and what to do; the notes, strings and fingers stay hidden
  until he finds them in the next step.
## Build 2026-12-06.139 (live)
- **.139 (the owner on .135: the neck's wood, no ring, a new upload icon)**: the neck sits on its wood panel again on every
  screen (the gradient's id was shared by several necks and a hidden one won, so the wood did not paint); Slowly while
  playing looks like Listen (no ring around the note); the upload icon is an audio file with a wave and an up-arrow badge; the main button a real cream with a lean to gold.
## Build 2026-12-06.138 (live)
- **.138 (TWO PATHS 3: Your maqams on Today, MAQAMS_ROW)**: for both paths, once chosen: the eight maqams in one row
  (the basic four first), the learned ones ticked, the maqam of the day marked; a tap opens that maqam's scale. The
  maqam of the day is the song's own until learned, then the basic ones in turn.
## Build 2026-12-06.137 (live)
- **.137 (TWO PATHS 2: the by-ear helper, EAR_HINT)**: in By ear (Slowly) a helper under the notes: the maqam's notes to tap
  and hear (the palette the line is made from, not the answer), "Hear it slower" (the line at half speed), "Show this
  note" (only when he asks); nothing on the neck points at the answer (its glow hidden too).
## Build 2026-12-06.136 (live)
- **.136 (TWO PATHS 1: the choice and the by-ear Today plan, LEARN_MODE)**: the owner: learn by ear (سماعي) or by notes. On
  a first visit Today asks "How do you want to learn?" (Settings changes it). Both plans train the maqam of the day (the
  song's own maqam first, then the basic four). By ear: hear the maqam, find it by ear, hear the line, find the line by ear
  (names hidden from the start; a note shows itself after three tries), then play it with the song. By notes: the maqam's
  notes, then the song's steps as before.
## Build 2026-12-06.135 (live)
- **.135 (the owner's fixes on .131-.134, OWNER_FIXES)**: the main button a light cream with only a hint of gold and dark
  text; the accent a creamy gold (chips, the current chip, labels, rings); titles in the normal font (Arabic keeps Amiri);
  smaller song cards and make-a-song card; plain numbers for Upload's steps; no circle around the next line's number or
  the finger on the neck; no "Play the big note."; the Listen / Slowly / In time switch back as on .130.
## Build 2026-12-06.134 (live)
- **.134 (Settings, Upload, two lesson fixes, REDESIGN_V2 4 of 4)**: Settings version 2 (your oud as a profile card,
  inset lists, small icon squares); Upload version 1 without the disc (the rosette drawing, the upload icon, the three
  steps on wood, the golden button); the listening ring no longer cuts the hint; at the end of Listen the two buttons and
  the round ⋯ share the row ("Again" slid over ⋯).
## Build 2026-12-06.133 (live)
- **.133 (the song page, Listen, Slowly, the result, REDESIGN_V2 3 of 4)**: the song page: the title huge, the maqam,
  a dot per line, the Next card with the line's notes, the lines below, the scale as one row; the lesson: the switch as
  pills, a ring turning around the note while it listens, the next note with its string and finger; after a take a score
  ring (green when all right), the kind word, what to fix, Replay and Practise.
## Build 2026-12-06.132 (live)
- **.132 (Today, Songs, Practice, REDESIGN_V2 2 of 4)**: Today as a path of today's steps (the owner: "It's like steps"):
  done ones ticked, the current one open with its reason and the main button, the rest with their minutes; your song with a
  ring. Songs: the make-a-song card on top (a proper card, no disc), each song a card with its maqam and a ring. Practice:
  the Today's lesson card as he liked it (wood, the rosette, a gold Open).
## Build 2026-12-06.131 (live)
- **.131 (the redesign's base, REDESIGN_V2 1 of 4)**: the owner's picks (lead/OWNER-REDESIGN-PICKS.md): the main button a deep
  warm gold with a cream top edge and cream text; the light text a touch creamier; a new duotone icon set (brass lines over
  a soft brass fill, a cream accent, about 30 px, no discs) on Practice, Today's rows, the song page's tiles, the make-a-song row.
## Build 2026-12-06.130 (live)
- **.130 (simpler and roomier, a new main button, SIMPLE_ROOMY)**: the owner on .123-.125: "Everything is more cramped
  together ... it should be simpler ... the icons on each one is too big, and it feels like too much"; "The gold button
  is kind of annoying". No wood texture, no rosettes, no big discs; Practice a light grid (a small icon and a name);
  Today, Songs, the song page, the lesson and Settings back to calm rows with more room and small quiet icons; the main
  button everywhere is a dark button with a brass rim and a faint halo (chosen over a cream and an amber one); the gold
  marks on the next line and the switches made quiet so the main button stands alone.
## Build 2026-12-06.129 (a candidate, not pushed)
- **.129 (Settings in the oud's materials, CHARACTER_3)**: each group a wood panel with a brass rim; every row an inlay
  disc with its own picture (copper: your oud, brass: practice, mother-of-pearl: help); switches with a brass knob.
## Build 2026-12-06.128 (a candidate, not pushed)
- **.128 (the upload's best settings, UPLOAD_BEST)**: TREM_ONSET on (a fast tremolo's strokes on the recording's own onsets,
  played there: GenCode's patch) and COURSE_MOVE off. Arabic 21.5-27 s 54.9 -> 56.0; Player 1 196 -> 197; the rest equal.
- **.124 (Today shows his week, TODAY_PROGRESS)**: "Your week" on the Today screen from his own takes: takes, notes right and
## Build 2026-12-06.127 (a CANDIDATE on top of .126: committed, not pushed)
- **.127 (Today shows his week, TODAY_PROGRESS)**: "Your week" on the Today screen from his own takes: takes, notes right and
  on time against last week, a bar per day, the notes he misses most; the steps come in one after another.
- **.120 (never stuck when the app misses a note, NEVER_STUCK)**: Slowly shows "I played it ›" and "▶ Hear it" after 7 s with
- **.123 (never stuck when the app misses a note, NEVER_STUCK)**: Slowly shows "I played it ›" and "▶ Hear it" after 7 s with
## Build 2026-12-06.126 (a CANDIDATE on top of .125: committed, not pushed)
- **.126 (never stuck when the app misses a note, NEVER_STUCK)**: Slowly shows "I played it ›" and "▶ Hear it" after 7 s with
  nothing right heard (counted as played, kept as 'trusted'); a guided Today step that is not clean offers "Next step ›".
## Build 2026-12-06.125 (a CANDIDATE on top of .124: committed, not pushed)
- **.125 (the song page and the lesson in the oud's materials, CHARACTER_2)**: the Next card in wood with the rosette;
  Listen to the whole song and Learn it by ear as wood tiles with brass discs; line numbers as inlay rings (brass glow for
  the next line, green for learned); the lesson's step switch a wood rail lit in brass; the ⋯ button wood with a brass rim;
  its panel rises in. Look only.
## Build 2026-12-06.124 (a candidate, not pushed)
- **.124 (Today and Songs with the oud's materials, CHARACTER_1)**: Today's card is wood with the rosette and a glowing
  gold button; Keep going is two wood tiles with inlay discs (brass: your song, copper: your path); the songs are wood tiles
  with their Arabic titles large in Amiri, a brass outline Start, and a gold Continue only on a song in progress; the
  make-a-song row has a mother-of-pearl disc.
## Build 2026-12-06.123 (a candidate, not pushed)
- **.123 (Practice as tiles, PRACTICE_TILES)**: the owner: "the practice page I hate the list of features they should be
  icons and better ... it's kind of boring". Every tool is a tile of dark wood with an inlay disc in a real oud material
  (brass: by ear, copper: your hands, mother-of-pearl: scales, drills, takes), a short name and one line; the rosette of the
  sound hole behind Today's lesson; Settings is a gear at the top; the tiles settle in when the tab opens.
## Build 2026-12-06.122 (a candidate, not pushed)
- **.122 (Record my oud's first step, RECORD_CLEAN)**: the three steps as a strip (Tune · Pluck each note · Send the
  file), one heading "Tune your strings", the string tiles, Check tuning and the gold Start recording side by side at the
  bottom; the oud's setup, the session and "Before you record" fold into two quiet rows. Markup and style only.
## Build 2026-12-06.121 (a candidate, not pushed)
- **.121 (Songs and Practice tabs, TABS_CLEAN)**: plain big titles like Today with one line on what the tab is
  for; the songs as rows (a progress bar once a line is learned) under "Learn a song"; the Practice tools in groups:
  By ear, Your hands, Scales and drills, More, Yours.
## Build 2026-12-06.120 (a candidate, not pushed)
- **.120 (Settings, SETTINGS_CLEAN)**: three short groups of rows (Your oud, Practice, Help), each with its value
  on the right ("Low strings  فا · صول"); the tuning presets and the two string choices fold under that row; on / off
  settings are switches; short plain lines under each.
## Build 2026-12-06.119 (a candidate, not pushed)
- **.119 (Home, HOME_CLEAN)**: a plain "Today" title; one card with the step, what comes next, the steps as
  dots and the gold button; then "Keep going": the song in progress (line next, N of M learned, a bar) and the
  learning path (its stage) as rows.
## Build 2026-12-06.118 (a candidate, not pushed)
- **.118 (the lesson, LESSON_CLEAN)**: Listen / Slowly / In time is one quiet switch; Loop, speed and the
  other switches sit behind one round ⋯ button beside the gold button (it shows the speed only when slowed); the
  note stays the only big thing.
## Build 2026-12-06.117 (a candidate, not pushed)
- **.117 (the song page, SONG_CLEAN)**: one card says what is next and how far he is ("Next: Line 3 · 2 of 19 lines learned")
  with the gold button; "Listen to the whole song" is the first tile (the whole song is listened to, not practised);
  the version folds into one row; the lines are plain rows; "Play the whole song yourself" comes after the lines.
## Build 2026-12-06.116 (a candidate of the second builder, not pushed)
- **.116 (he can take out a note he thinks is wrong, NOTE_EDIT)**: a ✎ on the lesson bar opens the line's notes; a tap takes
  a note out on this phone (Listen, Slowly, In time skip it), a tap again, Undo or "Bring all back" restores it. js/note-edit.js.
## Build 2026-12-06.115 (a CANDIDATE on top of .114: committed, not pushed)
- **.115 (the real player has room, REAL_ROOM)**: a recording with no picture (the built-in players are sound files)
  no longer shows a black box a third of the screen high: the note, its string and finger, and what comes next sit on two
  roomy lines; with a picture the Next line may wrap under the note.
## Build 2026-12-06.114 (a candidate, not pushed)
- **.114 (polish, POLISH_1)**: two lesson buttons side by side keep their icon on the line ("▶ Continue" | "↺ From the
  start"); "Join two lines" is one plain row with a › instead of a tall empty card.
## Build 2026-12-06.113 (a candidate, not pushed)
- **.113 (long lines split, LINE_SPLIT)**: a song line holding more than 8 note groups is cut at its longest pause into
  pieces of 3-8 (Hob Eih Main 4 -> 5 lines, Ahib al-Lail Solo 12 -> 16, Simple 12 -> 20); notes, times, sound and judging
  identical (84 passes checked); learned lines keep their ticks on their pieces (moved once).
## Build 2026-12-06.112 (a candidate, not pushed)
- **.112 (Again plays again, AGAIN_RESTART)**: in Listen, "Again" always plays from the start; after a Stop part way the
  buttons are "Continue" (from where it stopped) and "Again from the start". Before, the one button only continued.
## Build 2026-12-06.111 (a candidate, not pushed)
- **.111 (the song menu is roomy, SONG_ROOMY)**: one main button; "Watch the real player" and "Learn it by ear" as two
  tiles side by side; the version; a "Lines" heading and the lines; the whole part ("Whole intro"), the joins and the
  scale after the lines (the whole part is no longer first on top). Look only.
## Build 2026-12-06.110 (a candidate, not pushed)
- **.110 (the notes along the bottom are big while playing, STRIP_BIG)**: in Slowly the line's notes are about twice the size
  while it listens (name 40 px, string and finger 15 px): readable from a phone on a stand. Look only; nothing a lesson
  asks or hears changes.
## Build 2026-12-06.109 (live)
- **.109 (no slide note from a knock's ringing, KNOCK_LEGATO)**: a slide note (a new pitch with no pick) is made only within
  1.5 s after a real pick. Made knocks on two new clips 18 -> 3 notes; real recordings, his takes and Slowly unchanged.
## Build 2026-12-06.108 (candidate)
- **.108 (a knock is not a note in live listening, KNOCK_CLICK)**: a pick that is all attack (click rise 50 dB+ and a level
  jump of 21-60 dB) is handed over as WEAK. Made knocks 12 -> 6 notes (new clip); real recordings and Slowly unchanged.
## Build 2026-12-06.107 (a CANDIDATE on top of live .106: committed, not pushed)
- **.107 (human-wrist tremolo application, TREM_WRIST, by Antigravity)**: relaxes flow-stroke gap jitter within +-12 ms,
  smooths stroke loudness with subtle down/up lilt, keeps right-hand alternation continuous across note shifts, and glides
  soft tremolo strokes in over 5 ms. Arabic 21.5-27 s 53.1 -> 54.9 (+1.8), 11-27 s 69.3 -> 69.6; set2 d 50.1 -> 50.3; P1/take unchanged.
## Build 2026-12-06.106 (live)
- **.106 (smoother tremolo ring, TREM_RING_SOFT, by Antigravity)**: once .103 removed extra 30-40 ms hits, TREM_DAMP's
  12 dB / 10 ms dip pinched the ringing string between real ~12/s strokes; now 6 dB / 15 ms and 8 ms skip, warmer by ear, ratings held.
## Build 2026-12-06.105 (live)
- **.105 (an open string's sympathy is not a note, MISS2_OPEN)**: MISS2 also refuses an open-string key struck in the 2 s
  before (it rings and answers). Player 1 added 12 -> 11, Player 2 3 -> 2, right equal to the build below.
## Build 2026-12-06.104 (candidate)
- **.104 (no note made from the echo of a key still ringing, MISS2_ECHO)**: MISS2's own namer refuses a key written in the
  0.6 s before (SOFT_NAME's comb already did). Made recordings it touches: added 9 -> 3, right unchanged; charts identical.
## Build 2026-12-06.103 (a candidate of the first builder, on .102)
- **.103 (the fast tremolo at the player's own strokes, FLOW_STRICT)**: a long fast tremolo is still found the same way, but
  its strokes are the calibrated counter's: the hearing agent counted 10 and 12 even strokes where the app played 14 and 15
  (the 30-40 ms weak hits are the risha's pre-contact). Its blind A/B: "clear win".
## Build 2026-12-06.102 (a candidate, not pushed)
- **.102 (a string sounds one note, COURSE_MOVE)**: when another note is played on the same course, Listen lets the old one
  go in 40 ms, not 140 (it rang over the new note: the owner's "second 4 ... doesnt sound smooth"). Measured on 28 cases.
## Build 2026-12-06.101 (a candidate of the second builder, not pushed)
- **.101 (a low note on a string already ringing keeps its octave, LIFT_KEEP)**: the lift rule moved a low note up an octave
  when its partials did not rise 5 dB; a low string already ringing cannot rise at a re-strike or the next note on its course.
  Made exam (other tunes, his plucks): right 687 -> 701 of 710, held out 245 -> 260 of 262; the three charts identical.
## Build 2026-12-06.100 (candidate)
- **.100 (short fast tremolos found, TREM_SHORT)**: a run of 6+ strokes of one note (the calibrated stroke counter, gaps
  110 ms or less) is a tremolo span played from the recording's own strokes when The Ear likes it; TREM_FLOW needed 12.
  Arabic-text video tremolo score 87.0 -> 87.5; Player 1, Player 2, his take, the noise files and the exam unchanged.
## Build 2026-12-06.99 (live)
- **.99 (Listen and The Ear no longer stop on a rounding, CURVE_END)**: js/plucks.js set a string's gain at the end of its
  fade curve with a sum that can round one step past the curve's own end; the browser then throws and the render (The Ear's
  tremolo pass on an upload, Listen) stops. Now the event sits exactly where the curve ends. Renders otherwise identical.
## Build 2026-12-06.98 (live)
- **.98 (a tremolo is shown as one, TREM_SHOW)**: only a span the app plays as a tremolo is shown as one: one chip per note it
  holds, counting the strokes played ("×38 tremolo", string, "+ سي" for its touches, outlined badge, ↓↑↓↑); a span played as
  written shows plain repeats. Listen's sound identical; practice keeps an all-heard-only tremolo Listen plays.
## Build 2026-12-06.97 (live)
- **.97 (Record my oud: every test phrase shown, SHOW_HOW form 2)**: the 9 test phrases of "Only what we need" that were
  text only now say what to play in two short lines, Hear plays 7 of them in his plucks, and the neck and the big note
  show the phrase's own strings and first note (all showed string 3 and ري before). Not tried on his phone.
## Build 2026-12-06.96 (live)
- **.96 (Record my oud shows how, SHOW_HOW)**: every step that asks for a stroke pattern (fast picks, tremolo, the test
  phrases "x4", "8 tremolo strokes", "8 times") shows two short lines and a risha guide (down and up arrows lit in turn,
  4 a second), Hear plays the pattern in his own plucks, and while it records the card counts down "Keep going · N s".
  Note steps unchanged. Not tried on his phone.
## Build 2026-12-06.95 (live)
- **.95 (a tremolo's short touch of another note is kept, TREM_TOUCH)**: in a fast tremolo, 2+ strokes of another note are
  played as that note when half of them sound clearly (before: all). Arabic-text video: 3 strokes do -> si; the new
  tremolo score (sheet-free, any upload) 85.2 -> 87.0; every other reading's tremolo strokes unchanged.
## Build 2026-12-06.94 (candidate)
- **.94 (a voice's slide is not a note, LEGATO_GLIDE)**: the slide path (a new pitch with no pick) uses the same glide test:
  made test talk 24 -> 16 notes, every slide note from talk gone; real recordings and the Slowly tests unchanged.
## Build 2026-12-06.93 (candidate)
- **.93 (live listening not fooled by talking or knocks, LIVE_STEADY)**: a sound whose pitch slides like a voice, or that dies
  at once like a knock, is no longer taken as a played note (a lesson takes it only if it is the note asked). Made test: talk
  97 -> 14 notes, knocks 23 -> 9; plucks, soft plucks, ringing notes, both players' recordings, his upload take and the
  Slowly tests (3 runs) unchanged. Not tried on his phone.
## Build 2026-12-06.92 (candidate)
- **.92 (a softer attack on a quick tremolo re-stroke, TREM_SOFT)**: a tremolo stroke that repeats the same note within 0.12 s
  starts 10 ms into its take, as the player's own fast-repeat rule asks (it was off since the ringing rule). As Listen plays:
  the Arabic clip 70.2 -> 70.7, its fast passage 55.0 -> 56.6; Player 1 and his take unchanged; the tremolo's flow unchanged.
## Build 2026-12-06.91 (live)
- **.91 (a lifted finger lets its note go, FINGER_LIFT)**: when a note starts on one string, a fingered note still sounding
  on another string dips 12 dB (the finger moves); open strings ring on. Measured: the app held the old note 6-10 dB louder
  than the real oud, so it sounded over the new one. As Listen plays: Arabic clip 69.6 -> 70.2, Player 1 70.3 -> 72.7, his
  take 75.1 -> 76.7; the tremolo's flow unchanged.
## Build 2026-12-06.90 (live)
- **.90 (the passage as loud as its notes, no octave doubles; FLOW_LEVEL, OCT_DOUBLE)**: a 'flow' tremolo's strokes now play
  as loud on average as the passage's own written notes (they were 8-11 dB under them), and Listen no longer plays a
  heard-only note that doubles a main note of the same pitch class within 50 ms (a hard pluck heard an octave or two away).
  Rated as Listen plays, at the video's own pitch: the Arabic-text clip 64.3 -> 69.3, its hard pluck 35.7 -> 51.5; Player 1
  and his take within 0.4. EAR_LISTEN: The Ear's tremolo pass now judges on what Listen plays (each note at its level, at the
  recording's pitch), so the long tremolo is still played as strokes (no pause; Arabic 69.6) and his take's la 7.04 figure
  plays as written.
## Build 2026-12-06.89 (live)
- **.89 (soft plucks, SOFT_FINDER)**: the comb that names a soft stroke after a louder one also reads every unwritten stroke
  attack and accepts one 10 dB under the music there (was 5); soft plants 11 -> 12, the three truths unchanged, no add on
  the noise guards. Not heard by anyone.
## Build 2026-12-06.88 (TREM_DAMP)
- **.88 (a tremolo that pulses like a real hand, TREM_DAMP)**: between two tremolo strokes of one note the new stroke cuts
  the earlier sound of its own direction at once and dips the other direction's 12 dB (the risha meets the string). On the
  Arabic-text video the fast tremolo was a smooth wash (its level swung 3.7 dB in every 60 ms, the real one 9.9); now 6.0,
  and The Ear rates 21.5-27 s against the recording 46.6 -> 51.8. Plain notes untouched; Player 1 and his take unchanged.
## Build 2026-12-06.87 (live)
- **.87 (a long fast tremolo played from the recording's own strokes, TREM_FLOW)**: in a dense run of stroke attacks each
  stroke is named on its own; 12 strokes of one note in a row (or 20 with short touches of another) are one tremolo passage,
  played stroke for stroke at the recording's own times, keys and loudness when The Ear rates it 2 points over the written
  notes. On the Arabic-text video 21.8-26.5 s: 74 strokes at 16 a second in ONE span (before: three grid spans of 4, 7 and
  10 strokes and a silence of 0.65 s). Notes untouched; tremolo exam dev 25 of 34 as before; no such span on Player 1,
  Player 2, his take, hiss-white or ring-c-wobble. Its own line on the RENDERED sound fell short (see the log entry).
## Build 2026-12-06.85
- **.85 (tremolos played as tremolos again, TREM_PERSPAN)**: each tremolo span is judged on its own window: it plays as a
  tremolo when its best way beats the written notes by 2 points there; the whole clip is only a guard (a fall over 1
  point). On .83 no tremolo was played as a tremolo on Player 1 or his take; now 2 and 1 (whole clip 64.7 / 62.9, not lower).
## Build 2026-12-06.83 (committed, not pushed; live is 2026-12-06.82; .57 KEYS_HIGH waits apart)
- **.83 (fast tremolos played smoother, TREM_SMOOTH)**: inside a fast tremolo a stroke now fades the earlier sound of its
  own direction over 60 ms instead of cutting it in 15 ms, so the string keeps sounding across strokes. Rendered dips
  between strokes in his take's fast tremolos come closer to the real oud's (sol 10.16 s: 14.9 -> 12.6 dB, real 7.8).
## Build 2026-12-06.81 (committed, not pushed; live is .80; .57 KEYS_HIGH waits apart)
- **.81 (the C sound in the live player, always)**: The Ear's old sound now applies only to its offline renders; the live
  player's ring stage always gets C2 even if it is first built while The Ear renders (seen by the lead in the .80 diff).
## Build 2026-12-06.80 (committed, not pushed; live is .79; .57 KEYS_HIGH waits apart)
- **.80 (the clean "C" oud sound in the player, SOUND_C2)**: the open strings answer 6 dB more and are fed only by each
  note's stroke (no hiss from the tails), as loud as before; The Ear keeps the sound it was measured on.
## Build 2026-12-06.79 (committed, not pushed; live is .78; .57 KEYS_HIGH waits apart)
- **.79 (strokes right after a louder one, PICK_SHADOW2)**: the picker is run a second time, add-only, with a bar taken
  from the frames since the last peak (where the earlier stroke lifted the usual bar); the peaks it adds become MISS2
  candidates, named and gated by MISS2. The shadow plants 9 -> 10, Player 1 190 (added +1), Player 2, hiss and the ring
  file unchanged.
## Build 2026-12-06.78 (committed, not pushed; live is .77; .57 KEYS_HIGH waits apart)
- **.78 (bug fix: each note's loudness again)**: in .77 a comment swallowed the line that gives a note added after The Ear
  Pass its loudness level, so every later note played with its neighbour's loudness. Fixed (`js/ear.js`
  applyRestrikeAfter); notes identical, levels again one per note (Player 1 232 -> 235 levels for 235 notes).
## Build 2026-12-05.77 (committed, not pushed; live is .76; .57 KEYS_HIGH waits apart)
- **.77 (KEY_GATE form 3: another string's note kept grey)**: a note PYIN_OWN makes main or MISS2 writes stays heard-only
  when another pitch class's partials rise 9 dB or more above its own (or its own fall), made after The Ear Pass. The
  teacher video's extra practice notes 62 -> 56 with found kept at 23 of 31; the plants, Players 1 and 2, hiss and the
  ring file unchanged.
- **.76 (MISS2 form 6: fewer doubled notes)**: a stroke MISS2 finds is not written when the reading already holds the
  same pitch class within 0.15 s as a heard-only note or as MISS2's own earlier note. The teacher video's extra practice
  notes 65 -> 62 with its found kept at 23 of 31; the plants, Players 1 and 2, hiss and the ring file unchanged.
- **.75 (missed strokes found and named, MISS2 form 4)**: a stroke attack or a moment one onset detector marks, with no
  note within 45 ms, is named by the scale key whose partials sustain most (8 dB clear) or else pyin, and kept only past
  five gates (not a double, not the same stroke under a neighbour's name, not under the tune, not the ringing note's
  neighbour, loud as a stroke); written after The Ear Pass. Player 1 188 -> 190 (added +1), Player 2 102 (added +1), the
  shadow plants 8 -> 9; hiss and the ring file unchanged. The ideas standard is in docs/memory/core/ideas-standard.md.
- **.74 (fewer right notes left heard-only)**: the second builder's PYIN_OWN (`PYIN_OWN`): on phone and teacher recordings
  the sieve witness often names another key, and the rise is measured at the sieve's key, so right notes stayed heard-only.
  A heard-only note becomes main when pyin names its key, its own key's sustain rise is 5 dB or more, it is not under the
  tune's range and no main note of its pitch class is within 100 ms. The truths unchanged; the teacher video's found 20 -> 22.
- **.73 (re-strikes by the sustain rise)**: the second builder's RESTRIKE5 form 3 (`RESTRIKE5`): a stroke attack on a
  string still ringing is written as that note when its partials SUSTAIN 8 dB or more higher 25-70 ms after (the click
  is gone by then) and 8 dB clear of every other key, written after The Ear Pass. Player 1 191 -> 192, the take
  190 -> 192 of 204 (the charts plus the note his ear confirmed), Player 2 102; nothing added.
- **.72 (re-strikes of a string still ringing)**: the second builder's RESTRIKE3 form 2, ported line for line (`RESTRIKE3`):
  a stroke attack with no note within 60 ms, on the note still ringing, with the same pitch, a BREAK in its own partials
  (or a smaller break with the upper partials coming back) and loud as a stroke, written again as that note AFTER The Ear
  Pass. The take 189 -> 190 (17.49 s sol), Player 1 191 and Player 2 102 unchanged, nothing added; bank, clean, ring 0 made.
- **.71 (renames by the melody, after The Ear)**: a main note whose sieve or pyin witness names a key more than 2.3 half
  steps away is renamed when the new name sits closer to the notes before and after by more than 4 (`MEL_RENAME`), made
  AFTER The Ear Pass (`MEL_AFTER`: made before it, two far renames made The Ear drop a right one). Player 1 190 -> 191, the
  take 188 -> 189 (16.39 s laL -> fa), Player 2 102; clean files, bank 166, drills and ring files unchanged.
- **.70 (REPAIR of round 2: no notes added in ringing)**: a note found from a stroke attack (`ATTACK2`) must be loud like a
  stroke, no more than 5 dB under the main notes around it (`A2_LOUD`): ring-c-wobble 5 -> 0, ring-c-leveller 4 -> 3, the
  tremolo-prep drill 1 -> 0 added (.63's numbers); Player 1 190, Player 2 102, the take 188 after The Ear Pass.
- **.69 (short real tremolos inside melody)**: each grid train is split into runs of one family, and a run is a tremolo
  only when 1.6x faster than the main notes around it (`TREM_SPLIT`); a plain fifth is no longer "family" (the Arabic
  video's re-la melody at 53.77 s is no tremolo; mi at 53.30 s is). Exam: dev 24 -> 25 of 34, sealed3 22 -> 22.
- **.68 (the upload's bar without jumps)**: a step starts from where the bar is, and the bar rises at most 8 points a second
  (`PROG_EVEN`, `js/my-songs.js`): in the pilot upload no step larger than 4 points between two looks (was 78 -> 96).
- **.67 (TREM_ONE: a tremolo is one long note)**: tremolos are found as a grid train of strokes (the period most strokes sit
  on, taken from the whole train), named once, their octave from the melody; spans only, written notes untouched
  (`TREM_ONE`, `TREM_GRID`, `TREM_RECOUNT`). The tremolo exam, octave-free: dev 16 -> 24 of 34, sealed 16 -> 18.
- **.66 (a clear stroke with no note gets one)**: a stroke attack with no written note within 60 ms, named by its pitch, is
  written where its fundamental and 2nd partial both rise 6 dB, unless a note of that key in any octave lies within 0.12 s
  (`ATTACK2`). Player 1 189 -> 190.
- **.65 (REPAIR: his single plucks named right again)**: W2 renames a note only where its written key is on another note
  too (`W2_CAND`): the witnesses choose among the other notes' keys, so a lone note's right key was no candidate and both
  "agreed" on a neighbour. His bank 157 -> 166 of 192; Player 2 keeps 102.
- **.64 (no stroke written twice)**: an added note is not offered to The Ear where a main note of the same key is already
  written within 0.07 s (`EAR_DOUBLE`, `js/ear.js`). The owner's take: extras 8 -> 7, 188 of 203 kept.
- **.63 (octave moves judged by the melody)**: an octave rename skips The Ear and is made only where the notes just before
  and after sit closer to the new name by more than 2 half steps (`OCT_JUDGE`, `js/ear.js`). The Arabic video's second
  note is now re (was reH).
- **.62 (soft plucks offered too)**: S1's soft-pluck candidates join the pool behind rule A (a click at F1_CLICK or more);
  where two sources name one moment differently, both go (`EAR_S1`).
- **.61 (the upload's progress, smooth to 100)**: one bar over every step (reading, The Ear Pass, the tremolos, saving),
  each with its share by its usual time, moving by its own progress and eased by the clock; never back, never still
  more than 3 s, 100 only when saved; the step named in plain words (`PROG_SMOOTH`, `js/my-songs.js`).
- **.60 (the FC3 pool back, behind rule A)**: FC3's near picks are offered to The Ear Pass again, only where their own
  sieve witness names the key or an octave of it (`EAR_POOL`, `POOL_SIEVE`; V1R2 stays out, `POOL_V1R2` false).
- **.59 (a rename both witnesses agree on)**: where a note's sieve and pyin witnesses name the same other key 0.3-2.3
  half steps away, it is written (`W2_RENAME`), and no Ear Pass rename is offered within 1 s of it (`W2_GUARD`).
  Players 1 + 2 290 -> 291 of 308 (Player 2 3.639 reH -> do), no wrong rename.
- **.58 (fewer, truer tremolos)**: a span is a tremolo only with 4+ counted strokes over 0.3 s or more (`TREM_MIN`); the
  ways The Ear chooses are kept only if the whole clip is not below as written (`TREM_STRICT`). Export folder names in
  plain ASCII.
- **.56 ("Read again with the newest app")**: on an upload's song screen; today's app reads its saved recording again;
  the song keeps its name, date and recording, gets today's notes and a log (`READ_AGAIN`).
- **.55 (a fast tremolo gets its strokes)**: where the stroke counter misses a long fast tremolo (its attacks too close),
  the span takes the loudness beat's count and rate (`TREM_BEATFILL`): the Arabic video's ending 55.07 s, 1 stroke ->
  48 at 22 a second. Short runs keep the counter.
- **.54 (renders repeatable, E2)**: the computer oud's noise is seeded by each note (`SYNTH_SEED`, `js/audio.js`), so the
  same notes render to the same sound; before, Player 1's renders differed by up to 0.085 and The Ear wobbled from run
  to run. TAKE_BY_TIME stays OFF (its check: Players 1 + 2 287 of 308, under 290).
- **.52 (EAR_POOL on)**: The Ear Pass also hears the added notes FC3 and V1R2 propose (beside MISS's). Kept: video 12
  2 added, the black-and-white video 10, the Arabic video 7; Player 1 the same right result (185 -> 189 by the chart, no
  wrong note), Player 2 101 -> 101.
- **.51 (upload logs and "Export all uploads")**: every upload saves a log with its song (build, every switch, what was
  read, every note with votes, witnesses and level, the notes before The Ear Pass, the Suggester's list with The Ear's
  scores and decisions, tremolo spans with counts, ratings and ways, step times, errors). "Export all uploads (one file)"
  under My songs and in My takes: one zip (summary.txt; per upload log.json, song.json, the recording) through the share
  sheet only. Uploads made before .51 export without a log (there is no re-read yet).
- **.50 (the owner's tremolo recipe is the default way)**: inside a tremolo span every stroke at its own time (the
  written notes plus the counted strokes), strictly down-up, each at the recording's loudness (`TREM_OWN`, mode 'own' in
  `js/plucks.js`); The Ear plays another way only where it rates one higher. "×2" without the word tremolo.
  By The Ear (each tremolo's own 3 s, averaged): the recipe equals as written (video 12 54.0 / 54.0, Arabic 43.7 /
  43.4); the chosen ways 56.6 / 46.3. 85 is not reachable on this measure: the best of all ways averages 57 / 46.
- **.49 (In time takes a tremolo as its note sounding)**: a tremolo's later written strokes count as played (and on
  time) when its note is heard inside the tremolo's stretch; a wrong or silent stretch still counts missed.
  `TREM_ALONG` in `js/analyze.js`.
- **.48 (a tremolo shown as one group)**: in a made song the strokes of a tremolo are one chip "×N tremolo" (song
  screen, Slowly, the big note line), and Slowly passes that chip on 3 strokes (all, when it has fewer). `TREM_GROUP` in
  `js/library.js`.
- **.47 (renames proposed as on the Mac; a keep margin of 1)**: rename candidates from the Three Witnesses' keys
  (`WITNESS_RENAME`), the Ear's window cut at the recording's start, a change kept only if it rises by more than 1
  (`EAR_MARGIN`). Player 1: the 3 right missed notes and the right rename 26.62 la -> si kept, no wrong change; Player 2
  the same as the Mac (1 of 3). Charts, Players 1 + 2: 289 -> 290 of 308 right. Lost: 17.41 la -> sol (right; refused
  after the missed note at 14.78 s is added).
- **.46 (the app's Ear = the Mac's Ear)**: The Ear Pass renders every note from the song's start (`EAR_WHOLE`), at the
  written pitch with the recording's chroma moved by its tuning (E3 as on the Mac), placed by the render's first attack
  (`EAR_MAC`). Player 1: the Mac's 7 renames 5 the same (both kept ones kept; the 2 others differ by under 1 point),
  its 8 missed notes 8 the same (3 kept). Tremolos: Arabic 66.4 -> 74.0, video 12 75.4 -> 75.5.
- **.45 (tremolos chosen by ear; the real player resumes)**: for each tremolo span The Ear tries 8 ways of playing it
  (the counted strokes at their own times or an even grid; with or without the recording's loudness; with or without
  the first stroke as written) and keeps the best on the 3 s around it, "as written" when nothing beats it; the whole
  clip may not fall (else the least-gaining ways go back). Arabic-text video 65.5 -> 73.8; video 12 75.6 -> 75.6.
  Watch real player: Stop then Play continues where it stopped. `EAR_TREM`, `TREM_PLAY`, `TREM_RUNS3`, `TREM_STROKES`.

## Build 2026-12-02.44 (live)
- **.44 (The Suggester)**: the analyzer now hands The Ear Pass ONE list of suggested changes (ADD, RENAME, REMOVE, each
  with its source); The Ear decides each. New source: the readers' other name (sieve or pyin 0.3-2.3 half steps away):
  on Player 1 and 2 no wrong rename (289 of 308 right). Written but OFF until their PASS lines: `EAR_POOL` (FC3 and V1R2
  candidates), `EAR_REMOVE` (listen-only notes).

## Build 2026-12-02.43 (live)
- **.43 (The Ear Pass, RENAME; RESTRIKE off)**: RESTRIKE's moves down an octave are no longer made directly (The Ear
  heard 7 of them on the B&W video as farther from the recording); each is a candidate the page makes only if The Ear's
  2 s around it rise. His re at 1.51 s on the Arabic-text video still moves down (77 -> 79.6); on the B&W video 4 of 11
  are made, 7 refused; Player 1 keeps its 3 added notes. `EAR_RENAME`; `RESTRIKE_ON = false`.

## Build 2026-12-02.42 (committed, not pushed)
- **.42 (The Ear, its names and standard)**: `docs/memory/songs-and-audio/the-ear.md` (The Ear, The Ear Pass, The Ring
  Rule, Stroke Count, Quick Check, Wide Test; E1-E6). E3: The Ear renders at the recording's own pitch (the tuning the
  app read). The upload's last step reads "Checking each note by ear". E2 (repeatable takes) is written but OFF
  (`TAKE_BY_TIME`): it turned The Ear's verdict on one real note on Player 1.

## Build 2026-12-02.41 (committed, not pushed)
- **.41 (missed fast notes, kept only where the ear hears them)**: the second builder's MISS finds candidate strokes
  inside fast playing; the page now renders the 2 s around each with and without it (Listen's own player) and keeps it
  only if the machine ear (`js/ear.js`, a port of its three parts) rates it higher. Player 1: the same 3 kept and 5
  refused as the Mac tool (all 3 false ones refused); about 8 s more per minute of playing. `EAR_ADD` / `MISS_ON`.

## Build 2026-12-02.40 (live)
- **.40 (the octave, uploads; the second builder's RESTRIKE, merged by the first builder)**: a note written exactly an
  octave above the last practice note of its name within 1 s, on string 1 or 2, while that lower string still rings,
  with a split vote, in a bass-cut recording, is the lower string struck again: it moves down. Never lifts. Fixes the
  owner's re at 1.5 s on the Arabic-text video (his 6 marked notes 6 of 6); Player 1, Player 2 and video 12 identical.
  NOT fixed yet: the second re at 14.3 s. `RESTRIKE_ON` turns it off.

## Build 2026-12-02.39 (live)
- **.39: TREM_PLAY switched OFF** (the owner on .37: "The tremolo still isn't good. The ear is accurate and you need to
  find a way to get it to be higher"; the ear: video 12 48.3 against .36's 51.4). The span finder and the stroke counter
  stay in the analyzer (spans are still saved with an upload). It comes back only when the ear rates it higher.

## Build 2026-12-02.38 (live)
- **.38 (the same note again, by stroke direction)**: owner on .36: "If he hit up twice then it cuts instantly ... up down
  up, the third up should stop the first one ringing". A stroke cuts the last sound of its own direction in 15 ms and
  leaves the last one of the other direction ringing (.36 dipped every earlier sound). Slow repeats cut; fast
  alternating runs and tremolos ring. His upload by the ear 36.1 -> 36.2. Rule written in `docs/memory/songs-and-audio/oud-sound.md`.

## Build 2026-12-02.37 (live; its TREM_PLAY is switched off in .39)
- **.37 (tremolos in uploads)**: the analyzer finds tremolo spans (the second builder's TREM_SPAN with short runs) and
  counts each span's strokes from the pick's treble (TREM_COUNT); Listen plays a span with the recording's own number
  of strokes, evenly at its rate, down, up, by the ringing standard (TREM_PLAY); a span already written right is kept.
  Video 12: strokes right in 8 of 8 spans, rate in 7 of 8 (the counter hears a neighbour note in the 8th); notes
  unchanged. Uploads read before .37 have no spans until read again. Switches `TREM_SPAN`, `TREM_COUNT`, `TREM_PLAY`.

## Build 2026-12-02.36 (live)
- **.36 (Listen follows the written ringing standard, every song)**: `js/plucks.js` now obeys `docs/memory/songs-and-audio/oud-sound.md` (F1-F3,
  the ringing rule): the same note picked again dips 9 dB under the new pick and keeps ringing (was cut to silence when
  the stroke repeated); down and up alternate only under 0.18 s (was 0.3); every pick keeps its own attack; low notes
  ring until their string is struck again. Owner: "if a string is hit, it keeps ringing until the same string is hit
  again". His upload by the machine ear 34.6 -> 36.1. `STD_RING` turns it off. The guard blocks editing the player
  and sample tools until `docs/memory/songs-and-audio/oud-sound.md` is read.

## Build 2026-12-02.35 (live)
- **.35 (wrong names, uploads)**: LOW now looks past listen-only notes for the practice notes on each side of a low
  string, so 6 more low strings written instead of the tune note come right. Player 1 and 2: right 280 -> 286 of 308
  (92.9%), octave errors 0, nothing lost; hiss file identical. `LOW2_ON` turns it off.

## Build 2026-12-02.34 (live)
- **FC3 switched OFF** (`FC3_ON = false`): the owner on video 12's samples: "there are added notes in after, it's
  worse; it's only better after 6 seconds. You should apply the tremolo style thing to this instead of playing each
  note alone." Next: Listen plays a fast run of one note in a tremolo style (samples first, his word before a build).
- **.34 (notes in near-silence, uploads; the second builder's QUIET, merged by the first builder)**: a written note is
  dropped when it is more than 20 dB under the recording's loudest note AND has no click (C3 under 4.70): room noise
  and ring tails in a quiet recording. Tremolo file 22 -> 6 notes (16 noise notes gone, both plucks kept); tails file
  220 -> 35 (all 16 strokes kept); Player 1 and 2 identical. His 18 takes: 24 notes removed, none of his 55 confirmed
  notes lost. `QUIET_ON` turns it off. Limit: a real very soft pluck 20 dB under a loud passage, with no click, would go.

## Build 2026-12-02.33 (live; its FC3 is switched off in .34)
- **.33 (fast notes in phone videos, uploads; the second builder's FC3, merged by the first builder)**: where one
  onset detector heard a stroke and a second came within 0.06 of its bar (the two-of-three rule missed it), a note is
  ADDED when its click (C3, the 4-10 kHz rise over 6 ms) is 4.70 dB or more; no written note changes. Video 12: 7 of
  its 13 proven missed strokes found. Charts: no right note lost (with LOW: 260 -> 282 of 308 against .29). `FC3_ON`
  turns it off. Limits: on the B&W video the proof test calls 20 of its 28 other additions struck; two judge lines sat
  at their edge; his 192 plucks, part I short and the Arabic video were not read.

## Build 2026-12-02.32 (live)
- **.32 (the octave written too low, uploads)**: where the player strikes a low open string with the tune, the app
  wrote the low string (sol, la, do low) where the charts hold the tune note. Now a low note sitting 10 or more half
  steps under two practice notes on both sides (within 1 s) gets the tune note added at its time (an octave, or a
  twelfth for low do, landing among its neighbours), and the low string stays as listen-only. Charts: right 260 -> 280
  of 308 (84.4 -> 90.9%), octave errors 22 -> 6, no right note lost; hiss file identical. `LOW_ON` turns it off.
  Also: an upload's row reads "Whole recording" (was "Whole whole recording").

## Build 2026-12-02.31 (live)
- **.31 (four small fixes the owner asked for)**: a Home button beside Back on every screen below a tab's first screen;
  uploads get short names ("Upload 3 · 2 Dec") instead of the iPhone's long file name, old ones renamed too; the
  whole-song row sits right under "Practise line 1"; an upload can be removed from the My songs list (one confirm, its
  recording too). Test: `tools/lab/small_fixes_test.cjs` (375x667). Not tried on his iPhone.

## Build 2026-12-02.30 (committed, not pushed)
- **.30 (the key of an upload)**: the app used to read every recording as an oud tuned DOWN; the owner's upload of
  Player 1's original video is tuned UP 3 half steps, so every note came out a fourth off (1 of 203 right). Now, when
  the usual reading drops picks for having no key (on 30 picks or more), the notes are also named in the other reading
  that sounds the same (tuned up as well as down, up to 3) and it wins when it writes 5 in 100 more of the picks. His
  upload: 166 of 203 right, 0 dropped. `KEY_ON` turns it off. Warning: the evidence is the app's missing high sol key;
  adding that key later removes it. Checked by key read on 74 recordings, not on the sealed two.

## Build 2026-12-02.29 (live)
- **.29 (fast notes, uploads)**: after every note today's analysis writes (unchanged), a second pick finder whose bar
  is not lifted by a louder stroke just before adds notes it alone finds, each named on its own window, only where the
  pick has a click of 2 dB or more and nothing clashes. Real chart: 3 of 13 missed fast notes found, right 91 -> 93 and
  76 -> 78, every live note identical; his 192 plucks and the hiss files unchanged. `V1R2_ON` turns it off.
  Limit: proven on one real chart and his 192 plucks; two lines sat at their edge.

## Build 2026-12-02.28 (live)
- **.28 (octave, uploads)**: in a recording whose bass is cut, a note written an octave away from its neighbours of
  the same name (vote split or lifted by the lift rule) takes their octave ONLY when the low string's 3rd harmonic
  agrees (it rises 2 dB or more at the pick for a move down, under 2 dB for a move up). Proven on the black and white
  video's two marked notes (now right); the Arabic re-strike is NOT fixed; Player 2, fast8 and the tremolo unchanged.
  `OCT3_NEIGHBOURS = false` turns it off. Judged by the quick check only.

## Build 2026-12-02.27 (live)
- **.27 (F1, uploads)**: fewer notes marked "listen only". A note is a practice note when it is sure, or when the
  sieve names it and its pick has a treble click of 2 dB or more (hiss and ringing tails have none). Real charts:
  main 36-48% -> 88-90%, names right among main not down; the clean set and the ringing test unchanged. Flag only;
  `F1_ON` turns it off. Judged by the quick check only: the long safety run is owed before others see the app.

## Build 2026-12-02.25 (live)
- **.25 (F3, live listening)**: in Slowly, the same wrong pitch heard again within 1.5 s of the last wrong one, with
  no right note between, is the same mistake still ringing: not counted, shown or said again. Replay of his take
  010236: 78 -> 30 wrong notes counted; his right plucks unchanged; built-in lesson tests identical to .24.

## Build 2026-12-02.24 (live)
- **.24**: two dead controls fixed, found by the new tap-everything test (`tools/lab/tap_everything_test.cjs`: every
  screen at phone size, every visible control tapped once from a fresh state; lists errors and controls that change
  nothing): Back on Tune did nothing when the app was opened straight on Tune; Echo's "Again" did nothing before
  Start (now greyed until a phrase plays). 196 taps, 0 errors; the 21 left on its list are explained in the log.

## Build 2026-12-02.23 (live)
- **.23**: the "Test recording" choice is HIDDEN from Record my oud (the owner: "test recording skip it please"); its
  code (ten hands-free steps on the Full/Quick engine) stays for later. `TODO.md` holds the owner's list in his order:
  octave, fast strokes and tremolos, outside the maqam, the decoration label, live listening, extra notes.
- **Octave, tonight**: no note is written an octave too HIGH on any real chart we hold (all octave errors are written
  lower: the low string struck under the tune). The "too high" fault is only in his two uploaded phone videos (3 notes,
  bass cut): the first builder's private octave trace.
- **.21 (F2)**: on an uploaded song, "All N notes" on the lesson screen (= "Main notes only" off) lets him practise every
  written note in Slowly and In time (notes under فا قرار excepted); built-in songs and the switch on are as in .20.
  Test: the working real recording's song asks 200 of its 206 notes in order. F1 (which notes are main) stays open.
- **.20 fixes the My takes button** (Practice tab): it did nothing since 2026-11-28 because its tap handler was lost.
  Test: `tools/lab/takes_button_test.cjs` (fails on .19, passes on .20). The analyzer is unchanged from .19.
- **New team since 2026-12-02**: one lead (Fable, the only one who talks to the owner) and two Opus builders (first:
  analyzer and app fixes; second: tests and counts in `tools/lab/proof/`). (o2), the octave rule by rising partials, is
  out (`docs/memory/core/decisions.md`). In hand, the owner's own test: F1 too many notes marked decoration, F2 Slowly and
  In time never ask for decorations, F3 the live listener triggering on noise and ringing, F4 notes an octave too high
  (`TODO.md`). Then the guided test recording in Record my oud.
- **Since .19 every note in a made song has its own strength** (fix (g)): the light re-strikes under a ringing note no longer play as loud as a main note.
- **Upload analyzer = build 29.8 again plus two fixes** (octave rule; since 30.6 the tuned-down usual-key reading instead of the half-step rule: exam dev made RIGHT 75.8 -> 86.4%; sealed half 77.7 -> 84.4%, his takes 55.8 -> 77.9%; live), owned by Claude (Fable). The 29.9-30.1 changes (PESTO, re-checks, recovered and unnamed picks, tuning limit) were removed: equal on the approved charts, worse to the owner's ear. Read the first section of `docs/memory/songs-and-audio/upload-in-app.md`.
- **Baseline (sealed half, repaired exam, build .8 analyzer f162d72b2b)**: made RIGHT 96.5% on .10 (octave 2.7, missed 0.1, added 0; 94.3 before PREF got siQ and miHQ), real 89.1%, takes 77.9%. The gate scores from a clean worktree of the live commit. In work: the two missing keys in PREF (brief 10), the octave rule's guards and the key-shift guard, accents (brief 11); **Roll call** (`docs/memory/songs-and-audio/roll-call.md`: proving which written notes are real strokes), step 1 by a second builder on new files only.
- **Changes to the analyzer are judged by the exam** (`tools/lab/exam/README.md`: exact note names, added and missed, a sealed half), then by the owner's ear on notes-alone samples. Not by the gate, not by agreement with the Mac.
- Upload is at the top of Songs and **Check with your recording** compares the draft with its source. The Mac catalog launcher creates a private strict Mirror review.
- Listen plays his own plucks (`js/plucks.js`, strict bank of 62 in `media/plucks/`, smooth joins of `tools/lab/oud/render_import2.py` since 30.4, a soft limit since 30.5, "ring 2" since 30.11: 140 ms same-string fade and the open strings answering, `tools/lab/oud/ring.py`; since 30.12 a course is two strings) for made songs and versions without a My oud file. Not heard by him in the app yet.
- New: My songs. Songs tab → "Make a song from a recording": the phone finds picks, maqam and notes (Three Witnesses), saves the song. Tested in Chromium on 3 recordings (starts 99-100% vs the Mac, same maqam); not on his iPhone yet. `docs/memory/songs-and-audio/upload-in-app.md`.
- Learning Path recommends one next exercise. Today’s Lesson adapts practice to recent scores and the chosen song. Join these lines, offline practice, and the easier-to-reach Loop and Options controls are available.
- Practice uses bundled speech, stable “I hear” labels, same-stream loops, and one foreground mic retry. In time counts in on the first round. Browser tests cover these changes and preserving saved takes through Tap to update. The new build still needs a physical iPad trial.
- Balanced My oud listening renders are available for Hob Eih, Hob Min Tihib, and Ahib Al-Lail. All three encoded files passed the strict playback gate. The private source bank uses the new grading and rendering tools in `docs/memory/songs-and-audio/oud-sound.md`.
- The original Ahib Al-Lail solo reached 39/72 through the fake microphone and stalled on a repeated دو near 18.390 s. The two recorded tremolo comparison clips are private. The owner’s isolated tremolo samples are still pending.

## Mirror and Three Witnesses
- Mirror measures and verifies the baseline against the source recording. The Three Witnesses pass adds measured fast and soft notes when the three signals agree, then the updated chart goes through the Mirror gate.
- The research history is in `docs/memory/songs-and-audio/mirror2.md`. Start implementation work from `docs/memory/songs-and-audio/witness-standard.md`.
- Keep the private Mirror review page and Mark this spot for the owner’s feedback.

## Next
- Exact key 326/337. The two full videos import and play online and offline in browser tests. Review their remaining pitch and pick errors and check the importer on a physical iPhone.
- Improve live pluck hearing after upload accuracy. Keep live scoring changes and noise processing separate.
- Clearer controls and first-visit guidance follow the upload accuracy work. Public launch plans are parked in the private planning folder.
- Recheck the new offline release on physical iPad and iPhone. Learn from the reported spot if the ringing echo returns.
- A/B recorded tremolo in أحب الليل, then verify decoration handling in Slowly. More أحب الليل note work waits for source recordings.
