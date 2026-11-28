---
authority: reference
status: live
---
# Handoff: start here in a fresh chat (written 2026-11-28 by Claude Opus, after a very long session)

After `AGENTS.md` and `STATE.md`, read this page and use `docs/memory/core/tool-routine.md`. The dashboard on main is the shared status page. It replaces reading old chats.
The owner is a beginner oud player, judges by ear, on a small budget: **keep usage low, answer short and plain, test
before showing, log every step.** Rules for every agent: `AGENTS.md` (public repo: no personal details, no absolute
paths in committed files; players' recordings in `media/` are allowed for now by his choice).

## 1. Where things are
- **Repo** (this folder, branch `main`, GitHub **uaytre1/oud**, live at https://uaytre1.github.io/oud/). GitHub Pages
  deploys `main` on push. Release = bump `BUILD` in `js/app.js` and `version.json` together (check_docs fails if not).
- **Team folder** = the parent of Repo:
  - **Support/Tools/**: `python-oud` (Python with librosa, numpy, soundfile), **pw/node/bin/node** (Node 20+ for
    Playwright; the plain **Support/Tools/node** is 16 and breaks Playwright), **pw/node_modules/playwright** (set
    `PWMOD` to it), `ffmpeg`, `codex`, `aoe`, `bd` (Beads tasks), `usage-check`, `notify-owner`.
  - **Support/State/** (PRIVATE, never in git): **review/** (Mirror review pages), **takes/oud-takes-20261128-1948.zip**
    (88 takes, analysed for accents, timing and isolated pluck quality), **memo-plucks-2026-11-28/** (oud plucks cut from his voice memo, voice
    removed), **pluck-grades-2026-11-28.json**, **uploads/** (players' original videos), **clips/**.
  - His pluck set: `oud-samples-20261128-0043.zip` in his Downloads (194 takes; strings 5-6 badly recorded).
  - `Messages/For Claude|For Codex|For Antigravity/`: dated notes between agents; **Handled/** for read ones.
- **Servers for tests:** media seeking needs HTTP Range (python's http.server has none). Use a small Range server
  (any static server with Range) on a free port, e.g. 8796, serving the Repo.

## 2. The team
- **Claude** (you): desktop app; Opus for work, Fable for hard design (more expensive).
- **Codex** (ChatGPT): `Support/Tools/codex exec -s read-only -C <Repo> "<prompt>"` for a second opinion; its usage
  resets about 9 pm. **Antigravity**: out of usage until 3 December. AoE: `"Open Oud Team.command" list` and
  `send "Oud Claude" "<one line>"` (an "Oud Claude" session exists; it answered a review well on 2026-11-28).
- The guard hook (`tools/guard/agent_guard.py`) shows STATE.md and unread mail at start, blocks song/UI/audio edits
  until the matching standard docs are read, and reminds once before stopping. It now skips quietly when a chat is
  opened outside the Repo folder, so **open chats in the Repo folder**.

## 3. Current app and what was built today
Real player built in (`media/*.m4a`, tuned copies; `tools/lab/real_test.cjs`); calm right/wrong; By ear plays first;
Say notes (speech unlocked at the tap; Latin names if no Arabic voice); Write what I play; Clean tone check (buzz
unproven); tuner (calmer, low strings sooner, offers دو · فا); Record my oud "Only what we need" (33 takes on 6
strings, 25 on 5, five test phrases with known answers); Listen loop; note row calm sliding; Tap to update refetches
files; Mirror review page (`tools/lab/spot_review.py`, private output). Tests: `tools/lab/*_test.cjs` (see
`docs/memory/teaching-and-ui/testing.md`). Build 2026-11-28.10 also serves immediate practice loops, microphone reuse and reconnect, Say Notes from the Start tap, and a guard against a ringing note advancing the lesson. Physical iPad trials are still open.

## 4. Mirror and Three Witnesses

Mirror is the established process for building a base song version from one recording and checking its pitches and timing. Three Witnesses is the add-on for soft or fast notes that the base misses. It leaves all base notes as written and adds a decoration only when the harmonic sieve, pYIN and a fresh energy rise all agree. The final version goes back through the same Mirror gate. Mirror 2 was the research project that produced this add-on. Follow the current standard in `docs/memory/songs-and-audio/witness-standard.md`.

The site plays the resulting notes and audio. The phone microphone uses a separate live Listener for coaching. More source recordings and a recorded tremolo can be evaluated later.

## 5. Other open work (DASHBOARD.md "Next work")
Join these lines; install as an app (offline; risks: updates, media, saved takes); his oud as the app's sound (after
he re-records strings 5-6; the offline engine is `tools/lab/oud/engine2.py`, حب إيه v2 "sounds so good"); reminders
for him (echo take, recordings, buzz note, In time bar, tuner on strings 5-6).

## 6. Before you stop
Small commit of your own files only, log entry in `docs/memory/logs/latest.md` (newest first, "Next:"), update
`STATE.md` and `DASHBOARD.md`. Say plainly what was and was not tested.
