---
authority: reference
status: live
---
# Recent Session Log (newest first)

Format: `## YYYY-MM-DD [agent] short title`, then what changed, what was tested, and "Next:". Never edit
another agent's entry; add a correction line. Keep entries short; older entries live in `docs/memory/logs/archive/2026-11.md`.

## 2026-11-29 [codex] iPad practice follow-up and screen review (2026-11-29.1 candidate)
- Owner: “I don't want the menu to be cramped” and “it keeps changing too fast.” Reviewed 17 screens, active practice and results. Updated the Home, song and lesson areas of `js/app.js` and stylesheet. Added steady pitch labels, offline note cues, one foreground mic retry, and In time loops with only the first count-in.
- The source confirms a repeated دو around 7.714–8.030 s in أحب الليل Solo. Added a guard for played decorations in Slowly without changing the chart. The app’s full and melody-only renders completed 72/72. The original solo as fake-mic input still stopped at 39/72 on a required repeated دو from 18.390 s. The isolated tremolo sample is still pending.
- Saved the before/after gallery and audio comparisons under private Support/State. On Chromium, all eight offline spoken cues played in order while the full line completed. Verified microphone recovery, the stable note label, same-track loops, Listen replay and the post-install update prompt. Added the release checklist and version check. Next: use Tap to update on the approved release and confirm speech, mic, echo and Loop on the owner’s iPad.

## 2026-11-28 [codex] Guided lesson, two-line joins, offline and My oud (2026-11-28.11)
- Changed home, lesson flow and listening controls in `js/app.js`. Today’s Lesson uses recent practice results, then leads into a chosen song. Adjacent lines play at their original timing and have separate progress. Added three approved My oud listening tracks.
- Chromium passed the guided path, progression and reload, original line timing, offline seek and microphone, and an update preserving a saved take. The owner confirmed the earlier 28.10 practice fixes on iPad.
- Documented how Mirror and Three Witnesses work together and put future consent, privacy and pricing proposals in private planning. Next: device-check 28.11 and compare recorded tremolo. The natural-tail sample engine stays private while its tests are incomplete.

## 2026-11-28 [codex] Owner’s listening decisions and memory routine
- Recorded the open دو, سي, حب إيه and حب من تحب preferences in the decisions file. Natural ringing in B remains the audio direction. Song data and previews are unchanged.
- Reconciled the separate Claude checkout’s older dashboard with the live build on main and closed the superseded release task in Beads. Kept the physical device trial open.
- Added a shared tool routine, surfaced it in the startup guard, and filed complete older entries in the November archive. Next: iPad check, remaining audio gates, Join These Lines and offline practice.

## 2026-11-28 [codex] Verified live practice fixes and compared quieter plucks
- Checked public version and JavaScript. Build 2026-11-28.10 serves immediate looping on one microphone, reconnect, speaking the first note on Start and the narrow ringing-repeat guard. Physical iPad check is pending.
- Shared memory already uses the repository handoff, session hooks, Beads and private team inbox. The bundled Anthropic claude-md-management plugin audits Claude instructions and captures session lessons in CLAUDE.md. The repository has no plugin entry for it.
- Owner prefers B’s natural tails. Screened 30 takes and substituted three quieter takes from the same pitch, course and stroke. Four new private A/Bs are under Quieter recorded takes. The three strict gate outcomes are unchanged.
- Next: listen to the alternate takes and verify the four live practice changes on the iPad. Record string 2 finger 2 again if the approved downstroke needs replacement.

## 2026-11-28 [codex] Tested the same-course ringing rule
- Preserved full recorded tails, compared 200/500 ms loudness, and auditioned all six open ري takes for a stronger attack. Browser-buffer test verified the 15 ms same-course cutoff and that another course keeps ringing past one second.
- The isolated سي measured 20.7/20.6/20.6 dB harmonic-to-residual in raw/bank/render. Old cap hit while open ري was still only 7 dB below its attack. Private listening page includes the two level-matched A/Bs and the raw/bank/render comparison.
- Stronger ري + full tail/500 ms: default strict 5 dB passed أحب الليل 120/122 and حب من تحب 106/111, failed حب إيه 41/43. حب إيه passed 43/43 at 3.5 dB. One fake-mic Slowly run per song stopped at 26/30, 52/63 and 60/72 respectively for حب إيه, حب من تحب and أحب الليل. Details in oud-sound.md.
- Next: listen to the two A/Bs and, if needed, re-record string 2 finger 2 first for the remaining weak سي. Keep this a preview until the full release checks pass.

## 2026-11-28 [codex] Practice lifecycle, spoken cues and owner’s listening shortlist
- Slowly/In time loop on one stream with zero added waiting. Real-player Listen removed its added loop delay. Reconnect after a browser track interruption and speak the first note on the Start tap. Added a narrow rising-level test for a repeated note’s echo.
- Browser tests: same track across both practice loops, disconnect and reconnect, first speech call on Start, and a real soft repeat still counts while a ringing tail is ignored. Fake-mic benchmark: Player 4 26/26, Player 1 63/63, أحب الليل 72/72, حب من تحب Simple 95/95 (1 error). Physical iPad testing pending.
- Private listening page reduced to 8 tracks at the owner’s request. He likes Claude’s حب إيه with his oud and finds حب من تحب close but uneven. Kept website computer playback for those two, plus the Claude and Codex oud renders for all three.
- Candidate playback lives on codex/owner-oud-playback (88be66b). It passed two strict audio gates. The default 5 dB حب إيه gate missed ري at 8.57 and 11.53 s. The bank and measurements are private.
- Next: check the practice changes on the owner’s iPad before release. Review Claude’s one-sample-at-a-time attack-level proposal on the three strict gates.

## 2026-11-28 [claude] Three Witnesses named and standardised; tremolo takes in Record my oud (2026-11-28.10)
- Owner: "thats so good much more perfect than before ... this system is so perfect the only problem is the oud sounds
  arent really consistent ... put them in record my oud app so i do them as what you need ... name it and do a standard".
- New rule doc `docs/memory/songs-and-audio/witness-standard.md` (Three Witnesses: steps, commands, never, limits);
  pointers in AGENTS.md, the memory index and song-standard.md step 5.
- `js/record-oud.js` (Only what we need): 2 tremolo samples added, دو string 1 open and لا half-flat string 2 finger 1,
  5 s each (tags s1_open_tremolo, s2_f1_hf_tremolo); test 5 is now a COUNTED tremolo (ري, 8 strokes, three times).
  Tested: buildPlan for 6 and 5 strings (35 / 27 steps, both tremolos and test 5 present). Not tested: the page in a
  browser or on his iPhone (the tremolo step type is the one the full plan already used).
- Next: his takes arrive -> grade them (`tools/lab/oud/grade_plucks.py`), swap the 7.91 s tremolo note, blind A/B x5;
  study his 88 takes for accents, gaps, ringing, tuning drift (TODO.md); make his plucks consistent (level, noise).

## 2026-11-28 [claude] His-oud clips for all three songs; 5-10 s is the tremolo; Codex on next steps
- Owner on the Solo in his own oud: "its much better especially later at 12 and after, but only problems are seconds
  5-10". Measured: 5-10.5 s is the tremolo part (his marks 7.91, 8.69, 9.45, 10.15; 22 written notes incl. دو x4 and
  لا x5 repeats; 2.0 extra picks a second vs 1.4 later; 17 tremolo notes in the song, 12-20 strokes a second). The
  version plays single notes and repeats there; the stroke-by-stroke tremolo render was rejected earlier ("so bad").
- Rendered with his plucks (`tools/lab/oud/engine2.py`, kept plucks only; low فا = the clean memo pluck): حب إيه Main
  43 notes, gate on the render 93% at 5.0 / 95% at 3.5 (the misses 7.43 لا and 8.57 ري are the same soft notes the real
  recording has; 11.53 ري); حب من تحب Player 1 first time 111 notes, gate 99%. Clips sent (private).
- Codex (12.3k tokens) asked about 5-10 s, learning from his takes, future uploads. Advice: one continuous RECORDED
  tremolo per tremolo note (his own, right string and pitch), not strokes; from his 88 takes learn accents, gaps,
  ringing and tuning drift, tested on held-out sessions; future uploads not proven (each new player: strict gate + his
  ear); test = owner picks the recorded-tremolo version as closer in 4 of 5 blind shuffled A/Bs.
- Owner asked: consistent on future recordings? Answer given: the method is automatic and the same for every upload;
  when it names a note it was right 166/167 (songs), 107/107 (his plucks), 87/88 (his takes, second look); it names
  only part of the fast notes; it needs a clean solo oud recording; tremolo is not handled yet; not proven on an
  unseen player.
- No song or app change in this step. Next: he records tremolo on دو (string 1 open) and لا half-flat (string 2
  finger 1), 4-5 s each, phone in front; then one note swapped at 7.91 s, blind A/B x5 (pass 4 of 5).
