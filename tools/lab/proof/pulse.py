"""The pulse: count fast strokes on the swing of the risha (Roll call step 1, test G; thinker round 8, idea 3).

Owner, 2026-11-30, on a new video: "messed up badly on the tremolo"; "missing thing should be added and the small stuff
too". In fast playing the risha swings evenly, down and up, so the swing is measured first (the strongest repeat time
of the treble clicks) and the strokes are counted on it. A slot with no click is a rest; nothing is added outside a run.
Sound only, and it shares no code with the analyzer (js/upload-analyze.js).

usage: python tools/lab/proof/pulse.py <audio> <result.json> <out.json> [--from S --to S]
  <result.json>  the analyzer's result on the same audio (only for "missed" and "notes on no slot"); '-' for none
  --from/--to    report only runs that overlap this stretch (seconds of the audio file)

Fixed rules (none set from example 19 or any upload):
 a. Click level: 256-point spectrum every 128 samples at 44.1 kHz (2.9 ms), energy 3-9 kHz in dB. Rise = level minus
    the lowest level of the 5 frames before (15 ms), at least 0.
 b. Repeat: the rise less 3 dB (at least 0: smaller rises are the band's own noise), every 20 ms, for each lag L from 70 to 250 ms, smoothed (Gaussian, sigma L/10) and correlated with
    itself L later over a window of 6 L (about 6 strokes) centred there. The lag = the shortest
    lag whose correlation is a local peak and at least 0.8 of the best (so the swing, not every second stroke). Strength =
    that correlation. A run = consecutive windows with strength >= STRENGTH_BAR and a lag within 10% of their median,
    spanning first window centre - 3 L to last window centre + 3 L; overlapping runs with lags within 10% are merged.
    STRENGTH_BAR was set from planted tremolos only (pulse_tests.py calibrate; see the value below).
 c. Slots: the grid of the run's period whose phase collects the most smoothed rise; each slot looks for the highest rise
    within 25% of the period of where it is expected (expected = the last stroke + period, else the last slot + period).
    The run's own bar = the median rise in the 0.5 s before the run + half of (median slot rise - that). A slot at or over
    it is a stroke, under it a rest. Rests at both ends are cut. A run is kept if (last stroke - first stroke + period)
    >= 0.6 s.
 d. Missed stroke = a stroke with no written note within 40 ms. Note on no slot = a written note inside a run with no
    slot (stroke or rest) within 40 ms.
"""
import json
import sys

import numpy as np

SR = 44100
NFFT, HOP = 256, 128
DT = HOP / SR
LAG_MIN, LAG_MAX = 0.070, 0.250
STEP = 0.020
SIGMA = 0.008
# STRENGTH_BAR: set by `pulse_tests.py calibrate` (seed 1, first-half anchors, planted tremolos in the four real dev
# recordings): halfway between the 10th percentile of strength inside planted tremolos and the 99th percentile at the
# same windows before planting. See ../Support/State/proof/pulse.md for the numbers.
STRENGTH_BAR = 0.5734   # 2026-11-30 calibrate: planted p10 0.2401, null p99 0.9068 (1150 planted, 1138 null windows)
NEAR = 0.040
FLOOR_DB = 3.0


def load(path):
    import librosa
    y, _ = librosa.load(path, sr=SR, mono=True)
    return y.astype(np.float64)


def click_rise(y):
    """a. -> (frame times, rise in dB >= 0)."""
    n = 1 + max(0, (len(y) - NFFT)) // HOP
    idx = np.arange(NFFT)[None, :] + HOP * np.arange(n)[:, None]
    fr = y[np.minimum(idx, len(y) - 1)] * np.hanning(NFFT)[None, :]
    S = np.abs(np.fft.rfft(fr, axis=1)) ** 2
    f = np.fft.rfftfreq(NFFT, 1 / SR)
    band = (f >= 3000) & (f <= 9000)
    c = 10 * np.log10(S[:, band].sum(axis=1) + 1e-12)
    lo = np.full_like(c, np.inf)
    for k in range(1, 6):
        lo[k:] = np.minimum(lo[k:], c[:-k])
    r = np.maximum(0, c - lo)
    r[:5] = 0
    t = (np.arange(n) * HOP + NFFT / 2) / SR
    return t, r


def smooth(r, sigma=SIGMA):
    r = np.maximum(0, r - FLOOR_DB)   # rises under 3 dB are the band's own noise, not clicks
    s = sigma / DT
    k = np.arange(-int(4 * s), int(4 * s) + 1)
    g = np.exp(-0.5 * (k / s) ** 2)
    return np.convolve(r, g / g.sum(), mode='same')


def repeat_strength(r):
    """b. -> centres (frame index), chosen lag (frames, float), strength. r = the click rise; for each lag it is
    smoothed by a tenth of the lag, so a hand that is 10% uneven still lines up with itself."""
    lags = np.arange(int(np.ceil(LAG_MIN / DT)), int(LAG_MAX / DT) + 1)
    n = len(r)
    step = max(1, int(round(STEP / DT)))
    centres = np.arange(0, n, step)
    AC = np.full((len(centres), len(lags)), np.nan)
    n = len(r)
    for j, L in enumerate(lags):
        if n <= L + 2:
            continue
        x = smooth(r, L * DT / 10)
        a, b = x[:-L], x[L:]
        cs = lambda v: np.concatenate([[0.0], np.cumsum(v)])
        Sa, Sb, Saa, Sbb, Sab = cs(a), cs(b), cs(a * a), cs(b * b), cs(a * b)
        half = 3 * L
        i0 = centres - half
        i1 = centres + half - L
        ok = (i0 >= 0) & (i1 <= len(a)) & (i1 - i0 > 2)
        i0c, i1c = np.clip(i0, 0, len(a)), np.clip(i1, 0, len(a))
        m = (i1c - i0c).astype(float)
        m[m < 1] = 1
        sa, sb = Sa[i1c] - Sa[i0c], Sb[i1c] - Sb[i0c]
        va = Saa[i1c] - Saa[i0c] - sa * sa / m
        vb = Sbb[i1c] - Sbb[i0c] - sb * sb / m
        cab = Sab[i1c] - Sab[i0c] - sa * sb / m
        rho = np.where(va * vb > 1e-9, cab / np.sqrt(np.maximum(va * vb, 1e-18)), 0.0)
        rho[~ok] = np.nan
        AC[:, j] = rho
    lag = np.full(len(centres), np.nan)
    st = np.full(len(centres), np.nan)
    for i in range(len(centres)):
        ac = AC[i]
        if np.all(np.isnan(ac)):
            continue
        a = np.nan_to_num(ac, nan=-1)
        best = a.max()
        if best <= 0:
            continue
        pk = [j for j in range(len(a)) if (j == 0 or a[j] >= a[j - 1]) and (j == len(a) - 1 or a[j] >= a[j + 1]) and a[j] >= 0.8 * best]
        j = pk[0]
        d = 0.0
        if 0 < j < len(a) - 1:
            den = a[j - 1] - 2 * a[j] + a[j + 1]
            d = 0.5 * (a[j - 1] - a[j + 1]) / den if den < 0 else 0.0
        lag[i] = lags[j] + d
        st[i] = a[j]
    return centres, lag, st


def runs_of(t, r, x, centres, lag, st, bar):
    """b-c. -> list of runs {start, end, period, rate, strokes:[t], rests:[t], slots:[t]}."""
    good = st >= bar
    groups, cur = [], []
    for i in range(len(centres)):
        if good[i] and (not cur or abs(lag[i] - np.median(lag[cur])) <= 0.1 * np.median(lag[cur])):
            cur.append(i)
        else:
            if cur:
                groups.append(cur)
            cur = [i] if good[i] else []
    if cur:
        groups.append(cur)
    spans = []
    for g in groups:
        L = float(np.median(lag[g]))
        spans.append([centres[g[0]] - 3 * L, centres[g[-1]] + 3 * L, L, float(np.mean(st[g]))])
    merged = []
    for s in sorted(spans):
        if merged and s[0] <= merged[-1][1] and abs(s[2] - merged[-1][2]) <= 0.1 * merged[-1][2]:
            m = merged[-1]
            w0, w1 = m[1] - m[0], s[1] - s[0]
            m[2] = (m[2] * w0 + s[2] * w1) / (w0 + w1)
            m[1] = max(m[1], s[1])
            m[3] = max(m[3], s[3])
        else:
            if merged and s[0] < merged[-1][1]:  # different lag: split the overlap at its middle
                mid = (s[0] + merged[-1][1]) / 2
                merged[-1][1], s[0] = mid, mid
            merged.append(list(s))
    out = []
    n = len(r)
    for a, b, L, strength in merged:
        a, b = max(0, int(a)), min(n - 1, int(b))
        if b - a < 2 * L:
            continue
        # phase
        best, ph = -1, 0
        for p0 in range(int(L)):
            g = np.arange(a + p0, b, L).astype(int)
            v = x[g].sum()
            if v > best:
                best, ph = v, p0
        w = 0.25 * L
        slots, vals = [], []
        exp = a + ph
        while exp <= b:
            lo, hi = int(max(0, exp - w)), int(min(n - 1, exp + w))
            k = lo + int(np.argmax(r[lo:hi + 1]))
            slots.append(k)
            vals.append(r[k])
            exp = k + L
        if not slots:
            continue
        pre = r[max(0, a - int(0.5 / DT)):a]
        bg = float(np.median(pre)) if len(pre) else 0.0
        rb = bg + 0.5 * (float(np.median(vals)) - bg)
        is_s = [v >= rb for v in vals]
        # a rest keeps its expected time, not the loudest frame near it
        k0 = next((i for i, s in enumerate(is_s) if s), None)
        k1 = len(is_s) - 1 - next((i for i, s in enumerate(reversed(is_s)) if s), 0)
        if k0 is None:
            continue
        slots, vals, is_s = slots[k0:k1 + 1], vals[k0:k1 + 1], is_s[k0:k1 + 1]
        strokes = [float(t[k]) for k, s in zip(slots, is_s) if s]
        P = L * DT
        if strokes[-1] - strokes[0] + P < 0.6:
            continue
        out.append({'start': round(strokes[0], 3), 'end': round(strokes[-1] + P, 3), 'period': round(P, 4),
                    'rate': round(1 / P, 3), 'strength': round(strength, 3), 'run_bar_db': round(rb, 2),
                    'strokes': [round(s, 3) for s in strokes],
                    'rests': [round(float(t[k]), 3) for k, s in zip(slots, is_s) if not s],
                    'slots': [round(float(t[k]), 3) for k in slots]})
    return out


def analyse(y, bar=None):
    bar = STRENGTH_BAR if bar is None else bar
    if bar is None:
        raise RuntimeError('STRENGTH_BAR is not set: run pulse_tests.py calibrate first')
    t, r = click_rise(y)
    x = smooth(r)
    c, lag, st = repeat_strength(r)
    return runs_of(t, r, x, c, lag, st, bar)


def notes_of(result):
    if not result:
        return []
    return [round(result['start'] + n[0], 3) for n in result['notes']]


def compare(runs, notes):
    T = np.array(notes) if notes else np.array([])
    for run in runs:
        run['missed'] = [s for s in run['strokes'] if not len(T) or np.min(np.abs(T - s)) > NEAR]
        S = np.array(run['slots'])
        inside = T[(T >= run['start'] - NEAR) & (T <= run['end'])] if len(T) else []
        run['notes_on_no_slot'] = [float(n) for n in inside if np.min(np.abs(S - n)) > NEAR]
    return runs


def main(argv):
    args = argv[1:]
    lo = hi = None
    if '--from' in args:
        i = args.index('--from'); lo = float(args[i + 1]); del args[i:i + 2]
    if '--to' in args:
        i = args.index('--to'); hi = float(args[i + 1]); del args[i:i + 2]
    if len(args) != 3:
        sys.exit(__doc__)
    audio, res, out = args
    y = load(audio)
    result = json.load(open(res)) if res != '-' else None
    runs = compare(analyse(y), notes_of(result))
    if lo is not None or hi is not None:
        lo = -1e9 if lo is None else lo
        hi = 1e9 if hi is None else hi
        runs = [u for u in runs if u['end'] >= lo and u['start'] <= hi]
    json.dump({'audio': audio, 'strength_bar': STRENGTH_BAR, 'runs': runs}, open(out, 'w'), indent=1)
    for u in runs:
        print(f"run {u['start']:.2f}-{u['end']:.2f} s  rate {u['rate']:.2f}/s  strokes {len(u['strokes'])}  rests {len(u['rests'])}"
              f"  missed {len(u['missed'])}  notes on no slot {len(u['notes_on_no_slot'])}")
    if not runs:
        print('no run')


if __name__ == '__main__':
    main(sys.argv)
