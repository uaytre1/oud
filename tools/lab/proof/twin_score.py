"""Twins: make, analyse and score (the real exam that replaces the planted one, 2026-11-30). Data private in
<proof dir>/twins/<name>/.

usage: python tools/lab/proof/twin_score.py <make|analyze|measure|score> <proof dir>
  make     twin.py for every recording without a twin (each as its own `tools/lab/machine_lock.sh heavy ...`)
  analyze  the analyzer of HEAD (the private copy <proof dir>/heads/<hash>) on every twin
  measure  tools/lab/proof/note_measures.mjs on every original and twin (the analyzer's own numbers per note)
  score    writes <proof dir>/twins.md

Recordings: the four real dev recordings (Support/State/exam/real/tuned/<name>__+0.wav; results of HEAD from the exam's
cache) and the examples 16-42 (results of HEAD from the library run). Sealed: the same third as planted_run.py
(totals only).

The check that makes a twin count (gate, fixed): its marks against the original's: share of notes sure, share where the
sieve witness names another note (its key more than 30 cents away, or none), the table of steps of those disputes
(sieve key minus written key, in half steps rounded: +-1, +-2, 3 to 11 either way, +-12, none), dropped picks per pick:
each within 5 points; notes per second within 5% (a rate, not a share). And a sorter (logistic regression on the
analyzer's own numbers per note, as planted_sorter.py) told twin notes from original notes, 5-fold cross-validation
within the recording, balanced classes: 60% or less.
Score on the twins: found = a written note within 40 ms (one to one, nearest first); named right = its key within 30
cents of the played pitch after the twin's own read tuning; octave; other; missed; added = written notes matched to no
played note. By the gap to the note before.
"""
import glob
import hashlib
import json
import os
import subprocess
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
ST = os.path.join(REPO, '..', 'Support', 'State')
TOOLS = os.path.join(REPO, '..', 'Support', 'Tools')
LOCK = os.path.join(REPO, 'tools', 'lab', 'machine_lock.sh')
sys.path.insert(0, HERE)
import planted_run as PR  # noqa: E402
CLASSES = ((0, 0.12, '<120 ms'), (0.12, 0.25, '120-250'), (0.25, 0.5, '250-500'), (0.5, 99, '>=500'))


def env():
    e = dict(os.environ)
    e['PATH'] = os.path.join(TOOLS, 'pw', 'node', 'bin') + os.pathsep + TOOLS + os.pathsep + e['PATH']
    return e


def head(proof):
    return sorted(glob.glob(os.path.join(proof, 'heads', '*')), key=os.path.getmtime)[-1]


def exam_cache(hsh, wav):
    exam = os.path.join(ST, 'exam')
    st = os.stat(wav)
    for a in (os.path.join('..', 'Support', 'State', 'exam', os.path.relpath(wav, exam)), wav, os.path.realpath(wav)):
        for m in (round(st.st_mtime_ns / 1e6), int(st.st_mtime * 1000)):
            f = os.path.join(exam, 'cache', hsh, hashlib.sha1(f'{a}|{st.st_size}|{m}'.encode()).hexdigest()[:12] + '.json')
            if os.path.exists(f):
                return f
    return None


def recordings(proof):
    h = os.path.basename(head(proof))
    out = []
    for n in PR.REAL:
        wav = os.path.join(ST, 'exam', 'real', 'tuned', n + '__+0.wav')
        out.append({'name': n, 'audio': wav, 'result': exam_cache(h, wav)})
    for n in PR.EXAMPLES:
        out.append({'name': 'ex' + n, 'audio': os.path.join(ST, 'examples', 'audio', n + '.wav'),
                    'result': os.path.join(proof, 'library', h, 'ex' + n + '.json')})
    for o in out:
        o['sealed'] = PR.sealed(o['name'])
        o['dir'] = os.path.join(proof, 'twins', o['name'])
    return out


def run_locked(args, out=None, cwd=REPO):
    if out:
        with open(out + '.part', 'w') as fo:
            p = subprocess.run([LOCK, 'heavy', 'nice', '-n', '15'] + args, stdout=fo, stderr=subprocess.DEVNULL, cwd=cwd, env=env())
        if p.returncode == 0:
            os.replace(out + '.part', out)
        else:
            os.remove(out + '.part')
        return p.returncode
    return subprocess.run([LOCK, 'heavy', 'nice', '-n', '15'] + args, cwd=cwd, env=env()).returncode


def make(proof):
    for r in recordings(proof):
        if os.path.exists(os.path.join(r['dir'], 'twin.wav')) or not r['result'] or not os.path.exists(r['result']):
            continue
        rc = run_locked([sys.executable, os.path.join(HERE, 'twin.py'), r['audio'], r['result'], r['dir']])
        print(r['name'], 'ok' if rc == 0 else 'FAILED', flush=True)


def analyze(proof):
    d = head(proof)
    for r in recordings(proof):
        tw, out = os.path.join(r['dir'], 'twin.wav'), os.path.join(r['dir'], 'twin.result.json')
        if os.path.exists(tw) and not os.path.exists(out):
            rc = run_locked(['node', 'tools/lab/analyze_recording.mjs', tw], out, cwd=d)
            print(r['name'], 'ok' if rc == 0 else 'FAILED', flush=True)


def measure(proof):
    an = os.path.join(head(proof), 'js', 'upload-analyze.js')
    for r in recordings(proof):
        for audio, res, out in ((r['audio'], r['result'], os.path.join(r['dir'], 'original.measures.jsonl')),
                                (os.path.join(r['dir'], 'twin.wav'), os.path.join(r['dir'], 'twin.result.json'), os.path.join(r['dir'], 'twin.measures.jsonl'))):
            if os.path.exists(out) or not res or not os.path.exists(res):
                continue
            rc = run_locked(['node', os.path.join(HERE, 'note_measures.mjs'), an, audio, res], out)
            print(r['name'], os.path.basename(out), 'ok' if rc == 0 else 'FAILED', flush=True)


def marks(res):
    M = {k: float(v) for k, v in res['midi'].items()}
    N, W = res['notes'], res.get('witnesses') or []
    n = len(N)
    disp, steps = 0, {'+-1': 0, '+-2': 0, '3-11': 0, '+-12': 0, 'none': 0}
    for x, w in zip(N, W):
        o = w.get('sieve')
        if o is None or o not in M:
            disp += 1; steps['none'] += 1; continue
        d = M[o] - M[x[1]]
        if abs(d) <= 0.3:
            continue
        disp += 1
        a = round(abs(d))
        steps['+-1' if a <= 1 else '+-2' if a == 2 else '+-12' if a == 12 else '3-11'] += 1
    T = [x[0] for x in N]
    return {'sure': sum(1 for x in N if not (len(x) > 3 and x[3] == 'g')) / max(1, n), 'disputed': disp / max(1, len(W)),
            **{f'steps {k}': v / max(1, len(W)) for k, v in steps.items()},
            'dropped': (res.get('dropped') or 0) / max(1, res.get('picks') or n), 'nps': n / max(1e-9, T[-1] - T[0]) if n > 1 else 0}


def sorter(fa, fb):
    from sklearn.linear_model import LogisticRegression
    from sklearn.model_selection import StratifiedKFold
    from sklearn.pipeline import make_pipeline
    from sklearn.preprocessing import StandardScaler
    A = np.array([[np.nan if v is None else v for v in json.loads(l)[1:]] for l in open(fa)])
    B = np.array([[np.nan if v is None else v for v in json.loads(l)[1:]] for l in open(fb)])
    rng = np.random.default_rng(0)
    k = min(len(A), len(B))
    if k < 20:
        return float('nan')
    A, B = A[rng.choice(len(A), k, replace=False)], B[rng.choice(len(B), k, replace=False)]
    X = np.vstack([A, B])
    y = np.r_[np.zeros(k), np.ones(k)]
    med = np.nanmedian(X, axis=0)
    X = np.hstack([np.where(np.isnan(X), med, X), np.isnan(X[:, [3]]).astype(float)])
    acc = []
    for tr, te in StratifiedKFold(5, shuffle=True, random_state=0).split(X, y):
        clf = make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000)).fit(X[tr], y[tr])
        acc.append(np.mean(clf.predict(X[te]) == y[te]))
    return float(np.mean(acc))


def cls(g):
    for a, b, n in CLASSES:
        if a <= g < b:
            return n
    return '>=500'


def score_twin(truth, res):
    M = {k: float(v) for k, v in res['midi'].items()}
    W = [(res['start'] + x[0], x[1], not (len(x) > 3 and x[3] == 'g')) for x in res['notes']]
    P = truth['notes']
    pairs = sorted((abs(p['t'] - w[0]), i, j) for i, p in enumerate(P) for j, w in enumerate(W) if abs(p['t'] - w[0]) <= 0.04)
    mi, mj = {}, set()
    for _, i, j in pairs:
        if i not in mi and j not in mj:
            mi[i] = j; mj.add(j)
    rows = []
    for i, p in enumerate(P):
        g = p['t'] - P[i - 1]['t'] if i else 9
        if i in mi:
            d = M[W[mi[i]][1]] - (p['midi'] - res['offset'])
            name = 'right' if abs(d) <= 0.3 else 'octave' if abs(abs(d) - 12) <= 0.3 else 'other'
            rows.append({'cls': cls(g), 'name': name, 'sure': W[mi[i]][2]})
        else:
            rows.append({'cls': cls(g), 'name': 'missed', 'sure': False})
    return rows, len(W) - len(mj)


def line(label, rows, added=None):
    n = len(rows)
    if not n:
        return f'| {label} | 0 | | | | | | |'
    pc = lambda k: f"{100 * sum(1 for r in rows if r['name'] == k) / n:.1f}%"
    return (f"| {label} | {n} | {pc('right')} | {pc('octave')} | {pc('other')} | {pc('missed')} | "
            f"{'' if added is None else added} | {100 * sum(1 for r in rows if r['name'] == 'right' and r['sure']) / n:.1f}% |")


def score(proof):
    out = ['# Twins: the real exam (2026-11-30, second builder, private)', '',
           'Tools: `tools/lab/proof/twin.py`, `twin_score.py` (rules in their first lines). Analyzer: HEAD '
           f'`{os.path.basename(head(proof))}` ({open(os.path.join(head(proof), "REV")).read().strip()}). Renderer: render_import2.py at HEAD with its defaults '
           '(ring 2 and pairs, build .12) and --dyn. Bed: the quietest tenth of 50 ms frames looped; no room.', '',
           '## Does each twin count? Its marks against the original\'s (pass: shares within 5 points, notes per second within 5%, sorter 60% or less)', '',
           '| recording | part | ratio | fall orig / twin, dB | sure | disputed | steps +-1 | +-2 | 3-11 | +-12 | none | dropped | notes/s | sorter | marks passed |',
           '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|']
    keys = ['sure', 'disputed', 'steps +-1', 'steps +-2', 'steps 3-11', 'steps +-12', 'steps none', 'dropped']
    S = {'open': [], 'sealed': []}
    counted = {'open': [], 'sealed': []}
    for r in recordings(proof):
        tj, tr = os.path.join(r['dir'], 'twin.json'), os.path.join(r['dir'], 'twin.result.json')
        if not os.path.exists(tr):
            continue
        meta = json.load(open(tj))
        a, b = marks(json.load(open(r['result']))), marks(json.load(open(tr)))
        oks = {k: abs(a[k] - b[k]) <= 0.05 for k in keys}
        oks['notes/s'] = abs(b['nps'] - a['nps']) <= 0.05 * a['nps']
        fa, fb = os.path.join(r['dir'], 'original.measures.jsonl'), os.path.join(r['dir'], 'twin.measures.jsonl')
        sa = sorter(fa, fb) if os.path.exists(fa) and os.path.exists(fb) else float('nan')
        oks['sorter'] = bool(sa <= 0.60)
        allok = all(oks.values())
        part = 'sealed' if r['sealed'] else 'open'
        cell = lambda k: f"{100 * a[k]:.0f} / {100 * b[k]:.0f}{'' if oks[k] else ' x'}"
        out.append(f"| {r['name']} | {'SEALED' if r['sealed'] else 'open'} | {meta['ratio']} | {meta['fall_original_db']} / {meta['fall_twin_db']} | "
                   + ' | '.join(cell(k) for k in keys) + f" | {a['nps']:.2f} / {b['nps']:.2f}{'' if oks['notes/s'] else ' x'} | "
                   f"{100 * sa:.0f}%{'' if oks['sorter'] else ' x'} | {sum(oks.values())}/{len(oks)}{' **counts**' if allok else ''} |")
        rows, added = score_twin(json.load(open(os.path.join(r['dir'], 'truth.json'))), json.load(open(tr)))
        S[part].append((r['name'], rows, added))
        if allok:
            counted[part].append(r['name'])
    out += ['', 'Each cell: original / twin in % (x = more than 5 points apart, or the rate more than 5% apart, or the sorter over 60%).', '']
    head_ = '| set | played notes | named right | octave | other | missed | added | right and sure |\n|---|---|---|---|---|---|---|---|'
    out += ['## The analyzer on the twins, open recordings', '', head_]
    for name, rows, added in S['open']:
        out.append(line(name, rows, added))
    allr = [x for _, rows, _ in S['open'] for x in rows]
    out.append(line('all open', allr, sum(a for _, _, a in S['open'])))
    out += ['', '**By gap to the note before (open)**', '', head_] + [line(n, [x for x in allr if x['cls'] == n]) for _, _, n in CLASSES]
    out += ['', f"Twins that count (all marks pass): open {len(counted['open'])} ({', '.join(counted['open']) or 'none'}); sealed {len(counted['sealed'])}.", '']
    sr = [x for _, rows, _ in S['sealed'] for x in rows]
    out += ['## Sealed recordings: totals only', '', head_, line('all sealed', sr, sum(a for _, _, a in S['sealed']))]
    open(os.path.join(proof, 'twins.md'), 'w').write('\n'.join(out) + '\n')
    print('\n'.join(out))


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    {'make': make, 'analyze': analyze, 'measure': measure, 'score': score}[sys.argv[1]](os.path.abspath(sys.argv[2]))
