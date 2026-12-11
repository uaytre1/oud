# SOUND_EXAM (2026-12-12, the sound critique of 2026-12-11, its fix list: "a standing sound exam with the correct clock: the
# numbers in F1-F6, with the player's values as targets, run on every sound change before the owner hears anything").
# Measures renders of the real players' charts (tools/lab/oud/render_charts.cjs) against the recordings themselves.
# Every frame time is i * hop / sr (never i / 1000: the lab's old 1 ms clock drifted 30 ms by 13 s). Each file is aligned to
# its own attacks (median offset of the 2-7 kHz rise around each chart note), so the player's early attacks and the takes'
# lead-ins do not bias the short windows.
# usage (Support/Tools on PATH for ffmpeg): python sound_exam.py <exam dir (Support/State/exam)> <render dir> [<render dir> ...]   (one column per render dir)
# Rows (player = the target):
#   p2, p3 vs p1      median level of partials 2 and 3 against partial 1, 30-130 ms after the attack (F1)
#   fund strongest    notes whose strongest partial (1-6) is the fundamental (F1)
#   other strongest   notes whose strongest partial is the 3rd, 5th or 6th: another pitch class (F1)
#   holes             notes (previous note 0.1 s or more before) whose lowest level in the 30 ms before the attack is 6+ dB
#                     deeper than the player's at the same note (F3)
#   onset p90         90th percentile of |attack - chart - offset| in ms (F3)
#   fade spread       medians by note name (5+ notes) of the level just before the next note against the note's peak:
#                     lowest..highest (F5)
#   peak IQR, corr    note peaks: interquartile range (dB), correlation with the player's (F6)
#   60-110, 110-150   long-term level of the band against the 150-800 Hz mean (F2)
#   lift held         a fingered note followed by a note on another course: its own partials 100-250 ms after the next
#                     note, against its start; median drop, and notes held 6+ dB louder than the player (FINGER_LIFT)
import sys, os, json, glob, subprocess, numpy as np
from scipy import signal
FF = os.environ.get('FFMPEG', 'ffmpeg'); SR = 22050; HOP = 22; FR = HOP / SR   # ffmpeg on PATH (Support/Tools)


def load(f, s=0.0, dur=None):
    a = [FF, '-v', 'quiet', '-ss', str(s)] + (['-t', str(dur)] if dur else []) + ['-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-']
    return np.frombuffer(subprocess.run(a, capture_output=True).stdout, np.float32).astype(float)


def band(x, lo, hi):
    return signal.sosfiltfilt(signal.butter(4, [lo, hi], btype='band', fs=SR, output='sos'), x)


def env_db(y, win=66):
    p = np.convolve(y ** 2, np.ones(win) / win, 'same')[::HOP]
    return 10 * np.log10(p + 1e-14)


def offset(x, T):
    E = env_db(band(x, 2000, 7000)); d = np.diff(E, prepend=E[0]); d = np.convolve(d, np.ones(3) / 3, 'same'); o = []
    for t in T:
        a, b = int(round((t - 0.03) / FR)), int(round((t + 0.03) / FR))
        if a < 1 or b >= len(d): continue
        o.append((a + np.argmax(d[a:b])) * FR - t)
    o = np.array(o); return float(np.median(o)), o


def partials(x, t, m):
    a = int((t + 0.03) * SR); seg = x[a:a + int(0.1 * SR)]
    if len(seg) < int(0.1 * SR): return None
    S = np.abs(np.fft.rfft(seg * np.hanning(len(seg)), 16384)); f = np.fft.rfftfreq(16384, 1 / SR); f0 = 440 * 2 ** ((m - 69) / 12); L = []
    for k in range(1, 7):
        sel = (f > k * f0 * 2 ** (-40 / 1200)) & (f < k * f0 * 2 ** (40 / 1200)); L.append(20 * np.log10(S[sel].max() + 1e-9) if sel.any() else np.nan)
    return np.array(L) - L[0]


def partial_level(x, t, m, w=(0.0, 0.1)):
    a = int((t + w[0]) * SR); seg = x[a:a + int((w[1] - w[0]) * SR)]
    if len(seg) < 512: return np.nan
    S = np.abs(np.fft.rfft(seg * np.hanning(len(seg)), 16384)); f = np.fft.rfftfreq(16384, 1 / SR); f0 = 440 * 2 ** ((m - 69) / 12)
    v = [S[(f > k * f0 * 2 ** (-40 / 1200)) & (f < k * f0 * 2 ** (40 / 1200))].max() for k in (1, 2)]
    return 20 * np.log10(np.sqrt(np.mean(np.square(v))) + 1e-9)


def measure(x, N, sh):
    T = np.array([n[0] for n in N]) + sh; M = [n[1] for n in N]; K = [n[4] for n in N]; R = {}
    P = np.array([p for p in (partials(x, t, m) for t, m in zip(T, M)) if p is not None])
    R['p2'], R['p3'] = np.nanmedian(P[:, 1]), np.nanmedian(P[:, 2])
    j = np.nanargmax(P, 1) + 1; R['fund'] = np.mean(j == 1) * 100; R['other'] = np.mean(np.isin(j, (3, 5, 6))) * 100
    E = env_db(band(x, 150, 5000)); H = []
    for k in range(len(T)):
        if k == 0 or T[k] - T[k - 1] < 0.1: H.append(np.nan); continue
        i = int(round(T[k] / FR)); ref = np.median(E[i - int(0.080 / FR):i - int(0.050 / FR)]); H.append(E[i - int(0.030 / FR):i + 1].min() - ref)
    R['holes_raw'] = np.array(H)
    F, pk = [], []
    for k in range(len(T)):
        i = int(round(T[k] / FR)); pk.append(E[i:i + int(0.06 / FR)].max())
        if k + 1 >= len(T) or T[k + 1] - T[k] < 0.12: F.append(np.nan); continue
        jj = int(round(T[k + 1] / FR)); F.append(10 * np.log10(np.mean(10 ** (E[jj - int(0.020 / FR):jj - int(0.005 / FR)] / 10))) - pk[-1])
    F = np.array(F); byk = {}
    for key in set(K):
        sel = np.array([kk == key for kk in K]) & ~np.isnan(F)
        if sel.sum() >= 5: byk[key] = float(np.median(F[sel]))
    R['fade'] = byk; R['fade_all'] = float(np.nanmedian(F)); R['peaks'] = np.array(pk)
    q = np.percentile(pk, [25, 75]); R['iqr'] = q[1] - q[0]
    L = []
    for k in range(len(N) - 1):
        a, b = N[k], N[k + 1]
        if not a[3] or a[2] == b[2] or b[0] - a[0] < 0.1 or (round(b[1] - a[1]) % 12) == 0: L.append(np.nan); continue
        L.append(partial_level(x, T[k + 1], a[1], (0.10, 0.25)) - partial_level(x, T[k], a[1], (0.03, 0.13)))
    R['lift'] = np.array(L)
    t0, t1 = T[0], T[-1] + 0.5; seg = x[int(t0 * SR):int(t1 * SR)]
    f, Pw = signal.welch(seg, SR, nperseg=8192); ref = 10 * np.log10(np.mean(Pw[(f >= 150) & (f < 800)]))
    R['b60'] = 10 * np.log10(np.mean(Pw[(f >= 60) & (f < 110)])) - ref; R['b110'] = 10 * np.log10(np.mean(Pw[(f >= 110) & (f < 150)])) - ref
    return R


def main():
    exam, rdirs = sys.argv[1], sys.argv[2:]
    rows = {}
    for nf in sorted(glob.glob(os.path.join(rdirs[0], '*.notes.json'))):
        cid = os.path.basename(nf)[:-11]; meta = json.load(open(nf)); N = meta['notes']
        real = os.path.join(exam, 'real', os.path.basename(meta['audio']).replace('.m4a', '.wav'))
        st = meta['start'] - 0.1; x = load(real, st, N[-1][0] + 1.5)
        tune = float(os.environ.get('TUNE', meta.get('tune', 0)))   # a recording not at the app's pitch: its partials at midi + tune
        shp, _ = offset(x, [n[0] for n in N]); Rp = measure(x, [[n[0], n[1] + tune] + n[2:] for n in N], shp)
        cols = [('player', Rp, shp, None)]
        for d in rdirs:
            y = load(os.path.join(d, cid + '.wav')); sha, oa = offset(y, [n[0] for n in N]); cols.append((os.path.basename(d.rstrip('/')), measure(y, N, sha), sha, oa))
        print(f'\n== {cid} ({len(N)} notes)')
        name = lambda c: c[0][:14].rjust(14)
        print(' ' * 18 + ''.join(name(c) for c in cols))
        def row(label, fn): print(f'{label:18s}' + ''.join(f'{fn(c):>14s}' for c in cols))
        row('p2 / p3 vs p1', lambda c: f"{c[1]['p2']:+.1f} / {c[1]['p3']:+.1f}")
        row('fund / other %', lambda c: f"{c[1]['fund']:.0f} / {c[1]['other']:.0f}")
        row('holes 6+ deeper', lambda c: '-' if c[3] is None else f"{int(np.nansum((c[1]['holes_raw'] - Rp['holes_raw']) <= -6))}")
        row('offset / p90 ms', lambda c: f"{c[2]*1000:+.0f}" + ('' if c[3] is None else f" / {np.percentile(np.abs(c[3]-c[2]),90)*1000:.0f}"))
        row('fade all', lambda c: f"{c[1]['fade_all']:.1f}")
        row('fade lo..hi', lambda c: f"{min(c[1]['fade'].values()):.1f}..{max(c[1]['fade'].values()):.1f}" if c[1]['fade'] else '-')
        row('peak IQR / corr', lambda c: f"{c[1]['iqr']:.1f}" + ('' if c[3] is None else f" / {np.corrcoef(c[1]['peaks'], Rp['peaks'])[0,1]:.2f}"))
        row('60-110 / 110-150', lambda c: f"{c[1]['b60']:+.1f} / {c[1]['b110']:+.1f}")
        row('lift drop / held', lambda c: f"{np.nanmedian(c[1]['lift']):.1f}" + ('' if c[3] is None else f" / {int(np.nansum((c[1]['lift'] - Rp['lift']) >= 6))}"))
        for c in cols: rows.setdefault(c[0], []).append(c[1])


if __name__ == '__main__':
    main()
