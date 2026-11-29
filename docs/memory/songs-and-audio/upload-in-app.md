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
  fmin 65 as on the Mac) → tuning → pitch vote (pyin + harmonic template + Three Witnesses' sieve; the Mac's CREPE and
  PESTO do not run in the browser) → Three Witnesses rule A on every note (sieve = pyin = key and a 5 dB rise): main
  note, else heard-only 'g'; notes under midi 41 heard-only. Lines split as import_to_song.py.
- Sound: the built-in computer oud (`js/audio.js`). His pluck bank is private and not on the site, so "My oud" sound
  is NOT used for these songs.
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
- In-browser "My oud" sound would need his plucks on the site (his choice; `docs/memory/songs-and-audio/oud-sound.md`).
