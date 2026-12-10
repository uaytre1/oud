# Oud Coach — Live State (`STATE.md`)

> **Fresh chat? Read `docs/memory/core/handoff.md` and `docs/memory/core/tool-routine.md`** for the shared dashboard, task tracker and memory routine.

> Auto-injected at session start for Claude, Antigravity, and Codex. Keep under 40 lines; full history lives in `docs/memory/logs/latest.md`.

## Build 2026-12-08.5 (Antigravity, Round 11 clean tremolo join + crisp 25 ms finger-lift + extended octave & witness-confirmed Ear promotion)
- **.5 Clean tremolo joins & 25 ms finger-lift (`js/plucks.js`) + extended `OCT_MELODY_FIT` & witness-confirmed `EAR_REFINE` promotion (`js/ear.js`)**: removes `TREM_JOIN` midpoint hole-filling, non-flow 3-point gain smoothing, and `keepFirst` `trem:true` (which inserted strokes into real pauses and prematurely damped stroke 1, crashing `ahib` tremolo 0 from 67.4 to 59.7 and causing an awkward pause entering the tremolo) while keeping power-mean `FLOW_LEVEL`, same-course collision guard, centered `o.soft`, and `rawMidi`; shortens `FINGER_LIFT` `LIFT_T` from 60 ms to 25 ms (10 of 10 benchmark clips equal or higher, eliminating pre-note silent dips); extends `OCT_MELODY_FIT` to slow-tempo `re -> reH` drops (`<= 2.5 s` when flanked by `>= 58`) and `'g'` sieve octave lifts (+3 more right notes on 40 blind `dev` made recordings, 0 regressions); and lets `EAR_REFINE` Pass R2 promote witness-confirmed `'g'` notes down to `-7.5 dB` (`dR >= 1.0`, `dRh >= 0.5` or both-agree `dM >= 1.0`, never rejecting Ear-renamed notes on stale pre-rename `rise`). Verified across 12 clips + blind `dev` exam + all release gates: `p1` Compare 191->193 of 207 (93.2%, add 5; Full 199 of 207, `skipG` 65.4->65.6; blind `dev` real `p2` Compare 92.4->94.6%), `p2` 103 of 105 Full & Compare (98.1%, `skipG` 50.8->51.0, `all` 58.5->58.9), `upload` 196 of 206 Full / 186 of 206 Compare (`skipG` 68.2->68.3, `all` 69.9->70.0), `ahib` tremolo 0 restored 59.7->67.4 (`earTrem` 4 of 9, `g` 15->14, `all` 71.3->71.4, sealed Compare 84.4% / Full 85.2%), `bw` `g` 22->21 (`all` 58.6, melody 64.9), `arabic` `g` 21->18 (`skipG` 79.2), `s2a` `g` 26->24, guards `hiss` 25 & `wobble` 62 exact hold. Not checked on physical iPhone yet.
Older build notes: `docs/memory/logs/archive/state-history.md`.

## Mirror and Three Witnesses
- Mirror measures and verifies the baseline against the source recording. The Three Witnesses pass adds measured fast and soft notes when the three signals agree, then the updated chart goes through the Mirror gate.
- The research history is in `docs/memory/songs-and-audio/mirror2.md`. Start implementation work from `docs/memory/songs-and-audio/witness-standard.md`.
- Keep the private Mirror review page and Mark this spot for the owner’s feedback.

## Next
- Exact key 326/337. The two full videos import and play online and offline in browser tests. Review their remaining pitch and pick errors and check the importer on a physical iPhone.
- Improve live pluck hearing after upload accuracy. Keep live scoring changes and noise processing separate.
- Clearer controls and first-visit guidance follow the upload accuracy work. Public launch plans are parked in the private planning folder.
- Recheck the new offline release on physical iPad and iPhone. Learn from the reported spot if the ringing echo returns.
- A/B recorded tremolo in أحب الليل, then verify decoration handling in Slowly. More أحب الليل note work waits for source recordings.
