---
authority: reference
status: live
---
# Project log: summary first, then the last seven days

## Summary: the whole project up to 2026-12-16

Read this first. It is meant to be enough on its own; the dated entries under it hold only the last seven days. **The
complete old log, every entry unchanged, is `docs/memory/logs/archive/full-log-to-2026-12-15.md`.** Use it for deep
reference: search it by date or word, do not read it whole. If a document points to this log with an older date, look there.

### 1. What this is
Oud Coach is a free web app that teaches a beginner to play real songs on the Arabic oud. It shows each note (Arabic
name, string, finger), plays it, listens through the phone's microphone, and says plainly what was right and what to fix.
It is a static site on GitHub Pages with no build step; pushing `main` publishes it in about a minute. An iOS version of
the same code exists and can use faster on-device models for uploads. One owner uses it, a beginner, on an iPhone and
iPad. It stays in personal development until he says otherwise.

### 2. Where it stands now
- **Live build: 2026-12-23.990** (`version.json`), live since 25 December 2026: "Tighten" is said only when it is likely, and "Slowly" when the note is near (990). 989: twelve screens looked at again: what was too small, cut or uneven is mended (989). 988: Slowly gives no red mark to a right note that first sounds mixed with a ringing string (988). 987: Slowly no longer ticks a quick note that it did not hear (987). 986: In time hears a soft note that lies exactly on the beat (986). 985: the first string you pluck, far off, no longer gets its neighbour's name (985). 984: a string in tune no longer flashes "Tighten" while it rings (984). 983: "S2 · F2" is written out the first three times: "String 2 · finger 2" (983). 982: who has a 5-string oud sees a neck with 5 strings (982). 981: a phone on its side fits in Today's lesson too, and with the browser's address bar (981). 980: special words get their meaning where a beginner first meets them (980). 979: In time: after a clean round it says how many notes were right (979). 978: "Noisy room", a switch in Settings, off at first (978). 977: a string turned far too high no longer hears "Tighten" under its neighbour's name (977). 976: talk leaves no string's name behind in the tuner, with the new reader too (976). 975: Slowly no longer says "Clean take" over a note almost a half step off (975). 974: the tuner follows the string while you turn the peg (974). 973: the tuner knows which string you plucked, also on an oud that lies low (973). 972: In time remembers the speed you had reached (972). 971: Slowly gives no ✓ to a quick note that was not played (971). 970: after a round in time the app says what it heard (970). 969: the play button of a song plays with one tap (969). 968: a phone on its side shows all six strings (968). 967: the help for a blocked microphone can be read to the end (967). 966: the first lesson no longer accepts the low فا as دو (966). 965: talk and knocks no longer show a string's name in the tuner (965). 964: the tuner asks before "Loosen" when the sound fits two strings (964). 963: the tuner never says "Tighten" to a string that may be right or too high (963). 962: only talking is no longer turned into a song (962). 961: the rhythm of an upload is named only when its strokes prove it (961). 960: the x2 mark on the first note in Listen can be read (960). 959: listening to one line of a recording ends before the next line (959). 958: an ornament keeps its distance when the app corrects the key (958). 957: the ×2 and ×3 marks of an upload stand on the right notes (957). 956: learned lines stay true after "Update the notes" (956). 955: "Update the notes" keeps your corrections (955). 954: a short upload says "Possible" beside its maqam (954). 953: In time says "Clean!" only when every note was right, and names the note that was not (953). 952: the tuner asks which note string 5 is before it gives a command (952). 951: the tuner no longer keeps an old "Tighten" on a string that is now too high (951). 950: the finger dot glides, and In time gives a calm run-up before every new round (950). 949: the six songs: shorter lines that end at rests, and 14 corrected notes (949). 948: an uploaded song's maqam is called sure only when two separate checks agree (948). 947: three new ear exercises (947). 946: Count to eight ticks three times before it starts again (946). 945: the app listens in the tuning that is set (945). 944: a finished song that could not be saved is never lost (944). 943: 942 with a calmer lesson screen (943). 942: 941 plus S1 · F1 under every note (942). 941: 940 plus safer, faster uploads (941). 940: 939 plus the count to eight in Practice (940). 939: 937 plus names, strings and finger places that agree on every screen (938) and six new songs in place of the four older ones (939). 937, live since 23 December 2026: 934 plus uploads that show a tremolo only when it was played (935), a tuner that keeps a fading string's name (936) and tremolos that no longer swallow the notes before them (937). Every version and its way back: `docs/memory/logs/versions.md`. Before it: 928 (restore/before-929, a git tag; emptied line, Listen's line, safe start), 927 (restore/before-928, a git tag; the tuner fix), 926 (restore/before-927, a git tag; the new look), 925 (restore/before-926, a git tag; keeps saved uploads on a full phone), 924, 923, 922, 921, 920, 919, 918, 917, 916, 915, 914, 913, 912, 911, 910, 909, 908, 2026-12-14.4.
- **Builds 2026-12-14.1 to .4 (Antigravity, 15 December) have no dated entry below, and `STATE.md` does not know them.** They
  remove more echo and extra notes from uploads, guard the maqam and tremolos, and add a check by the iOS model.
  Antigravity reports: 111 of 111 unit tests, tremolo exam 33 of 34, and no true note lost on the 72 dev clips.
- **Known fault in .4, by its own audit:** on متشابهة بالدور it lost 2 right notes (89 to 87 of 90) and 2 of 3 tremolos (فا at
  about 7 to 8 s, ري at about 16 s), while extra main notes fell from about 7 to 4. The full exam cards for .4 are still to run.
- The audit, open upload issues and upload guide are private: the upload-feedback folder and the active
  handoff folder, both in the team's Support State folder.
- **Last fully logged build: 2026-12-13.28** (Claude, 14 December).
- Five commits of 15 December about prompting (prompt standard, keywords, code words) are on the local `main`, not pushed.
- **Nothing is confirmed on the owner's iPhone** unless an entry says so. Most tests run in Chromium on the Mac.

### 3. What the app does today
- **Three tabs:** Today (the next step), Songs, Practice. Tune is a tool, not a tab.
- **A lesson has four steps:** Listen, Slowly (waits for each note), In time (count-in, score), By ear. Practice is
  hands-free: lines loop and move on by themselves. A stuck note plays itself. Wrong notes wait 0.3 s before they count.
  Below full speed, In time follows the player's own tempo. After a take there are three checks: spacing, timing, phrase.
- **Songs:** حب إيه, أحب الليل والسهرة, حب من تحب, متشابهة بالدور (Motashabiha, added from the owner's chart without the gate, by
  his instruction), maqam scales, drills and warm-ups. The main version of حب إيه is Player 4; the owner called it
  perfect, so ask before changing it.
- **Upload:** the owner gives a recording and the app writes its notes, finds the maqam, shows how sure it is, and makes a
  lesson. Afterwards he can hear it, move it higher or lower, name it, and practise it. A Simple version keeps the
  rhythm with fewer notes. Ornaments are stored on their main note, and lessons judge the main note only.
- **Tuner:** green within 3 cents on the settled note, string by string, with an octave check and A = 410 to 440.
- **Sound:** the owner's own plucks with a small wooden body and no room echo (OUD_NATURAL v4). "V3 Studio Oud" exists
  behind a switch and is off.
- **Other:** note sheet as a picture, offline use, a risha trainer, a clean 9:16 view for recording videos.
- **Look:** dark, cream, a touch of gold. Movement belongs to the music only: the playing note, its string, the finger.
  Buttons and menus get a quiet tint.

### 4. How accurate the upload is
The first three rows are from before builds 2026-12-14.1 to .4; their full cards have not been run on .4 yet.

| Test | Result | Build |
|---|---|---|
| Made recordings, right notes | 96.7 % | 2026-12-13.5 |
| Real recordings, right notes | 92.6 % | 2026-12-13.5 |
| The owner's own takes | 76.4 % | 2026-12-13.5 |
| Tremolo exam, strict | 34 of 34 | 2026-12-18.908 (33 of 34 on 2026-12-14.4) |

His target: 95 to 96 right notes in 100, and at least 90 on any recording. Changes are judged by the exam
(`tools/lab/exam/README.md`) and then by his ear on notes-alone samples.

### 5. How we got here
- **21 to 25 November:** first app, tuner, guided path, risha trainer, and first songs. Upload was postponed.
- **26 to 29 November:** song pipeline and the gate fixed as a standard. حب إيه was rebuilt and approved. "My oud" sound.
  Upload started as a Mac pilot, then moved into the browser.
- **30 November to 5 December:** the upload's hard problems: octaves, ringing strings, tuned-down recordings,
  tremolos, soft notes. Built an exam with a sealed half, and The Ear, a second reader that renames and adds notes.
- **6 to 8 December:** redesign of the main screens, two paths (notes or by ear), live-listening guards, smoother tremolos.
- **10 and 11 December:** almost 90 small builds: hands-free practice, tuner, a teacher's method (line sheet, marked neck,
  three checks), short takes read in tune, safety fixes, four code reviews.
- **12 December:** one builder per area (menus, design, songs, tuner, sound, motion, teaching, By ear), then critics.
- **13 and 14 December:** ornaments in lessons, extra notes removed, recognisable Simple version, sound v4, note sheet,
  a guided "Your song is ready" page, iOS models for uploads.
- **15 December:** four upload builds (2026-12-14.1 to .4); the prompt standard, keywords and 18 code words.

### 6. Settled: do not reopen without new evidence
Full list with reasons: `docs/memory/core/decisions.md`.
- Song data is measured from a recording, never guessed or edited by hand, and passes the gate.
- A note counts only if the sound gets louder at that moment. A ringing string is not a new note.
- An unsure note is neither kept nor removed by a guess. "Sure" is never raised by loosening its test.
- A fix must work for every recording, not only for the clip that showed the fault.
- Rejected on evidence: writing tremolos stroke by stroke, guessed in-between notes, tightening the timing, choosing octaves
  from neighbouring notes, more rules on the readers' vote, loosening the onset bar to find more strokes.
- Uploads have Keep / Remove buttons for unsure notes (since 2026-12-11.68). An older decision against them was reversed:
  do not remove them. Unsure notes are still left out by default.
- A soft beat under In time below 80 % speed is wanted; an earlier rejection of clicks was reversed on 12 December.

### 7. Open work, most important first
0. **Build 2026-12-18.908 is live but has not been tried on the owner's iPhone** (mic, playback, home-screen install, a long upload). That check comes first.
1. Bring back the 2 notes and 2 tremolos that .4 lost on متشابهة بالدور, keeping its cleaner extras. (18 December: the reader alone gives 86 of 90 and no tremolo span on both .4 and 908; the "87 and lost tremolos" count could not be reproduced and was probably taken after The Ear on the page.) Run and save the full
   exam cards for .4, and write its missing entry here and in `STATE.md`.
2. **Long uploads stop at about 50 % on the owner's iPhone.** Measured 18 December (branch, not live): the bar passes 50 %
   inside The Ear, after the reader has finished (5 min on the Mac: reader 355 s of 493 s; peak 554 MiB). Now on the branch:
   UPLOAD_RESUME (a stopped upload goes on from its last finished step when he chooses the same file again; same notes) and
   READ_MEMO (the reader 7 to 20 % faster, identical results). Still open: why the phone stops (time or memory; only his
   iPhone can show it), and a faster CREPE / pyin, which would change numbers and needs the dev exam.
3. The owner tries the app on his iPhone: uploads, note-sheet sharing, hands-free loop, tuner pairs, the iOS build.
4. The audit's items 7 to 13, recheck item RC10, and one wrong label (a natural or flat Mi is always named half-flat).
5. His wish list in `TODO.md`: tremolos, fast second strokes, live listening not fooled by voices and knocks, uploads with
   drums or speech, and a check of how good an oud sounds.
6. Small layout faults: a tall note name overlaps the hint at 390 x 844; whole-song Listen is 47 px too tall at 375 x 667.
7. Before the site is shared with anyone: remove the players' recordings from `media/`.

Waiting for the owner's answer: the questions at the top of `STATE.md`.

### 8. How the work is done
- **Who:** Claude (songs, lessons, documents), Antigravity (upload, sound, listening by ear), Codex (second opinion and
  coordination). They leave dated notes in the team's `Messages` folder.
- **Rules:** `AGENTS.md`. The important ones: test before showing and say what was not tested; small commits; one owner per
  file; every release raises the build number in two places; no private details, keys or private recordings in this repo.
- **With the owner:** plain, short words; samples to hear or see instead of descriptions; short tests; long tests only when
  he asks. He works from a phone and judges by ear.
- **Usage:** stop at 80 % of the weekly limit, release only what passes, and write the state down.

### 9. Keeping this page true
- Update sections 2, 4 and 7 in the same step as the new log entry. Change the others only when they become wrong.
- Once a week, entries older than seven days leave this page. Entries up to 2026-12-15 are already in the full old log;
  copy newer ones, unchanged, to a new file in `docs/memory/logs/archive/` before removing them here.
- If this summary and a dated entry disagree, the newer entry is right: correct the summary.

---

# The last seven days (newest first)

### 2026-12-26 (16:36) [claude] Standing rule 8: old rules may be replaced, skills and styles never removed
The owner: "if you replace some of the stuff, it's fine, if you made it better ... I don't want it to be overcrowded and old rules in the
files that the AI will read ... but never remove any skill." Point 8 of `docs/memory/core/standing-rules.md` said the opposite for sentences;
now: skills, styles, tools and the "Running" words are only added; a rule or sentence may be replaced by a better one when sure, unsure ones
are parked and checked. Checked: `tools/check_docs.py` OK. No app file touched. Next: nothing here.

### 2026-12-26 (14:35) [claude] The "Running:" line: as many words as really contribute, no fixed number
- The owner counted with their eye that nearly always the same two words ran. Counted over one long chat: 27 different words, two of them on almost half of all first lines; more had been used and not named.
- `tools/guard/agent_guard.py` (the text shown with each message) and `docs/memory/core/word-map.md`: "up to 3" became "as many as really contribute"; the ways inside and the skills one opens are named too; a word stands there only if it changes the work. No word was taken out.
- Tested: 21 of 21 unit tests for words and design words, the hook shows the new line, `tools/check_docs.py` OK. No app file changed.

### 2026-12-26 (13:25) [claude] Two standing rules said more exactly: add and never remove, and prove it before saying it
- The owner found that something they had asked for was taken out after a chat was shortened, and that "the same as before" was said without a full check.
- `docs/memory/core/standing-rules.md`: rule 7 (a claim only after its check was run in the same turn; a summary is no proof) and rule 8 (add, do not remove; a judge's mark never removes what they asked for). No rule was taken out.
- Tested: unit tests for code words, design words and asking 23 of 23, `tools/check_docs.py` OK. No app file changed.
- Next: nothing here; the general skills have their own private version history.

### 2026-12-26 (00:54) [claude] Briefs: four places where a wish slips through, limits said again at the end
- Changed: `docs/memory/core/prompt-standard.md` (LIMITS AGAIN line, four checks), `docs/memory/core/code-words.md` (note: more phrases tried
  and thrown out). No app code, no detection code changed.
- Tested: 25 word tests and `tools/check_docs.py`. Briefs marked blind: 140 of 160 before, 151 after (two messages, a weak model: small test).
- Not done: "push it, ah wait no" still gives a PUBLISH hint; that belongs in `tools/guard/agent_guard.py`.
- Next: nothing needed; add a phrase only when a real message was misunderstood.

### 2026-12-25 (16:45) [claude] Build 2026-12-23.990 is LIVE: "Tighten" is said only when it is likely, and "Slowly" when the note is near
- A softly plucked high string was sometimes read an octave or two lower, and a string that was already in tune heard "Tighten", 70 to 490 cents. Now, without a tapped peg, a string that is very far off, or was in tune and suddenly seems much too low, hears "Too low. Is this string 6? Tap its peg". While a peg is turned and the string is nearly there, the word is "Slowly". Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (16:38) [claude] Build 2026-12-23.989 is LIVE: twelve screens looked at again: what was too small, cut or uneven is mended
- In time, string and finger of the note that is due now were the smallest words on the screen; they are larger. Long song names are no longer cut. On small phones string 1 stands free above Stop. What is chosen has the same light ring everywhere. Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (16:05) [claude] Build 2026-12-23.988 is LIVE: Slowly gives no red mark to a right note that first sounds mixed with a ringing string
- A right دو plucked while صول still rings was first heard as a mix of both, and 0.18 seconds later right. The red mark came all the same. Now the correction takes it away; there is no tick either, and the lesson waits for the next pluck. Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (16:00) [claude] The night rule: what the owner notices comes first (no build, no app file)
- The night of 24 to 25 December was reviewed: 28 builds, careful and honestly recorded, but mostly repairs one rarely meets; the upload notes and the look of the screens did not move, and about 2 h 40 of 9 h 15 were spent waiting for the usage limit.
- `docs/memory/core/code-words.md`, NIGHT SHIFT: at most 3 yes or no questions in the good-night reply; first goal is one thing the owner asked for most and will see or hear; no area more than a third of the builds; a critic and one refined busy screen every night; long Mac-only tests before a usage pause; the report begins with what is noticed and what did not move.
- The section is shorter than before (2,373 characters): agents were shown only the first 2,600 of each word, so its last steps were cut off. New test `tools/ci/unit/words-fit.test.mjs` guards that for every word.
- Added 16:10 after the owner read the review ("I was imagining very big updates and very nice stuff"): every night has one big thing, half of the night, built whole behind a switch that is off when it is a new look, and shown in the morning.
- Not tried in a real night yet. Next: the lead uses it at the next "I am going to sleep".

### 2026-12-25 (15:48) [claude] Build 2026-12-23.987 is LIVE: Slowly no longer ticks a quick note that it did not hear
- When a quick note was not heard but the next one was, the lesson went on and gave both a tick, then "Clean take, All 5 notes right", also when another note was played there. The lesson still goes on and the run still counts; the card has no tick, and the result says "4 of 5 notes heard, دو not heard · it is quick". Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (15:34) [claude] Build 2026-12-23.986 is LIVE: In time hears a soft note that lies exactly on the beat
- With the beat on (under 80 % speed), a softly plucked note exactly on the beat was "not heard": the app left out every weak sound near a tick, because the tick from the phone's own speaker can wake a ringing string. Now such a note counts when it was plucked and its tone did not ring just before. Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (13:19) [claude] Build 2026-12-23.985 is LIVE: the first string you pluck, far off, no longer gets its neighbour's name
- String 5 a half step too high sounds exactly like string 4 a half step too low. As the very first pluck it heard "String 4 is 101 cents low". Now: "String 4 too low, or string 5 too high", and the next string tells which. The question about the whole oud says "tuned higher" when it is higher. Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (13:14) [claude] Build 2026-12-23.984 is LIVE: a string in tune no longer flashes "Tighten" while it rings
- A ringing string sinks by 4 to 9 cents for a moment by itself, and the tuner then said "Tighten" for 0.03 to 0.4 seconds to a string that was right. Within one pluck a string that was in tune now stays so while the dip is under 10 cents and shorter than 0.6 seconds. Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (12:49) [claude] Build 2026-12-23.983 is LIVE: "S2 · F2" is written out the first three times: "String 2 · finger 2"
- Nobody told a beginner what S and F mean in a lesson. The first three times a lesson is opened, the line under the note says "String 2 · finger 2"; after that "S2 · F2" as before. No line is added. Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (12:44) [claude] Build 2026-12-23.982 is LIVE: who has a 5-string oud sees a neck with 5 strings
- Whoever answered "5 strings" saw six numbered strings on the neck in every lesson; only the tuner was right. Now the neck has five, and every string keeps its place. Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (12:37) [claude] Build 2026-12-23.981 is LIVE: a phone on its side fits in Today's lesson too, and with the browser's address bar
- Build 968 put all strings above the Stop bar, but not everywhere: in Today's lesson the line "Next" still lay under it, and on low screens string 1 too. Now nothing lies under the bar and nothing has to be scrolled. Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (11:40) [claude] Build 2026-12-23.980 is LIVE: special words get their meaning where a beginner first meets them
- A reviewer counted 15 words that nobody explains. Now: "Risha = pick" and "Oud scales" on the Practice tiles, "Open = no finger on it" in the tuner before the first pluck, "Held note" instead of "Drone", "Make up a tune" under Taqsim. The scales are called Maqamat on Today as on Practice (one name, not two). Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (11:29) [claude] Build 2026-12-23.979 is LIVE: In time: after a clean round it says how many notes were right
- With Loop on, a clean round said only "Clean! Faster: 60%". Now "Clean! 7 of 7 · Faster: 60%", or "Good! 6 of 7 · Faster: 60%". Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (11:08) [claude] Build 2026-12-23.978 is LIVE: "Noisy room", a switch in Settings, off at first
- For playing near a television, a fan, talk or a second oud: with the switch on, Slowly listens for the strings under the noise. The owner said yes on 25 December. Off, nothing changes. Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (11:05) [claude] Build 2026-12-23.977 is LIVE: a string turned far too high no longer hears "Tighten" under its neighbour's name
- When the other strings are in tune and one is 3.3 to 4.2 half steps too high, it sounds like its neighbour, low, and heard "Tighten" under that name. Now the tuner says "Too low" with the hint "If it is string 4, it is too high", and gives no order. Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (10:19) [claude] Build 2026-12-23.976 is LIVE: talk leaves no string's name behind in the tuner, with the new reader too
- Since build 973 a sentence spoken near the tuner flashed a string's name again, and one clear moment of talk came back with every sentence after it ("String 2 is 158 cents low"). The new reader did not start the clock of a name, and an old reading stood in for any later sound of that string. Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (10:17) [claude] Build 2026-12-23.975 is LIVE: Slowly no longer says "Clean take" over a note almost a half step off
- سي♮ played for دو was taken for "سي♭ again" (99 cents off), and the line ended "Clean take". The note before now has to be nearer than 60 cents, or the very place you plucked just before. An open string plucked before the first note is named ("Heard دو · play سي♭"), still without counting as a mistake. Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (10:15) [claude] Build 2026-12-23.974 is LIVE: the tuner follows the string while you turn the peg
- The number was the middle of the last second, so "Tighten" stood up to 0.8 s after the string had passed its note, and for good when the sound died first. Now the newest readings count as soon as the pitch moves, no order is left when the sound is gone ("Pluck it once more"), and a tick waits until the pitch stands still. Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (10:12) [claude] Build 2026-12-23.973 is LIVE: the tuner knows which string you plucked, also on an oud that lies low
- A pluck now belongs to the string that is new in the sound, not to one that still rings, and the tuner remembers how the strings heard so far stand. So an oud that lies low as a whole is named right, and it asks less: under 50 cents there is no "Which string is it?" any more, but "Too low" and "If it is string 5, it is too high", without an order. Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (08:58) [claude] Build 2026-12-23.972 is LIVE: In time remembers the speed you had reached
- After a clean round at 50 % the loop goes on at 60 %, but after closing the app In time offered 50 % again: only a round at 80 % or more was read as passed. Now it opens where your last clean round had led. Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (07:11) [claude] Build 2026-12-23.971 is LIVE: Slowly gives no ✓ to a quick note that was not played
- In Slowly a quick note is passed over when the pick fits the note after it, so the lesson never waits for the microphone. A wrong سي♮ for a quick ري fitted the سي♭ after it (99 cents off), and ري got a ✓. The next note must now be nearer than 60 cents. Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (07:08) [claude] Build 2026-12-23.970 is LIVE: after a round in time the app says what it heard
- In time with Loop on said only "Watch دو", whether the note was wrong or not heard, and nothing at all after a silent round. Now: "Heard ري · play دو", "دو not heard", or "Nothing heard · move closer". Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (07:06) [claude] Build 2026-12-23.969 is LIVE: the play button of a song plays with one tap
- On the page of a song without a recording the round play button opened Listen and stayed silent; only a second tap played. Now the first tap plays, and one more tap stops. Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (07:04) [claude] Build 2026-12-23.968 is LIVE: a phone on its side shows all six strings
- With the phone turned, strings 1 and 2 lay under the Stop bar in Slowly and In time, and the note asked for in the first lesson is string 1. The neck is now only as large as the room above the bar. Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (07:02) [claude] Build 2026-12-23.967 is LIVE: the help for a blocked microphone can be read to the end
- In the tuner both help lines ended in "…" on a phone, just before the word "Allow". They now take two lines, and no line begins with an arrow. Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (07:00) [claude] Build 2026-12-23.966 is LIVE: the first lesson no longer accepts the low فا as دو
- In the first lesson ("Open strings", Slowly) the low string فا (6), plucked alone, got "Right: دو". It lies an octave and a fifth under دو, one of the misreadings of a phone microphone that count as right. In a line of nothing but open strings a loud, clear pluck at the pitch of one of your own low strings is now that string: "Heard فا · play دو". Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (06:57) [claude] Build 2026-12-23.965 is LIVE: talk and knocks no longer show a string's name in the tuner
- Talking or knocking near the tuner flashed a string's name, note and cents; a knock left them there for 2 seconds. A name now waits until the sound has settled (0.2 s). Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (06:55) [claude] Build 2026-12-23.964 is LIVE: the tuner asks before "Loosen" when the sound fits two strings
- String 4 a half step too low sounds exactly like string 5 a half step too high, and heard "String 5, Loosen". Now the app asks "Which string is it?" and a tap on the peg answers. Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (06:45) [claude] Build 2026-12-23.963 is LIVE: the tuner never says "Tighten" to a string that may be right or too high
- Four ways were left in which a string that is right or already too high heard "Tighten"; following that can snap it. They are gone. Checks and limits: `STATE.md`. Xcode copy synced.
### 2026-12-25 (06:55) [claude] Design guide: make first, fresh eyes, then the rules (no build, no app file)
`docs/memory/teaching-and-ui/brand-and-posts.md` (logo, brand, post, film; not the app's screens) got part 0: three independent ideas with different starting points, a fresh pick, two critics, then the rules as a check. Reason: ten blind trials on made-up jobs. Reading many rules first made the work no better; this way won 3 of 5. Better, not proven; the owner's choice counts more. Also: letters chosen for the subject, a changed letter is read by a stranger, one thing leads a movement. Tested: check_docs and the unit tests of the guard and the code words. Not tried on a real job. Next: the owner compares the pictures; the verdicts go into the design skill on the team's Mac.

### 2026-12-25 (06:27) [claude] Build 2026-12-23.962 is LIVE: only talking is no longer turned into a song
- When an upload holds only a talking voice, the app says that it does not sound like solo oud. Before, it said "Your song is ready" with 60 to 90 notes. Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (04:20) [claude] Build 2026-12-23.961 is LIVE: the rhythm of an upload is named only when its strokes prove it
- In an upload, "Rhythm: عربي" is said only when the order of long and short strokes and the soft up stroke fit; else the app describes what it hears ("4 strokes a round") or says nothing. Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (02:47) [claude] Build 2026-12-23.960 is LIVE: the x2 mark on the first note in Listen can be read
- In Listen, before you press Play, the first note is lit cream; its small ×2 mark was cream too and could not be seen. Now it is dark. Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (02:38) [claude] Build 2026-12-23.959 is LIVE: listening to one line of a recording ends before the next line
- In an upload, Listen on one line with the real recording stops before the next line's first note and starts after the note before it. Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (02:36) [claude] Build 2026-12-23.958 is LIVE: an ornament keeps its distance when the app corrects the key
- When the app moves a whole upload to the right key, the small ornament notes move with it. Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (02:31) [claude] Build 2026-12-23.957 is LIVE: the ×2 and ×3 marks of an upload stand on the right notes
- In a newly read or updated upload, the same note played again is one card with ×2, ×3 ..., and a note after another note never carries that mark. Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (02:26) [claude] Build 2026-12-23.956 is LIVE: learned lines stay true after "Update the notes"
- When an upload's notes are updated and its lines are cut in other places, the ticks go with the notes. A new line shows learned only when all of it was learned; a line learned in part shows as begun. Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (02:18) [claude] Build 2026-12-23.955 is LIVE: "Update the notes" keeps your corrections
- A note you removed, kept or renamed in an upload stays that way when you update its notes, and when you move the song on the upload screen. Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (02:15) [claude] Build 2026-12-23.954 is LIVE: a short upload says "Possible" beside its maqam
- Uploads with fewer than 12 sure notes: "Possible Bayati" instead of "Bayati", in the list, on the song page, on the note sheet and in the ear exercises. Songs already saved too. Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (02:35) [claude] Design guide, second version, from the owner's nine videos (no app file changed)
- `docs/memory/teaching-and-ui/design-words.md`: a tool screen is judged apart from a show page; one signature move (the string, proposed); 20 signs of AI; which small movements fit where; backgrounds only from the oud; all states are drawn.
- `tools/guard/agent_guard.py`: one design line goes with every message as a question, so the agent decides by meaning. A list of phrases missed 7 of 24. The words an agent sees for 136 test messages are the same as before.
- Tried on the Tuner, "really good design, minimal, not flat", second version against the first: both blind judges took the second (65 %, 62 %). Small trials, stills only; the owner has not judged yet.
- New: `docs/memory/teaching-and-ui/brand-and-posts.md` for logos, brands, posts and posters, from the owner's second lot of references; the private references are sorted by job. Not tried on a real job.
- The deep, general version is the skill `design-kit` (outside this repo); `docs/memory/teaching-and-ui/design-words.md` and the design line of `tools/guard/agent_guard.py` point to it. 604 unit tests pass, 136 keyword messages unchanged.
- Next: the owner chooses a Practice and a Tuner look; only then build, behind a switch.

### 2026-12-25 (02:20) [claude] Design words and critic scores: "simple" and "professional" become exact changes (no app file changed)
- `docs/memory/teaching-and-ui/design-words.md`: the owner's words as exact work, good against bad, movement, how to build. Comes by itself with every message about design (Claude and Codex) and must be read before style.css, tuner.css or index.html is edited.
- `docs/memory/teaching-and-ui/critic-standard.md` + `tools/guard/critic.py`: eight areas, ten measures each; the critic only measures, the tool counts and refuses hints. First form (1, half, 0) failed: real 0.6, spoiled 0.0. Now: real screens 6.4 and 6.6, spoiled copy 3.3.
- Tried: one blind pair for the design page (both judges chose the one made with it). Unit tests pass. Not tried: the other seven areas, Codex itself, the owner's taste.
- Next: the owner chooses between the two Practice designs or neither; the first critic round of each other area is also a trial of its measures.

### 2026-12-25 (02:06) [claude] Build 2026-12-23.953 is LIVE: In time says "Clean!" only when every note was right, and names the note that was not
- In time with Loop on: a round with a wrong note no longer says "Clean! Faster: 70%". It says "Watch ري · Faster: 70%", "لا not heard" or "دو a little low". Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (01:58) [claude] Build 2026-12-23.952 is LIVE: the tuner asks which note string 5 is before it gives a command
- Tuner, 5-string oud: when nobody has said how string 5 is tuned and it sounds low, a short question comes instead of "Tighten". The answer is kept. Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (01:54) [claude] Build 2026-12-23.951 is LIVE: the tuner no longer keeps an old "Tighten" on a string that is now too high
- Tuner: when a string was too low and the next pluck is too high, the old word "Tighten" goes away at once and the tuner listens until the new pluck is read. Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (01:50) [claude] Build 2026-12-23.950 is LIVE: the finger dot glides, and In time gives a calm run-up before every new round
- Lessons: one finger dot that glides from place to place in Listen, Slowly and In time. In time: a new round starts with an empty lane and the first note comes from the far edge. Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (01:44) [claude] Build 2026-12-23.949 is LIVE: the six songs: shorter lines that end at rests, and 14 corrected notes
- The six songs have 190 short lines instead of 123, each 3 to 12 notes; 14 notes corrected by measurement; practice progress is kept. Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-25 (thirteenth) [claude] A gauntlet loop starts with its measure and a baseline (no app change, build 948)
- Why: the owner wants every round judged by a reference or a measurement that fits the job, so that a change is a real gain and ruins nothing. `docs/memory/core/code-words.md`, GAUNTLET LOOP step 1. Not tested in a real night.

### 2026-12-25 (twelfth) [claude] A finished list does not end the night; the newest line of a long night page always comes back (no app change, build 948)
- Why: the owner wants it to go on finding faults and refining until they say stop, each change with its own version, way back and on/off switch.
- `docs/memory/core/code-words.md` (NIGHT SHIFT, step 1), `tools/guard/agent_guard.py` (`short_page`: a page over 5,000 characters lost its end, "Where I am"). Test extended, older file kept in
  `tools/old-tests/`. Not tested: a whole real night.
- The night page and word tests failed when two chats ran them at the same moment (shared state file, repeated 4 of 6): each run has its own file now.

### 2026-12-25 (eleventh) [claude] Looking at the night page no longer takes the night from the chat that runs it (no app change, build 948)
- My own fault from the ninth entry: a status check with `2>/dev/null` counted as writing the page, so the inspection chat became the night's chat at 01:35 for a few minutes and the real one
  lost its hold. Given back by hand; `night_by_shell` in `tools/guard/agent_guard.py` now ignores such commands and never takes a night claimed in the last 14 hours. Test extended, older file kept.

### 2026-12-25 (tenth) [claude] The way every night job goes is permanent and comes back at every wake-up (no app change, build 948)
- Why: the owner feared the keywords given at the start of the night are forgotten by morning, and asked to have them in the project files. They stood only on one night's page.
- `docs/memory/core/code-words.md` (NIGHT SHIFT) and `tools/guard/agent_guard.py` (each wake-up). Older test file kept in `tools/old-tests/`. Not tested: a whole real night.

### 2026-12-25 (tenth) [claude] Handoff for a new chat; build 949's fault is bigger than the release check showed (no app change, build 948)
- Build 949 (six songs in shorter lines) is not ready: moving saved progress to the new lines keeps only 182 of 335 lines practised alone, finished ones too; `lessonEvidence` is not moved at all. Measured by moving each old line's progress alone with `phraseMove` and `moveTicks` of branch claude/release-949.
- A fresh reader checked the handoff and found mistakes in it; they are corrected. Not tested: the proposed mend. No app file was changed.
- Next: when the owner says go, mend 949 as the handoff's section 5 says, run the release checks, publish.

### 2026-12-25 (ninth) [claude] The night locks in however the page is switched on, and each job gets its method without the owner (no app change, build 948)
- Why: "will they fire automatically when I'm not there". A dry run showed that a chat which edits HANDOVER/TONIGHT.md with a shell command was not held as the night's chat: it could have stopped early.
- `tools/guard/agent_guard.py`: a shell edit counts too; when the page is READY and the owner says it, the chat is told to switch it on; at each wake-up it must choose a method for the next goal and write it on the page.
- Tested: unit tests (older file kept in `tools/old-tests/`) and a dry run of a night. Not tested: a whole real night, the wake-ups after a usage limit.

### 2026-12-25 (eighth) [claude] A question about a job gets an answer and does not start the job (no app change, build 948)
- Why: the owner asked "should I ask for a handoff or no?" and the whole job started. Cause: naming a word sent all its steps with "do every step", and "should I switch chat" stood in the
  map as a reason to start HANDOVER.
- Now `tools/guard/agent_guard.py` (`only_asked`) sees "should I ...", "do I need to ...", "what is <word>" and says: answer, start nothing, offer it. Words whose work is the answer (GO / NO-GO,
  PULSE CHECK, PUNCH LIST ...) still run. Rule and reason: `docs/memory/core/word-map.md`.
- Tested: new unit test, the 136 invented messages and the owner's 31 past "should I" sentences; the first form was too wide and was narrowed. Two old test lines expected the old way (old file kept in
  `tools/old-tests/`). Not tested: a real new chat, Codex.

### 2026-12-25 (seventh) [claude] The explanations under "Running:" are at most 10 everyday words (no app change, build 948)
- Why: "it shouldn't get too long ... very basic and simple, telling me what does it do". All 39 sentences in `docs/memory/core/word-map.md` shortened; `tools/guard/agent_guard.py` asks for no more; a test counts the words.
- The older test file is kept in `tools/old-tests/`. Not tested: a real new chat, Codex.

### 2026-12-25 (sixth) [claude] The owner sees every word that runs, each with a small explanation (no app change, build 948)
- Why: "list them, so even a small explanation what this does, so that I can actually know these words".
- `docs/memory/core/word-map.md`: a new column, what each main word does in everyday words, and how to tell the owner. `tools/guard/agent_guard.py` asks for the list under the "Running:" line,
  also the ways inside; the same words as before are not explained again. `tools/guard/word_guess.py show` gives the sentence.
- Tested: all unit tests (the older test file is kept in `tools/old-tests/`), one practice job by a fresh helper. Not tested: a real new chat, Codex.

### 2026-12-25 (fifth) [claude] The words are in layers: 39 doors, 93 inside them, 15 for when the agent is stuck (no app change, build 948)
- Why: the owner wants it to choose smartly, run several words at once, and stay good when words are added. Two other-AI reviews were checked first; what held was used.
- New: `docs/memory/core/word-map.md` (one home per word, "Use when", "Not when", night or not, how to choose, how to add one). `docs/memory/core/code-words.md`: MIC CHECK,
  SONG CHECK, ANSWER CHECK, ROLLBACK, PUBLISH, SYNC IPHONE; CHECK FIRST and PARK IT start by themselves. `tools/guard/word_guess.py show "<WORD>"` gives steps and ways inside.
- Mended in `tools/guard/agent_guard.py`: a phrase that ends in `*` never matched ("codex said ..."); the start text was over the app's limit, so new chats saw only its first 2,000 characters;
  the first message of a chat brought every unread note (31,000 characters) and pushed the words out: now the words come first and only the 3 newest notes;
  clashing phrases ("did you stop", "send it", "one by one"); an "ok" or "thanks" gets no list. Up to 3 words instead of 2.
- `docs/memory/core/standing-rules.md`: rule 1 names the week's 90 % as the only stop; rule 13: what is noticed during a job goes on the list.
- Measured: see "How far this can be trusted" in `docs/memory/core/code-words.md`. Blind on 70 real messages: 52 right before, 64 now, none wrong.
- Tests: both changed test files kept in `tools/old-tests/` (new output text, new layers); eight new ones, a word without a home fails.
- Not tested: a real new chat in the app, a real night, Codex. Way back: tag `before-layers-1225` (local), commit b175dbeb.
- Next: the owner's use. A wrong word: `python3 tools/guard/word_guess.py add "<message>" "<WORD>"`.

### 2026-12-25 (fourth) [claude] A new feature starts with questions in detail; three more words; his message is split first (no app change, build 948)
- Changed: `docs/memory/core/code-words.md` (new: NEW FEATURE with the detailed questions, EAR REPORT, PULSE CHECK, CHECK THE CLAIMS), `tools/guard/agent_guard.py`
  (split his message into its wishes and questions first; from his Pro Prompting project), `docs/memory/core/standing-rules.md` (a new feature may take more than 3 questions).
- Measured on unseen messages: feature requests among the 4 guesses 59 of 77. A fresh agent choosing by meaning, third sample: 31 of 40 (feature requests 9 of 10);
  the second sample's 35 of 40 was on the lucky side, so about 8 in 10. It still names something on 14 of 20 messages that need nothing.
- Tried, not kept: splitting the message inside the detector gave only 0 to 2 points.
- Tested: all unit tests. Not tested: a real feature talk, Codex.

### 2026-12-25 (third) [claude] The words are learned from the owner's messages; a loop is not dropped; usage plan and oud wishes are rules (no app change, build 948)
- Changed: `tools/guard/word_guess.py` (new: learns from judged messages; those and the model stay in the private team folder), `tools/guard/agent_guard.py`
  (the "Running:" word is read back from the chat itself, its steps return after a chat was shortened, a loop is asked about once after each message),
  `docs/memory/core/standing-rules.md` (points 20 to 37: usage plan, oud wishes), `docs/memory/core/code-words.md` (disliking a design starts REFERENCE HUNT).
- Measured on messages not learned from: phrases alone 40 %, phrases plus up to 4 guesses 70 % had a right word among them. A fresh agent choosing from
  them had the judge's word in 35 of 40 (23 of 40 before, other messages) and named something on 13 of 20 that need nothing. The shipped version learned from all 1,422.
- Teach it when a guess was wrong: `python3 tools/guard/word_guess.py add "<message>" "WORD"`.
- Tested: all unit tests; each message costs about 0.2 s. Not tested: a real night, Codex.

### 2026-12-25 (later) [claude] The night does not forget; what he repeats is a rule; the words are heard better (no app change, still build 948)
- Changed: `tools/guard/agent_guard.py`: the night page (HANDOVER/TONIGHT.md in the team folder) is shown again after a chat was shortened, and the
  night's chat is not let go while goals are open (at most 3 times without a change, or when it writes what it waits for). At each start:
  `docs/memory/core/standing-rules.md` (new) and the list of words the agent starts itself, loops included. Looser phrases in `docs/memory/core/code-words.md`.
- Measured on 1,422 of his messages, judged by a reader who did not see the detector. On the half it had not learned from, phrases alone found a
  right word in 39 % of the messages that need one (11 % before). Then the second half was added too, so there is no unseen score for the final list.
  An agent choosing by meaning, 40 unseen messages: something useful named in 37, the judge's own word in 23; on 20 that need nothing it named something in 11.
- Tested: all unit tests, the night page with made-up nights. Not tested: a real night, and Codex (needs his `/hooks` yes once).
- Also: the fresh review of the app is done, nothing fixed; the list is in the team's handover of 25 December.
- Next: start the night from HANDOVER/TONIGHT.md, goal 1.

### 2026-12-25 [claude] He talks normally; each reply says what runs (no app change, still build 948)
- Changed: `tools/guard/agent-protocols.md` (his file of working methods, every word kept; our own words win), `tools/guard/agent_guard.py`
  (`words_note()`: a "Running: ..." line and a list to choose from by meaning, with every message of his), `tools/guard/codex_words.py` and
  `.codex/hooks.json` (the same for Codex), `docs/memory/core/code-words.md` (new or our own version: NIGHT SHIFT, ERROR ANALYSIS, REFERENCE HUNT,
  GAUNTLET LOOP), `AGENTS.md` and `tools/old-tests/` (an old test is kept before it is changed; no lock, his choice).
- Tested: unit tests; a fresh helper chose rightly on 8 of 8 made-up messages. Not tested: a new Claude chat started from `main`, and Codex,
  which skips the hook until he allows it once with `/hooks`.
- Next: in the first new chat, check that the reply starts with "Running:".

### 2026-12-24 (23:14) [claude] Build 2026-12-23.948 is LIVE: an uploaded song's maqam is called sure only when two separate checks agree
- Upload: far fewer maqam names are called sure and are wrong; more songs say "possible" with a second name. Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-24 (23:09) [claude] Build 2026-12-23.947 is LIVE: three new ear exercises
- Practice, Ear and maqam: Find the قفلة, Spot the change, Finish the melody. Call and response gives the first note and a line of the tune's shape. Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-24 (22:58) [claude] Build 2026-12-23.946 is LIVE: Count to eight ticks three times before it starts again
- Count to eight: after the way back, three ticks at the same pace, then the next round. Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-24 (19:31) [claude] Build 2026-12-23.945 is LIVE: the app listens in the tuning that is set
- Set any tuning from 380 to 460 Hz with − and + in Settings; lessons, tools, tuner and Record my oud all follow it. Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-24 (19:27) [claude] Build 2026-12-23.944 is LIVE: a finished song that could not be saved is never lost
- A finished song the phone refused to save is kept: another file, an update or a restart no longer drops it without a word. Checks and limits: `STATE.md`. Xcode copy synced.

### 2026-12-24 (19:12) [claude] Build 2026-12-23.943 is LIVE: the lesson is calm again
- Order 259: 942 put the label in every place and in bold; the owner found it too crowded. Now once, under the note (`SF_CLEAN`). Lesson learned: a new label goes on one place first, and the busiest real screen (a message showing) is looked at before a release.

### 2026-12-24 (18:57) [claude] Build 2026-12-23.942 is LIVE: S1 · F1 under every note
- `SF_ALL`, on by default, switch in Settings (order 257). Checks and limits: `STATE.md`. Xcode copy synced.
- The independent check of 941 found two ways to lose a finished song that was not saved; the mend is being built.
- Next: the three name mends, the set tuning, the ear exercises and the six songs, one build each.

### 2026-12-24 (18:19) [claude] Build 2026-12-23.941 is LIVE: uploads never lost, doubled or silent; read faster
- `SAFE` (17 switches) and `SAME_FAST`. Numbers and limits: `STATE.md`. Xcode copy synced.
- Next: publish the lanes dozan, sf, sixsongs, byear one by one as they finish.

### 2026-12-24 (18:00) [claude] Build 2026-12-23.940 is LIVE: the count to eight in Practice
- `RISHA_LADDER`: the right-hand exercise the owner asked for. Checks and limits: `STATE.md`. Xcode copy synced.
- The owner's list of 24 December stands at the top of `TODO.md`. ChatGPT had not changed the public tuner before its limit; its two app branches are being ported to 940.
- Next: publish the lanes sf, dozan, byear one by one, then the joined free tuner.

### 2026-12-24 (15:55) [claude] Builds 938 and 939 are LIVE: names and strings agree; six new songs, the older four out
- 938 (`SHOW`): one name, string and finger place per note on every screen; "?" on an unsure note, "Possible" on an unsure maqam; no string shown for a note below the oud.
- 939 (`SONG_SET.NEW`): the owner chose six songs by ear and asked for the older four to go. A remembered old song stays remembered, so the way back is clean; the path's steps point to the new songs; the cut dots under the song name in the top card are whole.
- Found on the way: the release check "update from the live build" failed first, because the start overwrote the remembered song; mended, then it passed.
- Checks and limits: `STATE.md`. Xcode copy synced to 939. Not tested: a real iPhone or iPad, Safari; `tools/verify_version.py` was not run on the six songs.
- Next: rebase claude/training-1224 (count to eight) on main and release it as 940.

## 2026-12-23 [claude] Build 937 measured on 50 recordings; listening three times failed (no app code changed)
- Baseline: printed sheets of three recordings 242 of 286 right (85 %), 10 other names, 34 missed, 26 not on the page. Fast strokes read by hand in five recordings: 69 of 103. Made clips 362 of 366 (without a five-note drill that lands on the wrong pitch as a whole, a known limit).
- Steadiness: the same sound moved by 7 or 13 ms gives 95 to 97 % the same notes on four songs, 93 % and 80 % on two harder ones, 100 % on made clips. One or two notes of difference on a song are noise.
- Tried: joining three such readings. 11 more right notes, 10 more extra ones: failed by the marks written before, nothing built. A note marked unsure that both other readings call sure is right 6 of 9; kept as one witness for later.
- Next: more outside note sheets, then a rule for unsure notes with several witnesses.

## 2026-12-23 [claude] A bigger, more honest test for uploads (no app code changed)
- 50 recordings (45 minutes) can now be read by one command through the real upload page: printed sheets, picks read by hand, the app's own songs, made clips, and recordings without a sheet, never mixed into one number. Private, not in git.
- Measured on 5 recordings, 25 uploads: the sound copied untouched out of a video gives exactly the same notes as the video at a tenth of the size. MP3 192 changes 1 to 15 % of the notes, MP3 mono 64 moved one whole song by 3 half steps, and neither is read faster. No MP3.
- Two unfair counts in my own scorer corrected: one song's sheet appears only after 5.83 s, so the opening played before it was counted as 14 invented notes; and more strokes inside a tremolo sign are not extra notes. Read from the videos' own sound, build 937: slow song 81 of 83 right, 2 invented; fast song 113 of 138 right, 3 with another name, 22 missed, 13 not on the page (6 of them clearly played).
- Tried and dropped: "a new name whose own tone does not get louder is invented" (3 mistakes caught, 13 right notes lost).
- Not tested: any new app code (there is none), a real phone.
- Next: baseline of 937 on all 50, then a second encoding of the same recordings for a repeatability number.

### 2026-12-23 (22:19) [claude] Build 2026-12-23.937 is LIVE: a tremolo in an upload is one unbroken run
- TREM_TRIM (on). Three single notes and a hole of half a second had been glued to the front of a tremolo the printed sheet starts at 30.14 s. Cut at holes and at other sure notes.
- Caught before release: the first form made a NEW false ×8 over a quarter second of silence in one of eleven songs. So a cut tremolo must also have no hole in the sound.
- The unit test for it failed first through its own sound: made plucks cut off after half a second click, and the counter rightly hears a pick. They now die out; with the rule off that test fails, as it should.
- Checks, numbers and limits: `STATE.md`. Xcode copy: tag ios/web-2026-12-23.937. Not tested: a real iPhone or iPad; an unseen set.
- Correction to the entry below: Listen stroke by stroke (TREM_LISTEN, own branch) stays OFF. The owner turned that sound down on 28 November; it is no repair to release.
- Line ends in Listen measured: the last note fades evenly, no click. Nothing to repair.
- Write what I play writes ringing as notes: reproduced on one real recording (all 18 picks written, plus 1 to 3 notes that were only ringing and 3 to 4 that were touches or a voice). Two signs tried (small level jump; the note's own tone not rising), together too: every form would also drop really played notes of quick songs. Nothing changed in the app.
- Next: that needs recordings made for it (one pluck left to ring, two soft plucks of one note, a string touched). Uploads: outside note sheets are what is missing.

### 2026-12-23 (21:58) [claude] Builds 2026-12-23.935 and .936 are LIVE: true tremolos in uploads, and a tuner that keeps a fading string's name
- 935, TREM_TRUE (on). Found while checking whether Listen plays what the page shows: the page asked 44 tremolo strokes, Listen played 10. The sound decided it: three of the four chips were false (×9, ×10, ×17 with 3, 3 and 5 picks). So the finder was repaired, not Listen. In noise the first form would have lost 6 of 29 true ones; now the counter first checks itself on the ordinary notes around.
- 936, RING_UNDER (on). The owner's oud through the app's tuner: string 2 was called string 5 in 37 to 49 % of its ringing, the hum of the lower string. Now 0 to 5 % of the time without its name.
- Checks and numbers: `STATE.md`. Xcode copy: tags ios/web-2026-12-23.935 and .936. Not tested: a real iPhone or iPad; 935's final form on an unseen set.
- Not live: Listen still plays a true tremolo as its written notes (passing the strokes through crashes Listen where a tremolo begins before the line; the repair is known). It needs an ear.
- Next: that repair behind a switch, two sound samples for the owner; one note in 885 is picked twice by the next note's grace.

### 2026-12-23 (21:26) [claude] Build 2026-12-23.934 is LIVE: the tuner listens again when you come back to the app
- Cause: on hiding, js/app.js stopEverything() ran before the tuner's own handler and cleared what it would have remembered, so nothing was opened on return. Found by a helper's 33 microphone cases, checked in the code by the lead.
- TUNER_RETURN (on) remembers at the moment of stopping. With it: one opening at a time, a microphone that arrives paused is watched too, events of an older microphone are ignored, a failed start releases its microphone.
- Checks: 27 of 33 cases before, 33 of 33 after, Chromium and WebKit; switch off = the old fault; 12 of 12 release checks, 359 unit tests, public files the same as ours. Not tested: a real iPhone or iPad. Xcode copy: tag ios/web-2026-12-23.934. Way back: restore/before-934.
- Uploads, nothing live: the rule for notes heard but marked unsure stays off. The blind picture judge named 9 of 14 certain strokes (12 were needed), so its answers do not count as proof.
- Next: a real phone's word on the tuner; the slur study; a better judge for the unsure notes.

### 2026-12-23 (21:02) [claude] Build 2026-12-23.933 is LIVE: the tuner opens a lost microphone again by itself
- Cause: js/tuner.js had no answer to a microphone that was paused, ended or fell silent after it had been heard: the needle stood still for good, without a word. The lesson's listener (js/audio.js) already watches for that.
- MIC_BACK (on): paused for more than 2.5 s, ended, or 5 s of nothing at all: closed and opened again, once in 4 s at most; refused: the known words and button.
- Checks: stand-in microphone off / on in Chromium and WebKit; 12 of 12 release checks, 359 unit tests, public files the same as ours, the public site visited. Not tested: a real iPhone or iPad. Xcode copy: tag ios/web-2026-12-23.933. Way back: restore/before-933.
- Next: a real phone's word on it; then the notes an upload hears but marks unsure.

### 2026-12-23 (14:54) [claude] Build 2026-12-23.932 is LIVE: a si or mi that changes its shade inside a song
- Cause: the reader gives each degree one shade for the whole song. In one real song the player turns the si half flat for four seconds; all of them were written flat.
- js/shade-run.js (SHADE_RUN, on), written at the very end of a reading: inside The Ear Pass such changes alter what it decides about the neighbours (found with UNSURE_KEEP: 5 sure notes became unsure).
- Correction of a number given earlier today: mistakes were first counted with the lab reader, which leaves out The Ear Pass (233 of 293 right). The real page has 262 of 293. Count mistakes on a real page upload only. (Corrected 15:05: those 293 notes are our own library versions of two songs, so this compares builds and is not the true accuracy.)
- UNSURE_KEEP (js/unsure-keep.js) stays off: +3 right and +1 extra of 293, too few checkable notes.
- Checks: 13 of 13 release checks, 359 unit tests, public files the same as ours, the song uploaded on the public page. Not tested: a real iPhone, Safari. Xcode copy: tag ios/web-2026-12-23.932. Way back: restore/before-932.
- Next: the notes the app never writes (13 of the 31 missed), on the real page.

### 2026-12-23 (08:34) [claude] Build 2026-12-23.931 is LIVE: the note editor for uploads
- Built by worker F2, reviewed, switched on and released by the lead (345d83b0). The review found one weak place: with the editor on, notes taken out came back when the reading was not at hand; repaired. Six tests had assumed the switch off and set it themselves now.
- "Listen to a sample" and the maqam card follow the edits too.
- Checks: 13 of 13 release checks, 346 unit tests, 35 screens, 30 data checks; public files the same as ours; the public site played through without an error.
- Not tested: a real iPhone, Safari. Xcode copy: tag ios/web-2026-12-23.931. Way back: restore/before-931.
- Next: the playable first song (branch claude/first-lesson-1223), the "Noisy room" button.

### 2026-12-23 (08:18) [claude] Build 2026-12-23.930 is LIVE: three cut or covered places
- Two critics used 929 as beginners. Repaired from their lists, style only (CLIP_1223 in style-song.css, style-lesson.css, style-tuner.css): the hamza over a song title, the big note name inside the row above it in Listen, "Skip tuning" cut once a string is heard.
- Tested: live beside new at five phone sizes and one tablet size; the first form pushed the board 9 px behind the button at 375 x 553 and was changed before the release; 13 of 13 release checks, 326 unit tests. Not tested: a real iPhone, Safari.
- Xcode copy: tag ios/web-2026-12-23.930. Way back: restore/before-930.
- The owner was disappointed by the night: too many private experiments, too little he can feel. From now on: one accuracy gain, one playable experience, one release at a time.
- Next: the lesson repairs a note that stays wrong (branch claude/lesson-repair-1223), then the note editor (branch claude/build-upload-1222), each as its own version.

### 2026-12-23 (04:46) [claude] Build 2026-12-23.929 is LIVE: the tuner never tells a string that is too high to tighten
- What, checks and the way back: `STATE.md` "Live now". Found while the team tested the tuner with strings that are too high, which no test had done before.
- Lesson: every tuner test so far used strings close to their note. A test must also hold the dangerous mistakes a beginner makes.
- Next: the new tuner behind its switches (one pluck, one answer), first on the test sounds kept aside; the fast notes of an upload after their single test on unseen recordings.

### 2026-12-23 (night) [claude] Build 2026-12-23.928 is LIVE: an emptied line no longer breaks the app; Listen plays the line on the screen
- What, checks and the way back: `STATE.md` "Live now". The owner gave a standing yes in the chat: proven versions go live one by one, never collected, each with a way back and switches. New page: `docs/memory/logs/versions.md`.
- Lesson: only recording the sound showed that Listen played another line; every test of the numbers had passed.
- Next: one version each for what passes next: practice "Your turn", the note editor, live listening in noise, the tuner.

### 2026-12-22 (evening) [claude] Build 2026-12-22.927 is LIVE: the tuner hears an oud tuned low, and pairs that do not match
- What, checks and the way back: `STATE.md` "Live now". Fix by Antigravity (8aed9bd), checked and made safer by Claude; the owner said yes in the chat.
- Lesson: a warning that flashes and goes back to "in tune" passed every number test; only the page with a sound as the microphone showed it. A new unit test must be seen failing on the old code.
- Next: seven workers on upload accuracy and five on what other apps do; then one builder for each part (upload, live detection, tuner, practice).

### 2026-12-22 (morning) [claude] Build 2026-12-22.926 is LIVE: the new look
- What, checks and the way back: `STATE.md` "Live now". The owner chose it from pictures.
- Next: R02, fast strokes: the stage failure table first.

### 2026-12-22 (morning) [claude] Build 2026-12-22.925 is LIVE: a full phone no longer loses saved uploads
- What, checks and the way back: `STATE.md` "Live now". Only this repair; the night's other branches stay private and off.
- Mistake and lesson: a commit was refused (node not on PATH) and the script still merged and pushed the step before it (switch off, number 924). Release scripts now stop at the first failure (set -e) and look at version.json before the push.
- Next: the approved new look (DESIGN_1222) as its own build; then R02, fast strokes.

### 2026-12-19 (night) [claude] Build 2026-12-19.924 is LIVE: a quicker tuner
- His order (19 Dec): make the app tuner as quick as the separate tuning page; Pushed at 20:53; Xcode synced.
- Next: Simple mode toward perfect (order 98): passing notes out by phrase recurrence, measured against the teacher.

### 2026-12-19 (night) [claude] Video sound standard VS-1, version labels, محمد (the owner's upload); weekly usage at the 90 % line
- Video maker (private, its own git): `engine/STANDARD - video sound.md` (VS-1): every video plays through the live app's own
  player and expressive sound (Repo js/plucks.js + js/risha.js) with the approved bank-v2; the renderer refuses without the
  version (VIDEO_STANDARD) or with another bank; phone uploads set it. Found: the maker's expressive code was the older 18 Dec
  copy. Also: CODE_NAME (an upload without a song name no longer crashes the title), RING_ONLY (a note can sound but not be
  drawn). Every delivered file is labeled song vN + date + app build + sound + bank + maker commit; old ones renamed OLD into an
  OLD folder (standing orders 109, 111; rulebook 13).
- محمد (his upload, Bayati re, a faint darbuka): 277 plucks heard, 224 written. 17 missed oud notes added (a pluck AND its own
  pitch on a maqam note: measured). CURRENT = v3 (those 17, VS-1 sound). The low ري work (v2 string 6, v4 six strokes on string
  5, v5 the low ري ring in the sound only) was MY INFERENCE, not proven: the owner said it was guessing ("his oud does not even
  have six strings"); kept as OLD UNSURE. Lesson: a fixed low pitch in a drum scene can be a drum ringing the open strings;
  click / harmonic tests did not settle it.
- A general missed-note finder (Support/State/exam/missed/): first try FAILED on the made pieces (3 right, 12 wrong); not in
  the app. Tested: the made pieces and renders above; nothing on a real phone.
- Next: after the weekly reset, a missed-note test set like محمد (slow plucks, faint drum) with a known truth, then a finder.

### 2026-12-19 (evening) [claude] A separate tuning page for beginners: /oud/tune/ (the app unchanged)
- The owner: beginners ask him how to tune; a link instead of a video; more reactive than the app's tuner (it waits for a settled
  median of 12 readings and freezes after a pause); a picture of the oud; better than Piano Tuner. New folder tune/ (moved out of this repo later the same evening)
  (index.html, tune.js, pitch.js, text.js, tune.css): every animation frame read (YIN on a 12 kHz copy, refined at the full rate,
  about 1 ms a frame); the dot follows at once and snaps on each pluck; after a pause the next pluck shows at once; 0.6 s after
  each pluck "closer / further (turn the other way) / too far (turn back)"; tap a string to lock it; strings 5-6 chosen (four
  tunings, a 5-string choice); any reference (A = 400-460). Pegs differ between ouds (web research: both sides of a curved
  pegbox, makers string them in different orders), so the picture lights the string and says to follow it to its peg.
- Tested (Chromium, a WAV as the microphone; Support/State/tune-page): 10 built plucks at known detunes with 1 s pauses: every
  one right string and within 0.5 cent, shown within about 60 ms, no freeze after pauses; wrong-way / overshoot / closer
  verdicts right; the open-string drill made from his own recorded plucks (fast, 0.35 s a stroke): right string 88 %
  of frames, 86 % within 5 cents (the misses: a new string while the one before rings reads as a lower note for a moment; a
  string-finder by loudness was tried and did worse, 46-84 %, so it was removed). Screens 375x667, 390x844, 1024x768 fit
  without scrolling. NOT tested on a real phone.
- Arabic: all words in tune/text.js with where they show; tune/TEXT-FOR-GEMINI.md (node tune/make-text-doc.mjs) for the owner
  to translate with Gemini (Saudi dialect); the language button stays hidden until the Arabic is in.
- Later the same evening: Gemini's Arabic in (Arabic is the default; English button); settings behind a gear (strings 5-6, 5
  strings only, reference 440/432/400/390 and -/+); the picture redrawn as the player sees the neck (head left, string 1 at
  the bottom, big numbers, as in his videos); the owner: beginners do not know which peg is which or which way to turn: while
  a string rings, turning a peg moves its note and the page says live "going up: this way tightens" / "going down: this
  way loosens" (tested: a recording of pegs turned up 40 and down 30 cents while ringing, and one left still: right each
  time). 5 new lines wait for Gemini (TEXT-FOR-GEMINI.md now lists only the words without Arabic).
- Later still (the owner: "i want it seperate so they dont get access to my website , and maybe copy my code"; nobody knows
  the app's address yet): tune/ REMOVED from this site and repo. The tuner's source now lives privately in the team folder
  (the Tuner folder beside Repo, its own local git); its build.mjs makes one compressed page that is published on its own,
  under a GitHub organization the owner makes (so the link shows nothing of this account). Earlier versions stay in this
  repo's history.

### 2026-12-19 (afternoon, later) [claude] Build 2026-12-19.923 is LIVE: the rhythm of an upload
- Step 3 (his order 68): the rhythm from every stroke, measured on four recordings, a guard against sure-wrong names; Pushed at 17:25; Xcode synced.
- Next: Simple mode toward perfect (order 98): passing notes out by phrase recurrence, measured against the teacher.

### 2026-12-19 (afternoon, later) [claude] Build 2026-12-19.922 is LIVE: Astra's expressive sound; Astra's native fixes in Xcode
- His pick after an A/B (B, Astra's expressive sound). Astra's private iPhone copies had native Swift fixes never merged: ported to Oud Team/iOS, simulator build passed, not on a real iPhone. The octave check and keep solo need the iPhone's native models: to test on a real iPhone. Pushed at 15:49; Xcode synced.
- Next: step 3, rhythm detection for the upload.

### 2026-12-19 (afternoon, later) [claude] Build 2026-12-19.921 is LIVE: Simple mode ×N, the TikTok end sound skipped
- Step 3 begun (the owner: main notes, the song's flow kept): measured first (cycle place and phrase recurrence do not separate a main repeat from a rhythm repeat; FINDINGS.md), so repeats are shown ×N as the teacher writes them. Astra's trials measured through the real page: END_CUE on; phrase review and quiet repeats changed nothing on two songs, left as trials. Pushed at 15:36; the site serves 920; the Xcode copy synced (his order: every push to Xcode too).
- Next: rhythm detection (the cycle, its strokes, the low strokes) for the upload; the expressive sound by his ear; Astra's point 6 (false tremolos) and 3 (drums).

### 2026-12-19 (afternoon, later) [claude] Build 2026-12-19.920 is LIVE: four of Astra's features for everyone
- The owner: "see hidden files or stuff astra already worked on ... apply before step 3". Song search, more speeds, Phrase loop, One note apart, each behind its ASTRA switch; every release check passed. Pushed at 15:20; the site serves 920; the Xcode copy synced (his order: every push to Xcode too).
- Next: Astra's trials that change notes (end sound, optional quiet repeats, octave check, keep solo) measured on the benchmark one by one; the expressive sound by his ear; then step 3.

### 2026-12-19 (afternoon, later) [claude] Build 2026-12-19.919 is LIVE: Recital and Songbook for everyone
- The owner: "apply them , make it a choice the user chooses what he likes". js/study.js LOOKS: the looks without the preview link, Recital by default; data-preview (Astra's trials) only with the link. Every release check passed; screenshots of 8 screens in 3 looks at 390 px. Pushed at 15:12; the site serves 919.
- Not tested: a real iPhone, Safari. Next: finish Astra's point 10 (the remaining screens, 19 style faults, no scrolling) after step 3 (rhythm, Simple mode, decorations).

### 2026-12-19 (afternoon) [claude] Build 2026-12-19.918 is LIVE: the maqam on low-tuned ouds, every pluck clean
- The lead (alone, the owner's order 66) merged fix/lowtune, switched TUNE_RANGE, MAQAM_STEP and MAQAM_STEP_SPELL on after the judge's run and its own run with all three, put the cleaned bank-v2 in media/plucks (encoded as the live bank, plucks.json unchanged, sw.js media revs updated), updated the unit tests that pinned the old defaults, ran every release check. Restore point first: restore/before-918 at a3e22d3, a backup of every branch. Pushed at 14:38; the public site serves 918.
- Numbers: in `STATE.md` "Live now". Not tested: a real iPhone or iPad, the Safari engine.
- Next: the video maker reads with the 918 reader (tested: 219 of 221 notes the same on دمعة حزن, same maqam); then step 3 (the owner's order 68): the rhythm, Simple mode by the teacher's truth (Support/State/exam/simple-mode/FINDINGS.md), the upload understanding the song.

### 2026-12-19 (day) [claude] Build 2026-12-19.917 is LIVE: the refined فا pluck sound
- A release agent merged fix/unsure (UNSURE_WITNESS, kept OFF: one more sure-wrong note on حب من تحب Player 1 through the real page) and put Astra's refined pluck bank in place with MIX_TONE ON; the benchmark is identical with and without the bank (The Ear keeps its own). Restore point first: restore/before-917 at 0bd0132, a backup of every branch restored once. The lead re-ran on main: unit tests and the release check; pushed at 13:34; the public site serves 917.
- Numbers and measurements: in `STATE.md` "Live now". Not tested: a real iPhone or iPad, the Safari engine.
- Next: build 918 = fix/lowtune (KEY_WITNESS.TUNE_RANGE, MAQAM_STEP; a judge is running) + the cleaned pluck bank the owner approved (Support/State/marketing/pluck-fixes/2026-12-19-all).

### 2026-12-19 (afternoon, later) [claude] Builder 17 (fix/lowtune): MAQAM_STEP_SPELL, the teacher's main notes 56 -> 65 of 65 (OFF)
- The owner: "We need to get the main notes and do a generalized fix ... at least 60 of his notes played."
- Correction to my entry below: the teacher's main notes were 16 (main) and 56 (both switches on), not 14 and 54: my
  scorer compared the truth's "فا (high)" with the app's "فا" as text. Scored again with the octave word removed.
- The 9 main notes still wrong (measured, f0 of each note): all are his لا½♭ (string 2, finger 1) written لا♭. They sound
  1.17 half steps above his home (median of 9; 1.14-1.35; home sol measured 54.95, la 56.12 in the written frame), so the
  nearest key is لا♭ (0.12 away, لا½♭ 0.38) and the reader, which names a note by the nearest key of its fitted scale,
  writes لا♭. Nothing else is wrong: no main note is missed or extra in 18.3-49.0 s.
- MAQAM_STEP_SPELL (js/maqam-name.js, OFF): with a Bayati (or Saba) name, a written plain second whose notes measure 1.1 to
  1.75 above the home's own measured pitch (median, 2 notes or more) is respelled to the half-flat key: notes and tremolo
  spans. The same band as MAQAM_STEP, so the name and the notes agree; a true half step (under 1.1) keeps its name.
- Numbers, the three switches on against TUNE_RANGE + MAQAM_STEP on (and main): teacher main notes 65 of 65 (56; main 16),
  all on strings 1-2 (43 + 22); دمعة حزن job 153 of 155, notes identical to main; fast benchmark --after: made-dev, made-held,
  real (213 of 244, اعبر 141 of 161) identical piece by piece to the two-switch run; tremolo exam 34 of 34. Maqam and key
  exams: unchanged by construction (the switch changes neither the name nor the key; the namer's exam reads names only).
- Not tested: a recording where Bayati's second is played as a true half step on purpose (it would keep لا♭: right); the
  page with the switch on; a real iPhone.
- Next: the judge's exam run on the branch with all three switches.

### 2026-12-19 (afternoon) [claude] Builder 17 (fix/lowtune): the key and the maqam on an oud tuned far down, two switches OFF
- The owner (19 December): any tuning reference is normal, and "It should always find the maqam right". Measured on a
  teacher's دمعة حزن video (بياتي on صول, strings 1-2, his oud 3.17 half steps low), main read "Kurd on mi", SURE, "a normal
  oud": main notes 14 of 65 by name, 23 % of the main part on string 3.
- CAUSE, measured (no guess): (1) readTuning kept the in-tune reading (Ajam on do / Kurd on mi tie, a usual tonic: the
  2026-11-30 gate). (2) KEY_WITNESS had the right evidence: his open strings 1 and 2 are the two steadiest notes of the
  recording (2.2 and 5.2 cents) at -3. But witness 1 scores three open strings, and at -3 the would-be string 3 is his
  SPEAKING voice in the intro (10 notes, 46.6 cents): -3 scored 0.59, +2 (strings 2-3 of an oud 1.83 half steps HIGH)
  1.21 and won; at +2 only one name is under 3 cents, so every move was refused. A move x and x + 5 always share two
  strings (a chain of fourths). (3) The namer: second step 1.18; every note there lies within 0.2 of Kurd's 1.0, so all
  "side" with Kurd and no second name was shown.
- KEY_WITNESS.TUNE_RANGE (js/key-witness.js, OFF): witness 1's move only among tunings an oud has (-3.6 to +1 half step;
  the فا reading of +5 kept); steady = 0.6 x the recording's own pressed-note scatter (never under 3 cents); a steady low
  note under the neck's reach is an open low course (strings 5-6 are tuned many ways); FLAT: 2 pressed names at 1 cent or
  less (made, separated, pitch-corrected copies) refuse a move.
- MAQAM_STEP (js/maqam-name.js, OFF): a Kurd name whose measured second step is 1.1 or more becomes Bayati on the same
  home with Kurd beside it, not sure under 1.4 (every known Kurd recording measures 0.89-1.03).
- Teacher video, main -> both ON: Kurd on mi SURE -> Bayati on sol (or Kurd, not sure), oud "about 3 half steps low";
  main notes 14 -> 54 of 65 (the 11 left: لا½♭ written لا♭); strings 1-2: main part 77 % -> 100 %, all notes 65 % -> 96 %.
- Key lab (item 16, kept evidence, 190 readings): unchanged on every list except hard انتحل (-2 now found, 9 -> 10 of
  10); 0 false moves. Maqam exam: tune 28 -> 31, held 25 = 25, fresh 1 = 1, made 37 = 37; sure-and-wrong unchanged.
  The edge 1.1 was chosen after seeing the tune half; the held half has no item in that band.
- Shifted test set (حب من تحب P1, دمعة حزن job, محتار 3, شكواي resampled -3/-2.5/-1.5/+1; README item 18): main right 11 of
  16, ON 13 of 16 (محتار -3 Kurd on sol -> Kurd on la; شكواي -1.5 Bayati on sol -> on re). The 3 left are the same in
  main and ON and lie beyond any oud: دمعة حزن -3 and -2.5 (oud 4.9 and 4.4 half steps low) and حب من تحب +1 (+4.1; that
  recording is already +3.05): each is the same sound, open strings included, as a normal oud one string over. On the
  other 13: main 11, ON 13. No new sure-and-wrong name (the 2 sure-and-wrong are the دمعة حزن -3 and -2.5, in both).
- Fast benchmark --after, both ON against live 916 (the same as OFF): made-dev identical; made-held sure-right 265 -> 301,
  wrong sure 78 -> 42, heard-only right 142 -> 182, missed 430 and extra unchanged, spans 19 -> 23 of 38, false 8 -> 4 (the
  one change: fast-mid-noise-low, Builder 11's unsolved "case B", now in the right key); certain real songs 213 of 244
  identical; اعبر 141 of 161 identical; tremolo exam 34 of 34.
- PASS MARKS (set before building): teacher بياتي on صول, strings 1-2: PASS. Shifted set, right on every item: FAIL (13 of
  16; the 3 are beyond any oud tuning and wrong in main too). Maqam and key exams no worse: PASS (both better). Fast
  benchmark identical or better: PASS. No new sure-and-wrong: PASS. Both switches stay OFF (builder); the lead decides.
- Not tested: the page (Chromium) with the switches on, a real iPhone; MAQAM_STEP's edge on a held-out Kurd/Bayati item
  in the 1.1-1.4 band (none exists); TUNE_RANGE's UP_MAX (1.0 and 1.4 give the same lab result).
- Next: the lead has the judge run the hard card and the open exam's dev half with
  `--sw key-witness:KEY_WITNESS.TUNE_RANGE=true --sw maqam-name:MAQAM_STEP.ON=true`; then MAQAM_SPELL for a NOT-sure Bayati
  (the teacher's 9 لا½♭ written لا♭), and a real held-out Kurd recording played with a wide half step to test the 1.1 edge.

### 2026-12-19 (day) [claude] Build 2026-12-19.916 is LIVE: tremolos found by their stroke rate
- A release agent merged fix/trem2 (Builder 15), switched TREM_PERIOD and its NAME on (TWO off), ran every check; the benchmark ON equals Builder 15's table exactly. Restore point first: restore/before-916 at 107656e, a backup of every branch restored once. The lead re-ran on main: unit tests and the release check; pushed at 10:54; the public site serves 916.
- Numbers: in `STATE.md` "Live now". Not tested: a real iPhone or iPad, the Safari engine.
- Next: build 917 = UNSURE_WITNESS (fix/unsure; a judge's benchmark run on the merged tree first) + the refined فا pluck sound (owner's order of 19 December).

### 2026-12-19 (day) [claude] Builder 16, branch fix/unsure: UNSURE_WITNESS (OFF), right notes written unsure made sure
- New `js/unsure-witness.js` (hook in `js/upload-analyze.js` after LATE_STROKES; `js/ear.js` applyRestrikeAfter makes
  r.promoteAfter; `js/align-reading.js` and `js/my-songs.js` carry the new list; `sw.js` lists the module). A heard-only note
  whose sieve named it becomes sure only when pYIN on its own sound names it in its octave, nearer it than any other note the
  reading writes, and the scene is not voice or noisy. OTHER (off): also notes the sieve named otherwise, with Diff-ACF of the
  new sound and the pick's click. Never adds, moves or renames a note.
- Fast benchmark, live 915 readings + after-list (fastbench --unsure --after): made-dev sure-right 458 -> 559 (OTHER 583),
  made-held 256 -> 291 (303), certain real songs 213 -> 217 (219) of 244; wrong, extra, missed and tremolo spans unchanged on
  every part; tremolo exam 34 of 34; a fresh reading with the switch equals the post-step. Unit suite 283 of 283.
- Not tested: a real iPhone, the Safari engine, The Ear's later steps (GHOST_PRUNE) with promoted notes, fresh made pieces.
- Next: the lead judges UNSURE_WITNESS.ON (and OTHER) on the merged reader; then a one-stroke voice test so the voice
  pieces can be confirmed too. Ledger: the team's exam/unsure/ledger.md.

### 2026-12-19 (midday) [claude] Builder 15 (fix/trem2): TREM_PERIOD.NAME and .TWO, both OFF
- NAME: a tremolo is one note, so js/trem-period.js measures its pitch over the whole span (the harmonic comb of every app key
  within 3 half steps); when another key stands 3 dB over the written one, the span and its notes of the old key take it.
  Numbers (fast benchmark --after, TREM_PERIOD ON with NAME against ON alone): dev identical (nothing renamed); held (opened
  before, confirm only) spans 18 -> 19 of 38, false 9 -> 8, notes sure-right 256 -> 265, heard-only right 132 -> 142, wrong
  251 -> 232, extra and missed unchanged; certain real songs 213 of 244 unchanged, no rename on any real reading; tremolo exam
  34 of 34.
- TWO: a run alternating two notes as one candidate, the period as witness: dev no gain, one more false (a trill-like run). Off.
- Tested: node only (fastbench parts, unit suite 286 of 286, check_docs). Not tested: a browser, a real iPhone.
- Next: the lead judges NAME for ON; the voice-pulled names of song-ajam-voice need a run finder that does not need one name.

### 2026-12-19 (late morning) [claude] Builder 15 (fix/trem2): TREM_PERIOD, OFF: a tremolo's stroke rate read from the whole passage
- Why: every tremolo finder counts single attacks; in noise a pick's click hardly rises over the room and each pluck's course
  partner renews the note 40-60 ms later, so counts are missing or doubled and true tremolos got no span. New module
  `js/trem-period.js`: the onset strength of 4-10 kHz and 1.5-4 kHz autocorrelated over the window (strokes and partners line
  up only at the true period). Alone, on the fast benchmark's truth: dev tremolos read fast 18 of 27, repeated picks 1 of 68.
- Used three ways behind `TREM_PERIOD.ON` (off): written runs of one note that read fast become spans; lastPass's strict
  scene rule keeps a span whose window reads fast; a span made of recurring short groups (the rhythmic risha) is cut per group.
  Hooks: one import, lastPass's strict branch, completeAnalysis (js/upload-analyze.js, tremolo section); `sw.js` lists the module.
- Numbers (fast benchmark --after, ON vs live 915): dev tremolo spans 19 -> 21 of 27, false 7 -> 8 (a 10/s repeat, the same
  sound as a 10/s tremolo); held 14 -> 18 of 38, false 9 -> 9; notes identical on both halves; certain real songs 213 of
  244 sure, unchanged; اعبر unchanged; tremolo exam 34 of 34. The owner's clip 2: its 5 s 'tremolo' cut into 6 groups of
  4-6 strokes, 4 new 5-stroke spans, notes unchanged (no truth there).
- Tested: node only (fastbench parts, unit suite 285 of 285 with tools/ci/unit/trem-period.test.mjs, check_docs). Not
  tested: a browser, a real iPhone. Ideas measured and stopped: the team folder's trem ledger, sections 8-10.
- Next: the lead judges TREM_PERIOD for ON; then two-string runs as one candidate, and span + notes named from the span's own pitch.

### 2026-12-19 (morning) [claude] Build 2026-12-19.915 is LIVE: tremolos under a drum or voice; Check tuning works
- A release agent merged fix/trem (Builder 13) and applied five patches from the outside-review analysis (each applied cleanly), switched TREM_EVIDENCE, WIT_LOO and EAR_ROWS_FAST on, and ran every check; the benchmark ON equals Builder 13's numbers exactly.
- Restore point first: restore/before-915 (a git tag) at 60189b3, a backup of every branch restored once. The lead re-ran on main: 279 of 279 unit tests, release check; pushed at 07:16; the public site serves 915.
- Numbers: in `STATE.md` "Live now". Not tested: a real iPhone or iPad, the Safari engine.
- Next: fast-run strokes no detector sees; tremolo strokes the treble click misses (two counters tried and stopped: the trem ledger sections 6 and 7, in the team folder).

### 2026-12-19 (morning) [claude] Builder 13: TREM_EVIDENCE, tremolos kept in drum and voice scenes by their strokes in the sound (branch fix/trem, off)
- js/upload-analyze.js lastPass, the strict tremolo rule (scene drums or speech; it wanted 3-4 SURE notes of the span's note): with TREM_EVIDENCE on, a span that rule drops is kept when 4+ notes of its note are written (heard-only counted, purity 0.75) AND the sound holds a stroke train on its pitch (6 attacks in 0.6 s, harmonic comb 14 dB over its floor at the span's pitch, no drum hit).
- First, what the 9 would-be false spans of "count heard-only notes" were: 7 repeated picks at 6-8 a second (the bench's truth: not tremolos; strokeAttacks' mid-gap attack doubles them to look like 16/s) and 2 real tremolos named another note (miN as mi, la+fa as laQL).
- Measured (fastbench --after, ON vs live 914): held spans found 2 -> 14 of 38, false 5 -> 9; dev 18 -> 19 of 27, false 7 -> 7; notes identical on both halves; certain real songs 213/244 sure, wrong 3; اعبر 141; tremolo exam 34/34. The owner's tremolo clip is a clean scene: unchanged, 43 spans.
- tools/lab/exam/trem_lost.mjs fixed (finders compared 0.7 s late on dev; spans moved twice with SPAN_MIDI on); TREM_TRACE keeps startBefore.
- The tremolo exam's slowest true tremolo is 5 a second (16 strokes, even), so a rate floor cannot remove the clip's 11.2-16.5 s span without failing the exam; measured there: five-stroke groups (gaps 0.12-0.17 s) with 0.34-0.45 s rests on a 0.9 s cycle, all la.
- Not tested: a real iPhone. Notes: Support/State/exam/trem/ledger.md.
- Dev's tremolos with no span (measured): every finder counts strokes from the treble attack lists, which hold 0-2 of 7-15 strokes there (the click does not rise over the room noise in 4-10 kHz) while the notes are written; found spans have 8-14. Not built: a mid-band (80-1500 Hz) stroke counter for written runs. The repeats cut has no separating test on dev or the exam: needs an unseen set.
- TREM_MID (off): that low-band (80-1500 Hz) counter, built and measured: dev found 19 -> 21 of 27 but false 7 -> 8 (two repeated-pick runs at 6-8/s counted at 14-17/s: the band's peaks are not strokes); notes identical. Failed on dev, held not run, stays off.
- A stroke counter from the note's own partials renewing (lab only, no switch): stopped offline. Settings that count the true strokes double the repeated picks (14 for 7); settings that keep repeats out lose the true strokes (sol 10 of 15, laHF under 10/s). The bank's plucks renew their partials twice 40-60 ms apart (course pairs), the spacing of a 16-20/s tremolo.
- Next: the course-partner delay or the down/up alternation as the sign of a tremolo; an unseen set with voice and drum repeats.

### 2026-12-19 (early morning) [claude] Build 2026-12-19.914 is LIVE: a tremolo bug fixed, missed strokes added, long uploads do not freeze
- A release agent merged fix/strokes (Builders 11 and 12), fix/memory (Builder 9) and fix/speed (Builder 7) on release/914, switched SPAN_MIDI, LATE_STROKES, LONG_OPT, UP_RESAMPLE_WORKER and UP_BANK_LATE on, and ran every check; the fast benchmark OFF equals 913 to the note and ON equals Builder 12's table; the lead read the browser outputs (all exit 0; the 3-minute page upload SHA-256 equal OFF and ON).
- Restore point first: restore/before-914 (a git tag) at 2f69436, a backup of every branch restored once. The lead re-ran on main: 279 of 279 unit tests, release check; pushed at 05:39; the public site serves 914.
- Numbers: in `STATE.md` "Live now". Not tested: a real iPhone or iPad, the Safari engine.
- Next: tremolo spans removed by lastPass's strict rule in drum and voice scenes (17 of the 38 held-out spans); fast-run strokes no detector sees (under 90 ms after the stroke before).

### 2026-12-19 (night) [claude] Builder 12: LATE_STROKES, missed fast strokes added last on the finished notes (branch fix/strokes, off)
- js/late-strokes.js (one hook at the end of analyze; sw.js and the reader's hash list name it): finds strokes the reader passed over (the three onset detectors at half their bars AND three finders agree, plus a treble click), names each from its own new sound (Builder 5's namer, js/repick.js from fix/picks: Diff-ACF, pYIN and the summed rise agree, octave only from the witnesses; PREV2: two witnesses and the note before; LEAD: not the note before when another key follows within 80 ms), writes it to r.restrikeAfter with a 30 ms window, after The Ear. Nothing before it changes: picks, names, tremolo spans.
- fastbench.mjs: `--after` scores the notes the app writes after The Ear (applyRestrikeAfter; before, the bench scored analyze() alone, so MISS2 and the re-strike adds were never counted) and `--late` runs the step on cached readings (checked equal to a fresh reading with the switch on, made-dev).
- Measured, both sides with the after-list: made-dev sure-right 447 -> 476, missed 326 -> 297, wrong (21 + 38) and extra (5 + 7) unchanged; made-held 247 -> 275, missed 439 -> 410, wrong sure 87 -> 88, extra sure 19 -> 20 (both at drum hits); certain real songs 213 sure, wrong 3, unchanged; اعبر 140 -> 141 strokes with a note; tremolo exam 34 of 34; tremolo spans unchanged. The first form (looser finders, no click) failed: held wrong +10, extra +17 (voice and drum onsets); the held half was then read for that cause, so it is no longer fully unseen.
- DRUM guard (same night, lead's order): at a drum hit (the reader's own tek/dum test) only a name all three witnesses give in the same octave, and PREV2 off. Kept defaults now: made-dev sure 447 -> 458, made-held 247 -> 256, wrong and extra equal to the baseline on both halves, certain songs unchanged, اعبر 141. This form passes the bar.
- Cost: about 33 ms per second of sound on the Mac (a 3-minute upload: about 6 s more). Not tested on an iPhone.
- TREMOLO spans (same night): tools/lab/exam/trem_lost.mjs counts where each true span is lost, on readings made with TREM_TRACE (upload-analyze, off: the spans before and after lastPass). Found a fault: the key witness (KEY_WITNESS, on in 913) renames span keys after a move but leaves their numeric pitch (midi), so a span named do still says sol; the app's span tests and the bench compare that number. KEY_WITNESS.SPAN_MIDI (off) moves the pitches with the names: made-dev spans found 12 -> 18 of 27, false 13 -> 7; made-held 0 -> 2 of 38, false 7 -> 5; notes unchanged; tremolo exam 34 of 34.
- The biggest held cause left: 17 of 38 true spans are made by the finders and dropped by lastPass's strict rule in drum or speech scenes (it wants 3-4 SURE notes of the span's note). Counting heard-only notes too (4 or more, purity 0.75) would keep 15 of them but also 9 false spans on held (0 on dev): not done. 7 more are the wrong-key piece (the key fault, Builder 4's part).
- Next: the lead decides LATE_STROKES.ON (held: one more wrong and one more extra against 29 fewer missed). Then the not-oud gate on voice pieces (62 true strokes dropped on held, 1 on dev: needs a dev set with voices first). Ledger: Support/State/exam/strokes/ledger.md (private).

### 2026-12-19 (night) [claude] Builder 11: an honest made sound, the new baseline, where missed strokes are lost; FAST_PICKS failed (branch fix/strokes, off)
- The fast benchmark (Builder 10's fastbench.mjs, now on fix/strokes 58bc6e6): pressed notes get a finger wobble (12 cents sd, kept on one finger), open strings stay exact; sets re-made, same notes and halves.
- New baseline on live 913: made-dev right 634 (430 sure), missed 348, wrong 54, extra 9; made-held right 370 (239 sure), missed 462, wrong 237, extra 39; tremolo spans dev 12/27, held 0/38; certain real songs 209/244 sure; tremolo exam 34/34.
- tools/lab/exam/lost.mjs (new): where each missed stroke is lost. made-dev 348: no onset detector 156, one detector only 130 (267 of these 286 under 90 ms after the stroke before), picked but silently unwritten 48. made-held 462: no detector 204, one detector 146, dropped as not oud 62 (voice pieces).
- FAST_PICKS (js/fast-picks.js + one hook in analyze and one in the result, sw.js lists it; OFF): a second pick look at half the detector bars, only within 0.15 s after a pick; form 2 writes only sure notes from it. Dev: right 634 -> 648, missed 348 -> 340, nothing up. Held: right 370 -> 365, missed 462 -> 470, wrong and extra up; real wrong sure 3 -> 5; tremolo exam 34 -> 33. FAILED, stays off; the next form adds the strokes last, on the finished notes.
- Tested: node only (fastbench parts, whole unit suite, check_docs). Not tested: a browser, a real iPhone. Notes: Support/State/exam/strokes/ledger.md.
- Next: FAST_PICKS form 3 (late adds named from their own sound, fix/picks NAMER_DACF + PAIR); the non-oud gate on the voice pieces.

### 2026-12-19 (night) [claude] Build 2026-12-19.913 is LIVE: low-tuned ouds in the right key; a drum clip is no longer refused
- Builder 11 found the low-tuned key fault (the key check KEY_ON tuned the oud up) and built UP_PROOF (fix/lowkey 49fc076); Builder 10 built OUD_CHECK.TWO (fix/clips a3c472b) and the fast benchmark; a release agent merged both on release/913, switched them on, raised the build, and ran every check (it also updated three unit tests that only asserted the switches were off by default: 3286887).
- Restore point first: restore/before-913 (a git tag) at e59e575, a backup of every branch restored once. The lead re-ran on main: 251 of 251 unit tests, release check; pushed at 02:46; the public site serves 913.
- Numbers: in `STATE.md` "Live now". Not tested: a real iPhone or iPad, the Safari engine.
- Next: the missed strokes of fast runs and tremolos on the fast benchmark (the span finders); give made pressed notes a real finger wobble so the benchmark's last low piece can be judged.

### 2026-12-19 (night) [claude] Builder 11: the key on a low-tuned oud (branch fix/lowkey, switch KEY_WITNESS.UP_PROOF, OFF)
- Cause, measured on the cached 912 readings: on 3 of the fast benchmark's 4 low made pieces readTuning had the right key (the oud 2.29 low); the KEY check (KEY_ON) then tuned the oud UP 3 or 1 half steps, because the true high notes of a tune on strings 1-2 (high sol, high la half-flat) are the gaps of the app's key list. حب من تحب whole is read right by the same check (+3.05): the two are the same sounds; only the open strings tell them apart.
- UP_PROOF (49fc076, js/key-witness.js + keyQuick[2] in readTuning, written only when on): a KEY-check up move is undone when witness 1 names another place for the open strings (a number, not 0); when it names nothing, the move stands.
- Numbers with it on: fast benchmark made-dev right-and-sure 215 -> 419, wrong sure 220 -> 16; made-held 106 -> 249, wrong sure 214 -> 71; missed and extra unchanged; low pieces in the right key 0 -> 3 of 4. Real recordings read again (fresh process each): حب من تحب whole 207/207 notes identical (up 3 kept, witness 1 = 0), شكواي 337/337, اعبر 194/194, محتار 3 and 4 unchanged (4: up 1 kept), the owner's clip 1 still -2.29; certain real songs 209/244 and the tremolo part 34/34, identical to base912; the open exam's dev half has no KEY up move, so it cannot change. False moves 0.
- Not solved on the made set: fast-mid-noise-low (Hijaz on la at -2.29 sounds as Hijaz on sol in tune). Made audio gives every note the same tiny pitch scatter (0.7-7 cents; real pressed notes 8-19), so the open-string witness is blind on ANY made piece. The same case on real audio (محتار 3 re-tuned 2.29 low by resampling) is already read right by the live witness: Kurd on sol -> -2 -> Kurd on la, 253 of 265 names as the original. Also re-tuned low: حب من تحب (198/205) and اعبر (Saba on la): right key.
- Tested: node only (the reader in node, the whole unit suite, check_docs). Not tested: a browser, a real iPhone.
- Next: the lead judges UP_PROOF and turns it on; the fast benchmark's made pieces need finger scatter on pressed notes (Builder 10's renderer) before any key witness can be judged on them. Notes: Support/State/exam/key/ledger.md (19 December).

### 2026-12-19 (night) [claude] Docs: no "perfect" حب إيه; a front door for agents; the owner's rules gathered
- AGENTS.md (80152b6, f9c651e): the حب إيه player-4 version is no longer "the version the owner calls perfect" (owner, 19 December: "It's not perfect ... حب A is not good"); it is the fable method's worked example and no truth for any test.
- 1bc1cef (an organising agent): AGENTS.md "Start here" names the team folder's START HERE page; docs/memory/README.md no longer sends a fresh chat to the November handoff.
- Outside the repo (private team folder): every agent's record of the owner's rules gathered and split into the rulebook (184 rules, 23 conflicts, his answers of 19 December written in); the START HERE front door; HANDOVER/19 points 42 to 49.
- No app code changed; no build. Checked: check_docs on each commit.
- Next: the fast benchmark to 90 %+ (Builder 10, fix/clips); build 913 with the memory switches (fix/memory), LONG_OPT (fix/speed) and the website patches.

### 2026-12-19 (night) [claude] Long uploads: where the memory peaks, measured; three page-side cuts behind switches (Builder 9, all OFF)
- Plan (written before coding): measure the page's process step by step; cut only what my files hold at the peak; every cut must give the very same saved song and reading (byte for byte) or it is dropped.
- Measured with `tools/lab/ui-tests/upload-memory-peak.cjs` (new): one upload per NEW browser process, the renderer's physical footprint (what iOS counts) every 100 ms (`tools/lab/ui-tests/footprint-sampler.py`), the JS heaps and ArrayBuffer stores of page and workers, step marks, long tasks; `--snapshot` lists what the page holds. Chromium on the Mac, CPU not slowed; recordings: a 3 min WAV (44.1 kHz mono), a 5 min M4A made from three of them (48 kHz stereo), a 1 min WAV (private, not in git).
- WHERE THE PEAK IS: inside the reader (its worker), late: 3 min "Finding the tremolos", 591 / 589 MiB (two runs); 5 min "Checking each note again", 836 / 870 MiB. At that moment the worker holds 350-400 MiB (3 min) and 610-680 MiB (5 min) of ArrayBuffers; the page holds only The Ear's copy of the sound (16 / 26 MiB) and the pluck bank (32 MiB) (heap snapshot); the decoded sound is already gone. The decoder (decodeAudioData, always to 44.1 kHz, so a 48 kHz file never makes five copies) makes a second high point at the opening: 5 min 514-640 MiB. The Ear's tremolos: 513-637 MiB; the page then holds yEar and TWO pluck banks (the main one and The Ear's, 32 MiB each).
- In the reader (Node, 3 min, js/upload-analyze.js, not changed): ArrayBuffers 82 MiB at the start, 271 MiB at "Checking each note again"; held there: the 44.1 kHz input (31 MiB; read only by the pitch pass of "Finding the maqam" but kept to the end), two full-length Float64 band signals (`levelBand`, 31 MiB each), the 32 kHz input twice (22.5 MiB each), y22, y16.
- The switches (js/my-songs.js; on one device localStorage `oudcoach.<name>` = `true`):

  | Switch | Commit | Same song and reading as OFF | Page's arrays at the reader's peak | Footprint at the reader's peak (OFF 591 / 589; 5 min 836 / 870) | Page frozen while opening (OFF 681 / 820 ms; 5 min 1443 / 1350) |
  |---|---|---|---|---|---|
  | `upEarBack`: the worker moves y22 back with its result instead of the page keeping y22.slice() | f4d9596 | yes: 3 min, 5 min; y22 checksum sent = returned | 53 -> 37 MiB | 585; 5 min 917 | unchanged |
  | `upBankLate`: the pluck bank loaded when the reader ends, not when the file is chosen | a1ea66e | yes: 3 min, 5 min | 53 -> 20 | 496; 5 min 971 | unchanged; no task over 225 ms before The Ear |
  | `upResampleWorker`: the worker makes the four copies with the same code (js/resample.js), includes the hand-back | a164bec | yes: 3 min, 5 min; the sound sent = OFF's y44, y22 back = OFF's y22 | 53 -> 37 | 510; 5 min 797 | 0 ms (the longest task left is the page's own, 150-215 ms, also seen before any file) |
  | all three | | yes: 1 min and 3 min byte for byte (SHA-256), 5 min twice | 53 -> 6; 5 min 62 -> 5 | 488; 5 min 924 / 828 | 0 ms |

- Honest reading: the page's own share falls by 47 MiB (3 min) and 57 MiB (5 min), and the opening no longer freezes; but the process's peak is the reader's, and two identical runs differ by up to 90 MiB at 5 min, so at 5 min no change of the peak beyond that spread is shown (3 min: 488-510 with the bank late or all on, against 589-591 off, one run each).
- Not changed (not my files), with numbers above: the reader keeps the 44.1 kHz input to the end (31 / 53 MiB; releasing it after its pitch pass changes no number, but the worker must then also drop its own reference); the two Float64 `levelBand` signals (31 / 51 MiB; Float32 would change numbers: exam needed); The Ear loads the main pluck bank too, though it renders with its own (32 MiB, js/plucks.js renderPlucks).
- Tested: unit tests 231 of 231 (new tools/ci/unit/upload-memory.test.mjs: off = the old message; y22 back byte for byte; the worker's copies equal the page's; same result), release check, docs check. Not tested: an iPhone, the Safari engine (its decoder and memory differ), CPU slowed, an interrupted upload with a switch on, a recording decoded under 44.1 kHz.
- Next: the lead decides which switches go on (recommended: `upResampleWorker` and `upBankLate`); the reader's owner releases the 44.1 kHz input after "Finding the maqam" (proof: same_reading.mjs) and the upload worker then drops its reference; then the iPhone test of a 5 min upload.

### 2026-12-18 (night) [claude] Build 2026-12-18.912 is LIVE: the app finds the key itself
- Builder 4b moved the key witness to the reader's final notes (fix/key 93339aa); a judge merged it onto live 910, found and fixed the interplay with the maqam namer (8d3e447: after a move the namer names the moved notes again; before it, the page showed the witness's name with the namer's "sure"), and said TURN ON; a release agent merged that onto 911 on release/912 and ran every check; the lead added one fix (609e1cb): after a move the tuning step said "an oud tuned 3.8 half steps higher than standard" on شكواي, a tuning the witness rules out; it now shows the witness's own words (checked with a page upload of شكواي in Chromium).
- Restore point first: restore/before-912 (a git tag) at 134f262, a backup of every branch restored once. The lead re-ran on main: 241 of 241 unit tests, release check; pushed at 23:17; the public site serves 912.
- Numbers: in `STATE.md` "Live now". Not tested: a real iPhone or iPad, the Safari engine, the other six hard recordings end to end with it on.

### 2026-12-18 (night) [claude] The judge: KEY_WITNESS together with live 910's maqam namer (branch judge/key-on-910, switch OFF)
- Merged fix/key (2350579) onto live 910 (3ff9ba5): both hooks and imports kept (MAQAM_NAME before completeAnalysis, KEY_WITNESS's final-notes hook after it, FIRST off), sw.js lists js/maqam-name.js and js/key-witness.js, the exam README's key item is now 16.
- Fault found (the two together): after a move the witness set res.maqam / maqamFamily / tonic / maqamOr to its own name, but res.maqamName kept the namer's name in the OLD key (KEEP skips 'tonic' at every level). The page saved the witness's name with the namer's sureness, and the private trial's keepNamer showed the unmoved name (made test: page "Bayati on re" sure, private trial "Bayati on sol" sure). Fix (js/upload-analyze.js, the hook only): after a move, with MAQAM_NAME on, applyMaqamName runs again on the moved notes; the witness's name is its prior. Unit test KEY_NAMER (key-witness.test.mjs). OFF: nothing changes.
- Judged OFF against ON (each recording in its own process, through the lock): شكواي right 1 -> 247 of 276, "Bayati on sol" (sure, key wrong) -> "Bayati on re" (sure, right); اعبر strokes 140 of 161 both, "Saba on re" (sure, key wrong) -> "Saba on la" (sure, right); no move and identical readings on حب من تحب (184/203), محتار 3 (157/182), محتار 4. Open exam dev (72 readings, 4 parts each side) identical in every field: made 96.7, real 92.1, takes 78.2, n-real 83.0, n-made 95.5, added 1; maqam made 14/24, real 2/2, n-real 8/8, n-made 1/4; tremolo exam 34 of 34 both. No false move; no namer name made sure and wrong. Sealed half not run.
- Found too: tools/lab/exam/dependencies.mjs keys the exam cache on the reader files without js/key-witness.js or js/maqam-name.js, so a switch flipped there reads the old cached results; the judge used separate exam folders.
- Not tested: the other six hard-card recordings end to end with ON (the builder's lab: 10 of 10 from cached readings), the saved-songs exam, an iPhone, Safari.
- Next: the lead merges judge/key-on-910 and switches KEY_WITNESS.ON for a release; add the two modules to dependencies.mjs readerFiles.

### 2026-12-18 (evening) [claude] Build 2026-12-18.911 is LIVE: a maqam name is sure only where the tune rests
- The lead measured live 910 with Builder 8's exam: clean on real recordings, but 9 "sure and wrong" names on 54 made melodies of all eight maqams. Builder 8b's MAQAM_REST and MAQAM_UPPER fix that without changing a first name; a release agent merged them (keeping 910's same-home filter and its "no X or X" form, so no name became sure) and ran every check; numbers in `STATE.md` "Live now".
- Restore point first: restore/before-911 (a git tag) at 3ff9ba5, a backup of every branch restored once. The lead re-ran on main: 227 of 227 unit tests, docs check, release check; pushed at 19:44; the public site serves 911.
- Known small cost (release agent): when a name's only close rival is its own twin scale, the next different name is not shown (Hijaz teacher clip: "Nahawand on mi-flat", not sure, where the truth was the next name). Possible later fix: keep the twin for sureness, show the next different name.
- Not tested: a real iPhone or iPad, the Safari engine.

### 2026-12-18 (night) [claude] Build 2026-12-18.911 prepared (not live): MAQAM_REST and MAQAM_UPPER on
- release/911 = live 910 + fix/maqam (ee03491) merged, MAQAM_REST and MAQAM_UPPER switched on; JINS, DIR, SIKAH, SPELL off. Conflicts kept 910's sureness: main's showOr (no "X or X", still not sure) and main's same-home filter (`c.fam !== win.fam`; the branch's FAM_LABEL form made two made Nahawand items sure that 910 shows not sure); makeSong keeps the namer's own sureness; the branch's "Mi½♭" display kept (cannot show while MAQAM_SIKAH is off).
- Maqam exam (cached notes), 910 -> 911: tune right 28 -> 28 of 39, sure and wrong 2 -> 2 (the teacher's انتحل copies); held-out 25 -> 25 of 36, sure and wrong 0 -> 0, truth in the "or" 1 -> 8; fresh sure and wrong 0 -> 0; made 54 sure and wrong 9 -> 0; real 16 and made 24 right unchanged, sure and wrong unchanged (1 / 0, 0). Item by item over 130 items: no first name changed, none made sure, none right before wrong now. Cost: sure and right falls (tune 10 -> 8, held 12 -> 8), Nahawand scale drills now say "or Bayati on sol".
- Tested: release and docs checks, 227 of 227 unit tests, the offline update test, an update from the real 910 files (Tap to update, take and setting kept, opens offline as 911 with REST and UPPER on in the cached module), the upload review test, the smoke test (16 screens online, 4 offline), a walk at 390 px with no error; notes, levels and tuning identical with REST and UPPER off and on (one real, one made recording, fresh processes); a made upload through the page shows "Nahawand on صول / Bayati on ري", not sure, in normal mode and in the private trial.
- Not tested: a real iPhone or iPad, the Safari engine (Chromium only).
- Next: the lead reviews release/911, sets a restore point, merges and pushes, then checks the public site serves 911.

### 2026-12-18 (late night) [claude] Maqam: a fresh exam part, Sikah and Huzam, Rast's falling si flat, a part is never sure (Builder 8b, all OFF)
- Plan (before coding): grow the exam with real recordings in the missing families (truth from two web sources or a
  player's on-screen title), judge what exists by family, then build the owner's video of the eight maqams: Sikah on mi
  half-flat, Rast falling through si flat. Proof wrong if any real name changes for the worse or "sure and wrong" rises.
- Fresh set (written before any namer ran): only 2 real items gained a truth (teacher TikToks titled Hijaz and Kurd,
  family only); no two-source truth for any of the 7 cached songs. Made melodies in all eight maqams plus Huzam
  (tools/lab/exam/maqam_made.mjs, 54 items, scored apart with --made; never claimed as real). Real Rast, Nahawand, Ajam,
  Saba and Sikah recordings with a known maqam are still missing: the owner has to give them.
- Found: the namer wrote "a part, so not sure" yet showed the name SURE when nothing else fitted (made: 9 sure and wrong).
- MAQAM_REST (off): such a name is never sure. MAQAM_DIR (off): Rast/Nahawand 7th by melody direction (falling notes may
  take si flat). MAQAM_SIKAH (off): Sikah and Huzam on half-flat homes, never sure; Rast not sure beside a strong half-flat
  third; my-songs.js shows "Mi½♭" and Move the song moves it.
- Numbers (right (sure) / SURE AND WRONG): MAQAM_NAME alone: tune 28 (10) / 2, held 25 (14) / 1 (tonos p1 "Nahawand on
  sol"), fresh 1 + 1 in "or" / 0, made 37 (30) / 9. All five switches on (REST, DIR, SIKAH, UPPER, JINS): tune 32 (10) / 2
  (both the doubtful teacher's انتحل), held 25 (9) / 0 with 8 more in the "or", fresh 1 + 1 / 0, made 53 of 54 / 0.
  DIR and SIKAH change none of the 77 real names (diffed); REST only lowers "sure" (held 14 -> 11, tune 10 -> 8).
- Measured alone and not built: phrase ends by falling step, first phrase against last (ledger).
- Not tested: no browser, no iPhone; my-songs.js display change only read, not run in the page.
- Next: get real recordings with a known maqam in Rast, Sikah, Nahawand, Ajam, Saba from the owner, add them to FRESH in
  maqam_exam.mjs, and judge REST + DIR + SIKAH on them before any goes on.

### 2026-12-18 (night) [claude] Maqam: MAQAM_NAME ready to switch on; a bigger exam; MAQAM_JINS and MAQAM_UPPER (Builder 8, all OFF)
- Plan (before coding): the namer's result was thrown away in the private trial, so first make it survive; then an exam big enough to trust (every recording with a known maqam and a reading or exact notes, a tune half and a held-out half written down first, copies of one recording always in one half, no sealed song); then sort every wrong name by kind and fix the biggest kind with witnesses that must agree before "sure".
- js/my-songs.js (private trial): when the worker returned res.maqamName (only when MAQAM_NAME is on), keepNamer (js/maqam-name.js) keeps its name and sureness; the review's listening cues stay only for the same home and family, its two regions only for the namer's own pair. Off: unchanged. Commit 29942fc.
- The exam (tools/lab/exam/maqam_exam.mjs; each home witness alone in maqam_witness.mjs): 75 items, tune 39 / held-out 36 (video maker readings with pYIN, the hard card's app readings and the dev noisy copies with pYIN of their audio, open-exam dev made items, the app's own song data for dev songs). Reader alone: tune 19, held-out 16 right. MAQAM_NAME (29942fc): tune 28, held-out 25; sure and wrong: tune 2 (both copies of the teacher's انتحل, truth doubtful: its 2nd step measures 0.95), held-out 0. On the hard card's 11 app readings it names 9 right (all four محتار Kurd on la; reader 4).
- The doubled "or" label ("Nahawand on sol or Nahawand on sol") repaired: alone it makes one held-out made part SURE AND WRONG. MAQAM_UPPER (off): a Nahawand clip that plays nothing in the 4th below its home is never sure and names Bayati a 4th below beside it (Bayati's upper jins). Held-out: sure and wrong 1 -> 0, truth in the "or" 1 -> 8, truth not named 10 -> 3; cost: Nahawand-on-do scale drills lose "sure" (still right).
- MAQAM_JINS (off): the family from the lower jins measured in the home's own octave (the pitch-class fit joined a high plain مي♭ to the low half-flat مي and liked Kurd on ري). Tune right 28 -> 32, held-out 25 -> 25, sure and wrong unchanged, nothing right before lost (a 2-note jins never overrules the reader's own name: on the echo copies it read 2.02 and took Bayati away). Letting 2 notes make a name sure made a held-out sure and wrong: not done (ledger).
- Wrong first names by kind (tune / held-out; reader -> 29942fc -> both switches on): same notes, wrong home 4/4 -> 1/0 -> 1/0; same notes once the quarter tone is read plain, wrong home 9/7 -> 3/8 -> 3/8 (made parts of حب من تحب resting on its upper صول: now "Nahawand on sol or Bayati on re"); right home, wrong family 0/0 -> 5/1 -> 1/1; family wrong, home unknown 0/2 -> 0/2 -> 0/2; truth doubtful 2/0 -> 2/0 -> 2/0. No wrong name here needs a key move.
- Not tested: any iPhone or browser (keepNamer only by unit tests); the sealed half; a real Rast, Nahawand, Hijaz or Sikah recording (none with truth). Unit suite 216 of 216.
- Next: the judge's run with MAQAM_NAME, MAQAM_UPPER and MAQAM_JINS on; settle the انتحل truth by ear; a real recording per family.

### 2026-12-18 (evening) [claude] MAQAM_NAME after the judge's run: the reader's own scales, and the reader's name first unless clearly beaten (Builder 3, OFF)
- The judge's run (a6b8737): notes identical on and off; hard card family 4 -> 8 of 11; but the clean real حب من تحب part became "Rast on do (or Bayati on re)" and its echo copy "Nahawand on re (or Bayati on re)": first name right 5 -> 3 of 5.
- Causes, from the judge's reasons: (1) the namer's own scale table had a Rast with both sib and si½b and a Nahawand with both sevenths, so Rast on do had exactly the notes of Bayati on re (then the home vote, دو 1.30 against ري 0.81 on that part, decided) and Nahawand was a superset that always fit best; (2) on the echo copy Nahawand and Bayati on ري were told apart by 1 note, so the first name was a coin toss.
- Fixes in js/maqam-name.js: the scales are now exactly the reader's (js/upload-analyze.js FAMILIES, NahawandNat shown as Nahawand). THE READER FIRST: when the reader's own name fits as well, it stays first unless another home beats its home by MARGIN 0.5 (from the tune set: the one move needed there, محتار 3 عجم فا -> كرد لا, won by 0.73), or the same home has 8 notes clearly siding with another family and more than with the reader's; else the namer's reading is the second name.
- Lab, after: tuned-on 5: right 3 -> 4 (unchanged), wrong with no second name 1 (the teacher's انتحل, for the owner's ear). Looked-at 11 (no longer clean): right 6 -> 8, among its names 9, wrong with no second name 0, and no recording right before is wrong or second now. Open exam dev, names only: made right 14 -> 14, among its names 16, wrong with no second name 3 -> 0; n-real 8 -> 8; n-made 0 -> 1; right before and not first now: 0 in every part. Made dev with measured pitch: right 14 -> 15, wrong with no second name 3 -> 0, none lost. MAQAM_SPELL still changes 0 notes.
- Not run: the judge's hard card and real copies again (it has the measured pitch for those). Unit tests 11 of 11.

### 2026-12-18 (late afternoon) [claude] MAQAM_SPELL in the lab: respelling half-flats where the measured pitch and the named maqam agree (Builder 3, OFF)
- js/maqam-name.js: MAQAM_SPELL (ON false) and spellChanges; run inside the MAQAM_NAME hook only when both are on and the name is sure. Where a written note name's measured pitches sit on the named maqam's own note a quarter tone away (at least 2 notes, 60 in 100 of them within 0.2 of it and 0.1 nearer it than the written key: the app's half-flat keys sit only 0.3 from the plain ones), every note of that name is respelled to the maqam's key in the same octave (مي♭ to مي half-flat, or back). No time, no other name, no note added or removed. Unit tests: 11 of 11 in maqam-name.test.mjs.
- Lab: maqam_fine.py --audio measures pYIN (22050 Hz, hop 256, as the reader's track) for exam items; maqam_name.mjs --spell-list / --spell score it per changed note against the chart. Run once through the lock on the open exam's 40 dev made recordings (reader 908 cache 2cb404e555), and on the 24 video-maker readings.
- Result: 0 notes changed anywhere (0 right, 0 wrong). The video-maker readings are already written in the right scale, so nothing to do, and no change on the كرد recordings (محتار). The made حب من تحب parts, where the reader writes مي♭ for the half-flat (6 notes), are parts that do not come to rest on ري, so the name is not sure and the spelling does not act. Safe, but not shown to help yet: it stays OFF until a recording where it would act exists (the judge's new set by type of upload).
- By-product, the namer WITH measured pitch on the same 40 made dev recordings (not looked at before with pitch; nothing in the namer changed): maqam right 14 -> 15 of 24, right among its one or two names 14 -> 16, wrong with no second name 3 -> 1 (حب من تحب tonos part 1, a part resting on صول: Nahawand on sol).
- Next: wait for the judge's run of MAQAM_NAME; do not tune the namer until the new looked-at set exists.

### 2026-12-18 (evening) [claude] Build 2026-12-18.910 is LIVE: the maqam namer is on
- The owner: "we need to find a maqam fix high priority , no manual key". Builder 8 made MAQAM_NAME ready (29942fc: the private trial in js/my-songs.js kept overwriting the namer's name); a release agent merged it on release/910, switched it on, removed the repeated "X or X" label while keeping such a name not sure (a first form of that repair had made one made item "sure and wrong": caught by Builder 8 before release), and raised the build.
- Restore point first: restore/before-910 (a git tag) at 76209bb, and a backup of every branch restored once into an empty folder. Pushed to main (fast-forward to a466492) at 19:14; the public site serves 910.
- Checked before the push (release agent, then the lead on main): release check, docs check, 214 of 214 unit tests, the offline update test, an update from the real 909 files, the upload review test, the smoke test, a walk at 390 px; notes, levels and tuning identical OFF against ON on three recordings (real, made, 3 minutes), only the maqam fields differ; the page shows the namer's name in both modes.
- Numbers: in `STATE.md` "Live now". Not tested: a real iPhone or iPad, the Safari engine.
- Next: Builder 8b (maqam, branch fix/maqam): an unseen "fresh" set in the families with no real recording yet (راست, نهاوند, حجاز, صبا, عجم, سيكاه), then سيكاه with a separator from راست, راست's falling سي بيمول, parts that rest high; MAQAM_UPPER and MAQAM_JINS (OFF) wait for that unseen judgment. Builder 4b (key, fix/key): the key witness made to work where the app runs it.

### 2026-12-18 (afternoon) [claude] MAQAM_NAME: the maqam named from measured pitch and where the tune rests (Builder 3, OFF)
- Plan (written before coding): the reader snaps notes to the scale it fitted, so a half-flat second step written plain (بياتي read as كرد or عجم) cannot be fixed from the names, and same-note readings (عجم فا = كرد لا) need the home. Idea: fit every family x tonic to the MEASURED pitch of each note (quarter tones kept apart; template matching on pitch distributions, Gedik and Bozkurt 2010), then choose among the near-equal fits by a home score (time held, phrase ends, the last notes, the lowest note held often). It names a second maqam when the notes that tell two apart are fewer than 8, or when the piece does not end on its home with two phrase ends there (a part). Proven wrong if it names a wrong maqam with no second name on recordings it was not tuned on.
- js/maqam-name.js (MAQAM_NAME, ON false), the hook in js/upload-analyze.js (one import line, one call before completeAnalysis; only res.maqam, maqamFamily, tonic, maqamOr and a new res.maqamName change, never a note), sw.js lists the module. Lab: tools/lab/exam/maqam_fine.py and maqam_name.mjs (exam README item 15). Unit test tools/ci/unit/maqam-name.test.mjs; 204 of 204.
- Numbers, from readings that already exist (the video maker's 24 readings with pYIN; truth in the reader's own key; sets written before the first run). Tuned on 5 (محتار 3, راح, the teacher's انتحل, حب من تحب whole, اعبر): right reader 3 -> new 4, wrong with no second name 1 (the teacher's انتحل: its second step measures 0.95 half steps, كرد, against the sheet's بياتي). Looked at only, 11 with a family: right 6 -> 7, right among its one or two names 8, wrong with no second name 5 (reader) -> 0. Open exam dev, names only (no measured pitch in that cache): made right 14 -> 14 of 24, among its names 14 -> 16, wrong with no second name 3 -> 1; n-real 8 -> 8; n-made 0 -> 1 (3 among its names).
- Honest limits: the look-only set was run once, then two general faults it showed were fixed (a quarter-tone last note inflated the last-note vote; a part was named alone), so those 11 are no longer clean. محتار recording 1 ends on ري and is named "Nahawand on re or Rast on sol" (wrong but not sure). One wired run in the reader (محتار 4, the lock, 4 min): Kurd on la, sure; the reader alone says Ajam on fa.
- Not run: the hard card and the open exam with the switch ON (the judge's one run), any iPhone. The known-songs table's heard_home for the posted انتحل ("do") disagrees with its own shift (+2 from la gives sol); scored as sol.
- Next: the judge's run; then MAQAM_SPELL (OFF), respelling a degree only where measured pitch and the named maqam agree.

### 2026-12-18 (afternoon) [claude] Build 2026-12-18.909 is LIVE: a stopped upload goes on where it stopped
- Builder 1 prepared it on the upload branch (f3927c3) and reported GO; the lead checked a test merge outside Repo (90a6a48): release check, docs check, 197 of 197 unit tests, the offline update test PASS, the upload review test PASS, a walk through five screens at 390 px with no error, a scan for paths, keys and recordings: nothing.
- Restore point first: restore/before-909 (a git tag) at 5358b28, and a backup of every branch restored once into an empty folder (it showed that tag and build 908).
- Pushed to main at 13:12; the public site serves 909 (`version.json`, `sw.js`, `js/app.js`, `js/upload-resume.js`), four screens opened there with no error.
- The owner asked whether the new build is better than the last: the openings (30 s) of three of his recordings read by the 2026-12-14.4 reader and by 908 give identical notes and maqam (168, 138, 79). So the reading itself is unchanged on them; what is new is the resume, the speed, and one tremolo on the exam.
- The same day his ear became the tester: his findings, their causes and guards are kept by the lead outside this repo; three fix branches (fix/maqam, fix/key, fix/picks) are in work, each behind a switch that is off, none merged.
- Not tested: a real iPhone or iPad, the Safari engine, a real stop by the phone.
- Sections changed by this entry: summary 2; `STATE.md` "Live now".
- Next: the owner tries a long upload on his iPhone; the judge's run of MAQAM_NAME, then the lead merges or sends it back.

### 2026-12-18 (noon) [claude] Build 2026-12-18.909 prepared (not live): long uploads go on after a stop; memory checked
- What 909 adds to 908: UPLOAD_RESUME (on), READ_MEMO (on), and the restart message for a second stop at the same point ("trim it to the part you want (1 or 2 minutes) and choose it again"; seen once in Chromium: stopped in The Ear, chosen again, stopped again in The Ear). BUILD, version.json and CACHE say 2026-12-18.909; js/upload-resume.js is in the worker's list.
- Memory of the page process (Chromium, 3 min recording, the same notes and maqam as the reference in every run):

  | Run | The Ear | Tremolos | Whole upload |
  |---|---|---|---|
  | resume off, twice | 486 / 476 MiB | 465 / 392 | 571 / 529 |
  | resume on, twice (with the save after the reader) | 347 / 338 | 503 / 277 | 596 / 430 |
  | resumed in a new browser process, twice | 477 / 442 | 475 / 519 | 514 / 531 (81 s and 90 s instead of about 260 s) |
  | resumed after a reload in the same process | 590 | 473 | 670 |
  | before both switches (b0f9fd8) | 482 | 567 | 606 |
  | 5 min: before both switches / with both | 529 / 379 | 411 / 350 | 792 / 714 |

- The lead's 841 MiB was the stopped page's memory still held by the same process after a reload: the page's own JS memory is 34-37 MiB in every run. A page the phone ends starts again in a new process (the "new browser process" rows).
- Busy machine: the second "on" run, the 3 min "before" run and both 5 min runs ran while video jobs ran; their times are not measurements (their memory and notes are).
- Tested: an install of 908 (the real 908 files) sees Tap to update, loads 909, keeps a saved take and a setting, and opens offline (a scratch copy of tools/lab/offline_update_test.cjs serving the old tree, then the new); the usual offline update test; unit tests; docs check.
- Not tested: an iPhone, the Safari engine, a real stop by the phone.

### 2026-12-18 (evening) [claude] KEY_WITNESS on the final notes: شكواي and اعبر written in the fingered key end to end (Builder 4b, branch fix/key, OFF)

- Plan (before coding): the witness was proven on the reader's final names but the app ran it on the first names, where the neck guard blocked both +5 moves (analyst, swap test). So run the same witnesses on the FINAL notes and rename the finished reading (a move changes no sound: names - x, offset + x). Proven wrong by any false move on the sets below, or by a right reading that moves end to end.
- js/key-witness.js: `keyWitnessLast` (renames every key in the result, nearest key within 0.3 so quarter tones such as la half-flat 56.5 land on mi half-flat 51.3; refuses a move that leaves a main note without a key), guards LOW (no oud under -3.6, readTuning's own bound) and REG_MIN (the tune's middle note not below ري), `f0Fast` (one FFT a note, no quality gate). js/upload-analyze.js: the import, the old hook gated by `KEY_WITNESS.FIRST` (false), the new hook on analyze's return line (3 lines). Lab: tools/lab/exam/key_last.mjs, key_lists.mjs; unit tests 13 of 13, suite 210 of 210.
- From cached readings (no reading made): hard card 10 of 10 (readings 551562dc46), held-out 3 46 of 52, exam dev made+noisy 50 of 52 (truth measured from the made notes), video maker 14: 2 of 3 with truth; 0 false moves on every set. Misses are +1/+2 short takes and انتحل -2 (no open strings to read). Fast pitch: the same decisions on every item, 1.6 to 1.9 ms a note against 29 to 39 ms.
- End to end (reader 2dbb5619c7 with KEY_WITNESS.ON, one recording per process, under the lock): شكواي right 1 -> 247 of 276, maqam Bayati on re (key right); اعبر Saba on la (key right; strokes 140 of 161 and extra 6 unchanged); حب من تحب (control) 184 of 203, unchanged, no move.
- Failed (ledger in the private exam/key folder): the drum-filtered sound for the scatter (loses شكواي); register, fourths and lowest-note as movers on their own; the outside tuning bank as a third witness changes no result (its raw best agrees on شكواي, اعبر, من عذابي and vetoes the one register veto too), so it is not ported.
- Not tested: the open exam and tremolo exam with the switch on, the sealed half, an iPhone. A move on من عذابي (-2, Hijaz on do -> Hijaz on re) is made by all three witnesses; its truth is not known. SOFT_GAP after a KEY_ON move: a one-line patch, not committed (0 of 78 readings exposed).
- Next: the judge's full run with KEY_WITNESS.ON = true (FIRST stays false); then the screen line from keyWitness.words.

### 2026-12-18 (afternoon) [claude] KEY_WITNESS in the reader, OFF: the key from the open strings and the neck (Builder 4, branch fix/key)

- Plan (before coding): the lab key witness (open strings by pitch scatter + where the notes lie on the neck) as an app module with the two guards written down after the second held-out run (7 different names or more; no move when "no move" cannot be scored) plus 2 steady open-string notes and "the move lands on a usual home of the same notes". General because it reads the player's own strings, not a song. Proven wrong by any false move on recordings it never saw.
- Measured first: 267 of the hard card's 291 wrong names are ONE recording (شكواي); the pooled 80 could be reached by moving it alone (the lead now measures per recording).
- Measured: on names taken at readTuning (pyin window pitch) the witness found 7 of 10 on the hard card and missed both recordings that need a move; on the reader's names 9 of 10, 0 false moves. So the hook runs after the first naming (and the KEY check) and, on a move, names the notes again in the moved reading, as the KEY check does.
- js/key-witness.js (KEY_WITNESS.ON false); js/upload-analyze.js: the import, a 2-line hook after the KEY check, and a result field `keyWitness` that is absent when off (so readings with the switch off are unchanged). sw.js lists the module. Unit test tools/ci/unit/key-witness.test.mjs (8 of 8). Lab: tools/lab/exam/key_witness.mjs read / score (exam README item 15).
- Hard card (tuning set; the reader's cached final names, --final b26e897118): 9 of 10 right, 0 false moves; moved شكواي +5 (string 1 may be فا, about 1 half step low) and اعبر +5 ("either about 2 high, or a فا string about 3 low"); missed the posted انتحل (-2 needed; the six strings name -2, the top three +3).
- Held-out set 3, written before any run (private keywitness/heldout-3): 48 of the owner's takes not in the exam + the 4 dev n-made copies, read with the whole reader and the switch ON (two locked runs, 268 s and 642 s): 0 false moves, 46 right, 6 needed a +1 or +2 the witness did not see (short takes, no open strings to read). With the new guards off, also 0 false moves there. Closest call: an n-made copy where the open strings named +5 by 0.0999 against the margin 0.1 (the six strings named 0 too).
- The "no oud 3+ half steps high" guard: with it off, nothing changes on the hard card or held-out set 3; on last night's video readings two more moves (-5 on تقاسيم بيات and جادك الغيث), the two recordings it was written after. It carries exactly those two.
- Not tested: the hard card read end to end with the switch ON (the judge's run), the open exam and tremolo exam with it ON, an iPhone. The words are in the result only; the upload screen does not show them yet (js/my-songs.js, not this builder's file).
- Next: the judge's full run with KEY_WITNESS.ON = true; then the screen line from keyWitness.words.

### 2026-12-18 (morning, 11) [claude] The reader faster with not one number changed (READ_MEMO, ON)
- js/upload-analyze.js (reader): READ_MEMO gives back a result already computed instead of computing it again: the pitch read of a note window (pyinF0: 1633 calls, 825 different, on 60 s), the partials of a note window (peaks), the window shapes (Hann, per length), and in witnesses the partial match of every other note, which was computed again for each note (time grew with the square of the notes).
- Proof, `node tools/lab/exam/same_reading.mjs READ_MEMO <recordings>` (new: reads each recording with the switch off then on and compares the results field by field, only the run's own time and the switch list left out): 11 of 11 exactly the same (dev real: pilot-auto, Player 1 حب من تحب, owner-video1, pilot-song1; made: three حب من تحب dev copies; damaged: echo; hard: اعبر, شكواي with a hand drum; the 3 min recording). Since the results are identical, every exam card is unchanged; the cards were not re-run.

  | Recording | Off | On | Less |
  |---|---|---|---|
  | 6 recordings of 11 to 79 s (Node) | 178 s | 153 s | 14 % |
  | 3 dev real of 46 to 64 s (Node) | 180 s | 158 s | 12 % |
  | 3 min (Node) | 254 s | 202 s | 20 % |
  | 60 s upload in Chromium (reader step) | 60.6 s | 54.3 s | 10 %; saved notes and maqam the same |

- The Node timings ran while one video job of the other builder was running (the same for off and on, which alternate per recording); the Chromium pair began with one job running and ended with none.
- Off in one step: `READ_MEMO = { ON: false }`. Unit test tools/ci/unit/read-memo.test.mjs; 197 of 197.
- Not tested: an iPhone, the Safari engine, 5 min with this switch.
- Next: the reader's two big costs stay (CREPE about 26 %, pyin's FFTs about 35 % of its time): a WebAssembly CREPE or fewer frames would change numbers and needs the exam; the iPhone test of a long upload decides whether that is needed.

### 2026-12-18 (morning, 10) [claude] UPLOAD_RESUME switched ON: a stopped upload goes on from its last finished step
- Before / after (Chromium on the Mac, `tools/lab/ui-tests/upload-phone-cost.cjs`; the page reloaded as when the phone ends it, then the same file chosen again):

  | Recording | Stopped at | Second try, off (from the start) | Second try, on | Notes and maqam |
  |---|---|---|---|---|
  | 60 s | 5 s into The Ear | 99 s | 39 s | exactly the uninterrupted run's |
  | 60 s | 25 s after the reader (tremolos) | 99 s | 30 s | the same |
  | 5 min | 30 s into The Ear (451 s in) | about 493 s | 145 s | the same |

- Cost when nothing stops (60 s, machine quiet: no render, ffmpeg or video pipeline running): off 99.2 s, on 99.3 s; the same notes. Peak memory of the page process 548 / 576 MiB (it varies by about 100 MiB between runs; the earlier 366 MiB run was taken with renders running).
- Correction to the entry below: its timings (60 s, 3 min, 5 min) were taken while the video maker was rendering, so they are slower than a quiet Mac; the 60 s quiet run is 99 s (reader 61 s, The Ear 15 s, tremolos 21 s).
- Also fixed: after a resume the bar sat at 99 % through the tremolos (the reader's time counted as 0 s); the first try's reader time is now kept with the step: 0 % at The Ear, 15 % at the tremolos.
- Off in one step: `UPLOAD_RESUME = false` in js/upload-resume.js, or on one device localStorage `oudcoach.uploadResume` = `false`. js/my-songs.js (upload section): startStep keeps a kept step's time.
- Tested: unit tests 196 of 196, release check, docs check. Not tested: an iPhone, the Safari engine, a real stop by the phone.
- Next: the reader itself faster without changing a number (READ_MEMO, in test: 2 of 2 recordings exactly the same, 7 % less time).

### 2026-12-18 (morning, 9) [claude] Long uploads: where they stop, measured; a finished step is kept (UPLOAD_RESUME, off)
- Measured with `tools/lab/ui-tests/upload-phone-cost.cjs` (new): the real file input in headless Chromium on the Mac, one recording cut to 60 s, 3 min and 5 min (private, not in git), every step's time, the page process's peak memory (it holds the page and its workers) and the page's long tasks. The Mac was shared with other work, so times vary by up to a third.

  | Recording | Open + resample | Reader (worker) | The Ear | Ear tremolo | Total | Peak memory |
  |---|---|---|---|---|---|---|
  | 60 s | 1 s | 66-99 s | 17-19 s | 24-25 s | 108-145 s | 366 MiB |
  | 3 min | 1 s | 206 s | 59 s | 28 s | 295 s | 484 MiB |
  | 5 min | 2 s | 355 s | 105 s | 30 s | 493 s | 554 MiB |

- CPU slowed 4 times: Chromium slows the page only ("Operation is only supported for pages, not workers"), so the reader cannot be slowed. Page only, 60 s: The Ear 17 -> 26 s, tremolos 24 -> 32 s, the longest page freeze 388 ms. A phone 4 times slower would need about 4 x 493 s = 33 min for 5 minutes (an estimate, not a measurement).
- The bar stands at 41 % when The Ear starts and passes 50 % inside it (60 s: 50 % at 112 s of 145). So "stops at about 50 %" means the page died AFTER the reader had finished, with three quarters of the work done, and all of it was lost.
- Why it dies is not proven. Not memory in Chromium (554 MiB at 5 min, about 40 MiB more a minute); not page freezes (510 ms worst). Most likely time: 8 min on the Mac becomes 15 to 30 min on a phone, and an iPhone suspends a page that leaves the screen and may end it. The Safari engine, which makes two offline audio renders for each note The Ear checks, can only be judged on his phone.
- Fix, behind UPLOAD_RESUME (js/upload-resume.js, OFF): after the reader, The Ear and the tremolos, the result so far is kept on the phone (one recording, one day). Choosing the same recording again (the restart message says so) goes on from the last finished step. Kept only for the same sound (a fingerprint of the decoded samples), the same build and options; cleared when saved or cancelled. Nothing is computed differently. js/my-songs.js (upload section): finishReading's `from` / `save`, the start of the reading, the restart message. sw.js lists the new file.
- Tested (switch on, 60 s): page reloaded 5 s after the reader (inside The Ear) and 25 s after it (inside the tremolos), the same file chosen again: the saved notes of every pass and the maqam are exactly the uninterrupted run's; the second try took 42 s and 30 s instead of 145 s. Unit tests 196 of 196 (3 new), release check OK.
- Not tested: an iPhone, the Safari engine, a real stop of the page by the phone, the 3 and 5 min recordings with the switch on.
- Next: switch it on after the 5 min interrupted test; then make the reader itself keep its work in pieces (half of its pyin calls are repeats: measured 1633 calls, 825 different, on the 60 s recording).

### 2026-12-18 (morning, 8) [claude] Build 2026-12-18.908 is LIVE
- The lead checked the branch itself after Builder 1's GO: a test merge outside Repo (ca12a39): release check OK, docs check OK, 193 of 193 unit tests, the offline update test PASS, the upload review test PASS (Chromium), a walk through home, songs, upload, tuner and settings at 390 px with no page error and no missing file, and a scan of what the merge adds for paths, keys and recordings: nothing.
- Restore point first: tag restore/before-908 (a git tag) at fb67e57 (build 2026-12-14.4) pushed, and a backup of every branch that was restored into an empty folder and showed that tag and that build.
- Pushed to main; the public site served 908 after about a minute (`version.json`, `sw.js`, `js/app.js`), four screens opened there with no error, cache `oud-coach-2026-12-18.908`.
- Not tested: a real iPhone or iPad, the Safari engine (not installed here), the sealed half, the Xcode copy.
- Sections changed by this entry: summary 2, 4 and 7; `STATE.md` "Live now".
- Next: the owner tries one upload and one Slowly lesson on his iPhone; if anything is worse, main goes back to restore/before-908 (a git tag) with a new build number so installs update.

### 2026-12-18 (morning, 7) [claude] Release checks for 2026-12-18.908 (branch head 842e8c7) against live 2026-12-14.4

All switches as they are (NEAR_KEY on; DOUBLED, MAQAM_HOME, HOME_SOUND, REPICK off; REPICK and MAQAM_HOME not called). Dev half only; the sealed half not run. Live = main's files (git archive), its cached readings (analyzer 2cb404e555) scored by today's scorer and answer key; head = analyzer 63635b7e3c, read fresh (14.5 min, 3 jobs).

| Check | Live .4 | 908 head |
|---|---|---|
| made RIGHT / added / strict | 96.7 % / 1 / 96.6 % | 96.7 % / 1 / 96.6 % |
| real / takes / n-real RIGHT | 92.1 / 78.2 / 83.0 % | 92.1 / 78.2 / 83.0 % |
| n-made RIGHT / added | 95.5 % / 0 | 95.5 % / 0 |
| maqam right (made, real, n-real, n-made) | 14/24, 2/2, 8/8, 0/4 | the same |
| tremolo exam dev, strict | 33 of 34 | 34 of 34 |
| as saved (saved.mjs): made, real, n-real, n-made | 96.9, 94.6, 84.1, 95.7 % | the same |
| as saved, takes: sure notes right / wrong among sure | 67.3 % / 10 of 47 (Ear error on 1) | 69.1 % / 10 of 48 (no Ear error) |
| حب إيه Player 4 recording as the mic, Slowly / In time (run_test.js) | 23/39, 10/25 | 23/39, 10/25, no page errors |
| متشابهة بالدور, analyzer alone vs its 90-note chart | 86/90, extra 3, no tremolo span | 86/90, extra 3, no tremolo span |

- The .4 audit's 87/90 and "1 of 3 tremolos" were not reproduced by this measure (analyzer alone: 86/90 and no span on both builds); its numbers were probably taken after The Ear on the page. Not measured as saved here.
- Update from the real live files: an install of .4 shows "A new version of Oud Coach is ready · Tap to update", the tap loads 908, a saved take and a setting survive, it opens offline (a test copy of the update test serving main's files, then the branch's). tools/lab/offline_update_test.cjs PASS. Smoke 16 screens online, 4 offline, OK. 193 unit tests, release check OK. git diff --check main..HEAD: one blank line at the end of tools/ci/unit/pick-review.test.mjs (cosmetic).
- Listening: js/audio.js differs from main only by an optional guard (guardEnabled false unless the Studio preview and a trial setting are on); the lessons above read the same on both builds.
- Not tested: a real iPhone (mic, playback, home-screen install), the sealed half, the Xcode build.
- Verdict for the lead: nothing lower than live; GO from these checks, with the iPhone check still open.

### 2026-12-18 (morning, 6) [claude] Key witness, three fixes and one held-out run: 2 false moves, stays in the lab

- tools/lab/exam/key_witness.py, chosen on a tuning set (the 11 hard items + the two Player 1 parts that fooled it): witness 1's move must beat no move by 0.1 (MARGIN); the six-string chain must name the same move (FULL); no move that makes the oud sound 3 or more half steps HIGH, the فا reading excepted (HIGH); the low courses (fa, do 36) count as in reach when played as steady open strings. Tuning set: hard card 10 of 10 right (was 9; شكواي now moved), the two parts no move; margins 0.0 to 0.1 gave the same, 0.2 lost شكواي.
- Held-out set written BEFORE the run (private exam folder, keywitness/heldout-2.json, 2026-12-18 07:5x; the rule frozen in rule-frozen.txt): the open exam's dev made part (38 with a key, 2 chromatic drills not scored) and the owner's dev takes (18), all "no move". One run (a print crash after 11 items, a None format, fixed in the print only and the same run repeated): 54 of 56 right, 2 FALSE moves: a made recording (first-tunes, mahla-nourha, -2) and one of his takes (-3).
- What fooled it: few different notes (6 names and 4 names), where two names that happen to be steady fit a moved chain; on the take the score at no move does not exist (fewer than two open names), so the margin was not applied. Also, made recordings reuse one pluck per note name, so pressed notes are as steady as open strings there: scatter has nothing to read on them (a weakness of that held-out part, said, not used to excuse the miss).
- So KEY_WITNESS is NOT wired into the reader (lead's decision: it stays a hint in the video maker, never applied; the held-out sets are nearly used up and a rule fitted three times does not go into his app). Next idea, written down and NOT done: two guards, a minimum number of different note names (and of open-string candidates), and no move when the score at no move cannot be computed.
- For the video maker (a hint, never applied): `key_witness.py --one <audio> <reader result.json> [name] --json <out.json>` writes [{id, move, witness1, why, applied: false, tuning, line}]; line is empty when no move is named. Tonight's jobs: lines for اعبر على جفوني (+5, "either about 2 half steps high, or string 1 is فا and about 3 low"), انا الي عذبني حبيبي (+5, string 1 may be فا), من عذابي (-2); the high-tuning check now stops the implausible -5 moves on تقاسيم بيات and جادك الغيث. tools/lab/exam/midi.json: the app's key -> midi map for readings made outside the exam.

### 2026-12-18 (morning, 5) [claude] The key witness on recordings it had not seen: two false moves, NOT wired into the reader

- tools/lab/exam/key_witness.py takes --list (held-out recordings with their own readings). Nothing in the reader changed.
- (a) Normal ouds, the right answer "no move": the open exam's DEV real and n-real parts (10 readings of build 908; the sealed half not read): 2 FALSE moves of -5, on the clean Player 1 حب من تحب parts p1 and p2 (the 8 damaged copies: no move). What fooled it: witness 1 uses only strings 1-3; at -5 the steady la 45 (5 notes, 0 cents) and re 50 make "sol re la" beat "do sol re" by 0.02 (0.85 against 0.83), and the neck cannot object (every note is in reach either way). The same player's whole upload (hard card) gave no move. Candidate fixes, NOT tuned on this: a margin over no move, and agreement with the full chain (do sol re la fa do), which keeps 0 here. They need a new held-out set before any use.
- (b) Tonight's video maker readings (the video maker's own reader copy, original sound, singing not removed): moves +5 اعبر على جفوني (right: Saba on La), +5 انا الي عذبني حبيبي, -2 من عذابي, -5 تقاسيم بيات, -5 جادك الغيث; no move on راح, حب من تحب, متشابهة بالدور, أحب الليل والسهره (right where checkable: known Bayati on re, and for the last two the app's chart labels, hand labels), and on اسمحيلي يالغرام, دمعة حزن, هزمتني, خطر غصن القنا (nobody can check). عيني يامطراي: +7 vetoed (weak truth). تقاسيم بيات and جادك الغيث would mean an oud 5-6 half steps HIGH: implausible, so likely false moves too.
- (2) The فا-string case (شكواي): the veto came from its low strings. After the right +5 its steady open notes are fa 41 (3 notes, 0 cents), la 45, re 50, sol 55, do 60, and it plays down to do 36 and re 38: the neck's lower edge (41 + x) did not allow the low courses. Pitch classes cannot tell "string 1 is فا" from "the whole oud a fourth away"; only the sounding pitch can: شكواي would be an oud tuned UP 3.8 half steps (impossible), so فا tuned 1.2 low; اعبر would be up 2.2 or فا 2.8 low: not told apart. The tuning sentence now says so for 1 to 3 half steps high ("either ... or ...").
- Decision (the lead's rule): a false move on held-out normal ouds, so KEY_WITNESS is NOT wired into readTuning. Next: full-chain agreement + a plausible-tuning check (no move that makes the oud sound 3 or more half steps high unless it is the فا case) + the low courses in the neck range, judged on a fresh held-out set (the owner's own takes; recordings not yet used).

### 2026-12-18 (morning, 4) [claude] The key from two witnesses, and the tuning in words (lab, not in the reader)

- Added tools/lab/exam/key_witness.py (exam README item 14). Witness 1: the open strings by pitch scatter (open_strings.py, unchanged). Witness 2: where on the neck the notes lie: for a move x, the share of the written notes inside first position (41 + x .. 67 + x in the reader's names). The move is applied only when witness 1 names it and beats no move, and the neck share at x is not under the share without a move by more than 0.02.
- Hard card, build 908's cached readings, the move each reading needs (TRUE_X in the tool, with its source): no move at all 7 of 10 right; witness 1 alone 8 of 10 (2 WRONG moves: محتار 1 and 2, with singing, -5); both witnesses 9 of 10, no wrong move: اعبر +5 and انتحل (player) -2 moved, محتار 1 and 2 kept (the neck: 0.90 and 0.95 of the notes in reach at -5, 1.00 without). Still wrong: شكواي (its string 1 is فا; the neck vetoes the right +5, 0.95 against 1.00), as before. عيني (weak truth) no longer moved.
- Honest limits: the veto threshold was chosen on these same 11 items (no held-out set); انتحل's answer (-2) comes from the oud measured 3.3 half steps low, which is not independent of witness 1. Voice-removed sound (--sep, the video maker's oud.wav for the four محتار) changes nothing: witness 1 still names -5 on recordings 1 and 2.
- Tried and dropped: "open strings ring longer" (the decay of each note's partials) as witness 2: its best move changed with each window setting (0.2, 0.25, 0.3 s minimum: three different answers on most items). Noise here.
- Tuning in words (printed per item, the cause is not claimed): "his oud sounds about 3 half steps low" (انتحل player, measured 3.3 before), اعبر "sounds about 3 half steps low; his open strings sit one string over (string 1 may be فا)". The words cannot tell "tuned up a fourth" from "one string over": they say the one a hand can tune. حب من تحب Player 1 reads "about 3 half steps high" (a tuned-up oud or a sped-up video: not measured which).
- Not built into the reader (js/upload-analyze.js unchanged). Plan: in readTuning, among the readings with the same sounds (tonic T at offset d and T + k at d - k), take the one the two witnesses name instead of the usual tonic, behind KEY_WITNESS (off); the scatter needs one long FFT per note (about 2 to 5 s a song in JS); then put the sentence in the result (keyWords) for the upload screen. Judge: the hard card's key right (now 1 of 11 at 908) and the open exam's made and real parts unchanged.
- The video maker's known-songs table: its heard_home field now says what it is (the home the reader NAMES, not the sounding pitch).

### 2026-12-18 (morning, 3) [claude] REPICK, the fast re-picks inside written notes: tried, not good enough, not wired in

- Added js/repick.js (REPICK, ON false, NOT called by the reader, so every reading is unchanged and the exam's reader hash too) and tools/lab/exam/repick.mjs (exam README item 13): STUDY-2's three witnesses (the note's own partials jump, more than the bands between them, with a treble click) ported to the reader's 22050 Hz sound, applied to build 908's cached readings. Unit test not added (nothing in the app calls it).
- The study's rule (made dev, 40 recordings, 989 s): ADDED 1 -> 146 (0.15 false a second), recall of same-pitch repeats taken out of the reading 234/319 (73 %). On the hard card: notes right 378 -> 383, extra 147 -> 245; اعبر strokes right 140 -> 146 of 161, extra 6 -> 67.
- What tells true from false, measured on labelled candidates: the false ones on made recordings sit low (median 8.6 dB under the note's first peak; true ones about 0 dB); on real recordings most false ones are the SAME stroke seen again 35-75 ms after the written note, or a DIFFERENT note struck that shares partials (wrong name). Not separating: a drum-thump band under 150 Hz, a "rival note" test (true re-picks have rivals rising too), the treble click alone.
- Strictest rule kept as the knobs (the partials back to the first peak, 75 ms after the note's start, treble 7 dB): made ADDED 1 -> 1 (0 false in 989 s), recall 88/319 (28 %); real Player 1 RIGHT 187 -> 189; hard card notes right 378 -> 382, extra 147 -> 152; اعبر strokes right 140 -> 142, extra 6 -> 11 (lower-bound truth). Inside the checked spans of the real recordings: 5 true, 7 not (2 the same stroke again or another note's name on حب من تحب, 3 on محتار 3, 1 on راح). About half is wrong, so it fails "no extra notes, no wrong notes": not wired in, switch off.
- Tremolo exam not run (nothing in the reader changed). Open exam not re-run (same reason).
- Next idea (not done): name the stroke, not the host: at each candidate, read the pitch from the jump itself (the partials that rise, as strokeKeys does) and write it only when that pitch is the host's; and judge on a recording with every pick known AND a drum (a made recording with a drum loop under it).

### 2026-12-18 (morning, 2) [claude] Known songs: confirmed maqams are used, not guessed (video maker); a plan for the app

- The video maker's table of confirmed songs (its engine/known-songs.json; its page reads it, owned by Builder 2, who committed it with a pipeline step that applies the move) now holds what was confirmed tonight: حب من تحب Bayati on Re; محتار ادور انا Kurd on La; انتحل شخصيتك Bayati on La (the posted player; the teacher's version in Re under "versions"); شكواي للي يفتهم and شكواي Bayati on Re (string 1 tuned to fa, the recording read 5 half steps off); راح الحبيب راح Bayati on Re; اعبر على جفوني Saba on La (it SOUNDS on re: the oud is 5 half steps above the fingering). Each entry keeps maqam/key/date as the page reads them and adds family, home (as fingered on a standard oud), heard_home and shift (half steps to add to the reader's notes; the hard card's "best key shift" agrees: شكواي -5 makes 247 of 276 right).
- No app code changed. Proposal for the app's "make a song / pick a song and play" (not built): a small js/known-songs.js with the same answers keyed by the title as song-search's words() normalizes it, behind KNOWN_SONGS (OFF). When the upload's name matches: (1) the maqam label comes from the table (maqamRead with from: 'confirmed', no "or" name); (2) the shift is offered through the existing key move (my-songs moveMine, always from the song as read) and applied only if the moved notes fit the confirmed maqam at least as well as the unmoved ones, never blind; (3) the screen says it in words ("confirmed: Saba on La; his oud sounds 5 half steps higher"). Judge: the hard card with names given (key right must rise on the six songs, notes right must not fall; شكواي should go from 1 to about 247), and the open exam unchanged (none of its songs is in the table). A song not in the table reads exactly as now.
- Next: REPICK behind a switch.

### 2026-12-18 (morning) [claude] Several recordings of one song agree on its home (lab)

- tools/lab/exam/agree.mjs (README item 12): the recordings' notes that another recording also plays (same three notes around them) vote for the home note (how long, the pause after, the last note); the maqam is named after the home among the readings with the same notes. Lab only, no reader change, no switch. Writes a small JSON per song for the video maker (kept with the hard exam, outside git).
- محتار ادور انا, the four recordings (all read Ajam on fa): home la, margin 0.66 -> Kurd on la (right; 95 % of the notes agreed, 15 only in one recording). Control, شكواي with its two recordings (read Bayati on sol): home si-flat, no reading with the same notes rests there, so no name (the truth in that key is sol: not right, but it says nothing rather than a wrong name).
- Next: known songs table; REPICK behind a switch.

### 2026-12-18 (night, 5) [claude] Home votes at real quiets: tried, worse, off

- js/upload-analyze.js: HOME_SOUND.QUIET (false) and quietStarts: phrase ends where the whole band's level falls 20 dB under the file's loud level for 0.25 s or more (used when a file has 2 or more), the stretch sounding when the quiet starts votes. No voice-removed sound exists in the reader's path, so the whole band is used; singing can fill a quiet.
- Hard card with HOME_SOUND on: QUIET off key 3 of 11, family 5 of 11; QUIET on key 2 of 11, family 5 of 11 (the teacher's انتحل now hears its home on mi; محتار 1 si). Worse, so QUIET is false; with it false the reader is exactly as in the entry below. Open exam not run (nothing changes with the switches off).

### 2026-12-18 (night, 4) [claude] The home note heard in the sound (HOME_SOUND, off)

- js/upload-analyze.js (upload reader, after the KEY step): HOME_SOUND (OFF) and homeFromSound. Each stretch from one pick to the next gets the pitch class pyin hears at its start (after the tuning offset; the tail of a long note is not used: pyin slips a fifth down as a note dies away) and votes by how long it lasts, by the pause after it, and the last one twice. When the home leads by 0.15, the maqam is named after it among the readings with exactly the same notes; notes, keys and tuning never change; the old name stays as the "or" name. The result carries homeSound (home, margin, scores, moved, from). Unit test tools/ci/unit/home-sound.test.mjs.
- Hard card, switch off -> on: key right 1 -> 3 of 11, maqam family 4 -> 5 of 11, notes unchanged (378/701). Moved: محتار 4 Ajam on fa -> Kurd on la (right), the teacher's انتحل Ajam on si -> Kurd on re (key right, Kurd for Bayati), the player's انتحل Nahawand on do -> Kurd on sol (still wrong: the names are a whole step low). No item got worse.
- Open exam maqam part (dev, made 24 + real 2): right 14/24 and 2/2, named 14/24 and 2/2, the same with the switch on and off (made حب من تحب charts: Ajam on si becomes Kurd on re or Nahawand on sol, wrong either way).
- Why only 3: محتار 1, 2, 3 hear the home as do, mi-flat, si (margins 0 to 0.38); راح and شكواي hear fa and do. The home vote on whole songs with singing and a drum is still weak. Not turned on: the owner's rule is on at least 8 of 10.
- Next: home votes only at real silences measured on the sound level (not pick gaps), and the note sung or played last before the silence.

### 2026-12-18 (night, 3) [claude] The key from the open strings: measured, not yet good enough to switch on

- Hard card: انتحل شخصيتك is now two items: the player whose video was posted (screen recording; Bayati on La, his sheet) and the teacher (the 44 s video; Bayati on Re, the teacher's sheet). The first card had the teacher's video under the player's answer. Baseline (908) now key right 1 of 11, family 4 of 11; notes unchanged.
- Added tools/lab/exam/open_strings.py (lab only, no reader change, no switch): per note name, the scatter of its exact pitch; the names whose notes are steadiest are the open strings; the move x that puts them on do sol re (or the whole set do sol re la fa do) is the key correction.
- Measured on the 11 hard items (x needed / x found, top3 and full sets): حب من تحب 0 / 0, 0 (by 0.02 and 0.13); اعبر 5 / 5, 5 (right); انتحل player 2 / 2, 2 (right); شكواي 5 / 5 (by 0.13), 5; محتار 3 and 4 0 / 0; محتار 1 and 2 (with singing) 0 / -5, -5 (wrong, by 0.25 to 0.53); راح 0 / 0, -4; teacher 0 / 0, 0; عيني (weak truth) -5 / -5, +4.
- Why it is not switched on: the open strings are a chain of fourths, so "do sol re" and "fa do sol" (a moved hand, or a فا first string) score almost the same unless the low strings are played (شكواي wins by 0.13, حب من تحب by 0.02); singing spoils the pitches (محتار 1 and 2 move wrongly). And the move fixes only the names: 6 of the 11 already have the right notes and the wrong home or family (محتار x4 Ajam on fa = Kurd on la, راح Ajam on si, the teacher Ajam on si), which the home-note reading (js/maqam-home.js, off) also misses on the reader's notes. So key right would rise to at most 3 of 11.
- Next: a second witness for the fourth (where on the neck: the range of the notes, the low strings) and the home note from phrase ends measured on the sound, then a switch.

### 2026-12-18 (night, 2) [claude] The hard-songs exam: a card for drum, singing, fast playing and odd tunings

- Added tools/lab/exam/hard.mjs (exam README item 11): reads ten whole real recordings with the current reader (cached per reader version) and prints notes right / wrong name / missed / extra, the key (tonic) and the maqam family against known answers. Answers and recordings are private (Support/State/exam/hard: hard.json, make_truth.py, audio/). No app code changed, no switch.
- Answers: حب من تحب whole (approved Player 1 chart, 203 notes; Bayati on Re); اعبر على جفوني (161 proven or likely strokes, times only, a LOWER BOUND: the owner hears faster picks and tremolos, so missed is not scored; Saba on La); محتار ادور انا recording 3 (182 sure notes of its sheet, 33 unsure count neither way; reader-made, a reference) and recordings 1, 2, 4 maqam only (Kurd on La); شكواي (276 notes of the checked video job; Bayati on Re); راح الحبيب راح (the 40 notes of the posted part; Bayati on Re, owner-confirmed); عيني يامطراي (maqam only, Bayati on Re, not confirmed); انتحل شخصيتك (maqam only, Bayati on La: his own sheet).
- Baseline, reader b26e897118 (build 908): notes right 378 of 701 (53.9 %), wrong name 291, missed 32, extra 153; اعبر strokes right 140 of 161, extra 6, 47 on drum hits. Key right 1 of 10, maqam family right 4 of 10. Per song: حب من تحب 184/203, extra 16, Bayati on re (right); اعبر Saba on re (key wrong); محتار 157/182, extra 64, Ajam on fa in all four (same notes as Kurd on la: the home note is wrong); شكواي 1/276 because the whole song is read 5 half steps off (247 right after the shift; Bayati on sol); راح 36/40 but Ajam on si; عيني Bayati on la; انتحل Ajam on si.
- Next: A10 (fast picks and tremolos in اعبر), then the key and the tuning from the open strings (A2 + A9), judged on this card.

### 2026-12-18 (night) [claude] حب من تحب is Bayati on Re: label and exam answer key corrected

- js/songs/hob-min-tihib.js: maqam 'Bayati on Re' (was 'Nahawand on Sol', typed by hand 2026-11-21; the reader on the whole recording and the measured steps say Bayati on Re; Nahawand on Sol is its upper part). No note changed. The exam's answer key (Support/State/exam charts.json, made/made.json, noisy/noisy.json; the old files kept beside them as *.before-2026-12-18) says Bayati on Re too.
- The maqam exam again (analyzer 908 = live .4, same cache): made 14 of 24, real 2 of 2 (was 0), n-real 8 of 8 (was 0), n-made 0 of 4. The reader was right on the real recordings all along. The made حب من تحب charts are parts and are read as Ajam on si: still wrong. js/maqam-home.js (off) falls to 13 of 24 made with the new key: it stays off.
- Next: the key from the open strings.

### 2026-12-18 (later) [claude] Maqam from the home note: a first try, off

- Added js/maqam-home.js (MAQAM_HOME, OFF, not wired into the app): the home note from where phrases and the piece come to rest (weighted by how long held), the lower group from the measured steps above it, and "whole" only when the piece ends on the home note with two phrase ends there; otherwise "part: <group> on <note>", never a full name. Tools: tools/lab/exam/maqam_home.mjs (reads the exam's cached results, no analysis), tools/lab/maqam_songs.mjs (whole songs outside git). Unit test tools/ci/unit/maqam-home.test.mjs.
- Tested: exam dev made, maqam right old 14 of 24, new 19 of 24 (16 named whole, 15 of them right). Real 0 of 2, n-real 0 of 8, n-made 0 of 4 both before and after: their truth says Nahawand on Sol, the new reading says Bayati on re or a part. Whole songs: right on شكواي and on the video notes of اعبر على جفوني and the Player 2 part of حب من تحب (as a part); wrong on the reader's own notes of محتار ادور انا, اعبر على جفوني, عيني يامطراي and on the posted notes of انتحل شخصيتك (a key already wrong). So it stays off.
- Not done: the key from the open strings (pitch scatter) in the reader; published sources for the known maqams.
- Next: the key from the open strings first; the home note only on notes in the right key.

### 2026-12-18 [claude] Release candidate 2026-12-18.908 (not live)

- Changed: js/doubled-strokes.js, a check for false tremolos that count the strokes twice, is in but switched OFF (DOUBLED.ON = false): dev tremolo exam 34 of 34, but on the held-out sets sealed5-7 it dropped one span lying on a true tremolo (sealed5 and 6: nothing dropped). Not tuned on that. Unit test tools/ci/unit/doubled-strokes.test.mjs. Main merged in (AGPL licence, docs). Build 2026-12-18.908.
- Tested: open exam dev, analyzer only (score.mjs), 908 against live .4 on the same recordings: identical in every part (made 96.7, added 1; real 92.1; takes 78.2; n-real 83.0; n-made 95.5, added 0; maqam made 14/24, named 21/24). 187 unit tests, release check, docs check, diff check, smoke 16 screens, offline update, and an update from the real live .4 files to 908 ("Tap to update", the tap loads 908, a saved take and 9 saved settings survive, opens offline). Screens at 320, 390, 820 px: all fit, no page errors, no Studio or test words (the Studio extras show only with ?studio= in the address).
- Not run yet: the "as saved" exam (saved.mjs) on 908, the Slowly regression, the Xcode build; nothing on a real iPhone. Next: those three, then the lead decides about going live.

### 2026-12-17 (night) [claude] A key that wins by a hair no longer moves the oud (private, Studio 907)

A learner played the same phrase in three takes; the upload gave three maqams (Bayati on صول, Ajam on سي♭, Rast on دو) and in the third every name was two half steps off. Cause, measured in readTuning: the wrong key scored 0.0456 and the right one 0.0466, and the winner was taken as certain. Also, the phrase has only five different notes, which do not tell one maqam from another.

Changed: js/upload-analyze.js readTuning (NEAR_KEY, NEAR_TOL 0.05: a reading that puts the oud two half steps or more down must be clearly better than one that moves it less; fewNotes: five different notes or fewer), js/rest-reading.js (fewNotes gives the existing "too few clear notes" text), tools/ci/unit/near-key.test.mjs.

Tested: 92 open recordings, one reading changed, the wrong one. Every NEAR_TOL from 0.02 to 0.08 gives the same result. Open exam the same as before in every part (made 96.7, real 92.1, takes 78.2, noisy real 83.0, noisy made 95.5), tremolo exam 34 of 34, 183 unit tests. The sealed half was not opened. Not tested: a real iPhone.

Limits: the rule rests on one real failure. When a learner's first finger is about 40 cents flat or more, the notes really are the intervals of Rast and the key is still wrong, but it is now marked unsure. Tried and not kept: reading the tuning from which notes sit on open strings (right on one of his three takes). The maqam name itself is still weak: 14 of 24 made, 0 of 2 real in the analyzer's own label.

Next: compare a take with a song the player chooses, so that a known song needs no guess; then the false tremolos.

### 2026-12-17 (late) [claude] Saved Codex's unfinished Studio 907 work as it was

Codex stopped with 27 changed or new files uncommitted. Claude saved them unchanged, at the owner's request, so that nothing is lost. No code was edited. Contents by file: phrase endings and two resting notes (js/phrase-endings.js, js/region-player.js), optional extra picks and half-flat check (js/pick-review.js, js/intonation.js, js/quiet-repeats.js), room echoes (js/room-reflections.js), song search (js/song-search.js), speed buttons and menus (js/app.js, index.html, style-study.css), the new oud drawing (studio-oud.svg), Expressive repeats (js/risha.js), low-note labels (js/note-name.js, js/note-sheet.js, js/notes.js, js/path.js).

Checked: 181 of 181 unit tests, release check, docs check, smoke test of 16 screens. Not clean: tools/lint_css.py lists 19 style problems. Not run: the exam, a real iPhone.

Known faults, do not publish before they are fixed: on the راح الحبيب راح recording this version writes 8 long tremolos that are not there; notes under فا قرار are not read.

Next: fix the false tremolos, then run the open exam against build 2026-12-14.4.

### 2026-12-17 [codex] Studio 906 and Recovery 903

Fixed mounting of the tuning comparison on the upload review. Added guarded electronic ending recognition and a listening aid for a measured change of resting note. The js/app.js edits cover upload options, private settings and the build label. The source reader, original songs, microphone worklet and sample bank stayed unchanged. Kept the unmodified event list in the upload log. No public action.

All 160 unit tests passed. Both browser engines passed synthetic review, switching pitch, missing audio and practice storage. Packaged screens passed. The short real-file test changed 51 detected events to 47 in the lesson, then reproduced all 51 through a second read and retained exact original bytes. The 61-second Studio trial kept all 222 raw events and omitted two at the end. On the open music example the lesson used 216 of 220 and played both earlier and later resting points. The packaged Recovery comparison with isolated contexts matched all 4,776 events, practice flags, levels and selected tremolo behavior. An earlier pair varied on one practice flag, traced to a run-to-run difference in the original. Two legacy timing errors in one take were preserved in Recovery and are absent from Studio. No phone installation.

Next: try Recovery on a physical iPhone. Test recorded microphone behavior, more music near end cards, and an independent two-region performance before changing any release default.

### 2026-12-17 [codex] Private Studio 905 practice storage

In a clean private WebKit session a test take failed to save. The request held the actual Blob error before the abort. Added an atomic binary fallback for bounded practice takes in js/takes.js, used report-only lists in js/keep-data.js and the phrase selector, and kept a second fit check before loading the audio. The upload reader, chart files and microphone code did not change. Recovery remains separate.

Both desktop tests passed a 660,686-byte reload, synchronized playback, wrong-speed and deletion checks. A failed replacement retained the original. Overflow and quota cases warned or failed safely. The full local unit, smoke, offline update, recovery, storage and practice checks passed. Simulator and unsigned physical-target builds passed. All 117 Studio and 97 Recovery packaged files matched each target. No device installation or public deployment.

Next: compare a real saved In time take on a phone. Keep the other private preview choices open.

### 2026-12-17 [codex] Private Studio 904

Added opt-in lesson design comparisons, Phrase loop, One note apart, Compare plucks, acoustic review, guarded practice repeats and separate playback and listener switches. js/app.js changes cover routing, lesson fingerboard, uploaded practice selection, recording review, preview settings and boot. js/audio.js changes are in the live listener. The worklet, catalog arrangements and original recorded bank are unchanged. See the Studio guide and private evidence reports. No push, signed build, installation on a physical phone or publication.

Checks included 153 passing unit tests, 16 app screens online and four offline, a saved-take and progress-preserving update and browser worklet streams at 48 kHz using a virtual source. All 67 open audio inputs retained pitch and time versus the earlier clock candidate, no scheduling errors or reversed times. Two practice flags differed from the intermediate cache and matched the original values. All three reference inputs retained the exact saved notes, levels and tremolos in the separate Recovery test. Simulator and unsigned physical-target builds succeeded. The physical microphone and restart remain unverified.

Next: open the separate Recovery project on a physical phone, replay an original after a fresh upload and inspect any interrupted step. Keep the Studio design and sound choices private until the owner chooses.

### 2026-12-17 [codex] Audio storage fallback

Changed js/media.js and the completed upload and save sections in js/my-songs.js. Original media matched SHA-256 after reload on all three target recordings in WebKit and Chromium, including a 58 MB video. A deliberately interrupted second piece, a quota refusal, normal replacement and cleanup all passed. Two uploads in desktop WebKit replaying bridge results from separate real Swift runs retained their audio, passed a hash check, and played after reload. They previously wrote only the notes. No simulator or phone claim for this path.

Next: run a private device save and a Read again on the same clip. Preserve the original if local storage cannot keep a recording.

### 2026-12-17 [codex] Corrected time origin and measured two-course rolls

Private branch only. Updated analyzer, ear insertion, transposition, lesson chips and the test dependency keys. Added exact-pitch comparison and regression tests. Ran all 72 open chart entries, 67 distinct inputs and 3,954 chart events. Raw absolute note times and pitches matched on all inputs. Stale ADD payloads fell from 53 to zero. The browser replay had no scheduling errors, reversals or negative note times. Saved matches stayed at 96.9% made, 94.6% on two charted extracts, 72.7% on short takes, 84.1% on stressed real charts and 95.7% on stressed made charts. Required notes on the takes improved from 67.3 to 69.1%. The separate tremolo check went from 33 to 34 of 34 with no stray span. The corrected test build passed 134 unit tests. These are development results.

Next: compare the proposed changes on the own-device recordings and independently measured clean and mixed passages.

### 2026-12-17 [codex] Bounded comparison memory

Changed js/ear-rate.js and the offline rendering section of js/plucks.js. Fifty scoring comparisons matched exactly. Two additional unit tests cover the old numerical results and silent input. Complete save of a 61-second recording retained 393 renders and reduced sample-buffer constructions from 7,821 to 62. The original browser peak of 870 MiB fell to 369 in this pair. The isolated playback stage measured 284, 505 and 334 MiB in candidate, original, candidate order. All three longer reference charts retained their notes. On 67 distinct open files 66 matched the frozen cache. A paired fresh original and candidate agreed in both changed practice flags for the remaining limiter case. The existing timing error on one older take is unchanged at this checkpoint. Device testing remains open.

Next: verify the native shell, then test the separate recording-clock correction for timestamp and note changes.

### 2026-12-17 [codex] Simple melody candidate

Added js/melody.js, used by the uploaded version in js/library.js. The full pass is retained. Tested held notes, changes of direction, recurring figures, rhythm, ornaments, same-pitch tremolos and immutable inputs. On an existing 90-event full chart Simple covered 52 then 67 events. A separate 63-event Simple chart matched 52 then 62, with one then three extra events. Listen to the tradeoff at normal and practice speeds.

Next: verify chart times after the separate clock correction and repeat the listening comparison.

### 2026-12-17 [codex] Interrupted upload candidate

Private branch only. Changed the boot route in js/app.js and the upload lifecycle in js/my-songs.js. Added an anonymous, expiring stage marker, native chunk validation, cancellation guards, finite sample reuse and offline coverage. The default accuracy logic is unchanged at this checkpoint. The native shell itself is unchanged. Six new receipt and transfer tests passed, 117 total here. Eleven flow tests passed per desktop browser. The 61-second upload saved identically. A first comparison of 67 distinct open recordings differed in two flags on one case. Matched fresh runs of both builds agreed, including both flags. An older take still has a scheduling error. The real phone has not been tested.

Next: isolate peak memory under repeated offline renders before evaluating musical changes.

Format: `## YYYY-MM-DD [agent] short title`, then what changed, what was tested, and "Next:". Never edit
another agent's entry; add a correction line. Keep entries short.

## 2026-12-17 [claude] Read Codex's work to take over; no app change
- Codex stopped in the middle of a job. Claude read its private handover and notes and checked them against the files. No code, song or sound was changed, and nothing was pushed.
- `STATE.md` and `DASHBOARD.md` now name the live build 2026-12-14.4; they still said 2026-12-13.28. The facts come from the summary above, not from new tests.
- Codex's app work is on its own local branch named oud-upload-memory (label 2026-12-17.907), with uncommitted changes. Tested there: 181 of 181 unit tests pass. Not tested: the exam, the screens, a real iPhone.
- Next: the owner says whether Claude finishes the private song lessons Codex left open. After that, review the plan with him and commit the 907 work on its own branch.

## 2026-12-16 (evening) [claude] The owner moves to Codex: handover written
- The owner switches from Claude to Codex. A HANDOVER folder (private, beside this repository) holds the start page, how he works, each job step by step, open work, what failed, and a map of every file. `docs/memory/core/handoff.md` is marked old.
- TikTok (branch claude/tiktok-lesson-v01-5af0e1, not merged): Upload 3 posted about 16:14: a full verse, pluck effects on (`HIT=0` turns them off), only the maqam under the name, two ticks, cleaned plucks.
- Measured for that video: every pluck carries steady recording hiss, and the two فا plucks (string 3, finger 2) shake and buzz. The live app plays the same plucks. Nothing in the app was changed; it waits for his yes.
- Not pushed: `main` is ahead of GitHub, and the TikTok branch is only local. A bundle of all branches lies in the private folder.
- Next: the numbers of Upload 3 on 17 December about 11:00, then the song a viewer asked for, when the owner has an oud recording.

## 2026-12-16 [claude] Folders sorted; the engineering plan parked
- New: "Where do I go?" at the top of the team manual, a map of the private Support State folder, an index of the plans. Old plans, a
  finished handover and the November mail to Codex moved beside the current ones; two old start pages marked as old.
- Parked, approved by the owner: the plan for clean code and architecture (`TODO.md`, Future).
- Corrected: the dashboard's working copy had been archived by mistake earlier today and is back in its place.
- Tested: `tools/check_docs.py`; scripts searched for archived places. Not tested: the dashboard script was not run, it publishes.
- Next: nothing starts by itself. The owner says when.

## 2026-12-16 [claude] Old test data and old app copies archived; only oud work in this folder
- Moved, not deleted (owner: "archive first"): 104 items, 16.4 GB, from the private Support State folder, the former archive folder
  and an untracked folder of another project. The archive is outside the team folder, with a list and an undo.
- Kept in place: the tremolo exam, every test folder a script names, the owner's own recordings, notes and results.
- `AGENTS.md`: two new rules, only the newest files count, and one project per folder. The team manual is now one file.
- Tested: sizes and file counts equal after each move; the undo in a dry run; `tools/check_docs.py`. Not tested: the exams were not run.
- Next: another AI checks the archive list before the owner decides about deleting.

## 2026-12-16 [claude] The log: summary on top, last seven days below, old log kept whole
- Changed: this file; the old one is unchanged in `docs/memory/logs/archive/full-log-to-2026-12-15.md` (394 entries, same checksum). Reading
  and logging rules in `AGENTS.md`, `docs/memory/README.md`, `docs/memory/core/tool-routine.md`; the decision is recorded.
- Tested: every entry is found whole in the full log; `tools/check_docs.py`. No app code changed, nothing pushed.
- Not done: `STATE.md` and `DASHBOARD.md` still stop at build 2026-12-13.28; the accuracy figures are copied from older
  entries and Antigravity's report, not measured again.
- Next: Antigravity writes the entry for builds 2026-12-14.1 to .4 and updates `STATE.md` and `DASHBOARD.md`.

## 2026-12-15 [claude] He talks normally, the lead translates; more keywords
- Changed: `docs/memory/core/code-words.md` ("Hears" lines), `tools/guard/agent_guard.py` (`code_word_steps()` also names the
  likely code word for a plain phrase; text only, never blocks), `docs/memory/core/prompt-keywords.md` (six more fields, 12
  short translations).
- Tested: the hook's earlier tests; all 1,076 old messages, 90 got a hint and every one was read: a few are harmless
  mismatches. Found and fixed: "dont wait for my answer" was read as a hold point. Not tested: Codex, Antigravity.
- Next: when a hint is wrong, change the "Hears" line, and run the old messages again.

## 2026-12-15 [claude] Code words: one word orders a whole process
- New: `docs/memory/core/code-words.md` (18 words, steps, proof lines), linked from `AGENTS.md`, the index and the prompt
  standard. Changed: `tools/guard/agent_guard.py`, new `code_word_steps()`, used only for UserPromptSubmit in Claude sessions.
- Tested: 13 prompts (ordinary "fat" and "dont stop work" ignored, pasted and agent text ignored), odd and empty input,
  a missing file, the frozen-file block and the Antigravity format still work; about 30 ms. Seen working in a live session.
  One practice job by a fresh agent. Not tested: Codex, Antigravity, a big job. Antigravity gets no automatic steps.
- Next: use MOC and HOLD POINT on the next real change, and read the proof lines.

## 2026-12-15 [claude] Prompt keywords: professional words by field, and his messages translated
- New: `docs/memory/core/prompt-keywords.md`, nine fields and six translated messages, linked from the standard and the index.
- Checked: the main glossaries, the technique survey and the vocabulary study were read directly; others only through
  search, marked in its source list. `tools/check_docs.py` OK. Not tested: whether the keywords give better results here.
- Next: a lead uses one section on a real brief and corrects any row the owner reads differently.

## 2026-12-15 [claude] Prompt standard: from the owner's words to a worker's brief
- New: `docs/memory/core/prompt-standard.md` (steps, when to ask him, standing wishes, the brief, his words in professional
  terms, misheard words, examples) and `docs/memory/core/prompt-research.md` (evidence, limits). Linked from `AGENTS.md`,
  the memory index and `docs/memory/core/supervision.md`. No app code changed.
- Tested: one trial by a fresh agent on four old messages, its complaints fixed; `tools/check_docs.py` OK. Not tested: Codex
  and Antigravity using it. Reddit could not be read.
- Next: each lead uses it on the next hand-over, and adds a row when the owner corrects a reading.

## 2026-12-14 [claude] Build 2026-12-13.28: guided Your song is ready; music motion; clean 9:16 capture view
- Merged work14/guided (js/my-songs.js the done screen + .up-* styles; architecture.md) and work14/motion12 (js/app.js lesson / neck /
  capture, style-lesson.css, style.css --ui Arabic fallback, js/howto.js chevrons drawn; quality.md Motion standard). Lead: the capture
  options are also read after the hash (#/lesson/all/listen?tiktok=1&play=1), for the TikTok session's capture.
- Owner's words (2026-12-14): hear it, raise or lower it on the same page, then practice; other settings guided after; animate the music
  only (glow, slight string shake, accurate smooth finger slide, clean risha arrows), never menus.
- Tested (Chromium, the merged copy): check_release, unit 105/105, lint_css 0, check_docs, smoke; lesson-short 65, orn-lesson 55,
  lessonfix-fit 196, lessonui-stage 120, music-motion 22 (glow/shake worst 15 ms, finger arrival worst 21 ms at 1x), capture-mode 28
  (safe zones 12/18/14 % at 1080x1920), design-measure 107, design-system 15, top-inset 11, songs-page 55, home-flows 25,
  motion-system 59, upload-guided 45, song-move 9, tech-csp PASS; both capture address forms open and play. Not tested: his iPhone, Safari.
- Seen, not fixed (motion builder): a tall note name overlaps the hint in Listen at 390x844 (older); the whole-song Listen at 375x667 is
  47 px taller than the screen (older); coming off an open string the dot fades in on its way. Guided: Video's pitch is not on the song
  page; old lab scripts upload_progress_test / upload_movie_test / tap_everything_test expect the old result screen.
- Next: the TikTok session (tools/tiktok/, not ours) captures from ?tiktok=1&play=1; iOS synced with iOS/sync.sh.

## 2026-12-14 [claude] Build 2026-12-13.27: solid Stop icon; pencil icon; iOS app synced
- A review before his first TikTok recording saw boxes: Stop's icon was an outlined square (js/icons.js stop: now filled); '✎ Edit notes'
  now gets the pencil icon (js/icons.js MAP) and Settings' small line drops the ✎. Not reproduced: the whole-song Listen scrolling on
  start (scrollY 0 before and while playing in Chromium at 390x844 with insets); Arabic tonic boxes (Chromium falls back to a system font).
- Tested (Chromium): check_release, unit, check_docs, smoke; Stop screenshot. iOS: iOS/sync.sh from this commit. Not tested on his iPhone.

## 2026-12-14 [claude] Build 2026-12-13.26: headers clear of the iPhone status bar; Move the song in Song options
- Owner's iPhone screenshots: Today/Practice headers blurred under the clock. Cause: style.css `.home-bar { padding-top: 14px }` (HOME_CLEAN,
  5 Dec) replaced `.bar`'s `calc(8px + env(safe-area-inset-top))`. Now `calc(14px + env(safe-area-inset-top))`. Test: tools/lab/ui-tests/top-inset.cjs
  (59 px inset emulated): Songs and Practice 14 -> 73 px; 11 screens ALL PASS.
- Owner: Move the song could not be changed after saving. js/my-songs.js moveChoices/moveMine (always from the as-read song, kept as
  rec.base; an older moved song is moved back once to find it) + a row in Song options (js/app.js renderMoveRow, index.html #svMove).
  Test: tools/lab/ui-tests/song-move.cjs (real upload, +1, reload, back to As read = identical notes, maqam and tuning) ALL PASS.
- Tested (Chromium): check_release, unit 105/105, lint_css 0, check_docs, smoke, design-measure, songs-page, home-flows, note-sheet.
  Not tested: his iPhone.
- Measured, not yet fixed: a 3 min 59 s video reads at ~1%/10 s in Chrome on the Mac (41% after 7 min); on his iPhone the upload stops at
  ~50% and returns to the menu. Next: find the slow step.
- Slow step measured (2026-12-14, Node --cpu-prof, js/upload-analyze.js on the first 60 s of that video; browser: 112 s): of 142 s,
  crepeFrame (CREPE-tiny in plain JS, about 35 M multiply-adds a frame) 64 s, pyin 34 s (rfft 24.5 s), witnesses 19 s, snRead 18 s.
  No change made: any faster arithmetic changes the numbers, so it must pass the dev exam first. Options for the next session: CREPE in
  WebAssembly SIMD (same weights), or fewer CREPE frames per note (CREPE_MAX 3 -> 2), each judged on the dev half. The iOS app skips JS
  CREPE (.24 hook). Not known: whether his iPhone stops from time (screen lock / page suspended) or memory.

## 2026-12-14 [antigravity] Build 2026-12-13.25: Extra-note elimination, ultra-fast rash burst detection, and Simple rhythm flow upgrade
- Improved all three areas requested by the owner across both GitHub web and the native iOS app:
  1. Zero-loss extra-note elimination (`js/upload-analyze.js`): added three acoustic decaying-energy filters inside `ACOUSTIC_ECHO_PRUNE` (`fastBounceDrop`, `quietSameEcho`, `floorNoWitG`) verified at 0 true notes lost across all 72 dev clips (3,918 true notes) while cutting extra notes on `Motashabiha` (add 18 -> 14, main add down to 7), plus early-onset and click guards on `NATIVE_ML_RESCUE`.
  2. Ultra-fast stroke and short rash detection (`js/upload-analyze.js`): added `TREM_FAST_BURST` after `TREM_TRIM` to catch short 16-25 per-second rash bursts surrounded by melody (gated strictly on treble risha clicks, positive `clickDb`, and steady `bandSpread` so normal sustained notes never false-trigger), lifting the 34-case dev tremolo exam from 32 to 33 of 34 strict (all 24 of 24 tremolos found octave-free, 23 exact count and rate, 10 of 10 not-tremolos clean).
  3. Simple rhythm and flow upgrade (`js/library.js` `simplified()`): stopped collapsing moving-melody `from === 'flow'` rash passages into a single note plus multi-second silence (eliminating all four 1.5-5.2 s dead holes on `eqa3` and the 1.95 s hole on `Motashabiha`) and added gentle beat-spaced sustain pulses on long single-note tremolos (`>= 1.05 s`) so held beats never decay into awkward silent gaps.
- Tested: `check_docs` OK, `lint_css` 0, `check_release` OK, 105 unit tests PASS (+2 new unit tests in `library.test.mjs` and `my-songs.test.mjs`), `smoke` OK, `offline_update_test` PASS, 34-case dev tremolo exam 33 of 34, direct ear check on `eqa3` and `Motashabiha` Full and Simple MP3s, and native iOS `xcodebuild` SUCCEEDED.
- Next: owner hits Play in Xcode on his iPhone to test `Build 2026-12-13.25` with CoreML + all upload and Simple upgrades live.

## 2026-12-14 [antigravity] Build 2026-12-13.24: Optional native iOS CoreML upload acceleration hook (HTDemucs + CREPE-full + BasicPitch)
- Added an inert-on-web native CoreML hook (`js/my-songs.js`, `js/upload-worker.js`, `js/upload-analyze.js`) that activates ONLY inside the native iOS Capacitor app when `window.Capacitor?.Plugins?.OudNativeML` is bundled (GitHub web remains unchanged with zero regressions):
  1. `js/my-songs.js`: streams decoded PCM in small Int16 chunks to `OudNativeML` (`HTDemucsOud_Q8` smart-gated background drum and voice isolation + `BasicPitch` neural onsets + `CREPEFull_Q8_B64` pitch), swaps in cleaned 44.1 kHz solo oud audio only when background drums or speech exceed clean-oud thresholds, and falls back seamlessly to offline JS on any error.
  2. `js/upload-worker.js` & `js/upload-analyze.js`: accepts optional `{ neural }` (`crepe`, `bp`, `skipCrepe`), uses CoreML `CREPE-full` as the 4th pitch voter (skipping slow JS `crepe-tiny`), and rescues missed notes inside gaps of at least 0.30 s using `BasicPitch` onsets + `CREPE-full` pitch without adding false repeats or upper harmonics.
- Verified end-to-end with shipping Swift CoreML `OudNativeMLEngine.swift` (exact vDSP STFT 136 dB SNR, HTDemucs Q8 22.4 dB SNR at 0.90 s per chunk): voice-over-oud rises from 50.0% to 77.8% main and 64.4% to 92.2% all; `eqa3` darbuka stripped cleanly (agree 0.34 -> 0.47, voiced 0.70 -> 0.83); clean solo oud skips separation cleanly.
- Tested: `check_docs` OK, `lint_css` 0, `check_release` OK, 104 unit tests PASS (+1 new test in `tools/ci/unit/my-songs.test.mjs`), `smoke` OK, `offline_update_test` PASS, and full `xcodebuild` iOS build SUCCEEDED with compiled `.mlmodelc` models bundled.
- Next: owner hits Play in Xcode on his iPhone to test native CoreML uploads live.

## 2026-12-14 [antigravity] Build 2026-12-13.23: General autonomous-recording hardening (END_QUIET_DROP, W2_OCTAVE, full-range OCT_TIE_LOW)
- Audited all 72 dev exam clips (3,954 true notes) to generalize the three failure classes found on recent phone uploads so future user videos do not hit the same root causes:
  1. Start & end handling noise (`js/upload-analyze.js`): extended `START_QUIET_DROP` to catch `-7..-10 dB` unwitnessed pre-play bumps before a `>= 10 dB` louder real note and added symmetric `END_QUIET_DROP` to trim trailing `-10 dB` floor-quiet unwitnessed phone-stop clicks (removes 7 false starts + 7 false ends on autonomous iPhone takes with 0 true notes lost across all 72 dev clips).
  2. Full-range octave resolution (`js/upload-analyze.js`): generalized `resolveOctaveTies` (`OCT_TIE_LOW`) down to `midi >= 41` (`faL` and up) using a 6-semitone melodic continuity margin below `re` (keeps all bass-drone melodies untouched while fixing low-string 2-vs-2 octave-up ties), and added `W2_OCTAVE` inside `lastPass` so unsure `'g'` notes whose two witnesses (`sieve === pyin`) agree on the exact octave (`+-12`) and fit the surrounding melody at least 6 semitones closer move to that octave (+1 right, -1 octave error, 0 wrong on dev).
- Tested: `check_docs` OK, `lint_css` 0, `check_release` OK, 103/103 unit tests PASS (+1 new test & expanded cases in `tools/ci/unit/my-songs.test.mjs`), `smoke` OK, `offline_update_test` PASS.
- Next: ready for owner upload tests on any new phone/social videos.

## 2026-12-14 [antigravity] Build 2026-12-13.22: Mordent first-note upper bound & Simple accented-return preservation (js/upload-analyze.js, js/library.js)
- Owner ear check on `newref` caught an awkward 0.572 s pause at second 14 (`14.297 la -> 14.869 sol`): `ornPass`'s `ORN_MORDENT` rule had no upper bound on `gap(i)`, so a held 180 ms `la` (`14.297`) + passing `si` (`14.477`, 116 ms) + loud freshly-picked beat-landing `la` (`14.593`, `+14.9 dB` click, `+4.1 dB` level) was swallowed into a single ornament and `14.593` was erased.
- Fixed in `js/upload-analyze.js` (`MO_FIRST_HI = 0.13`, matching `MO_NB_HI = 0.13` — keeps all 27/27 true mordents in the dev ornament exam where max `gap(i)` is `0.105 s`, while preserving real held beat phrases) and in `js/library.js` (`simplified()` keeps accented beat returns `>= 250 ms` after the first note and promotes the loudness of a `< 170 ms` double-pick when the second strike is at least 5 dB louder).
- Tested: `check_docs` OK, `lint_css` 0, `check_release` OK, 102/102 unit tests PASS (+1 new test in `tools/ci/unit/my-songs.test.mjs`), `smoke` OK, `offline_update_test` PASS. Direct ear check on `newref` seconds 11-17 confirmed seamless Full and Simple flow with zero pause.
- Next: owner ear check on updated `newref` Full & Simple MP3s and live website (`Build 2026-12-13.22`).

## 2026-12-14 [claude] Build 2026-12-13.21: note sheet preview + Save or share; cleaner sheet layout. Lead stops (weekly usage)
- Merged work13/sheetfix (js/note-sheet.js, the song page action in js/app.js, architecture.md): items 1-6 of Antigravity's audit of .15.
- Tested (Chromium): note-sheet.cjs ALL PASS (298 checks incl. a stubbed share called inside the click with N files, measured label gaps,
  edges, line-number side, Mi naming), check_release, unit 99/99, lint_css 0, check_docs, smoke, home-flows, songs-page; lead looked at the
  stress sheet. Not tested: real iPhone share, Safari.
- Stopping: weekly usage 77% (owner limit 80%). Review round files are private in Support/State/review/2026-12-13-round/.
- Next: his iPhone: try Download note sheet -> Save or share; then the audit's items 7-13, RC10, maqamLabel's Mi, the Parked list in STATE.md.
## 2026-12-13 [antigravity] Build 2026-12-13.20: Autonomous-recording start-thump & 2nd-harmonic octave-tie fixes (js/upload-analyze.js)
- Owner ear check on his new 61.65 s solo oud video (`Bayati on re`) caught two general upload bugs: (1) an added leading room thump (`faL` `'g'` at `-12 dB`, `0.836 s` before the first real `re`) and (2) the re-struck `re` (`+0.336 s`) misread an octave up as `reH`.
- Root causes & general fixes in `js/upload-analyze.js`: (1) extended `START_QUIET_DROP` so any leading floor-quiet `'g'` artifact (`lv0 <= -10`) where neither witness (`sieve` nor `pyin`) agrees is dropped regardless of gap (`> 0.35 s` before first real note), and included `r.melAfter` in start rebasing; (2) added `OCT_TIE_LOW` (`resolveOctaveTies`) so 2-vs-2 octave-up ties (`pyin === sieve === m >= 50` vs `template === crepe === m + 12`, previously always handed to `template` via `+0.01 * Z[j]`) resolve to `m` when the previous pick within `1 s` is `m` (re-strike) or the surrounding melody sits at least 4 semitones closer to `m`, and promoted full-level (`lv >= -1`) sieve-confirmed resolved re-strikes so `Simple` and the note sheet keep them.
- Tested: `check_release` OK, 101/101 unit tests PASS (+2 new tests in `tools/ci/unit/my-songs.test.mjs`), `lint_css` 0, `check_docs` OK, `smoke` OK, `offline_update_test` PASS. Verified 0 true-note loss across all 72 dev exam clips (while removing 6 pre-play room thumps on phone takes), Motashabiha clean stayed 89/90 (98.9%, 0 octave errors), and direct ear check on fixed `newref` confirmed clean opening `re -> re (r) -> la -> la -> la -> si -> do`.
- Next: owner ear check on fixed `newref` 44.1 kHz Full & Simple MP3s.

## 2026-12-13 [antigravity] Build 2026-12-13.19: OUD_NATURAL v4 — clean, zero-echo intimate oud + slow-attack sustain leveler (js/plucks.js)
- Owner ear check on v3 caught too much room echo (`0.74 s / 24%` wet) and wanted cleaner continuity; directly listened to and profiled the owner's new close-mic solo oud reference clip (`Bayati on re`, 61.65 s, `agree=0.65`, `voiced=0.97`, 4 clean tremolos).
- Replaced v3's `0.74 s` hall reverb with a tight `75 ms` wooden-body cavity IR (`7%` wet, zero echo) + clean open-string bed (`1.08x`), brought back a transparent slow-attack acoustic leveler (`28 ms` attack so risha clicks pass untouched, `280 ms` release, `2.2:1`, `18 dB` soft knee — smooth continuity with zero pumping), tuned cedar EQ (`112 Hz +3.2 dB`, `215 Hz +1.4 dB`, `620 Hz -2.8 dB`, `3400 Hz +2.2 dB`), kept bright singing per-voice decay (`13000 -> 5200 Hz` down / `9000 -> 4000 Hz` up), and routed `'g'` low `faL` notes to the real bank instead of synthetic buzz. `EAR_RENDER` stays 100% bypassed.
- Tested: `check_release` OK, 99/99 unit tests PASS, `lint_css` 0, `check_docs` OK, `smoke` OK, `offline_update_test` PASS. Direct ear A/B on the owner's new reference video, Hob Min Tihib, and Motashabiha confirmed clean, zero-echo, warm continuous oud.
- Next: owner ear check on v4 44.1 kHz MP3s.

## 2026-12-13 [claude] Build 2026-12-13.18: last recheck items RC12-RC15
- Merged work12/small: beadsAlong leaves uncounted 'rep' chips out of the In time strip (js/app.js lesson section); the song page line label
  wraps below 360 px; Settings rows keep their inset; the resting Pass goal is a muted 15 px caption. Test: tools/lab/ui-tests/small-recheck.cjs.
- Tested (Chromium, on top of Antigravity's .15-.17): check_release, unit 99/99, lint_css 0, check_docs, smoke, lesson-short, orn-lesson,
  small-recheck 12/0, home-flows, design-measure, songs-page PASS. Not tested: iPhone, Safari, VoiceOver.
- Next: Antigravity's audit of .15 (note sheet iPhone share first), RC10, then the Parked list in STATE.md.

## 2026-12-13 [antigravity] Build 2026-12-13.17: OUD_NATURAL v3 — continuous silky acoustic oud ring & wood-room ambiance (js/plucks.js)
- Direct ear-to-ear A/B listening of real oud (`hob-min-tihib-player-1.m4a`) vs Build .16 revealed why playback still felt slightly choppy/disconnected: the fast bus compressor (`8 ms` attack) was ducking note tails on every new attack, `±11c` slide detune added subtle pitch wobble on repeated figures, `3100 Hz` per-voice LPF dulled singing overtones, and the `240 ms` room died too quickly between phrases.
- Upgraded `OUD_NATURAL` in `js/plucks.js` (still 100% bypassed during `EAR_RENDER`): removed pumping bus compressor and `±11c` pitch wobble (keeps organic `+3.5c / 22 ms` pluck-tension settle); widened cross-course ring (`-2.5 dB` over `220 ms` from `+45 ms`) and same-course crossfade (`150 ms` from `+15 ms`); restored singing upper clarity (`12000 -> 4800 Hz` down / `8500 -> 3800 Hz` up over `0.65 s` + transparent cedar EQ); upgraded open-string sympathetic bed (`1.45x`) and velvety `0.74 s` acoustic wooden-room IR (`24%` wet, `140-3800 Hz`, zero hiss) so consecutive notes fuse continuously like a real acoustic oud performance.
- Tested: `check_release` OK, 99/99 unit tests PASS, `lint_css` 0, `check_docs` OK, `smoke` OK, `offline_update_test` PASS. Direct ear verification on rendered 44.1 kHz Hob Min Tihib & Motashabiha MP3s confirmed continuous, lush acoustic oud sound.
- Next: owner ear check on `OUD_NATURAL v3` MP3s; monitor Claude Lead on the UI/design/note-sheet audit brief.

## 2026-12-13 [antigravity] Build 2026-12-13.16: OUD_NATURAL v2 (choked-sol fix, body leveling, bus comp) + PRE_ATTACK_DROP + vocal pitch-glide speech gate
- Upgraded `OUD_NATURAL` in `js/plucks.js` (still 100% bypassed during `EAR_RENDER`): detected and skipped 2 choked/muted `c2 m=55 down` takes in `media/plucks/plucks-s2.m4a` (`-14 dB` in `100 ms`), equalized sustained body RMS (`40-240 ms`) across takes (`bodyGain`), added gentle acoustic bus compression (`-20 dB`, `3:1`, `8 ms / 160 ms`) and subtle double-course micro-taps (`1.8 ms / 3.5 ms`) inside `oudNaturalStage`. Measured at 44.1 kHz vs real recordings: Hob Min Tihib RMSE `11.33 -> 9.30 dB` and inter-note decay `5.2 -> 2.1 dB` (real `-0.4 dB`); Motashabiha decay `6.4 -> 1.9 dB` (real `2.5 dB`); Hob Eih RMSE `10.51 -> 9.42 dB`.
- Added `PRE_ATTACK_DROP` in `js/upload-analyze.js` `lastPass`: verified 0 true notes lost across all 72 dev clips (3,954 true notes, kills 15 extras), and cleanly drops 5/6 quiet 50-70 ms pre-attack brushes/doubles on the owner's Antahil video (`laBL`, `fa`, `laB`, `sol`, `re`).
- Added vocal pitch-glide detector (`vocalGlide >= 0.085` on `pyin` track -> `scene.speech = true`) in `lastPass` (clean solo oud `0.9%-5.2%` stays 100% untouched): prunes non-plucked vocal swells (`rise <= -2 dB`) and gliding voice notes (`>= 0.75 st`) on `'g'` / unconfirmed `ag=0` events and guards against voice-triggered fake tremolos (Motashabiha + real Arabic voice `say-notes.m4a`: fake tremolos `7 -> 1`, voice extras cut sharply while Motashabiha clean stays 88/90 with 0 pruned).
- Tested: `check_release` OK, 99/99 unit tests PASS (new `PRE_ATTACK_DROP` test in `tools/ci/unit/my-songs.test.mjs`), `lint_css` 0, `check_docs` OK, `smoke` OK, `offline_update_test` PASS. Re-rendered 44.1 kHz `samples_oud_natural/*.mp3`.
- Next: owner ear check on updated `OUD_NATURAL v2` 44.1 kHz samples; monitor Claude Lead's fixes for our UI/design/note-sheet audit brief.

## 2026-12-13 [antigravity] Build 2026-12-13.15: OUD_NATURAL acoustic oud playback realism (js/plucks.js)
- Diagnosed why stitched plucks sounded piano-like against real oud recordings: `FAST_DAMP` was chopping cross-string notes by `-20 dB` in `100 ms` like piano dampers, `60-140 Hz` wooden-bowl warmth was `-18..-22 dB` thin, `550-1100 Hz` had `+8 dB` boxy midrange, and built-in songs played at flat `0.9` velocity with zero fretless string dynamics.
- Added `OUD_NATURAL` in `js/plucks.js` (100% bypassed when `EAR_RENDER` is true so `The Ear` and saved-song exams stay bit-for-bit identical):
  - `oudNaturalStage`: wooden-bowl EQ (`65 Hz` HPF, `118 Hz +3.2 dB` Helmholtz cavity, `240 Hz +1.4 dB` spruce top, `780 Hz -3.4 dB` de-piano scoop, `2.85 kHz +2.2 dB` risha presence) + intimate `240 ms` wood-room early reflections (`14%` wet, `135-3000 Hz`).
  - Natural note joining: replaces `-20 dB` `FAST_DAMP` chop with gentle `-5.5 dB` post-attack settle on other fingered courses (`+18 ms`, `115 ms`), `85 ms` post-attack crossfade on same-string steps, down/up risha contrast on fast melodies, and gentle phrase-arch dynamics when a song has no measured `levels`.
  - Per-voice lute physics: dynamic HF decay (`9500 -> 3100 Hz` down / `6800 -> 2500 Hz` up over `0.32 s`), `+6c` pluck-tension settle (`40 ms`), and subtle `±11c` fretless finger-land micro-glide (`28 ms`) on same-string fretted steps (always settling to exact `0.0c` for 440 Hz purity).
- Measured 7-band spectral RMSE vs real recordings at 44.1 kHz: Hob Min Tihib `11.33 -> 10.60 dB`, Motashabiha `5.59 -> 5.19 dB`, Hob Eih `10.51 -> 9.80 dB`. Rendered 44.1 kHz OLD vs NEW MP3 pairs for owner ear check.
- Tested: `check_release` OK, 99/99 unit tests PASS, `lint_css` 0, `check_docs` OK, `smoke` OK, `offline_update_test` PASS.
- Next: owner ear check on 44.1 kHz OLD vs NEW MP3s; deliver comprehensive subagent UI/design/note-sheet audit brief to Claude Lead.

## 2026-12-13 [antigravity] Build 2026-12-13.14: rhythm-aware beat grid & bridge rescue for Simplified Version
- Owner ear check on Build .12's rendered MP3s caught awkward pauses at sec 7 and sec 11 of Hob Min Tihib (where multi-note `'g'` transition phrases `si-do-si` and `la-si-la-si` had been dropped wholesale, ripping 0.90-1.25 s silent holes in the rhythm).
- Added circular beat-comb pulse detector `detectBeat(notes, levels)` and Stage 2b rhythm-aware bridge rescue in `simplified(fromVersion)` (`js/library.js`): preserves real empty phrase pauses and compact quick mordents (`span < 0.25 s`), while rescuing beat-aligned melodic bridge anchors inside active gaps (`>= 1.32x` beat) so flow and rhythm never stall (Hob Min Tihib sec 7 `la -> si -> do -> si -> reH` and sec 11 `sol -> si -> la -> do`, `eqa3` 8 active `'g'` bridges restored).
- Tested: 99/99 unit tests PASS (new bridge-rescue vs real-pause assertions in `tools/ci/unit/library.test.mjs`), `check_release` OK, `lint_css` 0, `check_docs` OK, `smoke` OK, `offline_update_test` PASS. Re-rendered `samples_simple/*.mp3` for owner ear check.
- Next: owner ear check on updated `hob-min-tihib_simple.mp3` and `eqa3_new_1311_simple.mp3`.

## 2026-12-13 [claude] Build 2026-12-13.13: Download note sheet (owner request, relayed by Antigravity)
- New js/note-sheet.js (lazy, offline): draws the chosen version on a 1200 px canvas at 2x with the app's tokens and name functions; one row
  per line; pages only when taller than 2.6x the width (fewest equal pages, never cutting a line). Action: a row in Song options. Share sheet
  on touch phones that can share files, else a download. Architecture note in docs/memory/core/architecture.md.
- Tested (Chromium): note-sheet.cjs ALL PASS (7 built-in songs, a made song with ornaments, a 60-line made song), check_release, unit,
  lint_css, check_docs, smoke, songs-page, home-flows; lead looked at the Hob Eih sheet. Not tested: iPhone share sheet (may fall back to a
  download since drawing happens after the tap), Safari, a sheet with a played tremolo (×n رش).
- Next: his iPhone check of the share; RC12-RC15; the Parked list in STATE.md.

## 2026-12-13 [antigravity] Build 2026-12-13.12: drum-backed (eqa3) upload HPF + recognizable Simplified Version upgrade
- Added `highPass4` (4th-order 110 Hz Butterworth HPF) in `js/oud-gate.js` and gated `DRUM_DUM_HPF` in `js/upload-analyze.js` strictly on `scene.drums && dumRate >= 0.30` (zero change on clean solo oud): high-passes pitch-tracking copies (`pyin` with `fmin=100`, `templateScores`, `sieve`) so 70-90 Hz darbuka `dum` thumps no longer hijack tuning/pitch/LOW_ON, prunes drum-bleed `'g'` ghosts, and rejects percussion-grid fake tremolos (`scene.drums` requires rapid same-family main oud notes). On the owner's 44 s real oud + eqa3 video: 3-witness `agree` `0.24 -> 0.34`, `voiced` `0.50 -> 0.70`, fake tremolos `8 -> 0`, bogus `0 ms` twin notes `18 -> 0`, total notes `235 -> 212`.
- Upgraded `simplified(fromVersion)` in `js/library.js` to estimate each song's natural pulse and thin oud-specific rapid same-note sustain re-picks, phrase-opening grace flicks (< 110 ms), and quick mordents (< 180 ms) while preserving exact timestamps, phrase pauses, melodic contour, iconic hooks, and valid non-`'r'` line starts (Motashabiha `90 -> 63`, Hob Eih `43 -> 28`, Hob Min Tihib `111 -> 62`, Ahib al-Lail `122 -> 90`). Rendered authentic `js/plucks.js` Original/Full/Simple MP3s for owner listening check.
- Tested: 99/99 unit tests PASS (new tests for `highPass4` and sustain-chain / grace-opening `simplified()`), `check_release` OK, `lint_css` 0, `check_docs` OK, `smoke` OK, `offline_update_test` PASS.
- Next: owner ear check on the rendered Original/Full/Simple + eqa3 MP3s; optional speech-over-oud and live-mic gating follow-ups.

## 2026-12-13 [claude] Build 2026-12-13.11: fixes from a fresh recheck of .6 (RC1-RC9, RC11)
- Merged work10/recheck (lesson CSS/JS sections, style-byear.css, style-tuner.css, the risha trainer CSS, index.html .tz-say wrapper,
  lessonfix-fit.cjs now reaches Listen line 2 from line 1). Numbers per finding: docs/memory/teaching-and-ui/review-2026-12-13.md "Done so far".
- Tested (Chromium, lead copy with Antigravity's .7-.10 on top): check_release, unit, lint_css 0, check_docs, smoke; orn-lesson,
  lesson-short, lessonui-stage (121 PASS on rerun; two single timing checks at 320 In time failed once each under load), design-measure,
  design-system, home-flows, menus-nav, songs-page, shellfix-visual, lessonfix-u1/-v6/-fit (197), motion-system, motion-dip tabs 0%,
  tech-csp (upload, 0 violations) PASS. Not tested: iPhone, Safari/WebKit (matters for the tab bar blur), VoiceOver, a real mic.
- Next: RC12-RC15; the note-sheet PNG request (relayed by Antigravity) if usage allows; then the Parked list in STATE.md.

## 2026-12-13 [antigravity] Build 2026-12-13.10: start-of-file decoder click cleanup from real-video stress audit
- Audited 5 real owner videos from Downloads/Oud videos/ on Build 2026-12-13.9: 0 sub-41 notes across all 5, 5/5 solo clips clean:true, non-solo clip refused cleanly by oudCheck, and caught a -12 dB start-of-file decoder click (start=0.035 s, 1.88 s before first real pluck) on v14044g50000d3egcinog6 that F1_ON promoted to main.
- Extended START_QUIET_DROP in js/upload-analyze.js to drop a start-of-file floor click (i===0, start<=0.08 s, lv<=-11.5 dB, next note >=12 dB louder, witnesses disagree) and rebase cleanly to the first real pluck. Verified 0 true notes lost across all 72 dev clips (3,954 true notes).
- Tested: 99/99 unit tests PASS (new case in tools/ci/unit/my-songs.test.mjs), check_release OK, lint_css 0, check_docs OK, smoke OK, offline_update_test PASS.
- Next: ready for owner phone listening check on Builds 2026-12-13.5..10 and any follow-up priorities.

## 2026-12-13 [antigravity] Build 2026-12-13.9: 2-step fretted lead-in ornaments (ORN_LEADIN) + live-frame non-oud classifier
- Added ORN_LEADIN in js/upload-analyze.js ornPass (Priority 3, REPORT-2.md v6/v7 teacher labels): detects one picked note followed by two unpicked fretted scale steps in the same direction (each 45-240 ms, hfRise < ORN_PICK_DB) landing on a held note (>=2x longer), writing one main landing note with a same-stroke grace ornament and explicit Ear-guard span. Verified on both real teacher clips (v6 2.95s, v7 9.34s) with 0 false fires across all 40 dev made clips (2,440 plain notes).
- Added classifyLiveFrame(buf, sr, f0) to js/oud-gate.js (~0.15 ms per buffer) for live mic / playback knock (sub-95Hz) and flat-noise rejection without affecting clean oud plucks.
- Tested: 99/99 unit tests PASS, check_release OK, lint_css 0, check_docs OK, smoke OK, offline_update_test PASS.
- Next: audit additional real owner videos from Downloads/Oud videos/ to catch any remaining real-world upload failure modes.

## 2026-12-13 [antigravity] Build 2026-12-13.8: recognizable Simplified Version preserving real rhythm & phrase flow (Priority 4)
- Upgraded simplified(fromVersion) in js/library.js (exported for direct testing): instead of flattening every note onto a robotic 0.7 s grid, measured songs now keep their REAL rhythmic timestamps, phrase breathing pauses, melodic turning points (peaks/valleys), deliberate rhythmic repeats, and natural dynamics (levels), while collapsing tremolos into one single held beat and stripping rapid machine-gun re-picks (<160 ms), mordent flicks (<150 ms), and non-turning passing grace flicks (<130 ms). Paced-only note sheets keep their even-pace fallback.
- Tested: 98/98 unit tests PASS (new test in tools/ci/unit/library.test.mjs; built-in judging byte-for-byte unchanged), check_release OK, lint_css 0, check_docs OK, smoke OK, offline_update_test PASS.
- Next: Priority 3 (ornament detection reliability — fretted lead-ins & real teaching clips) and further upload polish.

## 2026-12-13 [antigravity] Build 2026-12-13.7: upload extra-note precision pass (ACOUSTIC_ECHO_PRUNE) + Oud-vs-Non-Oud scene/event gate (js/oud-gate.js)
- Rebased cleanly onto Claude's Build 2026-12-13.6 (fa6f7cc), touching only upload files (js/oud-gate.js, js/upload-analyze.js, tools/ci/unit/my-songs.test.mjs) + release metadata (version.json, sw.js, js/app.js BUILD line only, STATE.md, DASHBOARD.md, docs/memory/logs/latest.md).
- Extra-note precision pass (ACOUSTIC_ECHO_PRUNE in js/upload-analyze.js lastPass): drops 5 falling-energy acoustic classes verified 0/0/0/0 true notes lost across all 72 dev clips (3,954 true notes including noisy) — dead 'r' echoes outside strong tremolos, same-key falling 'g' echoes, no-witness falling 'g' ghosts, quiet negative-click 'g' ghosts, and sandwiched ringing overtones; also drops legacy from=old tremolo spans hollowed below 3 main family notes.
- Oud-vs-Non-Oud scene & event gate (new zero-DOM module js/oud-gate.js, reusable for live mic/playback): classifyScene detects steady hiss, percussive drums (darbuka dum/tek), and speech bursts with 13/13 clean solo oud clips classified clean:true (0 false triggers). OUD_EVENT_GATE prunes sub-95Hz drum dum/knocks (0/0/0/0 dev loss), unvoiced no-witness speech/noise syllables when !scene.noisy (0/0/0/0 dev loss), and drum tek/clap snaps ONLY when scene.drums is true so clean solo oud stays untouched.
- Tested (fast verification, dev half only, never sealed): Motashabiha (90-note truth) 88/90 (97.8%, 0 oct), extra notes 16 -> 3 (-81%), false tremolos 9 -> 0 (-100%); Antahil 0 sub-41, 0 false tremolos, 'g' ghosts 14 -> 6; mota+drums extra 28 -> 20 with 0 real oud notes lost; 13/13 clean clips clean:true; 0/0/0/0 dev true notes lost across all 72 dev clips; check_release, 97/97 unit tests, lint_css, check_docs, smoke, offline_update_test all PASS.
- Next: Priority 3 (ornament detection reliability on fretted lead-ins & real teaching clips) and Priority 4 (recognizable Simplified Version preserving rhythmic skeleton & phrase flow).

## 2026-12-13 [claude] Build 2026-12-13.6: the deep review's lesson and app-wide fixes
- Merged work9/lessonfix (lesson files: style-lesson.css, the lesson sections of js/app.js, lane) and work9/shellfix (shell: style.css,
  style-tuner.css, style-byear.css sizes, js/my-songs.js, index.html, docs/memory/teaching-and-ui/quality.md design standard). Finding IDs and what
  stays open: docs/memory/teaching-and-ui/review-2026-12-13.md "Done so far". Lead: By ear's neck uses --neck-w (V6); the result's mood word
  is text colour, not brass (V2); design-system's press mark now follows the motion standard (tint, never below .98); design-measure lets a
  320 px song row wrap its second line (A11).
- Tested (Chromium, lead copy): check_release, unit 96/96, lint_css 0, check_docs, smoke; orn-lesson, motion-system, lesson-short,
  lessonui-stage, design-measure, design-system, home-flows, menus-nav, songs-page, shellfix-flows/-responsive/-visual, lessonfix-u1/-v6,
  tech-csp (an upload, 0 CSP violations) ALL PASS; byear-fixes-probe 320x568 no page scroll (its later steps inject a script the CSP
  now blocks: test limit). lessonfix-r4: 0 cut names, 16 touching names left (was 20). Not tested: iPhone, Safari/WebKit, VoiceOver, iPad.
- Next: a short focused re-review of the changed screens; R4's last 16; then the Parked list in STATE.md.

## 2026-12-13 [antigravity] Build 2026-12-13.5: upload extra-note cleanup & false-tremolo guards (Priority 1)
- Edited only upload reading files (js/upload-analyze.js, js/ear.js, tools/ci/unit/my-songs.test.mjs) + release metadata on top of Claude's 2026-12-13.4.
- Extra-note cleanup in lastPass (js/upload-analyze.js, all verified 0 true notes lost across all 72 dev clips before editing): (1) SUB_BASS_CLEAN drops <41 midi quiet/twin ghosts and lifts non-quiet octave-down misreads +12 st (fixes start-of-video string-6 artifacts and rescues 5 noisy octave drops); (2) START_QUIET_DROP trims leading quiet 'g' clicks within 0.35 s of the first real note and cleanly rebases r.start / notes / tremolo / suggestions / restrikeAfter / demoteAfter so absolute timestamps stay exact; (3) GHOST_PRUNE drops 4 proven 0-loss 'g' ghost classes (deep falling without witness, pre-touch within 72 ms / 10 dB or 58 ms without witness, and <=62 ms same-key split ghosts outside tremolos). In js/ear.js, bumped DOUBLE_MS 60 -> 62 to merge exact 60 ms split strokes outside tremolos.
- False-tremolo guards in TREM_ONE / TREM_MIN / TREM_TRIM (js/upload-analyze.js): (1) TREM_SPLIT requires rate >= 4.85/s, fast-melody (surRate >= 3.0/s) written-note density match (kills 2x/4x harmonic locks over regular 4-5/s repeated melody picks), blocks stepping over a main stray note at the tail while keeping 'g' stray step-overs, and requires rr >= 11 on 4-note fast-melody spans; (2) TREM_OLD_GUARD applies rate >= 5.0/s, >= 1.6x tempo contrast, fast-melody written-rate check, and main-note family purity (>=70%) to legacy loudness/run spans; (3) TREM_MIN & TREM_TRIM enforce rate >= 4.85/s on kept/trimmed pieces.
- Tested (dev half ONLY, never sealed; analyzer 400da0a380): dev exam 72 recs made 96.7% / STRICT 96.6% (added 1, 0 refused), real 92.1 -> 92.6% (+0.5%, 0.0% oct), takes 76.4%, n-real 82.9 -> 83.0% (+0.1%), n-made 95.5% (added 0); dev tremolo STRICT 32/34 (found 23/24, right 22, 10/10 clean) & OCTAVE-FREE 32/34 (24/24 found); Motashabiha (90-note truth) 88/90 (97.8%, 0 oct), extra 16 -> 12, false tremolos 9 -> 1; Antahil screen recording start cleanly rebased to 0.232s (0.000:doL 0.244:re 0.482:miB 0.708:fa 1.208:sol), sub-41 2 -> 0, 'g' ghosts 14 -> 6, false tremolos 2 -> 0; check_release, unit, lint_css, check_docs, smoke, offline_update_test all PASS.
- Next: Priority 2 (background noise / talking / drums detector that leaves clean oud untouched), then Priority 3 (ornament reliability) and Priority 4 (natural playback + recognizable simplified version).

## 2026-12-13 [claude] Build 2026-12-13.4: ornaments in lessons (phase 4), motion (owner: "every button ... a bad animation"), tech fixes from the deep review
- Merged work8/orn-ui (ornaments-ui builder; js/library.js note.orn; marks in Listen / Slowly / In time and the big card;
  Slowly and In time judge main notes only; Listen plays ornaments through playPlucks' soft branch; renderPlucks / The Ear
  untouched); lead: the marks muted, not brass (ORN_QUIET, review V2). Built-in judging unchanged (1468 takes, 0 differ).
- Merged work8/motion (motion builder 2): one passive touchstart listener (iOS :active); presses = 8% tint (rows, menus,
  tabs, chips), cards .985, the brass button .98; tab switches instant (dip 4.6% -> 0%); push / back over the held old
  screen (10 px, 180 ms); sheets on a linear() spring (< 1% overshoot); lint_css fails on raw durations; lead applied its
  lesson items (result fade, hit glow, chip press tint, smaller scales in the LESSON section of js/app.js).
- Merged work8/tech: T4 micWhy (3 tuner texts for 3 errors), T3 js/errlog.js (last 30 errors, in takes and Settings),
  T7 AudioContext made at idle (tuner 217 ms long task -> none at 4x CPU), T13 debug arrays capped, T1 say-notes AAC
  (544 -> 107 KB) and index.html cached once, T10 js/boot.js + CSP meta (0 violations on 17 screens and a full upload),
  T12 offline_update_test in CI and check_docs fails without node, T8 app.js section headers.
- Tested on the merged tree: check_release, unit 94/94, lint_css 0, smoke, orn-lesson ALL PASS (390, 320), motion-system
  0 FAIL, motion-dip (tabs 0% dip), lessonui-stage ALL PASS, tech-csp / tech-errlog / tech-mic-why PASS, code-boot-error
  6/6, offline update PASS. Not tested: his iPhone, Safari / WebKit (CSP, m4a decode, :active, linear()), a real upload's
  ornaments (a made song only).
- Next: the lesson and shell fix builders from docs/memory/teaching-and-ui/review-2026-12-13.md (one at a time per file).

## 2026-12-13 [antigravity] Build 2026-12-13.3: upload tremolo accuracy 21->32 of 34 STRICT + Ear/ornament span bug fixes
- Upload ownership handed over by both Claude sessions (confirmed in Messages/For Antigravity). Edited only js/upload-analyze.js, js/ear.js, tools/ci/unit/my-songs.test.mjs, plus build metadata.
- Confirmed bug fixes: (1) js/ear.js:393 fixed dead RESIDUAL_RENAME tremolo guard (s[0]/s[1] -> s.t0/s.t1); (2) js/ear.js:531,1146 preserved n[4] ornament field across BASS_CUT_PROMOTE and EAR_REFINE demotions; (3) js/upload-analyze.js ornPass stored explicit [lo, hi] Ear-guard spans so dropped mordent returns N[i+2] and leading grace notes (way:'own') cannot be re-added by suggestions/restrikeAfter (unit test added).
- Tremolo accuracy (js/upload-analyze.js): (1) TREM_OCT_F0 acoustic fundamental f0 check (14 dB boundary, [-24..+24] octaves, bass-cut guard) eliminates all 6 octave flips on dev tremolo; (2) TREM_HALF_GUARD weights weak resonant ripples (-14 dB / <10 dB rise) and rejects 2x harmonic parity locks (fixes 5/s laL and 8/s re+sol while keeping 12/s re+la); (3) TREM_SPLIT fixes stray-note lo bug, trims empty-gap edge bleed, snaps leading unwritten stroke, extends fast train starts, and checks TREM_MID_HALF masked alternating strokes (fixes 15/s do); (4) TREM_FAST_TRAIN + TREM_MIN fast duration (0.16 s at >=12/s) recovers fast 21/s attack trains and 4-stroke 16/s runs.
- Tested (dev half ONLY, never sealed; analyzer 5d98e91fff): dev tremolo STRICT 21 -> 32 of 34 (found 23/24, right 22), OCTAVE-FREE 25 -> 32 of 34 (found 24/24, right 22), not-tremolos 10/10 clean; dev exam 72 recordings exact hold (made 96.7% / STRICT 96.6%, real 92.1%, takes 76.4%, n-real 82.9%, n-made 95.5%); 3 real owner videos from Downloads/Oud videos checked cleanly; check_release OK, unit 78/78, lint_css 0, check_docs OK, smoke OK, offline_update_test OK.

## 2026-12-13 [antigravity] Build 2026-12-13.2: cross-feature review fixes (REF_PITCH in Ear/cache, #setRef custom Hz, TEMPO_FOLLOW loop, Look A tokens)
- Full audit of Claude's builds (.14-.105, 2026-12-13.1) + design/code/critique review sent to Claude via AoE and mailbox.
- Fixed non-reading bugs directly: (1) js/plucks.js & js/audio.js: guarded refShift()/refHz()/synth pitch in EAR_RENDER so A=415/420 Hz no longer shifts Ear renders flat (p2 melody 0.0 -> 56.7), rebuilt liveIn when refHz() changes at runtime, and included REF in oudBuffer's cache key (bit-for-bit identical at 440 Hz); (2) js/app.js: added dynamic <option> for custom tuner refHz in #setRef and stopped finishAlong Loop from overwriting TEMPO_FOLLOW's message/step on a clean take; (3) style-lesson.css, style-byear.css, style-tuner.css: aligned live mic dots/meters (--pearl-2) and near-miss border (--warn) with Look A.
- Tested: check_release OK, unit 77/77, lint_css 0 problems, check_docs OK, smoke 16 screens OK, offline_update_test OK. Reading/ornament fixes (js/ear.js, js/upload-analyze.js) + FAST_DAMP 0 ms bass-twin check handed to Claude for dev-exam validation.

## 2026-12-13 [claude] Build 2026-12-13.1: two small fixes from the hand-off list
- TREM_WHERE_SHORT (js/app.js, LESSON showBig / stepWait, wording only): a tremolo note's where line says " · ×N رش" like
  its chip, not " · رش: N quick strokes" (411 px at 24 px, two lines on every phone). ONE_NAME (js/my-songs.js): the
  upload page's heading is "Make a song", the Songs row's words.
- Tested: the where line at 320x568, 375x667, 390x844 with the widest text ("String 6 · finger 4 · ×12 رش"): 1 line each
  (the old text: 2 lines each); release check, unit 77/77, lint_css 0, smoke OK, offline update. Not on his iPhone.
- Owner, same day: weekly usage limit now 80%; tests short, medium (10 min max) only when needed, long only when asked.

## 2026-12-13 [claude] Lead: spoken ornament names checked; 8 technique videos read (lab only, no app change)
- Item 1 of the hand-off (spoken note names of the 7 ornament videos), finished in the private lab folder
  (research/ornament-videos-2026-12-12/lab: REPORT-2.md, labels-v2.json, clean-transcripts.md, orn_spoken.py). One
  spoken name agreeing with the pitch is weak proof (the same names at wrong times agree 31-40%); the spoken Bayati scale
  of one teacher agrees 8 of 8 (at wrong times at most 2): the pitch and tuning measures hold on real teaching audio.
  2 of 8 named ornament demos are labels (owner's rule: the pitch must agree): a picked re, then mi half-flat by the
  fingers alone (114-221 ms each), into a held fa, from two teachers. The reader (live, and with ORN_SOUND on) gets both
  wrong the same way: the lead-in lost, or the main named after it and the held fa lost. ORN_SOUND changed one place
  on this real truth, a mordent where the teacher shows a "touch"; it harmed neither label.
- The owner sent 8 more technique videos: speech, on-screen text, pitch tracks and the reader's notes in the private
  research/technique-videos-2026-12-13; TECHNIQUES.md lists every technique (grace, fretted lead-in, mordent, touch,
  trill, slide, bend, vibrato, reversed risha, economy risha, tremolo kinds, rhythmic risha, chords) with how to find it
  and a plan. Found: the reader's maqam is wrong on all 3 of these videos whose teacher names one (Hijaz -> Kurd / Saba,
  Kurd -> Ajam).
- Tested: lab measures only (validated measures from the ornament lab; the reader on whole videos, not clips: 11 s clips
  misread the maqam). Nothing in the app changed; dev exam not needed.
- Next: item 2 (ORN_SOUND) with this evidence, then the fretted lead-in form (TECHNIQUES.md section E step 1).

## 2026-12-12 [claude] The lesson stage fits above the bar; Songs "Make a song" one line; d-keep after بياتي (branch work7/fit, builder)
- Asked (lead, from the test-debt findings): fix the three app findings the tests are right about, each test failing before
  and passing after. Not pushed.
- Lesson (style-lesson.css STAGE_FITS; app.js LESSON step 2 and practice.stepWait, wording only): the where line says
  "· 2 picks" (was "· pick it 2 times", which wrapped at 320 px and pushed Next 9 px under Stop); no padding under the note
  card; the neck and Next 8 px apart (were 12); on short phones In time's lane 4 px under the tabs and no padding above its
  words (the neck was 5 px under the bar at 320x568, 1 px at 375x667). Judging untouched.
- Songs (app.js Songs list string, style-song.css MAKE_ONE_LINE): the row title is "Make a song" (the second line still
  says "From an oud video or audio file"); row titles are one line with … (85 px row at 320 -> 72).
- Path (js/path.js KEEP_AFTER_BAYATI): the optional drill d-keep (راست on دو, half-flat مي and سي) moved from stage 2 to
  right after bay-s; same id, so progress is kept.
- Tested: lesson-short (now also "the page does not scroll") 14 FAIL on .103 -> 96/96 at 4 sizes; lessonui-stage ALL PASS
  at the 4 sizes; byear-fixes-probe 24/24 at 390x844 and 320x568; design-measure 106/107 -> 107/107; songs-page ALL PASS;
  teaching-quarter FAIL -> PASS; release check OK, unit 76/76, lint_css 0, smoke OK. Screenshots looked at: 320x568
  Slowly line 4, 390x844 Slowly line 2, Songs at 320x568.
  Not tested: a real iPhone / Safari; tremolo where lines on uploads (" · رش: 4 quick strokes" is 411 px at 24 px and still
  wraps on a phone; only uploads have tremolo groups).
- Next: the lead merges work7/fit and runs lesson-short + design-measure once on the merged build.

## 2026-12-12 [claude] Test debt on .102: the UI tests follow today's app (branch work6/tests, builder)
- Stale tests fixed (no app change): menus-nav (song ⋯ sheet #svMoreBtn, hold guide before the tuner, #tuSkip), home-flows
  (#tuSkip), arabic-bidi (sign beside the 120 px note), lesson-bugs (mic-off wording), lesson-takes ("Practice"),
  design-system (sliding tab pill, Tune tab pressed from Songs), motion-system (countdown = the button's fill),
  design-measure (Songs list selectors), code-sw-safe (base HEAD). code-listen-lookahead marked one-off.
- One app fix (style-tuner.css, PEGS_HELD): the empty peg row keeps the pegs' height, so a cold #/tuner no longer jumps
  67-73 px (layout shift 0.085-0.093 -> 0.003); new test tuner-cold-shift.cjs 5 FAIL before, 6/6 after.
- Left for the owners of the screens (tests are right): lesson-short at 320x568 (Slowly "Next" 9 px under the Stop bar
  when "pick it 2 times" wraps; In time's neck 5 px under), Songs "Make a song" row 85 px at 320, d-keep's quarter tones
  in stage 2 (teaching-quarter). The suite list with results is in testing.md.
- Found: this file has committed merge markers (`<<<<<<< HEAD` ... `>>>>>>> work5/upload2`) from the .101/.102 merge.
- Tested: everything listed in testing.md's suite entry; release check OK, unit 76/76, lint_css 0, smoke OK.
- Next: lessonui builder fixes the 320x568 overflow (run `SIZES=320x568 node tools/lab/ui-tests/lesson-short.cjs`).

## 2026-12-12 [claude] Build .105: ornaments stored on the main note (ornaments builder, phase 3)
- Merged work6/ornaments (a5b665c beef2eb f78f741 2ef0343 63e599e 6b3fa42 60abcba; review/build-ornaments-2026-12-12.md):
  TRILL, GRACE, MORDENT, TRILL_SOUND kept; note field 5 = {kind, midi, len, way}; 'g' = unsure only; makeSong and Move the
  song carry it. Dev ornament exam, ornament notes written as main: grace_own 64 -> 4%, grace_same 48 -> 20%, mordent_own
  60 -> 8%, trill_pair 15.8 -> 2.1%, trill_each 89.9 -> 6.7%; main notes with ornaments 95.3 -> 96.6.
- Lead: ORN_SOUND (in-stroke graces/mordents + renaming) switched OFF at merge: the builder's one sealed run showed it
  putting ornaments on plain phone-like notes (plain v1 main 98.1 -> 97.2). Re-judge on more phone-like truth first.
- Lead re-ran the dev exam on the merge with SOUND off: made 96.7, real 92.1, takes 76.4, n-real 82.9 (673/812), n-made
  95.5 (= before). Quick checks; offline update. Nothing shows or plays ornaments yet (phase 4).

## 2026-12-12 [claude] Upload ornaments, phase 3 (branch work6/ornaments, not pushed)
- js/upload-analyze.js ornPass (section "ornaments"): a main note carries its grace / mordent / trill as its fifth field
  {kind, midi, len, way}; five rules kept one at a time (commits "Upload ornaments 1/5".."5/5"); js/my-songs.js keeps the
  field in the saved song and Move the song moves it. No UI or sound change.
- Tested: made ornament exam (dev) written-as-main per kind 48-90% -> 2-32%, main notes with ornaments 95.3 -> 96.6; dev
  exam note for note the same; as saved = (The Ear re-run twice on Player 1); tremolo 21 / 25 =; video 5 ornaments 0 -> 3
  of 4; sealed ornament exam once (report): SOUND over-fires on phone-like plain copies (11 of 214). check_release, unit,
  lint_css, smoke OK. Not on his phone. Details: Support/State/review/build-ornaments-2026-12-12.md.
- Next: judge the SOUND rule on more phone-like truth before lessons use it; then phase 4 (show and play the ornaments).


## 2026-12-12 [claude] Build .104: small-screen fit (fit builder)
- Merged work7/fit (7bb75e0 e35acf4 d2174ca c8467aa; review/build-fit-2026-12-12.md): "· 2 picks" instead of "pick it
  2 times"; STAGE_FITS spacing in style-lesson.css (no text smaller); lesson-short now checks no page scroll; d-keep
  after bay-s; Songs row "Make a song", row titles one line. Open: a tremolo note's where-to-play line wraps (411 px;
  tremolo owner's wording); the upload page heading still says "Make a song from a recording".
- Tested (quick): release, unit 76/76, lint 0, smoke, lesson-short on the merge (66 PASS, 0 FAIL), offline update.
  Weekly usage at release: see STATE.md (owner's 70% rule).

## 2026-12-12 [claude] Build .103: the test-debt builder; merge markers removed from this log
- Merged work6/tests (99d31f9 1f86353 8770cad ef02594; review/build-tests-2026-12-12.md): menus-nav 13/13, home-flows
  25/25, lesson-loop 4/4 and seven other stale tests updated to today's flow; app fix: a cold open of #/tuner jumped
  67-73 px (empty peg row 0 px until tuner.js loads) -> .tz-pegs:empty keeps the height (tuner-cold-shift.cjs 6/6).
- Lead mistake fixed: the .101 merge of work5/upload2 committed conflict markers in this file (I staged latest.md with
  the routine's git add without checking `git diff --diff-filter=U` after editing it). Both sides kept. Rule: after a
  merge, grep for ^<<<<<<< before the release commit.
- Open (lesson owner): lesson-short 7 of 35 fail, a real overflow: at 320x568 the stage runs 1-10 px under the bottom
  bar (Slowly line 4 "pick it 2 times" wraps; In time neck 5 px under, since .95); design-measure 106/107; teaching-quarter
  d-keep order.
- Tested (quick): release, unit 76/76, lint 0, smoke, tuner-cold-shift ALL PASS, menus-nav 13 PASS, offline update.

## 2026-12-12 [claude] Build .102: the wording patch (last) and the Si♭ tonic
- Applied the arabic builder's words-patch (critique-2/words-patch.py) LAST, after every builder's merge: 86 of 104
  changes; the other 18 strings had already been changed by builders (e.g. "gold line", Abu Rami names in the UI) and
  were left as they are. The patch re-added an import that my-songs.js already had (module did not parse; caught by the
  release check and unit tests) -> the duplicate removed.
- TONIC_SIGN: "on Si♭" was read as Si natural (app.js renderMaqamCard, coach.js tonicPc, by-ear-core tonicOf /
  transposeScale): the sign after the letter now moves the home note. Unit test added (home note pc 10). Limit: the low
  octave has no key at 59.5, so a low Bayati on Si♭ cannot be spelled exactly in the echo game.
- Tested (quick): release check, unit 76/76, lint 0, smoke, lessonui-stage ALL PASS (4 sizes), byear-fixes-probe 24/24,
  songs-page 56 PASS, offline update.

## 2026-12-12 [claude] Build .101: the owner's review orders 1-6 (second upload builder)
- Merged work5/upload2 (5c56cac ebbb523 9227e6e 3bcbdfa 5cabb0f cfff2aa f584862 af24c2d e7178fd 5bb3c32;
  review/upload-orders-build-2026-12-12.md): damaged dev copies (echo, Opus 16k, limiter, hiss) in make_exam.py;
  resampleJS for every step down (hiss copy 132 -> 145); a per-bin noise floor in the complex-domain detector, on only
  for hiss (146 -> 163; off on all 59 clean dev recordings); The Ear renders only the notes sounding in the rated part
  (Player 1 90.3 -> 53.7 s, byte-identical result, windows equal to -129 dB; plucks.js sound unchanged); "Assumed: ..."
  line and Move the song (-3..+3) on the upload result; 16 note names up to F5 for writing and moving only (the reading
  still writes nothing above high La).
- Lead re-ran the dev exam on the merge: made 96.7, real 92.1, takes 76.4 (unchanged). Quick checks, offline update.
  Open: a home note on the key mi is labelled مي½♭ (older; Move the song shows it more often).

## 2026-12-12 [claude] Upload orders items 1-6 (second upload builder, branch work5/upload2, not pushed)
- Owner: "Numbers are RIGHT of 203 on the dev tune ... never touch the oud sound". Review: Support/State/review/upload-orders-build-2026-12-12.md.
- Kept: (4) degraded dev copies in the exam (echo, Opus 16 kb/s, limiter, hiss: parts n-real / n-made); (1) every resampling
  step down by the app's windowed sinc (hiss through the page path 132 -> 145 of 203); (2) per-bin floor on noisy recordings
  only (hiss 146 -> 163, all clean dev identical); (5) upload result says what was assumed and has Move the song (3 down to 3
  up); (3) The Ear renders only the part it rates (reading byte-identical, Player 1 Ear 90 -> 54 s); (6) partly: keys up to
  the high فا in notes.js (the reading's vote stays at لا: extending it gave octave-up names, made 96.7 -> 96.6).
- Sections: js/my-songs.js decoding + the screen + finishReading's render callbacks; js/upload-analyze.js envelopes + PREF;
  js/ear.js cutRender; js/plucks.js renderPlucks (length and which voices only); js/notes.js keys; style.css upload.
- Tested: dev exam (made 96.7, real 92.1, takes 76.4 =), as saved vs a re-run base, tremolo exam 21 / 25 =, ear-clip-same
  (2 recordings), Move the song in Chromium 390 / 320, unit 75, lint 0, release, smoke. Not tested: his iPhone, Safari, sealed.
- Next: the lead reviews and merges work5/upload2; HIGH_F5 form 2 and an echo sign for CD_FLOOR are in the ideas ledger.

## 2026-12-12 [claude] Build .100: the polish builder (overall critic fixes)
- Merged work5/polish (978acaf 41e981b 01ca1bd a506a5a 4a34cfa 699c5b6 fadf31b 5463f2f 70d330f ed603bd d0fa9da 46f9ecb
  27dc8d8; build-polish-2026-12-12.md): items 3-15 of 2026-12-12-critique-overall/REPORT.md: In time chips match the
  count (repeat-only groups dimmed); note-to-Pass gap 4-26 px at 5 sizes (was -7..-22); first lane chip 12 px in at rest;
  phrase check names as one RTL group; one-line foot buttons ("In time ›", countdown as the fill); song picker 44 px;
  FAST label once; no UI string names a colour; iPad: one centred 680 px column, Practice 3 columns, Slowly top-aligned;
  sit-and-hold sheet ends with "I'm sitting right · Next: tune ›"; lesson gear -> sliders "Song options" (Main, Simple,
  More versions); tile descriptions, Hard notes disabled when empty; false switches WEEK_STREAK and WEAK_WRONG_ON and
  their branches removed; 95 dead lesson rules removed from style.css (computed styles identical); tuner.css merged into
  style-tuner.css. Build numbers: the update check compares with !==, so .100 after .99 is fine.
- Tested (quick): release, unit 71/71, lint 0, smoke, lessonui-stage ALL PASS (4 sizes), byear-fixes-probe 24/24,
  ui/mota2.cjs, offline update. Known test debt (same on .99): home-flows stops at the tuner's Continue button;
  songs-page expects 3 songs.

## 2026-12-12 [claude] Build .99: two Motashabiha bugs from the overall critic
- Overall critic (2026-12-12-critique-overall: 7.3/10). Fixed by the lead: (1) 'motashabiha' added to BUILT_IN_MEDIA
  (app.js), so its recording is offered ("The real recording"); (2) ½♭ wrapped as one sign in js/note-signs.js and
  js/note-name.js (noteEl, signHTML), so the ½ no longer draws in the big Amiri font.
- Tested (quick): ui/mota2.cjs (song page says real recording; 4 of 4 signs include the ½; no lone ½), unit 71/71,
  release check, smoke, offline update.

## 2026-12-12 [claude] Build .98: the owner's 7 upload items (upload-accuracy builder)
- Merged work4/upload (3db156a 842d448 207d312 bb72486 05a70df f3206a1 61a372a 21499c5; review/upload-accuracy-2026-12-12.md).
  Kept: contour guard for octave/fifth flips (made 96.5 -> 96.7, octave 0.6 -> 0.5); tuning shown on the upload result
  with a Standard / Video's pitch switch; neutral guards (soft picks in long gaps as listen-only, KEY_GATE 13 dB for high
  notes, P2 pickup, looped tail). Rejected (lowered a number): the tremolo 95 ms rule, RING_BLEED, double-weighted
  partials. The 3oodmusic Motashabiha recording was not found (targets skipped). The as-saved card is not repeatable
  run to run (one note).
- Lead re-ran the dev exam on the merge: made 96.7, real 92.1, takes 76.4 (= the builder's). Quick checks, offline update.

## 2026-12-12 [claude] Build .97: critic fixes for By ear and the lesson screens
- Critic (2026-12-12-critique-byear/REPORT.md: By ear 6.5, lessons 7.5). Merged work4/byear2 (721e881, 479fb12, c551541,
  b93c962, 8f28109, 2e02cd6, 946e072; build-byear2-2026-12-12.md): B1 By ear only on single lines; B2 the echo game in
  the song's own key; B5 0 px jump; B6 contour dots on their chips; B7, B8 (Stop keeps progress), B10, B11; B3 step A
  (Today's by-ear step opens By ear for song lines); B4 hear the line first, a "hear the step" hint, a scale-step hint;
  L1 In time close chips above/below (overlap 17 -> 0 px); L2 the countdown runs on Fix it; L3 320x568 gaps; L4-L6.
  A 375x667 count-in regression found on merge was fixed (946e072). Not done (owner's calls, parked in STATE.md): B9, B13,
  B3 step B.
- Tested (quick): release, unit 71/71, lint 0, smoke, lessonui-stage ALL PASS at 4 sizes, byear-fixes-probe 24/24,
  byear-probe 19/19, offline update. Not tested: a real oud, Safari, iPhone.

## 2026-12-12 [claude] Build .96: By ear (the By Ear builder)
- Merged work4/byear (3f794ee, a3905f1, 9bc1d5a, b7d403f; build-byear-2026-12-12.md): #/lesson/<line>/ear with Find
  (only the first note named; higher / lower / right within 0.45 st; Hint: play -> string -> finger; reveal after 30 s),
  Blind x3 with a 1.2 s peek, the bridge (last 2 + next 2), a contour SVG; spaced review on Today (1 -> 3 -> 7 -> 14 days,
  localStorage); a 3-5 note maqam echo game. New js/by-ear-core.js, js/by-ear.js, style-byear.css; small app.js hooks.
  An octave off counts as right (the mic folds octaves); weak notes never count as slips.
- Tested (quick): release check, unit 66/66, lint 0, smoke, byear-probe 19/19 PASS (virtual player), offline update.
  Not tested: a real oud (ringing strings in Find/Blind), iPad, Reduce Motion, real days for the review.

## 2026-12-12 [claude] Build .95: Motashabiha recording tuned to its chart
- Overnight review found media/motashabiha.m4a 2.00 half steps below its chart. Measured (pyin, median per chart note,
  88 notes): source -1.99, tuned copy -0.07. Tuned +2.00 with librosa pitch_shift as tools/lab/import_to_song.py does,
  same length (20.45 s); chart unchanged; chart notes with an onset within 30 ms 53 -> 59 of 90. sw media rev updated.
- Tested (quick): the pitch and onset check above, release check, offline update.

## 2026-12-12 [claude] Build .94: the lesson-screens builder
- Merged work3/lessonui (7455c9a, 11dfd2f, e930b60; build-lessonui.md): stage readable from the stand, the ✓ / ≈ / ✕
  badge on the note, bigger In time lane, countdown in the main button, rescue as its own screen, motion fixes 1-5, the
  clean-take bloom class; lesson-dayone.cjs follows today's flow.
- Tested (quick): release check, unit 54/54, lint 0, smoke, lessonui-stage ALL PASS (4 sizes), lesson-dayone ALL PASS,
  offline update. Not run: lesson-loop / lesson-short (long). Open: at 50% speed close notes get narrow chips without
  the string/finger label (owner to judge); 0 px gap under the verdict line at 390x844.

## 2026-12-12 [claude] Build .93: Motashabiha added (owner's chart)
- The owner sent js/songs/motashabiha.js (90 verified notes from @fnan_alarab1's clean recording, snapped to 1 ms pick
  transients; Bayati on Re; 5 lines) and asked to put it on the site fast with minimal usage: added as is to js/library.js
  SONGS and sw.js; its recording (his earlier motashabiha_clean_for_app.mp3, 20.45 s) as media/motashabiha.m4a (AAC 96k,
  251 KB), allow-listed in tools/check_docs.py like the other players' recordings (remove before the site is shared),
  media rev added. No re-analysis and no gate run, by his instruction.
- Tested (quick): release check, ui/mota_open.cjs (listed, song page, line 1 with 7 notes, no errors), offline update.

## 2026-12-12 [claude] Build .92: the motion builder
- Merged work3/motion (f172b84, 863fd9e, c209092; build-motion.md): motion tokens (pluck, meter, tick, count, ambient,
  off) and a lint rule against raw durations (style.css 45 -> 0; other files pending in DURATION_PENDING); sheets rise
  319 ms / close 240 ms, toasts 220 / 162 ms (lessons from the top; instant while playing); View Transitions on screen
  changes (tabs 140 ms cross-fade, push 220 ms, Back from the left) never during a take, Listen, the tuner, playback, an
  upload or Reduce Motion; the tab pill slides; press feel on 19 of 19 controls; the result ring fills in ~560 ms; the
  countdown bar drains; no endless pulses while practising. Not built here: the upload's ETA patch, the tuner needle
  (other owners; texts in build-motion.md). Mic dot stays gold (motion.md).
- Tested (quick): release check, unit, lint 0, smoke, motion-system ALL PASS (47), offline update.

## 2026-12-12 [claude] Build .91: the teaching builder (grades, Fix it, pass marks, beat, listening)
- Merged work2/teaching (550c2aa, d9f3409, 391ea5f, 9e16a5c; build-teaching.md): each accepted note graded right <= 25 cents
  / close 25-60 (half credit) / off >= 60 (not right) (his 41 In time takes: "notes 100%" with in tune <= 25% 8 -> 0); a weak
  take makes "Fix it" the main button; one count on the card; at most 3 tips; whole-step fingers warm-up (+ a mi-half
  version); pass marks: 2 Slowly runs in a row with <= 1 mistake, In time learned only clean at >= 80% speed; the same fault
  3 takes in a row stops the loop (Fix it / Yours · right / Slower / Faster); a soft beat through In time below 80% speed
  (ticks without a level jump ignored by the Listener: extra notes 2 -> 0); tremolo: In time credits only heard strokes,
  Slowly judges رش by its rate; listening fixes (the tremolo builder's audio.js patch + REPEAT_KNOCK): talk at his level
  5/8 -> 1/8 ticks, knocks 0, weak notes with no oud 39 -> 3 (knocks) / 93 -> 2 (talk), In time usable notes on his takes
  105 -> 116, the low دو 0/6 -> 6/6. Short of target: hiss -12 dB 21/24 (22), his soft notes kept 11/16 in Slowly.
- Lead: BEAT_SWITCH (Settings "Beat in In time", store key beat, on by default); decision recorded (the beat reverses the
  2026-12-11 click rejection with new evidence).
- Tested (quick): release check, unit 54, lint 0, smoke, lesson-result / loop / bugs / takes ALL PASS, ui/beat_switch.cjs
  PASS, offline update. lesson-dayone fails 3 checks that expect day 1 to start with tuning (it starts with how to hold
  since .81; the tuner hides the old guide bar since .89): the test needs updating, not the app.

## 2026-12-12 [claude] Build .90: the sound builder (re-voiced bank, joins, one room)
- Merged work2/sound (53d9c26, 05a0ad6, f4e1ac5, 5ad2ecf; build-sound.md): tools/lab/oud/render_charts.cjs + sound_exam.py
  (a standing sound exam, correct clock), the bank re-voiced OFFLINE into media/plucks/*.m4a (EQ toward the players'
  partial balance, a short bowl boost under the fundamental, each take starting 1.5 ms before its attack, early fades
  evened; same 1.6 MB), joins: EARLY 0, FINGER_LIFT from the attack at 6 dB (re-checked on the Arabic-text video),
  MORE_TAKES (a missing stroke borrowed within 1 half step), VARY (+-1 dB, +-3 cents; what he hears only), ONE_ROOM (the
  computer oud under the plucks: no own room or compressor, presence +4 dB, high-pass 55 Hz). On 3 real charts: fundamental
  strongest 20-33% -> 69-82% (players 57-75%), holes 15/4/8/5 -> 6/2/1/1, 110-150 Hz on P1 -9.5 -> -0.3 (player +3.4).
- EAR_BANK: The Ear renders with the .79 bank (media/plucks/ear/, byte-identical to the earlier files, allow-listed in
  check_docs.py) and the .79 joins, since the new bank cost it 2 notes on Player 1.
- Tested (quick): saved exam on Player 1 p1+p2 and the differing take, new vs before: real 96.6 = 96.6 (sure 93.6 -> 94.1),
  the take 50 = 50; release check, unit, lint 0, smoke, sw media revs, offline update. Not done: dynamics (built-in songs
  carry no levels), new recordings (needs his oud). Clips for his ear sent.

## 2026-12-12 [claude] Build .89: the tuner builder
- Merged work2/tuner (755c50d engine, d5a3d27 screen; build-tuner.md): a gliding voice ignored (talk 24.2 -> 3.4-5.0 s of 30
  with a string shown; knocks 14.8 -> 3.2-3.8 s), a locked tuner names the other string (13 rows of "+503¢ loosen" -> 0),
  pairs kept for the session (a tuned oud reaches 6 of 6 and moves on; was stuck at 4), A = 415 asked before any red (7 red
  -> 0), one value for needle / number / colour, listening on open (no Start / Stop), six pegs, the instruction 34 px, one
  brass next-step button, 1.00 screen at every size; engine accuracy and speed unchanged (his 15 bank plucks identical).
  Lead after the merge: style-tuner.css weights to 650 (lint).
- Tested (quick): release check, unit 41, lint 0, smoke, tuner-calm on t10_six_in_tune as a tool (470 in-tune frames, 0
  red rows), the guided Today tune step (ui/guided_tune2.cjs: listening, "✓ In tune", ✕, no tab bar), offline update.
  The harness's own --guided mode assumes the old route (test, not app).

## 2026-12-12 [claude] Build .88: Today's card spacing (owner)
- The owner: a little more space above and under the step bar (ribs) in Today's card. style-home.css: .td-ribs margin
  16 -> 22 above / 24 below (short screens 12 -> 16 / 18); the short-screen title gap 8 -> 14 px. Today 1.00 screen at
  390x844, 1.06 at 375x667. Tested: ui/today_gap.cjs at both sizes, lint 0, offline update.

## 2026-12-12 [claude] Build .87: the arabic builder (one note-name component)
- Merged work2/arabic (cc49025, 84b899c; build-arabic.md): js/note-name.js, used through note-signs.js tightSigns() so every
  screen gets it: each name an LTR <bdi class="n"> (sign on its right, the owner's "سي♭ shows as ♭سي"), each Arabic run one
  RTL <bdi class="nr"> (lists keep their order; arSpan output and the song page's <mark> list repaired); one sign set in
  notes.js (no # + - in names; ½♭ / ½♯; ♮ on natural مي / سي; heardName never a wrong plain name); maqamLabel() shows the
  tonic in Arabic. Lead: js/note-name.js added to the sw.js list.
- Lead's decision: the قرار / جواب octave tag (built) stays OFF: قرار already names the bass stroke and an exercise.
- Found by the builder, not fixed yet: the tonic regex reads "on Si♭" as natural Si (uploads in Bayati on Si♭).
- Tested (quick): release check, unit 47, lint 0, smoke, arabic-bidi at 390x844 (probe 13/13, 24 screens: loose names 0,
  signs on the left 0, lists out of order 0, page errors 0), offline update. The wording patch (words-patch.md, 104 changes)
  is applied last, after the remaining builders.

## 2026-12-12 [claude] Build .86: more room under "Today" (owner)
- The owner: "under the text Today there isn't enough space". style-home.css: the title's bottom margin 12 -> 22 px (the
  card starts at 125 px; Today still 1.00 screen at 390x844). Tested: ui/today_gap.cjs, lint 0, offline update.

## 2026-12-12 [claude] Build .85: the tremolo builder (chips, the رش ladder, exam columns)
- Merged work2/tremolo (d80494e, 7da2fbd, 225a7ad; build-tremolo.md): "×N رش" chip labels inside the chip (12 of 12 screens
  overlapped before, 0 after), the risha trainer's ladder 6 / 8 per beat and a held رش (pace.js; made WAVs: 8 per beat at
  70 BPM 255 of 256 strokes), the meter's goals 4-12 a second with "held N s" (coach.js TREMOLO METER), tremolo columns in
  the exam (tools/lab/exam/trem.mjs; score.mjs / saved.mjs --trem): on .79 21/34 strict, 25 octave-free; main exam dev
  unchanged. Not done: the reader's low-string octave and short real رش (no real low-string evidence; a made-only rule
  would game the exam). Needs the owner's OK: a 40 ms stroke counter in js/detector-worklet.js for rates over 14/s.
- Tested (quick): release check, unit 41, lint 0, smoke, the trainer lists s6 / s8 / held (ui/pace_pats.cjs); the
  builder's tremolo-ladder "shots" mode times out on its own toggle of the pattern list (test, not app); offline update.

## 2026-12-12 [claude] Build .84: the songs builder (song page and Songs list)
- Merged work2/songs (3e32165, 888aab6; build-songs.md): the song page on one screen (390x844 1.28-1.61 -> 1.00; "Practice
  line 1" at 375x667 673-727 px -> 415-469 px), bar ‹ and ⋯ (Song options: versions with Real player, watch with notes,
  recording and lesson settings, the scale, upload actions), a quiet hero, one 64 px player row (play, scrub, loop in 3
  taps, speed 100/75/60), lines as bowl ribs (+ for joins), one card with the one gold button, the Version row kept on the
  page (2026-11-22 decision), the Songs list with a "Learning now" card and grouped rows. Outlined pills 16-28 -> 0.
- Lead after the merge: style-song.css weights to 500/650 (lint).
- Tested (quick): release check, unit 41, lint 0, songs-page ALL PASS, smoke, offline update. Built-in m4a playback not
  testable in Playwright's Chromium (checked on a WAV upload by the builder).

## 2026-12-12 [claude] Build .83: the design builder (look A and the floating bar)
- Merged work2/design (58c0a53, f2c64e9, 57ad0ca; build-design.md): palette A (ebony #0f0c0a, walnut, spruce text >= 4.7:1,
  brass only for the one action and the selected tab, pearl for "now", amber for out of tune), no brown glow, frames off via
  --frame (framed boxes Today 16 -> 1, lesson 18 -> 1, song 20 -> 0), press / selected / disabled / focus states and motion
  tokens, weights 500/600/650 only (lint), the ebony fingerboard, no inner scroll in the note sheet, the floating capsule bar
  (Today, Songs, Practice) with a round Tune button and new one-stroke icons. Lead after the merge: Today's weights 700 ->
  650, theme colour and boot-error screen in ebony.
- Lead's decision (recorded): three tabs with Tune as a tool, replacing the four tabs of design D (2026-11-27); evidence:
  menus.md F9 and the owner's "the buttons at the bottom feel like TikTok".
- Tested (quick): release check, lint 0, smoke, design-system 15/16 (the Tune press check reads a hidden bar), home-flows
  ALL PASS, menus-nav 12/15 (the 3 F9 checks expect the tuner first; a fresh day 1 starts with the hold guide, then the
  guided tuner step shows ✕ and no tab bar: checked with ui/guided_tune.cjs), offline update.

## 2026-12-12 [claude] Build .82: the menus builder (navigation and one Settings)
- Merged work2/menus (4ab375c; build-menus.md): F1 lesson Back no longer leaves a second song entry; F10 tab to tab replaces
  history and each tab keeps its scroll (a tap on the current tab goes to its top); F12 cold links Back to the parent;
  F9 Tune as a tool (data-tool="tuner" from anywhere, Back returns) and the guided lesson as a flow (✕, no tab bar);
  F2/F11 one Settings (Your oud, Lessons, Help, folded Advanced with the team tools; the song sheet is "Song options"
  with Version and Real recording only; Settings 1.94 -> 1.42 screens); F8 #/quiz on purpose. Edit notes kept ON by
  default (the owner asked for it on 2026-12-06) with a switch under Advanced. Merge conflict in go() resolved to the
  menus version, which keeps the .80 stamp (GUIDE_STEP_FIX) and the .81 daily -> Today redirect.
- Tested (quick): release check, unit 41, lint 0, menus-nav ALL PASS, home-flows ALL PASS, smoke, offline update.

## 2026-12-12 [claude] Build .81: the home builder (Today and Practice on about one screen)
- Merged work2/home (d856a0b, 781cbfd; build-home.md in Support/State/review/2026-12-11-critique-2/): Today is one lesson
  card ("Step N of M · about X min", ribs, one Start) + "Ends with <song>" + three keep-going rows (song with "Line N",
  maqams, path); #/daily merged into Today; the plan comes from the learning path (stage steps first, no half-flat maqam in
  stages 1-2, the song a short "Hear your song" until stage 3); day 1 starts with how to hold, "Day N", "Welcome back" with
  a 3-step lesson after 2+ days off. Practice: 12 tiles in three groups (Hands; Ear and maqam with a new "Know the maqam"
  quiz; Play freely with My takes), no repeat of Today. Screens tall at 390x844: Today 2.32 -> 0.94, Practice 1.50 -> 0.87.
- Lead's decision: Today names the path stage's maqam (عجم at stage 2) while his song (بياتي) stays in the keep-going row.
- Tested (quick): release check, 41 unit tests, lint 0, smoke, home-measure --check 44/44, home-flows ALL PASS, offline
  update. Known: tools/lab/guided_compare_test.cjs (not in CI) expects the old #/daily flow: to be retired / rewritten.

## 2026-12-12 [claude] Build .80: hotfix, Today's lesson (first-week critique F1, F2)
- F1: steps 2 and 3 of the guided lesson share #/lesson/1/slow; go() re-routed without stamping the history entry, so
  restoreLessonSong() put the warm-up song back and step 3 never started (from the LESSON_SONG fix, B7). go() now calls
  stampLesson() before route() on the same address (js/app.js navigation).
- F2: a guided step that is not right yet retried every 1.5 s forever (25 takes in 8 minutes). GUIDE_EXIT: three misses on
  one step move the lesson on by itself (marked helped), as "Next step" does.
- Tested (quick): the critic's probe-step3.cjs: step 3 (maqamat / bayati) opens, is played, the lesson moves to step 4;
  release check, 41 unit tests, smoke, offline update. F2 by code reading only. Told the home and menus builders (their files).

## 2026-12-11 [claude] Build .79: the code worker and the lesson worker's last pass merged (all four workers stopped)
- work/code (fix-code.md): release gate in CI (tools/ci/check_release.mjs: every module parses, every file index.html
  reaches is in sw.js; tools/ci/smoke.cjs; deploy `needs: check` and publishes only the app's files via build_site.mjs),
  an error screen instead of a dead page, KEEP_DATA (storage.persist, saveTake: a failed save said, 200 takes + each line's
  best), SW installs only the build version.json names and keeps media by rev, the Ear rates in a Worker (60 s clip: worst
  freeze 4.5 s -> 0.19 s, the same song), 41 unit tests in CI, Listen builds voices 3 s ahead, old switches removed.
  HELD (reverted here, e18bb3b f6be188): the one shared mic (4af4abf, deeb68c), until a check on his iPhone.
- work/lesson last pass (1ec0cd7): a rescue card ("I can't hear دو here": Practise it alone / Move on) the second time a
  line drops from In time at 40%, iPad bar at the bottom, welcome choices move on (5 taps to the first lesson), takes saved
  through saveTake (one cap), style-lesson.css on tokens. Naming a quiet wrong note in Slowly measured and left OFF: no rule
  gave zero false marks on his 36 Slowly takes (WEAK_WRONG_ON = false).
- Merge fix 2d691b4: both branches declared keepData in app.js (did not parse): caught by the new release check.
- Tested (short checks; the owner: no long tests, so the full battery was stopped part way): release check OK, 41 unit
  tests, lint_css 0, smoke 16 screens + 4 offline OK, code-boot-error / keep-data / sw-safe / listen-lookahead PASS,
  upload-errors 6/6, design-measure ALL PASS, design-song-upload ALL PASS, lesson bugs/dayone/loop/short/takes/result ALL
  PASS, train_auto, loop_lead, moment_decide, song_list PASS; offline update PASS. The first CI run on GitHub is unproven.

## 2026-12-11 [claude] Build .78: design second pass + the upload worker merged (design about 8.8, upload about 7.8)
- work/design pass 2 (5aa2a40, d256cf0, 5ceb3dc, a92c308): tuner labels outside the ticks (js/tuner.js label radius only),
  28 radii -> 4 tokens, ~83 colour literals -> 32 tokens, lint extended (radius, colour literals), compact upload song
  page ("Practice line 1" at 477 px on 375x667), 11 on-screen sizes, polish (one gold action on the song page, Practice
  tab icon a pick on strings, sentence case).
- work/upload (033eadf, 11a49e1, 8bf8308; fix-upload.md): progress and time left from measured work ("Step 2 of 3"),
  plain error words, long MP4/M4A/MOV/WAV cut to 5 minutes before decoding (upload share 677 -> 382 MB on a 60-min m4a),
  non-oud refused (noise, tones; 0 of 60 dev recordings refused), maqam label says "X or Y" when unsure, a saved-song exam
  runner (tools/lab/exam/saved.mjs), the start screen filled. Exam dev unchanged: made 96.5, real 92.1, takes 76.4. Found:
  as SAVED (after the Ear) his takes are 70.9% (the Ear lowers them; real players rise 92.1 -> 96.6).
- The coordinator: style-upload.css sizes and radius to tokens (lint 0 in it). Tested after the merges: design-measure ALL
  PASS (the upload gap fixed), design-song-upload, design-signs, upload-errors 6/6, upload-cut, upload-start, upload-run,
  lesson tests (result 22/23: the known open item), my 9 earlier tests PASS; offline update PASS. Chromium only.

## 2026-12-11 [claude] Build .77: the lesson worker's pass merged (usability about 5.5 -> 7.5-8)
- Merged work/lesson (d37bad8, 49ac484, 2ac5c82, 32e90f2, da5c1fd; details in Support/State/review/2026-12-11-critique/
  fix-lesson.md): one-story result card (ring = headline; "Tune your oud first" when strings are far off), day one starts in
  the tuner and moves on when every string is green, no quiz / Slowly rhythm score in the first 3 days, loop messages 6
  words and hidden at a result, My takes for a customer (Undo on delete, failed save said, capped), B7 Back/Forward keep the
  song (history.state), B10 mic errors told apart, short phones keep note/neck/Next above the bar, In time lane 203 px,
  lesson sheets as dialogs.
- Tested after the merge: lesson-bugs 6, dayone 8, loop 5, short 36, takes 10 PASS; lesson-result 22/23 (the open item:
  a wrong note in Slowly, being done with a takes replay); my 9 earlier tests PASS; design-measure 104 PASS / 3 FAIL (the
  upload screen's gap: the upload branch fixes it); offline update PASS. Chromium only.

## 2026-12-11 [claude] Build .76: the design worker's pass merged (design about 6 -> 8 of 10)
- Four Opus fix workers run in their own worktrees/branches (work/upload, work/code, work/design, work/lesson) from a shared
  base (.75 + `style-lesson.css`, `style-upload.css`, one owner each); rules: Support/State/review/2026-12-11-critique/
  01-WORKER-RULES.md. The coordinator merges, tests and releases one at a time.
- Merged work/design (7d9d693, c1d62c3, 3ef6c02, 9277a68): `--warn` amber apart from gold, non-text contrast (✓ on green
  8.2:1, Stop on gold 10.35:1), lesson bottom bar even, iPad lesson bar at the bottom, one disabled style, designed
  disclosure chevrons and scrubber, Songs rows 68 pt with chevrons (first song at 98 pt, was 245), tuner steady, layout shift
  Home 0.27 -> 0.001, Tuner 0.18 -> 0.02; one 12-size type scale + `tools/lint_css.py` (515 problems -> 0); the flat sign
  one look in Latin too; developer words gone from version descriptions (text only).
- Tested after the merge: design-measure.cjs 104 PASS / 3 FAIL (the upload screen's empty gap: upload worker's file),
  design-signs PASS, lint_css 0 problems, and train_auto, loop_lead, moment_decide, song_list, join_chips, chip_text,
  time_exit, keep_on_result, countdown_bar PASS; offline update PASS. Chromium only.
- Next: lint_css into CI and pre-commit (with the code worker's gate); the brand mark (3 drafts) is the owner's pick.

## 2026-12-11 [claude] Build .75: bug and usability review fixes
- Bugs critic (6/10): B1 the song player's loop restarted on other screens (a module-level svGap token, bumped by every stop
  and by leaving the song screen); B4 Pause during the loop's wait started playback; B5 a moved Start did not move the loop;
  B6 Again during Listen's loop wait played twice; B2 one Keep / Remove on the upload result emptied the compare panel (now
  redrawn there from the saved song). All in `js/app.js` (song player, lesson Listen, placeComparison's decide).
- Usability critic (5.5/10, blocker): hands-free In time looped forever when a note was never heard. TIME_EXIT: three missed
  runs in a row at the slowest speed (or with nothing heard) go back to Slowly by themselves, with the countdown and Stop.
- Tested (Playwright, range-capable server): the critic's d2_abloop.js (leaked loop stays paused 15 s; Pause in the gap
  stops), keep_on_result.cjs PASS, time_exit.cjs PASS (silent mic at 40%: back to Slowly after 3 takes, 46 s); train_auto,
  loop_lead, moment_decide, countdown_bar, song_list, join_chips PASS again; offline update PASS.
- All six critiques: Support/State/review/2026-12-11-critique/ (private), each with a Path to 9/10.

## 2026-12-11 [claude] Build .74: design review quick wins (chip labels, flat sign, toast)
- `style.css`: the lesson strip's string/finger labels 10.5 -> 13 px and risha arrows 10 -> 14 px (design critic's step 1);
  FLAT_SIGN, `.nsign` a small raised sign (0.62 em, UI font, apart from the letter) (step 3); the lesson toast smaller and
  over the header only (the UI critic: the top toast reached 12 px into the In time lane).
- Tested (Playwright): chip_text.cjs PASS (16 labels, min 13 px, none clipped, no sideways scroll); toast_lane.cjs: no
  overlap with the lane at 390x844, 375x667, 320x568; offline update PASS.

## 2026-12-11 [claude] Build .73: UI review fixes for hands-free practice
- From the Opus UI critic (6/10): the "Now in time in 2... Stop" countdown was hidden under the sticky button bar and only a
  tap on it stopped it. `js/app.js` (lesson section, repeat.start): COUNTDOWN_BAR, the countdown is the top row of the button
  bar and any tap stops it (decision 2026-11-23); lane: LANE_FIT, chips centred on their own width; showTabs: body.in-lesson.
  `style.css`: count-in above the chips (z 3), lane chips grow with the note name (min 60 px), string labels 12 px, lesson
  toasts at the top (TOAST_TOP).
- Tested (Playwright, 390 px, a made recording of حب إيه line 1 as the mic): countdown_bar.cjs PASS (countdown in view and
  on top, a tap elsewhere stops it, 10 chips none too narrow, count-in z 3, toast at the top); offline update PASS.

## 2026-12-11 [claude] Build .72: names cannot run as code (SAFE_NAMES)
- The Opus code critic proved an upload named `<img onerror=...>` ran script on a maqam's song page and in My takes.
  `js/app.js`: escH() for every song title / take label put into innerHTML (the maqam list, the song page's maqam card, the
  "Now your song" and "Back to" buttons, the takes sheet); `js/my-songs.js`: `<` and `>` stripped from names when saved.
- Tested: the critic's own probe (xss_probe.cjs) fires on 2 screens of .70 and on 0 of 4 screens here; offline update PASS.

## 2026-12-11 [claude] Build .71: Songs as a list
- The owner: "the songs ... should be a list". `js/app.js` (songs section, renderSongs) + `style.css`: SONG_LIST, the songs in
  one grouped panel (a row each: Arabic title, English name, artist and maqam on one line, a 40 px ring of lines learned;
  a song in progress has its gold Continue row), My songs in a second panel with the delete in the row; a Latin upload name
  in the UI font.
- Tested (Playwright, 390 px): song_list.cjs PASS (2 lists, rows 48 px+, Continue row, opens the song, no errors);
  offline update PASS. Not tried on his iPhone.
- In progress: six Opus critics (design, usability, UI, bugs, code, upload) on a frozen copy of .70; their briefs go to
  Support/State/review/2026-12-11-critique/ (private).

## 2026-12-11 [claude] Build .70: hands-free training, 1 s playback loop gap, repeats split in In time, old uploads gone
- The owner: the loop "starts directly at the note" (the PLAYBACK loops, not In time's), "a couple of the same note ... with
  a number above it shouldn't be in timed", "most players just want to train ... auto hands free", "remove the old songs".
- `js/app.js`: LOOP_GAP (Listen's loop and the song player's Start / End loop wait 1 s; a Stop cancels the wait);
  SPLIT_REPEATS (In time's lane groups with `groupsOf(notes, { splitRepeats })` in `js/library.js`: each repeated pick its
  own chip, a tremolo run still one); TRAIN_AUTO ("Practice line" / "Practice the join" start hands-free: the line plays,
  Slowly starts, then In time, faster, the next line; a finger hint no longer stops the In time loop); OLD_UPLOADS_GONE
  (once, every saved upload and its recording is removed, with a toast).
- Tested (Playwright, 390 px, silent mic; a range-capable test server, `python3 -m http.server` cannot seek audio):
  train_auto.cjs PASS (upload removed + flag; loop paused 950 ms then played; 10 chips for 10 notes; Practice line ->
  Listen plays -> Slowly active); loop_lead, join_chips, moment_decide PASS again; offline update PASS. Listen's own loop
  gap not tested directly. Not tried on his iPhone.
- Next: his "old songs" meant his uploads (removed); أول الألحان went in .69 (his phone needs Tap to update).

## 2026-12-11 [claude] Build .69: Loop lead-in, join chips, أول الألحان removed (owner's list)
- `js/app.js` (lesson section, startAlong): LOOP_LEAD, a Loop restart in In time starts the notes 1 s before the line
  (was 0.08 s). His takes of 00:56-01:01: the first note of every restart was missed, so a 4-note line stayed at 75% notes,
  never "clean" (80%), and Loop never sped up. (TEMPO_FOLLOW, built from the same takes, was already live.)
- `js/app.js` (song section) + `style.css` + `index.html`: JOIN_CHIPS, once two lines are learned a dashed "1+2" chip sits
  between them in the line chips (preselected when ready, main button "Practice the join"); the "Join two lines" dropdown
  is gone.
- Removed أول الألحان (`js/library.js`, the 5 path steps in `js/path.js`, `sw.js`, the song file; exam COLLECTIONS).
- Tested (Playwright, 390 px): loop_lead.cjs PASS (restart lead 1.08 s, first chip 82 px from the line, no count-in);
  join_chips.cjs PASS (Songs without it, path and Home open, 1+2 between Line 1 and 2, opens join-1); offline update PASS.
  Not tried on his iPhone.
- Next: which "old songs" he wants removed (asked).

## 2026-12-11 [claude] Build .68: Keep / Remove for "Moments to check" on uploads
- `js/song-compare.js` (open: named + decide), `js/my-songs.js` (decideMoment: a new pass object, levels kept one per
  note), `js/app.js` (song section: placeComparison passes them, then setPass + renderSong), `style.css`, `index.html` help line.
- Tested (Playwright, 390 px, an upload of an app render): rows show the note and 44 px Keep / Remove; Keep drops the 'g'
  flag, Remove takes the note and its level out; both last after a reload; no page errors (two found and fixed: levels
  out of step, stale built pass). Not tried on his iPhone.
- Next: his use of it on a real take.

## 2026-12-12 [claude] Upload accuracy, the owner's list of seven (builder, branch work4/upload, not pushed)
- Each item tried alone on a copy of .93, judged on the DEV half (analyzer card, as saved, tremolo exam, motashabiha and
  Conan); per item: Support/State/review/upload-accuracy-2026-12-12.md; failed forms in the ideas ledger.
- Kept: OCT_CONTOUR (item 4: made 96.5 -> 96.7, strict 96.4 -> 96.6), UP_PITCH (item 7, upload result screen and
  js/app.js onPreview in the My songs section), and as neutral (no number moves) SOFT_GAP form 3 (1), HIGH_KEYS gate +
  keyOf (2), P2_PITCHED (3), LOOP_TAIL (6). Not kept: the template weighting of item 2, RING_BLEED's click (3), TREM_IOI (5).
- All kept together (analyzer 3ebdbf548c): made 96.7 (strict 96.6, added 2), real 92.1, takes 76.4; as saved made 96.9,
  real 96.6, takes 70.9; tremolo 21 / 25 of 34; motashabiha 89/90 (saved 90/90), Conan 53/53.
- Found: the as-saved card moves by a note or two from run to run on the same analyzer notes (The Ear): compare with a
  re-run base. The 3oodmusic Motashabiha recording was not on the machine: its two targets are unchecked.
- Not tested: Safari, his phone, the sealed half.
- Next: the lead reads the review file, decides on the four neutral changes, and merges work4/upload with a new build.

## 2026-12-11 [claude] Build 2026-12-11.67: V3 = the picks cut through (HF_DECAY), no sustain lift; still OFF
- The owner: the render plays "like the person stops, then thinks what's the next note"; "his hand keeps moving". Measured
  (Fable's "hand gaps": pick clicks in 2-7 kHz, share of time in gaps over 1.4 pulses) on حب من تحب Player 1: real 12.2%,
  today's sound 18.6%, V3 lite 36.5%. V3's sustain lift buried the picks (off: 21.7%); the sound before each note sits
  only 1.0 dB under its pick in the render (real 5.2 dB). js/plucks.js V3: HF_DECAY (each pluck's brightness falls 9 kHz
  -> 1 kHz in 80 ms, as a real string): 10.1% with the open-string ring kept (11.6% without it); V3.lift false.
- Tried and not kept (measured worse on this song): Fable's measured extra strokes (25-26%) and per-note strengths.
  On motashabiha all sounds already match the stroke rhythm (6.0%, real 10.8%); V3's tone is closer (80-140 Hz -3.6 vs
  -8.2 dB, 250-450 Hz +2.2 vs +4.9).
- Clips (today / new2) of both songs sent to the owner. SOUND_V3 stays off until he chooses. Not in Safari.

## 2026-12-11 [claude] Build 2026-12-11.66: V3 "lite" (no room, no vibrato), still off; measured against the real recording
- The owner on the .65 clips: V3 "sounds too weird", the notes "sound too fast", "sometimes a slight pause", "like a person
  learning". Measured (scratchpad ui/render_vs_real.py: the motashabiha answer-key notes rendered vs the real recording):
  pause frames (render 6 dB under the real one while it plays) now 4%, V3 6%; envelope correlation now 0.26, V3 0.14;
  bands 80-140 Hz now -8.2 dB, V3 -2.6. One part off at a time: without the ROOM pauses 2%, correlation 0.29 (the room
  made the pauses, as the owner heard on 2026-11-30); vibrato changed no measure. js/plucks.js V3 parts (V3.room,
  V3.vib false): "v3 lite" = pauses 2%, correlation 0.29, bass -3.3 dB, boxy 250-450 Hz +2.1 (now +4.9).
- Timing: the key's note times sit within 24 ms of the real attacks for 90% of notes; snapping them changed nothing
  measurable (0.29 -> 0.27). The low correlation (~0.3 for every sound) points at notes not in the chart (rhythm strokes
  between the melody notes, as the report found on Conan): next.
- **Tested:** renders with every combination of parts, no page errors; SOUND_V3 stays OFF; new clips (now / v3lite) sent.

## 2026-12-11 [claude] Build 2026-12-11.65: the "V3 Studio Oud" sound built behind a switch (OFF; the owner chooses by ear)
- From a report the owner sent ("Oud_Missed_Notes_And_V3_Sound_System_Report"). js/plucks.js SOUND_V3 (false): each
  pluck from its measured attack (22% of the slice's early peak, 1.5 ms fade-in), no damping before the next note (an old
  note on the same course fades 68 ms from 5 ms after the new attack, the same note same stroke 52 ms; other courses'
  fingered notes settle 2.75 dB over 150 ms from 22 ms after; rapid runs under 170 ms: 12 ms and a 4 ms attack ramp from
  0.45), a sustain lift, up-strokes 1.3 dB softer and 38% through a 3.1 kHz low-pass, vibrato 5.1 Hz / 5.5 cents from
  150 ms on fingered notes of 340 ms and more, a 5-band EQ (115 +3.5, 340 -4, 1150 -1.5, 3000 +1.5 dB, low-pass 5.8 kHz), a
  procedural room (reflections 10-56 ms, 0.18 s tail, 110-3400 Hz, 28% wet), the open-string ring 5 dB lower, +2.1 dB
  makeup (as loud as now). Off because it overrides the owner's 2026-11-30 "ring 2" choice (no room: it added static)
  and his FAST_DAMP ("make it depend if fast").
- Not built from the report: its "dual-layer" track (melody strip + every pick for Listen) and the analyzer items beyond
  those done today (.62 levels, .63 melody-wave tremolo): one at a time, short checks only.
- **Tested:** with the switch off, a render equals .64 sample for sample (SNR 135 dB); the motashabiha answer-key notes
  rendered both ways: every note sounds, the same loudness (-14.8 dB RMS), no page errors. The two renders went to the
  owner in chat (notes alone, his plucks). Not heard by anyone here; not in Safari.

## 2026-12-11 [claude] Correction to the .64 entry: takes 65.5% -> 76.4% (computed), not 72.7%
- The exam scores by pitch (within 0.3), not by key name (tools/lab/exam/score.mjs compare), so solF4 = sol (both 55)
  counts right. Recounted by pitch: 091636 3 of 4, 192821 3 of 4 (only the doubtful miN missed): 36 -> 42 of 55. Still
  computed from the re-read takes, not a full exam run.

## 2026-12-11 [claude] Build 2026-12-11.64: short takes read in tune (IN_TUNE_FIRST); why his takes scored 65.5%
- The owner: "Why are my takes not good ... does the upload get better in general? Some of my takes are wrong". Measured:
  pyin (independent) at every answer-key note of the 18 dev takes: he played the key's note on almost all; the key is
  doubtful on a few (a faS he played between فا and فا♯, a do he played as si, a miN he played near re; solF4 is the
  same pitch as sol under a fingering name, so `sol` scores wrong). The analyzer's misses were (a) two short takes read
  as a tuned-DOWN oud (091636 -1.16 with 7 picks, 192821 -2.6) so every name moved; (b) his half-flat مي (51.5) named
  miN because the take was read as Nahawand. Uploads of whole songs read the key from many notes (made 96.5%, real
  92.1%), so this helps short uploads only.
- js/upload-analyze.js readTuning, IN_TUNE_FIRST: before the oud is read as tuned down, an in-tune reading on a usual tonic
  within 15% of the best fit's cost is taken; a half step down needs 10 picks (K1_MIN).
- **Short check only** (the owner): the rule acts only where the old code shifted the tuning or fell back to an unusual
  tonic, so every such recording was re-read: the six real tuned-down made ones (half-steps -2.02, Player 1/2 -0.9,
  Ajam / Saba scales -0.9 with 16 picks, little-finger -0.5) unchanged; takes 091636 0 -> 3 of 4, 192821 0 -> 1 of 4 (the
  other 3: solF4 naming twice, miN doubtful), 052458 name of the maqam only (notes the same). Takes on the exam: 36 ->
  40 of 55 (65.5% -> 72.7%, computed, not a full run); made and real unchanged (the rule does not reach them).

## 2026-12-11 [claude] Build 2026-12-11.63: a melody wave is no longer played as a short tremolo (SHORT_MELODY)
- A review of the playback (motashabiha_clean_for_app.mp3, no real tremolo): 5 tremolo spans on .60. js/upload-analyze.js
  lastPass: a SHORT span (TREM_SHORT) with a main note of another pitch class written inside it is dropped (notes as
  written). Read on the final names (during TREM_SHORT the wave's reH was not yet named, so a guard there did nothing).
- Short checks only (the owner: "very short exams"): motashabiha 5 -> 4 spans (the do -> reH -> do wave at 6.03 no
  longer a 7-stroke 11/s buzz); tremolo exam dev 21/34 strict, 25/34 octave-free (= before). Notes never change, so the
  note exam cannot move.
- Not changed, with reasons: the re span at 15.81 (11 strokes at 10.6/s over 4-5 written re a second): its strokes come in
  pairs 50-60 ms apart, and a real 17/s tremolo has gaps that short too; no safe guard found yet. Up-strokes: the bank
  already has separate up and down plucks (plucks.js picks by stroke). Room and the 140 ms same-string fade: the owner's
  own choices of 2026-11-30 ("ring 2": no room, which added static he heard).

## 2026-12-11 [claude] Build 2026-12-11.62: four review bugs, roadmap #3 / #14 / #16, softer playback levels
- Bugs from a code review (all checked in the code first):
  1 js/tuner.js: after "Hear string N" no false "No sound from the mic" (the mute's blank frames no longer count as a
    silent mic; muteUntil reset on Stop). 2 js/app.js: the hands-free "Now slowly" countdown is kept on
    lessonListen.hfTimer and cleared by stopEverything(). 3 sw.js: code files fetched 6 at a time; a broken media-revs
    entry only means fetching the media again. 4 js/app.js: the duplicate awake branch removed.
- Roadmap #3 SIGN_TIGHT (js/note-signs.js, new; style.css): no app font has ♭ ♯ ♮, so the phone drew them from a fallback
  font a whole em wide (80 px at 80 px); inside text drawn in the Arabic fonts each sign is wrapped and pulled in
  (-0.18 em). The text is unchanged (سي♭).
- Roadmap #14 QUIET_LOCAL (js/upload-analyze.js): "quiet" against the loudest written note within 8 s, not the whole
  recording's. Roadmap #16 END_TONIC: the last confident note breaks a maqam tie when the opening note does not (the
  opening still wins). Dev exam (895326c454): made 96.5 =, added 2 =, STRICT 96.4 =, real 92.1 =, takes 65.5 =; maqam
  name changed on 2 takes only (no maqam truth there; 124258 now Nahawand on re like the rest of that session).
- LEVEL_SOFT (js/library.js buildPass): a made song's per-note levels are taken from the pass median and soft-compressed
  into +-4 dB (4 tanh(d/4)); levels -5.9 / 0 / -12 / +8 / +1 now play -4.0 / -0.4 / -4.4 / +3.4 / +0.6 dB (were up
  to 20 dB apart). Not heard by the owner yet.
- The owner asked for very short exams only from now on (this full dev run was already half done).
- **Tested:** Hear before plucking: no warning during the tone; handsfree.cjs, sw_split.cjs, practice_loop PASS; signs
  measured and seen in Slowly (سي♭, مي½♭); accidental and Any note page tests PASS. Not on his phone.

## 2026-12-11 [claude] Build 2026-12-11.61: upload reading faster, install smaller (review items 3 and 4; accuracy first)
- The owner: "accuracy first ... I need to be accurate better than faster": kept only because the exam is at least as
  accurate on every measure.
- 3 CREPE_FEW (js/upload-analyze.js crepeWindow): CREPE on at most 3 frames of a note's window (first, middle, last),
  not every 10 ms. His 72 s take: 60.2 -> 43.8 s, CREPE frames 958 -> 342.
- 4 PLUCKS_AAC: media/plucks/plucks-s1..s4 as AAC 96 kb/s .m4a (8.3 MB -> 1.7 MB; Chromium decodes them the same length,
  lag 0, 35 dB SNR, so plucks.json offsets hold; a whole render vs the WAV bank 26.5 dB SNR); tools/lab/oud/web_bank.py
  makes AAC; check_docs allow-list and the worker's media revs updated. CREPE_F16: media/crepe-tiny.bin in float16 (974 KB,
  was 1.9 MB), crepeWeights() reads either format (old float32 copies still load); export_crepe_tiny.py writes float16.
- **Exam dev on the final analyzer (327fff78fd)**: made RIGHT 96.5% (= 96.5), added 2 (was 3), STRICT 96.4% (=), real
  92.1% (was 91.6), takes 65.5% (=). The same with float32 weights (a004fccc67). His take: the same 131 notes with float16
  as with float32. Browser upload (worker) and upload_export PASS; the AAC bank loads and plays in the app.
- Not tested: Safari (AAC sample alignment, the worker); the owner has not heard the AAC plucks.

## 2026-12-11 [claude] STATE.md restored in full; its length rule removed (the owner)
- The owner did not want STATE.md trimmed (.58 cut it to 28 lines): "If it has important details tell it. And tell it
  to remove the instruction where it says it needs to be short". STATE.md now has the summary on top and, under
  "Earlier state, build by build (kept in full)", every line it held before .58. The archive file
  docs/memory/logs/archive/state-history-2026-12.md is gone (its text is back in STATE.md). The 40-line rule is removed
  from STATE.md, AGENTS.md and docs/memory/README.md. Correction to the .58 entry below: STATE.md is no longer trimmed.

## 2026-12-11 [claude] Build 2026-12-11.60: strings 1-2 read an octave low keep their real pitch (OCT_UP_HINT, review item 5)
- Checked first: in Slowly a string 1-2 note read an octave low already counted RIGHT (pitchMatch 'octave'), so no note
  was missed; but as 'octave' it had no cents: no finger advice, and the tune / finger checks skipped it.
- js/audio.js (Listener section): when the first 90 ms held the pitch an octave above the reading (2+ readings, none at
  the reading), the note carries `up`. js/app.js (lesson section, waitNote): when the asked note matches `up` (and not
  the reading), the note is judged at `up`. A lesson asking for the low note never uses it.
- **Tested:** Ajam Slowly with strings 1-2 fed an octave low and up = +20 cents: all counted right, octave false, the
  +20 cents kept (feeds FINGER_CHECK); close_test 5/5. The Listener's `up` itself is not tested on a real recording
  (none of his takes with a ringing lower string was replayed for it). Not on his phone.

## 2026-12-11 [claude] Build 2026-12-11.59: clean plucks heard in a noisy room (NOISY_ROOM, review item 1)
- js/audio.js (Listener section, _finishPending weak gate): a slow pluck with a small click (rise < 6) is no longer
  made WEAK when its level jumps 15 dB or more AND its click rises at least 3 dB.
- Form 1 (the review's, level >= 15 alone) REJECTED on made clips: fan noise alone gave a note (the fan's 100 Hz hum =
  43.4, rise 1.6-2.0, level 18-28, when it swells); the click floor of 3 dB separates (recovered real plucks had 3.4-8.9).
- **Tested** (scratchpad livetruth: tools/lab/proof/live_truth.py clips + made fan and AC-hiss clips under his 24 bank
  plucks; tools/lab/proof/live_count.cjs on copies of .58 and the change): AC hiss -18/-12/-8 dB found 18/11/6 -> 19/16/11
  of 24; fan noise alone 0 notes; knocks 0 (current build 0-2 between runs), talking 8 (current 10-12); ring 8/8,
  plucks 21/24, soft 13/24 unchanged. His takes 010236 / 010306 replayed: 86 -> 87 and 23 -> 24 notes; the one note
  this gate adds is the real صول of the descending Ajam at 24.48 s (between لا 22.97 and فا 25.04). close_test 5/5,
  practice_loop PASS. Not on his phone; real fan noise not recorded.

## 2026-12-11 [claude] Build 2026-12-11.58: review of main 7cf1a9f, items 2, 6, 7 (media cached once, STATE trimmed, Tune tab)
- A review of GitHub main at 7cf1a9f (build .49) sent 7 items + 3 roadmap items. This build does three of them:
  - 2 SW_SPLIT (sw.js, tools/sw_media_revs.py, tools/check_docs.py, release.md): code in a cache per build; media and
    fonts in one stable cache with a content rev per file (sha1); a new build fetches only missing or changed media,
    one file at a time with 3 tries. check_docs fails when a rev is stale.
  - 6 STATE.md: 614 -> 28 lines (current build, what is live by area, open items); its old content moved unchanged to
    docs/memory/logs/archive/state-history-2026-12.md.
  - 7 js/app.js: Settings > Learn shows By notes selected when none is chosen yet (the app behaves so), with
    aria-pressed; the Tune tab has no Back arrow when opened as a tab, and keeps it when a lesson opened it.
- **Tested:** scratchpad ui/sw_split.cjs on a copy of the app with a logging server: build A fetched the media, build B
  fetched code only (0 media), offline media and code 200 from cache, a changed rev fetched that one file only, PASS;
  offline_update_test PASS; Tune Back hidden direct / from the tab, shown from a lesson (Back returns there). Not on
  his phone.

## 2026-12-11 [claude] Build 2026-12-11.57: Reduce Motion stops every animation (MOTION_ALL)
- style.css: with the phone's Reduce Motion on, every animation and transition ends at once (the end state still
  shows); before, 5 rules covered some of the 16 animations. Nothing changes with it off.
- Also today: tools/lab/tap_everything_test on .55: 182 taps on 20 screens, ERROR 0, CANNOT TAP 0 (14 "no change" are
  taps on the tab or option already chosen).
- **Tested:** six screens with reduced motion emulated: 0 animations longer than 0.01 ms, no page errors.

## 2026-12-11 [claude] Build 2026-12-11.56: fixes from a bug review of .47-.55
- A second temporary Opus reviewer read the diff of .47-.55; each finding checked in the code and fixed:
  - js/app.js My takes: a Slowly take is ranked by its notes score (skips count), not only by wrong notes (a take that
    skipped half the line could get "★ best"). The welcome's "N of M" follows the first answer at once.
  - js/tuner.js TUNE_HEAR: the mic is not read for 3.4 s (was 2.3; an open string's tone is 2.4 s plus the room tail),
    so the tail of its own tone cannot tick a string he never played.
  - js/my-songs.js: Read again keeps a name he chose (`named`); a name timer from an earlier render never acts on a
    later upload (it read job.suggest after the job was gone).
- **Tested:** tunehear (now waits 4 s for the mic), upname2, takesdays, welcome5 PASS. Not on his phone.

## 2026-12-11 [claude] Build 2026-12-11.55: the "Repeat until right" line says what it does now
- index.html Settings: "A take that isn't right starts again by itself; a good one moves on, a little faster" (songs
  with Loop and the risha ladder both go faster after a clean take since LOOP_GUIDE). The owner's name for the setting
  is kept. TODO closed with their checks: two words for one thing, iPad layout (a centred 760 px column on every main
  screen), Arabic font (Noto Naskh Arabic and Amiri are loaded).
- **Tested:** settings_test ALL PASS. Not on his phone.

## 2026-12-11 [claude] Build 2026-12-11.54: My takes by day, the best take marked (TAKES_DAYS)
- TODO "My takes is plain". js/app.js openTakes (takes section), style.css: a header per day (Today, Yesterday, then
  the weekday and date), each take shows its time only; "★ best" on the best take of each song part and way of playing
  when it has two or more (In time: notes, then on time, then speed; Slowly: fewest wrong; risha: on time / fewest
  wrong). The delete ✕ has a spoken name.
- **Tested:** scratchpad ui/takesdays.cjs (five takes over three days: Today / Yesterday / Tuesday, Dec 8; ★ only on
  the 95% take of two; times without dates) PASS; screenshot looked at. Not on his phone.

## 2026-12-11 [claude] Build 2026-12-11.53: a shared link says what the app is (SHARE_POLISH) + four TODO items closed
- index.html head: a description and a link preview (og title, line, image = icon-512.png, twitter summary);
  manifest.webmanifest: a description, its colours = the page's #120a05 (was #14110f).
- TODO closed with their checks: risha result (8 s countdown already), dark-mode contrast (all pairs in use over 4.5:1,
  the lowest muted on the ok box 5.4), sharing polish, small text (.52).
- **Tested:** offline_update_test PASS (the new build activates offline, a saved take and progress kept), home 7/7,
  manifest parses. The link preview itself shows only once the page is live and shared: not seen.

## 2026-12-11 [claude] Build 2026-12-11.52: the lesson's Next line at 15 px (READ_AT_ARM)
- TODO "small text while holding an oud", measured on Slowly and In time: every text under 15 px listed. While practising
  the chips' S2·F1 and arrows are already 15 / 18 px; the "Next · String 1 · open" line under the big note was 13-14 px
  (a later rule beat #bigNext's 15): now 15 px, the line still fits (332 of 390 px). style.css only.
- **Tested:** sizes read back 15 px; the line's width checked. Not on his phone.

## 2026-12-11 [claude] Build 2026-12-11.51: the welcome asks how many strings (WELCOME_STRINGS)
- TODO "no welcome asks 5 or 6 strings". The welcome sets introSeen, so the intro sheet's 5/6 question was never
  reached by a new user: every new oud counted as 6 strings. js/app.js (welcome section): a second question, only when
  he has his oud: "How many strings does your oud have?" (6 / 5, count each pair as one); sets courses. Questions with
  a `when` are skipped both ways; the "N of M" counts only the questions asked.
- tools/lab learn_mode, played_before, hints, guided_compare: answer the new question (6).
- **Tested:** scratchpad ui/welcome5.cjs (with oud: 1 of 4 -> 2 of 4, the question, 5 sets courses 5, Back returns to
  it, Start my lesson; without: 2 of 3, not asked, Explore) PASS; learn_mode, played_before, hints ALL PASS;
  guided_compare PASS. Not on his phone.

## 2026-12-11 [claude] Build 2026-12-11.50: the risha stroke is the hero (RISHA_HERO)
- TODO design item: the risha screen showed one small box in a big card for steady patterns. js/pace.js drawBoxes
  sets data-n (the pattern's slots); style.css draws 1-2 strokes at 92x112 (52 px arrow), 3-4 at 64x88; longer
  rhythms keep the small boxes. Also closed in TODO with their checks: button over content, tap targets, sideways lists.
- Tremolo exam on .49 measured (dev): strict 21/34, octave-free 25/34, as on 12-06; the misses are the made exam's
  low-la octave (ledger: TREMOLO EXAM ON BUILD .49). Nothing changed in the analyzer.
- **Tested:** s1, s2, s4, arabi, qj at 375x667: no box past the card; screenshots looked at. Not on his phone.

## 2026-12-11 [claude] Build 2026-12-11.49: the tuner plays the note it tunes to (TUNE_HEAR)
- Goal "better than a piano tuner" (which plays the target). js/tuner.js (createTuner: hearBtn, showHear, muteUntil),
  js/app.js (tuner section: playTone = stopAll + playNote, so the app's oud sound at the chosen A), tuner.css.
  - "▶ Hear string N" under Start once there is a target: a locked string (also with the tuner off) or the last string
    read; in Any note "▶ Hear <note>". The mic is not read while the tone sounds (2.3 s), so the tuner never takes its
    own tone for the string and never ticks a string from it.
- **Tested:** page test (scratchpad ui/tunehear.cjs, fake mic on string 3): no button before a target; "Hear string 3"
  when locked with the tuner off and after it is read; the reading level is -120 during the tone and back after; Any
  note "Hear ري"; PASS. tuner_fix_test 4/4, Any note page test and 33/33, a11y scan unchanged. The tone itself was not
  listened to (headless); not on his phone.

## 2026-12-11 [claude] Build 2026-12-11.48: design tidy from a review of the main screens (ui-ux-pro-max checklist)
- The owner: "use design plug ins to improve the design too". Screens shot at iPhone size and checked against the
  ui-ux-pro-max pre-delivery list. Fixed (style.css SONG_TIDY / SETTINGS_TIDY, index.html Settings rows):
  - Song screen: the line chips wrap (Line 5 was hidden past the edge with no sign of more); "Play the whole intro
    yourself" no longer cut to "all 5 in on…".
  - Practice: the "For your song" card is a button but showed no sign of it: a gold › like the other row cards.
  - Settings: Tuning pitch and Learn got the icon + title + line of the other rows; the pitch picker has its own full
    line (it showed "A = 440 Hz · stanc"), 44 px, 16 px text.
  - Sub-lines use text-wrap: pretty (no lone last word where the browser supports it).
- tools/lab/settings_test.cjs: compares the low-strings value without the note-name isolates (it failed since
  NAMES_EXPLICIT on the untouched .47 too; the app was right).
- **Tested:** a11y scan (only the Settings switches inside their label rows), settings_test ALL PASS, home 7/7,
  learn_mode PASS, path PASS. Not on his phone.

## 2026-12-11 [claude] Build 2026-12-11.47: the upload result asks for a name (empty box, suggestion as hint)
- The owner: after reading, ask him to name it; a suggested name is kept if he types nothing, and typing starts from an
  empty box (no deleting the generated name). Designed with the ui-ux-pro-max guidance (visible label, not placeholder
  only; hint contrast 4.5:1+; visible focus ring; 16 px+ so iPhone does not zoom; Done key; 44 px targets).
  - js/my-songs.js render (done): "✓ Your song is ready", then "Name your song" with an empty box whose grey hint is the
    suggestion, "Leave it empty to keep …" under it; saved as he types (0.6 s), on Done, and before Open / Make another.
    The facts are three tiles (likely maqam · notes to practice · Clear/Mostly clear/Hard to hear). saveName() shared.
  - The song screen's "Rename this song" asks with an empty box too ("New name for …").
  - style.css UP_RESULT block. The heading keeps the class up-done so the lab tests find the finished screen.
- **Tested:** scratchpad ui/upname2.cjs (box empty, hint = suggestion, 20 px, 54 px tall, three tiles; a typed name kept
  after reload; a second upload left empty opens with the suggestion; Rename prompt starts empty) PASS; upload_export PASS;
  home 7/7. Picture: Support/State/review/2026-12-11-upload-name.png. Not on his phone.

## 2026-12-11 [claude] Build 2026-12-11.46: fixes from a bug review of .40-.44
- A temporary Opus reviewer read the diff of .40-.44; all its findings were checked in the code and fixed:
  - js/app.js openTunerOn: "Tune string N" from a lesson now switches the tuner back to Open strings (it stayed on Any
    note, showing no lock).
  - js/app.js FINGER_CHECK: with Loop on, the auto-restart replaced the new button at once; a take that offers "Check X
    in the tuner" now waits for his choice (Slowly and In time), as "Tune string N" does.
  - js/my-songs.js: a name he gives is kept (`named`); shortNames renamed any name over 24 letters to "Upload N" at the
    next start. The too-big message says "video" only for a video.
  - js/tuner.js: "Not a note of this song" clears in silence (farSince was kept on quiet frames); switching modes
    forgets the last pair of plucks.
- **Tested:** scratchpad ui/review_fixes.cjs (Loop on: the button still there 3 s later; Any note left on, then Tune
  string 3 -> Open strings locked on 3; a 26-letter name kept after reload) PASS; far note back to waiting 1.5 s after the
  sound stops; anynote 33/33, page tests anynote, fingercheck, finger_along x3, accidental, upname, practice_loop PASS.

## 2026-12-11 [claude] Build 2026-12-11.45: speed buttons big enough to tap (SPEED_TAP)
- An accessibility scan of 12 screens at iPhone size (scratchpad ui/a11y_scan.cjs: visible controls under 44x44 points,
  controls without a name): all clean except the In time speed row (seven buttons, 35 points wide) and the Settings
  switches (52x32, but each sits in a full-width label row, so the row is the target: left as is).
- style.css: the speed row is a grid, the "Speed" label on its own line, four speeds a row: every button 77x44.
- **Tested:** the scan again (only the Settings switches listed), speeds hidden in Slowly, practice_loop_test PASS.
  Not on his phone.

## 2026-12-11 [claude] Build 2026-12-11.44: "Check X in the tuner" after In time too
- js/app.js (lesson section, In time result): FINGER_CHECK from the take's review (notes not wrong, 25 cents or more
  over 2+ picks): a third button "Check <note> in the tuner ›" beside the two the result shows; the loop is unchanged.
- **Tested:** page test (scratchpad ui/finger_along.cjs, Ajam In time 100%): fingers +30 -> "Check دو in the tuner ›";
  all exact -> none; open strings -30 -> "Tune string 3" and none. Not on his phone.

## 2026-12-11 [claude] Build 2026-12-11.43: a plain note played for a half-flat one is named (ACCIDENTAL)
- Abu Rami's first check (the spacing) has a third case: the other maqam's note. js/app.js (lesson section, waitBad):
  in Slowly, Mi♭ or natural Mi where the maqam wants half-flat مي now says "مي♭ · half-flat: ½ line to body" (or "to
  pegs"; "a bit" when the neck lines are off) instead of "A little higher". A finger a little off keeps "A little higher".
- js/analyze.js `within`: a half-flat counts right from -27 cents (was -30). At -30 Mi♭ itself (51.0 against 51.3) sat on
  the edge, and a Mi♭ a cent sharp counted as half-flat, against the comment and decisions.md ("Mi♭ stays wrong"). His
  479 picks in the takes of 2026-12-02 and 12-11: none of his half-flats lies in the removed -30..-27 band (14 picks
  there, all plain notes asked as plain notes).
- **Tested:** page test (scratchpad ui/accidental.cjs): Bayati مي½♭ asked: Mi♭ -> "مي♭ · half-flat: ½ line to body",
  Mi♮ -> "... to pegs", 25 cents below Mi♭ -> "A little higher"; Ajam near miss unchanged; PASS. close_test 5/5,
  practice_loop_test PASS. Not on his phone.

## 2026-12-11 [claude] Build 2026-12-11.42: a finger that sits off gets "Check X in the tuner" (FINGER_CHECK)
- js/app.js (lesson section: fingerDrift, openTunerAny; tuner section: the scale's name in Any note's hint).
  - After a Slowly take with the strings in tune, the fingered note played right but furthest off on average (25 cents or
    more over 2+ picks) adds a button "Check <note> in the tuner ›" that opens the tuner on Any note. An extra button: the
    loop and "Next" are unchanged; a string out of tune still comes first ("Tune string N").
  - Any note on a scale says "play a note of Ajam عجم", not the exercise collection's name.
- ANY_NOTE on his real plucks (media/plucks, 66): 63 named as their bank pitch, the 3 others his half-flat مي read 26-38
  cents above مي♭ (the test's grid had no half-flats: right); median 3.1 cents, p90 7.1.
- **Tested:** page test (scratchpad ui/fingercheck.cjs): fingers +30 -> "Check دو in the tuner ›" opens Any note; all exact
  -> no button; open strings -30 -> "Tune string 3" and no finger button; PASS. Any note page test PASS; close_test 5/5;
  practice_loop_test PASS. Not on his phone.

## 2026-12-11 [claude] Build 2026-12-11.41: the tuner reads any note of the song (ANY_NOTE)
- TODO "the tuner only reads open strings"; the owner wants the tuner to beat a piano tuner app. js/tuner.js (NoteTracker,
  drawNote, buildGauge zone), index.html (#tuSeg), tuner.css, js/app.js (tuner section: songNotes).
  - An "Open strings | Any note" switch on the tuner. Any note names the nearest MAIN note of the song he is on (quarter
    tones included), with its cents, "string 2 · finger 1", and "slide toward the body / the pegs" (tighten / loosen
    for an open string). In tune: the settled reading within 8 cents (a finger's reach; open strings keep 3). A pitch
    more than 60 cents from every note of the song says "Not a note of this song" with its own name.
- **Tested:** synthetic plucks, every note of حب إيه player-4 at 0, -20, +15, +6 cents plus a pitch between notes: 33 of
  33 right (name, within 1.5 cents, in-tune verdict); page test with a fake mic (La -20 "Too low · slide toward the
  body", Si♭ in tune, "Not a note of this song", back to Open strings) PASS; tuner_fix_test (open strings) PASS.
  Real plucks and his iPhone: not tested.

## 2026-12-11 [claude] Build 2026-12-11.40: name an upload; a too-big video says so
- The owner (after 08:00): "keep going". Two items left from the upload design review (js/my-songs.js, index.html,
  js/app.js Song screen section, style.css):
  - UP_NAME: "Rename" under the name on the upload result, and "Rename this song" on an upload's song screen (the
    phone's own name box; empty or Cancel keeps it; at most 40 letters; saved with the song).
  - UP_BIG: a file over 300 MB whose audio track can't be taken out alone is no longer read whole into memory (that can
    close the page on a phone); it says the size and to trim the video or save its sound only.
- Not built: Keep / Remove on the moments to check. It asks him to judge single notes by ear, which he said on 2026-12-04
  he can no longer do at this accuracy (decisions.md).
- **Tested:** page test (scratchpad ui/upname.cjs): rename on the result and on the song screen, kept after reload, a
  301 MB fake movie refused with the plain line, no page errors, PASS; upload_export PASS; home 3/3 PASS. Not on his phone.
- Next: the low صول pluck from Freesound once the owner signs in there (it needs a login); then live hearing work.

## 2026-12-11 [claude] 08:00 long test (the only one worth it): the upload exam on the final analyzer
- Full exam DEV half on build .39's analyzer (b14298f7d2, all three switches on): made RIGHT 96.5% (= baseline), added
  3 (baseline 5), STRICT 96.4% (96.3); real 91.6% =; takes 65.5% =. The same as the offline estimate from stored
  results: fixes 2-3 confirmed end to end. No other long test was needed: the rest was settled by short tests.
- Next: his iPhone (tuner pairs, Tune string N, hands-free Loop, In time beat pulse); Keep / Remove on an upload's
  moments to check; Abu Rami's rhythm patterns once their timing is heard.

## 2026-12-11 [claude] Build 2026-12-11.39: the upload result says how sure, in one line
- From the upload review: UP_SURE (js/my-songs.js result, style.css): "Clear / Mostly clear / Hard to hear: N sure
  notes · M unsure, left out" (share of sure notes: 85% / 65%). The detail lines stay below.
- **Tested:** upload of an Ajam scale -> "Clear: 17 sure notes" PASS; upload_export PASS.
- Next (left from the upload review): Keep / Remove on the moments to check; a name field; a size guard.

## 2026-12-11 [claude] Build 2026-12-11.38: fixes from a fourth code review (.34-.37)
- Review (Opus, read only), each checked and fixed in js/app.js:
  1. drillReturn could survive and later turn Practice's own hard-notes drill into "Back to ‹old song›": cleared when
     the drill opens from Practice.
  2. A finished or failed upload turned the screen-awake off on whatever screen he was on (awake.js is one flag):
     the upload module now gets an awake whose off() keeps it on in a lesson, the tuner and the trainers.
  3. The In time tune stop now resets missRun. 4. route's upload.busy() read is guarded during boot.
- My own slip again: a `//` comment added mid-line hid createUpload's NOTES and build arguments (caught by
  upload_export_test "FAIL build"); fixed with a block comment, rechecked the edited lines.
- **Tested:** upload ends while in the tuner -> still awake there, Songs lets it sleep, PASS; upload_export PASS;
  home 7/7; practice_loop, offline_update PASS. Not on his phone.

## 2026-12-11 [claude] Build 2026-12-11.37: Read again checks first; a long recording says only 5 minutes were read
- From the upload review: Read again (js/app.js song page) opened the upload screen before knowing the recording was on
  the phone and silently cancelled another reading in progress: now it says so and stays. A recording over 5 minutes
  says on its result "Only the first 5 minutes of the recording were read." (js/my-songs.js).
- My own slip, caught by upload_export_test: a `//` comment added mid-line hid the log's file length; fixed (a block
  comment). The other one-line edits of tonight were checked for the same slip: none.
- **Tested:** upload_export PASS; read_again shows only its known failure (as on .13); the time-left page test and
  home 7/7 PASS. The 5-minute note itself is untested (it needs a reading of a file over 5 minutes).

## 2026-12-11 [claude] Build 2026-12-11.36: upload: time left, the screen stays on, no stale bar after Cancel
- A fourth design review (Fable, the upload experience). Built (js/my-songs.js, js/app.js route):
  - UP_ETA: while a recording is read, "About N min left · Keep the app open; you can use other screens meanwhile"
    (from the time so far and the share done; updated with the bar). It said only "Keep this screen open."
  - The screen stays awake while an upload is being read, on any screen (it dropped when he left the upload screen).
  - Bug: after Cancel, the old reading's ear / tremolo steps kept moving the NEW upload's bar (no job check): guarded.
- Not built yet from that review: a plain "how sure" line and "Start line 1" on the result; Keep / Remove on the
  moments to check; a name field; telling when only the first 5 minutes are read; Read again checks the recording
  first; a size guard for long videos.
- **Tested:** page test with one of his ~70 s takes: "About 1 min left" shown, Songs screen keeps the screen awake while
  it reads, PASS; upload_export PASS; home 7/7. upload_progress_test ("steps named in plain words") and read_again_test
  ("notes replaced 20 -> 17") fail with this input on this build AND on the untouched .13: pre-existing, not from this.
  Not on his phone.

## 2026-12-11 [claude] Build 2026-12-11.35: a string out of tune after In time: the loop stops at "Tune string N"
- Left from the third code review: In time named the out-of-tune string but had no button and Loop rolled on. Now (not
  in a guided lesson) the loop stops and the actions are "Tune string N ›" / "↻ Again", as in Slowly (js/app.js In
  time section, finishAlong).
- **Tested:** page-driven whole-scale take with Loop on: 25 cents flat -> "Tune string 3 › / Again"; in tune -> "Now
  your song · حب إيه ›"; practice_loop, hands-free, back-to-song, lane tests PASS.

## 2026-12-11 [claude] Build 2026-12-11.34: fixes from a third code review (.27-.33)
- A read-only review (Opus) of .27-.33: no crash, no start-order read. Fixed (js/app.js):
  1. HANDS_FREE: a step tab ends it (the flag could survive a tab change) [setStep].
  2. Correction to my .30 entry: the loop stops after the WHOLE part (LOOP_GUIDE moves from the last line to the
     whole, as designed), not after the last line. New: a one-line song or exercise has no "whole" that repeats it.
  3. LINE_HARD: a drill opened from a song line ends with "Back to ‹song› · Line N ›" (it led to the goal song's next
     line instead).
  4. RISHA_RUNG: the next step never above 160 BPM (the trainer's top).
  Left: a hard note inside a tremolo group is listed but not underlined (cosmetic); In time names the out-of-tune
  string but has no Tune button (Slowly has it).
- **Tested:** drill round trip (song page -> drill clean in time -> Back to حب إيه · Line 1 -> #/lesson/1/slow) PASS; a
  tab change during hands-free -> no autoplay PASS; hands-free, back-to-song, risha tile, line-hard, note_fix,
  today_test, today_progress, close, practice_loop, home 7/7, learn_mode, offline_update PASS. Not on his phone.

## 2026-12-11 [claude] Build 2026-12-11.33: the song page marks the next line's hard notes and drills them first
- From the third design review (Rocksmith's "loop the hard bit"): LINE_HARD (js/app.js song page; js/coach.js
  hard.build/open take a set of keys): in "Next to learn", the line's notes he often misses (coach.hard score >= 1,
  from his takes) are underlined, and "Practice ‹notes› first ›" opens the hard-notes drill for just them. With no
  misses on file nothing changes.
- **Tested:** page test (سي♭ of حب إيه line 1 seeded as missed: underlined, the link opens a drill with سي♭ between
  its neighbours; no stats: no mark, no link) PASS, screenshot looked at; home 7/7, learn_mode, path, song-page line
  select, note_fix PASS. Not on his phone.

## 2026-12-11 [claude] Build 2026-12-11.32: the Right hand tile shows his rung on the risha ladder
- From the third design review: RISHA_RUNG (js/app.js Practice section, renderRishaTile): the Right hand tile shows his
  latest pattern's best clean speed and the next step (+5 BPM, the trainer's own ladder): "2 per beat: clean at 80 ·
  next 85 BPM". No clean run yet: the old text.
- **Tested:** page test (no runs -> "Risha strokes and rhythms"; seeded runs -> "2 per beat: clean at 80 · next 85 BPM",
  the failed 85 run not counted) PASS; learn_mode, home 7/7 PASS.

## 2026-12-11 [claude] Build 2026-12-11.31: Practice opens with a card for his song
- From the third design review: Practice opened on a generic grid unless a learning path (by ear / by notes) was
  chosen. FOR_YOUR_SONG (js/app.js renderPathPractice): with no path chosen, Practice still opens with one card, "For
  your song · X · Maqam notes · <its maqam>", which opens that maqam's scale (the maqam of the day: the song's own
  until learned, then Abu Rami's rotation). Today unchanged.
- **Tested:** page test (no path chosen, last song حب إيه): card visible "For your song · حب إيه · Maqam notes · Bayati";
  tap -> Bayati scale #/lesson/1/slow; screenshot looked at; learn_mode, home 7/7, path, today_progress PASS.

## 2026-12-11 [claude] Build 2026-12-11.30: a finished exercise leads to his song; a finished last line stops looping
- From the third design review (songs and practice): practice led him away from his song. BACK_TO_SONG (js/app.js In
  time section, finishAlong): an exercise finished clean (In time at full speed, no line left) offers "Now your song ·
  X ›" (his goal song, the next line to learn, as the Songs list's Continue).
- Found while testing it: with Loop on (the default), a clean full-speed take of the LAST line (or the whole part)
  started again forever, so "Done" was never seen. Now it stops there (Done / Now your song); other loop moves as before.
- **Tested:** page test with Loop on: a clean whole-scale take at 100% -> "Now your song · حب من تحب ›" + Again; the
  tap opens حب من تحب line 1 Slowly. today_test, today_progress, note_fix, practice_loop, home 7/7, hands-free, lane
  tests PASS. Not on his phone.

## 2026-12-11 [claude] Build 2026-12-11.29: an exercise's line opens its lesson (it only highlighted)
- A third design review (Fable, songs and practice) found a dead tap: on an exercise page (warm-ups, drills, the 8
  maqamat) the song page's "Practice line N" card is hidden, so tapping Line 2 only highlighted it. EXERCISE_ROW
  (js/app.js song page, renderSong line rows): on an exercise a line opens its lesson at once; songs keep the
  select-then-button card.
- REACH_STOP also checked on the tremolo exam's SEALED half: 19 of 34 = 19 of 34, clean 10/10 = 10/10 (no change).
- **Tested:** page test: warm-ups, drills, maqamat line 2 -> #/lesson/2; a song page still selects line 2 and its
  button reads "Practice line 2"; home 7/7, path, learn_mode PASS. Not on his phone.

## 2026-12-11 [claude] Check (no code change): the three songs, whole-song Slowly, from the lesson's own notes
- In time with his real bank plucks on the Ajam line's beats (fake mic, 100%): notes 100%, on time 100%, measured
  delay 7 ms. The same 0.25 s late every note: also 100% (the app takes up to 150 ms as the phone's delay, 0.11 s left
  is inside the window): a steady lateness cannot be told from mic delay, by design.
- The notes each lesson asks for (main notes, read from the app) were synthesised as sharp plucks and played into a
  whole-song Slowly take (fake mic, build .28): at 2 s between picks حب إيه Main 30/30, حب من تحب Player 1 63/63, أحب
  الليل Solo 72/72, 0 errors each, then In time. At 1.2 s the synthetic notes (2.4 s ring, loud) made the next pick
  read as a slide ("legato") and takes stalled; with his real bank plucks (Ajam scale) 16/16 at 1.2 s AND at 0.8 s
  between picks, 0 errors. So the song data plays through Slowly, and real plucks a second apart are heard; the
  synthetic model, not the app, failed. Renders of the app's own sound are not usable as input (their attacks are
  smoothed; see .28).

## 2026-12-11 [claude] Build 2026-12-11.28: fixes from a second code review (.21-.26)
- A read-only review (Opus) of .21-.26; each finding checked in the code (js/app.js, js/tuner.js):
  1. HANDS_FREE's flag leaked after Stop (his own later Listen started Slowly) and was keyed by the line number only
     -> keyed by song/version/part/line, cleared on Stop and on a playback that could not start.
  2. A right note just off time was red (since .21) -> amber without a pitch arrow ('close' only).
  3. trustShown was never reset -> reset with each Slowly take.
  4. COUNT_SUB gave triplets for beats over 2 s -> half beats always.
  5. TUNE_PAIRS cannot tell the two strings apart -> the hint says "✓ Both plucks in tune", not "both strings".
  Not changed: "the mic stays open after the Tune offer" (stop() closes it when no countdown follows: checked).
- Also checked tonight: the app's own renders (computer oud and his plucks) are not heard as picks in the fake-mic
  harness, on this build and on .13 alike (their attacks are smoothed); his real recorded takes and synthetic plucks
  are heard. Song lessons cannot be self-tested with renders; his takes are the input for that.
- **Tested:** hands-free (plays and starts Slowly; Stop cancels; after Stop his own Listen does not start Slowly),
  lane tests (late right note amber with no arrow; ghost, far, near, stop), count-in 40% every 0.99 s, tuner pair
  sequences, note_fix, today_test, close, practice_loop, home 7/7, stuck PASS. Not on his phone.

## 2026-12-11 [claude] Build 2026-12-11.27: "Tune first" after an In time take too
- The second design review: the tune notice existed only after Slowly. In time's review already holds each note's
  cents; openStringDrift reads its open strings (js/app.js In time section, finishAlong), so the Spacing check (and
  the one-line tip that rides along in Loop) says "Tune first: string N is X¢ low" there too. No new button (In time
  keeps its own flow).
- **Tested:** page-driven In time take of the whole Ajam scale: 25 cents flat -> "Tune first: string 3 is 25¢ low";
  in tune -> "Fingers in the right places"; practice_loop, the lane test, hands-free PASS. Not on his phone.

## 2026-12-11 [claude] Build 2026-12-11.26: the tuner tunes a course string by string (TUNE_PAIRS)
- The owner: "the tuning should be better than piano tuner"; a second design review: two strings of a course 8 cents
  apart average to green. TUNE_PAIRS (js/tuner.js, createTuner draw): strings 1-5 are pairs (6 is one string); the
  last two plucks of a course keep their settled readings; the ✓ needs both within 3 (+1) cents and within 3 of each
  other. Hints: "✓ In tune · now pluck the other string of the pair", "✓ In tune · the pair is N¢ apart: match the
  other string", "✓ Both strings in tune". The earlier pluck may be the same string before the peg turned, so the
  hint never says which string was off.
- **Tested:** fake mic, string 3, two plucks: +1/-1 -> ✓ "Both strings in tune"; +1/-7 -> no ✓, "Almost · tighten a
  hair"; +2.5/-2 -> no ✓, "the pair is 5¢ apart"; tuner_fix_test 4/4; the verdict test on his real plucks (22 flips
  over 27 plucks, mostly the in-tune moment). A course plucked as one (both strings together) still reads as one: the
  hint asks for one string at a time. Not on his phone.

## 2026-12-11 [claude] Build 2026-12-11.25: hands-free line change with Loop on (HANDS_FREE)
- From the second design review: with Loop on, a clean full-speed line already moved to the next line (LOOP_GUIDE),
  then stopped on its Listen: three taps a line with the risha in his hand. HANDS_FREE (js/app.js lesson section:
  lessonListen, finishAlong): the next line plays once by itself, then "Now slowly · 2, 1" and Slowly starts (the mic
  opens again after the playback, so it never hears the app's own sound). Stop cancels and leaves the usual Listen
  buttons. Only from the loop's own move; a guided lesson keeps its flow; going elsewhere forgets it.
- **Tested:** page test: a clean 100% take of line 1 -> #/lesson/2/listen plays -> "Now slowly 2, 1" -> #/lesson/2/slow
  active, no taps, PASS; Stop during "Now slowly" stays on Listen, PASS. note_fix, today_progress, today_test, close,
  practice_loop, home 7/7, path, learn_mode PASS. On iPhone a real recording's video may need a tap to play: then it
  stops on Listen as before (not tested on his phone).

## 2026-12-11 [claude] Build 2026-12-11.24: a slow count-in ticks softly between beats (COUNT_SUB)
- His In time takes at 40% started 0.3-1.4 s late: the count-in clicked every 1-2.25 s, too slow to feel. COUNT_SUB
  (js/app.js practice section, startAlong; js/audio.js click() takes a soft flag, sound section): when a beat is
  longer than 1 s, soft ticks fill it (1000 Hz, lower). Same length, same numbers; loops still have no count-in
  (2026-11-29). Measured in the page: حب إيه line 1 at 40% clicks every 0.99 s (beat 1.97 s, soft between), 5.9 s
  in all; at 100% three clicks 0.79 s apart, as before.
- **Tested:** the count-in page test above, practice_loop, the In time lane test PASS. Whether he starts on time
  with it: only his next takes can say.

## 2026-12-11 [claude] Build 2026-12-11.23: In time no longer flashes red for a sound just before his pick (ALONG_FAIR)
- From the second design review: In time's live lane marked the nearest chip red at once for any stray sound; Slowly
  waits (PRE_PICK_WAIT). ALONG_FAIR (js/app.js practice section, alongNote): a red (or amber) mark waits BAD_WAIT 0.3 s
  and is dropped if the right pick comes; a pick of the note he just played right, within 0.5 s, marks nothing.
  Scoring (analyzeTake) is unchanged: this is what he sees while playing.
- **Tested:** page tests driving alongNote: a ghost 80 ms before the right pick is never red (MutationObserver) PASS,
  and FAILS on the original app (it flashed red); far miss red after 0.3 s, near miss amber, late right note not amber,
  line normal after Stop PASS. The "same note again" case passes on both builds at this tempo (it only matters when
  two chips are under 0.5 s apart; not proven). note_fix, today_progress, practice_loop, offline_update PASS; a full
  fake-mic scale take moves on to In time. Not on his phone.

## 2026-12-11 [claude] Build 2026-12-11.22: Slowly fixes from a second design review; Bayati on صول on the path
- A second read-only design review (Fable) of the live lesson after .21; its bugs, each checked in the code and fixed
  (js/app.js practice and result sections):
  - the tune offer's "median" of two picks was the higher one (-2 and +16 cents read as 16 high): a true median now;
    wobbly picks (spread > 0.4, already ignored for cents in the lesson) no longer feed it.
  - a third miss after the 7 s stuck offer took "I played it" away (Skip only, costing the stars): it stays.
  - STUCK_HEAR played the note (and ignored the mic 1.6 s) even when he had just picked: now it waits 1.5 s more
    while he is picking.
- js/path.js: an optional step "بياتي on صول, Slowly" in the Bayati stage (opens the new scale).
- Not done from that review yet (queued): one beat grid for In time loops, In time's judge with Slowly's ghost / ring
  protection, hands-free line change with Loop on, the course tuned one string at a time, the tune offer after In time.
- **Tested:** fake mic: silence then three wrong picks -> I played it / Hear it / Skip; a pick at 6.6 s -> the note
  plays at 8.5 s, not over him; the 25-cent-flat scale still offers Tune string 3; the path step opens the scale;
  close_test (both), today_test, note_fix, practice_loop, path_test (3 of 3; one earlier run flaked on load) PASS.
  Not on his phone.

## 2026-12-11 [claude] Build 2026-12-11.21: six fixes from a code review of tonight's builds; Bayati on صول
- A read-only review (an Opus helper) of builds .14-.20 found, each checked in the code and fixed (js/app.js practice /
  result / In time sections, style.css):
  1. MIC_CARRY: Replay during the "Now in time" countdown left the mic open -> closed (releaseCarriedMic).
  2. BEAT_PULSE: a right-pitch note just outside the time window got an amber pitch arrow -> amber only when the pitch
     is not right.
  3. TUNE_FROM_LESSON stopped Today's guided lesson (no Next step) -> not inside a guided lesson (the Spacing line
     still says tune first); outside it "Next: in time ›" stays offered beside Tune string N.
  4. PLAY_READABLE: #lesson .msg is nowrap with an ellipsis, so long advice was cut at both ends -> wraps while
     practising, safe centring.
  5. "Tune string N" left the tuner locked on that string for later visits -> unlocked when he leaves the tuner; the
     lock waits for the tuner module.
  6. The beat line could stay wide after Stop -> cleared on stop.
- BAYATI_SOL (js/songs/maqamat.js): Bayati on صول (Abu Rami: the most used Gulf maqam; G A½♭ B♭ C D E♭ F G), a new
  version beside Bayati on ري, not in the weekly order. Fake-mic scale 16/16, 0 errors.
- **Tested:** a check per fix (Replay closes the mic; a late right note is not amber; the beat line after Stop; a long
  message inside its box at 375 px with the note not moving; the tuner back on Auto after leaving) PASS; note_fix,
  today_progress, close_test, today_test A+B, practice_loop, home_test 7/7, offline_update, countdown/Stop, Songs
  Continue, stuck note PASS. Not on his phone.

## 2026-12-11 [claude] Build 2026-12-11.20: a string out of tune is named in the Spacing check, not his fingers
- Seen on the overnight picture sheet: after a take with string 3 25 cents low, Abu Rami's Spacing check still said
  "fingers a little toward the body". With a tune drift (TUNE_FROM_LESSON) Spacing now says "Tune first: string N is X¢
  low, so every note on it reads off" (Abu Rami's order: rule out the tuning first); the separate line under the checks
  that said the same is gone (js/app.js result section: threeChecks, showResult).
- **Tested:** fake-mic Ajam scale 25 cents flat: the check says Tune first, one line, the button opens the tuner on
  string 3; in tune: moves on to In time; close_test PASS. Not on his phone.

## 2026-12-11 [claude] Build 2026-12-11.19: the week row is off Home; his takes of the night: the app heard him right
- The owner (this night): streaks and weekly goals are "very side stuff"; "removing unnecessary stuff". WEEK_STREAK
  (Home's week row, added in .10) is switched off (js/app.js Home section; the code stays); Home opens on the lesson.
- Accessibility pass (a scan of 8 screens at 390x844): no tap target under 44 px, every button named. Small text: the
  line-sheet chips' S·F labels are 10.5 px (the owner's picked design B; the big note shows string and finger large),
  left as they are.
- His 47 takes of 2026-12-11 against pyin (an independent reader): the app heard him right. The wrong / missed verdicts
  are real notes: line 4 opened on لا where صول is asked; a low سي (47.3) for صول; مي♮ for مي♭ three times (Abu Rami's
  finger-spacing fault). His صول string read about 20 cents flat (the .14 "Tune string" offer catches that).
- Correction to my .18 entry: today_test part B passes; its failure came from my test input (a C♯ next to دو counts as
  right by the scale rule). With a clearly wrong note B PASSES on .18.
- **Tested:** home_test 7/7 and today_progress PASS; Home screenshot looked at. Not on his phone.

## 2026-12-11 [claude] Build 2026-12-11.18: stuck on a note, he hears it once by itself (STUCK_HEAR)
- From a design review and Abu Rami's ear-first method (hear it, then find it): after 7 s with nothing right heard
  (NEVER_STUCK), the note now plays once by itself (the mic ignores the app's own sound for 1.6 s) with "Listen: X ·
  now find it"; I played it / Hear it stay. Once per note per take (js/app.js practice section, stepWait).
- **Tested:** a page test (silent mic, 8 s: one note sounded after 6.5 s, the message, I played it shown) PASS;
  today_test part A (the stuck path) PASS on this build and on .13. Part B (Today's guided lesson with wrong notes
  offers Next step) FAILS on this build AND on the untouched .13: pre-existing, next to look at. Not on his phone.
- Next: today_test part B (guided lesson with wrong notes never offers Next step within 90 s).

## 2026-12-11 [claude] Build 2026-12-11.17: Songs: Continue straight into the lesson (CONTINUE_PILL)
- From a design review: a song in progress took two taps and a scroll to get back to playing. CONTINUE_PILL
  (js/app.js renderSongs, style.css): the song played last is first in "Learn a song", and a song in progress has
  "▶ Continue · Line N ›" under its card (44 px, the dark second style) that opens that line's next step.
- **Tested:** a page test (line 1 of حب من تحب learned, played last): one Continue, "Line 2", حب من تحب first, the tap
  opens #/lesson/2/slow with Start visible at 390x844, no page errors, PASS, screenshot looked at; home_test,
  practice_loop, note_fix, today_progress PASS. Not on his phone.
- Next: a stuck note plays Hear it by itself after 7 s; Abu Rami's ladder items.

## 2026-12-11 [claude] Build 2026-12-11.16: In time shows the beat and a near miss in amber (BEAT_PULSE)
- From a design review (Fable, read only) of the live lesson: a beginner cannot hold the tempo in silence; the lane had
  only right / wrong. BEAT_PULSE (js/app.js practice section, startAlong / alongNote; lane.mark takes two classes;
  style.css): the gold hit line flashes on every beat (visual only: a click through the line made picks heard late,
  2026-12-11.12), and a near miss (1.0-1.6 half steps; under 1.0 the scale rule already counts it right) is an amber
  chip with ↑/↓ instead of red. Scoring unchanged.
- Tried and dropped: a 2-click count-in on loop restarts. practice_loop_test holds the 2026-11-29 choice (loops keep
  only the first count-in, the owner: "it keeps changing too fast"); the pulsing line shows the beat between loops.
- **Tested:** a page test driving the In-time judge (near miss -> amber ↑ chip, right -> green, far -> red in a fresh
  take; the line on about 16% of frames) PASS, screenshot looked at; practice_loop, note_fix, today_progress,
  close_test, offline_update PASS. Not on his phone.
- Next: Songs: Continue straight to the lesson (Fable's item 5); a stuck note plays Hear it by itself.

## 2026-12-11 [claude] Build 2026-12-11.15: the mic stays open from Slowly into In time (MIC_CARRY)
- tools/lab/practice_loop_test.cjs had timed out on every build since LOOP_GUIDE (.3): it waited 1 s for Slowly to
  restart after a clean take, but a clean take now moves on to In time after a 2 s countdown. Updated the wait (In time
  or Slowly, countdown gone, 4 s). It then failed on a real bug: the countdown closed the mic at once and In time
  opened a new one (a second getUserMedia: on iPad a gap and a new audio route).
- MIC_CARRY (js/app.js practice section: stop(), the countdown, LOOP_GUIDE): the mic stays open through the countdown
  and the step change; Stop on the countdown closes it.
- **Tested:** practice_loop_test PASS (same track, one mic request, reconnects); a new check (countdown keeps the mic,
  its Stop closes it, mic hidden) PASS; note_fix, today_progress, close_test PASS; a fake-mic Ajam scale take moves on
  to In time. Not on his iPad (the reason for the fix: please watch for a mic gap between Slowly and In time).
- Next: Fable's review items 2 (In time beat pulse, close colour) and 5 (Songs Continue pill).

## 2026-12-11 [claude] Build 2026-12-11.14: the review's fixes 2-3 + tremolo reach, a tuner judged on the settled note, clearer lesson advice
- The owner: "run only these two exam on fixes 2-3" (an outside review of a 20 s Bayati upload) and, overnight, "the
  tuning should be better than piano tuner", "the live playing, hearing should be perfect". Marks written first (the
  lead's marks file, 02:55 / 03:35 / 03:55).
- **Upload, js/upload-analyze.js lastPass (run last on the finished notes):** TWIN_DROP form 2b (a 0 ms low listen-only
  twin under its octave is dropped on a bass-poor recording unless both its readers, sieve and pyin, name it) and
  RING_BLEED (an open string written again between two quick fretted notes, sounded in the second before, no own pyin,
  rise under 5 dB). Exam vs the same analyzer with both off: made dev right 2355 = 2355, added 5 -> 3, one octave-off
  true note became missed; made sealed right 1864 = 1864, added 5 -> 1; real and takes equal; no picked bass dropped
  (made bass lists, both halves). The review's clip against its truth chart (90 notes, ear + a spectral pass): right
  89/90 = 89/90, added 27 -> 21 (solL 3.67, faL 11.65 twins and ري 16.78, 17.01 gone). Form 1 (no reader test) dropped
  16 real bass picks of 19 on dev: out, ledger note.
- **REACH_STOP (tremolo spans):** a passage's reach stops where the reached strokes carry 2+ other written notes (a run).
  The clip's fake ري tremolo 15.81-18.16 s (26 strokes, 22 reached into a descending run) -> 15.81-16.75 (11). Tremolo
  exam dev 21/34 = 21/34, clean 10/10 = 10/10; notes identical on 3 made files.
- **Tried, parked (ledger):** the review's fix 1 (repeats gated by rise >= 3 dB): on its own clip 37 of 89 right notes
  rise under 2.5 dB; a narrow echo form caught 1 of 21 extras. Switch ECHO_DROP=false.
- **TUNE_SETTLED (js/tuner.js, tuner.css):** measured first: the tuner reads exact synthetic plucks to 0.05 cents on
  every string; his real plucks move 2-5 cents after the pick (the string itself). So the verdict is taken on the
  settled reading (median from 0.25 s after the pick, 12+ frames, 0.45 s): green within 3 cents (in at 3, out past 4),
  amber "Almost · tighten a hair" to 10, a string's ✓ lost again past 5; the needle zooms (4 degrees a cent inside 10).
  Synthetic: +0/+2/+2.5 in tune, +4/-8 not; his 27 open plucks: the worst flicker 11 -> 3 flips. In the app (fake mic,
  his ري and لا plucks): "✓ In tune +2¢", "−4¢ · Almost · tighten a hair" (screenshots). tuner_fix_test 4/4 PASS.
- **Lesson (js/app.js lesson section, style.css):** SHORT_FIX (advice in 6 words or fewer: "A little higher ↑ ·
  finger to body", "✗ ري is on string 3"); PLAY_READABLE (advice 22 px with its two lines reserved: the big note moved
  14 px when advice appeared, now 0; listening dot gold, red means wrong); TUNE_FROM_LESSON (after a Slowly take, open
  strings he played right are read again; one 15+ cents off on average -> no auto-loop, main button "Tune string N ›"
  opens the tuner locked on it). Fake mic, Ajam scale 25 cents flat: "Tune string 3 ›" -> #/tuner "🔒 String 3"; in tune:
  moves on to In time as before.
- **Tested:** close_test (both modes), note_fix, today_progress, offline_update PASS; tuner_fix 4/4. practice_loop_test
  times out at line 67 on this build AND on the untouched .13 (pre-existing, not from this change). Not on his phone.
- Design: the app before tonight is kept as git tag design-original-2026-12-11.
- Next: fix practice_loop_test's pre-existing timeout; then Fable's review items 2 (In time: beat pulse, close colour)
  and 5 (Songs: Continue pill).

## 2026-12-11 [claude] Build 2026-12-11.13: half-flat signs everywhere, FAST box relative to the song
- From an outside review of an upload (Bayati on ري, 20 s): items 4 and 5 done here, items 1-3 (analyzer) not yet.
- NAMES_EXPLICIT (`js/notes.js`): mi -> مي½♭, laHF -> لا½♭, miH (high Mi♭) -> مي♭, heard-name table مي½♭. Live
  vs new: حب من تحب showed مي for both مي♭ and مي½♭; أحب الليل showed لا for لا½♭.
- FAST_RELATIVE (`js/app.js` lesson section, renderStrip): boxed notes live -> new: حب إيه 20/30 -> 2, حب من تحب
  51/63 -> 12, أحب الليل 63/72 -> 15, maqam scale 0 -> 0.
- Analyzer items: (1) gating repeats by rise matches C9 and the 2026-11-23 decision (real fast repeats are weak too);
  (2) octave from neighbours matches B19 (right 1 of 6 on real charts), only the unanimous-vote form is new;
  (3) open-string bleed between fast fretted notes is new. Each needs the exam (dev) and the clip, which is not here.
- **Tested:** note_fix, today_progress, close PASS; strip counts above. Not on his phone.

## 2026-12-11 [claude] Build 2026-12-11.12: In time follows his tempo (his 47 takes of the night)
- **His takes** (zip of 2026-12-11 00:56-01:01, kept privately outside the repo, in the Support folder): Upload 23
  lines 1, 2, 4, In time at 40-50%: notes 75-100%, on time 0-33% in nearly every take, line 4 at 40% 0% ten times and
  at 100% 100%. One take rebuilt from its saved dt: asked 40%, he played the 4 notes evenly at about 71-75%.
- **TEMPO_FOLLOW** (`js/analyze.js` analyzeTake; `js/app.js` lesson section, finishAlong): below full speed, faster than
  asked and in time with himself -> judged at his tempo, take counts at the step at or below it, next take there, toast
  "You played at about N%". Unit check (`tf_test.mjs` in the session scratchpad): his take 0% -> 100% at 71%; exactly
  40% unchanged; uneven fast 50%; slower than asked 25%; full speed unchanged.
- **Tried and dropped:** a metronome click through the line: mixed into a scale, a click on a pick made the pick heard
  up to 0.2 s late (as a slide), so timing would be judged wrong. Clicks alone: no notes.
- **Also seen:** on string 3 his fingers 1 and 2 land almost on one spot (مي♭ read 51.8, فا 52.3); the app's tips said
  so. Not a hearing error.
- **Tested:** unit check, note_fix, today_progress, close PASS; In time render line 1 notes 100%. Not on his phone.
- **Next:** the first note after the count-in was late by 0.3-1.4 s at 40% (count-in beats 1-2 s apart): a quicker
  count-in at slow speeds.

## 2026-12-11 [claude] Build 2026-12-11.11: tuning pitch (A = 415/420), and Slowly stops blaming false readings
- **Owner:** focus on live hearing, songs and the tuner, not streaks or milestones.
- **His takes replayed** (2026-12-02 Ajam, 30 s and 70 s) through today's app, every pick checked with pyin: the app
  named every note right; the "mistakes" were real except two kinds, now fixed:
  - PRE_PICK_WAIT (`js/app.js` lesson section, waitNote/waitBad): a false low reading 80 ms before a real pick (43.8
    then سي 58.5) gave a red ✗; a wrong verdict now waits 0.3 s and a pick within 0.2 s replaces it.
  - AGAIN_OK: picking the last right note again (دو دو before ري) is "again · now ري", not a mistake.
  - Result on the 30 s take: errors 4 -> 2 (both real: 57.8 for فا, open string 4 for دو), two runs.
- **REF_PITCH** (`js/audio.js`, `js/tuner.js`, `js/plucks.js`, `js/coach.js`, Settings row, tuner offer): Abu Rami tunes
  to 415-420 Hz. Synthetic 420 plucks: tuner offered "All 3 strings are 81¢ low together · keep it: A = 420 Hz" at
  5.9 s, then read 0¢ on all; an unevenly tuned 440 oud got no offer. Ajam scale at 420 into Slowly: 0/16 at 440,
  16/16 at 420; at 440 into 440 unchanged 16/16.
- **Tested:** the above, note_fix, today_progress, close (both forms; the close test now reads 0.45 s after a pick).
  Not on his phone or a real oud tuned low.
- **Next:** In time: the same pre-pick ghost may count as an extra note; check his In time takes the same way.

## 2026-12-11 [claude] Build 2026-12-11.10: research on learning apps + days in a row on Today
- **Research:** `docs/memory/teaching-and-ui/learning-apps.md` (Duolingo, Melodics, Rocksmith, Fender Play, Simply
  Piano, Yousician, interleaving research): what each does, what Oud Coach already has, six gaps in order.
- **What changed:** WEEK_STREAK (`js/app.js` home section `streakInfo`/`renderWeek`, `index.html`, `style.css`): the
  last 7 days on Today (played ✓, a kept day as a ring, today dashed) and "N days in a row". A day counts when a lesson
  take, warm-up or risha run was saved (tuning alone does not); one missed day in any 7 is forgiven; two in a row end it.
- **Tested:** seeded histories: none, 5 with a kept Monday, today played, two misses in a row, tuning only, all
  counted as designed; screenshot of Today; note_fix, close, today_progress PASS. Not on his phone.
- **Next:** gap 2 (a 5-minute short day) and gap 3 (a moment at the end of today's lesson).

## 2026-12-11 [claude] Build 2026-12-11.9: sing the names (Abu Rami's first lesson)
- **What changed:** SING_NAMES (`js/app.js` lesson render): on warm-ups and the maqam scales, Slowly's hint says "Sing
  each note name out loud as you pluck it." and stays (other hints hide after three visits). Not in By ear mode.
- **Tested:** بياتي scale Slowly shows it; note_fix, close, today_progress PASS.
- **Next:** بياتي on صول (needs the song-data docs read first; `js/songs/maqamat.js`), then the رش ladder.

## 2026-12-11 [claude] Build 2026-12-11.8: ثلاثية and قرار وجواب (Abu Rami's risha ladder)
- **What changed:** two patterns in `js/pace.js` (s3: ↓↑↓ three per beat; qj: bass ↓ then ↓↑↓ on string 3), their
  buttons in the risha picker (`index.html`), and two path steps (`js/path.js`: r3 before Tremolo 4 per beat, qj after
  رومبا). TODO.md has a new "Abu Rami's method" section with what is left; his patterns 1 and 2 wait for a hearing agent
  to measure their timing (not guessed).
- **Tested:** both patterns open in the trainer (Watch screen right, names read left to right); note_fix, close,
  today_progress PASS. Not played through with a mic.
- **Next:** "Sing the names" cue on Open strings and the scales; بياتي on صول.

## 2026-12-11 [claude] Build 2026-12-11.7: marked neck (Abu Rami's beginner lines)
- **What changed:** MARKED_NECK (`js/app.js` big note card section `neckSVG` + settings wiring, `index.html` Settings →
  Practice, `style.css`): quiet dashed lines on the lesson neck one half step apart; the line under the finger is lit
  gold, a half-flat lights the two it sits between. On by default (store `neckLines`); the setting gives his cm ruler.
- **Tested:** screenshots of سي♭ (string 2, line 3) and فا (string 3, line 3); note_fix, close, today_progress PASS.
  A half-flat note was not screenshotted (none in حب إيه line 1 main notes). Not on his phone.
- **Next:** Abu Rami's path order (open strings with صد/صد ورد and sung names, his scale by string, the 4 maqamat on
  ري + بياتي صول, his 3 rhythm patterns) set against the app's current path.

## 2026-12-11 [claude] Build 2026-12-11.6: the tuner's octave check (Abu Rami's العيار)
- **What changed:** OCTAVE_CHECK in `js/tuner.js` (+ tuner.css): a "Check the octaves" button under the tuner (gold
  once every string was heard in tune). For each low open string (3 and up) it asks for the open string, then the same
  note an octave up on a higher string (default tuning: ري 3 / string 1 finger 1, لا 4 / string 2 finger 1, صول 5 /
  string 2 open, فا 6 / string 3 finger 2), hears both and says "Same note" (within 12¢) or what to change.
- **Tested:** synthetic plucks as the fake mic, one pair planted +30¢: 3 agreed at 0¢, the planted one said "30¢ high:
  finger a little toward the pegs (or string 2 is high)", summary 3/4. note_fix, close, today_progress PASS. Not on his
  phone or with a real oud.
- **Next:** the marked-neck option (his 3 / 3.5 / 3.5 / 3 / 3 / 2.5 cm lines on the lesson neck).

## 2026-12-11 [claude] Build 2026-12-11.5: Abu Rami's three checks after a take
- **What changed:** THREE_CHECKS (`js/app.js` practice/result section, `style.css`): the result card's in-tune/off/wrong
  count is now three rows in his order: Spacing المسافات (low notes: fingers toward the body; high: toward the pegs; an
  open string off: tune it), Timing الزمن (In time: late/early past 0.12 s), Phrase الجملة (wrong and skipped notes: sing
  it with Hear it, then play). In time's loop restarts at once, so the first check to fix shows as a 5 s line instead.
  Source: the private Abu Rami research summary, section 6A.
- **Tested:** note_fix, close, today_progress PASS; fake-mic run of حب إيه line 1: the Slowly card showed ✓ spacing and
  "1 wrong" phrase, In time's loop showed "Timing: 6 early ..." then "A little slower: 40% · Timing: 3 late ...".
  Not on his phone.
- **Next:** the octave check after tuning (Re-Re, La-La, Sol-Sol) and the marked-neck option.

## 2026-12-11 [claude] Build 2026-12-11.4: the line sheet (the owner picked B)
- **What changed:** the lesson's note row is now a small card of the whole line under the note and above the neck
  (LINE_SHEET, `js/app.js` lesson section `renderStrip` + `centerChip`, `index.html`, `style.css`). Chips wrap right to
  left in rows; notes under 0.25 s apart sit in one dashed FAST box; the big note is smaller (48-66 px). iPad is now one
  centred column (the old right column held the row); a phone on its side puts the line on the right. Mockups that led
  here: `tools/lab/design/notes-view.html` (`?v=A..E`, `&play=1` plays line 1); the owner chose B over "today's screen
  with smaller letters".
- **Tested:** note_fix_test, close_test, today_progress_test all PASS (Chromium, 390x844); screenshots at 390x844,
  820x1180 and 844x390 looked right. Not tested on his iPhone/iPad; the In time lane is unchanged.
- **Next:** apply the Abu Rami method (private research): the skill ladder as the path, sung note names, 3-check
  feedback (spacing, timing, phrase), the marked-neck option, the octave check after tuning.

## 2026-12-11 [claude] Build 2026-12-11.3: practice loops and guides by itself (LOOP_GUIDE)
- The owner (2026-12-11): the app is not usable to train with; "trying again takes 3 seconds, which I think it's annoying.
  It should be a loop"; "it should speed up if you are in time, and then it should auto guide you". Practice is now the
  priority over transcription.
- Loop is on by default for every song (was only the maqamat). Slowly: a take with mistakes starts again at once; a good
  take (no skips, mistakes on 15% of notes or fewer) counts down 2 s and starts In time by itself. In time: clean -> one
  step faster at once; clean at full speed -> the next line by itself (2 s); two takes in a row not clean -> one step
  slower. Speeds now go in 10% steps (40-100%). With Loop off the countdown is 2 s (was 4). In a guided lesson a take
  that is not right yet starts again by itself after 1.5 s.
- Tested: note_fix, close (2 modes), today_progress tests all pass; a fake-mic run of حب إيه line 1 on repeat: Slowly
  clean at 5.5 s -> "Now in time in 2" -> In time at 7.6 s -> two misses -> "A little slower: 40%" at 29.4 s. The faster
  step and the next-line step were not seen in a run (the looped file is not in time with the count-in). Speed picker with
  7 speeds fits at 390 px. Not tested on his iPhone.
- Mockups of three note displays for the owner to choose (tools/lab/design/notes-view.html ?v=A list going down, B
  whole line small, C falling notes on the strings); not in the app.

## 2026-12-11 [claude] Build 2026-12-11.2: a written note renamed down when both residual windows agree (RESIDUAL_RENAME)
- From the owner's بسك تيجي chart: the low دو at 7.45 s was written ري. The residual reader (new sound after the attack)
  could not name دو: it only compared keys already written in the song. Now, for a main note outside tremolo, it also
  compares whole-number neighbours (2 half steps or less, not another form of a written letter), and renames only when
  the attack window (10-55 ms) and the settled window (20-75 ms) name the same lower fretted key with 0.2+ of the share
  and the written key under 0.1 in both.
- Measured (The Ear on saved readings, 9 clips): one rename, بسك 7.45 ري -> low دو: 54 -> 55 of 59 right. p1 199 of
  207 unchanged; no other clip changes. Forms not kept: share 0.5 (renamed nothing); any interval (37 low notes renamed
  to their octave); upward renames (بسك 10.17 صول -> لا where the chart has فا; three more with no chart). Ideas ledger.

## 2026-12-11 [claude] Build 2026-12-11.1: screen fixes from the owner's roadmap (signs beside note names, string labels, one spelling)
- "سي♭ shows as ♭سي": in right-to-left lines the ♭ / ♯ / ½ landed on the other side of the name. Every note name with a
  sign is now held left to right inside an invisible isolate (notes.js isoName, applied to NOTES and nameOf), so it
  reads سي♭ everywhere. Display only: speech and the analysis use name / midi.
- Tuner footer read "string 5 = فا = 6 · صول" (the Arabic words pulled the 6 across): each name isolated, now
  "string 5 = صول · 6 = فا". Settings "Low strings" and the "Your oud" line now read 6 then 5 left to right, as labelled.
- One spelling: Practice / practicing everywhere on screen (was Practise on buttons, Practice on the tab).
- Checked, not a bug: By ear / By notes in Settings is highlighted. String 5 = صول is the app's default; his oud is فا
  (Settings > Low strings).
- Tested: phone-size screenshots of tuner, settings and song page (private review/2026-12-11-ui), measured positions of
  فا and صول, every main screen opened with no page errors. Not tested on his iPhone.

## 2026-12-10 [claude] Build 2026-12-10.9: the made low فا on for played notes (MADE_PLUCKS)
- Developed, not dropped (the owner: "ideas don't get ditched, they get improved"): made low فا for every note lost on
  the quiet low twins; for played notes only (a quiet 'g' note keeps the computer oud) it is better or equal everywhere:
  bw 58.1 / 58.8 -> 58.8 / 59.0, upload 68.7 / 70.5 and arabic 79.4 / 71.7 unchanged (listening closeness, skip-quiet /
  all); no written note changes. Quick check only (three clips, The Ear reused), as the owner asked.

## 2026-12-10 [claude] Build 2026-12-10.8: the missing plucks listed, made plucks ready (MADE_PLUCKS, off)
- The owner: "record it as missing notes, but try to apply them by taking my real oud noise and ... modify it". The list
  is in docs/memory/songs-and-audio/oud-sound.md ("Missing plucks"). The first made pluck: low فا (41, his string 5) from
  his four la takes slowed 4 half steps, four takes appended to plucks-s1.wav (s4 is at the 3 MB file limit) and marked made in plucks.json. The player
  uses a made take only where no real take lies within 2.5 half steps, and never in The Ear's renders. Off by default:
  listening closeness was mixed (bw better, upload / arabic quiet low twins worse); an A/B for his ear is in the private
  samples folder (demofa-computer-oud vs demofa-made-plucks). No written note changes either way.

## 2026-12-10 [claude] Build 2026-12-10.7: strings ring in slow playing, the hand damps them in fast playing (FAST_DAMP)
- The owner: "make it depend if fast". The ring rule (2026-12-02: a string rings until the same string is hit again) stays
  for slow playing; when the next note (not a tremolo stroke) comes on another string under 0.30 s after a note, that
  note fades to -20 dB over 0.1 s, as a player's hand damps it. Only in what he hears: The Ear's own renders keep the
  sound it was measured on, so no written note changes (checked: identical notes on all nine clips).
- Listening closeness (the bench's rate() on the listening render, skip-quiet / all): بسك 52.7 / 53.6 -> 59.1 / 60.4,
  p1 65.6 / 63.7 -> 67.2 / 64.8, p2 52.6 / 59.0 -> 53.5 / 60.0, Conan 63.6 -> 64.2, upload 68.3 / 70.0 -> 68.7 / 70.5,
  انتحل 66.9 -> 67.1, bw =, arabic 79.1 / 72.3 -> 79.4 / 71.7, nahawand 47.0 / 50.1 -> 46.3 / 49.6 (the one dip). 0.25 s
  is about the same. Damping in The Ear's renders too changed notes (p1 199 -> 197, upload 196 -> 195): not done.
- A per-note render scan (private PROOF/render-scan) measures the sound note by note against the recording.

## 2026-12-10 [claude] Build 2026-12-10.6: the attack read again once the finger lands (RESTRIKE_RESIDUAL: SETTLED, LOW)
- The owner's two physics notes on بسك تيجي حارتنا: (1) a pluck before the finger seals the fret sounds the open string for
  15-20 ms: when the attack residual names an open string or nearly ties with one, it is read again 20-75 ms after the
  onset (17.95 s: open ري at the attack, فا after: added); (2) a low candidate (under 160 Hz) must show new energy at its f0
  or 2f0, else it is a phantom of other notes' harmonics (low صول from ري's 2nd and دو's 3rd).
- بسك 53 -> 54 of 59; p1 199, p2 104, upload 196, انتحل 97 of 98, Conan 52 of 53, bw / arabic / nahawand identical to .5.
- Tried with both fixes, not used: renaming written re-strike notes (fixed 10.26 s but turned the right 9.84 s فا into مي);
  rescuing the Ear's rejected adds (no gain, an unknown add on bw). A 5 ms longer first window turned 14.09 s into مي:
  the first read keeps .5's 45 ms. The two low دو are still not named confidently by the residual.

## 2026-12-10 [claude] Build 2026-12-10.5: a note played under a ringing string, read from its attack (RESTRIKE_RESIDUAL)
- The owner's بسك تيجي حارتنا (private clip + chart, 59 melody notes): live .4 52 right. Where the analyzer's re-strike
  finder hears a fresh attack while a note rings, it called it that ringing note again and wrote nothing (a quick فا under
  an open صول). Now the attack's NEW energy is read alone (10-60 ms after minus 5-50 ms before, five harmonics of each note
  the recording uses, Goertzel on the 22 kHz audio): when it names a different FRETTED note with half or more of the
  score, that note is added. بسك 52 -> 53 (14.09 s فا); p1 199, p2 104, upload 196, انتحل 97 of 98, Conan 52 of 53, bw,
  arabic, nahawand unchanged (it fires nowhere else).
- Measured first (Python, at all 59 chart onsets): the attack residual agrees with the chart at 54 of 59 and with every
  real same-note re-pick. Not used: as a renamer of written notes (it turned a right فا into مي), and to rescue the Ear's
  rejected adds (one wrong ري). Open-string answers are not trusted (a pluck before the finger lands sounds the open
  string: 17.95 s read as open ري). Left: 10.26 s (the residual is unsure), the two low دو (the residual reads low صول), the
  second فا at 11.08 s (one held فا in the sound), 16.21 s quiet صول.
- The owner: the app must never write a note because a chart says so; every rule reads only the sound.

## 2026-12-10 [claude] Build 2026-12-10.4: a quiet overtone at the end of a recording (TAIL_GHOST)
- The owner's audit of بسك تيجي حارتنا: a quiet reH ringing out after the last note (20.19 s). TAIL_GHOST drops a quiet
  note after the last main note, 12 / 19 / 24 above it and -9 dB or quieter. It fires on none of the charts or clips we
  hold (the owner's clip is needed to see it work); antahil, the Conan clip and p1 come out identical.
- The Conan clean clip against the owner's chart (53 melody notes): 52 right, 0 octave, 0 missed; the one "wrong" (1.29 s
  sol for re) is where the chart and the report's written line disagree.
- Tried and left (measured): the 60-95 ms same-note doubles by "the second 6 dB quieter" (fires on no clip, Conan's
  doubles are not quieter) and by the full-band energy jump at the second onset (real re-picks on the charts -5.2..+9.5 dB,
  the doubles -3.5..+15: no line; a 0.5 dB bar would delete 8+ real notes). The chart writes melody only: Conan's
  doubles may be risha strokes.

## 2026-12-10 [claude] Build 2026-12-10.3: Nahawand's name, overtone spikes, high notes (NAHAWAND_NAT, OPEN_TONIC, SPIKE_FOLD)
- The owner's deep audit (two videos: انتحل شخصيتك and the Conan theme, both natural-minor Nahawand on ري).
- NAHAWAND_NAT: Nahawand with its falling 7th is its own family with exactly the notes of Kurd on its 5th and Ajam on
  its 3rd: it adds a name to a tie and never moves a key (adding the 7th to Nahawand itself moved the upload chart's key).
  OPEN_TONIC: a tie of same-note maqams goes to the one whose home note the piece opens on, else the old order. Result:
  انتحل "Nahawand on do" (on ري in the sheet's key), Conan "Nahawand on re" (was Ajam on fa), p2 "Nahawand on sol" (was
  Ajam on fa: its tie held two note sets, the opening chose, p2 103 -> 104 right); p1, upload: no change of name or note.
- SPIKE_FOLD: a note between two of one same note, 12 / 19 / 24 above it and not sounding with another, is its
  overtone: main renamed, quiet dropped (Conan 17.18 s reH; bw low octaves 21 -> 22 of 24).
- High notes past string 1's fourth finger (فا½# فا♯ صول لا♭ لا½♭ لا high) show "high up the neck" instead of finger 4.
- Checked: p1 199, p2 104, upload 196; the videos: انتحل 97 of 98, Conan 140 notes; hiss 25, wobble 62; arabic,
  nahawand unchanged; lines and close tests pass. Tried and left: a fresh-click test for 55-110 ms doubles (real re-picks
  +1..+18 dB, splits +2..+25: no line between them; Gulf players add fast risha strokes the sheets do not write).

## 2026-12-10 [claude] Build 2026-12-10.2: the first and the low notes of a bass-cut recording (LOW_HUM rename, START_QUIET, BASS_CUT_PROMOTE)
- The owner's list on انتحل شخصيتك after .1: the opening ري written an octave low and quiet, the closing phrase's دو
  quiet. LOW_HUM now renames a very low note with no attack to its sieve's pitch when that fits the melody (the first ري
  is a real note, read an octave low) and only drops it otherwise; START_QUIET drops a quiet note in the first 0.3 s that
  comes under 0.25 s before the first main note; BASS_CUT_PROMOTE makes a quiet low note main in a bass-cut recording
  (bassBalance -15 or less) when both witnesses name it as written, it is no quieter than -10 dB, it is not a bass twin,
  and main notes lie within 0.6 s on both sides.
- Measured: the video 97 of 98 right, 0 octave, 0 missed, 1 wrong, 2 added (was 94, 2 octave, 1 missed); p1 199, p2 103,
  upload 196 unchanged; bw, arabic unchanged; each new rule fires on no other chart or clip.
- Left, with why: the extra لا at 8.47 s (a quiet pick 73 ms before the stroke: real re-picks on the charts look the
  same, 69-93 ms); the لازمة at 24.9 s (صول held, then a left-hand slur down to فا with no pluck: the analyzer called it a
  tremolo; dropping attack-less tremolo strokes would cost p1 7, p2 10, upload 8 real notes: needs slur detection).

## 2026-12-10 [claude] Build 2026-12-10.1: one stroke written once, and the ends of a recording (DOUBLE_MERGE, PRE_TOUCH, SYMPATHY_GUARD, LOW_HUM, EDGE_OVERTONE)
- The owner's upload of انتحل شخصيتك (a YouTube lesson; private truth from the video's written notes, 98 notes) came out
  with 9 added notes. Causes: one stroke read as two picks 40-70 ms apart (a quiet touch, then the attack), a quiet touch
  of another string just before a stroke, and a "re-strike" added on the open دو string that the song never plays.
- At the end of the Ear pipeline (js/ear.js mergeDoubles, also on the no-Ear path in js/my-songs.js): two same notes
  under 60 ms apart outside a tremolo keep only the louder; a note under 70 ms before a different note 10 dB louder is
  dropped; a re-strike add on an open string whose pitch class did not sound in the 3 s before is dropped.
- Measured (analyzer readings reused, Ear passes rerun): the video 94 of 98 right (=), added 9 -> 2; p1 199, p2 103,
  upload 196 right and their added notes unchanged; hiss / wobble guards unchanged; bw, nahawand unchanged; arabic 6
  doubles merged, closeness 79.2 -> 79.1. Forms that failed are in the second builder's marks (a plain 90 ms window cost
  p1 5 and upload 6 real notes; keeping the earlier note of a pair hurt the Arabic clip). The dev exam scores the
  analyzer before The Ear, so it cannot move. Release tests: guided_compare (phone, iPad), offline_update, practice_loop.
- Also (same build): LOW_HUM drops a main note under فا low with no attack lying 5+ half steps under every note within
  3 s (the video starts mid-sound: its first "note" was a low دو hum); EDGE_OVERTONE moves a first or last note that is
  an overtone of the pitch beside its one neighbour (the video's last note reH -> low صول); سي is shown سي♭ (it is Si♭).
  Each measured: no other chart or clip has a note of these kinds. The video's Ear closeness falls 66 -> 58 with the hum
  gone (the recording does start with that sound).
- The video against its sheet (the owner: the recording starts after the first note; 97 notes): live 94 right, added 10;
  now 95 right, 1 wrong, 1 missed, 2 added, in the app's key (two half steps under the sheet's ري).
- Tried and taken out (patch in the private proof folder): Nahawand with both 7ths (it took the key of the حب من تحب
  upload chart away: 196 -> 3 right); OPEN_KEY, the key from the steadiest notes being open strings (right with a finer
  pitch measure in Python, but the app's own per-pick pitch is too coarse: 7 "steady" notes, a tie, nothing moved).
- The owner's audit (also this build): (1) scale notes of the usual maqams with no app key were dropped silently: added
  faSL (فا♯ low), laQL (لا½♭ low), siLQ (سي½♭ low: Bayati on لا, Rast on دو / صول, Saba on لا), faHSH, faSH, solH (high
  صول, in almost every maqam), laQH; doSLL and miQLL (37, 39.3) are in NOTES but not named (on the hiss guard, noise read
  as 37 was lifted into two quiet notes). The key check keeps its old list (KEY_PREF): with the new keys the upload
  chart's key moved (196 -> 0 right). (2) placeLow now places EVERY note under string 4 on this oud's strings 4-6 (four
  low notes all said "string 6 open"; low لا♭ is finger 2 over an open فا). Checked: p1 199, p2 103, upload 196 right,
  the video 95 of 97; hiss 25 (7 main), wobble 62 (55 main); close, note_fix, lines, settings tests pass.
- Still open: the key (sound alone cannot tell a 370-440 Hz tuning from a key; the open-string sign needs a finer pitch
  reader), the maqam name (the sheet names none: its phrases rest on لا 8 times, on ري 5), a لازمة فا heard as صول, one
  real low note left quiet, one double 73 ms apart.

## 2026-12-11 [claude] Playback "pauses" in حب من تحب: measured, nothing shipped
- The owner hears the app's حب من تحب "stop, then think" (12.6-14.6 s); the player "doesn't stop, it's continuous".
- Ruled out by measurement: missing strokes, synth notes, start times (the app plays the chart to 2-3 ms, the chart is right
  to ~3-4 ms), deeper silences (the app sinks less above 150 Hz), the ring (no effect), take choice (r = 0.09).
- Tried, owner said still bad: even take loudness + his per-note strengths; slides into 22 notes (V3 lab code, not committed).
- Open: the low strings. Between notes the player's 60-150 Hz holds (-14.7 dB), the app's dies (-21.5). An A/B with 61
  measured bass strokes added (today's sound otherwise) moves every band toward the player; sent to the owner. Whether he
  strikes those strings or they only ring is not decided by any valid measure (details: the private ideas ledger).
- Next: the owner's ear on "A today / B with bass strings". If B wins: a measured bass layer per version (playback only).

