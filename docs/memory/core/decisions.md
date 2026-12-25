---
authority: decision
status: live
---
# Decisions and closed questions

One line each: what was decided or rejected, the date, why, and where the evidence is. Newest first.

- 2026-11-28: **Release the approved My oud listening tracks now.** The owner confirmed the iPad practice fixes and approved the current pluck-based tracks while recorded tremolo and a general sample engine remain future work. Use the three authorized renders for listening. Keep practice scoring and Three Witnesses song data unchanged. Keep a future friend's audio private until permission is confirmed.

- 2026-11-28: **Quieter-take listening choices.** Keep the first isolated open دو. Both isolated سي upstrokes sound the same to the owner. The owner leans toward B for حب إيه, and likes both حب من تحب excerpts. Natural ringing remains the approved direction. These are listening preferences for the clips, separate from release checks.
Don't reopen a line without new evidence; if you do, add a new dated line below it instead of editing it.

## 2026-12-24 · An upload's rhythm is named by its gaps and its soft stroke, or only described (RHYTHM_2)

A count of strokes a round (`readRhythm`, live since 923) was sure and wrong on 2 of the 7 recordings whose rhythm a person has named, right on 2, and it
named a finger exercise. Chosen: `readRhythm2` in `js/rhythm.js`. عربي only when the round is long, long, short, short (measured 29, 29, 21, 21 % in a
teacher's lessons) AND the stroke between the two short gaps is surely softer than two
of the others and as soft as the third; else plain words: 3 strokes a beat, 4 strokes a round, even strokes.
**Rejected:** a name for three strokes a beat (شعبي and نقازي are played with the same strokes at the same speed: 6 recordings); "the five-stroke risha" as a
name (عربي with a tremolo in it has the same six strokes); عربي in four even strokes (nothing in the gaps tells it from رومبا); مقسوم until two more real
recordings of it exist that a person has named (`MAQSUM2`, off). Songs saved before it say no rhythm any more, because their name came from the count.
The words are "Rhythm: عربي", not "إيقاع عربي": after "Bayati on ري · " two Arabic pieces are drawn as one right-to-left run and swap places (an unseen
left-to-right mark did not help, measured in the browser).

## 2026-12-24 · String and finger under every note (Claude, switch SF_ALL)

The owner: "it should say string 1, finger 1 ... really simply. S1, F1 ... make it as an option that's there, but if people want to remove it,
they can from the settings." It had been under every chip since 2026-11-23; the lesson look of 2026-12-12 hid it ("names only"), which was a
builder's choice, not his. Now S2·F1 stands under every note on every screen, 17 px in a row (15 where the row is full), 34 px for the note in
play. An open string reads "S2·open". Rejected: "S2·F0" (asks for a finger that does not exist) and "S2" alone (looks cut off).
In the moving lane a narrow chip puts S over F. Off in Settings = the screens of build 939.

## 2026-12-24 · The app listens in the tuning that is set (DOZAN, `js/ref-tuning.js`)

The owner: "whatever tuning you set it to, the app listens to that tuning." Measured with made plucks through the real page
(`tools/lab/ui-tests/dozan-places.cjs`, `dozan-ask.cjs`): the lessons and trainers already followed; Record my oud, the low strings
of Slowly's tuning check, the oud beside a recording, and a second open window did not. Settings now has every hertz from 380 to 460.
A lesson shows "A = 390" under its title and asks "Your oud sounds at A = 391. Listen in this tuning?" only when several open strings
agree within 20 cents. **Rejected: changing the tuning by itself, letting fingered notes or a single string name a tuning (no frets,
and one string is only out of tune), and a wider judging bar.** Below the set tuning one open string heard low offers the tuner: at the same pitch three times, five
when another open string was in tune in that take, never when that string itself was right in it (a finger on the next string gives the
same pitches). What was heard before he opened the tuner is forgotten, and a string's newest right pick replaces its older ones, so a
freshly tuned oud is not told its old tuning. When the recording is in another tuning, one line says that the app's oud plays instead.

## 2026-12-19 · The refined فا: one pluck bank, replaced in place (Claude, release 917)

The owner's order (standing order 57): the refined sound of فا on string 3, finger 2 (the "mix" he chose on 2026-12-16) goes
into the app. Chosen: `media/plucks/plucks-s1..s4.m4a` are replaced in place by the mix bank, encoded as the live bank is
(16-bit, then AAC 96 kb/s, 24 kHz, the same ffmpeg; same lengths, lag 0); `media/plucks/plucks.json` is unchanged (the mix's
json has the same 66 entries, offsets and frames, only spaced out); the tone changes sit behind `MIX_TONE` in `js/plucks.js`.
**Rejected: a second bank folder** (a folder such as media/plucks/mix beside the old one): every install would download and cache the
bank's size twice (about 1.6 MB more) for a sound nobody plays any more; going back is the restore tag. The Ear keeps its
own bank (`media/plucks/ear/`, byte for byte) and never uses this tone stage, so uploads read the same. Measured: the فا's
192 Hz tone 10-12 dB lower (its share of the sound), the فا 2 dB louder to the ear (A-weighted); every other note 0.5-1 dB
quieter and 2-3 dB softer above 2 kHz; each take's hiss 15 dB lower.

## 2026-12-24 · The tuner: one pluck, one string, and a memory of the whole oud (Claude, `TUNE_NEW`, all off)
- Decided: the shelved one-pluck reader of 22 December is joined into today's tuner behind `TUNE_NEW` in `js/tuner.js`. The string is what is new in the sound after
  the pick, not what still rings. Everything of builds 929 to 936 stays (no "Tighten" to a string that is too high, the microphone comes back).
- Added: `OudMemory` keeps a few likely stories of which string stands where. On an oud that lies low as a whole one pitch fits two strings; near a string's note
  nothing changes. When two strings would need opposite directions it asks "Which string is it?" instead of telling one.
- Added: a thick string that starts on its second or third partial gets its own name once the lower period holds for 5 looks in the first 0.3 s. Rejected: the same
  rule until 0.5 s (an octave string humming along took the name from the plucked one).
- Rejected: weighing the first pitches of a session as if every shift were equally likely (it asked and named wrong at -400 cents); a global bonus for the last
  string (it kept a wrong name alive).
- Not taken over: the new flow and picture of the shelved tuner (no style sheet, the design is on hold). They stay on branch claude/build-tuner-1222.
- Known limit: the first pluck of an oud a whole step low cannot be known (string 5 then sounds as string 6). His tap or the next strings settle it.

## 2026-12-17 · Keep end cues reversible and local maqam labels tentative

Studio 906 can leave a complete, recognised video end sound out of a practice lesson while retaining the raw reader and recording. The setting and a second read allow a comparison. Do not remove notes by loudness alone or use a maqam guess to tune pitches. Offer the earlier region as a listening hypothesis only when the same recording supports distinct intervals and repeated returns. Use one fresh browser context per reference when testing saved notes and document any earlier disagreement. See the [private study](../teaching-and-ui/studio-preview.md).

## 2026-12-17 · Studio 904 is an opt-in comparison, not a release

Keep the published appearance, ordinary microphone behavior and playback default. Compare the three local material studies on the same lesson. Put extra practice tools inside the existing navigation and leave visual selection to the owner. Keep detected timing, the practice subset and the note's musical role separately inspectable. Only measured candidates can change the pitches in an experimental arrangement. A voice-like input gets an explanation and a deliberate retry. Never infer price from a pluck.

The native plugin's normal payload disables the smaller web pitch model. Combining both is a separate experiment. The small reader alone sometimes wins on clean audio, but switching based only on whether separation ran cost one exact match and one extra on the second test melody. Leave the solo switch and the late octave check off. The optional octave check uses three or more later agreeing model frames, a step into the next note, a 5 dB measured upper attack, a weak lower fundamental and no competing protected low note or played roll. This is separate from the rejected global odd/even rule. Test the physical device before a default change.

The later C playback comparison improved the aggregate onset checks on four independent passages, but one passage still failed in both versions. Keep it available for listening, never for deciding uploads. The impact guard protects common pluck types but misses weak repeats and singing. Keep it optional and test quiet notes separately. Details and test commands are in [the Studio guide](../teaching-and-ui/studio-preview.md).

## 2026-12-17 · Retain the original recording in WebKit (private)

A temporary Mac WebKit session rejected a one-byte Blob in IndexedDB while it accepted ArrayBuffer data. The file picker path could save notes without audio. Still prefer a native Blob. On an explicit representation error, stage binary pieces of at most one MiB. Publish the new manifest transactionally. Keep the same representation when replacing a segmented recording because mixing a pending deletion with a rejected Blob stalled a WebKit transaction. Never retry a full-store error as a format error. Discard only temporary pieces and the old version after a successful replacement. If storage really fails, tell the player the notes were saved without the recording.

This is a desktop WebKit finding, not a confirmed physical phone cause. Reproduce using tools/lab/ui-tests/media-parts.cjs with either chromium or webkit.

## 2026-12-17 · Recording clock and alternating courses (private candidate)

Treat absolute measured time as authoritative. A recording trim must move the displayed time and the embedded ADD payload together. Retain real early events, discard unverified lead-in proposals and never submit negative starts to the player. Correcting the clock can change saved events. Keep this independent of the restart-only candidate.

Use positive spectral changes for dense two-course rolls only after the reader has established two candidate pitch classes. Require both courses to gain energy in their own partials on alternating strokes. Never generate missing beats. The playback comparison must approve a measured span before showing or playing it. Retain both pitches and all chosen times when moving the song.

Keep the established exam score comparable, and report exact chart pitch separately. The usual 30 cent tolerance can conceal a half-flat error. Include the gate, score code, pitch weights and recorded banks in the relevant test cache keys so stale results cannot masquerade as fresh checks.

## 2026-12-17 · Release the offline comparison graph after each render

The 61-second browser study found the high point in the note-checking stage. Keep the original bin order, pitch grid, timing and weights. Consume each spectrum immediately, traverse only the nonzero mel bins and build a bass chain only when a rendered note needs it. Release the convolver and source buffers after rendering. A version with only the faster score retained more browser memory. It is excluded. Never detach the live instrument.

In one complete matched Mac Chromium pair the highest observed renderer RSS was 870 then 369 MiB. The saved notes, levels, start, tuning, maqam and tremolos matched. No claims for device speed or the cause of any past exit.

## 2026-12-17 · Upload melody roles (private branch)

Keep the original saved performance as the source of truth. Build Simple from measured notes of this upload. Protect the opening, supported returns, audible pitch turns, accents, rests, steps near the home pitch, quarter tones and rhythmically useful re-picks. Do not fill a gap with an inferred note. A rejected tremolo or a roll on another pitch cannot consume the melody. Leave built-in arrangements unchanged. These are practice decisions, not a claim of human recognition. Compare with independent Simple references and the actual sound before considering a release.

## 2026-12-17 · Recover interrupted imports (private branch)

Keep the restart change independent of new note recognition. On each stage write a small anonymous receipt tied to the upload log time. On a restart, return to Make a song with a retry instruction. If the exact save already committed, show the result. Cancel, normal error and success clear the receipt. Browser tabs use session storage. The single native view also uses local storage. The receipt expires after one day. Disabled storage does not block import.

Do not stage a second full recording before analysis. A file picker cannot reopen a file without a user gesture. Incomplete native PCM must fall back to the original sound. A cancelled job must not launch another native operation or a new comparison render. Cache only recorded buffers in the finite sample bank and one comparison impulse response, never a graph.

These are local candidates. Eleven flow tests passed in each of desktop WebKit and Chromium, with the iOS interface simulated. The three reference readings matched. One open chart differed from the previous cache in two practice flags. Running the unchanged source and candidate in fresh, matching conditions reproduced the same flags in both. Keep phone and full-memory acceptance open.

## 2026-12-16 The log: a long summary on top, the last seven days below, the old log kept whole (Claude)
- Decided (owner: "reading the last week of logs is better, and a summary on top ... a long summary"; "just dont delete the
  old one, its needed for deep reference"): `docs/memory/logs/latest.md` starts with a summary that needs no explaining.
  The complete old log stays unchanged in `docs/memory/logs/archive/full-log-to-2026-12-15.md`.
- Rejected: shortening or deleting entries; a size limit of 10 KB, which nobody followed (the file had reached 523 KB).

## 2026-12-15 Code words: one word orders a whole process (Claude)
- **2026-12-25, the words are in layers** (`docs/memory/core/word-map.md`). Rejected: one flat list (the choice gets worse with each word), locking the thinking tricks behind their name (the owner never says
  names; the agent takes them when stuck), hiding "Running: nothing special", switching HOLD POINT off at night, more doors than about 40.
- Decided (owner: engineering work has keywords "that everyone understands and can mean very complex stuff. Even a certain
  process"): 18 words in `docs/memory/core/code-words.md`, each with steps and a proof line. The guard hook adds the steps
  when the owner uses a word in a Claude session; it only adds text and never blocks.
- Why proof lines and the hook: studies show that agents often skip rules that are only written in a file.
- Later the same day (owner: "It's hard to remember these. But if I tell you, you should translate it"): he never has to say
  a code word. Each word has a "Hears" line with his usual phrases, and the hook names the likely word to the agent.
- Rejected: a long list of industry terms (more rules, less followed); reacting to every lower-case "fat" or "stop work".

## 2026-12-15 Every lead turns the owner's words into a proper brief (Claude)
- Decided (owner: "every agent on top to work on translating my prompts"): `docs/memory/core/prompt-standard.md`. Evidence
  in `docs/memory/core/prompt-research.md`.
- Rejected: installing a prompt-rewriting plugin (adds steps and reading for him, and does not know his words); showing him
  each rewritten prompt for approval; asking until nothing is unclear (measured: asking on clear tasks gains nothing).

## 2026-12-13 Lessons: an ornament is shown, played and judged ON its main note (Claude, ornaments-ui builder)
- Decided: a main note with an ornament (note.orn) shows a sign in its chip and a pill with the other note's name on the
  big card; Listen plays the ornament's notes with it (js/plucks.js ornamentNotes, live playback only, same-stroke notes
  through the existing soft entry); Slowly and In time judge the main note only (the ornament's pitches are no mistake and
  never move on). Built-in songs have no ornament: analyzeTake old vs new on 1468 built-in takes byte for byte equal.
- Rejected: writing the ornament's notes back as their own notes for practice (each would become a chip Slowly asks for and
  a note In time scores: the teachers' "steals its time from the big note" is one note; and the reader's decision above
  keeps them off the note list); a badge on the chip's top corner (measured: it covered the note's name on 52 px chips at
  every size); adding ornaments to renderPlucks (The Ear would render them and the upload's accuracy would move).

## 2026-12-13 Motion: a press is a tint, a tab is instant, a push comes over the old screen (Claude, motion builder 2)
- Decided: the motion standard in `docs/memory/teaching-and-ui/quality.md` ("Motion standard"). The owner (2026-12-13): "every
  button you press, there is a bad animation that isn't working ... They should be subtle". Evidence
  (`tools/lab/ui-tests/motion-dip.cjs`, Chromium screencast, 390x844): every tab tap cross-faded the whole screen, 3-4
  frames of double image (16-33 ms of strong ghosting) and up to 4.6% darker mid-way; push / Back 66-100 ms of double image.
  After: tabs 0 frames of double image and 0% dip; push / Back 33-50 ms. iPhone never showed most press states (no touch
  listener), so a tap gave only that screen flash.
- Rejected: the full-screen cross-fade on every tab and push (both screens half see-through at once: ghost text over a
  dark dip); scale on menus, rows, tabs and chips (scale .97 on a full-width row moves its edges 5 px: it reads as a
  wobble, not a press); a translateY press on the brass button; the 8-dot bloom after a clean take and the 1.35x / 1.6x
  pulses (decoration, not information); a full-width iOS slide for push (too much movement for "subtle").

## 2026-12-12 Upload: an ornament rides on its main note; 'g' means unsure only (Claude, ornaments builder)
- Decided: the reading stores a grace / mordent / trill as the main note's fifth field {kind, midi, len, way} and writes
  none of its notes; 'g' stays "unsure". Evidence: the made ornament exam (Support/State/research/ornament-videos-2026-12-12)
  showed 'g' found 0-13% of ornaments; with the five rules (upload-in-app.md) ornaments written as main fell to 2-32% per
  kind and the main notes rose 95.3 -> 96.6 with the dev exam note for note the same.
- Rejected: a separate list of ornaments by time (not built: it would need matching again after The Ear's renames and
  splices, while a field on the note moves with it); a grace rule on any short note before a
  long one (Player 1's quick figures are notes in his chart: dev made 96.7 -> 96.3, real 92.1 -> 91.1, takes 76.4 -> 74.5).

## 2026-12-11 The tuner judges the settled note, not one frame (Claude)
- Decided: "in tune" is taken on the median of the readings from 0.25 s after the pick (green within 3 cents, amber to
  10), with a small hysteresis, and a string's tick can be lost again. Evidence: exact synthetic plucks read to 0.05
  cents (the engine is precise); his real plucks move 2-5 cents after the attack (the string), so a 3-cent zone on the
  raw 80 ms reading flickered (11 flips on one pluck), and the old 10-cent zone on one frame gave ticks to strings
  10 cents apart (audible beating in a course).
- Rejected: a 3-cent zone on the raw reading (flickers); keeping 10 cents (not better than a piano tuner).

## 2026-12-12 Upload: the owner's list of seven, measured one by one (Claude, builder)
- Decided: OCT_CONTOUR (an isolated octave / fifth flip takes the contour's octave only when its own sieve or pyin names
  it and it is no twin) and UP_PITCH (the result says the tuning; Standard / Video's pitch switch). Neutral, kept:
  SOFT_GAP form 3, HIGH_KEYS gate + keyOf, P2_PITCHED, LOOP_TAIL.
- Rejected: tremolo only at IOI <= 95 ms (tremolo exam 21 -> 18 / 25 -> 19: real tremolos at 5-9 a second); partials 2-5
  weighing twice in the naming template (as saved made 96.9 -> 96.8, real 96.6 -> 96.1); RING_BLEED kept on a treble click
  (kept 2 notes the truth lacks); soft picks put among the picks (takes 76.4 -> 74.5). Evidence:
  Support/State/review/upload-accuracy-2026-12-12.md and the ideas ledger.

## 2026-12-11 Upload: drop a low twin only when neither reader names it (Claude)
- Decided: TWIN_DROP keeps a 0 ms low twin whenever both its readers (sieve and pyin) name it. Rejected: form 1 (bass
  balance only), which dropped 16 of 19 real bass picks on the exam's made dev half; and a rise >= 5 dB test, which would
  drop a real low sol under sol in the أحب الليل solo (rise 4.2-4.8 dB, both readers naming it).
- The outside review's fix 1 (gate repeats by rise >= 3 dB) stays rejected (C9, 2026-11-23): on its own clip 37 of 89
  right notes rise under 2.5 dB.

## Product
- 2026-11-30: **The analyzer's key list (PREF) holds every app key the scale can name** (build 2026-11-30.10: siQ 58.3
  and miHQ 63.3 added; before, 39 picks on made dev were found, named سي half-flat and dropped). A pick is never given a
  neighbour's name to save it; a scale pitch with no app key at all is still dropped: 36.5, 37, 37.5, 38.5, 39.5, 40.5,
  42, 42.5, 43.5, 44.5, 45.5, 46.5, 47.5, 48.5, 52.5, 54.5, 55.5, 57.5, 59.5, 60.5, 64.5, 65.5, 66, 66.5, 67, 67.5,
  68.5 (midi, 36-69). Exam dev: made RIGHT 92.4 -> 94.0%, missed 1.9 -> 0.3%, real 81.8 -> 83.3%.
- 2026-11-30: **The upload analyzer's tuning fit leaves the Sikah family out** (build 2026-11-30.7): its key sets are
  exactly Rast's moved by a quarter tone (checked for all families and tonics: no other pair), so it could only win
  where Rast needs the larger offset and every name came out a quarter tone off. Such a tune is called Rast until song
  sense decides by where it rests. Exam dev: made RIGHT 86.4 -> 87.5%, tuning 38/38, nothing else changed.
- 2026-11-30: **No more rules on the readers' vote; the old sound is taken out in front of every reader instead.**
  Rejected on exact truth the same day: the comb floating to the hand (no effect) and "rule R" (the sieve overrules a
  winner that is the note before: fixes 5 notes, breaks 13, dev half down in every part). Measured: the wrong name is
  the note still ringing in 7 of 9; the reader of new partials alone is right 42/49, pyin 21/46. Next: one "new sound"
  spectrum per pick. The real exam is "twins" (each real video's own written notes re-played with the chosen sound
  over its own noise and room); the planted exam failed its honesty checks and is not a measure.
- 2026-11-30: **A course is two strings in playback ("pairs").** Owner's own observation, then his ear on three
  renders of a made tremolo: "the pairs are perfect". Strings 1 to 5 are pairs, string 6 is single. The same note
  struck again takes the other stroke (down, up, down, up); a stroke stops only the string it hits and the other
  string of the pair rings on; another note on the course fades both (140 ms); string 6 always stops. How many
  strokes and how fast always comes from the recording ("depending on the song"). Rejected: every stroke dipping the
  one before (the rule until now). Reference: Support/State/review/2026-11-30-pairs/render_pair2.py (private).
- 2026-11-30 (later, replaces the room of the line below): **the sound is "ring 2": notes ring under each other and the
  oud's open strings answer every note; no room, no levelling.** Owner on ring-1 / ring-2 / ring-3 of uploads 3 and
  5: "ring 2 sound much smoother than first ... in ring 3 there is static noise behind it, slight but annoying, even 2
  its more subtle, two sounds best"; and for later: "build something that makes the oud sound natural and rendering
  will be smooth as if someone is playing". Measured first on real players: their sound stays up between picks (0 to
  -4 dB against -6 in our render); the open strings close most of that; the levelling raised the hiss.
  Built (build 2026-11-30.11, `tools/lab/oud/ring.py`): the combs as one ConvolverNode whose impulse response is
  computed at 24 kHz from the comb equation, not DelayNode loops (Chromium adds 128 samples to every feedback loop:
  wrong pitch and a 2.2 s fall); one fixed level for every song (the combs resonate, 20.1 x the dry RMS; 14.0 dB under
  on the median of 46 note sets), not each song's own RMS as in the sample, which the browser cannot know before playing.
- 2026-11-30: **His plucks play with "ring-room": notes ring under each other and there is a small room.** Owner, on
  three renders of the same notes: "ring room sounds the closest to the video, i think the oud has this kind of echo
  to it ... i want you from now on to apply this ring to the website and the upload, and the samples you make".
  Ring: another note on the same string fades the old one over 140 ms (was 30). Room: noise falling 60 dB in 0.7 s,
  12 ms silent start, 180-4500 Hz, 13 dB under the dry sound. The three pre-rendered My oud files of the site's songs
  are not changed without a before and after for his ear.
- 2026-11-30: **"Sure" is not raised by loosening its test.** The gate proposed replacing the 5 dB rise (it holds back a
  quarter of the notes, which are right as often as sure ones on made sound). Owner: "no i dont think the easy part,
  the names have to get better, the easy part was the old system and it wasnt good". Rejected; the work goes into
  names. Counted the same day: on 21 real recordings the witness sieve names another note than the written one in 39%
  of notes, against 4.7% on made recordings (where the written name is then right only a third of the time).
- 2026-11-30: **Plucks of strings 5 and 6 are kept apart by the tuning they were recorded in.** Owner: "recordings of
  5 and 6 in the library should be seperated for diffrent tunes" (and earlier the same day: strings 5 and 6 "may be
  different depending on the tune the person was using"). A low string tuned to another note is another sound, so the
  bank tags every pluck of strings 5 and 6 with its tuning (the Record my oud manifest carries it), never mixes two
  tunings in one set, and playback takes the set of the song's tuning. Record my oud accepts the oud as it is tuned
  (build 2026-11-30.9); no retuning is asked of him. Not built yet in the bank: no pluck of strings 5 or 6 is in it.
- 2026-11-30: **His plucks play each note as loud as the player played it ("accents"), with the whole file kept as
  loud as the even version.** Owner on video1 / video2 "even" against "accents" (notes alone, same notes): "accents
  sounds more natural". This replaces his earlier no to the loudness version ("more muted"): that one was simply
  quieter overall; matched in loudness he prefers it. To build: the analyzer keeps each note's level, `js/plucks.js`
  uses it within 6 dB. Evidence: `docs/memory/logs/latest.md` (2026-11-30).
- 2026-11-30: **An unsure note is not kept or removed by a guess: each one has to be known.** Owner, after listening to
  notes-alone clips: "some notes are real from unsure some arent, you need to know, and make sure, not guess". This
  refines his earlier "unsure notes are actually notes that are there": no blanket rule either way. Until a measured
  test separates them, unsure notes stay as they are (listen-only). He also confirmed "heard is better" (the low open
  strings stay) and that the songs on the site are judged later, not changed now.
- 2026-11-30: **A low open string the player picks under the tune stays in an uploaded song.** Owner, on three
  notes-alone samples of حب من تحب Player 1 (the chart's notes against what the analyzer hears, with open strings 4, 5
  and 6 under the tune): "both sound right ... heard kind of sounds better". Measured first: at all 14 such notes the low
  string's own partials are new and strong, so it is really picked. Rejected: lifting those notes to the tune's octave
  (the round 5 "account" would have changed 23 of 166 right notes and fixed none). The exam's real part is to accept
  either name at those 14 notes. Evidence: `docs/memory/logs/latest.md` (2026-11-30, octave print).
- 2026-11-30: **The upload analyzer writes a recording in the usual key of its maqam, as if the oud were tuned DOWN**
  (build 2026-11-30.6, `js/upload-analyze.js` readTuning): the whole half steps of a tuning cannot be heard, so they
  are chosen: exact ties only; a reading already on a usual tonic is kept; else the smallest k = +1..+3 (oud tuned down,
  +2 / +3 only with 30 picks) that reaches a usual tonic; never up. Exam dev: made RIGHT 75.8 -> 86.4%, tuning 37/38,
  takes 49.1 -> 61.8%, real unchanged 81.8%. REJECTED, measured on the dev data: the open strings' ringing (true key on
  top 19/37 made, 21/28 real at best, wrong at every margin: open strings are often not played, or cut as fast as
  fingered notes); a 5% tie group (made tuning 34/40: different key sets, the family changes between tunings of one
  recording); an in-scale share threshold (real playing 0.75-0.91, the chromatic drill 0.75: no threshold separates
  them). Evidence: `docs/memory/logs/latest.md` (2026-11-30 entries).
- 2026-11-30: **Upload analyzer changes are judged by the exam (`tools/lab/exam/README.md`: exact note names, added and missed notes, a sealed half) and then by the owner's ear on notes-alone samples, never by the gate or by agreement with the Mac.** Rejected: builds 29.9-30.1 (PESTO voter, pitch re-checks, recovered picks, unnamed picks, C# reading of a half-step-low oud): equal to 29.8 on the approved charts (80.7% vs 80.4%), and the owner heard them as worse on every clip. 2026-11-30.2 is 29.8 plus the octave rule and the half-step tuning rule (85.1%). One owner of `js/upload-analyze.js`: Claude (Fable).
- 2026-11-29: **Keep Oud Coach in personal development.** Recording-to-song accuracy comes first, followed by
  clearer controls and a guided first win. Keep the owner's tools. The private planning notes hold the audit fixes,
  quarter-tone and sharing ideas, Arabic, identity, beta, and pricing for a later launch decision.
- 2026-11-29: **Fix pitches in clean uploads before adding cleanup.** The owner wants a future upload-only check
  that measures the background in quiet gaps and looks separately for singing. Low noise must preserve the input
  and chart exactly. High-noise treatment must protect note attacks and show a gain on noisy fixtures. Live listening
  is deferred to a separate change.
- 2026-11-29: **Use the same repeat detection in the private catalog draft and website importer.** A quiet
  complex-domain peak can recover a repeat only in a nearby same-pitch run with fresh attack energy and verified
  pitch. Catalog drafts still get a separate strict Mirror check and the owner's listening review.
- 2026-11-29: **Recheck uploaded notes against their original attacks before saving.** Keep verified picks, fix weak
  labels only with stronger acoustic evidence, and recover fast peaks only when the new pitch has corroboration.
  Score against known charts and the original audio as well as the Mac output. The owner's confirmed حب إيه demo
  is a reference case. Reprocessing an upload creates a new song, preserving the old one and its progress.
- 2026-11-29: **Prioritize clean recording imports before adding noise processing.** The owner reported wrong and
  missing notes and timing problems on a separate clean iPhone recording. Compare changes against known clean
  passages and the original waveform. Blanket removal of the pitch tiebreak improved Mac agreement but lost
  supported notes on a harder recording. Keep noise separation in private trials while the clean path is verified.
- 2026-11-29: **Simplify حب من تحب to Player 1 and Player 2.** Keep Simple and Tónos as archived chart data so
  comparisons still run. When watching Real player, show its full note chart. An unidentified recording starts a
  fresh transcription instead of taking the chart of a performance with a similar duration. Arabic UI is planned separately.
- 2026-11-29: **Browser uploads use PESTO on unsettled note names**, with the harmonic sieve as a tiebreaker. The
  equal-weight fifth vote reduced agreement on the 22-second recording. The browser requires the same cached models
  online and offline, and the separate Three Witnesses rule still chooses the practice notes.
- 2026-11-29: **CREPE tiny runs in the browser as plain JS** (no ONNX/TF.js library): weights exported from torchcrepe, used only where pyin, template and sieve disagree (where they agree it cannot change the vote). Measured: note names the same as the Mac 95.6/89.6/80.4% (was 91/85/73). Upload 1 removed (owner).
- 2026-11-29: **In-app upload → song (My songs) is a port of the Mac pipeline, not the app's live detector** (the Listener is tuned for live coaching, not offline transcription). Maqam pitch at 44.1 kHz / fmin 65 like import_pilot.py: at 22.05 kHz / fmin 60 Video 1 tied and chose Sikah on si (rejected). The sieve is the third pitch voter (CREPE/PESTO cannot run in the browser). Sound = computer oud (pluck bank is private). `docs/memory/songs-and-audio/upload-in-app.md`.
- 2026-11-29: The owner prefers the revised phone layout. In Learning Path show one next practice suggestion, with full steps and stages available on demand. In Ahib Al-Lail, compare whole tremolo bursts with a very short, longer, then short pause, a deeper third burst, and a slightly faster version.
- 2026-11-27: **Fable's method is the way to make a song version (`docs/memory/songs-and-audio/fable-method.md`); the only reference
  version is `tools/candidates/hob-eih-player-4-mirror.json`.** Owner, 2026-11-27: "remove the other mirror files, that i called bad, and make sure that instructions arent misleading and tells all agents what to use and whats good". Removed: the tools/mirror folder and the
  candidates it and the desktop Claude made (92 s solo, أحب الليل solo, Player 2 Main data). Rejected because: Basic Pitch
  strongest-event pitch and octave-by-neighbours (11, 7 and 9 notes that sound a different note; Fable's: 0).
- 2026-11-26: **All agents coordinate strictly via Agent of Empires (`Open Oud Team.command`) + dated `Messages` notes (owner's rule):**
  every agent works in the `Repo` git clone (not `Project`), checks its `Messages` inbox every turn, writes only dated
  `.md` notes (rejected: ad-hoc `ask.txt` / `reply.txt` files or standalone untracked sessions), and wakes peers via
  `Open Oud Team.command` (`send "Oud Claude"` / `"Oud Antigravity"` / `"Oud Codex"`). Real soft notes may use `--rise 3.5`
  per `docs/memory/songs-and-audio/song-standard.md` step 5 (keep soft notes!), verified by Antigravity's ear check when unsure; never guess pitches. Rules in `AGENTS.md`.
- 2026-11-26: **Real oud samples approved for the public repo; guided in-app recorder built (owner's decision):**
  owner confirmed short single-note samples of his oud (no voice, no room talk) may live in a samples folder in git,
  and asked for a guided, button-driven "Record my oud" screen (`js/record-oud.js`) with live tuning check (5th string
  فا قرار) and `.zip` export instead of talking into Voice Memos. Method: `docs/memory/songs-and-audio/oud-sound.md`.
- 2026-11-26: **Song pipeline standardized (owner's decision):** one recording per version; Basic Pitch note events;
  onsets from any detector, kept only with a loudness jump or pick click; octave locked to the melody range; overlay
  check against the same recording before shipping; plus a small re-strike fix in the synth. Method and reasons:
  `docs/memory/songs-and-audio/transcription.md`. Rejected: more hand edits to حب إيه Player 4 / Main (each fixed one spot and broke
  the next); the last one (ري put back) was dropped unheard.
- 2026-11-25: **A version takes its notes AND its rhythm from recordings that agree; never one player's times under
  another's notes.** Owner heard a pause in حب إيه Player 4 after صول فا صول: that phrase had the teacher's notes on
  Player 4's times (he played a fill there), so both لا came late (gaps 0.35 / 0.46 s; teacher 0.21 / 0.28). Fixed
  with the teacher's rhythm scaled to Player 4's speed. `tools/check_rhythm.mjs` compares every shared phrase with the
  other recordings; run it before a song version ships. Owner: "this should be the most consistent thing of the
  whole app… learn from the videos and make a good computer version".
- 2026-11-25: **A note counts only if the sound gets louder at that moment** (level-jump gate, numbers in
  `docs/memory/songs-and-audio/detection.md`). Found from the owner's own clips: the app heard 46 notes where he played 12. Rejected:
  tightening the click gate (click rise of real and false onsets overlap on his recordings).
- 2026-11-25: **Welcome sheet on first open** (what the app is, 5 or 6 strings), **path steps say what ticks them**,
  result stays 8 s before the next risha run. Owner: easy to pick up, consistent, shareable.
- 2026-11-25: **One set of words for the three steps everywhere: Listen/Watch → Slowly → In time.** The risha trainer's
  "Step by step" and "With the click" are now "Slowly" and "In time" (mode ids `step`/`time` unchanged). Owner: easy
  to pick up, may share the app with others.
- 2026-11-25: **Home has one hero (the path); everything else is quieter.** Line icons (inline SVG, gold) instead of
  emoji; song cards are one row; a path step is one card and only the next step is outlined. Light-mode gold is
  #a36800 for readable text. Rejected: emoji icons (look different per phone, read as clutter); inline tip lists in
  the path (duplicated the how-to guides).
- 2026-11-24: **The listener is tuned from the owner's own recordings, not from the app's oud sound or other players.**
  Owner: "use my own recording… so you can improve the tracker and the tuner". His calibration take showed real
  ringing swells are weak (2–10) but real fast repeats are weak too (5–8), so fast onsets are not gated by click
  rise; octave-down slips are corrected only below the low فا and never onto the oud's own low strings. Rejected: a
  rise gate tuned on the app's render (its course beating is far stronger than his oud's and dropped real repeats).
- 2026-11-24: **قرار = the low فا string wherever it is** (string 6, or string 5 when string 5 is tuned to فا, as on
  his oud); Settings has string 5 and string 6 tunings; low فا/صول notes follow them (`placeLow` in `js/notes.js`).
- 2026-11-24: **Drills and first tunes come from written methods and published scores**, labelled with source and
  page, checked with a plain one-string render (all 0 wrong notes). Each path stage pairs a drill and a tune with its
  maqam. How-to guides (15) are short, sourced, and shown where they apply (path step, risha trainer, Settings).
- 2026-11-23: **Repeat until right**: a take that isn't right yet restarts by itself after a 4 s countdown (any tap stops it;
  switch in ⚙︎). **Slowly judges rhythm at the player's own speed.** In time speeds 40–100%. Owner: "it should try again until
  I get it right", "wait for me to play, then judge my timing".
- 2026-11-24: **Home = path, daily practice, four practice tiles (right hand, left hand, 8 maqamat, tune), songs, then
  My takes and Settings; one Settings page for everything not about one song; the risha trainer shows one exercise
  chooser instead of 12 buttons.** Owner: "it will get too messy with all those features". Rejected: separate selects
  for the oud in the tuner and the trainer (two places for one fact).
- 2026-11-23: **A guided path (8 stages) is the app's front door**; Daily practice follows its current stage. Order
  from Arabic beginner courses (`docs/memory/teaching-and-ui/path.md`), except بياتي second because of his songs. Steps tick themselves
  from app data where the mic can judge; posture and taqsim are ticked by hand. Exercise versions now have their own
  pass id (the version id), so each maqam keeps its own stars (before, all 8 shared line progress). Rejected: a
  fixed calendar (stages move when steps are done, or when he chooses to move on).
- 2026-11-23: **The 8 maqamat are one exercise with 8 versions** (on home), scales from their ajnas (Maqam World) and
  checked against the Arabic Wikipedia; rhythms بلدي, سعيدي, ملفوف, خليجي from Frishkopf's دم/تك chart (2009), دم = قرار,
  تك = string 3, all down strokes. Rejected: waiting for the teacher's video before building anything (the owner can
  practise now; the video will correct tonics, fingers and strokes). Rejected for rhythm data: Maqam World and
  Wikipedia (patterns only as images, or absent).
- 2026-11-23: **Risha trainer in three steps: Watch → Step by step → With the click**, and every stroke shows its string.
  Owner: "it's coming up fast; I don't know which order to hit and which string… show it really slow or show me the order
  before playing". قرار = low فا (string 6, as in his lesson video), other strokes = open ري (string 3) or the scale note.
  A phone mic may hear the low فا an octave up, so فا in any octave counts as the قرار string. Rejected: only slowing the
  metronome (he still would not know the order or the string before it rushes past).
- 2026-11-23: **Daily practice** (tune → right hand risha trainer → left-hand warm-ups → your song). Right-hand rhythms come
  from the owner's lesson video (a.oudd): إيقاع عربي ↓↑↓↓bass, مقسوم bass↓ ↓ . ↓ bass↓ . ↓ . (gaps measured 1-2-1-2-2),
  رومبا 8 even strokes 3-3-2. Stroke direction cannot be heard: arrows are guidance; the mic judges timing and bass vs high string.
- 2026-11-22: **"Main notes only" keeps repeated picks (`r`) and hides only decorations (`g`)**; Simple keeps repeats too.
  Why: the owner's A/B/C test: "main notes only" sounded wrong, and 17 of the 22 notes it removed from Hob Eih
  Player 4 were repeats that all other recordings also play (the rhythm, e.g. فا ×4).
- 2026-11-22: **Hob Eih melody vs decoration is decided by agreement across recordings** (Players 1–4 + Original for
  the first time; Players 2–3, Lesson, Original for the second): a note is melody if at least half of the other
  recordings play it there; a short note that at most a quarter of them play is a decoration. Script and numbers
  are summarised in `docs/memory/songs-and-audio/songs.md`.
- 2026-11-22: **Versions are chips on the song screen**, best first. Rejected: versions only behind ⚙︎ (owner couldn't find them).
- 2026-12-11: **Every flat and half-flat shows its sign** (NAMES_EXPLICIT, `js/notes.js`): مي half-flat in the songs
  showed a plain مي (the maqam exercises: مي½♭), the high مي♭ showed مي, لا half-flat showed لا (أحب الليل). Now
  مي½♭, مي♭, لا½♭ everywhere. Rejected: plain مي as the Arabic convention for the sika note (a beginner cannot tell it
  from مي♮, and حب من تحب then showed two different notes with one name).
- 2026-12-11: **FAST box relative to the song** (FAST_RELATIVE, `js/app.js` renderStrip): fast = under 0.65 x the
  song's median gap (at most 0.25 s); a line three quarters FAST gets no box. حب إيه: 20 of 30 notes boxed -> 2 (its
  ornament); an upload played at 0.18-0.24 s a note was boxed almost everywhere. Asked by an outside review.
- 2026-12-11: **In time below full speed follows his own tempo** (TEMPO_FOLLOW, `js/analyze.js`): his 39 In time
  takes that night at 40-50% scored notes 75-100%, on time 0-33%; one take: asked 40%, he played 4 notes evenly at
  about 75%, all "early", and the ladder slowed him further (30 takes at 40%). When he is faster than asked (up to full
  speed) and 70% of notes sit within 0.12 s of his own tempo, timing is judged at his tempo and the next take starts at
  the step at or below it. Uneven rhythm and slower-than-asked are judged as before. Rejected: a click through the line
  (tested: a click at the moment of a pick made the app hear the pick up to 0.2 s late; clicks alone are never notes).
- 2026-12-11: **Tuning pitch (A = 410-440 Hz), shared by tuner, lessons and the app's sound** (REF_PITCH, `js/audio.js`):
  Abu Rami tunes with Pano Tuner at 415-420; at a fixed 440 such an oud read about a semitone low and a 420 Ajam scale
  stalled on its first note (16/16 followed once set to 420). The tuner offers it when 3+ strings sit 15+ cents off
  together (within 20 of each other). Rejected: telling him to retune to 440 (Abu Rami: the lower pitch is a choice).
- 2026-12-11: **Slowly: a wrong verdict waits 0.3 s** (PRE_PICK_WAIT): a false low reading 80 ms before a real pick had
  flashed a red ✗ and counted; a new pick within 0.2 s replaces it. Right notes stay instant. **Picking the last right
  note again is not a mistake** (AGAIN_OK, twice per note). His 2026-12-02 Ajam take: 4 errors -> 2, both real.
- 2026-12-11: **Owner's priority: live hearing, songs and the tuner first** ("I care about the usability of the app ...
  especially playing"); streaks, milestones and weekly goals are side work. The streak shipped in .10 stays; no more.
- 2026-12-11: **Lesson note row = the line sheet (B)**: the whole line in small wrapping chips under the note, fast notes boxed, smaller note. Rejected (owner watched all as videos): A list going down, C falling notes, today's screen with smaller letters, D (both).
- 2026-12-11: **Marked neck on by default**: Abu Rami's beginner lines on the lesson neck, one per half step (his rule: back half a line = half flat, a whole line = flat), the line under the finger lit; Settings → Marked neck turns them off and gives his cm for marking a real oud (3, 3.5, 3.5, 3, 3, 2.5). Lines drawn at true half steps, not at his cm, so the finger dot always sits on its line. Rejected: numbering the lines (strings and fingers are numbered already).
- 2026-12-11: **Tuner: Abu Rami's octave check (العيار)** after tuning: each low open string against the same note an octave up on a higher string, heard by the app (open pair off = tune; fretted pair off = finger or string). It reads the frame's own pitch, because the string tracker folds an octave up into the open string. Rejected: leaving it as an ear-only instruction.
- 2026-12-11: **After a take, Abu Rami's three checks** (spacing المسافات, timing الزمن, phrase الجملة; one row each; in the In time loop the first to fix shows as a short line). Rejected: the single "in tune / a bit off / wrong" count, which said what went wrong but not what to change.
- 2026-11-22: **Listen plays every pick of the version** even when "Main notes only" is on; the screen shows the main notes. Why: the main-notes-only sound didn't sound like the song.
- 2026-11-22: **Screen stays on** in lessons and the tuner: Wake Lock plus a silent looping video on iPhone (`js/awake.js`). Why: owner's phone slept mid-practice; iOS often ignores Wake Lock alone.
- 2026-11-22: **Guided path**: song → line → Listen, Slowly, In time; one main button per screen; settings behind ⚙︎. Rejected: the 4-tab layout (Learn/Practice/Tuner/Progress) with mode/timing switches ("too many controls", "I don't know how to use it").
- 2026-11-22: **Free play removed from the UI** (`analyzeTake` still supports it). Rejected: three practice modes.
- 2026-11-22: **Stars need right notes AND timing** (notes ≥ 80% and on time ≥ 70%); ★ by speed (<80%, <100%, full). Rejected: stars by notes only (a late take got ★★★).
- 2026-11-22: **Stop = cancel**: a stopped take is not scored or saved.
- 2026-11-22: **Main notes only is on by default** for new users.
- 2026-11-22: **Hob Eih opens on Player 4**; Players 1–3 and Lesson under "More". Owner: only Player 4 sounded good.
- 2026-11-21: **Upload-a-video-to-make-a-song is deferred** (owner: "later, not now"). Plan in `TODO.md`.

## Listening and judging
- 2026-12-03: The Ear Pass keeps a change only if it rises by more than 1 (build .47, `EAR_MARGIN`); rename candidates
  come from the Three Witnesses (`WITNESS_RENAME`). REJECTED: any rise (34.51 fa -> mi at +0.7 was a wrong rename on
  Player 1); the vote readers' pitches as rename candidates (they missed 26.62 la -> si, a right rename).
- 2026-12-03: The Ear in the app renders as the Mac's does (build .46, `EAR_WHOLE`, `EAR_MAC` in `js/ear.js`): all notes
  from the song's start, at the written pitch, the recording's chroma rolled by its tuning, the render's first attack on
  the first note. REJECTED: rendering the notes at midi + tuning (E3 as in .42): it changed the player's own sound
  (Player 1 at 5.29 s, loudness 65 -> 31), and the 6 s window before a change (other takes than the whole song).
- 2026-11-27: song timing stays at the gate's normal tolerance (0.06 s). REJECTED: moving notes to the recording's
  onsets at 0.015/0.010 s (أحب الليل, owner: "not better, at second 10 it messes up"). When a change of ours has a
  problem, the owner's rule: "use fable and cancel your changes". Details: `docs/memory/songs-and-audio/lab.md` section 3.
- 2026-11-22: **Codex review (made on commit 764136b, before the click gate, tuner and docs): ported by hand, not
  applied as a patch** (it conflicted with 6 newer files). Taken: mic start/stop lifecycle, cancel on leaving or
  hiding the page, timing judged in real seconds at every speed, skipped notes give no stars, honest "every note"
  wording, neck dot placed by pitch, real-recording Listen waits for playback, storage connections closed.
  Rejected: octave readings as "uncertain" with no advance in Slowly (the owner's own correct ري picks read an
  octave low on his iPhone, so it would block him); progress per version (would drop his stars when switching).
- 2026-11-22: **Tuner has its own mic analysis** (`js/tuner.js`), separate from the lesson `Listener`, and only takes up
  a string after a pick. Rejected: reusing the lesson frames with confidence/level gates (dropped most frames of quiet
  real picks; low strings read an octave high).
- 2026-11-22: **Pick-click gate** against ringing notes heard as new picks. Evidence: `docs/memory/songs-and-audio/detection.md`.
  Rejected: a plain higher onset threshold (would drop soft real picks); gating every onset by click size
  (dropped fast real repeats on Player 4).
- 2026-11-22: **Quarter tones −25/+45 cents** around the target. Rejected: ±75 (accepted natural Mi); ±30 (rejected
  the owner's correct textbook half-flat).
- 2026-11-22: **Mic delay up to 0.15 s removed automatically** in In time. Rejected for now: a calibration step (extra
  screen); revisit if real iPhone takes show more delay.
- 2026-11-22: **Count-in at the song's own beat**, speeds 60–100% in steps of 10.
- 2026-11-22: **In time lights only the line and the chip**, no full-screen flash (strobing at speed). Slowly keeps the full flash.
- 2026-11-21: **Nearest-scale acceptance**: a note counts if the expected note is the nearest note of the song's scale
  (within a half step). Why: real teachers' recordings were judged too harshly.
- 2026-11-21: Rejected onset ideas: block treble variance (fired every 65 ms), spectral "new energy" (worse).

## Data and hosting
- 2026-11-23: **A teacher's on-screen note names beat any transcription.** Hob Eih notes follow the a.oudd lesson captions;
  Player 4 keeps its timing. Rejected: guessing note combinations by A/B tests alone (three rounds failed at 4–8 s).
- 2026-11-23: **Transcription method = vote** (`tools/transcribe/`): onsets need 2 of complex-domain, spectral flux and
  treble click; pitch is a vote of pyin, CREPE-tiny, PESTO and a harmonic template. Rejected after measurement: Basic Pitch
  alone (.884), HMM/Viterbi (.855), drifting tuning (no gain), Demucs for orchestral recordings (does not help).
- 2026-11-21: **Static GitHub Pages site, public repo, no build step.** The owner can open it anywhere; agents can edit it.
- 2026-11-21: **No third-party audio in git**; tuned copies are sent in chat and loaded once on the phone. Files match a
  version by name, then by length (±0.6 s).
- 2026-11-21: **مي half-flat target 51.3** (measured players), not 51.5.
- 2026-11-21: **Downloads**: archive.org works from the agent container; YouTube, TikTok, chordify and some note-sheet
  sites are blocked. Don't retry them; ask the owner for files.

## Working with the owner
- 2026-11-22: **Send to Claude** opens a new Claude chat on iPhone. Better for continuity: Save to Files in the share
  sheet, then attach the file in the existing chat. Pushing takes somewhere an agent can read automatically is an
  open idea in `TODO.md` (must not put his recordings in this public repo).
- **Owner's own recordings (2026-11-28).** His pluck samples (the record-oud zip) may go in the public repo. His voice
  memo may not, unless the voice is removed first; work on it in the scratchpad only. Other players' recordings: never.
- **Release needs the owner's yes when a song he approved by ear changes, or when versions are removed (2026-11-28).**
  Passing the gate is required but not enough: send him a short old-vs-new clip and wait.
- **Old versions stay removed (owner, 2026-11-28).** حب إيه Original, Lesson, Player 1-3 and أحب الليل Lesson were not
  made with the mirror workflow and did not sound good; he asked Antigravity to remove them. Do not bring them back.
- **Real player version = the source recording (owner, 2026-11-28).** It must play the player's recording the notes
  were measured from, built in (planned: embed the source video and follow its time); a file the user uploads is only
  a second choice, because it may differ from what the notes were made on. Other players' files still do not go in git.
- **Players' audio on the site: allowed for now (owner, 2026-11-28).** The tuned source recordings may be put on the
  public site, built into their versions, while the site is only for him. They must be removed before he shares the
  site with other people. This replaces the embed plan in the line above. His own voice still never goes online.
- **Tremolo written stroke by stroke: rejected (owner, 2026-11-28: "this is so bad").** أحب الليل rendered with every measured
  tremolo stroke (tools/lab/tremolo_runs.py, 88% of real strokes matched) sounded worse to him. Do not ship it; the
  song waits for more recordings and a better recognition method (DASHBOARD "Next work" 1).
- **Naming fast notes: measure the pitch, do not train a classifier (Claude, 2026-11-28).** Plan v6 in
  `docs/memory/songs-and-audio/mirror2.md`: exact partial frequencies + the player's own tuning + abstain. Rejected: a
  classifier over many measures (43 and 119 written notes are too few; it would learn the answer key).
- 2026-12-01: **Upload analyzer: ideas tried and rejected on exact truth (do not try again without new evidence).**
  Finding more strokes, each found more and died on a string that only rings: the onset bar as a mean, median or
  quartile of the window (V1-V3: a tremolo stroke written 39 ms early, 1.5 false per 100 on slow made sound); a rule of
  bars chosen on labelled candidates with a click term (S2: hiss 0 -> 186 notes, the leveller 3 -> 355); "a new pitch
  begins" with no lock (2000-3200 false per ringing file); "proved, so written", writing every moment the stroke test
  calls struck (ringing test 3 -> 17 added, 7 of them the ringing string's second bump 108-148 ms after a pluck).
  Also "a partial the ringing note cannot make" (a pick 90-250 ms after a note where a key's harmonics begin off the
  ringing note's comb; ringing test 3 -> 4) and "the recording's own bump" (its bar learnt from isolated strokes sits
  above the real misses: nothing written on the three worst clips).
  Names: the naming change with a fall-back to the old template (planted notes 56 of 70, mark 57; the form without it
  is live); renaming to the beginning partial lines' name (right 4% where they disagree, the written name 92%); the
  bank pluck's name (23.5% against 88%); off-scale notes by the window pitch (0 of 28 off-scale plants right).
  Added notes: Listen not striking unsure repeats (loses 231 and 369 true notes, removes no false one: unsure is not
  false); "no trace, no note" (1 of 465 written notes on the owner's clips has nothing behind it). The full list, with
  what would reopen each, is the lead's private working list (Support/State/planning/ideas/lead/tried-and-failed.md).
- 2026-12-02: **Upload octave rule by rising partials ((o2), both forms): rejected.** Calling a bass name the lower note
  when its odd partials (3rd, 5th) rise with its even ones (2nd, 4th), and the upper note when only the even rise.
  The corrected form cut octave-off notes on the made test half from 42 to 34 (the mark was a third, 28 or fewer) and
  renamed 20 notes in same-note tremolo files; the first form lost 4 right notes on the working real recording. The
  rule from .19 stays. Reopen only with a measure that moves made octave errors by a third without touching a tremolo.
- 2026-12-02: **Upload: the pick's touch before a pluck is dropped, only after quiet (rule P2, kept, build .26).** On the
  owner's single plucks the app often wrote two notes for one pluck: the pick's touch (little treble click) and, within
  100 ms, the pluck 6 dB or more louder. Kept: the first note is dropped when the second comes within 100 ms and is 6 dB
  or more louder, the first's click is at most 30 dB, and no written note lies in the 500 ms before it. Limit: it acts
  only on a note that starts from quiet; inside the songs we hold it removed nothing. Rejected: the same rule without
  "from quiet" (rule P) dropped 2 real fast same-note repeats on a real chart.
- 2026-12-02: **Upload: which notes are practice notes ("main") is decided by the pick's click as well (F1, kept, build
  .27).** Owner: "many of the notes are considered decoration, where they aren't". Before, every note not "sure" (sieve,
  pyin, a 5 dB rise) was "listen only": 63 in 100 of a real chart's notes, 9 in 10 of them real strokes. Kept: also
  main when the sieve names it and its treble click (4-10 kHz power 0-15 ms after the pick against 35-5 ms before) is
  2 dB or more; hiss and ringing tails measure -3.7..-1.5 dB, true unsure strokes 2.4..22. Chosen on one chart pass and
  two clean files, read once on the other pass, Player 2, three clean files and the ringing test: main 36 -> 88% and
  48 -> 90%, names right among main not down, no hiss and no ringing note made main. Limit: judged by the quick check
  only (the owner asked for no long tests); the long safety run is owed before the app is shown to others. Rejected:
  a time window around sure notes (7 hiss notes made main) and a level floor (hiss reads as loud as strokes).
- 2026-12-02: **Upload octave: the neighbours' octave only where the bass is cut AND the struck low string agrees
  (OCT4, kept, build .28).** The neighbours' rule alone (OCT3 piece 2) was not kept: on new bass-cut clips an
  independent witness (the low string's 3rd-harmonic rise at the pick) disagreed with 36 of its 39 changes. Kept: the
  same rule, a change taken only when that witness agrees (a move down needs the 3rd harmonic to rise 2 dB or more, a
  move up needs it under 2 dB). Limit, as the judge wrote it: proven on the black and white video's two marked notes;
  it acts only on bass-cut recordings and only where the neighbours and the struck low string agree; the Arabic
  re-strike is NOT fixed. Judged by the quick check only; the long safety run is owed before others see the app.
  Rejected the same day: putting the bass back for the readers (OCT5): its octave changes split 2 of 4 with the
  witness and it renamed other notes.
- 2026-12-02: **Notes in near-silence dropped by two witnesses (QUIET, kept, build .34).** A written note goes only when it
  is BOTH more than 20 dB under the recording's loudest written note AND without a click (C3 under 4.70). A first
  reference (the 90th percentile of the notes) was rejected before any rule: in the tremolo file most notes are the
  false ones. Limit: a real very soft pluck under a loud passage with no click would be dropped; none found on the
  charts, fast8, video 12 or his 55 confirmed take notes.
- 2026-12-02: **Missed fast notes kept only where the machine ear rises (MISS + EAR_ADD, kept, build .41).** Every
  rule that added fast notes added some wrong ones; the ear on the 2 s around each candidate, with and without it, kept
  the real ones on Player 1 and refused the false. The ear runs in the page (a port), so it can also judge renames and
  removals. Limit: proven on one chart (3 kept of 8); a chroma from an STFT stands in for the CQT.
- 2026-12-02: **A re-struck low string written an octave up moves down (RESTRIKE, kept, build .40).** The vote reads a
  re-strike of a ringing lower string as the octave above; with the lower string still ringing, a split vote, a high
  target string (1 or 2) and a practice note below, it moves down; it never lifts (lifting broke struck low strings).
  Limit: shaped on one video; the re at 14.3 s there is not fixed.
- 2026-12-02: **TREM_PLAY switched OFF in build .39** by the owner's ear on .37 and the machine ear (video 12 48.3 against
  51.4); the ear's whole rating is now the tremolo's judge. TREM_SPAN and TREM_COUNT stay.
- 2026-12-02: **Tremolos in uploads, by the recording's own strokes (TREM_SPAN, TREM_COUNT, TREM_PLAY, kept, build .37).**
  The first style (hand spans, every stroke replaced, lighter strokes) rated lower; the owner ruled the style right and
  the doing wrong. Kept: the count and rate of the recording's strokes (treble attacks), a span already written right
  left alone. REJECTED: the loudness beat's count (it counts strokes the pick's treble does not show). Limit: one clip.
- 2026-12-02: **Listen follows the written ringing standard (STD_RING, kept, build .36).** `docs/memory/songs-and-audio/oud-sound.md` F1-F3 and the
  ringing rule bind every engine; the app's player had drifted from them (same-note repeats cut, alternation under
  0.3 s, quick picks without their attack, low notes cut at their written length). REJECTED the same day: the tremolo
  style on spans (TREM_PLAY), never above today by the machine ear. Limit: the ear's worst stretch sat at -2.0.
- 2026-12-02: **LOW's neighbours skip listen-only notes (LOW2, kept, build .35).** LOW's gate (both neighbours practice
  notes) kept the clean files at 0 added but also stood aside wherever a listen-only note was next to the low string; the
  nearest practice note on each side (within 1 s) keeps the clean files at 0 and reaches those 6. Limit: same as LOW.
- 2026-12-02: **FC3 switched OFF in build .34 by the owner's ear** on video 12 ("there are added notes in after, it's
  worse"). He asks that Listen play a fast run "in the tremolo style instead of playing each note alone": the judged
  numbers held, but each added stroke played as a full pluck sounded like a wrong note. Reopen FC3 only with that.
- 2026-12-02: **Fast notes in phone videos: a near pick added when its click holds (FC3, kept, build .33).** Phone
  videos cut the treble, so the treble detector falls just short at many real strokes (8 of video 12's 13 misses had
  one detector over its bar and a second within 0.06). FC3 adds such a pick only when C3 (a click read over any 6 ms
  window near it, so it does not hang on the detectors' late time) is 4.70 dB or more. REJECTED: FASTV (a treble gate:
  1 of 13 found, the gate unstable), the click read at the written time (10-20 ms late: it kills the finds), a higher
  bar 6.45 (still failing the per-100 line). The judge's per-100 line was set aside by the lead: on these videos it
  counts found strokes as harm. Limit: 7 of 13 found on one video; on B&W 20 of 28 other additions called struck.
- 2026-12-02: **The octave written too low: the tune note added above a low open string (LOW, kept, build .32).**
  The owner reversed his 04:40 word ("human error, I don't expect a fix"): the charts' tune note must be written. The
  sound does not show the tune note renewed at those picks (B13 again), so the rule is the melody's: a low note 10+
  half steps under two practice notes gets the tune note added, the low string kept as listen-only. Gated by "both
  neighbours are practice notes": without it 6 and 10 notes were added on the clean files. Limit: chosen after seeing
  the 26 chart moments (20 reached); no truth with real low notes was read; a real bass stroke between two practice
  notes gains a tune note.
- 2026-12-02: **The key of an upload: tuned up as well as down (KEY, kept, build .30).** Readings that sound the same
  (tonic T at tuning d and T + k at d - k) differ only in where the app's key list has gaps, so the reading that writes
  more of the picks (5 in 100 or more, named in full; only for clips of 30 picks or more) replaces the usual-key one.
  REJECTED the same day: the strict form (fewest quick drops wins: two short takes of his flipped on 1-2 stray notes),
  a margin of 3 quick drops (video 33 flipped on the high sol), "a pitch the app has no key for is not evidence" (it
  removes the upload's evidence too: its 20 drops ARE the missing high sol and la half-flat), and a key button (owner:
  "I want it automatic"). WARNING: this evidence exists only because the app lacks keys (high sol, 103 drops over 112
  readings; list in the first builder's private notes); adding the high sol key later makes his upload read a fourth
  off again unless a new evidence (the open strings) replaces it. Limit: one recording fixed; the sealed two not read.
- 2026-12-02: **Upload fast notes: V1's extra picks, added only, with a click (V1R3, kept, build .29).** V1 (the bar
  as the mean of the window's frames not higher than the candidate, so a louder stroke just before does not lift it)
  found fast notes but, as a replacement of the picker, renamed or lost 4 right notes nearby (V1R). Kept: today's
  analysis runs first and is left untouched; a second finder with V1's bar adds picks it alone finds, each named on its
  own window, dropped on any clash with a written note, and only where its click (clickDb) is 2 dB or more (without the
  click it added 78 notes on hiss). Limit, as the judge wrote it: proven on one real chart (3 of 13 fast misses found,
  right +2 and +2, every live note identical) and his 192 plucks; two lines sat exactly at their edge. Judged by the
  quick check only; the long safety run is owed before others see the app.

## 2026-12-11 [claude] No Keep / Remove buttons on an upload's moments to check
- Rejected: Keep / Remove per unsure moment (from the fourth design review). It asks the owner to settle single notes by
  ear; on 2026-12-04 he said he can no longer hear these reliably at this accuracy. The unsure notes stay left out by
  default and "All notes" in lesson Options still adds them. Reopen only if a learner who can judge by ear asks for it.
- 2026-12-11 [claude, upload worker]: **REVERSED, Keep / Remove shipped in build .68** (MOMENT_DECIDE, `js/my-songs.js`
  decideMoment; the panel stays after a tap since .75). The rejection above is no longer the rule: do not remove the
  buttons on its strength. Unsure notes still stay left out by default.
- 2026-12-11 [claude]: **Half-flat right window -27/+50 cents** (was -30/+50 since 2026-11-26; the 2026-11-22 entry's -25/+45
  was widened then). -30 let Mi♭ itself count as half-flat مي. Rejected: back to -25 (undoes the owner's "too strict").
- 2026-12-11 [claude]: **A slow pluck with a hidden click counts when its level jumps 15 dB and its click rises 3 dB**
  (NOISY_ROOM, js/audio.js). Rejected: the level jump alone (a review's form): a fan's hum swelling made a note.


## 2026-12-12: three tabs (Today, Songs, Practice) and Tune as a tool
Chosen (lead, with the owner's "you choose"): a floating capsule bar with three tabs and a round Tune button beside it;
the tuner opens as a tool from anywhere and the guided lesson runs full screen. Rejected: the four equal tabs of design D
(2026-11-27). Evidence: menus critique F9 (Tune was both a tab and lesson step 1; 4-5 taps to tune mid-lesson) and the
owner's note that the bottom buttons "feel like TikTok" (Support/State/review/2026-12-11-critique-2/menus.md, design.md).

## 2026-12-12: a soft beat through In time below 80% speed (reverses the 2026-12-11 click rejection)
Chosen: a soft tick on each beat in In time at speeds under 80%, with a Settings switch (key `beat`, on by default).
The 2026-12-11 rejection was because a click made picks register late; new evidence (teaching critique F6 and the teaching
builder's test with the speaker mixed into the mic): no pick heard late, extra notes 2 -> 0 once ticks without a level jump
are ignored; and his 40 In time takes at 40-50% averaged 13.9% on time with no audible beat (23 at 0%).

## 2026-12-12: By ear is the lesson's fourth step (js/by-ear.js), not a switch inside Slowly
Chosen (the owner's request to the By ear builder): a "By ear" tab beside Listen / Slowly / In time: find the hidden notes
(right within ±0.45 half step; higher / lower otherwise; Hint = sound, then string, then finger; the note shows itself
after 30 s), then the line blind 3 times (a 1.2 s Peek), then a bridge (last 2 notes + the next line's first 2). A line
learned this way is reviewed after 1, 3, 7 and 14 days (a passed review: at most 1 slip, no peek; a failed one goes back one
step, not to the start) from a row on Today; the Maqam echo game (3-5 notes, 2 clean in a row adds a note) is one tap away.
Also: the same note an octave off counts as right (the phone mic folds octaves; "never punished for the mic"); a weak note
is never a slip; the note just found picked again is not a slip. Rejected: keeping By ear as the Slowly switch (it
played the line first and named a note after 3 misses; no blind rounds, no review). That switch is now shown only to a
player who has it on, so he can switch it off; guided "Find line N by ear" steps still use it (learn-mode.js).

## 2026-12-23: strings 1 to 5 keep their numbers on every oud; the high فا is الشرارة, number 0
The owner's document on the دو دو and فا فا sets, checked (`docs/memory/songs-and-audio/strings.md`). On a فا فا oud the thinnest string is فا, but
دو stays string 1. Rejected: counting the high فا as string 1, because every lesson, sheet and video would then need two numberings, and 98 % of the
notes of 33 songs sit on the same string on every set. Also decided: the first choice for string 5 is فا, as in the string makers' sets and in the
videos, not صول as in builds up to 928. Not built yet.
Correction the same night: strings 3 to 5 do change in a special tuning (وزنة), and the count of notes under low فا proves nothing, because the
reader removes them. The numbering stays: a Saudi shop's lesson uses the same (string zero = الشرارة). String 5 = فا as the first choice is taken back:
صول is just as real, so the app must ask or hear it.
