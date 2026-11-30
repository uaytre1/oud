# tools/lab/proof: Roll call step 1 on the Mac (2026-11-30)

Roll call (`docs/memory/songs-and-audio/roll-call.md`) proves which written notes are real strokes from the sound alone,
apart from the analyzer so it shares none of its faults. Owner: "some notes are real from unsure some arent, you need to
know, and make sure, not guess".

**All data is private** (`Support/State/proof/`, outside this repo): recordings, results, planted copies, tables.
Nothing from a recording goes into git; only these tools do.

| File | What it does |
|---|---|
| `pulse.py` | Test G, the pulse: `python tools/lab/proof/pulse.py <audio> <result.json or -> <out.json> [--from S --to S]`. Treble clicks (3-9 kHz, 2.9 ms), their strongest repeat time 70-250 ms in 6-stroke windows, runs, slots, strokes and rests, missed strokes against the written notes. Rules in its first lines. **First run (2026-11-30) failed all its pass marks**; see `Support/State/proof/pulse.md`. |
| `pulse_tests.py` | `calibrate` (the strength bar from planted tremolos only), `planted` (tests 1-2), `made` (tests 3-4): `python tools/lab/proof/pulse_tests.py <command> <proof dir> <exam dir>`. |

Python with numpy and librosa (Support/Tools/python-oud).
