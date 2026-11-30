"""The stroke witnesses' kill test (T1-T4), on material with exact truth. Data private in <proof dir>/witness/.

usage: python tools/lab/proof/witness_test.py <build|analyze|run|score> <proof dir> <exam dir> <examples dir>
  build    T1/T2 tremolos rendered from his plucks by the reference renderer (tools/lab/oud/render_import2.py at HEAD:
           ring 2 and pairs by default, --dry = no ring) with accents (--dyn)
  analyze  the analyzer of HEAD (private copy <proof dir>/heads/<hash>, made by library.py) on each T1/T2 file
  run      tools/lab/proof/witness.py on every test file (T1, T2, the T3 made recordings, example 19), each as its own
           `tools/lab/machine_lock.sh heavy ...`
  score    writes <proof dir>/witness.md

Fixed (before any run):
- T1: one note struck 24 times, every second stroke 6 dB softer (level 0 / -6 with --dyn), 60 and 80 ms apart, on a
  plain course (midi 60, do, string 1) and a wound one (midi 45, la, string 4), ring 2 on (the renderer's default).
  Each file: three slow strokes of the same note 0.6 s apart before and after the tremolo, so the recording has quiet
  moments for the witnesses' bars. Truth = the renderer's note times + 10 ms (its clips start 10 ms before the attack).
- T2: the same with no ring (--dry), and with ring and every stroke's pitch off by a draw from +-20 cents (seed 0).
- Found: true and reported strokes matched one to one, nearest first, within 25 ms. Added (T1/T2): a reported stroke
  inside the tremolo (first true stroke - 25 ms to last + 25 ms) matched to none. Pass (gate, fixed): soft strokes found
  90% or more, loud 97% or more, nothing added.
- T3: the made dev recordings with no two notes (bass included) closer than 250 ms; added = a reported stroke more than
  60 ms from every true note. Pass: added 1% of true notes or fewer.
- T4: example 19: strokes reported in its slow stretches (between written notes more than 250 ms apart, more than 60 ms
  from both) that are not written; and the strokes reported in the gate's clip 10.5-14.5 s (file time = clip time +
  the result's start - 0.3).
Each measure alone is scored the same way from the witness's 'alone' lists.
"""
import glob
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
BANK = os.path.join(ST, 'takes', '2026-11-30-strict-plucks', 'bank')
LOWFA = os.path.join(ST, 'takes', '2026-11-29-balanced-plucks', 'low-fa.wav')
NOTES = {60: ('do', 1), 45: ('laL', 4)}
MEASURES = ('click', 'rebirth', 'phase')


def env():
    e = dict(os.environ)
    e['PATH'] = os.path.join(TOOLS, 'pw', 'node', 'bin') + os.pathsep + TOOLS + os.pathsep + e['PATH']
    return e


def tests(proof):
    W = os.path.join(proof, 'witness')
    out = []
    for f in sorted(glob.glob(os.path.join(W, 't12', '*.json'))):
        if f.endswith(('.result.json', '.witness.json', '.notes.json')):
            continue
        out.append({'id': os.path.basename(f)[:-5], 'kind': 'T1' if '__ring' in f and 'detune' not in f else 'T2',
                    'audio': f[:-5] + '.wav', 'truth': f, 'result': f[:-5] + '.result.json'})
    return out


def build(proof):
    W = os.path.join(proof, 'witness', 't12')
    os.makedirs(W, exist_ok=True)
    rng = np.random.default_rng(0)
    for midi, (key, string) in NOTES.items():
        for gap in (0.06, 0.08):
            for mode in ('ring', 'dry', 'ring-detune'):
                name = f'trem{midi}__{int(gap * 1000)}ms__{mode}'
                notes, trem = [], []
                for k in range(3):
                    notes.append({'t': 0.5 + 0.6 * k, 'midi': midi, 'string': string, 'level': 0.0})
                t0 = 0.5 + 0.6 * 3
                for k in range(24):
                    m = midi + (float(rng.uniform(-0.2, 0.2)) if mode == 'ring-detune' else 0.0)
                    n = {'t': round(t0 + gap * k, 4), 'midi': round(m, 4), 'string': string, 'level': 0.0 if k % 2 == 0 else -6.0}
                    notes.append(n); trem.append({**n, 'soft': k % 2 == 1})
                t1 = t0 + gap * 23 + 0.6
                for k in range(3):
                    notes.append({'t': round(t1 + 0.6 * k, 4), 'midi': midi, 'string': string, 'level': 0.0})
                nj = os.path.join(W, name + '.notes.json')
                json.dump({'notes': notes}, open(nj, 'w'))
                args = [LOCK, 'heavy', 'nice', '-n', '15', sys.executable, os.path.join(REPO, 'tools', 'lab', 'oud', 'render_import2.py'), BANK, nj, LOWFA,
                        os.path.join(W, name + '.wav'), '--dyn'] + (['--dry'] if mode == 'dry' else [])
                subprocess.run(args, check=True, cwd=os.path.join(REPO, 'tools', 'lab', 'oud'), env=env())
                truth = {'strokes': [{'t': round(n['t'] + 0.01, 4), 'soft': n['soft']} for n in trem],
                         'all': [round(n['t'] + 0.01, 4) for n in notes], 'midi': midi, 'gap': gap, 'mode': mode}
                json.dump(truth, open(os.path.join(W, name + '.json'), 'w'))
                print(name, flush=True)


def head_dir(proof):
    d = sorted(glob.glob(os.path.join(proof, 'heads', '*')), key=os.path.getmtime)[-1]
    return d


def analyze(proof):
    d = head_dir(proof)
    for t in tests(proof):
        if os.path.exists(t['result']):
            continue
        with open(t['result'] + '.part', 'w') as fo:
            p = subprocess.run([LOCK, 'heavy', 'nice', '-n', '15', 'node', 'tools/lab/analyze_recording.mjs', t['audio']], cwd=d, env=env(),
                               stdout=fo, stderr=subprocess.DEVNULL)
        if p.returncode == 0:
            os.replace(t['result'] + '.part', t['result'])
        print(t['id'], 'ok' if p.returncode == 0 else 'FAILED', flush=True)


def made_slow(exam):
    out = []
    for x in json.load(open(os.path.join(exam, 'made', 'made.json'))):
        if x['set'] != 'dev':
            continue
        T = sorted([n['t'] for n in x['notes']] + list(x.get('bass', [])))
        if len(T) > 1 and min(np.diff(T)) >= 0.25:
            out.append((x, T))
    return out


def run(proof, exam, examples):
    sys.path.insert(0, os.path.join(REPO, 'tools', 'lab', 'proof'))
    import planted_run as R
    W = os.path.join(proof, 'witness')
    jobs = [(t['audio'], t['result'], t['audio'][:-4] + '.witness.json') for t in tests(proof)]
    for x, T in made_slow(exam):
        wav = os.path.join(exam, 'made', x['audio'])
        jobs.append((wav, R.cache_file(exam, wav), os.path.join(W, 't3', x['id'] + '.witness.json')))
    jobs.append((os.path.join(examples, 'audio', '19.wav'), os.path.join(examples, 'results', '19.json'), os.path.join(W, 't4', 'ex19.witness.json')))
    for audio, res, out in jobs:
        if os.path.exists(out) or not res or not os.path.exists(res):
            continue
        os.makedirs(os.path.dirname(out), exist_ok=True)
        p = subprocess.run([LOCK, 'heavy', 'nice', '-n', '15', sys.executable, os.path.join(HERE, 'witness.py'), audio, res, out], env=env())
        print(os.path.basename(out), 'ok' if p.returncode == 0 else 'FAILED', flush=True)


def match(truth, rep, tol=0.025):
    """one to one, nearest first: -> set of matched truth indices, set of matched report indices"""
    pairs = sorted((abs(a - b), i, j) for i, a in enumerate(truth) for j, b in enumerate(rep) if abs(a - b) <= tol)
    mi, mj = set(), set()
    for _, i, j in pairs:
        if i not in mi and j not in mj:
            mi.add(i); mj.add(j)
    return mi, mj


def score(proof, exam, examples):
    W = os.path.join(proof, 'witness')
    out = ['# Stroke witnesses: the kill test (T1-T4), 2026-11-30, second builder, private', '',
           'Tools: `tools/lab/proof/witness.py`, `witness_test.py` (rules in their first lines). Analyzer for the written notes:',
           f'the private copy of HEAD `{os.path.basename(head_dir(proof))}` for T1/T2; the exam cache (same notes) for T3; 68b73fa for example 19.', '']
    sets = [('two of three', None)] + [(f'{m} alone', m) for m in MEASURES]
    out += ['## T1 and T2: tremolos (24 strokes, every second 6 dB softer)', '',
            'Pass (fixed): soft found 90% or more, loud 97% or more, nothing added between true strokes.', '',
            '| file | test | measure | loud found | soft found | added inside | pass |', '|---|---|---|---|---|---|---|']
    for t in tests(proof):
        wf = t['audio'][:-4] + '.witness.json'
        if not os.path.exists(wf):
            continue
        w = json.load(open(wf))
        tr = json.load(open(t['truth']))
        TT = [s['t'] for s in tr['strokes']]
        soft = [s['soft'] for s in tr['strokes']]
        if 'not_counted' in w:
            out.append(f"| {t['id']} | {t['kind']} | - | not counted: {w['not_counted']} | | | |")
            continue
        for label, m in sets:
            rep = [s['t'] for s in w['strokes']] if m is None else w['alone'][m]
            inside = [r for r in rep if TT[0] - 0.025 <= r <= TT[-1] + 0.025]
            mi, mj = match(TT, inside)
            loud = sum(1 for i in mi if not soft[i]) / sum(1 for s in soft if not s)
            sf = sum(1 for i in mi if soft[i]) / sum(1 for s in soft if s)
            added = len(inside) - len(mj)
            ok = sf >= 0.9 and loud >= 0.97 and added == 0
            out.append(f"| {t['id']} | {t['kind']} | {label} | {100 * loud:.0f}% | {100 * sf:.0f}% | {added} | {'PASS' if ok else 'fail'} |")
    out += ['', '## T3: slow made recordings (no two notes closer than 250 ms)', '',
            'Added = a reported stroke more than 60 ms from every true note. Pass (fixed): added 1% of true notes or fewer.', '',
            '| measure | recordings | true notes | found (within 25 ms) | added | added per true note | pass |', '|---|---|---|---|---|---|---|']
    slow = made_slow(exam)
    for label, m in sets:
        nT = nF = nA = nR = 0
        for x, T in slow:
            wf = os.path.join(W, 't3', x['id'] + '.witness.json')
            if not os.path.exists(wf):
                continue
            w = json.load(open(wf))
            if 'not_counted' in w:
                continue
            nR += 1
            rep = [s['t'] for s in w['strokes']] if m is None else w['alone'][m]
            mi, _ = match(T, rep)
            nT += len(T); nF += len(mi)
            nA += sum(1 for r in rep if np.min(np.abs(np.array(T) - r)) > 0.06)
        if nT:
            out.append(f"| {label} | {nR} | {nT} | {100 * nF / nT:.1f}% | {nA} | {100 * nA / nT:.2f}% | {'PASS' if nA / nT <= 0.01 else 'fail'} |")
    wf = os.path.join(W, 't4', 'ex19.witness.json')
    if os.path.exists(wf):
        w = json.load(open(wf))
        r = json.load(open(os.path.join(examples, 'results', '19.json')))
        T = np.array([r['start'] + n[0] for n in r['notes']])
        lo, hi = r['start'] - 0.3 + 10.5, r['start'] - 0.3 + 14.5
        out += ['', '## T4: example 19', '', f"Quiet moments {w['quiet_moments']}, fade {w['fade_db']} dB from {w['fade_notes']} notes; quiet 99th percentiles {w.get('q99')}.", '',
                '| measure | strokes reported in slow stretches, not written | slow stretches (gaps over 250 ms) | strokes reported in the clip 10.5-14.5 s | written notes there |',
                '|---|---|---|---|---|']
        gaps = [(T[i], T[i + 1]) for i in range(len(T) - 1) if T[i + 1] - T[i] > 0.25]
        for label, m in sets:
            if 'not_counted' in w:
                break
            rep = np.array([s['t'] for s in w['strokes']] if m is None else w['alone'][m])
            ins = sum(1 for a, b in gaps for x in rep if a + 0.06 < x < b - 0.06)
            clip = int(((rep >= lo) & (rep <= hi)).sum())
            out.append(f"| {label} | {ins} | {len(gaps)} | {clip} | {int(((T >= lo) & (T <= hi)).sum())} |")
    open(os.path.join(proof, 'witness.md'), 'w').write('\n'.join(out) + '\n')
    print('\n'.join(out))


if __name__ == '__main__':
    if len(sys.argv) != 5:
        sys.exit(__doc__)
    cmd, proof, exam, examples = sys.argv[1], *[os.path.abspath(p) for p in sys.argv[2:]]
    {'build': lambda: build(proof), 'analyze': lambda: analyze(proof), 'run': lambda: run(proof, exam, examples),
     'score': lambda: score(proof, exam, examples)}[cmd]()
