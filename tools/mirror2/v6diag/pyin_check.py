# Mirror 2 v6 debugging (2026-11-28), reads only. usage: python pyin_check.py tools/mirror2/name_v6.py <same args as name_v6.py>
import sys, runpy, io, contextlib, numpy as np, librosa
script = sys.argv[1]; args = sys.argv[2:]; sys.argv = [script] + args
with contextlib.redirect_stdout(io.StringIO()): G = runpy.run_path(script, run_name='x')
W, R, KEY, x, SR, PAD, gap, same, T1, cents = (G[k] for k in 'W R KEY x SR PAD gap same T1 cents'.split())
SONG = sorted(set(k for _, k in W), key=lambda k: KEY[k])
def py(i):  # Mirror-style: pyin from 30 ms after the note to the next note (max 120 ms), median, nearest song key in the player's tuning
    t = W[i][0]; a = int((t + PAD + 0.03) * SR); b = int((t + PAD + min(max(gap(i) - 0.01, 0.06), 0.12)) * SR)
    seg = x[a - 1024:b + 1024]; f0, v, p = librosa.pyin(seg, fmin=70, fmax=1000, sr=SR, frame_length=2048, hop_length=128)
    f0 = f0[8:-8] if len(f0) > 16 else f0; f0 = f0[np.isfinite(f0)]
    if len(f0) == 0: return None
    f = np.median(f0); return min(SONG, key=lambda k: abs(cents(f, T1[k])))
wr = [i for i in range(len(W)) if not same(R[i], W[i][1])]
res = [(W[i][0], W[i][1], R[i], py(i)) for i in wr]
ag_w = sum(p == k for _, k, _, p in res); ag_r = sum(p == r for _, _, r, p in res)
print('%s wrong %d: pyin says written key %d, says v6 name %d, other %d | %s' % (args[0].split('/')[-1], len(res), ag_w, ag_r, len(res) - ag_w - ag_r,
      '; '.join('%.2f %s/v6 %s/pyin %s' % r for r in res)))
rt = [i for i in range(len(W)) if same(R[i], W[i][1])][::4]
print('   control, every 4th right note: pyin agrees %d of %d' % (sum(py(i) == W[i][1] for i in rt), len(rt)))
