"""Twins: the real exam (the thinker's design b, 2026-11-30). For a real recording, render exactly what the analyzer
wrote (every note's time, key and its loudness in the recording) with the owner's chosen sound, lay it over the
recording's own noise floor and level it like the recording; the twin's truth is exact, because we played it.

usage: python tools/lab/proof/twin.py <audio> <result.json> <out dir>
  writes <out dir>/twin.wav, truth.json (the notes played: t = pick time, key, sounding midi, level) and twin.json
  (how it was made, with the numbers)

Fixed steps (before any run; only these three, the twin is not tuned beyond them):
1. Render: tools/lab/oud/render_import2.py as it is at HEAD (ring 2 and "pairs", build .12, its defaults) with --dyn,
   his strict pluck bank and low fa. Each written note: midi = its key's midi + the result's offset (the recording's
   own tuning); string from js/notes.js; level = the recording's RMS level in dB 5-80 ms after the pick; the renderer's
   clip starts 10 ms before its attack, so it is placed 10 ms before the written pick time.
2. Levelling: the "fall in 0.2 s after a pick" = the median over written notes with 0.2 s clear after them of the level
   (RMS, 30 ms) 0.2 s after the pick minus the level at the pick (both centred). A compressor (RMS envelope with 5 ms
   attack and 200 ms release, on 1 ms blocks; threshold 10 dB under the twin's median pick level; gain = -(1 - 1/ratio) x the excess)
   with the ratio from 1, 1.5, 2, 3, 4, 6, 8 whose twin fall is nearest the original's. Then the twin is scaled so its
   median pick level equals the original's.
3. The bed: the recording's quietest tenth of 50 ms frames (RMS), in their order, joined with 10 ms cross-fades and
   looped to the twin's length, added at their own level. No room is added (a fitted room is not done yet).
"""
import json
import os
import re
import subprocess
import sys

import numpy as np
import soundfile as sf

SR = 44100
HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
ST = os.path.join(REPO, '..', 'Support', 'State')
BANK = os.path.join(ST, 'takes', '2026-11-30-strict-plucks', 'bank')
LOWFA = os.path.join(ST, 'takes', '2026-11-29-balanced-plucks', 'low-fa.wav')
RATIOS = (1, 1.5, 2, 3, 4, 6, 8)


def load(path):
    import librosa
    y, _ = librosa.load(path, sr=SR, mono=True)
    return y.astype(np.float64)


def db(x):
    return 10 * np.log10(np.mean(x ** 2) + 1e-14) if len(x) else -140.0


def strings():
    src = open(os.path.join(REPO, 'js', 'notes.js')).read()
    return {m.group(1): int(m.group(2)) for m in re.finditer(r"(\w+)\s*:\s*\{[^}]*?string\s*:\s*(\d+)", src)}


def level_at(y, t, a=0.005, b=0.08):
    return db(y[max(0, int((t + a) * SR)):int((t + b) * SR)])


def fall(y, T):
    v = []
    for i, t in enumerate(T):
        nxt = T[i + 1] if i + 1 < len(T) else 9e9
        if nxt - t >= 0.2 and t + 0.215 < len(y) / SR:
            v.append(db(y[int((t + 0.185) * SR):int((t + 0.215) * SR)]) - db(y[int((t - 0.015) * SR):int((t + 0.015) * SR)]))
    return float(np.median(v)) if v else float('nan'), len(v)


def envelope_db(x):
    """RMS follower on 1 ms blocks: 5 ms attack, 200 ms release; -> dB per sample"""
    B = int(0.001 * SR)
    n = len(x) // B + 1
    p = np.pad(x, (0, n * B - len(x))) ** 2
    blk = p.reshape(n, B).mean(axis=1)
    a, r = np.exp(-1 / 5.0), np.exp(-1 / 200.0)
    env = np.empty(n)
    e = 0.0
    for i in range(n):
        c = a if blk[i] > e else r
        e = c * e + (1 - c) * blk[i]
        env[i] = e
    return np.repeat(10 * np.log10(env + 1e-14), B)[:len(x)]


def compress(x, ratio, thr_db, ed):
    if ratio == 1:
        return x.copy()
    g = -(1 - 1 / ratio) * np.maximum(0, ed - thr_db)
    return x * 10 ** (g / 20)


def bed(y, n):
    w = int(0.05 * SR)
    k = len(y) // w
    lv = np.array([db(y[i * w:(i + 1) * w]) for i in range(k)])
    q = np.where(lv <= np.percentile(lv, 10))[0]
    xf = int(0.01 * SR)
    ramp = np.linspace(0, 1, xf)
    out = np.zeros(n + w)
    pos, j = 0, 0
    while pos < n and len(q):
        s = y[q[j % len(q)] * w:(q[j % len(q)] + 1) * w].copy()
        s[:xf] *= ramp
        s[-xf:] *= ramp[::-1]
        m = min(len(s), len(out) - pos)
        out[pos:pos + m] += s[:m]
        pos += w - xf
        j += 1
    return out[:n], float(np.median(lv[q])) if len(q) else -140.0


def fair_bed(y, n, seed=0):
    """noise with no notes in it (gate, 2026-11-30): white noise shaped to the long-term spectrum of the same quietest
    tenth of 50 ms frames (their power spectra, Hann over the frame, 4096 points, averaged, smoothed over a third of an octave), at the same level,
    new random phase throughout, no loop"""
    w = int(0.05 * SR)
    k = len(y) // w
    lv = np.array([db(y[i * w:(i + 1) * w]) for i in range(k)])
    q = np.where(lv <= np.percentile(lv, 10))[0]
    frames = [y[i * w:(i + 1) * w] for i in q]
    win = np.hanning(w)
    P = np.mean([np.abs(np.fft.rfft(f * win, 4096)) ** 2 for f in frames], axis=0)
    fr = np.fft.rfftfreq(4096, 1 / SR)
    Ps = np.array([P[(fr >= f * 2 ** (-1 / 6)) & (fr <= f * 2 ** (1 / 6))].mean() if f > 0 else P[0] for f in fr])
    rng = np.random.default_rng(seed)
    x = rng.standard_normal(n)
    X = np.fft.rfft(x)
    fn = np.fft.rfftfreq(n, 1 / SR)
    x = np.fft.irfft(X * np.sqrt(np.interp(fn, fr, Ps)), n)
    target = np.sqrt(np.mean(np.concatenate(frames) ** 2))
    return x * target / (np.sqrt(np.mean(x ** 2)) + 1e-20)


def main(argv):
    if len(argv) != 4:
        sys.exit(__doc__)
    audio, resp, out = argv[1:]
    os.makedirs(out, exist_ok=True)
    y = load(audio)
    r = json.load(open(resp))
    M = {k: float(v) for k, v in r['midi'].items()}
    S = strings()
    T = np.array([r['start'] + n[0] for n in r['notes']])
    notes, truth = [], []
    for t, n in zip(T, r['notes']):
        lv = level_at(y, t)
        m = M[n[1]] + r['offset']
        notes.append({'t': round(float(t) - 0.01, 4), 'midi': round(m, 3), 'string': S[n[1]], 'level': round(lv, 2)})
        truth.append({'t': round(float(t), 4), 'key': n[1], 'midi': round(m, 3), 'level': round(lv, 2)})
    nj = os.path.join(out, 'notes.json')
    json.dump({'notes': notes}, open(nj, 'w'))
    dry = os.path.join(out, 'dry.wav')
    subprocess.run([sys.executable, os.path.join(REPO, 'tools', 'lab', 'oud', 'render_import2.py'), BANK, nj, LOWFA, dry, '--dyn'],
                   check=True, cwd=os.path.join(REPO, 'tools', 'lab', 'oud'), stdout=subprocess.DEVNULL)
    x = load(dry)
    x = np.pad(x, (0, max(0, len(y) - len(x))))[:max(len(y), len(x))]
    f0, n0 = fall(y, T)
    picks_x = np.median([db(x[int((t - 0.015) * SR):int((t + 0.015) * SR)]) for t in T])
    tried = []
    ed = envelope_db(x)
    for ratio in RATIOS:
        xc = compress(x, ratio, picks_x - 10, ed)
        tried.append((abs(fall(xc, T)[0] - f0), ratio, fall(xc, T)[0], xc))
    tried.sort(key=lambda q: q[0])
    _, ratio, f1, xc = tried[0]
    po = np.median([db(y[int((t - 0.015) * SR):int((t + 0.015) * SR)]) for t in T])
    pt = np.median([db(xc[int((t - 0.015) * SR):int((t + 0.015) * SR)]) for t in T])
    xc *= 10 ** ((po - pt) / 20)
    b, blev = bed(y, len(xc))
    mix = xc + b
    pk = np.abs(mix).max()
    if pk > 0.999:
        mix *= 0.999 / pk
    sf.write(os.path.join(out, 'twin.wav'), mix, SR, subtype='PCM_16')
    json.dump({'notes': truth}, open(os.path.join(out, 'truth.json'), 'w'))
    meta = {'audio': audio, 'result': resp, 'renderer': 'render_import2.py at HEAD, defaults (ring 2, pairs), --dyn',
            'fall_original_db': round(f0, 2), 'fall_notes': n0, 'fall_dry_db': round(tried[[q[1] for q in tried].index(1)][2], 2) if 1 in [q[1] for q in tried] else None,
            'ratio': ratio, 'fall_twin_db': round(f1, 2), 'gain_to_original_db': round(po - pt, 2), 'bed_median_db': round(blev, 1),
            'scaled_to_fit': bool(pk > 0.999), 'room': 'none'}
    json.dump(meta, open(os.path.join(out, 'twin.json'), 'w'), indent=1)
    print(json.dumps(meta))


if __name__ == '__main__':
    main(sys.argv)
