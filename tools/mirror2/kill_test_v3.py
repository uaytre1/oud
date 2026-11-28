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
# v3: FIND with plain fine onsets (sensitive), then VERIFY each one:
#  (a) another note: new energy only in "clean" bins (where nothing rang in the last 100 ms) must form one note's comb;
#  (b) the same note again: 3+ of the ringing note's partials jump at the same instant (+ a broadband click).
# Limits are chosen on half of the data and scored on the other half.
COMB = np.stack([T[p][:, 2:10].mean(1) for p in positions]); COMB /= np.linalg.norm(COMB, axis=1, keepdims=True) + 1e-12
PI = {p: i for i, p in enumerate(positions)}; EPS = 1e-9
def onsets(x):
    P = []
    for o in librosa.onset.onset_detect(y=x, sr=SR, hop_length=32, delta=0.04, wait=2, units='time'):
        if not P or o - P[-1] > 0.03: P.append(o)
    return P
def feats(x, pA):
    S = spec(x); n = S.shape[1]; L1 = float(S[:, T0 + 1:T0 + 8].mean(1) @ COMB[PI[pA]]) + EPS; out = []
    for tc in onsets(x):
        c = int(round(tc * SR / HOP))
        if tc < 0.345 or c - 26 < 0 or c + 9 > n: continue
        pre = S[:, c - 5:c - 2].mean(1); post = S[:, c + 1:c + 8].mean(1); occ = S[:, c - 25:c - 2].max(1)
        clean = occ < 0.15 * occ.max(); I = np.maximum(0, post - pre) * clean
        Cm = COMB * clean[None, :]; nrm = np.linalg.norm(Cm, axis=1) + EPS; proj = (Cm @ I) / nrm; proj[nrm ** 2 < 0.3] = 0
        v = np.sqrt(I); Cs = np.sqrt(COMB) * clean[None, :]; sc = (Cs @ v) / ((np.linalg.norm(Cs, axis=1) + EPS) * (np.linalg.norm(v) + EPS)); sc[nrm ** 2 < 0.3] = -1; j = int(np.argmax(sc))   # which partials light up (sqrt), not how strongly
        pk = sorted([b for b in range(1, NB - 1) if occ[b] >= occ[b - 1] and occ[b] > occ[b + 1] and occ[b] > 0.1 * occ.max()], key=lambda b: -occ[b])[:6]
        good = [(r, f) for r, f in ((20 * np.log10((post[b] + EPS) / (pre[b] + EPS)), int(np.argmax(np.diff(S[b, c - 4:c + 7])))) for b in pk) if r >= 2]
        if good:
            med = np.median([f for _, f in good]); g2 = [r for r, f in good if abs(f - med) <= 2]; nsim, rise = len(g2), float(np.mean(g2))
        else: nsim, rise = 0, 0.0
        click = float(20 * np.log10((np.median(S[:, c - 1:c + 3].max(1)) + EPS) / (np.median(pre) + EPS)))
        out.append(dict(t=tc, ratio=float((proj[j] / L1) ** 2), cos=float(sc[j]), pos=positions[j], sc=sc.astype(np.float32), nsim=nsim, rise=rise, click=click))
    return out
rng = np.random.default_rng(7); GAPS = [0.25, 0.15, 0.10, 0.07]; LV = [1.0, 0.25]
K1 = [dict(ev=feats(mix(W[(p, st)]), p)) for p in positions for st in ('down', 'up')]
pairs = []
while len(pairs) < 40:
    a, b = rng.choice(positions, 2, replace=False)
    if abs(midi_of(a) - midi_of(b)) >= 1: pairs.append((a, 'down', b, 'down'))
same = [(p, 'down', p, 'up') for p in rng.choice(positions, 20, replace=False)]
K2 = []; pid = 0
for kind, plist in (('diff', pairs), ('same', same)):
    for (a, sa, b, sb) in plist:
        pid += 1; r2 = np.random.default_rng(pid)   # a song-like choice: the true note, the ringing note, 5 others at least 1.5 half steps away
        far = [q for q in positions if abs(midi_of(q) - midi_of(b)) >= 1.5 and abs(midi_of(q) - midi_of(a)) >= 1.5]
        cset = [PI[b], PI[a]] + [PI[q] for q in r2.choice(far, 5, replace=False)]
        for g in GAPS:
            for lv in LV: K2.append(dict(kind=kind, g=g, lv=lv, b=b, ev=feats(mix(W[(a, sa)], W[(b, sb)], g, lv), a), pid=pid, cset=cset))
A_ = lambda e, th: e['ratio'] >= th[0] and e['cos'] >= th[1]
B_ = lambda e, th: e['nsim'] >= th[2] and e['rise'] >= th[3] and e['click'] >= th[4]
acc = lambda r, th: [e for e in r['ev'] if A_(e, th) or B_(e, th)]
hits = lambda r, th: [e for e in acc(r, th) if abs(e['t'] - (0.3 + r['g'])) <= 0.025]
fal = lambda r, th: sum(1 for e in acc(r, th) if abs(e['t'] - (0.3 + r['g'])) > 0.045)
grp = lambda k2, kind, lv, g=None: [r for r in k2 if r['kind'] == kind and r['lv'] == lv and (g is None or r['g'] == g)]
def metrics(th, k1, k2):
    m = {'k1': np.mean([len(acc(r, th)) for r in k1]), 'k2false': np.mean([fal(r, th) for r in k2])}
    for kind in ('diff', 'same'):
        for lv, nm in ((1.0, 'loud'), (0.25, 'soft')): m[kind + nm] = np.mean([bool(hits(r, th)) for r in grp(k2, kind, lv)])
    ok, ok2 = [], []
    for r in k2:
        h = hits(r, th)
        if h:
            e = h[0]; ok.append(abs(midi_of(e['pos']) - midi_of(r['b'])) <= 0.3 if A_(e, th) else r['kind'] == 'same')
            jj = r['cset'][int(np.argmax(e['sc'][r['cset']]))]; ok2.append(abs(midi_of(positions[jj]) - midi_of(r['b'])) <= 0.3 if A_(e, th) else r['kind'] == 'same')
    m['pitch'] = np.mean(ok) if ok else float('nan'); m['pitch7'] = np.mean(ok2) if ok2 else float('nan'); return m
tr1, te1 = K1[0::2], K1[1::2]; tr2 = [r for r in K2 if r['pid'] % 2 == 0]; te2 = [r for r in K2 if r['pid'] % 2 == 1]
best = None
for p1 in (0.003, 0.006, 0.01, 0.02, 0.04):
    for c1 in (0.3, 0.5, 0.7):
        for k1 in (2, 3, 4, 5):
            for r1 in (2, 4, 6):
                for q1 in (-99, 1, 3):
                    m = metrics((p1, c1, k1, r1, q1), tr1, tr2)
                    sc = (m['diffloud'] + m['diffsoft'] + m['sameloud'] + m['samesoft']) / 4 - 2 * max(0, m['k1'] - 0.1) - 2 * max(0, m['k2false'] - 0.2)
                    if best is None or sc > best[0]: best = (sc, (p1, c1, k1, r1, q1))
th = best[1]; m = metrics(th, te1, te2); none = (0, 0, 0, 0, -99); b0 = metrics(none, te1, te2)
print('TEST HALF (not used to choose the limits): %d single plucks, %d mixes' % (len(te1), len(te2)))
for nm, q in (('plain onsets', b0), ('find+verify ', m)):
    print('%s | false per pluck %.2f | other note: loud %.0f%% soft %.0f%% | same note: loud %.0f%% soft %.0f%% | false per mix %.2f | right note among all 32: %.0f%%, among 7 song-like notes: %.0f%%' % (
        nm, q['k1'], 100 * q['diffloud'], 100 * q['diffsoft'], 100 * q['sameloud'], 100 * q['samesoft'], q['k2false'], 100 * q['pitch'], 100 * q['pitch7']))
print('limits: clean-comb price %.3f, shape %.1f | same note: %d partials together, rise %d dB, click %s dB' % th)
H = lambda r: bool(hits(r, th)); pc = lambda rows: 100 * np.mean([H(r) for r in rows])
for g in GAPS: print('   gap %3d ms: other note loud %3.0f%% soft %3.0f%% | same note loud %3.0f%% soft %3.0f%%' % (g * 1000, pc(grp(te2, 'diff', 1.0, g)), pc(grp(te2, 'diff', 0.25, g)), pc(grp(te2, 'same', 1.0, g)), pc(grp(te2, 'same', 0.25, g))))
