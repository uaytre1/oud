"""Sealed tremolos (gate, 2026-11-30): a second tremolo set for the gate's final run only. Nobody else opens them: this
tool makes the files and checks only that each truth holds 24 + 6 strokes and that the file is not silent. It never
runs the analyzer or a witness and prints no measure of the sound.

usage: python tools/lab/proof/sealed_tremolos.py <out dir>      (private: Support/State/proof/sealed-tremolos)

Same tool and rules as the kill test (witness_test.py build: the reference renderer render_import2.py at HEAD with
--dyn, his strict bank and low fa; 24 strokes, three slow strokes 0.6 s apart before and after; truth = note time +
10 ms), but: pitches 50 (re, course 3), 55 (sol, course 2) and 63 (a fingered note on course 1: the bank has no 62 on
course 1, so the nearest it has); spacings 70 and 100 ms; the soft stroke 4 dB and 9 dB under the loud one (loud +2 /
soft -2, or +4.5 / -4.5, slow strokes 0, so the renderer's +-6 dB clip around the median never cuts them); dry
(--dry), ring (the renderer's defaults: ring 2 and pairs), and ring with each stroke's pitch off by a draw from +-20
cents (seed 20261201, in the manifest). 3 x 2 x 2 x 3 = 36 files. Each render as its own machine-lock turn, sleep 7.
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
import witness_test as WT  # noqa: E402

PITCHES = {50: ('re', 3), 55: ('sol', 2), 63: ('miH (fingered, course 1; no 62 in the bank)', 1)}
SEED = 20261201


def main(out):
    out = os.path.abspath(out)
    os.makedirs(out, exist_ok=True)
    rng = np.random.default_rng(SEED)
    man = {'seed': SEED, 'rule': __doc__.split('\n\n')[1], 'files': []}
    for midi, (name, string) in PITCHES.items():
        for gap in (0.07, 0.10):
            for under in (4, 9):
                for mode in ('dry', 'ring', 'ring-detune'):
                    fid = f'st{midi}__{int(gap * 1000)}ms__soft{under}__{mode}'
                    loud, soft = under / 2, -under / 2
                    notes, trem = [], []
                    for k in range(3):
                        notes.append({'t': 0.5 + 0.6 * k, 'midi': midi, 'string': string, 'level': 0.0})
                    t0 = 0.5 + 0.6 * 3
                    for k in range(24):
                        m = midi + (float(rng.uniform(-0.2, 0.2)) if mode == 'ring-detune' else 0.0)
                        n = {'t': round(t0 + gap * k, 4), 'midi': round(m, 4), 'string': string, 'level': loud if k % 2 == 0 else soft}
                        notes.append(n); trem.append({**n, 'soft': k % 2 == 1})
                    t1 = t0 + gap * 23 + 0.6
                    for k in range(3):
                        notes.append({'t': round(t1 + 0.6 * k, 4), 'midi': midi, 'string': string, 'level': 0.0})
                    nj = os.path.join(out, fid + '.notes.json')
                    json.dump({'notes': notes}, open(nj, 'w'))
                    wav = os.path.join(out, fid + '.wav')
                    if not os.path.exists(wav):
                        subprocess.run([WT.LOCK, 'heavy', 'nice', '-n', '15', sys.executable, os.path.join(REPO, 'tools', 'lab', 'oud', 'render_import2.py'),
                                        WT.BANK, nj, WT.LOWFA, wav, '--dyn'] + (['--dry'] if mode == 'dry' else []),
                                       check=True, cwd=os.path.join(REPO, 'tools', 'lab', 'oud'), stdout=subprocess.DEVNULL, env=WT.env())
                        time.sleep(7)
                    truth = {'strokes': [{'t': round(n['t'] + 0.01, 4), 'soft': n['soft'], 'midi': n['midi']} for n in trem],
                             'slow': [round(n['t'] + 0.01, 4) for n in notes if n not in trem], 'midi': midi, 'string': string,
                             'gap': gap, 'soft_under_db': under, 'mode': mode}
                    json.dump(truth, open(os.path.join(out, fid + '.truth.json'), 'w'))
                    man['files'].append(fid)
    json.dump(man, open(os.path.join(out, 'manifest.json'), 'w'), indent=1)
    # the only checks: stroke counts in the truth, and the file is not silent
    bad = []
    for fid in man['files']:
        t = json.load(open(os.path.join(out, fid + '.truth.json')))
        x, _ = sf.read(os.path.join(out, fid + '.wav'))
        if len(t['strokes']) != 24 or len(t['slow']) != 6 or not np.abs(x).max() > 1e-3:
            bad.append(fid)
    print(f"{len(man['files'])} files made; truth 24 + 6 strokes and not silent: {len(man['files']) - len(bad)} of {len(man['files'])}"
          + (f"; FAILED: {bad}" if bad else ''))


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
