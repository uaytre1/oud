---
authority: reference
status: live
---
# Handoff: start here in a fresh chat (rewritten 2026-11-29 by Claude Opus, covering the whole long session)

> **Old (November). Do not start here.** Since 2026-12-16 a newcomer starts with the HANDOVER folder in the private team folder, beside this repository. This page stays for history and for the tool list in section 1.

> **Newest (2026-12-12, build .102):** the full hand-off of the 2026-12-11/12 session (owner rules, release routine,
> critics-and-builders method, mistakes, prompts, open items) is in the team's private notes (handoff/2026-12-12-fresh-chat.md
> in the Support State folder), because it names private paths and research. Public summary: live .102; all builder branches
> merged; dev exam made 96.7 / real 92.1 / takes 76.4; owner questions parked in `STATE.md`; next is the ornaments work
> (main note / ornament kind / unsure in the upload), judged by an ornament exam + the dev exam.

After `AGENTS.md` and `STATE.md`, read this page and use `docs/memory/core/tool-routine.md`. The dashboard on main is
the shared status page. This page replaces reading old chats.
**The owner:** a beginner oud player who judges by ear, reads on an iPhone/iPad with the oud in his hands, small budget.
**How to work with him:** short, plain, simple words; do the work, no homework for him; test before showing and say
what was and was not tested; keep usage low (long chats are expensive: prefer fresh chats); record everything in the
memory files and the log. Rules for every agent: `AGENTS.md` (public repo: no personal details, no absolute paths in
committed files; players' recordings in `media/` stay on the site for now by his choice, removed before the site is
shared; his voice never goes online).

## 1. Where things are
- **Repo** (this folder, branch `main`, GitHub **uaytre1/oud**, live https://uaytre1.github.io/oud/). GitHub Pages
  deploys `main` on push (about a minute). Release = bump `BUILD` in `js/app.js` and `version.json` together
  (check_docs fails if not). Live now: **2026-11-29.3** (Codex).
- **Team folder** = the parent of Repo:
  - **Support/Tools/**: `python-oud` (Python with librosa, numpy, soundfile, CREPE), **pw/node/bin/node** (Node 20+;
    the plain **Support/Tools/node** is 16 and breaks Playwright), **pw/node_modules/playwright** (set `PWMOD` to it, or
    `NODE_PATH` to its folder), `ffmpeg` (put Support/Tools on PATH for tools/transcribe), `codex`, `aoe`, `bd`
    (Beads tasks), `usage-check`, `notify-owner`.
  - **Support/State/** (PRIVATE, never in git): **review/** (Mirror review pages and the upload pilots:
    2026-11-29-import-pilot, 2026-11-29-import-new, 2026-11-29-import-site), **takes/oud-takes-20261128-1948.zip**
    (88 takes, analysed for accents, timing and isolated pluck quality), **memo-plucks-2026-11-28/** (oud plucks cut
    from his voice memo, voice removed), **pluck-grades-2026-11-28.json**, **uploads/** (players' original videos),
    **clips/**, Codex's balanced oud bank and clips.
  - His Downloads was tidied on 2026-11-30 (nothing renamed): oud videos are in the folder "Oud videos", the pluck
    set `oud-samples-20261128-0043.zip` (194 takes; strings 5-6 badly recorded), the takes zip, the voice memo and the
    agents' sample clips are in "Oud app files". New videos he AirDrops go to "Oud videos".
  - `Messages/For Claude|For Codex|For Antigravity/`: dated notes between agents; **Handled/** for read ones.
- **Servers for tests:** media seeking needs HTTP Range (python's http.server has none). Use a small Range server on a
  free port (8796 was used) serving the Repo. Tests: `tools/lab/*_test.cjs`
  (`docs/memory/teaching-and-ui/testing.md`); Slowly regression `tools/run_test.js` (song standard).

## 2. The team
- **Claude**: desktop app; Opus for work, Fable for hard design (more expensive). Open chats **in the Repo folder**:
  the guard hook (`tools/guard/agent_guard.py`) shows STATE.md and unread mail, blocks song/UI/audio edits until the
  matching standard docs are read, reminds once before stopping; outside the Repo it skips quietly.
- **Codex** (ChatGPT): did much of the 2026-11-28/29 app work (section 3). Second opinion:
  `Support/Tools/codex exec -s read-only -C <Repo> "<prompt>"`; its usage resets late evening / early morning.
  Not in Agent of Empires (mail only).
- **Antigravity**: out of usage until 3 December.
- **Agent of Empires**: `"Open Oud Team.command" list` and `send "Oud Claude" "<one line>"` (an "Oud Claude" session
  exists and answers reviews).

## 3. The app today (built 2026-11-27 to 29; live unless noted)
- Design D "Stage" (dark; Archivo + Amiri/Noto Naskh Arabic; bottom bar Today/Songs/Practice/Tune; horizontal neck to
  scale with a live coach dot). Check my take + Replay; Practise these notes; Loop; By ear (plays the line first);
  maqam card; tuner drawn as the neck (calmer, low strings sooner, offers دو · فا tuning).
- Coaching tools (`js/coach.js`): Call and response, Drone (soft home note; `drone.fake()` ignores its own sound), Your
  hard notes, Taqsim playground and Tremolo meter (under "More"), Write what I play, Clean tone check (buzz unproven).
- Real player built in (`media/*.m4a`, tuned copies; `tools/lab/real_test.cjs`) with the notes on top; Listen loop and
  50/75/100% speed; calm right/wrong; Say notes (unlocked at the tap, Latin names without an Arabic voice, bundled
  spoken names offline); calm note row; Tap to update refetches files.
- Record my oud "Only what we need" (short 6-string / 5-string sessions, test phrases incl. a counted tremolo, tremolo
  samples, setup instructions: quiet room, phone 20-30 cm in front, bottom edge at the strings).
- Codex (28.10-29.3): guided lesson, two-line joins, offline use, immediate practice loops, mic reuse and reconnect,
  Say notes from the Start tap, a guard against a ringing note advancing the lesson, Learning Path with one next action,
  **"My oud" sound** for all three songs from his graded plucks (75 plucks, balanced; strict checks حب إيه 43/43,
  حب من تحب 107/111, أحب الليل 119/122; the two low فا in حب إيه still use the computer sound).
- Mirror review page (`tools/lab/spot_review.py`, private output): player vs app attacks, A/B, Mark this spot, audition
  choices. The owner then said note naming must be **automatic, not by ear**.
- Physical iPad/iPhone trials are still open (he reported mic drops and silent Say notes on iPad; Codex fixed them).

## 4. Mirror and Three Witnesses
Mirror is the established process for building a base song version from one recording and checking its pitches and
timing. Three Witnesses is the add-on for soft or fast notes that the base misses. It leaves all base notes as written
and adds a decoration only when the harmonic sieve, pYIN and a fresh energy rise all agree. The final version goes back
through the same Mirror gate. Mirror 2 was the research project that produced this add-on (every test and number:
`docs/memory/songs-and-audio/mirror2.md`). Follow the current standard in
`docs/memory/songs-and-audio/witness-standard.md` (the owner: "this system is so perfect").
Rejected (never again): tremolo written stroke by stroke ("so bad"), guessed in-between notes, tightening timing,
Basic Pitch, octave by neighbours, changing written notes of a version he likes.
The site plays the resulting notes and audio; the phone microphone uses a separate live Listener for coaching.
أحب الليل: he still hears missing fast picks and tremolo (his marks 6.56, 7.91, 8.69, 9.45, 10.15, 10.92, 11.70, 12.87,
14.94 s); more source recordings and a recorded tremolo can be evaluated later. Its original recording still stalls
Slowly on one repeated-دو passage.

## 5. NEW 2026-11-29: upload a recording -> the app writes the notes and timing (he wants it as a feature)
- `tools/lab/import_pilot.py`: the maqam is found automatically (8 families x 12 tonics, tuning fitted to each), names
  only on that maqam's scale, notes kept in the oud's range 36-69 (higher "notes" were overtones he heard as
  "squeaky"). Codex's first pilot skipped the tuning (offset 0) and came out half-flat; fixed.
- Results (gate on the original recording, notes moved by the found tuning): حب من تحب 22 s (54 cents flat):
  105/113 = 93%, melody = his tune (سي♭ دو ري سي♭ ...). Video 1 64 s (Bayati on مي): 239/281 = 85%. Video 2 61 s
  (Ajam on مي♭): 310/343 = 90%. He: "computer notes sound really good". About 6 minutes per minute of music (CREPE).
- Test site: `tools/lab/import_preview.py` -> private Support/State/review/2026-11-29-import-site/index.html
  (song buttons, Original / Computer switch at the same moment, notes in time).
- **Next** (TODO.md section 2): build it into the app (in the browser, lighter pitch with the app's detector, a
  loading screen, nothing leaves the phone), leave unsure notes out (Three Witnesses), practise with recording + notes;
  teach the detector the maqam variations (TODO item). Send him clips as MP3 (his chat could not play m4a).

## 6. Waiting on the owner (DASHBOARD.md has the live list)
Echo take; Record my oud sessions (strings 5-6, test phrases, counted tremolo); a buzzing note; In time bar retest;
tuner on strings 5-6; iPad check of mic and Say notes; more recordings of أحب الليل; his ear on Video 1 / Video 2.

## 7. Future plans (TODO.md "Future")
Publish free to a small group first (home-screen web app; App Store later via Capacitor); money: free basics + paid
extras / song packs / teachers; users' recordings only opt-in with consent and a privacy page.

## 8. Before you stop
Small commit of your own files only, log entry in `docs/memory/logs/latest.md` (newest first, "Next:"), update
`STATE.md` and `DASHBOARD.md`. Say plainly what was and was not tested.
