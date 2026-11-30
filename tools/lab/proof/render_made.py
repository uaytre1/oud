"""The made exam's renderer (tools/lab/exam/make_exam.py, copied unchanged in its rules, not imported: that file is a
script) with extra notes, for the planted exam's honesty check (a): a planted note against the SAME note truly rendered
into the recording (same time, pitch and level), so the string it lands on rings and is cut as in a real render.

usage (the check that this copy reproduces the exam's own files):
  python tools/lab/proof/render_made.py <charts.json> <bank dir> <low-fa.wav> <made dir> <id> [<id> ...]
  prints, per recording, the largest difference from the exam's WAV in 16-bit steps (0 or 1 = the same render)
In code: render(chart, variant, extras, ...) -> (mix at the bank's rate, its normalising factor). extras = list of
{'t': clip start in s, 'midi': pitch to the cent, 'string': course, 'gain': gain before the normaliser}; extras draw
nothing from the random generator, and the normaliser of the render without extras is kept, so the rest of the
recording is the same sound.
"""
import json
import os
import sys
import zlib

import numpy as np
import librosa
import soundfile as sf
from scipy import signal

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'oud'))
from pluck_start import trim  # noqa: E402

OFFSETS = [0.0, -0.91, -0.48, 0.27, -0.2]
BASS = {57: (45, 4), 62: (50, 3)}
LEAD = 0.6


class Bank:
    def __init__(self, bank_dir, lowfa):
        b, self.rate = sf.read(bank_dir + '/plucks.wav')
        self.bank = b if b.ndim == 1 else b[:, 0]
        self.S = json.load(open(bank_dir + '/plucks.json'))['samples']
        self.LOWEST = min(r['pitch'] for r in self.S)
        lf, lr = sf.read(lowfa)
        lf = lf if lf.ndim == 1 else lf[:, 0]
        lf = librosa.resample(lf, orig_sr=lr, target_sr=self.rate) if lr != self.rate else lf
        lf = lf * self.S[0]['weighted_rms'] / (np.sqrt(np.mean(lf[:int(.2 * self.rate)] ** 2)) + 1e-9)
        self.lf = trim(lf, self.rate)

    def pluck(self, m, string, cnt):
        if m < self.LOWEST - 2:
            return self.lf, 41.0
        S = self.S
        r = min(S, key=lambda r: (abs(r['pitch'] - m) > 2.5, r['course'] != string, abs(r['pitch'] - m)))
        k = (r['pitch'], r['course'])
        pool = [q for q in S if (q['pitch'], q['course']) == k]
        r = pool[cnt.get(k, 0) % len(pool)]
        cnt[k] = cnt.get(k, 0) + 1
        return trim(self.bank[r['offset']:r['offset'] + r['frames']], self.rate), r['pitch']


def render(c, variant, B, extras=(), norm=None):
    rate = B.rate
    seed = zlib.crc32(f"{c['id']}#{variant}".encode())
    rng = np.random.default_rng(seed)
    off = OFFSETS[seed % len(OFFSETS)] if variant else 0.0
    tempo = 1.0 if not variant else float(rng.uniform(0.85, 1.2))
    ev = []
    for n in c['notes']:
        t = LEAD + n['t'] / tempo
        g = float(10 ** (rng.uniform(-3, 3) / 20)) if variant else 1.0
        ev.append([t, n['midi'], n['string'], g, n['key']])
        if variant and round(n['midi']) in BASS and n['midi'] == round(n['midi']) and rng.random() < 0.2:
            bm, bs = BASS[round(n['midi'])]
            ev.append([t + float(rng.uniform(-0.004, 0.004)), bm, bs, g, None])
    # extras: the pitch is given as sounding (offset included), so it is entered as midi - off
    for x in extras:
        ev.append([x['t'], x['midi'] - off, x['string'], x['gain'], 'extra'])
    ev.sort(key=lambda e: e[0])
    starts = [int(e[0] * rate) for e in ev]
    nxt = {}
    choke = [None] * len(ev)
    for i in reversed(range(len(ev))):
        s = ev[i][2]
        choke[i] = nxt.get(s)
        nxt[s] = starts[i]
    mix = np.zeros(starts[-1] + 5 * rate)
    cnt = {}
    tail = 0
    for (t, m, string, g, key), a, ck in zip(ev, starts, choke):
        if key == 'extra':
            clip, src = B.pluck(m, string, {})   # an extra does not move the pool counters of the real notes
        else:
            clip, src = B.pluck(m, string, cnt)
        tgt = m + off
        if abs(tgt - src) > 0.02:
            clip = librosa.resample(clip, orig_sr=rate, target_sr=rate * 2 ** ((src - tgt) / 12))
        clip = clip * g
        if ck is not None and len(clip) > ck - a:
            e = ck - a
            st = min(len(clip), e + int(.015 * rate))
            clip = clip[:st].copy()
            clip[e:] *= np.linspace(1, 0, st - e)
        mix[a:a + len(clip)] += clip
        tail = max(tail, a + len(clip))
    mix = mix[:min(len(mix), tail + int(.1 * rate))]
    if norm is None:
        norm = min(1, .8 / np.abs(mix).max())
    mix *= norm
    if variant:
        mix = signal.sosfilt(signal.butter(2, 130, 'highpass', fs=rate, output='sos'), mix)
        mix = mix + rng.normal(0, 10 ** (-45 / 20) * 0.8 / 3, len(mix))
    return mix, norm, off


def main(argv):
    if len(argv) < 6:
        sys.exit(__doc__)
    charts, bank_dir, lowfa, made = argv[1:5]
    B = Bank(bank_dir, lowfa)
    C = {c['id']: c for c in json.load(open(charts))['made']}
    for i in argv[5:]:
        cid, v = i.rsplit('__v', 1)
        mix, norm, off = render(C[cid], int(v), B)
        ref, _ = sf.read(os.path.join(made, i + '.wav'))
        q = np.clip(np.round(mix * 32767), -32768, 32767)
        r = np.round(ref * 32768)
        n = min(len(q), len(r))
        print(f'{i}: length {len(q)} vs {len(r)}, largest difference {int(np.abs(q[:n] - r[:n]).max())} steps of 16 bits')


if __name__ == '__main__':
    main(sys.argv)
