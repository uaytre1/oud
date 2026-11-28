# Mirror 2 v6 debugging (2026-11-28), reads only. usage: python diag6.py tools/mirror2/name_v6.py <same args as name_v6.py>
import sys, runpy, io, contextlib, numpy as np
script = sys.argv[1]; args = sys.argv[2:]
sys.argv = [script] + args
with contextlib.redirect_stdout(io.StringIO()): G = runpy.run_path(script, run_name='x')
W, R, PK, KEY, x, SR, PAD, gap, score, tuned, F2, HYP = (G[k] for k in 'W R PK KEY x SR PAD gap score tuned F2 HYP'.split())
same = G['same']; cents = G['cents']
def flux_peak(t):  # time of the biggest broadband energy rise within +-60 ms of the written time (5 ms hops)
    best, bt = -1, 0
    for d in np.arange(-0.06, 0.061, 0.005):
        a = int((t + PAD + d) * SR); L = 256
        e1 = np.sum(np.abs(np.fft.rfft(x[a - L:a] * np.hanning(L)))); e2 = np.sum(np.abs(np.fft.rfft(x[a:a + L] * np.hanning(L))))
        if e2 - e1 > best: best, bt = e2 - e1, d
    return bt
rows = []
for i, (t, k) in enumerate(W):
    ok = same(R[i], k); prev = W[i-1][1] if i else '-'; nxt = W[i+1][1] if i + 1 < len(W) else '-'
    gb = t - W[i-1][0] if i else 9; ga = gap(i); off = flux_peak(t)
    T = tuned(i, F2); HYP.clear(); HYP.update(T); f, w = PK[i]
    sc = sorted(((score(f, w, F), h) for h, F in T.items()), reverse=True) if len(f) >= 2 else []
    tr = [s for s, h in sc if h == k]; rank = [h for s, h in sc].index(k) + 1 if sc else 0
    rows.append((ok, t, k, R[i], prev, nxt, gb, ga, off, len(f), rank, sc[:3], tr[0] if tr else np.nan))
bad = [r for r in rows if not r[0]]; good = [r for r in rows if r[0]]
print('%s: %d notes, %d wrong' % (args[0].split('/')[-1], len(rows), len(bad)))
for r in bad:
    ok, t, k, nm, prev, nxt, gb, ga, off, npk, rank, top, trs = r
    rel = 'PREV' if nm == prev else 'NEXT' if nm == nxt else ''
    iv = KEY[nm] - KEY[k] if nm else 0
    print('  %.3f %-4s as %-4s %-4s prev %-4s next %-4s gapB %.2f gapA %.2f attack %+3.0f ms peaks %2d true-rank %d  top %s' % (
        t, k, nm, rel, prev, nxt, gb, ga, off * 1000, npk, rank, ' '.join('%s %.2f' % (h, s) for s, h in top)))
def st(rs, j): v = np.array([abs(r[j]) for r in rs]); return 'median %.0f ms, >25 ms: %d%%' % (np.median(v) * 1000, 100 * np.mean(v > 0.025))
print('  attack offset |written - real|: wrong %s ; right %s' % (st(bad, 8), st(good, 8)))
print('  gap after < 0.15 s: wrong %d%%, right %d%% | peaks: wrong median %d, right %d' % (100*np.mean([r[7] < .15 for r in bad]), 100*np.mean([r[7] < .15 for r in good]), np.median([r[9] for r in bad]), np.median([r[9] for r in good])))
print('  wrong name = previous note %d, = next note %d, other %d' % (sum(r[3] == r[4] for r in bad), sum(r[3] == r[5] and r[3] != r[4] for r in bad), sum(r[3] != r[4] and r[3] != r[5] for r in bad)))
