---
authority: rule
status: live
---
# Three Witnesses: how extra fast and soft notes are found and named (all agents)

Name: **Three Witnesses** (Mirror 2's note namer). Built 2026-11-28 (Claude, Codex review); record of every test in
`docs/memory/songs-and-audio/mirror2.md`. Owner on the result (أحب الليل Solo + 3 notes, his oud sound): "much more
perfect than before ... this system is so perfect". It adds notes to a version; it never moves or renames one.

## What it is
A version is first made by the Mirror standard (`docs/memory/songs-and-audio/song-standard.md`): those written notes
are the fixed skeleton. Three Witnesses then looks only BETWEEN them for the fast and soft notes the skeleton misses,
and adds a note only when three independent measurements agree. Unsure = left out (a missing note is a small fault,
a wrong note ruins the tune). Owner's rule: **few but right**, and automatic: he never picks notes by ear.

## The three witnesses (all in `tools/mirror2/name_v8.py`)
1. **Sieve:** each new partial's exact frequency (two FFTs 0.5 ms apart, energy mostly new), harmonic sieve in cents
   with an octave check, in the player's own tuning (measured from the written notes).
2. **pyin:** Mirror's own pitch reader, 30 ms after the pick to the next pick (max 120 ms), nearest song key.
3. **Rise:** the gate's own CQT measure: the named key's pitch rises 5 dB or more from before the pick to after it.
   A drone, the note before or its octave was already ringing, so it does not rise and is never named.
Named only if 1 = 2 and 3 holds (rule A). Measured: 166 of 167 named notes right on three songs, 107 of 107 on his
plucks, 87 of 88 on his takes (it names about half the notes; that is by design).

## Steps (in order; each must pass)
1. The version passes the gate as it is (`--strict`). Tuned audio in the scratchpad, never in git.
2. Find and verify extra picks: `python tools/mirror2/real_v5.py <plucks folder> <tuned audio> <start> <dur> <song.js:version> <extras.json>`
   (plucks folder = his unzipped pluck set; only its limits are used).
3. Name them: `python tools/mirror2/name_v8.py extras <tuned audio> <start> <dur> <song.js:version> <extras.json>`.
   Keep only `name` (rule A). Drop: within 45 ms of a written note (double find); "same note again" (a tremolo stroke
   or re-pick, not a note); a name equal to the note before it inside a tremolo (a stroke).
4. Write the kept ones to a candidate (`tools/candidates/<song>-<version>-v8-extras.json`), flag 'g' (heard in
   playback, never asked in Slowly). Gate the version WITH them: `--strict` PASS at 5.0, no new "not there".
5. Pitch check: `tools/lab/match.py` must show no new "different note" except the recording's known quarter-tone
   readings (list each one).
6. A/B for the owner: per added note 4 s real / app now / app with it, the two renders identical except the added note
   (`tools/lab/spot_render.cjs` restarts its random room per render). Check each added sound's pitch class.
7. Only after he says it sounds better: write them into `js/songs/<song>.js`, bump BUILD + version.json, Slowly 72/72
   style test 3x on the main-notes render (MAIN on and off), the regression set 3x, push, log.

## Never
Hand-pick or guess a note; add an unsure one; move, rename or delete a written note; tune the 5 dB bar or the rule on
the song it is scored on; write tremolo stroke by stroke (owner: "so bad"); count a test as unseen after looking at it.

## Known limits (honest)
- Tremolo is not handled: one recorded tremolo per tremolo note is the plan. Record my oud has prompts for two sample pitches. The owner confirmed on 2026-11-29 that he has yet to record those samples.
- If the decorations are PLAYED during Slowly, the fast-note pass-over can jump ahead (TODO.md); they are not asked.
- Not yet proven on a player it has never seen; each new upload is checked by the gate and his ear.
- A drone (an open string kept sounding) makes pyin disagree: fewer notes named, not wrong ones.
