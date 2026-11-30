"""The real loudness of strokes (lead thinker's job 2b, 2026-11-30): a measurement with no pass mark. All data private.

usage: python tools/lab/proof/stroke_levels.py <measure|table> <proof dir> [<out.md>]
  measure  per recording (the same readings as pulse_lock.py: one build, duplicates once), its audio read and each written
           note measured, into <proof dir>/stroke-levels/<name>.json; each recording as its own
           `tools/lab/machine_lock.sh heavy ...` turn, sleep 7 between two
  table    writes <out.md> (default <proof dir>/stroke-levels.md)

Fixed (before any run):
- Level of a written note = RMS in dB from 5 to 80 ms after its pick (cut 5 ms before the next written note when that
  comes sooner; at least 20 ms, else not measured), against the recording's median of those levels.
- Before = RMS in dB from 40 to 5 ms before the pick. A note whose level is not 1 dB or more over its before cannot be
  parted from the ring of what was sounding: counted and shown as a share, its level is still in the spread (the lead
  asked to be told rather than given a number that means nothing; the table gives both).
- Spread = 90th minus 10th percentile of the levels, in dB.
- Runs: four or more consecutive written notes with the same name, each under 0.75 x pulse after the one before (pulse
  and names as tools/lab/exam/repeats_origin.py). In each run, mean level of its 1st, 3rd, ... strokes minus its 2nd,
  4th, ...: reported signed and as its size.
- Between-beat repeats (same name, under 0.75 x pulse after the note before) against the other notes whose gap to the
  note before is 0.75 x pulse or more: median level difference.
"""
import json
import os
import subprocess
import sys
import time

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, HERE)
import pulse_lock as PL  # noqa: E402
import twin_score as TS  # noqa: E402
RO = PL.RO
SR = 44100


def audio_of(proof, name):
    recs = {r['id']: r['path'] for r in json.load(open(os.path.join(proof, 'library', 'recordings.json')))}
    if name in recs:
        return recs[name]
    if name.startswith('video'):                     # the owner's four test videos (samples.py), numbered as in his folder
        return os.path.join(TS.ST, 'examples', 'audio', name[5:] + '.wav')
    return os.path.join(TS.ST, 'exam', 'real', 'tuned', name + '__+0.wav')


def db(x):
    return float(10 * np.log10(np.mean(np.asarray(x, dtype=np.float64) ** 2) + 1e-14)) if len(x) else float('nan')


def one(proof, name, resf):
    import librosa
    y, _ = librosa.load(audio_of(proof, name), sr=SR, mono=True)
    r = json.load(open(resf))
    W = RO.written(r)
    P = RO.pulse(W)
    T = [w[0] for w in W]
    notes = []
    for i, (t, key, flag) in enumerate(W):
        end = min(t + 0.08, T[i + 1] - 0.005) if i + 1 < len(T) else t + 0.08
        a, b = int((t + 0.005) * SR), int(end * SR)
        lv = db(y[a:b]) if b - a >= int(0.02 * SR) else float('nan')
        bf = db(y[max(0, int((t - 0.04) * SR)):max(0, int((t - 0.005) * SR))])
        notes.append({'t': round(t, 3), 'key': key, 'sure': flag != 'g', 'level': None if lv != lv else round(lv, 2), 'before': None if bf != bf else round(bf, 2)})
    out = os.path.join(proof, 'stroke-levels', name + '.json')
    json.dump({'name': name, 'pulse': P, 'notes': notes}, open(out, 'w'))


def measure(proof):
    os.makedirs(os.path.join(proof, 'stroke-levels'), exist_ok=True)
    recs, _ = PL.readings(proof)
    for name, group, f in recs:
        if os.path.exists(os.path.join(proof, 'stroke-levels', name + '.json')):
            continue
        rc = TS.run_locked([sys.executable, os.path.abspath(__file__), 'one', proof, name, f])
        print(name, 'ok' if rc == 0 else 'FAILED', flush=True)
        time.sleep(7)


def table(proof, outp):
    recs, _ = PL.readings(proof)
    group = {n: g for n, g, _ in recs}
    rows, runs_all, rb_all, ob_all = [], [], [], []
    for name, _, _ in recs:
        f = os.path.join(proof, 'stroke-levels', name + '.json')
        if not os.path.exists(f):
            continue
        d = json.load(open(f))
        N, P = d['notes'], d['pulse']
        L = np.array([n['level'] if n['level'] is not None else np.nan for n in N])
        ok = ~np.isnan(L)
        if ok.sum() < 10 or not P:
            continue
        med = np.nanmedian(L)
        rel = L - med
        ring = np.array([n['level'] is not None and n['before'] is not None and n['level'] - n['before'] < 1 for n in N])
        spread = np.nanpercentile(rel, 90) - np.nanpercentile(rel, 10)
        T = [n['t'] for n in N]
        gap = [None] + [T[i] - T[i - 1] for i in range(1, len(T))]
        runs = []
        i = 0
        while i < len(N):
            j = i
            while j + 1 < len(N) and N[j + 1]['key'] == N[i]['key'] and gap[j + 1] < 0.75 * P:
                j += 1
            if j - i + 1 >= 4:
                v = rel[i:j + 1]
                odd, even = v[0::2], v[1::2]
                if np.isfinite(odd).sum() and np.isfinite(even).sum():
                    runs.append(float(np.nanmean(odd) - np.nanmean(even)))
            i = j + 1
        rb = [rel[k] for k in range(1, len(N)) if N[k]['key'] == N[k - 1]['key'] and gap[k] < 0.75 * P and ok[k]]
        ob = [rel[k] for k in range(1, len(N)) if gap[k] >= 0.75 * P and ok[k]]
        runs_all += runs; rb_all += rb; ob_all += ob
        rows.append({'name': name, 'group': group[name], 'notes': len(N), 'measured': int(ok.sum()), 'ring': float(ring.mean()), 'spread': float(spread),
                     'p10': float(np.nanpercentile(rel, 10)), 'p90': float(np.nanpercentile(rel, 90)), 'runs': runs,
                     'rb': float(np.median(rb)) if rb else float('nan'), 'ob': float(np.median(ob)) if ob else float('nan'), 'nrb': len(rb), 'nob': len(ob)})
    sp = [x['spread'] for x in rows]
    out = ['# The real loudness of strokes (lead job 2b, 2026-11-30, second builder, private)', '',
           'Tool: `tools/lab/proof/stroke_levels.py` (rules in its first lines). Readings as pulse_lock.py. Level = RMS dB 5-80 ms',
           "after the pick against the recording's median; \"cannot part from the ring\" = not 1 dB over the 40-5 ms before.", '',
           f'{len(rows)} recordings. Spread (90th - 10th percentile): median {np.median(sp):.1f} dB, middle half {np.percentile(sp, 25):.1f}-{np.percentile(sp, 75):.1f}, '
           f'all {min(sp):.1f}-{max(sp):.1f}. Notes that cannot be parted from the ring: median {100 * np.median([x["ring"] for x in rows]):.0f}% per recording.', '',
           f'Runs of 4+ fast same-name notes: {len(runs_all)} in {sum(1 for x in rows if x["runs"])} recordings; odd minus even strokes: median {np.median(runs_all):+.1f} dB, '
           f'size (absolute) median {np.median(np.abs(runs_all)):.1f}, 75th {np.percentile(np.abs(runs_all), 75):.1f}, 90th {np.percentile(np.abs(runs_all), 90):.1f} dB.' if runs_all else 'No runs of 4 fast same-name notes.', '',
           f'Between-beat repeats against notes 0.75 pulse or more after the one before (all recordings pooled): {np.median(rb_all) - np.median(ob_all):+.1f} dB '
           f'(medians {np.median(rb_all):+.1f} and {np.median(ob_all):+.1f}; {len(rb_all)} and {len(ob_all)} notes).', '',
           "Lead's forecast, written before the run: spread 8-12 dB; between-beat repeats 4-8 dB under the notes on the beat.", '',
           '| recording | group | notes | measured | cannot part from the ring | 10th / 90th, dB | spread, dB | runs | odd - even, median dB | repeats between beats, median dB | on-beat notes, median dB |',
           '|---|---|---|---|---|---|---|---|---|---|---|']
    f1 = lambda v: '-' if v != v else f'{v:+.1f}'
    for x in sorted(rows, key=lambda x: x['group']):
        out.append(f"| {x['name']} | {x['group']} | {x['notes']} | {x['measured']} | {100 * x['ring']:.0f}% | {x['p10']:+.1f} / {x['p90']:+.1f} | {x['spread']:.1f} | "
                   f"{len(x['runs'])} | {f1(np.median(x['runs'])) if x['runs'] else '-'} | {f1(x['rb'])} ({x['nrb']}) | {f1(x['ob'])} ({x['nob']}) |")
    open(outp, 'w').write('\n'.join(out) + '\n')
    print('\n'.join(out[:14]))


if __name__ == '__main__':
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    cmd, proof = sys.argv[1], os.path.abspath(sys.argv[2])
    if cmd == 'one':
        one(proof, sys.argv[3], sys.argv[4])
    elif cmd == 'measure':
        measure(proof)
    elif cmd == 'table':
        table(proof, sys.argv[3] if len(sys.argv) > 3 else os.path.join(proof, 'stroke-levels.md'))
    else:
        sys.exit(__doc__)
