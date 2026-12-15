---
authority: rule
status: live
---
# Who does what on the upload work (owner, 2026-11-30)

Owner: "be strict, like you're the boss ... you're the gate"; "right now I'm the one thinking, not you"; "only assign it
tasks that you think it can do just as good as you"; "record everything"; "don't ruin it".

## Three roles
| Role | Who | Does | Never |
|---|---|---|---|
| **Gate** | Claude Fable, the owner's main chat | thinks, designs, writes each brief, reads every changed line, re-runs the tests, decides what is pushed, judges every idea, writes the morning dashboard | pushes anything untested or anything that needs the owner's ear |
| **Builder** | an Opus worker session | builds exactly one brief at a time and proves it with tests | pushes, widens the brief, touches files not named in it. Rules: `docs/memory/core/worker-rules.md` |
| **Thinker** | a Fable session, high effort but told to spend little | reads the project and the private plans, proposes ideas and fixes, about every hour and a half when asked | edits code or docs in the repo, talks to the owner. Rules: `docs/memory/core/ideas-rules.md` |

## Rules for the gate
Briefs are written as in `docs/memory/core/prompt-standard.md`.
1. A change to the upload analyzer is kept only by the exam (`tools/lab/exam/README.md`): the working half must rise, no
   part may fall, added notes must not rise. The sealed half is run only to report.
2. Clean recordings come first and are never made worse. Work on noisy uploads (singing, voices, drums) is a separate
   experiment: it may only switch on when the recording is measured as noisy, and the clean exam must give the very
   same notes with it in the code. For testing and confirmation until the owner says otherwise.
3. What needs the owner's hearing waits for him on a short list. Nothing that depends on his ear goes live overnight.
4. The songs already in the app are not changed.
5. Every step is logged in `docs/memory/logs/latest.md`; decisions in `docs/memory/core/decisions.md`; the plan in
   `TODO.md` section 2; ideas in the private planning folder (Support/State/planning/ideas) with the gate's verdict.
6. When the owner wakes: a very short, simple summary at the top of `DASHBOARD.md` and an ntfy note: what was made,
   what was tested, what waits for his ear, and the gate's own proposals.
7. The gate asks the thinker about every hour and a half, not more, and not less while work is going on. It names the
   topic, judges each idea (accepted / rejected with the reason, in the private INDEX.md), and may ask the thinker to go
   deeper on one idea or to turn it into a build plan. Ideas arrive only in the fixed form of `docs/memory/core/ideas-rules.md`.
8. The owner's own videos are in his Downloads folder "Oud videos" (36 files on 2026-11-30: clean playing, singing,
   drums, noise, some recorded by him). They are study material: catalogue them (length, how clean, which song, same song
   by several players) before using them in a test. Nothing from them goes in git.
9. **Every brief asks for the agent's own opinion first** (owner, 2026-11-30 night: "when assigning a task to them ask
   them what they think ... with probability and let it explain why ... to give its opinion and refuse and discuss whether
   it will work or not"). Each job sent to a builder or a thinker ends with: before you start, say whether you think this
   will work, with a probability and the reason; you may disagree, propose something better, or refuse. The gate reads
   the answer before the job runs, and decides. The answer and the outcome go in the log, so the odds can be checked.
10. **The owner is not the judge** (same night: "dont use me as judge make stuff automated ... send me samples of work
   just for me to listen"). Decisions about the analyzer come from marks fixed before the run. Samples are progress to
   listen to, with the original in the Claude chat when it is another player's song, and with no question attached.
11. **A lead thinker guides the builders** (owner, 2026-11-30 22:30: "fresh thinker should guide the builders, that's its
   job, with thinking, rather than making tests"; "builders report to it with code and everything it asks"; "remove thinker").
   The lead (a Fable session) thinks, writes its working order and briefs the builders; it runs no tests and edits nothing.
   Builders run the tests it asks for and report to it. The gate keeps: review of every diff, the sealed sets, pushes, and
   the owner. The earlier ideas thinker is retired; the critic stays, asked only with new facts.
12. **One clip, three jobs, few messages** (from the critic's and the thinker's critique of the gate, the same night,
   private ideas folder): the definition of done is one clip the owner knows (upload 1, first 20 seconds); at most three
   jobs in flight; a mark is never moved after its result; no sample of a change that failed its marks; about one message
   an hour to the owner unless he asks.
