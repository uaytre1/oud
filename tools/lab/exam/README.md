# The exam: how the upload analyzer is scored (2026-11-30)

Owner: "a reliable way of knowing the notes right, the notes added, and notes missed ... rather than depending on my
ear", and so that "getting over the test won't work anymore". Before this, changes were judged by the gate
(`tools/verify_version.py`), which accepts an octave or a neighbour note as right, or by "same as the Mac". Builds
29.9-30.1 looked better on those and were not (docs/memory/songs-and-audio/upload-in-app.md).

## What is in it (all audio private, in Support/State/exam; only these tools are in git)
| Part | What | Why it can be trusted |
|---|---|---|
| made | every chart of the app rendered from his pluck bank, twice: clean, and hard (tuned off, tempo changed, uneven plucks, bass picked under the melody, low cut, noise) | we wrote the notes, so every name and time is known; ADDED notes can be counted |
| real | the approved charts against the players' recordings in `media/` | real ringing and real hands; charts leave out flicks he removed, so ADDED is not counted |
| takes | his own Slowly takes, the notes Slowly confirmed | his oud, his phone, his playing |

## Rules
1. A note is right only with the exact name, octave included, within 60 ms.
2. Half of every part is **sealed** (`score.mjs <dir> sealed`). Work only with `dev`. Run `sealed` to report a result,
   never to choose a threshold. Say in the log every time it was run.
3. A change to `js/upload-analyze.js` is kept only if dev RIGHT goes up, no part goes down, and ADDED does not rise.
4. His ear still decides in the end: notes alone, same sound, same clip, original against new.

## Use
1. `node tools/lab/exam/charts.mjs ../Support/State/exam/charts.json`
2. `python tools/lab/exam/make_exam.py <charts.json> <bank dir> <low-fa.wav> ../Support/State/exam/made` (Support/Tools/python-oud)
3. `node tools/lab/exam/score.mjs ../Support/State/exam dev --jobs 2` (Support/Tools/pw/node/bin/node; ffmpeg on PATH)
