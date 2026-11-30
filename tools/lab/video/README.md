# tools/lab/video: example videos as a check on the upload analyzer (2026-11-30)

Owner: the two videos used so far are bad examples ("use other videos as examples to judge better"), and he wants to
know which written notes are real strokes, "not guess". Thinker round 6, ideas 2 and 3 (placebo picks; the right hand
on the video as an answer key for strokes).

**Lab tool only, not continued** (owner, 2026-11-30: people "wont upload videos of someone playing with their right
hand visible", so the picture is out of the product; Roll call is sound only). Result of its one run: 1 of 13 videos
usable by its fixed rules.

**All data is private.** The videos, their sound, the analyzer's results, the cards and the tables live in
`Support/State/examples/` (outside this repo). Nothing from a video (sound, frames, pictures) ever goes into git; only
these tools do.

| File | What it does |
|---|---|
| `cards.mjs` | `node tools/lab/video/cards.mjs <examples dir> <analyzer file> <nn> ...`: one table row per recording: the analyzer's reading, picks, notes, sure share, and three plain measures of what kind of recording it is (quiet floor against the picks; pitch that holds or grows with no pick; picks with fewer than 2 new partials, the analyzer's own `peaks()`). No judgement of the notes. |
| `low_strings.py` | `python tools/lab/video/low_strings.py <examples dir> <nn> ...`: the written notes under midi 46 (sounding pitch = key + the result's offset), counted per half step, and the three longest-ringing (fundamental or 2nd harmonic within 12 dB, up to 2 s). For the owner's question about strings 5 and 6; no tuning is guessed. |
| `hand_truth.py` | Lab only: labels each written repeat STROKE / STILL / CANNOT TELL from the hand's movement (rules in its first lines). First run (2026-11-30, the six uploads): 1 STILL in 562 repeats, the hand moves at nearly every repeat and three frames cannot show a stroke; the labels failed the look-by-eye check and are not truth. |
| `hand.py` | `python tools/lab/video/hand.py <video> <result.json> <out.json>` (numpy, ffmpeg on PATH): movement per 8x8 block of 160-pixel-wide grey frames through a pipe; the blocks that move at the sure picks are kept (the hand finds itself); one shift lines picture and sound up; a held-out check against placebo times says whether the video is usable; for usable videos, which unsure notes have a movement peak and which strong peaks have no note. The fixed rules are in its first lines. |

Limits: about 30 frames a second cannot count fast tremolo; a hand out of the frame or a shaking camera makes a video
unusable; a left-hand note has no stroke in the picture and is still real. It gives no note names.
