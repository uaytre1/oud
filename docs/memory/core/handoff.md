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

## 4. The open problem: fast, soft and tremolo notes (أحب الليل) - must be AUTOMATIC
Owner, 2026-11-28: "not my ear ... I want this automatic". So no fix may depend on him choosing notes by ear (the
"audition choices" idea is set aside; uncommitted files `tools/lab/spot_choices_test.cjs` and edits to
`spot_review.*`, `spot_render.cjs`, `tools/mirror2/real_v5.py` came from another chat building it: check
`git diff` before touching them; do not ship them as the fix).
Full record: `docs/memory/songs-and-audio/mirror2.md` (plan, every test, numbers). Short version:
- **Finding picks works** (find with fine onsets, verify in clean frequency bins or by partials jumping together):
  on his plucks false picks 0.06 per pluck and 0.19 per mix, loud fast picks 95-100% (`tools/mirror2/kill_test_v3.py`).
- **Naming the note works on his plucks (96%) but not on real recordings** (leave-one-out on the songs' own written
  notes: حب إيه Player 4 86%, أحب الليل 82%; errors are the next-door note) (`tools/mirror2/real_v5.py`).
- Rejected (do not repeat): writing tremolo stroke by stroke ("so bad"); D3 guessed in-between notes; tightening
  timing; Basic Pitch / octave by neighbours; anything that moves or changes the written notes of a version he likes.
**Research roadmap (v6 was superseded by the live Three Witnesses v8). Use the current standard in `docs/memory/songs-and-audio/witness-standard.md` before doing new work:**
1. **Precision first, automatically (replaced 2026-11-28 by plan v6 in mirror2.md):** measure each new partial's exact
   frequency (instantaneous frequency, clean bins), snap to the player's own tuning from the written notes, abstain
   when unsure. Kill test first: tools/mirror2/name_v6.py (to write), leave-one-out on the written notes, 93% on each song.
2. **The tune repeats itself:** lines and phrases repeat in a song; a clear occurrence names an unclear one at the
   same place in the phrase (align repeated phrases by their notes and timing). Automatic witness inside the recording.
3. **More recordings of the same song** (he will upload): notes that two or more players play at the same place in
   the tune are confirmed automatically (the witnesses rule of `docs/memory/songs-and-audio/song-standard.md`).
4. **Sound check, automatic:** render the version with the candidate notes and keep a note only if the render gets
   closer to the recording at that spot (the "sound mirror", mirror2.md stage 5).
5. Tremolo: one note with a tremolo mark, rate counted only where the answer key proves the counting; needs his
   counted tremolo test phrase from Record my oud.
Only then: write the additions into `js/songs/ahib-al-lail.js` (after reading fable-method.md and song-standard.md),
gate `--strict`, Slowly 3x, release. Send him one clip at the end; he listens, he does not pick notes.

## 5. Other open work (DASHBOARD.md "Next work")
Join these lines; install as an app (offline; risks: updates, media, saved takes); his oud as the app's sound (after
he re-records strings 5-6; the offline engine is `tools/lab/oud/engine2.py`, حب إيه v2 "sounds so good"); reminders
for him (echo take, recordings, buzz note, In time bar, tuner on strings 5-6).

## 6. Before you stop
Small commit of your own files only, log entry in `docs/memory/logs/latest.md` (newest first, "Next:"), update
`STATE.md` and `DASHBOARD.md`. Say plainly what was and was not tested.
