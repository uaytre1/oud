# Private Studio build 2026-12-17.906

This is a local integration checkpoint. No production release or default design change has been approved. Use a local server for browser testing. The iOS previews have separate identifiers and do not replace the installed learning app. No private audio or model bundles are added to this repository.

## How to open the studies

Append `?studio=inlay#/practice`, `?studio=folio#/practice` or `?studio=recital#/practice` to the local app root. Original restores the standard palette. Settings keeps the choice in this tab. The ordinary entry path keeps the existing appearance. The separate Studio iPhone wrapper starts with Inlay as the first example.

- Phrase loop opens from Practice or the current lesson’s options. Full and Melody are derived from the same event times. Your turn repeats the guide with a gap for the answer on alternate rounds. It does not grade an unheard response. My take appears only for a matched In time take with the same song, version, pass, section and speed. Ambiguous matches remain hidden.
- One note apart takes one four-note row from each of two existing scale exercises. Only a single pitch differs. Use the same recorded attack on each side of the comparison. Screen highlighting during blind practice must not give away the answer. These intervals represent the app’s tuning, not every regional practice.
- Clean tone → Compare two plucks measures one isolated recording at a time. Keep string, pitch, mic placement, pick and room comparable. The measures describe the clip. They do not identify price, maker or instrument quality. Only the selected recording is held in memory, cleared on exit.
- Expressive picks is optional and affects practice playback. Analysis keeps its fixed bank and sound. The impact and reflection guard and its separate speech option are off by default. They do not change the raw worklet or tuner. Check both false triggers and missed quiet touches.

## Practice take storage

Desktop WebKit in a private test session rejected a recorded Blob while accepting an ArrayBuffer. For a confirmed representation error on a nonempty practice take up to 12 MiB, retry the same IndexedDB key and report with the bytes as one record. This limit applies only to the alternate representation. A quota failure still uses the normal warning and never removes the previous take. No schema change is needed. Read the records one at a time and discard the audio for retention and phrase selection. Re-read the selected take and confirm the fit before loading audio. Keep the original upload media path separate.

The synthetic fixture saved 660,686 bytes. On both desktop browsers four layers started on one clock and the recorded layer disappeared on the wrong speed or after deletion. A simulated quota failure, failed replacement, size limit, chronological order, old silent take and deletion all passed. Actual iOS recording and user playing still need device checks.

## Upload boundaries

Use a separate restart-only build when comparing saved events. Do not mix recognition changes into that test. Compare actual file selection, raw reader and browser postprocessing independently. A fresh control is required when stored reference flags differ. Keep any discrepancy in the report.

Studio checks the pitch evidence after the existing reader. Incomplete native audio is rejected by the transfer layer and the app falls back to the original track. The native payload normally sets `skipCrepe` to true and turns the smaller browser pitch model off. An experiment with both models is a separate condition. Never label its scores as normal native results. The optional clean-input bypass and octave check are off by default.

An accepted alternating roll preserves both courses and measured attack times. Show a single gesture only after playback accepted it. Rejected candidates must not hide an unrelated melody tone. Quiet repeated picks become optional in required practice only if the adjacent attacks are both much clearer and no accepted roll or ornament covers the event. The source and the All notes view retain every stroke. Speech assessment warns before a likely false song and allows deliberate retry. Its advice must not silently delete musical material.

Label uncertainty explicitly when a short phrase or a shared pitch collection cannot establish the tonic. Keep half-flat evidence as a listening suggestion. Do not change pitch on the basis of a mode label. Always count exact chart pitch alongside the usual 30-cent tolerance. The two measurements can differ for the library’s microtonal pitches.

## Video endings and local phrase review

The tuning comparison must mount after the review step is in the document. Previously the standard pitch and video pitch controls were queried too early. Both private bundles now attach the step first.

Studio can recognise two versions of an electronic video ending. Inspect only a fully decoded file, before source separation. Require the low sweep, the whole four-tone sequence and the quiet end. On a match, keep the source recording and the full original reader result in the upload record. Build a separate lesson from the earlier notes and levels. Avoid an ambiguous boundary or a roll that extends into it. To restore the old handling, turn off Skip video endings and use Song options → Read the notes again. If a recording was not saved, pick the original again.

On the 61-second file this removed two optional detections without moving the 220 earlier notes. On the open performance it excluded four detections after the last marked attack. Echo and hiss can disguise the cue. This is a private trial. Do not apply it to the Recovery reader or retell these numbers as a benchmark of general denoising.

The two-region cue is deliberately narrow. It requires a compatible pair of scale fits, repeated descents into the upper region and lower returns with measured interval evidence in both registers. Use the actual recording. Reject weak partial support and ambiguous takes. Show Earlier and Later for the two places to hear. These are possible readings. Leave the original first choice and all pitches intact. The two genuine open chart sections come from the same performance. The additional cue worked there and on two processed versions. This is development evidence, not independent validation on three players.

The complete file-picker comparisons used Recovery 902. All three matched. Recovery 903 changes only the review page and keeps that processing path. The final Chromium comparison of the packaged web files matched all 4,776 events on 67 distinct open inputs, including flags, levels, Simple and selected tremolo behavior. Two numerical tremolo ratings varied. A prior pair had one practice flag discrepancy. The original reader itself varied on that flag when repeated. Two legacy scheduling exceptions remain on the same take in both memory-only variants. Studio fixes the clock separately.

## Verification

Run the local commands from the repository root with the project runtimes. Desktop WebKit may use a separately installed Playwright browser. These are development checks. No release is implied.

```sh
node tools/ci/check_release.mjs
python3 tools/check_docs.py
python3 tools/lint_css.py
node --test --test-concurrency=1 tools/ci/unit/*.test.mjs
node tools/ci/smoke.cjs
node tools/lab/offline_update_test.cjs
node tools/lab/ui-tests/media-parts.cjs chromium
node tools/lab/ui-tests/media-parts.cjs webkit
node tools/lab/ui-tests/practice-storage.cjs chromium
node tools/lab/ui-tests/practice-storage.cjs webkit
node tools/lab/ui-tests/upload-review.cjs chromium
node tools/lab/ui-tests/upload-review.cjs webkit
```

Use only the open development charts while changing the reader. The separate private report stores the benchmark commands, manifests, hashes, example names, browser differences, synthetic sensor checks, remaining issues and listening files. Do not copy the input recordings, notification configuration or local device identifiers into a public checkout.

## Before any release

Obtain a physical device result for file selection, background return, media replay, storage failure and real microphone behavior. Verify a clean update from the actual published version. Check the latest team source and ownership before transferring any changes. Keep a release review separate from a design selection.
