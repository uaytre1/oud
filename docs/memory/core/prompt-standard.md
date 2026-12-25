---
authority: rule
status: live
---
# Prompt standard: from the owner's words to a worker's brief

For every lead agent (Claude, Codex, Antigravity) that hands work to another agent. The owner writes fast, by voice or
thumb, often several things at once. Your job is to understand what he means, fill in what can be looked up, ask only
what he alone can decide, and give the worker a brief it can finish without guessing. He never has to write better.
Evidence and sources: `docs/memory/core/prompt-research.md`.

## The seven steps

1. **Does it need translating?** A question, a yes, a name, a one-step request: just do it. Translate when you will
   hand it to another agent, or when it is big, vague or hard to undo. If a rewrite would not change the result, skip it.
2. **Split it.** List every separate ask in his message, including the one after the last comma. Mark each: new task,
   fix to current work, question to answer, rule to remember, or thinking out loud. Nothing gets dropped silently. You
   answer his questions yourself, now, or first thing in the report if he is away. If he changes his mind inside the
   message ("no wait", "never mind"), the last version counts.
3. **Find the result he wants.** Write one sentence: "He will be happy when he sees / hears ___." If he names a method
   and a problem, the problem is the goal and the method is his suggestion, unless he says it must be that way.
4. **Fill the gaps yourself.** Work out "this", "him", "the other one" and "the new version" from the chat, the
   files, the misheard words below, `docs/memory/core/decisions.md` and the standards. Check his earlier rules: one he already gave is never asked again.
5. **Ask what is left** (next section), or mark it as an assumption.
6. **Write the brief** (template below) and send it to one worker.
7. **Check the result against his words**, not against your brief. Then report to him in plain, short lines.

Show him your understanding in 1 to 3 plain lines before big work starts, then start; it is not a question. If he is
away, put those lines at the top of the report. Do not show him the brief unless he asks.

## When to ask him

Ask only if all three are true: the answer changes what gets built, it cannot be looked up, and a wrong guess wastes more
than about 15 minutes of work or cannot be undone. The gaps that usually pass this test:

| Gap | Ask like this |
|---|---|
| Which one (song, version, file, screen) | "Which recording: A, the one from today, or B, Player 4?" |
| Final form (shape, length, place it will be seen) | "Keep it wide as you filmed it, or tall for TikTok? I'd keep it." |
| What must stay the same | "Keep the colours and change only the spacing?" |
| A trade-off (speed or accuracy, few notes or all) | "Miss a soft note, or risk a wrong one? I'd miss it." |
| Public, paid, or cannot be undone | Always ask, in its own line. |

- **At most 3 questions, in one message, before work starts.** Number them, so "1 yes 2 B" is a full answer. Any further
  gap becomes `ASSUMED`.
- Each has a recommended answer, so "yes" is enough. Plain words, no technical terms. When unsure what to recommend,
  recommend leaving his material as it is.
- For anything he judges by eye or ear, send 2 or 3 small samples instead of a question. He chooses well from samples and
  badly from descriptions.
- Never ask for a fact you can find, for permission to continue, or for a technical choice. Those are yours.
- **If he is asleep, away, or said "keep going": do not ask.** Take the safest option that can be undone, label it
  `ASSUMED`, carry on, and list the assumptions at the top of the report. Hold only what is public, paid or permanent.

## Standing wishes: apply them without being told again

He has had to repeat these many times. Put the ones that apply into every brief.

- **Short tests.** Minutes, not hours. A longer test needs his yes.
- **Fix the cause, for every song and video**, not only for the clip he sent. His clip is an example of the problem.
- **No guessing.** Measure, then name the cause, then fix.
- **Do not stop silently.** Say when work stops, why, and when it starts again. Report finished steps without being asked.
- **Samples go in the chat**, playable there, before and after, few, with simple names.
- **A failed idea is written down** with the reason, and improved or joined with another before it is dropped.
- **Keep a copy that works** before changing something he likes.

When two wishes pull apart, use this order unless he says otherwise: nothing he likes gets worse, then accuracy, then
speed, then low usage. "Low usage" limits how you work; it never lowers the quality bar.

## The brief

Use the parts that matter. State each thing once. A small job needs only three lines: Goal, Done when, Report.

```
GOAL         One sentence: the result, not the method.
WHY          What it is for and who sees or uses it.
HIS WORDS    The part of his message that matters, quoted exactly.
CONTEXT      Facts the worker cannot guess: paths, versions, what was tried and failed, the standard to follow.
SCOPE        Change: ...   Leave alone: ...
DONE WHEN    Checks that can fail: a number, a test, a picture to compare.
ASSUMED      What he did not say and you chose, each with the reason.
LIMITS       Time or usage budget, test length, what needs a yes first.
STOP IF      When to come back instead of pushing on.
REPORT       What to send back, how long, where files go. Include what was not tested.
LIMITS AGAIN Every "don't", "only" and "leave it" of his, one line each: read in the middle of the work and before handing in.
```

Rules for writing it:
- **Use a code word where one fits** (`docs/memory/core/code-words.md`): it orders a whole process and asks for proof. Paste
  its steps into a brief for an agent that cannot open the file. The owner does not have to use them: you add them.
- **Write direct orders**, not "if you can" or "when possible". Rules worded with "if" are followed less.
- **Goal and limits, not a script.** Give steps only when the order matters. The worker chooses the way.
- **Give the reason with each rule.** "Short tests, because long ones block the Mac" also covers cases you did not list.
- **Say what to do**, not only what to avoid. Add a "leave alone" list when something nearby is easy to break.
- **His words stay in.** If your reading is wrong, the worker can still see what he said.
- **No shouting, no filler.** Capitals, "VERY IMPORTANT", threats, rewards and "you are a world-class expert" do not make
  the work more accurate, and can make an agent overdo it. A role is fine when it sets a viewpoint: "review as a beginner".
- **Look for conflicts** before sending: "perfect" with "fast", "don't change anything" with "improve it". Say which wins.
- **One job per worker.** Split only independent work. Two workers never edit the same file.
- End bigger briefs with: "Before you start, say whether you think this will work, how likely, and why. You may disagree."
  (The owner's rule, `docs/memory/core/supervision.md` rule 9.)
- A new wish that arrives mid-task goes in the next brief, unless it makes the current work pointless.

By worker: **Codex** wants goal, context, constraints, done-when, and a short prompt. **Gemini / Antigravity** wants long
material first and the request last, in direct wording. **Claude** wants the reason, and an explicit "change it" or "only
suggest"; tell it when not to start helpers of its own.

## His words, in professional terms

The most common ones. Longer lists by field (motion, design, game feel, sound, film, coding, agents, prompting, learning,
everyday talk, product, posting, project work, numbers, privacy) and his messages translated: `docs/memory/core/prompt-keywords.md`. Give each keyword a number.

A starting guess, not a dictionary. Use the precise term in the brief, keep his word beside it, and if two readings lead
to different work, check with a sample.

| He says | Usually means | Put in the brief as a check |
|---|---|---|
| **Any work** | | |
| perfect, professional | meets the written standard with no visible fault | name the standard; list its 3 to 5 checks |
| clean | fewer elements, aligned, no overlap or flicker | nothing overlaps; one focus per screen |
| so bad, still not good | one thing is bothering him; find it first | name the fault, show before and after |
| make it better / raise it to a 9 | improve the weakest measured part | score now, target, what moves it |
| sounds wrong, looks wrong | a real fault he cannot name yet | find it by measurement; give its time or place |
| don't guess | measure first, then give the cause | the number that shows the cause |
| make it in standard, record it | write the rule in its one home file | path and section |
| deep research | several independent sources, checked | sources listed, what could not be read |
| keep going, don't stop | work the queue alone, park what is blocked | stop rule, report when done |
| short tests | a quick check on a small sample | time limit in minutes |
| **Look and motion** | | |
| cramped, room to breathe | spacing: margin, padding, line height | gap in px before and after |
| smooth, 0 to 100 | easing (slow in, slow out), no dropped frames | curve, duration in ms, frame rate |
| too fast for the reader | time on screen is too short | seconds each item stays visible |
| distracting, more subtle | lower contrast, opacity or motion | opacity or distance, old and new |
| AI looking / premium | generic defaults / restrained palette, fine type | reference image, 2 options side by side |
| pull the user, hook | what is seen in the first second | frame 0 and the 1 s frame |
| eye path | visual hierarchy: what is seen 1st, 2nd, 3rd | the order, marked on a still |
| messed up on the phone | layout breaks at phone size or safe area | screenshot at phone size |
| **Sound and notes** | | |
| added notes | false positives (insertions) | count and times |
| missed notes | false negatives (deletions) | count and times |
| wrong note | pitch or octave error (substitution) | expected and heard, with the time |
| weird, squeaky, high | octave error, harmonic or click read as a note | the time, the spectrum there |
| hesitant, rushed, weird pause | note timing is uneven: gaps, late or early starts | timing error in ms, at which second |
| keep ringing (not room echo) | string sustain until that string is played again | decay length; no reverb added |
| up and down | alternating risha; fast repeats are a tremolo | strokes per second, one held note |
| **Film and video** | | |
| full quality | no visible loss from source to final file | resolution, frame rate, bitrate, quality score |
| noise (picture) | grain or compression blocks in dark areas | noise measured before and after |
| on beat, synced | cuts on the measured beats; sound matches picture | offset in ms or frames |
| the best part, the known part | the passage people recognise | start and end time, and why |

When he corrects a reading, add or fix the row here in the same task.

### Misheard words

He often dictates, and the phone writes a similar word. If a word makes no sense, say it aloud before you ask him.

| Written | Meant |
|---|---|
| water, watr | وتر, the string |
| OOD, ode, old | oud |
| white test | wide test |
| soft blocks, plugs | soft plucks, plucks |
| AirPass, air | The Ear Pass, The Ear |
| tremelo, temelo | tremolo |
| hib min tihib, hob men tehib | حب من تحب |

## What he already does well: keep it

He often says what a thing is for, asks for proof and numbers, asks to see options before deciding, gives a target score,
asks for a critic, asks for the worker's opinion, and asks for lessons to be written down. He gives the exact second where
something is wrong, and compares with a person: "imagine you are holding the oud". These are recognised good practice.
Carry them into the brief as WHY, DONE WHEN, samples, score, reviewer, opinion and REPORT, and quote the comparison.

What is most often missing: which exact version or file, where the result will be seen, what must not change, and what
"good" looks like. Look for these four first.

## Worked examples

**"i feel like there is still space under it needs to be shifter down a little , and top more room to breathe"**
- Goal: move the content block down so the empty space is balanced. Why: it is watched on a phone, under TikTok's buttons.
- Change: vertical position and top margin only. Leave alone: sizes, colours, order, animation.
- Done when: the top gap is larger, the bottom gap smaller, nothing enters the safe zones; before and after stills with
  the gaps in px.
- Ask him: nothing. Send the still.

**"nope still sounds bad , find the reason , dont keep guessing"**
- Goal: find the measured cause before changing anything. His words are the evidence that the last fix missed it.
- Context: which clip and version he heard, what the last fix changed, what was already ruled out.
- Done when: one cause is shown by a measurement at a given time in the clip, then one fix, then the same measurement.
- Ask him: only "around which second?", and only if the measurement finds nothing.

**"keep going and send me samples when a fix passes , dont do really long hours tests , i want these fixes in hours not days"**
- Goal: working fixes today. Limits: short tests. Stop if: a fix fails its check twice; log it and take the next one.
- Report: one sample per passed fix, notes alone, one line each. No questions.

## Before you send

- Is every ask in his message covered, answered or parked by name? Are "him" and "it" replaced by names?
- Could a worker who never saw the chat finish this?
- Can "done" fail? Is each guess labelled?
- Is anything in it that he did not ask for? Remove it.
- No private details in a brief that will be saved in this public repo.
- The four places where something slipped through in a test (2026-12-26; blind marks 140 of 160 without these lines, 151 with them, one small test with a weak model):
  - **Taken back:** "every thirty minutes, no wait, it depends": the first half is an order nowhere, not even beside the second. Write `Replaced: ... by ...`.
  - **Both ends of a "but":** "slow and warm, but not boring" is two requirements. The quiet end gets lost.
  - **Date, budget, where he will see it, when he may be asked:** each has its own line, not only in the quoted words.
  - **Your own numbers:** marked as yours, with his words beside them.
