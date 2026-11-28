# Mirror 2 kill test (docs/memory/songs-and-audio/mirror2.md): "rebuild the recording" on the owner's own plucks.
# Note shapes (time-frequency templates) are learned from takes 2-3 of every position; takes 1 are the test sounds.
# K1 echo set: one held-out pluck = exactly one pick; every extra pick the method accepts is false.
# K2 known picks: two held-out plucks mixed at a known gap (250/150/100/70 ms), second one equal or 12 dB softer,
#    another note or the same note again. The first pick is given (the skeleton); the method must find the second.
# Method: subtract the first note's shape (gain fitted on its first 48 ms), look in the left-over for attack-shaped
#    rises, try every note's attack shape there; accept when it explains at least `price` of a full pick's energy
#    and matches the shape (cosine).  usage: python kill_test.py <unzipped record-oud folder>
import sys, os, re, glob, numpy as np, soundfile as sf, librosa, warnings
warnings.filterwarnings('ignore')
d = sys.argv[1]; SR, NF, HOP, NB, L, AT = 32000, 1024, 128, 160, 300, 32
OPEN = {1: 60, 2: 55, 3: 50, 4: 45, 5: 41, 6: 36}; NAT = {0: 0, 1: 2, 2: 3, 3: 4, 4: 5}
def midi_of(p): return 58.5 if p == 's2_f2_hf' else 51.5 if p == 's3_f1_hf' else OPEN[int(p[1])] + NAT[int(p[4])]
def load(p, st, k):
    x, sr = sf.read(os.path.join(d, f'run1_{p}_{st}_{k}.wav')); return x if x.ndim == 1 else x[:, 0]
def onset(x):
    env = np.sqrt(np.convolve(x ** 2, np.ones(32) / 32, 'same')); a = int(np.argmax(env > 0.1 * env.max())); lo = max(0, a - 160)
    return lo + int(np.argmax(np.diff(env[lo:a + int(0.15 * SR)])))
def spec(x): return np.abs(librosa.stft(x, n_fft=NF, hop_length=HOP))[:NB]
positions = sorted({m.group(1) for f in glob.glob(os.path.join(d, 'run1_s*_f*_*.wav')) for m in [re.search(r'run1_(s\d_f\d(?:_hf)?)_(?:down|up)_\d\.wav$', f)] if m})
T = {}
for p in positions:
    acc = []
    for st in ('down', 'up'):
        for k in (2, 3):
            x = load(p, st, k); S = spec(x); a = max(0, int(round(onset(x) / HOP)) - 2); P = S[:, a:a + L]
            if P.shape[1] < L: P = np.pad(P, ((0, 0), (0, L - P.shape[1])))
            n = np.linalg.norm(P[:, :AT]); acc.append(P / n) if n > 0 else None
    M = np.mean(acc, axis=0); T[p] = M / np.linalg.norm(M[:, :AT])
def attack(M):
    A = np.maximum(0, M[:, :AT] - M[:, :2].mean(1, keepdims=True)); return (A / (np.linalg.norm(A) + 1e-12)).ravel()
AM = np.stack([attack(T[p]) for p in positions]); PRE = int(0.3 * SR); T0 = int(round(PRE / HOP))
def prep(p, st):
    x = load(p, st, 1); o = onset(x); y = np.concatenate([np.zeros(max(0, PRE - o)), x[max(0, o - PRE):]])
    return y / (np.sqrt(np.mean(y[PRE:PRE + int(0.12 * SR)] ** 2)) + 1e-12)
W = {(p, st): prep(p, st) for p in positions for st in ('down', 'up')}
def mix(a, b=None, gap=0, lvl=1.0):
    N = int(1.7 * SR); x = np.zeros(N); x[:min(N, len(a))] += a[:N]
    if b is not None:
        lead = int(0.02 * SR); bb = b[PRE - lead:]; s = PRE + int(gap * SR) - lead; n = min(N - s, len(bb)); x[s:s + n] += lvl * bb[:n]
    return x
# v2 (same day): the first note is subtracted with a gain per frequency band (takes differ in brightness); the left-over
# is matched to note shapes on square-root magnitudes (which partials light up matters more than how strongly); a third
# measure "front" = share of the new energy in the first 40 ms (a pick is sudden, a swell is not). The three limits are
# chosen on half of the data and scored on the other half.
AS = np.stack([np.sqrt(np.maximum(0, T[p][:, :AT] - T[p][:, :2].mean(1, keepdims=True))).ravel() for p in positions])
AS /= np.linalg.norm(AS, axis=1, keepdims=True) + 1e-12
def analyze(x, pA):
    S = spec(x); a = T0 - 2; Lm = min(L, S.shape[1] - a); P = S[:, a:a + Lm]; Tt = T[pA][:, :Lm]
    num = (P[:, :14] * Tt[:, :14]).sum(1); den = (Tt[:, :14] ** 2).sum(1); g1 = float(num.sum() / (den.sum() + 1e-12)); eps = 0.5 * den.mean()
    gf = np.clip((num + eps * g1) / (den + eps), 0, 4 * g1)
    R = S.copy(); R[:, a:a + Lm] = np.maximum(0, P - gf[:, None] * Tt)
    flux = np.concatenate([[0, 0], np.maximum(0, R[:, 2:] - R[:, :-2]).sum(0)])
    idx = sorted([i for i in range(T0 + 12, S.shape[1] - AT - 3) if flux[i] >= flux[i - 1] and flux[i] > flux[i + 1]], key=lambda i: -flux[i])
    cands = []
    for i in idx:
        if all(abs(i - j) > 10 for j in cands): cands.append(i)
        if len(cands) == 6: break
    out = []
    for c in cands:
        best = None
        for dl in range(-2, 3):
            cc = c + dl; patch = R[:, cc - 2:cc - 2 + AT]
            if patch.shape[1] < AT or cc - 5 < 0: continue
            Pa = np.maximum(0, patch - R[:, cc - 5:cc - 2].mean(1, keepdims=True)); v = np.sqrt(Pa).ravel(); cs = (AS @ v) / (np.linalg.norm(v) + 1e-12); j = int(np.argmax(cs))
            if best is None or cs[j] > best[0]:
                best = (float(cs[j]), j, cc, (float(AM[j] @ Pa.ravel()) / max(g1, 1e-9)) ** 2, float(Pa[:, 2:12].sum() / (Pa[:, 2:].sum() + 1e-12)))
        if best: out.append((best[2], best[3], best[0], best[4], positions[best[1]]))
    return out
def onsets(x):
    P = []
    for o in librosa.onset.onset_detect(y=x, sr=SR, hop_length=32, delta=0.04, wait=2, units='time'):
        if not P or o - P[-1] > 0.03: P.append(o)
    return P
rng = np.random.default_rng(7); GAPS = [0.25, 0.15, 0.10, 0.07]; LV = [1.0, 0.25]
K1 = [dict(ev=analyze(mix(W[(p, st)]), p), on=onsets(mix(W[(p, st)]))) for p in positions for st in ('down', 'up')]
pairs = []
while len(pairs) < 40:
    a, b = rng.choice(positions, 2, replace=False)
    if abs(midi_of(a) - midi_of(b)) >= 1: pairs.append((a, 'down', b, 'down'))
same = [(p, 'down', p, 'up') for p in rng.choice(positions, 20, replace=False)]
K2 = []; pid = 0
for kind, plist in (('diff', pairs), ('same', same)):
    for (a, sa, b, sb) in plist:
        pid += 1
        for g in GAPS:
            for lv in LV:
                x = mix(W[(a, sa)], W[(b, sb)], g, lv); K2.append(dict(kind=kind, g=g, lv=lv, b=b, ev=analyze(x, a), on=onsets(x), pid=pid))
def accepted(ev, th):
    keep = []
    for e in sorted([e for e in ev if e[1] >= th[0] and e[2] >= th[1] and e[3] >= th[2]], key=lambda e: -e[1]):
        if all(abs(e[0] - k[0]) > 12 for k in keep): keep.append(e)
    return keep
def hits(r, th):
    tg = int(round((0.3 + r['g']) * SR / HOP)); return [e for e in accepted(r['ev'], th) if abs(e[0] - tg) <= 6]
grp = lambda k2, kind, lv, g=None: [r for r in k2 if r['kind'] == kind and r['lv'] == lv and (g is None or r['g'] == g)]
def metrics(th, k1, k2):
    m = {'k1': np.mean([len(accepted(r['ev'], th)) for r in k1])}
    for kind in ('diff', 'same'):
        for lv, nm in ((1.0, 'loud'), (0.25, 'soft')): m[kind + nm] = np.mean([bool(hits(r, th)) for r in grp(k2, kind, lv)])
    hh = [(r, hits(r, th)) for r in k2]; hh = [(r, h) for r, h in hh if h]
    m['pitch'] = np.mean([abs(midi_of(max(h, key=lambda e: e[1])[4]) - midi_of(r['b'])) <= 0.3 for r, h in hh]) if hh else float('nan')
    m['k2false'] = np.mean([len(accepted(r['ev'], th)) - len(hits(r, th)) for r in k2]); return m
tr1, te1 = K1[0::2], K1[1::2]; tr2 = [r for r in K2 if r['pid'] % 2 == 0]; te2 = [r for r in K2 if r['pid'] % 2 == 1]
best = None
for price in (0.01, 0.015, 0.02, 0.03, 0.04, 0.06, 0.1):
    for cmin in (0.3, 0.4, 0.5, 0.6, 0.7):
        for fmin in (0.0, 0.2, 0.3, 0.4):
            m = metrics((price, cmin, fmin), tr1, tr2)
            if m['k1'] <= 0.1 and m['k2false'] <= 0.15:
                sc = (m['diffloud'] + m['diffsoft'] + m['sameloud'] + m['samesoft']) / 4
                if best is None or sc > best[0]: best = (sc, (price, cmin, fmin))
bh = lambda r: any(abs(o - (0.3 + r['g'])) <= 0.025 for o in r['on']); bf = lambda r: sum(1 for o in r['on'] if abs(o - 0.3) > 0.045 and abs(o - (0.3 + r['g'])) > 0.045)
pc = lambda rows, f: 100 * np.mean([f(r) for r in rows])
print('TEST HALF (not used to choose the limits): %d single plucks, %d mixes' % (len(te1), len(te2)))
print('plain onsets | false per pluck %.2f | other note: loud %.0f%% soft %.0f%% | same note: loud %.0f%% soft %.0f%% | false per mix %.2f' % (
    np.mean([sum(1 for o in r['on'] if o > 0.36) for r in te1]), pc(grp(te2, 'diff', 1.0), bh), pc(grp(te2, 'diff', 0.25), bh), pc(grp(te2, 'same', 1.0), bh), pc(grp(te2, 'same', 0.25), bh), np.mean([bf(r) for r in te2])))
if best:
    th = best[1]; m = metrics(th, te1, te2)
    print('rebuild v2   | false per pluck %.2f | other note: loud %.0f%% soft %.0f%% | same note: loud %.0f%% soft %.0f%% | false per mix %.2f | right pitch %.0f%% | limits: price %.3f, shape %.1f, front %.1f' % (
        m['k1'], 100 * m['diffloud'], 100 * m['diffsoft'], 100 * m['sameloud'], 100 * m['samesoft'], m['k2false'], 100 * m['pitch'], *th))
    H = lambda r: bool(hits(r, th))
    for g in GAPS: print('   gap %3d ms: other note loud %3.0f%% soft %3.0f%% | same note loud %3.0f%% soft %3.0f%%' % (g * 1000, pc(grp(te2, 'diff', 1.0, g), H), pc(grp(te2, 'diff', 0.25, g), H), pc(grp(te2, 'same', 1.0, g), H), pc(grp(te2, 'same', 0.25, g), H)))
else: print('rebuild v2: no limits keep false picks under 0.1 per pluck and 0.15 per mix on the training half')
