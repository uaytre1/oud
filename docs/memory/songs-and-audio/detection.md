---
authority: reference
status: live
---
# Listening: measured facts (registry)

Numbers here were measured; each says when and on what. Change the code and this file together.

## Pick "click" gate (2026-11-22, owner's iPhone take, 104 s, Slowly on Hob Eih)
- Problem: a ringing note was heard again and again. The two strings of a course beat, so the level swells,
  and the onset detector fired on the swells. The note tracker then reported the ringing pitch as a new note.
- Measure: treble (above 1.8 kHz) level, smoothed over 3 blocks of 64 samples, max in the 44 ms after the
  onset against the minimum 12–90 ms before it (`hfSmooth` in `js/detector-worklet.js`).
- Result: real picks rose 14–50 dB (median about 35). Swells and finger lifts rose 2–9 dB.
- Rule in `js/audio.js` (`_finishPending`): drop an onset when it is more than 0.42 s after the last note and
  (click < 6 dB, or click < 10 dB and the pitch equals the ringing note or an octave of it).
  Within 0.42 s every onset is kept, because fast repeated picks (×4, tremolo) can have a smaller click.
- Effect on that take: 77 heard notes before, about 43 after; every remaining note lines up with a real pick
  except 3 within 0.4 s of a pick. Slowly also ignores the note just played right if it is heard again
  within 0.5 s.
- On a fast TikTok performance (Hob Eih Player 4) nothing was dropped (all its onsets come within 0.42 s).

## Voice and knock gate, LIVE_STEADY (2026-12-05, builds .93 and .94; made truth + his takes)
- Problem (the owner): talking near the phone, knocking on the table or the oud made notes. Click and level jump do not
  separate talk: consonants click as hard as plucks (rise median 32 against 31).
- Measured with tools/lab/proof/live_truth.py (the Mac's Arabic and English voices as loud as his plucks; made table and
  oud-body knocks with his open strings answering 24 dB under; his bank plucks normal, 12 dB softer, left to ring) through
  the real Listener (tools/lab/proof/live_count.cjs), his four Slowly takes, his upload take and both players' recordings.
- THE GLIDE separates a voice: of the confident readings from 0.3 s before the pick to the end of its window, the share of
  frame-to-frame steps of 8-80 cents: talk 0.53 or more at 90 in 100; his upload's chart notes 0.38 or less at 95 in 100.
  A pitch-spread test after the pick failed: on real melodic playing the readings flip between the new note and the one
  still ringing (180-350 cents), and a fast next pick cuts the window.
- A KNOCK dies: the level falls more than 15 dB inside a full 30-170 ms window (a pluck at most 8).
- Build .94 (LEGATO_GLIDE): the same glide also stops a SLIDE note in `_legato` (a new pitch with no pick): talk 24 -> 16
  notes on a new made clip, slide notes 8 -> 0; his recordings' slide notes glide 0.19-0.57 and none is at a chart note.
- Rule in `_finishPending`: glide 0.55 or more, or that fall -> a WEAK note. Held out: talk 97 -> 14 notes, knocks 23 -> 9;
  plucks, soft plucks, ringing notes, chart notes heard on three real recordings (within 2) and Slowly tests unchanged.

## Knocks, KNOCK_CLICK (2026-12-05, build .108; made truth + his takes)
- What LIVE_STEADY left: made knocks on the table or the oud's body (his open strings answering 24 dB under, no pick) still made
  12-15 notes of 20 knocks. A knock is all attack: of live .105's knock notes 7 of 15 had a click rise of 50 dB or more AND a
  level jump of 21 dB or more; of about 600 real notes (Player 1, Player 2, his upload take, his 4 Slowly takes, his bank
  plucks) only two, both a recording's first note after silence.
- Rule in `_finishPending`: click rise 50 or more and level jump 21-60 dB -> a WEAK note. Held out (made clip seed 6):
  knocks 12 -> 6 notes; plucks 22, soft 12, ring 8 unchanged; talk within the replay's noise (the talk clip is the same for
  every seed). Real recordings: chart notes heard Player 1 163 -> 164, Player 2 100 -> 104, his upload 166 -> 164 (replay
  noise: the rule fired once, at Player 2's first note); his 4 Slowly takes: the rule never fires. Slowly 40/40, 26/26, 63/63
  in three runs. Not tried on his phone, not with his own knocks.

## Slide notes after a knock, KNOCK_LEGATO (2026-12-05, build .109)
- What KNOCK_CLICK left: 5 of the 6 knock notes (seed 6) were SLIDE notes (`_legato`: a new pitch with no pick): the open
  strings answering the knock came up 4-13 s after the last real pick. Every real slide note measured (plucks, soft plucks,
  Player 2, his upload) came 0.17-0.76 s after a real pick.
- Rule in `_legato`: a slide note only within 1.5 s after the last picked note (`lastPickT`). Two new made clips (seeds 8, 9):
  knock notes 18 -> 3; seed 7 (no slide notes left there) unchanged; plucks, soft, ring unchanged; Player 1, Player 2, his
  upload within the replay's noise; his 4 Slowly takes: accepted real strokes 19 = 19; Slowly 40/40, 26/26, 63/63 in three runs.

## The ear for a noisy room, OUD_EAR (2026-12-24; `js/oud-ear.js`, `_out`, `_second` and `_wear` in `js/audio.js`; only Slowly)
- What it does: it looks at the thin lines of a string (0.17 s looks) against a floor of the room learned line by line over 4 s, and asks
  forty small trees whether a string was struck. Open, it finds plucks the detector misses under a noise, and a note at another pitch
  becomes a mistake only when there was a string. The detector itself is unchanged.
- **Closed in every room that is not loud** (EAR_AUTO): the floor (120-2500 Hz) must stay over -40 for 8 s without a dip. The owner's 54
  Slowly takes, 1,168 s: none does (the highest 8 s stretch -42; single moments reach -20, so a moment is no sign). Under a fan 12 dB
  below his pluck, under television or a singer as loud as it, under talk 6 dB over it, the ear opens. It shuts after 6 s under -44.
  A phone that hears 4 dB louder than his would open in 3 of the 54.
- **"Noisy room" in Settings** (off at first) opens it at once: for softer talk, television, a second oud.
- Measured on his single plucks (64, twice each) over eight open noises at -12 to +12 dB, 5,120 cases, one starting point (saved rows of
  23 December, judge fitted without the noise it is tested on): right 66.6 % today, 76.5 % by itself, 80.3 % with the switch; mistakes
  shown 5,022, 2,769, 1,217; false advances 653, 550, 551. Fan 46 to 86 %. The bars were chosen on the same plucks, so these flatter it.
- Weak spots: a second oud is an oud (62 to 78 % right, still 206 false advances of 253); talk 12 dB over the oud loses right notes.
- **Knocks, KNOCK_GONE:** a click rise of 20 dB or more and over 14 dB gone after 60-150 ms = a knock, never a note. Quiet room: 142
  readings of his plucks lose 11 dB at most; knocks 16 in the middle, up to 40. On saved readings over made knocks 18 of 34 false
  advances and 305 of 488 mistakes go, 5 of 642 readings at a pluck go too. In the 54 takes one tick goes, and that sound is a 20 ms
  click in a silent room. Made knocks only, not the owner's own.
- Not tried on a phone. OFF (`OUD_EAR = false`): no tap, no ear, the app before it.

## Quarter tones (2026-11-22)
- Players measured from videos put مي half-flat at 51.3 (MIDI), about 20 cents under the exact quarter tone.
- The owner's take put it at 51.5–51.7 (the textbook spot) once he found it, and at 52.2 (natural Mi) before.
- Rule in `js/analyze.js` (`pitchMatch`): a quarter-tone note is right from −25 to +45 cents around its
  target. Mi♭ (−30) and natural Mi (+70) are wrong. Other notes: ±60 cents, or the nearest scale note
  within a half step.

## Mic delay (2026-11-22, headless Chromium fake mic)
- Every note arrived 0.11 s late through the fake mic. In time removes a steady delay of up to 0.15 s
  (median offset) before judging timing; anything beyond it is the player's own timing.
- Not measured on the owner's iPhone yet. His takes report `score.latency` in ms when In time is used.

## Level-jump gate (2026-11-25, owner's three phone videos + the calibration take)
Clip 1 (17.7 s, phone video): he played 12 clear picks of the حب إيه phrase (فا فا فا · صول فا صول لا · صول فا مي ري);
the Listener reported 46 notes. The extras had click rise 2–20 (overlapping real picks, 13–20), so the click gate
cannot separate them. What does: **how much the level (dB) jumps at the onset** (loudest frame in the 60 ms after
minus quietest in the 90 ms before, from the worklet's own frames).
| Section | Real picks: level jump | Extra notes: level jump |
|---|---|---|
| Clip 1, normal playing | 8–24 dB | mostly 0–4 (27 of 34 under 4) |
| Calibration 60–78 s, slow + 4 fast picks | 12–28 | 11 of 13 under 4 |
| Calibration 138–171 s, صد / صد رد / tremolo | mostly 5–9, a few 0–4 | 47 of 72 under 4 |
Rule in `_finishPending` (`js/audio.js`): drop an onset when BOTH are weak: its jump is under 5 dB (under 4 when the
last note was 0.3–0.6 s ago, under 3 when under 0.3 s ago) AND its click rise is under 13. The jump alone dropped
real notes in fast passages (other strings still ringing: حب إيه's own render fell to 8 of 26; those notes had click
13–27). "Before" looks back 0.2 s but never past the last accepted note (an onset can be reported late).
Result: clip 1 46 → 25 notes (all 12 real kept); slow + fast picks 27 → 22 (all 14 kept); strokes section 120 → 75
(37 of 53 reference picks found, was 50). With the jump alone it was 17 / 15 / 62: stricter is possible once fast
passages have another safeguard. Reference picks = librosa onsets with a ≥5 dB jump; for tremolo that
reference is itself unsure, so fast strokes are the weak spot still. Notes carry `lvl`; dropped onsets are in
`log.skipped` as [t, midi, rise, lvl]. Clips 2 and 3 (3.5 s, 6.8 s) were too short to tune on.

## Owner's calibration take (2026-11-24, Voice Memos lossless, 213 s, run through the app's own Listener)
He played: open strings thickest first, each string picked slowly then fast, صد / صد رد / tremolo on string 3,
fingers 1–4 on low strings, muting. Not played: the Bayati scale ("I don't know it yet") and the slide. Spoken
notes transcribed with faster-whisper (small). Recording stays in Claude's scratchpad, never in git.
- **His tuning:** S6 ≈ 37.1 (between دو and ري; target not confirmed), S5 فا 41.0, S4 لا 44.8 (−20 cents), S3 ري 49.9,
  S2 صول 55.1, S1 دو 60.0. So the low فا (قرار) is his string 5. Settings now has "String 6 is tuned to".
- **Ringing swells after slow picks:** rise 2–10 dB; the slow click gate skipped 35 of them. Works on his oud.
- **Real fast repeats** (4 quick picks on دو): rise only 5–8. Rise cannot tell a fast real repeat from a swell, so
  fast onsets (< 0.42 s) are not gated by rise. (A rise gate tried on the app's own render dropped real repeats too.)
- **Double onsets on slow picks:** a weak onset (rise 11–18) 0.07–0.15 s before the real pick (31–44). Step by step
  ignores a second stroke within 0.18 s (was 0.12).
- **Octave slips:** fast strokes on string 3 (49.9) read an octave down (37.9) in the later frames: 37 of 117 notes.
  New rule in `_finishPending`: below 40.5 and not on one of the oud's own low strings (`listener.openLow`), when the
  early readings sit an octave above (or the stroke just before was that note, tremolo) take the upper octave.
  Result on the take: 7 of 112 left; low-string notes unchanged. His low strings slip an octave **up** in some
  readings (فا 41 → 52.9, لا 44.8 → 56.8 first frames) but the true pitch is always among the early readings.
- The app's own oud sound (two strings per course) makes onsets 0.1–0.4 s after low picks with rise 15–19, much
  stronger than his real oud's swells: self-tests of tunes on low strings can show false wrong notes. Check note data
  with a plain one-string render instead (see `docs/memory/teaching-and-ui/testing.md`).

## Older facts (2026-11-21)
- Onsets from block treble variance fired every 65 ms: replaced by a peak-held treble envelope.
- Octave-too-low pitch readings: YIN now takes the first local minimum near the best one.
- Readings an octave (or octave + fifth) away count as the right note with tuning unknown.
- Owner's recordings are quiet: peaks around −45 to −50 dBFS, room noise around −65 dBFS.
