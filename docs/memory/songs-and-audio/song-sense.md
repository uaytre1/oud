---
authority: plan
status: design (not built)
---
# Song sense: knowing what makes it the song (Claude Fable, 2026-11-30)

Owner: "you should understand the flow of the song and what makes it sound like the song, then you can understand what
are decorations or what are main notes ... What makes the listener think, yeah, this is the song that I'm thinking of
... That's the only thing you're lacking. You're just doing the math and joining stuff." And: unsure notes "are
actually notes that are there": they stay; this is about knowing their ROLE, not deleting them.

## What it is for
Today a note is "main" when three pitch measurements agree (Three Witnesses). That says the note is sure, not that it
matters. A soft but essential note is marked heard-only, and a sure flick is asked in Slowly. Song sense decides the
role of every note from the music itself, and gives a number for "a listener would recognise this".

## What a listener recognises (in order of weight)
1. The line of the long and strong notes: up, down, how far (contour and intervals), not the exact ornaments.
2. Long against short (the rhythm's proportions), not the exact tempo.
3. Phrases: where it breathes, and that a phrase comes back.
4. Where each phrase lands (the maqam's resting notes).
Not part of the identity: a quick neighbour flick (X-Y-X under 0.25 s, his rule for حب إيه), repeated picks and tremolo
strokes on a held note, a grace note under 0.1 s before a note, a bass or open string hit under the melody, a slide.

## Method (each step a pure function with its own test; nothing moves a note's time or changes its pitch)
1. **Tones.** Join picks into melody tones: repeats and tremolo strokes of one pitch become one tone with its full
   length and stroke count; a flick folds into the tone around it; a grace note attaches to the next tone; a hit an
   octave or more under the running melody on an open-string pitch is accompaniment. Each tone gets a weight: its
   length, its loudness against the phrase, whether a phrase starts or lands on it.
2. **Phrases.** Split at the long tones and silences. Compare the phrases of the same recording with each other
   (alignment on interval and long/short, tolerant of ornaments): what every repetition has is the core, what differs
   is a variation.
3. **Across players.** When there are two or more recordings of one song (حب إيه: Player 4, the owner's video 2, the
   note sheet), align them: what they share is the song, what one player adds is his decoration.
4. **Use.** (a) roles: main, repeat, decoration, accompaniment, replacing "sure = main"; (b) a check: a pitch that
   breaks a phrase which repeats elsewhere is measured again (never changed without measurement); (c) the score
   "is it the song": how well the core line matches the plain melody when one exists.

## Changes accepted from the thinker's round 2 (2026-11-30; private ideas file round2-song-sense)
- **Repeats are the rhythm and stay** (decision of 2026-11-22: main-notes-only without repeats "sounded wrong"). A
  repeated pick 0.12 s or more after the last is its own role, "repeat", never a decoration; faster strokes are one
  tremolo. This corrects the list above.
- **The default role is main.** A note is a decoration only when a rule says so.
- **The maqam is a ladder of rest.** Count in scale steps (7 to the octave), not half steps. Rest level of a step in a
  phrase: 3 = home, the note the second jins starts on, the octave; 2 = the two steps this recording's phrases end on
  most; 1 = other scale notes; 0 = off the scale. Decoration: X-Y-X with Y one step away, under 0.25 s and half of X,
  and Y not more restful than X; a short tone one step from a longer, more restful next tone; a short tone off the
  scale; a run faster than 0.12 s a note. Main: a phrase's last tone, a tone 1.5 times the phrase's middle length, the
  closing walk onto a home note, a long tone off the scale. Kept only if it beats the same rules with all rest levels
  equal by 5 points on the role key.
- **Across players is the answer key, not the method** (an upload is one recording).

## How it is tested without his ear
- The app already has, for the same songs, a player's full chart and the plain melody (حب إيه: Main 43 notes against
  the note sheet and Tónos; حب من تحب: Player 1 against Tónos; أحب الليل: Solo against the note sheet). Step 1-2 on the
  player's chart must give the plain melody. That is the answer key for "main or decoration".
- On the exam's made recordings (tools/lab/exam): the core line from the detected notes must equal the core line from
  the true notes, also when the oud is tuned off or a bass string is hit under the melody.
- حب إيه twice: the core line of video 2 must match the core line of Player 4.
- Only then his ear: Listen with main notes only must still be the song.
- **Build first: the scorer** (symbols only, no audio): (1) role key: line each player's chart up with the plain
  melody; a chart note with a partner is main; one song left out when numbers are set. (2) "Name that song": from the
  main notes alone the nearest other recording must be the same song, at least as surely as from all notes, with
  decorations alone no better than chance. (3) Three cheats that must fail: all main, a random 60%, long notes only.
- **Catalogue his 36 videos by measurement** (after the tuning fix): length, clean or not, maqam, nearest known song.
  Free checks: the file that is there twice must come out at distance 0; his two حب إيه videos must find each other.
- **His ear on file**: each true note weighs by its role (phrase endings and long notes most); the exam prints "the
  song" beside the flat count; a small file of his dated verdicts (29.8 against 30.1 per clip, repeats on or off) that
  the weighted score must rank his way. The gate keeps that file.

## Who builds it
Fable wrote this design and reviews; an Opus worker builds steps 1-2 and their tests first (a new file js/song-sense.js, no
DOM, runs in Node like `js/upload-analyze.js`), then 3-4. Not started.
