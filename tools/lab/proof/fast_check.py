"""The fast real check (lead thinker, 2026-12-01; owner: "only short tests, really short ones ... copies of the older code so
you can revert if it's worse"). One command, one small table: an analyzer copy against the one before it.

usage (repo root, Support/Tools/python-oud):
  python tools/lab/proof/fast_check.py <analyzer: dir or commit> --before <dir or commit> [--jobs 4] [--quick]
  Full set: about 34 analyses, 10-12 minutes for a new analyzer at 4 jobs (measured: 10 analyses, 690 CPU s, 4:41 with
  the lock wait). --quick: about 5 minutes: planted example 41 copies 0-3, the real recording, the first 9 working-half
  takes, samples video31 and upload1, ringing leveller only (the same lines, fewer items; say which one you ran).
  an analyzer dir holds tools/lab/analyze_recording.mjs, js/upload-analyze.js, js/notes.js, media/crepe-tiny.bin; a
  commit of this repo is exported to Support/State/proof/fast-check/analyzer-<commit>. Readings are cached by the
  analyzer's hash (sha1 of upload-analyze.js + notes.js), so the "before" side costs nothing after its first run.
The analyses run inside ONE machine-lock turn (tools/lab/machine_lock.sh heavy), --jobs at a time, so the whole check
holds the Mac for about five minutes and no longer.

Lines (fixed; the rule the first builder keeps: a fix is kept if no line with a direction gets worse and its own line
gets better; each fix is its own commit, so a revert is one command):
  planted   8 planted-in-real copies (owner-video1 and example 41, copies 0-3; Support/State/proof/planted/), plants that
            are not controls, ON the copy's read scale (the line a fix is judged on; truth in the clip's own written key):
            named right (higher is better), named as the written note before (lower), missed (lower); and OFF the scale
            on their own line (they cannot be written today; the lead's point C): written with the planted name (higher).
            Reconciled with the gate's a3/score.py on 2026-12-01 (proof/planted-reconcile.md).
  real      the exam's working-half real recording (two approved passes of hob-min-tihib player 1), by the exam's own
            compare(): right (higher), missed (lower)
  takes     his 18 working-half takes (answer_key.json, even index): right (higher), missed (lower)
  samples   the five sample recordings (his four test videos and upload 1): notes written (no direction), same-name pairs
            under 50 ms (lower), repeats of the note before (no direction: real repeats exist), sure notes (no direction)
  ringing   the ringing test's clean (shuffled) and leveller files: notes added in the ringing (lower), scored as its
            score.py: every written note from 40 ms before a stroke to its end, other than the one matched to it
"""
import concurrent.futures as cf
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
FC = os.path.join(ST, 'proof', 'fast-check')
sys.path.insert(0, HERE)
import planted_score as PS  # noqa: E402


def env():
    e = dict(os.environ)
    e['PATH'] = os.path.join(TOOLS, 'pw', 'node', 'bin') + os.pathsep + TOOLS + os.pathsep + e['PATH']
    return e


def analyzer_dir(a):
    if os.path.isdir(a):
        return os.path.abspath(a)
    d = os.path.join(FC, 'analyzer-' + a)
    if not os.path.exists(os.path.join(d, 'js', 'upload-analyze.js')):
        os.makedirs(d, exist_ok=True)
        tar = subprocess.run(['git', 'archive', a, 'js', 'tools/lab/analyze_recording.mjs', 'media/crepe-tiny.bin'], cwd=REPO, capture_output=True, check=True).stdout
        subprocess.run(['tar', '-x', '-C', d], input=tar, check=True)
    return d


def ahash(d):
    return hashlib.sha1(open(os.path.join(d, 'js', 'upload-analyze.js'), 'rb').read() + open(os.path.join(d, 'js', 'notes.js'), 'rb').read()).hexdigest()[:10]


QUICK = '--quick' in sys.argv


def items():
    L = []
    for name in (('ex41',) if QUICK else ('owner-video1', 'ex41')):
        for k in range(4):
            L.append(('planted', f'{name}__copy{k}', os.path.join(ST, 'proof', 'planted', name, f'copy{k}.wav')))
    L.append(('real', 'real__hob-min-tihib-player-1', os.path.join(REPO, 'media', 'hob-min-tihib-player-1.m4a')))
    key = list(json.load(open(os.path.join(ST, 'exam', 'takes', 'answer_key.json'))))
    for i in (key[0::2][:9] if QUICK else key[0::2]):
        L.append(('takes', f'take__{i}', os.path.join(ST, 'exam', 'takes', i + '.m4a')))
    S = (('video31', '31'), ('upload1', '37')) if QUICK else (('video12', '12'), ('video28', '28'), ('video31', '31'), ('video33', '33'), ('upload1', '37'))
    for n, f in S:
        L.append(('samples', n, os.path.join(ST, 'examples', 'audio', f + '.wav')))
    for n in (('c-leveller',) if QUICK else ('shuffled', 'c-leveller')):
        L.append(('ringing', n, os.path.join(FC, 'ring', n + '.wav')))
    return L


def analyse(an, cache, jobs):
    todo = [(k, n, a) for k, n, a in items() if not os.path.exists(os.path.join(cache, n + '.json'))]
    def one(x):
        _, n, a = x
        out = os.path.join(cache, n + '.json')
        with open(out + '.part', 'w') as fo:
            p = subprocess.run(['nice', '-n', '15', 'node', 'tools/lab/analyze_recording.mjs', a], cwd=an, env=env(), stdout=fo, stderr=subprocess.DEVNULL)
        if p.returncode == 0:
            os.replace(out + '.part', out)
        else:
            os.remove(out + '.part')
        return n, p.returncode
    with cf.ThreadPoolExecutor(jobs) as ex:
        for n, rc in ex.map(one, todo):
            if rc:
                print('FAILED', n, flush=True)


def lines(cache):
    R = {}
    # planted: plants on the copy's read scale decide (truth in the clip's own written key: the reading's offset, its key
    # shift included); off-scale plants (they cannot be written at all; the lead's point C) are reported on their own line
    on = {'n': 0, 'right': 0, 'before': 0, 'missed': 0}; off = {'n': 0, 'right': 0}
    for name in (('ex41',) if QUICK else ('owner-video1', 'ex41')):
        m = json.load(open(os.path.join(ST, 'proof', 'planted', name, 'manifest.json')))
        for k in range(4):
            f = os.path.join(cache, f'{name}__copy{k}.json')
            if not os.path.exists(f):
                continue
            res = json.load(open(f))
            M, T, K, _ = PS.notes_of(res)
            for p in m['plants']:
                if p['copy'] != k or p['control']:
                    continue
                j = PS.judge(res, p['t'], p['truth_midi'])
                if not PS.on_scale(res, M[p['truth_key']]):
                    off['n'] += 1; off['right'] += j['name'] == 'right'
                    continue
                on['n'] += 1; on['right'] += j['name'] == 'right'; on['missed'] += not j['found']
                if j['found'] and j['name'] != 'right':
                    i = int(np.argmin(np.abs(T - p['t'])))
                    on['before'] += i > 0 and K[i] == K[i - 1]
    R['planted on the read scale'] = {'plants': on['n'], 'named right %': 100 * on['right'] / max(1, on['n']),
                                      'named as the note before %': 100 * on['before'] / max(1, on['n']), 'missed %': 100 * on['missed'] / max(1, on['n'])}
    R['planted off the scale'] = {'plants': off['n'], 'written with the planted name %': 100 * off['right'] / max(1, off['n'])}
    # real and takes, by the exam's compare()
    ids = ','.join(n[6:] for k, n, _ in items() if k == 'takes')
    o = json.loads(subprocess.run(['node', os.path.join(HERE, 'fast_check_exam.mjs'), os.path.join(ST, 'exam'), cache, ids], capture_output=True, text=True, env=env(), check=True).stdout)
    for k in ('real', 'takes'):
        c = o[k]
        R[k] = {'notes': c.get('notes', 0), 'right %': 100 * c.get('right', 0) / max(1, c.get('notes', 0)), 'missed %': 100 * c.get('missed', 0) / max(1, c.get('notes', 0))}
    # samples
    w = pairs = reps = sure = 0
    for n in (('video31', 'upload1') if QUICK else ('video12', 'video28', 'video31', 'video33', 'upload1')):
        res = json.load(open(os.path.join(cache, n + '.json')))
        N = res['notes']
        T = [res['start'] + x[0] for x in N]
        w += len(N)
        pairs += sum(1 for i in range(1, len(N)) if N[i][1] == N[i - 1][1] and T[i] - T[i - 1] < 0.05)
        reps += sum(1 for i in range(1, len(N)) if N[i][1] == N[i - 1][1])
        sure += sum(1 for x in N if not (len(x) > 3 and x[3] == 'g'))
    R['samples'] = {'notes written': w, 'same-name pairs under 50 ms': pairs, 'repeats of the note before': reps, 'sure notes': sure}
    # ringing
    truth = json.load(open(os.path.join(FC, 'ring', 'shuffled.json')))
    for n in (('c-leveller',) if QUICK else ('shuffled', 'c-leveller')):
        r = json.load(open(os.path.join(cache, n + '.json')))
        W = sorted(r['start'] + x[0] for x in r['notes'] if x[1])
        add = 0
        for s in truth:
            near = [x for x in W if abs(x - s['t']) <= 0.04]
            first = min(near, key=lambda x: abs(x - s['t'])) if near else None
            add += sum(1 for x in W if s['t'] - 0.04 <= x <= s['end'] and x != first)
        R[f'ringing {n}'] = {'notes added': add}
    return R


DIRECTION = {'written with the planted name %': +1, 'named right %': +1, 'named as the note before %': -1, 'missed %': -1, 'right %': +1, 'same-name pairs under 50 ms': -1, 'notes added': -1}


def main(argv):
    if '--inner' in argv:                                 # inside the lock: the analyses, then out
        i = argv.index('--inner')
        an, jobs = argv[i + 1], int(argv[i + 2])
        cache = os.path.join(FC, 'cache', ahash(an))
        os.makedirs(cache, exist_ok=True)
        analyse(an, cache, jobs)
        return
    if len(argv) < 2 or '--before' not in argv:
        sys.exit(__doc__)
    jobs = int(argv[argv.index('--jobs') + 1]) if '--jobs' in argv else 4
    after, before = analyzer_dir(argv[1]), analyzer_dir(argv[argv.index('--before') + 1])
    for an in (before, after):
        cache = os.path.join(FC, 'cache', ahash(an))
        if not all(os.path.exists(os.path.join(cache, n + '.json')) for _, n, _ in items()):
            subprocess.run([os.path.join(REPO, 'tools', 'lab', 'machine_lock.sh'), 'heavy', sys.executable, os.path.abspath(__file__), '--inner', an, str(jobs)]
                           + (['--quick'] if QUICK else []), check=True)
    A, B = lines(os.path.join(FC, 'cache', ahash(after))), lines(os.path.join(FC, 'cache', ahash(before)))
    out = [f'FAST REAL CHECK{" (quick set)" if QUICK else ""}: after {ahash(after)} ({argv[1]}) against before {ahash(before)} ({argv[argv.index("--before") + 1]})', '',
           '| line | before | after | change | |', '|---|---|---|---|---|']
    worse = []
    for sec in A:
        for k, v in A[sec].items():
            b = B[sec][k]
            d = DIRECTION.get(k, 0)
            flag = '' if not d or abs(v - b) < 1e-9 else ('better' if (v - b) * d > 0 else 'WORSE')
            if flag == 'WORSE':
                worse.append(f'{sec}: {k}')
            fmt = (lambda x: f'{x:.1f}') if isinstance(v, float) else str
            out.append(f'| {sec}: {k} | {fmt(b)} | {fmt(v)} | {v - b:+.1f} | {flag} |')
    out += ['', 'WORSE: ' + (', '.join(worse) if worse else 'none'), '',
            'Planted lines: a planted pluck is laid on top of the playing and stops no string, so it is harder to find and name',
            'than a played note; a fix must not get worse here, and a gain here is a sign, not a proof.']
    print('\n'.join(out))
    os.makedirs(os.path.join(FC, 'reports'), exist_ok=True)
    open(os.path.join(FC, 'reports', f'{ahash(before)}-to-{ahash(after)}.md'), 'w').write('\n'.join(out) + '\n')


if __name__ == '__main__':
    main(sys.argv)
