---
authority: rule
status: live
---
# Before publishing Oud Coach

1. Update `BUILD` in `js/app.js`, the build in `version.json`, and `CACHE` in `sw.js` to the same new version. Add any new offline media, fonts or modules to the worker’s asset list.
2. Run `python3 tools/check_docs.py` and `git diff --check`. Follow the testing details in `docs/memory/teaching-and-ui/testing.md`. For song charts, follow `docs/memory/songs-and-audio/song-standard.md` and confirm the owner approved the listening comparison. For lesson, audio and microphone fixes, run the Slowly regressions and reproduce the reported issue in a test when possible.
3. Run `tools/lab/offline_update_test.cjs`. Confirm an existing install sees **Tap to update** at the top, the tap loads the new version, and a saved take and practice progress survive. Check that the updated app opens offline.
4. Review changes at phone and iPad sizes if they affect how a player uses the screen. A browser with an iPad-size viewport is a layout check. Log real Safari or home-screen mic and playback results separately.
5. Review the staged files for private takes, keys and personal details. When the requested release is ready and authorized, publish to main and verify the version and changed feature at the public site. Log the result and any device check still open.
