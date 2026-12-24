# To do

## The owner's list of 24 December (order 257: "a to-do list that you won't forget, in detail")
An item is ticked only when it is live and checked. Newest state in brackets.
1. [x] (build 942) **S1 · F1 on every listening and playing screen**, simple and easy to see with the oud in the hands; on by default, off in Settings. Many players do not know the note names.
2. [x] (build 945) **The app listens in the tuning that is set** (A in single Hz, the string set): lessons, By ear, call and response, the coach, playback. (claimed: claude 2026-12-24)
3. [ ] **The free tuner never ignores a real string**, reads without lag, and never goes deaf; the noise filter only light. (claimed: claude 2026-12-24)
4. [ ] **Uploads right**: no wrong names, no wrong maqam, no invented notes; then tremolos and fast strokes. First case: four clips of one song came out in four maqams. (claimed: claude 2026-12-24)
5. [x] **The count to eight** in Practice (build 940).
6. [ ] (By ear exercises live in 947, 1 Hz in 945; Moves and Focus are built and off, waiting for his look) **ChatGPT's work into the app**: By ear exercises (starting note, cadence, comparison, melody by heart), tuning by 1 Hz (origin/astra/reference-step); Moves and Focus views (origin/astra/lesson-lab-v5) as a choice. (claimed: claude 2026-12-24)
7. [ ] The rest of what ChatGPT asked for: a table of done / not done, then one by one.
8. [ ] The picking training built from the lessons: open strings, one string, two strings, joined, then a maqam and a song.
9. [ ] Check every note of the six new songs again against their recordings; more songs after that.
10. [ ] Slowly screen: the big note must not cover the line above it.
11. [x] Six new songs in, the four older ones out (build 939). Names, strings and finger places agree on every screen (build 938).

This is the plan for every agent (see `AGENTS.md`). The "Now" section is the one current direction.
Claim an item with `(claimed: <agent> <date>)` before starting it; log the result in `docs/memory/logs/latest.md`.

## Studio follow-up · 2026-12-17

- Develop and compare phrase-aware practice, upload precision, repeated strokes, expressive playback, two user-selectable layouts, live listening and advanced practice in the private preview. Defer the physical phone trial. (claimed: codex 2026-12-17)

## Private review · 2026-12-17

- Run the separate Recovery build on a physical phone before considering any web or native release. Record the step, memory peak, saved events, replay of the original and behavior on interruption.
- Compare Inlay, Songbook and Recital, and audition sound C. No final visual choice, publishing or change of the default sound is approved.
- Keep testing added attacks, short recordings, confirmation of the home note, singing, harmonic interference and quiet repeats. Verify the optional listener against physical plucks. The sealed exam stays separate from development.
- Check the possible change of resting note on a genuinely different performance. Keep the end-cue setting private until a larger test includes genuine music near electronic end sounds. Record decisions on disputed extra notes separately.
- [Open the private Studio guide](docs/memory/teaching-and-ui/studio-preview.md).

## Abu Rami's method (owner, 2026-12-11: apply his research; research is private, outside the repo)
- Done 2026-12-11: line sheet (B), three checks after a take, octave check in the tuner, marked neck, ثلاثية and قرار وجواب risha steps, the sing-the-names hint on warm-ups and scales.
- His rhythm patterns 1 and 2 (تا تا تَرَ = ↓↓↓↑ and تَرَ تا تا = ↓↑↓↓): the exact timing must be heard from his rhythm
  videos (IDs in the private research summary, section 5A) by a hearing agent before they go in `js/pace.js`. Not guessed.
- Done: بياتي on صول (his most-used Gulf maqam) is in the maqam list next to بياتي on ري (BAYATI_SOL, live).
- The rhythmic رش (↓↑↓↑ ↓ ↓) and the 6-step رش ladder after Tremolo 4 per beat.
- His starter songs (Gulf), only if the owner wants them: song data must be measured from a recording.

## The owner's wish list (2026-12-06, in his priority order)
Kept by the lead in his own words; an item is done only when it is live and he says it is good. "To check" = built, not
confirmed in the live app since.

A. Now: the upload must be right
1. The tremolo, really improved: found, shown as the same string with how many plucks, played really smoothly; low
   strings, very fast ones, two strings at once; a melody figure never played as a tremolo.
2. A fast second stroke right after a louder one gets its own note (builds .75-.79; a namer for quieter ones next).
3. The suggester (The Ear's adds, MISS2) improved more: soft plucks, fast strokes, tremolos.
4. Rely on the program where it and the measured signs agree and the chart says nothing; re-score the charts that way.
5. His numbers: 95-96 right notes in 100, and 90 or more on any recording uploaded (about 94.7 on the three truths).
6. The oud's sound: the clean "C" (the other strings answer more), the oud's own echo, never a room echo. Built in .80.
7. An accuracy estimate for any uploaded video (works on clean recordings only so far).

B. Next: what people will use
8. Live listening that is not fooled by his voice, a knock on the table or a ringing string.
9. The notes shown over the real player, readable even when the playing is fast; the player continues where he stopped
   (to check).
10. Record-my-oud that guides a beginner, tremolos included; nobody asks him to record until it does.
11. An ear like a person's: hears a song in imperfect playing; a number for how close the app's notes are to the video.
12. Decoration notes in Play slowly and Timed, and main notes not marked as decoration (to check).
13. Small ones: a Home button from deep inside a song; short names for uploads (both to check).

C. Later
14. Knowing the song: the app names the song uploaded.
15. UI and design, with him (the parked design pass waits on its own branch).
16. Ready to ship to people (the players' recordings leave the site first).
17. The oud check: how good an oud is by its sound (clear, ringing, even, buzz or fault), stable on the same oud
    recorded twice, every number a measured thing it can explain; a price word only once proven on ouds of known price.
18. Uploads with drums or background noise.
19. A voice over the oud (singing or talking on a video).
20. More recordings charted note by note: from him, when he wants; nobody asks or waits.
21. The lead suggests more features and notes them here.

Done or dropped by his word: the upload bar ("It's fine. It's good now."); the key chosen automatically (live); the
"Read it the other way" button (not wanted); correcting a note by hand, sending takes in an organized way and the test
recording (skipped by him).

## Future (owner, 2026-11-28: "not now, make it for future")
- Song cards: the string number and the finger number are hard to tell apart (owner, 2026-12-19: "kind of hard to distinguish between the [string] number and the finger ... that's an Astra job and it's for very much later"). Design work, later.
- **Clean code and architecture** (owner, 2026-12-16: approved, parked): split the largest files, remove finished switches, one clear
  workspace. The plan is in the team's private planning folder, under engineering. Start only when he says so.
- **Public launch** is parked. The team's private planning folder holds marketing direction, tester access, the audit
  fixes, pricing options, and consent and source-recording notes. Reopen it when the owner decides to publish.
- **The owner's home / first-run design pass** is parked on his word (2026-12-04: "design all later not now, we'll work
  on it really hard"). His files are kept privately; a clean merge onto build .56 waits on a local branch, untested.

## Now (owner, 2026-11-29)

- [ ] Improve recording-to-song pitch names and repeated-pick counts on clean imports first. See the recording import priorities below.
- [ ] Then make the controls clearer and guide the first visit from tuning to one successful pluck to Today’s Lesson.

## The owner's list, 2026-12-02 night (his order: "make the upload feature perfect ... correct notes 95 percent, and 90 or above on any recording uploaded")
Marks for each fix are written first in the team's private marks file; a fix that fails is out.
- [ ] **Octave.** On every real chart we can measure, NO note is written an octave too high (Player 1, Player 2 and the
  two sealed recordings: all their octave errors are written LOWER, where the player strikes the low string under the
  tune; the owner keeps that). The "too high" fault is seen only in his two uploaded phone videos (3 notes): one vote
  where the template read the wrong note, one soft low stroke just under the lift rule's 5 dB, one re-strike of a
  ringing re. Those videos' bass is cut, so pyin and CREPE hear the upper octave at every low la there. Tried and out:
  OCT, two forms of the rising-partials rule, the lift rule off, a 3rd-harmonic rule, a decay cut. Next: one count of a
  per-recording octave bias.
- [ ] **Fast strokes and tremolos.** Notes under 200 ms after the one before are the largest real miss (13 of the 36
  wrong notes on the working real chart). Seven finders died because they also wrote notes on a string that only
  rings; the newest one (FAST) is being checked on his bank's 192 real single plucks and his fast and tremolo files.
- [ ] **Notes outside the maqam, and the key read wrong on short clips.** A note off the seven notes the app read for
  the recording cannot be written; on his short takes most wrong notes come from a key read wrong. Needs a count by
  clip length first.
- [ ] **The decoration label (F1).** 119 of 189 notes on the working real chart are marked "listen only"; no rule passed
  (every rule that made enough of them main also made noise in pauses main). Since build .21 "All N notes" on the
  lesson screen lets him practise every note anyway.
- [ ] **Live listening (F3): other sounds and ringing play a note.** Build .25: a wrong note still ringing now counts once (take 010236: 78 -> 30); knocks and voice still open. 2026-12-11 (Claude, synthetic only): in Slowly a sung vowel at a wrong pitch, sung note names with a consonant attack (even at the asked note and its octave) and knocks on a table were not heard as notes (0 heard, 0 errors; fake mic). A real voice and real knocks on his iPhone are still untested. On his take, of 76 wrong notes 52 were real strokes
  of another string, 21 the note before still ringing, 1 like a voice. A count for "the same wrong note still ringing
  is one mistake" is in work.
- [ ] **Extra notes.** "A note whose pitch does not rise above its own fall is extra" failed (it caught 39 of 197 ringing
  notes and 8 real ones). No idea in hand.
- Done tonight: My takes button (.20); practise every note of an uploaded song (.21). The guided "Test recording" is
  hidden from Record my oud (.23): skipped by the owner's order; its work stays in the code for later.

## Owner-approved practice work, 2026-11-28
- [x] Recording comparison and private spot reports (Mirror review page, tools/lab/spot_review.py; Codex's draft, finished by Claude 2026-11-28).
- [ ] Join these lines: practise the end of one line into the start of the next (owner: "needs to be perfectly executed, smooth, and actually help").
- [ ] Install as an app (offline), after Codex's pitfalls list in Messages/For Codex/2026-11-28-claude-reply-review-page-pitfalls.md.

## Before the site is shared with anyone
- [ ] Remove the players' recordings in `media/` and their allow-list in `tools/check_docs.py` (owner's rule, 2026-11-28).

## Next features, proposed by Claude Fable 2026-11-28 (build only the ones the owner ticks in DASHBOARD.md)
Each is built on its own branch step, with a browser test in tools/lab, screenshots at 375x667, and the owner's try.
1. **Today's lesson (one button).** A 10-minute session the app builds: 1 min tremolo warm-up -> your hard notes ->
   the next line Slowly -> the same line by ear (Call and response) -> play it In time. Why: a teacher plans the
   lesson; the tools exist but he must choose between them. How: a queue of existing routes with a "Next" bar and a
   timer; no new listening code; progress saved per day; ends with a 3-line summary (what got better).
2. **Eyes-free mode.** In Slowly the app says the next note's Arabic name and plays it, so he looks at the oud, not the
   phone. How: Web Speech API (ar voice; fall back to the note sound only), spoken text ignored by the listener with
   the existing ignoreUntil; a switch next to By ear. Test: no false notes while it speaks (fake-mic + speech mixed).
3. **Real player: slow down and loop a phrase.** 50-100% speed keeping pitch, and loop the current line, with the
   notes showing. How: the video element's playbackRate + preservesPitch (already used), loop by line times from the
   pass. Recordings stay on the device.
4. **Quarter-tone trainer.** Hold مي half-flat (and سي half-flat) against the drone: a needle shows flat / right /
   sharp, 3 seconds steady = done. Why: the hardest thing on a fretless oud, and no app teaches it well. How: reuse
   the tuner's needle and onFrame pitch; target from the maqam; drone.fake() already protects the mic.
5. **Before and after.** For each line, keep his first take and his best take; one tap plays both. Why: he hears his
   own progress. How: takes are already stored (js/takes.js); add two pointers per line and a small player.
6. **Rhythm trainer (iqa').** Pick the maqsum pattern on an open string with the click; uses the raw onset hook from
   the tremolo meter; shows early / late per stroke.
7. **Install as an app + works offline.** Home-screen icon, service worker cache, fonts self-hosted.
Design clean-ups (small): Practice tab grouped as Warm up / Ear / Technique instead of one long list; a landscape
lesson layout for a phone on a stand; In time needs a clear moving playhead (see the bug in DASHBOARD.md).
Workflow: one command (a release_check script in tools, to be written) that runs check_docs, feature_test, coach_test and the BUILD match and
writes the result to a file the log entry quotes; a 5-minute iPhone checklist for the owner after each release.

## Order of work from 2026-11-26 (the cloud Claude's last handover)
Every change follows `docs/memory/teaching-and-ui/quality.md`. Do these in order; each is one small, tested step.
1. **Songs by the Mirror standard** (claimed: claude 2026-11-26) (`docs/memory/songs-and-audio/song-standard.md`): finish حب إيه from the owner's solo videos (he
   says the latest sample "does sound better"; remove the pickup before the first سي, keep soft notes), make his
   pick the default, then أحب الليل والسهرة. Candidate notes for Player 4: `tools/candidates/`.
   **2026-11-27: the owner calls Fable's Player 4 (`tools/candidates/hob-eih-player-4-mirror.json`) perfect and the
   others bad. Build every version by `docs/memory/songs-and-audio/fable-method.md` section 4. The bad candidates and tools/mirror are removed.**
2. **Real oud sound** (`docs/memory/songs-and-audio/oud-sound.md`): owner approved storing short single-note oud samples in a samples folder
   (2026-11-26). Step 2a (claimed: antigravity 2026-11-26): guided "Record my oud" screen (`js/record-oud.js`) with live
   tune check (5th string فا قرار) + labeled WAV `.zip` export; then build and test the sample player.
3. **Ease of use** (`docs/memory/teaching-and-ui/quality.md`): UI fixes 1–6 done 2026-11-27 (phone light/dark screenshots verified);
   remaining: UI fix 7 (unified line icons), ask the owner how it feels on iPhone, then sections C and D below.
4. **Listening on his real oud**: his next Slowly takes after release 2026-11-26.6 (less strict, soft picks count,
   late ringing ignored) say whether section A below still holds.

## Now (as of 2026-11-25): open work, handed over
**Read `docs/memory/songs-and-audio/transcription.md` first** (2026-11-26): the method for song data, why حب إيه keeps going wrong,
and the next steps in order. First job: rebuild حب إيه, then أحب الليل والسهرة, one version per recording.

The owner is on a small usage budget: work in small steps, test, release, log. He wants the app simple, consistent
and trustworthy ("users can trust it and rely on it for learning") and may share it with other people.
Listed in the order he asked for. Each item says where to look and how to know it is done.

### A. Listening he can trust (most important)
- [ ] **One misheard soft pluck desyncs a fake-mic Slowly test** (2026-11-27): حب من تحب Player 1, the soft سي at 2.84 s
  read as 48.5 in some runs; then the test stays one note behind (18/63, 72 mistakes). With a real player it costs one
  false "wrong". Seen 2 times in 9 runs of builds with the design D UI, 0 in about 12 live runs: check whether UI load
  makes the misread likelier (decision log in the test copy, as in the log entry of 2026-11-27).
- [ ] **Mirror check of the owner's takes** (owner 2026-11-27: "if there is a way ... it can use the mirror to see if
  your takes were correct"): a new tools/take_check.py (to build) reads a sent take (m4a + JSON), measures every pluck the
  Fable way (onsets + pyin), lines them up with the asked notes (order for Slowly, beat for In time), and reports right /
  off by N cents (as finger advice) / skipped / extra, plus where the app's own live judgement disagreed. Runs on the Mac
  (Python), not in the app. Test first on a rendered take with planted mistakes; his real takes have not arrived yet.
- **Found 2026-11-27 (waits for the owner's yes before fixing):** حب من تحب Simple, Slowly test: in some runs the
  listener hears a faint فا 0.35 s after each فا pick (strength 13-18; real picks 37-61) and counts it as a wrong note
  while waiting for صول (10-11 mistakes; the lesson still finishes). Same on the live build 2026-11-27.3 (2 of 9 runs)
  and on .4 (5 of 9), so timing decides. A real oud rings more than the test sound, so he may meet this too.
- [ ] **FIRST: Slowly regression** on the app's own render of حب من تحب (22/63, was 100% on 2026-11-22). Details and
  the one command to reproduce: newest entries of `docs/memory/logs/latest.md` (2026-11-26). Add this song to every
  regression run from now on.
- [x] **False notes in normal playing** (he played 12 picks, the app heard 46): fixed 2026-11-25 with a level-jump
  gate, see `docs/memory/songs-and-audio/detection.md`. Fast strokes below are what remains.
- [ ] **Fast repeated picks / tremolo are still miscounted** (strokes section: 62 notes for about 53 reference picks,
  12 real ones missed; the reference itself is unsure there). Needs a clean tremolo recording with a known count.
  Older notes: Onsets closer than 0.42 s are not gated at all (`_finishPending` in
  `js/audio.js`), so a ringing swell can count as a pick, and real fast picks have a weak click (rise 5–8) so a rise
  gate drops them. Evidence and numbers: `docs/memory/songs-and-audio/detection.md`, "Owner's calibration take". Use the fast picks in
  that take (4 quick picks per open string at about 9–12 s, 52–60 s, 61–77 s; tremolo on string 3 at 138–171 s; the
  recording is not in git: ask the owner to send it again if the scratchpad copy is gone). Idea not yet tried: count
  a fast repeat only when the level (dB) dips and rises again, not only on treble click. Done when: his take gives
  4 notes for each group of 4 picks and the timed مقسوم/خليجي tests and all drills still pass.
- [ ] **Double onsets on slow picks** (a weak onset 0.07–0.15 s before the real pick, his oud). Only the risha
  trainer's Slowly ignores them (0.18 s). Song lessons (`waitNote`/`alongNote` in `js/app.js`) do not. Same take.
- [ ] **String 6 on his oud reads about 37** (between دو 36 and ري 38). He was asked which note it should be and has
  not answered. Settings has "String 6 is tuned to" (default فا): until he sets it, the tuner shows string 6 far off.
- [ ] **مي half-flat on his oud**: he cannot play the بياتي scale yet. When he can, record it and check the app's
  target (51.3) and tolerance (−25/+45 cents, `js/analyze.js`).
- [ ] **In time on a real oud is untested.** His one In-time take (Fingers warm-up, 60%): every note 0.1–0.5 s early,
  timing 9%. Check whether that was him or the mic-delay estimate (clamped −0.05…0.15 s in `js/analyze.js`).
- [x] **The tuner only reads open strings.** Done 2026-12-11 (build .41, ANY_NOTE): "Any note" reads the nearest note of
  the song he is on, with cents, string and finger. Not on his iPhone yet.
- [ ] Nothing since 2026-11-22 has been tried on his iPhone except his takes: the share sheet with a zip, the speed
  ladder, Settings, the how-to sheets. Ask him for a screen recording of one full daily practice.

### B. Content that is still a guess
- [ ] **Video → notes → computer version must be the most consistent part of the app** (owner, 2026-11-25). Today:
  `tools/transcribe` finds notes, `tools/check_rhythm.mjs` compares rhythm across recordings, the owner judges by ear.
  Missing: one command that takes a video and gives a version plus a list of unsure places; a rule that notes and
  rhythm come from the same recording; rhythm written in beats (so a pause can't hide in decimals); running the
  rhythm check on every song (`--all` prints many player differences: decide which are style and which are errors).
- [ ] حب إيه Player 4: the check still prints the four فا (2.87 s, 8.95 s: long-short-long-short where others are
  even) and 8.01 s. He likes this version's feel: ask him before changing.
- [ ] **Stroke directions of بلدي, سعيدي, ملفوف, خليجي** are all down strokes by assumption (`js/pace.js`); the chart
  they came from is for drums. Measure from a lesson video of each rhythm on the oud (he can screen-record one).
- [ ] **Gulf rhythms** beyond عربي and رومبا (سامري, عدني, خبيتي) and **Gulf beginner songs** (انتي أجمل, احبك لو تكون
  حاضر, يبان الشوق): no written source; they need recordings. YouTube is blocked from the cloud machine.
- [ ] **First tunes and drills are from scores, not checked by ear** (`docs/memory/songs-and-audio/songs.md`, "Drills and first
  tunes"). The owner should listen to each once (Listen step) and say which sound wrong.
- [ ] **أحب الليل والسهرة** is weak: he is sending 2–4 more videos; rebuild by agreement across them.
- [ ] **حب إيه 4–8 s**: Player 4 now uses the teacher's captions; he has not confirmed it sounds right.
- [ ] His teacher's video about the 8 maqamat has not arrived: compare tonics (عجم on دو?), fingers and descents
  with `js/songs/maqamat.js` when it does. Other teachers finger one finger per half step; the app uses his rule.
- [ ] Wanted songs (نساي, سكة طويلة, يوم كنتي): need a video each; their maqam is unknown.

### C. Simpler and more consistent
- [x] **Two words for one thing remain:** since LOOP_GUIDE songs also go a step faster after a clean take, as the risha
  ladder does: one behaviour. The setting keeps the owner's name "Repeat until right"; since .55 its line says both
  ("… starts again by itself; a good one moves on, a little faster").
- [x] **Path step ticks are invisible rules**: each unfinished step says its rule (8c17bbd); since 2026-11-30.17 the
  risha steps say the whole rule paceOk() checks ("85% on time, 60 BPM or faster · strings 80% right", "on the scale").
- [x] **A tune from the path opens its line list**: no longer true (checked 2026-12-01 in a page: the دولاب step opens
  `#/lesson/1/slow`, its first unfinished line; path tunes are `homeSong`, so `openLesson` picks the next line).
- [x] **Result after a good risha run shows for only 5 s**: checked 2026-12-11: the next run waits 8 s with a countdown
  ("Faster: run 2 of N at 65 BPM in 8… (Stop to rest)", js/pace.js nextRun).
- [ ] **"Send to Claude"** means nothing to other people he shares the app with. Maybe "Share take", with Claude as
  one target of the share sheet.
- [ ] **Real recordings must be loaded by hand** per song from files sent in chat (old item, still true).
- [ ] The computer's oud sound beats on low strings much more than a real oud: fine for listening, misleading for
  self-tests (use `tools/plain/` renders for those). His own oud sound would be better (needs clean single notes).
- [ ] Old side branches on GitHub (`claude/wip-*`) can be deleted if the owner agrees.

### D. Design and UI notes from the 2026-11-25 review (seen, not fixed)
Reviewed from screenshots at iPhone size, light and dark. Screens that need the mic (practising, results, stars)
were NOT reviewed in that pass: do them first.
- [x] **Practising and result screens**: reviewed 2026-11-27 with `tools/lab/shots.cjs` (fake mic): calm, big note,
  clear result; no change needed. (Risha result and In time not shot yet.) Old note: Shoot them with a
  fake mic (`tools/run_test.js` flow) and judge size of feedback, wording, what the eye lands on.
- [x] **No welcome for a new user.** The welcome (3 questions) existed but skipped the intro's 5/6 question; since .51
  it asks "How many strings does your oud have?" when he has his oud (WELCOME_STRINGS); the low tuning is offered by
  the tuner when it hears it.
- [x] **The big button covers content.** Checked 2026-12-11 (375x667, scrolled to the end): nothing on the risha or
  tremolo screens sits under the button; the tuner's button is no longer sticky.
- [x] **Small tap targets:** an accessibility scan of 12 screens (2026-12-11, scratchpad ui/a11y_scan.cjs) finds no
  control under 44 points except the Settings switches, which sit in full-width label rows; the speed row fixed in .45.
- [x] **Small text while holding an oud:** measured 2026-12-11: the hint line is 15 px+, the chips' S2·F1 and arrows
  are 15 / 18 px while practising (10.5 px only before Start), the Next line 15 px since .52, the risha strokes big
  since .50. Left small: the neck drawing's labels (part of a picture) and the risha legend under the strokes.
- [x] **Sideways lists with no hint:** checked 2026-12-11: the lesson's note chips wrap (two rows in Slowly), the
  version is a "Version ›" row now, and the song's line chips wrap since .48.
- [x] **Risha screen is mostly empty for steady patterns**: since .50 (RISHA_HERO) one or two strokes are drawn 92x112,
  three or four 64x88; longer rhythms keep the small boxes.
- [ ] **How-to guides are text only.** Posture, risha grip and finger placement need a simple drawing each. With two
  cards in one sheet the title shows twice.
- [x] **Home leftovers:** checked 2026-12-11: the lead no longer repeats the path card, the waiting-songs list is
  hidden; since .54 My takes is grouped by day with "★ best" on the best take of each part and way of playing.
- [x] **iPad:** checked 2026-12-11 at 1180x820: home, songs, song, practice, path, settings and the tuner sit in a
  centred 760 px column (none stretch).
- [x] **Arabic font:** checked 2026-12-11: fonts/fonts.css loads Noto Naskh Arabic (5 files, OFL) and Amiri for the
  big notes; Geeza Pro is only the fallback.
- [x] **Dark mode colours**: measured 2026-12-11 (WCAG ratios, the pairs in use): muted on bg/card/card2 9.2/8.4/7.7,
  text on card 15.0, gold on card 9.6, on-gold on gold 9.9, ok on card 10.2, bad on bg 6.0, muted on the ok/bad/gold
  soft boxes 5.4/6.3/5.5, the upload name hint 5.8: all over 4.5. (Red text is never on the red box; only its border.)
- [x] **Sharing polish:** since .53 the page has a description and a link preview (title, line, the 512 icon); the
  home-screen icons were there; the installed app's colour now matches the page's (#120a05).
- [ ] **Arabic interface, later.** A beginner trying the shared site has limited English. Translate onboarding, Songs,
  Today’s Lesson and Listen / Slowly / In time first. Check right-to-left layout and keep the Arabic note names.
- [x] (2026-11-27, local branch claude/ui, waits for the owner) **Mixed icon styles remain:** home uses line icons, buttons still use emoji (🎤 ▶ ■ ↗ ⚙︎). Pick one style.

### Done recently (for orientation)
2026-11-25: fresh-eye design pass; same step words everywhere (Listen/Watch → Slowly → In time).
2026-11-24: how-to guides, drills, first tunes, Settings (5/6 strings, strings 5 and 6), across-the-strings training,
speed ladder, all takes in one zip, clicks stop on Stop, octave fix from his recording.
2026-11-23: Your path (8 stages), daily practice, risha trainer, the 8 maqamat, repeat until right.

## 0. Make it feel smooth (owner, 2026-11-21/22: "doesn't feel usable"; "the interface is the problem")
Done 2026-11-22: rebuilt as home → song path → lesson (Listen → Slowly → In time), one main button,
big note + neck drawing, green/red flash, "I hear" meter, moving lane, stars, settings behind ⚙︎.
Next: owner tries it on his phone and says what still feels off.
Too many choices before playing; Learn and Practice are split; loading recordings is a chore; feedback
is small text he can't read while holding the oud. Plan, one simple "Play" screen per song:
- [x] Real video on top, the CURRENT note huge in the middle, the next note under it.
- [x] One big button: Listen → Play with me (mic starts after a 3-2-1 count). No tab switching.
- [x] Feedback readable from a distance: whole screen flashes green (right) / red (wrong), big text.
- [x] Settings (version, part, timing, main notes, speed) behind one ⚙️ button; open each song on its
  best version (Hob Eih: Player 4 or Original); tap a line to pick it.
- [ ] Ask the owner for a screen recording of where it feels clunky before polishing further.
Diagnosis 2026-11-22 (owner: "doesn't feel reliable and usable enough"), in order:
- [ ] Reliability first: never tested on his phone mic + his oud. Get one take via Send to Claude, measure
  how often it hears right notes as wrong, tune until a correct note is never marked wrong.
- [ ] Notes he can't trust: rebuild each song's main version from the original recording, in beats.
- [x] First screen is all setup (song, version, switch, parts, "load the recording"), no notes visible.
- [ ] Recording must be loaded by hand each time from a file sent in chat.
- [x] Practice: 3 modes + timing switch (shown even in Wait mode, where it means nothing) + 18 controls.
- [ ] Computer playback sound is a synth, not an oud.

## 0b. From the three fresh-eyes reviews (2026-11-22)
Fixed the same day: stars need right notes AND timing; Stop = cancelled (not saved); big card shows the
note coming next in In time; result replaces the card; bigger neck with thin→thick strings; In time
lights only the line (no full-screen strobe); ✓/✗ mark; RTL fixes (بعدها, <bdi>); "I hear" uses the
song's own note names; quarter tones judged within ±30 cents; steady mic delay removed (≤0.15 s) and a
steady early/late is one tip; count-in at the song's beat; 60–100% speeds; stuck 3× → Hear it / Skip;
first-day card (strings, fingers, tune first); Back from a lesson → the song; iPad two columns.
Still to build, best first:
- [ ] A beat while playing (soft click or darbuka), after checking the phone speaker doesn't fool the mic.
- [ ] "Fix the hard bit": after a take, a 2–4 note drill around the worst spot, then back to the line.
- [ ] Maqam card on the song screen + مي half-flat trainer (hear Mi♭ / half-flat / Mi, then find it).
- [ ] "Today" button: tune → warm-up on weak notes → hard bit → one line in time; streak; weekly before/after.
- [ ] Better Claude loop: a 3-line plain summary on top of each sent take.
- [ ] Learn a long line in halves; echo game (hear 2–3 notes, play them back); picking-direction marks.
- [ ] Mic-delay check ("pick with the clicks") if the automatic correction isn't enough on his phone.

## 1. Make the song sound like the real song (top priority)
The owner's verdict (2026-11-21): the notes and timing still don't sound like the actual song.
Why: each version copies one player's decorated performance, transcribed with a basic pitch tracker,
and played back with a synthetic string sound. Plan:
- [x] **Use the original recording as the reference.** Found on archive.org; Original version added (2026-11-21).
- [ ] Use archive.org (and other legal download sources) for the other songs' original recordings.
- [ ] **Isolate the melody** from the orchestra with a source-separation model (Demucs), so the
  transcription follows the real tune, not one oud player's arrangement.
- [x] **Better transcription tools**: Basic Pitch (ONNX) used for the Original (2026-11-21).
- [ ] **Find the beat and write rhythm in beats** (e.g. سي 2 beats, دو 1), not raw seconds. Then the
  song plays in time at any speed, and "on time" means on the beat, like a real teacher counts.
- [ ] **Separate melody from decoration**: notes all players and the original share are the melody;
  the rest are optional ornaments, shown smaller.
- [ ] **Listening check with the owner**: an A/B page (original clip ↔ transcription, line by line)
  where he taps "sounds right" or "sounds wrong here". Fix every "wrong" before it goes in the app.
- [ ] **Real oud sound for playback**: record the owner's own oud, one note per position, and play
  the song with it. (A free oud sample library is the fallback; its download was blocked once.)

## Songs waiting for a video (owner asked 2026-11-21)
- [x] حب من تحب and أحب الليل والسهرة added from the owner's videos (2026-11-21)
- [x] حب من تحب: the part after "صول فا" (done 2026-11-22). Singer's name still unknown.
- [ ] Easy suggestions with published note sheets: Abadi Al Johar — نساي، سكة طويلة; Khaled Abdulrahman — يوم كنتي
Written notes for these could not be read online (sites blocked or no notes). Each gets added with real
timing once the owner sends a video of someone playing it.

- [ ] **حب من تحب Real player**: complete the Player 1 second-pass recheck. The private draft omits two unconfirmed
  لا labels at 5.201 and 10.844 s, scores 85/90 at 5 dB and 90/90 at 3.5 dB, and still has an unclear closing pick
  at 15.85 s. Verify the ending by ear and run the normal strict gate before replacing the chart.
- [ ] **Shared recording sources**: the site has reached an outside tester. Confirm shareable performances before a
  follow-up release of bundled Real player recordings. Private My songs imports remain available.
- [ ] **Clean iPhone imports**: test the owner's problem recording on build 2026-11-29.13. Compare
  wrong notes, missing picks and timing against the original audio before enabling any noise processing.

## Recording import priorities (2026-11-29)

- [ ] **Clean upload pitch accuracy first.** Local .14 verifies close pitch pairs, short re-plucks and detuning on
  the owner's takes. Three labeled excerpts match all 12 reference notes without extras. Check the unresolved
  rapid same-string stroke, the two finger drills with large tuning shifts and the reported instrumental opening.
  Repeat the browser test on a physical iPhone before release. After upload is reliable, improve live pluck hearing
  on separately labeled takes so ringing does not count as another pick.
- [ ] **Upload-only noise and singing check** (after the clean pitch work). Measure background in genuine quiet gaps
  and detect singing separately. Low noise or uncertain evidence bypasses processing. For clear high noise, test
  local cleanup between and under notes while protecting pick attacks. Pass only if the clean PCM and chart are
  identical to the bypass and noisy passages improve against the original. Live mic use is a later project.

- [x] **Catalog and website import quality**: shared repeat detection, a private strict Mirror review for catalog
  drafts, and a visible review action for phone imports. Details in `docs/memory/songs-and-audio/upload-in-app.md`.

1. **Fix iPhone Photos imports.** Reproduce with the original rejected file. Check whether the picker, container,
   or audio codec is the blocker. Extract the audio track on-device where possible, with an actionable fallback
   for unsupported files. Verify selection, analysis, save, and Real player on a physical iPhone.
2. **Test oud isolation on the two noisy uploads after clean imports.** Keep the originals private. Compare the raw audio, light
   cleanup, and the existing Mac Demucs experiment. Test the other stem alone and with bass retained. Use Whisper
   to flag likely speech for review. Check mixed passages for lost oud attacks, quarter tones, and tremolo.
3. **Integrate the winner in recording import.** Compare false and missed notes, pitch, timing, sound and runtime
   using Mirror and listening on the two noisy clips plus a clean control. Keep original playback and its
   timestamps. Enable cleanup only if it helps the chart, and retain the clean import path.
4. **Improve Clean Tone Check after the upload and UI fixes.** Compare controlled takes with intentional buzz,
   weak and strong attacks, clipping, room noise and different instruments. Score audible traits such as buzz,
   attack, pitch stability and sustain. Keep instrument comparisons in the test notes.
5. **Audit all website Real player versions.** Check every recording against its own chart and playback clock.
   Start with Player 1's second pass of حب من تحب, then cover the rest of the catalog. Verify any changes with
   the strict Mirror gate and listen against the same source.

## 2. Create a song from an uploaded recording (owner, 2026-11-29: wants it as a feature; pilot v2 works on Mac, see the log 2026-11-29)
### The plan (owner, 2026-11-30 afternoon; gate: Claude Fable) (claimed: claude 2026-11-30)
His words: "build both ... now we have two extra systems right? the one that proves notes are real, and this flow
thing"; "teach it on real recording also teach it to identify the songs better and be more sure"; "fix the agreement
or the sureness of this still strict system"; "build something that makes the oud sound natural and rendering will
be smooth as if someone is playing"; "record these and make them into a plan and initiate it". Sound only (no hand in
the picture), no guessing, no loosening of "sure", the site's existing songs untouched. Goal: an uploaded video
becomes the exact notes the player plays, about 95 in 100, and the computer version sounds played.

**A. Names (the strict system agrees more because it is right more).** First builder, `js/upload-analyze.js`, one
change at a time, each kept only on the exam (dev, then the gate's sealed run):
1. Build .10: سي half-flat and high مي half-flat can be written (kept on dev: missed 1.9 -> 0.3%).
2. The octave rule's two guards (41 of 45 lifts wrong on made; on real the readers' largest disagreement is an octave).
3. The sieve's comb floats to the player's hand (the critic: fit each candidate's pitch within 35 cents, then score).
4. The key-shift guard (two takes moved on a tie of 0.001).
5. Names outside the maqam (the lean), judged on planted names.
6. The bright band (read the name above 1.5 kHz where old notes have gone quiet), after its one-hour print.

**B. Proof that a written note is real (Roll call, `docs/memory/songs-and-audio/roll-call.md`).** Second builder, Mac
first, Python, new files only:
1. The planted exam: real strokes of known name and time planted into real recordings (his videos and uploads),
   with speed twins and an exam of the exam on made sound. This is also the "teach it on real recordings" material.
2. The stroke's signature with its pass marks (tests A to E).
3. Missed strokes from single-detector candidates judged by the signature. (The pulse was built and failed every
   pass mark on 2026-11-30: dropped.)
4. Teaching: fit how the readers are combined on planted names from many real recordings, tested on recordings held
   out; kept only if the exam and the held-out planted score both go up.
5. What is proven is ported into the app.

**C. Flow of the song (`docs/memory/songs-and-audio/song-sense.md`).** After B1, same builder:
1. Name that song: an upload is matched to the app's songs and to his other recordings by its tune (steps and
   long-short pattern, any key); the catalogue of his 42 recordings comes out of it.
2. The role scorer (main, repeat, decoration, accompaniment), then roles from the maqam's ladder of rest.

**D. The sound.** His choice on 2026-11-30: "ring 2" (notes ring under each other and the open strings answer every
note; no room, no levelling; the levelling added a hiss he heard, and ring 2 has a faint one to remove). First
builder puts it into `js/plucks.js` and the reference renderer after A2, with accents. Later, after A to C: more work
on a natural oud.

**E. Truth.** The made exam (sealed half by the gate only), the planted exam, his Record my oud phrases when he
records, and his ear on notes-alone samples in the chat. "Check my phone" for the first iPhone numbers.
**The library run** (owner, the same afternoon: "all recordings of songs you have and takes can be run as tests, to
measure how much better it has become"): every recording we hold (his 88 takes, his 42 videos and uploads, the players'
recordings in `media/`, the pilots) is read by every build, and one private table per build says, per recording and in
all: notes written, share sure, share where the readers disagree about the name, picks dropped, the planted score, the
exam score where a chart exists, and how many notes changed against the build before. A build is compared with the one
before on the whole library, not on a few clips. Second builder, with B1's scorer.

**Changes to the plan after asking the team (2026-11-30; the owner asked each of them for a view; gate's choices):**
- Order of A: A2 (octave guards), A4 (key-shift guard), then the sound (D), and A3 (the floating comb) only AFTER the
  planted exam exists: made notes are copies of one pluck, so the made exam cannot show what A3 does (critic; the
  thinker and the first builder say the same from their sides).
- The library run's first table ("before") and the planted exam come before any more naming change is kept.
- A sealed set of real recordings: the third of the recordings the second builder holds out, never looked at by a
  builder beyond totals; the gate counts how often the sealed parts are run.
- What "95 in 100" is measured on is fixed: the sealed made score, and the planted score on the sealed real recordings.
- The four recordings read badly as a whole (66-79% of names disputed): looked at first; a plain "key not read"
  verdict and a label for the kind of recording instead of names nobody can trust.
- New A step (critic): a low-comb guard in the sieve (a candidate that matches only even multiples, or only multiples
  of three, loses to the higher note); first its table of steps on the real recordings.
- Fast strokes, two new ideas to test on planted tremolos and the made tremolo drill with the same pass marks as the
  failed pulse: a note that does not fade is being struck again (thinker); the phase of a note's own partials jumps
  at each stroke even when the level hardly moves (critic). Until one works, a fast stretch is marked as not counted.
- Teaching (B4) is the step most likely to fail (both minds): tried only after the exam of the exam; fallback: fixed
  rules with each recording's own bars.
- Speed (first builder): results cached by stage, so a naming-only change is measured in minutes, not an hour.
- A stable Slowly test on a made song (the one from video 2 is flaky on every build).
- One test that the Mac's Python tools and the app's JS give the same numbers on three files; a time budget on his
  iPhone (a 3-minute video read in 2 minutes), checked by "Check my phone".

**The plan as fixed after all four answered and the two minds argued (gate, 2026-11-30; this order replaces the lists above where they differ):**
0. *Find the cause with exact truth before more cures* (the critic's bet against the thinker's bet). The made exam is
   made real one step at a time, truth staying exact: notes ringing under each other (ring 2), each note 20 cents and
   6 dB off at random, the same notes 2 times faster, then a room and a levelling. The step that takes RIGHT down and
   the readers' disputes up is the cause, with its size. First builder, right after the stage cache.
   And one taste test for the owner (five renders of his perfect chart, one kind of fault each, blind): which fault
   is the one he hears in the bad videos, names, dropped strokes or added strokes.
1. First builder after that: A2 (octave guards), A4 (key-shift guard), then the cure the step-0 result points at
   (the floating comb at the player's own scatter, the low-comb guard with its table, or shorter windows for fast
   notes), then D (ring 2 and accents), then a stable made-song Slowly test.
2. Second builder: B1 as a PILOT on four recordings with its three honesty checks (a planted note against the same
   note truly rendered in on made sound within 2 points; a sorter must not tell a plant from a real note; anchor names
   frozen from the baseline), each score printed with its difficulty (gap, level over the bed). Then the library run's
   "before" table with the key read and the kind of recording. Then C1, name that song, BEFORE B2: a recognised song
   turns its approved chart into truth on real sound. Then B2 and B3, knowing that certain lone strokes are scarce (11
   in four recordings) and that "nobody played" is not empty in dense music.
3. Cut or parked: B4 as a fitted model (both minds: it can learn the planted notes, not the oud); "teaching on real
   recordings" stays as each recording teaching the app its own tuning, pitches and bars, and as the planted exam.
   A5 (names outside the maqam) and C2 (roles) wait until names are proven. The pulse and the hand are dropped.
4. Honest outputs meanwhile: "key not read" for a recording read badly as a whole, "fast stretch, not counted" where
   strokes cannot be counted yet.
5. Measured the same day on the one real recording with a chart: where the witness sieve disputes the written name
   (18 of 193 notes), the chart sides with the written name 15 times, the sieve 2. A dispute is not a wrong name.

## Automatic checks: the owner is not the judge (owner, 2026-11-30 night)
"dont use me as judge make stuff automated"; "you send me samples just to listen"; "I want you to be sure you're correct".
Every decision about the upload analyzer is taken from marks fixed before the run; samples go to him only to listen.
- [ ] **Exam scorer one to one** (found by Codex): `compare()` pairs each expected note with one written note, in time
  order; surplus = added. Two tiny regression cases and a correct double. Then the dev baseline again. (first builder, tonight)
- [ ] **Onset bar V1** (the mean of the window's frames not above the candidate): partial on 2026-11-30 (dry twins missed
  under 120 ms 38.4% -> 23.7%, 4 added in 2073; tremolo soft 52/144, mark 130 not met). Slow made, then dev exam. V2, V3 closed.
- [ ] **Naming: all of "before" off, floor from the sound after the pick** (solver; 57/70 against 53/70 rendered-in): dev exam.
- [ ] **Hand truth for false repeats**: written repeats in the real videos labelled STROKE / STILL from the picture (lab
  truth only, never in the product). Then the measures that part them, then a guard for same-name picks. (second builder)
- [ ] **A fair bed for the twins** (shaped noise, no stitched frames) and **36 sealed tremolos** for the gate's final run.
- [ ] **The labelled print** (critic): for every local maximum of each detector, peak minus mean / median / quartile in raw
  units, labelled stroke or not (tremolos, slow made, dry twins, the 75 pluck tails). Says whether any one-line bar can pass.
- [ ] **The bar that does not sink**: bars are shares of the file's own 99th percentile and median, so background alone
  gets notes written. A step in the envelope's own units plus a floor from the recording's quietest stretch (critic).
- [ ] **Automatic report** (Codex's proposal): for a candidate analyzer, run the marks, pick its largest regression, and
  export that passage as original + notes alone, privately, with build and tuning; no approval control.
- [ ] **Loudness per written note** (critic): a found soft stroke is played as loud as a loud one; check by rendering a
  test tremolo's TRUE strokes through Listen against its source before judging any tremolo by ear.

**Owner's later wishes (2026-11-30, kept on the live board's "To do" too):** (a) soft plucks and notes that linger:
know when a player plays softly or lets a note ring long, and play it that way (with accents: each note's loudness and
its length from the recording); (b) a less piano-like colour for ring 2 (measured 1.9 dB darker above 2 kHz); (c) the
board stays simple: a chart, three lines of now, his list as plain bullets.

**Owner: Claude (Fable) from 2026-11-30 (claimed: claude 2026-11-30).** Plan the owner agreed to, in order: (1) the exam (`tools/lab/exam/README.md`), built; (2) more right notes, one change at a time, each kept only if the exam's dev half goes up: pitch from the new sound at the pick (30.1's attack check fixed 4 notes of Four fingers), bass and melody picked together, a phrase check for lone jumps, soft missed picks only when all three witnesses agree, maqam and tuning tested on the made exam; (3) a stricter pluck bank and a Record my oud update so he can re-record weak positions easily, results sent by ntfy; (4) tremolo, parked (he is not sure of the approach); (5) a short "check these notes" screen for unsure notes. Target: 90%+ then 95% right on clean solo recordings.
Owner 2026-11-30 on the samples: smooth joins yes; the player's-loudness version no ("more muted"); unsure notes are real notes and stay. (9) **Song sense** (`docs/memory/songs-and-audio/song-sense.md`): understand what makes it the song (main notes, decorations, phrases), so roles do not depend on his ear; design done, an Opus worker builds it under Fable's review. (10) The exam's real part leans on the app's charts, which he calls decent, not perfect: the made recordings stay the main measure, and his Record my oud test phrases become the real-playing answer key when he records them.
Added by the owner 2026-11-30: (6) played, not cut: how the plucks are joined (`tools/lab/oud/render_import2.py` samples sent; then `js/plucks.js`); study how real players' notes overlap; (7) strings 5 and 6 depend on the player's tuning; (8) video 2 seconds 7-11 still sounds wrong to him: see upload-in-app.md, waits for his ear on three variants. First exam score: the key and tuning reading is the first fix (made 76.9%, real 83.8%, takes 49.1% right).
**His plucks: live in Listen 2026-11-29.7.** CREPE runs in the browser (PESTO removed in 2026-11-30.2). (see `docs/memory/songs-and-audio/upload-in-app.md`).
**Built in the app 2026-11-29.5 (My songs, `docs/memory/songs-and-audio/upload-in-app.md`). Left: iPhone/iPad trial and maqam runner-up choice.**
The Mac reference is `tools/lab/import_pilot.py`. The browser finds picks, maqam and tuning offline, then applies
Three Witnesses to decide which notes to practise. The source audio stays in My songs for comparison.
- [ ] Maqam list for the detector: add the variations (e.g. Huzam, Nikriz, Nahawand Kabir, Hijazkar, Shawq Afza, Bayati
  Shuri, Saba Zamzam, Rast with سي½♭ / سي♭ descending, Sikah Baladi) with their real quarter-tone sizes; test on the pilots.
Owner uploads a video of a song → the app writes out the notes → he checks them → saved as a song.
Plan:
1. Upload: video or audio file from the phone.
2. Audio: extract it; optionally isolate the oud or the melody (Demucs).
3. Tuning: find the player's offset from standard (best fit to the maqam).
4. Notes: pitch + picks with Basic Pitch / CREPE (in the browser via its JS/ONNX version, or done by
   Claude when the owner sends the video in chat).
5. Rhythm: beat tracking, notes written in beats.
6. Where to play: choose string and finger for each note (lowest hand movement, open strings first).
7. Lines: split at long notes and breaths.
8. Review: side-by-side listening (original ↔ transcription), owner fixes or confirms, then save.
Until it exists: the owner sends a video in the Claude chat and Claude adds the song by hand.

## 3. Ideas to make it a real coach (to discuss with the owner)
Progress
- [ ] Daily practice plan (5–15 min) built from weak notes and past takes; streaks.
- [ ] Speed builder: each clean take raises the tempo 5% until full speed.
- [ ] Progress charts per line over days ("line 2: 60% → 90% this week").
Hearing and hands
- [ ] Oud neck view: a drawn neck shows where to press, and a live dot shows where your pitch lands
  ("a few mm toward the body").
- [ ] Your pitch line over the reference pitch line after each take (see exactly where you drift).
- [ ] Ear training: the app plays a note or a short phrase, you find it on the oud, the mic checks.
- [ ] Quarter-tone trainer for مي half-flat and other Arabic notes.
- [ ] Warm-ups: finger exercises and scales with mic checking.
Rhythm
- [ ] Rhythm trainer with darbuka patterns (baladi, maqsum, saidi) and a picking-evenness score.
- [ ] Tremolo (riyasha) trainer: picks per second, evenness, endurance.
- [ ] Down-stroke / up-stroke marks in the notation.
Music
- [ ] Maqam explorer: Bayati, Rast, Hijaz, Saba, Nahawand — hear them, see them on the neck, drills.
- [ ] Play along with a backing track (darbuka, or the original song with the melody removed).
- [ ] More songs, chosen by the owner.
Tools
- [ ] Latency calibration for play-along.
- [ ] Notation options: Arabic names, Western names, string/finger only.
- [ ] Export a short video of a take with the notes on screen, to share.
- [ ] Optional automatic sync of takes so Claude sees them without tapping Send.
- [ ] Camera check of posture and pick angle (much later).

## Done
- [x] In the 2026-11-29.1 candidate, Slowly ignores an optional pick in front of its expected note. Browser coverage includes the 8.233 s decoration in أحب الليل Solo.
- [x] Today’s Lesson, adjacent line joins, offline practice and approved My oud listening tracks (2026-11-28).
- [x] Main notes only switch; More versions section; phone layout polish (2026-11-21).
- [x] Real recording player with notes in sync; recordings tuned to standard and sent in chat (2026-11-21).
- [x] Tuner, song map, wait / play along / free play, feedback, saved takes, Send to Claude (2026-11-21).
- [x] Song library with versions: Player 1–4, Lesson, Simple; repeated picks shown as ×n (2026-11-21).
- [x] Note sheet (whole intro, 14 lines) and Tónos versions; "Judge my timing" switch; Practice header;
  Practice button on each line; songs waiting for a video listed in the song picker (2026-11-21).

## From 2026-11-28 (Claude, owner: "make this even more better")
- Tremolo with a recorded sample: he records tremolo on دو (string 1 open) and لا half-flat (string 2 finger 1),
  4-5 s each; one tremolo note at 7.91 s of أحب الليل swapped for it; blind A/B x5, pass 4 of 5 (Codex's test).
- Learn from his 88 takes: accents, gaps between picks, ringing, tuning drift; test on sessions held out first.
- His oud in the app (oud-7r4): Codex’s private bank has 52 graded plucks/19 pitches, strings 1–4. Release needs a single build that passes the three strict gates and the browser regression rounds. Strings 5–6 use the synth until approved plucks are available.

## Later (owner, 2026-11-29)
- Make the project more private: private repository (GitHub Pages then needs a paid plan) or another host. LICENSE says All rights reserved for now.
