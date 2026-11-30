"""Low struck notes of each example recording (cards column; owner, 2026-11-30: "these recordings, what did they use
mostly" for strings 5 and 6).

usage: python tools/lab/video/low_strings.py <examples dir> <nn> [<nn> ...]   -> markdown rows on stdout
  <examples dir>/audio/<nn>.wav and results/<nn>.json; the app's keys are read from js/notes.js of this repo
For each recording: the written notes whose sounding pitch (the key's midi + the result's offset) is under 46, counted
per sounding pitch rounded to the nearest half step; and the three longest-ringing of them. Ringing = how long the
note's own fundamental or 2nd harmonic (whichever lasts longer) stays within 12 dB of its level in the first 60 ms,
up to 2 s; also printed: how many reach the 2 s cap (8192-point spectrum every 10 ms; the level of a partial = its strongest bin within 30 cents, at least the
nearest bin). An open string rings longer than a fingered one; no guess about the tuning is made here.
"""
import json
import os
import re
import sys
from collections import Counter

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
NOTES_JS = os.path.join(HERE, '..', '..', '..', 'js', 'notes.js')
SR, N, HOP = 44100, 8192, 441


def app_midi():
    src = open(NOTES_JS).read()
    out = {}
    for m in re.finditer(r"(\w+)\s*:\s*\{[^}]*?midi\s*:\s*([\d.]+)", src):
        out[m.group(1)] = float(m.group(2))
    return out


def spectrogram(y):
    n = 1 + max(0, len(y) - N) // HOP
    w = np.hanning(N)
    def frame(i):
        seg = y[i * HOP:i * HOP + N]
        if len(seg) < N:
            seg = np.pad(seg, (0, N - len(seg)))
        return 20 * np.log10(np.abs(np.fft.rfft(seg * w)) + 1e-9)
    return frame, n


def ring(frame, n, t, f):
    """seconds the partial at f Hz stays within 12 dB of its first-60 ms level after t, up to 2 s"""
    k0 = int(round(t * SR / HOP - N / 2 / HOP))
    lo = max(1, int(np.floor(f * 2 ** (-30 / 1200) * N / SR)))
    hi = max(lo, int(np.ceil(f * 2 ** (30 / 1200) * N / SR)))
    lev = []
    for j in range(0, 201):
        k = k0 + j
        if k < 0 or k >= n:
            break
        lev.append(frame(k)[lo:hi + 1].max())
    if len(lev) < 7:
        return 0.0
    start = max(lev[:7])
    below = [j for j in range(7, len(lev)) if lev[j] < start - 12]
    return (below[0] if below else len(lev)) * HOP / SR


def main(d, nums):
    for nn in nums:
        r = json.load(open(os.path.join(d, 'results', f'{nn}.json')))
        y, sr = sf.read(os.path.join(d, 'audio', f'{nn}.wav'), dtype='float64')
        if y.ndim > 1:
            y = y.mean(axis=1)
        M = {k: float(v) for k, v in r['midi'].items()} if 'midi' in r else app_midi()
        frame, n = spectrogram(y)
        low = []
        for x in r['notes']:
            p = M[x[1]] + r['offset']
            if p < 46:
                low.append((round(r['start'] + x[0], 3), p))
        cnt = Counter(int(round(p)) for _, p in low)
        counts = ', '.join(f'{k}: {v}' for k, v in sorted(cnt.items(), key=lambda kv: (-kv[1], kv[0])))
        rings = []
        for t, p in low:
            f0 = 440 * 2 ** ((p - 69) / 12)
            rings.append((max(ring(frame, n, t, f0), ring(frame, n, t, 2 * f0)), t, p))
        top = sorted(rings, reverse=True)[:3]
        tops = '; '.join(f'{round(p)} at {t:.2f} s rings {s:.2f} s' for s, t, p in top)
        capped = sum(1 for s, _, _ in rings if s >= 2.0)
        print(f'| {nn} | {len(low)} | {counts or "-"} | {tops or "-"} | {capped} |')


if __name__ == '__main__':
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2:])
