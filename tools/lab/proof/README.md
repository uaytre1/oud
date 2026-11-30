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

| `plant.py` | The planted exam (plan B1): copies of a real recording with real strokes of a known name planted at known times (same-recording lone strokes and his pluck bank; known step plus an off-grid offset; at real gaps; by level over the recording's own sound), with an answer key, and speed twins (a slow sure stretch made 2 and 3 times faster). Rules in its first lines. |
| `planted_run.py` | Runs the planted exam: `plant`, `render` (made recordings: each plant also truly rendered, check (a)), `analyze` (each copy under the machine lock), `list`. `PILOT=1` = the gate's pilot (4 real, 6 made). |
| `render_made.py` | The made exam's renderer (copied from `tools/lab/exam/make_exam.py`, not imported) with extra notes; its CLI checks that it reproduces the exam's own WAVs. |
| `planted_score.py` | Scores every plant and twin (found within 40 ms, named right within 30 cents after the copy's tuning, octave, other, missed, sure), every score with its difficulty (gap, level over the bed, loudness against the recording's notes); the exam of the exam on made recordings; honesty checks (a) and (c). |
| `note_measures.mjs`, `planted_sorter.py` | Honesty check (b): the analyzer's own numbers per written note, and whether a simple sorter can tell planted notes from real ones. |
| `library.py` | The library run: every recording we hold (his takes, his videos and uploads, the players' recordings, the pilots) read by one build, one private table per build, cached by the analyzer's hash, lined up build against build. |

Heavy jobs go through `tools/lab/machine_lock.sh heavy ...`, one recording or copy per call (the shared Mac).
Python with numpy, librosa and scikit-learn (Support/Tools/python-oud).
