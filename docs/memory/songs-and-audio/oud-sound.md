---
authority: rule
status: plan (not built)
---
# Real oud sound: from the owner's plucks to the app's playback

Goal (owner, 2026-11-26): Listen and "Hear it" should sound like a real oud, also when notes are fast, instead of
the computed sound in `js/audio.js`. This page is the whole method: what he records, how an agent checks and cuts
it, how the app plays it, and how to know it is good. Follow it in order. Nothing here is built yet.

## Before anything: one decision that is the owner's
**Decided (2026-11-26):** the owner said yes ("its fine, its only my oud") to storing short single-note samples of his
oud (no voice, no room talk) in a `samples` folder at the repo root. When samples are added, update
`tools/check_docs.py` to allow audio files only in that folder and only under 80 kB each.
He also asked for a guided in-app recorder (`js/record-oud.js`, route `#/record-oud`, linked from Settings) so he
can check tuning (5th string = فا قرار), follow the exact sequence below without talking, and export labeled WAVs
in one `.zip`.

## What the owner records (about 5 minutes, once)
Phone on a table 30–40 cm in front of the oud, quiet room, Voice Memos set to Lossless. Tune first with the app.
Say the string number before each string. Let every note ring until it is gone (about 3 seconds). Medium loudness.
For each string, thickest to thinnest (6 or 5 strings, as in Settings):
1. Open string: down stroke (صد) ×3, then up stroke (رد) ×3.
2. Finger 1: صد ×3, رد ×3.   3. Finger 2: صد ×3, رد ×3.   4. Finger 3: صد ×3, رد ×3.   5. Finger 4: صد ×3, رد ×3.
   (Fingers where the app puts them: a whole step, three, four and five half steps above the open string. On
   string 3 also the half-flat مي with finger 1; on string 2 the half-flat سي with finger 2.)
Then two extras on string 3: the same open note picked 8 times fast (صد رد صد رد…), and 5 seconds of tremolo.
One long memo is fine. If a note buzzes or is clearly out of tune, play it again and say "again".

## What the agent does with the memo (each step has a pass mark)
1. **Cut**: find each pick (level jump of 8 dB or more), cut from 5 ms before the pick to where the note is 40 dB down
   or the next pick, fade the last 30 ms. The spoken numbers separate the strings. Pass: 30 picks per string, or
   the missing ones are listed for him to re-record.
2. **Name each note**: measure its pitch (median over 0.1–0.6 s). It must be within 60 cents of an expected note of
   that string (open, fingers 1–4, the half-flats). This is also the **finger check**: a note that lands on the wrong
   pitch class is a wrong finger position: list it ("string 3 finger 2 sounded مي, expected فا").
3. **Tuning check**: report cents off for every open string and every fingered note in one small table and send it
   to him. Open string more than 10 cents off: ask him to retune and redo that string. Fingered note 10–35 cents
   off: correct it by resampling (pitch shift) to the exact target, and tell him which way his finger tends to sit.
   More than 35 cents: re-record. Half-flats are corrected to the app's targets (مي 51.3, سي 58.3), not to 51.5.
4. **Choose**: of the 3 takes of each note and stroke keep the 2 cleanest (no buzz, steady pitch, similar loudness).
   Normalise all kept samples to the same loudness (RMS of the first 300 ms), keep the natural decay.
5. **Pack**: mono, 32 kHz, AAC `.m4a` or MP3 (both play in Safari), about 2 s each, target under 2 MB in total. A small
   JSON map: for each sample its midi, string, finger, stroke (down/up), file, and gain.
Pass for the whole set: every note the songs use (`js/notes.js`) has a sample within 2 half steps on the same
string, and he has heard the table and agreed.

## How the app plays them (`js/audio.js`, oud-sound section only; the Listener is not touched)
- `schedule()` picks the sample for the note: same string and finger if it exists, else the nearest sample on that
  string shifted by `playbackRate` (at most 2 half steps), else the synth as it is today. The synth stays as the
  fallback for missing samples and while samples load.
- **Not the same sample twice in a row**: alternate the 2 takes (round robin), and use an up-stroke sample for every
  second pick of a fast run (two picks of one string less than 0.35 s apart).
- **Fast notes**: when a string is picked again, fade the old voice on that string over 15–30 ms (the risha stops
  the string); voices on other strings keep ringing, as on the oud. Never cut a voice without a fade (clicks).
- **Tremolo and repeats faster than 0.12 s**: start the sample 10–20 ms in (softer attack) and at 80–90% gain, so a
  run does not sound like a machine gun. Compare by ear with his own fast-picks and tremolo takes.
- Loudness: one master gain so Listen is as loud as today; a soft limiter at the output.
- Loading: fetch and decode after the first tap (iOS needs a user gesture for audio), show nothing, play the synth
  until ready. Keep the decoded buffers in memory; never block a lesson on a download.

## How to know it is good (all must hold before release)
1. **Owner's ear**: A/B of one line of حب من تحب: real player, then the app with samples. He says it sounds like an oud.
2. **Fast playing**: the same A/B for a line with a fast run (حب إيه line 3) and for a risha rhythm in Watch.
3. **The app still hears itself**: the regression set in `docs/memory/songs-and-audio/song-standard.md`, rendered with the NEW
   sound, still passes 3 times each on a quiet machine (the tests feed the app's own sound into its listener).
4. **Phone**: first sound within 1 s of the first tap on his iPhone; page weight up by less than 2 MB; works offline
   after the first load (or falls back to the synth).
5. Setting in Settings: "Oud sound: My oud / Computer", so he can always go back.

## What can go wrong (seen in this project already)
- The computed sound's low courses beat strongly and gave the listener false onsets; sampled low strings may do the
  same or less. Re-run the listener numbers in `docs/memory/songs-and-audio/detection.md` after the change, do not assume.
- A sample that starts late (silence before the pick) makes every note late: check each cut starts within 5 ms.
- Pitch-shifting more than 2 half steps sounds wrong (the body of the oud moves with it): record more notes instead.

## Design for the real-sample engine and the voice memo (Claude Fable, 2026-11-28; not built yet)
Source: the owner's 194 plucks (record-oud zip, 2026-11-28). He allows the plucks in the public repo; his voice never.
Antigravity's check: every position read 6 of 6, open strings within 12 cents, fingered notes 14-32 cents flat.
**Engine (in this order, each step tested before the next):**
1. Prepare offline: trim each pluck to its onset, correct its pitch by its own measured error (a few cents, no audible
   change), match loudness by the first 200 ms, cut to about 2.5 s with a fade. Check each with pyin: target within 5 cents.
2. Pick the sample by the note's own string and finger (song notes already carry them), so it sounds like the real
   fingering. A note that was not recorded (quarter tones) = nearest pluck on the same string, shifted under 1 half step.
3. Round-robin: 3 down and 3 up takes per position. Never the same take twice in a row; fast alternating notes use
   down/up as the risha marks in the lesson show. This removes the machine-gun sound.
4. Strings behave like strings: a new note on the same string cuts the old one in about 15 ms; notes on other strings
   keep ringing.
5. Music, not a typewriter: play each note at the loudness measured for that note in the player's recording (the
   mirror already has the timing; add the level), keep the fast-repeat rule above (start 10-20 ms in, 80-90% gain).
6. Size: compress (AAC, mono), load only the notes the current song uses, cache for offline use.
7. Switch in Settings: Computer oud / Real oud. Any user can record his own oud and use it (kept on the device).
**Tests:** every song line rendered with the engine passes Slowly 3 times; one line sent to the owner three ways
(computer, real plucks flat, real plucks with the player's dynamics) and he picks by ear before more is built.
**More uses of the same plucks:**
- A realistic test player: render the songs from his real plucks (with their real ringing) as fake-mic takes. This is
  the best way to reproduce the echo problem and to test the tuner on strings 5 and 6.
- Dropped by the owner 2026-11-28: a "My oud report" about where his fingers land.
**Voice memo (he plays and says what he plays): scratchpad only, never in git.**
- It is labelled truth from the player. Split voice from plucks (plucks: sharp start, steady pitch, decay), measure each
  pluck with pyin, list: time, what he said, pitch measured, string and finger, name the app would show. Where his word
  and the app's name differ, the app follows his word.
- Words: no hearing agent is online until 3 December. Either ask him to allow a small local speech model, or show him
  the table with times and let him confirm the names. Do not guess what he said.
- Same pipeline as the tool "Write what I play": notes heard -> rows -> a saved exercise or version, checked against his
  own recording with the gate.
- Compare with the players: measure where each player really puts the quarter tones (مي and سي half-flat, in cents) and
  where he puts them. Use the players' measured cents as the targets of the quarter-tone trainer, not theory.

## Measured on the owner's 194 plucks, and the method to follow (Claude Fable, 2026-11-28)
Measured with pyin and level meters on every file (script kept in the session scratchpad; redo with tools/lab when built):
- Format: 32 kHz mono, each file 2.7 s, pick starts 0-0.15 s in, nothing clipped.
- Set: 6 strings x (open + fingers 1-4) x 3 down + 3 up = 180, plus the two half-flat positions (string 2 finger 2,
  string 3 finger 1: 6 takes each), plus 8 fast picks and a tremolo on string 3.
- Pitch: takes of one position agree within 0-30 cents; fingered notes sit 20-30 cents flat (string 3 finger 1 is +15).
  Down and up strokes have the same pitch.
- **Level is low and uneven**: peaks -44 to -25 dBFS, background noise -64 to -59 dBFS. Loudness inside one position
  differs by up to 15 dB; down strokes are 2-9 dB louder than up strokes.
- **Strings 5 and 6 are only about 8-10 dB above the noise** (strings 1-2: 20 dB or more). Raised to playing level they
  will hiss. Best fix: he records strings 5 and 6 again with the phone about 20 cm from the sound hole. The recorder
  page should warn "too quiet, move closer" (level check before each string).
- Ring: string 1 fingered notes die in 0.55-0.7 s, open and low notes ring 1-2 s or more (natural; keep it).
**Method (do the steps in order; each has a pass mark; stop and report if one fails):**
1. Choose takes. Per position drop a take whose pitch is over 15 cents from the position's median, or 8 dB quieter
   than its median. Keep at least 2 down and 2 up. Pass: every position has them (else list it for re-recording).
2. Clean the noise once, the same way for every file: one noise profile from the silent starts and the last 0.2 s of
   all files; spectral subtraction of at most 10-12 dB, smoothed; no gate (a gate makes notes pump in and out, which is
   the "edited" sound he does not want). Fade the last 0.15 s. Pass: after step 4 the end of each file is at least
   30 dB under its start; positions that fail go on the re-record list.
3. Tune. Shift every take of a position by that position's median error (not take by take: the small differences
   between takes are what make it sound alive). Half-flat notes use the half-flat takes. Pass: position median within
   5 cents of the target, measured again with pyin.
4. Level. Set each position's median loudness (first 0.2 s after the pick) to the same value; squeeze the differences
   between takes to +-1.5 dB; keep up strokes 1.5 dB under down strokes. Pass: measured.
5. Trim to 5 ms before the pick (keep the risha click), no fade-in over 2 ms.
6. Engine rules: sample by the note's string and finger; round-robin, down for normal notes, down/up alternating for
   fast runs and repeats (as the risha marks show); a new note on the same string cuts the old one in 15 ms, other
   strings ring to their natural end; no artificial release; notes faster than 0.12 s start 10 ms in at 85%; the
   level of each note follows the player's recording, limited to +-6 dB; timing is the mirror's timing, untouched.
   A note with no take: nearest take on the same string, shifted by at most 2 half steps.
7. Prove it: (a) the numbers above; (b) every line rendered with the engine passes Slowly 3 times; (c) the mirror: run
   the gate (`tools/verify_version.py --strict`) with the RENDER as the recording: every note at its time and pitch,
   100%; (d) the owner's ear: حب إيه line 1 as computer / his plucks plain / his plucks with the player's dynamics.
Not built or heard by anyone yet. The noise finding may also explain the tuner's trouble on strings 5 and 6 (not proven).
- 2026-11-28, first listening clips sent to the owner (made offline by Claude Fable with a light version of steps 2-6:
  a short tune on strings 1-2 and a run on strings 5-6, each with and without hiss cleaning). Waiting for his ear.
  He recorded strings 5 and 6 with the phone at his left side, the others with the phone in front: that is why they
  are quieter. A friend may record his oud too (same page, same zip); it needs the friend's OK before it goes online.
- 2026-11-28, owner's ear on the first clips: strings 1-2 "decent, like someone playing, can improve"; strings 5-6
  "really bad", a fabric/moving noise. He will record strings 5 and 6 again with the phone in front.
  Voice memo checked (246 s, much louder than the zip: plucks 20-25 dB over its noise): it has clean long open plucks of
  strings 6, 5 and 4 but only 1-4 plucks of each fingered low note, so it cannot replace the low-string set.
  Second clip sent: حب إيه Main lines 1-3 with his plucks (mirror timing, fast notes alternate down/up, the app's low
  Fa mapped to his string 5 open). Waiting for his ear. Note for the engine: the app's string numbers for low notes do
  not match the recorder's (app says string 6 for Fa 41; his zip has string 5 = 41, string 6 = 36): map by pitch.

## Fast picks and ringing: what the owner heard, and the method (Claude Fable, 2026-11-28)
Owner on the حب إيه clip (lines 1-3, light engine): fast plucks do not sound good, second 3-4 (فا x4) is the worst,
string 5 is bad (recording, he will redo it). His point: on a real oud a string keeps ringing until that same string
is plucked again. He is right, and the light engine got three things wrong:
1. It cut the old note in 15 ms and started every repeat from silence, so each فا sounds like a new stamped sample.
   On a real oud the string is already moving and the body is still sounding when the risha comes back.
2. It alternated down and up takes that differ a lot (up strokes 2-9 dB quieter and brighter), so a run sounds uneven.
3. It lined takes up by a level threshold, which lands a few ms differently per take: sloppy in fast runs.
**Method (follow in order; do not tune by guessing, copy his own fast playing):**
F1. Measure the truth first. From his own fast takes (the 8 fast picks and the tremolo on string 3 in the zip, and the
    repeated plucks in the voice memo, which is louder and cleaner) measure for each re-pick: the gap, how far the level
    dips just before the pick, the level of the new pick against the first one, how fast it rises, and the brightness
    of down against up. Write the numbers here.
F2. Re-pick rule from those numbers. Same string, same note: do NOT cut the old note. Let it dip by the measured
    amount over about 10 ms, add the new take at the measured level, and let the old one keep fading underneath, so
    the sound never drops to silence. Same string, different note: the old note fades in about 25 ms (the finger
    moved). Other strings: ring to their natural end, always.
F3. Takes for fast runs: use only takes that match each other (level within 1.5 dB, brightness within 10%). Alternate
    down/up only when the gap is under 0.18 s; otherwise all down strokes. Never the same take twice in a row.
F4. Line every take up at its steepest rise (not a level threshold); check the spread is under 3 ms.
F5. One loudness measure for all positions (0.5 s, ear-weighted). Clean hiss only on takes that need it: strings 1-4
    are clean enough for a simple low cut and fade; heavy cleaning makes a watery sound.
F6. Prove it before any song: render his own 8-fast-picks pattern with the engine at the same times and compare with
    his real take (dip and pick levels within 2 dB, brightness within 10%). Then render only second 3-4 of حب إيه and
    send him that one spot, old engine against new. Only after his yes, the whole line, then other songs.
F7. Recorder: add "8 fast picks" for every open string (now only string 3), so each string's re-pick comes from real
    data. Ask him to do it in the same sitting as the new strings 5 and 6.
**F1 measured (Claude Opus, 2026-11-28, his zip: s3 "8 fast picks" take = 30 picks in 3.9 s, and the 5 s tremolo):**
- Re-picks every 0.144 s (6.9/s; spread 38%) and 0.170 s in the tremolo (5.9/s, spread 47%: his tremolo is uneven).
- The string is NOT silent before a re-pick: the level just before it is a median 11 dB under the new pick's peak
  (range 4.5-21.5) in the fast picks, 18 dB in the tremolo (played softer).
- A re-pick is about as loud as the first pick (median -1.3 dB, range -6.8..+7.2) in the fast picks.
- Rise from the pick to its peak: 20-23 ms (not instant). Keep the takes' own attack; trim 5 ms before the pick.
- Alternate picks differ in brightness by 34% in the fast picks (one stroke brighter): natural, keep it (F3 only
  limits takes that differ MORE than that).
- So F2's dip: at a re-pick of the same note, bring the old note down by about 8-10 dB over 15 ms (the risha touching
  the string), let it keep fading underneath, and start the new take at the first pick's level -1 dB.
**Engine version 2, offline proof (2026-11-28):** `tools/lab/oud/engine2.py` (steps 1-6 and F2-F5 with the F1 numbers;
measuring script `tools/lab/oud/measure_repicks.py`). حب إيه Main lines 1-3 rendered from his plucks (strings 1-3) and
one clean string-5 open pluck cut from the voice memo (19.6-22.6 s, no voice in it). Gate with the render as the
recording: the 33 notes in the clip all "ok". Sent to the owner; waits for his ear. Not built into the app yet.

## Grading plucks: keep or drop (Claude, 2026-11-28; tools/lab/oud/grade_plucks.py)
Owner: "judge what plucks are good and bad from all my recordings ... later I can add more runs so bad plucks get
removed". The script pools every take of a position from all folders given (record-oud runs and memo plucks), so each
new run only adds candidates; the engine (`tools/lab/oud/engine2.py`, 5th argument = the grades file) uses only kept
takes, best first, and all takes only when none was kept.
Drop a take when: pitch over 20 cents from the position's median; wobble over 12 cents; **noisy** = energy on the
note's harmonics under 8 dB above the energy between them (0.15-1.0 s); **rustle** = a rise of 8 dB or more in the
band above 2.5 kHz after 0.25 s (clothes, a touch, a second pick); clipped; muted (under 0.3 s to fall 20 dB).
Calibrated on his ear: his strings 1-2 "decent", 5-6 "really bad, fabric noise". Medians per string, noise ratio:
1: 11.5, 2: 11.5, 3: 17.7, 4: 17.5, 5: 17.4, 6: 6.9 dB; rustle spikes 90th percentile: 1: 5.0, 2: 12.3, 3: 7.7,
4: 4.9, 5: 23.8, 6: 8.3 dB. A first try with level-above-background and any level rise dropped every take (the takes
ring for the whole file; a double course beats), so those two measures are not used.
Result 2026-11-28 (263 takes: zip 180 + memo 83 with a known note): 140 kept. Record again (fewer than 2 down + 2 up
kept): string 5 open (all 6: rustle), 5 finger 2, all of string 6, and 1 finger 1 (up), 1 finger 4 (down), 2 finger 2
(down), 2 half-flat سي, 2 finger 4, 3 finger 3 (up). Memo plucks are mostly short (cut before his voice) or noisy:
useful only as a stop-gap. Grades file kept privately (Support/State/pluck-grades-2026-11-28.json).
**Engine version 3/4 (2026-11-28), after the owner heard 7-11 s of أحب الليل as wrong:** the song's notes there match
the real recording (pyin, old and new versions); the clip was wrong because every note rang to its end and covered the
next (measured 46 and 40.9 instead of سي / دو; فا masked by لا). Now: a fingered note on another string stops in 60 ms
(the finger lifts), an open string fades in 0.35 s (0.12 s in a quick run). Whole solo: 118 of 119 notes at the
right pitch (the miss is a 0.07 s grace note the real player also plays in between), gate 99%. Version 4 = kept
plucks only. "16-18 s it stops": the earlier clip was cut at 16 s; the whole solo is now rendered.
**Tremolo, measured from the player (2026-11-28, tools/lab/tremolo_strokes.py):** owner: "he did tremolo sol, which
sounded different, and he's doing mostly tremolos". In أحب الليل Solo 17 of the written notes are tremolo (3 or more
re-picks of the same pitch inside the note: envelope peaks 45 ms+ apart, 1.5 dB+ rise, pyin within 0.4): 90 strokes,
12-20 a second, about 6 dB under the note's first pick. Rendered at his own stroke times and levels (engine: a stroke
dips the ringing note TREM_DIP, default -3 dB, and adds TREM_GAIN, default -3 dB). Picks the onset detector finds in
the render vs the real one: D2 71% of real picks matched / 99% of render picks real; with tremolo 76-77% / 69-73%:
his strokes are smoother than the render's, so the detector misses many in the real recording; the ear decides.
App data has no tremolo mark yet: if he likes it, add a note flag (e.g. 't' with stroke times) and render it in the app.
- 2026-11-28 (Claude): owner "maybe apply the real oud sounds". The أحب الليل Solo (build 2026-11-28.9, 122 notes with the
  3 new decorations) uses only strings 1-3, so it was rendered with `tools/lab/oud/engine2.py` from his pluck set and
  the private pluck grades of 2026-11-28 (positions s1_f0 s2_f0 s2_f1 s2_f2 s3_f2), no player dynamics. Gate with the render as
  the recording: --strict PASS, 121 of 122 (99%). Clip sent (private). Not in the app; the live engine is task oud-7r4.
- 2026-11-28 (Claude): owner on the Solo in his oud: "much better especially at 12 and after; only problems are
  seconds 5-10" (the tremolo part). Also rendered: حب إيه Main (gate on the render 93% at 5.0, 95% at 3.5: the same
  soft notes as the real recording) and حب من تحب Player 1 first time (99%). Codex: use one recorded tremolo per
  tremolo note (his own), not synthesized strokes; test by blind A/B, 4 of 5.


## Ringing rule (owner, 2026-11-28; binding for every engine)
**Same note again: the stroke direction decides (owner, 2026-12-02, on build .36; corrects F2's "do NOT cut" below).**
His words: "playing the same note again should cut the one before to silence, depends if he hit up or down. If he hit up
twice then it cuts instantly"; "If it's a tremolo and goes up down fast enough, let's say it plays up down up, the third
up should stop the first one ringing, cut it." The rule: on a note, a stroke CUTS the last stroke of its own direction at
once (about 15 ms) and LEAVES the last stroke of the other direction ringing. Down, down: the second cuts the first.
Down, up, down, up: stroke 3 cuts stroke 1, stroke 4 cuts stroke 2; never more than two sounds of that note (the last
down and the last up). Slow repeats are all down strokes (F3), so they cut; a fast alternating run rings. Other strings
as before. `js/plucks.js` since build 2026-12-02.38 (`STD_RING`).
(Since build 2026-12-02.36 `js/plucks.js` follows it and F1-F3 again under one switch, `STD_RING`: a same-note re-pick dips
9 dB and rings on, down/up only under 0.18 s, every pick with its own attack, low notes ring until their course is struck
again. The guard blocks editing the player or a sample tool before this file is read.)
A plucked note keeps ringing with its own natural tail and echo until the SAME string is plucked again (then it stops in about 15 ms). Other strings keep ringing. No fixed cap (no 1 s limit). Test: render حب إيه 7-12 s and حب من تحب 8-11 s, gate --strict on the render, owner A/B.


### Natural ringing experiment (Codex, 2026-11-28)
- Compared the previous bank with three controlled banks using the same 52 plucks: 1 s/200 ms, full tail/200 ms, and full tail/500 ms. Each used a 15 ms same-course stop. Full captured tails averaged 2.56 s. A browser buffer test on سي then دو preserved the first note’s RMS within 0.001% even after 1 s. On سي then لا, the residual was zero after the 15 ms fade.
- The old 1 s cap began while the raw decay was still audible: the naturally recorded ري and سي were 7 dB and 16 dB below the first 200 ms at the 1 s mark. On isolated سي, harmonic-to-residual ratio was 20.7 dB in the raw input, 20.6 dB in the bank, and 20.6 dB in the isolated first note of the render (70–450 ms). That one reproduction did not show extra residual noise from packing or mixing.
- With a 500 ms loudness window, auditioned all six dedicated open ري takes. Chose the strongest low harmonic attack after normalization per stroke, down take 3 and up take 1. Default strict 5 dB: حب إيه Main 41/43, FAIL (سي at 7.06 s, لا at 7.43 s); حب من تحب Player 1 106/111, PASS; أحب الليل Solo 120/122, PASS. At 3.5 dB حب إيه scored 43/43 PASS. The 500 ms bank before the ري change scored 40/43 at 5 dB and 42/43 at 3.5 dB.
- A single Slowly smoke run using fresh main-notes-only renders through Chromium’s fake microphone stopped at 26/30 for حب إيه, 52/63 for حب من تحب, and 60/72 for أحب الليل. This tests whether the app can recognize the new renders. Browser-buffer tests still verified the requested ringing rule. Physical iPad and repeated Slowly trials were outside this preview.
- For new recording, prioritize string 2 finger 2 (سي, 10.0 dB median of accepted takes used), then string 1 finger 2 (10.5 dB). Only one approved down stroke was available for that سي. These are targeted candidates, not evidence that every airy note came from the input.
- Private A/B uses حب إيه 7–12 s and حب من تحب 8–11 s, matched in average volume. The bundle also plays raw, banked and rendered سي. Preview only. Code diff, waveform and gate outputs are in the private ringing-rule experiment folder.


### Quieter takes, with natural ringing (Codex, 2026-11-28)
The owner preferred B's ringing and heard air in the isolated comparison. Screened 30 recorded takes across five positions. Swapped three approved takes at the same pitch, course and stroke after matching the first 500 ms. Measured change in high-frequency energy between harmonics during decay (430–870 ms): open دو down take 1 → 2, −2.6 dB; open صول up take 3 → 2, −1.5 dB; سي up take 1 → 2, −1.5 dB. The original approved downstroke سي still had less tail noise than the other approved سي takes. The three-song strict results at 5 dB were unchanged: حب إيه 41/43 fail, حب من تحب 106/111 pass, أحب الليل 120/122 pass. Four private A/Bs include two isolated plucks and the two song passages. B’s ringing rule stays in the preview.

### Balanced listening release (Codex, 2026-11-29.3)
The owner asked for stricter air-noise selection and consistent levels. `tools/lab/oud/balance_plucks.py` uses only isolated Record my oud takes from courses 1–4 that passed the earlier grade. It verifies the tuned pitch within 10 cents, requires 12 dB of harmonic separation after cleaning, preserves the pick, and gently attenuates energy between partials through the decay. It uses one weighted RMS target over 500 ms, with enough peak headroom for every accepted take. The base bank retained 75 takes across 22 pitch/course pairs. Median measured high-band residual reduction was 1.31 dB relative to each take's harmonic energy. The raw bank and the comparison files are private.

`tools/lab/oud/render_balanced.py` keeps the measured song chart and fades the previous pluck over 15 ms on the same course. The encoded listening renders passed the default strict gate at 5 dB: حب إيه 43/43, حب من تحب 107/111, أحب الليل 119/122. Hob Eih uses the verified stronger open ري pair and alternates the selected لا takes. Its two low فا strikes use the app's computer fallback. Ahib Al-Lail's half-flat لا uses a clean same-course لا shifted down a quarter tone. Measurements, selection indexes, and before/after comparisons are in private Support/State. These three assets power My oud Listen. Mic practice follows the measured charts.

- 2026-11-29 (Claude): owner on video 1 with his plucks: notes and timing more correct, but "the plucks each sound different", 39-44 s bad, and "his string 6 is tuned to another thing". Tried render_import.py --clean (one take per pitch and string, same loudness, at most 1 half step of shifting): note loudness spread measured 4.2 dB vs 3.0 dB before (not more even by this measure); clip sent for his ear. The bank has only 19 pitches, so many notes are shifted plucks. Next: more plucks per pitch (his new recordings), and detect the player's string-6 tuning from his low notes.
- 2026-11-29 (Claude): render_import.py --dyn <source>: plucks matched by ear-weighted loudness over 0.3 s, then the player's own strength per note (+-6 dB). Video 2 (Bayati on دو#, 196 notes): clip real / now / dynamics sent; loudness spread 3.2 dB now vs 6.3 dB with his dynamics (by design). Owner to judge; not in the app (js/plucks.js unchanged).

### Strict pluck check and a smoother renderer (Claude, 2026-11-30)
Owner: "be more strict on the plucks ... choose only the good plucks of each string"; on video 1 with his plucks: "the
cuts sound kind of rough ... I want it to sound like actually someone playing"; "string 6 and 5 plucks may be different
depending on the tune the person was using".
- `tools/lab/oud/audit_plucks.py <bank> <out bank>`: per pluck pitch (8 cents), pitch movement, harmonic-to-noise 14 dB,
  ring to -30 dB on the slow level (a double course beats, so fast level dips are not used), a second sound in the
  treble, brightness against that string's own trend (an open string is brighter than a high finger). The balanced bank:
  62 of 75 kept (9 noisy, 4 off their string's tone), loudness spread 2.0 dB -> levelled. No good take left for string 1
  finger 1 (ري 62), string 2 سي half-flat (58.3), string 2 finger 4 (دو 60). Strict bank: private
  Support/State/takes/2026-11-30-strict-plucks. Owner on the A/B (same notes): "the stricter plucks sound better".
- Record my oud, "Only what we need" (build 2026-11-30.3): those three positions, لا half-flat on string 2, high صول and
  لا on string 1 (no pluck at all today), 2 down + 2 up each, and four test phrases with known notes for the cases the
  upload analyzer gets wrong (low فا then middle فا x4; bass and melody together; a ringing low لا under لا صول لا;
  سي دو لا صول ري slow then fast). 63 takes, about 7 minutes.
- `tools/lab/oud/render_import2.py` (experiment, his ear decides; js/plucks.js unchanged): smooth fades; the same note
  picked again is not cut (the old sound dips 9 dB in 15 ms and fades under the new pick, F1/F2 above); another note on
  the same string fades in 30 ms from just before the pick; picks under 0.12 s apart start 10 ms in at 85%; `--dyn`
  plays each note at the player's own level (at most +-6 dB). Samples of both videos sent 2026-11-30; waits for him.
- Open: strings 5 and 6 depend on the player's tuning (his point): choose low plucks by sounding pitch, and learn the
  player's low-string tuning from the recording. Not built.
- In the app (build 2026-11-30.4, Claude): `js/plucks.js` now plays the strict bank (62 plucks, `media/plucks/` from
  `tools/lab/oud/web_bank.py`) with the smooth joins above (no `--dyn`), in Listen and in the offline render.
  Browser against Python on the same notes (`tools/lab/oud/plucks_match.cjs` + `.py`, حب إيه Player 4, 12 s): level
  difference per 50 ms 95th percentile 0.02 dB, whole-clip correlation 0.999. Not heard by him in the app yet.
- Open (found while testing, older than this change): with GAIN 2.0 a loud made song peaks near 1.8 before the
  output, so live playback can clip. Decide a lower GAIN or a limiter by his ear.
- Build 2026-11-30.5 (Claude): the pluck voices share one soft-limit stage per audio context (halved, then a
  WaveShaper: unchanged up to 0.7, a tanh bend to at most 0.98) and GAIN is 1.5. On three made songs the plucks peak
  0.97-0.98, under 1% of the samples are bent, RMS changes under 0.05 dB. The computer oud notes under the bank are
  still added after the stage, so a song with many low notes can still go over 1.0 (1.19 and 1.39 measured): open.
- Same build, A2 (Claude): the computer oud low notes now go through that stage too (`js/audio.js` oud section:
  `buildBody(ac, dest)` and `oudInto(ctx, dest)`; `playNote` and `renderOffline` unchanged), so the whole output stays
  under 0.98: the three made songs peak 0.975 / 0.975 / 0.980 (none over 0.98). Closed.
- **Where a pluck starts** (2026-11-30, Claude; `tools/lab/oud/pluck_start.py`, used by web_bank.py, render_import2.py
  and the exam's make_exam.py): the attack is the first 2 ms frame whose level reaches half of the clip's peak within
  its first 0.4 s; the clip is used from 10 ms before it, with a 3 ms fade-in when anything was cut; nothing else
  changes. Found by the exam's error table: in the balanced bank two string-3 takes (run1_s3_f1_hf_up_1, run1_s3_f0_up_2)
  attack 130 and 120 ms after their file start; in the strict bank on the site seven take 34-64 ms (worst
  run1_s4_f2_up_1, دو on string 4, 64 ms), so those notes sounded late in Listen. 12 of the 62 site plucks are cut.
- **Ring 2** (build 2026-11-30.11, Claude; his choice, decisions.md 2026-11-30): `tools/lab/oud/ring.py` holds the recipe,
  used by `tools/lab/oud/render_import2.py` (its default; `--dry` = the sound before) and `js/plucks.js` (Listen and the offline render).
  Another note on the same string fades the old one over 140 ms (was 30). Six open-string combs (midi 36 41 45 50 55 60,
  plus the notes' tuning offset, 0 in the app) fed by the dry mix: one period in whole samples, loop taps 0.65 / 0.35,
  60 dB fall in 1.6 s; only what they add, band-passed 90-3500 Hz, 14 dB under; no room, no levelling. As in the sample
  he chose, the combs run at 24 kHz (the bank's rate). Measured:
  - Web Audio DelayNode loops were tried first and dropped: Chromium adds a render quantum (128 samples) to every
    feedback loop (echoes every 311 samples instead of 183 for the high دو; it fell in 2.2 s, not 1.6). The browser
    instead computes the combs' impulse response from the same equation at 24 kHz, resamples it to its own rate
    (windowed sinc) and plays it through one ConvolverNode: against Python on a phrase, 92 dB under the combs at 48 and
    44.1 kHz. Browser against Python on حب إيه Player 4 (12 s): 95th percentile 0.03 dB, correlation 0.999 (dry 0.02 /
    0.999, unchanged).
  - The combs resonate (their output is 20.1 x the dry RMS, median of 46 note sets: every site version and the three
    made songs), so the level is fixed, not per song: the open strings sit 14.0 dB under (middle half 14.3-13.4; the
    half-steps drill 18.4, the open-strings drill 11.8); ring 2 is brought back to dry loudness by 0.92.
  - Hiss: on the video-2 made song, above 4 kHz ring 2 is 0.7 dB lower than dry in the gaps and 1.5-2 s after the end
    (full band +0.0 / -0.2 dB); the bank's pluck tails are 72 dB under their peaks above 4 kHz (median). Nothing to
    fade or gate. (His "static" in ring 3 came with the levelling, which raised the quiet parts.)
  - Three made songs with the soft limit: peak 0.964, nothing over 0.98, no NaN, ring 2 within 0.14 dB of dry loudness
    (1.19 before the limit).
  - The impulse response is computed when the bank loads, not when Listen is pressed. Phone size, CPU 4x slower, the
    video-2 made song (263 notes), against build .10: loading 376 ms vs 331-355; the Listen call (scheduling every note)
    first 121-122 ms vs 132-135, then 79-81 vs 59-75. Open, older than this change: that call takes 60-180 ms on a slow
    CPU while Listen schedules its first note 0.15 s ahead, so on a slow phone the first notes may come late.
- **Pairs** (build 2026-11-30.12, Claude; his choice, decisions.md "A course is two strings in playback"): in
  `tools/lab/oud/render_import2.py` (default; `--dry` = the plain render before ring 2) and `js/plucks.js` (two voices
  per course, keyed by stroke), exactly the gate's render_pair2.py (same output to the sample with the ring off). Strings
  1-5 are pairs, string 6 single; the same note again within 0.3 s takes the other stroke of the bank (30 down, 32 up);
  a stroke stops only its own string's old sound (35 ms from 4 ms before), the other string rings on; another note on
  the course fades both (140 ms); string 6 always stops; picks under 0.12 s apart on the course start 10 ms in at 85%.
  Replaces the dip rule (35% in 15 ms, fade in 250 ms), which now lives only in `--dry`. In the browser the 0.3 s and
  0.12 s are heard time (as slowed in Slowly). Several stops reaching one string are multiplied into one gain curve.
  - Browser against Python, ring 2 + pairs: fast repeats (ري 16 x at 8/s, سي دو لا صول, صول 24 x at 12/s, twice)
    95th percentile 0.34 dB, correlation 0.998; all of it in the tail after the last repeat, where two strings of one
    note ring together and Python starts each pick on a 24 kHz sample: with the times on a whole-sample grid 0.02 dB.
    حب إيه Player 4 (12 s) 0.02 dB / 0.999; dry 0.02 / 0.999 (unchanged).
  - Three made songs with the soft limit: peak 0.978, nothing over 0.98, no NaN; 0.5-0.7 dB louder than with the
    one-string rule (the other string rings on), 1.47 before the limit (was 1.19).
  - Owner, on real songs with pairs, ring 2 and accents: "this is so perfect ... near perfect", and "it kind of leaned in
    to sounding more like piano". Measured on the video-2 made song (app render; level 2-10 kHz against 80 Hz-2 kHz):
    dry -18.5 dB, ring 2 -19.3, ring 2 + pairs -20.4, so 1.9 dB darker in all; the fall 0.1 -> 0.5 s after a pick
    6.6 / 5.9 / 6.0 dB (barely changed). What the combs add is very dark (-29.1 dB tilt: 14.0 dB under dry below 2 kHz,
    24.6 dB under above it), from their 90-3500 Hz band and the 0.35 loop tap that kills highs first; the pairs add
    the second string's longer tail, whose highs have died. Not changed (waiting for his ear).
- **Strength per note** (build 2026-11-30.14, Claude): made songs carry `levels` from the upload analyzer (5b, see
  upload-in-app.md); `js/library.js` buildPass plays a level as the note's gain (0.9 x 10^(dB/20)) and scales the
  song's gains so their power mean is 0.9 (the song as loud as with one strength: on two twins +0.28 / -0.20 dB). A note
  renders within 0.01 dB of the level asked; a song without levels renders exactly as before. The joins are unchanged
  (the owner's rule for a string struck again stays); the "soft repeat joins the ring" idea was withdrawn by the lead.

## Missing plucks (2026-12-10, second builder)
The bank (`media/plucks/plucks.json`) has real takes at 17 pitches on strings 1-4: 45 47 48 49 50 51.3 52 53 54 55 57 58
59 60 63 64 65. Every other note the app writes is played from the nearest take shifted (up to 2.5 half steps) or, under
43, by the computer oud. To record, most useful first:
1. **Strings 5 and 6 open** (the owner's oud: string 5 = فا 41, string 6 lower): today the computer oud plays every note
   under صول low (36-42), and low صول (43) is la's take shifted 2 down (15 times on the bass-cut clip).
2. **High string 1 past finger 4**: صول high (67), لا♭ / لا high (68, 69): la is 65 shifted up 3-4.
3. **Gaps in first position**: سي♭ low (46, string 4 finger 1), لا♭ (56, string 2 finger 1), دو♯ / ري high (61, 62,
   string 1 finger 1), and the quarter tones سي½♭ low (46.3), لا½♭ low (44.3), ري½♭ high (61.5).
MADE_PLUCKS (`js/plucks.js`, off): takes marked `made` in plucks.json, built from his real takes for pitches he has not
recorded, fill only what no real take reaches, in what he hears only (The Ear keeps his real takes). The first: low فا
(41, string 5) from his four la takes slowed by 2^(4/12) (`made_from_run1_s4_*`, appended to plucks-s1.wav (s4 is at the 3 MB file limit)). Measured:
no written note changes; listening closeness bw 58.1 -> 58.8, upload 70.5 -> 69.7 and arabic 71.7 -> 70.5 counting quiet
notes (their quiet low twins matched the computer oud better). Build 2026-12-10.9: ON for played notes only (a quiet
'g' note keeps the computer oud): bw 58.1 / 58.8 -> 58.8 / 59.0, upload and arabic unchanged; no written note changes. A real take of a
pitch replaces its made one (delete the made entries when the real ones are added).
