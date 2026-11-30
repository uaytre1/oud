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

| `twin.py`, `twin_score.py` | Twins (the real exam): what the analyzer wrote for a real recording, rendered with the owner's sound (render_import2, ring 2 + pairs, --dyn) at its tuning, levelled to the original's fall after a pick, over a bed; `twin_score.py make|analyze|measure|score`. Two limits (the critic): a twin holds only the strokes the analyzer wrote, so its missed share is a floor; its names are true by decree, so its name score is a ceiling. |
| `twin_ladder.py` | The ladder: the same twin truth in six steps (a dry, b dry + dyn, c ring 2 + pairs, d + the twin's compressor, e + bed = the twin, f the bed alone) to find which part makes added and missed notes. |

**Where the twin and ladder files are** (private, `Support/State/proof/twins/<name>/`, names ex19, ex26, ex34, ex37, ex41,
pilot-auto for the ladder): the truth (the notes played: t = pick time in s, key, sounding midi, level) is `truth.json`;
the twin is `twin.wav` with its analyzer result `twin.result.json`; the ladder steps are `ladder/<a|b|c|d|f>.wav` with
`ladder/<step>.result.json` (step e = `twin.wav`). Step a is the dry render: no ring, no accents, no bed, no compressor.
Score any result against the truth (found within 40 ms one to one; named right within 30 cents after the result's
tuning; octave; other; missed; added), from the repo root with Support/Tools/python-oud:
`python -c "import sys,json; sys.path.insert(0,'tools/lab/proof'); import twin_score as T; r,a=T.score_twin(json.load(open(sys.argv[1])),json.load(open(sys.argv[2]))); print(len(r),{k:sum(x['name']==k for x in r) for k in ('right','octave','other','missed')},'added',a)" <truth.json> <result.json>`
(`r` also carries each note's gap class `cls`, e.g. '<120 ms').

| `pulse_lock.py` | Lead job 2a: are same-name repeats locked to the player's rhythm (stored readings only; pulse and repeat imported from `tools/lab/exam/repeats_origin.py`). |
| `stroke_levels.py` | Lead job 2b: each written stroke's level 5-80 ms after its pick against the clip's median, the spread, odd against even strokes in fast same-name runs, and the share that cannot be parted from the ring. |
| `samples.py`, `samples_render.cjs` | Before / after samples for the owner's ear: his four test videos and upload 1, 20 s each, notes alone with the app's own `js/plucks.js` (a pinned clean copy of the live commit, rendered in a browser), next to the original. After a change that passes its marks: `python tools/lab/proof/samples.py after --analyzer <dir or commit>` (repo root, Support/Tools/python-oud); `check` runs the checks. Audio private (Support/State/review/2026-11-30-four-videos/). |

| `level_measure.py` | Which level measure reads a stroke's loudness right: six candidates against each note's own voice taken from the renderer (exact truth), chosen on three twins and tested once on three more and the tremolo files. |

| `fast_check.py`, `fast_check_exam.mjs` | The fast real check: `python tools/lab/proof/fast_check.py <analyzer dir or commit> --before <dir or commit>`: one small table (planted-in-real copies, the exam's working-half real recording and takes, the five sample recordings, the ringing test) against the analyzer before; readings cached by analyzer hash; the analyses run inside one machine-lock turn, 4 at a time. |

| `ear_clips.py` | The small ear question (2c): four passages of upload 1 and ten catch clips with exact truth (strokes on the beat in all; five add same-note strokes between the beats at 2 or 6 dB under), blind, at 60% speed, for the hearing agent's mailbox only; `score` checks its answers against the 9-of-10 mark. |

Heavy jobs go through `tools/lab/machine_lock.sh heavy ...`, one recording or copy per call (the shared Mac).
Python with numpy, librosa and scikit-learn (Support/Tools/python-oud).
