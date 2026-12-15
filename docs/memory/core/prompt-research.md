---
authority: reference
status: live
---
# Prompt research (2026-12-15): the evidence behind the prompt standard

The rules are in `docs/memory/core/prompt-standard.md`. This file holds where they come from and how strong each one is.

## Findings that shaped the standard

| Finding | Source | Strength |
|---|---|---|
| Asking about missing facts helps a lot. On coding tasks with details removed, an agent that asked solved 69.4%, one that could not ask 54.8%, one given everything 70.8%. | S1 | measured, numbers checked in the paper |
| Asking on already clear tasks gains nothing: 76.9% with the asking agent, 77.6% without any asking. | S1 | measured, checked |
| One well-placed round can be enough: a setup averaging about 1 question per task reached 70.4%, one averaging about 3 reached 69.4%. | S1 | measured, checked; one model, one benchmark |
| The best questions are specific, about the task, and not something the files already answer. Models are poor at noticing that a task is under-specified. | S2 | measured |
| Models guess unstated requirements correctly by default about 41% of the time, and such prompts are twice as likely to break when the model or prompt changes. | S3 | measured (abstract, checked) |
| Putting every requirement into one prompt does not reliably help: they compete and conflict. | S3 | measured (abstract, checked) |
| "You are an expert" does not reliably make answers more accurate. | S4 | measured (abstract) |
| Threats and tips make no general difference. | S5 | measured (abstract) |
| A helper needs an objective, an output format, guidance on tools and sources, and clear boundaries. Short vague orders caused repeated and misread work. | S6 | maker's own experience |
| Match the number of helpers to the job. Many helpers cost about 15 times the tokens of a chat. | S6 | maker's own experience |
| Give the reason for a rule, say what to do instead of only what to avoid, show examples, be explicit about "change" or "suggest". | S7 | official guide, Claude |
| Emphasis such as "CRITICAL: YOU MUST" makes newer models overdo it. Use plain wording. | S7, S8, S9 | official guides, Claude and GPT-5 |
| Give a check the agent can run, and ask for evidence. | S8 | official guide |
| Let the agent interview the person first on big or unclear work. | S8, S10 | official guides, Claude and Codex |
| Contradictions cost more than missing polish. State stop conditions, and ask sooner when an action is risky. | S9 | official guide, GPT-5 (the page is marked archived) |
| Goal, Context, Constraints, Done when. | S10 | official guide, Codex |
| Direct wording, one consistent structure, long material first and the request last. | S11 | official guide, Gemini |

## Ideas borrowed from open projects (nothing was installed)

| Project | Idea used |
|---|---|
| S12 claude-code-prompt-improver | research first, then ask only when truly unclear; questions with concrete options |
| S13 prompter | first ask whether a rewrite would change anything; never change what was asked |
| S14 prompt-improver | label every guess ASSUMED |
| S15 grill-me / grilling | facts are the agent's job, decisions are the person's; each question has a recommended answer that "yes" accepts |
| S16 spec-kit clarify | scan fixed gap types, small question limit, write the answers back into the plan |

Not used: asking without a limit (S14), confirming everything before any work (S15), showing a full rewrite for approval
every time (S13). Each adds reading for the owner, who wants little to read and work that goes on without him.

## What working developers say (Hacker News, read directly)

Three threads, about 1,050 comments, counted and the most discussed ones read (S17, S18, S19). These are opinions, not tests.

- Plan before work, then check the plan: the most common advice. One well-supported reason: a written plan makes the agent
  show its hidden assumptions before they turn into work.
- Put anything the agent repeatedly gets wrong into the file it always reads (a Claude Code team member's first tip).
- Small pieces that can each be checked. Tests as the check.
- Dictating long prompts is recommended, and talking in a winding way is fine: the missing facts hurt, not the style.
- Words such as "deeply" are disputed. Some say they stop skimming, others doubt it. The standard asks for a checkable
  result instead.

## The owner's own messages

All 1,076 messages he typed in local Claude Code chats were read (long ones up to 520 characters), and counted with simple
word patterns. The shares are rough. "Corrected" means that his next message looked like a correction, which also depends
on the task and on the agent's work, so these are hints and not proof.

| Kind of message | Count | Next message was a correction |
|---|---|---|
| All | 1,043 with a next message | 13.2% |
| Many asks in one long message | 358 | 18.7%, against 10.4% for the rest (clear difference) |
| 8 to 40 words | 504 | 10.7%, against 15.6% for the rest (likely difference) |
| Over 40 words | 331 | 17.2% |
| Under 8 words | 208 | 13.0% |
| Only says it is bad | 38 | 26.3% (few messages; often the same fault returning) |
| Says what to keep or not to change | 76 | 10.5% (too few to be sure) |

Things he had to repeat: keep going (59), asking whether work is running or what happened (55), short tests (31), low usage
(24), samples in the chat (15). These became the standing wishes.

Good techniques he already uses, with no training: the reason (14%), a standard or record (16%), checks and measurements
(7%), samples or options first (7%), a critic (5%), the agent's opinion (5%), a target number (4%), the exact second of a
fault (31 messages), "fix it for all songs, not this clip" (21), "imagine ..." (11), a safe copy before changes, a list of
failed ideas, and "imagine you are the fresh agent: what would you need?" for hand-overs.

## Trial of the standard (2026-12-15)

A fresh agent got only the standard and four old messages that are not in it. It asked about the video's shape and
noticed that the notes might be out of date, the two gaps that had caused rework before. It wrongly recommended the tall shape, so the
standard now says to recommend leaving his material as it is. Its other complaints (who answers his questions while he is
away, what happens to a fourth question, a short form for small jobs) are fixed in the standard. One trial, one model.

## What was not covered

- **Reddit could not be read.** It refuses the search tool and the built-in browser. Articles claiming to list Reddit's top
  advice were found but are unverified, so no rule rests on them.
- Pages S7 and S8, and the end of S9, were partly read through a summary. S3, S4 and S5 were read as abstracts only.
- S1 and S2 tested coding tasks with a simulated person. The size of the gain may differ for music, design and video.
- The three-question limit is a judgement, between S1 (about 1 to 3), S16 (5) and S12 (6), set low for this owner.
- The order of priorities in the standing wishes is the lead's reading of his messages, not something he stated as a list.

## Sources

- S1 Ask or Assume? https://arxiv.org/abs/2603.26233
- S2 Ambig-SWE https://arxiv.org/html/2502.13069v3
- S3 What Prompts Don't Say https://arxiv.org/abs/2505.13360
- S4 Prompting Science Report 4, expert personas https://arxiv.org/abs/2512.05858
- S5 Prompting Science Report 3, threats and tips https://arxiv.org/abs/2508.00614
- S6 Anthropic, multi-agent research system https://www.anthropic.com/engineering/multi-agent-research-system
- S7 Claude prompting best practices https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices
- S8 Claude Code best practices https://code.claude.com/docs/en/best-practices
- S9 GPT-5 prompting guide https://developers.openai.com/cookbook/examples/gpt-5/gpt-5_prompting_guide
- S10 Codex best practices https://developers.openai.com/codex/learn/best-practices.md
- S11 Gemini prompting strategies https://ai.google.dev/gemini-api/docs/prompting-strategies
- S12 https://github.com/severity1/claude-code-prompt-improver (MIT)
- S13 https://github.com/Terryc21/prompter (Apache-2.0)
- S14 https://github.com/ndpvt-web/prompt-improver (MIT)
- S15 https://github.com/mattpocock/skills
- S16 https://github.com/github/spec-kit
- S17 https://news.ycombinator.com/item?id=47106686 (573 comments)
- S18 https://news.ycombinator.com/item?id=46255285 (469 comments)
- S19 https://news.ycombinator.com/item?id=44362244 (16 comments)
