# Mirror 2 naming v7 (docs/memory/songs-and-audio/mirror2.md, "v6 debugging" -> proposed method). Reads only.
# The sound at a pick can hold the tune note AND another new pitch (an open-string drone, an octave, the next note),
# so v7 does not ask "which one pitch is this". It asks, for every song key, "does this key start here?":
#  P(key) = share of the key's expected harmonics (k 1-10, under 5 kHz) that get a new partial within 30 cents
#           (a new partial = a v6 peak no more than 20 dB under the strongest new partial of that pick),
#           each harmonic weighted by how often it shows on the OTHER written notes of that key in this recording
#           (leave-one-out); a harmonic hidden under the old note (busy before, no new peak) is not counted.
#           Extra pitches do not lower a key's P (v6's sieve was lowered by them).
#  companions: a key that "starts" with C or more of the other keys' written notes in this recording (leave-one-out)
#           is this player's drone or doubling; it is never the name when a non-companion key also starts.
#  name:    exactly one key left = named; none or two or more = unsure, not added.
# Exact frequencies, player's tuning, windows: as name_v6.py (run underneath, its defaults).
# usage: python name_v7.py dump <out.json> <same args as name_v6.py>
#        python name_v7.py score <dump.json> [<dump.json> ...]   (presence limit set leave-one-recording-out)
import os, sys, io, json, runpy, contextlib, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); C = 0.3; FLOOR = (10 ** (-20 / 20)) ** 0.5   # w = new power^0.25 = amplitude^0.5
if sys.argv[1] == 'dump':
    out = sys.argv[2]; sys.argv = [os.path.join(HERE, 'name_v6.py')] + sys.argv[3:]
    with contextlib.redirect_stdout(io.StringIO()): G = runpy.run_path(sys.argv[0], run_name='v6')
    W, PK, KEY, x, SR, PAD, N, tuned, F2, cents, TA, SONG = (G[k] for k in 'W PK KEY x SR PAD N tuned F2 cents TA SONG'.split())
    KS = np.arange(1, 11)
    def pre(i):
        t = TA[i]; g = (TA[i + 1] if i + 1 < len(W) else t + 0.3) - t; L = int(np.clip(g - 0.025, 0.02, 0.08) * SR); w = np.hanning(L)
        p = int((t + PAD - 0.005) * SR) - L; return np.abs(np.fft.rfft(x[p:p + L] * w, N))
    def slots(i, F):   # per harmonic: hit (new partial there), known (hit, or not hidden under the old note)
        f, w = PK[i]; Mp = pre(i); strong = w >= FLOOR * (w.max() if len(w) else 1)
        hit, known = [], []
        for k in KS:
            if k * F >= 5000: hit.append(0); known.append(0); continue
            h = bool(np.any(strong & (np.abs(cents(f, k * F)) < 30))) if len(f) else False
            b = int(round(k * F * N / SR)); busy = Mp[b - 2:b + 3].max() > 0.15 * Mp.max()
            hit.append(int(h)); known.append(int(h or not busy))
        return hit, known
    rows = []
    for i, (t, k) in enumerate(W):
        T = tuned(i, F2); rows.append({'t': t, 'key': k, 'slots': {m: slots(i, T[m]) for m in SONG}})
    json.dump({'name': os.path.basename(G['media']) + ' ' + G['src'], 'rec': os.path.basename(G['media']), 'keys': SONG,
               'midi': {m: KEY[m] for m in SONG}, 'rows': rows}, open(out, 'w'))
    print('dumped %d notes to %s' % (len(rows), out)); sys.exit()
# ---- score
D = [json.load(open(p)) for p in sys.argv[2:]]
def presence(d):   # P[i][m], leave-one-out harmonic weights
    R = d['rows']; P = []
    for i, r in enumerate(R):
        Pi = {}
        for m in d['keys']:
            J = [j for j, q in enumerate(R) if q['key'] == m and j != i]
            if J:
                H = np.array([R[j]['slots'][m][0] for j in J], float); K = np.array([R[j]['slots'][m][1] for j in J], float)
                wt = (H * K).sum(0) / np.maximum(K.sum(0), 1)
            else: wt = np.full(10, 0.5)
            h, kn = np.array(r['slots'][m][0], float), np.array(r['slots'][m][1], float)
            den = (wt * kn).sum(); Pi[m] = float((wt * kn * h).sum() / den) if den > 0 else 0.0
        P.append(Pi)
    return P
PS = [presence(d) for d in D]
oct_same = lambda d, a, b: a != b and abs(d['midi'][a] - d['midi'][b]) in (12, 24)
def run(di, th):
    d, P = D[di], PS[di]; R = d['rows']; res = []
    for i, r in enumerate(R):
        others = [j for j in range(len(R)) if j != i]
        comp = {m: np.mean([PS[di][j][m] >= th for j in others if R[j]['key'] != m] or [0]) for m in d['keys']}
        pres = [m for m in d['keys'] if P[i][m] >= th]; nonc = [m for m in pres if comp[m] < C]
        nm = nonc[0] if len(nonc) == 1 else (pres[0] if not nonc and len(pres) == 1 else None)
        res.append((r['key'] in pres, nm, r['key'], pres, [m for m in pres if comp[m] >= C]))
    return res
def recall(dis, th): v = [x[0] for di in dis for x in run(di, th)]; return np.mean(v)
GRID = np.round(np.arange(0.30, 0.96, 0.025), 3)
recs = sorted({d['rec'] for d in D}); tot = {'n': 0, 'named': 0, 'right': 0, 'octave': 0}
for di, d in enumerate(D):
    other = [j for j, e in enumerate(D) if e['rec'] != d['rec']]
    ok = [th for th in GRID if recall(other, th) >= 0.97]; th = max(ok) if ok else GRID[0]
    res = run(di, th); n = len(res); rc = np.mean([x[0] for x in res]); named = [x for x in res if x[1] is not None]
    right = [x for x in named if x[1] == x[2]]; octv = [x for x in named if x[1] != x[2] and oct_same(d, x[1], x[2])]
    comps = sorted({m for x in res for m in x[4]})
    print('\n%s | limit %.3f (set on the other recordings) | written key starts-here %.1f%% (mark 97) | named %d of %d = %.1f%% (mark 85) | right %d = %.1f%% of named (mark 97) | octave-only wrong %d' % (
        d['name'], th, 100 * rc, len(named), n, 100 * len(named) / n, len(right), 100 * len(right) / max(1, len(named)), len(octv)))
    print('  companions (drone / doubling) found: %s' % (', '.join(comps) or 'none'))
    print('  wrong: ' + ('; '.join('%.3f %s as %s (starts: %s)' % (r['t'], x[2], x[1], ','.join(x[3])) for r, x in zip(d['rows'], res) if x[1] is not None and x[1] != x[2]) or 'none'))
    un = [x for x in res if x[1] is None]; print('  unsure %d: written key not starting %d, 2+ keys left %d, none %d' % (
        len(un), sum(not x[0] for x in un), sum(x[0] and len([m for m in x[3] if m not in x[4]]) >= 2 for x in un), sum(len(x[3]) == 0 for x in un)))
    for k_, v in (('n', n), ('named', len(named)), ('right', len(right)), ('octave', len(octv))): tot[k_] += v
print('\nALL: named %d of %d = %.1f%%, right %d = %.1f%% of named' % (tot['named'], tot['n'], 100 * tot['named'] / tot['n'], tot['right'], 100 * tot['right'] / max(1, tot['named'])))
