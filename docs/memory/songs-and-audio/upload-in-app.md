---
authority: reference
status: live
---
# Make a song from a recording, in the app (My songs, built 2026-11-29.5)

Owner: "user uploads a file of oud playing, then it analyzes it and gets the plucks exactly good timing, and creates a
computer generated out of the plucks library and it saves it in users songs"; "it should also detect what maqam it is";
"doesn't matter if there is a loading screen or takes a couple of mins"; "it needs to be accurate though and consistent".

## How it works (all on the phone, nothing is uploaded)
- `#/upload` (Songs tab → "Make a song from a recording"): pick a video or audio file (first 5 minutes are used).
- `js/my-songs.js`: decodes with Web Audio at 44.1 kHz, resamples to 22.05 / 32 / 44.1 kHz, runs the analysis in a
  Worker (`js/upload-worker.js`) with a progress screen, saves the song in IndexedDB `oudcoach-mysongs` and the file in
  the media store (`<id>:upload`, js/media.js) so the Real player plays the original with the notes on top.
- `js/upload-analyze.js` = a port of `tools/lab/import_pilot.py` + `tools/transcribe/transcribe.py` +
  `tools/lab/import_to_song.py` + `tools/mirror2/name_v8.py` (song mode). Its pick detectors and pyin match librosa
  exactly (0 differences on test 1). Steps: picks (2 of 3 detectors) → maqam (8 families x 12 tonics, pyin at 44.1 kHz
  fmin 65 as on the Mac) → tuning → pitch vote (pyin + harmonic template + Three Witnesses' sieve + CREPE tiny, the
  last only where the first three disagree; weights `media/crepe-tiny.bin` from `tools/lab/export_crepe_tiny.py`,
  torchcrepe MIT, same numbers as torchcrepe to 3 decimals; PESTO is not ported) → Three Witnesses rule A on every note (sieve = pyin = key and a 5 dB rise): main
  note, else heard-only 'g'; notes under midi 41 heard-only. Lines split as import_to_song.py.
- Sound (build 2026-11-29.7): his own plucks, `js/plucks.js` (port of `tools/lab/oud/render_import.py`; bank
  `media/plucks/`, 75 graded Record my oud takes on strings 1-4, owner: yes, put them live; voice check: none). Used in
  Listen for every version without a My oud file; notes under the bank (low فا) use the computer oud. Loudness matched
  to the computer oud (RMS). `PLUCKS_ON` in `js/app.js`; the My oud button turns it off.
  Slowly with a pluck RENDER as the fake mic: 74/100 x3 (computer oud 100/100): his ringing rule keeps other strings
  sounding, and the test's mic does not wait, so one miss cascades. Codex's live My oud files do the same in this test.
  Slowly listens to his real oud, not to the render, so this does not change practice.
- Each made song gets a "Computer oud" version (+ the usual Simple version) and a Remove button on the song screen.

## Measured (2026-11-29, Chromium on the Mac; the three private test recordings of the import pilot)
| Recording | Note starts within 60 ms of the Mac | Maqam (Mac = browser) | Notes / main | Time |
|---|---|---|---|---|
| حب من تحب 22 s | 113/113 = 100% | Ajam on fa | 113 / 52 | 17-45 s |
| Video 1 64 s | 278/281 = 98.9% | Bayati on mi | 278 / 121 | 54 s |
| Video 2 61 s | 342/343 = 99.7% | Ajam on miB | 342 / 21 | 34 s |
Pitch names agree with the Mac's 4-voter result on 91% / 85% / 73% of notes (Node run). Where pyin and the template
agree the Mac agreed every time; Video 2 is hard for both. Main notes (witness-checked) agree with the Mac's flag on
about 90% of shared notes. Same file twice gave the same song (deterministic).
Slowly on a made song (Video 1, main-notes render, `MYSONG=`): 100/100 three times.
Tests: `tools/lab/upload_compare.mjs` (Node, against pilot.json), `tools/lab/upload_browser_test.cjs` (upload in
Chromium, screenshots, persistence), `tools/run_test.js` / `tools/render_versions.js` with `MYSONG=<song.json>`.

## Not tested / open
- Not tried on his iPhone or iPad: Safari decoding of .mov from Photos, memory on a 5-minute file, speed (expect 2-3x
  slower than the Mac), the screen sleeping during analysis (Wake Lock is on while it works).
- Maqam fits are close on all three (top costs within 0.002): it matches the Mac, but a new recording may tie with a
  neighbour. Ideas: show the runner-up and let him switch; teach the detector the maqam variations (TODO).

## CREPE in the browser (build 2026-11-29.8; owner: "the note names its not getting them correctly")
Note names the same as the Mac's: 95.6% / 89.6% / 80.4% (was 91 / 85 / 73) in Chromium; timing and maqam unchanged
(99-100%, 3 of 3). Time on the Mac: 20 / 45 / 122 s (phone slower). Slowly on a made song 106/106 x3.
"Upload 1" (the Mac-made song of Video 1) was removed at the owner's request: made songs replace it.

## Why the phone's result is not quite the Mac's
- Timing is the same (99-100% of picks within 60 ms). The difference is note NAMES: the Mac votes with four pitch
  readers (pyin, template, CREPE, PESTO); CREPE and PESTO are neural models that do not run in the browser, so the
  phone votes with three (pyin, template, sieve): 91% / 85% / 73% the same as the Mac. Video 2 (Ajam on مي♭) is hard.
- The Mac's witness check runs on a pitch-shifted (tuned) copy; the phone moves its measuring grid instead.
- CREPE now runs (above). Left: PESTO (the Mac's fifth voter: simulated +2 to +6 points more on Video 2), and the
  Mac itself is not the truth: its gate was 85-93% on these recordings.
