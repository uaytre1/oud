---
authority: reference
status: live
---
# Keywords: the professional word for what the owner describes

Open the section for the job at hand when writing a brief (`docs/memory/core/prompt-standard.md`). Do not read it all.

## How to use a keyword

**Name + number + what stays the same + how to compare.** An agent builds what the brief names, so "ease-in-out, 250 ms,
cards only, send before and after" gets a result and "make it smoother" gets a guess.

- One technique per change, so you can see what helped. Keep the numbers in one place in the code, so tuning is quick.
- Put the plain meaning beside the keyword. One study of four models found that more specialised words did not help in
  general, that a middle level worked best, and that very specialised verbs hurt reasoning (K1). Precise, not fancy.
- A keyword is a guess about what he means. If two fit, show both as samples.
- With him, use his words. Keywords are for the brief.
- Numbers marked * are starting points to tune, not rules. Where the project has its own number, that one wins (motion:
  `docs/memory/teaching-and-ui/quality.md`; videos: their own standard).

## 1. Motion (K2, K3)

| He says | Keyword | Meaning, and what to write |
|---|---|---|
| smooth, 0 to 100 | ease-in-out | slow, fast, slow; for things already on screen. Give the ms |
| quick but soft | ease-out | starts fast, lands softly; the default after a tap |
| constant, not stopping, not choppy | linear motion | one fixed speed, right for a running note lane |
| instant but smooth | short crossfade | old fades out as new fades in, same place, 80 to 120 ms* |
| it snaps, it jumps | missing in-between frames; layout animation | it moves to the new spot instead of teleporting |
| choppy, laggy | jank, dropped frames | count dropped frames at 60 fps |
| one after another | stagger | small delay between items, 30 to 60 ms* |
| bouncy | overshoot; low damping | raise damping to remove it |
| the text change isn't smooth | text morph or crossfade | old and new text never overlap |
| goes up, then down | direction-aware transition | forward one way, back the other |
| I got lost when it changed | continuity, spatial consistency | the same thing stays recognisable and in place |
| it moves before the sound | onset sync | the visual starts on the note's onset frame, never before |
| the string wiggle looks fake | decaying oscillation | starts at the finger, size and fade time given |
| press animation is annoying | frequency of use | the more often it is seen, the shorter and subtler |
| animate only what matters | purposeful animation | each motion guides, answers a tap, or shows a link |
| a hint before it happens | anticipation | a small cue ahead of the action |
| glow that comes and goes | pulse | gentle, repeating; say how often |
| motion makes me dizzy | reduced motion | honour the phone's setting |

## 2. Design and layout (K4)

| He says | Keyword | Meaning, and what to write |
|---|---|---|
| cramped, room to breathe | white space, padding, spacing scale | gaps in px, from one scale |
| everything shouts | visual hierarchy | one thing first, then second, then third |
| my eye goes to the wrong place | focal point | largest, brightest or most contrast, only one |
| too much on the page | distill, progressive disclosure | show the main action, the rest one tap away |
| too boring, too plain | bolder | more contrast in size, weight or colour; name one |
| too loud, too much gold | quieter; accent colour | accent on the main action only |
| looks like AI | generic defaults | list them, then replace: font, gradient, rounded card grid |
| cream, not gold | lower saturation, warmer neutral | old and new hex side by side |
| doesn't match the rest | design tokens, consistency | reuse existing colours, sizes and corners |
| looks messed up on my phone | responsive, safe area, overflow | 320, 375 and 390 px wide, one hand |
| can't tell what is a button | affordance | it looks tappable; target at least 44 px |
| I didn't know what to press | one primary action, empty state | one obvious next step on each screen |
| I had to scroll too much | above the fold, information density | what must be visible without scrolling |
| hard to read | contrast ratio, line length | text contrast at least 4.5 to 1 |
| review it / finish it | critique, audit / polish, harden | scored review, technical check / last pass, odd cases |

## 3. From game development: how it feels to play (K5, K6)

Games solved "will people enjoy using this again and again". These fit the live lesson and the songs.

| Keyword | In games | For this app |
|---|---|---|
| game feel, juice | every action gets a clear, pleasant answer | a right note answers at once in sight, not with noise |
| coyote time | a jump still counts just after the edge | a note played slightly late still counts; give the ms |
| input buffering | an early press is kept and used | a note played slightly early is kept for its place |
| input latency | time from action to answer | pluck to screen, in ms, measured on the phone |
| false trigger, debounce | one press counted twice | a ringing string must not count as a new pluck |
| core loop | the action repeated all the time | hear, play, see the result, again |
| time to retry | how fast you are back after failing | in seconds from a mistake to playing again |
| friction | anything between you and playing | taps and seconds before the first note |
| flow, difficulty curve | not too easy, not too hard | speed and note count rise only after success |
| adaptive difficulty | the game adjusts to you | slow down after two misses, speed up after a clean run |
| telegraphing | a sign of what comes next | the next note's place shown before its time |
| look-ahead | the camera shows where you are going | how many seconds of coming notes are visible |
| checkpoint | restart near the failure | loop the line, not the whole song |
| onboarding | learn by doing in the first minute | one real note in the first 30 seconds* |
| feedback with meaning | shows what to change | "a little high", not only wrong |
| playtest | watch a new player, do not help | where they stop or ask |
| master switch | turn an effect off to judge it | an effect nobody misses is removed |

Leave out of a lesson: hit stop, screen shake and particles. They sell impact and would hide the notes.

## 4. Sound, playing and note reading (K7)

| He says | Keyword | Meaning, and what to write |
|---|---|---|
| added notes | false positives; precision | how many written notes are real, in % |
| missed notes | false negatives; recall | how many real notes were found, in % |
| how good is it out of 100 | F1 score | one number from both; also list the misses |
| right note, wrong height | octave error | right name, wrong octave |
| the note before is confusing it | sustain overlap, bleed | test with the earlier string still ringing |
| when the note starts / ends | onset / offset | timing error in ms; a usual test allows 50 ms |
| rushed, weird pause, hesitant | timing between onsets | compare each gap with the player's, in ms |
| his hand keeps moving | legato, phrasing | no gap between notes in a phrase; breathe between phrases |
| sounds like a robot | equal loudness and timing | keep the player's loudness and small timing changes |
| keep ringing | let ring, natural decay | until the same string is played again |
| the oud's own echo | sympathetic resonance | other strings answer; not room reverb |
| room echo | reverb | state: none added |
| muted, muffled | weak highs, short decay | compare the spectrum and decay with the recording |
| hiss, squeak | noise floor, artefact | its time and frequency |
| fast up and down on one note | tremolo | strokes per second, evenness |
| small fast extra note | ornament: grace note, mordent, trill | shown on the main note, not as its own |
| slide | glissando, portamento | start and end note, length |
| works only on this clip | overfitting | test on recordings not used for the fix |

## 5. Film and short videos (K8; hook and retention terms are common use)

| He says | Keyword | Meaning, and what to write |
|---|---|---|
| on beat | cut on the beat or downbeat | offset of each cut in frames |
| the big moment | the drop | strongest shot on that frame |
| the sound comes first / stays on | J-cut / L-cut | next sound early / last sound continues |
| two shots that fit together | match cut | shared shape, colour or movement |
| slow then fast | speed ramp | start and end speed, length |
| colours don't match between clips | shot matching | same white, black and skin or sand tone |
| dark parts, middle, bright parts | lift, gamma, gain | which one changes |
| make it look like a film | colour grade, after correction | correct first, then one look |
| the sky is ruined | clipped highlights | keep detail in the brightest area |
| blocks, noise, quality ruined | compression artefacts, grain | source and final compared at 100% |
| pull them in | hook | what is seen and heard in the first second |
| will they stay | retention, watch-through | % still watching at 2 s and at the end |
| plays again smoothly | seamless loop | last frame leads into the first |
| text covered by buttons | safe zone | no text in the app's button areas |

## 6. Coding and fixing (K9; the rest is standard developer vocabulary)

| He says | Keyword | Meaning, and what to write |
|---|---|---|
| find the reason | root cause | the line or step that causes it, shown, before a fix |
| show it happening | minimal reproduction | the shortest steps or clip that show the fault |
| it used to work | regression; bisect | find the change that broke it |
| don't ruin the rest | regression test, scope | named tests still pass; files not to touch |
| turn it off if it's worse | feature flag, rollback | one switch, off returns the old result exactly |
| build a small version first | tracer bullet, vertical slice | one thin path working from start to end |
| just see if it can work | spike, proof of concept | time limit, yes or no, code thrown away |
| what if they do something odd | edge case | empty, very long, offline, refused permission |
| it gets stuck at 99% | honest progress | the bar follows real work, never waits at the end |
| clean up the code | refactor | behaviour stays the same, tests prove it |
| check before it goes live | release gate, acceptance criteria | list that must pass |

## 7. Running agents

| He says | Keyword | Meaning, and what to write |
|---|---|---|
| imagine you're new here | cold-start handoff | everything a newcomer needs, in one file |
| don't work over each other | file ownership, isolated worktree | one owner per file |
| ask them what they think | pre-mortem | how could this fail, how likely, before starting |
| make a strict critic | independent review with a rubric | fresh agent, fixed criteria, score, top fixes |
| don't ditch ideas | decision log | what was tried, the number, what would reopen it |
| don't eat up usage | budget, stop rule | limit, what happens there |
| few but right | precision over recall | when unsure, leave it out |
| keep going alone | autonomous run | queue, stop rule, what needs a yes, report time |
| one by one | work-in-progress limit of 1 | finish and check before the next |

## 8. Prompting techniques by name (K10 lists them; the plain meaning is ours)

| Name | Plain meaning | Does he already do it? |
|---|---|---|
| few-shot | show examples of what you want | yes: sends videos and references |
| decomposition, least-to-most | split it, easy part first | yes: "one by one" |
| plan-and-solve | plan, then do | yes: "think and plan before you do" |
| self-refine | make, criticise, improve | yes: critic rounds with scores |
| chain-of-verification | check each claim with its own question | partly: "are you sure?"; better: "check each with a test" |
| self-consistency | ask several times, keep what agrees | yes, with several agents |
| step-back | ask the general rule before the case | yes: "in general, not just this video" |
| question clarification, self-ask | let the AI ask first | yes: asked for it in this standard |
| negative prompting | say what must not appear | often, but alone it leaves the goal open |
| role prompting | "you are a ..." | sometimes; useful for a viewpoint, not for accuracy |
| meta prompting | let the AI write the prompt | yes: this standard |
| emotion prompting | pressure or praise | sometimes; do not count on it |

## 9. Learning and practice (K11 for interleaving; the rest is common teaching vocabulary)

| Keyword | Meaning for a lesson |
|---|---|
| chunking | short lines with a natural end |
| scaffolding, fading | help at first, then less of it |
| interleaved practice | mix songs or lines; feels harder, and in one clarinet study held up better later |
| spaced repetition | the same line again tomorrow, then later |
| deliberate practice | one weak spot, immediate feedback, again |
| play-along, call and response | play with it, or after it |

## His messages, translated

Each shows his words, the brief, and what would be asked. Values marked * are assumptions to confirm by sample.

**1. The live lesson.** "The live feature was so bad. Sometimes it's telling me to put my finger in a wrong place. Sometimes it
reads another note, like the ringing makes it keep going ... trying again takes 3 seconds, which I think it's annoying."
- Goal: a learner trusts the live lesson enough to practise with it daily.
- Change, in this order: false triggers from a ringing string; wrong finger place shown; time to retry. Add a core loop: the
  line restarts by itself.
- Done when: no extra notes while a string rings, in the test takes; the shown place matches the song data for every note;
  retry in under 1 s*. Pluck-to-screen latency reported in ms.
- Leave alone: the look, the songs, the upload. Ask him: nothing. Not tested on his phone: say so.

**2. The notes are too fast to read.** "I don't mean fast, they're going like in flows. It's too fast for the reader ... a smooth
0 to 100."
- Goal: a person holding an oud can read each note before playing it. The problem is reading time; the motion is secondary.
- Show three 5-second samples of the same phrase: A, cards glide with ease-in-out; B, still pages of 4, only the highlight
  moves; C, constant linear scroll.
- Done when: every card is readable at least 0.5 s* before its note, and nothing moves on a fast note except the highlight.
- Leave alone: colours, neck, sound, song speed. Ask him: "A, B or C?"

**3. The playing sounds robotic.** "Imagine a player playing an oud ... his hand keeps moving. Like you're doing it like the person
stops, then thinks what's the next note and plays it."
- Goal: the generated playing has the player's flow.
- Keywords: legato inside a phrase, let ring, the player's own timing and loudness, no equal spacing.
- First: measure each gap between notes against the recording, and list the five worst with their times. Then one fix per cause.
- Done when: those gaps are within 20 ms* of the player on three different songs. Samples before and after, notes alone.

**4. Button animations.** "Every button you press, there is a bad animation ... subtle ... not just normal menu stuff."
- Goal: the app feels quick and calm. Keywords: tap feedback, frequency of use, purposeful animation.
- Change: menus and buttons get a quiet tint only. Keep motion for music: the playing note, the string, the finger.
- Done when: no button moves or changes size; no dropped frames; a list of every animation with keep, reduce or remove.

**5. The upload bar.** "It goes from 0 to 99%, and it gets stuck to 99%. I just want it to be more stable."
- Goal: he always knows it is working and about how long is left. Keyword: honest progress.
- Change: the bar follows measured stages; the last stage shows its name. Leave alone: the analyzer's result.
- Done when: the bar never rests longer than 2 s* without a visible change, on a short and a long file.

**6. Ideas.** "I kinda want impressive useful features yk."
- Goal: a short list he can choose from, nothing built yet.
- Report: 5 ideas, each with who it helps, one sentence of use, size (small, medium, large), and the risk. Recommend one.

## Sources

- K1 prompt vocabulary study (a master's thesis) https://arxiv.org/abs/2505.17037
- K2 Animation Vocabulary, Emil Kowalski https://animations.dev/vocabulary
- K3 search overview of other motion glossaries, not read in full: https://motion-vocabulary.vercel.app/
- K4 Impeccable, Apache-2.0 (its command names; not installed) https://github.com/pbakaus/impeccable ; the other rows are
  standard design vocabulary
- K5 12 juice techniques to ask an AI for https://gamesbyai.win/guides/game-feel-with-ai/
- K6 Game feel cheatsheet https://www.tekminewe.com/cheatsheets/game-feel ; the app column and the learning-related rows
  are our own application
- K7 note scoring terms, mir_eval https://mir-eval.readthedocs.io/stable/api/transcription.html ; playing terms are
  standard music vocabulary
- K8 cuts https://vimeo.com/blog/post/j-cuts-l-cuts ; lift, gamma, gain
  https://docs.kdenlive.org/en/tips_and_tricks/how-tos/lift_gamma_gain.html (both read through search only)
- K9 reproducible example https://en.wikipedia.org/wiki/Minimal_reproducible_example ; tracer bullets
  https://www.aihero.dev/skills-to-tickets (both read through search only)
- K10 The Prompt Report, a survey naming 58 text techniques https://arxiv.org/abs/2406.06608
- K11 interleaved practice, clarinet study https://pmc.ncbi.nlm.nih.gov/articles/PMC4989027/ (read through search only)
