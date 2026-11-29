---
authority: reference
status: live
---
# Recent Session Log (newest first)

Format: `## YYYY-MM-DD [agent] short title`, then what changed, what was tested, and "Next:". Never edit
another agent's entry; add a correction line. Keep entries short; older entries live in `docs/memory/logs/archive/2026-11.md`.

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

## 2026-11-29 [claude] CREPE in the browser for better note names; Upload 1 removed (build 2026-11-29.8)
- Owner: "remove upload 1, the note names its not getting them correctly, if u can make it closer make it better".
- `js/upload-analyze.js` (CREPE tiny as fourth voter), `media/crepe-tiny.bin`, `tools/lab/export_crepe_tiny.py`;
  removed the Upload 1 song file and its two media files (library, app playback section, sw.js, check_docs).
- Tested (Chromium): note names = Mac 95.6/89.6/80.4% (was 91/85/73); starts 100/98.9/99.7%; maqam 3/3; 20/45/122 s;
  Slowly on a made song 106/106 x3; حب إيه Player 4 26/26, حب من تحب Simple 95/95; offline tests PASS.
  BUG found and fixed: build 29.7 loaded his plucks when a lesson opened, and decoding them made Slowly miss notes
  (Player 1 MAIN=on 18/63; 63/63 with plucks off). Now plucks load only on the song screen and the Listen step. The
  re-run of Player 1 x3 after the fix was still running at hand-over: Codex, re-run it first.
- Next: owner makes a song on his phone and listens; then maybe PESTO (see upload-in-app.md).

## 2026-11-29 [claude] His plucks live in Listen (build 2026-11-29.7)
- Owner (in this chat): "Yes, upload them" (his 75-pluck bank) and "implement my real oud plucks into the upload".
  `media/plucks/` committed as one WAV per string (3 MB repo limit; allow-listed, in sw.js), `PLUCKS_ON = true` in `js/app.js`, loudness matched (GAIN 2.0).
- Tested: plucks load and play in Chromium, no errors; offline tests PASS; Slowly with a made song rendered from the
  plucks as the fake mic 74/100 x3 (cascade from ringing; computer oud 100/100); not on his iPhone; not by ear.
- Next: owner listens to a made song on his phone; then CREPE in the browser for better note names (upload-in-app.md).

## 2026-11-29 [claude] Pluck player built but OFF; his bank not pushed yet (build 2026-11-29.6)
- Owner (via the coordinating session): "my plucks the library that codex built is fine to upload to the website live".
  bank copied to media/plucks locally but NOT pushed (needs his own yes in chat), `js/plucks.js` (port of render_import.py), Listen hook in `js/app.js` (playback section)
  behind `PLUCKS_ON = false`; `tools/render_versions.js` PLUCKS=on. Voice check on all 75 plucks: none.
- Tested: nothing of the pluck player (stopped early, owner low on usage). Live behaviour unchanged (flag off).
- Next (Codex): TODO.md section 2, "His plucks for made songs".

## 2026-11-29 [claude] My songs: upload a recording, the app makes the song on the phone (build 2026-11-29.5)
- Owner: "user uploads a file of oud playing, then it analyzes it and gets the plucks exactly good timing ... saves it in
  users songs"; "it should also detect what maqam it is"; "it needs to be accurate though and consistent".
- New: Songs tab → "Make a song from a recording" (`#/upload`, `js/my-songs.js`, `js/upload-worker.js`,
  `js/upload-analyze.js`); progress screen; saved on the device (IndexedDB) with the original for the Real player;
  Remove on the song screen. `js/library.js` got `addSong`/`removeSong` (the Simple version is added as for other songs);
  `js/app.js` sections: selection (loads My songs at boot), navigation (route `upload`), Songs list, song screen.
  Sound for made songs: the computer oud (his pluck bank is private).
- Tested (Chromium on the Mac, private test recordings): note starts vs `tools/lab/import_pilot.py` within 60 ms 100% /
  98.9% / 99.7%, maqam same 3/3, 17-54 s each, saved after reload, no page errors; Slowly on a made song 100/100 x3
  (`MYSONG=`); regression set once each (not 3x): حب إيه Player 4 26/26, حب من تحب Simple 95/95, Player 1 MAIN=on 63/63;
  `guided_offline_test.cjs` and `offline_update_test.cjs` PASS; phone-size screenshots looked at. Pitch names agree with
  the Mac's 4-voter result 91% / 85% / 73%. Numbers: `docs/memory/songs-and-audio/upload-in-app.md`.
- NOT tested: his iPhone/iPad (Safari .mov decode, speed, memory), the regression set 3x.
- Next: owner tries an upload on his iPhone from Photos; if a .mov fails, add a fallback (play the video into Web Audio).
