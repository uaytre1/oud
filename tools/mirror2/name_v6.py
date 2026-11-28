# Mirror 2 naming plan v6, kill test (docs/memory/songs-and-audio/mirror2.md, "Automatic naming plan v6").
# Reads only; writes nothing into songs. Leave-one-out naming of every WRITTEN note of a version:
#  1. exact partial frequencies: two FFTs 0.5 ms apart (instantaneous frequency), window from 15 ms after the note to
#     10 ms before the next (20-80 ms); only peaks whose energy is mostly new (after^2 - before^2 > 30% of after^2);
#  2. the player's own tuning: each key's fundamental = median of the OTHER written notes of that key (two passes:
#     +-80 cents around the table pitch, then +-40 cents around pass 1); the note under test is never used;
#  3. harmonic sieve in cents: score = new energy within ~15 cents of k*f (k 1-12) minus at (k-1/2)*f (octave check)
#     minus 0.05 per empty harmonic slot 1-6 (so a lower octave needs its own odd harmonics). No abstain here.
# Also: a decoy run (every key also offered 50 cents up and down) = can it tell keys 50 cents apart; notes under 60 ms.
# usage: python name_v6.py <tuned audio> <start s> <end s, from the start> <notes: candidate .json | song .js:version[:pass]> [v5 output .txt]
import os, re, sys, json, subprocess, numpy as np
media, start, end, src = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), sys.argv[4]; V5 = sys.argv[5] if len(sys.argv) > 5 else None
REPO = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
NOTES = open(os.path.join(REPO, 'js/notes.js')).read()
KEY = {k: float(m) for k, m in re.findall(r"(\w+):\s*\{[^}]*?midi:\s*([\d.]+)", NOTES)}
if src.endswith('.json'): W = [(float(n[0]), n[1]) for n in json.load(open(src))['notes']]
else:
    f, ver, *ps = src.split(':'); s = open(f).read(); a = s.index("id: '%s'" % ver); b = s.find("\n    id: '", a + 10); b = len(s) if b < 0 else b
    blk = s[a:b]; blk = blk[blk.index("id: '%s'" % ps[0]):] if ps else blk; blk = blk[blk.index('notes:'):]; blk = blk[:blk.index(']]') + 2]
    W = [(float(t), k) for t, k in re.findall(r"\[([\d.]+),\s*'(\w+)'", blk)]
SR, PAD, N, D = 32000, 0.5, 8192, 16
ff = os.path.join(REPO, '..', 'Support', 'Tools', 'ffmpeg')
raw = subprocess.run([ff, '-v', 'quiet', '-ss', str(start - PAD), '-t', str(end + 2 * PAD), '-i', media, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
x = np.frombuffer(raw, dtype=np.float32).astype(float)
hz = lambda m: 440.0 * 2 ** ((m - 69) / 12); cents = lambda a, b: 1200 * np.log2(a / b)
gap = lambda i: (W[i + 1][0] - W[i][0]) if i + 1 < len(W) else 0.3
def peaks(t, g):
    L = int(np.clip(g - 0.025, 0.02, 0.08) * SR); w = np.hanning(L); a = int((t + PAD + 0.015) * SR); p = int((t + PAD - 0.005) * SR) - L
    X1 = np.fft.rfft(x[a:a + L] * w, N); X2 = np.fft.rfft(x[a + D:a + D + L] * w, N); M = np.abs(X1); Mp = np.abs(np.fft.rfft(x[p:p + L] * w, N))
    k = np.arange(int(70 * N / SR), int(5000 * N / SR)); k = k[(M[k] > M[k - 1]) & (M[k] >= M[k + 1]) & (M[k] > M.max() * 10 ** (-45 / 20))]
    new = M[k] ** 2 - Mp[k] ** 2; k, new = k[new > 0.3 * M[k] ** 2], new[new > 0.3 * M[k] ** 2]
    dev = np.angle(X2[k] / X1[k]) - 2 * np.pi * k * D / N; dev = (dev + np.pi) % (2 * np.pi) - np.pi
    return (k / N + dev / (2 * np.pi * D)) * SR, new ** 0.25
# Switches (2026-11-28 debugging, defaults = the kill test as run): WEXP = peak weight exponent on new power (0.25 =
# fourth root, as run; 1 = energy); ANCHOR=attack puts the window at the real attack (largest broadband energy rise
# within 60 ms of the written time, never closer than 30 ms to the written neighbours) instead of the written time.
# CAP = longest gap (s) the window may use, to test notes as short as fast extras (default: no cap).
WEXP = float(os.environ.get('WEXP', '0.25'))
def attack(i):
    t = W[i][0]; lo = max(-0.06, (W[i - 1][0] - t + 0.03) if i else -0.06); hi = min(0.06, (W[i + 1][0] - t - 0.03) if i + 1 < len(W) else 0.06)
    best, bt, L = -1, 0.0, 256
    for d in np.arange(lo, hi + 1e-9, 0.005):
        a = int((t + PAD + d) * SR); e1 = np.sum(np.abs(np.fft.rfft(x[a - L:a] * np.hanning(L)))); e2 = np.sum(np.abs(np.fft.rfft(x[a:a + L] * np.hanning(L))))
        if e2 - e1 > best: best, bt = e2 - e1, d
    return t + bt
TA = [attack(i) for i in range(len(W))] if os.environ.get('ANCHOR') == 'attack' else [t for t, _ in W]
def peaks_w(i):
    f, w = peaks(TA[i], min(float(os.environ.get('CAP', '9')), (TA[i + 1] if i + 1 < len(W) else TA[i] + 0.3) - TA[i])); return f, w ** (WEXP / 0.25)
PK = [peaks_w(i) for i in range(len(W))]
def f0_near(f, w, F, tol):   # weighted median of f/k over peaks within tol cents of a harmonic of F
    if len(f) == 0: return np.nan
    kk = np.maximum(1, np.round(f / F)); c = np.abs(cents(f, kk * F)); ok = (c < tol) & (kk <= 12)
    if ok.sum() < 2: return np.nan
    v, ww = (f / kk)[ok], w[ok]; o = np.argsort(v); cw = np.cumsum(ww[o]); return float(v[o][np.searchsorted(cw, cw[-1] / 2)])
SONG = sorted({k for _, k in W}, key=lambda k: KEY[k])
F1 = [f0_near(*PK[i], hz(KEY[k]), 80) for i, (_, k) in enumerate(W)]
def tuned(skip, est):
    out = {}
    for m in SONG:
        v = [est[j] for j, (_, k) in enumerate(W) if k == m and j != skip and np.isfinite(est[j])]
        out[m] = float(np.median(v)) if v else np.nan
    off = [cents(out[m], hz(KEY[m])) for m in SONG if np.isfinite(out[m])]; off = float(np.median(off)) if off else 0.0
    return {m: (out[m] if np.isfinite(out[m]) else hz(KEY[m]) * 2 ** (off / 1200)) for m in SONG}
T1 = tuned(None, F1); F2 = [f0_near(*PK[i], T1[k], 40) for i, (_, k) in enumerate(W)]
def match(f, wn, F, mult):
    m = mult[mult * F < 5200]; c = np.min(np.abs(cents(f[:, None], m[None, :] * F)), axis=1); return float(np.sum(wn * np.exp(-(c / 15) ** 2)))
KS = np.arange(1, 13, dtype=float)
# Fix 1 (2026-11-28, from string physics, not fitted; OFF unless OCT=clean: it made every song worse, see mirror2.md): the octave evidence (the half harmonics of the higher note =
# the odd harmonics of the lower one, and the empty-slot count) is used only where it does NOT fall within 30 cents of
# a harmonic of another song key that is not an octave relative (e.g. low fa's 3rd harmonic = do: do rings anyway).
HYP = {}
def busy(F, hyp):
    o = [hyp[m] for m in hyp if m in KEY and (abs(cents(hyp[m], F)) % 1200) > 30 and (abs(cents(hyp[m], F)) % 1200) < 1170]
    return np.array([k * g for g in o for k in range(1, 13) if k * g < 5300])
def clean_mult(F, mult, B):
    m = mult[mult * F < 5200]
    return m if len(B) == 0 else m[np.min(np.abs(cents(m[:, None] * F, B[None, :])), axis=1) > 30]
def score(f, w, F):
    wn = w / w.sum(); empty = 0; B = busy(F, HYP) if os.environ.get('OCT') == 'clean' else np.array([])
    for k in clean_mult(F, np.arange(1, 7, dtype=float), B):
        if 70 <= k * F <= 5000 and not np.any((np.abs(cents(f, k * F)) < 30) & (wn > 0.03)): empty += 1
    half = clean_mult(F, KS - 0.5, B)
    return match(f, wn, F, KS) - (match(f, wn, F, half) if len(half) else 0.0) - 0.05 * empty
def name(i, hyp):
    f, w = PK[i]
    if len(f) < 2: return None, np.nan
    HYP.clear(); HYP.update(hyp); sc = {h: score(f, w, F) for h, F in hyp.items()}; b = max(sc, key=sc.get); return b, abs(cents(f0_near(f, w, hyp[b], 40), hyp[b])) if np.isfinite(f0_near(f, w, hyp[b], 40)) else np.nan
same = lambda a, b: a is not None and abs(KEY[a] - KEY[b]) <= 0.3
R, Rd, dist = [], [], []
for i, (t, k) in enumerate(W):
    T = tuned(i, F2); nm, d = name(i, T); R.append(nm); ok = nm is not None and same(nm, k)
    if ok and np.isfinite(d): dist.append(d)
    hyp = dict(T)   # decoys: each key also 50 cents up and down, unless another song key is within 30 cents
    for m in SONG:
        for s_ in (-50, 50):
            F = T[m] * 2 ** (s_ / 1200)
            if all(abs(cents(F, T[o])) > 30 for o in SONG): hyp['%s%+d' % (m, s_)] = F
    Rd.append(name(i, hyp)[0])
nmf = lambda k: '?' if k is None else ('%s(%s)' % (k, k.split('+')[0].split('-')[0]) if k not in KEY else k)
right = [i for i, (_, k) in enumerate(W) if same(R[i], k)]
print('\n%s | %d written notes | leave-one-out right %d = %.1f%% | median |d| of right names %.1f cents (n %d)' % (
    os.path.basename(media), len(W), len(right), 100 * len(right) / len(W), np.median(dist) if dist else np.nan, len(dist)))
print('  wrong: ' + '; '.join('%.3f %s as %s' % (W[i][0], W[i][1], R[i]) for i in range(len(W)) if i not in right))
print('  tuning (cents from table): ' + ', '.join('%s %+.0f' % (m, cents(T1[m], hz(KEY[m]))) for m in SONG))
sh = [i for i in range(len(W)) if gap(i) < 0.06]
print('  notes under 60 ms (gap to next): %d, right %d' % (len(sh), sum(i in right for i in sh)) + (' = %.0f%%' % (100 * sum(i in right for i in sh) / len(sh)) if sh else ' (not tested)'))
dk = [i for i in range(len(W)) if Rd[i] is not None and Rd[i] == W[i][1]]; dd = [i for i in range(len(W)) if Rd[i] is not None and Rd[i] not in KEY]
print('  50-cent decoy run: own key %d of %d = %.0f%%; named a decoy 50 cents off %d; wrong song key %d' % (len(dk), len(W), 100 * len(dk) / len(W), len(dd), len(W) - len(dk) - len(dd)))
pairs = [(a, b) for a in SONG for b in SONG if a < b and abs(KEY[a] - KEY[b]) <= 0.6]
print('  song keys 50 cents or less apart: ' + (', '.join('%s/%s' % p for p in pairs) if pairs else 'none in this version (only the decoy run tests it)'))
if V5:
    txt = open(V5).read(); line = [l for l in txt.splitlines() if l.strip().startswith('wrong:')][0]
    old = [float(e.split()[0]) for e in line.split('wrong:')[1].split(';') if e.strip()]; idx = [min(range(len(W)), key=lambda i: abs(W[i][0] - t)) for t in old]
    fixed = sum(i in right for i in idx); broke = [i for i in range(len(W)) if i not in idx and i not in right]
    print('  old v5 errors %d: now right %d; v5-right now wrong %d' % (len(idx), fixed, len(broke)))
