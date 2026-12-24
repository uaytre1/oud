---
authority: rule
status: live
---
# Strings: their names, numbers and the three sets

Read this before touching anything that says a string or a finger: tuner, lessons, note sheet, video, upload.
From the owner's document (2026-12-23), checked against an oud teacher's own video, four string makers' lists and 33 finished songs.
What is proven, what is only claimed and what is still open is marked.

## The one rule to remember
**In the usual tuning strings 1 to 5 are دو صول ري لا فا, counted from the thinnest (nearest the floor). A sixth string is an extra, and
where it is added names the set.** Never renumber strings 1 to 5 because an oud has a sixth. Some songs use a special tuning (وزنة) that changes
strings 3, 4 and 5; strings 1 and 2 stay (see "Special tunings").

## What a teacher means by "the first string"
One Gulf teacher's own words (Abu Rami, 954 video transcripts, automatic captions):
- **First = دو, second = صول**, counted from below ("من اسفل"), also on his فا فا oud: "الوتر الشراره فا ... والاول دو والثاني صول". So الشرارة has no number.
- He once calls الشرارة "السادس" and corrects himself; he calls the thick low دو "سادس فوق". So **"the sixth" can mean either end: always ask which side.**
- He also names the lowest string "الوتر الأعلى" (the top one, as the oud is held) and "وتر القرار". "Up" is by place, not by sound.
**Others, read on their own pages (23 December):**
- A Saudi shop's lesson (wtr4music.com, "اسماء اوتار العود"): "الوتر صفر: فا، يعرف باسم وتر الشرارة", first دو, second صول, third ري, fourth لا, fifth صول قرار, sixth فا قرار.
- An oud academy (oudline.me, "oud-strings-names"): first دو, second صول, third ري, fourth لا; "no disagreement" on these four. دو دو is the most common
  set, فا فا the second; **in the Gulf the five-string oud is widespread**. String 5: فا, صول or مي by the player; the low دو can also be ري.
- Same order on both sets: دو صول ري لا فا. فا فا only adds the thin فا below دو; a seven-string oud has both.
- Antigravity's search previews said Gulf sites call الشرارة "the first"; the pages themselves say the opposite. **Previews are not a source.** Turkish ouds are tuned
  and named differently (only from previews, not checked). Because "sixth" is used for both ends, the app shows the string's NAME first, the number second.

| Set | From thin to thick | The extra string | Its name here |
|---|---|---|---|
| Five strings | دو · صول · ري · لا · فا | none | |
| دو دو (C C) | دو · صول · ري · لا · فا · **دو** | the thickest, on top: low دو (midi 36) | string 6 |
| فا فا (F F) | **فا** · دو · صول · ري · لا · فا | the thinnest, below string 1: high فا (midi 65) | الشرارة, number 0 ("الصفر"), never "string 1" |

- Midi: string 1 = 60, 2 = 55, 3 = 50, 4 = 45, 5 = 41. الشرارة = 65, string 6 of دو دو = 36.
- The set is named by its first and last string. It is not a maqam and not a tuning of the whole oud.
- **String 5 moves**, by the player and the song: فا, صول قرار (43) or مي (40), also ري. The teacher shows all three on one oud.
- Pairs: strings are doubled; in 11-string sets the thickest is single (دو in a دو دو set, low فا in a فا فا set). Some فا فا sets have 12.

Checked: makers' lists (Galli, La Bella: "cc gg dd AA FF C"; Galli: "ff cc gg dd AA FF"; Aurora sells both sets). Names الشرارة and دو دو / فا فا:
the teacher's video says the same. Claimed only: "warmer" and "sharper" sound, Iraqi or Gulf style, which set beginners own.

## Measured on 33 finished songs (8,036 notes)
- **7,863 notes (98 %) have the same string on all three sets.** So lessons and sheets do not depend on the set, except:
- 172 notes in 17 songs are high فا or above. On فا فا: high فا is الشرارة open, صول one finger, لا the third. On the others the hand moves up string 1.
- 1 note is below low فا. **This is no proof that songs do not go there:** the upload reader takes notes under low فا out on purpose (below).
- 197 notes in 23 songs lie from low فا up to under لا, on string 5. **Here the app and the video disagree (below).**

## What is wrong today (build 928)
1. **The app starts a new player with string 5 = صول and string 6 = فا; the video uses string 5 = فا, string 6 = دو.** Both are real (the first is the Saudi
   shop's list, the second the دو دو set), but the same low فا is then "string 6 open" in the app and "string 5 open" in the video. Ask the player, or hear it.
2. **الشرارة does not exist in the app or the tuner.** A player with a فا فا oud cannot choose it, and is told to stretch for a note they have open.
3. **Every note from high فا up says finger 4 on string 1**, also صول and لا, which the fourth finger cannot reach without moving the hand.
4. The tuner compares in octaves. Two strings with the same name (صول 2 and 5; دو 1 and 6; فا 0 and 5) can be mixed up: known for صول. On a
   فا فا oud this will happen for فا unless the octave is used. (Expected, not yet measured.)

Corrected on 24 December 2026, each with a switch in `SHOW` (`js/notes.js`), tests in `tools/ci/unit/show.test.mjs`:
the neck is drawn with the strings chosen in Settings (it always took 5 = صول, 6 = فا); a note under the lowest string says "Lower than string 6"
instead of another oud's place; no tip, take review or tuner line calls it an open string or asks to tune one for it (`LOW_SAID`); the editor and the lesson say the same place. **Finger of a quarter tone:** no rule is written. The app says finger 2
for سي½♭, مي½♭ and فا½♯ on strings 2, 3 and 3 (3.3 to 3.5 half steps), and finger 3 for the same distance on strings 5 and 6. A teacher's question, not changed.

## What to build, each a version of its own, with a switch
1. **"Your oud" question, with a picture:** five strings, دو دو or فا فا; then string 5: فا, صول or مي (heard by the tuner, not assumed). The tuner, lessons and sheet follow it.
   Someone who already chose their strings keeps them. Nobody's saved choice is changed.
2. **الشرارة** in the string list (number 0, midi 65), in the tuner with its octave checked, and on the drawn neck.
3. **High notes with a true place:** the hand position on string 1, or الشرارة for a فا فا oud.
4. **Sheet and video:** strings 1 to 5 as now. When a song has notes from high فا up, one line says where they are on a فا فا oud.

## Special tunings (وزنة) and string 5, by song
- **String 5** by the maqam's home note (the teacher, "تحويل الوتر الخامس"): صول mostly for folk (شعبي) and songs that rest on صول or لا; فا when the
  maqam rests on فا; مي for Bayati on مي; he shows مي as the one that keeps the even steps between the strings. He calls صول to فا "required" in some maqams,
  and a choice in most classical songs. So a first choice of فا is right for a beginner's oud, and one song may still ask for another.
- **The Abdullah Al-Salem tuning** (videos 760, 759, 330), with his meter readings at A = 370: string 1 دو 219 Hz, 2 صول 164, **3 فا 146, 4 دو 110, 5 سي♭ 97**,
  الشرارة فا 294. Worked out again: midi 60, 55, 53, 48, 46, 65. String 3 is then الشرارة an octave lower and string 4 is string 1 an octave lower.
- Whole ouds are tuned low: he names 440, 420, 400 and 370 (three half steps under standard).

## What this does to an upload (build 928)
**Tested with sound, 23 December, four real recordings (701 checked notes):** telling the reader about الشرارة changed nothing; opening both limits repaired 0 notes
and lost 7. So the string set is **not** why notes are missed in these songs, and the limits stay. No checked note was as high as الشرارة or under low فا, so songs
that go there are still untested.
**The reader already hears a فا فا oud:** `js/key-witness.js`, on شكواي, found the open فا, then moved the whole song five half steps down so that it fits a normal oud
("his open strings sit one string over"). The finger shape stays and every string is one over. The app says it
only in a sentence of the uploaded song's tuning note (`js/my-songs.js`), as "string 1 may be فا": no name for the set, no choice.
What the code takes for granted:
1. **The reader takes every oud for a دو دو oud in the usual tuning.** Its list of open strings (`OPEN_MIDI` in `js/upload-analyze.js`, against notes that only ring
   along) is 36 41 45 50 55 60. الشرارة (65) and the special strings (46, 48, 53) are missing, so there a string ringing along could be written as a played note (not seen in the test).
2. **Its names stop at high لا (69), `HI`.** A فا فا player reaches higher with ease. Raising the limit for everyone was tried and made it worse, so: only
   when the recording itself shows الشرارة.
3. **Notes under low فا are taken out or moved up** (`SUB_BASS_CLEAN`, and "under فا" refusals). Right against false notes, wrong for a real low دو on a دو دو oud.
4. Low tuning: the key search goes down to 3.6 half steps, so 370 is inside. In a special tuning its open-string clue can mislead it. Not measured.

**The idea to build: hear the oud first, then the song.** Start from what `js/key-witness.js` already finds: keep it and show it. Before naming notes, find the open strings of THIS recording (long ring, steady pitch, back again and
again) and choose: usual, دو دو, فا فا or special. Then set the open list and both limits from it. If unsure: exactly as today. First test, cheap: on our real recordings
with known strings, how often is the set right, and never wrong when it says it is sure. شكواي is a known فا فا case.

## For the reader of recordings
- The set never changes which note was played, only where. Do not change a pitch because of it.
- الشرارة and low دو ring along when another string is plucked. A soft فا or دو with no stroke of its own is a suspect for a string ringing along.
- Clues to a player's set, from sound only: notes under low فا mean دو دو; a high فا with no wobble and a long ring means الشرارة. Never from a picture.
- Teach for the learner's oud, not the player's: the sheet shows the learner's place, whatever oud the recording had.
