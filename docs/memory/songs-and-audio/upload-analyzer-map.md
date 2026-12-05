---
authority: reference
status: live
---
# The upload analyzer: a map for a new agent (2026-12-05, build .77)

What `js/upload-analyze.js` and `js/ear.js` do, in the order they do it, which switch guards each step, what depends on
what, and the traps that cost the last team hours. Read `docs/memory/songs-and-audio/upload-in-app.md` for the feature
and `docs/memory/core/ideas-standard.md` for how fixes are developed. Every analyzer fix is ONE switch constant at the
top of `js/upload-analyze.js` (72 there, 7 in `js/ear.js`) that turns it fully off; each is listed in `SWITCHES` and
saved in every upload's log.

## 1. The pipeline, in order (`analyze()` in js/upload-analyze.js, then The Ear Pass, then the after-lists)
1. **Picks** (`noteStarts`): three onset detectors (`DETECTORS`: complex-domain, spectral flux, treble "hf"), each by
   `peakPick` against the MEAN of the 17 frames (about 99 ms) before; a pick needs TWO of THREE within 30 ms. Known
   cause: 65 of 70 missed planted notes are lost HERE (a stroke 60-150 ms after a louder one: the louder stroke lifts
   the bar). The main call's three lists are kept for MISS2 (`LAST_LISTS`).
2. **Tuning and maqam** (`readTuning`; `KEY_ON`, `KEY_SHARE`): the player's offset and the scale; names only on the found
   scale, midi 36-69.
3. **A name per pick** (`nameAt`): a vote of the harmonic template, pyin, the sieve (and CREPE when present). Picks of
   the same name within 50 ms merge; a name with no app key is dropped (`droppedAt`).
4. **Three Witnesses** (`witnesses`): per note the sieve key, the pyin key and the rise. A note is MAIN when sure (sieve
   AND pyin name it AND it rises 5 dB) or by its pick's click (`F1_ON`); else heard-only ('g'). KNOWN CAUSE: the rise is
   measured at the SIEVE's key, and on crowded recordings the sieve names the written key only 21-31 in 100, so one wrong
   sieve name fails two witnesses (PYIN_OWN works around it; fixing it in `witnesses()` is open work). `r.witnesses`
   stays ALIGNED with `notes`: every insertion or removal of a note must splice it too.
5. **Octaves** (`OCT3_NEIGHBOURS`, `OCT4_BAR`, `BASS_CUT`; `OCT3_LIFT` off; `LIFT_KEEP`): a bass name (under re) is lifted an
   octave unless its 1st or 3rd partial rises 5 dB; not when the note just before it (0.6 s) is a main low note within 2 half
   steps that is no bass under the tune and the note's own sieve and pyin name the low key (that string rings: no rise is
   possible); then the neighbours' octave where the bass is cut.
6. **Merges and drops**: the same key within 50 ms merges; `P2_ON` drops the touch before a stroke; `QUIET_ON` drops
   notes in near-silence.
7. **Adds**: `LOW_ON` / `LOW2_ON` (low notes), `V1R2_ON` (a second pick pass with the low-values bar, away from the
   first picks), `ATTACK2` + `A2_LOUD` (a 4-10 kHz stroke attack with no note within 60 ms, named by pyin, kept only
   when within 5 dB of the main notes within 3 s). `FC3_ON` and `RESTRIKE_ON` are OFF (the owner's ear).
8. **Tremolos** (`TREM_*`): `TREM_ONE` (spans only, never notes) -> `TREM_GRID` (a stroke grid train) -> `TREM_SPLIT`
   (trains split into runs of one family, 1.6x faster than the notes around them); `TREM_RECOUNT`, `TREM_MIN`,
   `TREM_TRIM`; last `TREM_FLOW` (`flowSpans`: a long fast tremolo whose uneven strokes no grid follows: in a dense run of
   stroke attacks each stroke is named on its own (`strokeKeys`), 12 strokes of one note in a row, or 20 with short touches
   of another, that keep the sound up are one span `from: 'flow'` with the recording's own stroke times and a key per
   stroke; it replaces the grid spans it covers only when they hold under 60 in 100 of its strokes); then `TREM_SHORT` (`shortSpans`: a SHORT fast
   tremolo, 6+ strokes of one note by the calibrated counter `trebleAttacks`, 40 ms apart, gaps 110 ms or less, away from
   the flow passages, made a 'flow' span the same way; Player 1 and Player 2 have no such run); `FLOW_STRICT`: a flow passage's
   STROKES are the calibrated counter's inside it (the hearing agent's count: the 30-40 ms weak hits are pre-contact).
9. **Suggestions for The Ear** (`EAR_ADD`, `EAR_POOL` + `POOL_SIEVE` + `EAR_S1`, `MISS_ON`, `W2_RENAME` + `W2_GUARD` +
   `W2_CAND`, `WITNESS_RENAME`, `READER_RENAME`, `MEL_RENAME`): candidate adds and renames The Ear will rate.
10. **Post-read** (last, on the finished notes): `RESTRIKE3` (a stroke attack on the note still ringing with a BREAK in
    its partials) and `RESTRIKE5` (the SUSTAIN RISE of the ringing key, 8 dB clear) find re-strikes; `MISS2` finds a
    stroke the picker passed over (a stroke attack or ONE detector's peak), names it by the sustain rise over the
    maqam's scale (else pyin) and gates it (a double; the same stroke under a neighbour's name; under the tune; the
    ringing note's neighbour; A2_LOUD; a pitch class already held within 0.15 s; MISS2_ECHO: its own name is not a key written in
    the 0.6 s before; MISS2_OPEN: nor an open-string key written in the 2 s before); `PYIN_OWN` makes a heard-only note main
    when pyin names it, the sieve does not and its own key's sustain rise is 5 dB or more; `KEY_GATE` keeps a note
    PYIN_OWN or MISS2 makes heard-only when another pitch class rises 9 dB or more above it.
11. **The Ear Pass** (`js/ear.js` `earPass`, run by `js/my-songs.js`): each suggestion is rendered with the app's own oud
    sound and kept only if the rendering rates closer to the recording. `EAR_WHOLE` renders the WHOLE clip from its
    start (see trap 1).
12. **The after-lists** (`js/ear.js` `applyMelAfter`, `applyRestrikeAfter`, at the END of The Ear Pass, and from
    `js/my-songs.js` when The Ear does not run): `r.melAfter` (renames: MEL_RENAME), `r.restrikeAfter` (adds: RESTRIKE3,
    RESTRIKE5, MISS2; `win` = the skip window, 0.045 for MISS2 else 0.060; `heard` = write as heard-only),
    `r.demoteAfter` (KEY_GATE: main -> heard-only). Each is made only if the note it names is still there as named.
13. **Tremolo ways** (`EAR_TREM`, `js/ear.js` `earTrem`): how each span is played (a span from 'flow' only by the way
    'flow': every stroke at its own time and key).

## 2. Dependencies (a switch only works when the ones it builds on are on)
A2_LOUD on ATTACK2; W2_GUARD and W2_CAND on W2_RENAME; MEL_AFTER on MEL_RENAME; EAR_S1 and POOL_SIEVE on EAR_POOL;
TREM_GRID on TREM_ONE, TREM_SPLIT on TREM_GRID; KEY_GATE on PYIN_OWN and MISS2 (it gates what they make); RESTRIKE5
and MISS2 share RESTRIKE3's post-read (`rsAttacks`, `susFrame` / `susLevels`, `medianOf`); everything after step 4
reads which notes are MAIN, so a switch that changes the main flags early changes the later ones.

## 3. The measured signs (use them; each is defined once in the file)
- `strokeAttacks` / `rsAttacks`: a pick's click in 4-10 kHz, 2 ms frames, 6 dB over the 20 ms before.
- The SUSTAIN RISE (`susFrame`, `susLevels`): a key's partials 1-8, 45 ms Hann frames, 25-70 ms after against 50-5 ms
  before, the median over partials. The click is gone by then: it names the struck key (293 of 305 on the key exam).
- The BREAK (`rsBreak`): complex-domain novelty in a key's own partials; shows a string was disturbed, not which key.
- `peak20` / A2_LOUD: the loudest 20 ms in the 0.1 s after a moment against the median of the main notes within 3 s.

## 4. Traps
1. **The Ear judges the whole clip.** One change 5-20 s away flips its close decisions (measured: 4 of 137 far
   decisions flip, 3 for the worse). A fix that changes the notes The Ear sees can cost an unrelated right note; that
   is why new adds, renames and demotions are made AFTER it (the after-lists).
2. **Any check on an analyzer-only reading must apply the after-lists as the app does** (renames, adds with their `win`
   and `heard`, demotions), or it scores a different reading than the user gets.
3. **The finder's window and the writer's skip window must match** (a right note was lost to a 45 / 60 ms mismatch).
4. **`node --check` misses a duplicate `const` in an ES module**: use `node --input-type=module --check < file.js`.
5. **Two readers of the same notes** (`tools/lab/analyze_recording.mjs` and the lab's other readers) may write
   different fields; compare a cache from one with a reading from the other only after checking a baseline.
6. Paths with spaces in the project folders: quote them.

## 5. The scorers (which number comes from where)
Three of them (truth_score.py, wide_test.py, trem_exam_score.py) are the second builder's lab tools that are NOT yet in
origin/main (the team's review asks for one clean commit of them); until then they live in the shared checkout's lab
folder of the team machine.
- The three charts plus the owner's confirmed note: truth_score.py (`score(reading, 'p1' | 'p2' | 'upload')`), on
  readings after The Ear Pass (`tools/lab/ear_check.cjs <reading> <f32> <out>`, run from a worktree,
  files inside it).
- The planted notes (PART I SHORT, 244 on the scale): `tools/lab/proof/plant_real.py check <proof dir> <analyzer dir>
  --short --before <analyzer dir>` (analyzer alone; apply the after-lists for a build whose notes come after The Ear).
- The ring files, the clean files, the bank, the drills: wide_test.py (`sc_ring`, `sc_made`, ...).
- The tremolo exam: trem_exam_score.py (octave-strict); the team's octave-free first look is the
  number quoted in the pass lines.
- App tests for every build: `tools/lab/practice_loop_test.cjs <port>`, `tools/lab/offline_update_test.cjs`, and the
  upload tests when `js/my-songs.js` changes (`upload_progress_test.cjs`, `upload_export_test.cjs`,
  `read_again_test.cjs`); `python3 tools/check_docs.py` before every commit.

## 6. How a build is made (builders commit, the lead pushes)
`git fetch`, then a worktree cut from origin/main (`git worktree add -b claude/<name> <dir> origin/main`; never edit or
rebase the shared checkout); the fix as one switch; BUILD in `js/app.js`, `version.json` and the CACHE in `sw.js`;
`STATE.md`, `DASHBOARD.md` and `docs/memory/logs/latest.md` in the same commit; the app tests above; commit; log the
hash where the lead reads it. See `docs/memory/core/release.md` for publishing.
