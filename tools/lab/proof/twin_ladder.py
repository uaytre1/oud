"""The twins ladder (gate, 2026-11-30): which part of a twin makes the analyzer's added and missed notes.

The analyzer, fed its own written notes rendered with exact truth (a twin), missed 10.8% and added 21%; on the clean
made exam it adds 0. So: is something in the twin not like a note, or does the analyzer break on realistic sound?
Each step adds one part of the twin, with the same truth (the twin's truth.json) for every step.

usage: python tools/lab/proof/twin_ladder.py <make|analyze|score> <proof dir> [<name> ...]
  make     the step files of each recording into <proof dir>/twins/<name>/ladder/ (one recording per
           `tools/lab/machine_lock.sh heavy ...` turn: its renders, levelling and bed; sleep 7 between two)
  analyze  the analyzer (the same private HEAD copy as the twins) on every step file, one per lock turn, sleep 7 between
  score    writes <proof dir>/twins-ladder.md
Recordings (gate, open only): ex19, ex26, ex34, ex37, ex41, pilot-auto.

Steps (fixed by the gate; every rendered step is scaled so its median pick level equals the original's, as twin.py does):
  a  render_import2.py --dry, no --dyn, no bed
  b  --dry --dyn, no bed
  c  ring 2 + pairs (the renderer's defaults) --dyn, compressor ratio 1, no bed
  d  as c at the twin's own ratio (twin.json), no bed
  e  the twin as it is (d + bed): twin.wav and its result, reused
  f  the bed alone (twin.py's bed of the original), the twin's length
  g  the fair twin: d + the fair bed (twin.fair_bed: shaped noise, no notes, no loop; gate 2026-11-30, one run)
  h  the fair bed alone
  fair   make g and h for each recording (one lock turn per recording), then analyse them and measure g
  marks  the ten marks of g against the original (twin_score.marks and its sorter), written into twins-ladder-fair.md
Scored as twin_score.py (one to one, nearest first, 40 ms): played, named right, octave, other, missed, missed among
notes under 120 ms after the note before, added, added more than 60 ms from every true note; step f: notes written and
how many are sure. For step e: where the added notes sit.
"""
import json
import os
import subprocess
import sys
import time

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, HERE)
import twin as TW  # noqa: E402
import twin_score as TS  # noqa: E402

NAMES = ['ex19', 'ex26', 'ex34', 'ex37', 'ex41', 'pilot-auto']
STEPS = 'abcdef'


def rec(proof, name):
    return next(r for r in TS.recordings(proof) if r['name'] == name)


def make(proof, names):
    """one recording per lock turn (its three renders, the levelling and the bed), sleep 7 between"""
    for name in names:
        L = os.path.join(rec(proof, name)['dir'], 'ladder')
        if all(os.path.exists(os.path.join(L, f'{s}.wav')) for s in 'abcdf'):
            continue
        TS.run_locked([sys.executable, os.path.abspath(__file__), 'make1', proof, name])
        time.sleep(7)


def make1(proof, names):
    for name in names:
        r = rec(proof, name)
        L = os.path.join(r['dir'], 'ladder')
        os.makedirs(L, exist_ok=True)
        nj = os.path.join(r['dir'], 'notes.json')
        for step, args in (('a', ['--dry']), ('b', ['--dry', '--dyn']), ('c', ['--dyn'])):
            raw = os.path.join(L, f'{step}.raw.wav')
            if not os.path.exists(raw):
                subprocess.run([sys.executable, os.path.join(REPO, 'tools', 'lab', 'oud', 'render_import2.py'), TW.BANK, nj, TW.LOWFA, raw] + args,
                               cwd=os.path.join(REPO, 'tools', 'lab', 'oud'), check=True, stdout=subprocess.DEVNULL)
        if all(os.path.exists(os.path.join(L, f'{s}.wav')) for s in 'abcdf'):
            continue
        y = TW.load(r['audio'])
        res = json.load(open(r['result']))
        T = np.array([res['start'] + n[0] for n in res['notes']])
        meta = json.load(open(os.path.join(r['dir'], 'twin.json')))
        po = np.median([TW.db(y[int((t - 0.015) * TW.SR):int((t + 0.015) * TW.SR)]) for t in T])

        def fit(x):
            x = np.pad(x, (0, max(0, len(y) - len(x))))[:max(len(y), len(x))]
            pt = np.median([TW.db(x[int((t - 0.015) * TW.SR):int((t + 0.015) * TW.SR)]) for t in T])
            return x * 10 ** ((po - pt) / 20)

        def write(step, x):
            pk = np.abs(x).max()
            sf.write(os.path.join(L, f'{step}.wav'), x * (0.999 / pk if pk > 0.999 else 1), TW.SR, subtype='PCM_16')

        for step in 'ab':
            write(step, fit(TW.load(os.path.join(L, f'{step}.raw.wav'))))
        xc = TW.load(os.path.join(L, 'c.raw.wav'))
        xc = np.pad(xc, (0, max(0, len(y) - len(xc))))[:max(len(y), len(xc))]
        write('c', fit(xc))
        picks = np.median([TW.db(xc[int((t - 0.015) * TW.SR):int((t + 0.015) * TW.SR)]) for t in T])
        write('d', fit(TW.compress(xc, meta['ratio'], picks - 10, TW.envelope_db(xc))))
        n = sf.info(os.path.join(r['dir'], 'twin.wav')).frames
        b, _ = TW.bed(y, n)
        write('f', b)
        print(name, 'steps made', flush=True)


def fair(proof, names):
    """g and h: one lock turn per recording for the noise, then the analyzer on each, then note_measures on g"""
    for name in names:
        L = os.path.join(rec(proof, name)['dir'], 'ladder')
        if not (os.path.exists(os.path.join(L, 'g.wav')) and os.path.exists(os.path.join(L, 'h.wav'))):
            TS.run_locked([sys.executable, os.path.abspath(__file__), 'fair1', proof, name])
            time.sleep(7)
    analyze(proof, names, 'gh')
    an = os.path.join(TS.head(proof), 'js', 'upload-analyze.js')
    for name in names:
        r = rec(proof, name)
        L = os.path.join(r['dir'], 'ladder')
        out = os.path.join(L, 'g.measures.jsonl')
        if not os.path.exists(out) and os.path.exists(os.path.join(L, 'g.result.json')):
            TS.run_locked(['node', os.path.join(HERE, 'note_measures.mjs'), an, os.path.join(L, 'g.wav'), os.path.join(L, 'g.result.json')], out)
            time.sleep(7)
        if not os.path.exists(os.path.join(r['dir'], 'original.measures.jsonl')):
            TS.run_locked(['node', os.path.join(HERE, 'note_measures.mjs'), an, r['audio'], r['result']], os.path.join(r['dir'], 'original.measures.jsonl'))
            time.sleep(7)


def fair1(proof, names):
    for name in names:
        r = rec(proof, name)
        L = os.path.join(r['dir'], 'ladder')
        y = TW.load(r['audio'])
        d, _ = sf.read(os.path.join(L, 'd.wav'))
        b = TW.fair_bed(y, len(d), seed=0)
        sf.write(os.path.join(L, 'h.wav'), b, TW.SR, subtype='PCM_16')
        g = d + b
        pk = np.abs(g).max()
        sf.write(os.path.join(L, 'g.wav'), g * (0.999 / pk if pk > 0.999 else 1), TW.SR, subtype='PCM_16')
        print(name, 'fair bed made', flush=True)


def marks(proof, names):
    keys = ['sure', 'disputed', 'steps +-1', 'steps +-2', 'steps 3-11', 'steps +-12', 'steps none', 'dropped']
    out = ['# Twins with a fair bed (2026-11-30, second builder, private; the six open ladder recordings, one run)', '',
           "Fair bed = white noise shaped to the long-term spectrum (1/3-octave smoothing) of the original's quietest tenth of 50 ms",
           'frames, at their level, new random phase, no loop (twin.fair_bed, seed 0). g = ladder step d + the fair bed; h = the fair bed alone.', '',
           HEAD]
    for name in names:
        r = rec(proof, name)
        truth = json.load(open(os.path.join(r['dir'], 'truth.json')))
        for s_ in 'egh':
            res = result(r, s_)
            if res is None:
                continue
            if s_ == 'h':
                W = written(res)
                out.append(f"| {name} h fair bed alone | notes written {len(W)}, sure {sum(1 for w in W if w[2])} | | | | | | | |")
            else:
                out.append(f"| {name} {'e old twin' if s_ == 'e' else 'g fair twin'} " + fmt(step_row(truth, res)))
    out += ['', '## The ten marks of the fair twin (g) against the original (pass: shares within 5 points, notes per second within 5%, sorter 60% or less)', '',
            '| recording | sure | disputed | steps +-1 | +-2 | 3-11 | +-12 | none | dropped | notes/s | sorter | marks passed |', '|---|---|---|---|---|---|---|---|---|---|---|---|']
    for name in names:
        r = rec(proof, name)
        g = result(r, 'g')
        if g is None:
            continue
        a, b = TS.marks(json.load(open(r['result']))), TS.marks(g)
        oks = {k: abs(a[k] - b[k]) <= 0.05 for k in keys}
        oks['notes/s'] = abs(b['nps'] - a['nps']) <= 0.05 * a['nps']
        fa, fb = os.path.join(r['dir'], 'original.measures.jsonl'), os.path.join(r['dir'], 'ladder', 'g.measures.jsonl')
        sa = TS.sorter(fa, fb) if os.path.exists(fa) and os.path.exists(fb) else float('nan')
        oks['sorter'] = bool(sa <= 0.60)
        cell = lambda k: f"{100 * a[k]:.0f} / {100 * b[k]:.0f}{'' if oks[k] else ' x'}"
        out.append(f"| {name} | " + ' | '.join(cell(k) for k in keys) + f" | {a['nps']:.2f} / {b['nps']:.2f}{'' if oks['notes/s'] else ' x'} | "
                   f"{100 * sa:.0f}%{'' if oks['sorter'] else ' x'} | {sum(oks.values())}/10{' **counts**' if all(oks.values()) else ''} |")
    open(os.path.join(proof, 'twins-ladder-fair.md'), 'w').write('\n'.join(out) + '\n')
    print('\n'.join(out))


def analyze(proof, names, steps='abcdf'):
    d = TS.head(proof)
    for name in names:
        r = rec(proof, name)
        L = os.path.join(r['dir'], 'ladder')
        for step in steps:
            out = os.path.join(L, f'{step}.result.json')
            if os.path.exists(out) or not os.path.exists(os.path.join(L, f'{step}.wav')):
                continue
            rc = TS.run_locked(['node', 'tools/lab/analyze_recording.mjs', os.path.join(L, f'{step}.wav')], out, cwd=d)
            print(name, step, 'ok' if rc == 0 else 'FAILED', flush=True)
            time.sleep(7)


def result(r, step):
    f = os.path.join(r['dir'], 'twin.result.json') if step == 'e' else os.path.join(r['dir'], 'ladder', f'{step}.result.json')
    return json.load(open(f)) if os.path.exists(f) else None


def written(res):
    return [(res['start'] + x[0], x[1], not (len(x) > 3 and x[3] == 'g')) for x in res['notes']]


def step_row(truth, res):
    P = truth['notes']
    TT = np.array([p['t'] for p in P])
    rows, added = TS.score_twin(truth, res)
    W = written(res)
    pairs = sorted((abs(p['t'] - w[0]), i, j) for i, p in enumerate(P) for j, w in enumerate(W) if abs(p['t'] - w[0]) <= 0.04)
    mi, mj = set(), set()
    for _, i, j in pairs:
        if i not in mi and j not in mj:
            mi.add(i); mj.add(j)
    unmatched = [W[j] for j in range(len(W)) if j not in mj]
    far = sum(1 for w in unmatched if np.min(np.abs(TT - w[0])) > 0.06)
    fast = [x for x in rows if x['cls'] == '<120 ms']
    n = len(rows)
    return {'played': n, 'right': sum(x['name'] == 'right' for x in rows) / n, 'octave': sum(x['name'] == 'octave' for x in rows) / n,
            'other': sum(x['name'] == 'other' for x in rows) / n, 'missed': sum(x['name'] == 'missed' for x in rows) / n,
            'missed_fast': (sum(x['name'] == 'missed' for x in fast) / len(fast)) if fast else float('nan'), 'fast': len(fast),
            'added': added, 'added_far': far, 'unmatched': unmatched}


def fmt(s):
    return (f"| {s['played']} | {100 * s['right']:.1f}% | {100 * s['octave']:.1f}% | {100 * s['other']:.1f}% | {100 * s['missed']:.1f}% | "
            f"{100 * s['missed_fast']:.1f}% of {s['fast']} | {s['added']} ({100 * s['added'] / s['played']:.1f}%) | {s['added_far']} |")


LABEL = {'a': 'a dry, no dyn, no bed', 'b': 'b dry + dyn', 'c': 'c ring 2 + pairs, dyn, ratio 1', 'd': "d as c at the twin's ratio",
         'e': 'e the twin (d + bed)', 'f': 'f the bed alone'}
HEAD = ('| step | played | named right | octave | other | missed | missed, under 120 ms | added | added, over 60 ms from any true note |\n'
        '|---|---|---|---|---|---|---|---|---|')


def score(proof, names):
    out = ['# The twins ladder (2026-11-30, second builder, private; open recordings only)', '',
           'Tool: `tools/lab/proof/twin_ladder.py` (rules in its first lines). Analyzer: the private HEAD copy of the twins '
           f'(`{os.path.basename(TS.head(proof))}`). Steps a-d scaled to the original\'s median pick level as the twin is.', '']
    tot = {s: [] for s in STEPS}
    where = []
    bedrows = []
    for name in names:
        r = rec(proof, name)
        truth = json.load(open(os.path.join(r['dir'], 'truth.json')))
        out += [f'## {name} (twin ratio {json.load(open(os.path.join(r["dir"], "twin.json")))["ratio"]})', '', HEAD]
        rs = {}
        for s in 'abcde':
            res = result(r, s)
            if res is None:
                out.append(f'| {LABEL[s]} | not run |'); continue
            rs[s] = res
            row = step_row(truth, res)
            tot[s].append(row)
            out.append(f'| {LABEL[s]} ' + fmt(row))
        rf = result(r, 'f')
        if rf is not None:
            W = written(rf)
            out.append(f"| {LABEL['f']} | notes written {len(W)}, sure {sum(1 for w in W if w[2])} | | | | | | | |")
            from collections import Counter
            wit = Counter()
            for w in rf.get('witnesses') or []:
                for k in ('sieve', 'pyin'):
                    if w.get(k):
                        wit[w[k]] += 1
            y = TW.load(r['audio'])
            med = np.median([p['level'] for p in truth['notes']])
            bed = TW.load(os.path.join(r['dir'], 'ladder', 'f.wav'))
            bedrows.append((name, TW.db(bed) - med, len(W), sum(1 for w in W if w[2]), Counter(w[1] for w in W).most_common(3), wit.most_common(3)))
        out.append('')
        if 'e' in rs:
            e = step_row(truth, rs['e'])
            TT = np.array([p['t'] for p in truth['notes']])
            LV = np.array([p['level'] for p in truth['notes']])
            med = float(np.median(LV))
            Wd = written(rs['d']) if 'd' in rs else []
            Wf = written(rf) if rf is not None else []
            for w in e['unmatched']:
                prev = np.where(TT <= w[0])[0]
                since = w[0] - TT[prev[-1]] if len(prev) else 9
                lvl = LV[prev[-1]] - med if len(prev) else float('nan')
                where.append({'since': since, 'level': lvl, 'sure': w[2],
                              'in_f': any(abs(x[0] - w[0]) <= 0.06 for x in Wf), 'in_d': any(abs(x[0] - w[0]) <= 0.06 for x in Wd)})
    out += ['## All six', '', HEAD]
    for s in 'abcde':
        R = tot[s]
        if not R:
            continue
        n = sum(x['played'] for x in R)
        agg = {'played': n}
        for k in ('right', 'octave', 'other', 'missed'):
            agg[k] = sum(x[k] * x['played'] for x in R) / n
        nf = sum(x['fast'] for x in R)
        agg['missed_fast'] = sum(x['missed_fast'] * x['fast'] for x in R if x['fast']) / nf if nf else float('nan')
        agg['fast'] = nf
        agg['added'] = sum(x['added'] for x in R)
        agg['added_far'] = sum(x['added_far'] for x in R)
        out.append(f'| {LABEL[s]} ' + fmt(agg))
    out += ['', '## Step e: where the added notes sit', '']
    if where:
        n = len(where)
        def share(f):
            return f"{sum(1 for x in where if f(x))} ({100 * sum(1 for x in where if f(x)) / n:.0f}%)"
        out += [f'{n} added notes in step e.', '',
                '| time since the last true note | under 100 ms | 100-250 | 250-500 | over 500 |', '|---|---|---|---|---|',
                f"| added notes | {share(lambda x: x['since'] < 0.1)} | {share(lambda x: 0.1 <= x['since'] < 0.25)} | {share(lambda x: 0.25 <= x['since'] < 0.5)} | {share(lambda x: x['since'] >= 0.5)} |", '',
                '| the last true note\'s level against the recording\'s median | under -6 dB | -6 to 0 | 0 to +6 | over +6 |', '|---|---|---|---|---|',
                f"| added notes | {share(lambda x: x['level'] < -6)} | {share(lambda x: -6 <= x['level'] < 0)} | {share(lambda x: 0 <= x['level'] < 6)} | {share(lambda x: x['level'] >= 6)} |", '',
                f"Sure: {share(lambda x: x['sure'])}; unsure: {share(lambda x: not x['sure'])}.",
                f"A note also written within 60 ms in step f (bed alone): {share(lambda x: x['in_f'])}; in step d (no bed): {share(lambda x: x['in_d'])}; "
                f"in neither: {share(lambda x: not x['in_f'] and not x['in_d'])}.", '']
    out += ['## The bed (step f)', '',
            "The bed = the original's quietest tenth of 50 ms frames, in order, joined with 10 ms cross-fades and looped (twin.py): "
            'a new frame every 40 ms (50 ms frames overlapping 10 ms: a 25 Hz repeat of the joins) and whatever those frames hold, tails of notes included.', '',
            '| recording | bed level against the median note, dB | notes written on the bed alone | sure | most written keys | strongest pitches named by the sieve / pyin witnesses |',
            '|---|---|---|---|---|---|']
    for name, lv, nw, ns, keys, wit in bedrows:
        out.append(f"| {name} | {lv:.1f} | {nw} | {ns} | {', '.join(f'{k} {c}' for k, c in keys) or '-'} | {', '.join(f'{k} {c}' for k, c in wit) or '-'} |")
    open(os.path.join(proof, 'twins-ladder.md'), 'w').write('\n'.join(out) + '\n')
    print('\n'.join(out))


if __name__ == '__main__':
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    cmd, proof = sys.argv[1], os.path.abspath(sys.argv[2])
    names = sys.argv[3:] or NAMES
    {'make': make, 'make1': make1, 'analyze': analyze, 'score': score, 'fair': fair, 'fair1': fair1, 'marks': marks}[cmd](proof, names)
