# tools/tiktok: Oud Coach TikTok lesson videos

Read `docs/memory/teaching-and-ui/tiktok-video-standard.md` first: it is the standard, and section 0 is the folder map.

| File | Its one job |
|---|---|
| `make_video.sh` | **The only entry point.** One command from a song to the finished, checked MP4 |
| `notes_export.mjs` | The notes of a pass from the app's own data (buildPass), with string, finger, risha, octave, groups |
| `app_sound.cjs` | The app's own oud sound of those notes (his plucks), first attack at 0.000 s |
| `beat.py` | Measures the song's beat; places the three closing ticks and the end of the video on it |
| `check_sync.py` | Measures the attacks in the sound and compares them with the notes |
| `neck/` | The Remotion project that draws every frame (look `A3` is the template; the other looks are the design history) |
| `legacy/` | The first approach (alpha layers for an editor, 2026-12-14 morning). Not used; kept for reference only |

Media never goes in git: every output is written to the team's Support/State/marketing/videos/<video-id>/ folder.
