---
authority: reference
status: live
---
# Codex handoff for Oud Coach

December 7, 2026. The work is in the guided setup, Today, Practice, song page and uploaded-playback UI.

## What changed in build 2026-12-07.2

- First visit asks whether an oud is available, how much the learner has played and how they want to learn. With an oud, it opens the relevant warm-up immediately. Without one, it opens Songs with a sample that plays on the first tap and stays on the menu. Mic permission starts only when the user starts a mic exercise.
- Today opens the next guided step. “Lesson plan & song goal” still opens the plan and song chooser. Practice keeps all tools and groups them by purpose. Once both adjacent lines are learned, the song offers their join.
- The upload result and previously uploaded song have an inline original/generated player with one timeline. The sample under the upload picker works without a new file. Loop and speed for the original are still on the saved song page.
- “Moments to check” used to floor a pick’s time and subtract one second. It now shows tenths, keeps picks more than 250 ms apart as separate cues, and starts 80 ms before the selected pick. In the generated comparison of an upload, unconfirmed chart notes are skipped. The original recording and saved chart are preserved. The sampled comparison renderer fixes its render origin at zero so skipping an early uncertain pick can’t shift the rest of the recording. Lesson playback and the analyzer use their existing rules.
- Recorder permission has a single pending request. A grant received after leaving the recorder is released. The note-reading guide in Settings supports Escape and focus restoration.

## Where to work

- `js/app.js`: welcome choices, guided entry, recommendation, comparison model and route cleanup.
- `js/song-compare.js`: single playback position across both audio sources, short cue lead-in, generated preview and audio cleanup.
- `js/plucks.js`: optional absolute render origin for comparison. Preserve the default render behavior for existing callers.
- `js/my-songs.js`, `index.html` and `style.css`: result and comparison controls.
- `tools/lab/guided_compare_test.cjs`: tests the actual generated signal and time, plus both starting paths and offline playback. The fixture includes an uncertain pick at 0.08 s, the first confirmed pick at 0.30 s, and a 1.67 s cue with a 0.7 s media offset.

If an uncertain cue still sounds wrong in the original comparison, keep its exact timestamp and compare the analyzer’s saved votes and note flags against that recording. A cue is a place to listen, not pitch evidence. Verify any detector change separately against the existing clean and noisy references. Follow the release checklist in `docs/memory/core/release.md`.


Release checks covered Chromium at standard iPhone and landscape iPad sizes, uploaded audio comparison online and offline, MOV import, guided offline practice and Tap to update preserving data. Slowly checks finished Player 4 at 26/26 and Player 1 at 63/63 in all three rounds. The retired Simple chart stopped at 17/95 on the published baseline and candidate. The reported recording and physical iPhone were unavailable for this check.
