"""Tests of the pulse (Roll call step 1, test G). All audio and results private under Support/State.

usage: python tools/lab/proof/pulse_tests.py <command> <proof dir> <exam dir>
  calibrate  the strength bar from planted tremolos (seed 1, first-half anchors) in the real recordings
             (the four real dev recordings and the example videos except 19, each only with 4 anchors or more)
  planted    tests 1 and 2: held-back anchors planted 8/16/24 times, 80/100/125/160 ms apart, at 0/-6/-12 dB,
             into quiet and into ringing, without and with +-10% jitter (seed 2): rate within 3% and count within 1
  made       tests 3 and 4: the made dev tremolo-prep recordings against their true notes; zero runs in the made dev
             recordings with no two notes closer than 250 ms
The analyzer results of the real recordings are <proof dir>/results/<name>.json.

Fixed choices (before any run):
- Anchor = a written note with no 'g' flag at least 250 ms from every other written note; anchors alternate into a first
  half (calibration) and a held-back half (tests). A planted stroke = 300 ms from 20 ms before the anchor, 5 ms fades.
- Quiet = the recording's quietest 0.5 s inside its playing with no click rise of 6 dB, repeated with 50 ms cross-fades.
  Ringing = the recording itself, the plant starting 50 ms into one of its ten longest gaps between written notes
  (seeded); the real recordings have no 4 s gaps, so most of a long plant lies over the player's own notes.
- The planted slice ends 20 ms before the anchor's next written note (anchors are 250 ms or more apart), at most 300 ms.
- Each trial is analysed on its own excerpt: 2 s before the plant to 2 s after it.
- Found = a run overlapping the plant whose rate is within 3% of the true rate and whose strokes inside the plant
  (half a period either side) number within 1 of the planted count.
"""
import json
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pulse  # noqa: E402

REAL = ['hob-min-tihib-player-1', 'owner-video1', 'pilot-auto', 'pilot-song1']
EXAMPLES = ['16', '18', '21', '26', '29', '30', '31', '32', '33', '34', '35', '36']   # 19 left out: nothing is set from it
MIN_ANCHORS = 4   # so each half has 2 or more
COUNTS, GAPS, LEVELS, PLACES = (8, 16, 24), (0.080, 0.100, 0.125, 0.160), (0, -6, -12), ('quiet', 'ringing')
SR = pulse.SR


def anchors(result):
    notes = result['notes']
    T = np.array([result['start'] + n[0] for n in notes])
    out = []
    for i, n in enumerate(notes):
        if len(n) > 3 and n[3] == 'g':
            continue
        d = np.abs(T - T[i])
        d[i] = 9
        if d.min() >= 0.25:
            out.append(float(T[i]))
    return out[0::2], out[1::2], T


def cut(y, a, T=None):
    """the anchor from 20 ms before it, up to 20 ms before the next written note (at least 250 ms), at most 300 ms"""
    i0 = int(round((a - 0.02) * SR))
    nxt = [t for t in (T if T is not None else []) if t > a + 0.001]
    length = min(0.3, (min(nxt) - a) if nxt else 0.3)
    seg = y[max(0, i0):i0 + int(length * SR)].copy()
    f = int(0.005 * SR)
    seg[:f] *= np.linspace(0, 1, f)
    seg[-f:] *= np.linspace(1, 0, f)
    return seg


def quiet_bed(y, T, length):
    w, h = int(0.5 * SR), int(0.1 * SR)
    lo, hi = int(T[0] * SR), int(T[-1] * SR) - w
    best, bi, any_best, any_i = np.inf, None, np.inf, lo
    for i in range(lo, max(lo + 1, hi), h):
        v = np.sqrt(np.mean(y[i:i + w] ** 2))
        if v < any_best:
            any_best, any_i = v, i
        if v < best and pulse.click_rise(y[i:i + w])[1].max() < 6:   # no click in the bed itself
            best, bi = v, i
    bi = any_i if bi is None else bi
    piece = y[bi:bi + w]
    xf = int(0.05 * SR)
    out = np.zeros(int(length * SR) + w)
    pos = 0
    ramp = np.linspace(0, 1, xf)
    while pos < len(out):
        p = piece.copy()
        p[:xf] *= ramp
        p[-xf:] *= ramp[::-1]
        n = min(len(p), len(out) - pos)
        out[pos:pos + n] += p[:n]
        pos += w - xf
    return out[:int(length * SR)]


def plant_times(n, gap, jitter, rng):
    t = np.arange(n) * gap
    if jitter:
        t = t + rng.uniform(-0.1, 0.1, n) * gap
        t -= t[0]
    return t


def trial(y, T, gaps_start, seg, n, gap, level, place, jitter, rng):
    """-> (excerpt, plant start, plant end, true stroke times in the excerpt)."""
    tau = plant_times(n, gap, jitter, rng)
    span = tau[-1] + 0.3
    if place == 'quiet':
        ex = quiet_bed(y, T, span + 4)
    else:
        g0 = gaps_start[rng.integers(len(gaps_start))] + 0.05
        i0 = int((g0 - 2) * SR)
        ex = y[i0:i0 + int((span + 4) * SR)].copy()
    g = 10 ** (level / 20)
    for tk in tau:
        j = int(round((2 + tk) * SR))
        m = min(len(seg), len(ex) - j)
        ex[j:j + m] += g * seg[:m]
    return ex, 2 + 0.02, 2 + 0.02 + tau[-1], 2 + 0.02 + tau


def gap_starts(T, need):
    """starts of the ten longest gaps between written notes with room for 2 s before and `need` s after."""
    g = np.diff(T)
    order = np.argsort(-g)
    out = [float(T[i]) for i in order if T[i] - 2 > 0 and T[i] + need < T[-1]][:10]
    return out


def load_real(proof):
    """every real recording with MIN_ANCHORS anchors or more: the four real dev recordings and the examples (not 19)"""
    ex = os.path.join(proof, '..', 'examples')
    items = [(n, os.path.join(EXAM, 'real', 'tuned', n + '__+0.wav'), os.path.join(proof, 'results', n + '.json')) for n in REAL]
    items += [('ex' + n, os.path.join(ex, 'audio', n + '.wav'), os.path.join(ex, 'results', n + '.json')) for n in EXAMPLES]
    out = []
    for name, wav, res in items:
        r = json.load(open(res))
        first, held, _ = anchors(r)
        if len(first) + len(held) < MIN_ANCHORS:
            print(f'  {name}: {len(first) + len(held)} anchors, left out')
            continue
        out.append((name, pulse.load(wav), r))
    return out


def strengths(ex, ps, pe, P):
    t, r = pulse.click_rise(ex)
    c, lag, st = pulse.repeat_strength(r)
    ct = c * pulse.DT
    inside = (ct >= ps + 3 * P) & (ct <= pe - 3 * P)
    return st[inside]


def calibrate(proof):
    rng = np.random.default_rng(1)
    A, B, RAW = [], [], []
    for name, y, r in load_real(proof):
        first, held, T = anchors(r)
        gs = gap_starts(T, 24 * 0.16 * 1.1 + 2.5)
        for jitter in (False, True):
            for n in COUNTS:
                for gap in GAPS:
                    for level in LEVELS:
                        for place in PLACES:
                            a = first[rng.integers(len(first))]
                            seed = int(rng.integers(1 << 30))
                            ex, ps, pe, _ = trial(y, T, gs, cut(y, a, T), n, gap, level, place, jitter, np.random.default_rng(seed))
                            ex0, _, _, _ = trial(y, T, gs, cut(y, a, T) * 0, n, gap, level, place, jitter, np.random.default_rng(seed))
                            s1, s0 = strengths(ex, ps, pe, gap), strengths(ex0, ps, pe, gap)
                            if len(s1) and not np.all(np.isnan(s1)):
                                A.append(float(np.nanmedian(s1)))
                                RAW.append({'rec': name, 'jitter': jitter, 'n': n, 'gap': gap, 'level': level, 'place': place,
                                            'planted': A[-1], 'null': float(np.nanmax(s0)) if len(s0) and not np.all(np.isnan(s0)) else None})
                            if len(s0) and not np.all(np.isnan(s0)):
                                B.append(float(np.nanmax(s0)))
    a10, b99 = float(np.percentile(A, 10)), float(np.percentile(B, 99))
    res = {'planted_trials': len(A), 'null_trials': len(B), 'planted_p10': round(a10, 4), 'null_p99': round(b99, 4),
           'bar': round((a10 + b99) / 2, 4), 'planted_pcts_5_25_50_75_95': [round(float(np.percentile(A, q)), 3) for q in (5, 25, 50, 75, 95)],
           'null_pcts_5_25_50_75_95_99': [round(float(np.percentile(B, q)), 3) for q in (5, 25, 50, 75, 95, 99)]}
    res['raw'] = RAW
    json.dump(res, open(os.path.join(proof, 'pulse-calibration.json'), 'w'), indent=1)
    res.pop('raw')
    print(json.dumps(res))


def planted(proof):
    rows = []
    for jitter in (False, True):
        rng = np.random.default_rng(2 if not jitter else 3)
        for name, y, r in load_real(proof):
            first, held, T = anchors(r)
            gs = gap_starts(T, 24 * 0.16 * 1.1 + 2.5)
            for n in COUNTS:
                for gap in GAPS:
                    for level in LEVELS:
                        for place in PLACES:
                            a = held[rng.integers(len(held))]
                            ex, ps, pe, truth = trial(y, T, gs, cut(y, a, T), n, gap, level, place, jitter, rng)
                            runs = pulse.analyse(ex)
                            ov = [(min(u['end'], pe + 0.3) - max(u['start'], ps), u) for u in runs if u['end'] >= ps and u['start'] <= pe + 0.3]
                            u = max(ov, key=lambda o: o[0])[1] if ov else None
                            # strokes counted inside the plant only: "ringing" lies over the player's own notes
                            rate = u['rate'] if u else None
                            count = sum(1 for s in u['strokes'] if ps - gap / 2 <= s <= pe + gap / 2) if u else 0
                            tr = 1 / gap  # jitter is symmetric: the mean spacing stays `gap` on average
                            if jitter:
                                tr = (n - 1) / (truth[-1] - truth[0])
                            ok = bool(u and abs(rate - tr) / tr <= 0.03 and abs(count - n) <= 1)
                            rows.append({'rec': name, 'jitter': jitter, 'n': n, 'gap': gap, 'level': level, 'place': place,
                                         'anchor': round(a, 3), 'true_rate': round(tr, 3), 'rate': rate, 'count': count,
                                         'runs': len(runs), 'found': ok})
    json.dump(rows, open(os.path.join(proof, 'pulse-planted.json'), 'w'), indent=1)
    for jitter in (False, True):
        R = [x for x in rows if x['jitter'] == jitter]
        print(f"jitter {'+-10%' if jitter else 'none'}: found {sum(x['found'] for x in R)}/{len(R)} = {100 * np.mean([x['found'] for x in R]):.1f}%")
        for key, vals in (('level', LEVELS), ('place', PLACES), ('gap', GAPS), ('n', COUNTS), ('rec', sorted({x['rec'] for x in R}))):
            print('  by', key, ' '.join(f"{v}: {sum(x['found'] for x in R if x[key] == v)}/{sum(1 for x in R if x[key] == v)}" for v in vals))


def made(exam):
    m = json.load(open(os.path.join(exam, 'made', 'made.json')))
    out = {'tremolo': [], 'slow': []}
    for x in m:
        if x['set'] != 'dev':
            continue
        T = sorted([n['t'] for n in x['notes']] + [b if not isinstance(b, dict) else b['t'] for b in x.get('bass', [])])
        mg = min(np.diff(T)) if len(T) > 1 else 9
        tremolo = 'tremolo-prep' in x['id']
        if not tremolo and mg < 0.25:
            continue
        runs = pulse.analyse(pulse.load(os.path.join(exam, 'made', x['audio'])))
        S = np.array([s for u in runs for s in u['strokes']])
        Ta = np.array(T)
        if tremolo:
            found = int(sum(1 for t in Ta if len(S) and np.min(np.abs(S - t)) <= 0.04))
            added = [float(s) for s in S if np.min(np.abs(Ta - s)) > 0.04]
            inruns = int(sum(1 for t in Ta if any(u['start'] - 0.04 <= t <= u['end'] for u in runs)))
            out['tremolo'].append({'id': x['id'], 'true': len(Ta), 'found': found, 'true_inside_runs': inruns, 'added': len(added),
                                   'added_first10': [round(a, 3) for a in added[:10]],
                                   'runs': [[u['start'], u['end'], u['rate'], len(u['strokes']), len(u['rests'])] for u in runs]})
        else:
            out['slow'].append({'id': x['id'], 'min_gap': round(float(mg), 3), 'runs': len(runs),
                                'run_list': [[u['start'], u['end'], u['rate'], len(u['strokes'])] for u in runs]})
    json.dump(out, open(os.path.join(PROOF, 'pulse-made.json'), 'w'), indent=1)
    for t in out['tremolo']:
        print(f"{t['id']}: true {t['true']}, found {t['found']} ({100 * t['found'] / t['true']:.1f}%), inside runs {t['true_inside_runs']}, added {t['added']}, runs {len(t['runs'])}")
    print(f"slow recordings: {len(out['slow'])}, with a run: {sum(1 for s in out['slow'] if s['runs'])}, runs in all: {sum(s['runs'] for s in out['slow'])}")


if __name__ == '__main__':
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    cmd, PROOF, EXAM = sys.argv[1:]
    if cmd == 'calibrate':
        calibrate(PROOF)
    elif cmd == 'planted':
        planted(PROOF)
    elif cmd == 'made':
        made(EXAM)
    else:
        sys.exit(__doc__)
