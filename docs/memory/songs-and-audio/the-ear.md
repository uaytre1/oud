---
authority: rule
status: live
---
# The Ear: the automatic ear, and its standard

The owner (2026-12-02): "the automatic ear is successful ... name the systems and agree on their names ... make
standards if needed".

## The names (use them in every file, message and note to the owner)
- **The Ear**: the automatic ear. It plays the app's notes in his plucks and scores them against the recording in three
  parts: rhythm (where notes start), melody (which notes sound), loudness (how the sound rises and falls). On the Mac:
  the second builder's sound_rating.py; in the app: `js/ear.js`.
- **The Ear Pass**: the last step of an upload. One small change of the notes at a time (ADD a missed note, RENAME a note
  the readers split on, REMOVE a note that was not played), kept only if The Ear scores the 2 seconds around it higher.
  Switches `EAR_ADD` (since build 2026-12-02.41), `EAR_RENAME` (since .43: RESTRIKE's moves), later `EAR_REMOVE`.
- **The Ring Rule**: how notes are played (`docs/memory/songs-and-audio/oud-sound.md`, switch `STD_RING` in `js/plucks.js`): a string rings until
  the same string is struck again; a stroke cuts the last stroke of its own direction and leaves the other direction
  ringing; other strings ring out.
- **Stroke Count**: the calibrated counter of a player's strokes (the second builder's strokes.py; in the app,
  `TREM_COUNT`).
- **Quick Check**: the three-minute check of a fix. **Wide Test**: the unattended run over every recording.

- **The Ear, tremolo** (`EAR_TREM`, since build .45): for each tremolo span The Ear chooses the way it is played (8 ways,
  as written when nothing beats it); the whole clip may not fall.
- **The Suggester**: what proposes the changes The Ear judges: one list per upload from the analyzer (`suggestions`:
  ADD, RENAME, REMOVE, each with its source). It may be generous: a wrong suggestion costs only time.

## The standard (The Ear is a judge, so it has rules)
- **E1.** The Ear compares two versions of the SAME clip only (before against after). Never one recording against
  another.
- **E2.** Both versions are played by the same player build, and the render must be repeatable: the same notes rendered
  twice give the same sound. Today a renamed note can change which take later notes get. A fix is written
  (`TAKE_BY_TIME` in `js/plucks.js`: each take from the note's own time) but is OFF: on Player 1 it turned The Ear's
  verdict on one real missed note (19.81 s la: +1.4 -> -0.2), so it needs its own check (E6) before it goes on.
  Checked 2026-12-04: still OFF (Players 1 + 2 287 of 308). The cause of unrepeatable renders was the computer oud's
  random noise on low notes: `SYNTH_SEED` (build 2026-12-04.54) seeds it by the note; two renders now equal to 4e-7.
- **E3.** The render is played at the recording's own pitch (the tuning the app read). Otherwise a recording tuned high
  or low reads melody 0 and The Ear is deaf to pitch there. In the app since build 2026-12-02.42 (`js/ear.js`).
- **E4.** A change The Ear judges is scored on the 2 seconds around it (cut at the recording's start), and kept only if
  that score rises by more than `EAR_MARGIN` (1 since build 2026-12-02.47, set on Players 1 and 2; the exam's wobble
  margin replaces it).
- **E5.** A fix that changes how playing sounds is kept only if the clip's rating does not fall; stretches are compared
  only within 2 seconds of a changed note.
- **E6.** The Ear was checked against the owner's own ear on video 12 (it agreed) and against the charts on Player 1 (the
  3 notes it kept were real, the 3 false ones it refused). Any change to The Ear itself is re-checked on those two.
  Build 2026-12-02.42 (E3) re-checked on Player 1: the same 3 kept and 5 refused (`tools/lab/ear_check.cjs`). Build .46
  (the Mac's render and E3): MISS the same 3 of 8 as the Mac; RENAME 5 of 7 as the Mac (both keeps; 2 differ by under 1).

## Limits, said plainly
- The Ear scores where notes fall, their pitch and loudness against the recording. It does not hear the timbre of a
  single stroke, and two renders of the same notes can rate up to about 2 apart (measured on video 12): margins under
  that are not evidence.
- In the app its melody part uses a 24-bin chroma from an FFT in place of the Mac's constant-Q chroma. Since build
  2026-12-02.46 everything else is the Mac's (`EAR_WHOLE`, `EAR_MAC` in `js/ear.js`): renders from the song's start,
  written pitch with the recording's chroma rolled (E3), the render's first attack on the first note. On the Mac's own
  renders the app's rhythm and loudness parts equal the Mac's to 0.1.

## Next, in the lead's order
E2 (repeatable renders, with its own check), then a wider window where a tremolo is involved, then The Ear's three
parts weighted by what agreed best with the charts on Player 1 and 2.
