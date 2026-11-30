"""Which level measure reads a stroke's loudness right? Chosen on exact truth, choice and test kept apart (lead thinker,
2026-12-01, after the first builder's loudness step failed its marks). No analyzer run.

usage: python tools/lab/proof/level_measure.py <proof dir> <out.md>
       python tools/lab/proof/level_measure.py --5b <proof dir> <out.md>   the lead's variant 5b, run once (below)
Material: the twins ladder's step b (render_import2.py --dry --dyn of each twin's notes; Support/State/proof/twins/<name>/)
and the kill test's tremolo files (Support/State/proof/witness/t12/, 24 strokes, every second one asked 6 dB softer).

Truth (fixed before any measure was looked at): render_import2.py is run again in this process on the same notes and
flags (runpy; the render is deterministic) and each note's own voice is taken from it, with its gain, its pluck and the
cut where the next stroke stops it: true level = RMS of that voice alone, 150-4000 Hz, 5-60 ms after its attack (the
first 2 ms frame at half its peak, as tools/lab/oud/pluck_start.py). So the truth holds the bank pluck's own loudness,
which the asked gain does not.
Candidates (the lead's six, fixed before the run; the mix measured at the written pick time t):
 1 plain level 5-60 ms after, 150-4000 Hz          2 plain level 5-80 ms after, broadband (the 2b measure)
 3 power 5-60 ms after minus power 60-5 ms before, 150-4000 Hz, floored at a tenth of the power after
 4 power 5-60 ms after minus power 25-5 ms before, 150-4000 Hz, floored at a tenth
 5 the note's own partials: power in bands of +-30 cents (at least one bin) at its harmonics up to 4 kHz, 5-60 ms after
 6 as 5, minus the same bands 25-5 ms before, floored at a tenth
Every value in dB against its clip's median (truth too). Error = measured - true.
5b (lead, 2026-12-01, defined before its run, run once, no choosing): measure 5, but a level is written only when the
note's own partials are at least 3 dB stronger 5-60 ms after the pick than 25-5 ms before it; otherwise the note gets the
clip's middle level (0 against the median; what the app plays for every note today). Run on the test-half twins and the
12 tremolo files. Marks: among the notes with a level written, within 3 dB for 80% and mean signed error within 1 dB,
twins and tremolos apart; the share left at the middle reported per file and 25% or less on the twins.
Choose on ex19, ex26, ex34 (the first three by name): the highest share within 3 dB, ties to the smaller mean signed
error. Test the chosen one ONCE on ex37, ex41, pilot-auto and the tremolo files. Marks (unchanged): within 3 dB for 80%
of notes; mean signed error within 1 dB; notes under 120 ms after the one before reported apart with the same marks;
tremolo loud-to-soft step within 2 dB of 6 (the true step from the voices is printed beside it).
"""
import glob
import json
import os
import runpy
import sys

import numpy as np
from scipy import signal

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, HERE)
import twin as TW  # noqa: E402
sys.path.insert(0, os.path.join(REPO, 'tools', 'lab', 'oud'))
from pluck_start import attack  # noqa: E402

CHOOSE, TEST = ['ex19', 'ex26', 'ex34'], ['ex37', 'ex41', 'pilot-auto']


def render(nj, flags):
    old = sys.argv
    sys.argv = ['render_import2.py', TW.BANK, nj, TW.LOWFA, os.path.join(os.environ.get('TMPDIR', '/tmp'), 'level_measure_render.wav')] + flags
    try:
        g = runpy.run_path(os.path.join(REPO, 'tools', 'lab', 'oud', 'render_import2.py'))
    finally:
        sys.argv = old
    return g


def band(x, rate):
    return signal.sosfiltfilt(signal.butter(4, [150, 4000], 'bandpass', fs=rate, output='sos'), x)


def pw(x):
    return float(np.mean(x ** 2)) if len(x) else 0.0


def comb_power(x, rate, f0):
    if len(x) < 16:
        return 0.0
    n = 1 << int(np.ceil(np.log2(max(len(x), 4096))))
    S = np.abs(np.fft.rfft(x * np.hanning(len(x)), n)) ** 2
    df = rate / n
    p, k = 0.0, 1
    while k * f0 <= 4000:
        F = k * f0
        lo, hi = int(np.floor(F * 2 ** (-30 / 1200) / df)), int(np.ceil(F * 2 ** (30 / 1200) / df))
        p += S[lo:hi + 1].sum() / len(x)
        k += 1
    return p


def measures(mix, mixb, rate, t, f0):
    i = lambda s: max(0, int(round((t + s) * rate)))
    db = lambda p: 10 * np.log10(p + 1e-20)
    a5, a60, a80 = i(0.005), i(0.06), i(0.08)
    after_b = pw(mixb[a5:a60])
    out = {1: db(after_b), 2: db(pw(mix[a5:a80]))}
    out[3] = db(max(after_b - pw(mixb[i(-0.06):i(-0.005)]), 0.1 * after_b))
    out[4] = db(max(after_b - pw(mixb[i(-0.025):i(-0.005)]), 0.1 * after_b))
    c_after = comb_power(mix[a5:a60], rate, f0)
    c_before = comb_power(mix[i(-0.025):i(-0.005)], rate, f0)
    out[5] = db(c_after)
    out[6] = db(max(c_after - c_before, 0.1 * c_after))
    out['rise5'] = db(c_after) - db(c_before)          # for 5b: the own partials' rise over the 20 ms before
    return out


def file_rows(nj, flags, truth_t=None):
    g = render(nj, flags)
    rate, voices, N = g['rate'], g['voices'], g['N']
    mix = g['mix']
    mixb = band(mix, rate)
    rows = []
    T = [n['t'] for n in N]
    for k, (n, v) in enumerate(zip(N, voices)):
        x = v['x']
        a = attack(x, rate)[0]
        vb = band(x, rate)
        tl = 10 * np.log10(pw(vb[a + int(0.005 * rate):a + int(0.06 * rate)]) + 1e-20)
        t = (v['a'] + a) / rate                         # the attack in the mix = the written pick time
        f0 = 440 * 2 ** ((n['midi'] - 69) / 12)
        m = measures(mix, mixb, rate, t, f0)
        rows.append({'t': t, 'gap': T[k] - T[k - 1] if k else 9.0, 'true': tl, **{f'm{j}': m[j] for j in m if j != 'rise5'}, 'rise5': m['rise5'],
                     'asked': n.get('level'), 'soft': None})
    for key in ['true'] + [f'm{j}' for j in range(1, 7)]:
        med = np.median([r[key] for r in rows])
        for r in rows:
            r[key + '_rel'] = r[key] - med
    return rows


def score(rows, j):
    e = np.array([r[f'm{j}_rel'] - r['true_rel'] for r in rows])
    return {'n': len(e), 'within3': float(np.mean(np.abs(e) <= 3)), 'signed': float(np.mean(e)), 'median_abs': float(np.median(np.abs(e)))}


def fmt(s):
    ok = s['within3'] >= 0.8 and abs(s['signed']) <= 1
    return f"{s['n']} | {100 * s['within3']:.0f}% | {s['signed']:+.2f} | {s['median_abs']:.2f} | {'PASS' if ok else 'fail'}"


def main(proof, outp):
    tw = lambda n: os.path.join(proof, 'twins', n, 'notes.json')
    data = {}
    for n in CHOOSE + TEST:
        data[n] = file_rows(tw(n), ['--dry', '--dyn'])
        print(n, len(data[n]), flush=True)
    trem = {}
    for f in sorted(glob.glob(os.path.join(proof, 'witness', 't12', '*.notes.json'))):
        name = os.path.basename(f)[:-11]
        rows = file_rows(f, ['--dyn'] + (['--dry'] if '__dry' in name else []))
        truth = json.load(open(f[:-11] + '.json'))
        TT = [s['t'] for s in truth['strokes']]
        for r in rows:
            k = int(np.argmin([abs(r['t'] - x) for x in TT]))
            r['soft'] = truth['strokes'][k]['soft'] if abs(r['t'] - TT[k]) < 0.02 else None
        trem[name] = rows
        print(name, flush=True)
    out = ['# Level measure chosen on exact truth (2026-12-01, second builder, private)', '',
           'Tool: `tools/lab/proof/level_measure.py` (rules in its first lines). Truth = each note\'s own voice from the renderer, '
           '150-4000 Hz, 5-60 ms after its attack, against the clip\'s median.', '',
           '## Choosing half (ex19, ex26, ex34): all six candidates', '', '| candidate | notes | within 3 dB | mean signed error, dB | median |error| | marks |', '|---|---|---|---|---|---|']
    C = [r for n in CHOOSE for r in data[n]]
    sc = {j: score(C, j) for j in range(1, 7)}
    for j in range(1, 7):
        out.append(f'| {j} | {fmt(sc[j])} |')
    fast = [r for r in C if r['gap'] < 0.12]
    out += ['', 'Under 120 ms after the note before (choosing half): ' + '; '.join(f"{j}: {100 * score(fast, j)['within3']:.0f}% within 3, {score(fast, j)['signed']:+.2f}" for j in range(1, 7)) + f' ({len(fast)} notes).']
    best = sorted(range(1, 7), key=lambda j: (-sc[j]['within3'], abs(sc[j]['signed'])))[0]
    out += ['', f'**Chosen: candidate {best}.**', '', '## Test half (ex37, ex41, pilot-auto), run once', '',
            '| set | notes | within 3 dB | mean signed error, dB | median |error| | marks |', '|---|---|---|---|---|---|']
    Tt = [r for n in TEST for r in data[n]]
    out.append(f'| all | {fmt(score(Tt, best))} |')
    out.append(f"| under 120 ms | {fmt(score([r for r in Tt if r['gap'] < 0.12], best))} |")
    out.append(f"| 120 ms or more | {fmt(score([r for r in Tt if r['gap'] >= 0.12], best))} |")
    out += ['', '## Tremolo files (24 strokes, every second asked 6 dB softer), the chosen measure', '',
            '| file | loud - soft, measured dB | loud - soft, true (voices) dB | measured within 2 dB of 6 | within 3 dB of truth |', '|---|---|---|---|---|']
    steps = []
    for name, rows in trem.items():
        L = [r for r in rows if r['soft'] is False]; S = [r for r in rows if r['soft'] is True]
        ms = np.mean([r[f'm{best}_rel'] for r in L]) - np.mean([r[f'm{best}_rel'] for r in S])
        ts = np.mean([r['true_rel'] for r in L]) - np.mean([r['true_rel'] for r in S])
        w3 = np.mean([abs(r[f'm{best}_rel'] - r['true_rel']) <= 3 for r in L + S])
        steps.append(ms)
        out.append(f'| {name} | {ms:.2f} | {ts:.2f} | {"yes" if abs(ms - 6) <= 2 else "no"} | {100 * w3:.0f}% |')
    out.append(f'| all files | {np.mean(steps):.2f} | | {sum(abs(s - 6) <= 2 for s in steps)} of {len(steps)} | |')
    open(outp, 'w').write('\n'.join(out) + '\n')
    print('\n'.join(out))


def tremolo_rows(proof):
    trem = {}
    for f in sorted(glob.glob(os.path.join(proof, 'witness', 't12', '*.notes.json'))):
        name = os.path.basename(f)[:-11]
        trem[name] = file_rows(f, ['--dyn'] + (['--dry'] if '__dry' in name else []))
    return trem


def main5b(proof, outp):
    tw = lambda n: os.path.join(proof, 'twins', n, 'notes.json')
    sets = {'twins (test half)': {n: file_rows(tw(n), ['--dry', '--dyn']) for n in TEST}, 'tremolos': tremolo_rows(proof)}
    out = ['# Level measure 5b, run once (2026-12-01, second builder, private)', '',
           "5b = the note's own partials 5-60 ms after the pick, written only when they are 3 dB or more over the same bands 25-5 ms",
           "before; otherwise the clip's middle level. Truth = each note's own voice (as level_measure.py). Run once, nothing chosen.", '']
    verdict = []
    for label, files in sets.items():
        out += [f'## {label}', '', '| file | notes | left at the middle | written: within 3 dB | written: mean signed error, dB |', '|---|---|---|---|---|']
        allw, allmid, alln = [], 0, 0
        for name, rows in files.items():
            w = [r for r in rows if r['rise5'] >= 3]
            e = [r['m5_rel'] - r['true_rel'] for r in w]
            allw += e; allmid += len(rows) - len(w); alln += len(rows)
            out.append(f"| {name} | {len(rows)} | {100 * (len(rows) - len(w)) / len(rows):.0f}% | "
                       f"{(100 * np.mean(np.abs(e) <= 3)) if e else float('nan'):.0f}% | {np.mean(e) if e else float('nan'):+.2f} |")
        w3, sg, mid = float(np.mean(np.abs(allw) <= 3)), float(np.mean(allw)), allmid / alln
        ok = w3 >= 0.8 and abs(sg) <= 1 and (mid <= 0.25 if label.startswith('twins') else True)
        out.append(f"| **all** | {alln} | {100 * mid:.0f}% | {100 * w3:.0f}% | {sg:+.2f} |")
        out += ['', f"**{label}: {'PASS' if ok else 'FAIL'}** (within 3 dB {100 * w3:.0f}%, mark 80; mean {sg:+.2f}, mark 1"
                + (f"; left at the middle {100 * mid:.0f}%, mark 25" if label.startswith('twins') else '') + ').', '']
        verdict.append(ok)
    out.append(f"**5b overall: {'PASS' if all(verdict) else 'FAIL'}.**")
    # the truth, for checking an analyzer's own 5b against it: per audio file, each note's pick time and true level
    # (dB against the clip's median of the voices), and the 5b level this tool reads (None = left at the middle)
    tj = {}
    for label, files in sets.items():
        for name, rows in files.items():
            audio = os.path.join(proof, 'twins', name, 'ladder', 'b.raw.wav') if label.startswith('twins') else os.path.join(proof, 'witness', 't12', name + '.wav')
            tj[name] = {'audio': audio, 'notes': [{'t': round(r['t'], 4), 'true_rel_db': round(r['true_rel'], 2),
                                                   'level_5b_db': round(r['m5_rel'], 2) if r['rise5'] >= 3 else None} for r in rows]}
    json.dump(tj, open(os.path.join(proof, 'level-truth.json'), 'w'), indent=1)
    open(outp, 'w').write('\n'.join(out) + '\n')
    print('\n'.join(out))


if __name__ == '__main__':
    if len(sys.argv) == 4 and sys.argv[1] == '--5b':
        main5b(os.path.abspath(sys.argv[2]), sys.argv[3])
    elif len(sys.argv) == 3:
        main(os.path.abspath(sys.argv[1]), sys.argv[2])
    else:
        sys.exit(__doc__)
