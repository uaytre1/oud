"""Pulse lock (lead thinker's job 2a, 2026-11-30): are the same-name repeats locked to the player's rhythm? Stored
readings only, no audio. Pulse, repeat and reading come from the first builder's tools/lab/exam/repeats_origin.py
(imported, not copied): written() and pulse() (the commonest gap between consecutive sure notes, 10 ms bins,
80 ms - 1.2 s); a repeat = a written note with the same name as the written note before.

usage: python tools/lab/proof/pulse_lock.py <proof dir> <out.md>
Material: every stored reading of the library run (one build) plus the four real dev recordings (the exam's cache of
the same build) and the owner's four test videos (samples.py readings, the same build); readings with the same notes
(same count, same first ten times) are counted once.

Readings, fixed by the lead before the run:
1. Per recording, the commonest gap (10 ms bins) of the repeats that fall between the beats (gap under 0.75 x pulse),
   against the pulse; only recordings with 10 or more such repeats. Rank correlation (Spearman) across recordings 0.7
   or more = locked to the player's rhythm; every recording's commonest gap within 15 ms of their median while the
   pulses span 1.5 times or more = a fixed delay; anything else = mixed. 15 or more recordings with pulses spanning 1.5
   times are wanted; fewer: the test is weaker and the result says so.
2. The share of repeats whose gap to the written note before is within 15 ms of the pulse or of half the pulse,
   against the same share for sure non-repeat notes and for shuffled times (random times in the playing, seed 0, gap
   to the written note before, as many as the repeats). Within 10 points of the sure notes = they behave like played
   notes. Added (not part of the reading): the same share for unsure non-repeats, since the pulse is made from sure
   notes and so favours them.
It cannot say that a hand struck (a beat under the oud or an echo also locks); it can rule out a fixed delay such as
the pluck's own second bump.
"""
import glob
import json
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, os.path.join(REPO, 'tools', 'lab', 'exam'))
import repeats_origin as RO  # noqa: E402
sys.path.insert(0, HERE)
import twin_score as TS  # noqa: E402
import planted_run as PR  # noqa: E402


def readings(proof):
    h = os.path.basename(TS.head(proof))
    recs = json.load(open(os.path.join(proof, 'library', 'recordings.json')))
    out = []
    for r in recs:
        f = os.path.join(proof, 'library', h, r['id'] + '.json')
        if os.path.exists(f):
            out.append((r['id'], r['group'], f))
    for n in PR.REAL:
        f = TS.exam_cache(h, os.path.join(TS.ST, 'exam', 'real', 'tuned', n + '__+0.wav'))
        if f:
            out.append((n, 'real dev', f))
    # the owner's four test videos (2026-11-30): readings of the live analyzer by samples.py (the same build)
    for n in ('video12', 'video28', 'video31', 'video33'):
        f = os.path.join(TS.ST, 'review', '2026-11-30-four-videos', 'readings', n + '-before.json')
        if os.path.exists(f):
            out.append((n, "owner's test videos", f))
    seen, uniq, dups = {}, [], []
    for name, g, f in out:
        r = json.load(open(f))
        sig = (len(r['notes']), tuple(round(n[0], 3) for n in r['notes'][:10]))
        if sig in seen:
            dups.append((name, seen[sig]))
            continue
        seen[sig] = name
        uniq.append((name, g, f))
    return uniq, dups


def within(g, P, tol=0.015):
    return abs(g - P) <= tol or abs(g - P / 2) <= tol


def spearman(a, b):
    from scipy.stats import spearmanr
    return float(spearmanr(a, b).correlation)


def main(proof, outp):
    recs, dups = readings(proof)
    rng = np.random.default_rng(0)
    rows = []
    for name, group, f in recs:
        r = json.load(open(f))
        W = RO.written(r)
        P = RO.pulse(W)
        if not P or len(W) < 10:
            continue
        T = np.array([w[0] for w in W])
        rep = [(W[i][0] - W[i - 1][0], W[i]) for i in range(1, len(W)) if W[i][1] == W[i - 1][1]]
        nonrep = [(W[i][0] - W[i - 1][0], W[i]) for i in range(1, len(W)) if W[i][1] != W[i - 1][1]]
        sure_nr = [g for g, w in nonrep if w[2] != 'g']
        uns_nr = [g for g, w in nonrep if w[2] == 'g']
        between = [g for g, _ in rep if g < 0.75 * P]
        mode = None
        if len(between) >= 10:
            vals, cnt = np.unique(np.round(between, 2), return_counts=True)
            mode = float(vals[np.argmax(cnt)])
        sh = []
        if len(rep):
            ts = rng.uniform(T[0] + 0.001, T[-1], len(rep))
            sh = [t - T[T < t].max() for t in ts]
        share = lambda G: (sum(within(g, P) for g in G) / len(G)) if len(G) else float('nan')
        rows.append({'name': name, 'group': group, 'notes': len(W), 'pulse': P, 'repeats': len(rep), 'between': len(between), 'mode': mode,
                     'rep_on': share([g for g, _ in rep]), 'sure_on': share(sure_nr), 'uns_on': share(uns_nr), 'shuf_on': share(sh),
                     'n_sure': len(sure_nr), 'n_uns': len(uns_nr)})
    R1 = [x for x in rows if x['mode'] is not None]
    pul = [x['pulse'] for x in R1]
    span = (max(pul) / min(pul)) if pul else float('nan')
    rho = spearman([x['mode'] for x in R1], pul) if len(R1) >= 3 else float('nan')
    med = float(np.median([x['mode'] for x in R1])) if R1 else float('nan')
    fixed = bool(R1) and all(abs(x['mode'] - med) <= 0.015 for x in R1) and span >= 1.5
    verdict1 = 'LOCKED to the rhythm' if rho >= 0.7 else 'a FIXED delay' if fixed else 'MIXED'
    R2 = [x for x in rows if x['repeats'] >= 10]
    tw = lambda k, n: sum(x[k] * x[n] for x in R2 if x[k] == x[k]) / max(1, sum(x[n] for x in R2 if x[k] == x[k]))
    rep_all, sure_all = tw('rep_on', 'repeats'), tw('sure_on', 'n_sure')
    uns_all, shuf_all = tw('uns_on', 'n_uns'), tw('shuf_on', 'repeats')
    out = ['# Pulse lock (lead job 2a, 2026-11-30, second builder, private; stored readings only)', '',
           'Tool: `tools/lab/proof/pulse_lock.py` (rules in its first lines). Pulse and repeat as `tools/lab/exam/repeats_origin.py`',
           f'(imported). Readings: build `{os.path.basename(TS.head(proof))}` (library run and the exam cache). Same-reading duplicates counted once: '
           + (', '.join(f'{a} = {b}' for a, b in dups) or 'none') + '.', '',
           f'{len(rows)} recordings with a pulse; {len(R1)} with 10 or more between-beat repeats (reading 1); {len(R2)} with 10 or more repeats (reading 2).', '',
           '## Reading 1: the commonest between-beat repeat gap against the pulse', '',
           f"Recordings: {len(R1)}; pulses {min(pul) * 1000:.0f}-{max(pul) * 1000:.0f} ms (span x{span:.2f}); Spearman rank correlation "
           f"{rho:.2f}; median of the commonest gaps {med * 1000:.0f} ms, {sum(1 for x in R1 if abs(x['mode'] - med) <= 0.015)} of {len(R1)} within 15 ms of it." if R1 else 'No recording has 10 between-beat repeats.',
           '', f"**Reading 1: {verdict1}**" + (' (fewer than 15 recordings or a pulse span under 1.5: the test is weaker)' if len(R1) < 15 or span < 1.5 else '') + '.', '',
           '| recording | group | notes | pulse, ms | repeats | between the beats | commonest between-beat gap, ms | gap / pulse |', '|---|---|---|---|---|---|---|---|']
    for x in sorted(R1, key=lambda x: x['pulse']):
        out.append(f"| {x['name']} | {x['group']} | {x['notes']} | {x['pulse'] * 1000:.0f} | {x['repeats']} | {x['between']} | {x['mode'] * 1000:.0f} | {x['mode'] / x['pulse']:.2f} |")
    verdict2 = 'like played notes' if abs(rep_all - sure_all) <= 0.10 else 'NOT like played notes'
    out += ['', '## Reading 2: gap to the note before within 15 ms of the pulse or half the pulse', '',
            f'Recordings with 10 or more repeats: {len(R2)} (shares weighted by count).', '',
            '| class | on the pulse or half |', '|---|---|',
            f'| repeats | {100 * rep_all:.1f}% |', f'| sure non-repeats | {100 * sure_all:.1f}% |', f'| shuffled times (chance) | {100 * shuf_all:.1f}% |',
            f'| unsure non-repeats (added; the pulse is made from sure notes) | {100 * uns_all:.1f}% |', '',
            f"**Reading 2: repeats {100 * rep_all:.1f}% against sure non-repeats {100 * sure_all:.1f}% ({100 * (rep_all - sure_all):+.1f} points): {verdict2}** "
            f"(chance {100 * shuf_all:.1f}%).", '',
            '| recording | group | pulse, ms | repeats | on: repeats | sure non-repeats | unsure non-repeats | shuffled |', '|---|---|---|---|---|---|---|---|']
    pc = lambda v: '-' if v != v else f'{100 * v:.0f}%'
    for x in sorted(R2, key=lambda x: x['pulse']):
        out.append(f"| {x['name']} | {x['group']} | {x['pulse'] * 1000:.0f} | {x['repeats']} | {pc(x['rep_on'])} | {pc(x['sure_on'])} | {pc(x['uns_on'])} | {pc(x['shuf_on'])} |")
    out += ['', 'What this cannot say: that a hand struck. A beat under the oud or an echo also locks to the rhythm. What it can rule',
            "out: a fixed delay such as the pluck's own second bump (that would give the same gap at every pulse)."]
    open(outp, 'w').write('\n'.join(out) + '\n')
    print('\n'.join(out[:20]))


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(os.path.abspath(sys.argv[1]), sys.argv[2])
