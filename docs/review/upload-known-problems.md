# Oud Coach upload reader: known problems, for an outside code review

Written 18 December 2026 for a reviewer (a person or an AI) who has never seen this project. Live build: 2026-12-18.909.
Line numbers are for commit `90a6a48`; every link below is a permalink to that commit.

## What the upload does
A user chooses a video or sound file of solo oud. In the browser, with no server, the app finds every note (name, octave,
time), the maqam, and the player's tuning, then plays the result back and teaches it line by line. The whole reader is
one file: [`js/upload-analyze.js`](https://github.com/uaytre1/oud/blob/90a6a48/js/upload-analyze.js) (3,809 lines).
Entry point: [`analyze()`](https://github.com/uaytre1/oud/blob/90a6a48/js/upload-analyze.js#L2410); the result is assembled around
[line 3672](https://github.com/uaytre1/oud/blob/90a6a48/js/upload-analyze.js#L3672). The page side is
[`js/my-songs.js`](https://github.com/uaytre1/oud/blob/90a6a48/js/my-songs.js); the listening check after the reader ("The Ear") is
[`js/ear.js`](https://github.com/uaytre1/oud/blob/90a6a48/js/ear.js). How it is scored: [`tools/lab/exam/README.md`](https://github.com/uaytre1/oud/blob/90a6a48/tools/lab/exam/README.md).
A step-by-step map of the reader: [`docs/memory/songs-and-audio/upload-analyzer-map.md`](https://github.com/uaytre1/oud/blob/90a6a48/docs/memory/songs-and-audio/upload-analyzer-map.md).
Settled questions and rejected options: [`docs/memory/core/decisions.md`](https://github.com/uaytre1/oud/blob/90a6a48/docs/memory/core/decisions.md).

## Where it stands (measured, dev half of the exam)
| Kind of recording | Notes right |
|---|---|
| Made from known notes, clean | 96.7 in 100 |
| Real players, clean | 92.1 |
| The owner's own phone takes | 78.2 |
| Real, damaged (echo, hiss, limiter, low bitrate) | 83.0 |
| Hard recordings (hand drum, singing, low or odd tuning, very fast playing) | far lower; the maqam family is right on 4 of 11 and the key on 1 of 11 |

The owner's targets: at least 80 in 100 on every hard recording, every maqam right, every pick with its note.

## The problems, most important first

### 1. The maqam name is taken from which notes are used, and the notes are then snapped to that scale
- Where: [`FAMILIES`](https://github.com/uaytre1/oud/blob/90a6a48/js/upload-analyze.js#L1314) (the scale of each maqam, in half steps with quarter tones),
  [`USUAL_TONICS`](https://github.com/uaytre1/oud/blob/90a6a48/js/upload-analyze.js#L1634), and
  [`readTuning()`](https://github.com/uaytre1/oud/blob/90a6a48/js/upload-analyze.js#L1644): every family on every tonic is fitted to the measured pitch
  histogram, the best fit wins, ties go to the note the piece opens or ends on (`OPEN_TONIC`, `END_TONIC`, line 1630), and the notes
  are then named on the winner's scale.
- What goes wrong: maqams that share notes are confused (Kurd on لا = Ajam on فا = Nahawand on ري), and a quarter tone decides
  the family: Bayati's second step is about 1.5 half steps, Kurd's 1, Nahawand's 2. When the wrong family wins, a half-flat مي is
  written as مي♭ or مي natural, so the name AND a note of the scale are wrong. Seen: a Bayati recording read as Ajam on فا; four
  recordings of one Kurd-on-لا song read as Ajam on فا.
- Tried: three ways to find the home note from note lengths, phrase ends and silences (all off: right on 3 of 11 at best).
  A new namer that scores the measured quarter-tone pitch of each note against each maqam's lowest group of notes (jins) and
  keeps the reader's own name first unless clearly beaten: on branch fix/maqam (js/maqam-name.js, switch MAQAM_NAME, off):
  hard recordings 4 to 8 of 11 right, but its first version turned two right names into second choices; fixed, being re-tested.
- Question for the reviewer: is fitting whole 7-note scales the right model at all, or should the reader decide the lower
  jins first from the measured second and third steps, and only then the family?

### 2. The key is chosen, not heard, and a low-tuned oud or a فا top string breaks the choice
- Where: the long comment above [`readTuning()`](https://github.com/uaytre1/oud/blob/90a6a48/js/upload-analyze.js#L1636): "the whole half steps of a tuning
  cannot be heard ... so they are CHOSEN: every recording is written in the usual key of its maqam". Also `NEAR_KEY`
  ([line 1628](https://github.com/uaytre1/oud/blob/90a6a48/js/upload-analyze.js#L1628)), `KEY_ON` ([line 212](https://github.com/uaytre1/oud/blob/90a6a48/js/upload-analyze.js#L212)), `KEY_GATE` ([line 397](https://github.com/uaytre1/oud/blob/90a6a48/js/upload-analyze.js#L397)).
- What goes wrong: an oud tuned 2 to 3 half steps low, or with فا instead of دو on string 1, is written a whole step or a
  fourth away from where the player's hand is. On one hard recording 267 of 276 notes are "wrong" only because of this.
- Tried: reading the open strings (rejected on 30 November; see decisions). New on branch fix/key (js/key-witness.js, switch
  KEY_WITNESS, off): open strings found by how steady their pitch is (an open string drifts 0 to 4 cents, a pressed note
  6 to 25) plus where the notes lie on the neck, with guards; 0 false moves on 52 recordings it had never seen, 9 of 10 hard
  recordings right. Being judged end to end.
- Question: is pitch steadiness a sound way to find open strings on a fretless instrument recorded by a phone?

### 3. Very fast picking and re-picks under a hand drum get no note
- Where: the tremolo and re-strike steps, constants from [line 292](https://github.com/uaytre1/oud/blob/90a6a48/js/upload-analyze.js#L292) to
  [line 670](https://github.com/uaytre1/oud/blob/90a6a48/js/upload-analyze.js#L670) (`TREM_FLOW`, `TREM_SHORT`, `RESTRIKE3/5/7`), and
  [`js/alternating-rolls.js`](https://github.com/uaytre1/oud/blob/90a6a48/js/alternating-rolls.js) (a detector for fast rolls across two strings that measures
  attacks every 2 ms; it works well).
- What goes wrong: at 8 to 17 picks a second with the note changing, the pitch readers need a longer window than one pick
  lasts, the note before still rings, and a hand drum adds false attacks. On the hardest test recording 127 fast picks are
  found and only 15 can be named with certainty.
- On branch fix/picks (js/repick.js, switch REPICK, off): the two-string attack measure applied to one string finds all 284
  known picks in a made test, with or without a drum; a pick is written only when the change of the spectrum across its
  onset and pYIN both name the same note with a 5 dB rise (about 4 in 10 named, 2 wrong of 247).
- Question: what is the best way to read the pitch of a 40 to 60 ms pick over a ringing note: onset-difference spectrum,
  a comb on the first partials, a short-window neural pitch model, or decoding the run as a sequence?

### 4. No drum or voice is taken out in the browser
- The web reader reads the recording as it is. (The iPhone app has a separation model; the website does not.) Singing over
  the oud and a hand drum both lower every number above. A harmonic/percussive split sounded better to the owner but gave
  the reader more wrong notes, so it is off.

### 5. Octave mistakes on low notes
- Where: the octave rules, comments from [line 99](https://github.com/uaytre1/oud/blob/90a6a48/js/upload-analyze.js#L99) to
  [line 213](https://github.com/uaytre1/oud/blob/90a6a48/js/upload-analyze.js#L213) (`OCT3_NEIGHBOURS`, the bass-cut rule, the low open string rule).
- What goes wrong: صول and لا are sometimes written an octave low or high, mostly on phone videos whose bass was cut by
  another app. On a test of recordings with exactly known notes, the octave is the main kind of wrong note.

### 6. A half-flat away from the tonic's own scale is read as a neighbour
- On one Bayati-on-صول recording the half-flat لا is read as سي♭ or صول four times. Same root as problem 1: the notes are
  named on the scale that won, with no room for a note that sits between.

### 7. Long uploads are slow and can be ended by the phone
- Where: [`pyin()`](https://github.com/uaytre1/oud/blob/90a6a48/js/upload-analyze.js#L1193) (about 35 in 100 of the reader's time, its FFTs),
  the CREPE pitch model in plain JavaScript ([line 1506](https://github.com/uaytre1/oud/blob/90a6a48/js/upload-analyze.js#L1506), about 26 in 100), and
  The Ear ([`earPass`](https://github.com/uaytre1/oud/blob/90a6a48/js/ear.js#L324)), which renders the notes twice per checked note.
  A 5-minute recording takes about 8 minutes on a Mac and peaks near 700 MB.
- Done in build 909: a stopped upload goes on from its last finished step ([`js/upload-resume.js`](https://github.com/uaytre1/oud/blob/90a6a48/js/upload-resume.js)),
  and repeated pure results are reused (`READ_MEMO`, [line 57](https://github.com/uaytre1/oud/blob/90a6a48/js/upload-analyze.js#L57)). Not yet tried on a real iPhone.
- Question: is WebAssembly (or WebGPU) for the pitch model and the FFTs worth it here, and what is the safest way to keep
  results bit-for-bit the same?

### 8. The checking tool cannot tell one key from another
- Where: [`tools/verify_version.py`](https://github.com/uaytre1/oud/blob/90a6a48/tools/verify_version.py), `rise()` at line 37: a note counts as present when
  its pitch OR its octave partial rises by 5 dB at its time.
- What goes wrong: the same notes moved by 3 half steps still score 65 to 85, and one song moved by 5 half steps still
  passes, because the oud's strings are a fourth apart and ring along. So "the gate passed" proves the picks, not the key.
- Wanted: a pitch-identity score (the written pitch must rise more than the pitches 1 and 5 half steps away), no pass on
  the octave partial alone, and a test that must fail (a good version moved by 5 half steps).

### 9. One very large file
- `js/upload-analyze.js` holds every step, about 150 switches and their history in comments. Each fix so far was added as a
  new guarded step. A reviewer's view on how to split it without changing a single result would be welcome.

## How to check a claim yourself
- Unit tests: `node --test tools/ci/unit/` (197 pass on this commit).
- Read one recording from the command line: `node tools/lab/analyze_recording.mjs <file>` prints the result as JSON.
- The exam's recordings are private (other players' recordings are not in this repository), so its numbers cannot be
  reproduced from GitHub alone; the scoring code is in `tools/lab/exam/`.

## What kind of review helps most
1. Problems 1 and 2: the model. Is there a better-founded way to decide tonic, family and key for Arabic maqam from a
   monophonic, fretless, phone-recorded instrument?
2. Problem 3: the signal processing of very short picks.
3. Anything in `readTuning()` that is logically wrong or fragile (ties, margins, the order of the rules).
4. Problem 9: structure, without changing behaviour.
