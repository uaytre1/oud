"""Stroke witnesses (Roll call; the thinker's and critic's strokes design, 2026-11-30; the critic's version stands).

Owner, 2026-11-30, blind test on five renders of his perfect chart: he called wrong the two with strokes removed and
added, not the one with names moved. Strokes are what he hears first. Three measures at any time t of a recording, for
the pitch f of the note sounding there, each scored against the same measure at that recording's quiet moments; a
stroke = two of the three; the click alone is never enough. Sound only; shares no code with the analyzer.

usage: python tools/lab/proof/witness.py <audio> <result.json> <out.json>
  <result.json>  the analyzer's result (written notes give the pitch f at each moment and the quiet moments)

Fixed rules (before any run):
- Grid: every 3 ms. f(t) = the sounding pitch (key midi + the result's offset) of the latest written note at or before
  t + 30 ms (before the first note: the first note's pitch).
- Quiet moments: grid times 150 ms or more from every written note. A measure "fires" at t when it is beyond the 99th
  percentile of its values at the quiet moments (needs 30 quiet moments; fewer: the recording is "not counted").
1. Click: the 4-10 kHz band (4th-order Butterworth) as dB of the mean square in 6 ms windows every 1.5 ms. Click(t) =
   the highest window level from 4.5 ms before t to 6 ms after, minus the mean level of the windows in the 24 ms before
   that (28.5 to 4.5 ms before t).
2. Rebirth: the note's own comb above 2 kHz = the power at its harmonics k*f between 2 and 5 kHz (each the strongest bin
   within 30 cents, at least one bin; 4096-point spectrum of a Hann window) in 3-25 ms after t against 20-3 ms before t,
   in dB, MINUS the fade this recording's notes show over the same windows (learned per recording: the median of the
   same difference taken 50 ms after written notes that have 130 ms clear after them, where nothing is struck; fewer
   than 3 such notes: -3 dB, the 2-5 kHz fall of his plucks, 7 dB in 60 ms, scaled to the 25.5 ms between the windows).
3. Phase: partials 2 to 6 of f, each followed by a 12 ms Hann window every 3 ms (complex demodulation at k*f). Jump of
   partial k at frame n = |wrap(phase(n) - (2 phase(n-1) - phase(n-2)))| in radians (the error of predicting the phase
   from the two frames before). Low point: the partial's amplitude at n is a local minimum within +-12 ms and under half
   its median over the 100 ms before; a jump at a low point does not count. Each partial's jump is divided by its own
   99th percentile at the quiet moments; phase(t) = the SECOND largest of the five (two partials must jump together); it
   fires when over 1.
- Stroke: at least two of the three fire within 6 ms of t; strokes closer than 25 ms are one (time = the click peak if
  the click fired, else the first firing time).
Output: every stroke (time, which measures fired, their scores) and every measure's quiet 99th percentile.
"""
import json
import sys

import numpy as np
from scipy import signal

SR = 44100
GRID = 0.003


def load(path):
    import librosa
    y, _ = librosa.load(path, sr=SR, mono=True)
    return y.astype(np.float64)


def notes_of(res):
    M = {k: float(v) for k, v in res['midi'].items()}
    T = np.array([res['start'] + n[0] for n in res['notes']])
    P = np.array([M[n[1]] + res['offset'] for n in res['notes']])
    return T, P


def click_curve(y):
    sos = signal.butter(4, [4000, 10000], 'bandpass', fs=SR, output='sos')
    b = signal.sosfilt(sos, y) ** 2
    w, h = int(0.006 * SR), int(0.0015 * SR)
    c = np.concatenate([[0], np.cumsum(b)])
    n = (len(b) - w) // h + 1
    st = np.arange(n) * h
    lev = 10 * np.log10((c[st + w] - c[st]) / w + 1e-14)
    tc = (st + w / 2) / SR
    return tc, lev


def click_at(tc, lev, t):
    i0, i1 = np.searchsorted(tc, [t - 0.0045, t + 0.006])
    j0, j1 = np.searchsorted(tc, [t - 0.0285, t - 0.0045])
    if i1 <= i0 or j1 <= j0:
        return np.nan
    return lev[i0:i1].max() - lev[j0:j1].mean()


def comb_db(y, a, b, f):
    i0, i1 = int(a * SR), int(b * SR)
    if i0 < 0 or i1 > len(y) or i1 - i0 < 64:
        return np.nan
    x = y[i0:i1] * np.hanning(i1 - i0)
    S = np.abs(np.fft.rfft(x, 4096)) ** 2
    df = SR / 4096
    p = 0.0
    k = max(1, int(np.ceil(2000 / f)))
    while k * f <= 5000:
        F = k * f
        lo, hi = int(np.floor(F * 2 ** (-30 / 1200) / df)), int(np.ceil(F * 2 ** (30 / 1200) / df))
        p += S[lo:hi + 1].max()
        k += 1
    return 10 * np.log10(p + 1e-20)


def rebirth_raw(y, t, f):
    return comb_db(y, t + 0.003, t + 0.025, f) - comb_db(y, t - 0.020, t - 0.003, f)


def learn_fade(y, T, P):
    """the comb's change over the same geometry as rebirth_raw, 50 ms after notes with 130 ms clear (no stroke there)"""
    v = []
    for i, t in enumerate(T):
        nxt = T[i + 1] if i + 1 < len(T) else 9e9
        if nxt - t >= 0.13:
            d = rebirth_raw(y, t + 0.05, 440 * 2 ** ((P[i] - 69) / 12))
            if np.isfinite(d):
                v.append(d)
    return (float(np.median(v)), len(v)) if len(v) >= 3 else (-3.0, len(v))


def phase_track(y, f, a, b):
    """partials 2..6 of f between a and b s: (frame times, jumps [5, n], amplitudes [5, n])"""
    w = int(0.012 * SR)
    hop = int(GRID * SR)
    i0, i1 = max(0, int(a * SR) - w), min(len(y), int(b * SR) + w)
    x = y[i0:i1]
    if len(x) < 3 * w:
        return None
    n = (len(x) - w) // hop + 1
    st = np.arange(n) * hop
    win = np.hanning(w)
    tt = np.arange(len(x)) / SR
    J, A = [], []
    for k in range(2, 7):
        F = k * f
        if F >= SR / 2 - 1000:
            J.append(np.full(n, np.nan)); A.append(np.zeros(n)); continue
        z = x * np.exp(-2j * np.pi * F * tt)
        c = np.convolve(z, win[::-1], mode='valid')[st]      # windowed demodulated sum at each frame start
        ph = np.angle(c) + 2 * np.pi * F * (st / SR)          # absolute phase of the partial (undo the demodulation)
        amp = np.abs(c)
        err = np.full(n, np.nan)
        e = ph[2:] - (2 * ph[1:-1] - ph[:-2])
        err[2:] = np.abs((e + np.pi) % (2 * np.pi) - np.pi)
        J.append(err); A.append(amp)
    times = (i0 + st + w / 2) / SR
    return times, np.array(J), np.array(A)


def low_points(A, times):
    """[5, n] True where a partial's amplitude is a local minimum within +-12 ms and under half its 100 ms median"""
    L = np.zeros_like(A, dtype=bool)
    r = int(round(0.012 / GRID))
    back = int(round(0.1 / GRID))
    for k in range(A.shape[0]):
        a = A[k]
        for n in range(len(a)):
            lo, hi = max(0, n - r), min(len(a), n + r + 1)
            if a[n] <= a[lo:hi].min() and n > 0:
                ref = a[max(0, n - back):n]
                if len(ref) and a[n] < 0.5 * np.median(ref):
                    L[k, n] = True
    return L


def analyse(y, res):
    T, P = notes_of(res)
    dur = len(y) / SR
    grid = np.arange(0.03, dur - 0.03, GRID)
    idx = np.clip(np.searchsorted(T, grid + 0.03, side='right') - 1, 0, len(T) - 1)
    F = 440 * 2 ** ((P[idx] - 69) / 12)
    quiet = np.min(np.abs(grid[:, None] - T[None, :]), axis=1) >= 0.15 if len(T) else np.ones(len(grid), bool)
    tc, lev = click_curve(y)
    C = np.array([click_at(tc, lev, t) for t in grid])
    fade, nfade = learn_fade(y, T, P)
    R = np.array([rebirth_raw(y, t, f) for t, f in zip(grid, F)]) - fade
    # phase per stretch of constant f
    Jn = np.full((5, len(grid)), np.nan)
    seg_starts = np.r_[0, np.where(np.diff(idx) != 0)[0] + 1]
    seg_ends = np.r_[seg_starts[1:], len(grid)]
    for a, b in zip(seg_starts, seg_ends):
        tr = phase_track(y, F[a], grid[a], grid[b - 1])
        if tr is None:
            continue
        times, J, A = tr
        J = np.where(low_points(A, times), 0.0, J)
        for k in range(5):
            Jn[k, a:b] = np.interp(grid[a:b], times, np.nan_to_num(J[k], nan=0.0))
    out = {'quiet_moments': int(quiet.sum()), 'fade_db': round(fade, 2), 'fade_notes': nfade}
    if quiet.sum() < 30:
        out['not_counted'] = 'fewer than 30 quiet moments'
        return out, None
    qC, qR = np.nanpercentile(C[quiet], 99), np.nanpercentile(R[quiet], 99)
    qJ = np.array([np.nanpercentile(Jn[k][quiet], 99) for k in range(5)])
    Jz = Jn / np.where(qJ > 1e-9, qJ, np.inf)[:, None]
    Ph = np.sort(np.nan_to_num(Jz, nan=0.0), axis=0)[-2]
    fire = {'click': np.nan_to_num(C - qC, nan=-99) > 0, 'rebirth': np.nan_to_num(R - qR, nan=-99) > 0, 'phase': Ph > 1}
    out.update({'q99': {'click_db': round(float(qC), 2), 'rebirth_db': round(float(qR), 2), 'phase_rad': [round(float(v), 3) for v in qJ]}})
    r = int(round(0.006 / GRID))
    near = {k: np.convolve(v.astype(int), np.ones(2 * r + 1, int), mode='same') > 0 for k, v in fire.items()}
    votes = near['click'].astype(int) + near['rebirth'] + near['phase']
    strokes = []
    hit = np.where(votes >= 2)[0]
    groups = []
    for i in hit:
        if groups and grid[i] - grid[groups[-1][-1]] < 0.025:
            groups[-1].append(i)
        else:
            groups.append([i])
    for g in groups:
        seg = slice(g[0], g[-1] + 1)
        ck = np.where(fire['click'][seg])[0]
        t0 = grid[g[0] + ck[np.argmax(C[seg][ck])]] if len(ck) else grid[g[0]]
        which = [k for k in ('click', 'rebirth', 'phase') if fire[k][seg].any()]
        strokes.append({'t': round(float(t0), 4), 'by': which, 'click': round(float(np.nanmax(C[seg]) - qC), 1),
                        'rebirth': round(float(np.nanmax(R[seg]) - qR), 1), 'phase': round(float(Ph[seg].max()), 2)})
    out['strokes'] = strokes
    # single-measure detections (for "each measure alone"): rising edges of each measure's firing, merged within 25 ms
    alone = {}
    for k, v in fire.items():
        ts = grid[np.where(v & ~np.r_[False, v[:-1]])[0]]
        m = []
        for t in ts:
            if not m or t - m[-1] >= 0.025:
                m.append(float(t))
        alone[k] = [round(t, 4) for t in m]
    out['alone'] = alone
    return out, grid


def main(argv):
    if len(argv) != 4:
        sys.exit(__doc__)
    audio, res, outp = argv[1:]
    y = load(audio)
    out, _ = analyse(y, json.load(open(res)))
    json.dump(out, open(outp, 'w'))
    print(f"{audio}: {len(out.get('strokes', []))} strokes; quiet moments {out['quiet_moments']}; fade {out['fade_db']} dB "
          f"({out['fade_notes']} notes)" + (f"; NOT COUNTED: {out['not_counted']}" if 'not_counted' in out else ''))


if __name__ == '__main__':
    main(sys.argv)
