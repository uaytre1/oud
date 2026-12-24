# Critic standard: how the app is scored out of 10

Owner, 2026-12-25: every part is judged by a fresh critic who gets what they need, measures, and is not influenced; each score has a standard, so that everybody
knows what a good score is. **Goal: 9.5 in every area, from two fresh critics, the lower one counts.**

**The critic never gives a score.** They measure and count, the tool turns the numbers into points: each area has 10 measures, each with a value for the full point and one for no point,
in between it goes evenly. So nobody can be kind or harsh, and a small gain is seen. 9.5 = nearly every measure at its full value. 7 = works, a user notices faults. Below 5 = a person stops using it.
Tried on 2026-12-25: with limits of "1, half or 0" the real screens got 0.6 and a spoiled copy 0.0: useless, one small fault took the whole point. Do not go back to that.
The second form (the critic measures, the tool counts), same day, SCREENS, build 951: real screens 6.4 and 6.6 from two critics, the spoiled copy 3.3. Only SCREENS was tried; the first round of any other area is a trial too.

## How a round goes
1. The lead makes the critic's brief with `python3 tools/guard/critic.py brief <AREA> ...` and sends it **unchanged** to a new agent. The tool puts in the questions, the material and the rules.
   It refuses hints: the goal, an older score, what was changed, who built it, how hard it was. The lead writes no other sentence to the critic.
2. The critic uses the app, measures, and writes one JSON file: for each measure the value, how it was counted, and where (screen, number, second). What was not measured is `null`, never a guess.
3. `python3 tools/guard/critic.py score <file> [<second file>]` counts. It refuses a value without evidence. The lead never changes a value. A wrong fact goes to a new critic, not to an argument.
4. The faults with the most lost points become the next jobs on the to-do list, worst area first. Mend, then a **new** critic, never the same one. It is not told that something was mended.
5. Two critics more than 1.5 apart: a third one, the middle score counts, and the measure they differ on gets clearer words here.
6. Now and then (at least once a night) the critic gets a spoiled copy without being told (smaller text, a wrong note, a slower tuner). A critic who does not score it lower does not count.
7. An area is done at 9.5 twice. No gain in 3 rounds: write down what stands in the way, next area. All areas done or stuck: start again with new critics and other screens, songs and recordings.

Measured beats opinion: where a question has a number, the number decides. The owner's word beats both: "ugly" or "weird" from the owner opens the area again, and the limit that missed it is mended here.
What only the owner can judge (does it feel nice in the hands, does the oud sound real to them) is listed in the report, never scored by an agent.

## SCREENS · the look
Give: phone-size pictures (390x844) of at least 6 screens, among them a lesson while playing; the output of `tools/lab/ui-tests/design-measure.cjs`; two good real apps' public pictures (name them); section "The design standard" of `docs/memory/teaching-and-ui/quality.md`.
| Nr | Measure | Full point at | No point at |
|---|---|---|---|
| 1 | Share of text styles a player reads that are 13 px or more (the tab bar's labels may be 11), in % | 100 | 60 |
| 2 | Share of texts with contrast 4.5 or more (a switched-off thing: 3), in % | 100 | 70 |
| 3 | Share of things to tap whose touch area is 44 px or more both ways (a switch counts with its row), in % | 100 | 60 |
| 4 | Share of screens with exactly one clear main action, found within 3 seconds (settings and pure lists do not count), in % | 100 | 40 |
| 5 | Things to tap on a screen, the middle value of all screens but settings, without the tab bar | 9 | 22 |
| 6 | Share of screens where margins, gaps and text sizes follow the design standard (name each break), in % | 100 | 30 |
| 7 | Words, notes or buttons cut, covered or overlapping, all screens at 390 and 320 px together | 0 | 6 |
| 8 | Things of the same kind that look different (chosen, off, button, note), counted | 0 | 6 |
| 9 | Height in px of the least readable of these three in the lesson: current note, string, finger | 28 | 10 |
| 10 | Pairs (ours beside a real app's screen of the same kind, no names) where ours is at least as good, in % | 50 | 0 |
Cap 5: a screen cannot be used at 390 px.

## MOTION · what moves
Give: the app, frame pictures of 5 movements (open a lesson, note to note, repeat of a phrase, a sheet, a tab), section "Motion standard" of `docs/memory/teaching-and-ui/quality.md`.
| Nr | Measure | Full point at | No point at |
|---|---|---|---|
| 1 | Layout jumps while playing one minute, in px together | 0 | 20 |
| 2 | Slowest screen change, in ms | 300 | 900 |
| 3 | Marker against the sounding note, the 95 % value in ms | 50 | 250 |
| 4 | Times in 3 minutes that the marker is gone, doubled or on a wrong note | 0 | 5 |
| 5 | Shortest time to get ready before a phrase starts or repeats, in ticks | 3 | 0 |
| 6 | Frames under 20 ms in the busiest lesson, in % | 97 | 75 |
| 7 | Moments where two things move for no reason, in 5 movements | 0 | 4 |
| 8 | Longest time a movement covers a note, string or finger, in ms | 0 | 500 |
| 9 | Screens that respect "reduce motion", in % | 100 | 40 |
| 10 | Same action with a different movement, counted | 0 | 4 |

## SOUND · the played oud
Give: rendered clips of 3 songs (slow and full speed), a real oud recording of the same notes, `docs/memory/songs-and-audio/oud-sound.md`, the render command. Measure on the file; do not claim to have listened if you cannot hear.
| Nr | Measure | Full point at | No point at |
|---|---|---|---|
| 1 | Largest pitch error of a note, in cents | 5 | 25 |
| 2 | Notes cut before their string is struck again, in % | 0 | 10 |
| 3 | Clicks or jumps in the wave, per minute | 0 | 4 |
| 4 | Noise under the music, in dB below it | 55 | 30 |
| 5 | Note starts against the score, the 95 % value in ms | 15 | 70 |
| 6 | Pauses that are not written, per minute | 0 | 4 |
| 7 | Fall of the note after 0.5 s against the real oud, difference in % | 15 | 60 |
| 8 | Largest jump in loudness between neighbours that the player does not have, in dB | 3 | 12 |
| 9 | Repeated notes that are exact copies, in % | 0 | 60 |
| 10 | Pitch change at slow speed, in cents | 3 | 25 |

## TUNER · tuner and live listening
Give: clips of each open string of 5- and 6-string ouds, right, 20 cents off and 100 cents off, soft and loud, with room noise; `docs/memory/songs-and-audio/detection.md`, `docs/memory/songs-and-audio/strings.md`; the tuning that is set.
| Nr | Measure | Full point at | No point at |
|---|---|---|---|
| 1 | Plucks whose string is named right, in % | 100 | 85 |
| 2 | Wrong direction (tighten for loosen), in % of the plucks | 0 | 2 |
| 3 | Reading against the clip, the 95 % value in cents | 3 | 15 |
| 4 | Pluck to answer, the middle value in s | 0.3 | 1.2 |
| 5 | Soft plucks heard, in % | 97 | 70 |
| 6 | Plucks heard in minute 5 and after the screen was off, in % | 100 | 60 |
| 7 | Talk, claps and taps taken for a string, in % | 0 | 20 |
| 8 | Tunings in the settings that are led right, in % | 100 | 80 |
| 9 | Swing of the sign on a steady note, in cents | 3 | 15 |
| 10 | Words to read before knowing what to do | 4 | 16 |
Cap 4: it ever says "tighten" on a string that is right or too high (it can break a string).

## LESSONS · learning a song
Give: the app with a made player (right, late, wrong note, silent, stops half way), 3 lessons, `docs/memory/teaching-and-ui/quality.md` "How the app should feel".
| Nr | Measure | Full point at | No point at |
|---|---|---|---|
| 1 | Right notes accepted, in % | 99 | 88 |
| 2 | Wrong notes caught and named, in % | 97 | 70 |
| 3 | Notes called wrong that were right or not heard, per 100 | 0 | 6 |
| 4 | Results after which one next step is clear, in % | 100 | 50 |
| 5 | Results that show their reason, in % | 100 | 40 |
| 6 | Progress kept after closing, an update and a stop half way, in % | 100 | 85 |
| 7 | New things in the fullest step | 1 | 4 |
| 8 | Lines of 3 to 5 cards that end where the music rests, in % | 100 | 60 |
| 9 | Notes with the right string and finger shown, in % | 100 | 92 |
| 10 | Taps needed while playing one line | 0 | 3 |

## UPLOAD · a recording becomes notes
Give: at least 5 recordings with an answer sheet, of different players, **2 never used while building**; 1 with a singer, 1 of only talking; the exam command (`tools/lab/exam/README.md`); the time it took. The exam counts, not the ear.
| Nr | Measure | Full point at | No point at |
|---|---|---|---|
| 1 | Written notes that are right (name within 0.3 of a half step), in % | 98 | 75 |
| 2 | Notes missed, in % | 2 | 25 |
| 3 | Notes invented, in % | 2 | 25 |
| 4 | Right notes in the worst single recording, in % | 94 | 65 |
| 5 | How much lower the recordings never used are, in points | 1 | 15 |
| 6 | Maqams said for sure that are wrong, in % | 0 | 20 |
| 7 | Tremolo and fast strokes marked right, in % | 92 | 40 |
| 8 | Note starts within 60 ms, in % | 96 | 70 |
| 9 | Talking, silence and broken files that become a "song", in % | 0 | 50 |
| 10 | Seconds of waiting for one minute of sound | 45 | 240 |
Cap 6: no recording was used that the builders never had. A score made on known recordings only is not proof.

## SONGS · what there is to play
Give: 4 songs chosen by drawing lots, their source recordings, a second source each, `docs/memory/songs-and-audio/song-standard.md`.
| Nr | Measure | Full point at | No point at |
|---|---|---|---|
| 1 | Notes that agree with the source recording, in % | 99 | 85 |
| 2 | Melody notes that agree with the second source, in % | 97 | 75 |
| 3 | Note starts within 60 ms of the source, in % | 96 | 70 |
| 4 | Songs with maqam and tuning right, in % | 100 | 50 |
| 5 | Places a beginner's hand cannot do, per song | 0 | 5 |
| 6 | Melody notes kept in the simple version, in % | 100 | 80 |
| 7 | Real decoration kept in the full version, in % | 97 | 60 |
| 8 | Lines that start and end with the music, in % | 100 | 60 |
| 9 | Songs out of place in the order from easy to hard | 0 | 3 |
| 10 | Names, players and sources that are wrong or missing | 0 | 3 |

## FIRST USE · the first ten minutes, words, speed and faults
Give: a clean phone-size browser, no other word than "you got an oud and this app". Also: offline, microphone refused, phone turned, a call in between.
| Nr | Measure | Full point at | No point at |
|---|---|---|---|
| 1 | Seconds to the first sound | 30 | 120 |
| 2 | Wrong taps before the first right one | 0 | 4 |
| 3 | Minutes to the first phrase played | 5 | 15 |
| 4 | Words that nobody explained | 0 | 6 |
| 5 | Dead ends | 0 | 3 |
| 6 | Steps from "microphone refused" to playing, 9 if stuck | 2 | 9 |
| 7 | Parts that work offline after one visit (without uploads), in % | 100 | 50 |
| 8 | Slowest screen to appear, in s | 1 | 4 |
| 9 | Errors in the console, in ten minutes | 0 | 5 |
| 10 | Same thing with two names, or a sentence that is not plain, counted | 0 | 6 |
