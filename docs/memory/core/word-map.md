---
authority: rule
status: live
---
# The word map: which word, when, and when not

Every word has one home here. The steps stay where they are: our own in `docs/memory/core/code-words.md` (they win), the others in
`tools/guard/agent-protocols.md`. The owner talks normally and never needs these names.

1. **The front door.** Only these are matched against what the owner says. Short on purpose: a long list makes the choice worse.
2. **Inside.** Ways of working behind a door word. The agent picks one after it chose the door; the owner's phrases for them lead to the door.
3. **When stuck.** The agent may take one itself when the normal way fails. Never matched against normal talk, only when said by name.

What the agent starts by itself (nobody says it) is the table "Words nobody says" in `docs/memory/core/code-words.md`.

## How to choose
1. Split the message. Which parts ask for work, and which are thanks, an ok, a feeling, or a quick question you can simply answer?
2. Only thanks, ok, small talk or a quick question: "nothing special". An ok to something you proposed means: go on with that.
3. For each part with work: what would they be happy with at the end? Take the door whose "Use when" says that, then read its "Not when".
4. Several parts, several words: up to 3, in the order you will do them. Stop and hold first, then what is broken, then what is new, then
   checking, then publishing, then the night or the handover. More than 3 jobs: write them all in the list, name the first ones.
5. Two doors fit one part: take the narrower one (a place in the sound beats "something is broken"; the tuner beats "notes are wrong").
6. A real request that fits no door: do it, and say "nothing special". Do not bend a word to fit.

## Telling the owner (2026-12-25: "so that I can actually know these words")
First line of the reply: `Running: Rollback + RCA`. Under it one short line for every word really used, also the ways inside: `- **Rollback**: what it does, for this job`.
Everyday words, under 20 each. The explanation stands in the last column, a word inside a door has it in its own table; fit it to the job. A way inside that is
chosen later joins the list in the next reply. Same words as in the reply before: only the first line, `Running: still Rollback + RCA`. Nothing runs: only `Running: nothing special`.

## Adding a word later
Write its section with a `Say:` line in `docs/memory/core/code-words.md`, then one line here, with a plain explanation. New words go inside a door. A new door only when the owner
keeps asking for something no door covers; give it a "Not when" and add it to the "Not when" of its neighbours. The unit test fails when a word
has no home, two homes, or a door has no "Not when".

## 1. The front door

| Word | Use when | Not when | At night | What it does, as you tell the owner |
|---|---|---|---|---|
| TOOLBOX TALK | explain it simply, what is your plan, what do you think, did you understand me | they ask if it runs (PULSE CHECK) or what is left (PUNCH LIST) | yes | I tell you in simple words what I understood, my plan and the risk |
| INTERVIEW FIRST | ask me questions in detail until it is clear what I want | a new thing for the app: NEW FEATURE asks too | park | I ask you questions, one at a time, until it is clear what you want |
| NEW FEATURE | something new in the app, or an idea for it | it exists and is broken (RCA) or ugly (REFERENCE HUNT) | park | I check if we have it already, ask you about it, then build a small first version |
| REFERENCE HUNT | I don't like how it looks, or make it look better, and cannot say how | they name the one thing (DIRECTIONAL VERBS) or want choices now (SHOTGUN UI) | yes | I find good real apps and show you what we could borrow from them |
| SHOTGUN UI | show me 2 or 3 different designs so I can choose | samples of a sound (WITNESS POINT) | park | I make 2 or 3 really different designs and you pick |
| DIRECTIONAL VERBS | keep the look, move one thing: too crowded, small, loud, fast, plain | the whole look is wrong (REFERENCE HUNT) | yes | I keep the look and change only the one thing that bothers you |
| REFINE vs REDESIGN | throw this look away, start the design new | they like the look (DIRECTIONAL VERBS) | park | I check if the look needs a clean-up or a fresh start, and then do that one |
| UI AUDIT | go through the screens and list what is wrong with the design | they already named the fault | yes | I go through the screens and list every design fault, the worst first |
| GAUNTLET LOOP | keep going round after round until it is really good, or reaches a number | one fix; or only "keep working while I sleep" (NIGHT SHIFT) | yes | I improve it round after round against something really good, until it matches or stops getting better |
| ERROR ANALYSIS | the upload writes wrong, missed or extra notes; the accuracy must go up or is stuck | one spot they heard (EAR REPORT); the tuner or live listening (MIC CHECK) | yes | I sort the wrong notes by their reason and fix the biggest reason first |
| EAR REPORT | I hear something wrong at this spot, or the played sound is odd: buzz, ringing, pause, rushing | the notes in general (ERROR ANALYSIS); something you see on a screen (RCA) | yes | I go to the spot you heard, measure it and fix the reason everywhere |
| MIC CHECK | the tuner or live listening: slow, deaf, misses a string, wrong tuning | an uploaded recording (ERROR ANALYSIS) | yes | I test the tuner or live listening on every string and time how fast it answers |
| SONG CHECK | add a song or a simple version, or is this song written right | the reader in general (ERROR ANALYSIS) | yes | I compare the song with a second source before I call it right |
| ANSWER CHECK | maybe the answer sheet, the marks or the test itself is wrong | the app's result is wrong (ERROR ANALYSIS) | yes | I check if the answer sheet is wrong before I blame the app |
| RCA | something is broken, stuck or keeps coming back, or worked before: find the real reason | sound or notes (EAR REPORT, ERROR ANALYSIS, MIC CHECK) | yes | root cause analysis: I find the real reason, so it does not come back |
| MOC | change something, but do not ruin what I like | nothing they like is at risk | yes | management of change: I save a way back and test, so nothing you like breaks |
| ROLLBACK | put it back how it was, the old one was better | they only ask to keep a copy (MOC) | yes | I put the last good version back and keep the other one saved |
| BASELINE | what is the score, is it better than before | is it finished (PROOF OF WORK) | yes | I measure how good it is now, so we can see if it really gets better |
| FAT | test it here, try hard cases, try to break it | on the real phone (SAT) | yes | factory test: I test it here on the Mac before you get it |
| SAT | test it on the real phone or the live site | here on the Mac (FAT) | park | site test: it gets tested where you use it, on the real phone or the live page |
| PROOF OF WORK | are you sure, did you really do it, is it done | is it still running (PULSE CHECK) | yes | I show you the real result, so "done" is not only my word |
| FRESH-EYES REVIEW | let someone else, or a critic, look over our work | they paste what another AI said (CHECK THE CLAIMS) | yes | someone who did not build it looks for mistakes |
| CHECK THE CLAIMS | here is what another AI said or found, is it right | they want a review made (FRESH-EYES REVIEW) | yes | I test what the other AI said before anyone believes it |
| NCR | this is not how our standard says it, follow the standard | they want a rule written (LESSONS LEARNED) | yes | non-conformance: I compare it with our written standard and fix what does not follow it |
| WITNESS POINT | send or show me a sample, video, picture or file, and carry on | wait for my yes (HOLD POINT) | yes | I show you a sample and keep working |
| HOLD POINT | show me first, I decide, do nothing before my yes | they said go on (WITNESS POINT) | park | I show you first and wait for your yes |
| GO / NO-GO | is it ready, should I post or publish it | they said publish it (PUBLISH) | yes | I check a short list and tell you honestly if it is ready |
| PUBLISH | push it, put it live, release it | they ask if it is ready (GO / NO-GO); a video or a message to people: only with their yes for that one | yes | I put the tested version live, check it there and tell you what changed |
| SYNC IPHONE | bring it to the iPhone app, to Xcode | the web app on the phone (PUBLISH, SAT) | yes | I copy the finished web version into the iPhone app |
| PULSE CHECK | is it running, did it stop, are they working, how far is it | what is left to do (PUNCH LIST) | yes | I look at what is really running and tell you |
| PUNCH LIST | what is left, list everything open or wrong | only is it running (PULSE CHECK) | yes | I put everything that is still open or wrong in one list |
| SCOPE FREEZE | no new ideas, finish what is open | stop altogether (STOP WORK) | yes | I add nothing new and finish what is open |
| STOP WORK | stop, pause, it is getting worse | one part waits, the rest goes on (HOLD POINT) | yes | I stop, save everything and tell you where it stands |
| SIMOPS | several agents or helpers at once, who does what, no clashes | one new chat takes over (HANDOVER) | yes | simultaneous operations: I split the work so helpers do not ruin each other's files |
| HANDOVER | a new chat or another AI takes over, write it the prompt, should I switch chat | several work at the same time (SIMOPS) | yes | I write down everything the next chat or AI needs to go on |
| NIGHT SHIFT | I am going to sleep or away, keep working alone | they are here and want it better (GAUNTLET LOOP) | yes | I work alone through the night by a written list and skip what needs your yes |
| MORNING REPORT | I am back, what happened while I slept or was away | during the day (PULSE CHECK, PUNCH LIST) | park | I tell you what is live, what failed and what needs you |
| AS-BUILT | clean up and update the files, folders, index and logs | write down a new rule or a failure (LESSONS LEARNED) | yes | I make the files and notes match what is really there |
| LESSONS LEARNED | remember this, make it a rule, write down what failed | the files are out of date (AS-BUILT) | yes | I write it down as a rule, so you do not have to say it again |

## 2. Inside a door

| Door | Inside | The agent takes it when |
|---|---|---|
| TOOLBOX TALK | RPI | a normal job needs a light plan; the usual one at night |
| TOOLBOX TALK | RIPER-5 | a risky change by day: each step waits for the yes |
| TOOLBOX TALK | SPARC | a very large job with many parts |
| TOOLBOX TALK | SDD | the whole blueprint must be written first |
| TOOLBOX TALK | ARCHITECT / EDITOR MODE | a big edit in 3 or more files: plan the edits exactly, then write them |
| TOOLBOX TALK | PLAN-AND-SOLVE | many small steps that depend on each other |
| TOOLBOX TALK | MAP FIRST | the code is unknown |
| TOOLBOX TALK | TASK CONTRACT | rules and wishes are mixed: split must from nice to have |
| TOOLBOX TALK | DEFINITION OF DONE | it is not clear when the job is finished |
| TOOLBOX TALK | PRE-MORTEM | a mistake would cost much: how could this fail |
| TOOLBOX TALK | IMPACT AND EFFORT | too many ideas: what first |
| TOOLBOX TALK | DEVIL'S ADVOCATE | they want to hear why they may be wrong |
| TOOLBOX TALK | TIMEBOX | the job could eat all the time |
| INTERVIEW FIRST | GRILLING | the plan exists, but decisions in it are open |
| NEW FEATURE | TRACER BULLET | always: the smallest version that works all the way through |
| NEW FEATURE | SPIKE | nobody knows if it can work at all |
| NEW FEATURE | FEATURE FLAG | always: behind a switch |
| NEW FEATURE | ASCII WIREFRAME | a new screen: agree on the places first |
| REFERENCE HUNT | COMPONENT RIP | one piece of a good app fits: take its layout and spacing |
| REFERENCE HUNT | DESIGN.md | a reference was chosen: write its sizes and colours down |
| REFERENCE HUNT | GENE TRANSFUSION | a working example of it exists already |
| REFERENCE HUNT | REVERSE PROMPTING | they show a finished thing: how was it made |
| DIRECTIONAL VERBS | POLISH PASS | it is right but plain |
| DIRECTIONAL VERBS | DORODANGO | many small rounds of smoothing |
| DIRECTIONAL VERBS | LIVE VARIANTS | one button or card: 2 or 3 variants in the running app |
| DIRECTIONAL VERBS | SCREEN-RECORDING QA | movement: look between the frames |
| REFINE vs REDESIGN | AUTO DESIGN PIPELINE | the whole screen is made new |
| REFINE vs REDESIGN | CHARACTER BRIEF | the wish is only "nice" or "premium": say it in things one can see |
| REFINE vs REDESIGN | SURFACE MODE | what does the player come to do on this screen |
| REFINE vs REDESIGN | THE BRIEF WINS | taste and the owner's words disagree |
| REFINE vs REDESIGN | ANTI-SLOP UI | always, for a new look |
| UI AUDIT | SMELL AUDIT | it looks made by AI |
| UI AUDIT | SLOP SCAN | a program can count the faults |
| UI AUDIT | SECOND-ORDER CHECK | after cleaning: did it become the next standard look |
| UI AUDIT | STRUCTURE CHECK | headings, labels, nesting |
| UI AUDIT | VISUAL FEEDBACK LOOP | always after a screen changed: phone size, the busiest screen |
| UI AUDIT | UNSLOP | clean what the audit found |
| GAUNTLET LOOP | RATCHET | a number judges it: keep only what is better |
| GAUNTLET LOOP | RALPH LOOP | a long list of separate jobs |
| GAUNTLET LOOP | EVALUATOR-OPTIMIZER | a written rule judges it, at most 3 rounds |
| GAUNTLET LOOP | SELF-REFINE | a short text or plan |
| GAUNTLET LOOP | REFLEXION | a round failed: write why before the next one |
| GAUNTLET LOOP | BACKPRESSURE | a program can refuse bad work in the loop |
| GAUNTLET LOOP | LOOP LADDER | how much may run without the owner |
| ERROR ANALYSIS | ABLATION | too many rules or switches: which ones still help |
| ERROR ANALYSIS | OVERFIT CHECK | a number went up on known recordings |
| ERROR ANALYSIS | HOLDOUT SCENARIOS | test material the builder may not see |
| RCA | BISECT | it worked before: halve the versions until one change is left |
| RCA | MINIMAL REPRO | the shortest way to make it happen |
| RCA | DOOM LOOP | the same thing failed 3 times: another way |
| MOC | INVARIANTS PASS | list first what must stay the same |
| MOC | REGRESSION TEST | it must never come back |
| MOC | REFACTOR LEDGER | code is cleaned in many slices |
| MOC | CODE OWNERSHIP | double and dead code is in the way |
| MOC | SEMPORT | code moves to another language |
| FAT | SMOKE TEST | does everything still open |
| FAT | EDGE CASE SWEEP | strange input: empty, very long, no internet |
| FAT | BUG BASH | try to break it |
| FAT | FIRST-TIME USER TEST | does a beginner understand it |
| FAT | TDD MODE | write the test before the code |
| FAT | DIGITAL TWIN | the outside service cannot be used in a test |
| FRESH-EYES REVIEW | FRESH-CONTEXT REVIEW | always: a helper that did not build it |
| FRESH-EYES REVIEW | TWO-STAGE REVIEW | first: is it what was asked; then: is it built well |
| CHECK THE CLAIMS | CHAIN-OF-VERIFICATION | facts: ask separate questions and compare |
| HOLD POINT | PERMIT | public, paid, deleted or very long |
| PULSE CHECK | PROGRESS UPDATES | while working: one short line at each new stage |
| PUNCH LIST | RECITATION | more than about 5 steps: keep the list in the file and tick it |
| SIMOPS | WORKTREES | two of them change code |
| SIMOPS | ORCHESTRATOR-WORKERS | one leads, the others build |
| SIMOPS | PARALLELIZATION | parts that do not need each other |
| SIMOPS | WAVE EXECUTION | many small parts in waves |
| SIMOPS | SUBAGENT ISOLATION | noisy reading or searching |
| SIMOPS | BOOMERANG TASKS | one side job that comes back with a result |
| SIMOPS | PROMPT CHAINING | each step feeds the next |
| SIMOPS | ROUTING | which helper fits this job |
| SIMOPS | CROSS-MODEL ROUTING | which AI is best at this, measured |
| HANDOVER | FRESH CHAT CHECK | the chat is long or forgets: switch or stay |
| HANDOVER | CONTEXT RESET | the chat is confused: write the state, start clean |
| HANDOVER | INTENTIONAL COMPACTION | before the chat is shortened by itself |
| HANDOVER | META-PROMPTING | the owner wants a prompt to give to another AI |
| NIGHT SHIFT | PREFLIGHT | before the owner leaves |
| NIGHT SHIFT | SHIFT WORK | which jobs are clear enough for the night |
| NIGHT SHIFT | HITL / AFK TAGGING | which jobs need the owner |
| NIGHT SHIFT | GOAL CONTRACT | what must be true at the end |
| NIGHT SHIFT | STOP GATE | it may not stop before the check passes |
| NIGHT SHIFT | PERSISTENT MODE | Codex runs for hours |
| NIGHT SHIFT | DARK FACTORY | nobody reads the code; not used here |
| AS-BUILT | DOC DIET | the files are too long |
| AS-BUILT | PYRAMID SUMMARIES | long material: a line, a paragraph, the whole |
| AS-BUILT | PROGRESSIVE DISCLOSURE | short main file, details in others |
| LESSONS LEARNED | SIGNS | a mistake that can come again: one short rule |
| LESSONS LEARNED | MEMORY BANK | facts for later chats |
| LESSONS LEARNED | COMPOUND ENGINEERING | a job is done: what makes the next one easier |

## 3. When stuck

| Word | Take it when |
|---|---|
| PAL | any sum, date or pitch: let Python count, not your head |
| TREE OF THOUGHTS | one way failed: write 3 really different ways, then choose |
| GRAPH OF THOUGHTS | several ways are half good: join the good halves |
| STEP-BACK | lost in details: which rule or law is behind it |
| LEAST-TO-MOST | too hard at once: the easiest part first |
| SELF-CONSISTENCY | an answer you doubt: work it out 3 times, separately |
| COGNITIVE VERIFIER | a broad question: 3 to 5 smaller ones |
| GENERATED KNOWLEDGE | write down the known facts first |
| SYSTEM 2 ATTENTION | the message is long and mixed: strip it to what matters |
| SKELETON-OF-THOUGHT | a long text: the outline first |
| CHAIN-OF-DENSITY | a summary must hold more in the same length |
| REACT | think, act, look, again |
| LIVE STEERING | the owner speaks in the middle of a run: answer, then go on |
| WARNINGS ARE CHECKS | an old note or another agent warns: check it, then follow or correct it. Real rules and approvals still hold |
| HARNESS | what everything around the model is called: rules, tools, tests |
