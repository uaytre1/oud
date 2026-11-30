"""Honesty check (b) of the planted exam: can a simple sorter tell planted notes from real ones by the analyzer's own
numbers alone? If it can, planted notes are a different kind of note and their score says little about real ones.

usage: python tools/lab/proof/planted_sorter.py <measure|sort> <proof dir>
  measure  for every analysed planted copy of a real recording: node tools/lab/proof/note_measures.mjs on it (each copy
           as its own `tools/lab/machine_lock.sh heavy ...`), into copy<k>.measures.jsonl. Resumable.
  sort     writes <proof dir>/planted-sorter.md

Rules (fixed before any run): a planted note = a written note within 40 ms of a plant (controls left out); a real note =
a written note 100 ms or more from every plant in that copy. Features: rise dB at the name, rise at its 3rd harmonic,
new partials, sieve best, and the three detectors' height minus bar (missing values = the median, plus a flag). Classes
balanced by drawing as many real notes as planted ones (seed 0). Two sorters: logistic regression on standardised
features and a tree of depth 3, each scored by 5-fold cross-validation, stratified, folds by copy so a copy is never in
both. Chance = 50%. Also printed: each feature's median for planted and real notes.
"""
import glob
import json
import os
import subprocess
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
FEAT = ['rise at the name', 'rise at 3rd harmonic', 'new partials', 'sieve best', 'complex over bar', 'flux over bar', 'hf over bar']


def real_dirs(proof):
    return [d for d in sorted(glob.glob(os.path.join(proof, 'planted', '*'))) if not os.path.basename(d).startswith('made-')]


def measure(proof):
    an = os.path.join(proof, '..', 'examples', 'head', 'js', 'upload-analyze.js')
    env = dict(os.environ)
    env['PATH'] = os.path.join(REPO, '..', 'Support', 'Tools', 'pw', 'node', 'bin') + os.pathsep + os.path.join(REPO, '..', 'Support', 'Tools') + os.pathsep + env['PATH']
    for d in real_dirs(proof):
        m = json.load(open(os.path.join(d, 'manifest.json')))
        for c in m['copies']:
            res = os.path.join(d, c['file'][:-4] + '.json')
            out = os.path.join(d, c['file'][:-4] + '.measures.jsonl')
            if not os.path.exists(res) or os.path.exists(out):
                continue
            with open(out + '.part', 'w') as fo:
                p = subprocess.run([os.path.join(REPO, 'tools', 'lab', 'machine_lock.sh'), 'heavy', 'nice', '-n', '15', 'node',
                                    os.path.join(HERE, 'note_measures.mjs'), an, os.path.join(d, c['file']), res], stdout=fo, env=env, cwd=REPO)
            if p.returncode == 0:
                os.replace(out + '.part', out)
            print(os.path.basename(d), c['file'], 'ok' if p.returncode == 0 else 'FAILED', flush=True)


def sort(proof):
    from sklearn.linear_model import LogisticRegression
    from sklearn.model_selection import StratifiedGroupKFold
    from sklearn.pipeline import make_pipeline
    from sklearn.preprocessing import StandardScaler
    from sklearn.tree import DecisionTreeClassifier
    X, y, grp = [], [], []
    for gi, d in enumerate(real_dirs(proof)):
        m = json.load(open(os.path.join(d, 'manifest.json')))
        for c in m['copies']:
            f = os.path.join(d, c['file'][:-4] + '.measures.jsonl')
            if not os.path.exists(f):
                continue
            P = np.array([p['t'] for p in m['plants'] if p['copy'] == c['copy'] and not p['control']])
            Pc = np.array([p['t'] for p in m['plants'] if p['copy'] == c['copy']])
            for ln in open(f):
                v = json.loads(ln)
                t = v[0]
                if len(P) and np.min(np.abs(P - t)) <= 0.04:
                    lab = 1
                elif not len(Pc) or np.min(np.abs(Pc - t)) >= 0.1:
                    lab = 0
                else:
                    continue
                X.append([np.nan if x is None else float(x) for x in v[1:]])
                y.append(lab)
                grp.append(gi * 100 + c['copy'])
    X, y, grp = np.array(X), np.array(y), np.array(grp)
    rng = np.random.default_rng(0)
    pos = np.where(y == 1)[0]
    neg = rng.choice(np.where(y == 0)[0], size=min(len(pos), int((y == 0).sum())), replace=False)
    idx = np.concatenate([pos, neg])
    X, y, grp = X[idx], y[idx], grp[idx]
    med = np.nanmedian(X, axis=0)
    miss = np.isnan(X)
    Xf = np.where(miss, med, X)
    Xf = np.hstack([Xf, miss[:, [3]].astype(float)])
    out = ['## Honesty check (b): can a simple sorter tell planted notes from real ones?', '',
           f'Planted notes found by the analyzer: {int(y.sum())}; as many real notes drawn (seed 0). Chance = 50%.', '']
    for name, mk in (('logistic regression', lambda: make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000))),
                     ('tree, depth 3', lambda: DecisionTreeClassifier(max_depth=3, random_state=0))):
        accs = []
        for tr, te in StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=0).split(Xf, y, grp):
            clf = mk().fit(Xf[tr], y[tr])
            accs.append(np.mean(clf.predict(Xf[te]) == y[te]))
        out.append(f'- {name}: accuracy {100 * np.mean(accs):.1f}% (folds {", ".join(f"{100 * a:.0f}" for a in accs)})')
    out += ['', '| measure | planted (median) | real (median) |', '|---|---|---|']
    for i, f in enumerate(FEAT):
        a, b = X[y == 1, i], X[y == 0, i]
        out.append(f'| {f} | {np.nanmedian(a):.2f} | {np.nanmedian(b):.2f} |')
    open(os.path.join(proof, 'planted-sorter.md'), 'w').write('\n'.join(out) + '\n')
    print('\n'.join(out))


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    {'measure': measure, 'sort': sort}[sys.argv[1]](sys.argv[2])
