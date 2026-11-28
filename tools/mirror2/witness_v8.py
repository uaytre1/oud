# Mirror 2 naming v8: two independent witnesses must agree (docs/memory/songs-and-audio/mirror2.md). Reads only.
# Witness 1 = name_v6.py (exact partial frequencies + harmonic sieve, player's own tuning, leave-one-out).
# Witness 2 = Mirror's own pyin: median f0 from 30 ms after the note to the next note (max 120 ms; with CAP, max CAP),
#             nearest song key in the player's tuning (leave-one-out tuning from name_v6).
# Named only if both give the same key; otherwise unsure (not added). CAP (env, s) shortens both windows like fast notes.
# usage: python witness_v8.py <same args as name_v6.py>
import os, sys, io, runpy, contextlib, numpy as np, librosa
HERE = os.path.dirname(os.path.abspath(__file__)); sys.argv = [os.path.join(HERE, 'name_v6.py')] + sys.argv[1:]
with contextlib.redirect_stdout(io.StringIO()): G = runpy.run_path(sys.argv[0], run_name='v6')
W, R, KEY, x, SR, PAD, gap, same, tuned, F2, cents = (G[k] for k in 'W R KEY x SR PAD gap same tuned F2 cents'.split())
SONG = sorted({k for _, k in W}, key=lambda k: KEY[k]); CAP = float(os.environ.get('CAP', '0.12'))
def pyin_name(i):
    t = W[i][0]; T = tuned(i, F2); a = int((t + PAD + 0.03) * SR); b = int((t + PAD + max(0.045, min(gap(i) - 0.01, CAP, 0.12))) * SR)
    f0, v, p = librosa.pyin(x[a - 1024:b + 1024], fmin=70, fmax=1000, sr=SR, frame_length=2048, hop_length=128)
    f0 = f0[8:-8] if len(f0) > 16 else f0; f0 = f0[np.isfinite(f0)]
    return None if len(f0) == 0 else min(SONG, key=lambda k: abs(cents(np.median(f0), T[k])))
Y = [pyin_name(i) for i in range(len(W))]
n = len(W); v6 = sum(same(R[i], W[i][1]) for i in range(n)); py = sum(Y[i] == W[i][1] for i in range(n))
ag = [i for i in range(n) if R[i] is not None and Y[i] is not None and R[i] == Y[i]]; ok = [i for i in ag if R[i] == W[i][1]]
print('%s cap %.2f | v6 alone %.1f%% | pyin alone %.1f%% | both agree: named %d of %d = %.1f%%, right %d = %.1f%% of named' % (
    os.path.basename(G['media']) + ' ' + G['src'].split(':')[-1], CAP, 100 * v6 / n, 100 * py / n, len(ag), n, 100 * len(ag) / n, len(ok), 100 * len(ok) / max(1, len(ag))))
bad = [i for i in ag if R[i] != W[i][1]]
if bad: print('   agreed but wrong: ' + '; '.join('%.3f %s as %s' % (W[i][0], W[i][1], R[i]) for i in bad))
# Rule 3 (no tuned numbers): a new note is not merely what was already sounding. pyin over the 60 ms before the pick
# (to 10 ms before it); if the agreed name equals that pitch and the previous written note is a different key,
# the agreed name is the old or ringing sound (a drone, the note before, its low octave): unsure, not added.
def before_name(i):
    t = W[i][0]; T = tuned(i, F2); a = int((t + PAD - 0.07) * SR); b = int((t + PAD - 0.01) * SR)
    f0, v, p = librosa.pyin(x[a - 1024:b + 1024], fmin=70, fmax=1000, sr=SR, frame_length=2048, hop_length=128)
    f0 = f0[8:-8] if len(f0) > 16 else f0; f0 = f0[np.isfinite(f0)]
    return None if len(f0) == 0 else min(SONG, key=lambda k: abs(cents(np.median(f0), T[k])))
B = [before_name(i) for i in ag]
keep = [i for i, b in zip(ag, B) if not (b is not None and b == R[i] and (i == 0 or W[i - 1][1] != R[i]))]
ok3 = [i for i in keep if R[i] == W[i][1]]; drop = [i for i in ag if i not in keep]
print('   + rule 3: named %d of %d = %.1f%%, right %d = %.1f%% of named | left out by rule 3: %d (%d were right)' % (
    len(keep), n, 100 * len(keep) / n, len(ok3), 100 * len(ok3) / max(1, len(keep)), len(drop), sum(R[i] == W[i][1] for i in drop)))
bad3 = [i for i in keep if R[i] != W[i][1]]
if bad3: print('   still wrong: ' + '; '.join('%.3f %s as %s (note before %s)' % (W[i][0], W[i][1], R[i], W[i - 1][1] if i else '-') for i in bad3))
# Witness 3 = the gate's own physics (tools/verify_version.py level/rise1, same CQT: 24 bins per octave from midi 36,
# filter_scale 0.5): the AGREED name's own pitch (the player's tuning) must rise by RISE dB (default 5.0, the song
# standard's normal bar) from before the pick (-80 to -10 ms) to after it (+20 ms to the next pick, max +100 ms).
# A sound that was already ringing (a drone, the note before, its octave) does not rise, so it is not named.
RISE = float(os.environ.get('RISE', '5.0')); HOP = 128
Cq = np.abs(librosa.cqt(x, sr=SR, hop_length=HOP, fmin=librosa.midi_to_hz(36), n_bins=108, bins_per_octave=24, filter_scale=0.5))
Cdb = 20 * np.log10(Cq + 1e-6); ct = np.arange(Cq.shape[1]) * HOP / SR - PAD
def level(m, lo, hi):
    b = int(round((m - 36) * 2)); rows = [k for k in (b - 1, b, b + 1) if 0 <= k < 108]; cols = (ct >= lo) & (ct < hi)
    return float(Cdb[rows][:, cols].max(axis=0).mean()) if rows and cols.any() else -120.0
def rise_named(i, key):
    t = W[i][0]; m = 69 + 12 * np.log2(tuned(i, F2)[key] / 440.0); end = t + max(0.03, min(0.10, gap(i)))
    return level(m, t + 0.02, end) - level(m, t - 0.08, t - 0.01)
G3 = [i for i in ag if rise_named(i, R[i]) >= RISE]; ok_g = [i for i in G3 if R[i] == W[i][1]]
print('   + gate rise %.1f dB on the agreed name: named %d of %d = %.1f%%, right %d = %.1f%% of named' % (
    RISE, len(G3), n, 100 * len(G3) / n, len(ok_g), 100 * len(ok_g) / max(1, len(G3))))
bg = [i for i in G3 if R[i] != W[i][1]]
if bg: print('   still wrong: ' + '; '.join('%.3f %s as %s (rise %.1f)' % (W[i][0], W[i][1], R[i], rise_named(i, R[i])) for i in bg))
