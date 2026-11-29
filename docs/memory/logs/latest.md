---
authority: reference
status: live
---
# Recent Session Log (newest first)

Format: `## YYYY-MM-DD [agent] short title`, then what changed, what was tested, and "Next:". Never edit
another agent's entry; add a correction line. Keep entries short; older entries live in `docs/memory/logs/archive/2026-11.md`.

## 2026-11-29 [codex] Same-string repeats and catalog review (2026-11-29.11)
- The owner identified same-string re-plucks. The shared analyzer now tests weak peak candidates for a fresh attack
  and the same measured pitch. Fast matched pitches and times increased 16/23 → 20/23, steady 13/16 → 14/16,
  with no added false picks in the sustained or echo controls. Three prior clean excerpts were unchanged.
- Mac Prepare Catalog creates an organized private draft, aligned audio and a strict Mirror review. The fast example
  still needs review at 85%. The sustained example passed 5/5. Both gate states, timestamp seek and track switching passed.
- Songs puts upload first. Imported Listen exposes the recording switch. Chromium matched the same chart online
  and offline at phone and iPad sizes. The Photos fallback, update and guided offline checks passed.
- Slowly completed Player 4 at 26/26 and Player 1 at 63/63 with no mistakes, 3 times each. The archived Simple
  chart finished 95/95 three times, with 4, 4 and 2 transient mistakes. Physical iPhone and the reported clip remain untested.
- Verified the deployed analyzer bytes and ran the fast fixture on GitHub Pages. Both online and offline yielded
  the same 20 picks and the four expected repeats. Playback source switching passed.
- Next: compare the exact owner recording before changing the recovery thresholds or testing noise processing.

## 2026-11-29 [codex] Recheck pitches and fast picks before saving uploads (2026-11-29.10)
- Recheck weak pitch names against the recorded attack and recover fast picks only with pitch and onset evidence.
  No noise processing. Existing charts and practice progress are preserved.
- On three clean fixtures, pitch and timing rose 117/122 → 119/122, timing 119/122 → 120/122, and practice
  matches 70 → 73. Two additional clean excerpts held at 87/99. The approved دو stayed in practice. The older
  benchmarks gained original-audio matches despite lower Mac agreement on two clips.
- Chromium produced identical charts online and offline for حب إيه and أحب الليل. Photos MOV, original review,
  Tap to update, saved storage and offline guidance passed. The reported clip and physical iPhone were untested.
- Phone and iPad-size checks passed. Slowly completed Player 4 at 26/26 and Player 1 at 63/63, each three times
  with zero mistakes. Checks used the current main-note renders.
- Verified GitHub Pages served build 2026-11-29.10 and the tested analyzer bytes. Re-importing the approved
  حب إيه clip on the live site passed online and offline with identical notes, timing, flags and original playback.
- Next: try the new importer on the owner's original clean clip before resuming noise experiments.

## 2026-11-29 [codex] Owner listened to the clean upload sample
- In حب إيه, the owner confirmed the input and updated practice playback sounded correct. The live practice playback
  missed the opening دو. The private MP3 uses the same pluck bank for both practice renders. No deploy.
- Next: keep this excerpt as an upload regression check and compare the reported iPhone clip when available.

## 2026-11-29 [codex] Checked clean upload accuracy (local)
- The reported iPhone failure was a different, clean recording. Left noise processing out. The importer can validate
  a pitch that appears once, preserves well-supported pitch ties, and offers review over the original recording.
- Three known clean passages matched 117/122 names and timings and 119/122 onsets within 60 ms. Verified practice
  matches rose 70 → 72. One prior recording gained a practice note and another gained three Mac pitch matches.
  Original-audio scores for all three full prior charts were unchanged.
- Cancel/retry, online/offline parity, original playback, offline MOV, guided flow and storage across updates passed
  in Chromium. The exact reported clip, physical iPhone and the release regression set were not tested. No deploy.
- Next: compare the reported clean recording on the owner's phone before enabling any noise processing.

## 2026-11-29 [codex] Tested the two noisy video uploads
- Both actual AAC MP4 uploads decoded in the local website offline. Audio repack matched the original sample hashes.
- Private Hybrid Demucs A/Bs are ready. Controls mixed with their stems scored 4/31 → 28/31 (singing) and 28/31 →
  30/31 (beat). The real excerpts lost confirmed notes after cleanup, including when raw timing was kept. No live change.
- Next: compare the marked excerpts against an oud-only reference or ear review toward selective noise handling.

## 2026-11-29 [codex] Photos import fallback and noisy-audio pilot (local)
- Repack a movie's audio track before browser decoding, keeping source timing and the saved original. AAC MOV
  import passed offline in Chromium with native MOV decoding forced to fail. FFmpeg confirmed identical decoded
  samples for AAC and PCM fixtures. Physical iPhone Photos still needs its original rejected clip.
- Tested Hybrid Demucs on two archived mixes and one controlled drum/bass mix. The controlled test recovered
  30/31 note-and-onset matches, up from 25/31. A high-pass and a simple harmonic filter remained at 25/31.
  Reports and listening files stay in the private review folder. The browser detector remains as released.
- Next: test the two incoming source videos and measure isolated notes against real mixed passages.

## 2026-11-29 [codex] Recording import follow-up priorities
- The owner reported a Photos import failure and wants noisy clips tested before Clean Tone Check and the Real player audit.
  Saved the order in TODO.md. Reviewed the browser importer and existing Mac separation code. Planning only.
- Next: reproduce the Photos failure using the original file and use the two promised clips for private comparison.

## 2026-11-29 [codex] Clearer حب من تحب choices and player sync (local)
- Owner wanted fewer versions, a more personal Today’s Lesson, and chart timing based on the recording. Hid Simple
  and Tónos from both choosers. Player 1 is the fallback for old selections. The three visible buttons fit a narrow
  phone. Today’s Lesson gives the target line, practice speed and recent timing or note issue.
- In the song selection, guided plan, Listen/Real player and file picker sections, show the full recording chart
  in Real player and use the media clock for note changes and line boundaries. A file with a similar duration
  now starts transcription. Verified known files still take the established chart.
- Exact bundled Player 1 source: 105/111 strict PASS on the first pass; 85/92 strict FAIL on the second. The
  private second-pass candidate improves to 85/90 at 5 dB and 90/90 at 3.5 dB. The 15.85 s ending still needs review.
  No chart data or recording was replaced.
- Replayed saved pitch votes in under one second. Removing the spectral tiebreak from naming increased Mac agreement
  in the cached experiment from 97.3% / 94.7% / 91.0% to 100.0% / 97.9% / 94.5%. Live weights stay as deployed.
- Tested Chromium at 320 and 390 px in light and dark, both Player 1 passes and a formerly hidden ornament. Guided
  offline test and five lesson-speed cases passed. Browser file picker verified for known and same-length unknown
  recordings. No physical-device, full release regression, or ear check. Public upload build remains 2026-11-29.9.
- Next: verify the Player 1 ending, review shareable recording sources, and validate any upload-weight candidate
  against the acoustic gate and an unseen clip before release.

## 2026-11-29 [codex] Recording upload note names and offline consistency (2026-11-29.9)
- Beads `oud-icu`. Ported PESTO pitch inference to the existing browser upload Worker. CREPE and PESTO run where the
  pitch vote is unsettled. The spectral sieve breaks ties, and Three Witnesses still chooses the practice notes. A
  missing model gives a retry message instead of weakening a saved chart. No lesson scoring or song data changed.
- The browser matched the Mac's note names on 97.3% / 94.6% / 90.6% of the three recordings (was 95.6% / 89.6% /
  80.4%). Starts 100% / 98.9% / 99.7%, same maqam 3/3. The equal-weight fifth vote was rejected after its score on
  the short recording fell to 93.8%. The full-draft acoustic gate scores were 93% / 86% / 92% (was 92% / 87% /
  90%). None of the drafts meets the curated-version gate. Details in `docs/memory/songs-and-audio/upload-in-app.md`.
- Rerendered حب من تحب Player 1 with `MAIN=on`. Slowly scored 63/63, no mistakes, in three two-minute baseline
  runs. Release regression: Player 1 63/63 three valid runs, Player 4 26/26 three runs, Simple 95/95 three runs
  at the documented 80-second window (1, 3, 0 extra mistakes). Replaced one failed run after Chromium reported an
  audio-device error. A longer Simple test sampled the auto-repeat take after the first had finished.
- Chromium: all three imports saved, survived reload and had no page errors. The 22-second import produced the
  same chart online and offline. The saved recording played offline. Missing-weight recovery, Tap to update,
  offline guided practice, and the practice loop and reconnect tests passed. Build, cache and version match.
- Unverified: physical iPhone/iPad, direct Photos video decoding, five-minute performance and listening by ear.
  Test inputs and reports are stored privately under the team's dated review folder.
- Next: test an actual Photos video on iPhone or iPad and use Real player to review any reported mismatched passage.
