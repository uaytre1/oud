# Oud Coach — Live State (`STATE.md`)

> **Fresh chat? Read `docs/memory/core/handoff.md` and `docs/memory/core/tool-routine.md`** for the shared dashboard, task tracker and memory routine.

> Auto-injected at session start for Claude, Antigravity, and Codex. Keep under 40 lines; full history lives in `docs/memory/logs/latest.md`.

## Current Build 2026-11-30.1
- The importer represents C-sharp and the quarter tones around D, so it can keep previously dropped notes at the recording's tuning. A separate attack check can correct a wrong name or split a close pair.
- The upload analyzer limits tuning correction and rechecks unsupported very low notes before labeling them an octave up.
- Uploads can keep an acoustic pitch outside the estimated maqam and separate a very fast pair that was read as one note. Held-out solo, repeat and echo charts stayed stable in local tests.
- Uploads leave a pick unnamed when both pitch checks disagree and the written pitch lacks attack evidence. The pick time stays in the draft. This clean-pitch work comes before upload-only noise and singing detection.
- Both recording paths check repeated same-pitch plucks against the recording. Upload is at the top of Songs and **Check with your recording** compares the draft with its source. The Mac catalog launcher creates a private strict Mirror review.
- Listen plays his own plucks (`js/plucks.js`, bank in `media/plucks/`) for made songs and versions without a My oud file. Not heard by him yet.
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
