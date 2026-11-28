# Mirror 2 v6 debugging (2026-11-28), reads only. usage: python share.py tools/mirror2/name_v6.py <same args as name_v6.py>
import sys, runpy, io, contextlib, numpy as np
script = sys.argv[1]; args = sys.argv[2:]; sys.argv = [script] + args
with contextlib.redirect_stdout(io.StringIO()): G = runpy.run_path(script, run_name='x')
W, R, PK, tuned, F2, same, cents = (G[k] for k in 'W R PK tuned F2 same cents'.split())
out = {e: ([], []) for e in (0.25, 0.5, 1.0)}
for i, (t, k) in enumerate(W):
    f, w4 = PK[i]
    if len(f) < 2: continue
    F = tuned(i, F2)[k]; kk = np.maximum(1, np.round(f / F)); on = (np.abs(cents(f, kk * F)) < 30) & (kk <= 12)
    for e in out:
        w = w4 ** (e / 0.25); s = w[on].sum() / w.sum(); out[e][0 if same(R[i], k) else 1].append(s)
print(args[0].split('/')[-1] + ' share of peak weight on the TRUE key\'s harmonics (median right / wrong): ' + '; '.join(
    'w=new^%.2g %.2f / %.2f' % (e, np.median(a), np.median(b) if b else np.nan) for e, (a, b) in out.items()))
