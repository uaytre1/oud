---
authority: rule
status: live
---
# Code words: one word, one whole process

Borrowed from engineering and heavy industry, where one term means a fixed procedure that everybody knows. The owner, a
brief or any agent can use them. **A code word is an order: do every step under it, then give its proof line.** The word
without the proof line counts as not done. Combine them: "MOC the upload bar, HOLD POINT before release."

**The owner does not say these words.** He talks normally and the lead translates: the "Hears" line under each word lists how
he usually puts it. Never ask him to use a code word, and never make him read one without its plain meaning beside it.

How strict a line in a brief is (RFC 2119): **MUST** has no exceptions. **SHOULD** is done unless a stated reason is better.
**MAY** is free choice. Use MUST for few things, only where breaking it does real harm.

**Which word, when, and when not:** `docs/memory/core/word-map.md`, in layers. The steps of one word, with its ways inside:
`python3 tools/guard/word_guess.py show "<WORD>"`.

## Words nobody says: the agent starts them itself

The owner never asks for these. When the situation is there, do them and name them in the "Running:" line. Where the steps in
`tools/guard/agent-protocols.md` ask for new files (prd.json, progress.txt, HANDOFF.md), use the files this project already has.

| When this happens | Do |
|---|---|
| work must be repeated until good, and a number judges it (the exam, speed) | RATCHET, with our bar: more than 2 notes better, no song worse, no more invented notes |
| ... and the eye or ear judges it (a screen, a sound) | GAUNTLET LOOP |
| ... and it is a list of separate jobs, too long for one chat | RALPH LOOP: one job, one commit, state on disk |
| ... whichever loop it is | write it in the "Running:" line, on the night page as `Loop: <word>, round <n>, next step <...>`, and follow its steps strictly, in order, until its own stop rule |
| ... and a written rule judges it (a text, a checklist) | EVALUATOR-OPTIMIZER, at most 3 rounds |
| you are about to build a screen, a helper or a tool | CHECK FIRST: search the index, the app and `docs/memory/core/decisions.md`; use or mend what exists |
| you notice another fault or idea in the middle of a job | PARK IT: on the one list, not into this job; go on |
| you say what two sources agree on | also ask: what does not match? |
| the same thing failed 3 times | DOOM LOOP: stop that way, write it in the failed list, take another way or the next job |
| a number went up on the material it was built on | OVERFIT CHECK |
| you are about to say "done" | PROOF OF WORK |
| a screen was changed | VISUAL FEEDBACK LOOP: phone size, the busiest screen |
| a job has more than about 5 steps | RECITATION: keep the list in the job's own Markdown file and tick it |
| the chat is more than half full and work goes on | write the state down now: done, half done (branch, commit), next exact step |
| the chat was shortened, the next job is different, or a night or review is next | FRESH CHAT CHECK; if yes, HANDOVER first, then one line for him to paste |
| something big was finished | FRESH-EYES REVIEW by an agent that did not build it |

## More ways he says it

Extra phrases for any word, also those of `tools/guard/agent-protocols.md` (that file stays as he gave it). `*` is up to 3 words, `(a|b)` a choice.
On the sensitive side on purpose (owner, 2026-12-25), learned from his 1,422 past messages. They are hints: the agent's own reading of what he means
comes first. A phrase for a word inside a door leads to the door. When a guess was wrong, change it here.

Also gauntlet loop: keep going until, keep (doing|working|fixing) * until, really really good, make (it|them|this) * (perfect|amazing), (should|to) be perfect, get it perfect, (9|10|9 10) at least, reach at least, as good as it can, looping, loop it, work harder, much better, really (good|polished) and, a target of, to 95
Also interview first: ask me (questions|in detail|what i want|about it|more), interview me, question me, asking me what i want
Also reference hunt: (dont|not|didnt) (like|liking|love|happy with|feeling) * (design|page|screen|look|looks|layout|colors|ui|app), (design|page|screen|layout|look|ui) * (bad|ugly|boring|off|wrong|weird|cheap|average|not good|isnt good), (looks|look) (bad|off|weird|average), hate * (design|page|screen|look), not good enough, (make|making) (it|this|the app|the page|the design|the ui) * (nicer|cleaner|prettier|beautiful|professional|high end), look (nicer|better|professional|more professional), looks (ugly|boring|cheap|basic), better (design|designs), design * better, (successful|other|professional|famous) (apps|companies), research * (apps|companies|design), no idea what i want, dont know what i want, dont know how it should look, go wow, (suggest|show) me (stuff|a better|ideas), (search|look at|find) * (design|popular|apps|videos|examples|tools), more impressive, a better (dashboard|page|look)
Also rca: still wrong, wrong again, why does (it|this) keep, why is (it|this|there|the|still), why (do|does|did|are|is) (they|it|the|you), whats the (problem|issue|cause), (find|find out) * (cause|reason|problem|why), (keeps|keep) happening, (didnt|doesnt|does not|dont|isnt|not|arent) (work|working|really working|move|moving|show|showing|sound|listen|load|loading|open|opening|going), isnt * (working|moving|showing|going), (gets|got|its) stuck, messed up, laggy, glitchy, misfire, idk why, can you see why, wrong with, why did you, why didnt you, the general cause, weird (pause|pauses), causing, i want this fixed, stops (hearing|listening|working), (wasnt|isnt) (picking|really|there), there is a pause, didnt receive, fixes for the problems, studying the cause
Also error analysis: more accurate, (be|is|are) accurate, the accuracy, the percentage, (raise|increase|improve) * (number|score|percent|accuracy|notes|results|upload), (number|score) up, to (80|85|90|95|96) (percent|correct), wrong notes, notes * wrong, (missed|missing|misses|extra|added|unsure) * (note|notes|stroke|strokes|pluck|plucks), notes it misses, (fast|soft|quick|faster|softer) (notes|plucks|picks|piece), tremolo * (wrong|bad|better|good|missing|missed), (fix|detect|find) * tremolo, sounds (wrong|weird|off), sounding (wrong|weird|off), sound (right|wrong|weird), notes (right|correct|are correct), (better|improve) * (detection|results|upload|names), (results|detection|names) better, right maqam, maqam (fix|wrong), match the notes, keep improving, at least * (percent|85|90|95), (fix|the) uploads, all wrong, everything right, real or fake, numbers going up, breakthroughs, octave, (fast|faster) (parts|strokes), out of the maqam, sound accurate
Also night shift: ill * sleep, ill sleep, go sleep, go to sleep, (going to|gonna|gonna go) sleep, im asleep, keep sleeping, off to bed, go to bed, good night, goodnight, all night, for the night, night run, when i sleep, while im asleep, until i wake up, before i wake up, by morning, ill go, (dont|not) wait for (me|my), keep working, dont stop, when * usage * (reset|resets|comes), after it (resets|reset), usage finishes, ready for the morning, when i wake up, ill be out, im out
Also fresh chat check: (start|open|make|do) * (fresh|new) * chat, fresh * chat, another chat, chat is (full|long), did you forget, you (forgot|keep forgetting), will forget, forget the stuff, doesnt forget, lose * (context|memory), run out of context, losing memory, start a fresh
Also handover: (new|another|other) (ai|agent) * (understand|knows|know|take over), (give|send|write|make) * prompt, full prompt, everything (he|it|they|you) needs, (tell|give) the lead, switching all, the log of all, send * to (opus|codex|chatgpt|fable|claude), every detail, one prompt for, dont lose progress, update codex, tell it what
Also doom loop: again and again, over and over, still not fixed, (its|is) still (there|here|missing|happening), you didnt fix, i already told you, same (mistake|problem|issue|bug), keep (doing|making) the same, its wrong i told you
Also proof of work: is it (done|finished|fixed), did you (test|finish|fix|do|make sure|actually), does it work, make sure it works, are you (sure|doing that), you sure, not sure if you, (not seeing|dont see) any, used the latest, passed your, did you (check|answer|fix), check if (its|it is|im), can you make sure, make sure and check, you assumed, find if you missed
Also fresh eyes: check (everything|what it did|the whole app|the app|its work|their work|his work), review (the app|everything|its work|the work|it all), critique, critiques, anything wrong with, (another|other) ai, (tell|let) * (another|other) (ai|agent) * (check|review), please review, start the review, look through its work, ask (a|the|another) critic
Also bisect: worked (yesterday|before|fine), it was working, stopped working, (was|used to be) (fine|good|better), before * it worked, (made|got) * worse, original * better, is (ruined|worse) now, (sounds|its|it is) * (worse|much worse), its not better
Also distill: too much (stuff|on|lines|text|scrolling|going on), so much (stuff|text|scrolling), too (busy|cramped|crowded|messy|small|big|many), (so|looks|look|is) (cramped|crowded|messy|cluttered|boring), cluttered, more space, room to breathe, (smaller|bigger) (letters|text|buttons|icons), (should|to) be simpler, cramped, too (fast|zoomed), (want|much|make it) cleaner, more subtle, smoother, unused space
Also moc: be careful with, dont (change|touch) the, keep the rest, without (changing|ruining|breaking), (doesnt|not|wont|dont|didnt) (ruin|ruins|break|mess), keep a copy, current one is * best, shouldnt change, (able to|can) (revert|go back|come back), copies of the older, never ruin, untouched, i like * now, i approved
Also baseline: is it (better|perfect|good), did it (improve|get better), do you think its, how good is it, (how much|whats) * (score|scoring|percent), (tell|give) * score, if anything improved, (is|are) there numbers, benchmark, (need|needs|want) * (measurement|reliable test), way to measure, compare it
Also punch list: (to do|todo) list, list me, list (all|them|the|these) * (problems|bugs|issues|stuff|things|fixes), (what|whats|things|songs|stuff) * (left|remaining|remains), what else to fix, what are the problems, being worked, list stuff, a couple of flaws, done from my list
Also witness point: (send|show) (me|them) * (sample|samples|video|videos|screenshot|picture|pictures|song|songs|sheet|audio|link|chat|website|notes), send me here, (let me|want to|i need to|me to) (hear|listen), (need|want|hear|new) * samples, show me (how|the|a|an), send me an example, make a sample, send (the|them) * (here|versions)
Also hold point: ask me first, let me (choose|pick|judge|decide|check), so i can (judge|choose|pick|decide), ill (choose|pick|tell you which), (propose|suggest) * ideas, i need to check, before you (push|publish|post), until i say, answer my questions first, before doing anything, before you (change|do|start), (give|show) me the * options, tell it not to, any confirmation
Also lessons learned: (failed|fail) * (written|recorded|idea|ideas|record), as failed, (ideas|them|they) * ditched, ditch them, from now on, i keep telling you, told you not, dont (assume|guess), (add|write) * (rule|rules), always remember, fixed this before, should be written, should be recorded, (record|save|write) (this|these|their|all) * (file|files|standard|notes|too), add it to the (wish|list), a standard for, you dont forget them, develop (them|ideas)
Also as built: (update|clean|organize|organizing|sort) * (index|indexing|folder|folders|files|log|logs), index * clean, name the old, remove the ones, the old ones, should be labeled, arent misleading, record all of
Also toolbox talk: (tell|explain|make) * (understand|whats happening|happening), whats (happening|your plan|the plan|going on), what is happening, what are you (doing|fixing|working on), just explain, explain (simply|it|this|to me), give me an update, any updates, please explain, reply * simply, what will you work on, so what (got|did), what changed
Also morning report: im back, whats done, in the morning, what happened overnight, i woke up, when i wake up tomorrow
Also ncr: (follow|follows|following|read|reading|using|as per|per) * (standard|standards), make sure (all|that all) the (agents|workers|helpers)
Also stop work: stop (everything|the work|working|now|them|him), pause (them|it|everything|the), directly stop
Also scope freeze: (dont|no) * (start|add) * new, no more ideas, wrap (up|it up), finish (them|everything|these) * first, one at a time, work on one thing, finish what, list finished
Also simops: (mess|messes) * each other, same files, (dont|not) overlap, ruin * each other, coordinate with

## Before the work

### TOOLBOX TALK
Say: toolbox talk
Hears: did you get everything, what will happen, what will you do, tell me what you understood
1. State the job in one sentence, in plain words.
2. State the plan in at most 3 lines and the biggest risk in 1 line.
3. Give the odds that it works, and why.
4. Start. This is information, not a question.

PROOF: `TOOLBOX TALK: job ..., risk ..., odds ...%`

### NEW FEATURE
Say: new feature
Hears: a new feature, new (feature|features|tool|option|button), (want|like) to implement, add * (feature|option|button|tool), (suggest|suggesting) * features, make an option, (perfect|good|great) idea, be able to * (app|website), i have an idea
He has an idea for the app. Nothing is built before both see the same thing.
1. Look first: does the app have it already, was it tried or turned down (the app itself, `docs/memory/core/decisions.md`, `TODO.md`)? Say so before anything else.
2. Read it back in 2 or 3 plain sentences: what he wants, why, and what you are guessing. A "maybe" is an idea, not an order.
3. Ask in detail (INTERVIEW FIRST, our way): one question at a time, each with 2 or 3 choices and the one you would take, so that "yes" is
   enough. Go on until these are clear: what the player does and sees, step by step; where it lives in the app; what "good" looks like; what
   must stay as it is; what the first small version leaves out. Never ask what the files can answer.
4. "You decide" or "just build it": take your own recommendations and say which. He sleeps or is away: ask nothing, write the questions
   with your recommendations on the night page, and go on with other work.
5. Give him the short list of what was decided. After his yes it goes into `TODO.md`.
6. Build the smallest version that can be tried, behind a switch that is off. Test it, look at it in phone size, show him. It goes live after his yes.

PROOF: `NEW FEATURE: had already ..., decided ..., first version ..., tested ..., left out ...`

### REFERENCE HUNT
Say: reference hunt
Hears: find the reference, find the references, find references, find a reference, look for references, search for references, have a reference, dont have an idea, want it to be better, make the ui better, make the design better, make it look better
For a screen he does not like, or wants better, when he cannot say how. The agent finds the examples, he only says which one he likes.
0. Was the screen changed lately? Show it beside the one before and ask if the old one was better: going back is the cheapest mend. Did he say
   what is wrong (crowded, plain, too small)? Then DIRECTIONAL VERBS, that one thing only. Neither: go on here.
1. Name the ONE screen and what the player does there. If he did not name it, pick the one that hurts most and say why.
2. Look in the team's private folder of saved app pictures first (in the team folder: Support, State, design-references, its README says what to borrow), then find more real, well-known apps that do the same job. No concept pictures. Save new ones there.
3. Show him 3 side by side, each with one plain line: what we would borrow. Recommend one. Change nothing yet.
4. Ask one question: which one do you like, or none? At night: leave the 3 for the morning and go on with other work.
5. After his choice: change that one screen, keep what he already likes, show before and after at phone size.

PROOF: `REFERENCE HUNT: screen ..., shown ..., he chose ..., changed ...`

### GAUNTLET LOOP
Say: gauntlet loop, gauntlet
Hears: until its perfect, until it is perfect, until it gets it perfect, until its really good, keep looping, do these loops, beat a real app, as good as a real app
Our version of the one in `tools/guard/agent-protocols.md`: it does not wait for him between rounds, and it always ends.
1. Name what it is measured against, and take the BASELINE (number or picture) before the first change: a screen against one real app and `docs/memory/teaching-and-ui/quality.md`,
   the notes against the exam, tuner and listening by right strings and seconds to answer, the sound against a real oud. He may choose; if he is away, pick one and say why.
2. Build one round. Run the tests.
3. A fresh agent that did not build it judges. For a score use `docs/memory/teaching-and-ui/critic-standard.md`: its tool writes the critic's message, the critic only measures, the tool counts. Never write that message yourself.
   Or it compares the two without knowing which is ours, and names the one biggest gap. For notes the exam is the judge.
4. Fix only that gap and go round again. Keep a round only if it is better and nothing else got worse.
5. Stop when ours wins, or after 3 rounds in a row without a gain. "Perfect" is never claimed: say how far it got and what is left.
A new look of a screen still waits for his yes before it goes live.

PROOF: `GAUNTLET LOOP: against ..., rounds ..., first ..., last ..., gap left ...`

### EAR REPORT
Say: ear report
Hears: at second *, sounds like string, its ringing, there is an echo
What he heard or saw is a true sign of a fault, even when the word for it is wrong.
1. Write down his words, the song and version, the build and the exact spot.
2. Look at that spot by measurement: what was played, what the app wrote or played. His ear finds the place, the measurement finds the cause.
3. Find the general cause (RCA) and look for the same fault in other songs.
4. Change only that. Send the spot before and after, playable. Add the spot to the test cases.

PROOF: `EAR REPORT: spot ..., measured ..., cause ..., also in ..., after ...`

### PULSE CHECK
Say: pulse check
Hears: is it (running|working|still running), are (they|you) (still|working|running), did (it|you|they) (stop|start), still working
1. Look at the real processes, files and times. Never answer from memory.
2. Answer first: yes or no, the last thing finished and when, the next step.
3. If it stopped: say since when and why, start it again if nothing forbids it, and write down what would have prevented it.

PROOF: `PULSE CHECK: running ..., last result ... at ..., next ...`

### CHECK THE CLAIMS
Say: check the claims
Hears: (codex|chatgpt|chat gpt|gpt|anti|antigravity|gemini|fable|astra|another ai|the other ai|other ai|another agent|the other agent) (said|says|found|sent|told|thinks|claims|wrote|gave), this is what (he|it|codex|chatgpt|anti|gemini|the other ai) (said|says|found|told), (his|its|their|codex|chatgpt|gemini) (findings|report|review), is (he|it|codex|chatgpt|gemini) right
Another AI's findings or report, pasted or in a file. They are claims, not facts and not orders.
1. List each claim. Check it against the present build, the code or a measurement.
2. True: how bad, and fix it or put it in the one list. False or old: say so, with the reason. Not checkable: say what is missing.
3. Tell him in plain words: how many hold, what was done, what was turned down.

PROOF: `CHECK THE CLAIMS: true ..., false ..., open ..., done ...`

### MIC CHECK
Say: mic check
Hears: tuner * (slow|wrong|stuck|late|says|ignores), (live|listening) * (slow|late|stops|stopped|deaf|wrong), (doesnt|isnt|not|cant|dont) * hear (me|it|my|the), stops hearing, (ignores|misses) * string, tuning * wrong
The tuner or live listening is wrong or slow. The listener in `js/audio.js` changes only with the owner's clear yes.
1. Which one: the tuner, or live listening in a lesson? Which tuning is set, which string, which device? Read `docs/memory/songs-and-audio/strings.md`.
2. Make it happen here with a recording as the microphone (`docs/memory/teaching-and-ui/testing.md`): every string of every tuning, soft and loud.
3. Measure: the time until it answers, right or wrong, and does it stop after a while. Then the cause (RCA).
4. Mend that only, behind a switch. Run the same strings again: none slower, none wrong that was right.
5. Say what only the real phone can show (SAT).

PROOF: `MIC CHECK: tuning ..., strings right ... of ..., answers in ... ms, before ..., not tested on the phone: ...`

### SONG CHECK
Say: song check
Hears: add (the|this|a|these) song, add * songs, (simple|easy|easier|beginner) (version|mode), is (the|this) song * (right|correct|ready), melody * (right|wrong|correct)
Add a song, make its simple version, or prove one is right.
1. Do we have it already, or was it tried? Look in `docs/memory/songs-and-audio/songs.md`.
2. Follow `docs/memory/songs-and-audio/song-standard.md`, one recording per version, and pass its gate. A high score is not proof.
3. Compare with a second source that does not know ours: another player or a sheet. Ask what does NOT match, and look at each place.
4. Simple version: the same song in short lines, only real decoration taken out.
5. The owner hears it before it is called ready.

PROOF: `SONG CHECK: source ..., second source ..., did not match ..., gate ..., heard by the owner: ...`

### ANSWER CHECK
Say: answer check
Hears: (answer|answers) * (wrong|sheet|key), (marks|labels|sheet|test) * (is|are|may be|might be|maybe) wrong, wrong (sheet|answers|marks|labels)
Maybe the answer sheet or the test is wrong, not the app. A night of tuning towards a wrong answer is lost.
1. Take the places where the app and the sheet disagree. Hide which one said what.
2. Judge each place by the sound and by a method that knows neither: right A, right B, both possible, cannot tell.
3. Ask what does not match between the sources, not only what does.
4. Sheet wrong: keep the old one, write the correction with its proof, and score again, old and new sheet side by side.
5. Never change an answer because it makes the score better. Closed test material stays closed.

PROOF: `ANSWER CHECK: looked at ..., sheet wrong ..., app wrong ..., cannot tell ..., score old sheet ... new sheet ...`

### BASELINE
Say: baseline
Hears: how much out of, whats the score, what is the score, before and after, is it better now, how accurate
1. Measure the present state with a check that can be run again in the same way.
2. Save the number, the version and the exact command or clip.
3. Run the same check after the work, and report both numbers, also when the new one is worse.

PROOF: `BASELINE: before ..., after ..., same check ..., version ...`

### PERMIT
Say: PERMIT, permit to work
Needed for anything public, paid, permanent, or for a long test. Earlier permits do not carry over.
1. State what will be done, to what, and for how long.
2. State what could go wrong and how it is undone, or that it cannot be undone.
3. Ask for a yes in its own line. Wait for it.
4. Do only what the permit says. Report when it is finished and the permit is closed.

PROOF: `PERMIT: yes given on (date) for ..., closed`

## Changing and fixing

### MOC
Say: MOC, management of change
Hears: dont ruin it, dont ruin anything, not ruin anything, without ruining, dont mess it, not mess it, not mess up, keep it like this, i like it but, make sure it doesnt break
For anything the owner approved or that already works.
1. Write what it is now, what it becomes, and the reason.
2. List what else it touches: files, songs, screens, standards, other agents' work.
3. Keep the working version, and write the one step that brings it back. Keep it until the owner has accepted the new one.
4. Change only that. Compare before and after with the same check or picture.
5. Update the standard that describes it, and tell every agent whose work it touches.

PROOF: `MOC: now ... -> new ..., touches ..., way back ..., standard updated ...`

### RCA
Say: RCA, root cause
Hears: find the reason, find why, find out why, whats the cause, dont keep guessing, dont guess, no guessing, not by guessing, why is it happening, doesnt happen again
1. Reproduce the fault, and save the shortest case that shows it.
2. Measure. List the possible causes and what each one would look like in the data.
3. Ask "why" until the answer is something that can be changed.
4. Prove it: remove the cause and the fault goes, put it back and the fault returns.
5. Fix the cause, then check other songs, screens or clips for the same fault.
6. Add a check that would have caught it.

PROOF: `RCA: cause ..., proven by ..., fixed in ..., also checked ..., new check ...`

### ERROR ANALYSIS
Say: error analysis
Hears: why is it stuck, why is the score not going up
Before any new idea for a score that stands still. From saved results: no new code, no new readings. Never from the held-out set.
1. Check the truth first: does the answer sheet belong to this very performance? Sheet and scorer faults are their own group.
2. Take every mistake, or a random 50 when there are more. One main cause each, marked measured, likely or unknown.
3. Name the step of the program where it went wrong: compare the result before and after each step.
4. Group the causes and count them, biggest first, each with the most it could give, out of which total, and what was tried before.
5. Work on the biggest group the app can fix. Name the smallest test that decides it.

PROOF: `ERROR ANALYSIS: ... mistakes, biggest group ... (...), at most ... of ..., test ...`

### ROLLBACK
Say: rollback, roll back
Hears: go back to the (old|last|previous|older) (version|one|design), put it back, back how it was, (give|get|bring) * back * (version|old|one), (revert|undo) (it|this|that|to), the old one was better
1. Name the last good version and what goes away with it. If only one part is bad, take back only that part or switch it off.
2. Save the present one first. Nothing is thrown away.
3. Go back in one step, open it, check that it works. Publish it when the bad one is live.
4. Then look for the reason (RCA), so the good part of the new one can come again.

PROOF: `ROLLBACK: from ... to ..., kept ..., checked ..., reason ...`

### NCR
Say: NCR, non-conformance
Hears: not in standard, not as per standard, against the standard, not following the standard, not the standard
Something does not meet a written standard.
1. Name the standard and the line it breaks.
2. Show the evidence: number, picture or time.
3. Decide: correct it, redo it, or ask the owner to accept it as it is. Never hide it.
4. Close it only after the same check passes.

PROOF: `NCR: breaks (standard, line), evidence ..., decision ..., closed yes / no`

### STOP WORK
Say: STOP WORK
Hears: stop all work, tell them to stop, tell him to stop, its getting worse
Any agent may call it, with no permission: results get worse, two agents clash, or the work leaves its scope.
1. Stop the work. Start nothing new.
2. Leave everything in a safe state: the last good version live, nothing half saved.
3. Report what happened, what is safe, and what is needed to start again.
4. Start again only after the cause is dealt with.

PROOF: `STOP WORK: reason ..., safe state ..., needed to restart ...`

## Checking

### HOLD POINT
Say: hold point
Hears: before committing, before comitting, show me before, show me first, let me see first, wait for my, until i approve, get my approval, dont push, not push
1. Finish the part before the hold point completely.
2. Show the result: the sample, picture or number.
3. Ask for the yes in one line, then stop this job and wait. Silence is not a yes. Other jobs go on.

PROOF: `HOLD POINT: shown ..., released by owner on ...`

### WITNESS POINT
Say: witness point
Hears: send me samples, send me sample, send me a sample, send sample, show me samples
1. Show the result and say what comes next.
2. Carry on without waiting. Keep the step easy to undo until he has seen it.

PROOF: `WITNESS POINT: shown ..., continued with ...`

### FAT
Say: FAT, factory test
Hears: run a test, test it (here|yourself|first)
The test on our own machine, before it reaches the real place.
1. List the pass marks before testing.
2. Test on this Mac: each mark gets pass or fail, with its number.
3. Any fail goes on the PUNCH LIST.

PROOF: `FAT: ... of ... passed, failed: ...`

### SAT
Say: SAT, site test
Hears: on my phone, on my iphone, on my ipad, on the ipad
The test in the real place: his phone, the live site, the real app.
1. Test the live thing with the same pass marks as the FAT.
2. Give the owner the one or two steps only he can do, in plain words.
3. Report "not done" for every mark nobody has tested there. A browser on the Mac is not a SAT.

PROOF: `SAT: on (device), ... of ... passed, not done: ...`

### PUNCH LIST
Say: punch list
Hears: whats left, whats remaining, what is remaining, list the problems, still needs to be, whats on the list, whats still
1. Go through the whole thing and list every open fault, with its place.
2. Mark each A or B. A: must be fixed before release. B: can follow after.
3. Give each one an owner and close them one by one, each with its check.
4. No release with an open A.

PROOF: `PUNCH LIST: A ... open, B ... open, closed today ...`

### GO / NO-GO
Say: go/no-go, go / no-go
Hears: should i post, is it ready, ready to post, ready to ship, can we publish, should we publish
1. Check: FAT passed, no open A, way back ready, standard and log updated, `docs/memory/core/release.md` followed.
2. Any "no" means NO-GO, with the reason.
3. GO still needs a PERMIT when the owner has not already allowed this release.

PROOF: `GO / NO-GO: GO or NO-GO, because ...`

### PUBLISH
Say: publish this, publish it
Hears: push (it|this|that|them|to main|everything), (put|make|get) (it|this|them) (live|online|out), release it, go live with, ship it
They want it live. It goes out only when it is tested.
1. FAT passed on this very version? If not, test first. A new look that the owner has not seen: HOLD POINT.
2. Follow `docs/memory/core/release.md`: one thing per version, the same new number in every place, a way back saved.
3. Push, then open the public page and check the number and the changed thing there.
4. Tell the owner by NTFY exactly what changed, in one or two plain sentences.
5. SYNC IPHONE when that copy is not on hold. Log it.

PROOF: `PUBLISH: version ..., changed ..., tested ..., seen live at ..., way back ..., told by NTFY ...`

### SYNC IPHONE
Say: sync iphone, xcode sync
Hears: (to|into|in|on) xcode, xcode * (too|also|version|copy), iphone (app|version) * (too|also|update), (update|sync) * (xcode|iphone app|ios)
1. Is the iPhone copy on hold, and is the owner's and Claude's yes there? The newest order in the team's standing orders says so. On hold: say it, stop here.
2. Only a version that is live and tested on the web. Tag and backup in the iPhone copy first.
3. Run its `sync.sh` from this checkout (`docs/memory/core/release.md`, step 7). Its own extra features stay.
4. Build it and open it in the simulator: the changed thing works, nothing is missing.
5. Putting it on a phone or in the App Store is a separate yes.

PROOF: `SYNC IPHONE: web version ..., backup ..., built ..., seen ..., not tested ...`

## Running the team

### SCOPE FREEZE
Say: scope freeze, freeze the scope
Hears: just finish, finish it, no new features, no new ideas
1. List what is in the job. Nothing is added from now on.
2. New ideas go to `TODO.md` with one line each.
3. Finish, check and close what is in.

PROOF: `SCOPE FREEZE: in ..., parked ..., finished ...`

### SIMOPS
Say: SIMOPS, simultaneous operations
Hears: over each other, each others work, ruin each other, on the same stuff, overlapping
1. List every agent working now, its job and its files.
2. Find overlaps. Two jobs on one file: one waits.
3. Name who merges and in which order.
4. Update the list when a job starts or ends.

PROOF: `SIMOPS: ... agents, overlaps ..., merge order ...`

### HANDOVER
Say: handover, hand over, handoff, hand off
Hears: fresh chat, new chat, fresh session, new session, imagine its you
Write for someone who knows nothing.
1. State what is live, what is half done, what is broken, and what must not be touched.
2. Give the owner's standing wishes, the next exact step, and the files to read in order.
3. List what was tried and failed, with the reason.
4. The receiver reads it and says back in 5 lines: state, next step, risks, rules, questions.
5. The giver corrects the 5 lines. Only then is it handed over.

PROOF: `HANDOVER: file ..., said back by ..., corrections ...`

### NIGHT SHIFT
Say: night shift, night run, AFK
Hears: im going to sleep, going to bed, while i sleep, overnight
Ours, in place of the one in `tools/guard/agent-protocols.md`. The `/overnight` routine and the newest standing orders lead.
His going to sleep is the whole order: set it up without asking. It ends an older pause.
0. (a) The page HANDOVER/TONIGHT.md, written with Edit or Write (that chat runs the night): `Status: ON`, goals as `- [ ]` lines, publish yes or
   no, screens to repair, usage stops, helpers, "Where I am". A page with `Status: READY` is used. No goals given: newest handover and `TODO.md`.
   (b) Mac kept awake; say if it is not charging. (c) Two wake-ups an hour: "Night check: read HANDOVER/TONIGHT.md and go on".
   (d) In the good-night reply at most 3 yes or no questions that free the biggest finished or blocked work, with your advice. Never wait.
1. After every step update the page: done, half done (branch, commit), next step. Last goal, never ticked: REFINE ROUNDS (fresh critic, worst
   fault, mend, compare, keep only what is better). `Status: OFF` only when he says stop. Every change: own build, restore tag, on/off switch.
   Every job: CHECK FIRST, BASELINE, its method, LOOP, FAT, PROOF OF WORK, PUBLISH or ROLLBACK, page. Copy this line onto a new page.
2. THE MIX. First ONE BIG THING he will see or hear in the morning ("I was imagining very big updates and very nice stuff"): half of the night, one
   helper on it all night; new look or feature: whole, switch OFF, shown as a film or pictures. Then what is nearly ready, by ERROR ANALYSIS. No area gets more than a third of the builds; do not chase a score that one rule holds down. Every night: a critic for SCREENS
   and one busy screen refined (6). Before a usage pause (85 %) start long Mac-only tests, so that no pause is empty.
3. A gain counts above 2 notes, no song worse, no more invented notes, on recordings it was not built on.
4. After 3 failed tries: save the branch, write it in the failed list, next task.
5. PERMIT, HOLD POINT, "wait for the owner": park it with your advice, go on elsewhere.
6. Screens: repairs and refining of the look he knows, at phone size. A really new look: switch OFF, pictures for the morning.
7. No new kinds of files. The report: first at most 3 things he will notice, then what he asked for that did NOT move and why; the rest counted.

PROOF: `NIGHT SHIFT: live ..., score before ... after ..., failed ..., parked for the owner ..., not tested ...`

### AS-BUILT
Say: as-built, as built
Hears: update the files, update the docs, is this the latest version, are these the latest versions, is it up to date, is it updated
1. Compare the documents with what really exists now.
2. Correct the documents to match. Remove what is no longer true.
3. Where reality is the wrong one, raise an NCR instead.

PROOF: `AS-BUILT: checked ..., corrected ..., NCR raised ...`

### LESSONS LEARNED
Say: lessons learned
Hears: failed attempts, failed ideas, dont try again, what failed, ideas dont get ditched, remember this
1. Write what worked and what failed, each with its reason and number.
2. Say what would make a failed idea worth trying again.
3. Put each lesson in its one home: a standard, `docs/memory/core/decisions.md`, or a new check.

PROOF: `LESSONS LEARNED: ... added to ...`

## How far this can be trusted

Agents do not follow a written file every time: in one study they missed logging instructions 67% of the time, and in
another, rules worded as "if ..." were followed less than direct orders. So three layers are used: the steps are direct
orders, the proof line shows a skipped step, and in Claude sessions `tools/guard/agent_guard.py` puts the steps in front of
the agent when the owner uses the word. What can be checked by a program belongs in a check, not in a sentence.

Tried once (2026-12-15): a fresh agent did a small practice job with six of the words. It did the steps, gave the proof
lines, kept the old version and deleted nothing; its files were checked. Not tried yet: Codex, Antigravity, a big job.

Choosing the word (2026-12-25, after the layers; messages the detector had not learned). Judged blind, 70 of the owner's real messages: old system 52 right,
15 partly, 3 wrong; layers 64 right, 6 partly, 0 wrong. Left alone when nothing was asked: 8 of 13 before, 12 of 13 now. Invented hard messages with several wishes: 67 of 96
before, 96 of 96 now (part of them ask for words the old system did not have); a set written to break it: 32 of 40 before, 40 of 40 now, also with a cheaper model.
Invented messages are easier than real ones, so expect about 9 in 10. One practice job with six wishes was done in the right order and published nothing.
Sets, scorers and the messages kept apart are private, in the team folder (Support/State/words). Never teach them; 80 of the kept messages were not used yet.

More phrases, tried and thrown out (2026-12-26). 23 taken from learned messages where a wish went unheard: there 499 of 798 heard before, 545 after; on the 150 messages kept apart only 59 of 99
before, 63 after, with 7 more wrong names. Over 100 plausible ones made up: a made-up test rose from 1 to 20 of 22, the real messages by nothing. The agent's own reading was right in 29 of 30 invented
messages with and without them, also with a cheap model. So the phrase lists are full enough: add one only when a real message was misunderstood, and check it on messages it did not come from.
All 150 kept messages have now been counted (never read, never taught).

Adding a word: where it goes is in `docs/memory/core/word-map.md`. Only for a process he has asked for at least three times. Keep it under 7 steps and end it with a proof line.

Sources: RFC 2119 https://www.rfc-editor.org/rfc/rfc2119 ; management of change and pre-startup review, OSHA 1910.119
https://www.law.cornell.edu/cfr/text/29/1910.119 ; permit to work, HSE
https://www.hse.gov.uk/humanfactors/topics/ptw.htm ; hold and witness points
https://help.aconex.com/implementation/hold-point--witness-point/ (through search) ; punch list
https://en.wikipedia.org/wiki/Punch_list ; whether agents follow rules https://arxiv.org/abs/2604.09409 ,
https://arxiv.org/abs/2611.04367 , https://arxiv.org/abs/2611.13709 . The other terms follow common industry use. All steps
are adapted to software and music work; they are not safety procedures for a real site.
