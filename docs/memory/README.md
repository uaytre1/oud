---
authority: reference
status: live
---
# Shared memory: index

Shared by every agent working on Oud Coach (Claude, Codex, Antigravity). Rules for using it are in `AGENTS.md`.
Live operational state is in `STATE.md` (auto-injected at session start). Follow `docs/memory/core/tool-routine.md` for the plugin and tool checklist.

**One job per file (owner, 2026-11-28: "I don't want it to be messy")** — write each fact in exactly one place:

| File | Its one job | Update it |
|---|---|---|
| `STATE.md` | what is true right now (branch, live build, what waits) | after every step |
| `DASHBOARD.md` | the owner's page: what waits on him, what is next, what is done | after every step |
| `docs/memory/core/tool-routine.md` | tool choices and when to use them | when a workflow changes |
| Beads (`bd ready`) and `TODO.md` | tasks (Beads) and ideas (TODO.md) | when a task starts or ends |
| `docs/memory/logs/latest.md` | the project summary, and the last seven days: what changed, what was tested, Next | once per step, newest first |
| `docs/memory/logs/versions.md` | every published version: what changed, its switches, its way back | one line per release, in the same step |
| Private launch notes (the team’s Support/State/planning folder) | marketing direction, audit backlog, tester access, pricing, and recording consent | public launch planning |
| `docs/memory/core/decisions.md` | settled questions, with the rejected option | when the owner decides |

The guard reminds an agent once before it stops if code changed after STATE.md, DASHBOARD.md or the log.

Topics are organized into four folders so agents read only what applies to the current task:

The December 7 guided setup and upload playback changes are in `docs/memory/teaching-and-ui/codex-handoff.md`.

## 1. Core (`docs/memory/core/`)
| File | Holds | Open it when |
|---|---|---|
| `docs/memory/core/handoff.md` | Old (November): the tool list in its section 1, and history. A fresh chat now starts at the START HERE page of the private team folder (see `AGENTS.md`) | looking up the old tool list |
| `docs/memory/core/project.md` | Purpose, who it serves, goals, current state | starting, or deciding what matters |
| `docs/memory/core/owner.md` | How the owner works, what he asked for, his verdicts | writing UI text, choosing priorities |
| `docs/memory/core/architecture.md` | Code map, data flow, screens, take format | touching code |
| `docs/memory/core/decisions.md` | Settled questions and rejected options, dated | before proposing or re-investigating |
| `docs/memory/core/prompt-standard.md` | **From the owner's words to a worker's brief**: the steps, when to ask him, the brief, his words in professional terms | before handing work to another agent, or starting big or unclear work |
| `docs/memory/core/standing-rules.md` | What the owner should never have to repeat, from their own messages; shown at each Claude start | every start; when they repeat or change a wish |
| `docs/memory/core/code-words.md` | **Code words**: one word that orders a whole process (MOC, RCA, HOLD POINT ...), its steps and its proof line | the owner or a brief uses one; writing a brief |
| `docs/memory/core/word-map.md` | **Word map**: every word in one of three layers, when to use it and when not | choosing a word; adding one |
| `docs/memory/core/prompt-keywords.md` | Professional keywords by field for what the owner describes, and his messages translated | writing a brief; open only the section for the job |
| `docs/memory/core/prompt-research.md` | The evidence and sources behind that standard | changing the standard |
| `docs/memory/core/ideas-standard.md` | **Develop and join, do not ditch**: a failed line stops a build, not an idea; the ledger entry every fail gets | when a fix fails its line, before dropping any idea |

## 2. Songs & Audio (`docs/memory/songs-and-audio/`)
| File | Holds | Open it when |
|---|---|---|
| `docs/memory/songs-and-audio/upload-analyzer-map.md` | **The upload analyzer for a new agent**: the pipeline in order, every switch family, dependencies, the after-lists, the measured signs, traps, scorers | before touching `js/upload-analyze.js` or `js/ear.js` |
| `docs/memory/songs-and-audio/fable-method.md` | **How the version that sounds right (حب إيه Player 4) was made, measured against the ones that don't**: step-by-step guide, never-do list | **required before editing `js/songs/*.js`** |
- `docs/memory/core/supervision.md`: who does what on the upload work (gate, builder, thinker) and the gate's rules; `docs/memory/core/worker-rules.md` and `docs/memory/core/ideas-rules.md` are the rules each must follow.
- `docs/memory/songs-and-audio/song-sense.md`: design for understanding what makes it the song (main notes, decorations, phrases); not built.
- `docs/memory/songs-and-audio/roll-call.md`: design for proving which written notes are real strokes (two verdicts, witnesses in groups, each recording sets its own bars, planted strokes and salt as proof); step 1 being built on the Mac.
- `docs/memory/songs-and-audio/upload-in-app.md`: make a song from a recording in the app (My songs): how it works, measured numbers, open items.
| `docs/memory/songs-and-audio/song-standard.md` | **The steps every song version must follow** (what to do, never-do list, the gate's bar) | **required before editing `js/songs/*.js`** |
| `docs/memory/songs-and-audio/witness-standard.md` | **Three Witnesses**: the automatic way to add extra fast and soft notes (three measurements must agree; few but right) | read before adding notes to a version |
| `docs/memory/songs-and-audio/strings.md` | **Strings**: names, numbers, the دو دو and فا فا sets, الشرارة, what each changes in tuner, lessons, sheet and video | **required before anything that shows a string or a finger** |
| `docs/memory/songs-and-audio/songs.md` | Songs, versions, sources, media files, transcription method, open issues | adding or fixing a song |
| `docs/memory/songs-and-audio/transcription.md` | How a recording becomes a lesson, playback, why listening can vary | touching song tools or transcription |
| `docs/memory/songs-and-audio/detection.md` | Measured facts about picks, pitch, quarter tones, mic delay | **required before touching `js/audio.js` or `js/analyze.js`** |
| `docs/memory/songs-and-audio/the-ear.md` | The Ear (the automatic ear) and The Ear Pass: the agreed names and the standard E1-E6 | **required before using or changing The Ear** |
| `docs/memory/songs-and-audio/oud-sound.md` | Real oud sound from the owner's plucks: recording guide, sample playback plan, pass marks | **required before touching playback sound** |
| `docs/memory/songs-and-audio/lab.md` | Experiments kept apart from Fable's frozen originals (`tools/fable/original/`) | before changing lab scripts or `Slowly` |

## 3. Teaching & UI (`docs/memory/teaching-and-ui/`)
| File | Holds | Open it when |
|---|---|---|
| `docs/memory/teaching-and-ui/design-words.md` | **What the owner means by simple, professional, plain, crowded ...**, good against bad, movement, how to build a screen | **required before any design work, every agent** |
| `docs/memory/teaching-and-ui/brand-and-posts.md` | A logo, brand, post, poster or brand film: rules, order, bad signs | before any of these |
| `docs/memory/teaching-and-ui/critic-standard.md` | How every part of the app is scored out of 10 by fresh critics who only measure | before asking anyone for a score |
| `docs/memory/teaching-and-ui/quality.md` | **What "done" means and how the app should feel** (Design D "Stage" rules, 6-string neck rules, review checklist) | **required before touching UI or releasing** |
| `docs/memory/teaching-and-ui/oud-teaching.md` | How oud teachers teach and practise, instrument facts, sources | changing exercises or coaching |
| `docs/memory/teaching-and-ui/learning-apps.md` | What Duolingo, Melodics, Rocksmith, Fender Play, Simply Piano, Yousician do to teach and keep learners; what Oud Coach has and lacks | changing Today, the path or the practice loop |
| `docs/memory/teaching-and-ui/path.md` | The learning path (8 stages): order, sources, choices | changing the path or adding stages |
| `docs/memory/teaching-and-ui/studio-preview.md` | Private Studio and Recovery compatibility, checks and controls | when testing the 17 December candidate |
| `docs/memory/teaching-and-ui/testing.md` | How to test, test audio locations, known regression results | before showing or shipping any change |
| `docs/memory/teaching-and-ui/review-2026-12-13.md` | The deep review of build 2026-12-13.1 (six critics + Antigravity): ratings, every finding with its decision, what was fixed | before fixing UI, motion, a11y or layout |

## 4. Session Logs & Plan (`docs/memory/logs/`, `STATE.md`, `TODO.md`)
| File | Holds | Open it when |
|---|---|---|
| `STATE.md` | Live operational state: a summary on top, earlier builds' state below in full; its top is auto-injected on session start | every session |
| `docs/memory/logs/latest.md` | A summary of the whole project, then the last seven days of entries, newest first | start (summary first) and end of every session |
| `docs/memory/logs/archive/full-log-to-2026-12-15.md` | The complete old log, unchanged: never delete or shorten it | deep reference: search by date or word |
| `docs/memory/logs/archive/2026-11.md` | Archived older session log entries | looking up older history |
| `TODO.md` | Longer-term plan and idea backlog (active task graph also tracked in Beads via `bd ready`) | choosing the next task |

Keep this index and the files in step: when a file changes what it holds, change its line here in the same commit.
