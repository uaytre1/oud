"""Runner for the planted exam (B1): make the planted copies, then run the analyzer on each copy, one at a time.

usage: python tools/lab/proof/planted_run.py <plant|render|analyze|list> <proof dir> <exam dir> <examples dir> <analyzer dir>
  (set PILOT=1 for the gate's pilot: owner-video1, examples 16, 36 and 41, and six made recordings)
  plant    make the copies of every recording (plant.py) into <proof dir>/planted/<name>/ (skips one already made)
           real recordings: target 150 plants (pilot 60); made: target 40, at most 5 copies, no speed twins
  render   made recordings only: every copy again with each plant truly rendered (render_made.py, check (a)):
           copy<k>_r.wav, same time, pitch and level over the bed
  analyze  run `node tools/lab/analyze_recording.mjs` from <analyzer dir> (the private copy of HEAD's analyzer) on every
           copy without a result, each copy as its own `tools/lab/machine_lock.sh heavy nice -n 15 ...` (the shared Mac's
           lock: a waiting timing test goes first). Resumable.
  --only <name>  plant / render one recording (so a shell loop can take the lock once per recording)
  list     the recordings, which are sealed, and how many copies are made and analysed

Recordings: the four real dev recordings, the example videos 16-42 (Support/State/examples), and the made dev recordings
for the exam of the exam: one variant per made dev chart, v0 and v1 alternating by sorted chart id (20 recordings), so
the analyzer time stays about 6 hours.
Sealed (gate: "every third, starting with your first"): of the numbered examples in order 16, 18, 19, ... 42, every third
from 16; of the four real dev recordings (no numbers), every third from the first. Their planted results are printed as
totals only.
"""
import hashlib
import json
import os
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
REAL = ['hob-min-tihib-player-1', 'owner-video1', 'pilot-auto', 'pilot-song1']
EXAMPLES = ['16', '18', '19', '21', '26', '29', '30', '31', '32', '33', '34', '35', '36', '37', '38', '39', '40', '41', '42']
BANK_REL = os.path.join('takes', '2026-11-30-strict-plucks', 'bank')
CACHE_HASH = 'c50949515d'   # the exam's cache of HEAD 92b1e03's analyzer (same notes as the private copy, 68b73fa)


def sealed(name):
    if name in REAL:
        return REAL.index(name) % 3 == 0
    if name.startswith('ex'):
        return EXAMPLES.index(name[2:]) % 3 == 0
    return False


def cache_file(exam, wav):
    """score.mjs's cache file of a recording (resultFile: path as passed, size, mtime in ms)"""
    rel = os.path.join(os.path.relpath(exam, REPO), os.path.relpath(wav, exam))
    st = os.stat(wav)
    for a in (os.path.join('..', 'Support', 'State', 'exam', os.path.relpath(wav, exam)), rel, wav, os.path.realpath(wav)):
        for m in (round(st.st_mtime_ns / 1e6), int(st.st_mtime * 1000)):
            f = os.path.join(exam, 'cache', CACHE_HASH, hashlib.sha1(f'{a}|{st.st_size}|{m}'.encode()).hexdigest()[:12] + '.json')
            if os.path.exists(f):
                return f
    return None


def recordings(proof, exam, examples):
    out = []
    for n in REAL:
        out.append({'name': n, 'kind': 'real', 'audio': os.path.join(exam, 'real', 'tuned', n + '__+0.wav'),
                    'result': os.path.join(proof, 'results', n + '.json')})
    for n in EXAMPLES:
        out.append({'name': 'ex' + n, 'kind': 'real', 'audio': os.path.join(examples, 'audio', n + '.wav'),
                    'result': os.path.join(examples, 'results', n + '.json')})
    made = [x for x in json.load(open(os.path.join(exam, 'made', 'made.json'))) if x['set'] == 'dev']
    charts = sorted({x['id'].rsplit('__v', 1)[0] for x in made})
    for i, c in enumerate(charts):
        x = next(m for m in made if m['id'] == f'{c}__v{i % 2}')
        wav = os.path.join(exam, 'made', x['audio'])
        out.append({'name': 'made-' + x['id'], 'kind': 'made', 'audio': wav, 'result': cache_file(exam, wav), 'truth': x})
    for o in out:
        o['sealed'] = sealed(o['name'])
    if os.environ.get('PILOT'):
        # the six made dev charts with the most notes (the ten-notes rule leaves short drills almost no plants)
        made_all = sorted([o for o in out if o['kind'] == 'made'], key=lambda o: -len(o['truth']['notes']))
        keep = {'owner-video1', 'ex16', 'ex36', 'ex41'} | {o['name'] for o in made_all[:6]}
        out = [o for o in out if o['name'] in keep]
    return out


def notes_strings():
    """key -> string, from js/notes.js"""
    import re
    src = open(os.path.join(REPO, 'js', 'notes.js')).read()
    return {m.group(1): int(m.group(2)) for m in re.finditer(r"(\w+)\s*:\s*\{[^}]*?string\s*:\s*(\d+)", src)}


def py():
    return sys.executable


def main(argv):
    only = None
    if '--only' in argv:
        i = argv.index('--only'); only = argv[i + 1]; argv = argv[:i] + argv[i + 2:]
    if len(argv) != 6:
        sys.exit(__doc__)
    cmd, proof, exam, examples, analyzer = argv[1:]
    proof, exam, examples, analyzer = (os.path.abspath(p) for p in (proof, exam, examples, analyzer))
    recs = recordings(proof, exam, examples)
    if only:
        recs = [r for r in recs if r['name'] == only]
    base = os.path.join(proof, 'planted')
    if cmd == 'list':
        for r in recs:
            d = os.path.join(base, r['name'])
            man = os.path.join(d, 'manifest.json')
            m = json.load(open(man)) if os.path.exists(man) else None
            files = ([c['file'] for c in m['copies']] + [t['file'] for t in m['twins']]) if m else []
            done = sum(os.path.exists(os.path.join(d, f[:-4] + '.json')) for f in files)
            print(f"{r['name']:<52} {'SEALED' if r['sealed'] else 'open  '} result {'ok' if r['result'] else 'MISSING'}"
                  f"  copies {len(files)} analysed {done}" + (f"  plants {len(m['plants'])}" if m else ''))
        return
    if cmd == 'plant':
        for r in recs:
            d = os.path.join(base, r['name'])
            if os.path.exists(os.path.join(d, 'manifest.json')):
                continue
            if not r['result']:
                print(f"{r['name']}: no analyzer result, skipped")
                continue
            extra = ['--target', '60' if os.environ.get('PILOT') else '150'] if r['kind'] == 'real' else \
                ['--target', '40', '--max-copies', '4' if os.environ.get('PILOT') else '5', '--no-twins']
            subprocess.run(['nice', '-n', '15', py(), os.path.join(HERE, 'plant.py'), r['audio'], r['result'], d, r['name'],
                            '--bank', os.path.join(proof, '..', BANK_REL)] + extra, check=True)
        return
    if cmd == 'render':
        import numpy as np
        import soundfile as sf
        sys.path.insert(0, HERE)
        import render_made as RM
        import plant as PL
        bal = os.path.join(proof, '..', 'takes', '2026-11-29-balanced-plucks')
        B = RM.Bank(os.path.join(bal, 'bank'), os.path.join(bal, 'low-fa.wav'))
        C = {c['id']: c for c in json.load(open(os.path.join(exam, 'charts.json')))['made']}
        strings = notes_strings()
        for r in recs:
            if r['kind'] != 'made':
                continue
            d = os.path.join(base, r['name'])
            m = json.load(open(os.path.join(d, 'manifest.json')))
            cid, v = r['truth']['id'].rsplit('__v', 1)
            _, norm, off = RM.render(C[cid], int(v), B)
            bed, brate = sf.read(r['audio'])
            for c in m['copies']:
                out = os.path.join(d, c['file'][:-4] + '_r.wav')
                if os.path.exists(out):
                    continue
                extras = []
                for p in m['plants']:
                    if p['copy'] != c['copy']:
                        continue
                    st = strings[p['truth_key']]
                    clip, src = B.pluck(p['truth_midi'] - off, st, {})
                    import librosa
                    clip = librosa.resample(clip, orig_sr=B.rate, target_sr=B.rate * 2 ** ((src - p['truth_midi']) / 12)) if abs(p['truth_midi'] - src) > 0.02 else clip
                    a = int(round((p['t'] - 0.01) * brate))   # the bank clip starts 10 ms before its attack
                    x = clip[:int(0.415 * B.rate)] * norm
                    up = lambda z: librosa.resample(z, orig_sr=brate, target_sr=PL.SR) if brate != PL.SR else z
                    P, Bd = PL.spectrum_power(up(x)), PL.spectrum_power(up(bed[a:a + len(x)]))
                    band = P >= P.max() * 10 ** (-20 / 10)
                    have = 10 * np.log10(P[band].sum() + 1e-20) - 10 * np.log10(Bd[band].sum() + 1e-20)
                    extras.append({'t': p['t'] - 0.01, 'midi': p['truth_midi'], 'string': st, 'gain': 10 ** ((p['level_over_bed'] - have) / 20)})
                mix, _, _ = RM.render(C[cid], int(v), B, extras, norm)
                sf.write(out, mix, B.rate, subtype='PCM_16')
                print(f"{r['name']} {os.path.basename(out)}: {len(extras)} rendered", flush=True)
        return
    if cmd == 'analyze':
        env = dict(os.environ)
        env['PATH'] = os.path.join(REPO, '..', 'Support', 'Tools', 'pw', 'node', 'bin') + os.pathsep + \
            os.path.join(REPO, '..', 'Support', 'Tools') + os.pathsep + env['PATH']
        jobs = []
        for r in recs:
            d = os.path.join(base, r['name'])
            man = os.path.join(d, 'manifest.json')
            if not os.path.exists(man):
                continue
            m = json.load(open(man))
            files = [c['file'] for c in m['copies']] + [t['file'] for t in m['twins']]
            files += [c['file'][:-4] + '_r.wav' for c in m['copies'] if os.path.exists(os.path.join(d, c['file'][:-4] + '_r.wav'))]
            for f in files:
                if not os.path.exists(os.path.join(d, f[:-4] + '.json')):
                    jobs.append(os.path.join(d, f))
        print(f'{len(jobs)} copies to analyse', flush=True)
        for k, wav in enumerate(jobs):
            t0 = time.time()
            out = wav[:-4] + '.json'
            with open(out + '.part', 'w') as fo, open(wav[:-4] + '.log', 'w') as fe:
                p = subprocess.run([os.path.join(REPO, 'tools', 'lab', 'machine_lock.sh'), 'heavy', 'nice', '-n', '15', 'node',
                                    'tools/lab/analyze_recording.mjs', wav], cwd=analyzer, env=env,
                                   stdout=fo, stderr=fe)
            if p.returncode == 0:
                os.replace(out + '.part', out)
            else:
                os.remove(out + '.part')
                print(f'FAILED {wav}', flush=True)
            print(f'{k + 1}/{len(jobs)} {os.path.relpath(wav, base)} {time.time() - t0:.0f} s', flush=True)
        print('ALLDONE', flush=True)
        return
    sys.exit(__doc__)


if __name__ == '__main__':
    main(sys.argv)
