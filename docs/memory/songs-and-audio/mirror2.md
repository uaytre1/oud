---
authority: reference
status: live
---
# Mirror 2: a pick detector that knows echo from real picks (design by Claude Fable, 2026-11-28; NOT built)

Owner: "smarter pick detector, really complex and smart, it knows when to use which, and it should know what's echo and
what's actual ... improve Mirror ... guide it on how to build it perfectly". Mirror stays (it made حب إيه and حب من تحب
right); this adds what it lacks for fast, soft and tremolo playing (أحب الليل). The gate (`tools/verify_version.py`) is
not changed or loosened.

## Measured first (2026-11-28, his own sounds)
- **Echo is real and big:** plain fine onsets on his 192 single plucks (one real pick each) report 1.17 false picks per
  pluck (48% of the files have at least one).
- **No single test fixes it.** A "pick click" test (rise of 8 dB above 4 kHz) leaves 0.44 false picks per pluck, and it
  keeps only 74% of his real fast picks and 3% of his tremolo strokes (soft strokes have no click on a phone mic).
- **Tremolo could not be counted yet:** two quick estimates disagree (note-band loudness wobble 10-13 a second; click
  count 20-26 a second), and a note nobody called tremolo shows the same wobble. So the 17 strokes a second used for
  the render the owner called "so bad" was not proven and was probably too many.
- **Lesson: no detector change is trusted without an answer key.** Build the key first.

## The core idea, deeper (Fable, 2026-11-28, second pass): rebuild the recording, do not hunt for bumps
Every detector we tried looks for "bumps" and then argues whether a bump is a pick or an echo. That can never be
consistent, because a bump alone does not carry the answer. Mirror 2 turns it around: **explain the recording.**
1. **The trusted skeleton.** Mirror as today finds the slow, clear notes (it is right on those). They are never touched.
2. **Learn this player's own note shapes from the same recording.** From the skeleton's clear notes, for each pitch:
   the attack (first 30 ms), the ringing colour, and how fast each band fades. On a log-frequency picture (CQT) a note
   shape slides to other pitches, so a pitch with no clear example borrows its neighbour's. Because the shapes come
   from this recording, they already contain this oud, this microphone and this room's echo.
3. **Rebuild.** Model = the skeleton's notes, each one its learned shape (attack + fade). Subtract it from the
   recording. What is left over is what the notes we have cannot explain.
   - A ringing string, a fading note, the room's echo: all inside the shapes, so they leave nothing over. That is how
     echo stops being a problem: it is predicted, not detected.
4. **Find what is missing, one event at a time.** Where the left-over has the shape of an attack, try each pitch's
   shape there, at the best loudness. Keep the one that removes the most left-over, but only if it removes more than a
   fixed **price of a pick**. Repeat until nothing pays. Then a cleaning pass: remove any added pick whose removal
   costs less than the price. The pitch of a fast note comes from the new sound alone (the old note is already
   subtracted), so no more readings "between two notes", and the octave of فا and لا is decided by the low energy itself.
5. **Physics as rules, checked while adding:** one note per string at a time (a new note on a course ends the old
   one); picks at least 45 ms apart; a re-pick of the same note restarts that note's shape instead of stacking.
6. **Then name what was found** (stage 3 above): regular same-note picks = one tremolo mark with its counted strokes;
   single very short notes = ornaments; low fresh attacks = bass.
7. **Each added pick carries its proof:** how much left-over it removed. Clearly above the price = pick; just above =
   unsure (to the owner's review page); below = not there.
**Why this is consistent:** one goal (the rebuild must match the recording), one number to set (the price of a pick),
the same for every song, and the same input always gives the same answer. The price is set from the answer key:
high enough that the 192 single plucks need exactly one pick each, low enough that the soft known picks are found.
If no price does both, the shapes are not good enough yet: that is a clear signal, not a judgment call.
**Kill test before building the rest (one short session):** only steps 2-4 on the answer key K1 + K2 (his plucks).
Go on only if false picks fall from 1.17 to 0.1 per pluck or less AND 90% of the known picks at 100 ms gaps are found.
If not, stop and report; nothing else is built on it.
**Also:** change test phrase 5 on Record my oud to a counted tremolo ("8 strokes, three times") so tremolo counting
has a known answer. When more recordings of a song arrive, line them up: what two or more players play is the tune;
what one player adds is his ornament (the witnesses rule of the song standard).

## Kill test run (Fable, 2026-11-28): FAILED in this form, and it showed why (`tools/mirror2/kill_test.py`)
His plucks only; note shapes learned from takes 2-3, tested on takes 1; second pick mixed in at 250/150/100/70 ms,
equal or 12 dB softer, another note or the same note. Limits chosen on half the data, scored on the other half.
| | false picks per single pluck | other note found: loud / soft | same note found: loud / soft | false picks per mix | right pitch |
|---|---|---|---|---|---|
| plain fine onsets (today) | 0.16 | 96% / 85% | 100% / 92% | **1.75** | - |
| rebuild v1 (one gain, price 0.10) | 0.09 | 93% / 1% | 78% / 2% | 0.09 | 65% |
| rebuild v2 (gain per band, sqrt matching, "front") | 0.19 | 90% / **9%** | 90% / **8%** | 0.25 | 75% |
Pass marks were: false 0.1 or less, 90% found (soft too), right pitch. **Not met: soft picks and pitch.**
**What it proved:**
1. The two methods are opposites. Plain onsets FIND almost everything, soft picks too, but invent about 1.75 picks per
   mix. The rebuild invents 7 to 20 times fewer, but is blind to soft picks.
2. The false picks are not mainly a single string's echo (only 0.16 per lone pluck). They appear when TWO notes ring
   together: their partials interfere and the loudness wobbles (beating), which looks like picks. This is the "echo"
   of fast playing, and probably why a plain دو at 2.22 s looked like tremolo.
3. Why the rebuild is blind to soft picks: loudness pictures do not add up when notes overlap (the interference term
   is as big as a soft pick), so subtracting shapes leaves left-overs the size of a soft pick.
**So the method changes (v3: find, then verify where the old note is not):**
- **Find** with the sensitive detector (plain onsets + loudness bumps): keeps the 85-100% recall.
- **Verify each candidate with physics, in the clean places:**
  a. Another note: look only at frequency bins where the ringing notes have little energy ("clean bins"). A real pick
     puts a row of new partials there (a comb of one pitch); interference cannot, it only moves energy where two notes
     overlap. Pitch = that comb, chosen among the song's own notes.
  b. The same note again (repeat, tremolo): there are no clean bins, so require that 3 or more of its partials jump at
     the same instant (within 8 ms; beating moves each partial at its own time) AND a pick click between the
     harmonics or a dip just before (the risha touching the string).
  c. Neither: interference or echo -> rejected. Close calls -> unsure, to the owner's review page.
- Keep: the answer key, the judge fitted on it, the price idea for (a), "one tremolo mark, not many notes".
**Next kill test (same script, same pass marks), only this:** candidates from plain onsets; verify by (a) and (b);
score again. Proceed to songs only if false picks per mix fall under 0.2 while soft picks stay at 80% or more.
Real tremolo still has no answer key: needs his counted test phrase.

## v3 run (Fable, 2026-11-28, `tools/mirror2/kill_test_v3.py`): finding picks now works; naming the note does not yet
Find with plain onsets, verify in clean bins (other note) or by partials jumping together (same note). Test half:
| | false per single pluck | other note: loud / soft | same note: loud / soft | false per mix | right note (7 song-like choices) |
|---|---|---|---|---|---|
| plain onsets | 0.16 | 96% / 85% | 100% / 92% | 0.57 | - |
| find + verify (v3) | **0.06** | **95%** / 66% | **100%** / 25% | **0.19** | **55%** |
Loud picks: 95-100% at every gap down to 70 ms, with a third of the false picks. Soft other-note picks: 80-85% at gaps
of 150 ms and more, 30% at 70 ms. Soft same-note re-picks: 70% at 250 ms, 0% at 100 ms and less (this is soft tremolo).
**Still failing: (1) naming the note of a found pick (55%; the comb on 31 Hz bins cannot tell neighbours apart);
(2) soft re-picks of the same note under 150 ms.**
**NEXT for the builder (in this order, same script and answer key, one change at a time, stop if a step fails):**
1. Naming: for a verified pick with 120 ms or more before the next pick, use Mirror's own pyin 30-120 ms (it is right on
   slow notes). For shorter gaps: a finer frequency picture (constant-Q, 24 bins per octave, or a 4096 FFT) of the new
   energy in clean bins only, choosing among the song's own notes, with an octave check (energy between the harmonics
   means the note is an octave lower). Pass mark: 90% right among 7 song-like notes at gaps of 100 ms and more.
2. Soft same-note re-picks: add the two cues not used yet: the dip just before (risha on the string) and the phase
   break of the partials. Needs a real answer key: change test phrase 5 on Record my oud to a counted tremolo
   ("8 strokes, three times") and use the owner's takes (private, Support/State/takes, 177 files) as real sounds.
3. Only when 1 passes: run find + verify + naming on حب إيه Player 4 (must return its 43 notes) and on أحب الليل; give
   the owner an A/B (real / old / new) through the review page. No song file changes before his yes.
Honest status: a detector that finds loud fast picks and rejects interference is shown on his plucks; a full
"detect everything" system is not there yet.

## Step 1 done (Opus, 2026-11-28, `tools/mirror2/naming_v4.py`): naming PASSES, after a plan change
First try as written (pyin 30-120 ms for gaps of 120 ms and more, FFT below): 66% at gaps of 100 ms and more, FAIL.
pyin named 54% (soft new notes 6-12%: it follows the louder note still ringing); the FFT on the same picks 98%.
**Plan change (Fable, owner agrees):** name EVERY verified pick with the 4096 FFT of the new energy in clean bins
(octave check: energy half way between harmonics counts against). pyin only as a second opinion when nothing else
rings at the pick (before < -20 dB of after, gap 120 ms or more); if it disagrees, the pick is "unsure". Soft picks at
70 ms stay "unsure" for now, not tuned. Same test half, same limits as v3; an unsure pick counts as not right:
| gap | all | other note loud | other note soft | same note |
|---|---|---|---|---|
| 250 ms | 98% | 100% | 94% | 100% |
| 150 ms | 98% | 100% | 94% | 100% |
| 100 ms | 91% | 95% | 79% | 100% |
| 70 ms | 80% | 84% | 50% | 90% |
**Gaps of 100 ms and more: 96% of 144 picks (pass mark 90%), 6 wrong, 0 unsure; loud 99%, soft 91%.** All gaps 93%.
Not tested by this key: the pyin second opinion never ran (in every mix the first note still rings), so it is unchecked.
Next is NEXT step 2 (soft same-note re-picks), then step 3.

## Step 3 run (Opus, 2026-11-28, `tools/mirror2/real_v5.py`, step 2 skipped on purpose): FAILS on حب إيه Player 4
Find + verify (v3 limits) + FFT naming among the song's own notes, in order through the recording; written notes
matched one to one within 40 ms. Nothing written into any song.
- **حب إيه Player 4** (start 13.13): **41 of 43 found (FAIL, must be 43)**; named right 33 of 43. Missed 5.34 سي (no
  onset, 40 ms after the 5.30 لا) and 10.60 صول (onset, not verified). Wrong names: 3.45/10.78 فا as low فا 41
  (octave), 5.30/7.43 لا as سي, 8.01 صول as ري, 8.41/8.74 مي as سي/low فا, 10.40 صول as فا.
  17 extra verified picks (time, name, label, confidence): 1.168 دو same 0.11; 1.462 سي same 0.98; 1.667 سي same
  0.76; 2.493 ري other 0.81; 2.650 مي other 0.83; 2.680 مي other 0.91; 3.433 فا other 0.16; 4.584 سي other 0.13;
  4.641 صول same 0.38; 6.284 لا other 0.51; 6.496 سي other 0.97; 7.036 سي other 0.63; 8.433 مي other 0.94; 8.775 مي
  other 0.91; 10.446 صول other 0.65; 10.982 لا other 0.06; 11.883 فا other 0.47. Six sit 20-50 ms from a written
  note (double finds); 6.284/6.496 are at the three low ري the gate removed (6.29/6.51/6.71), named wrong here.
- **أحب الليل Solo** (start 1.91): 116 of 119 found, named right 99 (83%); missed 2.045 دو, 14.39 لا, 21.91 فا. Most
  wrong names are لا 56.5 heard as سي 58 or فا 53 (quarter-tone neighbours). 67 extra picks; 2 tremolo marks (one
  note each, not notes): 7.23-7.53 دو 4 strokes 10/s, 20.16-20.35 فا 3 strokes 10/s. Extras 5.6-16 s: 5.847 سي
  other 0.26; 6.352 لا other 0.47; 6.550 سي other 0.28; 6.698 صول other 0.26; 7.055 لا other 0.44; 7.940 دو other
  0.23; 8.233 سي other 0.67; 8.604 سي same 0.78; 8.843 فا same 0.26; 9.441 صول other 0.53; 10.145 لا other 0.18;
  10.777 صول other 0.84; 10.899 لا other 0.21; 10.982 صول other 0.50; 11.165 دو other 0.52; 11.448 صول same 0.64;
  11.863 لا other 0.14; 12.045 فا other 0.38; 13.633 صول other 0.52; 13.949 لا other 1.00; 14.128 سي other 0.85;
  14.220 سي same 0.36; 14.283 فا other 0.48; 14.448 لا same 0.96; 14.897 لا same 0.34; 15.652 فا other 0.59.
  His tremolo marks (K4) at 7.91, 9.45, 10.15, 14.94 s each have an extra pick within 45 ms; 8.69 is 86 ms off;
  11.70 and 12.87 have none. pyin second opinion never fired (always something ringing), so no pick is "unsure".
**Why it fails:** naming on real recordings is far below the plucks test (Player 4 77%, Solo 83%, against 96%):
octave errors and quarter-tone neighbours (the ±1.5% harmonic window is half a quarter tone). Confidence below 0.3
is common on wrong names but not a clean cut. No A/B for the owner until Player 4 returns its 43 notes.

## Step 3b (Opus, 2026-11-28, `tools/mirror2/real_v5.py` rewritten): combs from the recording itself: still FAILS
Plan change (Fable): the pluck combs are from the owner's oud and do not fit other players. Now (1) each key's comb is
learned from that recording's own written notes with 150 ms or more before the next (median new energy: harmonic
weights on a 4096 FFT, and a 31 Hz-bin comb for verify); (2) written notes are the fixed skeleton, never re-detected
or re-named, the detector only proposes extra picks between them; (3) answer key = leave-one-out naming of every
written note from combs learned without it. Harmonics searched ±3%, octave check kept. Pass mark 90% on each.
- **حب إيه Player 4: 37 of 43 = 86%, FAIL.** Wrong: 0.88 دو as low فا 41; 1.29 لا as سي; 5.30 لا as دو; 5.34 سي as
  ري (40 ms after 5.30, 30 ms window); 7.43 لا as سي; 8.01 صول as ري. 9 extra picks (was 17): 1.168 ري same 0.08;
  1.462 سي same 0.66; 1.667 سي same 0.21; 2.650 مي other 0.27; 2.680 مي other 0.68; 4.641 صول same 0.01; 6.284 لا
  other 0.35; 10.446 صول other 0.82; 11.883 فا 41 other 0.35.
- **أحب الليل Solo: 97 of 119 = 82%, FAIL.** 22 wrong, nearly all to a next-door key (لا 56.5 to سي or صول, دو to
  سي or صول, صول to فا). 55 extra picks, no tremolo run of 3 or more. 23 extras in 5.6-16 s: 5.847 سي other 0.30;
  6.352 دو other 0.00; 6.550 صول other 0.58; 7.055 لا other 0.03; 7.299 صول other 0.11; 7.529 دو other 0.67; 7.940
  فا other 0.38; 8.233 سي other 0.79; 8.604 سي same 0.74; 8.843 صول same 0.54; 9.441 صول other 0.61; 10.777 صول
  other 0.90; 10.982 صول same 0.43; 11.165 سي other 0.08; 11.448 سي same 0.73; 11.863 دو other 0.76; 13.949 لا
  other 0.68; 14.128 سي other 0.78; 14.220 صول same 0.04; 14.283 فا other 0.14; 14.448 لا same 0.68; 14.897 لا same
  0.64; 15.652 فا other 0.54.
Naming before this change (pluck combs, step 3): Player 4 77%, Solo 83%. So the recording's own combs help Player 4
(+9 points) but not the Solo; the remaining errors are next-door keys, not octaves. Not tuned further; stopped here.

## Naming research STOPPED (owner/Fable, 2026-11-28): not passing (Player 4 86%, Solo 82% leave-one-out)
The owner names extra picks by ear instead: **audition choices** on the review page.
- `tools/mirror2/real_v5.py ... <extras.json>` writes every verified extra pick (pass time) with its 3 most likely notes.
- `tools/lab/spot_review.py SONG VERSION PASS <private dir> --choices <extras.json> [--audition FROM TO]` renders, in one
  browser run (`tools/lab/spot_render.cjs` with `{sets: [...]}`), the pass once per choice with that note added (the
  app's own sound, length up to the next note, max 0.6 s, gain from the player's loudness there) and embeds a clip of
  1 s before to 1.5 s after the pick. Picks in the last 150 ms of the pass are left out (nothing to hear).
- Page: per pick Real / ▶ note + Pick (x3) / No note; choices kept on that device; **Save choices (JSON)** downloads
  `<song>-<version>-choices.json` = a candidate (`add: [t, key, line, flag]`, `notANote`, `notChosen`), marked "not in
  the song until he says yes". The version's own note keys are used.
- Tested (2026-11-28, حب إيه Main p1, 8 picks x 3): `tools/lab/spot_choices_test.cjs` 10 of 10 PASS in Playwright
  (rows, 3 notes, a note plays its own clip, Real plays him, choices kept after reload, saved JSON exact, no errors);
  every clip differs from the app at the pick and 24 of 24 added notes sit at their own pitch class (chroma); the page
  without `--choices` builds and hides the section. Not tested on his iPhone.

## Automatic naming plan v6 (Opus, 2026-11-28; kill test run: FAILED, see below): measure the pitch, do not match combs
Owner: automatic, never by ear. Finding picks is solved (v3); this plan is only about NAMING a found pick, then deciding
automatically which extras are safe to add. It replaces handoff step 1's "classifier of all measures": with 43 and 119
written notes as the only answer key, a many-feature classifier would learn the key, not the sound.
**Diagnosis (from the numbers above, no new test):** the errors are next-door keys (1.5-2 half steps = 9-12% apart).
`tools/mirror2/real_v5.py` reads the magnitude in a ±3% window at each harmonic, on a 30-100 ms window. A 30-60 ms Hann window
smears each partial over ±35-65 Hz, so at 150-400 Hz the next-door key's partial leaks into the window and wins when
the old note or the next note is loud. The ruler is too coarse; a better score on the same ruler cannot fix it.
**The idea: read the exact frequency of each new partial, then snap to this player's own tuning.**
1. **Exact partial frequencies (instantaneous frequency).** Two FFTs 1 ms apart (or the phase-vocoder phase step) give
   each spectral peak's frequency to a few cents even on a 40 ms window, if one partial owns that peak. Use only peaks
   in clean bins (the v4 rule: little energy in the before-window) and only from 15 ms after the pick to 10 ms before
   the next pick (never more than 80 ms). Each peak = (frequency, new energy).
2. **Player's own tuning, measured.** For every key, its fundamental in THIS recording = median of the written notes of
   that key (leave-one-out: the note under test is not used). Quarter tones (سي, مي half-flat) come out as the player
   plays them; nothing is taken from the theory table except which keys the song uses.
3. **Harmonic sieve in cents.** For each song key m: score = share of the new peak energy that sits within 30 cents of
   k * f(m), k = 1..12, minus the share at (k - 1/2) * f(m) (octave check, kept from v4). Next-door keys are 150-200
   cents apart, so a peak can belong to one key only. Also record the f0 that best fits the peaks (weighted median of
   f_k / k) and its cents distance d to the chosen key.
4. **Abstain, automatically.** A pick is named only if (a) d <= T cents, (b) the best score beats the second by at
   least M, (c) 3 or more partials agree. Otherwise it is "unsure" and NOT added (song standard: a missing soft note is
   a small fault, a wrong note ruins the tune). T and M are set on one song and used unchanged on the other.
5. **Rules that stay automatic:** an extra within 45 ms of a written note is a double find (dropped); 3+ same-note picks
   under 150 ms apart = ONE note with a tremolo mark, named from the whole run (a long window, easy), stroke rate only
   when a counted answer key proves it; the written notes are never moved, re-named or removed.
6. **Only for picks still unsure: the tune repeats.** Align repeated phrases by their written notes; an unsure extra
   takes the name of the clear pick at the same place in the repeat if one exists. Used only if the same trick, tried
   on hidden written notes, is right 95% of the time or more.
**Cheap first test (kill test, one script tools/mirror2/name_v6.py (to write), written notes only, about a minute to run):**
leave-one-out naming of every written note of حب إيه Player 4 (43) and أحب الليل Solo (119) by steps 1-3, no abstain.
Print first the 28 notes `tools/mirror2/real_v5.py` named wrong. **Kill marks (stop and report if missed):** right 93% or more on
EACH song (now 86% / 82%); at least 19 of the 28 old errors now right; median |d| of right names 25 cents or less (if
the ruler is not fine, the idea is wrong, not the thresholds). Nothing else is built if it fails; then step 6 is the
next thing to test on its own.
**Then (same script, pass marks):**
- B, precision: T and M fitted on Player 4, applied to Solo, and the reverse: precision 97% or more on both songs with
  85% or more of the written notes named.
- C, fast and soft, the way extras are: the same test with the window cut to 40 and 60 ms, and on the written notes
  whose new energy is 10 dB or more under the ringing note: precision 95% or more (fewer than 10 such notes = "not
  tested", said plainly).
- D, extras: run on the 9 (Player 4) and 55 (Solo) verified extras; report how many qualify. Player 4 must add no
  extra at the three low ري the gate removed (6.29 / 6.51 / 6.71) unless named ري.
- E, sound check (stage 5): render with the qualifying extras; keep an extra only if the render's attack and chroma
  curves get closer to the recording at that spot and worse nowhere.
- Only then: candidate JSON in `tools/candidates/`, read fable-method.md and song-standard.md, write into
  `js/songs/ahib-al-lail.js`, gate `--strict` PASS, Slowly 3 times, release, ONE A/B clip to the owner (he listens,
  he does not pick notes).
**Never in this plan:** tuning T/M on the song they are scored on; adding an unsure pick; tremolo stroke by stroke;
any change to a version he already likes.

## Plan v6 kill test run (Opus, 2026-11-28, `tools/mirror2/name_v6.py`): FAILED (93% mark missed on both songs)
Leave-one-out on the written notes, steps 1-3 as written, no abstain, nothing tuned after seeing the scores.
| | right (mark 93%) | old real_v5 errors now right (mark 19 of 28) | real_v5-right now wrong | median abs d, right names (mark 25 cents) |
|---|---|---|---|---|
| حب إيه Player 4 (43) | **36 = 83.7%** (real_v5 86%) | 4 of 6 | 5 | 2.1 cents |
| أحب الليل Solo (119) | **110 = 92.4%** (real_v5 82%) | 17 of 22 | 4 | 3.0 cents |
Total old errors fixed 21 of 28 (mark met); cents mark met; the 93% mark is missed on both, so the test FAILS.
- Player 4 wrong: 2.870 faL as fa; 3.230 fa as faL; 5.300 la as si; 7.430 la as si; 9.310 fa as faL; 10.780 fa
  as faL; 11.000 fa as do. **5 of 7 are فا octave errors**, mostly new: the "empty harmonic slot" rule does not decide
  the octave on this phone recording.
- Solo wrong: 9.311 laHF as fa; 12.219 laHF as sol; 12.753 do as laHF; 14.820 laHF as si; 21.062 do as sol; 23.642
  do as fa; 25.948 laHF as si; 27.835 sol as do; 31.608 laHF as si. Next-door errors fell from 22 to 9.
- Player's tuning, cents from the table: Player 4 faL -21, re +5, mi +16, fa -16, sol +1, la +8, si -19, do +4;
  Solo fa -10, sol +11, laHF 0, si -3, do +5.
- Notes under 60 ms (gap to next): Player 4 has 1 (5.300 la, wrong); Solo has none. **Not tested**, in effect.
- Keys 50 cents apart: neither version uses two such keys (no la with laHF, no mi with miB), so this was tested only
  by a decoy run (every key also offered 50 cents up and down): a decoy was chosen for 2 of 43 (Player 4) and 4 of
  119 (Solo) notes. So the ruler tells keys 50 cents apart on most clear notes; not tested on real 50-cent pairs.
**What it shows:** the ruler is fine (2-3 cents on right names), so next-door errors were mostly a resolution problem
(Solo 82% to 92%). What is left: the octave of فا, and a few notes where the next note or the old note owns the
partials. Per the plan, nothing else is built on v6 now; the next thing to test on its own is step 6 (repeated
phrases), unless review finds a fault in this test.

## Plan v6 fix 1 + fix 3 run (Opus, 2026-11-28, `tools/mirror2/name_v6.py`, fix 1 = `OCT=clean`): FAILED, worse
Fix 1: the octave evidence (half harmonics, empty harmonic slots) used only where it does not fall within 30 cents of
a harmonic of another song key that is not an octave relative (low فا's 3rd harmonic = دو). Set from string physics,
not fitted. Fix 3: a song never used before, حب من تحب Player 1 (p1 start 0.702, 111 notes; p2 start 20.933, 92).
| leave-one-out right (mark 93%) | v6 as before | v6 + fix 1 |
|---|---|---|
| حب إيه Player 4 (43) | 83.7% | **81.4%** |
| أحب الليل Solo (119) | 92.4% | **87.4%** |
| حب من تحب Player 1 p1 (111), new | 88.3% | **83.8%** |
| حب من تحب Player 1 p2 (92), new | 92.4% | **87.0%** |
**FAIL on every song, and fix 1 is worse on every song** (new errors are mostly "as دو" and "as فا": without that
evidence, a key that shares partials with the true one wins). So the octave check, crude as it is, carries real
information; masking it is wrong. v6 as before also misses 93% on the new song (88.3% / 92.4%), so the 93% mark is
not met by v6 in either form. Ruler still fine (median 2-4 cents on right names). Fix 1 is kept in the script but
OFF by default. Fix 2 (leave unsure notes out) was NOT run: the rule was to run it only if 1 and 3 passed.
Notes under 60 ms: Player 1 p1 has 1 (wrong), p2 none: still not tested. 50-cent decoy run, v6 as before, Player 1:
a decoy chosen for 15 of 111 and 8 of 92 notes (la is +19 to +25 cents in this player's tuning).

## v6 debugging (Opus, 2026-11-28, systematic: causes first; `tools/mirror2/v6diag/`): the question is wrong
Diagnosis of every wrong note (`tools/mirror2/v6diag/diag6.py`): scores are negative even for the true key; wrong names
lean to each song's LOWEST key (low فا in Player 4, ري in حب من تحب); in حب من تحب 53% / 42% of the wrong notes have the
real attack more than 25 ms from the written time (right notes 10%). Two causes were tested, one at a time, behind
switches in `tools/mirror2/name_v6.py` (defaults unchanged). Right, Player 4 / Solo / Player 1 p1 / p2:
| | right |
|---|---|
| as run | 83.7 / 92.4 / 88.3 / 92.4 |
| A: weight peaks by energy (`WEXP=1`; `WEXP=0.5`: 86.0 / 91.6 / 88.3 / 87.0) | 79.1 / 92.4 / 84.7 / 88.0 |
| B: window at the real attack (`ANCHOR=attack`) | 81.4 / 87.4 / 86.5 / 91.3 |
| A + B | 72.1 / 89.9 / 87.4 / 87.0 |
Both wrong (with fix 1, three failed fixes: stop fixing, question the method). What the numbers show instead:
- `tools/mirror2/v6diag/share.py`: on right notes only about half the peak weight is on the true key's harmonics (0.51-0.56; 0.87-0.96
  with energy weights); on wrong notes energy weighting makes it SMALLER (Solo 0.20 to 0.07, Player 1 0.18 to 0.04):
  the loudest new sound there is another pitch.
- `tools/mirror2/v6diag/pyin_check.py` (Mirror-style pyin over the note): Player 4 and Solo, pyin agrees with 37 of 37 sampled right notes,
  and with the written key on 9 of 16 wrong ones; on 5 it hears what v6 heard (Player 4 3.23, 5.30, 7.43, 9.31; Solo
  23.64). حب من تحب Player 1: pyin agrees with only 26 of 47 sampled right notes and says ري again and again: this
  player keeps an open ري sounding under the tune (the three "sol as re" at 8.69 / 9.80 / 10.89 are the same spot in a
  repeated figure). Player 4's فا errors: pyin hears low فا at 3.23 and 9.31 too (octave doubling or a ringing course).
**Root cause:** v6 asks "which ONE pitch is this sound?". The answer key holds the TUNE note, but the sound often holds
the tune note plus something else that is new too: an open-string drone, an octave, or the next note when the note is
very short. No better ruler fixes that; it needs a different question.
**Proposed method (not built; needs the owner's go-ahead):** (a) for every song key, a yes/no "this key starts here"
(its harmonics gain new energy), instead of one winner; (b) learn from the recording which keys start together with
many different written notes (the player's drone, e.g. ري in Player 1, or the low octave of فا) and never give that
name when another key also starts; (c) name = the key left; two left = unsure, not added. Test leave-one-out on the
written notes, all four passes: the written key is among the "starts here" keys 97% or more; named right 97% or more
of the named notes with 85% or more named; octave-only errors counted apart. Honest limit: all three recordings have
now been looked at, so a fourth (حب من تحب Player 2's tuned file is not in the repo; or the owner's next upload) is
needed for a check on a recording never used.

## v7 and v8 (Opus, 2026-11-28): three witnesses must agree: 99.4% right, but only 46% named
- **v7 (`tools/mirror2/name_v7.py`, "does each key start here" + learned drone + abstain): FAILED.** Presence limit set
  on the other recordings fell to its floor (0.30); named 192 of 365 = 52.6%, right 89.6% of named; it took دو and فا
  as the Solo's "drone" and then named دو notes wrong. Rejected.
- **v8 (`tools/mirror2/witness_v8.py`): a note is named only if three independent witnesses agree**, else unsure (not
  added): (1) v6 exact partials + sieve; (2) Mirror's own pyin (30 ms after the pick to the next pick, max 120 ms);
  (3) the gate's own physics (the CQT `level`/`rise1` of `tools/verify_version.py`): the agreed name's own pitch rises
  5.0 dB (the song standard's normal bar) from before the pick to after it (to the next pick, max 100 ms). A drone, the
  note before or its octave was already ringing, so it does not rise and is not named. No number fitted on these songs.
  Leave-one-out on the written notes (`CAP` = longest window, 0.06 s stands in for fast notes):
| | v6 alone | v6 + pyin agree: named / right | + gate rise 5 dB: named / right (CAP 0.12) | same, CAP 0.06 |
|---|---|---|---|---|
| حب إيه Player 4 (43) | 83.7% | 88.4% / 89.5% | 53.5% / **95.7%** (22 of 23) | 51.2% / 95.5% |
| أحب الليل Solo (119) | 92.4% | 90.8% / 99.1% | 63.9% / **100%** (76 of 76) | 62.2% / 97.3% |
| حب من تحب Player 1 p1 (111) | 88.3% | 55.9% / 95.2% | 33.3% / **100%** (37 of 37) | 36.9% / 97.6% |
| حب من تحب Player 1 p2 (92) | 92.4% | 56.5% / 96.2% | 33.7% / **100%** (31 of 31) | 34.8% / 100% |
  **All four, CAP 0.12: 166 of 167 named notes right (99.4%), 46% of the notes named; CAP 0.06: 165 of 169 (97.6%).**
  The one wrong (CAP 0.12): Player 4 5.300 لا named سي: a 40 ms note, the سي 40 ms later leaks into the CQT (its low
  filters are about 70 ms long). With 3.5 dB instead of 5.0: more named (P4 23, Solo 80, p1 40, p2 36) but wrong ones
  come in at rises of 3.6-4.2 dB (Solo 23.642, p2 7.778), so 5.0 stays.
  **Against the marks:** precision 97% on each song: met on 3 of 4 (Player 4 95.7%, one note); named 85%: NOT met
  anywhere (33-64%). So by the agreed rule this is not passed and not pushed. pyin is weak on حب من تحب (the open ري
  drone), which is why fewer notes are named there; that costs notes, not accuracy.
  **Honest limits:** all three recordings have been looked at during design (no unused recording); the written notes are
  partly pyin's own work (so witness 2 agrees with the key by construction on Player 4 and Solo); extras are softer and
  shorter than the written notes, so their coverage will be lower still. Not yet run on the extra picks.

## v8 final: leak fixed, rule chosen on the songs, scored once on his unseen takes: FAILED (Opus, 2026-11-28)
Clean module `tools/mirror2/name_v8.py` (song / plucks / takes front ends), scorer `tools/mirror2/name_v8_score.py`,
Slowly's expected notes rebuilt with the app's own code by `tools/mirror2/take_expected.mjs`. Codex review (2026-11-28)
found a leak in name_v6/witness_v8: the tuning's first pass and the candidate keys used the held-out note; now both
tuning passes and the candidate keys are rebuilt inside each fold, per recording (per take; one group for his plucks).
**Design data (rule chosen here only).** Rule A = sieve = pyin and that key rises 5 dB. Named / right:
| | A (chosen) | B sieve = top riser | C = A or B | D pyin = top riser | E all = top riser | F A, pyin void if it did not rise |
|---|---|---|---|---|---|---|
| حب إيه Player 4 | 51% / 95.5% | 30% / 84.6% | 53% / 91.3% | 30% / 84.6% | 28% / 91.7% | 51% / 95.5% |
| أحب الليل Solo | 64% / 100% | 39% / 97.8% | 66% / 98.7% | 41% / 93.9% | 37% / 100% | 64% / 100% |
| حب من تحب p1 | 33% / 100% | 32% / 97.1% | 47% / 98.1% | 20% / 100% | 18% / 100% | 48% / 98.1% |
| حب من تحب p2 | 33% / 100% | 33% / 96.7% | 47% / 97.7% | 22% / 90.0% | 18% / 100% | 42% / 97.4% |
| his plucks (192, other oud and mic, low octaves) | 56% / **100%** | 11% / 90.9% | 57% / 98.2% | 17% / 100% | 10% / 100% | 59% / 94.7% |
F names more on حب من تحب but falls to 94.7% on his plucks, so A was kept. The rule was fixed before the takes run.
**Unseen test, scored once:** his Slowly takes (54 with an expected list; 2 of a removed version skipped). A note
counts as confirmed when a heard pick is within 0.35 half step of the note Slowly waited for (the app's walk, stricter;
3 misses then the next note = skip); pick times shifted by the median offset to the recording's onsets. 36 takes gave
132 confirmed notes. **Rule A: named 58 (44%), right 49 = 84.5%: FAIL (mark 97%).** The 9 wrong:
052458 5.44 si as laHF; 091559 6.02 do as reH; 124052 8.49 sol as fa; 124246 1.96 fa as sol; 192821 20.85 miN as re;
192821 36.18 solF4 as sol; 192905 32.66 solF4 as sol; 014750 7.09 do as reH; 014808 3.26 reH as do.
**What the wrong ones show (found after scoring; nothing re-run):** two are faults of the test, not the method:
(1) solF4 and sol are the same pitch on another string (2 of 9): the scorer compared key names, not pitch; (2) in 6 of 9
the expected key was not offered at all (its rise is "nan"): the candidate keys were the OTHER notes of the take's line,
and in a 4-note warm-up line every key appears once. For his takes the candidates should be the whole exercise's or
song's keys (what the app knows). 1 of 9 is a real disagreement (20.85 miN expected, all three witnesses say ري, its
rise 26 dB). A second scoring with those two test faults fixed (method unchanged) would no longer be unseen; it waits
for the owner's word. Not pushed.

## v8 takes, second scoring (owner said yes, 2026-11-28): 98.9% right, 67% named; NOT a clean unseen test
Two test faults fixed, method (rule A) unchanged: (1) the scorer compares pitch (within 0.3 half step, as the gate),
so صول on string 3 = صول; (2) the candidate keys for a take are the whole version's keys (all passes and lines: what
the app knows), not only the other notes of the line. **His Slowly takes: named 88 of 132 (67%), right 87 = 98.9%.**
The one wrong: take 192821 at 20.85, مي♮ expected, all three witnesses say ري (rise 26 dB): a real disagreement, maybe
what he played. Design data with the pitch scorer: unchanged (Player 4 95.5%, Solo 100%, p1 100%, p2 100%, plucks 100%).
**Against the marks:** right 97% or more: met on the takes, Solo, حب من تحب p1 and p2 and his plucks; Player 4 95.5%
(one 40 ms note). Named 85% or more: met nowhere (33-67%). So not passed; not pushed. This was the second look at the
takes, so it is no longer an unseen test (the method was not changed between the two).
**What it means:** when v8 names a note it is right about 99 times in 100 (166 of 167 on the songs, 107 of 107 on his
plucks, 87 of 88 on his takes); it leaves a third to two thirds of the notes unnamed. Whether "few but right" is
enough is the owner's call; the next step would be v8 on the أحب الليل extra picks (how many qualify) and one A/B clip.

## v8 on the أحب الليل Solo extra picks (owner: "few but right", 2026-11-28): 3 notes to add, A/B made
`tools/mirror2/real_v5.py` found and verified 55 extra picks between the 119 written notes; `tools/mirror2/name_v8.py
extras` named them with rule A (tuning from all written notes: fa -9, sol +11, laHF -1, si -4, do +4 cents).
40 unsure (left out), 11 same note again (tremolo or re-pick: not notes), 4 named; 7.529 دو is the same as the note
before, inside the 7.23-7.53 دو tremolo, so it is a stroke, not a note (stroke by stroke was rejected): left out.
**3 to add:** 8.233 سي (after دو, rise 11.3 dB), 14.128 سي (after دو, 11.8 dB), 21.763 صول (after لا, 6.1 dB).
Candidate: `tools/candidates/ahib-al-lail-solo-v8-extras.json` (flag 'g' proposed: heard, not asked in Slowly).
Gate with the 3 added: `--strict` PASS, 121 of 122 at 5.0 dB (99%) and 122 of 122 at 3.5, the same as now.
A/B clip (private, sent in chat): per spot 4 s real / app now / app with the note; the two renders are identical
except the added note (`tools/lab/spot_render.cjs` now restarts its random room for every render: before, two renders
differed by -20 dB everywhere); each added sound checked at its own pitch class. Not in the song until his yes.
Not tested: his iPhone; Antigravity's ear check (out of usage until 3 December).

## Stage 0: the answer key (do this before any detector work)
- K1 **Echo set:** the 192 single plucks. Truth: exactly one pick each. Score: false picks per pluck (now 1.17).
- K2 **Known picks:** (a) built from his plucks at known times with `tools/lab/oud/engine2.py`: gaps 250, 150, 100, 70 ms;
  same string and other strings; loud and 12 dB softer. (b) his 5 test phrases from Record my oud "Only what we need"
  (ري x4, 4 notes slow then fast, loud/soft, a slide, 2 s tremolo) when he records them. Score: found within 25 ms
  (recall) and nothing extra (precision), per gap and per loudness.
- K3 **Songs that are right:** حب إيه Player 4 mirror (43 notes, owner: perfect), حب من تحب Player 1 (111). Every written
  note must be found; every extra pick must come out labelled, never silently added.
- K4 **His marks on أحب الليل:** tremolo at 7.91, 8.69, 9.45, 10.15, 11.70, 12.87, 14.94 s; "continuous" 6.4-6.7 s. These
  must fall inside tremolo or fast-run marks.

## Stage 1: what to measure at each candidate (candidates = every onset AND every loudness bump: miss nothing here)
For a candidate at time t, with the note p that is sounding:
1. click: rise above 4 kHz (weak alone, see above);
2. re-brightening: energy of p's partials 4-10 just after t, against the fade predicted from the 60 ms before
   (a ringing string only fades; a new pick lights the high partials again);
3. the same for partials 1-3 (this is the gate's per-pitch rise; kept);
4. pre-dip: p's partials drop in the 5-20 ms before t (the risha touching the ringing string);
5. phase break: the partials' phase stops following its own prediction (a re-pick breaks it, an echo does not);
6. new pitch: partials appear at a pitch that was not sounding;
7. room echo: a stronger pick 15-90 ms earlier with the same colour, at a delay and drop that repeat after most strong
   picks of this recording;
8. slow swell: rise longer than 40 ms with no click and no phase break = the two strings of a course beating, or a
   string ringing in sympathy: not a pick;
9. neighbours: gap to the picks before and after, same pitch or not, fits the local stroke rhythm within 25%.

## Stage 2: the judge (not hand-set thresholds)
Fit a small readable model (logistic regression or a tree of depth 3) on K1 + K2. Write the rule it found here, in
words. Each candidate comes out as **pick / echo / unsure** with a probability. "Unsure" never goes into a song: it is
listed for the owner on the review page (`tools/lab/spot_review.py`).
**Pass marks:** K1 at most 0.05 false picks per pluck; K2 recall 95% or more at gaps of 100 ms and more, 90% at 70 ms,
90% for the soft picks; precision 97%; K3 every written note found. If a mark fails, stop and report; do not go on.

## Stage 3: knowing which method to use (decided from the accepted picks)
- **Slow** (gap 200 ms or more): Mirror exactly as today (pyin 30-120 ms). So the songs that are right stay right.
- **Fast run, pitch changes** (60-200 ms): pitch only from the sound between this pick and the next: short-window pyin
  AND the harmonic pattern of the new energy; both must agree within 0.3 half step, else "unsure".
- **Same note again and again** (3 or more picks, gaps under 150 ms, even within 25%): ONE note with a tremolo mark
  (rate, count). Never separate notes: the owner rejected stroke by stroke. The rate must agree within 15% with the
  loudness wobble of that note, else "tremolo, rate unsure".
- **Pitch changes with no pick:** a slide mark on the note before.
- **Low notes under دو (48)** with a fresh low attack: decoration (heard, never asked in Slowly).

## Stage 4: data and sound (only after the owner hears stage 3 as closer)
A note gets an optional 5th item, for example `{ tr: 12 }` (buildPass ignores extra items, so old phones keep working).
The app's sound re-excites the same string for each stroke (no new voice, strokes about 6 dB softer); Slowly asks for
the note once. The sample engine keeps the note ringing and adds light attack grains, not full plucks.

## Stage 5: the sound mirror (a second gate; the first one stays as it is)
Render the version, compare with the recording every 50 ms: which notes sound, where the attacks are, how the loudness
of each note wobbles. Show the difference as a curve on the review page. Keep a change only if the curve gets better
at that place and worse nowhere.

## Order, stops, never
Order: 0 -> 1 -> 2 (STOP: tell the owner the scores in 5 lines) -> 3 on أحب الليل -> A/B for him (real / old / new)
-> only with his yes 4 and 5. One script per stage in a new folder tools/mirror2, numbers written back into this file.
Never: tune by guessing on أحب الليل; add an unsure pick; move a written note; loosen the gate; believe a number that
has no answer key behind it; render tremolo stroke by stroke (`tools/lab/tremolo_runs.py` is kept only as a record).
Read `docs/memory/songs-and-audio/fable-method.md` and the song standard first, as always.
