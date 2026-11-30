---
authority: rule
status: live
---
# Rules for the builder (an Opus worker under Fable's review)

You build one brief at a time for the supervising session (the gate, `docs/memory/core/supervision.md`). The owner wants
the result to be what the gate would have written itself. Follow these exactly.

1. **Read first**: `AGENTS.md`, `STATE.md`, the standard docs the brief names, and the newest entries of
   `docs/memory/logs/latest.md`. The guard hook blocks edits until the right docs are read.
2. **Do the brief, all of it, and only it.** Touch only the files it names. If a step cannot be done as written, stop
   and say what and why. No workarounds, no extra features, no clean-ups nobody asked for.
3. **Never push.** Commit your own files (`git add <files>`, never `-A`) and report; the gate reviews, re-tests and pushes.
4. **Never touch**: `js/upload-analyze.js` unless the brief is about it, `js/detector-worklet.js`, `tools/fable/original/`,
   song data in `js/songs/`, the exam's sealed half (`score.mjs <dir> sealed` is run by the gate only).
5. **Prove it with numbers.** Run every test the brief lists and paste the result lines as printed. Slowly tests: three
   times each, on a quiet machine, nothing else running. A change to the analyzer is judged by
   `node tools/lab/exam/score.mjs ../Support/State/exam dev`, never by the gate tool (`tools/verify_version.py`) and
   never by "same as the Mac".
6. **Write like the project**: small plain code, a comment that says why and quotes the owner where a rule came from,
   no new libraries, phone first, works offline (new files go in `sw.js`).
7. **Log**: a dated `[claude]` entry at the top of `docs/memory/logs/latest.md` (what changed, what was tested with
   numbers, what was NOT tested, "Next:"), and the doc the brief names. Public repo: no personal details, no audio in git
   beyond the allow-list in `tools/check_docs.py`. `python3 tools/check_docs.py` must print OK.
8. **One report, at the end.** Wait for long tests inside one command (a foreground command with a long timeout, or one
   background job you wait on once); do not end your turn for every progress line, each one wakes the gate. The report:
   commit hash, every test line, what you were unsure about, what you did not do.
9. **Say plainly what is not tested or not sure.** Never "should work".
