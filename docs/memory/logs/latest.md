---
authority: reference
status: live
---
# Recent Session Log (newest first)

Format: `## YYYY-MM-DD [agent] short title`, then what changed, what was tested, and "Next:". Never edit
another agent's entry; add a correction line. Keep entries short; older entries live in `docs/memory/logs/archive/2026-11.md`.

## 2026-11-29 [codex] Resumed clean-upload pitch and fast-pick work (2026-11-29.13)
- Supported pitches can fall outside the estimated maqam. Exact harmonic and attack evidence corrects the label.
  A neural-backed octave correction remains listen-only. The fast-pick pass can split a 35–50 ms pair when each
  attack has its own pitch evidence. The existing source times stay fixed.
- Known 28-pick phrase matched 22 → 25 at 40 ms for both WAV and MP3, with practice matches 17 → 19. The clean
  حب إيه excerpt matched 32 → 33 of 33 within 60 ms, recovering لا then سي♭. Earlier solo, echo, repeat, and
  held-out charts, plus the reported instrumental opening and a mixed passage, were identical to .12.
- Chromium phone and iPad-size results matched online and offline. Tap to update and guided offline tests passed.
  Slowly finished three runs each at 26/26 and 63/63. The archived 95/95 chart completed with 2, 2 and 3 mistakes.
  Physical iPhone testing and unsupported pitches in the reported opening remain open.
- Next: use more reference solo recordings to check the remaining pitch errors before noise detection.

## 2026-11-29 [codex] Saved the personal build and later launch direction
- Kept upload accuracy first and recorded the next controls and onboarding work. Saved the audit backlog, marketing,
  tester access, and questions for the audit author in the team's private planning folder. Documentation only.
- Next: continue the clean recording pitch and repeat checks.

## 2026-11-29 [codex] Clean upload pitch checks first (2026-11-29.12)
- The owner put pitch accuracy before any noise or singing treatment. Recorded the future upload-only bypass and
  clean-control criteria. The new recheck preserves attacks and close repeats, and withholds a label if the pitch
  checks conflict and the waveform cannot support it. The saved draft keeps the unlabelled time.
- The instrumental opening in Chromium went from 45/56 supported to 46/55, with 11 → 9 unsupported labels.
  At 6.014 s the corrected دو remains listen-only. At 2.131 s the pick is unnamed. Mac measured 46/56 → 47/54.
  Eight short controls kept identical charts. One unsupported label in a separate curated solo was withheld.
- Phone- and tablet-size Chromium produced identical charts online and offline. Guided offline and Tap to update
  passed. Slowly 3× each completed 26/26, 63/63 and 95/95. One archived Simple run had one mistake.
  The original iPhone import and the remaining weak labels still need checks.
- GitHub Pages served the tested build. Re-importing the opening on the live site produced the same chart online
  and offline, including the corrected pitch and the saved unnamed attack.
- Next: widen verified clean solo coverage for pitch decisions. Treat noise and singing as a later upload phase.

## 2026-11-29 [codex] Tested the full oud and vocals recording
- Build .11 decoded the original 192 s MP4 in Chromium. For the 1:14–1:26 WAV excerpt, browser and Mac
  assigned the same 55 pitches, with at most 6 ms difference in pick times. The physical iPhone was untested.
- The full Mac draft counted 857 picks and 269 practice picks. Strict Mirror on the mix backed 749 pitches at
  their times, flagged 97 unsupported pitches and 11 timing errors, and found 7 clear and 14 possible soft
  missing picks. A vocal pitch explained a practice label at 1:15.039 in the separate stem check.
- Comparing the raw mix and instrument-focused analysis at 1:14–1:26 paired 52 attacks within 60 ms
  (1 ms median), with just 20 matching pitches after tuning calibration. Full draft checks against the original
  scored 47/55 raw and 43/57 after separation. The private A/B and full review were generated. No deploy.
- Next: use this mixed passage to test vocal rejection in pitch verification, with an oud-only control.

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
