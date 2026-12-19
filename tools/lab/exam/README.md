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
| n-real, n-made | (2026-12-12, upload orders item 4) DEV copies only, damaged: a long room echo (RT60 1.5 s, wet = dry), Opus 16 kb/s, +20 dB into a brick-wall limiter, white hiss 10 dB under the RMS; of the real Player 1 recording (203 notes) and the clean made Player 1 line 1 (111 notes, ADDED counted). `python make_exam.py degraded <exam dir>` writes `<exam dir>/noisy/` | the same truth as their sources (time-aligned: lag 0-1 samples); the card prints RIGHT per damage. Base (analyzer 3ebdbf548c): real echo 150, opus 179, limiter 181, hiss 146 of 203 (clean 187); made 102 / 106 / 108 / 108 of 111, added 0 |

## Rules
1. A note is right only with the exact name, octave included, within 60 ms. True and written notes are paired **one to
   one** in time order (since 2026-11-30, found by Codex: before, each true note searched +-60 ms on its own, so two
   true strokes with one written note between scored 2/2 and a stroke written twice scored 1/1 with nothing added):
   the most pairs within 60 ms, then the least total timing error; the name is scored after pairing; on made recordings
   the written notes left over (and not on a bass pick) are added. Checks: `node tools/lab/exam/compare_test.mjs`.
   Dev baseline of analyzer df83bc98af (build .10), old scorer -> one to one, same cached results: made RIGHT 94.0 ->
   94.0% (other 2.6 -> 2.5, missed 0.3 -> 0.4, added 1 -> 1); real 83.3 -> 82.8% (missed 6.4 -> 6.9); takes 61.8 ->
   61.8% (any key 72.7 -> 72.7).
   **Strict score** (2026-12-01, lead thinker's real exam): for a part whose truth is complete (made; any item with
   `"complete": true`), right / (true notes + added notes), printed under RIGHT with, per 100 true notes: named as the
   note before (a wrong name equal to the true note before it), added, missed, written twice, octave, other name; and
   right at 30 ms. A key note marked `"open": true` (the readers could not agree) counts neither way; its share is
   printed. Real and takes are not scored strict (their charts leave notes out). Dev, df83bc98af: made STRICT 94.0%.
   Checks: `cheats.mjs` (e) extras lower it to exactly N / (N + added), (c) every lazy wrong name is "the note before";
   `compare_test.mjs` 10 cases.
   Also printed (2026-11-30): **any key**, the notes right after moving the whole recording by the one whole number of
   half steps (-6..+6) that fits best, and how many made recordings were written in another key. Exact RIGHT still decides.
   **No key** (2026-11-30, gate): the chromatic half-steps drill is in no maqam, so "its key" has no answer and a reading
   that writes it in another key is not a wrong note. `make_exam.py` marks it `"nokey": true`; `score.mjs` leaves it out
   of "tuning read right" and counts its RIGHT by its any-key result.
2. Half of every part is **sealed** (`score.mjs <dir> sealed`). Work only with `dev`. Run `sealed` to report a result,
   never to choose a threshold. Say in the log every time it was run.
   The halves are by TUNE, so no tune is in both (since 2026-11-30): حب من تحب = dev; حب إيه and أحب الليل = sealed
   (fixed in `make_exam.py` SONG_HALF and in `score.mjs` REAL_SET, made and real alike); in the four collections
   (maqamat, drills, first-tunes, warmups) each chart is its own tune, alternating dev / sealed by sorted id; both
   variants of a chart share a half; takes alternate by index. Made: dev 2440 notes, sealed 1888.
   Honest note: the two sealed real recordings (حب إيه Main, أحب الليل Solo) were looked at before 2026-11-30, so
   they are sealed only from now on.
3. A change to `js/upload-analyze.js` is kept only if dev RIGHT goes up, no part goes down, and ADDED does not rise.
4. His ear still decides in the end: notes alone, same sound, same clip, original against new.

## Use
1. `node tools/lab/exam/charts.mjs ../Support/State/exam/charts.json`
2. `python tools/lab/exam/make_exam.py <charts.json> <bank dir> <low-fa.wav> ../Support/State/exam/made` (Support/Tools/python-oud).
   The exam is made from the balanced bank, Support/State/takes/2026-11-29-balanced-plucks (bank and low-fa.wav).
   Every pluck is used from 10 ms before its attack (`tools/lab/oud/pluck_start.py`; since 2026-11-30: two takes started
   120-130 ms late, so the answer times were early for every note they played). make_exam.py ends with the truth check:
   `python tools/lab/exam/check_truth.py <made dir>` (the steepest level rise within 30 ms of each true note; 81.3% pass
   after the trim, most of the rest because the next pick is the steepest; target 99%, not reached).
3. `node tools/lab/exam/score.mjs ../Support/State/exam dev --jobs 2` (Support/Tools/pw/node/bin/node; ffmpeg on PATH).
   **Put `Support/Tools/pw/node/bin` FIRST on PATH** (2026-12-11, upload critic F11): `Support/Tools/node` is an old Node
   that fails every analysis with "Named export 'NOTES' not found"; the card then prints FAILED lines, never read it as 0%.
   Since 2026-12-11 the card also prints, per part: **maqam right** (the first name) and **named** (the first or the "or"
   name, MAQAM_UNSURE) over the recordings whose truth names a maqam (`maqamOf` in score.mjs: "Nahawand on Sol", "Ajam
   عجم", "دولاب بياتي"; exercises with no maqam in their name are left out), and **refused as not oud** (UP_NOT_OUD; must
   be 0 on every part).
   A failed analysis is not cached; its exception line is printed with the file and the recording's id.
   Results are keyed by the file's path, size and modified time: a re-made recording is always analysed again.
4. Is the scorer right? `node tools/lab/exam/cheats.mjs ../Support/State/exam`: two fake analyzers on the made dev half,
   scored by the same `compare()`: (b) known 5% octave / 5% neighbour / 5% dropped notes must read back as 5% each
   (within 0.5), and every extra note placed (asked for 5%; dense charts have fewer free spots) must be counted as added;
   (c) every note named as the one before it must score far below the real analyzer.
5. Same names in every tuning (no answer key): `node tools/lab/exam/seven_tunings.mjs ../Support/State/exam [--quick]
   [--jobs 3]` re-tunes every recording in `real/` by -3, -2, -0.91, -0.5, 0, +0.3, +0.6 half steps and checks that
   each pick gets the same name in all seven and that the tuning read moves by the same amount; "any key" lets each
   copy be in its own key (one whole shift per copy); tuning is judged only where the should-be is inside [-3.6, +0.8].
   `--only a,b,c` picks recordings (the dev four: hob-min-tihib-player-1, owner-video1, pilot-auto, pilot-song1).
6. What kinds of errors, and how sure the "sure" notes are: `node tools/lab/exam/errors.mjs ../Support/State/exam`
   (dev half, cached results only, never starts an analysis; `--hash <h>` reads that analyzer's cache by name): missed /
   added / other / octave by cause, the ten worst
   recordings of each, RIGHT among sure and unsure notes, the surest 8-12 s stretch against every 10 s stretch.
7. Where strokes are lost and where notes are added, stage by stage (each onset detector inside: local maximum, over
   its threshold, the 6-frame wait, the 35 ms gap; then the 2-of-3 rule, the 35 ms merge, named, written):
   `node tools/lab/exam/strokes_print.mjs trace <audio> <trace.json>` (one analysis; run under `tools/lab/machine_lock.sh
   heavy`), then `... table <out.md> --traces <dir> --trem <dir> --twins <dir> <rec ...>` (truth: tremolo `<name>.json`
   strokes with soft true/false, twins' truth.json). Nothing in the analyzer changes.
8. Where an upload's repeats come from (`tools/lab/exam/repeats_origin.py`, no analyzer change): `gaps` (each repeat's
   gap to the note before, in 5.8 ms frames, against the clip's pulse), `tape-make` / `tape` (the first 20 s at speed
   0.8 and 1.25: does a written note follow the tape?), `truth` (written notes on exact truth by true / false, repeat,
   and unsure because of the name or the stroke; pairs under 50 ms with their detectors via `strokes_print.mjs detectors`).
9. **The song as SAVED** (UP_SAVED_EXAM, 2026-12-11; upload critic F2: the card above scores the analyzer alone, while the
   page then runs The Ear Pass, the melody renames and The Ear's tremolos, which write most of the final notes):
   `PWMOD=<Support/Tools/pw/node_modules/playwright> node tools/lab/exam/saved.mjs ../Support/State/exam dev --jobs 3
   [--limit 540] [--where]`. Each recording's analyzer result (score.mjs's cache) goes through `js/my-songs.js`
   finishReading, the function the page runs before saving, in headless Chromium (no server: the browser serves this
   copy's files itself). Cached per version of js/upload-analyze.js, notes.js, my-songs.js, ear.js, plucks.js and audio.js,
   so a change to The Ear or the player is judged on what he gets. It stops starting new recordings after --limit seconds
   (short runs); run it again to finish. Prints per part: RIGHT analyzer -> as saved (and sure notes only), missed, added,
   **WRONG AMONG SURE** (sure notes paired with another name, plus sure added notes on made recordings, out of all sure
   notes paired or added: what Slowly holds him to; mark: under 1%), and the notes to practise. A change that touches
   reading is kept only if no dev number goes down in either card.

10. **The tremolo cost of a change** (TREM_EXAM_PRINT, 2026-12-12, tremolo critic round 2 fix 10): `score.mjs` and `saved.mjs`
   take `--trem <Support/State/proof/trem-exam>` and print the 34-case tremolo exam under the card (`tools/lab/exam/trem.mjs`,
   the same scoring as `tools/lab/proof/trem_exam_score.py`, STRICT and OCTAVE-FREE; its reading is cached per analyzer in
   `trem-exam/cache/`, about 200 s the first time). `saved.mjs` also prints per part the TREMOLO-KIND notes (a true note with
   a same-pitch true neighbour under 150 ms) right for the analyzer and as saved, against all other notes. On .79 (analyzer
   5f616e5a82): tremolo exam dev 21 of 34 strict, 25 octave-free; Player 1 real tremolo-kind 36/43 -> 39/43 as saved, the
   made hard copy 10/14 -> 13/14 (the critic's numbers). `node tools/lab/exam/trem.mjs <trem-exam dir> dev --lines` alone.
11. **The hard part** (2026-12-18, overnight queue A1): whole real recordings the parts above lack (a hand drum, singing,
   very fast playing, ouds tuned far from normal), each with its known answer: `node tools/lab/exam/hard.mjs
   ../Support/State/exam/hard [--only id,id]` (one at a time: about 10 minutes the first time, then cached per reader
   version like score.mjs). The answers are `hard.json`, written by `make_truth.py` in that folder (private: other players'
   recordings, outside git), each with a line saying where it comes from and how sure it is. Notes are scored by
   `compare()` above (extra = written notes left over inside the truth's span); اعبر على جفوني has times only and its
   known strokes are a lower bound (the owner hears faster picks), so only right and extra are scored there. Per
   recording: the key (tonic) and the maqam family against the known answer. The card is saved in `cards/<reader>.txt`.
12. **Several recordings of one song against each other** (2026-12-18): `node tools/lab/exam/agree.mjs <result.json> ...
   [--song name] [--out song.json]` (reader results, cached or from the video maker). Notes count only when another
   recording plays the same three notes around them; the home note is voted from how long notes last, the pauses after
   them and each recording's last note; the maqam is named after it among the readings with the same notes (none when no
   such reading rests there). Lab only. محتار ادور انا, four recordings: Kurd on la (margin 0.66; each alone gave Ajam on fa);
   شكواي, two recordings: home si♭ in the reader's key, no reading rests there (not right: the truth is sol in that key).
13. **Re-picks of a ringing note, in the lab** (REPICK, 2026-12-18; not wired into the reader): `node tools/lab/exam/repick.mjs
   ../Support/State/exam [--rule '{...}'] [--why] [--dump f.json] [--recall --rules '[...]']` applies `js/repick.js` to the
   CACHED readings (default: build 908's) of the open exam's dev made and real parts and of the hard card, and prints right and
   added before -> after; `--why` says for each written re-pick where the nearest true note is (same pitch or another, written
   or not); `--recall` takes written same-pitch repeats out of the made readings and counts how many a rule finds again.
   Candidates are cached per version of js/repick.js in `<exam dir>/cache/repick/`. Dev half only; the sealed half is never read.
14. **The key from two witnesses, and the tuning in words** (2026-12-18; lab only): `python tools/lab/exam/key_witness.py
   ../Support/State/exam/hard <reader version> [id ...] [--sep <video maker jobs dir>]`. Witness 1 is open_strings.py's pitch
   scatter; witness 2 is where on the neck the notes lie (the share inside first position, 41 + x .. 67 + x); a move is applied
   only when witness 1 names one and the neck does not speak against it. Prints per item the move, right or wrong against
   the established answers (TRUE_X in the file, with where each comes from), and the tuning in plain words.
15. **The maqam's name from measured pitch and where the tune rests** (MAQAM_NAME, 2026-12-18, Builder 3; switch OFF):
   `python tools/lab/exam/maqam_fine.py <list.json> <out dir>` writes, for readings that already exist (the video maker's
   read.json beside its pYIN.npz), every note with its measured pitch minus the tuning offset; then `node
   tools/lab/exam/maqam_name.mjs <out dir> [--set tune|look|none] [--why] [--names]` scores `js/maqam-name.js` in the
   READER's own key (family + home as the reader names notes; a wrong key is KEY_WITNESS's, not counted here), and `node
   tools/lab/exam/maqam_name.mjs --exam <exam dir> [--hash h] [--list]` scores it names-only on the open exam's dev half
   (its cache carries no measured pitch). The list, the truth and the sets chosen before the first run are private
   (Support/State/exam/maqam-name). Nothing is read again.
16. **The key witness in the app** (KEY_WITNESS, js/key-witness.js, 2026-12-18; ON since build 912, the final-notes hook only): the same two witnesses as item 14, run by
   the reader on the FIRST names (after the KEY check, before anything else uses them); on a move the notes are named again
   in the moved reading. Guards (all must pass, else no move and the result says why): 7 different names or more, "no move"
   scorable, a lead of 0.1 over no move, 2 steady open-string notes, the six-string chain agrees, no oud 3+ half steps high
   (the فا case excepted), the neck, and a usual home of the same notes. The result carries `keyWitness` {move, why, words,
   from, the evidence}. Lab: `node tools/lab/exam/key_witness.mjs read <list.json> <cache dir> [from to]` (the whole reader
   with the switch ON, heavy, under the lock) and `... score <list.json | hard dir> <cache dir> [--final <reader>] [--rule
   '{...}']` (judges the rule on the kept evidence in a second). Lists, results and held-out set 3 are private (the hard
   folder's keywitness/).
   Since 2026-12-18 (Builder 4b) the app runs it on the FINAL notes instead (`keyWitnessLast`, after completeAnalysis; the
   first-names hook stays behind `KEY_WITNESS.FIRST`, false): a move renames every key of the finished reading (nearest key
   within 0.3), sets offset + x and the maqam on a usual home. Two guards more: no oud under -3.6 (LOW) and the tune's middle
   note not below ري (REG_MIN 50). The scatter uses `f0Fast` (one FFT a note; same decisions, about 20x faster). Lab, from
   cached readings and the decoded sound only: `node tools/lab/exam/key_lists.mjs hard|list|truth ...` builds the lists,
   `node tools/lab/exam/key_last.mjs <list.json> <scatter cache> [--pitch slow|fast] [--sound raw|hp] [--rule '{...}']`
   judges them. Lists, results and the ledger are private (Support/State/exam/key/).
17. **The fast benchmark** (2026-12-19, Builder 10; the owner: "there needs to be a benchmark that you can measure on"):
   `node tools/lab/exam/fastbench.mjs run <bench dir> <made-dev|made-held|real|trem> [--reader <repo copy>] [--sw module:PATH=value]`
   (header of the file). Eight MADE pieces rendered with the live app's own pluck sound (js/plucks.js renderPlucks), every
   stroke known: fast runs 8-20 a second, one- and two-string tremolos 10-20 a second, repeated picks, song-like pieces from the
   app's melodies; a real darbuka, a real separated voice, made room noise, and the oud 2.29 half steps low; half 'dev', half
   'held' (written before any fix). Per piece, kind and condition: right and SURE, right but HEARD-ONLY, missed, wrong (sure /
   heard-only), extra, the key the piece was written in, tremolo spans found and strokes counted, refused as not oud, why each
   heard-only note is heard-only, and a list of where it goes wrong. 'real': حب من تحب Player 1 (approved chart), the notes of
   متشابهة بالدور an independent pyin witness confirms, اعبر's stroke times. Readings cached per reader AND switch set. Audio and
   results private (Support/State/exam/clips/bench).
   Finger wobble (2026-12-19, Builder 11): pressed notes sound at a random 12 cents (sd) off, the same for strokes that stay on
   one finger; open strings exact (`--finger 0` = the old sound, where every note was as steady as an open string and no
   open-string witness could work). Sets re-made with it: Support/State/exam/strokes/bench (same notes, same halves).
18. **An oud tuned far from 440, and a low Bayati step** (2026-12-19, Builder 17, branch fix/lowtune; switches
   `KEY_WITNESS.TUNE_RANGE` in js/key-witness.js and `MAQAM_STEP` in js/maqam-name.js, both OFF). The key part is judged
   with item 16's lab (`key_last.mjs <list> <scatter cache> --pitch fast --rule '{"TUNE_RANGE":true}'`), the name part with
   `maqam_exam.mjs <state dir> --set MAQAM_STEP.ON=true` (add `--made`). The shifted test set: recordings with a certain
   key resampled by -3, -2.5, -1.5 and +1 half steps (the open strings move with the sound) and read with the switches
   given (`fastbench.mjs read <repo> <wav> <out> key-witness:KEY_WITNESS.TUNE_RANGE=true maqam-name:MAQAM_STEP.ON=true`).
   A shift that leaves the oud far beyond any tuning (4 half steps or more low or high) makes the same sound as a normal oud
   one string over (open strings included): no witness can tell those, so they are scored apart. Scripts, readings and truths
   are private (Support/State/exam/lowtune).
