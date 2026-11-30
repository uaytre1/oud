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

## How it is tested without his ear
- The app already has, for the same songs, a player's full chart and the plain melody (حب إيه: Main 43 notes against
  the note sheet and Tónos; حب من تحب: Player 1 against Tónos; أحب الليل: Solo against the note sheet). Step 1-2 on the
  player's chart must give the plain melody. That is the answer key for "main or decoration".
- On the exam's made recordings (tools/lab/exam): the core line from the detected notes must equal the core line from
  the true notes, also when the oud is tuned off or a bass string is hit under the melody.
- حب إيه twice: the core line of video 2 must match the core line of Player 4.
- Only then his ear: Listen with main notes only must still be the song.

## Who builds it
Fable wrote this design and reviews; an Opus worker builds steps 1-2 and their tests first (a new file js/song-sense.js, no
DOM, runs in Node like `js/upload-analyze.js`), then 3-4. Not started.
