"""The planted exam (plan B1, 2026-11-30): planted copies of a real recording with an exact answer key.

Owner: "teach it on real recording ... no guessing". On real sound there is no truth for the names; here real strokes
of a known name are put back into the recording at known times, so the analyzer can be scored on that oud, that room,
that phone. Design: the gate's brief B1 with the thinker's round 10 idea 2 and the critic's names idea 2 (where they
differ the stricter rule is used).

usage: python tools/lab/proof/plant.py <audio> <result.json> <out dir> <name> [--bank <bank dir>] [--target 150]
                                       [--max-copies 8] [--no-twins]
  <result.json>  the analyzer's result on the unplanted recording (sources, gaps, tuning and the app's keys)
  writes <out dir>/copy<k>.wav, twin2.wav, twin3.wav and manifest.json

Fixed rules (before any run):
1. Sources. (a) Lone strokes of the same recording: a written note with no 'g' flag that has no written note in the
   400 ms before it, OR whose level 10-60 ms before the pick is 15 dB or more under its level 10-60 ms after (RMS of
   the samples). Cut from 15 ms before the pick to the next written note or 400 ms, 5 ms fades. Its pitch is measured on
   the cut (pyin, 30-150 ms after the pick, median of voiced frames) and the source is kept only if that is within 50
   cents of its written pitch (key + the result's offset): the truth is the measured pitch, not the written key.
   A source from the first half of the recording is planted into the second half and back (the critic).
   (b) The owner's strict pluck bank: each pluck trimmed by tools/lab/oud/pluck_start.trim, its pitch from plucks.json.
   Two thirds of the plants from (a) when there are sources, the rest from (b).
2. Name: from the source's key (a same-recording source: the key today's build wrote for it, so its name is frozen; a
   bank pluck: the app key nearest its pitch at the recording's tuning) a step drawn from 0, +-1, +-2, +-3 half steps,
   on a quarter of the plants +-50 cents more; the target must be one of the app's keys (within 10 cents; the app's
   grid has mi half-flat at 51.3), else drawn again; PLUS an offset drawn from +-25 cents. The truth = that key's pitch
   at the recording's tuning plus the offset, to the cent. (Fixed 2026-11-30 after the first pilot: a whole/half-step
   grid moved controls cut from mi half-flat onto mi natural.)
   The pitch is moved by resampling (as tools/lab/exam/make_exam.py does).
3. Where: after a real written note by a gap drawn from the recording's own gaps between written notes (fast ones
   included, at least 60 ms), with the next written note at least 60 ms later; a third of the plants in quiet: no
   written note in the 400 ms before or the 300 ms after (as many as the recording has room for).
4. Loudness: the plant's level over the recording's own sound at that moment, in the plant's own bands (bins within
   20 dB of its strongest, 2048-point spectrum, the first 100 ms), drawn from +15, +10, +5, 0, -5 dB.
5. Copies: plants at least 1.5 s apart and at least 10 written notes apart in one copy (the critic: at most one plant
   per ten notes); as many copies as needed for the target, at most 8. One control per copy: no step, no offset, in quiet
   when there is room, at its own level (put back as it was), from source (a) when there is one: it must keep its name.
   Every plant also records its loudness against the recording's median note (RMS of the first 100 ms).
6. Speed twins: the longest stretch of 4 or more written notes, all without 'g', with every gap over 300 ms; the same
   strokes 2 and 3 times faster (each stroke keeps its own sound from 15 ms before its pick to the next original pick,
   the next stroke brought earlier, tails overlap); the rest of the recording follows the last stroke unchanged. Names =
   the slow reading's written pitch.
"""
import json
import os
import sys

import numpy as np

SR = 44100
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'oud'))
from pluck_start import trim  # noqa: E402

STEPS = (0, 1, -1, 2, -2, 3, -3)
LEVELS = (15, 10, 5, 0, -5)
MAX_COPIES = 8


def load(path):
    import librosa
    y, _ = librosa.load(path, sr=SR, mono=True)
    return y.astype(np.float64)


def fade(seg, ms=5):
    seg = seg.copy()
    f = min(len(seg) // 2, int(ms / 1000 * SR))
    if f:
        seg[:f] *= np.linspace(0, 1, f)
        seg[-f:] *= np.linspace(1, 0, f)
    return seg


def rms_db(x):
    return 10 * np.log10(np.mean(x ** 2) + 1e-14) if len(x) else -140.0


def pyin_midi(seg):
    import librosa
    a, b = int(0.045 * SR), int(0.165 * SR)   # pick at 15 ms into the cut: 30-150 ms after it
    x = seg[a:b]
    if len(x) < 2048:
        return float('nan')
    f0, vf, _ = librosa.pyin(x, fmin=60, fmax=1000, sr=SR, frame_length=2048, hop_length=256)
    f = f0[vf & np.isfinite(f0)]
    return float(69 + 12 * np.log2(np.median(f) / 440)) if len(f) else float('nan')


def resample(clip, src_rate, ratio):
    """the clip at SR with its pitch multiplied by ratio (shorter when higher)"""
    import librosa
    return librosa.resample(clip, orig_sr=src_rate, target_sr=SR / ratio)


def written(result):
    M = {k: float(v) for k, v in result['midi'].items()}
    T = np.array([round(result['start'] + n[0], 3) for n in result['notes']])
    return M, T


def sources_same(y, result):
    M, T = written(result)
    off = result['offset']
    out = []
    for i, n in enumerate(result['notes']):
        if len(n) > 3 and n[3] == 'g':
            continue
        t = T[i]
        a = int((t - 0.015) * SR)
        if a < 0:
            continue
        lone400 = i == 0 or t - T[i - 1] >= 0.4
        pre, post = y[int((t - 0.06) * SR):int((t - 0.01) * SR)], y[int((t + 0.01) * SR):int((t + 0.06) * SR)]
        drop15 = rms_db(pre) <= rms_db(post) - 15
        if not (lone400 or drop15):
            continue
        end = min(T[i + 1] if i + 1 < len(T) else t + 0.4, t + 0.4)
        seg = y[a:int(end * SR)]
        if len(seg) < int(0.1 * SR):
            continue
        seg = fade(seg)
        p = pyin_midi(seg)
        pw = M[n[1]] + off
        if not np.isfinite(p) or abs(p - pw) > 0.5:
            continue
        out.append({'kind': 'same', 't': float(t), 'pitch': p, 'written': pw, 'clip': seg, 'rate': SR,
                    'why': 'lone400' if lone400 else 'drop15'})
    return out


def sources_bank(bank):
    import soundfile as sf
    x, rate = sf.read(os.path.join(bank, 'plucks.wav'))
    x = x if x.ndim == 1 else x[:, 0]
    out = []
    for s in json.load(open(os.path.join(bank, 'plucks.json')))['samples']:
        c = trim(x[s['offset']:s['offset'] + s['frames']], rate)     # 10 ms before the attack
        c = np.concatenate([np.zeros(int(0.005 * rate)), c])         # 15 ms before, like the same-recording cuts
        out.append({'kind': 'bank', 'src': s['source'], 'pitch': float(s['pitch']), 'clip': c, 'rate': rate})
    return out


def spectrum_power(x):
    """mean power spectrum of the first 100 ms (2048-point frames every 512)"""
    n = int(0.1 * SR)
    x = x[:n + 2048]
    w = np.hanning(2048)
    fr = [np.abs(np.fft.rfft(x[i:i + 2048] * w)) ** 2 for i in range(0, max(1, len(x) - 2048), 512)] or [np.zeros(1025)]
    return np.mean(fr, axis=0)


def main(argv):
    args = argv[1:]
    bank, target, twins_on, max_copies = None, 150, True, MAX_COPIES
    if '--no-twins' in args:
        args.remove('--no-twins'); twins_on = False
    if '--max-copies' in args:
        i = args.index('--max-copies'); max_copies = int(args[i + 1]); del args[i:i + 2]
    if '--bank' in args:
        i = args.index('--bank'); bank = args[i + 1]; del args[i:i + 2]
    if '--target' in args:
        i = args.index('--target'); target = int(args[i + 1]); del args[i:i + 2]
    if len(args) != 4:
        sys.exit(__doc__)
    audio, res, out, name = args
    os.makedirs(out, exist_ok=True)
    import soundfile as sf
    import zlib
    rng = np.random.default_rng(zlib.crc32(name.encode()))
    y = load(audio)
    r = json.load(open(res))
    M, T = written(r)
    off = r['offset']
    dur = len(y) / SR
    keys = sorted(M.items(), key=lambda kv: kv[1])
    lo_k, hi_k = keys[0][1], keys[-1][1]

    def key_at(grid):
        k = min(M, key=lambda k: abs(M[k] - grid))
        return k if abs(M[k] - grid) <= 0.10 else None

    same = sources_same(y, r)
    bnk = sources_bank(bank) if bank else []
    half = dur / 2
    gaps = np.diff(T)
    gaps = gaps[gaps >= 0.06]
    # quiet places: no written note 400 ms before or 300 ms after
    grid_t = np.arange(0.5, dur - 0.5, 0.01)
    dist_prev = np.array([t - T[T <= t].max() if (T <= t).any() else 9 for t in grid_t])
    dist_next = np.array([T[T > t].min() - t if (T > t).any() else 9 for t in grid_t])
    quiet_t = grid_t[(dist_prev >= 0.4) & (dist_next >= 0.3)]

    def place(src_t, quiet):
        """-> (time, place) or None"""
        if quiet and len(quiet_t):
            cand = quiet_t if src_t is None else quiet_t[(quiet_t < half) != (src_t < half)]
            if len(cand):
                return float(cand[rng.integers(len(cand))]), 'quiet'
        for _ in range(50):
            g = float(gaps[rng.integers(len(gaps))]) if len(gaps) else 0.2
            ok = [i for i in range(len(T) - 1) if T[i] + g <= T[i + 1] - 0.06 and (src_t is None or (T[i] < half) != (src_t < half))]
            if ok:
                i = ok[rng.integers(len(ok))]
                return float(T[i] + g), 'playing'
        return None

    def spec(control=False):
        use_same = len(same) and (control or rng.random() < 2 / 3 or not bnk)
        src = same[rng.integers(len(same))] if use_same else bnk[rng.integers(len(bnk))]
        # the grid is the app's own keys (mi half-flat is 51.3, not a whole or half step): a same-recording source keeps
        # the key today's build wrote for it (its name is frozen); a bank pluck takes the app key nearest its pitch
        base = src['written'] - off if src['kind'] == 'same' else min(M.values(), key=lambda v: abs(v - (src['pitch'] - off)))
        if src['kind'] == 'bank' and abs(base - (src['pitch'] - off)) > 0.3:
            return None
        for _ in range(30):
            step = 0 if control else int(STEPS[rng.integers(len(STEPS))])
            quarter = 0.0 if control else (float(rng.choice((-0.5, 0.5))) if rng.random() < 0.25 else 0.0)
            cents = 0.0 if control else float(rng.uniform(-25, 25))
            g0 = base + step + quarter
            k = key_at(g0)
            if k is None or not (lo_k <= g0 <= hi_k):
                if control:
                    return None
                continue
            g0 = M[k]
            truth = g0 + off + cents / 100
            pos = place(src.get('t'), True if control else rng.random() < 1 / 3)
            if pos is None:
                return None
            level = 10 if control else int(LEVELS[rng.integers(len(LEVELS))])
            return {'src': src, 'step': step, 'quarter': quarter, 'cents': round(cents, 1), 'truth': round(truth, 3),
                    'key': k, 't': round(pos[0] + 0.015, 3), 'place': pos[1], 'level': level, 'control': control}
        return None

    def notes_between(a, b):
        a, b = min(a, b), max(a, b)
        return int(((T > a) & (T < b)).sum())

    copies = []   # list of lists of specs

    def fits(c, s):
        return all(abs(s['t'] - o['t']) >= 1.5 and notes_between(s['t'], o['t']) >= 10 for o in c)

    tries = 0
    while sum(len(c) for c in copies) - len(copies) < target and tries < target * 20:
        tries += 1
        s = spec()
        if s is None:
            continue
        for c in copies:
            if fits(c, s):
                c.append(s)
                break
        else:
            if len(copies) >= max_copies:
                continue
            ctl = None
            for _ in range(30):
                ctl = spec(control=True)
                if ctl is not None and fits([s], ctl):
                    break
                ctl = None
            copies.append([s] + ([ctl] if ctl else []))
    note_db = float(np.median([rms_db(y[int((t + 0.0) * SR):int((t + 0.1) * SR)]) for t in T])) if len(T) else 0.0
    plants, cp_meta = [], []
    for k, c in enumerate(copies):
        mix = y.copy()
        for s in c:
            src = s['src']
            ratio = 2 ** ((s['truth'] - src['pitch']) / 12)
            clip = resample(src['clip'], src['rate'], ratio)
            # length: to 400 ms after the pick (15 ms into the clip)
            clip = fade(clip[:int(0.415 * SR)])
            a = int(round((s['t'] - 0.015) * SR))
            if a < 0 or a + len(clip) > len(mix):
                continue
            P = spectrum_power(clip)
            B = spectrum_power(y[a:a + len(clip)])
            band = P >= P.max() * 10 ** (-20 / 10)
            have = 10 * np.log10(P[band].sum() + 1e-20) - 10 * np.log10(B[band].sum() + 1e-20)
            gain = 1.0 if s['control'] else 10 ** ((s['level'] - have) / 20)   # a control is put back as it was
            mix[a:a + len(clip)] += gain * clip
            prev = T[T < s['t'] - 0.001]
            nxt = T[T > s['t'] + 0.001]
            plants.append({'copy': k, 't': s['t'], 'truth_midi': s['truth'], 'truth_key': s['key'], 'step': s['step'],
                           'quarter': s['quarter'], 'cents': s['cents'], 'source': src['kind'],
                           'source_ref': src.get('src') or round(src['t'], 3), 'source_pitch': round(src['pitch'], 3),
                           'gap_before': round(float(s['t'] - prev[-1]), 3) if len(prev) else None,
                           'gap_after': round(float(nxt[0] - s['t']), 3) if len(nxt) else None,
                           'level_over_bed': round(have, 1) if s['control'] else s['level'],
                           'level_vs_notes': round(20 * np.log10(gain) + rms_db(clip[int(0.015 * SR):int(0.115 * SR)]) - note_db, 1),
                           'gain_db': round(20 * np.log10(gain), 1), 'place': s['place'],
                           'control': s['control']})
        peak = np.abs(mix).max()
        if peak > 0.999:
            mix *= 0.999 / peak
        sf.write(os.path.join(out, f'copy{k}.wav'), mix, SR, subtype='PCM_16')
        cp_meta.append({'copy': k, 'file': f'copy{k}.wav', 'plants': sum(1 for p in plants if p['copy'] == k),
                        'scaled': bool(peak > 0.999)})
    # speed twins
    twins = []
    sure = np.array([not (len(n) > 3 and n[3] == 'g') for n in r['notes']])
    best = (0, 0)
    i = 0
    while i < len(T):
        j = i
        while j + 1 < len(T) and sure[j + 1] and sure[j] and T[j + 1] - T[j] > 0.3:
            j += 1
        if sure[i] and j - i + 1 > best[1] - best[0]:
            best = (i, j + 1)
        i = j + 1
    a, b = best
    if twins_on and b - a >= 4 and b < len(T):
        for f in (2, 3):
            u0 = T[a] - 0.015
            head = y[:int(u0 * SR)]
            stretch_len = (T[b - 1] - T[a]) / f + (len(y) / SR - (T[b - 1] - 0.015))
            body = np.zeros(int(stretch_len * SR) + SR)
            notes = []
            for k in range(a, b):
                s0 = int((T[k] - 0.015) * SR)
                s1 = int((T[k + 1] - 0.015) * SR) if k < b - 1 else len(y)
                seg = y[s0:s1].copy()
                fl = int(0.005 * SR)
                if k < b - 1:
                    seg[-fl:] *= np.linspace(1, 0, fl)
                if k > a:
                    seg[:fl] *= np.linspace(0, 1, fl)
                u = int(round((T[k] - T[a]) / f * SR))
                body[u:u + len(seg)] += seg
                n = r['notes'][k]
                notes.append({'t': round(float(u0 + (T[k] - T[a]) / f + 0.015), 3), 'truth_midi': round(M[n[1]] + off, 3),
                              'truth_key': n[1], 'slow_t': float(T[k]), 'slow_gap': round(float(T[k + 1] - T[k]), 3)})
            used = int(round((T[b - 1] - T[a]) / f * SR)) + (len(y) - int((T[b - 1] - 0.015) * SR))
            mix = np.concatenate([head, body[:used]])
            pk = np.abs(mix).max()
            if pk > 0.999:
                mix *= 0.999 / pk
            sf.write(os.path.join(out, f'twin{f}.wav'), mix, SR, subtype='PCM_16')
            twins.append({'factor': f, 'file': f'twin{f}.wav', 'stretch': [float(T[a]), float(T[b - 1])], 'notes': notes})
    man = {'name': name, 'audio': audio, 'result': res, 'offset': off, 'maqam': r['maqam'], 'seconds': dur,
           'written_notes': len(T), 'sources_same': len(same), 'sources_same_why': {w: sum(1 for s in same if s['why'] == w) for w in ('lone400', 'drop15')},
           'sources_bank': len(bnk), 'quiet_places': int(len(quiet_t)), 'copies': cp_meta, 'plants': plants, 'twins': twins}
    json.dump(man, open(os.path.join(out, 'manifest.json'), 'w'), indent=1)
    print(f"{name}: {len(plants)} plants ({sum(p['control'] for p in plants)} controls) in {len(cp_meta)} copies; "
          f"same-recording sources {len(same)}; quiet places {len(quiet_t)}; twins {len(twins)}")


if __name__ == '__main__':
    main(sys.argv)
