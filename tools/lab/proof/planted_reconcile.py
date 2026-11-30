"""Reconcile the two planted rulers (lead thinker, 2026-12-01): the fast check's planted line (planted-in-real copies, every
plant) against the gate's a3/score.py (notes truly rendered into made recordings, "on a key the chart uses"). Cached
readings only, no analysis.

usage: python tools/lab/proof/planted_reconcile.py <proof dir> <gate's a3 dir> <out.md>
For each plant, both rulers' rule for "named right" is the same: the written note within 40 ms nearest the plant, its key
within 30 cents of the truth after the reading's offset (|key midi - (truth - offset)| <= 0.30). The causes of a wrong
note, counted in this order (first that holds): missed (nothing within 40 ms; "time" if a note is within 80 ms);
off the read scale (the truth key is not in the reading's scale, so it cannot be written); the reading's tuning moved
(copy's offset more than 0.1 half step from the unplanted reading's); octave; named as the written note before; other.
Columns per material: all plants, plants on the read scale, plants on a key the recording uses (the chart's keys for made
recordings, the unplanted reading's keys for real ones: the gate's filter), and their named-right share.
"""
import json
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import planted_score as PS  # noqa: E402


def judge_cause(res, orig, p):
    M, T, K, _ = PS.notes_of(res)
    if not len(T):
        return 'missed'
    i = int(np.argmin(np.abs(T - p['t'])))
    dt = abs(T[i] - p['t'])
    if dt > 0.04:
        return 'time (within 80 ms)' if dt <= 0.08 else 'missed'
    d = M[K[i]] - (p['truth_midi'] - res['offset'])
    if abs(d) <= 0.30:
        return 'right'
    if not PS.on_scale(res, M[p['truth_key']]):
        return 'off the read scale'
    if abs(res['offset'] - orig['offset']) > 0.1:
        return 'tuning read moved'
    if abs(abs(d) - 12) <= 0.30:
        return 'octave'
    if i > 0 and K[i] == K[i - 1]:
        return 'named as the note before'
    return 'other'


CAUSES = ['right', 'missed', 'time (within 80 ms)', 'off the read scale', 'tuning read moved', 'octave', 'named as the note before', 'other']


def material(rows):
    n = len(rows)
    sc = [r for r in rows if r['on_scale']]
    ky = [r for r in rows if r['on_key']]
    pc = lambda R: f"{sum(r['cause'] == 'right' for r in R)}/{len(R)} = {100 * sum(r['cause'] == 'right' for r in R) / max(1, len(R)):.1f}%"
    causes = ' | '.join(f"{c} {sum(r['cause'] == c for r in rows)}" for c in CAUSES)
    return pc(rows), pc(sc), pc(ky), causes, n


def main(proof, a3, outp):
    made = {m['id']: m for m in json.load(open(os.path.join(proof, '..', 'exam', 'made', 'made.json')))}
    out = ['# The two planted rulers, reconciled (2026-12-01, second builder, private; cached readings only)', '',
           'Tool: `tools/lab/proof/planted_reconcile.py`. "Named right" is the same rule in both tools; the rulers differ in the',
           'material and in the filter. Controls are left out.', '',
           '| material (readings) | plants | named right: all | on the read scale | on a key the recording uses (the gate\'s filter) | causes, all plants |',
           '|---|---|---|---|---|---|']
    # made recordings, notes truly rendered in (copy<k>_r), the gate's readings (a3/base) and mine (68b73fa)
    for label, getf in (("made, rendered-in (gate's a3/base readings)", lambda rec, k: os.path.join(a3, 'base', f'{rec}-copy{k}_r.json')),
                        ("made, rendered-in (my check (a) readings, 68b73fa)", lambda rec, k: os.path.join(proof, 'planted', rec, f'copy{k}_r.json'))):
        rows = []
        for rec in sorted(os.listdir(os.path.join(proof, 'planted'))):
            if not rec.startswith('made-'):
                continue
            man = json.load(open(os.path.join(proof, 'planted', rec, 'manifest.json')))
            orig = json.load(open(man['result']))
            keys = set(n['key'] for n in made[rec[5:]]['notes'])
            for k in range(4):
                f = getf(rec, k)
                if not (os.path.exists(f) and os.path.getsize(f)):
                    continue
                res = json.load(open(f))
                for p in man['plants']:
                    if p['copy'] != k or p['control']:
                        continue
                    M = {kk: float(v) for kk, v in res['midi'].items()}
                    rows.append({'cause': judge_cause(res, orig, p), 'on_scale': PS.on_scale(res, M[p['truth_key']]), 'on_key': p['truth_key'] in keys})
        if rows:
            a, b, c, causes, n = material(rows)
            out.append(f'| {label} | {n} | {a} | {b} | {c} | {causes} |')
    # real recordings, plants pasted in: the fast check's live cache (df83, copies 0-3) and the 68b73fa readings (copies 0-7)
    fc = os.path.join(proof, 'fast-check', 'cache', 'df83bc98af')
    for label, getf, ks in (('real, pasted plants (fast check, live df83, copies 0-3)', lambda rec, k: os.path.join(fc, f'{rec}__copy{k}.json'), range(4)),
                            ('real, pasted plants (68b73fa, copies 0-7)', lambda rec, k: os.path.join(proof, 'planted', rec, f'copy{k}.json'), range(8))):
        rows = []
        for rec in ('owner-video1', 'ex41'):
            man = json.load(open(os.path.join(proof, 'planted', rec, 'manifest.json')))
            orig = json.load(open(man['result']))
            keys = set(n[1] for n in orig['notes'])
            for k in ks:
                f = getf(rec, k)
                if not os.path.exists(f):
                    continue
                res = json.load(open(f))
                M = {kk: float(v) for kk, v in res['midi'].items()}
                for p in man['plants']:
                    if p['copy'] != k or p['control']:
                        continue
                    rows.append({'cause': judge_cause(res, orig, p), 'on_scale': PS.on_scale(res, M[p['truth_key']]), 'on_key': p['truth_key'] in keys})
        if rows:
            a, b, c, causes, n = material(rows)
            out.append(f'| {label} | {n} | {a} | {b} | {c} | {causes} |')
    open(outp, 'w').write('\n'.join(out) + '\n')
    print('\n'.join(out))


if __name__ == '__main__':
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    main(os.path.abspath(sys.argv[1]), sys.argv[2], sys.argv[3])
