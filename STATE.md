# Oud Coach — Live State (`STATE.md`)

> **Fresh chat? Read `docs/memory/core/handoff.md` and `docs/memory/core/tool-routine.md`** for the shared dashboard, task tracker and memory routine.

> Auto-injected at session start for Claude, Antigravity, and Codex. Keep under 40 lines; full history lives in `docs/memory/logs/latest.md`.

## Current Build
- **Main, 2026-11-28.11** adds Today’s Lesson, Join these lines, offline practice and My oud listening for three songs. The owner confirmed the 28.10 practice fixes on iPad. The new features were verified in Chromium, including offline mic and playback and a saved take surviving an update.
- Today’s Lesson uses recent scores, timing and hard notes to choose practice and progress to the player’s goal song. Joins use the existing measured timing and save their own results. My oud is an alternate listening source. The live microphone and scoring use the same note charts.
- The natural-tail sample engine remains a private candidate. Two songs pass the strict audio gate and حب إيه needs another check. The candidate renders still need successful Slowly regression runs. The next work is in `DASHBOARD.md`.

## Mirror and Three Witnesses
- Mirror measures and verifies the baseline against the source recording. The Three Witnesses pass adds measured fast and soft notes when the three signals agree, then the updated chart goes through the Mirror gate.
- The research history is in `docs/memory/songs-and-audio/mirror2.md`. Start implementation work from `docs/memory/songs-and-audio/witness-standard.md`.
- Keep the private Mirror review page and Mark this spot for the owner’s feedback.

## Next
- Recheck the new offline release on physical iPad and iPhone. Learn from the reported spot if the ringing echo returns.
- A/B recorded tremolo in أحب الليل, then verify decoration handling in Slowly. More أحب الليل note work waits for source recordings.
