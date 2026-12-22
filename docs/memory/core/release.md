---
authority: rule
status: live
---
# Before publishing Oud Coach

1. Update `BUILD` in `js/app.js`, the build in `version.json`, and `CACHE` in `sw.js` to the same new version. Add new modules to the worker’s `ASSETS` list. Media and fonts live in the worker’s stable media cache with a content rev each: after adding or changing a file under `media/` or `fonts/`, run `python3 tools/sw_media_revs.py add <path>` (new file) or `python3 tools/sw_media_revs.py` (changed file); `tools/check_docs.py` fails while a rev is stale. Phones then fetch only that file, not all ~15 MB.
2. Run `python3 tools/check_docs.py` and `git diff --check`. Follow the testing details in `docs/memory/teaching-and-ui/testing.md`. For song charts, follow `docs/memory/songs-and-audio/song-standard.md` and confirm the owner approved the listening comparison. For lesson, audio and microphone fixes, run the Slowly regressions and reproduce the reported issue in a test when possible.
   One command does the checks of steps 1 to 3 on the committed build, one PASS or FAIL per line, about three minutes: `node tools/ci/fit.mjs` (`--from <commit>` when the live build is not the last pushed main; `PRIVATE=<file outside the repo>` adds private words). A switch turned on or off on purpose is written into `tools/ci/switches.json` with `node tools/ci/switches.mjs --write`; read that diff before the release. A new file in the root folder of the app must also be named in `tools/ci/build_site.mjs`.
3. Run `tools/lab/offline_update_test.cjs`. Confirm an existing install sees **Tap to update** at the top, the tap loads the new version, and a saved take and practice progress survive. Check that the updated app opens offline.
4. Review changes at phone and iPad sizes if they affect how a player uses the screen. A browser with an iPad-size viewport is a layout check. Log real Safari or home-screen mic and playback results separately.
5. Review the staged files for private takes, keys and personal details. When the requested release is ready and authorized, publish to main and verify the version and changed feature at the public site. Log the result and any device check still open.

## The same step, every time (owner, 2026-12-23)
6. **One thing per version**, published as soon as it is proven. A line in `docs/memory/logs/versions.md`, with its switches.
7. **Xcode sync:** every published version also goes into the private Xcode copy: tag and backup there, its `sync.sh` from this checkout, a commit
   and the tag `ios/web-<version>`. The sync stops when a file the page asks for is missing. The iPhone copy may have more, native, features. Putting it on
   a phone or in the App Store is a separate step with its own yes.
